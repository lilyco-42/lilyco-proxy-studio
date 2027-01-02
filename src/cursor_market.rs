//! Serverless AI Cursor Generator (VIP Priority Queue + Multi-PEM SSH & GCloud
//! Distributed Dispatcher) and UGC Community Cursor Theme Marketplace with atomic
//! 5% creator points royalty settlement.
//!
//! Strictly follows `/lyco_dev`:
//! - Business rules externalized in `config/cursor-market.toml`
//! - Zero-trust typed DTOs with `#[serde(deny_unknown_fields)]`
//! - Atomic SQLite WAL `TransactionBehavior::Immediate` for points debit/royalty/refund
//! - Zero `.unwrap()` / `.expect()` in production code

use crate::ecosystem_wallet;
use crate::routes::AppState;
use crate::store::{Store, StoreError};
use axum::extract::{Path, Query, State};
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::Utc;
use rusqlite::{params, OptionalExtension, TransactionBehavior};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tokio::sync::Notify;
use utoipa::ToSchema;
use uuid::Uuid;

#[derive(Debug, Clone, Deserialize)]
struct MarketCfgFile {
    market: MarketRules,
    generator: GeneratorRules,
}

#[derive(Debug, Clone, Deserialize)]
struct MarketRules {
    royalty_bps: i64,
    min_royalty_points: i64,
    allowed_prices: Vec<i64>,
    max_title_len: usize,
    max_desc_len: usize,
    max_tags: usize,
    max_slots_bytes: usize,
}

#[derive(Debug, Clone, Deserialize)]
struct GeneratorRules {
    standard_gen_cost_points: i64,
    vip_gen_cost_points: i64,
    standard_priority: i64,
    vip_priority: i64,
    worker_timeout_secs: u64,
    health_timeout_secs: u64,
    allowed_styles: Vec<String>,
}

fn cfg() -> &'static MarketCfgFile {
    static CFG: OnceLock<MarketCfgFile> = OnceLock::new();
    CFG.get_or_init(|| {
        toml::from_str::<MarketCfgFile>(include_str!("../config/cursor-market.toml"))
            .unwrap_or_else(|_| MarketCfgFile {
                market: MarketRules {
                    royalty_bps: 500,
                    min_royalty_points: 1,
                    allowed_prices: vec![0, 5, 10, 20, 50, 100],
                    max_title_len: 40,
                    max_desc_len: 240,
                    max_tags: 6,
                    max_slots_bytes: 420_000,
                },
                generator: GeneratorRules {
                    standard_gen_cost_points: 10,
                    vip_gen_cost_points: 5,
                    standard_priority: 10,
                    vip_priority: 100,
                    worker_timeout_secs: 140,
                    health_timeout_secs: 4,
                    allowed_styles: vec![
                        "chibi_sticker".into(),
                        "pixel_16bit".into(),
                        "pastel_watercolor".into(),
                        "cyber_neon".into(),
                    ],
                },
            })
    })
}

/// Configured stateless Serverless / SSH-PEM Worker endpoint.
#[derive(Debug, Clone)]
pub(crate) struct WorkerEndpoint {
    pub node_id: String,
    pub base_url: String,
    pub mode: String, // "ssh_pem_worker" | "gcloud_serverless"
    pub region: String,
}

#[derive(Default)]
struct NodeRuntimeState {
    in_flight: u32,
    cooldown_until: Option<Instant>,
}

/// Shared distributed worker dispatcher + VIP queue wakeup notifier.
#[derive(Clone)]
pub struct CursorDispatcher {
    nodes: Arc<Vec<WorkerEndpoint>>,
    worker_secret: Arc<String>,
    runtime: Arc<Mutex<HashMap<String, NodeRuntimeState>>>,
    notify: Arc<Notify>,
    http: reqwest::Client,
}

impl CursorDispatcher {
    pub(crate) fn from_env() -> Self {
        let mut nodes = Vec::new();
        if let Ok(raw) = std::env::var("CURSOR_WORKER_NODES") {
            for item in raw.split(',').map(str::trim).filter(|s| !s.is_empty()) {
                if let Some((id, rest)) = item.split_once('=') {
                    let parts: Vec<&str> = rest.split('|').collect();
                    let url = parts
                        .first()
                        .copied()
                        .unwrap_or("")
                        .trim()
                        .trim_end_matches('/');
                    let mode = parts.get(1).copied().unwrap_or("ssh_pem_worker").trim();
                    let region = parts.get(2).copied().unwrap_or("edge").trim();
                    if !id.trim().is_empty() && url.starts_with("http") {
                        nodes.push(WorkerEndpoint {
                            node_id: id.trim().to_string(),
                            base_url: url.to_string(),
                            mode: mode.to_string(),
                            region: region.to_string(),
                        });
                    }
                }
            }
        }
        if let Ok(gcloud_url) = std::env::var("CURSOR_GCLOUD_FN_URL") {
            let trimmed = gcloud_url.trim().trim_end_matches('/');
            if trimmed.starts_with("http") {
                nodes.push(WorkerEndpoint {
                    node_id: "gcloud-run-us-central1".to_string(),
                    base_url: trimmed.to_string(),
                    mode: "gcloud_serverless".to_string(),
                    region: "us-central1".to_string(),
                });
            }
        }
        let secret = std::env::var("CURSOR_WORKER_SECRET").unwrap_or_default();
        Self::with_nodes(nodes, secret)
    }

