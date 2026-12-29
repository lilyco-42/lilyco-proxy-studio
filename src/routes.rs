use crate::clash::{
    detect_sub_format, format_subscription_userinfo, render_base64_uris,
    render_clash_yaml_with_rules, render_singbox_json_with_rules, rule_provider_url, SubFormat,
    SubscriptionRenderOptions,
};
use crate::commerce::{AuditLogRecord, GiftCardRecord, ReferralSummary, TicketRecord};
use crate::config::AppConfig;
use crate::email_auth::{self, EmailAuth};
use crate::health_probe::{HealthTracker, NodeProbeResult};
use crate::store::{
    AdminOverview, AnnouncementRecord, CouponRecord, LegacyUserImport, NodeRecord, OrderRecord,
    PlanRecord, Store, StoreError, UserRecord,
};
use crate::{cursor_market, ecosystem_wallet, password_auth, resource_account};
use axum::extract::{ConnectInfo, DefaultBodyLimit, Path, Query, Request, State};
use axum::http::{header, HeaderMap, HeaderValue, Method, StatusCode};
use axum::middleware::{self, Next};
use axum::response::{Html, IntoResponse, Response};
use axum::routing::{get, post, put};
use axum::{Json, Router};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::Path as FsPath;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Instant;
use tower_http::compression::CompressionLayer;
use tower_http::cors::CorsLayer;
use tower_http::services::{ServeDir, ServeFile};
use utoipa::{OpenApi, ToSchema};

#[derive(Default)]
pub struct ApiEvolutionMetrics {
    pub legacy_sub_hits: AtomicU64,
    pub legacy_quality_hits: AtomicU64,
    pub legacy_announcements_hits: AtomicU64,
    pub modern_v1_hits: AtomicU64,
}

/// 轻量化商业风控引擎：按 IP 滑动窗口防批量注册刷号与恶意刷单，拦截记录自动落盘 `audit_logs`。
pub struct RiskGuard {
    register_per_hour: u32,
    checkout_per_hour: u32,
    reg_buckets: Mutex<HashMap<String, (Instant, u32)>>,
    checkout_buckets: Mutex<HashMap<String, (Instant, u32)>>,
    pub blocked_total: AtomicU64,
}

impl RiskGuard {
    pub fn new(register_per_hour: u32, checkout_per_hour: u32) -> Self {
        Self {
            register_per_hour: register_per_hour.max(1),
            checkout_per_hour: checkout_per_hour.max(1),
            reg_buckets: Mutex::new(HashMap::new()),
            checkout_buckets: Mutex::new(HashMap::new()),
            blocked_total: AtomicU64::new(0),
        }
    }

    fn check_bucket(
        buckets: &Mutex<HashMap<String, (Instant, u32)>>,
        key: &str,
        limit: u32,
    ) -> bool {
        let Ok(mut map) = buckets.lock() else {
            return true;
        };
        let now = Instant::now();
        if map.len() > 10_000 {
            map.retain(|_, (start, _)| now.duration_since(*start).as_secs() < 3600);
        }
        let entry = map.entry(key.to_string()).or_insert((now, 0));
        if now.duration_since(entry.0).as_secs() >= 3600 {
            *entry = (now, 1);
            true
        } else if entry.1 < limit {
            entry.1 += 1;
            true
        } else {
            false
        }
    }

    pub fn allow_register(&self, ip: &str) -> bool {
        let ok = Self::check_bucket(&self.reg_buckets, ip, self.register_per_hour);
        if !ok {
            self.blocked_total.fetch_add(1, Ordering::Relaxed);
        }
        ok
    }

    pub fn allow_checkout(&self, ip: &str) -> bool {
        let ok = Self::check_bucket(&self.checkout_buckets, ip, self.checkout_per_hour);
        if !ok {
            self.blocked_total.fetch_add(1, Ordering::Relaxed);
        }
        ok
    }
}

#[derive(Clone)]
pub struct AppState {
    pub store: Store,
    pub config: Arc<AppConfig>,
    pub limiter: Arc<RateLimiter>,
    pub health: HealthTracker,
    pub evolution: Arc<ApiEvolutionMetrics>,
    pub risk: Arc<RiskGuard>,
    pub(crate) memberships: Arc<crate::account_admin::members::Cache>,
    pub(crate) email_auth: Option<Arc<EmailAuth>>,
    pub(crate) password_policy: Arc<password_auth::Policy>,
    pub cursor_dispatcher: cursor_market::CursorDispatcher,
}

impl AppState {
    pub fn new(store: Store, config: Arc<AppConfig>) -> Self {
        let limit = config.rate_limit_per_min;
        Self {
            store,
            config,
            limiter: Arc::new(RateLimiter::new(limit)),
            health: HealthTracker::new(),
            evolution: Arc::new(ApiEvolutionMetrics::default()),
            risk: Arc::new(RiskGuard::new(5, 15)),
            memberships: Default::default(),
            email_auth: EmailAuth::from_env().map(Arc::new),
            password_policy: Arc::new(password_auth::Policy::load()),
            cursor_dispatcher: cursor_market::CursorDispatcher::from_env(),
        }
    }
}

pub struct RateLimiter {
    limit_per_min: u32,
    buckets: Mutex<HashMap<String, (Instant, u32)>>,
}

impl RateLimiter {
    pub fn new(limit_per_min: u32) -> Self {
        Self {
            limit_per_min: limit_per_min.max(1),
            buckets: Mutex::new(HashMap::new()),
        }
    }

    pub fn allow(&self, key: &str) -> bool {
        let Ok(mut map) = self.buckets.lock() else {
            return true;
        };
        let now = Instant::now();
        if map.len() > 10_000 {
            map.retain(|_, (start, _)| now.duration_since(*start).as_secs() < 60);
        }
        let entry = map.entry(key.to_string()).or_insert((now, 0));
        if now.duration_since(entry.0).as_secs() >= 60 {
            *entry = (now, 1);
            true
        } else if entry.1 < self.limit_per_min {
            entry.1 += 1;
            true
        } else {
            false
        }
    }
}

#[derive(Debug, Serialize, ToSchema)]
pub struct ApiErrorBody {
    pub ok: bool,
    pub code: &'static str,
    pub message: String,
    pub hint: String,
}

fn err_resp(status: StatusCode, code: &'static str, message: String, hint: &str) -> Response {
    (
        status,
        Json(ApiErrorBody {
            ok: false,
            code,
            message,
            hint: hint.to_string(),
        }),
    )
        .into_response()
}

pub(crate) fn map_store_error(err: StoreError) -> Response {
    map_store_err(err)
}

pub(crate) fn check_admin_access(headers: &HeaderMap, st: &AppState) -> Result<(), Box<Response>> {
    if !headers.contains_key("x-lilyco-admin") {
        return check_admin(headers, &st.config);
    }
    resource_account::authorize_admin(st, headers).map_err(|status| {
        Box::new(err_resp(
            status,
            "E_ADMIN_SESSION",
            "Administrator session required".into(),
            "Login with an authorized Lilyco account",
        ))
    })
}

pub(crate) fn check_admin_token(headers: &HeaderMap, cfg: &AppConfig) -> Result<(), Box<Response>> {
    check_admin(headers, cfg)
}

