use super::*;

pub(crate) fn granted(store: &Store, subject: &str) -> Result<bool> {
    Ok(store.lock_conn()?.query_row(
        "SELECT EXISTS(SELECT 1 FROM studio_super_admins WHERE subject=?)",
        [subject],
        |r| r.get(0),
    )?)
}
pub(crate) fn regular(st: &AppState, id: i64) -> Result<()> {
    let row=st.store.lock_conn()?.query_row("SELECT subject,EXISTS(SELECT 1 FROM studio_super_admins a WHERE a.subject=i.subject) FROM resource_identities i WHERE user_id=?",[id],|r|Ok((r.get::<_,String>(0)?,r.get::<_,bool>(1)?))).optional()?;
    if row.is_some_and(|(s, g)| g || st.config.admin_subjects.contains(&s)) {
        return Err(StoreError::Conflict(
            "受保护的管理账号，请先处理管理权限".into(),
        ));
    }
    Ok(())
}
// Only called after check_admin_access. The deployment credential remains the recovery owner.
fn owner(st: &AppState, h: &HeaderMap) -> Result<Option<String>> {
    if !h.contains_key("x-lilyco-admin") {
        return Ok(Some("部署凭据".into()));
    }
    let s = crate::resource_account::admin_subject(st, h)
        .map_err(|_| StoreError::Conflict("请重新登录".into()))?;
    if !st.config.admin_subjects.contains(&s) {
        return Ok(None);
    }
    let id: i64 = st.store.lock_conn()?.query_row(
        "SELECT user_id FROM resource_identities WHERE subject=?",
        [s],
        |r| r.get(0),
    )?;
    Ok(Some(format!("账号 #{id}")))
}
fn directory(st: &AppState, h: &HeaderMap) -> Result<Value> {
    let actor = owner(st, h)?;
    let db = st.store.lock_conn()?;
    let mut stmt=db.prepare("SELECT i.user_id,i.subject,a.subject IS NOT NULL FROM resource_identities i LEFT JOIN studio_super_admins a USING(subject)")?;
    let mut rows = stmt.query([])?;
    let mut roles = json!({});
    while let Some(r) = rows.next()? {
        let role = if st.config.admin_subjects.contains(&r.get::<_, String>(1)?) {
            "owner"
        } else if r.get::<_, bool>(2)? {
            "super"
        } else {
            "user"
        };
        roles[r.get::<_, i64>(0)?.to_string()] = json!(role);
    }
    Ok(json!({"owner":actor.is_some(),"roles":roles}))
}
pub(super) async fn list(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(r) = check_admin_access(&headers, &st) {
        return *r;
    }
    reply(directory(&st, &headers))
}

#[derive(Deserialize)]
pub(super) struct Change {
    id: i64,
    grant: bool,
    reason: String,
}
fn update(st: &AppState, actor: &str, c: Change) -> Result<Value> {
    let reason = c.reason.trim();
    if !(2..=160).contains(&reason.chars().count()) || reason.chars().any(char::is_control) {
        return Err(StoreError::Validation("请填写 2 到 160 字的原因".into()));
    }
    let mut db = st.store.lock_conn()?;
    let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let (subject,enabled):(String,bool)=tx.query_row("SELECT i.subject,u.enabled FROM resource_identities i JOIN users u ON u.id=i.user_id WHERE i.user_id=?",[c.id],|r|Ok((r.get(0)?,r.get(1)?))).optional()?.ok_or(StoreError::NotFound("identity"))?;
    if st.config.admin_subjects.contains(&subject) || (c.grant && !enabled) {
        return Err(StoreError::Conflict(
            "不能更改所有者或授予停用账号权限".into(),
        ));
    }
    let changed = tx.execute(
        if c.grant {
            "INSERT INTO studio_super_admins(subject) VALUES(?) ON CONFLICT DO NOTHING"
        } else {
            "DELETE FROM studio_super_admins WHERE subject=?"
        },
        [subject],
    )?;
    if changed != 1 {
        return Err(StoreError::Conflict("角色已变化，请刷新".into()));
    }
    tx.execute("DELETE FROM resource_sessions WHERE user_id=?", [c.id])?;
    audit(
        &tx,
        c.id,
        if c.grant {
            "super.grant"
        } else {
            "super.revoke"
        },
        &format!("{actor} · {reason}"),
    )?;
    tx.commit()?;
    Ok(json!({"changed":true}))
}
pub(super) async fn change(
    State(st): State<AppState>,
    headers: HeaderMap,
    Json(c): Json<Change>,
) -> Response {
    if let Err(r) = check_admin_access(&headers, &st) {
        return *r;
    }
    match owner(&st, &headers) {
        Ok(Some(actor)) => reply(update(&st, &actor, c)),
        Ok(None) => axum::http::StatusCode::FORBIDDEN.into_response(),
        Err(e) => reply(Err(e)),
    }
}

#[cfg(test)]
#[test]
fn protected_and_audited() {
    let mut st = AppState::new(Store::open(":memory:").unwrap(), Default::default());
    let id = st
        .store
        .find_user_by_token("demo_token_2026")
        .unwrap()
        .unwrap()
        .id;
    st.store
        .lock_conn()
        .unwrap()
        .execute("INSERT INTO resource_identities VALUES(?,'sample')", [id])
        .unwrap();
    let change = |grant| Change {
        id,
        grant,
        reason: "测试授权".into(),
    };
    update(&st, "test", change(true)).unwrap();
    assert!(granted(&st.store, "sample").unwrap());
    assert!(regular(&st, id).is_err());
    assert!(update(&st, "test", change(true)).is_err());
    update(&st, "test", change(false)).unwrap();
    assert!(!granted(&st.store, "sample").unwrap());
    assert_eq!(
        st.store
            .lock_conn()
            .unwrap()
            .query_row(
                "SELECT count(*) FROM audit_logs WHERE action LIKE 'account.super.%'",
                [],
                |r| r.get::<_, i64>(0)
            )
            .unwrap(),
        2
    );
    std::sync::Arc::make_mut(&mut st.config)
        .admin_subjects
        .push("sample".into());
    assert!(update(&st, "test", change(false)).is_err());
}
