mod ledger;
#[cfg(test)]
mod tests;

use crate::{resource_account, routes::AppState};
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{extract::State, Json, Router};
use chrono::Utc;
use hmac::{Hmac, Mac};
use rand::{rngs::OsRng, Rng};
use serde::{Deserialize, Serialize};
use serde_json::json;
use sha2::Sha256;
use std::env;
use std::net::IpAddr;
use std::time::Duration;
use utoipa::ToSchema;
use uuid::Uuid;

const VERIFY: &str = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const SEND: &str = "https://api.resend.com/emails";
const WIDGET_ACTION: &str = "email_account";

pub(crate) struct EmailAuth {
    client: reqwest::Client,
    provider: Providers,
    policy: Policy,
    signer: Hmac<Sha256>,
}

struct Providers {
    site_key: String,
    turnstile_secret: String,
    hostname: String,
    email: Resend,
}

struct Resend {
    api_key: String,
    from: String,
}

#[derive(Deserialize)]
struct Policy {
    code_ttl_seconds: i64,
    email_cooldown_seconds: i64,
    max_attempts: i64,
    daily_send_limit: i64,
    ip_hourly_limit: i64,
    assisted_ip_daily_limit: i64,
    assisted_daily_limit: i64,
    subject: String,
    message: String,
}

#[derive(Deserialize, ToSchema)]
pub(crate) struct CodeRequest {
    email: String,
    /// Empty when the browser could not load Turnstile; stricter send limits then apply.
    #[serde(default)]
    turnstile_token: String,
}

#[derive(Deserialize, ToSchema)]
pub(crate) struct VerifyRequest {
    challenge_id: String,
    code: String,
}

#[derive(Serialize, ToSchema)]
pub(crate) struct EmailSettings {
    site_key: String,
    action: &'static str,
}

#[derive(Serialize, ToSchema)]
pub(crate) struct Challenge {
    challenge_id: String,
    expires_in: i64,
}

#[derive(Serialize, ToSchema)]
pub(crate) struct Account {
    sub_token: String,
}

#[derive(Deserialize)]
struct TurnstileResult {
    success: bool,
    hostname: Option<String>,
    action: Option<String>,
}

pub(crate) enum AuthError {
    Disabled,
    Email,
    Challenge,
    Limited,
    Code,
    SharedAddress,
    Unavailable,
}

impl IntoResponse for AuthError {
    fn into_response(self) -> Response {
        let (status, code, message) = match self {
            Self::Disabled => (
                StatusCode::SERVICE_UNAVAILABLE,
                "E_EMAIL_DISABLED",
                "邮箱登录暂不可用，请使用已有订阅令牌。",
            ),
            Self::Email => (
                StatusCode::BAD_REQUEST,
                "E_EMAIL_INVALID",
                "请输入有效的邮箱地址。",
            ),
            Self::Challenge => (
                StatusCode::FORBIDDEN,
                "E_HUMAN_CHECK",
                "人机验证未通过，请重新验证。",
            ),
            Self::Limited => (
                StatusCode::TOO_MANY_REQUESTS,
                "E_EMAIL_RATE",
                "验证码请求过于频繁或今日发送额度已用完，请稍后再试。",
            ),
            Self::Code => (
                StatusCode::UNAUTHORIZED,
                "E_EMAIL_CODE",
                "验证码无效或已过期，请核对验证码或重新发送。",
            ),
            Self::SharedAddress => (
                StatusCode::CONFLICT,
                "E_EMAIL_SHARED",
                "此邮箱对应多个订阅，请使用目标订阅的原订阅链接或令牌登录。",
            ),
            Self::Unavailable => (
                StatusCode::SERVICE_UNAVAILABLE,
                "E_EMAIL_UNAVAILABLE",
                "验证码服务暂不可用，请稍后再试。",
            ),
        };
        (
            status,
            [(header::CACHE_CONTROL, "no-store")],
            Json(json!({
                "ok": false, "code": code, "message": message,
            })),
        )
            .into_response()
    }
}