fn map_store_err(err: StoreError) -> Response {
    match err {
        StoreError::NotFound(what) => err_resp(
            StatusCode::NOT_FOUND,
            "E_NOT_FOUND",
            format!("{what} not found"),
            "Verify the ID, order number, or subscription token",
        ),
        StoreError::Validation(msg) => err_resp(
            StatusCode::BAD_REQUEST,
            "E_VALIDATION",
            msg,
            "Check request payload fields",
        ),
        StoreError::Conflict(msg) => err_resp(
            StatusCode::CONFLICT,
            "E_CONFLICT",
            msg,
            "Operation is idempotent and cannot be replayed",
        ),
        other => err_resp(
            StatusCode::INTERNAL_SERVER_ERROR,
            "E_STORE",
            other.to_string(),
            "Inspect server database permissions and logs",
        ),
    }
}

/// 常量时间字节比较，防止时序侧信道攻击。
fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (x, y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

/// Fail-closed 管理员鉴权：未配置有效令牌时拒绝一切管理请求。
fn check_admin(headers: &HeaderMap, cfg: &AppConfig) -> Result<(), Box<Response>> {
    let expected = cfg.admin_token.trim();
    if expected.is_empty() {
        return Err(Box::new(err_resp(
            StatusCode::UNAUTHORIZED,
            "E_ADMIN_UNAUTHORIZED",
            "admin token not configured".into(),
            "Configure PROXY_STUDIO_ADMIN_TOKEN",
        )));
    }
    let got_header = headers
        .get("x-admin-token")
        .and_then(|v| v.to_str().ok())
        .or_else(|| {
            headers
                .get(header::AUTHORIZATION)
                .and_then(|v| v.to_str().ok())
                .and_then(|s| s.strip_prefix("Bearer "))
        });
    match got_header {
        Some(tok) if constant_time_eq(tok.as_bytes(), expected.as_bytes()) => Ok(()),
        _ => Err(Box::new(err_resp(
            StatusCode::UNAUTHORIZED,
            "E_ADMIN_UNAUTHORIZED",
            "missing or invalid admin token".into(),
            "Pass X-Admin-Token or Authorization: Bearer <token>",
        ))),
    }
}

async fn security_and_ratelimit_middleware(
    State(st): State<AppState>,
    req: Request,
    next: Next,
) -> Response {
    let path = req.uri().path().to_string();
    let is_trusted_admin = check_admin(req.headers(), &st.config).is_ok()
        || req
            .uri()
            .query()
            .and_then(|q| {
                q.split('&')
                    .find_map(|kv| kv.strip_prefix("token="))
                    .map(|t| {
                        constant_time_eq(t.as_bytes(), st.config.admin_token.trim().as_bytes())
                    })
            })
            .unwrap_or(false);

    let client_key = req
        .headers()
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.split(',').next())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .or_else(|| {
            req.extensions()
                .get::<ConnectInfo<std::net::SocketAddr>>()
                .map(|ci| ci.0.ip().to_string())
        })
        .unwrap_or_else(|| "local".to_string());

    let is_api_or_sub = path.starts_with("/api/")
        || path.starts_with("/sub/")
        || path.starts_with("/studio/api/")
        || path.starts_with("/panel/api/");

    if !is_trusted_admin && is_api_or_sub && !st.limiter.allow(&client_key) {
        return err_resp(
            StatusCode::TOO_MANY_REQUESTS,
            "E_RATE_LIMITED",
            "rate limit exceeded".into(),
            "Slow down and retry in a few seconds",
        );
    }

    // 风控引擎：按 IP 拦截批量注册刷号与恶意刷单
    if !is_trusted_admin && req.method() == Method::POST {
        if matches!(
            path.as_str(),
            "/api/v1/auth/register" | "/api/v1/auth/email/code"
        ) && !st.risk.allow_register(&client_key)
        {
            st.store
                .record_audit("risk.blocked", &client_key, "register hourly cap exceeded");
            return err_resp(
                StatusCode::TOO_MANY_REQUESTS,
                "E_RISK_BLOCKED",
                "too many registrations from this IP; try again later".into(),
                "Anti-abuse protection active (5 registrations/hour/IP)",
            );
        }
        if path == "/api/v1/orders/checkout" && !st.risk.allow_checkout(&client_key) {
            st.store
                .record_audit("risk.blocked", &client_key, "checkout hourly cap exceeded");
            return err_resp(
                StatusCode::TOO_MANY_REQUESTS,
                "E_RISK_BLOCKED",
                "too many pending orders from this IP; complete or cancel existing orders first"
                    .into(),
                "Anti-abuse protection active (15 checkouts/hour/IP)",
            );
        }
    }

    let private_route = is_api_or_sub
        || path == "/account"
        || path.starts_with("/account/")
        || (path == "/" && req.uri().query().is_some());
    let mut resp = next.run(req).await;
    let headers = resp.headers_mut();
    headers.insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    headers.insert(header::X_FRAME_OPTIONS, HeaderValue::from_static("DENY"));
    headers.insert(
        header::REFERRER_POLICY,
        HeaderValue::from_static("no-referrer"),
    );
    if private_route {
        headers.insert(
            header::HeaderName::from_static("x-robots-tag"),
            HeaderValue::from_static("noindex, nofollow"),
        );
    }
    if is_api_or_sub {
        headers.insert(
            header::CACHE_CONTROL,
            HeaderValue::from_static(if path.starts_with("/api/v1/admin/accounts") {
                "private, no-store"
            } else {
                "no-store"
            }),
        );
    } else if path.starts_with("/assets/") {
        headers.insert(
            header::CACHE_CONTROL,
            HeaderValue::from_static("public, max-age=31536000, immutable"),
        );
    }

    // RFC 8594 / RFC 9745 渐进式 API 演进：老接口 100% 保持可用，同时下发标准 Deprecation + Sunset + Link 迁移指引并记录调用量。
    if let Some(successor) = legacy_successor_for_path(&path, &st.evolution) {
        headers.insert(
            header::HeaderName::from_static("deprecation"),
            HeaderValue::from_static("true"),
        );
        headers.insert(
            header::HeaderName::from_static("sunset"),
            HeaderValue::from_static("Wed, 31 Dec 2026 23:59:59 GMT"),
        );
        if let Ok(link_val) =
            HeaderValue::from_str(&format!("<{successor}>; rel=\"successor-version\""))
        {
            headers.insert(header::LINK, link_val);
        }
        if let Ok(hint_val) = HeaderValue::from_str(&format!(
            "Gradual migration: prefer {successor} (OpenAPI 3.1 at /docs)"
        )) {
            headers.insert(
                header::HeaderName::from_static("x-api-migration-hint"),
                hint_val,
            );
        }
    } else if path.starts_with("/api/v1/") {
        st.evolution.modern_v1_hits.fetch_add(1, Ordering::Relaxed);
    }
    resp
}

fn legacy_successor_for_path(path: &str, metrics: &ApiEvolutionMetrics) -> Option<&'static str> {
    if path.starts_with("/studio/api/sub/")
        || path.starts_with("/api/sub/")
        || path.starts_with("/panel/api/sub/")
    {
        metrics.legacy_sub_hits.fetch_add(1, Ordering::Relaxed);
        Some("/api/v1/subscriptions/{token}")
    } else if path == "/api/proxy/quality" || path == "/studio/api/proxy/quality" {
        metrics.legacy_quality_hits.fetch_add(1, Ordering::Relaxed);
        Some("/api/v1/nodes/quality")
    } else if path == "/api/announcements" {
        metrics
            .legacy_announcements_hits
            .fetch_add(1, Ordering::Relaxed);
        Some("/api/v1/announcements")
    } else {
        None
    }
}

