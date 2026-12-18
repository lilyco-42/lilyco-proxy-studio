use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use std::path::Path;
use std::sync::{Arc, Mutex};
use thiserror::Error;
use utoipa::ToSchema;
use uuid::Uuid;

pub const BYTES_PER_GB: i64 = 1_073_741_824;

#[derive(Debug, Error)]
pub enum StoreError {
    #[error("database error: {0}")]
    Db(#[from] rusqlite::Error),
    #[error("io error: {0}")]
    Io(#[from] std::io::Error),
    #[error("lock poisoned")]
    Lock,
    #[error("{0} not found")]
    NotFound(&'static str),
    #[error("validation error: {0}")]
    Validation(String),
    #[error("conflict: {0}")]
    Conflict(String),
}

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct PlanRecord {
    pub id: i64,
    pub code: String,
    pub name: String,
    pub tagline: String,
    pub price_cny: f64,
    pub traffic_gb: i64,
    pub duration_days: i64,
    pub speed_limit_mbps: i64,
    pub featured: bool,
    pub enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct UserRecord {
    pub id: i64,
    pub username: String,
    pub email: String,
    pub uuid: String,
    pub sub_token: String,
    pub plan_name: String,
    pub upload_bytes: i64,
    pub download_bytes: i64,
    pub total_bytes: i64,
    pub expire_at: i64,
    pub enabled: bool,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct NodeRecord {
    pub id: i64,
    pub name: String,
    pub region: String,
    pub protocol: String,
    pub host: String,
    pub port: i64,
    pub sni: String,
    pub latency_ms: i64,
    pub load_pct: i64,
    pub multiplier: f64,
    pub enabled: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub dialer_proxy: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub extra_json: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct LegacyUserImport {
    pub username: String,
    #[serde(default)]
    pub email: String,
    pub uuid: String,
    pub sub_token: String,
    #[serde(default = "default_legacy_plan")]
    pub plan_name: String,
    #[serde(default)]
    pub upload_bytes: i64,
    #[serde(default)]
    pub download_bytes: i64,
    pub total_bytes: i64,
    pub expire_at: i64,
    #[serde(default = "default_true_flag")]
    pub enabled: bool,
}

fn default_legacy_plan() -> String {
    "老站迁移套餐".to_string()
}

fn default_true_flag() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct OrderRecord {
    pub id: i64,
    pub order_no: String,
    pub user_id: i64,
    pub plan_code: String,
    pub plan_name: String,
    pub amount_cny: f64,
    pub traffic_gb: i64,
    pub duration_days: i64,
    pub status: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct CouponRecord {
    pub id: i64,
    pub code: String,
    pub discount_type: String,
    pub discount_value: f64,
    pub max_uses: i64,
    pub used_count: i64,
    pub enabled: bool,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct AnnouncementRecord {
    pub id: i64,
    pub title: String,
    pub body: String,
    pub level: String,
    pub pinned: bool,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct AdminOverview {
    pub total_users: i64,
    pub active_users: i64,
    pub active_nodes: i64,
    pub total_orders: i64,
    pub total_revenue_cny: f64,
    pub total_used_bytes: i64,
}

#[derive(Clone)]
pub struct Store {
    conn: Arc<Mutex<Connection>>,
}

#[derive(Debug, Clone, Default)]
pub struct PlanPatch {
    pub name: Option<String>,
    pub tagline: Option<String>,
    pub price_cny: Option<f64>,
    pub traffic_gb: Option<i64>,
    pub duration_days: Option<i64>,
    pub speed_limit_mbps: Option<i64>,
    pub featured: Option<bool>,
    pub enabled: Option<bool>,
}

impl Store {
    pub fn open(path: &str) -> Result<Self, StoreError> {
        if let Some(parent) = Path::new(path).parent() {
            if !parent.as_os_str().is_empty() {
                std::fs::create_dir_all(parent)?;
            }
        }
        let conn = Connection::open(path)?;
        conn.pragma_update(None, "journal_mode", "WAL")?;
        conn.pragma_update(None, "synchronous", "NORMAL")?;
        conn.pragma_update(None, "busy_timeout", 5000)?;
        conn.pragma_update(None, "temp_store", "MEMORY")?;
        conn.pragma_update(None, "cache_size", -8000)?;
        conn.pragma_update(None, "foreign_keys", "ON")?;
        let store = Self {
            conn: Arc::new(Mutex::new(conn)),
        };
        store.init_schema()?;
        store.init_commerce_schema()?;
        store
            .lock_conn()?
            .execute_batch(include_str!("subscriptions.sql"))?;
        store.seed_defaults()?;
        Ok(store)
    }

    pub(crate) fn lock_conn(&self) -> Result<std::sync::MutexGuard<'_, Connection>, StoreError> {
        self.conn.lock().map_err(|_| StoreError::Lock)
    }

    fn init_schema(&self) -> Result<(), StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS plans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL,
                tagline TEXT NOT NULL,
                price_cny REAL NOT NULL,
                traffic_gb INTEGER NOT NULL,
                duration_days INTEGER NOT NULL,
                speed_limit_mbps INTEGER NOT NULL DEFAULT 0,
                featured INTEGER NOT NULL DEFAULT 0,
                enabled INTEGER NOT NULL DEFAULT 1
            );
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                email TEXT NOT NULL DEFAULT '',
                uuid TEXT NOT NULL UNIQUE,
                sub_token TEXT NOT NULL UNIQUE,
                plan_name TEXT NOT NULL DEFAULT '未开通',
                upload_bytes INTEGER NOT NULL DEFAULT 0,
                download_bytes INTEGER NOT NULL DEFAULT 0,
                total_bytes INTEGER NOT NULL DEFAULT 0,
                expire_at INTEGER NOT NULL DEFAULT 0,
                enabled INTEGER NOT NULL DEFAULT 1,
                created_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS account_holds (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS resource_identities (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                subject TEXT NOT NULL UNIQUE
            );
            CREATE TABLE IF NOT EXISTS studio_super_admins (
                subject TEXT PRIMARY KEY NOT NULL REFERENCES resource_identities(subject) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS resource_sessions (
                token_hash BLOB PRIMARY KEY NOT NULL,
                user_id INTEGER NOT NULL REFERENCES resource_identities(user_id) ON DELETE CASCADE,
                expires_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS resource_sessions_expiry ON resource_sessions(expires_at);
            CREATE TABLE IF NOT EXISTS resource_codes (
                code_hash BLOB PRIMARY KEY NOT NULL,
                session_hash BLOB NOT NULL REFERENCES resource_sessions(token_hash) ON DELETE CASCADE,
                client_id TEXT NOT NULL,
                challenge TEXT NOT NULL,
                expires_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS resource_codes_expiry ON resource_codes(expires_at);
            CREATE INDEX IF NOT EXISTS resource_codes_session ON resource_codes(session_hash);
            CREATE TABLE IF NOT EXISTS email_challenges (
                id TEXT PRIMARY KEY,
                email TEXT NOT NULL,
                digest BLOB NOT NULL,
                issued_at INTEGER NOT NULL,
                expires_at INTEGER NOT NULL,
                attempts INTEGER NOT NULL DEFAULT 0,
                consumed INTEGER NOT NULL DEFAULT 0
            );
            CREATE INDEX IF NOT EXISTS email_challenges_issued ON email_challenges(issued_at);
            CREATE INDEX IF NOT EXISTS email_challenges_email ON email_challenges(email, issued_at);
            CREATE TABLE IF NOT EXISTS nodes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                region TEXT NOT NULL,
                protocol TEXT NOT NULL DEFAULT 'vless',
                host TEXT NOT NULL,
                port INTEGER NOT NULL,
                sni TEXT NOT NULL DEFAULT 'www.cloudflare.com',
                latency_ms INTEGER NOT NULL DEFAULT 42,
                load_pct INTEGER NOT NULL DEFAULT 18,
                multiplier REAL NOT NULL DEFAULT 1.0,
                enabled INTEGER NOT NULL DEFAULT 1,
                dialer_proxy TEXT,
                extra_json TEXT
            );
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_no TEXT NOT NULL UNIQUE,
                user_id INTEGER NOT NULL,
                plan_code TEXT NOT NULL,
                plan_name TEXT NOT NULL,
                amount_cny REAL NOT NULL,
                traffic_gb INTEGER NOT NULL,
                duration_days INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'paid',
                created_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS coupons (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code TEXT NOT NULL UNIQUE,
                discount_type TEXT NOT NULL DEFAULT 'percent',
                discount_value REAL NOT NULL,
                max_uses INTEGER NOT NULL DEFAULT 100,
                used_count INTEGER NOT NULL DEFAULT 0,
                enabled INTEGER NOT NULL DEFAULT 1,
                created_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS announcements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                body TEXT NOT NULL,
                level TEXT NOT NULL DEFAULT 'info',
                pinned INTEGER NOT NULL DEFAULT 1,
                created_at INTEGER NOT NULL
            );",
        )?;
        // 兼容已有 SQLite 库：自动补充 dialer_proxy 与 extra_json 列（链式跳板 / Reality / VMess WS）
        let node_cols: Vec<String> = {
            let mut stmt = conn.prepare("PRAGMA table_info(nodes)")?;
            let cols = stmt
                .query_map([], |r| r.get::<_, String>(1))?
                .collect::<Result<Vec<_>, _>>()?;
            cols
        };
        if !node_cols.iter().any(|c| c == "dialer_proxy") {
            conn.execute("ALTER TABLE nodes ADD COLUMN dialer_proxy TEXT", [])?;
        }
        if !node_cols.iter().any(|c| c == "extra_json") {
            conn.execute("ALTER TABLE nodes ADD COLUMN extra_json TEXT", [])?;
        }
        let challenge_cols: Vec<String> = {
            let mut stmt = conn.prepare("PRAGMA table_info(email_challenges)")?;
            let cols = stmt
                .query_map([], |r| r.get::<_, String>(1))?
                .collect::<Result<Vec<_>, _>>()?;
            cols
        };
        if !challenge_cols.iter().any(|c| c == "client_ip") {
            conn.execute(
                "ALTER TABLE email_challenges ADD COLUMN client_ip TEXT NOT NULL DEFAULT ''",
                [],
            )?;
        }
        if !challenge_cols.iter().any(|c| c == "assisted") {
            conn.execute(
                "ALTER TABLE email_challenges ADD COLUMN assisted INTEGER NOT NULL DEFAULT 0",
                [],
            )?;
        }
        conn.execute_batch(
            "CREATE INDEX IF NOT EXISTS email_challenges_ip ON email_challenges(client_ip, issued_at);
            CREATE TABLE IF NOT EXISTS account_credentials (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                email TEXT NOT NULL DEFAULT '',
                password_hash TEXT NOT NULL,
                user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
                source TEXT NOT NULL DEFAULT 'local',
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS account_credentials_email ON account_credentials(email);
            CREATE TABLE IF NOT EXISTS auth_failures (
                bucket TEXT NOT NULL,
                at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS auth_failures_bucket ON auth_failures(bucket, at);",
        )?;
        Ok(())
    }

    fn seed_defaults(&self) -> Result<(), StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let plan_count: i64 = conn.query_row("SELECT COUNT(*) FROM plans", [], |r| r.get(0))?;
        // Retail catalog is the Go / Plus / Pro ladder, anchored at ¥30 / 220 GB.
        // Higher tiers get a volume discount (¥0.136 -> ¥0.091 per GB) so an
        // upgrade is always cheaper per gigabyte than stacking Go purchases.
        for (code, name, tagline, price, gb, days, speed, featured) in [
            (
                "go_30d",
                "Go",
                "入门首选 · 日常查资料、AI 对话与轻量流媒体",
                30.0,
                220,
                30,
                300,
                0,
            ),
            (
                "plus_30d",
                "Plus",
                "主力推荐 · AI 编程 + 4K 流媒体 + 全节点秒级同步",
                100.0,
                800,
                30,
                0,
                1,
            ),
            (
                "pro_200_30d",
                "Pro",
                "重度开发 · 多设备并发与大流量下载",
                200.0,
                1800,
                30,
                0,
                0,
            ),
            (
                "pro_500_30d",
                "Pro",
                "团队与工作室 · 长期高负载不限速通道",
                500.0,
                5000,
                30,
                0,
                0,
            ),
            (
                "pro_1000_30d",
                "Pro",
                "旗舰满配 · 最大流量与优先线路",
                1000.0,
                11000,
                30,
                0,
                0,
            ),
        ] {
            // `INSERT OR IGNORE` keeps an admin-edited price intact on restart
            // while still adding tiers that a fresh or older database lacks.
            conn.execute(
                "INSERT OR IGNORE INTO plans (code, name, tagline, price_cny, traffic_gb, duration_days, speed_limit_mbps, featured, enabled)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 1)",
                params![code, name, tagline, price, gb, days, speed, featured],
            )?;
        }
        if plan_count > 0 {
            // Retire the pre-Go/Plus/Pro catalog from the shop. Rows stay so
            // `orders.plan_code` history keeps resolving; existing subscribers
            // are unaffected because plan_name/total_bytes/expire_at are
            // snapshotted on their user row.
            conn.execute(
                "UPDATE plans SET enabled=0 WHERE code IN
                 ('starter_40g','pro_100g','game_pro_30d','ultra_220g','game_season_90d','evergreen_120g')",
                [],
            )?;
        }

        let node_count: i64 = conn.query_row("SELECT COUNT(*) FROM nodes", [], |r| r.get(0))?;
        if node_count == 0 {
            conn.execute(
                "INSERT INTO nodes (name, region, protocol, host, port, sni, latency_ms, load_pct, multiplier, enabled)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 1)",
                params!["🇭🇰 香港 BGP 01", "HK", "vless", "hk01.example.com", 443, "www.cloudflare.com", 34, 22, 1.0],
            )?;
            conn.execute(
                "INSERT INTO nodes (name, region, protocol, host, port, sni, latency_ms, load_pct, multiplier, enabled)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 1)",
                params!["🇸🇬 新加坡 IEPL 01", "SG", "hysteria2", "sg01.example.com", 8443, "www.bing.com", 56, 15, 1.0],
            )?;
            conn.execute(
                "INSERT INTO nodes (name, region, protocol, host, port, sni, latency_ms, load_pct, multiplier, enabled)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 1)",
                params!["🇺🇸 洛杉矶优化 01", "US", "vless", "107.174.95.132", 443, "www.apple.com", 148, 8, 0.5],
            )?;
        }

        let user_count: i64 = conn.query_row("SELECT COUNT(*) FROM users", [], |r| r.get(0))?;
        let now = Utc::now().timestamp();
        if user_count == 0 {
            let expire = now + 30 * 86_400;
            conn.execute(
                "INSERT INTO users (username, email, uuid, sub_token, plan_name, upload_bytes, download_bytes, total_bytes, expire_at, enabled, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 1, ?10)",
                params![
                    "demo",
                    "demo@lilyco.dev",
                    Uuid::new_v4().to_string(),
                    "demo_token_2026",
                    "标准极速版",
                    2 * BYTES_PER_GB,
                    14 * BYTES_PER_GB,
                    100 * BYTES_PER_GB,
                    expire,
                    now
                ],
            )?;
        }

        let coupon_count: i64 = conn.query_row("SELECT COUNT(*) FROM coupons", [], |r| r.get(0))?;
        if coupon_count == 0 {
            conn.execute(
                "INSERT INTO coupons (code, discount_type, discount_value, max_uses, used_count, enabled, created_at)
                 VALUES (?1, 'percent', 20.0, 100, 0, 1, ?2)",
                params!["WELCOME20", now],
            )?;
        }

        let ann_count: i64 =
            conn.query_row("SELECT COUNT(*) FROM announcements", [], |r| r.get(0))?;
        if ann_count == 0 {
            conn.execute(
                "INSERT INTO announcements (title, body, level, pinned, created_at)
                 VALUES (?1, ?2, 'promo', 1, ?3)",
                params![
                    "全客户端智能订阅与优惠活动上线",
                    "支持 Clash Verge / sing-box / Shadowrocket 自动识别与字节级精准计费，下单输入优惠码 WELCOME20 享 8 折！",
                    now
                ],
            )?;
        }
        Ok(())
    }

    pub fn list_plans(&self, only_enabled: bool) -> Result<Vec<PlanRecord>, StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let sql = if only_enabled {
            "SELECT id, code, name, tagline, price_cny, traffic_gb, duration_days, speed_limit_mbps, featured, enabled FROM plans WHERE enabled = 1 ORDER BY price_cny ASC"
        } else {
            "SELECT id, code, name, tagline, price_cny, traffic_gb, duration_days, speed_limit_mbps, featured, enabled FROM plans ORDER BY price_cny ASC"
        };
        let mut stmt = conn.prepare(sql)?;
        let rows = stmt
            .query_map([], |r| {
                Ok(PlanRecord {
                    id: r.get(0)?,
                    code: r.get(1)?,
                    name: r.get(2)?,
                    tagline: r.get(3)?,
                    price_cny: r.get(4)?,
                    traffic_gb: r.get(5)?,
                    duration_days: r.get(6)?,
                    speed_limit_mbps: r.get(7)?,
                    featured: r.get::<_, i64>(8)? != 0,
                    enabled: r.get::<_, i64>(9)? != 0,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn list_nodes(&self, only_enabled: bool) -> Result<Vec<NodeRecord>, StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let sql = if only_enabled {
            "SELECT id, name, region, protocol, host, port, sni, latency_ms, load_pct, multiplier, enabled, dialer_proxy, extra_json FROM nodes WHERE enabled = 1 ORDER BY id ASC"
        } else {
            "SELECT id, name, region, protocol, host, port, sni, latency_ms, load_pct, multiplier, enabled, dialer_proxy, extra_json FROM nodes ORDER BY id ASC"
        };
        let mut stmt = conn.prepare(sql)?;
        let rows = stmt
            .query_map([], |r| {
                let dp: Option<String> = r.get(11)?;
                let ej: Option<String> = r.get(12)?;
                Ok(NodeRecord {
                    id: r.get(0)?,
                    name: r.get(1)?,
                    region: r.get(2)?,
                    protocol: r.get(3)?,
                    host: r.get(4)?,
                    port: r.get(5)?,
                    sni: r.get(6)?,
                    latency_ms: r.get(7)?,
                    load_pct: r.get(8)?,
                    multiplier: r.get(9)?,
                    enabled: r.get::<_, i64>(10)? != 0,
                    dialer_proxy: dp.filter(|s| !s.trim().is_empty()),
                    extra_json: ej.filter(|s| !s.trim().is_empty()),
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn list_users(&self) -> Result<Vec<UserRecord>, StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let mut stmt = conn.prepare(
            "SELECT id, username, email, uuid, sub_token, plan_name, upload_bytes, download_bytes, total_bytes, expire_at, enabled, created_at
             FROM users ORDER BY id DESC",
        )?;
        let rows = stmt
            .query_map([], map_user_row)?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn find_user_by_token(&self, token: &str) -> Result<Option<UserRecord>, StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let row = conn
            .query_row(
                "SELECT id, username, email, uuid, sub_token, plan_name, upload_bytes, download_bytes, total_bytes, expire_at, enabled, created_at
                 FROM users WHERE sub_token = ?1 AND id NOT IN (SELECT user_id FROM account_holds)",
                params![token],
                map_user_row,
            )
            .optional()?;
        Ok(row)
    }

    pub fn find_user_by_id(&self, id: i64) -> Result<Option<UserRecord>, StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let row = conn
            .query_row(
                "SELECT id, username, email, uuid, sub_token, plan_name, upload_bytes, download_bytes, total_bytes, expire_at, enabled, created_at
                 FROM users WHERE id = ?1",
                params![id],
                map_user_row,
            )
            .optional()?;
        Ok(row)
    }

    pub fn create_user(
        &self,
        username: &str,
        email: &str,
        traffic_gb: i64,
        duration_days: i64,
        plan_name: &str,
    ) -> Result<UserRecord, StoreError> {
        let clean_name = username.trim();
        if clean_name.is_empty() || clean_name.len() > 64 {
            return Err(StoreError::Validation(
                "username must be 1..=64 characters".into(),
            ));
        }
        if !clean_name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.'))
        {
            return Err(StoreError::Validation(
                "username must contain only ASCII letters, digits, '_', '-', '.'".into(),
            ));
        }
        if !(0..=100_000).contains(&traffic_gb) {
            return Err(StoreError::Validation(
                "traffic_gb must be between 0 and 100000".into(),
            ));
        }
        if !(-3650..=3650).contains(&duration_days) {
            return Err(StoreError::Validation("duration_days out of range".into()));
        }
        let now = Utc::now().timestamp();
        let expire_at = if duration_days != 0 {
            now + duration_days * 86_400
        } else {
            0
        };
        let total_bytes = traffic_gb.saturating_mul(BYTES_PER_GB);
        let uuid = Uuid::new_v4().to_string();
        let sub_token = format!("sub_{}", Uuid::new_v4().simple());

        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        conn.execute(
            "INSERT INTO users (username, email, uuid, sub_token, plan_name, upload_bytes, download_bytes, total_bytes, expire_at, enabled, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, 0, 0, ?6, ?7, 1, ?8)",
            params![clean_name, email.trim(), uuid, sub_token, plan_name, total_bytes, expire_at, now],
        )?;
        let id = conn.last_insert_rowid();
        drop(conn);
        self.find_user_by_id(id)?
            .ok_or(StoreError::NotFound("user"))
    }

    pub fn update_user(
        &self,
        id: i64,
        total_gb: Option<i64>,
        add_days: Option<i64>,
        enabled: Option<bool>,
        reset_traffic: bool,
        plan_name: Option<String>,
    ) -> Result<UserRecord, StoreError> {
        let existing = self
            .find_user_by_id(id)?
            .ok_or(StoreError::NotFound("user"))?;
        let now = Utc::now().timestamp();

        let next_total = total_gb
            .map(|gb| gb.max(0).saturating_mul(BYTES_PER_GB))
            .unwrap_or(existing.total_bytes);
        let next_expire = match add_days {
            Some(days) => {
                let base = existing.expire_at.max(now);
                base + days * 86_400
            }
            None => existing.expire_at,
        };
        if enabled == Some(true)
            && self.lock_conn()?.query_row(
                "SELECT EXISTS(SELECT 1 FROM account_holds WHERE user_id=?)",
                [id],
                |r| r.get::<_, bool>(0),
            )?
        {
            return Err(StoreError::Conflict("请在统一账号管理中恢复账号".into()));
        }
        let (next_up, next_down) = if reset_traffic {
            (0, 0)
        } else {
            (existing.upload_bytes, existing.download_bytes)
        };
        let next_plan = plan_name.unwrap_or(existing.plan_name);

        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        conn.execute(
            "UPDATE users
             SET total_bytes = ?1, expire_at = ?2, enabled = CASE WHEN id IN (SELECT user_id FROM account_holds) THEN 0 ELSE COALESCE(?3,enabled) END, upload_bytes = ?4, download_bytes = ?5, plan_name = ?6
             WHERE id = ?7",
            params![
                next_total,
                next_expire,
                enabled,
                next_up,
                next_down,
                next_plan,
                id
            ],
        )?;
        drop(conn);
        self.find_user_by_id(id)?
            .ok_or(StoreError::NotFound("user"))
    }

    pub fn reset_user_token(&self, id: i64) -> Result<UserRecord, StoreError> {
        let _ = self
            .find_user_by_id(id)?
            .ok_or(StoreError::NotFound("user"))?;
        let next_uuid = Uuid::new_v4().to_string();
        let next_token = format!("sub_{}", Uuid::new_v4().simple());
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        conn.execute(
            "UPDATE users SET uuid = ?1, sub_token = ?2 WHERE id = ?3",
            params![next_uuid, next_token, id],
        )?;
        drop(conn);
        self.find_user_by_id(id)?
            .ok_or(StoreError::NotFound("user"))
    }

    pub fn delete_user(&self, id: i64) -> Result<(), StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let affected = conn.execute("DELETE FROM users WHERE id = ?1", params![id])?;
        if affected == 0 {
            return Err(StoreError::NotFound("user"));
        }
        Ok(())
    }

    /// 精确字节级流量上报（支持节点倍率折算，兼容 `lain42-node-sync` / `s-ui` 定时上报）。
    pub fn report_traffic(
        &self,
        uuid_or_token: &str,
        upload_delta: i64,
        download_delta: i64,
        multiplier: f64,
    ) -> Result<UserRecord, StoreError> {
        let rate = if multiplier.is_finite() && multiplier >= 0.0 {
            multiplier
        } else {
            1.0
        };
        let billed_up = ((upload_delta.max(0) as f64) * rate).round() as i64;
        let billed_down = ((download_delta.max(0) as f64) * rate).round() as i64;

        let mut conn = self.lock_conn()?;
        let tx = conn.transaction_with_behavior(rusqlite::TransactionBehavior::Immediate)?;
        let part = tx.query_row(
            "SELECT id,part_id,sub_token,total_bytes-upload_bytes-download_bytes FROM vpn_lines WHERE uuid=?1 OR sub_token=?1",
            [uuid_or_token], traffic_target,
        ).optional()?.ok_or(StoreError::NotFound("user"))?;
        charge_line(&tx, &part, billed_up, billed_down)?;
        tx.commit()?;
        drop(conn);
        self.subscription_by_token(&part.2)?
            .ok_or(StoreError::NotFound("user"))
    }

    /// 导出当前所有有效（已启用、未到期、未超额）用户的 UUID，兼容 `lain42-node-sync` 节点同步协议。
    /// 查询用户所属套餐的限速档位（Mbps，0 表示不限速）。
    pub fn get_user_speed_limit_mbps(&self, user: &UserRecord) -> i64 {
        let Ok(conn) = self.conn.lock() else {
            return 0;
        };
        conn.query_row(
            "SELECT speed_limit_mbps FROM plans WHERE name = ?1 OR code = ?1 LIMIT 1",
            params![user.plan_name],
            |r| r.get::<_, i64>(0),
        )
        .unwrap_or(0)
        .max(0)
    }

    pub fn list_active_sync_users(
        &self,
        now_ts: i64,
    ) -> Result<Vec<(String, String, i64)>, StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let mut stmt = conn.prepare(
            "SELECT u.username, u.uuid, COALESCE(p.speed_limit_mbps, 0)
             FROM vpn_lines u
             LEFT JOIN plans p ON p.name = u.plan_name OR p.code = u.plan_name
             WHERE u.enabled = 1
               AND u.expire_at > ?1
               AND u.total_bytes > 0
               AND (u.upload_bytes + u.download_bytes) < u.total_bytes
             ORDER BY u.id ASC,u.main DESC,u.part_id",
        )?;
        let rows = stmt
            .query_map(params![now_ts], |r| {
                Ok((
                    r.get::<_, String>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, i64>(2)?.max(0),
                ))
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    /// 第一阶段下单：创建 `pending` 待支付订单（支持优惠码自动折算，绝不直接加额度）。
    pub fn create_pending_order(
        &self,
        sub_token: &str,
        plan_code: &str,
        coupon_code: Option<&str>,
    ) -> Result<OrderRecord, StoreError> {
        let user = self
            .find_user_by_token(sub_token)?
            .ok_or(StoreError::NotFound("user"))?;
        let mut conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let tx = conn.transaction()?;

        let plan: PlanRecord = tx
            .query_row(
                "SELECT id, code, name, tagline, price_cny, traffic_gb, duration_days, speed_limit_mbps, featured, enabled
                 FROM plans WHERE code = ?1 AND enabled = 1",
                params![plan_code],
                |r| {
                    Ok(PlanRecord {
                        id: r.get(0)?,
                        code: r.get(1)?,
                        name: r.get(2)?,
                        tagline: r.get(3)?,
                        price_cny: r.get(4)?,
                        traffic_gb: r.get(5)?,
                        duration_days: r.get(6)?,
                        speed_limit_mbps: r.get(7)?,
                        featured: r.get::<_, i64>(8)? != 0,
                        enabled: r.get::<_, i64>(9)? != 0,
                    })
                },
            )
            .optional()?
            .ok_or(StoreError::NotFound("plan"))?;

        let mut final_amount = plan.price_cny;
        if let Some(raw_code) = coupon_code.map(str::trim).filter(|s| !s.is_empty()) {
            let code_upper = raw_code.to_ascii_uppercase();
            let coupon: CouponRecord = tx
                .query_row(
                    "SELECT id, code, discount_type, discount_value, max_uses, used_count, enabled, created_at
                     FROM coupons WHERE code = ?1 AND enabled = 1",
                    params![code_upper],
                    |r| {
                        Ok(CouponRecord {
                            id: r.get(0)?,
                            code: r.get(1)?,
                            discount_type: r.get(2)?,
                            discount_value: r.get(3)?,
                            max_uses: r.get(4)?,
                            used_count: r.get(5)?,
                            enabled: r.get::<_, i64>(6)? != 0,
                            created_at: r.get(7)?,
                        })
                    },
                )
                .optional()?
                .ok_or_else(|| StoreError::Validation(format!("coupon `{code_upper}` not found")))?;

            if coupon.max_uses > 0 && coupon.used_count >= coupon.max_uses {
                return Err(StoreError::Conflict(format!(
                    "coupon `{code_upper}` usage limit reached"
                )));
            }
            let updated = tx.execute(
                "UPDATE coupons SET used_count = used_count + 1 WHERE id = ?1 AND (max_uses <= 0 OR used_count < max_uses)",
                params![coupon.id],
            )?;
            if updated == 0 {
                return Err(StoreError::Conflict(format!(
                    "coupon `{code_upper}` usage limit reached"
                )));
            }
            final_amount = match coupon.discount_type.as_str() {
                "fixed" => (plan.price_cny - coupon.discount_value).max(0.01),
                _ => {
                    let pct = coupon.discount_value.clamp(0.0, 99.0);
                    (plan.price_cny * (1.0 - pct / 100.0)).max(0.01)
                }
            };
            final_amount = (final_amount * 100.0).round() / 100.0;
        }

        let now = Utc::now().timestamp();
        let order_no = format!(
            "ORD-{}",
            Uuid::new_v4().simple().to_string()[..10].to_uppercase()
        );
        tx.execute(
            "INSERT INTO orders (order_no, user_id, plan_code, plan_name, amount_cny, traffic_gb, duration_days, status, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'pending', ?8)",
            params![
                order_no,
                user.id,
                plan.code,
                plan.name,
                final_amount,
                plan.traffic_gb,
                plan.duration_days,
                now
            ],
        )?;
        let order_id = tx.last_insert_rowid();
        tx.commit()?;

        Ok(OrderRecord {
            id: order_id,
            order_no,
            user_id: user.id,
            plan_code: plan.code,
            plan_name: plan.name,
            amount_cny: final_amount,
            traffic_gb: plan.traffic_gb,
            duration_days: plan.duration_days,
            status: "pending".into(),
            created_at: now,
        })
    }

    /// 第二阶段收款确认（仅管理员或已验签支付回调可调）：
    /// 事务内严格幂等（`WHERE status = 'pending'`），防重放双花。
    pub fn confirm_order(&self, order_no: &str) -> Result<(OrderRecord, UserRecord), StoreError> {
        let mut conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let tx = conn.transaction()?;

        let order: OrderRecord = tx
            .query_row(
                "SELECT id, order_no, user_id, plan_code, plan_name, amount_cny, traffic_gb, duration_days, status, created_at
                 FROM orders WHERE order_no = ?1",
                params![order_no],
                |r| {
                    Ok(OrderRecord {
                        id: r.get(0)?,
                        order_no: r.get(1)?,
                        user_id: r.get(2)?,
                        plan_code: r.get(3)?,
                        plan_name: r.get(4)?,
                        amount_cny: r.get(5)?,
                        traffic_gb: r.get(6)?,
                        duration_days: r.get(7)?,
                        status: r.get(8)?,
                        created_at: r.get(9)?,
                    })
                },
            )
            .optional()?
            .ok_or(StoreError::NotFound("order"))?;

        let changed = tx.execute(
            "UPDATE orders SET status = 'paid' WHERE order_no = ?1 AND status = 'pending'",
            params![order_no],
        )?;
        if changed == 0 {
            return Err(StoreError::Conflict(format!(
                "order {order_no} is already confirmed"
            )));
        }

        let user: UserRecord = tx
            .query_row(
                "SELECT id, username, email, uuid, sub_token, plan_name, upload_bytes, download_bytes, total_bytes, expire_at, enabled, created_at
                 FROM users WHERE id = ?1",
                params![order.user_id],
                map_user_row,
            )
            .optional()?
            .ok_or(StoreError::NotFound("user"))?;

        let now = Utc::now().timestamp();
        let added_bytes = order.traffic_gb.max(0).saturating_mul(BYTES_PER_GB);
        let next_total = user.total_bytes.saturating_add(added_bytes);
        let next_expire = user.expire_at.max(now) + order.duration_days * 86_400;

        tx.execute(
            "UPDATE users SET plan_name = ?1, total_bytes = ?2, expire_at = ?3, enabled = (id NOT IN (SELECT user_id FROM account_holds)) WHERE id = ?4",
            params![order.plan_name, next_total, next_expire, user.id],
        )?;
        tx.commit()?;
        drop(conn);

        let mut paid_order = order;
        paid_order.status = "paid".into();
        let updated_user = self
            .find_user_by_id(user.id)?
            .ok_or(StoreError::NotFound("user"))?;
        Ok((paid_order, updated_user))
    }

    pub fn list_recent_orders(&self) -> Result<Vec<OrderRecord>, StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let mut stmt = conn.prepare(
            "SELECT id, order_no, user_id, plan_code, plan_name, amount_cny, traffic_gb, duration_days, status, created_at
             FROM orders ORDER BY id DESC LIMIT 50",
        )?;
        let rows = stmt
            .query_map([], |r| {
                Ok(OrderRecord {
                    id: r.get(0)?,
                    order_no: r.get(1)?,
                    user_id: r.get(2)?,
                    plan_code: r.get(3)?,
                    plan_name: r.get(4)?,
                    amount_cny: r.get(5)?,
                    traffic_gb: r.get(6)?,
                    duration_days: r.get(7)?,
                    status: r.get(8)?,
                    created_at: r.get(9)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn list_user_orders(&self, user_id: i64) -> Result<Vec<OrderRecord>, StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let mut stmt = conn.prepare(
            "SELECT id, order_no, user_id, plan_code, plan_name, amount_cny, traffic_gb, duration_days, status, created_at
             FROM orders WHERE user_id = ?1 ORDER BY id DESC LIMIT 20",
        )?;
        let rows = stmt
            .query_map(params![user_id], |r| {
                Ok(OrderRecord {
                    id: r.get(0)?,
                    order_no: r.get(1)?,
                    user_id: r.get(2)?,
                    plan_code: r.get(3)?,
                    plan_name: r.get(4)?,
                    amount_cny: r.get(5)?,
                    traffic_gb: r.get(6)?,
                    duration_days: r.get(7)?,
                    status: r.get(8)?,
                    created_at: r.get(9)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn create_node(&self, node: &NodeRecord) -> Result<NodeRecord, StoreError> {
        let name = node.name.trim();
        let host = node.host.trim();
        if name.is_empty() || host.is_empty() {
            return Err(StoreError::Validation(
                "node name and host are required".into(),
            ));
        }
        if !(1..=65535).contains(&node.port) {
            return Err(StoreError::Validation(
                "node port must be in 1..=65535".into(),
            ));
        }
        if !node.multiplier.is_finite() || !(0.0..=10.0).contains(&node.multiplier) {
            return Err(StoreError::Validation(
                "node multiplier must be in 0.0..=10.0".into(),
            ));
        }
        let dialer_proxy = node
            .dialer_proxy
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string);
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        conn.execute(
            "INSERT INTO nodes (name, region, protocol, host, port, sni, latency_ms, load_pct, multiplier, enabled, dialer_proxy)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
            params![
                name,
                node.region.trim(),
                node.protocol.trim(),
                host,
                node.port,
                node.sni.trim(),
                node.latency_ms,
                node.load_pct,
                node.multiplier,
                if node.enabled { 1 } else { 0 },
                dialer_proxy
            ],
        )?;
        let id = conn.last_insert_rowid();
        let mut created = node.clone();
        created.id = id;
        created.dialer_proxy = dialer_proxy;
        Ok(created)
    }

    /// 幂等导入/更新节点（按 host + port + protocol 去重），用于 `proxy-extras.json` / `lain42-nodes.json` 一键迁移。
    pub fn upsert_node(&self, node: &NodeRecord) -> Result<(NodeRecord, bool), StoreError> {
        let name = node.name.trim();
        let host = node.host.trim();
        let proto = node.protocol.trim().to_ascii_lowercase();
        if name.is_empty() || host.is_empty() {
            return Err(StoreError::Validation(
                "node name and host are required".into(),
            ));
        }
        if !(1..=65535).contains(&node.port) {
            return Err(StoreError::Validation(
                "node port must be in 1..=65535".into(),
            ));
        }
        let multiplier = if node.multiplier.is_finite() && (0.0..=10.0).contains(&node.multiplier) {
            node.multiplier
        } else {
            1.0
        };
        let dialer_proxy = node
            .dialer_proxy
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string);
        let sni = if node.sni.trim().is_empty() {
            "www.cloudflare.com"
        } else {
            node.sni.trim()
        };
        let region = if node.region.trim().is_empty() {
            "GLOBAL"
        } else {
            node.region.trim()
        };

        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let existing_id: Option<i64> = conn
            .query_row(
                "SELECT id FROM nodes WHERE host = ?1 AND port = ?2 AND LOWER(protocol) = ?3 LIMIT 1",
                params![host, node.port, proto],
                |r| r.get(0),
            )
            .optional()?;

        if let Some(id) = existing_id {
            conn.execute(
                "UPDATE nodes SET name = ?1, region = ?2, sni = ?3, multiplier = ?4, enabled = ?5, dialer_proxy = ?6 WHERE id = ?7",
                params![
                    name,
                    region,
                    sni,
                    multiplier,
                    if node.enabled { 1 } else { 0 },
                    dialer_proxy,
                    id
                ],
            )?;
            let mut updated = node.clone();
            updated.id = id;
            updated.protocol = proto;
            updated.region = region.to_string();
            updated.sni = sni.to_string();
            updated.multiplier = multiplier;
            updated.dialer_proxy = dialer_proxy;
            Ok((updated, false))
        } else {
            conn.execute(
                "INSERT INTO nodes (name, region, protocol, host, port, sni, latency_ms, load_pct, multiplier, enabled, dialer_proxy)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
                params![
                    name,
                    region,
                    proto,
                    host,
                    node.port,
                    sni,
                    node.latency_ms.max(1),
                    node.load_pct.clamp(0, 100),
                    multiplier,
                    if node.enabled { 1 } else { 0 },
                    dialer_proxy
                ],
            )?;
            let id = conn.last_insert_rowid();
            let mut created = node.clone();
            created.id = id;
            created.protocol = proto;
            created.region = region.to_string();
            created.sni = sni.to_string();
            created.multiplier = multiplier;
            created.dialer_proxy = dialer_proxy;
            Ok((created, true))
        }
    }

    /// 幂等导入老站用户（严格保留原 `sub_token` 与 `uuid`，老用户订阅链接零感知无中断）。
    pub fn upsert_legacy_user(
        &self,
        input: &LegacyUserImport,
    ) -> Result<(UserRecord, bool), StoreError> {
        let username = input.username.trim();
        let uuid = input.uuid.trim();
        let sub_token = input.sub_token.trim();
        if username.is_empty() || uuid.is_empty() || sub_token.is_empty() {
            return Err(StoreError::Validation(
                "username, uuid, and sub_token are required for legacy import".into(),
            ));
        }
        let email = if input.email.trim().is_empty() {
            format!("{username}@lain42.local")
        } else {
            input.email.trim().to_string()
        };

        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        if let Some(existing) = conn
            .query_row(
                "SELECT id, username, email, uuid, sub_token, plan_name, upload_bytes, download_bytes, total_bytes, expire_at, enabled, created_at
                 FROM users WHERE sub_token = ?1 OR username = ?2 LIMIT 1",
                params![sub_token, username],
                map_user_row,
            )
            .optional()?
        {
            return Ok((existing, false));
        }

        let now = Utc::now().timestamp();
        conn.execute(
            "INSERT INTO users (username, email, uuid, sub_token, plan_name, upload_bytes, download_bytes, total_bytes, expire_at, enabled, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
            params![
                username,
                email,
                uuid,
                sub_token,
                input.plan_name.trim(),
                input.upload_bytes.max(0),
                input.download_bytes.max(0),
                input.total_bytes.max(0),
                input.expire_at.max(0),
                if input.enabled { 1 } else { 0 },
                now
            ],
        )?;
        let id = conn.last_insert_rowid();
        let created = conn.query_row(
            "SELECT id, username, email, uuid, sub_token, plan_name, upload_bytes, download_bytes, total_bytes, expire_at, enabled, created_at
             FROM users WHERE id = ?1",
            params![id],
            map_user_row,
        )?;
        Ok((created, true))
    }

    pub fn delete_node(&self, id: i64) -> Result<(), StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let affected = conn.execute("DELETE FROM nodes WHERE id = ?1", params![id])?;
        if affected == 0 {
            return Err(StoreError::NotFound("node"));
        }
        Ok(())
    }

    pub fn toggle_node(&self, id: i64, enabled: bool) -> Result<(), StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let affected = conn.execute(
            "UPDATE nodes SET enabled = ?1 WHERE id = ?2",
            params![if enabled { 1 } else { 0 }, id],
        )?;
        if affected == 0 {
            return Err(StoreError::NotFound("node"));
        }
        Ok(())
    }

    pub fn update_node_latency(&self, id: i64, latency_ms: i64) -> Result<(), StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        conn.execute(
            "UPDATE nodes SET latency_ms = ?1 WHERE id = ?2",
            params![latency_ms.max(0), id],
        )?;
        Ok(())
    }

    pub fn create_plan(&self, plan: &PlanRecord) -> Result<PlanRecord, StoreError> {
        let code = plan.code.trim();
        let name = plan.name.trim();
        if code.is_empty() || name.is_empty() {
            return Err(StoreError::Validation(
                "plan code and name are required".into(),
            ));
        }
        if !plan.price_cny.is_finite() || plan.price_cny < 0.0 || plan.price_cny > 100_000.0 {
            return Err(StoreError::Validation("invalid price_cny".into()));
        }
        if !(0..=100_000).contains(&plan.traffic_gb) || !(1..=3650).contains(&plan.duration_days) {
            return Err(StoreError::Validation(
                "invalid traffic_gb or duration_days".into(),
            ));
        }
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        conn.execute(
            "INSERT INTO plans (code, name, tagline, price_cny, traffic_gb, duration_days, speed_limit_mbps, featured, enabled)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![
                code,
                name,
                plan.tagline.trim(),
                plan.price_cny,
                plan.traffic_gb,
                plan.duration_days,
                plan.speed_limit_mbps.max(0),
                if plan.featured { 1 } else { 0 },
                if plan.enabled { 1 } else { 0 }
            ],
        )?;
        let id = conn.last_insert_rowid();
        let mut created = plan.clone();
        created.id = id;
        Ok(created)
    }

    pub fn update_plan(&self, id: i64, patch: PlanPatch) -> Result<PlanRecord, StoreError> {
        let plans = self.list_plans(false)?;
        let existing = plans
            .into_iter()
            .find(|p| p.id == id)
            .ok_or(StoreError::NotFound("plan"))?;

        let next_price = patch.price_cny.unwrap_or(existing.price_cny);
        let next_gb = patch.traffic_gb.unwrap_or(existing.traffic_gb);
        let next_days = patch.duration_days.unwrap_or(existing.duration_days);
        if !next_price.is_finite() || next_price < 0.0 || next_price > 100_000.0 {
            return Err(StoreError::Validation("invalid price_cny".into()));
        }
        if !(0..=100_000).contains(&next_gb) || !(1..=3650).contains(&next_days) {
            return Err(StoreError::Validation(
                "invalid traffic_gb or duration_days".into(),
            ));
        }

        let updated = PlanRecord {
            id,
            code: existing.code,
            name: patch.name.unwrap_or(existing.name).trim().to_string(),
            tagline: patch.tagline.unwrap_or(existing.tagline).trim().to_string(),
            price_cny: next_price,
            traffic_gb: next_gb,
            duration_days: next_days,
            speed_limit_mbps: patch
                .speed_limit_mbps
                .unwrap_or(existing.speed_limit_mbps)
                .max(0),
            featured: patch.featured.unwrap_or(existing.featured),
            enabled: patch.enabled.unwrap_or(existing.enabled),
        };
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        conn.execute(
            "UPDATE plans
             SET name = ?1, tagline = ?2, price_cny = ?3, traffic_gb = ?4, duration_days = ?5,
                 speed_limit_mbps = ?6, featured = ?7, enabled = ?8
             WHERE id = ?9",
            params![
                updated.name,
                updated.tagline,
                updated.price_cny,
                updated.traffic_gb,
                updated.duration_days,
                updated.speed_limit_mbps,
                if updated.featured { 1 } else { 0 },
                if updated.enabled { 1 } else { 0 },
                id
            ],
        )?;
        Ok(updated)
    }

    pub fn delete_plan(&self, id: i64) -> Result<(), StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let affected = conn.execute("DELETE FROM plans WHERE id = ?1", params![id])?;
        if affected == 0 {
            return Err(StoreError::NotFound("plan"));
        }
        Ok(())
    }

    pub fn list_coupons(&self) -> Result<Vec<CouponRecord>, StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let mut stmt = conn.prepare(
            "SELECT id, code, discount_type, discount_value, max_uses, used_count, enabled, created_at
             FROM coupons ORDER BY id DESC",
        )?;
        let rows = stmt
            .query_map([], |r| {
                Ok(CouponRecord {
                    id: r.get(0)?,
                    code: r.get(1)?,
                    discount_type: r.get(2)?,
                    discount_value: r.get(3)?,
                    max_uses: r.get(4)?,
                    used_count: r.get(5)?,
                    enabled: r.get::<_, i64>(6)? != 0,
                    created_at: r.get(7)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn create_coupon(
        &self,
        code: &str,
        discount_type: &str,
        discount_value: f64,
        max_uses: i64,
    ) -> Result<CouponRecord, StoreError> {
        let clean = code.trim().to_ascii_uppercase();
        if clean.is_empty() || clean.len() > 32 {
            return Err(StoreError::Validation(
                "coupon code must be 1..=32 chars".into(),
            ));
        }
        let kind = match discount_type.trim() {
            "fixed" => "fixed",
            _ => "percent",
        };
        if !discount_value.is_finite() || discount_value <= 0.0 {
            return Err(StoreError::Validation("discount_value must be > 0".into()));
        }
        if kind == "percent" && discount_value > 99.0 {
            return Err(StoreError::Validation(
                "percent discount must be <= 99".into(),
            ));
        }
        let now = Utc::now().timestamp();
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        conn.execute(
            "INSERT INTO coupons (code, discount_type, discount_value, max_uses, used_count, enabled, created_at)
             VALUES (?1, ?2, ?3, ?4, 0, 1, ?5)",
            params![clean, kind, discount_value, max_uses.max(0), now],
        )?;
        let id = conn.last_insert_rowid();
        Ok(CouponRecord {
            id,
            code: clean,
            discount_type: kind.to_string(),
            discount_value,
            max_uses: max_uses.max(0),
            used_count: 0,
            enabled: true,
            created_at: now,
        })
    }

    pub fn delete_coupon(&self, id: i64) -> Result<(), StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let affected = conn.execute("DELETE FROM coupons WHERE id = ?1", params![id])?;
        if affected == 0 {
            return Err(StoreError::NotFound("coupon"));
        }
        Ok(())
    }

    pub fn list_announcements(&self) -> Result<Vec<AnnouncementRecord>, StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let mut stmt = conn.prepare(
            "SELECT id, title, body, level, pinned, created_at
             FROM announcements ORDER BY pinned DESC, id DESC LIMIT 10",
        )?;
        let rows = stmt
            .query_map([], |r| {
                Ok(AnnouncementRecord {
                    id: r.get(0)?,
                    title: r.get(1)?,
                    body: r.get(2)?,
                    level: r.get(3)?,
                    pinned: r.get::<_, i64>(4)? != 0,
                    created_at: r.get(5)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn create_announcement(
        &self,
        title: &str,
        body: &str,
        level: &str,
        pinned: bool,
    ) -> Result<AnnouncementRecord, StoreError> {
        let t = title.trim();
        let b = body.trim();
        if t.is_empty() || b.is_empty() {
            return Err(StoreError::Validation(
                "announcement title and body are required".into(),
            ));
        }
        let lvl = match level.trim() {
            "promo" | "warn" => level.trim(),
            _ => "info",
        };
        let now = Utc::now().timestamp();
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        conn.execute(
            "INSERT INTO announcements (title, body, level, pinned, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![t, b, lvl, if pinned { 1 } else { 0 }, now],
        )?;
        let id = conn.last_insert_rowid();
        Ok(AnnouncementRecord {
            id,
            title: t.to_string(),
            body: b.to_string(),
            level: lvl.to_string(),
            pinned,
            created_at: now,
        })
    }

    pub fn delete_announcement(&self, id: i64) -> Result<(), StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let affected = conn.execute("DELETE FROM announcements WHERE id = ?1", params![id])?;
        if affected == 0 {
            return Err(StoreError::NotFound("announcement"));
        }
        Ok(())
    }

    pub fn cancel_pending_order(
        &self,
        sub_token: &str,
        order_no: &str,
    ) -> Result<OrderRecord, StoreError> {
        let user = self
            .find_user_by_token(sub_token)?
            .ok_or(StoreError::NotFound("user"))?;
        let conn = self.lock_conn()?;
        let changed = conn.execute(
            "UPDATE orders SET status = 'cancelled' WHERE order_no = ?1 AND user_id = ?2 AND status = 'pending'",
            params![order_no, user.id],
        )?;
        if changed == 0 {
            return Err(StoreError::Conflict(format!(
                "order {order_no} cannot be cancelled (not pending or not owned)"
            )));
        }
        let rec = conn.query_row(
            "SELECT id, order_no, user_id, plan_code, plan_name, amount_cny, traffic_gb, duration_days, status, created_at
             FROM orders WHERE order_no = ?1",
            params![order_no],
            |r| {
                Ok(OrderRecord {
                    id: r.get(0)?,
                    order_no: r.get(1)?,
                    user_id: r.get(2)?,
                    plan_code: r.get(3)?,
                    plan_name: r.get(4)?,
                    amount_cny: r.get(5)?,
                    traffic_gb: r.get(6)?,
                    duration_days: r.get(7)?,
                    status: r.get(8)?,
                    created_at: r.get(9)?,
                })
            },
        )?;
        Ok(rec)
    }

    pub fn preview_coupon(
        &self,
        plan_code: &str,
        raw_code: &str,
    ) -> Result<(f64, f64, CouponRecord), StoreError> {
        let code_upper = raw_code.trim().to_ascii_uppercase();
        if code_upper.is_empty() {
            return Err(StoreError::Validation("coupon code is required".into()));
        }
        let conn = self.lock_conn()?;
        let plan_price: f64 = conn
            .query_row(
                "SELECT price_cny FROM plans WHERE code = ?1 AND enabled = 1",
                params![plan_code],
                |r| r.get(0),
            )
            .optional()?
            .ok_or(StoreError::NotFound("plan"))?;
        let coupon: CouponRecord = conn
            .query_row(
                "SELECT id, code, discount_type, discount_value, max_uses, used_count, enabled, created_at
                 FROM coupons WHERE code = ?1 AND enabled = 1",
                params![code_upper],
                |r| {
                    Ok(CouponRecord {
                        id: r.get(0)?,
                        code: r.get(1)?,
                        discount_type: r.get(2)?,
                        discount_value: r.get(3)?,
                        max_uses: r.get(4)?,
                        used_count: r.get(5)?,
                        enabled: r.get::<_, i64>(6)? != 0,
                        created_at: r.get(7)?,
                    })
                },
            )
            .optional()?
            .ok_or_else(|| StoreError::NotFound("coupon"))?;

        if coupon.max_uses > 0 && coupon.used_count >= coupon.max_uses {
            return Err(StoreError::Conflict(format!(
                "coupon `{code_upper}` usage limit reached"
            )));
        }
        let mut final_price = match coupon.discount_type.as_str() {
            "fixed" => (plan_price - coupon.discount_value).max(0.01),
            _ => (plan_price * (1.0 - coupon.discount_value.clamp(0.0, 99.0) / 100.0)).max(0.01),
        };
        final_price = (final_price * 100.0).round() / 100.0;
        Ok((plan_price, final_price, coupon))
    }

    pub fn list_uniproxy_users(&self, now_ts: i64) -> Result<Vec<(i64, String, i64)>, StoreError> {
        let conn = self.lock_conn()?;
        let mut stmt = conn.prepare(
            "SELECT CASE WHEN u.main THEN u.id ELSE 1000000000+u.part_id END, u.uuid, COALESCE(p.speed_limit_mbps, 0)
             FROM vpn_lines u
             LEFT JOIN plans p ON p.name = u.plan_name OR p.code = u.plan_name
             WHERE u.enabled = 1
               AND u.expire_at > ?1
               AND u.total_bytes > 0
               AND (u.upload_bytes + u.download_bytes) < u.total_bytes
             ORDER BY u.id ASC",
        )?;
        let rows = stmt
            .query_map(params![now_ts], |r| {
                Ok((
                    r.get::<_, i64>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, i64>(2)?.max(0),
                ))
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn push_uniproxy_traffic(&self, entries: &[(i64, i64, i64)]) -> Result<usize, StoreError> {
        let mut conn = self.lock_conn()?;
        let tx = conn.transaction()?;
        let mut count = 0usize;
        for &(uid, up, down) in entries {
            if up <= 0 && down <= 0 {
                continue;
            }
            let target = tx.query_row(
                "SELECT id,part_id,sub_token,total_bytes-upload_bytes-download_bytes FROM vpn_lines
                 WHERE (main=1 AND id=?1) OR (main=0 AND part_id=?1-1000000000)",
                [uid], traffic_target,
            ).optional()?;
            if let Some(part) = target {
                charge_line(&tx, &part, up.max(0), down.max(0))?;
                count += 1;
            }
        }
        tx.commit()?;
        Ok(count)
    }

    pub fn admin_overview(&self) -> Result<AdminOverview, StoreError> {
        let conn = self.conn.lock().map_err(|_| StoreError::Lock)?;
        let now = Utc::now().timestamp();
        let total_users: i64 = conn.query_row("SELECT COUNT(*) FROM users", [], |r| r.get(0))?;
        let active_users: i64 = conn.query_row(
            "SELECT COUNT(*) FROM users WHERE enabled = 1 AND (expire_at = 0 OR expire_at > ?1)",
            params![now],
            |r| r.get(0),
        )?;
        let active_nodes: i64 =
            conn.query_row("SELECT COUNT(*) FROM nodes WHERE enabled = 1", [], |r| {
                r.get(0)
            })?;
        let total_orders: i64 = conn.query_row("SELECT COUNT(*) FROM orders", [], |r| r.get(0))?;
        let total_revenue_cny: f64 = conn.query_row(
            "SELECT COALESCE(SUM(amount_cny), 0.0) FROM orders WHERE status = 'paid'",
            [],
            |r| r.get(0),
        )?;
        let total_used_bytes: i64 = conn.query_row(
            "SELECT COALESCE(SUM(upload_bytes + download_bytes), 0) FROM users",
            [],
            |r| r.get(0),
        )?;
        Ok(AdminOverview {
            total_users,
            active_users,
            active_nodes,
            total_orders,
            total_revenue_cny,
            total_used_bytes,
        })
    }
}

pub(crate) fn map_user_row(r: &rusqlite::Row<'_>) -> rusqlite::Result<UserRecord> {
    Ok(UserRecord {
        id: r.get(0)?,
        username: r.get(1)?,
        email: r.get(2)?,
        uuid: r.get(3)?,
        sub_token: r.get(4)?,
        plan_name: r.get(5)?,
        upload_bytes: r.get(6)?,
        download_bytes: r.get(7)?,
        total_bytes: r.get(8)?,
        expire_at: r.get(9)?,
        enabled: r.get::<_, i64>(10)? != 0,
        created_at: r.get(11)?,
    })
}

type TrafficTarget = (i64, i64, String, i64);

fn traffic_target(r: &rusqlite::Row<'_>) -> rusqlite::Result<TrafficTarget> {
    Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?))
}

fn charge_line(
    db: &Connection,
    part: &TrafficTarget,
    up: i64,
    down: i64,
) -> Result<(), StoreError> {
    let (owner, line, _, left) = *part;
    let (up, down) = if line > 0 {
        let up = up.min(left.max(0));
        (up, down.min((left.max(0) - up).max(0)))
    } else {
        (up, down)
    };
    db.execute(
        "UPDATE vpn_parts SET up=up+?1,down=down+?2 WHERE id=?3 AND token IS NOT NULL",
        params![up, down, line],
    )?;
    db.execute("UPDATE users SET upload_bytes=upload_bytes+?1,download_bytes=download_bytes+?2 WHERE id=?3",
        params![up, down, owner])?;
    Ok(())
}
