use axum::body::Body;
use axum::http::{header, Method, Request, StatusCode};
use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use http_body_util::BodyExt;
use lilyco_proxy_studio::config::AppConfig;
use lilyco_proxy_studio::routes::{build_router, AppState};
use lilyco_proxy_studio::store::{Store, BYTES_PER_GB};
use serde_json::{json, Value};
use std::sync::Arc;
use tempfile::NamedTempFile;
use tower::ServiceExt;

const TEST_ADMIN_TOKEN: &str = "audit_secret_token_2026_x9z";

fn make_app(admin_token: &str) -> (axum::Router, Store, NamedTempFile) {
    let tmp = NamedTempFile::new().expect("temp db");
    let db_path = tmp.path().to_string_lossy().to_string();
    let store = Store::open(&db_path).expect("open sqlite store");
    let cfg = Arc::new(AppConfig {
        db_path,
        admin_token: admin_token.to_string(),
        static_dir: "/nonexistent".into(),
        rate_limit_per_min: 1000,
        ..AppConfig::default()
    });
    let app = build_router(AppState::new(store.clone(), cfg));
    (app, store, tmp)
}

async fn send_json(
    app: &axum::Router,
    method: Method,
    uri: &str,
    body: Option<Value>,
    extra_headers: &[(&str, &str)],
) -> (StatusCode, axum::http::HeaderMap, String) {
    let mut builder = Request::builder().method(method).uri(uri);
    for (k, v) in extra_headers {
        builder = builder.header(*k, *v);
    }
    let req = if let Some(json_body) = body {
        builder
            .header(header::CONTENT_TYPE, "application/json")
            .body(Body::from(json_body.to_string()))
            .expect("build json req")
    } else {
        builder.body(Body::empty()).expect("build empty req")
    };

    let resp = app.clone().oneshot(req).await.expect("oneshot");
    let status = resp.status();
    let headers = resp.headers().clone();
    let bytes = resp
        .into_body()
        .collect()
        .await
        .expect("collect")
        .to_bytes();
    (status, headers, String::from_utf8_lossy(&bytes).to_string())
}

