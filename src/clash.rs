use crate::store::{NodeRecord, UserRecord};
use base64::engine::general_purpose::STANDARD;
use base64::Engine;

/// 订阅输出格式（对标 XBoard / Marzban / Hiddify 多客户端自动适配）
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SubFormat {
    ClashYaml,
    SingBoxJson,
    Base64Uri,
}

/// 根据显式 `?format=` 参数或客户端 `User-Agent` 智能识别输出格式。
pub fn detect_sub_format(query_format: Option<&str>, user_agent: Option<&str>) -> SubFormat {
    if let Some(fmt) = query_format.map(|s| s.trim().to_ascii_lowercase()) {
        match fmt.as_str() {
            "singbox" | "sing-box" | "json" => return SubFormat::SingBoxJson,
            "base64" | "v2ray" | "shadowrocket" | "karing" | "uri" => return SubFormat::Base64Uri,
            "clash" | "mihomo" | "yaml" => return SubFormat::ClashYaml,
            _ => {}
        }
    }

    let ua = user_agent.unwrap_or_default().to_ascii_lowercase();
    if ua.contains("sing-box") || ua.contains("sfa") || ua.contains("sfi") || ua.contains("hiddify")
    {
        SubFormat::SingBoxJson
    } else if ua.contains("shadowrocket")
        || ua.contains("v2ray")
        || ua.contains("nekobox")
        || ua.contains("quantumult")
    {
        SubFormat::Base64Uri
    } else {
        SubFormat::ClashYaml
    }
}

/// 构造 100% 符合 Clash Verge / Mihomo / Shadowrocket 标准的 `Subscription-Userinfo` 响应头。
pub fn format_subscription_userinfo(user: &UserRecord) -> String {
    let upload = user.upload_bytes.max(0);
    let download = user.download_bytes.max(0);
    let total = user.total_bytes.max(0);
    let expire = user.expire_at.max(0);
    format!("upload={upload}; download={download}; total={total}; expire={expire}")
}

/// 严防 YAML 注入：移除换行、控制字符、引号、花括号、反斜杠与逗号。
pub fn sanitize_yaml_scalar(input: &str) -> String {
    input
        .chars()
        .filter(|c| {
            !c.is_control() && !matches!(c, '"' | '\'' | '{' | '}' | '[' | ']' | ',' | '\\' | '#')
        })
        .collect::<String>()
        .trim()
        .to_string()
}

/// 简单 RFC3986 片段编码，防止 URI 注入或换行。
fn encode_uri_fragment(input: &str) -> String {
    let clean = sanitize_yaml_scalar(input);
    let mut out = String::with_capacity(clean.len());
    for b in clean.as_bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(*b as char);
            }
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}

fn unavailability_reason(user: &UserRecord, now_ts: i64) -> Option<&'static str> {
    let used = user.upload_bytes.saturating_add(user.download_bytes);
    let quota_exhausted = user.total_bytes > 0 && used >= user.total_bytes;
    let expired = user.expire_at > 0 && user.expire_at <= now_ts;
    if !user.enabled {
        Some("⛔ 账号已暂停 · 请联系管理员")
    } else if expired {
        Some("⌛ 订阅已到期 · 请前往控制台续费")
    } else if quota_exhausted {
        Some("📊 流量已用尽 · 请前往控制台增购流量")
    } else {
        None
    }
}

