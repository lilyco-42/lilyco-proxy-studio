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

/// 社区广告 / 追踪规则镜像基址（由 `scripts/sync_ad_rules.py` 每日同步到 `data/rules`）。
/// 采用 anti-AD（MIT）：https://github.com/privacy-protection-tools/anti-AD
const RULE_PROVIDER_BASE_URL: &str = "https://lain42.top/proxy-studio/rules";

pub(crate) struct SubscriptionRenderOptions<'a> {
    pub now_ts: i64,
    pub speed_limit_mbps: i64,
    pub rule_provider_url: &'a str,
}

pub(crate) fn rule_provider_url(public_base_url: &str) -> String {
    if public_base_url.is_empty() {
        return RULE_PROVIDER_BASE_URL.to_owned();
    }
    format!("{}/rules", public_base_url.trim_end_matches('/'))
}

/// 后台遥测 / 崩溃日志 / 埋点域名：默认拦截以节省代理额度（Clash 端为可切换的「🛡️ 遥测省流拦截」组）。
/// 只放确认纯上报的域名，绝不放 ChatGPT / Gemini / GitHub 等业务域名。
const TELEMETRY_BLOCK_SUFFIXES: &[&str] = &[
    "firebaselogging.googleapis.com",
    "firebaselogging-pa.googleapis.com",
    "clientmetrics-pa.googleapis.com",
    "crashlyticsreports-pa.googleapis.com",
    "telemetry.googleapis.com",
    "ogads-pa.clients6.google.com",
    "analytics.google.com",
    "google-analytics.com",
    "dc.services.visualstudio.com",
    "vortex.data.microsoft.com",
    "telemetry.microsoft.com",
    "events.data.microsoft.com",
    "sentry.io",
    "browser-intake-datadoghq.com",
    "tpstelemetry.tencent.com",
    "data.bilibili.com",
    "cm.bilibili.com",
    "mcs.doubao.com",
];

/// https://support.google.com/work/android/answer/10513641
/// Keep specific telemetry exceptions first, then route Play before remote lists.
const GOOGLE_PROXY_SUFFIXES: &[&str] = &[
    "google.com",
    "googleapis.com",
    "googleusercontent.com",
    "gstatic.com",
    "gvt1.com",
    "gvt2.com",
    "gvt3.com",
    "ggpht.com",
    "android.com",
    "googleapis.cn",
    "googleplay.com",
    "googlevideo.com",
];

/// 国内直播 / 视频 / 网盘 / 常用大流量 .com 域名：强制直连，不消耗代理额度。
const CN_DIRECT_SUFFIXES: &[&str] = &[
    "bilibili.com",
    "bilivideo.com",
    "bilivideo.cn",
    "hdslb.com",
    "biliapi.net",
    "biliapi.com",
    "douyu.com",
    "douyucdn.cn",
    "huya.com",
    "msstatic.com",
    "douyin.com",
    "douyincdn.com",
    "douyinpic.com",
    "douyinvod.com",
    "bytedance.com",
    "byteimg.com",
    "bytedcdn.com",
    "pstatp.com",
    "snssdk.com",
    "doubao.com",
    "kuaishou.com",
    "yximgs.com",
    "iqiyi.com",
    "youku.com",
    "mgtv.com",
    "qq.com",
    "tencent.com",
    "gtimg.com",
    "wechat.com",
    "weixin.com",
    "quark.cn",
    "uc.cn",
    "aliyundrive.com",
    "alipan.com",
    "alicdn.com",
    "baidu.com",
    "baidupcs.com",
    "taobao.com",
    "tmall.com",
    "jd.com",
    "360buyimg.com",
    "163.com",
    "126.net",
    "netease.com",
    "zhihu.com",
    "zhimg.com",
    "weibo.com",
    "sinaimg.cn",
    "mi.com",
    "xiaomi.com",
    "deepseek.com",
    "moonshot.cn",
];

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
    let unpaid = user.total_bytes <= 0;
    let quota_exhausted = used >= user.total_bytes;
    let expired = user.expire_at <= now_ts;
    if !user.enabled {
        Some("⛔ 账号已暂停 · 请联系管理员")
    } else if unpaid {
        Some("💳 尚未开通套餐 · 请先购买套餐或兑换卡密")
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
    render_clash_yaml_with_rules(
        user,
        nodes,
        SubscriptionRenderOptions {
            now_ts,
            speed_limit_mbps,
            rule_provider_url: RULE_PROVIDER_BASE_URL,
        },
    )
}

