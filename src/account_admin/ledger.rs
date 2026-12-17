use super::*;

#[derive(Deserialize, Default)]
pub(super) struct Filter {
    tab: String,
    #[serde(default)]
    user: i64,
    #[serde(default)]
    before: i64,
    #[serde(default)]
    q: String,
    #[serde(default)]
    status: String,
}

pub(super) async fn list(
    State(st): State<AppState>,
    headers: HeaderMap,
    Query(f): Query<Filter>,
) -> Response {
    if let Err(r) = check_admin_access(&headers, &st) {
        return *r;
    }
    reply(read(&st.store, f))
}

fn read(store: &Store, f: Filter) -> Result<Value> {
    let invalid = || StoreError::Validation("查询条件无效".into());
    if f.user < 0 || f.before < 0 || f.q.len() > 256 {
        return Err(invalid());
    }
    let db = store.lock_conn()?;
    let (table,source)=match f.tab.as_str(){
        "points"=>("points_ledger","SELECT id,user_id,unixepoch(created_at) ts,reason kind,reference ref,delta, balance_after balance,NULL amount,CASE WHEN delta>0 THEN 'in' WHEN delta<0 THEN 'out' ELSE 'zero' END state FROM points_ledger"),
        "payments"=>("wallet_orders","SELECT id,user_id,unixepoch(coalesce(nullif(paid_at,''),created_at)) ts,payment_method kind,order_no ref,points_delta delta,NULL balance,amount_cny amount,status state FROM wallet_orders WHERE product='points_topup'"),
        "audit"=>("wallet_audit","SELECT a.id,CASE WHEN a.action='wallet.buy' THEN o.user_id ELSE w.user_id END user_id,unixepoch(a.created_at) ts,a.action kind,a.reference ref,NULL delta,NULL balance,NULL amount,'' state FROM wallet_audit a LEFT JOIN wallet_orders w ON w.order_no=a.reference LEFT JOIN orders o ON o.order_no=a.reference"),
        _=>return Err(invalid())
    };
    if !exists(&db, table)? {
        return Err(StoreError::Conflict("数据源未接入".into()));
    }
    let sql = format!(
        "SELECT id,user_id,ts,kind,ref,delta,balance,amount,state FROM ({source})
    WHERE id < ?1 AND (?2=0 OR user_id=?2) AND (?3='' OR state=?3)
    AND (?4='' OR instr(coalesce(ref,''),?4)>0 OR instr(kind,?4)>0) ORDER BY id DESC LIMIT 26"
    );
    let mut stmt = db.prepare(&sql)?;
    let rows=stmt.query_map(params![if f.before==0{i64::MAX}else{f.before},f.user,f.status,f.q.trim()],|r|{
        Ok(json!({"id":r.get::<_,i64>(0)?,"user":r.get::<_,Option<i64>>(1)?,"time":r.get::<_,Option<i64>>(2)?,"kind":r.get::<_,String>(3)?,"reference":r.get::<_,Option<String>>(4)?,"delta":r.get::<_,Option<i64>>(5)?,"balance":r.get::<_,Option<i64>>(6)?,"amount":r.get::<_,Option<f64>>(7)?,"status":r.get::<_,String>(8)?}))
    })?.collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(json!({"more":rows.len()>25,"items":&rows[..rows.len().min(25)]}))
}

#[test]
fn reads_wallet_history() {
    let store = Store::open(":memory:").unwrap();
    store.lock_conn().unwrap().execute_batch("CREATE TABLE wallet_orders(user_id INTEGER,id INTEGER,order_no TEXT,product TEXT,paid_at TEXT,created_at TEXT,points_delta INTEGER,amount_cny REAL,status TEXT,payment_method TEXT);
 CREATE TABLE wallet_audit(id INTEGER,action TEXT,reference TEXT,created_at TEXT);
 CREATE TABLE points_ledger(id INTEGER,user_id INTEGER,created_at TEXT,reason TEXT,reference TEXT,delta INTEGER,balance_after INTEGER);
 INSERT INTO wallet_orders VALUES(1,1,'test','points_topup',NULL,datetime('now'),200,20,'paid','wechat');
 INSERT INTO wallet_audit VALUES(1,'payment.wechat','test',datetime('now'));
 WITH RECURSIVE cnt(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM cnt WHERE i<26) INSERT INTO points_ledger SELECT i,1,datetime('now'),'credit','test',1,i FROM cnt;").unwrap();
    for tab in ["payments", "audit", "points"] {
        let data = read(
            &store,
            Filter {
                tab: tab.into(),
                user: 1,
                q: "test".into(),
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!(data["items"][0]["user"], 1);
        assert_eq!(data["more"], tab == "points");
    }
    let data = read(
        &store,
        Filter {
            tab: "points".into(),
            before: 2,
            status: "in".into(),
            ..Default::default()
        },
    )
    .unwrap();
    assert_eq!(data["items"].as_array().unwrap().len(), 1);
}