/// 生成标准 Clash Verge / Mihomo YAML 订阅配置（防 YAML 注入，支持 Hysteria2 分档限速）。
pub fn render_clash_yaml(
    user: &UserRecord,
    nodes: &[NodeRecord],
    now_ts: i64,
    speed_limit_mbps: i64,
) -> String {
    let mut yaml = String::from(
        "mixed-port: 7890\n\
         allow-lan: false\n\
         mode: rule\n\
         log-level: info\n\
         unified-delay: true\n\
         tcp-concurrent: true\n\
         proxies:\n",
    );

    let mut proxy_names: Vec<String> = Vec::new();
    let safe_uuid = sanitize_yaml_scalar(&user.uuid);

    if let Some(reason) = unavailability_reason(user, now_ts) {
        proxy_names.push(reason.to_string());
        yaml.push_str(&format!(
            "  - {{ name: \"{}\", type: ss, server: 127.0.0.1, port: 1, cipher: aes-128-gcm, password: none }}\n",
            reason
        ));
    } else {
        let mut active_nodes: Vec<&NodeRecord> = nodes.iter().filter(|n| n.enabled).collect();
        active_nodes.sort_by_key(|n| n.latency_ms);
        for node in active_nodes {
            let name = sanitize_yaml_scalar(&node.name);
            let host = sanitize_yaml_scalar(&node.host);
            let sni = sanitize_yaml_scalar(&node.sni);
            if name.is_empty() || host.is_empty() {
                continue;
            }
            proxy_names.push(name.clone());
            let dialer_part = node
                .dialer_proxy
                .as_deref()
                .map(sanitize_yaml_scalar)
                .filter(|s| !s.is_empty())
                .map(|dp| format!(", dialer-proxy: \"{dp}\""))
                .unwrap_or_default();
            match node.protocol.as_str() {
                "hysteria2" => {
                    let speed_part = if speed_limit_mbps > 0 {
                        format!(", up: \"{speed_limit_mbps} Mbps\", down: \"{speed_limit_mbps} Mbps\"")
                    } else {
                        String::new()
                    };
                    yaml.push_str(&format!(
                        "  - {{ name: \"{name}\", type: hysteria2, server: \"{host}\", port: {}, password: \"{safe_uuid}\", sni: \"{sni}\", skip-cert-verify: true{speed_part}{dialer_part} }}\n",
                        node.port
                    ));
                }
                "tuic" => {
                    yaml.push_str(&format!(
                        "  - {{ name: \"{name}\", type: tuic, server: \"{host}\", port: {}, uuid: \"{safe_uuid}\", password: \"{safe_uuid}\", sni: \"{sni}\", congestion-controller: bbr, reduce-rtt: true, udp-relay-mode: native, skip-cert-verify: true{dialer_part} }}\n",
                        node.port
                    ));
                }
                "anytls" => {
                    yaml.push_str(&format!(
                        "  - {{ name: \"{name}\", type: anytls, server: \"{host}\", port: {}, password: \"{safe_uuid}\", sni: \"{sni}\", skip-cert-verify: true, udp: true{dialer_part} }}\n",
                        node.port
                    ));
                }
                "trojan" => {
                    yaml.push_str(&format!(
                        "  - {{ name: \"{name}\", type: trojan, server: \"{host}\", port: {}, password: \"{safe_uuid}\", sni: \"{sni}\", udp: true{dialer_part} }}\n",
                        node.port
                    ));
                }
                _ => {
                    yaml.push_str(&format!(
                        "  - {{ name: \"{name}\", type: vless, server: \"{host}\", port: {}, uuid: \"{safe_uuid}\", network: tcp, tls: true, udp: true, flow: xtls-rprx-vision, servername: \"{sni}\", client-fingerprint: chrome{dialer_part} }}\n",
                        node.port
                    ));
                }
            }
        }
    }

    if proxy_names.is_empty() {
        proxy_names.push("DIRECT".to_string());
    }

    let quoted: Vec<String> = proxy_names.iter().map(|n| format!("\"{n}\"")).collect();
    let members = quoted.join(", ");

    yaml.push_str(&format!(
        "proxy-groups:\n\
         - name: \"🚀 节点选择\"\n\
           type: select\n\
           proxies: [\"⚡ 自动测速\", \"🎮 游戏低延迟\", \"♻️ 故障转移\", {members}, DIRECT]\n\
         - name: \"🎮 游戏低延迟\"\n\
           type: url-test\n\
           url: https://www.gstatic.com/generate_204\n\
           interval: 60\n\
           tolerance: 20\n\
           proxies: [{members}]\n\
         - name: \"⚡ 自动测速\"\n\
           type: url-test\n\
           url: https://www.gstatic.com/generate_204\n\
           interval: 120\n\
           tolerance: 50\n\
           proxies: [{members}]\n\
         - name: \"♻️ 故障转移\"\n\
           type: fallback\n\
           url: https://www.gstatic.com/generate_204\n\
           interval: 120\n\
           proxies: [{members}]\n\
         rules:\n\
         - DOMAIN-SUFFIX,steampowered.com,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,steamcommunity.com,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,riotgames.com,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,valorant.com,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,epicgames.com,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,blizzard.com,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,battle.net,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,ea.com,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,discord.com,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,discord.gg,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,vrchat.com,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,minecraft.net,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,xboxlive.com,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,playstation.net,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,nintendo.net,🎮 游戏低延迟\n\
         - DOMAIN-SUFFIX,cn,DIRECT\n\
         - GEOIP,CN,DIRECT,no-resolve\n\
         - MATCH,🚀 节点选择\n"
    ));

    yaml
}