pub(crate) fn render_clash_yaml_with_rules(
    user: &UserRecord,
    nodes: &[NodeRecord],
    options: SubscriptionRenderOptions<'_>,
) -> String {
    let SubscriptionRenderOptions {
        now_ts,
        speed_limit_mbps,
        rule_provider_url,
    } = options;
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
    let mut tcp_fast_names: Vec<String> = Vec::new();
    let mut auto_pool_names: Vec<String> = Vec::new();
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
            let is_slow_relay = host.eq_ignore_ascii_case("lain42.top");
            if !is_slow_relay {
                auto_pool_names.push(name.clone());
                if matches!(node.protocol.as_str(), "anytls" | "vless")
                    && node.dialer_proxy.is_none()
                {
                    tcp_fast_names.push(name.clone());
                }
            }
            let dialer_part = node
                .dialer_proxy
                .as_deref()
                .map(sanitize_yaml_scalar)
                .filter(|s| !s.is_empty())
                .map(|dp| format!(", dialer-proxy: \"{dp}\""))
                .unwrap_or_default();
            let extra: serde_json::Value = node
                .extra_json
                .as_deref()
                .and_then(|s| serde_json::from_str(s).ok())
                .unwrap_or_else(|| serde_json::json!({}));
            let effective_uuid = extra
                .get("uuid_override")
                .and_then(|v| v.as_str())
                .map(sanitize_yaml_scalar)
                .filter(|s| !s.is_empty())
                .unwrap_or_else(|| safe_uuid.clone());
            match node.protocol.as_str() {
                "hysteria2" => {
                    let speed_part = if speed_limit_mbps > 0 {
                        format!(
                            ", up: \"{speed_limit_mbps} Mbps\", down: \"{speed_limit_mbps} Mbps\""
                        )
                    } else {
                        String::new()
                    };
                    yaml.push_str(&format!(
                        "  - {{ name: \"{name}\", type: hysteria2, server: \"{host}\", port: {}, password: \"{effective_uuid}\", sni: \"{sni}\", alpn: [h3], skip-cert-verify: true{speed_part}{dialer_part} }}\n",
                        node.port
                    ));
                }
                "tuic" => {
                    yaml.push_str(&format!(
                        "  - {{ name: \"{name}\", type: tuic, server: \"{host}\", port: {}, uuid: \"{effective_uuid}\", password: \"{effective_uuid}\", sni: \"{sni}\", alpn: [h3], congestion-controller: bbr, reduce-rtt: true, udp-relay-mode: native, skip-cert-verify: true{dialer_part} }}\n",
                        node.port
                    ));
                }
                "anytls" => {
                    yaml.push_str(&format!(
                        "  - {{ name: \"{name}\", type: anytls, server: \"{host}\", port: {}, password: \"{effective_uuid}\", sni: \"{sni}\", skip-cert-verify: true, udp: true{dialer_part} }}\n",
                        node.port
                    ));
                }
                "vmess" => {
                    let ws_path = extra
                        .get("ws_path")
                        .and_then(|v| v.as_str())
                        .map(sanitize_yaml_scalar)
                        .filter(|s| !s.is_empty())
                        .unwrap_or_else(|| "/".to_string());
                    let ws_host = extra
                        .get("ws_host")
                        .and_then(|v| v.as_str())
                        .map(sanitize_yaml_scalar)
                        .filter(|s| !s.is_empty())
                        .unwrap_or_else(|| sni.clone());
                    let ws_tls = extra
                        .get("ws_tls")
                        .and_then(|v| v.as_bool())
                        .unwrap_or(false);
                    yaml.push_str(&format!(
                        "  - {{ name: \"{name}\", type: vmess, server: \"{host}\", port: {}, uuid: \"{effective_uuid}\", alterId: 0, cipher: auto, udp: true, tls: {ws_tls}, network: ws, ws-opts: {{ path: \"{ws_path}\", headers: {{ Host: \"{ws_host}\" }} }}{dialer_part} }}\n",
                        node.port
                    ));
                }
                "trojan" => {
                    yaml.push_str(&format!(
                        "  - {{ name: \"{name}\", type: trojan, server: \"{host}\", port: {}, password: \"{effective_uuid}\", sni: \"{sni}\", udp: true{dialer_part} }}\n",
                        node.port
                    ));
                }
                _ => {
                    let pub_key = extra
                        .get("public_key")
                        .and_then(|v| v.as_str())
                        .map(sanitize_yaml_scalar)
                        .filter(|s| !s.is_empty());
                    let short_id = extra
                        .get("short_id")
                        .and_then(|v| v.as_str())
                        .map(sanitize_yaml_scalar)
                        .unwrap_or_default();
                    let reality_part = match pub_key {
                        Some(pk) => format!(
                            ", reality-opts: {{ public-key: \"{pk}\", short-id: \"{short_id}\" }}"
                        ),
                        None => String::new(),
                    };
                    yaml.push_str(&format!(
                        "  - {{ name: \"{name}\", type: vless, server: \"{host}\", port: {}, uuid: \"{effective_uuid}\", network: tcp, tls: true, udp: true, flow: xtls-rprx-vision, servername: \"{sni}\", client-fingerprint: chrome{reality_part}{dialer_part} }}\n",
                        node.port
                    ));
                }
            }
        }
    }

    if proxy_names.is_empty() {
        proxy_names.push("DIRECT".to_string());
    }
    if auto_pool_names.is_empty() {
        auto_pool_names = proxy_names.clone();
    }
    if tcp_fast_names.is_empty() {
        tcp_fast_names = auto_pool_names.clone();
    }

    let quoted: Vec<String> = proxy_names.iter().map(|n| format!("\"{n}\"")).collect();
    let members = quoted.join(", ");
    let auto_members = auto_pool_names
        .iter()
        .map(|n| format!("\"{n}\""))
        .collect::<Vec<_>>()
        .join(", ");
    let tcp_members = tcp_fast_names
        .iter()
        .map(|n| format!("\"{n}\""))
        .collect::<Vec<_>>()
        .join(", ");

    let mut traffic_rules = String::new();
    traffic_rules.push_str("  # 2. IDE / AGY / 客户端高消耗遥测与崩溃日志拦截（默认 REJECT 省流量，可手动切 DIRECT）\n");
    for d in TELEMETRY_BLOCK_SUFFIXES {
        traffic_rules.push_str(&format!("  - DOMAIN-SUFFIX,{d},🛡️ 遥测省流拦截\n"));
    }
    for d in GOOGLE_PROXY_SUFFIXES {
        traffic_rules.push_str(&format!("  - DOMAIN-SUFFIX,{d},🚀 节点选择\n"));
    }
    traffic_rules.push_str("  # 3. 社区 anti-AD（MIT）广告 / 追踪规则集：默认走省流拦截组\n");
    traffic_rules.push_str("  - RULE-SET,anti-ad,🛡️ 遥测省流拦截\n");
    traffic_rules
        .push_str("  # 4. 中国大陆域名规则集（dnsmasq-china-list / WTFPL）：长尾 .com 也直连\n");
    traffic_rules.push_str("  - RULE-SET,cn-domains,DIRECT\n");
    traffic_rules.push_str(
        "  # 5. 国内直播 / 视频 / 网盘 / 常用大流量 .com 强制直连（彻底杜绝白烧代理额度）\n",
    );
    for d in CN_DIRECT_SUFFIXES {
        traffic_rules.push_str(&format!("  - DOMAIN-SUFFIX,{d},DIRECT\n"));
    }
    // 去掉末尾换行，由模板里的 \n 统一补
    while traffic_rules.ends_with('\n') {
        traffic_rules.pop();
    }

    yaml.push_str(&format!(
        concat!(
            "rule-providers:\n",
            "  anti-ad:\n",
            "    type: http\n",
            "    behavior: domain\n",
            "    format: yaml\n",
            "    url: \"{rule_provider_url}/anti-ad.yaml\"\n",
            "    path: ./rules/anti-ad.yaml\n",
            "    interval: 86400\n",
            "    proxy: DIRECT\n",
            "  cn-domains:\n",
            "    type: http\n",
            "    behavior: domain\n",
            "    format: yaml\n",
            "    url: \"{rule_provider_url}/cn-domains.yaml\"\n",
            "    path: ./rules/cn-domains.yaml\n",
            "    interval: 86400\n",
            "    proxy: DIRECT\n",
            "proxy-groups:\n",
            "  - name: \"🚀 节点选择\"\n",
            "    type: select\n",
            "    proxies: [\"⚡ 晚高峰高速 (TCP)\", \"⚡ 自动测速\", \"🎮 游戏低延迟\", \"♻️ 故障转移\", {members}, DIRECT]\n",
            "  - name: \"⚡ 晚高峰高速 (TCP)\"\n",
            "    type: url-test\n",
            "    url: https://www.gstatic.com/generate_204\n",
            "    interval: 120\n",
            "    tolerance: 30\n",
            "    proxies: [{tcp_members}]\n",
            "  - name: \"🎮 游戏低延迟\"\n",
            "    type: url-test\n",
            "    url: https://www.gstatic.com/generate_204\n",
            "    interval: 60\n",
            "    tolerance: 20\n",
            "    proxies: [{auto_members}]\n",
            "  - name: \"⚡ 自动测速\"\n",
            "    type: url-test\n",
            "    url: https://www.gstatic.com/generate_204\n",
            "    interval: 120\n",
            "    tolerance: 50\n",
            "    proxies: [{auto_members}]\n",
            "  - name: \"♻️ 故障转移\"\n",
            "    type: fallback\n",
            "    url: https://www.gstatic.com/generate_204\n",
            "    interval: 120\n",
            "    proxies: [{tcp_members}]\n",
            "  - name: \"🛡️ 遥测省流拦截\"\n",
            "    type: select\n",
            "    proxies: [REJECT, DIRECT]\n",
            "rules:\n",
            "  # 1. 局域网与本站直连（不走代理、不扣流量）\n",
            "  - DOMAIN-SUFFIX,lain42.top,DIRECT\n",
            "  - DOMAIN-SUFFIX,lilyco42.top,🚀 节点选择\n",
            "  - IP-CIDR,127.0.0.0/8,DIRECT,no-resolve\n",
            "  - IP-CIDR,10.0.0.0/8,DIRECT,no-resolve\n",
            "  - IP-CIDR,172.16.0.0/12,DIRECT,no-resolve\n",
            "  - IP-CIDR,192.168.0.0/16,DIRECT,no-resolve\n",
            "  - IP-CIDR,100.64.0.0/10,DIRECT,no-resolve\n",
            "{traffic_rules}\n",
            "  # 6. 海外游戏低延迟分流\n",
            "  - DOMAIN-SUFFIX,steampowered.com,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,steamcommunity.com,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,riotgames.com,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,valorant.com,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,epicgames.com,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,blizzard.com,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,battle.net,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,ea.com,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,discord.com,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,discord.gg,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,vrchat.com,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,minecraft.net,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,xboxlive.com,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,playstation.net,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,nintendo.net,🎮 游戏低延迟\n",
            "  - DOMAIN-SUFFIX,cn,DIRECT\n",
            "  - GEOIP,CN,DIRECT,no-resolve\n",
            "  - MATCH,🚀 节点选择\n",
        ),
        members = members,
        auto_members = auto_members,
        tcp_members = tcp_members,
        traffic_rules = traffic_rules,
        rule_provider_url = rule_provider_url,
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
    render_singbox_json_with_rules(
        user,
        nodes,
        SubscriptionRenderOptions {
            now_ts,
            speed_limit_mbps,
            rule_provider_url: RULE_PROVIDER_BASE_URL,
        },
    )
}

pub(crate) fn render_singbox_json_with_rules(
    user: &UserRecord,
    nodes: &[NodeRecord],
    options: SubscriptionRenderOptions<'_>,
) -> String {
    let SubscriptionRenderOptions {
        now_ts,
        speed_limit_mbps,
        rule_provider_url,
    } = options;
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
            let extra: serde_json::Value = node
                .extra_json
                .as_deref()
                .and_then(|s| serde_json::from_str(s).ok())
                .unwrap_or_else(|| serde_json::json!({}));
            let effective_uuid = extra
                .get("uuid_override")
                .and_then(|v| v.as_str())
                .map(sanitize_yaml_scalar)
                .filter(|s| !s.is_empty())
                .unwrap_or_else(|| safe_uuid.clone());
            let mut outbound = match node.protocol.as_str() {
                "hysteria2" => {
                    let mut hy2 = serde_json::json!({
                        "type": "hysteria2",
                        "tag": name,
                        "server": host,
                        "server_port": node.port,
                        "password": effective_uuid,
                        "tls": { "enabled": true, "server_name": sni, "alpn": ["h3"], "insecure": true }
                    });
                    if speed_limit_mbps > 0 {
                        if let Some(obj) = hy2.as_object_mut() {
                            obj.insert("up_mbps".to_string(), serde_json::json!(speed_limit_mbps));
                            obj.insert(
                                "down_mbps".to_string(),
                                serde_json::json!(speed_limit_mbps),
                            );
                        }
                    }
                    hy2
                }
                "tuic" => serde_json::json!({
                    "type": "tuic",
                    "tag": name,
                    "server": host,
                    "server_port": node.port,
                    "uuid": effective_uuid,
                    "password": effective_uuid,
                    "congestion_control": "bbr",
                    "zero_rtt_handshake": true,
                    "udp_relay_mode": "native",
                    "tls": { "enabled": true, "server_name": sni, "alpn": ["h3"], "insecure": true }
                }),
                "anytls" => serde_json::json!({
                    "type": "anytls",
                    "tag": name,
                    "server": host,
                    "server_port": node.port,
                    "password": effective_uuid,
                    "tls": { "enabled": true, "server_name": sni, "insecure": true }
                }),
                "vmess" => {
                    let ws_path = extra.get("ws_path").and_then(|v| v.as_str()).unwrap_or("/");
                    let ws_host = extra
                        .get("ws_host")
                        .and_then(|v| v.as_str())
                        .unwrap_or(&sni);
                    let ws_tls = extra
                        .get("ws_tls")
                        .and_then(|v| v.as_bool())
                        .unwrap_or(false);
                    let mut vm = serde_json::json!({
                        "type": "vmess",
                        "tag": name,
                        "server": host,
                        "server_port": node.port,
                        "uuid": effective_uuid,
                        "security": "auto",
                        "alter_id": 0,
                        "transport": {
                            "type": "ws",
                            "path": ws_path,
                            "headers": { "Host": ws_host }
                        }
                    });
                    if ws_tls {
                        if let Some(obj) = vm.as_object_mut() {
                            obj.insert(
                                "tls".to_string(),
                                serde_json::json!({ "enabled": true, "server_name": ws_host }),
                            );
                        }
                    }
                    vm
                }
                "trojan" => serde_json::json!({
                    "type": "trojan",
                    "tag": name,
                    "server": host,
                    "server_port": node.port,
                    "password": effective_uuid,
                    "tls": { "enabled": true, "server_name": sni }
                }),
                _ => {
                    let mut tls = serde_json::json!({
                        "enabled": true,
                        "server_name": sni,
                        "utls": { "enabled": true, "fingerprint": "chrome" }
                    });
                    if let Some(pk) = extra
                        .get("public_key")
                        .and_then(|v| v.as_str())
                        .filter(|s| !s.is_empty())
                    {
                        let sid = extra.get("short_id").and_then(|v| v.as_str()).unwrap_or("");
                        if let Some(obj) = tls.as_object_mut() {
                            obj.insert(
                                "reality".to_string(),
                                serde_json::json!({
                                    "enabled": true,
                                    "public_key": pk,
                                    "short_id": sid
                                }),
                            );
                        }
                    }
                    serde_json::json!({
                        "type": "vless",
                        "tag": name,
                        "server": host,
                        "server_port": node.port,
                        "uuid": effective_uuid,
                        "flow": "xtls-rprx-vision",
                        "tls": tls
                    })
                }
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
    full_outbounds.push(serde_json::json!({ "type": "block", "tag": "block" }));

    let doc = serde_json::json!({
        "log": { "level": "info" },
        "experimental": {
            "cache_file": { "enabled": true, "path": "cache.db" }
        },
        "outbounds": full_outbounds,
        "route": {
            "rule_set": [
                {
                    "tag": "anti-ad",
                    "type": "remote",
                    "format": "source",
                    "url": format!("{rule_provider_url}/anti-ad-singbox.json"),
                    "download_detour": "direct",
                    "update_interval": "24h"
                },
                {
                    "tag": "cn-domains",
                    "type": "remote",
                    "format": "source",
                    "url": format!("{rule_provider_url}/cn-domains-singbox.json"),
                    "download_detour": "direct",
                    "update_interval": "24h"
                }
            ],
            "rules": [
                {
                    "ip_cidr": [
                        "127.0.0.0/8", "10.0.0.0/8", "172.16.0.0/12",
                        "192.168.0.0/16", "100.64.0.0/10"
                    ],
                    "outbound": "direct"
                },
                {
                    "domain_suffix": ["lain42.top"],
                    "outbound": "direct"
                },
                {
                    "domain_suffix": ["lilyco42.top"],
                    "outbound": "proxy"
                },
                {
                    "domain_suffix": TELEMETRY_BLOCK_SUFFIXES,
                    "outbound": "block"
                },
                {
                    "domain_suffix": GOOGLE_PROXY_SUFFIXES,
                    "outbound": "proxy"
                },
                {
                    "rule_set": ["anti-ad"],
                    "outbound": "block"
                },
                {
                    "rule_set": ["cn-domains"],
                    "outbound": "direct"
                },
                {
                    "domain_suffix": CN_DIRECT_SUFFIXES,
                    "outbound": "direct"
                },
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

    fn paid_user() -> UserRecord {
        UserRecord {
            id: 1,
            username: "demo".into(),
            email: "demo@lain42.top".into(),
            uuid: "11111111-2222-3333-4444-555555555555".into(),
            sub_token: "tok_demo".into(),
            plan_name: "标准极速".into(),
            upload_bytes: 0,
            download_bytes: 0,
            total_bytes: 107_374_182_400,
            expire_at: 4_000_000_000,
            enabled: true,
            created_at: 1_700_000_000,
        }
    }

    fn one_node() -> Vec<NodeRecord> {
        vec![NodeRecord {
            id: 1,
            name: "KR".into(),
            region: "KR".into(),
            protocol: "vless".into(),
            host: "kr.example.com".into(),
            port: 443,
            sni: "apple.com".into(),
            latency_ms: 40,
            load_pct: 10,
            multiplier: 1.0,
            enabled: true,
            dialer_proxy: None,
            extra_json: None,
        }]
    }

    #[test]
    fn business_domains_are_never_blocked_or_forced_direct() {
        // 这些是用户真正要走代理的业务域名，误拦截或误直连都会直接影响可用性。
        let must_proxy = [
            "openai.com",
            "chatgpt.com",
            "oaistatic.com",
            "github.com",
            "githubusercontent.com",
            "gemini.google.com",
            "googleapis.com",
            "anthropic.com",
            "claude.ai",
        ];
        for d in must_proxy {
            assert!(
                !TELEMETRY_BLOCK_SUFFIXES.contains(&d),
                "{d} must not be in telemetry block list"
            );
            assert!(
                !CN_DIRECT_SUFFIXES.contains(&d),
                "{d} must not be in CN direct list"
            );
        }
        for d in TELEMETRY_BLOCK_SUFFIXES {
            assert!(
                !CN_DIRECT_SUFFIXES.contains(d),
                "{d} appears in both block and direct lists"
            );
        }
    }

    #[test]
    fn play_store_first_match_is_proxy_before_remote_lists() {
        let yaml = render_clash_yaml(&paid_user(), &one_node(), 1_800_000_000, 0);
        let sb: serde_json::Value = serde_json::from_str(&render_singbox_json(
            &paid_user(),
            &one_node(),
            1_800_000_000,
            0,
        ))
        .unwrap();
        for host in [
            "play.googleapis.com",
            "play.google.com",
            "accounts.google.com",
            "android.clients.google.com",
            "dl.google.com",
            "lh3.googleusercontent.com",
            "play-lh.googleusercontent.com",
            "redirector.gvt1.com",
            "android.apis.google.com",
            "www.gstatic.com",
            "lh3.ggpht.com",
            "services.googleapis.cn",
            "android.com",
            "play-fe.googleapis.com",
        ] {
            let matches = |suffix: &str| host == suffix || host.ends_with(&format!(".{suffix}"));
            let clash = yaml
                .lines()
                .take_while(|l| !l.contains("RULE-SET,"))
                .filter_map(|l| l.trim().strip_prefix("- DOMAIN-SUFFIX,")?.split_once(','))
                .find(|(suffix, _)| matches(suffix));
            assert_eq!(clash.map(|(_, tag)| tag), Some("🚀 节点选择"), "{host}");
            let rule = sb["route"]["rules"]
                .as_array()
                .unwrap()
                .iter()
                .take_while(|r| r.get("rule_set").is_none())
                .find(|r| {
                    r["domain_suffix"]
                        .as_array()
                        .is_some_and(|arr| arr.iter().any(|v| matches(v.as_str().unwrap())))
                });
            assert_eq!(
                rule.and_then(|r| r["outbound"].as_str()),
                Some("proxy"),
                "{host}"
            );
        }
    }

    #[test]
    fn clash_and_singbox_share_traffic_saving_rules() {
        let user = paid_user();
        let nodes = one_node();
        let yaml = render_clash_yaml(&user, &nodes, 1_800_000_000, 0);
        let sb = render_singbox_json(&user, &nodes, 1_800_000_000, 0);

        assert!(yaml.contains("🛡️ 遥测省流拦截"));
        assert!(sb.contains("\"block\""));
        // 社区规则集：Clash 走 rule-provider，sing-box 走远程 rule_set。
        assert!(yaml.contains("rule-providers:"));
        assert!(yaml.contains("RULE-SET,anti-ad,🛡️ 遥测省流拦截"));
        assert!(yaml.contains("https://lain42.top/proxy-studio/rules/anti-ad.yaml"));
        assert!(yaml.contains("RULE-SET,cn-domains,DIRECT"));
        assert!(yaml.contains("https://lain42.top/proxy-studio/rules/cn-domains.yaml"));
        assert!(sb.contains("anti-ad-singbox.json"));
        assert!(sb.contains("cn-domains-singbox.json"));
        assert!(sb.contains("\"rule_set\""));
        assert!(sb.contains("\"cache_file\""));
        let provider_pos = yaml.find("RULE-SET,anti-ad").expect("anti-ad rule");
        let cn_provider_pos = yaml.find("RULE-SET,cn-domains").expect("cn-domains rule");
        let cn_direct_pos = yaml
            .find("DOMAIN-SUFFIX,cn,DIRECT")
            .expect("cn direct rule");
        assert!(
            provider_pos < cn_provider_pos && cn_provider_pos < cn_direct_pos,
            "rule order must be anti-ad -> cn-domains -> explicit CN direct"
        );
        for d in TELEMETRY_BLOCK_SUFFIXES {
            assert!(
                yaml.contains(&format!("DOMAIN-SUFFIX,{d},🛡️ 遥测省流拦截")),
                "clash missing telemetry rule for {d}"
            );
            assert!(
                sb.contains(&format!("\"{d}\"")),
                "sing-box missing telemetry rule for {d}"
            );
        }
        for d in CN_DIRECT_SUFFIXES {
            assert!(
                yaml.contains(&format!("DOMAIN-SUFFIX,{d},DIRECT")),
                "clash missing direct rule for {d}"
            );
            assert!(
                sb.contains(&format!("\"{d}\"")),
                "sing-box missing direct rule for {d}"
            );
        }
        // 业务域名必须落到最终 MATCH / final proxy，而不是被拦截或直连
        assert!(yaml.trim_end().ends_with("MATCH,🚀 节点选择"));
        // 原有基础规则不能因重构丢失
        assert!(yaml.contains("DOMAIN-SUFFIX,cn,DIRECT"));
        assert!(yaml.contains("GEOIP,CN,DIRECT,no-resolve"));
        assert!(yaml.contains("DOMAIN-SUFFIX,lain42.top,DIRECT"));
        assert!(yaml.contains("DOMAIN-SUFFIX,lilyco42.top,🚀 节点选择"));
        let lilyco_proxy_pos = yaml
            .find("DOMAIN-SUFFIX,lilyco42.top,🚀 节点选择")
            .expect("lilyco42 proxy rule");
        assert!(
            lilyco_proxy_pos < cn_provider_pos,
            "lilyco42.top must be routed via proxy before cn-domains DIRECT"
        );
        assert!(sb.contains("\"lilyco42.top\""));
        assert!(sb.contains("\"outbound\": \"proxy\""));
        assert!(yaml.contains("DOMAIN-SUFFIX,steampowered.com,🎮 游戏低延迟"));
        assert!(!yaml.contains("DOMAIN-SUFFIX,openai.com"));
        assert!(!yaml.contains("DOMAIN-SUFFIX,chatgpt.com"));
        assert!(!yaml.contains("DOMAIN-SUFFIX,github.com"));
    }
}
