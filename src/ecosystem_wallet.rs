use crate::routes::{check_admin_access, AppState};
use crate::store::{Store, StoreError};
use axum::extract::State;
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use chrono::Utc;
use hmac::{Hmac, Mac};
use rusqlite::{params, OptionalExtension, TransactionBehavior};
use serde::{Deserialize, Serialize};
use sha2::Sha256;
use std::sync::OnceLock;
use utoipa::ToSchema;
use uuid::Uuid;

type HmacSha256 = Hmac<Sha256>;

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub(crate) struct EcosystemSku {
    /// Opt in only after the product has an activation handler for Studio receipts.
    #[serde(default)]
    pub accepts_wallet: bool,
    pub sku: String,
    pub product: String,
    pub tier: String,
    pub name: String,
    pub badge: String,
    pub points_cost: i64,
    pub duration_days: i64,
    pub fulfill_url: String,
    pub description: String,
}

#[derive(Deserialize)]
struct CatalogFile {
    skus: Vec<EcosystemSku>,
}

fn catalog() -> &'static [EcosystemSku] {
    static CATALOG: OnceLock<Vec<EcosystemSku>> = OnceLock::new();
    CATALOG.get_or_init(|| {
        toml::from_str::<CatalogFile>(include_str!("../config/ecosystem-skus.toml"))
            .map(|c| c.skus)
            .unwrap_or_default()
    })
}

