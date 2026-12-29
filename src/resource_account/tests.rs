use super::*;
use crate::{config::AppConfig, routes::build_router, store::Store};
use axum::body::Body;
use axum::http::{Request, Uri};
use http_body_util::BodyExt;
use std::sync::Arc;
use tower::ServiceExt;

const DEMO: &str = "demo_token_2026";
const STATE: &str = "local_application_state_value_123456789";
const VERIFIER: &str = "application_verifier_for_this_test_0123456789ab";

fn fixture() -> AppState {
    AppState::new(
        Store::open(":memory:").expect("fixture database"),
        Arc::new(AppConfig::default()),
    )
}

fn request(method: &str, uri: &str, cookie: &str, body: Body) -> Request<Body> {
    Request::builder()
        .method(method)
        .uri(uri)
        .header(header::COOKIE, cookie)
        .header(header::CONTENT_TYPE, "application/json")
        .body(body)
        .expect("fixture request")
}

fn location(response: &Response) -> &str {
    response.headers()[header::LOCATION]
        .to_str()
        .expect("location")
}

#[tokio::test]
async fn resource_cookie_and_client_bound_single_use_code() {
    let st = fixture();
    let url = format!(
        "{AUTHORIZE}?client_id=moji&state={STATE}&code_challenge={}",
        URL_SAFE_NO_PAD.encode(digest(VERIFIER)),
    );
    let raw = start(&st, &HeaderMap::new(), DEMO).expect("account cookie");
    let raw = raw.to_str().expect("cookie line");
    assert!(raw.contains("; Secure; HttpOnly; SameSite=Lax"));
    assert!(!raw.contains(DEMO));
    let cookie = raw.split(';').next().expect("cookie pair");
    let app = build_router(st.clone());

    let guest = app
        .clone()
        .oneshot(request("GET", &url, "", Body::empty()))
        .await
        .unwrap();
    assert_eq!(guest.status(), StatusCode::SEE_OTHER);
    assert!(location(&guest).starts_with("https://lilyco42.top/account/"));
    let response = app
        .clone()
        .oneshot(request("GET", &url, cookie, Body::empty()))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::SEE_OTHER);
    let callback = reqwest::Url::parse(location(&response)).expect("callback");
    assert_eq!(callback.host_str(), Some("moji.lilyco42.top"));
    assert_eq!(callback.path(), "/api/account/lilyco/callback");
    let params: BTreeMap<_, _> = callback.query_pairs().collect();
    assert_eq!(params["state"], STATE);
    let code = &params["code"];

    for (client, verifier, status) in [
        ("music", VERIFIER, StatusCode::UNAUTHORIZED),
        (
            "moji",
            "different_verifier_for_the_same_test_0123456789ab",
            StatusCode::UNAUTHORIZED,
        ),
        ("moji", VERIFIER, StatusCode::OK),
        ("moji", VERIFIER, StatusCode::UNAUTHORIZED),
    ] {
        let body = Body::from(
            serde_json::json!({
                "client_id": client, "code": code, "code_verifier": verifier
            })
            .to_string(),
        );
        let response = app
            .clone()
            .oneshot(request("POST", "/api/v1/account/token", "", body))
            .await
            .unwrap();
        assert_eq!(response.status(), status);
        if status == StatusCode::OK {
            let bytes = response.into_body().collect().await.unwrap().to_bytes();
            let identity: serde_json::Value = serde_json::from_slice(&bytes).unwrap();
            let cookie_value = cookie.split_once('=').unwrap().1;
            let server = ledger::identity(&st.store, cookie_value, Utc::now().timestamp())
                .unwrap()
                .unwrap();
            assert_eq!(identity, serde_json::json!({"id": server.id}));
        }
    }

    let logout = request("POST", "/api/v1/account/logout", cookie, Body::empty());
    assert_eq!(
        app.clone().oneshot(logout).await.unwrap().status(),
        StatusCode::NO_CONTENT
    );
    let session = request("GET", "/api/v1/account/session", cookie, Body::empty());
    assert_eq!(
        app.oneshot(session).await.unwrap().status(),
        StatusCode::UNAUTHORIZED
    );
}

#[tokio::test]
async fn legacy_token_alone_cannot_set_account_password_or_redirect() {
    let app = build_router(fixture());
    let password = serde_json::json!({"sub_token": DEMO, "password": "fixture-example-pass"});
    let response = app
        .clone()
        .oneshot(request(
            "POST",
            "/api/v1/auth/password/set",
            "",
            Body::from(password.to_string()),
        ))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
    let url: Uri = format!(
        "{AUTHORIZE}?client_id=moji&state={STATE}&code_challenge={}&redirect_uri=https%3A%2F%2Fexample.com",
        URL_SAFE_NO_PAD.encode(digest(VERIFIER)),
    ).parse().unwrap();
    let response = app
        .oneshot(request("GET", &url.to_string(), "", Body::empty()))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
    assert!(!response.headers().contains_key(header::LOCATION));
}