#[tokio::test]
async fn rule_provider_files_are_served_publicly() {
    let tmp = NamedTempFile::new().expect("temp db");
    let db_path = tmp.path().to_string_lossy().to_string();
    let store = Store::open(&db_path).expect("open sqlite store");
    let rules = tempfile::tempdir().expect("rules tempdir");
    std::fs::write(
        rules.path().join("anti-ad.yaml"),
        "payload:\n  - '+.ads.example.com'\n",
    )
    .expect("write rule file");
    let cfg = Arc::new(AppConfig {
        db_path,
        admin_token: TEST_ADMIN_TOKEN.to_string(),
        static_dir: "/nonexistent".into(),
        rules_dir: rules.path().to_string_lossy().to_string(),
        rate_limit_per_min: 1000,
        ..AppConfig::default()
    });
    let app = build_router(AppState::new(store, cfg));
    let (status, headers, body) =
        send_json(&app, Method::GET, "/rules/anti-ad.yaml", None, &[]).await;
    assert_eq!(status, StatusCode::OK);
    assert!(body.contains("ads.example.com"));
    assert!(headers
        .get(header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .unwrap_or_default()
        .contains("yaml"));
}

#[tokio::test]
async fn configured_subscription_origin_is_used_by_both_route_families() {
    let temp = NamedTempFile::new().expect("temp db");
    let path = temp.path().to_string_lossy().into_owned();
    let store = Store::open(&path).expect("open sqlite store");
    let config = Arc::new(AppConfig {
        db_path: path,
        static_dir: "/nonexistent".into(),
        public_base_url: "https://lilyco42.top".into(),
        ..AppConfig::default()
    });
    let app = build_router(AppState::new(store, config));
    for path in [
        "/sub/demo_token_2026?format=clash",
        "/api/v1/client/subscribe?token=demo_token_2026&flag=singbox",
    ] {
        let (status, _, body) = send_json(&app, Method::GET, path, None, &[]).await;
        assert_eq!(status, StatusCode::OK);
        assert!(body.contains("https://lilyco42.top/rules/anti-ad"));
        assert!(!body.contains("https://lain42.top/proxy-studio/rules/"));
    }
}

#[tokio::test]
async fn subscriber_login_requires_the_subscription_token() {
    let (app, _, _db) = make_app(TEST_ADMIN_TOKEN);
    for id in ["demo", "demo@lilyco.dev"] {
        let (status, _, body) = send_json(
            &app,
            Method::POST,
            "/api/v1/passport/auth/login",
            Some(json!({ "username_or_token": id })),
            &[],
        )
        .await;
        assert_eq!(status, StatusCode::UNAUTHORIZED);
        assert!(!body.contains("sub_token"));
    }
    let (status, _, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/passport/auth/login",
        Some(json!({ "username_or_token": "demo_token_2026" })),
        &[],
    )
    .await;
    assert_eq!(status, StatusCode::OK);
}

#[tokio::test]
async fn clash_verge_ua_returns_yaml_userinfo_and_security_headers() {
    let (app, _store, _tmp) = make_app(TEST_ADMIN_TOKEN);
    let (status, headers, body) = send_json(
        &app,
        Method::GET,
        "/sub/demo_token_2026",
        None,
        &[("user-agent", "clash-verge/v2.2.3")],
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert!(headers
        .get(header::CONTENT_TYPE)
        .unwrap()
        .to_str()
        .unwrap()
        .contains("text/yaml"));
    assert_eq!(headers.get("x-content-type-options").unwrap(), "nosniff");
    assert_eq!(headers.get("x-frame-options").unwrap(), "DENY");
    assert_eq!(headers.get("cache-control").unwrap(), "no-store");
    let ui = headers
        .get("subscription-userinfo")
        .unwrap()
        .to_str()
        .unwrap();
    assert!(ui.starts_with("upload=2147483648; download=15032385536; total=107374182400; expire="));
    assert!(body.contains("proxies:"));
}

#[tokio::test]
async fn singbox_and_shadowrocket_ua_auto_detect() {
    let (app, _store, _tmp) = make_app(TEST_ADMIN_TOKEN);

    let (st_sb, hdr_sb, body_sb) = send_json(
        &app,
        Method::GET,
        "/sub/demo_token_2026",
        None,
        &[("user-agent", "sing-box 1.10.2")],
    )
    .await;
    assert_eq!(st_sb, StatusCode::OK);
    assert!(hdr_sb
        .get(header::CONTENT_TYPE)
        .unwrap()
        .to_str()
        .unwrap()
        .contains("application/json"));
    let parsed: Value = serde_json::from_str(&body_sb).expect("valid sing-box json");
    assert!(parsed["outbounds"].as_array().unwrap().len() >= 5);

    let (st_sr, _, body_sr) = send_json(
        &app,
        Method::GET,
        "/sub/demo_token_2026",
        None,
        &[("user-agent", "Shadowrocket/2.2.50")],
    )
    .await;
    assert_eq!(st_sr, StatusCode::OK);
    let decoded = String::from_utf8(STANDARD.decode(body_sr.trim()).unwrap()).unwrap();
    assert!(decoded.contains("vless://"));
    assert!(decoded.contains("hysteria2://"));
}

#[tokio::test]
async fn checkout_creates_pending_order_and_idempotent_confirm_prevents_double_spend() {
    let (app, store, _tmp) = make_app(TEST_ADMIN_TOKEN);
    let before = store
        .find_user_by_token("demo_token_2026")
        .unwrap()
        .unwrap();

    // 1. Public checkout MUST only create a pending order (NO free quota!)
    let (st_co, _, body_co) = send_json(
        &app,
        Method::POST,
        "/api/v1/orders/checkout",
        Some(json!({ "sub_token": "demo_token_2026", "plan_code": "ultra_220g" })),
        &[],
    )
    .await;
    assert_eq!(st_co, StatusCode::OK);
    let co_val: Value = serde_json::from_str(&body_co).unwrap();
    assert_eq!(co_val["data"]["status"], "pending");
    let order_no = co_val["data"]["order_no"].as_str().unwrap().to_string();

    let after_pending = store
        .find_user_by_token("demo_token_2026")
        .unwrap()
        .unwrap();
    assert_eq!(after_pending.total_bytes, before.total_bytes);

    // 2. Unauthenticated confirm MUST be rejected with 401
    let (st_unauth, _, _) = send_json(
        &app,
        Method::POST,
        &format!("/api/v1/orders/{order_no}/confirm"),
        None,
        &[],
    )
    .await;
    assert_eq!(st_unauth, StatusCode::UNAUTHORIZED);

    // 3. Authenticated confirm credits quota exactly ONCE
    let (st_ok, _, _) = send_json(
        &app,
        Method::POST,
        &format!("/api/v1/orders/{order_no}/confirm"),
        None,
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_ok, StatusCode::OK);
    let after_confirm = store
        .find_user_by_token("demo_token_2026")
        .unwrap()
        .unwrap();
    assert_eq!(
        after_confirm.total_bytes,
        before.total_bytes + 220 * BYTES_PER_GB
    );

    // 4. Replaying confirm MUST return 409 Conflict and NOT double-credit!
    let (st_replay, _, _) = send_json(
        &app,
        Method::POST,
        &format!("/api/v1/orders/{order_no}/confirm"),
        None,
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_replay, StatusCode::CONFLICT);
    let after_replay = store
        .find_user_by_token("demo_token_2026")
        .unwrap()
        .unwrap();
    assert_eq!(after_replay.total_bytes, after_confirm.total_bytes);
}

#[tokio::test]
async fn fail_closed_admin_auth_rejects_empty_and_wrong_tokens() {
    let (app, _store, _tmp) = make_app("");
    let (st, _, _) = send_json(&app, Method::GET, "/api/v1/admin/users", None, &[]).await;
    assert_eq!(st, StatusCode::UNAUTHORIZED);

    let (app2, _store2, _tmp2) = make_app(TEST_ADMIN_TOKEN);
    let (st_wrong, _, _) = send_json(
        &app2,
        Method::GET,
        "/api/v1/nodes/active-users",
        None,
        &[("x-admin-token", "wrong")],
    )
    .await;
    assert_eq!(st_wrong, StatusCode::UNAUTHORIZED);

    let (st_bearer, _, _) = send_json(
        &app2,
        Method::GET,
        "/api/v1/nodes/active-users",
        None,
        &[("authorization", &format!("Bearer {TEST_ADMIN_TOKEN}"))],
    )
    .await;
    assert_eq!(st_bearer, StatusCode::OK);
}

#[tokio::test]
async fn oversized_body_is_rejected_with_413() {
    let (app, _store, _tmp) = make_app(TEST_ADMIN_TOKEN);
    let huge = "A".repeat(100 * 1024);
    let req = Request::builder()
        .method(Method::POST)
        .uri("/api/v1/orders/checkout")
        .header(header::CONTENT_TYPE, "application/json")
        .body(Body::from(huge))
        .unwrap();
    let resp = app.oneshot(req).await.unwrap();
    assert_eq!(resp.status(), StatusCode::PAYLOAD_TOO_LARGE);
}

#[tokio::test]
async fn quota_exhaustion_expiry_disable_and_token_reset() {
    let (app, store, _tmp) = make_app(TEST_ADMIN_TOKEN);
    let demo = store
        .find_user_by_token("demo_token_2026")
        .unwrap()
        .unwrap();

    // Exhaust quota
    store
        .report_traffic("demo_token_2026", 0, 100 * BYTES_PER_GB, 1.0)
        .unwrap();
    let (_, _, body_exh) = send_json(&app, Method::GET, "/sub/demo_token_2026", None, &[]).await;
    assert!(body_exh.contains("流量已用尽"));
    assert!(!body_exh.contains("hk01.example.com"));

    // Reset token invalidates old token immediately
    let (st_rst, _, body_rst) = send_json(
        &app,
        Method::POST,
        &format!("/api/v1/admin/users/{}/reset-token", demo.id),
        None,
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_rst, StatusCode::OK);
    let v: Value = serde_json::from_str(&body_rst).unwrap();
    let new_tok = v["data"]["sub_token"].as_str().unwrap();

    let (old_st, _, _) = send_json(&app, Method::GET, "/sub/demo_token_2026", None, &[]).await;
    assert_eq!(old_st, StatusCode::NOT_FOUND);
    let (new_st, _, _) = send_json(&app, Method::GET, &format!("/sub/{new_tok}"), None, &[]).await;
    assert_eq!(new_st, StatusCode::OK);
}

#[tokio::test]
async fn concurrent_multiplier_traffic_reporting_is_exact() {
    let (app, store, _tmp) = make_app(TEST_ADMIN_TOKEN);
    let u = store.create_user("conc_sec", "", 500, 30, "Pro").unwrap();

    let mut handles = Vec::new();
    for _ in 0..20 {
        let app_clone = app.clone();
        let token = u.sub_token.clone();
        handles.push(tokio::spawn(async move {
            let (st, _, _) = send_json(
                &app_clone,
                Method::POST,
                "/api/v1/nodes/report",
                Some(json!({
                    "uuid_or_token": token,
                    "upload_bytes": 2_000_000,
                    "download_bytes": 4_000_000,
                    "multiplier": 0.5
                })),
                &[("x-admin-token", TEST_ADMIN_TOKEN)],
            )
            .await;
            assert_eq!(st, StatusCode::OK);
        }));
    }
    for h in handles {
        h.await.unwrap();
    }
    let updated = store.find_user_by_id(u.id).unwrap().unwrap();
    assert_eq!(updated.upload_bytes, 20_000_000);
    assert_eq!(updated.download_bytes, 40_000_000);
}

#[tokio::test]
async fn rejects_invalid_node_port_and_malicious_username() {
    let (app, _store, _tmp) = make_app(TEST_ADMIN_TOKEN);
    let (st_user, _, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/users",
        Some(json!({ "username": "bad user; DROP TABLE", "traffic_gb": 10, "duration_days": 30 })),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_user, StatusCode::BAD_REQUEST);

    let (st_node, _, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/nodes",
        Some(json!({ "name": "BadPort", "region": "HK", "host": "1.2.3.4", "port": 99999 })),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_node, StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn commercial_plan_crud_coupon_discount_and_announcements() {
    let (app, _store, _tmp) = make_app(TEST_ADMIN_TOKEN);

    // 1. Create custom plan + update its price & traffic GB
    let (st_p, _, body_p) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/plans",
        Some(json!({
            "code": "quarter_500g",
            "name": "季卡 500GB",
            "tagline": "90天大流量",
            "price_cny": 100.0,
            "traffic_gb": 500,
            "duration_days": 90
        })),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_p, StatusCode::OK);
    let plan_id = serde_json::from_str::<Value>(&body_p).unwrap()["data"]["id"]
        .as_i64()
        .unwrap();

    let (st_up, _, body_up) = send_json(
        &app,
        Method::PUT,
        &format!("/api/v1/admin/plans/{plan_id}"),
        Some(json!({ "price_cny": 80.0, "traffic_gb": 600 })),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_up, StatusCode::OK);
    let up_val: Value = serde_json::from_str(&body_up).unwrap();
    assert_eq!(up_val["data"]["price_cny"], 80.0);
    assert_eq!(up_val["data"]["traffic_gb"], 600);

    // 2. Create single-use 25% coupon -> 80.0 * 0.75 = 60.0 -> 2nd use returns 409
    let (st_cp, _, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/coupons",
        Some(json!({
            "code": "LAUNCH25",
            "discount_type": "percent",
            "discount_value": 25.0,
            "max_uses": 1
        })),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_cp, StatusCode::OK);

    let (st_co1, _, body_co1) = send_json(
        &app,
        Method::POST,
        "/api/v1/orders/checkout",
        Some(json!({
            "sub_token": "demo_token_2026",
            "plan_code": "quarter_500g",
            "coupon_code": "launch25"
        })),
        &[],
    )
    .await;
    assert_eq!(st_co1, StatusCode::OK);
    let co1: Value = serde_json::from_str(&body_co1).unwrap();
    assert_eq!(co1["data"]["amount_cny"], 60.0);

    let (st_co2, _, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/orders/checkout",
        Some(json!({
            "sub_token": "demo_token_2026",
            "plan_code": "quarter_500g",
            "coupon_code": "LAUNCH25"
        })),
        &[],
    )
    .await;
    assert_eq!(st_co2, StatusCode::CONFLICT);

    // 3. Announcement create -> public list -> delete
    let (st_ann, _, body_ann) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/announcements",
        Some(json!({ "title": "新节点上线", "body": "香港 IEPL 现已可用", "level": "promo" })),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_ann, StatusCode::OK);
    let ann_id = serde_json::from_str::<Value>(&body_ann).unwrap()["data"]["id"]
        .as_i64()
        .unwrap();

    let (st_list, _, body_list) =
        send_json(&app, Method::GET, "/api/v1/announcements", None, &[]).await;
    assert_eq!(st_list, StatusCode::OK);
    assert!(body_list.contains("新节点上线"));

    let (st_del_ann, _, _) = send_json(
        &app,
        Method::DELETE,
        &format!("/api/v1/admin/announcements/{ann_id}"),
        None,
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_del_ann, StatusCode::OK);

    let (st_del_p, _, _) = send_json(
        &app,
        Method::DELETE,
        &format!("/api/v1/admin/plans/{plan_id}"),
        None,
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_del_p, StatusCode::OK);
}

#[tokio::test]
async fn xboard_parity_gift_cards_referrals_tickets_and_audit_logs() {
    let (app, store, _tmp) = make_app(TEST_ADMIN_TOKEN);
    let demo_before = store
        .find_user_by_token("demo_token_2026")
        .unwrap()
        .unwrap();

    // 1. Self-register with demo's invite code -> new user gets 2GB, demo gets +10GB bonus!
    let (st_reg, _, body_reg) = send_json(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "username": "invited_bob",
            "email": "bob@test.dev",
            "invite_code": format!("INV-{}", demo_before.id)
        })),
        &[],
    )
    .await;
    assert_eq!(st_reg, StatusCode::OK);
    let bob_tok = serde_json::from_str::<Value>(&body_reg).unwrap()["data"]["sub_token"]
        .as_str()
        .unwrap()
        .to_string();

    let demo_after_inv = store
        .find_user_by_token("demo_token_2026")
        .unwrap()
        .unwrap();
    assert_eq!(
        demo_after_inv.total_bytes,
        demo_before.total_bytes + 10 * BYTES_PER_GB
    );

    // 2. Admin batch-generates 2 gift cards -> Bob redeems card #1 -> 2nd redeem returns 409!
    let (st_gc, _, body_gc) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/gift-cards/batch",
        Some(json!({
            "count": 2,
            "traffic_gb": 50,
            "duration_days": 30,
            "plan_name": "卡密月卡"
        })),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_gc, StatusCode::OK);
    let card_code = serde_json::from_str::<Value>(&body_gc).unwrap()["data"][0]["code"]
        .as_str()
        .unwrap()
        .to_string();

    let (st_rd1, _, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/gift-cards/redeem",
        Some(json!({ "sub_token": bob_tok, "code": card_code })),
        &[],
    )
    .await;
    assert_eq!(st_rd1, StatusCode::OK);
    let bob_after_rd = store.find_user_by_token(&bob_tok).unwrap().unwrap();
    assert_eq!(bob_after_rd.total_bytes, 50 * BYTES_PER_GB);

    let (st_rd2, _, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/gift-cards/redeem",
        Some(json!({ "sub_token": bob_tok, "code": card_code })),
        &[],
    )
    .await;
    assert_eq!(st_rd2, StatusCode::CONFLICT);

    // 3. Support ticket submit -> admin reply -> audit log recorded
    let (st_tk, _, body_tk) = send_json(
        &app,
        Method::POST,
        "/api/v1/tickets",
        Some(json!({
            "sub_token": bob_tok,
            "subject": "节点延迟咨询",
            "message": "请问怎么切到最优节点？"
        })),
        &[],
    )
    .await;
    assert_eq!(st_tk, StatusCode::OK);
    let tk_id = serde_json::from_str::<Value>(&body_tk).unwrap()["data"]["id"]
        .as_i64()
        .unwrap();

    let (st_rep, _, _) = send_json(
        &app,
        Method::PUT,
        &format!("/api/v1/admin/tickets/{tk_id}"),
        Some(json!({ "reply": "选择 ⚡ 自动测速 分组即可", "status": "answered" })),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_rep, StatusCode::OK);

    let (st_aud, _, body_aud) = send_json(
        &app,
        Method::GET,
        "/api/v1/admin/audit-logs",
        None,
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_aud, StatusCode::OK);
    assert!(body_aud.contains("gift_card.generate"));
    assert!(body_aud.contains("ticket.reply"));
}

