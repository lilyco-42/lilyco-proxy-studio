#!/usr/bin/env python3
"""
lilyco-proxy-studio 全功能实机 E2E 验收脚本
覆盖：健康检查、公告、lain42.top 兼容订阅、节点质量、Xboard V1 / UniProxy、Gzip + Immutable 静态缓存、dialer-proxy 幂等导入。
"""

import argparse
import gzip
import json
import os
import re
import sys
import urllib.error
import urllib.request


def req(url: str, method: str = "GET", headers: dict | None = None, body=None):
    h = dict(headers or {})
    data = None
    if body is not None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        h["Content-Type"] = "application/json"
    r = urllib.request.Request(url, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(r, timeout=20) as resp:
            raw = resp.read()
            if resp.headers.get("content-encoding", "").lower() == "gzip":
                raw = gzip.decompress(raw)
            return resp.status, dict(resp.headers), raw.decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read().decode("utf-8", errors="replace")


def check(name: str, cond: bool, detail: str = ""):
    status = "PASS" if cond else "FAIL"
    print(f"  [{status}] {name}" + (f" ({detail})" if detail else ""))
    if not cond:
        raise AssertionError(f"Check failed: {name} {detail}")


def main() -> int:
    ap = argparse.ArgumentParser(description="lilyco-proxy-studio 全功能 E2E 实机验收")
    ap.add_argument("--base", default="http://127.0.0.1:4820", help="目标服务地址")
    ap.add_argument("--admin-token", default=os.environ.get("PROXY_STUDIO_ADMIN_TOKEN", ""), help="可选管理员 Token")
    args = ap.parse_args()
    base = args.base.rstrip("/")

    print(f"=== 开始全功能 E2E 验收: {base} ===")

    # 1. 基础健康 & OpenAPI
    st, _, _ = req(f"{base}/health")
    check("GET /health", st == 200, f"HTTP {st}")
    st, _, body = req(f"{base}/openapi.json")
    check("GET /openapi.json", st == 200 and '"openapi"' in body, f"HTTP {st}")

    # 2. 公告 & 节点质量 (lain42.top 兼容)
    st, _, body = req(f"{base}/api/announcements")
    ann = json.loads(body) if st == 200 else {}
    check("GET /api/announcements", st == 200 and ann.get("ok") is True, f"count={len(ann.get('data', []))}")

    st, _, body = req(f"{base}/api/proxy/quality")
    q = json.loads(body) if st == 200 else {}
    check("GET /api/proxy/quality", st == 200 and q.get("ok") is True and len(q.get("nodes", [])) >= 1, f"nodes={len(q.get('nodes', []))}")

    st, _, _ = req(f"{base}/studio/api/proxy/quality")
    check("GET /studio/api/proxy/quality", st == 200, f"HTTP {st}")

    # 3. 多格式订阅 + lain42.top 老路径兼容
    for path, expect in [
        ("/sub/demo_token_2026", "♻️ 故障转移"),
        ("/studio/api/sub/demo_token_2026/clash", "⚡ 自动测速"),
        ("/api/sub/demo_token_2026/singbox", '"outbounds"'),
        ("/api/sub/demo_token_2026/karing", ""),
        ("/panel/api/sub/demo_token_2026", ""),
    ]:
        st, hdrs, body = req(f"{base}{path}")
        hdrs_l = {k.lower(): v for k, v in hdrs.items()}
        ui = hdrs_l.get("subscription-userinfo", "")
        ok = st == 200 and "upload=" in ui and "total=" in ui and (not expect or expect in body)
        check(f"GET {path}", ok, f"HTTP {st}, userinfo={ui}")

    # 4. Xboard V1 & UniProxy 鉴权
    st, _, _ = req(f"{base}/api/v1/guest/comm/config")
    check("GET /api/v1/guest/comm/config", st == 200, f"HTTP {st}")
    st, _, _ = req(f"{base}/api/v1/guest/plan/fetch")
    check("GET /api/v1/guest/plan/fetch", st == 200, f"HTTP {st}")
    st, _, _ = req(f"{base}/api/v1/client/subscribe?token=demo_token_2026")
    check("GET /api/v1/client/subscribe", st == 200, f"HTTP {st}")
    st, _, _ = req(f"{base}/api/v1/server/UniProxy/user")
    check("GET /api/v1/server/UniProxy/user (unauth rejected)", st == 401, f"HTTP {st}")

    # 5. 前端 Gzip + Immutable 长缓存头实测
    st, _, html = req(f"{base}/")
    check("GET / (SPA HTML)", st == 200 and "/assets/" in html, f"HTTP {st}")
    m = re.search(r'(/assets/[^"\']+\.js)', html)
    check("Locate main JS bundle", m is not None, m.group(1) if m else "missing")
    js_path = m.group(1)
    r = urllib.request.Request(f"{base}{js_path}", headers={"Accept-Encoding": "gzip"})
    with urllib.request.urlopen(r, timeout=20) as resp:
        raw_compressed = resp.read()
        ce = resp.headers.get("content-encoding", "").lower()
        cc = resp.headers.get("cache-control", "").lower()
        check(
            f"GET {js_path} (Gzip + Immutable)",
            resp.status == 200 and ce == "gzip" and "immutable" in cc and "max-age=31536000" in cc,
            f"encoding={ce}, compressed={len(raw_compressed)}B, cache-control={cc}",
        )

    # 6. 管理员侧：UniProxy + dialer-proxy 幂等导入与清理
    if args.admin_token:
        st, _, body = req(f"{base}/api/v1/server/UniProxy/user?token={args.admin_token}")
        check("GET /api/v1/server/UniProxy/user (auth)", st == 200 and '"users"' in body, f"HTTP {st}")

        test_node = [{
            "name": "🧪 E2E 跳板测试节点",
            "type": "anytls",
            "server": "198.51.100.42",
            "port": 26983,
            "sni": "www.bing.com",
            "dialer-proxy": "🇺🇸 RackNerd LA · Hysteria2",
        }]
        ah = {"X-Admin-Token": args.admin_token}
        st1, _, b1 = req(f"{base}/api/v1/admin/nodes/import-extras", "POST", ah, test_node)
        v1 = json.loads(b1)
        check("POST /api/v1/admin/nodes/import-extras (1st)", st1 == 200 and v1.get("inserted") == 1, b1[:100])
        node_id = v1["data"][0]["id"]

        st2, _, b2 = req(f"{base}/api/v1/admin/nodes/import-extras", "POST", ah, test_node)
        v2 = json.loads(b2)
        check("POST /api/v1/admin/nodes/import-extras (idempotent 2nd)", st2 == 200 and v2.get("inserted") == 0 and v2.get("updated") == 1)

        _, _, clash_yaml = req(f"{base}/studio/api/sub/demo_token_2026/clash")
        check("Clash YAML emits dialer-proxy", 'dialer-proxy: "🇺🇸 RackNerd LA · Hysteria2"' in clash_yaml)

        _, _, sb_json = req(f"{base}/api/sub/demo_token_2026/singbox")
        check("sing-box JSON emits detour", '"detour": "🇺🇸 RackNerd LA · Hysteria2"' in sb_json)

        # 清理测试节点，保持环境整洁
        st_del, _, _ = req(f"{base}/api/v1/admin/nodes/{node_id}", "DELETE", ah)
        check("DELETE E2E test node (cleanup)", st_del == 200, f"id={node_id}")

    print("\n🎉 所有 E2E 功能验收项 100% PASS!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
