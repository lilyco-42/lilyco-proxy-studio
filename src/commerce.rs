use crate::store::{Store, StoreError, UserRecord, BYTES_PER_GB};
use chrono::Utc;
use rusqlite::{params, OptionalExtension};
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct GiftCardRecord {
    pub id: i64,
    pub code: String,
    pub traffic_gb: i64,
    pub duration_days: i64,
    pub plan_name: String,
    pub redeemed_by: Option<i64>,
    pub redeemed_at: Option<i64>,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct ReferralSummary {
    pub invite_code: String,
    pub invited_count: i64,
    pub total_commission_cny: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct TicketRecord {
    pub id: i64,
    pub user_id: i64,
    pub username: String,
    pub subject: String,
    pub message: String,
    pub reply: String,
    pub status: String,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct AuditLogRecord {
    pub id: i64,
    pub action: String,
    pub target: String,
    pub detail: String,
    pub created_at: i64,
}

impl Store {
    pub(crate) fn init_commerce_schema(&self) -> Result<(), StoreError> {
        let conn = self.lock_conn()?;
        conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS gift_cards (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code TEXT NOT NULL UNIQUE,
                traffic_gb INTEGER NOT NULL,
                duration_days INTEGER NOT NULL,
                plan_name TEXT NOT NULL DEFAULT '礼品卡充值',
                redeemed_by INTEGER,
                redeemed_at INTEGER,
                created_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS referrals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                inviter_id INTEGER NOT NULL,
                invitee_id INTEGER NOT NULL UNIQUE,
                invite_code TEXT NOT NULL,
                commission_cny REAL NOT NULL DEFAULT 0.0,
                created_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS tickets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                username TEXT NOT NULL,
                subject TEXT NOT NULL,
                message TEXT NOT NULL,
                reply TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'open',
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                action TEXT NOT NULL,
                target TEXT NOT NULL,
                detail TEXT NOT NULL DEFAULT '',
                created_at INTEGER NOT NULL
            );",
        )?;
        Ok(())
    }

    pub fn record_audit(&self, action: &str, target: &str, detail: &str) {
        if let Ok(conn) = self.lock_conn() {
            let now = Utc::now().timestamp();
            let _ = conn.execute(
                "INSERT INTO audit_logs (action, target, detail, created_at) VALUES (?1, ?2, ?3, ?4)",
                params![action, target, detail, now],
            );
        }
    }

    pub fn list_audit_logs(&self) -> Result<Vec<AuditLogRecord>, StoreError> {
        let conn = self.lock_conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, action, target, detail, created_at FROM audit_logs ORDER BY id DESC LIMIT 60",
        )?;
        let rows = stmt
            .query_map([], |r| {
                Ok(AuditLogRecord {
                    id: r.get(0)?,
                    action: r.get(1)?,
                    target: r.get(2)?,
                    detail: r.get(3)?,
                    created_at: r.get(4)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    /// 批量生成卡密 / 礼品卡（对标 Xboard GiftCard，方便配合发卡网/微信收款秒级变现）。
    pub fn batch_generate_gift_cards(
        &self,
        count: i64,
        traffic_gb: i64,
        duration_days: i64,
        plan_name: &str,
    ) -> Result<Vec<GiftCardRecord>, StoreError> {
        if !(1..=100).contains(&count) {
            return Err(StoreError::Validation("count must be 1..=100".into()));
        }
        if !(1..=100_000).contains(&traffic_gb) || !(1..=3650).contains(&duration_days) {
            return Err(StoreError::Validation(
                "traffic_gb or duration_days out of range".into(),
            ));
        }
        let now = Utc::now().timestamp();
        let label = if plan_name.trim().is_empty() {
            "卡密充值"
        } else {
            plan_name.trim()
        };
        let mut conn = self.lock_conn()?;
        let tx = conn.transaction()?;
        let mut created = Vec::with_capacity(count as usize);
        for _ in 0..count {
            let raw = Uuid::new_v4().simple().to_string().to_uppercase();
            let code = format!("LILY-{}-{}", &raw[0..4], &raw[4..8]);
            tx.execute(
                "INSERT INTO gift_cards (code, traffic_gb, duration_days, plan_name, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5)",
                params![code, traffic_gb, duration_days, label, now],
            )?;
            let id = tx.last_insert_rowid();
            created.push(GiftCardRecord {
                id,
                code,
                traffic_gb,
                duration_days,
                plan_name: label.to_string(),
                redeemed_by: None,
                redeemed_at: None,
                created_at: now,
            });
        }
        tx.commit()?;
        drop(conn);
        self.record_audit(
            "gift_card.generate",
            label,
            &format!("count={count}, +{traffic_gb}GB / +{duration_days}d"),
        );
        Ok(created)
    }

    pub fn list_gift_cards(&self) -> Result<Vec<GiftCardRecord>, StoreError> {
        let conn = self.lock_conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, code, traffic_gb, duration_days, plan_name, redeemed_by, redeemed_at, created_at
             FROM gift_cards ORDER BY id DESC LIMIT 100",
        )?;
        let rows = stmt
            .query_map([], |r| {
                Ok(GiftCardRecord {
                    id: r.get(0)?,
                    code: r.get(1)?,
                    traffic_gb: r.get(2)?,
                    duration_days: r.get(3)?,
                    plan_name: r.get(4)?,
                    redeemed_by: r.get(5)?,
                    redeemed_at: r.get(6)?,
                    created_at: r.get(7)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    /// 原子核销卡密（严格幂等：每张卡密仅可兑换一次，重复兑换返回 `409 Conflict`）。
    pub fn redeem_gift_card(
        &self,
        sub_token: &str,
        raw_code: &str,
    ) -> Result<(GiftCardRecord, UserRecord), StoreError> {
        let code = raw_code.trim().to_ascii_uppercase();
        if code.is_empty() {
            return Err(StoreError::Validation("gift card code is required".into()));
        }
        let user = self
            .find_user_by_token(sub_token)?
            .ok_or(StoreError::NotFound("user"))?;

        let mut conn = self.lock_conn()?;
        let tx = conn.transaction()?;

        let card: GiftCardRecord = tx
            .query_row(
                "SELECT id, code, traffic_gb, duration_days, plan_name, redeemed_by, redeemed_at, created_at
                 FROM gift_cards WHERE code = ?1",
                params![code],
                |r| {
                    Ok(GiftCardRecord {
                        id: r.get(0)?,
                        code: r.get(1)?,
                        traffic_gb: r.get(2)?,
                        duration_days: r.get(3)?,
                        plan_name: r.get(4)?,
                        redeemed_by: r.get(5)?,
                        redeemed_at: r.get(6)?,
                        created_at: r.get(7)?,
                    })
                },
            )
            .optional()?
            .ok_or(StoreError::NotFound("gift_card"))?;

        let now = Utc::now().timestamp();
        let changed = tx.execute(
            "UPDATE gift_cards SET redeemed_by = ?1, redeemed_at = ?2 WHERE id = ?3 AND redeemed_by IS NULL",
            params![user.id, now, card.id],
        )?;
        if changed == 0 {
            return Err(StoreError::Conflict(format!(
                "gift card `{code}` has already been redeemed"
            )));
        }

        let added_bytes = card.traffic_gb.max(0).saturating_mul(BYTES_PER_GB);
        let next_total = user.total_bytes.saturating_add(added_bytes);
        let next_expire = user.expire_at.max(now) + card.duration_days * 86_400;

        tx.execute(
            "UPDATE users SET plan_name = ?1, total_bytes = ?2, expire_at = ?3, enabled = (id NOT IN (SELECT user_id FROM account_holds)) WHERE id = ?4",
            params![card.plan_name, next_total, next_expire, user.id],
        )?;
        tx.commit()?;
        drop(conn);

        let mut redeemed = card;
        redeemed.redeemed_by = Some(user.id);
        redeemed.redeemed_at = Some(now);
        let updated_user = self
            .find_user_by_id(user.id)?
            .ok_or(StoreError::NotFound("user"))?;
        Ok((redeemed, updated_user))
    }

    /// 用户自助注册（对标 Xboard Passport + 邀请裂变：赠送 2GB / 3天体验额度，若填有效邀请码额外奖励邀请人 +10GB）。
    pub fn register_subscriber(
        &self,
        username: &str,
        email: &str,
        invite_code: Option<&str>,
    ) -> Result<UserRecord, StoreError> {
        let user = self.create_user(username, email, 0, 0, "未开通")?;

        if let Some(raw_inv) = invite_code.map(str::trim).filter(|s| !s.is_empty()) {
            let inviter_id: Option<i64> =
                if let Some(rest) = raw_inv.to_ascii_uppercase().strip_prefix("INV-") {
                    rest.parse::<i64>().ok()
                } else {
                    let conn = self.lock_conn()?;
                    conn.query_row(
                        "SELECT id FROM users WHERE username = ?1",
                        params![raw_inv],
                        |r| r.get(0),
                    )
                    .optional()?
                };

            if let Some(inv_id) = inviter_id.filter(|id| *id != user.id) {
                if self.find_user_by_id(inv_id)?.is_some() {
                    let now = Utc::now().timestamp();
                    let conn = self.lock_conn()?;
                    let _ = conn.execute(
                        "INSERT OR IGNORE INTO referrals (inviter_id, invitee_id, invite_code, commission_cny, created_at)
                         VALUES (?1, ?2, ?3, 2.0, ?4)",
                        params![inv_id, user.id, format!("INV-{inv_id}"), now],
                    );
                    let _ = conn.execute(
                        "UPDATE users SET total_bytes = total_bytes + ?1 WHERE id = ?2",
                        params![10 * BYTES_PER_GB, inv_id],
                    );
                }
            }
        }

        Ok(user)
    }

    pub fn get_referral_summary(&self, user_id: i64) -> Result<ReferralSummary, StoreError> {
        let conn = self.lock_conn()?;
        let (invited_count, total_commission_cny): (i64, f64) = conn.query_row(
            "SELECT COUNT(*), COALESCE(SUM(commission_cny), 0.0) FROM referrals WHERE inviter_id = ?1",
            params![user_id],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )?;
        Ok(ReferralSummary {
            invite_code: format!("INV-{user_id}"),
            invited_count,
            total_commission_cny,
        })
    }

    /// 站内工单：用户提交、查询与管理员回复（对标 Xboard Ticket）。
    pub fn create_ticket(
        &self,
        sub_token: &str,
        subject: &str,
        message: &str,
    ) -> Result<TicketRecord, StoreError> {
        let subj = subject.trim();
        let msg = message.trim();
        if subj.is_empty() || msg.is_empty() {
            return Err(StoreError::Validation(
                "ticket subject and message are required".into(),
            ));
        }
        let user = self
            .find_user_by_token(sub_token)?
            .ok_or(StoreError::NotFound("user"))?;
        let now = Utc::now().timestamp();
        let conn = self.lock_conn()?;
        conn.execute(
            "INSERT INTO tickets (user_id, username, subject, message, reply, status, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, '', 'open', ?5, ?5)",
            params![user.id, user.username, subj, msg, now],
        )?;
        let id = conn.last_insert_rowid();
        Ok(TicketRecord {
            id,
            user_id: user.id,
            username: user.username,
            subject: subj.to_string(),
            message: msg.to_string(),
            reply: String::new(),
            status: "open".to_string(),
            created_at: now,
            updated_at: now,
        })
    }

    pub fn list_user_tickets(&self, user_id: i64) -> Result<Vec<TicketRecord>, StoreError> {
        let conn = self.lock_conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, user_id, username, subject, message, reply, status, created_at, updated_at
             FROM tickets WHERE user_id = ?1 ORDER BY id DESC LIMIT 20",
        )?;
        let rows = stmt
            .query_map(params![user_id], map_ticket)?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn list_all_tickets(&self) -> Result<Vec<TicketRecord>, StoreError> {
        let conn = self.lock_conn()?;
        let mut stmt = conn.prepare(
            "SELECT id, user_id, username, subject, message, reply, status, created_at, updated_at
             FROM tickets ORDER BY id DESC LIMIT 50",
        )?;
        let rows = stmt
            .query_map([], map_ticket)?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn reply_ticket(
        &self,
        id: i64,
        reply: &str,
        status: &str,
    ) -> Result<TicketRecord, StoreError> {
        let clean_status = match status.trim() {
            "closed" | "open" => status.trim(),
            _ => "answered",
        };
        let now = Utc::now().timestamp();
        let conn = self.lock_conn()?;
        let affected = conn.execute(
            "UPDATE tickets SET reply = ?1, status = ?2, updated_at = ?3 WHERE id = ?4",
            params![reply.trim(), clean_status, now, id],
        )?;
        if affected == 0 {
            return Err(StoreError::NotFound("ticket"));
        }
        let rec = conn.query_row(
            "SELECT id, user_id, username, subject, message, reply, status, created_at, updated_at
             FROM tickets WHERE id = ?1",
            params![id],
            map_ticket,
        )?;
        drop(conn);
        self.record_audit("ticket.reply", &format!("#{id}"), clean_status);
        Ok(rec)
    }
}

fn map_ticket(r: &rusqlite::Row<'_>) -> rusqlite::Result<TicketRecord> {
    Ok(TicketRecord {
        id: r.get(0)?,
        user_id: r.get(1)?,
        username: r.get(2)?,
        subject: r.get(3)?,
        message: r.get(4)?,
        reply: r.get(5)?,
        status: r.get(6)?,
        created_at: r.get(7)?,
        updated_at: r.get(8)?,
    })
}