#[derive(Debug)]
pub(crate) enum WalletError {
    Unauthorized,
    NotFound(&'static str),
    InvalidRequest(&'static str),
    InsufficientPoints { required: i64, available: i64 },
    Unavailable(&'static str),
}

impl From<StoreError> for WalletError {
    fn from(_: StoreError) -> Self {
        Self::Unavailable("wallet store unavailable")
    }
}

impl From<rusqlite::Error> for WalletError {
    fn from(_: rusqlite::Error) -> Self {
        Self::Unavailable("wallet database error")
    }
}

impl IntoResponse for WalletError {
    fn into_response(self) -> Response {
        match self {
            Self::Unauthorized => (
                StatusCode::UNAUTHORIZED,
                Json(serde_json::json!({ "ok": false, "code": "E_UNAUTHORIZED", "message": "请先登录账号" })),
            )
                .into_response(),
            Self::NotFound(what) => (
                StatusCode::NOT_FOUND,
                Json(serde_json::json!({ "ok": false, "code": "E_NOT_FOUND", "message": format!("{what}不存在") })),
            )
                .into_response(),
            Self::InvalidRequest(msg) => (
                StatusCode::BAD_REQUEST,
                Json(serde_json::json!({ "ok": false, "code": "E_INVALID_REQUEST", "message": msg })),
            )
                .into_response(),
            Self::InsufficientPoints {
                required,
                available,
            } => (
                StatusCode::PAYMENT_REQUIRED,
                Json(serde_json::json!({
                    "ok": false,
                    "code": "E_INSUFFICIENT_POINTS",
                    "message": format!("实付积分不足：需要 {required} 积分，当前可用 {available} 积分"),
                    "required": required,
                    "available": available
                })),
            )
                .into_response(),
            Self::Unavailable(msg) => (
                StatusCode::SERVICE_UNAVAILABLE,
                Json(serde_json::json!({ "ok": false, "code": "E_WALLET_UNAVAILABLE", "message": msg })),
            )
                .into_response(),
        }
    }
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct EcosystemCatalogResponse {
    pub ok: bool,
    pub points_per_cny: i64,
    pub skus: Vec<EcosystemSku>,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct WalletLedgerItem {
    pub id: i64,
    pub delta: i64,
    pub kind: String,
    pub ref_id: String,
    pub note: String,
    pub created_at: i64,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct EcosystemWalletResponse {
    pub ok: bool,
    pub paid_points: i64,
    pub bonus_points: i64,
    pub total_points: i64,
    pub ledger: Vec<WalletLedgerItem>,
}

#[derive(Debug, Clone, Serialize, ToSchema)]
pub(crate) struct EcosystemOrderRecord {
    pub order_id: String,
    pub sku: String,
    pub product: String,
    pub tier: String,
    pub duration_days: i64,
    pub points_cost: i64,
    pub receipt: String,
    pub created_at: i64,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct EcosystemOrdersResponse {
    pub ok: bool,
    pub orders: Vec<EcosystemOrderRecord>,
}

#[derive(Debug, Deserialize, ToSchema)]
#[serde(deny_unknown_fields)]
pub(crate) struct RedeemRequest {
    pub sku: String,
    #[serde(default)]
    pub idempotency_key: Option<String>,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct RedeemResponse {
    pub ok: bool,
    pub order: EcosystemOrderRecord,
    pub remaining_paid_points: i64,
    pub fulfill_redirect_url: String,
}

#[derive(Debug, Deserialize, ToSchema)]
#[serde(deny_unknown_fields)]
pub(crate) struct AdminWalletAdjustRequest {
    pub user_id: i64,
    pub delta_paid_points: i64,
    pub ref_id: String,
    pub note: String,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct AdminWalletAdjustResponse {
    pub ok: bool,
    pub user_id: i64,
    pub paid_points: i64,
}

#[derive(Debug, Serialize, ToSchema)]
pub(crate) struct AccountProfileResponse {
    pub ok: bool,
    pub user_id: i64,
    pub email: String,
    pub status: String,
    pub paid_points: i64,
    pub bonus_points: i64,
    pub unified_subject: Option<String>,
}

#[derive(Debug, Deserialize, ToSchema)]
#[serde(deny_unknown_fields)]
pub(crate) struct UpdateAccountProfileRequest {
    pub email: String,
}

#[derive(Serialize)]
struct ReceiptPayload<'a> {
    order_id: &'a str,
    user_id: i64,
    sku: &'a str,
    product: &'a str,
    tier: &'a str,
    duration_days: i64,
    issued_at: i64,
    expires_at: i64,
}

pub(crate) fn ensure_tables(store: &Store) -> Result<(), StoreError> {
    let conn = store.lock_conn()?;
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS ecosystem_wallets (
            user_id INTEGER PRIMARY KEY,
            paid_points INTEGER NOT NULL DEFAULT 0,
            bonus_points INTEGER NOT NULL DEFAULT 0,
            updated_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS ecosystem_orders (
            order_id TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            sku TEXT NOT NULL,
            product TEXT NOT NULL,
            tier TEXT NOT NULL,
            duration_days INTEGER NOT NULL,
            points_cost INTEGER NOT NULL,
            idempotency_key TEXT,
            receipt TEXT NOT NULL,
            created_at INTEGER NOT NULL,
            UNIQUE(user_id, idempotency_key)
        );
        CREATE TABLE IF NOT EXISTS ecosystem_wallet_ledger (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            delta INTEGER NOT NULL,
            kind TEXT NOT NULL,
            ref_id TEXT NOT NULL,
            note TEXT NOT NULL,
            created_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_eco_orders_user ON ecosystem_orders(user_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_eco_ledger_user ON ecosystem_wallet_ledger(user_id, created_at DESC);",
    )?;
    Ok(())
}

// Wallet service and Studio share the users table and SQLite file. Keep legacy
// member-only credits separate so they never become spendable on proxy plans.
struct MembershipFunds {
    legacy: i64,
    prepaid: i64,
    bonus: i64,
    shared: bool,
}

impl MembershipFunds {
    fn paid(&self) -> i64 {
        self.legacy + self.prepaid
    }
}

fn membership_funds(
    conn: &rusqlite::Connection,
    user_id: i64,
) -> Result<MembershipFunds, WalletError> {
    let shared = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='points_accounts')",
        [],
        |r| r.get::<_, bool>(0),
    )?;
    let sql = if shared {
        "SELECT COALESCE(e.paid_points,0), COALESCE(e.bonus_points,0),
         COALESCE(p.paid_balance,0), COALESCE(p.bonus_balance,0), COALESCE(p.balance,0)
         FROM (SELECT ?1 AS user_id) u LEFT JOIN ecosystem_wallets e USING(user_id)
         LEFT JOIN points_accounts p USING(user_id)"
    } else {
        "SELECT paid_points, bonus_points, 0, 0, 0 FROM ecosystem_wallets WHERE user_id=?1"
    };
    let (legacy, gift, prepaid, bonus, total): (i64, i64, i64, i64, i64) = conn
        .query_row(sql, [user_id], |r| {
            Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?))
        })
        .optional()?
        .unwrap_or_default();
    if prepaid < 0
        || bonus < 0
        || legacy < 0
        || gift < 0
        || prepaid.checked_add(bonus) != Some(total)
        || total
            .checked_add(legacy)
            .and_then(|v| v.checked_add(gift))
            .is_none()
    {
        return Err(WalletError::Unavailable(
            "积分分类账不一致，请联系管理员核对",
        ));
    }
    Ok(MembershipFunds {
        legacy,
        prepaid,
        bonus: bonus + gift,
        shared,
    })
}

fn debit_prepaid(
    tx: &rusqlite::Transaction<'_>,
    user_id: i64,
    cost: i64,
    order: &str,
    note: &str,
) -> Result<(), WalletError> {
    let (balance, restricted): (i64, i64) = tx.query_row(
        "SELECT balance,non_withdrawable FROM points_accounts WHERE user_id=?1",
        [user_id],
        |r| Ok((r.get(0)?, r.get(1)?)),
    )?;
    if !(0..=balance).contains(&restricted) {
        return Err(WalletError::Unavailable("积分限制金额异常"));
    }
    let restricted_spent = restricted.min(cost);
    let now = Utc::now().to_rfc3339();
    let changed = tx.execute(
        "UPDATE points_accounts SET balance=balance-?1, paid_balance=paid_balance-?1,
         non_withdrawable=non_withdrawable-?2,updated_at=?3 WHERE user_id=?4 AND paid_balance>=?1",
        params![cost, restricted_spent, now, user_id],
    )?;
    if changed != 1 {
        return Err(WalletError::Unavailable("充值积分扣款失败"));
    }
    let meta = serde_json::json!({"explicit_paid":true,"paid_delta":-cost,"bonus_delta":0,
        "non_withdrawable_delta":-restricted_spent,"order_no":order});
    tx.execute(
        "INSERT INTO points_ledger(user_id,delta,balance_after,reason,reference,created_at,meta)
        VALUES(?1,?2,?3,?4,?5,?6,?7)",
        params![
            user_id,
            -cost,
            balance - cost,
            note,
            format!("ecosystem:redeem:{order}"),
            now,
            meta.to_string()
        ],
    )?;
    Ok(())
}

fn receipt_secret() -> Result<String, WalletError> {
    if let Ok(secret) = std::env::var("LILYCO_RECEIPT_SECRET") {
        let trimmed = secret.trim();
        if trimmed.len() >= 16 {
            return Ok(trimmed.to_owned());
        }
    }
    if cfg!(test) {
        return Ok("test-only-lilyco-receipt-secret-32b".to_owned());
    }
    Err(WalletError::Unavailable(
        "LILYCO_RECEIPT_SECRET is not configured",
    ))
}

fn sign_receipt(payload: &ReceiptPayload<'_>, secret: &str) -> Result<String, WalletError> {
    let body = serde_json::to_vec(payload)
        .map_err(|_| WalletError::Unavailable("serialize receipt failed"))?;
    let encoded = URL_SAFE_NO_PAD.encode(body);
    let mut mac = HmacSha256::new_from_slice(secret.as_bytes())
        .map_err(|_| WalletError::Unavailable("invalid receipt secret"))?;
    mac.update(encoded.as_bytes());
    let sig = URL_SAFE_NO_PAD.encode(mac.finalize().into_bytes());
    Ok(format!("{encoded}.{sig}"))
}

fn extract_bearer_sub_token(headers: &HeaderMap) -> Option<String> {
    let raw = headers.get(header::AUTHORIZATION)?.to_str().ok()?.trim();
    let tok = raw
        .strip_prefix("Bearer ")
        .or_else(|| raw.strip_prefix("bearer "))?
        .trim();
    (!tok.is_empty()).then(|| tok.to_owned())
}

fn resolve_user_id(store: &Store, headers: &HeaderMap) -> Result<i64, WalletError> {
    let token = extract_bearer_sub_token(headers).ok_or(WalletError::Unauthorized)?;
    let conn = store.lock_conn()?;
    conn.query_row(
        "SELECT id FROM users WHERE sub_token = ?1 AND enabled = 1
          AND NOT (username = 'demo' AND email = 'demo@lilyco.dev')",
        [token],
        |row| row.get::<_, i64>(0),
    )
    .optional()?
    .ok_or(WalletError::Unauthorized)
}

#[utoipa::path(
    get,
    path = "/api/v1/ecosystem/catalog",
    responses((status = 200, body = EcosystemCatalogResponse))
)]
pub(crate) async fn get_catalog() -> Json<EcosystemCatalogResponse> {
    Json(EcosystemCatalogResponse {
        ok: true,
        points_per_cny: 10,
        skus: catalog().to_vec(),
    })
}

#[utoipa::path(
    get,
    path = "/api/v1/ecosystem/wallet",
    responses((status = 200, body = EcosystemWalletResponse), (status = 401))
)]
pub(crate) async fn get_wallet(
    State(st): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<EcosystemWalletResponse>, WalletError> {
    ensure_tables(&st.store)?;
    let user_id = resolve_user_id(&st.store, &headers)?;
    let conn = st.store.lock_conn()?;
    let funds = membership_funds(&conn, user_id)?;
    let paid_points = funds.paid();
    let bonus_points = funds.bonus;
    let shared = if funds.shared {
        "UNION ALL SELECT -id, delta, CASE WHEN reference LIKE 'ecosystem:redeem:%' THEN 'redeem'
            WHEN reference LIKE 'wechat:topup:%' THEN 'wechat' ELSE 'wallet' END,
            COALESCE(reference,''), reason, unixepoch(created_at)
         FROM points_ledger WHERE user_id = ?1"
    } else {
        ""
    };
    let mut stmt = conn.prepare(&format!(
        "SELECT id, delta, kind, ref_id, note, created_at
         FROM ecosystem_wallet_ledger WHERE user_id = ?1
         {shared} ORDER BY created_at DESC, id DESC LIMIT 30"
    ))?;
    let rows = stmt.query_map([user_id], |r| {
        Ok(WalletLedgerItem {
            id: r.get(0)?,
            delta: r.get(1)?,
            kind: r.get(2)?,
            ref_id: r.get(3)?,
            note: r.get(4)?,
            created_at: r.get(5)?,
        })
    })?;
    let mut ledger = Vec::new();
    for item in rows {
        ledger.push(item?);
    }
    Ok(Json(EcosystemWalletResponse {
        ok: true,
        paid_points,
        bonus_points,
        total_points: paid_points + bonus_points,
        ledger,
    }))
}

#[utoipa::path(
    get,
    path = "/api/v1/ecosystem/orders",
    responses((status = 200, body = EcosystemOrdersResponse), (status = 401))
)]
pub(crate) async fn get_orders(
    State(st): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<EcosystemOrdersResponse>, WalletError> {
    ensure_tables(&st.store)?;
    let user_id = resolve_user_id(&st.store, &headers)?;
    let conn = st.store.lock_conn()?;
    let mut stmt = conn.prepare(
        "SELECT order_id, sku, product, tier, duration_days, points_cost, receipt, created_at
         FROM ecosystem_orders
         WHERE user_id = ?1
         ORDER BY created_at DESC
         LIMIT 50",
    )?;
    let rows = stmt.query_map([user_id], |r| {
        Ok(EcosystemOrderRecord {
            order_id: r.get(0)?,
            sku: r.get(1)?,
            product: r.get(2)?,
            tier: r.get(3)?,
            duration_days: r.get(4)?,
            points_cost: r.get(5)?,
            receipt: r.get(6)?,
            created_at: r.get(7)?,
        })
    })?;
    let mut orders = Vec::new();
    for item in rows {
        orders.push(item?);
    }
    Ok(Json(EcosystemOrdersResponse { ok: true, orders }))
}

#[utoipa::path(
    post,
    path = "/api/v1/ecosystem/redeem",
    request_body = RedeemRequest,
    responses((status = 200, body = RedeemResponse), (status = 400), (status = 401), (status = 402), (status = 404))
)]
pub(crate) async fn redeem_sku(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<RedeemRequest>,
) -> Result<Json<RedeemResponse>, WalletError> {
    ensure_tables(&st.store)?;
    let user_id = resolve_user_id(&st.store, &headers)?;
    let sku_code = req.sku.trim();
    let sku = catalog()
        .iter()
        .find(|item| item.sku == sku_code)
        .ok_or(WalletError::NotFound("商品 SKU "))?;

    let idem = req
        .idempotency_key
        .as_deref()
        .map(str::trim)
        .filter(|v| !v.is_empty())
        .map(str::to_owned);
    if let Some(ref k) = idem {
        if k.len() > 80 {
            return Err(WalletError::InvalidRequest("idempotency_key 过长"));
        }
    }

    let secret = receipt_secret()?;
    let now = Utc::now().timestamp();
    let mut conn = st.store.lock_conn()?;
    let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;

    // Idempotent replay check
    if let Some(ref key) = idem {
        if let Some(existing) = tx
            .query_row(
                "SELECT order_id, sku, product, tier, duration_days, points_cost, receipt, created_at
                 FROM ecosystem_orders
                 WHERE user_id = ?1 AND idempotency_key = ?2",
                params![user_id, key],
                |r| {
                    Ok(EcosystemOrderRecord {
                        order_id: r.get(0)?,
                        sku: r.get(1)?,
                        product: r.get(2)?,
                        tier: r.get(3)?,
                        duration_days: r.get(4)?,
                        points_cost: r.get(5)?,
                        receipt: r.get(6)?,
                        created_at: r.get(7)?,
                    })
                },
            )
            .optional()?
        {
            if existing.sku != sku.sku {
                return Err(WalletError::InvalidRequest("兑换参考号已用于其他商品"));
            }
            let remaining = membership_funds(&tx,user_id)?.paid();
            let fulfill_redirect_url = format!(
                "{}?receipt={}",
                sku.fulfill_url, existing.receipt
            );
            return Ok(Json(RedeemResponse {
                ok: true,
                order: existing,
                remaining_paid_points: remaining,
                fulfill_redirect_url,
            }));
        }
    }

    let funds = membership_funds(&tx, user_id)?;
    let available = if sku.accepts_wallet {
        funds.paid()
    } else {
        funds.legacy
    };
    if available < sku.points_cost {
        return Err(WalletError::InsufficientPoints {
            required: sku.points_cost,
            available,
        });
    }

    let order_id = format!("ECO-{}", Uuid::new_v4().simple());
    let payload = ReceiptPayload {
        order_id: &order_id,
        user_id,
        sku: &sku.sku,
        product: &sku.product,
        tier: &sku.tier,
        duration_days: sku.duration_days,
        issued_at: now,
        expires_at: now + 7 * 86400,
    };
    let receipt = sign_receipt(&payload, &secret)?;

    let remaining = funds.paid() - sku.points_cost;
    let legacy_cost = funds.legacy.min(sku.points_cost);
    let note = format!("兑换 {} ({})", sku.name, sku.sku);
    if legacy_cost > 0 {
        tx.execute(
            "UPDATE ecosystem_wallets SET paid_points = paid_points - ?1, updated_at = ?2 WHERE user_id = ?3",
            params![legacy_cost, now, user_id],
        )?;
        tx.execute(
            "INSERT INTO ecosystem_wallet_ledger (user_id, delta, kind, ref_id, note, created_at)
             VALUES (?1, ?2, 'redeem', ?3, ?4, ?5)",
            params![user_id, -legacy_cost, &order_id, &note, now],
        )?;
    }
    if sku.points_cost > legacy_cost {
        debit_prepaid(
            &tx,
            user_id,
            sku.points_cost - legacy_cost,
            &order_id,
            &note,
        )?;
    }
    tx.execute(
        "INSERT INTO ecosystem_orders
         (order_id, user_id, sku, product, tier, duration_days, points_cost, idempotency_key, receipt, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
        params![
            &order_id,
            user_id,
            &sku.sku,
            &sku.product,
            &sku.tier,
            sku.duration_days,
            sku.points_cost,
            idem,
            &receipt,
            now
        ],
    )?;
    tx.commit()?;

    let order = EcosystemOrderRecord {
        order_id,
        sku: sku.sku.clone(),
        product: sku.product.clone(),
        tier: sku.tier.clone(),
        duration_days: sku.duration_days,
        points_cost: sku.points_cost,
        receipt: receipt.clone(),
        created_at: now,
    };
    let fulfill_redirect_url = format!("{}?receipt={}", sku.fulfill_url, receipt);
    Ok(Json(RedeemResponse {
        ok: true,
        order,
        remaining_paid_points: remaining,
        fulfill_redirect_url,
    }))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/wallet/adjust",
    request_body = AdminWalletAdjustRequest,
    responses((status = 200, body = AdminWalletAdjustResponse), (status = 400), (status = 401))
)]
pub(crate) async fn admin_adjust_wallet(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<AdminWalletAdjustRequest>,
) -> Response {
    if let Err(resp) = check_admin_access(&headers, &st) {
        return *resp;
    }
    if req.delta_paid_points == 0 || req.ref_id.trim().is_empty() || req.note.trim().is_empty() {
        return WalletError::InvalidRequest("delta_paid_points、ref_id、note 均不能为空")
            .into_response();
    }
    if let Err(err) = ensure_tables(&st.store) {
        return WalletError::from(err).into_response();
    }
    let now = Utc::now().timestamp();
    let result = (|| -> Result<i64, WalletError> {
        let mut conn = st.store.lock_conn()?;
        let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
        let exists: bool = tx.query_row(
            "SELECT EXISTS(SELECT 1 FROM users WHERE id = ?1)",
            [req.user_id],
            |r| r.get(0),
        )?;
        if !exists {
            return Err(WalletError::NotFound("用户"));
        }
        tx.execute(
            "INSERT INTO ecosystem_wallets (user_id, paid_points, bonus_points, updated_at)
             VALUES (?1, 0, 0, ?2)
             ON CONFLICT(user_id) DO NOTHING",
            params![req.user_id, now],
        )?;
        let current: i64 = tx.query_row(
            "SELECT paid_points FROM ecosystem_wallets WHERE user_id = ?1",
            [req.user_id],
            |r| r.get(0),
        )?;
        let next = current + req.delta_paid_points;
        if next < 0 {
            return Err(WalletError::InsufficientPoints {
                required: -req.delta_paid_points,
                available: current,
            });
        }
        tx.execute(
            "UPDATE ecosystem_wallets SET paid_points = ?1, updated_at = ?2 WHERE user_id = ?3",
            params![next, now, req.user_id],
        )?;
        tx.execute(
            "INSERT INTO ecosystem_wallet_ledger (user_id, delta, kind, ref_id, note, created_at)
             VALUES (?1, ?2, 'admin_adjust', ?3, ?4, ?5)",
            params![
                req.user_id,
                req.delta_paid_points,
                req.ref_id.trim(),
                req.note.trim(),
                now
            ],
        )?;
        tx.commit()?;
        Ok(next)
    })();

    match result {
        Ok(paid_points) => Json(AdminWalletAdjustResponse {
            ok: true,
            user_id: req.user_id,
            paid_points,
        })
        .into_response(),
        Err(err) => err.into_response(),
    }
}