#[tokio::test]
async fn issuer_recovers_only_the_authenticated_owner() {
    let st = fixture();
    let buyer = st
        .store
        .create_user("owner", "owner@example.test", 1, 1, "Go")
        .unwrap();
    let url = format!(
        "{AUTHORIZE}?client_id=issuer&state={STATE}&code_challenge={}",
        URL_SAFE_NO_PAD.encode(digest(VERIFIER))
    );
    let app = build_router(st.clone());
    let authorize = |token: &str| {
        let line = start(&st, &HeaderMap::new(), token).unwrap();
        request(
            "GET",
            &url,
            line.to_str().unwrap().split(';').next().unwrap(),
            Body::empty(),
        )
    };
    let demo = app.clone().oneshot(authorize(DEMO)).await.unwrap();
    assert!(location(&demo).starts_with("https://lilyco42.top/account/"));
    let response = app
        .clone()
        .oneshot(authorize(&buyer.sub_token))
        .await
        .unwrap();
    let target = reqwest::Url::parse(location(&response)).unwrap();
    assert_eq!(target.host_str(), Some("moji.lilyco42.top"));
    assert_eq!(target.path(), "/api/lilyco/studio/callback");
    let code = target
        .query_pairs()
        .find(|p| p.0 == "code")
        .unwrap()
        .1
        .into_owned();
    let exchange = || {
        request(
            "POST",
            "/api/v1/account/token",
            "",
            Body::from(
                serde_json::json!({
                    "client_id":"issuer","code":code,"code_verifier":VERIFIER
                })
                .to_string(),
            ),
        )
    };
    let result = app.clone().oneshot(exchange()).await.unwrap();
    assert_eq!(result.status(), StatusCode::OK);
    let bytes = result.into_body().collect().await.unwrap().to_bytes();
    let data: serde_json::Value = serde_json::from_slice(&bytes).unwrap();
    assert_eq!(data["owner_id"], buyer.id);
    assert!(data.get("sub_token").is_none());
    assert_eq!(
        app.oneshot(exchange()).await.unwrap().status(),
        StatusCode::UNAUTHORIZED
    );
}

#[tokio::test]
async fn admin_session_requires_live_allowlisted_identity_and_same_origin() {
    let mut st = fixture();
    let raw = start(&st, &HeaderMap::new(), DEMO).unwrap();
    let pair = raw.to_str().unwrap().split(';').next().unwrap();
    let make = |site: &str| {
        let mut req = request("GET", "/api/v1/admin/overview", pair, Body::empty());
        req.headers_mut()
            .insert("sec-fetch-site", HeaderValue::from_str(site).unwrap());
        req.headers_mut()
            .insert("x-lilyco-admin", HeaderValue::from_static("session"));
        req
    };
    let req = make("same-origin");
    let session = cookie(req.headers()).unwrap();
    let subject = ledger::identity(&st.store, session, Utc::now().timestamp())
        .unwrap()
        .unwrap()
        .id;
    assert_eq!(
        authorize_admin(&st, req.headers()),
        Err(StatusCode::FORBIDDEN)
    );
    Arc::make_mut(&mut st.config).admin_subjects.push(subject);
    assert_eq!(
        authorize_admin(&st, make("cross-site").headers()),
        Err(StatusCode::FORBIDDEN)
    );
    let app = build_router(st.clone());
    assert_eq!(
        app.clone()
            .oneshot(make("same-origin"))
            .await
            .unwrap()
            .status(),
        StatusCode::OK
    );
    ledger::revoke(&st.store, session).unwrap();
    assert_eq!(
        app.oneshot(make("same-origin")).await.unwrap().status(),
        StatusCode::UNAUTHORIZED
    );
}

