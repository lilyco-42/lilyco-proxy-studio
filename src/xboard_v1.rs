//! Xboard V1 Compatibility Layer (Guest / Client / Passport / User / Server UniProxy).
//! Allows existing V2bX, XrayR, Clash Verge, sing-box, and Xboard clients to connect seamlessly.

use crate::clash::{
    detect_sub_format, format_subscription_userinfo, render_base64_uris,
    render_clash_yaml_with_rules, render_singbox_json_with_rules, rule_provider_url, SubFormat,
    SubscriptionRenderOptions,
};
use crate::routes::{check_admin_token, map_store_error, AppState};
use axum::extract::{Query, State};
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::Utc;
use serde::Deserialize;
use std::collections::HashMap;

#[derive(Debug, Deserialize)]
pub struct TokenQuery {
    pub token: Option<String>,
    pub flag: Option<String>,
    pub format: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CouponCheckBody {
    pub plan_code: String,
    pub code: String,
}

#[derive(Debug, Deserialize)]
pub struct CancelOrderBody {
    pub sub_token: String,
    pub order_no: String,
}

#[derive(Debug, Deserialize)]
pub struct UserTokenBody {
    pub sub_token: String,
}

#[derive(Debug, Deserialize)]
pub struct LoginBody {
    pub username_or_token: String,
}

fn check_server_token(
    query: &TokenQuery,
    headers: &HeaderMap,
    st: &AppState,
) -> Result<(), Box<Response>> {
    if check_admin_token(headers, &st.config).is_ok() {
        return Ok(());
    }
    if let Some(tok) = query.token.as_deref() {
        let mut synthetic = HeaderMap::new();
        if let Ok(hv) = HeaderValue::from_str(tok) {
            synthetic.insert("x-admin-token", hv);
            if check_admin_token(&synthetic, &st.config).is_ok() {
                return Ok(());
            }
        }
    }
    Err(Box::new(
        (
            StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({ "ok": false, "code": "E_UNAUTHORIZED", "message": "invalid server token" })),
        )
            .into_response(),
    ))
}

async fn guest_comm_config() -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "ok": true,
        "data": {
            "app_name": "Lilyco Proxy Studio",
            "currency": "CNY",
            "currency_symbol": "¥",
            "invite_bonus_gb": 10,
            "is_email_verify": 0,
            "is_invite_force": 0,
            "version": env!("CARGO_PKG_VERSION")
        }
    }))
}

async fn guest_plan_fetch(State(st): State<AppState>) -> Response {
    match st.store.list_plans(true) {
        Ok(plans) => Json(serde_json::json!({ "ok": true, "data": plans })).into_response(),
        Err(e) => map_store_error(e),
    }
}

/// Xboard `/api/v1/client/subscribe?token=...&flag=clash|singbox|base64`
async fn client_subscribe(
    State(st): State<AppState>,
    Query(q): Query<TokenQuery>,
    headers: HeaderMap,
) -> Response {
    let Some(token) = q.token.as_deref().map(str::trim).filter(|s| !s.is_empty()) else {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "ok": false, "message": "missing ?token=" })),
        )
            .into_response();
    };
    let user = match st.store.subscription_by_token(token) {
        Ok(Some(u)) => u,
        Ok(None) => {
            return (
                StatusCode::NOT_FOUND,
                Json(serde_json::json!({ "ok": false, "code": "E_SUB_NOT_FOUND", "message": "subscription not found" })),
            )
                .into_response();
        }
        Err(e) => return map_store_error(e),
    };
    let nodes = match st.store.list_nodes(true) {
        Ok(n) => n,
        Err(e) => return map_store_error(e),
    };
    let ua = headers
        .get(header::USER_AGENT)
        .and_then(|v| v.to_str().ok());
    let fmt = detect_sub_format(q.format.as_deref().or(q.flag.as_deref()), ua);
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

async fn passport_login(State(st): State<AppState>, Json(body): Json<LoginBody>) -> Response {
    let key = body.username_or_token.trim();
    match st.store.find_user_by_token(key) {
        Ok(Some(user)) => {
            return Json(serde_json::json!({ "ok": true, "data": user })).into_response();
        }
        Ok(None) => {}
        Err(error) => return map_store_error(error),
    }
    (
        StatusCode::UNAUTHORIZED,
        Json(serde_json::json!({ "ok": false, "code": "E_UNAUTHORIZED", "message": "invalid subscription token" })),
    )
        .into_response()
}

async fn user_coupon_check(
    State(st): State<AppState>,
    Json(body): Json<CouponCheckBody>,
) -> Response {
    match st.store.preview_coupon(&body.plan_code, &body.code) {
        Ok((orig, discounted, coupon)) => Json(serde_json::json!({
            "ok": true,
            "data": {
                "original_price": orig,
                "final_price": discounted,
                "saved_cny": ((orig - discounted) * 100.0).round() / 100.0,
                "coupon": coupon
            }
        }))
        .into_response(),
        Err(e) => map_store_error(e),
    }
}