#[utoipa::path(
    get,
    path = "/api/v1/account/profile",
    responses((status = 200, body = AccountProfileResponse), (status = 401))
)]
pub(crate) async fn get_account_profile(
    State(st): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<AccountProfileResponse>, WalletError> {
    ensure_tables(&st.store)?;
    let user_id = resolve_user_id(&st.store, &headers)?;
    let conn = st.store.lock_conn()?;
    let (email, enabled): (String, i64) = conn.query_row(
        "SELECT email, enabled FROM users WHERE id = ?1",
        [user_id],
        |r| Ok((r.get(0)?, r.get(1)?)),
    )?;
    let status = if enabled != 0 {
        "active".to_owned()
    } else {
        "disabled".to_owned()
    };
    let funds = membership_funds(&conn, user_id)?;
    let paid_points = funds.paid();
    let bonus_points = funds.bonus;
    let unified_subject: Option<String> = conn
        .query_row(
            "SELECT subject FROM resource_identities WHERE user_id = ?1",
            [user_id],
            |r| r.get(0),
        )
        .optional()?;
    Ok(Json(AccountProfileResponse {
        ok: true,
        user_id,
        email,
        status,
        paid_points,
        bonus_points,
        unified_subject,
    }))
}

#[utoipa::path(
    patch,
    path = "/api/v1/account/profile",
    request_body = UpdateAccountProfileRequest,
    responses((status = 200, body = AccountProfileResponse), (status = 400), (status = 401))
)]
pub(crate) async fn update_account_profile(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<UpdateAccountProfileRequest>,
) -> Result<Json<AccountProfileResponse>, WalletError> {
    ensure_tables(&st.store)?;
    let user_id = resolve_user_id(&st.store, &headers)?;
    let email = req.email.trim().to_ascii_lowercase();
    if email.len() < 5 || email.len() > 120 || !email.contains('@') || email.contains(' ') {
        return Err(WalletError::InvalidRequest("邮箱格式无效"));
    }
    {
        let conn = st.store.lock_conn()?;
        conn.execute(
            "UPDATE users SET email = ?1 WHERE id = ?2",
            params![email, user_id],
        )?;
    }
    get_account_profile(State(st), headers).await
}

