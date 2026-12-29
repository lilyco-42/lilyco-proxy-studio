mod ledger;
#[cfg(test)]
mod tests;

use crate::routes::AppState;
use crate::store::StoreError;
use axum::extract::Query;
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Redirect, Response};
use axum::routing::{get, post};
use axum::{extract::State, Json, Router};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use chrono::Utc;
use rand::{rngs::OsRng, RngCore};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use std::sync::OnceLock;
use utoipa::ToSchema;

const COOKIE: &str = "__Host-lilyco_account";
const AUTHORIZE: &str = "/api/v1/account/authorize";

#[derive(Deserialize)]
struct Policy {
    origin: String,
    session_seconds: i64,
    code_seconds: i64,
    #[serde(default)]
    desktop_clients: Vec<String>,
    callbacks: BTreeMap<String, String>,
}

fn policy() -> Result<&'static Policy, AccountError> {
    static POLICY: OnceLock<Option<Policy>> = OnceLock::new();
    POLICY
        .get_or_init(|| toml::from_str(include_str!("../config/resource-account.toml")).ok())
        .as_ref()
        .ok_or(AccountError::Unavailable)
}

#[derive(Debug)]
pub(crate) enum AccountError {
    Unauthorized,
    InvalidRequest,
    Unavailable,
}

impl From<StoreError> for AccountError {
    fn from(_: StoreError) -> Self {
        Self::Unavailable
    }
}

impl From<rusqlite::Error> for AccountError {
    fn from(_: rusqlite::Error) -> Self {
        Self::Unavailable
    }
}

impl IntoResponse for AccountError {
    fn into_response(self) -> Response {
        let (status, code) = match self {
            Self::Unauthorized => (StatusCode::UNAUTHORIZED, "E_ACCOUNT_LOGIN_REQUIRED"),
            Self::InvalidRequest => (StatusCode::BAD_REQUEST, "E_ACCOUNT_REQUEST_INVALID"),
            Self::Unavailable => (StatusCode::SERVICE_UNAVAILABLE, "E_ACCOUNT_UNAVAILABLE"),
        };
        (
            status,
            Json(serde_json::json!({ "ok": false, "code": code })),
        )
            .into_response()
    }
}

#[derive(Serialize, ToSchema)]
pub(crate) struct Identity {
    id: String,
    // Only the issuer uses this key to recover its established D1/R2 subject.
    #[serde(skip_serializing_if = "Option::is_none")]
    owner_id: Option<i64>,
    // Only RFC 8252 loopback native desktop clients (PKCE S256) receive subscriber credentials.
    #[serde(skip_serializing_if = "Option::is_none")]
    sub_token: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    username: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    email: Option<String>,
}

#[derive(Deserialize, ToSchema)]
#[serde(deny_unknown_fields)]
pub(crate) struct AuthorizeRequest {
    client_id: String,
    state: String,
    code_challenge: String,
    #[serde(default)]
    redirect_uri: Option<String>,
}

#[derive(Deserialize, ToSchema)]
#[serde(deny_unknown_fields)]
pub(crate) struct ExchangeRequest {
    client_id: String,
    code: String,
    code_verifier: String,
}

fn digest(value: &str) -> Vec<u8> {
    Sha256::digest(value.as_bytes()).to_vec()
}

fn opaque() -> Result<String, AccountError> {
    let mut bytes = [0u8; 32];
    OsRng
        .try_fill_bytes(&mut bytes)
        .map_err(|_| AccountError::Unavailable)?;
    Ok(URL_SAFE_NO_PAD.encode(bytes))
}

fn urlsafe(value: &str, min: usize) -> bool {
    (min..=128).contains(&value.len())
        && value
            .bytes()
            .all(|ch| ch.is_ascii_alphanumeric() || ch == b'_' || ch == b'-')
}

fn secret(value: &str) -> bool {
    value.len() == 43 && urlsafe(value, 43)
}

