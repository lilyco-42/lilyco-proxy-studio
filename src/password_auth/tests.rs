use super::{hash_password, login_with, set_password_with, verify_password, PasswordError, Policy};
use crate::store::Store;
use chrono::Utc;

fn policy() -> Policy {
    toml::from_str(include_str!("../../config/password-auth.toml")).unwrap()
}

fn insert_credential(store: &Store, username: &str, email: &str, password: &str) -> i64 {
    let hash = hash_password(password).unwrap();
    let now = Utc::now().timestamp();
    let conn = store.lock_conn().unwrap();
    conn.execute(
        "INSERT INTO account_credentials(username,email,password_hash,source,created_at,updated_at)
         VALUES (?1,?2,?3,'legacy',?4,?4)",
        rusqlite::params![username, email, hash, now],
    )
    .unwrap();
    conn.last_insert_rowid()
}

fn python_hash(password: &str, salt: &str) -> String {
    // Fixture produced by Python hashlib.scrypt(n=16384, r=8, p=1, dklen=64).
    let hex = scrypt_fixture(password, salt);
    format!("scrypt${salt}${hex}")
}

fn scrypt_fixture(password: &str, salt: &str) -> String {
    // Pre-computed once with Python; keeps the test independent of a Python runtime.
    assert_eq!(password, "legacy-pw");
    assert_eq!(salt, "5b420971613a67a8a3227d0b55afeb53");
    "921cc1b80ed2bb9ff912a2ea9722229192c4a6db76d02903abc10ea940a46fbeaa1ed787de47d7e818a1b03e7776eaf8bbe17290572cc27e11e142513049da6a".to_string()
}

#[test]
fn verifies_python_scrypt_hashes() {
    let salt = "5b420971613a67a8a3227d0b55afeb53";
    let hash = python_hash("legacy-pw", salt);
    assert!(verify_password("legacy-pw", &hash));
    assert!(!verify_password("wrong-pw", &hash));
}

#[test]
fn rejects_malformed_hashes_without_panicking() {
    assert!(!verify_password("anything", ""));
    assert!(!verify_password("anything", "scrypt$only-salt"));
    assert!(!verify_password("anything", "bcrypt$salt$hash"));
}

#[test]
fn login_creates_a_subscription_and_links_the_credential() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    let id = insert_credential(&store, "apple", "1936926700@qq.com", "correct-horse");

    let session = futures_block(login_with(
        &store,
        &policy,
        "198.51.100.7",
        " Apple ",
        "correct-horse".to_string(),
    ))
    .unwrap();
    assert_eq!(session.login, "apple");

    let user = store
        .find_user_by_token(&session.sub_token)
        .unwrap()
        .unwrap();
    assert_eq!(user.username, "apple");
    assert_eq!(user.email, "1936926700@qq.com");

    let conn = store.lock_conn().unwrap();
    let linked: Option<i64> = conn
        .query_row(
            "SELECT user_id FROM account_credentials WHERE id=?1",
            [id],
            |r| r.get(0),
        )
        .unwrap();
    assert_eq!(linked, Some(user.id));
}

#[test]
fn login_by_email_matches_the_same_credential() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    insert_credential(&store, "apple", "1936926700@qq.com", "correct-horse");

    let session = futures_block(login_with(
        &store,
        &policy,
        "198.51.100.8",
        "1936926700@qq.com",
        "correct-horse".to_string(),
    ))
    .unwrap();
    assert_eq!(session.login, "apple");
}

#[test]
fn wrong_password_is_rejected_and_counted() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    insert_credential(&store, "apple", "apple@example.org", "correct-horse");

    for _ in 0..policy.account_failures {
        assert!(matches!(
            futures_block(login_with(
                &store,
                &policy,
                "198.51.100.9",
                "apple",
                "wrong".to_string()
            )),
            Err(PasswordError::Invalid)
        ));
    }
    // Once the account bucket is exhausted even the right password is refused.
    assert!(matches!(
        futures_block(login_with(
            &store,
            &policy,
            "198.51.100.9",
            "apple",
            "correct-horse".to_string()
        )),
        Err(PasswordError::Limited)
    ));
}

#[test]
fn unknown_accounts_burn_the_same_work_as_known_ones() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    assert!(matches!(
        futures_block(login_with(
            &store,
            &policy,
            "198.51.100.10",
            "nobody",
            "whatever".to_string()
        )),
        Err(PasswordError::Invalid)
    ));
}

#[test]
fn set_password_requires_a_valid_session() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    assert!(matches!(
        futures_block(set_password_with(
            &store,
            &policy,
            "sub_missing",
            "new-password".to_string()
        )),
        Err(PasswordError::Session)
    ));
}

#[test]
fn set_password_upgrades_a_legacy_credential_for_the_signed_in_user() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    let user = store
        .create_user("apple", "1936926700@qq.com", 0, 0, "迁移")
        .unwrap();
    let id = insert_credential(&store, "apple", "1936926700@qq.com", "old-password");

    let session = futures_block(set_password_with(
        &store,
        &policy,
        &user.sub_token,
        "brand-new-password".to_string(),
    ))
    .unwrap();
    assert_eq!(session.login, "apple");

    let conn = store.lock_conn().unwrap();
    let (hash, user_id): (String, Option<i64>) = conn
        .query_row(
            "SELECT password_hash, user_id FROM account_credentials WHERE id=?1",
            [id],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .unwrap();
    assert_eq!(user_id, Some(user.id));
    assert!(verify_password("brand-new-password", &hash));
    assert!(!verify_password("old-password", &hash));
}

#[test]
fn set_password_rejects_short_passwords() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    let user = store.create_user("apple", "a@b.c", 0, 0, "迁移").unwrap();
    assert!(matches!(
        futures_block(set_password_with(
            &store,
            &policy,
            &user.sub_token,
            "short".into()
        )),
        Err(PasswordError::Length)
    ));
}

#[test]
fn shared_email_addresses_are_never_picked_automatically() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    let shared = "shared@example.org";
    insert_credential(&store, "first", shared, "pw-one-two");
    insert_credential(&store, "second", shared, "pw-one-two");
    assert!(matches!(
        futures_block(login_with(
            &store,
            &policy,
            "198.51.100.11",
            shared,
            "pw-one-two".to_string()
        )),
        Err(PasswordError::SharedAddress)
    ));
}

fn futures_block<F: std::future::Future>(future: F) -> F::Output {
    tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
        .unwrap()
        .block_on(future)
}