impl EmailAuth {
    pub(crate) fn from_env() -> Option<Self> {
        let get = |key| env::var(key).ok().filter(|v| !v.trim().is_empty());
        let policy = toml::from_str(include_str!("../config/email-auth.toml")).ok()?;
        let pepper = get("PROXY_STUDIO_EMAIL_OTP_PEPPER")?;
        if pepper.len() < 32 {
            return None;
        }
        Some(Self {
            client: reqwest::Client::builder()
                .timeout(Duration::from_secs(12))
                .redirect(reqwest::redirect::Policy::none())
                .build()
                .ok()?,
            provider: Providers {
                site_key: get("PROXY_STUDIO_TURNSTILE_SITE_KEY")?,
                turnstile_secret: get("PROXY_STUDIO_TURNSTILE_SECRET")?,
                hostname: get("PROXY_STUDIO_TURNSTILE_HOSTNAME")?,
                email: Resend {
                    api_key: get("PROXY_STUDIO_RESEND_API_KEY")?,
                    from: get("PROXY_STUDIO_EMAIL_FROM")?,
                },
            },
            policy,
            signer: Hmac::new_from_slice(pepper.as_bytes()).ok()?,
        })
    }

    async fn validate_turnstile(&self, token: &str) -> Result<(), AuthError> {
        if token.is_empty() || token.len() > 2048 {
            return Err(AuthError::Challenge);
        }
        let result = self
            .client
            .post(VERIFY)
            .json(&json!({"secret": self.provider.turnstile_secret, "response": token}))
            .send()
            .await
            .and_then(|response| response.error_for_status())
            .map_err(|_| AuthError::Unavailable)?
            .json::<TurnstileResult>()
            .await
            .map_err(|_| AuthError::Unavailable)?;
        if !result.success
            || result.hostname.as_deref() != Some(&self.provider.hostname)
            || result.action.as_deref() != Some(WIDGET_ACTION)
        {
            return Err(AuthError::Challenge);
        }
        Ok(())
    }

    async fn send_code(&self, email: &str, id: &str, code: &str) -> Result<(), AuthError> {
        let text = self.policy.message.replace("{code}", code).replace(
            "{minutes}",
            &(self.policy.code_ttl_seconds / 60).to_string(),
        );
        let response = self
            .client
            .post(SEND)
            .bearer_auth(&self.provider.email.api_key)
            .header("Idempotency-Key", format!("proxy-email-otp/{id}"))
            .json(&json!({
                "from": self.provider.email.from,
                "to": [email],
                "subject": self.policy.subject,
                "text": text,
                "tags": [{"name": "purpose", "value": "proxy-account-code"}],
            }))
            .send()
            .await
            .map_err(|_| AuthError::Unavailable)?;
        if response.status().as_u16() == 429 {
            return Err(AuthError::Limited);
        }
        response
            .error_for_status()
            .map_err(|_| AuthError::Unavailable)?;
        Ok(())
    }

    fn code_mac(&self, id: &str, code: &str) -> Hmac<Sha256> {
        let mut signer = self.signer.clone();
        signer.update(id.as_bytes());
        signer.update(code.as_bytes());
        signer
    }
}

fn normalize_email(raw: &str) -> Option<String> {
    let email = raw.trim();
    let (local, domain) = email.split_once('@')?;
    if email.len() > 254
        || local.is_empty()
        || local.len() > 64
        || local.starts_with('.')
        || local.ends_with('.')
        || local.contains("..")
        || !local
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || b".!#$%&'*+/=?^_`{|}~-".contains(&c))
        || !domain.contains('.')
        || domain.split('.').any(|label| {
            label.is_empty()
                || label.len() > 63
                || label.starts_with('-')
                || label.ends_with('-')
                || !label
                    .bytes()
                    .all(|c| c.is_ascii_alphanumeric() || c == b'-')
        })
    {
        return None;
    }
    Some(email.to_ascii_lowercase())
}

