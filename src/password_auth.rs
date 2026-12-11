//! Username or email plus password sign-in for subscribers.
//!
//! Accounts imported from lain42.top and dev.lain42.top keep their original
//! Python-compatible scrypt hashes (`scrypt$<salt>$<hex>`). Accounts whose old hash
//! cannot be verified here sign in once with an email code and then set a password.

#[cfg(test)]
mod tests;

use crate::email_auth::client_ip;
use crate::store::{Store, StoreError};
use crate::{resource_account, routes::AppState};
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::post;
use axum::{extract::State, Json, Router};
use chrono::Utc;
use rand::{rngs::OsRng, RngCore};
use rusqlite::{params, OptionalExtension, Transaction, TransactionBehavior};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::fmt::Write as _;
use utoipa::ToSchema;
use uuid::Uuid;

/// Burns the same scrypt cost for unknown accounts so timing does not reveal them.
const DUMMY_HASH: &str = "scrypt$00000000000000000000000000000000$00";

#[derive(Deserialize)]
pub(crate) struct Policy {
    failure_window_seconds: i64,
    ip_failures: i64,
    account_failures: i64,
    min_password_length: usize,
    max_password_length: usize,
}

impl Policy {
    pub(crate) fn load() -> Self {
        toml::from_str(include_str!("../config/password-auth.toml"))
            .expect("config/password-auth.toml is embedded at build time and must parse")
    }
}

#[derive(Deserialize, ToSchema)]
pub(crate) struct LoginRequest {
    /// Username or email address.
    account: String,
    password: String,
}

#[derive(Deserialize, ToSchema)]
pub(crate) struct SetPasswordRequest {
    sub_token: String,
    password: String,
}

#[derive(Serialize, ToSchema)]
pub(crate) struct Session {
    sub_token: String,
    /// Name to use on the sign-in form.
    login: String,
}

#[derive(Debug)]
pub(crate) enum PasswordError {
    Invalid,
    Limited,
    SharedAddress,
    Length,
    Session,
    Taken,
    Unavailable,
}

impl IntoResponse for PasswordError {
    fn into_response(self) -> Response {
        let (status, code, message) = match self {
            Self::Invalid => (
                StatusCode::UNAUTHORIZED,
                "E_PASSWORD",
                "账号或密码错误。老账户若无法登录，请改用邮箱验证码登录，登录后可重新设置密码。",
            ),
            Self::Limited => (
                StatusCode::TOO_MANY_REQUESTS,
                "E_PASSWORD_RATE",
                "尝试次数过多，请 15 分钟后再试，或改用邮箱验证码登录。",
            ),
            Self::SharedAddress => (
                StatusCode::CONFLICT,
                "E_ACCOUNT_SHARED",
                "此邮箱对应多个账户或订阅，请使用用户名或订阅链接登录。",
            ),
            Self::Length => (
                StatusCode::BAD_REQUEST,
                "E_PASSWORD_LENGTH",
                "密码长度需为 8 到 128 个字符。",
            ),
            Self::Session => (
                StatusCode::UNAUTHORIZED,
                "E_SESSION",
                "请先使用邮箱验证码或账号密码登录。",
            ),
            Self::Taken => (
                StatusCode::CONFLICT,
                "E_LOGIN_TAKEN",
                "此登录名已被其他账户使用，请联系客服处理。",
            ),
            Self::Unavailable => (
                StatusCode::SERVICE_UNAVAILABLE,
                "E_ACCOUNT_UNAVAILABLE",
                "账户服务暂不可用，请稍后再试。",
            ),
        };
        (
            status,
            [(header::CACHE_CONTROL, "no-store")],
            Json(json!({"ok": false, "code": code, "message": message})),
        )
            .into_response()
    }
}

impl From<StoreError> for PasswordError {
    fn from(error: StoreError) -> Self {
        eprintln!("Password authentication storage error: {error}");
        Self::Unavailable
    }
}

impl From<rusqlite::Error> for PasswordError {
    fn from(error: rusqlite::Error) -> Self {
        StoreError::from(error).into()
    }
}