async fn user_order_cancel(
    State(st): State<AppState>,
    Json(body): Json<CancelOrderBody>,
) -> Response {
    match st
        .store
        .cancel_pending_order(&body.sub_token, &body.order_no)
    {
        Ok(order) => Json(serde_json::json!({ "ok": true, "data": order })).into_response(),
        Err(e) => map_store_error(e),
    }
}

async fn user_reset_security(
    State(st): State<AppState>,
    Json(body): Json<UserTokenBody>,
) -> Response {
    let user = match st.store.find_user_by_token(&body.sub_token) {
        Ok(Some(u)) => u,
        Ok(None) => {
            return (
                StatusCode::NOT_FOUND,
                Json(serde_json::json!({ "ok": false, "message": "subscriber not found" })),
            )
                .into_response();
        }
        Err(e) => return map_store_error(e),
    };
    match st.store.reset_user_token(user.id) {
        Ok(updated) => Json(serde_json::json!({ "ok": true, "data": updated })).into_response(),
        Err(e) => map_store_error(e),
    }
}

async fn user_knowledge_fetch() -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "ok": true,
        "data": [
            {
                "id": 1,
                "category": "桌面端",
                "title": "Windows / macOS / Linux · Clash Verge Rev 一键配置指南",
                "summary": "下载开源 Clash Verge Rev，点击首页「一键导入」即可自动同步节点与字节级剩余流量进度条。"
            },
            {
                "id": 2,
                "category": "移动端",
                "title": "Android (FlClash) & iOS (Shadowrocket) 极速上手",
                "summary": "自动识别客户端 User-Agent，Android 下发 Mihomo YAML，iOS 自动下发 Base64 节点列表。"
            },
            {
                "id": 3,
                "category": "计费说明",
                "title": "流量计费、节点倍率与到期顺延规则",
                "summary": "单账本精确字节统计；多倍率节点按倍率自动折算；续费或兑换卡密自动叠加剩余流量并顺延到期日。"
            }
        ]
    }))
}

/// Xboard UniProxy `GET /api/v1/server/UniProxy/user` (V2bX / XrayR drop-in compatible)
async fn uniproxy_users(
    State(st): State<AppState>,
    Query(q): Query<TokenQuery>,
    headers: HeaderMap,
) -> Response {
    if let Err(resp) = check_server_token(&q, &headers, &st) {
        return *resp;
    }
    let now = Utc::now().timestamp();
    match st.store.list_uniproxy_users(now) {
        Ok(rows) => {
            let users: Vec<serde_json::Value> = rows
                .into_iter()
                .map(|(id, uuid, speed_limit_mbps)| {
                    let speed_limit = if speed_limit_mbps > 0 {
                        Some(speed_limit_mbps)
                    } else {
                        None
                    };
                    serde_json::json!({ "id": id, "uuid": uuid, "speed_limit": speed_limit })
                })
                .collect();
            Json(serde_json::json!({ "users": users })).into_response()
        }
        Err(e) => map_store_error(e),
    }
}

/// Xboard UniProxy `POST /api/v1/server/UniProxy/push` (`{"<user_id>": [upload, download]}`)
async fn uniproxy_push(
    State(st): State<AppState>,
    Query(q): Query<TokenQuery>,
    headers: HeaderMap,
    Json(payload): Json<HashMap<String, Vec<i64>>>,
) -> Response {
    if let Err(resp) = check_server_token(&q, &headers, &st) {
        return *resp;
    }
    let mut entries = Vec::new();
    for (uid_str, pair) in payload {
        if let Ok(uid) = uid_str.parse::<i64>() {
            let up = pair.first().copied().unwrap_or(0);
            let down = pair.get(1).copied().unwrap_or(0);
            entries.push((uid, up, down));
        }
    }
    match st.store.push_uniproxy_traffic(&entries) {
        Ok(updated) => {
            Json(serde_json::json!({ "ok": true, "data": true, "updated_users": updated }))
                .into_response()
        }
        Err(e) => map_store_error(e),
    }
}

pub fn xboard_v1_router() -> Router<AppState> {
    Router::new()
        .route("/api/v1/guest/comm/config", get(guest_comm_config))
        .route("/api/v1/guest/plan/fetch", get(guest_plan_fetch))
        .route("/api/v1/client/subscribe", get(client_subscribe))
        .route("/api/v1/passport/auth/login", post(passport_login))
        .route("/api/v1/user/coupon/check", post(user_coupon_check))
        .route("/api/v1/user/order/cancel", post(user_order_cancel))
        .route("/api/v1/user/resetSecurity", post(user_reset_security))
        .route("/api/v1/user/knowledge/fetch", get(user_knowledge_fetch))
        .route("/api/v1/server/UniProxy/user", get(uniproxy_users))
        .route("/api/v1/server/UniProxy/push", post(uniproxy_push))
}
