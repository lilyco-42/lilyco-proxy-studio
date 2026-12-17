use super::*;
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use hmac::{Hmac, Mac};
use sha2::Sha256;
use std::time::Duration;
use uuid::Uuid;

fn unavailable() -> StoreError {
    StoreError::Conflict("应用暂时无法核对，请刷新状态后再操作".into())
}

async fn invoke(service: &str, mut payload: Value) -> Result<Value> {
    let (url, key) = match service {
        "moji" => (
            "https://moji.lilyco42.top/api/studio/account",
            "LILYCO_MOJI_DIRECTORY_KEY",
        ),
        "music" => (
            "https://music.lilyco42.top/api/studio/account",
            "LILYCO_MUSIC_DIRECTORY_KEY",
        ),
        _ => return Err(unavailable()),
    };
    let key = std::env::var(key).map_err(|_| unavailable())?;
    if key.trim().len() < 32 {
        return Err(unavailable());
    }
    payload["time"] = json!(Utc::now().timestamp());
    payload["nonce"] = json!(Uuid::new_v4().to_string());
    let body = payload.to_string();
    let mut mac =
        Hmac::<Sha256>::new_from_slice(key.trim().as_bytes()).map_err(|_| unavailable())?;
    mac.update(body.as_bytes());
    let sig = URL_SAFE_NO_PAD.encode(mac.finalize().into_bytes());
    static CLIENT: std::sync::OnceLock<Option<reqwest::Client>> = std::sync::OnceLock::new();
    let response = CLIENT
        .get_or_init(|| {
            reqwest::Client::builder()
                .user_agent("Lilyco-Studio/1.0 (+https://lilyco42.top)")
                .timeout(Duration::from_secs(7))
                .redirect(reqwest::redirect::Policy::none())
                .build()
                .ok()
        })
        .as_ref()
        .ok_or_else(unavailable)?
        .post(url)
        .header("Content-Type", "application/json")
        .header("X-Lilyco-Signature", sig)
        .body(body)
        .send()
        .await
        .map_err(|_| unavailable())?;
    if !response.status().is_success() {
        return Err(unavailable());
    }
    let value = response.json::<Value>().await.map_err(|_| unavailable())?;
    if value["ok"] != true {
        return Err(unavailable());
    }
    Ok(value)
}
pub(super) async fn info(id: i64) -> Result<Value> {
    let mut data = invoke("moji", json!({"owner":id,"kind":"lookup"})).await?;
    if let Some(subject) = data
        .get_mut("subject")
        .map(Value::take)
        .filter(Value::is_string)
    {
        data["music"] = invoke("music", json!({"subject":subject,"kind":"lookup"}))
            .await
            .unwrap_or(Value::Null);
    }
    Ok(data)
}
pub(super) async fn get_info(
    State(st): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<i64>,
) -> Response {
    if let Err(r) = check_admin_access(&headers, &st) {
        return *r;
    }
    if let Err(e) = st
        .store
        .find_user_by_id(id)
        .and_then(|u| u.ok_or(StoreError::NotFound("account")))
    {
        return reply(Err(e));
    }
    reply(info(id).await)
}
pub(super) async fn apply(store: &Store, id: i64, c: &Action) -> Result<Value> {
    if !matches!(
        c.kind.as_str(),
        "moji.go" | "moji.plus" | "moji.pro" | "moji.cancel"
    ) || c.until.is_none()
    {
        return Err(StoreError::Validation("会员操作无效".into()));
    }
    {
        let db = store.lock_conn()?;
        if !c.expected || account(&db, id)?["enabled"] != true {
            return Err(StoreError::Conflict("请确认账号状态".into()));
        }
        audit(&db, id, &format!("{}.requested", c.kind), c.reason.trim())?;
    }
    let result = invoke(
        "moji",
        json!({"owner":id,"kind":c.kind,"until":c.until,"previous":c.previous,"reason":c.reason.trim()}),
    )
    .await;
    let db = store.lock_conn()?;
    audit(
        &db,
        id,
        &format!(
            "{}.{}",
            c.kind,
            if result.is_ok() {
                "confirmed"
            } else {
                "unconfirmed"
            }
        ),
        c.reason.trim(),
    )?;
    result
}
