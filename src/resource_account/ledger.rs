use super::{digest, opaque, AccountError, Identity};
use crate::store::{Store, StoreError};
use rusqlite::{params, OptionalExtension, TransactionBehavior};
use uuid::Uuid;

pub(super) fn start(
    store: &Store,
    sub_token: &str,
    prior: Option<&str>,
    times: (i64, i64),
) -> Result<String, AccountError> {
    let (now, expires) = times;
    let raw = opaque()?;
    let mut db = store.lock_conn()?;
    let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let user: i64 = tx
        .query_row(
            "SELECT id FROM users WHERE sub_token=?1 AND enabled=1",
            [sub_token],
            |r| r.get(0),
        )
        .optional()?
        .ok_or(AccountError::Unauthorized)?;
    tx.execute(
        "INSERT INTO resource_identities(user_id,subject) VALUES(?1,?2)
         ON CONFLICT(user_id) DO NOTHING",
        params![user, Uuid::new_v4().to_string()],
    )?;
    if let Some(prior) = prior {
        tx.execute(
            "DELETE FROM resource_sessions WHERE token_hash=?1",
            [digest(prior)],
        )?;
    }
    tx.execute("DELETE FROM resource_sessions WHERE expires_at<=?1", [now])?;
    tx.execute(
        "INSERT INTO resource_sessions(token_hash,user_id,expires_at) VALUES(?1,?2,?3)",
        params![digest(&raw), user, expires],
    )?;
    tx.commit()?;
    Ok(raw)
}

pub(super) fn identity(store: &Store, raw: &str, now: i64) -> Result<Option<Identity>, StoreError> {
    Ok(store
        .lock_conn()?
        .query_row(
            "SELECT i.subject FROM resource_sessions s JOIN resource_identities i USING(user_id)
             JOIN users u ON u.id=s.user_id WHERE u.enabled=1 AND s.token_hash=?1 AND s.expires_at>?2",
            params![digest(raw), now],
            |r| {
                Ok(Identity {
                    id: r.get(0)?,
                    owner_id: None,
                    sub_token: None,
                    username: None,
                    email: None,
                })
            },
        )
        .optional()?)
}

pub(super) fn owns_subscription(
    store: &Store,
    raw: &str,
    credential: &str,
    now: i64,
) -> Result<bool, StoreError> {
    Ok(store.lock_conn()?.query_row(
        "SELECT EXISTS(
            SELECT 1 FROM resource_sessions s JOIN users u ON u.id=s.user_id
            WHERE s.token_hash=?1 AND s.expires_at>?2 AND u.enabled=1 AND u.sub_token=?3
         )",
        params![digest(raw), now, credential],
        |r| r.get(0),
    )?)
}

pub(super) fn revoke(store: &Store, raw: &str) -> Result<(), StoreError> {
    store.lock_conn()?.execute(
        "DELETE FROM resource_sessions WHERE token_hash=?1",
        [digest(raw)],
    )?;
    Ok(())
}

pub(super) fn code(
    store: &Store,
    session: &str,
    client: (&str, &str),
    times: (i64, i64),
) -> Result<Option<String>, AccountError> {
    let (client_id, challenge) = client;
    let (now, expires) = times;
    let raw = opaque()?;
    let mut db = store.lock_conn()?;
    let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    tx.execute("DELETE FROM resource_codes WHERE expires_at<=?1", [now])?;
    let inserted = tx.execute(
        "INSERT INTO resource_codes(code_hash,session_hash,client_id,challenge,expires_at)
         SELECT ?1,s.token_hash,?2,?3,?4 FROM resource_sessions s JOIN users u ON u.id=s.user_id
         WHERE s.token_hash=?5 AND s.expires_at>?6 AND u.enabled=1
         AND ((?2!='issuer' AND ?2!='cursor-desktop') OR NOT (u.username='demo' AND u.email='demo@lilyco.dev'))",
        params![
            digest(&raw),
            client_id,
            challenge,
            expires,
            digest(session),
            now
        ],
    )?;
    tx.commit()?;
    Ok((inserted == 1).then_some(raw))
}

pub(super) fn exchange(
    store: &Store,
    raw: &str,
    client: (&str, &str),
    now: i64,
) -> Result<Option<Identity>, StoreError> {
    let (client_id, challenge) = client;
    let hash = digest(raw);
    let mut db = store.lock_conn()?;
    let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let identity = tx
        .query_row(
            "SELECT i.subject,s.user_id,u.sub_token,COALESCE(u.username,''),COALESCE(u.email,'')
             FROM resource_codes c
             JOIN resource_sessions s ON s.token_hash=c.session_hash
             JOIN resource_identities i ON i.user_id=s.user_id
             JOIN users u ON u.id=s.user_id
             WHERE u.enabled=1 AND c.code_hash=?1 AND c.client_id=?2 AND c.challenge=?3
               AND c.expires_at>?4 AND s.expires_at>?4",
            params![hash, client_id, challenge, now],
            |r| {
                let is_desktop = client_id == "cursor-desktop";
                let username: String = r.get(3)?;
                let email: String = r.get(4)?;
                Ok(Identity {
                    id: r.get(0)?,
                    owner_id: if client_id == "issuer" {
                        Some(r.get(1)?)
                    } else {
                        None
                    },
                    sub_token: is_desktop.then(|| r.get(2)).transpose()?,
                    username: (is_desktop && !username.trim().is_empty()).then_some(username),
                    email: (is_desktop && !email.trim().is_empty()).then_some(email),
                })
            },
        )
        .optional()?;
    if identity.is_some() {
        tx.execute("DELETE FROM resource_codes WHERE code_hash=?1", [hash])?;
    }
    tx.commit()?;
    Ok(identity)
}
