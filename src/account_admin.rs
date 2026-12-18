//! Private operations console. Credentials, receipts and payment payloads are never projected.
use crate::{
    routes::{check_admin_access, map_store_error, AppState},
    store::{Store, StoreError},
};
use axum::{
    extract::{Path, Query, State},
    http::{header, HeaderMap},
    response::{IntoResponse, Response},
    routing::{get, post},
    Json, Router,
};
use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension, TransactionBehavior};
use serde::Deserialize;
use serde_json::{json, Value};
mod apps;
mod ledger;
pub(crate) mod members;
pub(crate) mod roles;
#[cfg(test)]
mod tests;
type Result<T> = std::result::Result<T, StoreError>;

pub(crate) fn router() -> Router<AppState> {
    Router::new()
        .route("/api/v1/admin/accounts", get(list))
        .route(
            "/api/v1/admin/accounts/roles",
            get(roles::list).post(roles::change),
        )
        .route("/api/v1/admin/accounts/ledger", get(ledger::list))
        .route("/api/v1/admin/accounts/memberships", get(members::list))
        .route("/api/v1/admin/accounts/{id}", get(detail))
        .route("/api/v1/admin/accounts/{id}/action", post(action))
        .route("/api/v1/admin/accounts/{id}/apps", get(apps::get_info))
}

fn reply(result: Result<Value>) -> Response {
    let mut r = match result {
        Ok(data) => Json(json!({"ok":true,"data":data})).into_response(),
        Err(e) => map_store_error(e),
    };
    r.headers_mut().insert(
        header::CACHE_CONTROL,
        header::HeaderValue::from_static("private, no-store"),
    );
    r
}

#[derive(Deserialize, Default)]
struct Search {
    #[serde(default)]
    q: String,
    #[serde(default)]
    page: u32,
    #[serde(default)]
    filter: String,
}

async fn list(
    State(st): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<Search>,
) -> Response {
    if let Err(r) = check_admin_access(&headers, &st) {
        return *r;
    }
    reply(search(&st.store, &query))
}

