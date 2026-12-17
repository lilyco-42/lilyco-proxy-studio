use serde::{Deserialize, Serialize};
use std::net::SocketAddr;
use std::path::Path;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    #[serde(default = "default_bind")]
    pub bind_addr: SocketAddr,
    #[serde(default = "default_db_path")]
    pub db_path: String,
    #[serde(default = "default_static_dir")]
    pub static_dir: String,
    /// 规则集文件目录（由 scripts/sync_ad_rules.py 每日同步，经 `/rules/*` 对外提供）。
    #[serde(default = "default_rules_dir")]
    pub rules_dir: String,
    #[serde(default)]
    pub public_base_url: String,
    /// Fail-closed admin token: always non-empty after `AppConfig::load()`.
    #[serde(default)]
    pub admin_token: String,
    /// Immutable resource identity subjects, never usernames.
    #[serde(default)]
    pub admin_subjects: Vec<String>,
    /// Optional explicit CORS allowlist; empty means same-origin only.
    #[serde(default)]
    pub cors_origins: Vec<String>,
    #[serde(default = "default_rate_limit")]
    pub rate_limit_per_min: u32,
    #[serde(default = "default_max_body_bytes")]
    pub max_body_bytes: usize,
}

fn default_bind() -> SocketAddr {
    SocketAddr::from(([127, 0, 0, 1], 4820))
}

fn default_db_path() -> String {
    "data/proxy-studio.db".to_string()
}

fn default_static_dir() -> String {
    "web/dist".to_string()
}

fn default_rules_dir() -> String {
    "data/rules".to_string()
}

fn default_rate_limit() -> u32 {
    120
}

fn default_max_body_bytes() -> usize {
    64 * 1024
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            bind_addr: default_bind(),
            db_path: default_db_path(),
            static_dir: default_static_dir(),
            rules_dir: default_rules_dir(),
            public_base_url: String::new(),
            admin_token: String::new(),
            admin_subjects: Vec::new(),
            cors_origins: Vec::new(),
            rate_limit_per_min: default_rate_limit(),
            max_body_bytes: default_max_body_bytes(),
        }
    }
}

impl AppConfig {
    pub fn load() -> Self {
        let mut cfg = if Path::new("config/proxy-studio.toml").exists() {
            std::fs::read_to_string("config/proxy-studio.toml")
                .ok()
                .and_then(|s| toml::from_str::<Self>(&s).ok())
                .unwrap_or_default()
        } else {
            Self::default()
        };

        if let Ok(bind) = std::env::var("PROXY_STUDIO_BIND") {
            if let Ok(addr) = bind.parse::<SocketAddr>() {
                cfg.bind_addr = addr;
            }
        }
        if let Ok(db) = std::env::var("PROXY_STUDIO_DB") {
            if !db.trim().is_empty() {
                cfg.db_path = db;
            }
        }
        if let Ok(dir) = std::env::var("PROXY_STUDIO_STATIC_DIR") {
            if !dir.trim().is_empty() {
                cfg.static_dir = dir;
            }
        }
        if let Ok(dir) = std::env::var("PROXY_STUDIO_RULES_DIR") {
            if !dir.trim().is_empty() {
                cfg.rules_dir = dir;
            }
        }
        if let Ok(url) = std::env::var("PROXY_STUDIO_PUBLIC_URL") {
            cfg.public_base_url = url.trim().trim_end_matches('/').to_string();
        }
        if let Ok(ids) = std::env::var("PROXY_STUDIO_ADMIN_SUBJECTS") {
            cfg.admin_subjects = ids
                .split(',')
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(String::from)
                .collect();
        }
        if let Ok(tok) = std::env::var("PROXY_STUDIO_ADMIN_TOKEN") {
            let trimmed = tok.trim().to_string();
            if !trimmed.is_empty() {
                cfg.admin_token = trimmed;
            }
        }
        if let Ok(origins) = std::env::var("PROXY_STUDIO_CORS_ORIGINS") {
            cfg.cors_origins = origins
                .split(',')
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect();
        }
        if let Ok(rl) = std::env::var("PROXY_STUDIO_RATE_LIMIT") {
            if let Ok(n) = rl.parse::<u32>() {
                if n > 0 {
                    cfg.rate_limit_per_min = n;
                }
            }
        }

        // Fail-closed: never run with an empty admin token.
        if cfg.admin_token.trim().is_empty() {
            cfg.admin_token = load_or_generate_admin_token(&cfg.db_path);
        }

        cfg
    }
}

fn load_or_generate_admin_token(db_path: &str) -> String {
    let token_path = Path::new(db_path)
        .parent()
        .filter(|p| !p.as_os_str().is_empty())
        .map(|p| p.join(".admin_token"))
        .unwrap_or_else(|| Path::new(".admin_token").to_path_buf());

    if let Ok(existing) = std::fs::read_to_string(&token_path) {
        let trimmed = existing.trim();
        if trimmed.len() >= 16 {
            return trimmed.to_string();
        }
    }

    let generated = format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple());
    if let Some(parent) = token_path.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    if std::fs::write(&token_path, format!("{generated}\n")).is_ok() {
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = std::fs::set_permissions(&token_path, std::fs::Permissions::from_mode(0o600));
        }
    }
    generated
}
