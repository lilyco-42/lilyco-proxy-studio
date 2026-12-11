use super::{ledger, normalize_email, AuthError, Policy};
use crate::store::Store;
use chrono::Utc;
use hmac::{Hmac, Mac};
use sha2::Sha256;
use uuid::Uuid;

const CODE: &str = "12345678";

fn policy() -> Policy {
    toml::from_str(include_str!("../../config/email-auth.toml")).unwrap()
}

fn signer(id: &str, code: &str) -> Hmac<Sha256> {
    let mut mac = Hmac::<Sha256>::new_from_slice(b"test-only-challenge-key-for-digest").unwrap();
    mac.update(id.as_bytes());
    mac.update(code.as_bytes());
    mac
}

fn reserve(
    store: &Store,
    email: &str,
    ip: &str,
    assisted: bool,
    policy: &Policy,
) -> Result<String, AuthError> {
    let id = Uuid::new_v4().simple().to_string();
    let digest = signer(&id, CODE).finalize().into_bytes();
    let pending = ledger::Pending {
        id: &id,
        email,
        digest: &digest,
        now: Utc::now().timestamp(),
        client_ip: ip,
        assisted,
    };
    ledger::reserve(store, pending, policy).map(|()| id)
}

fn issue(store: &Store, email: &str, policy: &Policy) -> String {
    match reserve(store, email, "198.51.100.7", false, policy) {
        Ok(id) => id,
        Err(_) => panic!("code should be issued"),
    }
}

#[test]
fn verifies_once_and_keeps_legacy_subscription() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    let email = normalize_email(" Legacy@Example.org ").unwrap();
    let existing = store
        .create_user("old_account", " Legacy@Example.org ", 18, 1, "旧套餐")
        .unwrap();
    let id = issue(&store, &email, &policy);
    let result = ledger::consume(&store, &id, signer(&id, CODE), &policy);
    assert!(matches!(result, Ok(token) if token == existing.sub_token));
    assert!(matches!(
        ledger::consume(&store, &id, signer(&id, CODE), &policy),
        Err(AuthError::Code)
    ));
    let updated = store.find_user_by_id(existing.id).unwrap().unwrap();
    assert_eq!(updated.total_bytes, existing.total_bytes);
}

#[test]
fn registers_only_after_proof_and_never_picks_a_shared_account() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    let email = "new.customer@example.org";
    let id = issue(&store, email, &policy);
    let token = match ledger::consume(&store, &id, signer(&id, CODE), &policy) {
        Ok(token) => token,
        Err(_) => panic!("verified email should register"),
    };
    let created = store.find_user_by_token(&token).unwrap().unwrap();
    assert_eq!(created.email, email);
    assert_eq!(created.total_bytes, 0);

    let shared = "shared@example.org";
    store
        .create_user("old_first", shared, 1, 1, "legacy")
        .unwrap();
    store
        .create_user("old_second", shared, 2, 1, "legacy")
        .unwrap();
    let id = issue(&store, shared, &policy);
    assert!(matches!(
        ledger::consume(&store, &id, signer(&id, CODE), &policy),
        Err(AuthError::SharedAddress)
    ));
    assert!(matches!(
        ledger::consume(&store, &id, signer(&id, CODE), &policy),
        Err(AuthError::Code)
    ));
}

#[test]
fn exhausted_code_cannot_be_used_even_if_later_supplied_correctly() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    let id = issue(&store, "attempts@example.org", &policy);
    for _ in 0..policy.max_attempts {
        assert!(matches!(
            ledger::consume(&store, &id, signer(&id, "00000000"), &policy),
            Err(AuthError::Code)
        ));
    }
    assert!(matches!(
        ledger::consume(&store, &id, signer(&id, CODE), &policy),
        Err(AuthError::Code)
    ));
}

#[test]
fn sends_without_turnstile_use_stricter_per_address_limits() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    let ip = "203.0.113.9";
    for n in 0..policy.assisted_ip_daily_limit {
        assert!(reserve(
            &store,
            &format!("fallback{n}@example.org"),
            ip,
            true,
            &policy
        )
        .is_ok());
    }
    assert!(matches!(
        reserve(&store, "fallback-next@example.org", ip, true, &policy),
        Err(AuthError::Limited)
    ));
    // A browser that completed Turnstile from the same address is still served.
    assert!(reserve(&store, "verified@example.org", ip, false, &policy).is_ok());
    // Another address keeps its own fallback allowance.
    assert!(reserve(&store, "other@example.org", "203.0.113.10", true, &policy).is_ok());
}

#[test]
fn one_address_cannot_exceed_the_hourly_send_limit() {
    let store = Store::open(":memory:").unwrap();
    let policy = policy();
    let ip = "2001:db8::1";
    for n in 0..policy.ip_hourly_limit {
        assert!(reserve(
            &store,
            &format!("hourly{n}@example.org"),
            ip,
            false,
            &policy
        )
        .is_ok());
    }
    assert!(matches!(
        reserve(&store, "hourly-next@example.org", ip, false, &policy),
        Err(AuthError::Limited)
    ));
}