pub(crate) fn router() -> Router<AppState> {
    Router::new()
        .route("/api/v1/ecosystem/catalog", get(get_catalog))
        .route("/api/v1/ecosystem/wallet", get(get_wallet))
        .route("/api/v1/ecosystem/orders", get(get_orders))
        .route("/api/v1/ecosystem/redeem", post(redeem_sku))
        .route("/api/v1/admin/wallet/adjust", post(admin_adjust_wallet))
        .route(
            "/api/v1/account/profile",
            get(get_account_profile).patch(update_account_profile),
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
    use tempfile::tempdir;
    use tower::ServiceExt;

    #[tokio::test]
    async fn atomic_wallet_adjust_and_idempotent_moji_redeem() {
        let dir = tempdir().expect("tempdir");
        let db_path = dir.path().join("studio.db");
        let cfg = AppConfig {
            db_path: db_path.to_string_lossy().into_owned(),
            admin_token: "test-admin-secret".to_owned(),
            ..Default::default()
        };
        let store = Store::open(&cfg.db_path).expect("open store");
        let user = store
            .create_user("tester", "tester@lilyco42.top", 220, 30, "Go")
            .expect("create user");

        let app = build_router(AppState::new(store, std::sync::Arc::new(cfg)));

        // 1. Public catalog returns moji_go / moji_plus / moji_pro
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri("/api/v1/ecosystem/catalog")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let body: serde_json::Value =
            serde_json::from_slice(&res.into_body().collect().await.unwrap().to_bytes()).unwrap();
        assert!(body["skus"]
            .as_array()
            .unwrap()
            .iter()
            .any(|s| s["sku"] == "moji_plus" && s["points_cost"] == 199));

        // 2. Redeem without points returns 402 Payment Required
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/ecosystem/redeem")
                    .header(header::AUTHORIZATION, format!("Bearer {}", user.sub_token))
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(r#"{"sku":"moji_plus","idempotency_key":"k1"}"#))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::PAYMENT_REQUIRED);

        // 3. Admin credits 500 paid points
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/admin/wallet/adjust")
                    .header("x-admin-token", "test-admin-secret")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(format!(
                        r#"{{"user_id":{},"delta_paid_points":500,"ref_id":"topup-1","note":"test topup"}}"#,
                        user.id
                    )))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);

        // 4. Redeem moji_plus (199 pts) -> succeeds with 301 remaining + signed receipt
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/ecosystem/redeem")
                    .header(header::AUTHORIZATION, format!("Bearer {}", user.sub_token))
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(r#"{"sku":"moji_plus","idempotency_key":"k1"}"#))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let first: serde_json::Value =
            serde_json::from_slice(&res.into_body().collect().await.unwrap().to_bytes()).unwrap();
        assert_eq!(first["remaining_paid_points"], 301);
        let receipt1 = first["order"]["receipt"].as_str().unwrap().to_owned();
        assert!(receipt1.contains('.'));

        // 5. Same idempotency_key does NOT double-charge and returns identical receipt
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/ecosystem/redeem")
                    .header(header::AUTHORIZATION, format!("Bearer {}", user.sub_token))
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(r#"{"sku":"moji_plus","idempotency_key":"k1"}"#))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let replay: serde_json::Value =
            serde_json::from_slice(&res.into_body().collect().await.unwrap().to_bytes()).unwrap();
        assert_eq!(replay["remaining_paid_points"], 301);
        assert_eq!(replay["order"]["receipt"].as_str().unwrap(), receipt1);
    }

    #[tokio::test]
    async fn shared_prepaid_and_legacy_are_spent_atomically() {
        let dir = tempdir().unwrap();
        let path = dir.path().join("shared.db");
        let store = Store::open(path.to_str().unwrap()).unwrap();
        let user = store
            .create_user("buyer", "buyer@example.org", 220, 30, "Go")
            .unwrap();
        ensure_tables(&store).unwrap();
        let conn = rusqlite::Connection::open(&path).unwrap();
        conn.execute_batch("CREATE TABLE points_accounts(user_id INTEGER PRIMARY KEY, balance INTEGER, paid_balance INTEGER, bonus_balance INTEGER, non_withdrawable INTEGER, updated_at TEXT);
          CREATE TABLE points_ledger(id INTEGER PRIMARY KEY,user_id INTEGER,delta INTEGER,balance_after INTEGER,reason TEXT,reference TEXT,created_at TEXT,meta TEXT);
          CREATE TRIGGER fail_ledger BEFORE INSERT ON points_ledger BEGIN SELECT RAISE(ABORT,'offline'); END;").unwrap();
        conn.execute(
            "INSERT INTO points_accounts VALUES(?1,250,200,50,200,'')",
            [user.id],
        )
        .unwrap();
        conn.execute("INSERT INTO ecosystem_wallets VALUES(?1,10,0,0)", [user.id])
            .unwrap();
        let app = build_router(AppState::new(
            store,
            std::sync::Arc::new(AppConfig::default()),
        ));
        let request = |sku: &str, key: &str| {
            Request::builder()
                .method("POST")
                .uri("/api/v1/ecosystem/redeem")
                .header(header::AUTHORIZATION, format!("Bearer {}", user.sub_token))
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    serde_json::json!({"sku":sku,"idempotency_key":key}).to_string(),
                ))
                .unwrap()
        };
        let balance = || membership_funds(&conn, user.id).unwrap().paid();
        assert_eq!(balance(), 210);
        // cutout_pro now has accepts_wallet=true (commit 661e1e2); moji_pro (499 > 210) verifies 402 before ledger write.
        let insufficient = app
            .clone()
            .oneshot(request("moji_pro", "too_expensive"))
            .await
            .unwrap();
        assert_eq!(insufficient.status(), StatusCode::PAYMENT_REQUIRED);
        assert!(app
            .clone()
            .oneshot(request("moji_plus", "pay"))
            .await
            .unwrap()
            .status()
            .is_server_error());
        assert_eq!(balance(), 210);
        conn.execute_batch("DROP TRIGGER fail_ledger;").unwrap();
        for _ in 0..2 {
            let res = app
                .clone()
                .oneshot(request("moji_plus", "pay"))
                .await
                .unwrap();
            assert_eq!(res.status(), StatusCode::OK);
            assert_eq!(balance(), 11);
        }
        assert_eq!(
            app.clone()
                .oneshot(request("moji_go", "pay"))
                .await
                .unwrap()
                .status(),
            StatusCode::BAD_REQUEST
        );
        assert_eq!(
            app.clone()
                .oneshot(request("moji_plus", "again"))
                .await
                .unwrap()
                .status(),
            StatusCode::PAYMENT_REQUIRED
        );
        assert_eq!(conn.query_row("SELECT balance,paid_balance,bonus_balance,non_withdrawable FROM points_accounts WHERE user_id=?1",[user.id],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,i64>(1)?,r.get::<_,i64>(2)?,r.get::<_,i64>(3)?))).unwrap(),(61,11,50,11));
        let res = app
            .oneshot(
                Request::builder()
                    .uri("/api/v1/ecosystem/wallet")
                    .header(header::AUTHORIZATION, format!("Bearer {}", user.sub_token))
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let data: serde_json::Value =
            serde_json::from_slice(&res.into_body().collect().await.unwrap().to_bytes()).unwrap();
        assert_eq!(data["paid_points"], 11);
        assert_eq!(data["bonus_points"], 50);
        assert_eq!(data["ledger"].as_array().unwrap().len(), 2);
        assert_eq!(
            data["ledger"]
                .as_array()
                .unwrap()
                .iter()
                .map(|r| r["delta"].as_i64().unwrap())
                .sum::<i64>(),
            -199
        );
    }
}