#[tokio::test]
async fn xboard_v1_compat_subscribe_coupon_cancel_reset_and_uniproxy() {
    let (app, store, _tmp) = make_app(TEST_ADMIN_TOKEN);
    let demo = store
        .find_user_by_token("demo_token_2026")
        .unwrap()
        .unwrap();

    // 1. Guest config + legacy /api/v1/client/subscribe?token=...
    let (st_cfg, _, body_cfg) =
        send_json(&app, Method::GET, "/api/v1/guest/comm/config", None, &[]).await;
    assert_eq!(st_cfg, StatusCode::OK);
    assert!(body_cfg.contains("Lilyco Proxy Studio"));

    let (st_sub, hdr_sub, body_sub) = send_json(
        &app,
        Method::GET,
        "/api/v1/client/subscribe?token=demo_token_2026&flag=clash",
        None,
        &[],
    )
    .await;
    assert_eq!(st_sub, StatusCode::OK);
    assert!(hdr_sub.get("subscription-userinfo").is_some());
    assert!(body_sub.contains("proxies:"));

    // 2. Coupon preview (/api/v1/user/coupon/check): pro_100g (15.0) with WELCOME20 (20%) -> 12.0
    let (st_cp, _, body_cp) = send_json(
        &app,
        Method::POST,
        "/api/v1/user/coupon/check",
        Some(json!({ "plan_code": "pro_100g", "code": "welcome20" })),
        &[],
    )
    .await;
    assert_eq!(st_cp, StatusCode::OK);
    let cp_val: Value = serde_json::from_str(&body_cp).unwrap();
    assert_eq!(cp_val["data"]["final_price"], 12.0);
    assert_eq!(cp_val["data"]["saved_cny"], 3.0);

    // 3. Create pending order -> user cancels it via /api/v1/user/order/cancel
    let (st_co, _, body_co) = send_json(
        &app,
        Method::POST,
        "/api/v1/orders/checkout",
        Some(json!({ "sub_token": "demo_token_2026", "plan_code": "starter_40g" })),
        &[],
    )
    .await;
    assert_eq!(st_co, StatusCode::OK);
    let ord_no = serde_json::from_str::<Value>(&body_co).unwrap()["data"]["order_no"]
        .as_str()
        .unwrap()
        .to_string();

    let (st_can, _, body_can) = send_json(
        &app,
        Method::POST,
        "/api/v1/user/order/cancel",
        Some(json!({ "sub_token": "demo_token_2026", "order_no": ord_no })),
        &[],
    )
    .await;
    assert_eq!(st_can, StatusCode::OK);
    assert_eq!(
        serde_json::from_str::<Value>(&body_can).unwrap()["data"]["status"],
        "cancelled"
    );

    // 4. UniProxy V2bX/XrayR protocol: GET user + POST push
    let (st_up_unauth, _, _) =
        send_json(&app, Method::GET, "/api/v1/server/UniProxy/user", None, &[]).await;
    assert_eq!(st_up_unauth, StatusCode::UNAUTHORIZED);

    let (st_up_users, _, body_up_users) = send_json(
        &app,
        Method::GET,
        &format!("/api/v1/server/UniProxy/user?token={TEST_ADMIN_TOKEN}"),
        None,
        &[],
    )
    .await;
    assert_eq!(st_up_users, StatusCode::OK);
    let users_val: Value = serde_json::from_str(&body_up_users).unwrap();
    assert_eq!(users_val["users"][0]["id"], demo.id);

    let (st_push, _, _) = send_json(
        &app,
        Method::POST,
        &format!("/api/v1/server/UniProxy/push?token={TEST_ADMIN_TOKEN}"),
        Some(json!({ demo.id.to_string(): [100_000, 500_000] })),
        &[],
    )
    .await;
    assert_eq!(st_push, StatusCode::OK);
    let after_push = store.find_user_by_id(demo.id).unwrap().unwrap();
    assert_eq!(after_push.upload_bytes, demo.upload_bytes + 100_000);
    assert_eq!(after_push.download_bytes, demo.download_bytes + 500_000);

    // 5. User self-reset security (/api/v1/user/resetSecurity)
    let (st_rs, _, body_rs) = send_json(
        &app,
        Method::POST,
        "/api/v1/user/resetSecurity",
        Some(json!({ "sub_token": "demo_token_2026" })),
        &[],
    )
    .await;
    assert_eq!(st_rs, StatusCode::OK);
    let new_tok = serde_json::from_str::<Value>(&body_rs).unwrap()["data"]["sub_token"]
        .as_str()
        .unwrap()
        .to_string();
    assert_ne!(new_tok, "demo_token_2026");
}