#[derive(Debug, Serialize, ToSchema)]
pub struct HealthResponse {
    pub ok: bool,
    pub service: &'static str,
    pub version: &'static str,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct SubscriberPortal {
    pub subscriptions: Vec<crate::subscriptions::SubscriptionLine>,
    pub user: UserRecord,
    pub used_bytes: i64,
    pub remaining_bytes: i64,
    pub usage_pct: f64,
    pub subscription_userinfo: String,
    pub sub_path: String,
    pub orders: Vec<OrderRecord>,
    pub referral: ReferralSummary,
    pub tickets: Vec<TicketRecord>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct RegisterRequest {
    pub username: String,
    #[serde(default)]
    pub email: String,
    #[serde(default)]
    pub invite_code: Option<String>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct BatchGiftCardRequest {
    pub count: i64,
    pub traffic_gb: i64,
    pub duration_days: i64,
    #[serde(default)]
    pub plan_name: String,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct RedeemGiftCardRequest {
    pub sub_token: String,
    pub code: String,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct CreateTicketRequest {
    pub sub_token: String,
    pub subject: String,
    pub message: String,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct ReplyTicketRequest {
    pub reply: String,
    #[serde(default = "default_answered")]
    pub status: String,
}

fn default_answered() -> String {
    "answered".to_string()
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct CheckoutRequest {
    pub sub_token: String,
    pub plan_code: String,
    #[serde(default)]
    pub coupon_code: Option<String>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct CreatePlanRequest {
    pub code: String,
    pub name: String,
    #[serde(default)]
    pub tagline: String,
    pub price_cny: f64,
    pub traffic_gb: i64,
    pub duration_days: i64,
    #[serde(default)]
    pub speed_limit_mbps: i64,
    #[serde(default)]
    pub featured: bool,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct UpdatePlanRequest {
    pub name: Option<String>,
    pub tagline: Option<String>,
    pub price_cny: Option<f64>,
    pub traffic_gb: Option<i64>,
    pub duration_days: Option<i64>,
    pub speed_limit_mbps: Option<i64>,
    pub featured: Option<bool>,
    pub enabled: Option<bool>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct CreateCouponRequest {
    pub code: String,
    #[serde(default = "default_discount_type")]
    pub discount_type: String,
    pub discount_value: f64,
    #[serde(default = "default_max_uses")]
    pub max_uses: i64,
}

fn default_discount_type() -> String {
    "percent".to_string()
}
fn default_max_uses() -> i64 {
    100
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct CreateAnnouncementRequest {
    pub title: String,
    pub body: String,
    #[serde(default = "default_ann_level")]
    pub level: String,
    #[serde(default = "default_true")]
    pub pinned: bool,
}

fn default_ann_level() -> String {
    "info".to_string()
}
fn default_true() -> bool {
    true
}

#[derive(Debug, Serialize, ToSchema)]
pub struct ConfirmOrderResponse {
    pub order: OrderRecord,
    pub user: UserRecord,
    pub subscription_userinfo: String,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct CreateUserRequest {
    pub username: String,
    #[serde(default)]
    pub email: String,
    pub traffic_gb: i64,
    pub duration_days: i64,
    #[serde(default = "default_plan_label")]
    pub plan_name: String,
}

fn default_plan_label() -> String {
    "自定义套餐".to_string()
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct UpdateUserRequest {
    pub total_gb: Option<i64>,
    pub add_days: Option<i64>,
    pub enabled: Option<bool>,
    #[serde(default)]
    pub reset_traffic: bool,
    pub plan_name: Option<String>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct TrafficReportRequest {
    pub uuid_or_token: String,
    #[serde(default)]
    pub upload_bytes: i64,
    #[serde(default)]
    pub download_bytes: i64,
    #[serde(default = "default_multiplier")]
    pub multiplier: f64,
}

#[derive(Debug, Deserialize)]
pub struct SubQuery {
    pub format: Option<String>,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct SyncUserItem {
    pub username: String,
    pub uuid: String,
    pub speed_limit_mbps: i64,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct ToggleNodeRequest {
    pub enabled: bool,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct CreateNodeRequest {
    pub name: String,
    pub region: String,
    #[serde(default = "default_proto")]
    pub protocol: String,
    pub host: String,
    pub port: i64,
    #[serde(default = "default_sni")]
    pub sni: String,
    #[serde(default = "default_latency")]
    pub latency_ms: i64,
    #[serde(default = "default_multiplier")]
    pub multiplier: f64,
    #[serde(default, alias = "dialer-proxy")]
    pub dialer_proxy: Option<String>,
}

/// 兼容 `lain42-nodes.json` / `proxy-extras.json` 单条节点格式。
#[derive(Debug, Deserialize, ToSchema)]
pub struct ExtraNodeItem {
    pub name: String,
    #[serde(default, alias = "type")]
    pub protocol: Option<String>,
    #[serde(default, alias = "server")]
    pub host: Option<String>,
    pub port: i64,
    #[serde(default, alias = "servername")]
    pub sni: Option<String>,
    #[serde(default)]
    pub region: Option<String>,
    #[serde(default)]
    pub multiplier: Option<f64>,
    #[serde(default)]
    pub enabled: Option<bool>,
    #[serde(default, alias = "dialer-proxy")]
    pub dialer_proxy: Option<String>,
}

fn default_proto() -> String {
    "vless".to_string()
}
fn default_sni() -> String {
    "www.cloudflare.com".to_string()
}
fn default_latency() -> i64 {
    45
}
fn default_multiplier() -> f64 {
    1.0
}

#[derive(OpenApi)]
#[openapi(
    info(
        title = "Lilyco Proxy Studio OpenAPI 3.1",
        version = "0.1.0",
        description = "Hardened single-ledger proxy billing, exact Clash Verge / sing-box / Base64 accounting, and node/user management."
    ),
    paths(
        health,
        list_plans,
        list_nodes,
        list_announcements,
        get_subscriber_portal,
        register_subscriber,
        email_auth::settings,
        email_auth::request_code,
        email_auth::verify_code,
        password_auth::login,
        password_auth::set_password,
        resource_account::session,
        resource_account::logout,
        resource_account::authorize,
        resource_account::exchange,
        redeem_gift_card,
        create_ticket,
        checkout_order,
        confirm_order,
        report_traffic,
        list_active_sync_users,
        admin_overview,
        admin_list_orders,
        admin_list_gift_cards,
        admin_batch_gift_cards,
        admin_list_tickets,
        admin_reply_ticket,
        admin_list_audit_logs,
        admin_list_plans,
        admin_create_plan,
        admin_update_plan,
        admin_delete_plan,
        admin_list_coupons,
        admin_create_coupon,
        admin_delete_coupon,
        admin_create_announcement,
        admin_delete_announcement,
        admin_list_users,
        admin_create_user,
        admin_update_user,
        admin_reset_user_token,
        admin_delete_user,
        admin_list_nodes,
        admin_create_node,
        admin_probe_nodes,
        admin_toggle_node,
        admin_delete_node,
    ),
    components(schemas(
        HealthResponse,
        ApiErrorBody,
        PlanRecord,
        UserRecord,
        NodeRecord,
        OrderRecord,
        CouponRecord,
        AnnouncementRecord,
        GiftCardRecord,
        ReferralSummary,
        TicketRecord,
        AuditLogRecord,
        AdminOverview,
        SubscriberPortal,
        RegisterRequest,
        email_auth::EmailSettings,
        email_auth::CodeRequest,
        email_auth::VerifyRequest,
        email_auth::Challenge,
        email_auth::Account,
        password_auth::LoginRequest,
        password_auth::SetPasswordRequest,
        password_auth::Session,
        resource_account::Identity,
        resource_account::ExchangeRequest,
        BatchGiftCardRequest,
        RedeemGiftCardRequest,
        CreateTicketRequest,
        ReplyTicketRequest,
        CheckoutRequest,
        ConfirmOrderResponse,
        CreatePlanRequest,
        UpdatePlanRequest,
        CreateCouponRequest,
        CreateAnnouncementRequest,
        CreateUserRequest,
        UpdateUserRequest,
        TrafficReportRequest,
        SyncUserItem,
        CreateNodeRequest,
        ToggleNodeRequest,
        NodeProbeResult,
    ))
)]
pub struct ApiDoc;

#[utoipa::path(get, path = "/health", responses((status = 200, body = HealthResponse)))]
async fn health() -> Json<HealthResponse> {
    Json(HealthResponse {
        ok: true,
        service: "lilyco-proxy-studio",
        version: env!("CARGO_PKG_VERSION"),
    })
}

async fn openapi_json() -> Json<utoipa::openapi::OpenApi> {
    Json(ApiDoc::openapi())
}

async fn docs_page() -> Html<&'static str> {
    Html(
        r#"<!doctype html>
<html>
  <head>
    <title>Lilyco Proxy Studio · OpenAPI 3.1</title>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    <script id="api-reference" data-url="/openapi.json"></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>"#,
    )
}

/// 原生多客户端订阅下发（Clash Verge YAML / sing-box JSON / Shadowrocket Base64），
/// 统一返回精确字节级 `Subscription-Userinfo` 响应头。
async fn clash_subscription(
    State(st): State<AppState>,
    Path(token): Path<String>,
    Query(query): Query<SubQuery>,
    headers: HeaderMap,
) -> Response {
    render_subscription_response(&st, &token, query.format.as_deref(), &headers)
}

/// 兼容老站 `lain42.top` 订阅路径：`GET /studio/api/sub/{token}/{format}` 与 `GET /api/sub/{token}/{format}`。
async fn lain42_subscription_with_format(
    State(st): State<AppState>,
    Path((token, format)): Path<(String, String)>,
    headers: HeaderMap,
) -> Response {
    render_subscription_response(&st, &token, Some(format.as_str()), &headers)
}

/// 兼容老站 `lain42.top` 面板短链：`GET /panel/api/sub/{token}`。
async fn lain42_panel_sub_shortcut(
    State(st): State<AppState>,
    Path(token): Path<String>,
    Query(query): Query<SubQuery>,
    headers: HeaderMap,
) -> Response {
    let explicit = query.format.as_deref();
    render_subscription_response(&st, &token, explicit, &headers)
}

fn render_subscription_response(
    st: &AppState,
    token: &str,
    explicit_format: Option<&str>,
    headers: &HeaderMap,
) -> Response {
    let user = match st.store.subscription_by_token(token) {
        Ok(Some(u)) => u,
        Ok(None) => {
            return err_resp(
                StatusCode::NOT_FOUND,
                "E_SUB_NOT_FOUND",
                "subscription token not found".into(),
                "Copy the latest subscription URL from your dashboard",
            );
        }
        Err(e) => return map_store_err(e),
    };
    let nodes = match st.store.list_nodes(true) {
        Ok(n) => n,
        Err(e) => return map_store_err(e),
    };

    let ua = headers
        .get(header::USER_AGENT)
        .and_then(|v| v.to_str().ok());
    let fmt = detect_sub_format(explicit_format, ua);
    let now = Utc::now().timestamp();
    let userinfo = format_subscription_userinfo(&user);
    let rules = rule_provider_url(&st.config.public_base_url);
    let options = SubscriptionRenderOptions {
        now_ts: now,
        speed_limit_mbps: st.store.get_user_speed_limit_mbps(&user),
        rule_provider_url: &rules,
    };

    let (body, content_type, filename) = match fmt {
        SubFormat::ClashYaml => (
            render_clash_yaml_with_rules(&user, &nodes, options),
            "text/yaml; charset=utf-8",
            "attachment; filename=\"Lilyco-Proxy.yaml\"",
        ),
        SubFormat::SingBoxJson => (
            render_singbox_json_with_rules(&user, &nodes, options),
            "application/json; charset=utf-8",
            "attachment; filename=\"Lilyco-Proxy.json\"",
        ),
        SubFormat::Base64Uri => (
            render_base64_uris(&user, &nodes, now),
            "text/plain; charset=utf-8",
            "attachment; filename=\"Lilyco-Proxy.txt\"",
        ),
    };

    let mut resp = (StatusCode::OK, body).into_response();
    let h = resp.headers_mut();
    h.insert(header::CONTENT_TYPE, HeaderValue::from_static(content_type));
    if let Ok(val) = HeaderValue::from_str(&userinfo) {
        h.insert("subscription-userinfo", val);
    }
    h.insert("profile-update-interval", HeaderValue::from_static("12"));
    h.insert(
        header::CONTENT_DISPOSITION,
        HeaderValue::from_static(filename),
    );
    resp
}

#[utoipa::path(get, path = "/api/v1/plans", responses((status = 200, body = Vec<PlanRecord>)))]
async fn list_plans(State(st): State<AppState>) -> Response {
    match st.store.list_plans(true) {
        Ok(plans) => Json(serde_json::json!({ "ok": true, "data": plans })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/nodes", responses((status = 200, body = Vec<NodeRecord>)))]
async fn list_nodes(State(st): State<AppState>) -> Response {
    match st.store.list_nodes(true) {
        Ok(mut nodes) => {
            for node in &mut nodes {
                node.extra_json = None;
            }
            Json(serde_json::json!({ "ok": true, "data": nodes })).into_response()
        }
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/me/{token}", responses((status = 200, body = SubscriberPortal)))]
async fn get_subscriber_portal(State(st): State<AppState>, Path(token): Path<String>) -> Response {
    let user = match st.store.find_user_by_token(&token) {
        Ok(Some(u)) => u,
        Ok(None) => return map_store_err(StoreError::NotFound("subscriber")),
        Err(e) => return map_store_err(e),
    };
    let orders = st.store.list_user_orders(user.id).unwrap_or_default();
    let referral = st
        .store
        .get_referral_summary(user.id)
        .unwrap_or_else(|_| ReferralSummary {
            invite_code: format!("INV-{}", user.id),
            invited_count: 0,
            total_commission_cny: 0.0,
        });
    let tickets = st.store.list_user_tickets(user.id).unwrap_or_default();
    let used = user.upload_bytes.saturating_add(user.download_bytes);
    let remaining = user.total_bytes.saturating_sub(used).max(0);
    let usage_pct = if user.total_bytes > 0 {
        ((used as f64 / user.total_bytes as f64) * 100.0).min(100.0)
    } else {
        0.0
    };
    let subscriptions = match st.store.subscription_lines(user.id) {
        Ok(rows) => rows,
        Err(e) => return map_store_err(e),
    };
    let portal = SubscriberPortal {
        subscriptions,
        subscription_userinfo: format_subscription_userinfo(&user),
        sub_path: format!("/sub/{}", user.sub_token),
        used_bytes: used,
        remaining_bytes: remaining,
        usage_pct,
        user,
        orders,
        referral,
        tickets,
    };
    Json(serde_json::json!({ "ok": true, "data": portal })).into_response()
}

/// 自助注册体验账号（支持好友邀请码裂变奖励）。
#[utoipa::path(post, path = "/api/v1/auth/register", request_body = RegisterRequest, responses((status = 200, body = UserRecord)))]
async fn register_subscriber(
    State(st): State<AppState>,
    Json(body): Json<RegisterRequest>,
) -> Response {
    if st.email_auth.is_some() {
        return err_resp(
            StatusCode::GONE,
            "E_EMAIL_VERIFICATION_REQUIRED",
            "请通过邮件验证码注册账户。".into(),
            "Use /api/v1/auth/email/code",
        );
    }
    match st
        .store
        .register_subscriber(&body.username, &body.email, body.invite_code.as_deref())
    {
        Ok(user) => Json(serde_json::json!({ "ok": true, "data": user })).into_response(),
        Err(e) => map_store_err(e),
    }
}

/// 用户输入卡密秒充流量与天数（事务幂等，防重放）。
#[utoipa::path(post, path = "/api/v1/gift-cards/redeem", request_body = RedeemGiftCardRequest, responses((status = 200)))]
async fn redeem_gift_card(
    State(st): State<AppState>,
    Json(body): Json<RedeemGiftCardRequest>,
) -> Response {
    match st.store.redeem_gift_card(&body.sub_token, &body.code) {
        Ok((card, user)) => {
            let userinfo = format_subscription_userinfo(&user);
            Json(serde_json::json!({
                "ok": true,
                "data": { "card": card, "user": user, "subscription_userinfo": userinfo }
            }))
            .into_response()
        }
        Err(e) => map_store_err(e),
    }
}

/// 用户提交站内客服工单。
#[utoipa::path(post, path = "/api/v1/tickets", request_body = CreateTicketRequest, responses((status = 200, body = TicketRecord)))]
async fn create_ticket(
    State(st): State<AppState>,
    Json(body): Json<CreateTicketRequest>,
) -> Response {
    match st
        .store
        .create_ticket(&body.sub_token, &body.subject, &body.message)
    {
        Ok(ticket) => Json(serde_json::json!({ "ok": true, "data": ticket })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/admin/gift-cards", responses((status = 200, body = Vec<GiftCardRecord>)))]
async fn admin_list_gift_cards(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.list_gift_cards() {
        Ok(cards) => Json(serde_json::json!({ "ok": true, "data": cards })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(post, path = "/api/v1/admin/gift-cards/batch", request_body = BatchGiftCardRequest, responses((status = 200, body = Vec<GiftCardRecord>)))]
async fn admin_batch_gift_cards(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<BatchGiftCardRequest>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.batch_generate_gift_cards(
        body.count,
        body.traffic_gb,
        body.duration_days,
        &body.plan_name,
    ) {
        Ok(cards) => Json(serde_json::json!({ "ok": true, "data": cards })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/admin/tickets", responses((status = 200, body = Vec<TicketRecord>)))]
async fn admin_list_tickets(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.list_all_tickets() {
        Ok(items) => Json(serde_json::json!({ "ok": true, "data": items })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(put, path = "/api/v1/admin/tickets/{id}", request_body = ReplyTicketRequest, responses((status = 200, body = TicketRecord)))]
async fn admin_reply_ticket(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<i64>,
    Json(body): Json<ReplyTicketRequest>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.reply_ticket(id, &body.reply, &body.status) {
        Ok(ticket) => Json(serde_json::json!({ "ok": true, "data": ticket })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/admin/audit-logs", responses((status = 200, body = Vec<AuditLogRecord>)))]
async fn admin_list_audit_logs(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.list_audit_logs() {
        Ok(logs) => Json(serde_json::json!({ "ok": true, "data": logs })).into_response(),
        Err(e) => map_store_err(e),
    }
}

async fn admin_risk_stats(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    Json(serde_json::json!({
        "ok": true,
        "data": {
            "blocked_total": st.risk.blocked_total.load(Ordering::Relaxed),
            "register_limit_per_hour_per_ip": 5,
            "checkout_limit_per_hour_per_ip": 15
        }
    }))
    .into_response()
}

/// 公开下单接口：仅创建 `pending` 待支付订单（支持优惠码折算，不直接增加流量）。
#[utoipa::path(post, path = "/api/v1/orders/checkout", request_body = CheckoutRequest, responses((status = 200, body = OrderRecord)))]
async fn checkout_order(State(st): State<AppState>, Json(body): Json<CheckoutRequest>) -> Response {
    match st.store.create_pending_order(
        &body.sub_token,
        &body.plan_code,
        body.coupon_code.as_deref(),
    ) {
        Ok(order) => Json(serde_json::json!({
            "ok": true,
            "data": order
        }))
        .into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/announcements", responses((status = 200, body = Vec<AnnouncementRecord>)))]
async fn list_announcements(State(st): State<AppState>) -> Response {
    match st.store.list_announcements() {
        Ok(items) => Json(serde_json::json!({ "ok": true, "data": items })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/admin/plans", responses((status = 200, body = Vec<PlanRecord>)))]
async fn admin_list_plans(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.list_plans(false) {
        Ok(plans) => Json(serde_json::json!({ "ok": true, "data": plans })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(post, path = "/api/v1/admin/plans", request_body = CreatePlanRequest, responses((status = 200, body = PlanRecord)))]
async fn admin_create_plan(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<CreatePlanRequest>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    let rec = PlanRecord {
        id: 0,
        code: body.code,
        name: body.name,
        tagline: body.tagline,
        price_cny: body.price_cny,
        traffic_gb: body.traffic_gb,
        duration_days: body.duration_days,
        speed_limit_mbps: body.speed_limit_mbps,
        featured: body.featured,
        enabled: true,
    };
    match st.store.create_plan(&rec) {
        Ok(plan) => Json(serde_json::json!({ "ok": true, "data": plan })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(put, path = "/api/v1/admin/plans/{id}", request_body = UpdatePlanRequest, responses((status = 200, body = PlanRecord)))]
async fn admin_update_plan(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<i64>,
    Json(body): Json<UpdatePlanRequest>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.update_plan(
        id,
        crate::store::PlanPatch {
            name: body.name,
            tagline: body.tagline,
            price_cny: body.price_cny,
            traffic_gb: body.traffic_gb,
            duration_days: body.duration_days,
            speed_limit_mbps: body.speed_limit_mbps,
            featured: body.featured,
            enabled: body.enabled,
        },
    ) {
        Ok(plan) => Json(serde_json::json!({ "ok": true, "data": plan })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(delete, path = "/api/v1/admin/plans/{id}", responses((status = 200)))]
async fn admin_delete_plan(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<i64>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.delete_plan(id) {
        Ok(()) => Json(serde_json::json!({ "ok": true, "deleted_id": id })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/admin/coupons", responses((status = 200, body = Vec<CouponRecord>)))]
async fn admin_list_coupons(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.list_coupons() {
        Ok(items) => Json(serde_json::json!({ "ok": true, "data": items })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(post, path = "/api/v1/admin/coupons", request_body = CreateCouponRequest, responses((status = 200, body = CouponRecord)))]
async fn admin_create_coupon(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<CreateCouponRequest>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.create_coupon(
        &body.code,
        &body.discount_type,
        body.discount_value,
        body.max_uses,
    ) {
        Ok(c) => Json(serde_json::json!({ "ok": true, "data": c })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(delete, path = "/api/v1/admin/coupons/{id}", responses((status = 200)))]
async fn admin_delete_coupon(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<i64>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.delete_coupon(id) {
        Ok(()) => Json(serde_json::json!({ "ok": true, "deleted_id": id })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(post, path = "/api/v1/admin/announcements", request_body = CreateAnnouncementRequest, responses((status = 200, body = AnnouncementRecord)))]
async fn admin_create_announcement(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<CreateAnnouncementRequest>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st
        .store
        .create_announcement(&body.title, &body.body, &body.level, body.pinned)
    {
        Ok(a) => Json(serde_json::json!({ "ok": true, "data": a })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(delete, path = "/api/v1/admin/announcements/{id}", responses((status = 200)))]
async fn admin_delete_announcement(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<i64>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.delete_announcement(id) {
        Ok(()) => Json(serde_json::json!({ "ok": true, "deleted_id": id })).into_response(),
        Err(e) => map_store_err(e),
    }
}

/// 收款确认发货接口（必须管理员鉴权或支付回调验签，事务内严格幂等防双花）。
#[utoipa::path(post, path = "/api/v1/orders/{order_no}/confirm", responses((status = 200, body = ConfirmOrderResponse)))]
async fn confirm_order(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(order_no): Path<String>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.confirm_order(&order_no) {
        Ok((order, user)) => {
            st.store.record_audit(
                "order.confirm",
                &order.order_no,
                &format!("user={}, +{}GB", user.username, order.traffic_gb),
            );
            let subscription_userinfo = format_subscription_userinfo(&user);
            Json(serde_json::json!({
                "ok": true,
                "data": ConfirmOrderResponse { order, user, subscription_userinfo }
            }))
            .into_response()
        }
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(post, path = "/api/v1/nodes/report", request_body = TrafficReportRequest, responses((status = 200, body = UserRecord)))]
async fn report_traffic(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<TrafficReportRequest>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.report_traffic(
        &body.uuid_or_token,
        body.upload_bytes,
        body.download_bytes,
        body.multiplier,
    ) {
        Ok(user) => {
            let userinfo = format_subscription_userinfo(&user);
            Json(serde_json::json!({
                "ok": true,
                "data": user,
                "subscription_userinfo": userinfo
            }))
            .into_response()
        }
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/nodes/active-users", responses((status = 200, body = Vec<SyncUserItem>)))]
async fn list_active_sync_users(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    let now = Utc::now().timestamp();
    match st.store.list_active_sync_users(now) {
        Ok(rows) => {
            let users: Vec<SyncUserItem> = rows
                .into_iter()
                .map(|(username, uuid, speed_limit_mbps)| SyncUserItem {
                    username,
                    uuid,
                    speed_limit_mbps,
                })
                .collect();
            Json(serde_json::json!({
                "ok": true,
                "count": users.len(),
                "users": users
            }))
            .into_response()
        }
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/admin/overview", responses((status = 200, body = AdminOverview)))]
async fn admin_overview(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.admin_overview() {
        Ok(ov) => Json(serde_json::json!({ "ok": true, "data": ov })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/admin/orders", responses((status = 200, body = Vec<OrderRecord>)))]
async fn admin_list_orders(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.list_recent_orders() {
        Ok(orders) => Json(serde_json::json!({ "ok": true, "data": orders })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/admin/users", responses((status = 200, body = Vec<UserRecord>)))]
async fn admin_list_users(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.list_users() {
        Ok(users) => Json(serde_json::json!({ "ok": true, "data": users })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(post, path = "/api/v1/admin/users", request_body = CreateUserRequest, responses((status = 200, body = UserRecord)))]
async fn admin_create_user(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<CreateUserRequest>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.create_user(
        &body.username,
        &body.email,
        body.traffic_gb,
        body.duration_days,
        &body.plan_name,
    ) {
        Ok(user) => Json(serde_json::json!({ "ok": true, "data": user })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(put, path = "/api/v1/admin/users/{id}", request_body = UpdateUserRequest, responses((status = 200, body = UserRecord)))]
async fn admin_update_user(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<i64>,
    Json(body): Json<UpdateUserRequest>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    if let Err(e) = crate::account_admin::roles::regular(&st, id) {
        return map_store_err(e);
    }
    match st.store.update_user(
        id,
        body.total_gb,
        body.add_days,
        body.enabled,
        body.reset_traffic,
        body.plan_name,
    ) {
        Ok(user) => Json(serde_json::json!({ "ok": true, "data": user })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(post, path = "/api/v1/admin/users/{id}/reset-token", responses((status = 200, body = UserRecord)))]
async fn admin_reset_user_token(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<i64>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    if let Err(e) = crate::account_admin::roles::regular(&st, id) {
        return map_store_err(e);
    }
    match st.store.reset_user_token(id) {
        Ok(user) => Json(serde_json::json!({ "ok": true, "data": user })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(delete, path = "/api/v1/admin/users/{id}", responses((status = 200)))]
async fn admin_delete_user(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<i64>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    if let Err(e) = crate::account_admin::roles::regular(&st, id) {
        return map_store_err(e);
    }
    match st.store.delete_user(id) {
        Ok(()) => Json(serde_json::json!({ "ok": true, "deleted_id": id })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(get, path = "/api/v1/admin/nodes", responses((status = 200, body = Vec<NodeRecord>)))]
async fn admin_list_nodes(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.list_nodes(false) {
        Ok(nodes) => Json(serde_json::json!({ "ok": true, "data": nodes })).into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(post, path = "/api/v1/admin/nodes", request_body = CreateNodeRequest, responses((status = 200, body = NodeRecord)))]
async fn admin_create_node(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<CreateNodeRequest>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    let rec = NodeRecord {
        id: 0,
        name: body.name,
        region: body.region,
        protocol: body.protocol,
        host: body.host,
        port: body.port,
        sni: body.sni,
        latency_ms: body.latency_ms,
        load_pct: 12,
        multiplier: body.multiplier,
        enabled: true,
        dialer_proxy: body.dialer_proxy,
        extra_json: None,
    };
    match st.store.create_node(&rec) {
        Ok(node) => Json(serde_json::json!({ "ok": true, "data": node })).into_response(),
        Err(e) => map_store_err(e),
    }
}

/// 公开节点实时质量报告（100% 兼容 `lain42.top` & `lain42-portal` `/api/proxy/quality` 与 `/studio/api/proxy/quality` 契约）。
async fn proxy_quality_report(State(st): State<AppState>) -> Response {
    let nodes = match st.store.list_nodes(false) {
        Ok(n) => n,
        Err(e) => return map_store_err(e),
    };
    let tested_at = st
        .health
        .last_tested_at()
        .unwrap_or_else(|| Utc::now().to_rfc3339());
    let rows: Vec<serde_json::Value> = nodes
        .into_iter()
        .map(|n| {
            let reachable = n.enabled && n.latency_ms < 9000;
            let state = if reachable {
                "reachable"
            } else {
                "unreachable"
            };
            serde_json::json!({
                "name": n.name,
                "region": n.region,
                "protocol": n.protocol,
                "state": state,
                "latency_ms": if reachable { Some(n.latency_ms as f64) } else { None },
                "jitter_ms": if reachable { Some(0.0_f64) } else { None },
                "dialer_proxy": n.dialer_proxy,
            })
        })
        .collect();

    Json(serde_json::json!({
        "ok": true,
        "source": "lilyco-proxy-studio",
        "measurement": "tcp+quic-vn",
        "tested_at": tested_at,
        "stale": false,
        "nodes": rows
    }))
    .into_response()
}

/// 现代 REST v1 演进看板：实时展示老接口迁移映射表、废弃计划（RFC 8594 Sunset）与实时调用占比。
async fn api_evolution_status(State(st): State<AppState>) -> Response {
    let legacy_sub = st.evolution.legacy_sub_hits.load(Ordering::Relaxed);
    let legacy_quality = st.evolution.legacy_quality_hits.load(Ordering::Relaxed);
    let legacy_ann = st
        .evolution
        .legacy_announcements_hits
        .load(Ordering::Relaxed);
    let modern_v1 = st.evolution.modern_v1_hits.load(Ordering::Relaxed);
    let legacy_total = legacy_sub + legacy_quality + legacy_ann;
    let total = legacy_total + modern_v1;
    let modern_pct = if total == 0 {
        100.0
    } else {
        ((modern_v1 as f64 / total as f64) * 10_000.0).round() / 100.0
    };

    Json(serde_json::json!({
        "ok": true,
        "policy": "RFC 8594 / RFC 9745 Progressive REST Evolution (zero-breakage)",
        "sunset_date": "2026-12-31T23:59:59Z",
        "openapi_spec": "/openapi.json",
        "interactive_docs": "/docs",
        "telemetry": {
            "modern_v1_hits": modern_v1,
            "legacy_total_hits": legacy_total,
            "modern_adoption_pct": modern_pct,
            "legacy_breakdown": {
                "subscriptions": legacy_sub,
                "node_quality": legacy_quality,
                "announcements": legacy_ann
            }
        },
        "migrations": [
            {
                "legacy": ["/studio/api/sub/{token}/{format}", "/api/sub/{token}/{format}", "/panel/api/sub/{token}"],
                "modern_rest_v1": "GET /api/v1/subscriptions/{token}?format=clash|singbox|karing|base64",
                "status": "deprecated_compat_active"
            },
            {
                "legacy": ["/api/proxy/quality", "/studio/api/proxy/quality"],
                "modern_rest_v1": "GET /api/v1/nodes/quality",
                "status": "deprecated_compat_active"
            },
            {
                "legacy": ["/api/announcements"],
                "modern_rest_v1": "GET /api/v1/announcements",
                "status": "deprecated_compat_active"
            }
        ]
    }))
    .into_response()
}

/// 幂等批量导入 `proxy-extras.json` / `lain42-nodes.json` 节点清单（支持 `dialer-proxy` 链式跳板）。
async fn admin_import_extras_nodes(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(items): Json<Vec<ExtraNodeItem>>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    let mut inserted = 0usize;
    let mut updated = 0usize;
    let mut imported_nodes = Vec::with_capacity(items.len());
    for item in items {
        let host = item.host.unwrap_or_default();
        let protocol = item.protocol.unwrap_or_else(|| "vless".to_string());
        let sni = item.sni.unwrap_or_else(|| "www.cloudflare.com".to_string());
        let region = item
            .region
            .unwrap_or_else(|| infer_region_from_name(&item.name));
        let rec = NodeRecord {
            id: 0,
            name: item.name,
            region,
            protocol,
            host,
            port: item.port,
            sni,
            latency_ms: 42,
            load_pct: 12,
            multiplier: item.multiplier.unwrap_or(1.0),
            enabled: item.enabled.unwrap_or(true),
            dialer_proxy: item.dialer_proxy,
            extra_json: None,
        };
        match st.store.upsert_node(&rec) {
            Ok((node, was_inserted)) => {
                if was_inserted {
                    inserted += 1;
                } else {
                    updated += 1;
                }
                imported_nodes.push(node);
            }
            Err(e) => return map_store_err(e),
        }
    }
    st.store.record_audit(
        "nodes.import_extras",
        "admin",
        &format!("inserted={inserted}, updated={updated}"),
    );
    Json(serde_json::json!({
        "ok": true,
        "inserted": inserted,
        "updated": updated,
        "total": imported_nodes.len(),
        "data": imported_nodes
    }))
    .into_response()
}

fn infer_region_from_name(name: &str) -> String {
    if name.contains("香港") || name.contains("🇭🇰") {
        "HK".to_string()
    } else if name.contains("日本") || name.contains("🇯🇵") {
        "JP".to_string()
    } else if name.contains("新加坡") || name.contains("🇸🇬") {
        "SG".to_string()
    } else if name.contains("韩国") || name.contains("🇰🇷") {
        "KR".to_string()
    } else if name.contains("美国") || name.contains("🇺🇸") {
        "US".to_string()
    } else if name.contains("德国") || name.contains("🇩🇪") {
        "DE".to_string()
    } else if name.contains("澳大利亚") || name.contains("🇦🇺") {
        "AU".to_string()
    } else if name.contains("菲律宾") || name.contains("🇵🇭") {
        "PH".to_string()
    } else {
        "GLOBAL".to_string()
    }
}

/// 幂等导入老站 `lain42.top` 存量用户（严格保留原 `sub_token` 与 `uuid`，老订阅零中断）。
async fn admin_import_legacy_users(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(items): Json<Vec<LegacyUserImport>>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    let mut inserted = 0usize;
    let mut skipped = 0usize;
    let mut total_remaining_bytes: i64 = 0;
    for item in items {
        match st.store.upsert_legacy_user(&item) {
            Ok((user, was_inserted)) => {
                if was_inserted {
                    inserted += 1;
                } else {
                    skipped += 1;
                }
                let used = user.upload_bytes.saturating_add(user.download_bytes);
                total_remaining_bytes = total_remaining_bytes
                    .saturating_add(user.total_bytes.saturating_sub(used).max(0));
            }
            Err(e) => return map_store_err(e),
        }
    }
    st.store.record_audit(
        "users.import_legacy",
        "admin",
        &format!("inserted={inserted}, skipped={skipped}"),
    );
    Json(serde_json::json!({
        "ok": true,
        "inserted": inserted,
        "skipped": skipped,
        "total": inserted + skipped,
        "total_remaining_gb": (total_remaining_bytes as f64 / 1_073_741_824.0 * 100.0).round() / 100.0
    }))
    .into_response()
}

#[utoipa::path(post, path = "/api/v1/admin/nodes/probe", responses((status = 200, body = Vec<NodeProbeResult>)))]
async fn admin_probe_nodes(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    let results = st.health.probe_all(&st.store, 1).await;
    Json(serde_json::json!({ "ok": true, "data": results })).into_response()
}

#[utoipa::path(put, path = "/api/v1/admin/nodes/{id}", request_body = ToggleNodeRequest, responses((status = 200)))]
async fn admin_toggle_node(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<i64>,
    Json(body): Json<ToggleNodeRequest>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.toggle_node(id, body.enabled) {
        Ok(()) => Json(serde_json::json!({ "ok": true, "id": id, "enabled": body.enabled }))
            .into_response(),
        Err(e) => map_store_err(e),
    }
}

#[utoipa::path(delete, path = "/api/v1/admin/nodes/{id}", responses((status = 200)))]
async fn admin_delete_node(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<i64>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    match st.store.delete_node(id) {
        Ok(()) => Json(serde_json::json!({ "ok": true, "deleted_id": id })).into_response(),
        Err(e) => map_store_err(e),
    }
}

pub fn build_router(state: AppState) -> Router {
    crate::account_admin::members::warm(&state);
    let static_dir = state.config.static_dir.clone();
    let rules_dir = state.config.rules_dir.clone();
    let max_body = state.config.max_body_bytes;
    let allowed_origins: Vec<HeaderValue> = state
        .config
        .cors_origins
        .iter()
        .filter_map(|o| HeaderValue::from_str(o).ok())
        .collect();

    let mut router = Router::new()
        .merge(crate::account_admin::router())
        .merge(email_auth::router())
        .merge(password_auth::router())
        .merge(resource_account::router())
        .merge(ecosystem_wallet::router())
        .merge(cursor_market::router().layer(DefaultBodyLimit::max(6 * 1024 * 1024)))
        .route("/health", get(health))
        .route("/openapi.json", get(openapi_json))
        .route("/docs", get(docs_page))
        .route("/sub/{token}", get(clash_subscription))
        .route(
            "/studio/api/sub/{token}/{format}",
            get(lain42_subscription_with_format),
        )
        .route(
            "/api/sub/{token}/{format}",
            get(lain42_subscription_with_format),
        )
        .route("/panel/api/sub/{token}", get(lain42_panel_sub_shortcut))
        .route("/api/proxy/quality", get(proxy_quality_report))
        .route("/studio/api/proxy/quality", get(proxy_quality_report))
        .route("/api/announcements", get(list_announcements))
        .route("/api/v1/api-evolution", get(api_evolution_status))
        .route("/api/v1/subscriptions/{token}", get(clash_subscription))
        .route("/api/v1/nodes/quality", get(proxy_quality_report))
        .route("/api/v1/plans", get(list_plans))
        .route("/api/v1/nodes", get(list_nodes))
        .route("/api/v1/announcements", get(list_announcements))
        .route("/api/v1/me/subscriptions/change", post(change_subscription))
        .route("/api/v1/me/{token}", get(get_subscriber_portal))
        .route("/api/v1/auth/register", post(register_subscriber))
        .route("/api/v1/gift-cards/redeem", post(redeem_gift_card))
        .route("/api/v1/tickets", post(create_ticket))
        .route("/api/v1/orders/checkout", post(checkout_order))
        .route("/api/v1/orders/{order_no}/confirm", post(confirm_order))
        .route("/api/v1/nodes/report", post(report_traffic))
        .route("/api/v1/nodes/active-users", get(list_active_sync_users))
        .route("/api/v1/admin/overview", get(admin_overview))
        .route("/api/v1/admin/orders", get(admin_list_orders))
        .route("/api/v1/admin/gift-cards", get(admin_list_gift_cards))
        .route(
            "/api/v1/admin/gift-cards/batch",
            post(admin_batch_gift_cards),
        )
        .route("/api/v1/admin/tickets", get(admin_list_tickets))
        .route("/api/v1/admin/tickets/{id}", put(admin_reply_ticket))
        .route("/api/v1/admin/audit-logs", get(admin_list_audit_logs))
        .route("/api/v1/admin/risk/stats", get(admin_risk_stats))
        .route(
            "/api/v1/admin/plans",
            get(admin_list_plans).post(admin_create_plan),
        )
        .route(
            "/api/v1/admin/plans/{id}",
            put(admin_update_plan).delete(admin_delete_plan),
        )
        .route(
            "/api/v1/admin/coupons",
            get(admin_list_coupons).post(admin_create_coupon),
        )
        .route(
            "/api/v1/admin/coupons/{id}",
            axum::routing::delete(admin_delete_coupon),
        )
        .route(
            "/api/v1/admin/announcements",
            post(admin_create_announcement),
        )
        .route(
            "/api/v1/admin/announcements/{id}",
            axum::routing::delete(admin_delete_announcement),
        )
        .route(
            "/api/v1/admin/users",
            get(admin_list_users).post(admin_create_user),
        )
        .route(
            "/api/v1/admin/users/{id}",
            put(admin_update_user).delete(admin_delete_user),
        )
        .route(
            "/api/v1/admin/users/{id}/reset-token",
            post(admin_reset_user_token),
        )
        .route(
            "/api/v1/admin/users/import-legacy",
            post(admin_import_legacy_users),
        )
        .route(
            "/api/v1/admin/nodes",
            get(admin_list_nodes).post(admin_create_node),
        )
        .route(
            "/api/v1/admin/nodes/import-extras",
            post(admin_import_extras_nodes),
        )
        .route("/api/v1/admin/nodes/probe", post(admin_probe_nodes))
        .route(
            "/api/v1/admin/nodes/{id}",
            put(admin_toggle_node).delete(admin_delete_node),
        )
        .merge(crate::xboard_v1::xboard_v1_router())
        .nest_service("/rules", ServeDir::new(&rules_dir));

    if FsPath::new(&static_dir).is_dir() {
        let index_file = format!("{}/index.html", static_dir.trim_end_matches('/'));
        let assets = format!("{}/assets", static_dir.trim_end_matches('/'));
        let serve = ServeDir::new(&static_dir).not_found_service(ServeFile::new(&index_file));
        router = router
            .route_service("/account/", ServeFile::new(index_file))
            .nest_service("/account/assets", ServeDir::new(assets))
            .fallback_service(serve);
    }

    let mut router = router
        .layer(DefaultBodyLimit::max(max_body))
        .layer(middleware::from_fn_with_state(
            state.clone(),
            security_and_ratelimit_middleware,
        ))
        .with_state(state);

    if !allowed_origins.is_empty() {
        let cors = CorsLayer::new()
            .allow_origin(allowed_origins)
            .allow_methods([Method::GET, Method::POST, Method::PUT, Method::DELETE])
            .allow_headers([
                header::CONTENT_TYPE,
                header::AUTHORIZATION,
                header::HeaderName::from_static("x-admin-token"),
            ]);
        router = router.layer(cors);
    }

    router.layer(CompressionLayer::new())
}

async fn change_subscription(
    State(st): State<AppState>,
    Json(req): Json<crate::subscriptions::ChangeLine>,
) -> Response {
    match st.store.change_line(req) {
        Ok(()) => Json(serde_json::json!({"ok":true,"data":true})).into_response(),
        Err(e) => map_store_err(e),
    }
}
