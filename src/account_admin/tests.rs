use super::*;
use crate::{config::AppConfig, routes::build_router};
use axum::{
    body::Body,
    http::{Request, StatusCode},
};
use tower::ServiceExt;

#[test]
fn accounts_join_only_by_id_and_mutations_are_audited() {
    let store = Store::open(":memory:").unwrap();
    let id = store
        .find_user_by_token("demo_token_2026")
        .unwrap()
        .unwrap()
        .id;
    crate::ecosystem_wallet::ensure_tables(&store).unwrap();
    {
        let db = store.lock_conn().unwrap();
        db.execute("INSERT INTO account_credentials(username,email,password_hash,source,created_at,updated_at) VALUES('unlinked','demo@lilyco.dev','do-not-serialize','legacy',1,1)",[]).unwrap();
        db.execute("INSERT INTO resource_identities VALUES(?,'test')", [id])
            .unwrap();
        db.execute(
            "INSERT INTO resource_sessions VALUES(X'01',?,9999999999)",
            [id],
        )
        .unwrap();
        db.execute_batch("CREATE TABLE points_accounts(user_id INTEGER,paid_balance INTEGER,bonus_balance INTEGER);
 CREATE TABLE wallet_orders(id INTEGER,user_id INTEGER,created_at TEXT,order_no TEXT,payment_method TEXT,amount_cny REAL,status TEXT);
 CREATE TABLE points_ledger(id INTEGER,user_id INTEGER,created_at TEXT,reason TEXT,reference TEXT,delta INTEGER,balance_after INTEGER);").unwrap();
        db.execute("INSERT INTO points_accounts VALUES(?,120,8)", [id])
            .unwrap();
        db.execute(
            "INSERT INTO wallet_orders VALUES(1,?,datetime('now'),'PAY1','wechat',12,'paid')",
            [id],
        )
        .unwrap();
        db.execute(
            "INSERT INTO points_ledger VALUES(1,?,datetime('now'),'topup','PAY1',120,120)",
            [id],
        )
        .unwrap();
    }
    let q = search(
        &store,
        &Search {
            q: "demo@lilyco.dev".into(),
            ..Default::default()
        },
    )
    .unwrap();
    assert_eq!(q["total"], 2);
    assert!(q["items"][1]["id"].is_null());
    assert!(!q.to_string().contains("do-not-serialize"));
    let before = overview(&store, id).unwrap();
    assert_eq!(before["wallet"]["paid"], 120);
    assert_eq!(before["sessions"], 1);
    assert_eq!(before["points"][0]["amount"], 120.0);
    assert_eq!(before["payments"][0]["reference"], "PAY1");
    assert!(!before.to_string().contains("demo_token"));
    let act = |kind: &str, expected| Action {
        kind: kind.into(),
        reason: "临时复核".into(),
        expected,
        until: None,
        previous: None,
    };
    local(&store, id, &act("disable", true)).unwrap();
    assert!(local(&store, id, &act("disable", true)).is_err());
    let disabled = overview(&store, id).unwrap();
    assert_eq!(disabled["sessions"], 0);
    assert_eq!(disabled["enabled"], false);
    assert!(store
        .find_user_by_token("demo_token_2026")
        .unwrap()
        .is_none());
    local(&store, id, &act("enable", false)).unwrap();
    let after = overview(&store, id).unwrap();
    assert_eq!(after["audit"].as_array().unwrap().len(), 2);
    assert_eq!(after["wallet"], before["wallet"]);
    assert_eq!(after["sessions"], 0);
}
#[tokio::test]
async fn directory_requires_admin_and_reason() {
    let cfg = AppConfig {
        admin_token: uuid::Uuid::new_v4().to_string(),
        ..Default::default()
    };
    let admin = cfg.admin_token.clone();
    let app = build_router(AppState::new(
        Store::open(":memory:").unwrap(),
        std::sync::Arc::new(cfg),
    ));
    for (path, method, auth, expected) in [
        ("", "GET", false, 401),
        ("/1", "GET", false, 401),
        ("/1/apps", "GET", false, 401),
        ("/memberships", "GET", false, 401),
        ("/ledger?tab=points", "GET", false, 401),
        ("/memberships", "GET", true, 200),
        ("/1/action", "POST", false, 401),
        ("", "GET", true, 200),
        ("/1/action", "POST", true, 400),
    ] {
        let req = Request::builder()
            .method(method)
            .uri(format!("/api/v1/admin/accounts{path}"))
            .header("content-type", "application/json")
            .header("x-admin-token", if auth { &admin } else { "" })
            .body(Body::from(
                r#"{"kind":"disable","reason":"","expected":true}"#,
            ))
            .unwrap();
        let res = app.clone().oneshot(req).await.unwrap();
        assert_eq!(
            res.status(),
            StatusCode::from_u16(expected).unwrap(),
            "{path}"
        );
        if auth {
            assert_eq!(res.headers()["cache-control"], "private, no-store");
        }
    }
}

#[test]
fn vpn_extension_requires_current_expiry_and_keeps_active_sessions() {
    let store = Store::open(":memory:").unwrap();
    let user = store
        .find_user_by_token("demo_token_2026")
        .unwrap()
        .unwrap();
    let id = user.id;
    let expiry = Utc::now().timestamp() + 86400;
    {
        let db = store.lock_conn().unwrap();
        db.execute("UPDATE users SET expire_at=?1 WHERE id=?2", [expiry, id])
            .unwrap();
        db.execute("INSERT INTO resource_identities VALUES(?,'test')", [id])
            .unwrap();
        db.execute(
            "INSERT INTO resource_sessions VALUES(X'02',?,9999999999)",
            [id],
        )
        .unwrap();
    }
    let mut op = Action {
        kind: "vpn.extend".into(),
        expected: true,
        reason: "test".into(),
        until: Some(expiry),
        previous: None,
    };
    local(&store, id, &op).unwrap();
    assert!(local(&store, id, &op).is_err());
    let after = overview(&store, id).unwrap();
    assert_eq!(after["expires"], expiry + 30 * 86400);
    assert_eq!(after["sessions"], 1);
    op.kind = "revoke".to_string();
    local(&store, id, &op).unwrap();
    let after = overview(&store, id).unwrap();
    assert_eq!(after["sessions"], 0);
    assert_eq!(after["enabled"], true);
}

#[tokio::test]
async fn membership_snapshot_groups_paid_channels_without_receipts() {
    let store = Store::open(":memory:").unwrap();
    {
        let db = store.lock_conn().unwrap();
        db.execute_batch("CREATE TABLE wallet_orders(user_id INTEGER,payment_method TEXT,status TEXT,order_no TEXT);
        INSERT INTO wallet_orders SELECT id,'wechat','paid','private-ref' FROM users;
        INSERT INTO wallet_orders SELECT id,'wechat','paid','second-ref' FROM users;
        INSERT INTO wallet_orders SELECT id,'alipay','pending','pending-ref' FROM users;").unwrap();
    }
    let st = AppState::new(store, std::sync::Arc::new(AppConfig::default()));
    let data = members::list_inner(&st).unwrap();
    let rows = data["rows"].as_object().unwrap();
    assert!(!rows.is_empty());
    for row in rows.values() {
        assert_eq!(row["payments"], json!([{"kind":"wechat","status":"paid"}]));
    }
    assert!(!data.to_string().contains("private-ref"));
}