#[tokio::test]
async fn health_probe_evicts_dead_node_and_clash_emits_fallback_group() {
    let (app, store, _tmp) = make_app(TEST_ADMIN_TOKEN);

    // Disable default example nodes so we test purely against our real local listener + dead port
    for n in store.list_nodes(false).unwrap() {
        store.toggle_node(n.id, false).unwrap();
    }

    // Bind a real local TCP listener for the healthy node
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let live_port = listener.local_addr().unwrap().port() as i64;
    let _accept_task = tokio::spawn(async move {
        let _ = listener.accept().await;
    });

    // Add 1 real healthy TCP node and 1 dead TCP node (port 1 refused)
    let (st1, _, body1) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/nodes",
        Some(json!({ "name": "LiveNode", "region": "LOCAL", "protocol": "vless", "host": "127.0.0.1", "port": live_port })),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st1, StatusCode::OK);
    let live_id = serde_json::from_str::<Value>(&body1).unwrap()["data"]["id"]
        .as_i64()
        .unwrap();

    let (st2, _, body2) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/nodes",
        Some(json!({ "name": "DeadNode", "region": "LOCAL", "protocol": "vless", "host": "127.0.0.1", "port": 1 })),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st2, StatusCode::OK);
    let dead_id = serde_json::from_str::<Value>(&body2).unwrap()["data"]["id"]
        .as_i64()
        .unwrap();

    // Trigger real health probe
    let (st_pr, _, body_pr) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/nodes/probe",
        None,
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_pr, StatusCode::OK);
    let pr_val: Value = serde_json::from_str(&body_pr).unwrap();
    let arr = pr_val["data"].as_array().unwrap();
    let live_res = arr.iter().find(|r| r["node_id"] == live_id).unwrap();
    let dead_res = arr.iter().find(|r| r["node_id"] == dead_id).unwrap();
    assert_eq!(live_res["reachable"], true);
    assert_eq!(dead_res["reachable"], false);
    assert_eq!(dead_res["action"], "evicted");

    // Clash YAML subscription must now include LiveNode + ♻️ 故障转移 and exclude DeadNode!
    let (st_sub, _, body_sub) =
        send_json(&app, Method::GET, "/sub/demo_token_2026", None, &[]).await;
    assert_eq!(st_sub, StatusCode::OK);
    assert!(body_sub.contains("LiveNode"));
    assert!(!body_sub.contains("DeadNode"));
    assert!(body_sub.contains("♻️ 故障转移"));
}