/// 生成 sing-box 1.10+ / Hiddify 原生 JSON 订阅配置（支持 Hysteria2 分档限速 `up_mbps`/`down_mbps`）。
pub fn render_singbox_json(
    user: &UserRecord,
    nodes: &[NodeRecord],
    now_ts: i64,
    speed_limit_mbps: i64,
) -> String {
    let mut outbounds: Vec<serde_json::Value> = Vec::new();
    let mut tags: Vec<String> = Vec::new();
    let safe_uuid = sanitize_yaml_scalar(&user.uuid);

    if let Some(reason) = unavailability_reason(user, now_ts) {
        tags.push(reason.to_string());
        outbounds.push(serde_json::json!({
            "type": "block",
            "tag": reason
        }));
    } else {
        let mut active_nodes: Vec<&NodeRecord> = nodes.iter().filter(|n| n.enabled).collect();
        active_nodes.sort_by_key(|n| n.latency_ms);
        for node in active_nodes {
            let name = sanitize_yaml_scalar(&node.name);
            let host = sanitize_yaml_scalar(&node.host);
            let sni = sanitize_yaml_scalar(&node.sni);
            if name.is_empty() || host.is_empty() {
                continue;
            }
            tags.push(name.clone());
            let mut outbound = match node.protocol.as_str() {
                "hysteria2" => {
                    let mut hy2 = serde_json::json!({
                        "type": "hysteria2",
                        "tag": name,
                        "server": host,
                        "server_port": node.port,
                        "password": safe_uuid,
                        "tls": { "enabled": true, "server_name": sni, "insecure": true }
                    });
                    if speed_limit_mbps > 0 {
                        if let Some(obj) = hy2.as_object_mut() {
                            obj.insert("up_mbps".to_string(), serde_json::json!(speed_limit_mbps));
                            obj.insert("down_mbps".to_string(), serde_json::json!(speed_limit_mbps));
                        }
                    }
                    hy2
                }
                "tuic" => serde_json::json!({
                    "type": "tuic",
                    "tag": name,
                    "server": host,
                    "server_port": node.port,
                    "uuid": safe_uuid,
                    "password": safe_uuid,
                    "congestion_control": "bbr",
                    "zero_rtt_handshake": true,
                    "udp_relay_mode": "native",
                    "tls": { "enabled": true, "server_name": sni, "insecure": true }
                }),
                "anytls" => serde_json::json!({
                    "type": "anytls",
                    "tag": name,
                    "server": host,
                    "server_port": node.port,
                    "password": safe_uuid,
                    "tls": { "enabled": true, "server_name": sni, "insecure": true }
                }),
                "trojan" => serde_json::json!({
                    "type": "trojan",
                    "tag": name,
                    "server": host,
                    "server_port": node.port,
                    "password": safe_uuid,
                    "tls": { "enabled": true, "server_name": sni }
                }),
                _ => serde_json::json!({
                    "type": "vless",
                    "tag": name,
                    "server": host,
                    "server_port": node.port,
                    "uuid": safe_uuid,
                    "flow": "xtls-rprx-vision",
                    "tls": { "enabled": true, "server_name": sni }
                }),
            };
            if let Some(dp) = node
                .dialer_proxy
                .as_deref()
                .map(sanitize_yaml_scalar)
                .filter(|s| !s.is_empty())
            {
                if let Some(obj) = outbound.as_object_mut() {
                    obj.insert("detour".to_string(), serde_json::Value::String(dp));
                }
            }
            outbounds.push(outbound);
        }
    }

    let mut selector_members = vec!["auto".to_string(), "game-auto".to_string()];
    selector_members.extend(tags.clone());
    selector_members.push("direct".to_string());

    let auto_members = if tags.is_empty() {
        vec!["direct".to_string()]
    } else {
        tags
    };

    let mut full_outbounds = vec![
        serde_json::json!({
            "type": "selector",
            "tag": "proxy",
            "outbounds": selector_members,
            "default": "auto"
        }),
        serde_json::json!({
            "type": "urltest",
            "tag": "auto",
            "outbounds": auto_members.clone(),
            "url": "https://www.gstatic.com/generate_204",
            "interval": "3m"
        }),
        serde_json::json!({
            "type": "urltest",
            "tag": "game-auto",
            "outbounds": auto_members,
            "url": "https://www.gstatic.com/generate_204",
            "interval": "1m",
            "tolerance": 20
        }),
    ];
    full_outbounds.extend(outbounds);
    full_outbounds.push(serde_json::json!({ "type": "direct", "tag": "direct" }));

    let doc = serde_json::json!({
        "log": { "level": "info" },
        "outbounds": full_outbounds,
        "route": {
            "rules": [
                {
                    "domain_suffix": [
                        "steampowered.com", "steamcommunity.com", "riotgames.com",
                        "valorant.com", "epicgames.com", "blizzard.com", "battle.net",
                        "ea.com", "discord.com", "discord.gg", "vrchat.com",
                        "minecraft.net", "xboxlive.com", "playstation.net", "nintendo.net"
                    ],
                    "outbound": "game-auto"
                }
            ],
            "final": "proxy"
        }
    });
    serde_json::to_string_pretty(&doc).unwrap_or_else(|_| "{}".to_string())
}