struct Credential {
    id: i64,
    username: String,
    email: String,
    hash: String,
    user_id: Option<i64>,
}

fn scrypt_hex(password: &str, salt: &str) -> Option<String> {
    // Matches Python `hashlib.scrypt(pw, salt=salt, n=16384, r=8, p=1, dklen=64).hex()`.
    let params = scrypt::Params::new(14, 8, 1, 64).ok()?;
    let mut out = [0u8; 64];
    scrypt::scrypt(password.as_bytes(), salt.as_bytes(), &params, &mut out).ok()?;
    let mut hex = String::with_capacity(128);
    for byte in out {
        let _ = write!(hex, "{byte:02x}");
    }
    Some(hex)
}

pub(crate) fn verify_password(password: &str, stored: &str) -> bool {
    let Some((salt, expected)) = stored
        .strip_prefix("scrypt$")
        .and_then(|rest| rest.split_once('$'))
    else {
        return false;
    };
    let Some(actual) = scrypt_hex(password, salt) else {
        return false;
    };
    actual.len() == expected.len()
        && actual
            .bytes()
            .zip(expected.bytes())
            .fold(0u8, |diff, (a, b)| diff | (a ^ b))
            == 0
}

pub(crate) fn hash_password(password: &str) -> Option<String> {
    let mut raw = [0u8; 16];
    OsRng.fill_bytes(&mut raw);
    let salt = raw.iter().fold(String::with_capacity(32), |mut s, b| {
        let _ = write!(s, "{b:02x}");
        s
    });
    scrypt_hex(password, &salt).map(|hex| format!("scrypt${salt}${hex}"))
}

fn reply(data: impl Serialize) -> Response {
    (
        [(header::CACHE_CONTROL, "no-store")],
        Json(json!({"ok": true, "data": data})),
    )
        .into_response()
}

fn failures(
    store: &Store,
    buckets: &[&str],
    policy: &Policy,
    now: i64,
) -> Result<[i64; 2], PasswordError> {
    let conn = store.lock_conn()?;
    conn.execute(
        "DELETE FROM auth_failures WHERE at<?1",
        [now - policy.failure_window_seconds],
    )?;
    let mut counts = [0i64; 2];
    for (slot, bucket) in counts.iter_mut().zip(buckets) {
        *slot = conn.query_row(
            "SELECT COUNT(*) FROM auth_failures WHERE bucket=?1",
            [bucket],
            |row| row.get(0),
        )?;
    }
    Ok(counts)
}