#[tokio::test]
async fn lain42_migration_compat_dialer_proxy_quality_and_legacy_sub() {
    let (app, _store, _tmp) = make_app(TEST_ADMIN_TOKEN);

    // 1. Idempotent bulk import of proxy-extras.json (with dialer-proxy + tuic + anytls)
    let extras = json!([
        {
            "name": "🇰🇷 韩国首尔 · VLESS 专线",
            "type": "vless",
            "server": "43.108.97.29",
            "port": 51215,
            "servername": "apple.com"
        },
        {
            "name": "🇺🇸 美国西雅图 · AnyTLS",
            "type": "anytls",
            "server": "107.174.11.33",
            "port": 26983,
            "sni": "www.bing.com",
            "dialer-proxy": "🇰🇷 韩国首尔 · VLESS 专线"
        }
    ]);
    let (st1, _, b1) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/nodes/import-extras",
        Some(extras.clone()),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st1, StatusCode::OK);
    let v1: Value = serde_json::from_str(&b1).unwrap();
    assert_eq!(v1["inserted"], 2);
    assert_eq!(v1["updated"], 0);

    // Re-running import must be 100% idempotent (0 inserted, 2 updated)
    let (st2, _, b2) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/nodes/import-extras",
        Some(extras),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st2, StatusCode::OK);
    let v2: Value = serde_json::from_str(&b2).unwrap();
    assert_eq!(v2["inserted"], 0);
    assert_eq!(v2["updated"], 2);

    // 2. Idempotent legacy user import preserving exact sub_token & uuid
    let legacy_users = json!([
        {
            "username": "lain42_vip_01",
            "email": "vip01@lain42.top",
            "uuid": "11111111-2222-3333-4444-555555555555",
            "sub_token": "legacy_lain42_tok_999",
            "plan_name": "标准极速版",
            "upload_bytes": 1024,
            "download_bytes": 2048,
            "total_bytes": 107374182400i64,
            "expire_at": 4102444800i64,
            "enabled": true
        }
    ]);
    let (st_u1, _, b_u1) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/users/import-legacy",
        Some(legacy_users.clone()),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_u1, StatusCode::OK);
    assert_eq!(serde_json::from_str::<Value>(&b_u1).unwrap()["inserted"], 1);

    // Replay must skip existing user without duplicating
    let (st_u2, _, b_u2) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/users/import-legacy",
        Some(legacy_users),
        &[("x-admin-token", TEST_ADMIN_TOKEN)],
    )
    .await;
    assert_eq!(st_u2, StatusCode::OK);
    assert_eq!(serde_json::from_str::<Value>(&b_u2).unwrap()["skipped"], 1);

    // 3. Legacy Clash subscription URL works seamlessly with dialer-proxy & exact Subscription-Userinfo
    let (st_sub, hdrs_sub, body_sub) = send_json(
        &app,
        Method::GET,
        "/studio/api/sub/legacy_lain42_tok_999/clash",
        None,
        &[],
    )
    .await;
    assert_eq!(st_sub, StatusCode::OK);
    assert_eq!(
        hdrs_sub
            .get("subscription-userinfo")
            .unwrap()
            .to_str()
            .unwrap(),
        "upload=1024; download=2048; total=107374182400; expire=4102444800"
    );
    assert!(body_sub.contains("dialer-proxy: \"🇰🇷 韩国首尔 · VLESS 专线\""));
    assert!(body_sub.contains("11111111-2222-3333-4444-555555555555"));

    // 4. Legacy sing-box format emits detour for dialer-proxy
    let (st_sb, _, body_sb) = send_json(
        &app,
        Method::GET,
        "/api/sub/legacy_lain42_tok_999/singbox",
        None,
        &[],
    )
    .await;
    assert_eq!(st_sb, StatusCode::OK);
    assert!(body_sb.contains("\"detour\": \"🇰🇷 韩国首尔 · VLESS 专线\""));

    // 5. Legacy /panel/api/sub/{token}, /api/proxy/quality, /studio/api/proxy/quality, /api/announcements
    let (st_pan, _, _) = send_json(
        &app,
        Method::GET,
        "/panel/api/sub/legacy_lain42_tok_999",
        None,
        &[],
    )
    .await;
    assert_eq!(st_pan, StatusCode::OK);

    let (st_q, hdrs_q, body_q) =
        send_json(&app, Method::GET, "/api/proxy/quality", None, &[]).await;
    assert_eq!(st_q, StatusCode::OK);
    assert_eq!(hdrs_q.get("deprecation").unwrap().to_str().unwrap(), "true");
    assert!(hdrs_q
        .get("link")
        .unwrap()
        .to_str()
        .unwrap()
        .contains("/api/v1/nodes/quality"));
    let qv: Value = serde_json::from_str(&body_q).unwrap();
    assert_eq!(qv["ok"], true);
    assert!(qv["nodes"].as_array().unwrap().len() >= 2);

    // 6. Modern canonical REST v1 endpoints have NO Deprecation header & appear in /api/v1/api-evolution
    let (st_v1_q, hdrs_v1_q, _) =
        send_json(&app, Method::GET, "/api/v1/nodes/quality", None, &[]).await;
    assert_eq!(st_v1_q, StatusCode::OK);
    assert!(hdrs_v1_q.get("deprecation").is_none());

    let (st_v1_sub, hdrs_v1_sub, _) = send_json(
        &app,
        Method::GET,
        "/api/v1/subscriptions/legacy_lain42_tok_999?format=clash",
        None,
        &[],
    )
    .await;
    assert_eq!(st_v1_sub, StatusCode::OK);
    assert!(hdrs_v1_sub.get("deprecation").is_none());

    let (st_ann, _, _) = send_json(&app, Method::GET, "/api/announcements", None, &[]).await;
    assert_eq!(st_ann, StatusCode::OK);

    let (st_ev, _, body_ev) =
        send_json(&app, Method::GET, "/api/v1/api-evolution", None, &[]).await;
    assert_eq!(st_ev, StatusCode::OK);
    let ev: Value = serde_json::from_str(&body_ev).unwrap();
    assert!(ev["telemetry"]["legacy_total_hits"].as_u64().unwrap() >= 4);
    assert!(ev["telemetry"]["modern_v1_hits"].as_u64().unwrap() >= 2);
}
