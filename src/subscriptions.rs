use crate::store::{map_user_row, Store, StoreError, UserRecord};
use rusqlite::{params, OptionalExtension};
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;
use uuid::Uuid;

#[derive(Debug, Serialize, ToSchema)]
pub struct SubscriptionLine {
    id: i64,
    main: bool,
    plan: String,
    label: String,
    paused: bool,
    enabled: bool,
    used: i64,
    total: i64,
    expires: i64,
    path: String,
    order_suffix: Option<String>,
}

#[derive(Deserialize)]
pub struct ChangeLine {
    sub_token: String,
    id: i64,
    action: String,
    label: Option<String>,
}

impl Store {
    pub fn subscription_by_token(&self, token: &str) -> Result<Option<UserRecord>, StoreError> {
        let db = self.lock_conn()?;
        Ok(db.query_row("SELECT id,username,email,uuid,sub_token,plan_name,upload_bytes,download_bytes,total_bytes,expire_at,enabled,created_at FROM vpn_lines WHERE sub_token=?1", [token],map_user_row).optional()?)
    }

    pub fn subscription_lines(&self, owner: i64) -> Result<Vec<SubscriptionLine>, StoreError> {
        let db = self.lock_conn()?;
        let mut query=db.prepare("SELECT l.part_id,l.main,l.plan_name,l.label,l.paused,l.enabled,l.upload_bytes+l.download_bytes,l.total_bytes,l.expire_at,l.sub_token,substr(o.order_no,-6) FROM vpn_lines l LEFT JOIN orders o ON o.id=l.order_id WHERE l.id=?1 ORDER BY l.main DESC,l.part_id")?;
        let rows = query.query_map([owner], |r| {
            Ok(SubscriptionLine {
                id: r.get(0)?,
                main: r.get(1)?,
                plan: r.get(2)?,
                label: r.get(3)?,
                paused: r.get(4)?,
                enabled: r.get(5)?,
                used: r.get(6)?,
                total: r.get(7)?,
                expires: r.get(8)?,
                path: format!("/sub/{}", r.get::<_, String>(9)?),
                order_suffix: r.get(10)?,
            })
        })?;
        Ok(rows.collect::<Result<Vec<_>, _>>()?)
    }

    pub fn change_line(&self, req: ChangeLine) -> Result<(), StoreError> {
        let db = self.lock_conn()?;
        let (change, value, uuid) = match req.action.as_str() {
            "pause" => ("paused=1", String::new(), String::new()),
            "resume" => ("paused=0", String::new(), String::new()),
            "rename" => {
                let s = req.label.unwrap_or_default().trim().to_owned();
                if s.chars().count() > 32 || s.chars().any(char::is_control) {
                    return Err(StoreError::Validation("名称最长 32 字".into()));
                }
                ("label=?3", s, String::new())
            }
            "reset" => (
                "token=?3,node_uuid=?4",
                format!("part_{}", Uuid::new_v4().simple()),
                Uuid::new_v4().to_string(),
            ),
            _ => return Err(StoreError::Validation("不支持的操作".into())),
        };
        let query=format!("UPDATE vpn_parts SET {change} WHERE id=?1 AND owner=(SELECT id FROM users WHERE sub_token=?2) AND (?5!='reset' OR token IS NOT NULL)");
        let count = db.execute(
            &query,
            params![req.id, req.sub_token, value, uuid, req.action],
        )?;
        if count != 1 {
            return Err(StoreError::NotFound("subscription"));
        }
        Ok(())
    }
}