fn search(store: &Store, query: &Search) -> Result<Value> {
    let term = query.q.trim();
    if term.len() > 254
        || !matches!(
            query.filter.as_str(),
            "" | "active" | "disabled" | "unlinked"
        )
    {
        return Err(StoreError::Validation("查询条件无效".into()));
    }
    let db = store.lock_conn()?;
    let source="WITH directory AS (
 SELECT u.id,u.username,u.email,u.enabled,u.created_at,u.plan_name,u.expire_at,c.username login,c.email login_email,c.id credential
 FROM users u LEFT JOIN account_credentials c ON c.user_id=u.id
 UNION ALL
 SELECT NULL,username,email,NULL,created_at,NULL,NULL,username,email,id FROM account_credentials WHERE user_id IS NULL)
 SELECT * FROM directory WHERE
 (?1='' OR id=CAST(?1 AS INTEGER) AND CAST(id AS TEXT)=?1 OR instr(lower(username),lower(?1)) OR instr(lower(email),lower(?1))
 OR instr(lower(login),lower(?1)) OR instr(lower(login_email),lower(?1)))
 AND (?2='' OR (?2='active' AND enabled=1) OR (?2='disabled' AND enabled=0) OR (?2='unlinked' AND id IS NULL))";
    let count: i64 = db.query_row(
        &format!("SELECT count(*) FROM ({source})"),
        params![term, query.filter],
        |r| r.get(0),
    )?;
    let mut stmt = db.prepare(&format!(
        "{source} ORDER BY id IS NULL,id DESC,credential DESC LIMIT 25 OFFSET ?3"
    ))?;
    let rows = stmt
        .query_map(
            params![term, query.filter, i64::from(query.page) * 25],
            |r| {
                let email: String = r.get(2)?;
                let login_email: Option<String> = r.get(8)?;
                Ok(json!({
                    "id": r.get::<_,Option<i64>>(0)?,
                    "username": r.get::<_,String>(1)?,
                    "email": if email.is_empty(){login_email.unwrap_or_default()}else{email},
                    "enabled": r.get::<_,Option<bool>>(3)?,
                    "created": r.get::<_,i64>(4)?,
                    "plan": r.get::<_,Option<String>>(5)?,
                    "expires": r.get::<_,Option<i64>>(6)?,
                    "login": r.get::<_,Option<String>>(7)?,
                    "credential": r.get::<_,Option<i64>>(9)?
                }))
            },
        )?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(json!({
        "total": count,
        "items": rows
    }))
}
fn exists(db: &Connection, table: &str) -> Result<bool> {
    Ok(db.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE name=? AND type='table')",
        [table],
        |r| r.get(0),
    )?)
}
fn history(db: &Connection, id: i64, sql: &str) -> Result<Vec<Value>> {
    let mut stmt = db.prepare(sql)?;
    let rows = stmt
        .query_map([id], |r| {
            Ok(json!({
                "time": r.get::<_,i64>(0)?,
                "kind": r.get::<_,String>(1)?,
                "reference": r.get::<_,String>(2)?,
                "amount": r.get::<_,Option<f64>>(3)?,
                "status": r.get::<_,String>(4)?
            }))
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(rows)
}
fn account(db: &Connection, id: i64) -> Result<Value> {
    let now = Utc::now().timestamp();
    db.query_row("SELECT u.id,u.username,u.email,u.enabled,u.created_at,u.plan_name,u.expire_at,
 u.total_bytes,u.upload_bytes+u.download_bytes,c.username,c.email,
 (SELECT COUNT(*) FROM resource_sessions WHERE user_id=u.id AND expires_at>?2),
 (SELECT COUNT(*) FROM auth_failures WHERE at>?3 AND bucket IN ('pw-account:'||lower(c.username),'pw-account:'||lower(nullif(c.email,'')))),
 EXISTS(SELECT 1 FROM resource_identities WHERE user_id=u.id)
 FROM users u LEFT JOIN account_credentials c ON c.user_id=u.id WHERE u.id=?1",params![id,now,now-900],|r|{
    Ok(json!({
        "id": r.get::<_,i64>(0)?,
        "username": r.get::<_,String>(1)?,
        "email": r.get::<_,String>(2)?,
        "enabled": r.get::<_,bool>(3)?,
        "created": r.get::<_,i64>(4)?,
        "plan": r.get::<_,String>(5)?,
        "expires": r.get::<_,i64>(6)?,
        "total": r.get::<_,i64>(7)?,
        "used": r.get::<_,i64>(8)?,
        "login": r.get::<_,Option<String>>(9)?,
        "loginEmail": r.get::<_,Option<String>>(10)?,
        "sessions": r.get::<_,i64>(11)?,
        "failures": r.get::<_,i64>(12)?,
        "identified": r.get::<_,bool>(13)?
    }))
 }).optional()?.ok_or(StoreError::NotFound("account"))
}

fn overview(store: &Store, id: i64) -> Result<Value> {
    let mut db = store.lock_conn()?;
    let tx = db.transaction()?;
    let mut a = account(&tx, id)?;
    if exists(&tx, "points_accounts")? {
        let balances = tx
            .query_row(
                "SELECT paid_balance,bonus_balance FROM points_accounts WHERE user_id=?",
                [id],
                |r| Ok((r.get::<_, i64>(0)?, r.get::<_, i64>(1)?)),
            )
            .optional()?
            .unwrap_or_default();
        a["wallet"] = json!({"paid":balances.0,"bonus":balances.1});
    }
    if exists(&tx, "ecosystem_wallets")? {
        a["legacy"] = json!(tx
            .query_row(
                "SELECT paid_points FROM ecosystem_wallets WHERE user_id=?",
                [id],
                |r| r.get::<_, i64>(0)
            )
            .optional()?
            .unwrap_or_default());
    }
    for (key, table, sql) in [
        ("payments", "wallet_orders",
         "SELECT unixepoch(created_at),payment_method,order_no,amount_cny,status FROM wallet_orders WHERE user_id=? ORDER BY id DESC LIMIT 25"),
        ("points", "points_ledger",
         "SELECT unixepoch(created_at),reason,coalesce(reference,''),delta,'余额 '||balance_after FROM points_ledger WHERE user_id=? ORDER BY id DESC LIMIT 25"),
        ("redemptions", "ecosystem_orders",
         "SELECT created_at,sku,order_id,points_cost,duration_days||' 天' FROM ecosystem_orders WHERE user_id=? ORDER BY created_at DESC LIMIT 25"),
        ("orders", "orders",
         "SELECT created_at,plan_name,order_no,amount_cny,status FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 25"),
        ("audit", "audit_logs",
         "SELECT created_at,action,detail,NULL,'' FROM audit_logs WHERE target='account:'||? ORDER BY id DESC LIMIT 25"),
    ] {
        if exists(&tx,table)? {
            a[key]=json!(history(&tx,id,sql)?);
        }
    }
    tx.commit()?;
    Ok(a)
}
async fn detail(State(st): State<AppState>, headers: HeaderMap, Path(id): Path<i64>) -> Response {
    if let Err(r) = check_admin_access(&headers, &st) {
        return *r;
    }
    reply(overview(&st.store, id))
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Action {
    kind: String,
    reason: String,
    expected: bool,
    #[serde(default)]
    until: Option<i64>,
    #[serde(default)]
    previous: Option<String>,
}
fn audit(db: &Connection, id: i64, action: &str, reason: &str) -> Result<()> {
    db.execute(
        "INSERT INTO audit_logs(action,target,detail,created_at) VALUES(?,?,?,?)",
        params![
            format!("account.{action}"),
            format!("account:{id}"),
            reason,
            Utc::now().timestamp()
        ],
    )?;
    Ok(())
}
fn local(store: &Store, id: i64, change: &Action) -> Result<Value> {
    let mut db = store.lock_conn()?;
    let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let current = account(&tx, id)?;
    if current["enabled"] != change.expected {
        return Err(StoreError::Conflict("账号状态已变化，请刷新".into()));
    }
    let kind = change.kind.as_str();
    match kind {
        "disable" if change.expected => {
            tx.execute("INSERT INTO account_holds(user_id) VALUES(?)", [id])?;
            tx.execute("UPDATE users SET enabled=0 WHERE id=?", [id])?;
        }
        "enable" if !change.expected => {
            tx.execute("DELETE FROM account_holds WHERE user_id=?", [id])?;
            tx.execute("UPDATE users SET enabled=1 WHERE id=?", [id])?;
        }
        "revoke" => {}
        "vpn.extend" if change.expected => {
            if change.until != current["expires"].as_i64()
                || current["total"].as_i64().unwrap_or_default() <= 0
                || change.until.unwrap_or_default() <= 0
            {
                return Err(StoreError::Conflict("专线状态已变化或未设置到期日".into()));
            }
            tx.execute(
                "UPDATE users SET expire_at=max(expire_at,?1)+30*86400 WHERE id=?2",
                params![Utc::now().timestamp(), id],
            )?;
        }
        _ => return Err(StoreError::Validation("账号操作无效".into())),
    }
    if matches!(kind, "disable" | "revoke") {
        tx.execute("DELETE FROM resource_sessions WHERE user_id=?", [id])?;
    }
    audit(&tx, id, kind, change.reason.trim())?;
    tx.commit()?;
    Ok(json!({
        "changed": true
    }))
}
async fn action(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<i64>,
    Json(change): Json<Action>,
) -> Response {
    if let Err(r) = check_admin_access(&headers, &st) {
        return *r;
    }
    if !(2..=160).contains(&change.reason.trim().chars().count())
        || change.reason.chars().any(char::is_control)
    {
        return reply(Err(StoreError::Validation(
            "请填写 2 到 160 字的操作原因".into(),
        )));
    }
    if let Err(e) = roles::regular(&st, id) {
        return reply(Err(e));
    }
    if change.kind.starts_with("moji.") {
        reply(apps::apply(&st.store, id, &change).await)
    } else {
        reply(local(&st.store, id, &change))
    }
}