    pub(crate) fn with_nodes(nodes: Vec<WorkerEndpoint>, worker_secret: String) -> Self {
        let mut rt = HashMap::new();
        for n in &nodes {
            rt.insert(
                n.node_id.clone(),
                NodeRuntimeState {
                    in_flight: 0,
                    cooldown_until: None,
                },
            );
        }
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(cfg().generator.worker_timeout_secs))
            .build()
            .unwrap_or_else(|_| reqwest::Client::new());
        Self {
            nodes: Arc::new(nodes),
            worker_secret: Arc::new(worker_secret),
            runtime: Arc::new(Mutex::new(rt)),
            notify: Arc::new(Notify::new()),
            http,
        }
    }

    pub(crate) fn wake(&self) {
        self.notify.notify_one();
    }

    pub fn spawn_background(self, store: Store) {
        tokio::spawn(async move {
            let _ = ensure_tables(&store);
            loop {
                match pop_next_queued_job(&store) {
                    Ok(Some(job)) => {
                        let d = self.clone();
                        let s = store.clone();
                        tokio::spawn(async move {
                            d.execute_job(s, job).await;
                        });
                    }
                    Ok(None) => {
                        tokio::select! {
                            _ = self.notify.notified() => {}
                            _ = tokio::time::sleep(Duration::from_secs(3)) => {}
                        }
                    }
                    Err(_) => {
                        tokio::time::sleep(Duration::from_secs(5)).await;
                    }
                }
            }
        });
    }

    /// Order candidate workers: healthy SSH PEM workers (lowest load first), then GCloud Serverless overflow.
    fn ordered_candidates(&self) -> Vec<WorkerEndpoint> {
        let now = Instant::now();
        let rt = self.runtime.lock().ok();
        let mut ssh_nodes = Vec::new();
        let mut gcloud_nodes = Vec::new();
        for n in self.nodes.iter() {
            let (in_flight, cooling) = rt
                .as_ref()
                .and_then(|m| m.get(&n.node_id))
                .map(|st| (st.in_flight, st.cooldown_until.is_some_and(|t| t > now)))
                .unwrap_or((0, false));
            if n.mode == "gcloud_serverless" {
                gcloud_nodes.push((cooling, in_flight, n.clone()));
            } else {
                ssh_nodes.push((cooling, in_flight, n.clone()));
            }
        }
        ssh_nodes.sort_by_key(|(cool, inflight, _)| (*cool, *inflight));
        gcloud_nodes.sort_by_key(|(cool, inflight, _)| (*cool, *inflight));
        ssh_nodes
            .into_iter()
            .chain(gcloud_nodes)
            .map(|(_, _, n)| n)
            .collect()
    }

    fn mark_start(&self, node_id: &str) {
        if let Ok(mut rt) = self.runtime.lock() {
            if let Some(st) = rt.get_mut(node_id) {
                st.in_flight = st.in_flight.saturating_add(1);
            }
        }
    }

    fn mark_finish(&self, node_id: &str, ok: bool, busy: bool) {
        if let Ok(mut rt) = self.runtime.lock() {
            if let Some(st) = rt.get_mut(node_id) {
                st.in_flight = st.in_flight.saturating_sub(1);
                st.cooldown_until = if ok {
                    None
                } else {
                    Some(Instant::now() + Duration::from_secs(if busy { 15 } else { 45 }))
                };
            }
        }
    }

    pub(crate) async fn execute_job(&self, store: Store, job: QueuedJob) {
        let candidates = self.ordered_candidates();
        if candidates.is_empty() || self.worker_secret.is_empty() {
            let _ = fail_and_refund_job(&store, &job, "暂无可用生图计算节点，积分已自动全额退回");
            return;
        }

        let mut last_err = String::from("所有分布式节点均繁忙");
        for node in candidates {
            let _ = set_job_running(&store, &job.job_id, &node.node_id);
            self.mark_start(&node.node_id);
            let req_body = serde_json::json!({
                "job_id": job.job_id,
                "prompt": job.prompt,
                "style": job.style,
                "reference_image_b64": job.reference_image_b64,
            });
            let url = format!("{}/generate", node.base_url);
            let resp = self
                .http
                .post(&url)
                .header(
                    header::AUTHORIZATION,
                    format!("Bearer {}", self.worker_secret),
                )
                .json(&req_body)
                .send()
                .await;

            match resp {
                Ok(r) if r.status().is_success() => match r.text().await {
                    Ok(body_txt) => {
                        self.mark_finish(&node.node_id, true, false);
                        let _ = complete_job(&store, &job.job_id, &node.node_id, &body_txt);
                        return;
                    }
                    Err(e) => {
                        self.mark_finish(&node.node_id, false, false);
                        last_err = format!("{} decode error: {e}", node.node_id);
                    }
                },
                Ok(r) => {
                    let code = r.status().as_u16();
                    let busy = code == 503 || code == 429;
                    self.mark_finish(&node.node_id, false, busy);
                    last_err = format!("{} returned HTTP {code}", node.node_id);
                }
                Err(e) => {
                    self.mark_finish(&node.node_id, false, false);
                    last_err = format!("{} unreachable: {e}", node.node_id);
                }
            }
        }
        let _ = fail_and_refund_job(
            &store,
            &job,
            &format!("分布式算力与云端弹性节点均异常（{last_err}），已自动全额退回消耗积分"),
        );
    }

    pub(crate) async fn cluster_status(&self, store: &Store) -> ClusterStatusResponse {
        let probe_client = reqwest::Client::builder()
            .timeout(Duration::from_secs(cfg().generator.health_timeout_secs))
            .build()
            .unwrap_or_else(|_| self.http.clone());

        let mut node_statuses = Vec::with_capacity(self.nodes.len());
        let mut ssh_online = 0usize;
        let mut gcloud_ready = false;

        for node in self.nodes.iter() {
            let t0 = Instant::now();
            let health_url = format!("{}/health", node.base_url);
            let ok = match probe_client.get(&health_url).send().await {
                Ok(r) => r.status().is_success(),
                Err(_) => false,
            };
            let latency_ms = t0.elapsed().as_millis() as u64;
            if ok {
                if node.mode == "gcloud_serverless" {
                    gcloud_ready = true;
                } else {
                    ssh_online += 1;
                }
            }
            let in_flight = self
                .runtime
                .lock()
                .ok()
                .and_then(|m| m.get(&node.node_id).map(|s| s.in_flight))
                .unwrap_or(0);
            node_statuses.push(WorkerNodePublic {
                node_id: node.node_id.clone(),
                mode: node.mode.clone(),
                region: node.region.clone(),
                online: ok,
                in_flight,
                latency_ms,
            });
        }

        let queued_jobs = store
            .lock_conn()
            .ok()
            .and_then(|c| {
                c.query_row(
                    "SELECT COUNT(*) FROM cursor_gen_jobs WHERE status IN ('queued','running')",
                    [],
                    |r| r.get::<_, i64>(0),
                )
                .ok()
            })
            .unwrap_or(0);

        ClusterStatusResponse {
            ok: true,
            royalty_bps: cfg().market.royalty_bps,
            royalty_percent: (cfg().market.royalty_bps as f64) / 100.0,
            standard_gen_cost: cfg().generator.standard_gen_cost_points,
            vip_gen_cost: cfg().generator.vip_gen_cost_points,
            ssh_pool_online: ssh_online,
            gcloud_overflow_ready: gcloud_ready,
            queued_jobs,
            nodes: node_statuses,
        }
    }
}

