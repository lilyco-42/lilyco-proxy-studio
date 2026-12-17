use super::*;
use std::{
    collections::{HashMap, HashSet},
    sync::{Arc, Mutex},
    time::Instant,
};
use tokio::task::JoinSet;

#[derive(Default)]
pub(crate) struct Cache(Mutex<Entries>);
#[derive(Default)]
struct Entries {
    rows: HashMap<i64, (Instant, Value)>,
    busy: HashSet<i64>,
}
fn ids(store: &Store) -> Result<Vec<i64>> {
    let db = store.lock_conn()?;
    let mut stmt = db.prepare("SELECT id FROM users ORDER BY id DESC")?;
    let rows = stmt
        .query_map([], |r| r.get(0))?
        .collect::<rusqlite::Result<_>>()?;
    Ok(rows)
}
pub(super) fn list_inner(st: &AppState) -> Result<Value> {
    let users = ids(&st.store)?;
    let mut rows = json!({});
    for id in &users {
        rows[id.to_string()] = json!({});
    }
    {
        let db = st.store.lock_conn()?;
        for (table, field, sql) in [
            (
                "orders",
                "orders",
                "SELECT DISTINCT user_id,plan_name FROM orders WHERE status='paid'",
            ),
            (
                "wallet_orders",
                "payments",
                "SELECT DISTINCT user_id,payment_method FROM wallet_orders WHERE status='paid'",
            ),
            (
                "ecosystem_orders",
                "redemptions",
                "SELECT DISTINCT user_id,sku FROM ecosystem_orders",
            ),
        ] {
            if !exists(&db, table)? {
                continue;
            }
            for row in rows.as_object_mut().unwrap().values_mut() {
                row[field] = json!([]);
            }
            let mut stmt = db.prepare(sql)?;
            let mut cursor = stmt.query([])?;
            while let Some(r) = cursor.next()? {
                if let Some(row) = rows.get_mut(r.get::<_, i64>(0)?.to_string()) {
                    row[field]
                        .as_array_mut()
                        .unwrap()
                        .push(json!({"kind":r.get::<_,String>(1)?,"status":"paid"}));
                }
            }
        }
    }
    refresh(st, &users);
    let cache = st.memberships.0.lock().unwrap();
    for id in users {
        if let Some((_, v)) = cache.rows.get(&id) {
            rows[id.to_string()]["apps"] = v.clone();
        }
    }
    Ok(json!({"rows":rows,"refreshing":cache.busy.len()}))
}
pub(super) async fn list(State(st): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(r) = check_admin_access(&headers, &st) {
        return *r;
    }
    reply(list_inner(&st))
}

pub(crate) fn warm(st: &AppState) {
    if tokio::runtime::Handle::try_current().is_ok() {
        if let Ok(users) = ids(&st.store) {
            refresh(st, &users);
        }
    }
}

fn project(a: Value) -> Value {
    let mut row = json!({"linked":a["linked"],"tier":a["tier"],"until":a["until"],"ban":a["ban"]});
    for field in ["music", "cutout"] {
        if let Some(v) = a.get(field) {
            row[field] = if v.is_object() {
                json!({"linked":v["linked"],"active":v["active"],"plan":v["plan"],"tier":v["tier"],"expiresAt":v["expiresAt"]})
            } else {
                Value::Null
            };
        }
    }
    row
}
fn refresh(st: &AppState, users: &[i64]) {
    let cache = Arc::clone(&st.memberships);
    let mut queue = Vec::new();
    {
        let mut c = cache.0.lock().unwrap();
        for &id in users {
            if c.rows
                .get(&id)
                .is_some_and(|(t, v)| t.elapsed().as_secs() < if v.is_null() { 60 } else { 300 })
            {
                continue;
            }
            if c.busy.insert(id) {
                queue.push(id);
            }
        }
    }
    if queue.is_empty() {
        return;
    }
    tokio::spawn(async move {
        let start = Instant::now();
        let count = queue.len();
        let mut tasks = JoinSet::new();
        let mut failed = 0;
        for id in queue {
            if tasks.len() >= 6 {
                tasks.join_next().await;
            }
            let cache = cache.clone();
            tasks.spawn(async move {
                let value = apps::info(id).await.map(project).unwrap_or(Value::Null);
                let mut c = cache.0.lock().unwrap();
                c.busy.remove(&id);
                c.rows.insert(id, (Instant::now(), value));
            });
        }
        while tasks.join_next().await.is_some() {}
        for (_, v) in cache.0.lock().unwrap().rows.values() {
            if v.is_null() {
                failed += 1;
            }
        }
        eprintln!(
            "membership refresh count={count} unavailable={failed} elapsed_ms={}",
            start.elapsed().as_millis()
        );
    });
}
