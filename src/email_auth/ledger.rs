use super::{AuthError, Policy};
use crate::store::{Store, StoreError};
use chrono::Utc;
use hmac::{Hmac, Mac};
use rusqlite::{params, OptionalExtension, Transaction, TransactionBehavior};
use sha2::Sha256;
use uuid::Uuid;

pub(super) struct Pending<'a> {
    pub id: &'a str,
    pub email: &'a str,
    pub digest: &'a [u8],
    pub now: i64,
}

struct Stored {
    email: String,
    digest: Vec<u8>,
    expires_at: i64,
    attempts: i64,
}

impl From<StoreError> for AuthError {
    fn from(error: StoreError) -> Self {
        eprintln!("Email authentication storage error: {error}");
        Self::Unavailable
    }
}

impl From<rusqlite::Error> for AuthError {
    fn from(error: rusqlite::Error) -> Self {
        StoreError::from(error).into()
    }
}

pub(super) fn reserve(
    store: &Store,
    record: Pending<'_>,
    policy: &Policy,
) -> Result<(), AuthError> {
    let mut conn = store.lock_conn()?;
    let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let day_start = record.now.div_euclid(86_400) * 86_400;
    let recent: i64 = tx.query_row(
        "SELECT COUNT(*) FROM email_challenges WHERE email=?1 AND issued_at>?2",
        params![record.email, record.now - policy.email_cooldown_seconds],
        |row| row.get(0),
    )?;
    let today: i64 = tx.query_row(
        "SELECT COUNT(*) FROM email_challenges WHERE issued_at>=?1",
        [day_start],
        |row| row.get(0),
    )?;
    if recent > 0 || today >= policy.daily_send_limit {
        return Err(AuthError::Limited);
    }
    tx.execute(
        "DELETE FROM email_challenges WHERE issued_at<?1",
        [record.now - 86_400],
    )?;
    tx.execute(
        "UPDATE email_challenges SET consumed=1 WHERE email=?1 AND consumed=0",
        [record.email],
    )?;
    tx.execute(
        "INSERT INTO email_challenges(id,email,digest,issued_at,expires_at) VALUES (?1,?2,?3,?4,?5)",
        params![record.id, record.email, record.digest, record.now, record.now + policy.code_ttl_seconds],
    )?;
    tx.commit()?;
    Ok(())
}

pub(super) fn consume(
    store: &Store,
    id: &str,
    verifier: Hmac<Sha256>,
    policy: &Policy,
) -> Result<String, AuthError> {
    let mut conn = store.lock_conn()?;
    let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let stored = tx.query_row(
        "SELECT email,digest,expires_at,attempts FROM email_challenges WHERE id=?1 AND consumed=0",
        [id],
        |r| Ok(Stored { email: r.get(0)?, digest: r.get(1)?, expires_at: r.get(2)?, attempts: r.get(3)? }),
    ).optional()?.ok_or(AuthError::Code)?;
    let now = Utc::now().timestamp();
    if stored.expires_at <= now || stored.attempts >= policy.max_attempts {
        return Err(AuthError::Code);
    }
    if verifier.verify_slice(&stored.digest).is_err() {
        tx.execute(
            "UPDATE email_challenges SET attempts=attempts+1 WHERE id=?1",
            [id],
        )?;
        tx.commit()?;
        return Err(AuthError::Code);
    }
    tx.execute("UPDATE email_challenges SET consumed=1 WHERE id=?1", [id])?;
    let account = find_or_create(&tx, &stored.email, now)?;
    tx.commit()?;
    account.ok_or(AuthError::SharedAddress)
}

fn find_or_create(tx: &Transaction<'_>, email: &str, now: i64) -> rusqlite::Result<Option<String>> {
    let existing = {
        let mut stmt =
            tx.prepare("SELECT sub_token FROM users WHERE lower(trim(email))=?1 LIMIT 2")?;
        let rows = stmt.query_map([email], |row| row.get::<_, String>(0))?;
        rows.collect::<rusqlite::Result<Vec<_>>>()?
    };
    match existing.as_slice() {
        [token] => Ok(Some(token.clone())),
        [_, _, ..] => Ok(None),
        [] => {
            let username = format!("user_{}", Uuid::new_v4().simple());
            let uuid = Uuid::new_v4().to_string();
            let token = format!("sub_{}", Uuid::new_v4().simple());
            tx.execute(
                "INSERT INTO users(username,email,uuid,sub_token,created_at) VALUES (?1,?2,?3,?4,?5)",
                params![username, email, uuid, token, now],
            )?;
            Ok(Some(token))
        }
    }
}
