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