fn cookie(headers: &HeaderMap) -> Option<&str> {
    let mut tokens = headers
        .get_all(header::COOKIE)
        .iter()
        .filter_map(|line| line.to_str().ok())
        .flat_map(|line| line.split(';'))
        .filter_map(|pair| pair.trim().split_once('='))
        .filter_map(|(key, value)| (key == COOKIE).then_some(value));
    let token = tokens.next()?;
    (secret(token) && tokens.next().is_none()).then_some(token)
}

fn cookie_header(token: &str, max_age: i64) -> Result<HeaderValue, AccountError> {
    HeaderValue::from_str(&format!(
        "{COOKIE}={token}; Max-Age={max_age}; Path=/; Secure; HttpOnly; SameSite=Lax"
    ))
    .map_err(|_| AccountError::Unavailable)
}

pub(crate) fn start(
    st: &AppState,
    headers: &HeaderMap,
    sub_token: &str,
) -> Result<HeaderValue, AccountError> {
    check_origin(headers)?;
    let ttl = policy()?.session_seconds;
    let now = Utc::now().timestamp();
    let token = ledger::start(&st.store, sub_token, cookie(headers), (now, now + ttl))?;
    cookie_header(&token, ttl)
}

pub(crate) fn owns_subscription(
    st: &AppState,
    headers: &HeaderMap,
    credential: &str,
) -> Result<bool, AccountError> {
    check_origin(headers)?;
    let Some(raw) = cookie(headers) else {
        return Ok(false);
    };
    Ok(ledger::owns_subscription(
        &st.store,
        raw,
        credential,
        Utc::now().timestamp(),
    )?)
}

#[utoipa::path(get, path = "/api/v1/account/session",
    responses((status = 200, body = Identity), (status = 401)))]
pub(crate) async fn session(
    State(st): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Identity>, AccountError> {
    let token = cookie(&headers).ok_or(AccountError::Unauthorized)?;
    ledger::identity(&st.store, token, Utc::now().timestamp())?
        .map(Json)
        .ok_or(AccountError::Unauthorized)
}

fn check_origin(headers: &HeaderMap) -> Result<(), AccountError> {
    let origin = policy()?.origin.as_str();
    if headers
        .get(header::ORIGIN)
        .is_some_and(|value| value != origin)
    {
        return Err(AccountError::InvalidRequest);
    }
    Ok(())
}

#[utoipa::path(post, path = "/api/v1/account/logout",
    responses((status = 204), (status = 400)))]
pub(crate) async fn logout(
    State(st): State<AppState>,
    headers: HeaderMap,
) -> Result<Response, AccountError> {
    check_origin(&headers)?;
    if let Some(raw) = cookie(&headers) {
        ledger::revoke(&st.store, raw)?;
    }
    Ok((
        StatusCode::NO_CONTENT,
        [(header::SET_COOKIE, cookie_header("", 0)?)],
    )
        .into_response())
}

fn resolve_callback(
    policy: &Policy,
    client_id: &str,
    redirect_uri: Option<&str>,
) -> Option<String> {
    if let Some(fixed) = policy.callbacks.get(client_id) {
        return redirect_uri.is_none().then(|| fixed.clone());
    }
    if !policy.desktop_clients.iter().any(|c| c == client_id) {
        return None;
    }
    let parsed = reqwest::Url::parse(redirect_uri?).ok()?;
    if parsed.scheme() != "http"
        || parsed.host_str() != Some("127.0.0.1")
        || parsed.path() != "/api/v1/cloud/oauth/callback"
        || parsed.query().is_some()
        || parsed.fragment().is_some()
        || !parsed.username().is_empty()
        || parsed.password().is_some()
    {
        return None;
    }
    let port = parsed.port()?;
    if port < 1024 {
        return None;
    }
    Some(format!(
        "http://127.0.0.1:{port}/api/v1/cloud/oauth/callback"
    ))
}

