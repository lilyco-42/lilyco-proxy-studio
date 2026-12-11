package top.lilyco42.proxy;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

final class ProfileClient {
    static final String ORIGIN = "https://lilyco42.top";
    private static final String AUTO = "lilyco-auto";
    private static final String DIRECT = "lilyco-direct";
    private static final Set<String> TYPES = new HashSet<>(Arrays.asList("vless", "vmess", "trojan", "hysteria2", "tuic", "anytls", "shadowsocks"));

    static boolean validToken(String value) {
        return value != null && value.matches("[A-Za-z0-9_-]{8,256}");
    }

    static String download(String token) throws Exception {
        if (!validToken(token)) throw new IOException("Invalid subscription session");
        HttpURLConnection http = (HttpURLConnection) URI.create(ORIGIN + "/sub/" + token + "?format=singbox").toURL().openConnection();
        http.setInstanceFollowRedirects(false);
        http.setConnectTimeout(12000);
        http.setReadTimeout(12000);
        http.setRequestProperty("Accept", "application/json");
        http.setRequestProperty("User-Agent", "Lilyco-Proxy-Android/0.1.1");
        try {
            if (http.getResponseCode() != 200) throw new IOException("Subscription request failed");
            try (var input = http.getInputStream(); var output = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192];
                int length;
                while ((length = input.read(buffer)) != -1) {
                    if (output.size() + length > 1024 * 1024) throw new IOException("Subscription is too large");
                    output.write(buffer, 0, length);
                }
                return config(new JSONObject(output.toString(StandardCharsets.UTF_8.name())));
            }
        } finally {
            http.disconnect();
        }
    }

    static String config(JSONObject subscription) throws Exception {
        JSONArray source = subscription.getJSONArray("outbounds");
        JSONArray names = new JSONArray();
        JSONArray nodes = new JSONArray();
        var seen = new HashSet<>(Arrays.asList(AUTO, DIRECT));
        nodes.put(new JSONObject().put("type", "urltest").put("tag", AUTO).put("outbounds", names)
            .put("url", "https://www.gstatic.com/generate_204").put("interval", "3m"));
        for (int index = 0; index < source.length(); index++) {
            JSONObject node = source.optJSONObject(index);
            if (node == null || !TYPES.contains(node.optString("type"))) continue;
            String tag = node.getString("tag");
            int port = node.getInt("server_port");
            if (tag.isEmpty() || node.getString("server").isEmpty() || port < 1 || port > 65535 || !seen.add(tag)) {
                throw new IOException("Invalid subscription node");
            }
            names.put(tag);
            nodes.put(copyNode(node));
        }
        if (names.length() == 0) throw new IOException("No active subscription nodes");
        nodes.put(new JSONObject().put("type", "direct").put("tag", DIRECT));

        JSONObject tun = new JSONObject().put("type", "tun").put("tag", "lilyco-tun")
            .put("address", new JSONArray().put("172.19.0.1/30").put("fdfe:dcba:9876::1/126"))
            .put("auto_route", true).put("strict_route", true).put("stack", "gvisor");
        JSONObject localDns = new JSONObject().put("type", "local").put("tag", "bootstrap");
        JSONObject tunnelDns = new JSONObject().put("type", "https").put("tag", "tunnel-dns")
            .put("server", "1.1.1.1").put("detour", AUTO);
        JSONArray rules = new JSONArray()
            .put(new JSONObject().put("action", "sniff"))
            .put(new JSONObject().put("protocol", "dns").put("action", "hijack-dns"));
        return new JSONObject()
            .put("log", new JSONObject().put("level", "warn"))
            .put("inbounds", new JSONArray().put(tun))
            .put("outbounds", nodes)
            .put("dns", new JSONObject().put("servers", new JSONArray().put(localDns).put(tunnelDns)).put("final", "tunnel-dns"))
            .put("route", new JSONObject().put("default_domain_resolver", "bootstrap").put("rules", rules).put("final", AUTO))
            .toString();
    }

    private static JSONObject copyNode(JSONObject original) throws Exception {
        JSONObject node = pick(original, "type", "tag", "server", "server_port", "uuid", "password", "flow",
            "security", "alter_id", "congestion_control", "zero_rtt_handshake", "udp_relay_mode",
            "up_mbps", "down_mbps", "method", "detour");
        JSONObject tls = original.optJSONObject("tls");
        if (tls != null) {
            JSONObject options = pick(tls, "enabled", "server_name", "alpn", "insecure");
            if (tls.optJSONObject("reality") != null) options.put("reality", pick(tls.getJSONObject("reality"), "enabled", "public_key", "short_id"));
            if (tls.optJSONObject("utls") != null) options.put("utls", pick(tls.getJSONObject("utls"), "enabled", "fingerprint"));
            node.put("tls", options);
        }
        JSONObject transport = original.optJSONObject("transport");
        if (transport != null && "ws".equals(transport.optString("type"))) {
            JSONObject options = pick(transport, "type", "path");
            if (transport.optJSONObject("headers") != null) options.put("headers", pick(transport.getJSONObject("headers"), "Host"));
            node.put("transport", options);
        }
        return node;
    }

    private static JSONObject pick(JSONObject input, String... keys) throws Exception {
        JSONObject result = new JSONObject();
        for (String key : keys) if (input.has(key)) result.put(key, input.get(key));
        return result;
    }
}