fn reply(data: impl Serialize) -> Response {
    (
        [(header::CACHE_CONTROL, "no-store")],
        Json(json!({"ok": true, "data": data})),
    )
        .into_response()
}

/// Client address set by the Anubis proxy from `CF-Connecting-IP`. Only the account
/// routes are reachable through that proxy, so other values fall back to one shared bucket.
pub(crate) fn client_ip(headers: &HeaderMap) -> String {
    headers
        .get("x-real-ip")
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.trim().parse::<IpAddr>().ok())
        .map(|ip| ip.to_string())
        .unwrap_or_default()
}

#[utoipa::path(get, path = "/api/v1/auth/email/settings", responses((status = 200, body = EmailSettings), (status = 503)))]
pub(crate) async fn settings(State(st): State<AppState>) -> Result<Response, AuthError> {
    let auth = st.email_auth.as_ref().ok_or(AuthError::Disabled)?;
    Ok(reply(EmailSettings {
        site_key: auth.provider.site_key.clone(),
        action: WIDGET_ACTION,
    }))
}

#[utoipa::path(post, path = "/api/v1/auth/email/code", request_body = CodeRequest, responses((status = 200, body = Challenge), (status = 403), (status = 429), (status = 503)))]
pub(crate) async fn request_code(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<CodeRequest>,
) -> Result<Response, AuthError> {
    let auth = st.email_auth.as_ref().ok_or(AuthError::Disabled)?;
    let email = normalize_email(&body.email).ok_or(AuthError::Email)?;
    let assisted = body.turnstile_token.is_empty();
    if !assisted {
        auth.validate_turnstile(&body.turnstile_token).await?;
    }
    let ip = client_ip(&headers);

    let id = Uuid::new_v4().simple().to_string();
    let code = format!("{:08}", OsRng.gen_range(0..100_000_000u32));
    let now = Utc::now().timestamp();
    let digest = auth.code_mac(&id, &code).finalize().into_bytes();
    let record = ledger::Pending {
        id: &id,
        email: &email,
        digest: digest.as_slice(),
        now,
        client_ip: &ip,
        assisted,
    };
    ledger::reserve(&st.store, record, &auth.policy)?;
    auth.send_code(&email, &id, &code).await?;
    Ok(reply(Challenge {
        challenge_id: id,
        expires_in: auth.policy.code_ttl_seconds,
    }))
}

#[utoipa::path(post, path = "/api/v1/auth/email/verify", request_body = VerifyRequest, responses((status = 200, body = Account), (status = 401), (status = 409)))]
pub(crate) async fn verify_code(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<VerifyRequest>,
) -> Result<Response, AuthError> {
    let auth = st.email_auth.as_ref().ok_or(AuthError::Disabled)?;
    if body.challenge_id.len() != 32
        || !body.challenge_id.bytes().all(|c| c.is_ascii_hexdigit())
        || body.code.len() != 8
        || !body.code.bytes().all(|c| c.is_ascii_digit())
    {
        return Err(AuthError::Code);
    }
    let verifier = auth.code_mac(&body.challenge_id, &body.code);
    let token = ledger::consume(&st.store, &body.challenge_id, verifier, &auth.policy)?;
    let cookie =
        resource_account::start(&st, &headers, &token).map_err(|_| AuthError::Unavailable)?;
    let mut response = reply(Account { sub_token: token });
    response.headers_mut().append(header::SET_COOKIE, cookie);
    Ok(response)
}

pub(crate) fn router() -> Router<AppState> {
    Router::new()
        .route("/api/v1/auth/email/settings", get(settings))
        .route("/api/v1/auth/email/code", post(request_code))
        .route("/api/v1/auth/email/verify", post(verify_code))
}