#[derive(Debug)]
pub(crate) enum MarketError {
    Unauthorized,
    BadRequest(String),
    NotFound(&'static str),
    InsufficientPoints { required: i64, available: i64 },
    Unavailable(String),
}

impl From<StoreError> for MarketError {
    fn from(e: StoreError) -> Self {
        Self::Unavailable(e.to_string())
    }
}

impl From<rusqlite::Error> for MarketError {
    fn from(e: rusqlite::Error) -> Self {
        Self::Unavailable(format!("db error: {e}"))
    }
}

impl IntoResponse for MarketError {
    fn into_response(self) -> Response {
        match self {
            Self::Unauthorized => (
                StatusCode::UNAUTHORIZED,
                Json(serde_json::json!({ "ok": false, "code": "E_UNAUTHORIZED", "message": "请先登录 Lilyco 账号" })),
            )
                .into_response(),
            Self::BadRequest(msg) => (
                StatusCode::BAD_REQUEST,
                Json(serde_json::json!({ "ok": false, "code": "E_BAD_REQUEST", "message": msg })),
            )
                .into_response(),
            Self::NotFound(what) => (
                StatusCode::NOT_FOUND,
                Json(serde_json::json!({ "ok": false, "code": "E_NOT_FOUND", "message": format!("{what}不存在") })),
            )
                .into_response(),
            Self::InsufficientPoints { required, available } => (
                StatusCode::PAYMENT_REQUIRED,
                Json(serde_json::json!({
                    "ok": false,
                    "code": "E_INSUFFICIENT_POINTS",
                    "message": format!("积分不足：需要 {required} 积分，当前可用 {available} 积分"),
                    "required": required,
                    "available": available
                })),
            )
                .into_response(),
            Self::Unavailable(msg) => (
                StatusCode::SERVICE_UNAVAILABLE,
                Json(serde_json::json!({ "ok": false, "code": "E_UNAVAILABLE", "message": msg })),
            )
                .into_response(),
        }
    }
}

pub(crate) fn ensure_tables(store: &Store) -> Result<(), StoreError> {
    ecosystem_wallet::ensure_tables(store)?;
    let conn = store.lock_conn()?;
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS cursor_market_themes (
            id TEXT PRIMARY KEY,
            author_user_id INTEGER NOT NULL,
            author_name TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            tags TEXT NOT NULL,
            price_points INTEGER NOT NULL DEFAULT 0,
            preview_arrow_b64 TEXT NOT NULL,
            slots_json TEXT NOT NULL,
            downloads_count INTEGER NOT NULL DEFAULT 0,
            royalty_earned_points INTEGER NOT NULL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'published',
            created_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS cursor_market_downloads (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            theme_id TEXT NOT NULL,
            buyer_user_id INTEGER NOT NULL,
            price_paid INTEGER NOT NULL,
            royalty_paid INTEGER NOT NULL,
            created_at INTEGER NOT NULL,
            UNIQUE(theme_id, buyer_user_id)
        );
        CREATE TABLE IF NOT EXISTS cursor_gen_jobs (
            job_id TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            tier TEXT NOT NULL,
            priority INTEGER NOT NULL,
            prompt TEXT NOT NULL,
            style TEXT NOT NULL,
            reference_image_b64 TEXT NOT NULL DEFAULT '',
            cost_points INTEGER NOT NULL,
            status TEXT NOT NULL,
            worker_node TEXT,
            result_json TEXT,
            error_msg TEXT,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_cursor_market_hot ON cursor_market_themes(status, downloads_count DESC, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_cursor_market_author ON cursor_market_themes(author_user_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_cursor_jobs_queue ON cursor_gen_jobs(status, priority DESC, created_at ASC);
        CREATE INDEX IF NOT EXISTS idx_cursor_jobs_user ON cursor_gen_jobs(user_id, created_at DESC);",
    )?;
    Ok(())
}

/// Public DTOs (explicitly typed, zero `any`, `deny_unknown_fields` on inputs).
#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct WorkerNodePublic {
    pub node_id: String,
    pub mode: String,
    pub region: String,
    pub online: bool,
    pub in_flight: u32,
    pub latency_ms: u64,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct ClusterStatusResponse {
    pub ok: bool,
    pub royalty_bps: i64,
    pub royalty_percent: f64,
    pub standard_gen_cost: i64,
    pub vip_gen_cost: i64,
    pub ssh_pool_online: usize,
    pub gcloud_overflow_ready: bool,
    pub queued_jobs: i64,
    pub nodes: Vec<WorkerNodePublic>,
}

#[derive(Debug, Deserialize, ToSchema)]
#[serde(deny_unknown_fields)]
pub(crate) struct CreateGenJobRequest {
    pub prompt: String,
    #[serde(default = "default_style")]
    pub style: String,
    #[serde(default)]
    pub reference_image_b64: String,
}

fn default_style() -> String {
    "chibi_sticker".to_string()
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct GenJobResponse {
    pub ok: bool,
    pub job_id: String,
    pub status: String,
    pub tier: String,
    pub priority: i64,
    pub queue_position: i64,
    pub cost_points: i64,
    pub worker_node: Option<String>,
    pub result: Option<serde_json::Value>,
    pub error: Option<String>,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct MyGenJobSummary {
    pub job_id: String,
    pub prompt: String,
    pub style: String,
    pub status: String,
    pub tier: String,
    pub queue_position: i64,
    pub cost_points: i64,
    pub worker_node: Option<String>,
    pub error: Option<String>,
    pub preview_arrow_b64: Option<String>,
    pub slots_count: usize,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct MyGenJobsResponse {
    pub ok: bool,
    pub jobs: Vec<MyGenJobSummary>,
}

#[derive(Debug, Deserialize, ToSchema)]
#[serde(deny_unknown_fields)]
pub(crate) struct PublishThemeRequest {
    pub title: String,
    pub description: String,
    #[serde(default)]
    pub tags: Vec<String>,
    pub price_points: i64,
    pub preview_arrow_b64: String,
    pub slots: serde_json::Value,
    pub attest_original: bool,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct MarketThemeCard {
    pub id: String,
    pub author_name: String,
    pub is_mine: bool,
    pub already_owned: bool,
    pub title: String,
    pub description: String,
    pub tags: Vec<String>,
    pub price_points: i64,
    pub royalty_points: i64,
    pub preview_arrow_b64: String,
    pub downloads_count: i64,
    pub royalty_earned_points: i64,
    pub created_at: i64,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct CreatorSummary {
    pub published_count: i64,
    pub total_downloads: i64,
    pub total_royalty_earned: i64,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct MarketListResponse {
    pub ok: bool,
    pub royalty_bps: i64,
    pub royalty_percent: f64,
    pub themes: Vec<MarketThemeCard>,
    pub creator_summary: Option<CreatorSummary>,
}

#[derive(Debug, Deserialize)]
pub(crate) struct MarketListQuery {
    #[serde(default)]
    pub sort: Option<String>,
    #[serde(default)]
    pub q: Option<String>,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct PublishThemeResponse {
    pub ok: bool,
    pub theme_id: String,
    pub price_points: i64,
    pub royalty_bps: i64,
    pub message: String,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct DownloadThemeResponse {
    pub ok: bool,
    pub theme_id: String,
    pub title: String,
    pub already_owned: bool,
    pub price_paid: i64,
    pub royalty_paid: i64,
    pub remaining_points: i64,
    pub slots: serde_json::Value,
}

#[derive(Debug, Clone)]
pub(crate) struct QueuedJob {
    pub job_id: String,
    pub user_id: i64,
    pub prompt: String,
    pub style: String,
    pub reference_image_b64: String,
    pub cost_points: i64,
}

#[derive(Debug)]
struct AuthUser {
    id: i64,
    display_name: String,
    is_vip: bool,
}

fn extract_token_from_headers(headers: &HeaderMap) -> Option<String> {
    if let Some(raw) = headers
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
    {
        if let Some(tok) = raw
            .trim()
            .strip_prefix("Bearer ")
            .or_else(|| raw.trim().strip_prefix("bearer "))
        {
            let t = tok.trim();
            if !t.is_empty() {
                return Some(t.to_string());
            }
        }
    }
    if let Some(cookie) = headers.get(header::COOKIE).and_then(|v| v.to_str().ok()) {
        for part in cookie.split(';') {
            let trimmed = part.trim();
            for key in ["lilyco_sub=", "lilyco42_session=", "sub_token="] {
                if let Some(v) = trimmed.strip_prefix(key) {
                    let val = v.trim();
                    if !val.is_empty() {
                        return Some(val.to_string());
                    }
                }
            }
        }
    }
    None
}

fn extract_account_cookie(headers: &HeaderMap) -> Option<String> {
    let cookie = headers.get(header::COOKIE).and_then(|v| v.to_str().ok())?;
    for part in cookie.split(';') {
        if let Some(v) = part.trim().strip_prefix("__Host-lilyco_account=") {
            let val = v.trim();
            if !val.is_empty() {
                return Some(val.to_string());
            }
        }
    }
    None
}

fn sha256_bytes(raw: &str) -> Vec<u8> {
    use sha2::{Digest, Sha256};
    Sha256::digest(raw.as_bytes()).to_vec()
}

fn resolve_optional_user(
    store: &Store,
    headers: &HeaderMap,
) -> Result<Option<AuthUser>, MarketError> {
    let conn = store.lock_conn()?;
    let now = Utc::now().timestamp();
    let mut row: Option<(i64, String, String, Option<i64>)> = None;
    if let Some(token) = extract_token_from_headers(headers) {
        row = conn
            .query_row(
                "SELECT id, COALESCE(username, ''), COALESCE(email, ''), expire_at
                 FROM users WHERE sub_token = ?1 AND enabled = 1
                 AND NOT (username = 'demo' AND email = 'demo@lilyco.dev')",
                [token],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
            )
            .optional()?;
    }
    if row.is_none() {
        if let Some(acc_cookie) = extract_account_cookie(headers) {
            let has_rs: bool = conn
                .query_row(
                    "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='resource_sessions')",
                    [],
                    |r| r.get(0),
                )
                .unwrap_or(false);
            if has_rs {
                let hash = sha256_bytes(&acc_cookie);
                row = conn
                    .query_row(
                        "SELECT u.id, COALESCE(u.username, ''), COALESCE(u.email, ''), u.expire_at
                         FROM resource_sessions s
                         JOIN users u ON u.id = s.user_id
                         WHERE s.token_hash = ?1 AND s.expires_at > ?2 AND u.enabled = 1
                           AND NOT (u.username = 'demo' AND u.email = 'demo@lilyco.dev')",
                        params![hash, now],
                        |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
                    )
                    .optional()?;
            }
        }
    }
    let Some((id, username, email, expire_at)) = row else {
        return Ok(None);
    };
    let paid = query_spendable_points(&conn, id)?;
    let active_sub = expire_at.is_some_and(|exp| exp > now);
    let display_name = if !username.trim().is_empty() {
        username.trim().to_string()
    } else if let Some((local, _)) = email.split_once('@') {
        mask_name(local)
    } else {
        format!("Creator#{id}")
    };
    Ok(Some(AuthUser {
        id,
        display_name,
        is_vip: paid > 0 || active_sub,
    }))
}

#[derive(Debug, Deserialize)]
struct AccountBridgeUser {
    id: i64,
    #[serde(default)]
    username: String,
    #[serde(default)]
    email: String,
    #[serde(default)]
    expire_at: Option<i64>,
    #[serde(default)]
    points: i64,
}

#[derive(Debug, Deserialize)]
struct AccountBridgeSession {
    #[serde(default)]
    ok: bool,
    #[serde(default)]
    sub_token: String,
    #[serde(default)]
    user: Option<AccountBridgeUser>,
}

fn has_d1_auth_credential(headers: &HeaderMap) -> bool {
    if headers
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .is_some_and(|v| v.trim().len() > 8)
    {
        return true;
    }
    headers
        .get(header::COOKIE)
        .and_then(|v| v.to_str().ok())
        .is_some_and(|c| c.contains("lilyco_session="))
}

async fn resolve_optional_user_async(
    store: &Store,
    headers: &HeaderMap,
) -> Result<Option<AuthUser>, MarketError> {
    if let Some(u) = resolve_optional_user(store, headers)? {
        return Ok(Some(u));
    }
    if !has_d1_auth_credential(headers) {
        return Ok(None);
    }
    let base = std::env::var("LILYCO_ACCOUNT_BASE_URL")
        .ok()
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "https://lilyco42.top".to_string());
    if base.eq_ignore_ascii_case("disabled") {
        return Ok(None);
    }
    let client = match reqwest::Client::builder()
        .timeout(Duration::from_secs(4))
        .build()
    {
        Ok(c) => c,
        Err(_) => return Ok(None),
    };
    let mut req = client
        .get(format!(
            "{}/api/v1/account/session",
            base.trim_end_matches('/')
        ))
        .header(header::USER_AGENT, "LilycoCursorBridge/1.0");
    if let Some(auth) = headers
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
    {
        req = req.header(header::AUTHORIZATION, auth);
    }
    if let Some(cookie) = headers.get(header::COOKIE).and_then(|v| v.to_str().ok()) {
        req = req.header(header::COOKIE, cookie);
    }
    let resp = match req.send().await {
        Ok(r) if r.status().is_success() => r,
        _ => return Ok(None),
    };
    let body = match resp.json::<AccountBridgeSession>().await {
        Ok(b) if b.ok => b,
        _ => return Ok(None),
    };
    let Some(u) = body.user else {
        return Ok(None);
    };
    let d1_tok = body.sub_token.trim();
    let uname = u.username.trim();
    let uemail = u.email.trim();
    if uname.eq_ignore_ascii_case("demo") && uemail.eq_ignore_ascii_case("demo@lilyco.dev") {
        return Ok(None);
    }

    let now = Utc::now().timestamp();
    let conn = store.lock_conn()?;
    let mut local_id: Option<i64> = None;
    if !d1_tok.is_empty() {
        local_id = conn
            .query_row(
                "SELECT id FROM users WHERE sub_token = ?1 AND enabled = 1",
                [d1_tok],
                |r| r.get(0),
            )
            .optional()?;
    }
    if local_id.is_none() && !uname.is_empty() {
        local_id = conn
            .query_row(
                "SELECT id FROM users WHERE lower(trim(username)) = lower(?1) AND enabled = 1 LIMIT 1",
                [uname],
                |r| r.get(0),
            )
            .optional()?;
    }
    if local_id.is_none() && !uemail.is_empty() {
        local_id = conn
            .query_row(
                "SELECT id FROM users WHERE lower(trim(email)) = lower(?1) AND enabled = 1 LIMIT 1",
                [uemail],
                |r| r.get(0),
            )
            .optional()?;
    }

    let id = if let Some(existing_id) = local_id {
        if !d1_tok.is_empty() {
            let _ = conn.execute(
                "UPDATE users SET sub_token = ?1 WHERE id = ?2",
                params![d1_tok, existing_id],
            );
        }
        existing_id
    } else {
        let shadow_name = if !uname.is_empty() {
            uname.to_string()
        } else {
            format!("d1_u{}", u.id)
        };
        let shadow_uuid = format!("d1-cursor-{}", u.id);
        let tok_val = if !d1_tok.is_empty() {
            d1_tok.to_string()
        } else {
            format!("d1tok_{}_{}", u.id, now)
        };
        conn.execute(
            "INSERT INTO users (username, email, uuid, sub_token, expire_at, enabled, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6)",
            params![shadow_name, uemail, shadow_uuid, tok_val, u.expire_at, now],
        )?;
        conn.last_insert_rowid()
    };

    let local_paid = query_spendable_points(&conn, id)?;
    let active_sub = u.expire_at.is_some_and(|exp| exp > now);
    let display_name = if !uname.is_empty() {
        uname.to_string()
    } else if let Some((local, _)) = uemail.split_once('@') {
        mask_name(local)
    } else {
        format!("Creator#{id}")
    };
    Ok(Some(AuthUser {
        id,
        display_name,
        is_vip: local_paid > 0 || u.points > 0 || active_sub,
    }))
}

fn mask_name(s: &str) -> String {
    let chars: Vec<char> = s.chars().collect();
    if chars.len() <= 3 {
        return format!("{}***", chars.first().copied().unwrap_or('U'));
    }
    format!("{}{}***{}", chars[0], chars[1], chars[chars.len() - 1])
}

/// Compute total spendable points across `ecosystem_wallets` and shared `points_accounts`.
fn query_spendable_points(conn: &rusqlite::Connection, user_id: i64) -> Result<i64, MarketError> {
    let shared: bool = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='points_accounts')",
        [],
        |r| r.get(0),
    )?;
    let legacy: i64 = conn
        .query_row(
            "SELECT COALESCE(paid_points, 0) FROM ecosystem_wallets WHERE user_id = ?1",
            [user_id],
            |r| r.get(0),
        )
        .optional()?
        .unwrap_or(0);
    let prepaid: i64 = if shared {
        conn.query_row(
            "SELECT COALESCE(paid_balance, 0) FROM points_accounts WHERE user_id = ?1",
            [user_id],
            |r| r.get(0),
        )
        .optional()?
        .unwrap_or(0)
    } else {
        0
    };
    Ok((legacy + prepaid).max(0))
}

/// Atomically debit spendable points inside an open Immediate transaction.
fn debit_points_tx(
    tx: &rusqlite::Transaction<'_>,
    user_id: i64,
    cost: i64,
    kind: &str,
    ref_id: &str,
    note: &str,
) -> Result<i64, MarketError> {
    if cost <= 0 {
        return query_spendable_points(tx, user_id);
    }
    let now = Utc::now().timestamp();
    let shared: bool = tx.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='points_accounts')",
        [],
        |r| r.get(0),
    )?;
    let legacy: i64 = tx
        .query_row(
            "SELECT COALESCE(paid_points, 0) FROM ecosystem_wallets WHERE user_id = ?1",
            [user_id],
            |r| r.get(0),
        )
        .optional()?
        .unwrap_or(0);
    let prepaid: i64 = if shared {
        tx.query_row(
            "SELECT COALESCE(paid_balance, 0) FROM points_accounts WHERE user_id = ?1",
            [user_id],
            |r| r.get(0),
        )
        .optional()?
        .unwrap_or(0)
    } else {
        0
    };
    let available = legacy + prepaid;
    if available < cost {
        return Err(MarketError::InsufficientPoints {
            required: cost,
            available,
        });
    }
    let take_legacy = legacy.min(cost);
    let take_prepaid = cost - take_legacy;
    if take_legacy > 0 {
        tx.execute(
            "UPDATE ecosystem_wallets SET paid_points = paid_points - ?1, updated_at = ?2 WHERE user_id = ?3",
            params![take_legacy, now, user_id],
        )?;
        tx.execute(
            "INSERT INTO ecosystem_wallet_ledger (user_id, delta, kind, ref_id, note, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![user_id, -take_legacy, kind, ref_id, note, now],
        )?;
    }
    if take_prepaid > 0 && shared {
        let (bal, restricted): (i64, i64) = tx.query_row(
            "SELECT balance, COALESCE(non_withdrawable, 0) FROM points_accounts WHERE user_id = ?1",
            [user_id],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )?;
        let drop_restricted = restricted.min(take_prepaid);
        let iso_now = Utc::now().to_rfc3339();
        tx.execute(
            "UPDATE points_accounts SET balance = balance - ?1, paid_balance = paid_balance - ?1,
             non_withdrawable = non_withdrawable - ?2, updated_at = ?3 WHERE user_id = ?4 AND paid_balance >= ?1",
            params![take_prepaid, drop_restricted, iso_now, user_id],
        )?;
        tx.execute(
            "INSERT INTO points_ledger (user_id, delta, balance_after, reason, reference, created_at, meta)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                user_id,
                -take_prepaid,
                bal - take_prepaid,
                note,
                format!("cursor:{kind}:{ref_id}"),
                iso_now,
                serde_json::json!({ "kind": kind, "ref_id": ref_id }).to_string()
            ],
        )?;
    }
    Ok(available - cost)
}

/// Atomically credit points (creator 5% royalty or generation refund) into `ecosystem_wallets`.
fn credit_points_tx(
    tx: &rusqlite::Transaction<'_>,
    user_id: i64,
    amount: i64,
    kind: &str,
    ref_id: &str,
    note: &str,
) -> Result<(), MarketError> {
    if amount <= 0 {
        return Ok(());
    }
    let now = Utc::now().timestamp();
    tx.execute(
        "INSERT INTO ecosystem_wallets (user_id, paid_points, bonus_points, updated_at)
         VALUES (?1, 0, 0, ?2) ON CONFLICT(user_id) DO NOTHING",
        params![user_id, now],
    )?;
    tx.execute(
        "UPDATE ecosystem_wallets SET paid_points = paid_points + ?1, updated_at = ?2 WHERE user_id = ?3",
        params![amount, now, user_id],
    )?;
    tx.execute(
        "INSERT INTO ecosystem_wallet_ledger (user_id, delta, kind, ref_id, note, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![user_id, amount, kind, ref_id, note, now],
    )?;
    Ok(())
}

/// Calculate 5% creator royalty cleanly from TOML config (`royalty_bps = 500`).
pub(crate) fn compute_royalty(price_points: i64) -> i64 {
    if price_points <= 0 {
        return 0;
    }
    let rules = &cfg().market;
    let raw = (price_points.saturating_mul(rules.royalty_bps)) / 10_000;
    raw.max(rules.min_royalty_points).min(price_points)
}

pub(crate) fn pop_next_queued_job(store: &Store) -> Result<Option<QueuedJob>, MarketError> {
    let mut conn = store.lock_conn()?;
    let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let row: Option<QueuedJob> = tx
        .query_row(
            "SELECT job_id, user_id, prompt, style, reference_image_b64, cost_points
             FROM cursor_gen_jobs WHERE status = 'queued'
             ORDER BY priority DESC, created_at ASC LIMIT 1",
            [],
            |r| {
                Ok(QueuedJob {
                    job_id: r.get(0)?,
                    user_id: r.get(1)?,
                    prompt: r.get(2)?,
                    style: r.get(3)?,
                    reference_image_b64: r.get(4)?,
                    cost_points: r.get(5)?,
                })
            },
        )
        .optional()?;
    if let Some(ref job) = row {
        let now = Utc::now().timestamp();
        tx.execute(
            "UPDATE cursor_gen_jobs SET status = 'running', updated_at = ?1 WHERE job_id = ?2",
            params![now, job.job_id],
        )?;
    }
    tx.commit()?;
    Ok(row)
}

fn set_job_running(store: &Store, job_id: &str, node_id: &str) -> Result<(), MarketError> {
    let conn = store.lock_conn()?;
    conn.execute(
        "UPDATE cursor_gen_jobs SET status = 'running', worker_node = ?1, updated_at = ?2 WHERE job_id = ?3",
        params![node_id, Utc::now().timestamp(), job_id],
    )?;
    Ok(())
}

fn complete_job(
    store: &Store,
    job_id: &str,
    node_id: &str,
    result_json: &str,
) -> Result<(), MarketError> {
    let conn = store.lock_conn()?;
    conn.execute(
        "UPDATE cursor_gen_jobs SET status = 'completed', worker_node = ?1, result_json = ?2,
         reference_image_b64 = '', updated_at = ?3 WHERE job_id = ?4",
        params![node_id, result_json, Utc::now().timestamp(), job_id],
    )?;
    Ok(())
}

fn fail_and_refund_job(store: &Store, job: &QueuedJob, reason: &str) -> Result<(), MarketError> {
    let mut conn = store.lock_conn()?;
    let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let now = Utc::now().timestamp();
    let changed = tx.execute(
        "UPDATE cursor_gen_jobs SET status = 'failed', error_msg = ?1, reference_image_b64 = '', updated_at = ?2
         WHERE job_id = ?3 AND status != 'failed' AND status != 'completed'",
        params![reason, now, job.job_id],
    )?;
    if changed > 0 && job.cost_points > 0 {
        credit_points_tx(
            &tx,
            job.user_id,
            job.cost_points,
            "cursor_gen_refund",
            &job.job_id,
            "AI 鼠标皮肤生成异常自动全额退款",
        )?;
    }
    tx.commit()?;
    Ok(())
}

// ======================= HTTP Handlers =======================

async fn get_workers_status(State(st): State<AppState>) -> Json<ClusterStatusResponse> {
    let _ = ensure_tables(&st.store);
    Json(st.cursor_dispatcher.cluster_status(&st.store).await)
}

async fn post_create_gen_job(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CreateGenJobRequest>,
) -> Result<Json<GenJobResponse>, MarketError> {
    ensure_tables(&st.store)?;
    let user = resolve_optional_user_async(&st.store, &headers)
        .await?
        .ok_or(MarketError::Unauthorized)?;
    let prompt = req.prompt.trim();
    if prompt.len() < 2 || prompt.chars().count() > 240 {
        return Err(MarketError::BadRequest(
            "角色或宠物描述需在 2–240 字之间".into(),
        ));
    }
    let style = if cfg()
        .generator
        .allowed_styles
        .iter()
        .any(|s| s == &req.style)
    {
        req.style
    } else {
        "chibi_sticker".to_string()
    };
    if req.reference_image_b64.len() > 4 * 1024 * 1024 {
        return Err(MarketError::BadRequest("参考图片体积不能超过 3MB".into()));
    }

    let (tier, priority, cost) = if user.is_vip {
        (
            "vip",
            cfg().generator.vip_priority,
            cfg().generator.vip_gen_cost_points,
        )
    } else {
        (
            "standard",
            cfg().generator.standard_priority,
            cfg().generator.standard_gen_cost_points,
        )
    };
    let job_id = format!("cjob_{}", Uuid::new_v4().simple());
    let now = Utc::now().timestamp();

    let queue_position = {
        let mut conn = st.store.lock_conn()?;
        let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
        debit_points_tx(
            &tx,
            user.id,
            cost,
            "cursor_gen",
            &job_id,
            &format!(
                "AI 鼠标皮肤生成（{}通道）",
                if user.is_vip { "VIP优先" } else { "标准" }
            ),
        )?;
        tx.execute(
            "INSERT INTO cursor_gen_jobs (job_id, user_id, tier, priority, prompt, style, reference_image_b64, cost_points, status, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'queued', ?9, ?9)",
            params![job_id, user.id, tier, priority, prompt, style, req.reference_image_b64, cost, now],
        )?;
        let pos: i64 = tx.query_row(
            "SELECT COUNT(*) FROM cursor_gen_jobs
             WHERE status = 'queued' AND (priority > ?1 OR (priority = ?1 AND created_at <= ?2))",
            params![priority, now],
            |r| r.get(0),
        )?;
        tx.commit()?;
        pos
    };

    st.cursor_dispatcher.wake();
    Ok(Json(GenJobResponse {
        ok: true,
        job_id,
        status: "queued".to_string(),
        tier: tier.to_string(),
        priority,
        queue_position,
        cost_points: cost,
        worker_node: None,
        result: None,
        error: None,
    }))
}

struct JobRow {
    owner_id: i64,
    tier: String,
    priority: i64,
    cost_points: i64,
    status: String,
    worker_node: Option<String>,
    result_json: Option<String>,
    error: Option<String>,
    created_at: i64,
}

fn extract_job_preview(result_json: Option<&str>) -> (Option<String>, usize) {
    let Some(raw) = result_json else {
        return (None, 0);
    };
    let Ok(val) = serde_json::from_str::<serde_json::Value>(raw) else {
        return (None, 0);
    };
    let Some(slots) = val.get("slots").and_then(|s| s.as_object()) else {
        return (None, 0);
    };
    let slots_count = slots.len();
    let pick_first = |slot: &serde_json::Value| -> Option<String> {
        for key in ["frames_b64", "frames"] {
            if let Some(s) = slot
                .get(key)
                .and_then(|a| a.as_array())
                .and_then(|a| a.first())
                .and_then(|v| v.as_str())
            {
                if !s.is_empty() {
                    return Some(s.to_string());
                }
            }
        }
        None
    };
    let preview = slots
        .get("Arrow")
        .and_then(pick_first)
        .or_else(|| slots.values().find_map(pick_first));
    (preview, slots_count)
}

async fn get_my_gen_jobs(
    State(st): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<MyGenJobsResponse>, MarketError> {
    ensure_tables(&st.store)?;
    let user = resolve_optional_user_async(&st.store, &headers)
        .await?
        .ok_or(MarketError::Unauthorized)?;
    let conn = st.store.lock_conn()?;
    let mut stmt = conn.prepare(
        "SELECT job_id, prompt, style, status, tier, priority, cost_points, worker_node, result_json, error_msg, created_at, updated_at
         FROM cursor_gen_jobs
         WHERE user_id = ?1
         ORDER BY created_at DESC
         LIMIT 30",
    )?;
    let rows = stmt.query_map([user.id], |r| {
        Ok((
            r.get::<_, String>(0)?,
            r.get::<_, String>(1)?,
            r.get::<_, String>(2)?,
            r.get::<_, String>(3)?,
            r.get::<_, String>(4)?,
            r.get::<_, i64>(5)?,
            r.get::<_, i64>(6)?,
            r.get::<_, Option<String>>(7)?,
            r.get::<_, Option<String>>(8)?,
            r.get::<_, Option<String>>(9)?,
            r.get::<_, i64>(10)?,
            r.get::<_, i64>(11)?,
        ))
    })?;
    let mut jobs = Vec::new();
    for item in rows {
        let (
            job_id,
            prompt,
            style,
            status,
            tier,
            priority,
            cost_points,
            worker_node,
            result_json,
            error,
            created_at,
            updated_at,
        ) = item?;
        let queue_position = if status == "queued" {
            conn.query_row(
                "SELECT COUNT(*) FROM cursor_gen_jobs
                 WHERE status = 'queued' AND (priority > ?1 OR (priority = ?1 AND created_at <= ?2))",
                params![priority, created_at],
                |r| r.get(0),
            )?
        } else {
            0
        };
        let (preview_arrow_b64, slots_count) = extract_job_preview(result_json.as_deref());
        jobs.push(MyGenJobSummary {
            job_id,
            prompt,
            style,
            status,
            tier,
            queue_position,
            cost_points,
            worker_node,
            error,
            preview_arrow_b64,
            slots_count,
            created_at,
            updated_at,
        });
    }
    Ok(Json(MyGenJobsResponse { ok: true, jobs }))
}

async fn get_gen_job(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(job_id): Path<String>,
) -> Result<Json<GenJobResponse>, MarketError> {
    ensure_tables(&st.store)?;
    let user = resolve_optional_user_async(&st.store, &headers)
        .await?
        .ok_or(MarketError::Unauthorized)?;
    let conn = st.store.lock_conn()?;
    let row: Option<JobRow> = conn
        .query_row(
            "SELECT user_id, tier, priority, cost_points, status, worker_node, result_json, error_msg, created_at
             FROM cursor_gen_jobs WHERE job_id = ?1",
            [&job_id],
            |r| {
                Ok(JobRow {
                    owner_id: r.get(0)?,
                    tier: r.get(1)?,
                    priority: r.get(2)?,
                    cost_points: r.get(3)?,
                    status: r.get(4)?,
                    worker_node: r.get(5)?,
                    result_json: r.get(6)?,
                    error: r.get(7)?,
                    created_at: r.get(8)?,
                })
            },
        )
        .optional()?;
    let Some(j) = row else {
        return Err(MarketError::NotFound("生成任务"));
    };
    if j.owner_id != user.id {
        return Err(MarketError::NotFound("生成任务"));
    }
    let queue_position = if j.status == "queued" {
        conn.query_row(
            "SELECT COUNT(*) FROM cursor_gen_jobs
             WHERE status = 'queued' AND (priority > ?1 OR (priority = ?1 AND created_at <= ?2))",
            params![j.priority, j.created_at],
            |r| r.get(0),
        )?
    } else {
        0
    };
    let result = j.result_json.and_then(|s| serde_json::from_str(&s).ok());
    Ok(Json(GenJobResponse {
        ok: true,
        job_id,
        status: j.status,
        tier: j.tier,
        priority: j.priority,
        queue_position,
        cost_points: j.cost_points,
        worker_node: j.worker_node,
        result,
        error: j.error,
    }))
}

async fn post_publish_theme(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<PublishThemeRequest>,
) -> Result<Json<PublishThemeResponse>, MarketError> {
    ensure_tables(&st.store)?;
    let user = resolve_optional_user_async(&st.store, &headers)
        .await?
        .ok_or(MarketError::Unauthorized)?;
    if !req.attest_original {
        return Err(MarketError::BadRequest(
            "发布前请勾选原创/合规授权声明".into(),
        ));
    }
    let rules = &cfg().market;
    let title = req.title.trim();
    let desc = req.description.trim();
    if title.is_empty() || title.chars().count() > rules.max_title_len {
        return Err(MarketError::BadRequest(format!(
            "主题标题需 1–{} 字",
            rules.max_title_len
        )));
    }
    if desc.chars().count() > rules.max_desc_len {
        return Err(MarketError::BadRequest(format!(
            "简介不能超过 {} 字",
            rules.max_desc_len
        )));
    }
    if !rules.allowed_prices.contains(&req.price_points) {
        return Err(MarketError::BadRequest(
            "请选择合法的积分定价档位（0/5/10/20/50/100）".into(),
        ));
    }
    let slots_json = serde_json::to_string(&req.slots)
        .map_err(|_| MarketError::BadRequest("光标槽位数据格式无效".into()))?;
    if slots_json.len() > rules.max_slots_bytes || !req.slots.is_object() {
        return Err(MarketError::BadRequest(
            "光标包数据为空或超出 420KB 上限".into(),
        ));
    }
    let preview = req.preview_arrow_b64.trim();
    if preview.is_empty() || preview.len() > 65_000 {
        return Err(MarketError::BadRequest("预览图数据无效或过大".into()));
    }
    let clean_tags: Vec<String> = req
        .tags
        .into_iter()
        .map(|t| t.trim().chars().take(16).collect::<String>())
        .filter(|t| !t.is_empty())
        .take(rules.max_tags)
        .collect();
    let tags_json = serde_json::to_string(&clean_tags).unwrap_or_else(|_| "[]".into());
    let theme_id = format!("cth_{}", Uuid::new_v4().simple());
    let now = Utc::now().timestamp();

    let conn = st.store.lock_conn()?;
    conn.execute(
        "INSERT INTO cursor_market_themes
         (id, author_user_id, author_name, title, description, tags, price_points, preview_arrow_b64, slots_json, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
        params![
            theme_id,
            user.id,
            user.display_name,
            title,
            desc,
            tags_json,
            req.price_points,
            preview,
            slots_json,
            now
        ],
    )?;

    Ok(Json(PublishThemeResponse {
        ok: true,
        theme_id,
        price_points: req.price_points,
        royalty_bps: rules.royalty_bps,
        message: "已发布至社区鼠标商店！每次他人积分下载你将自动获得 5% 积分分成".into(),
    }))
}

async fn get_market_list(
    State(st): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<MarketListQuery>,
) -> Result<Json<MarketListResponse>, MarketError> {
    ensure_tables(&st.store)?;
    let viewer = resolve_optional_user_async(&st.store, &headers).await?;
    let viewer_id = viewer.as_ref().map(|u| u.id).unwrap_or(-1);
    let sort = query.sort.as_deref().unwrap_or("hot");
    let q = query.q.unwrap_or_default().trim().to_lowercase();

    let conn = st.store.lock_conn()?;
    let order_sql = match sort {
        "new" => "t.created_at DESC",
        "free" => "t.downloads_count DESC, t.created_at DESC",
        "mine" | "owned" => "t.created_at DESC",
        _ => "t.downloads_count DESC, t.created_at DESC",
    };
    let where_sql = match sort {
        "free" => "t.status = 'published' AND t.price_points = 0",
        "mine" => "t.status = 'published' AND t.author_user_id = ?1",
        "owned" => "t.status = 'published' AND (?1 > 0) AND (t.author_user_id = ?1 OR EXISTS(SELECT 1 FROM cursor_market_downloads d WHERE d.theme_id = t.id AND d.buyer_user_id = ?1))",
        _ => "t.status = 'published'",
    };
    let sql = format!(
        "SELECT t.id, t.author_user_id, t.author_name, t.title, t.description, t.tags,
                t.price_points, t.preview_arrow_b64, t.downloads_count, t.royalty_earned_points, t.created_at,
                EXISTS(SELECT 1 FROM cursor_market_downloads d WHERE d.theme_id = t.id AND d.buyer_user_id = ?1)
         FROM cursor_market_themes t
         WHERE {where_sql}
         ORDER BY {order_sql}
         LIMIT 1000"
    );
    let mut stmt = conn.prepare(&sql)?;
    let rows = stmt.query_map([viewer_id], |r| {
        let author_id: i64 = r.get(1)?;
        let tags_raw: String = r.get(5)?;
        let price: i64 = r.get(6)?;
        let owned_dl: bool = r.get(11)?;
        Ok(MarketThemeCard {
            id: r.get(0)?,
            author_name: r.get(2)?,
            is_mine: viewer_id > 0 && author_id == viewer_id,
            already_owned: (viewer_id > 0 && author_id == viewer_id) || owned_dl || price == 0,
            title: r.get(3)?,
            description: r.get(4)?,
            tags: serde_json::from_str(&tags_raw).unwrap_or_default(),
            price_points: price,
            royalty_points: compute_royalty(price),
            preview_arrow_b64: r.get(7)?,
            downloads_count: r.get(8)?,
            royalty_earned_points: r.get(9)?,
            created_at: r.get(10)?,
        })
    })?;

    let mut themes = Vec::new();
    for item in rows {
        let card = item?;
        if !q.is_empty() {
            let hay = format!(
                "{} {} {} {}",
                card.title.to_lowercase(),
                card.description.to_lowercase(),
                card.author_name.to_lowercase(),
                card.tags.join(" ").to_lowercase()
            );
            if !hay.contains(&q) {
                continue;
            }
        }
        themes.push(card);
    }

    let creator_summary = if viewer_id > 0 {
        let (cnt, dls, roy): (i64, i64, i64) = conn.query_row(
            "SELECT COUNT(*), COALESCE(SUM(downloads_count),0), COALESCE(SUM(royalty_earned_points),0)
             FROM cursor_market_themes WHERE author_user_id = ?1 AND status = 'published'",
            [viewer_id],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )?;
        Some(CreatorSummary {
            published_count: cnt,
            total_downloads: dls,
            total_royalty_earned: roy,
        })
    } else {
        None
    };

    Ok(Json(MarketListResponse {
        ok: true,
        royalty_bps: cfg().market.royalty_bps,
        royalty_percent: (cfg().market.royalty_bps as f64) / 100.0,
        themes,
        creator_summary,
    }))
}

async fn post_download_theme(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(theme_id): Path<String>,
) -> Result<Json<DownloadThemeResponse>, MarketError> {
    ensure_tables(&st.store)?;
    let viewer = resolve_optional_user_async(&st.store, &headers).await?;
    let mut conn = st.store.lock_conn()?;
    let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;

    let row: Option<(i64, String, i64, String)> = tx
        .query_row(
            "SELECT author_user_id, title, price_points, slots_json
             FROM cursor_market_themes WHERE id = ?1 AND status = 'published'",
            [&theme_id],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
        )
        .optional()?;
    let Some((author_id, title, price_points, slots_json)) = row else {
        return Err(MarketError::NotFound("社区鼠标主题"));
    };
    let slots: serde_json::Value = serde_json::from_str(&slots_json)
        .map_err(|_| MarketError::Unavailable("主题数据损坏".into()))?;

    // Free themes allow anonymous instant download without spending points!
    if price_points == 0 {
        tx.execute(
            "UPDATE cursor_market_themes SET downloads_count = downloads_count + 1 WHERE id = ?1",
            [&theme_id],
        )?;
        let remaining = if let Some(ref u) = viewer {
            query_spendable_points(&tx, u.id)?
        } else {
            0
        };
        tx.commit()?;
        return Ok(Json(DownloadThemeResponse {
            ok: true,
            theme_id,
            title,
            already_owned: true,
            price_paid: 0,
            royalty_paid: 0,
            remaining_points: remaining,
            slots,
        }));
    }

    let buyer = viewer.ok_or(MarketError::Unauthorized)?;
    // Idempotent check: author downloading own theme or buyer re-downloading is FREE!
    let prev_bought: bool = tx.query_row(
        "SELECT EXISTS(SELECT 1 FROM cursor_market_downloads WHERE theme_id = ?1 AND buyer_user_id = ?2)",
        params![&theme_id, buyer.id],
        |r| r.get(0),
    )?;
    if buyer.id == author_id || prev_bought {
        let remaining = query_spendable_points(&tx, buyer.id)?;
        tx.commit()?;
        return Ok(Json(DownloadThemeResponse {
            ok: true,
            theme_id,
            title,
            already_owned: true,
            price_paid: 0,
            royalty_paid: 0,
            remaining_points: remaining,
            slots,
        }));
    }

    // Atomic settlement: debit buyer -> credit 5% royalty to author -> record download!
    let remaining = debit_points_tx(
        &tx,
        buyer.id,
        price_points,
        "cursor_market_buy",
        &theme_id,
        &format!("下载社区鼠标主题《{title}》"),
    )?;
    let royalty = compute_royalty(price_points);
    if royalty > 0 {
        credit_points_tx(
            &tx,
            author_id,
            royalty,
            "cursor_royalty",
            &format!("{theme_id}:u{}", buyer.id),
            &format!("社区鼠标主题《{title}》5% 原作者积分分成"),
        )?;
    }
    let now = Utc::now().timestamp();
    tx.execute(
        "INSERT INTO cursor_market_downloads (theme_id, buyer_user_id, price_paid, royalty_paid, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5)",
        params![&theme_id, buyer.id, price_points, royalty, now],
    )?;
    tx.execute(
        "UPDATE cursor_market_themes
         SET downloads_count = downloads_count + 1, royalty_earned_points = royalty_earned_points + ?1
         WHERE id = ?2",
        params![royalty, &theme_id],
    )?;
    tx.commit()?;

    Ok(Json(DownloadThemeResponse {
        ok: true,
        theme_id,
        title,
        already_owned: false,
        price_paid: price_points,
        royalty_paid: royalty,
        remaining_points: remaining,
        slots,
    }))
}

pub(crate) fn router() -> Router<AppState> {
    Router::new()
        .route("/api/v1/cursors/workers/status", get(get_workers_status))
        .route(
            "/api/v1/cursors/jobs",
            get(get_my_gen_jobs).post(post_create_gen_job),
        )
        .route("/api/v1/cursors/jobs/{job_id}", get(get_gen_job))
        .route("/api/v1/cursors/market", get(get_market_list))
        .route("/api/v1/cursors/market/publish", post(post_publish_theme))
        .route(
            "/api/v1/cursors/market/{theme_id}/download",
            post(post_download_theme),
        )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::config::AppConfig;
    use crate::routes::build_router;
    use axum::body::Body;
    use axum::http::Request;
    use http_body_util::BodyExt;
    use tower::ServiceExt;

    fn test_app() -> (AppState, Router) {
        let dir = tempfile::tempdir().expect("tempdir");
        let db = dir.keep().join("cursor-market-test.db");
        let store = Store::open(db.to_str().expect("path")).expect("open");
        ensure_tables(&store).expect("tables");
        let state = AppState::new(store, Arc::new(AppConfig::default()));
        let app = build_router(state.clone());
        (state, app)
    }

    fn seed_user(store: &Store, name: &str, email: &str, paid_points: i64) -> (i64, String) {
        let user = store
            .create_user(name, email, 100, 30, "starter")
            .expect("create user");
        if paid_points > 0 {
            let mut conn = store.lock_conn().expect("lock");
            let tx = conn.transaction().expect("tx");
            credit_points_tx(&tx, user.id, paid_points, "seed", "seed", "seed").expect("credit");
            tx.commit().expect("commit");
        }
        (user.id, user.sub_token)
    }

    #[tokio::test]
    async fn atomic_five_percent_royalty_and_idempotent_redownload() {
        let (state, app) = test_app();
        let (author_id, author_tok) = seed_user(&state.store, "creator1", "c1@test.dev", 0);
        let (buyer_id, buyer_tok) = seed_user(&state.store, "buyer1", "b1@test.dev", 150);

        // 1. Author publishes a 100-point theme
        let pub_body = serde_json::json!({
            "title": "AI 星空布偶猫",
            "description": "原创 4 动作动态光标",
            "tags": ["布偶猫", "AI精绘"],
            "price_points": 100,
            "preview_arrow_b64": "iVBORw0KGgo=",
            "slots": { "Arrow": { "frames_b64": ["iVBORw0KGgo="], "hotX": 1, "hotY": 1, "delayMs": 320 } },
            "attest_original": true
        });
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/cursors/market/publish")
                    .header("authorization", format!("Bearer {author_tok}"))
                    .header("content-type", "application/json")
                    .body(Body::from(pub_body.to_string()))
                    .expect("req"),
            )
            .await
            .expect("resp");
        assert_eq!(res.status(), StatusCode::OK);
        let pub_json: serde_json::Value =
            serde_json::from_slice(&res.into_body().collect().await.expect("b").to_bytes())
                .expect("j");
        let theme_id = pub_json["theme_id"].as_str().expect("id").to_string();
        assert_eq!(pub_json["royalty_bps"], 500);

        // 2. Buyer downloads -> pays 100, author earns exact 5% = 5 points!
        let dl1 = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri(format!("/api/v1/cursors/market/{theme_id}/download"))
                    .header("authorization", format!("Bearer {buyer_tok}"))
                    .body(Body::empty())
                    .expect("req"),
            )
            .await
            .expect("resp");
        assert_eq!(dl1.status(), StatusCode::OK);
        let dl1_json: serde_json::Value =
            serde_json::from_slice(&dl1.into_body().collect().await.expect("b").to_bytes())
                .expect("j");
        assert_eq!(dl1_json["price_paid"], 100);
        assert_eq!(dl1_json["royalty_paid"], 5);
        assert_eq!(dl1_json["remaining_points"], 50);

        // Verify balances in DB
        {
            let conn = state.store.lock_conn().expect("lock");
            assert_eq!(query_spendable_points(&conn, buyer_id).expect("b"), 50);
            assert_eq!(query_spendable_points(&conn, author_id).expect("a"), 5);
        }

        // 3. Re-download by same buyer is FREE & idempotent (0 extra charge, 0 extra royalty)
        let dl2 = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri(format!("/api/v1/cursors/market/{theme_id}/download"))
                    .header("authorization", format!("Bearer {buyer_tok}"))
                    .body(Body::empty())
                    .expect("req"),
            )
            .await
            .expect("resp");
        assert_eq!(dl2.status(), StatusCode::OK);
        let dl2_json: serde_json::Value =
            serde_json::from_slice(&dl2.into_body().collect().await.expect("b").to_bytes())
                .expect("j");
        assert_eq!(dl2_json["already_owned"], true);
        assert_eq!(dl2_json["price_paid"], 0);
        assert_eq!(dl2_json["royalty_paid"], 0);

        // 4. Author downloading own theme earns 0 self-royalty
        let dl_self = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri(format!("/api/v1/cursors/market/{theme_id}/download"))
                    .header("authorization", format!("Bearer {author_tok}"))
                    .body(Body::empty())
                    .expect("req"),
            )
            .await
            .expect("resp");
        assert_eq!(dl_self.status(), StatusCode::OK);
        let self_json: serde_json::Value =
            serde_json::from_slice(&dl_self.into_body().collect().await.expect("b").to_bytes())
                .expect("j");
        assert_eq!(self_json["royalty_paid"], 0);
    }

    #[tokio::test]
    async fn vip_priority_queue_jumps_ahead_of_standard_jobs() {
        let (state, _app) = test_app();
        let (std_id, _) = seed_user(&state.store, "std", "std@test.dev", 0);
        let (vip_id, _) = seed_user(&state.store, "vip", "vip@test.dev", 100);
        {
            let conn = state.store.lock_conn().expect("lock");
            conn.execute(
                "INSERT INTO cursor_gen_jobs (job_id, user_id, tier, priority, prompt, style, cost_points, status, created_at, updated_at)
                 VALUES ('job_std_1', ?1, 'standard', 10, 'cat', 'chibi_sticker', 10, 'queued', 1000, 1000)",
                [std_id],
            )
            .expect("std");
            conn.execute(
                "INSERT INTO cursor_gen_jobs (job_id, user_id, tier, priority, prompt, style, cost_points, status, created_at, updated_at)
                 VALUES ('job_vip_2', ?1, 'vip', 100, 'corgi', 'chibi_sticker', 5, 'queued', 1050, 1050)",
                [vip_id],
            )
            .expect("vip");
        }
        // Even though job_vip_2 arrived 50s later, VIP priority=100 MUST pop first!
        let first = pop_next_queued_job(&state.store)
            .expect("pop1")
            .expect("some1");
        assert_eq!(first.job_id, "job_vip_2");
        let second = pop_next_queued_job(&state.store)
            .expect("pop2")
            .expect("some2");
        assert_eq!(second.job_id, "job_std_1");
    }

    #[tokio::test]
    async fn my_gen_jobs_returns_only_own_jobs_with_arrow_preview() {
        let (state, app) = test_app();
        let (alice_id, alice_tok) = seed_user(&state.store, "alice", "alice@test.dev", 50);
        let (bob_id, _) = seed_user(&state.store, "bob", "bob@test.dev", 50);
        {
            let conn = state.store.lock_conn().expect("lock");
            conn.execute(
                "INSERT INTO cursor_gen_jobs (job_id, user_id, tier, priority, prompt, style, cost_points, status, result_json, created_at, updated_at)
                 VALUES ('job_alice_1', ?1, 'vip', 100, '粉发少女', 'chibi_sticker', 5, 'completed',
                         '{\"slots\":{\"Arrow\":{\"frames_b64\":[\"iVBORw0KGgo=\"]},\"Wait\":{\"frames_b64\":[\"a\",\"b\"]}}}', 2000, 2040)",
                [alice_id],
            )
            .expect("alice job");
            conn.execute(
                "INSERT INTO cursor_gen_jobs (job_id, user_id, tier, priority, prompt, style, cost_points, status, created_at, updated_at)
                 VALUES ('job_bob_1', ?1, 'standard', 10, 'secret bob', 'pixel_16bit', 10, 'queued', 2010, 2010)",
                [bob_id],
            )
            .expect("bob job");
        }
        // Anonymous gets 401
        let anon = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri("/api/v1/cursors/jobs")
                    .body(Body::empty())
                    .expect("req"),
            )
            .await
            .expect("resp");
        assert_eq!(anon.status(), StatusCode::UNAUTHORIZED);

        // Alice sees only her own job + extracted Arrow preview
        let resp = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri("/api/v1/cursors/jobs")
                    .header("authorization", format!("Bearer {alice_tok}"))
                    .body(Body::empty())
                    .expect("req"),
            )
            .await
            .expect("resp");
        assert_eq!(resp.status(), StatusCode::OK);
        let body: serde_json::Value =
            serde_json::from_slice(&resp.into_body().collect().await.expect("b").to_bytes())
                .expect("j");
        let jobs = body["jobs"].as_array().expect("jobs arr");
        assert_eq!(jobs.len(), 1);
        assert_eq!(jobs[0]["job_id"], "job_alice_1");
        assert_eq!(jobs[0]["preview_arrow_b64"], "iVBORw0KGgo=");
        assert_eq!(jobs[0]["slots_count"], 2);
    }

    #[test]
    fn royalty_math_matches_5_percent_with_1pt_floor() {
        assert_eq!(compute_royalty(0), 0);
        assert_eq!(compute_royalty(5), 1);
        assert_eq!(compute_royalty(10), 1);
        assert_eq!(compute_royalty(20), 1);
        assert_eq!(compute_royalty(50), 2);
        assert_eq!(compute_royalty(100), 5);
    }
}
