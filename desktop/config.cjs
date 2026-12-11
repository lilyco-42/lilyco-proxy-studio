const PORTAL_ORIGIN = "https://lilyco42.top";
const PROTOCOLS = new Set(["vless", "vmess", "trojan", "hysteria2", "tuic", "anytls", "shadowsocks"]);
const AUTO_TAG = "lilyco-auto";
const DIRECT_TAG = "lilyco-direct";

function pick(value, keys) {
  return Object.fromEntries(keys.filter((key) => Object.hasOwn(value, key)).map((key) => [key, value[key]]));
}

function proxyNode(value) {
  const node = pick(value, [
    "type", "tag", "server", "server_port", "uuid", "password", "flow", "security", "alter_id",
    "congestion_control", "zero_rtt_handshake", "udp_relay_mode", "up_mbps", "down_mbps",
    "method", "detour",
  ]);
  if (value.tls && typeof value.tls === "object") {
    node.tls = pick(value.tls, ["enabled", "server_name", "alpn", "insecure"]);
    if (value.tls.reality) node.tls.reality = pick(value.tls.reality, ["enabled", "public_key", "short_id"]);
    if (value.tls.utls) node.tls.utls = pick(value.tls.utls, ["enabled", "fingerprint"]);
  }
  if (value.transport?.type === "ws") {
    node.transport = pick(value.transport, ["type", "path"]);
    const host = value.transport.headers?.Host;
    if (typeof host === "string") node.transport.headers = { Host: host };
  }
  return node;
}

function readNodes(subscription) {
  if (!Array.isArray(subscription?.outbounds)) throw new Error("订阅配置格式无效。");
  const entries = subscription.outbounds.filter((node) => node && PROTOCOLS.has(node.type)
    && typeof node.tag === "string" && node.tag
    && typeof node.server === "string" && node.server
    && Number.isInteger(node.server_port) && node.server_port >= 1 && node.server_port <= 65535);
  if (!entries.length) throw new Error("当前订阅没有可用节点，请在「套餐与充值」检查服务状态。");
  const seen = new Set([AUTO_TAG, DIRECT_TAG]);
  for (const node of entries) {
    if (seen.has(node.tag)) throw new Error("订阅中存在重名节点，请联系支持。");
    seen.add(node.tag);
  }
  return entries.map(proxyNode);
}

function buildConfig(subscription, port) {
  const nodes = readNodes(subscription);
  return {
    log: { level: "warn", timestamp: true },
    dns: { servers: [{ type: "local", tag: "lilyco-dns" }], final: "lilyco-dns" },
    inbounds: [{ type: "mixed", tag: "lilyco-local", listen: "127.0.0.1", listen_port: port }],
    outbounds: [
      { type: "urltest", tag: AUTO_TAG, outbounds: nodes.map((node) => node.tag), url: "https://www.gstatic.com/generate_204", interval: "3m" },
      ...nodes,
      { type: "direct", tag: DIRECT_TAG },
    ],
    route: {
      default_domain_resolver: "lilyco-dns",
      rules: [{ domain_suffix: ["lilyco42.top", "lain42.top"], outbound: DIRECT_TAG }],
      final: AUTO_TAG,
    },
  };
}

async function fetchSubscription(token) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{8,256}$/.test(token)) {
    throw new Error("请先在「我的订阅」登录 Lilyco 账户。");
  }
  const url = new URL(`/sub/${encodeURIComponent(token)}?format=singbox`, PORTAL_ORIGIN);
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    headers: { Accept: "application/json", "User-Agent": "Lilyco-Proxy-Desktop/0.1.0" },
  }).catch(() => { throw new Error("无法连接 Lilyco 订阅服务，请稍后重试。"); });
  if (response.status === 401 || response.status === 404) throw new Error("订阅登录已失效，请重新登录。");
  if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("暂时无法读取订阅，请检查网络和套餐状态。");
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > 1024 * 1024) throw new Error("订阅配置超出客户端可处理的大小。");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

module.exports = { PORTAL_ORIGIN, buildConfig, fetchSubscription };