/// 生成 Shadowrocket / v2rayN / v2rayNG 标准 Base64 URI 订阅。
pub fn render_base64_uris(user: &UserRecord, nodes: &[NodeRecord], now_ts: i64) -> String {
    let mut lines: Vec<String> = Vec::new();
    let safe_uuid = sanitize_yaml_scalar(&user.uuid);
    if let Some(reason) = unavailability_reason(user, now_ts) {
        lines.push(format!(
            "ss://YWVzLTEyOC1nY206bm9uZQ==@127.0.0.1:1#{}",
            encode_uri_fragment(reason)
        ));
    } else {
        let mut active_nodes: Vec<&NodeRecord> = nodes.iter().filter(|n| n.enabled).collect();
        active_nodes.sort_by_key(|n| n.latency_ms);
        for node in active_nodes {
            let host = sanitize_yaml_scalar(&node.host);
            let sni = sanitize_yaml_scalar(&node.sni);
            let frag = encode_uri_fragment(&node.name);
            if host.is_empty() {
                continue;
            }
            let line = match node.protocol.as_str() {
                "hysteria2" => format!(
                    "hysteria2://{safe_uuid}@{host}:{}?sni={sni}&insecure=1#{frag}",
                    node.port
                ),
                "trojan" => format!("trojan://{safe_uuid}@{host}:{}?sni={sni}#{frag}", node.port),
                _ => format!(
                    "vless://{safe_uuid}@{host}:{}?encryption=none&security=tls&sni={sni}&flow=xtls-rprx-vision#{frag}",
                    node.port
                ),
            };
            lines.push(line);
        }
    }
    STANDARD.encode(lines.join("\n"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitizes_yaml_injection_payloads() {
        let evil = "HK01\", type: direct }\n  - { name: \"pwned";
        let clean = sanitize_yaml_scalar(evil);
        assert!(!clean.contains('\n'));
        assert!(!clean.contains('"'));
        assert!(!clean.contains('}'));
        assert!(!clean.contains(','));
    }

    #[test]
    fn formats_exact_clash_verge_userinfo_header() {
        let user = UserRecord {
            id: 1,
            username: "demo".into(),
            email: "demo@lain42.top".into(),
            uuid: "11111111-2222-3333-4444-555555555555".into(),
            sub_token: "tok_demo".into(),
            plan_name: "标准极速".into(),
            upload_bytes: 1_073_741_824,
            download_bytes: 2_147_483_648,
            total_bytes: 107_374_182_400,
            expire_at: 1_800_000_000,
            enabled: true,
            created_at: 1_700_000_000,
        };
        assert_eq!(
            format_subscription_userinfo(&user),
            "upload=1073741824; download=2147483648; total=107374182400; expire=1800000000"
        );
    }

    #[test]
    fn detects_client_formats_by_ua_and_query() {
        assert_eq!(
            detect_sub_format(None, Some("clash-verge/v2.2.3")),
            SubFormat::ClashYaml
        );
        assert_eq!(
            detect_sub_format(None, Some("sing-box 1.10.0")),
            SubFormat::SingBoxJson
        );
        assert_eq!(
            detect_sub_format(None, Some("Shadowrocket/2.2.50")),
            SubFormat::Base64Uri
        );
        assert_eq!(
            detect_sub_format(Some("singbox"), Some("clash-verge/v2.2.3")),
            SubFormat::SingBoxJson
        );
    }
}