fn find_credential(
    store: &Store,
    account: &str,
) -> Result<Result<Option<Credential>, PasswordError>, PasswordError> {
    let conn = store.lock_conn()?;
    let column = if account.contains('@') {
        "email"
    } else {
        "username"
    };
    let mut stmt = conn.prepare(&format!(
        "SELECT id, username, email, password_hash, user_id FROM account_credentials WHERE {column}=?1 LIMIT 2"
    ))?;
    let rows = stmt
        .query_map([account], |r| {
            Ok(Credential {
                id: r.get(0)?,
                username: r.get(1)?,
                email: r.get(2)?,
                hash: r.get(3)?,
                user_id: r.get(4)?,
            })
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    let mut rows = rows.into_iter();
    Ok(match (rows.next(), rows.next()) {
        (Some(_), Some(_)) => Err(PasswordError::SharedAddress),
        (found, _) => Ok(found),
    })
}

/// Returns the subscription of a verified credential, creating an empty one if needed.
fn resolve_subscription(
    tx: &Transaction<'_>,
    cred: &Credential,
    now: i64,
) -> rusqlite::Result<Option<String>> {
    if let Some(user_id) = cred.user_id {
        let token = tx
            .query_row("SELECT sub_token FROM users WHERE id=?1", [user_id], |r| {
                r.get(0)
            })
            .optional()?;
        if token.is_some() {
            return Ok(token);
        }
    }
    let email = cred.email.trim().to_ascii_lowercase();
    let existing = if email.is_empty() {
        Vec::new()
    } else {
        let mut stmt =
            tx.prepare("SELECT id, sub_token FROM users WHERE lower(trim(email))=?1 LIMIT 2")?;
        let rows = stmt.query_map([&email], |r| {
            Ok((r.get::<_, i64>(0)?, r.get::<_, String>(1)?))
        })?;
        rows.collect::<rusqlite::Result<Vec<_>>>()?
    };
    let (user_id, token) = match existing.as_slice() {
        [one] => one.clone(),
        [_, _, ..] => return Ok(None),
        [] => {
            let taken: bool = tx.query_row(
                "SELECT EXISTS(SELECT 1 FROM users WHERE username=?1)",
                [&cred.username],
                |r| r.get(0),
            )?;
            let username = if taken {
                format!("user_{}", Uuid::new_v4().simple())
            } else {
                cred.username.clone()
            };
            let token = format!("sub_{}", Uuid::new_v4().simple());
            tx.execute(
                "INSERT INTO users(username,email,uuid,sub_token,created_at) VALUES (?1,?2,?3,?4,?5)",
                params![username, email, Uuid::new_v4().to_string(), token, now],
            )?;
            (tx.last_insert_rowid(), token)
        }
    };
    tx.execute(
        "UPDATE account_credentials SET user_id=?1, updated_at=?3 WHERE id=?2
         AND NOT EXISTS (SELECT 1 FROM account_credentials WHERE user_id=?1)",
        params![user_id, cred.id, now],
    )?;
    Ok(Some(token))
}

fn complete_login(store: &Store, cred: &Credential) -> Result<String, PasswordError> {
    let mut conn = store.lock_conn()?;
    let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let token = resolve_subscription(&tx, cred, Utc::now().timestamp())?;
    tx.commit()?;
    token.ok_or(PasswordError::SharedAddress)
}

pub(crate) async fn login_with(
    store: &Store,
    policy: &Policy,
    ip: &str,
    account: &str,
    password: String,
) -> Result<Session, PasswordError> {
    let account = account.trim().to_ascii_lowercase();
    if account.is_empty() || account.len() > 254 || password.is_empty() || password.len() > 1024 {
        return Err(PasswordError::Invalid);
    }
    let now = Utc::now().timestamp();
    let ip_bucket = format!("pw-ip:{ip}");
    let account_bucket = format!("pw-account:{account}");
    let [by_ip, by_account] = failures(store, &[&ip_bucket, &account_bucket], policy, now)?;
    if by_ip >= policy.ip_failures || by_account >= policy.account_failures {
        return Err(PasswordError::Limited);
    }
    let found = find_credential(store, &account)??;
    let stored = found
        .as_ref()
        .map_or(DUMMY_HASH.to_string(), |c| c.hash.clone());
    let matched = tokio::task::spawn_blocking(move || verify_password(&password, &stored))
        .await
        .map_err(|_| PasswordError::Unavailable)?;
    let Some(cred) = found.filter(|_| matched) else {
        let conn = store.lock_conn()?;
        conn.execute(
            "INSERT INTO auth_failures(bucket,at) VALUES (?1,?3),(?2,?3)",
            params![ip_bucket, account_bucket, now],
        )?;
        return Err(PasswordError::Invalid);
    };
    store.lock_conn()?.execute(
        "DELETE FROM auth_failures WHERE bucket=?1",
        [&account_bucket],
    )?;
    let sub_token = complete_login(store, &cred)?;
    Ok(Session {
        sub_token,
        login: cred.username,
    })
}

pub(crate) async fn set_password_with(
    store: &Store,
    policy: &Policy,
    sub_token: &str,
    password: String,
) -> Result<Session, PasswordError> {
    let length = password.chars().count();
    if length < policy.min_password_length || length > policy.max_password_length {
        return Err(PasswordError::Length);
    }
    if sub_token.is_empty() || sub_token.len() > 128 {
        return Err(PasswordError::Session);
    }
    let hash = tokio::task::spawn_blocking(move || hash_password(&password))
        .await
        .map_err(|_| PasswordError::Unavailable)?
        .ok_or(PasswordError::Unavailable)?;
    let now = Utc::now().timestamp();
    let mut conn = store.lock_conn()?;
    let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let (user_id, username, email): (i64, String, String) = tx
        .query_row(
            "SELECT id, username, lower(trim(email)) FROM users WHERE sub_token=?1",
            [sub_token],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )
        .optional()?
        .ok_or(PasswordError::Session)?;
    let linked: Option<(i64, String)> = tx
        .query_row(
            "SELECT id, username FROM account_credentials WHERE user_id=?1",
            [user_id],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .optional()?;
    let unlinked_by_email: Vec<(i64, String)> = if linked.is_none() && !email.is_empty() {
        let mut stmt = tx.prepare(
            "SELECT id, username FROM account_credentials WHERE email=?1 AND user_id IS NULL LIMIT 2",
        )?;
        let rows = stmt.query_map([&email], |r| Ok((r.get(0)?, r.get(1)?)))?;
        rows.collect::<rusqlite::Result<Vec<_>>>()?
    } else {
        Vec::new()
    };
    let login = match (linked, unlinked_by_email.as_slice()) {
        (Some(pair), _) => {
            tx.execute(
                "UPDATE account_credentials SET password_hash=?1, user_id=?2, updated_at=?3 WHERE id=?4",
                params![hash, user_id, now, pair.0],
            )?;
            pair.1
        }
        (None, [pair]) => {
            tx.execute(
                "UPDATE account_credentials SET password_hash=?1, user_id=?2, updated_at=?3 WHERE id=?4",
                params![hash, user_id, now, pair.0],
            )?;
            pair.1.clone()
        }
        (None, _) => {
            let login = if email.is_empty() {
                username.to_ascii_lowercase()
            } else {
                email.clone()
            };
            let taken: bool = tx.query_row(
                "SELECT EXISTS(SELECT 1 FROM account_credentials WHERE username=?1)",
                [&login],
                |r| r.get(0),
            )?;
            if taken {
                return Err(PasswordError::Taken);
            }
            tx.execute(
                "INSERT INTO account_credentials(username,email,password_hash,user_id,source,created_at,updated_at)
                 VALUES (?1,?2,?3,?4,'local',?5,?5)",
                params![login, email, hash, user_id, now],
            )?;
            login
        }
    };
    tx.commit()?;
    Ok(Session {
        sub_token: sub_token.to_string(),
        login,
    })
}

#[utoipa::path(post, path = "/api/v1/auth/password/login", request_body = LoginRequest,
    responses((status = 200, body = Session), (status = 401), (status = 409), (status = 429)))]
pub(crate) async fn login(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<LoginRequest>,
) -> Result<Response, PasswordError> {
    let session = login_with(
        &st.store,
        &st.password_policy,
        &client_ip(&headers),
        &body.account,
        body.password,
    )
    .await?;
    let cookie = resource_account::start(&st, &headers, &session.sub_token)
        .map_err(|_| PasswordError::Unavailable)?;
    let mut response = reply(session);
    response.headers_mut().append(header::SET_COOKIE, cookie);
    Ok(response)
}

#[utoipa::path(post, path = "/api/v1/auth/password/set", request_body = SetPasswordRequest,
    responses((status = 200, body = Session), (status = 400), (status = 401), (status = 409)))]
pub(crate) async fn set_password(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<SetPasswordRequest>,
) -> Result<Response, PasswordError> {
    if !resource_account::owns_subscription(&st, &headers, body.sub_token.trim())
        .map_err(|_| PasswordError::Unavailable)?
    {
        return Err(PasswordError::Session);
    }
    let session = set_password_with(
        &st.store,
        &st.password_policy,
        body.sub_token.trim(),
        body.password,
    )
    .await?;
    Ok(reply(session))
}

pub(crate) fn router() -> Router<AppState> {
    Router::new()
        .route("/api/v1/auth/password/login", post(login))
        .route("/api/v1/auth/password/set", post(set_password))
}