#[utoipa::path(get, path = "/api/v1/account/authorize", params(
    ("client_id" = String, Query), ("state" = String, Query), ("code_challenge" = String, Query),
    ("redirect_uri" = Option<String>, Query)
), responses((status = 303), (status = 400)))]
pub(crate) async fn authorize(
    State(st): State<AppState>,
    headers: HeaderMap,
    Query(body): Query<AuthorizeRequest>,
) -> Result<Redirect, AccountError> {
    let policy = policy()?;
    let callback = resolve_callback(policy, &body.client_id, body.redirect_uri.as_deref())
        .ok_or(AccountError::InvalidRequest)?;
    if !urlsafe(&body.state, 32) || !secret(&body.code_challenge) {
        return Err(AccountError::InvalidRequest);
    }
    let now = Utc::now().timestamp();
    if let Some(raw) = cookie(&headers) {
        if let Some(code) = ledger::code(
            &st.store,
            raw,
            (&body.client_id, &body.code_challenge),
            (now, now + policy.code_seconds),
        )? {
            return Ok(Redirect::to(&format!(
                "{callback}?code={code}&state={}",
                body.state
            )));
        }
    }
    let mut login = reqwest::Url::parse(&policy.origin).map_err(|_| AccountError::Unavailable)?;
    login.set_path("/account/");
    {
        let mut qp = login.query_pairs_mut();
        qp.append_pair("client_id", &body.client_id)
            .append_pair("state", &body.state)
            .append_pair("code_challenge", &body.code_challenge);
        if policy.desktop_clients.iter().any(|c| c == &body.client_id) {
            qp.append_pair("redirect_uri", &callback);
        }
    }
    Ok(Redirect::to(login.as_str()))
}

#[utoipa::path(post, path = "/api/v1/account/token", request_body = ExchangeRequest,
    responses((status = 200, body = Identity), (status = 400), (status = 401)))]
pub(crate) async fn exchange(
    State(st): State<AppState>,
    Json(body): Json<ExchangeRequest>,
) -> Result<Json<Identity>, AccountError> {
    let policy = policy()?;
    let known_client = policy.callbacks.contains_key(&body.client_id)
        || policy.desktop_clients.iter().any(|c| c == &body.client_id);
    if !known_client || !secret(&body.code) || !urlsafe(&body.code_verifier, 43) {
        return Err(AccountError::InvalidRequest);
    }
    let challenge = URL_SAFE_NO_PAD.encode(digest(&body.code_verifier));
    ledger::exchange(
        &st.store,
        &body.code,
        (&body.client_id, &challenge),
        Utc::now().timestamp(),
    )?
    .map(Json)
    .ok_or(AccountError::Unauthorized)
}

pub(crate) fn router() -> Router<AppState> {
    Router::new()
        .route("/api/v1/account/session", get(session))
        .route("/api/v1/account/logout", post(logout))
        .route(AUTHORIZE, get(authorize))
        .route("/api/v1/account/token", post(exchange))
}

pub(crate) fn admin_subject(st: &AppState, headers: &HeaderMap) -> Result<String, StatusCode> {
    if headers.get("x-lilyco-admin").and_then(|v| v.to_str().ok()) != Some("session")
        || headers.get("sec-fetch-site").and_then(|v| v.to_str().ok()) != Some("same-origin")
        || check_origin(headers).is_err()
    {
        return Err(StatusCode::FORBIDDEN);
    }
    let raw = cookie(headers).ok_or(StatusCode::UNAUTHORIZED)?;
    let identity = ledger::identity(&st.store, raw, Utc::now().timestamp())
        .map_err(|_| StatusCode::SERVICE_UNAVAILABLE)?
        .ok_or(StatusCode::UNAUTHORIZED)?;
    Ok(identity.id)
}

pub(crate) fn authorize_admin(st: &AppState, headers: &HeaderMap) -> Result<(), StatusCode> {
    let subject = admin_subject(st, headers)?;
    if !st.config.admin_subjects.contains(&subject)
        && !crate::account_admin::roles::granted(&st.store, &subject)
            .map_err(|_| StatusCode::SERVICE_UNAVAILABLE)?
    {
        return Err(StatusCode::FORBIDDEN);
    }
    Ok(())
}