#[tokio::test]
async fn delegated_session_cannot_assign_roles() {
    let st = fixture();
    let raw = start(&st, &HeaderMap::new(), DEMO).unwrap();
    let pair = raw.to_str().unwrap().split(';').next().unwrap();
    let mut req = request(
        "POST",
        "/api/v1/admin/accounts/roles",
        pair,
        Body::from(r#"{"id":1,"grant":true,"reason":"test"}"#),
    );
    for (name, value) in [
        ("content-type", "application/json"),
        ("sec-fetch-site", "same-origin"),
        ("x-lilyco-admin", "session"),
    ] {
        req.headers_mut()
            .insert(name, HeaderValue::from_static(value));
    }
    let subject = ledger::identity(
        &st.store,
        cookie(req.headers()).unwrap(),
        Utc::now().timestamp(),
    )
    .unwrap()
    .unwrap()
    .id;
    st.store
        .lock_conn()
        .unwrap()
        .execute("INSERT INTO studio_super_admins VALUES(?)", [&subject])
        .unwrap();
    assert!(authorize_admin(&st, req.headers()).is_ok());
    let headers = req.headers().clone();
    assert_eq!(
        build_router(st.clone())
            .oneshot(req)
            .await
            .unwrap()
            .status(),
        StatusCode::FORBIDDEN
    );
    st.store
        .lock_conn()
        .unwrap()
        .execute("DELETE FROM studio_super_admins WHERE subject=?", [subject])
        .unwrap();
    assert_eq!(authorize_admin(&st, &headers), Err(StatusCode::FORBIDDEN));
}

#[tokio::test]
async fn desktop_oauth_pkce_loopback_validates_redirect_and_returns_sub_token() {
    let st = fixture();
    let user = st
        .store
        .create_user("satou_oauth_user", "satou@oauth.test", 100, 30, "starter")
        .expect("create real user");
    let raw = start(&st, &HeaderMap::new(), &user.sub_token).expect("account cookie");
    let cookie = raw.to_str().unwrap().split(';').next().unwrap();
    let app = build_router(st.clone());
    let challenge = URL_SAFE_NO_PAD.encode(digest(VERIFIER));

    // Reject external redirect_uri & non-callback loopback path
    for bad_redir in [
        "https://evil.example/api/v1/cloud/oauth/callback",
        "http://127.0.0.1:18925/wrong-path",
        "http://127.0.0.1:80/api/v1/cloud/oauth/callback",
    ] {
        let u = format!(
            "{AUTHORIZE}?client_id=cursor-desktop&state={STATE}&code_challenge={challenge}&redirect_uri={}",
            bad_redir
        );
        let resp = app
            .clone()
            .oneshot(request("GET", &u, cookie, Body::empty()))
            .await
            .unwrap();
        assert_eq!(
            resp.status(),
            StatusCode::BAD_REQUEST,
            "should reject {bad_redir}"
        );
    }

    // Valid loopback redirect_uri -> guest goes to /account/ preserving redirect_uri
    let good_redir = "http://127.0.0.1:18925/api/v1/cloud/oauth/callback";
    let auth_url = format!(
        "{AUTHORIZE}?client_id=cursor-desktop&state={STATE}&code_challenge={challenge}&redirect_uri={good_redir}"
    );
    let guest = app
        .clone()
        .oneshot(request("GET", &auth_url, "", Body::empty()))
        .await
        .unwrap();
    assert_eq!(guest.status(), StatusCode::SEE_OTHER);
    assert!(location(&guest).contains("redirect_uri="));

    // Authed user -> 303 redirect straight back to 127.0.0.1 callback with PKCE code + state
    let authed = app
        .clone()
        .oneshot(request("GET", &auth_url, cookie, Body::empty()))
        .await
        .unwrap();
    assert_eq!(authed.status(), StatusCode::SEE_OTHER);
    let cb = reqwest::Url::parse(location(&authed)).expect("loopback callback");
    assert_eq!(cb.host_str(), Some("127.0.0.1"));
    assert_eq!(cb.port(), Some(18925));
    assert_eq!(cb.path(), "/api/v1/cloud/oauth/callback");
    let params: BTreeMap<_, _> = cb.query_pairs().collect();
    assert_eq!(params["state"], STATE);
    let code = params["code"].to_string();

    // Exchange code + verifier -> receives sub_token + username + email
    let body = Body::from(
        serde_json::json!({
            "client_id": "cursor-desktop",
            "code": code,
            "code_verifier": VERIFIER
        })
        .to_string(),
    );
    let token_resp = app
        .clone()
        .oneshot(request("POST", "/api/v1/account/token", "", body))
        .await
        .unwrap();
    assert_eq!(token_resp.status(), StatusCode::OK);
    let bytes = token_resp.into_body().collect().await.unwrap().to_bytes();
    let v: serde_json::Value = serde_json::from_slice(&bytes).unwrap();
    assert_eq!(v["sub_token"].as_str(), Some(user.sub_token.as_str()));
    assert_eq!(v["username"].as_str(), Some("satou_oauth_user"));
    assert_eq!(v["email"].as_str(), Some("satou@oauth.test"));

    // Replaying single-use code is rejected with 401
    let replay = app
        .oneshot(request(
            "POST",
            "/api/v1/account/token",
            "",
            Body::from(
                serde_json::json!({
                    "client_id": "cursor-desktop",
                    "code": code,
                    "code_verifier": VERIFIER
                })
                .to_string(),
            ),
        ))
        .await
        .unwrap();
    assert_eq!(replay.status(), StatusCode::UNAUTHORIZED);
}
