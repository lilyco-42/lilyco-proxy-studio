#!/usr/bin/env python3
"""
lain42.top -> lilyco-proxy-studio 幂等平滑迁移脚本（默认 --dry-run，绝不破坏原数据）

核心特性：
  1. 默认 --dry-run 干跑核对：输出总节点数、带 dialer-proxy 跳板节点数、总用户数、总剩余流量 GB
  2. 严格保留老用户 sub_token 与 uuid：老用户 Clash / Karing / Shadowrocket 订阅链接零感知不断线
  3. 幂等导入：重复执行绝不产生重复节点或重复用户
  4. 支持 --announce "标题|正文"：迁移前自动发布置顶公告，保障透明度与稳定性
  5. 支持 --verify：导入后抽检老用户 /studio/api/sub/{token}/clash 与 /api/proxy/quality 可达性
"""

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path


def http_json(url: str, method: str = "GET", token: str | None = None, payload=None):
    data = None
    headers = {"Accept": "application/json"}
    if token:
        headers["X-Admin-Token"] = token
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.status, json.loads(resp.read().decode("utf-8"))


def load_json_array(path: str | None, label: str) -> list[dict]:
    if not path:
        return []
    p = Path(path)
    if not p.exists():
        raise SystemExit(f"[FAIL] {label} 文件不存在: {p}")
    raw = json.loads(p.read_text(encoding="utf-8"))
    if not isinstance(raw, list):
        raise SystemExit(f"[FAIL] {label} 必须是 JSON 数组: {p}")
    return raw


def summarize(nodes: list[dict], users: list[dict]) -> None:
    dialer_count = sum(1 for n in nodes if n.get("dialer-proxy") or n.get("dialer_proxy"))
    total_rem_bytes = 0
    for u in users:
        used = max(0, int(u.get("upload_bytes", 0))) + max(0, int(u.get("download_bytes", 0)))
        limit = max(0, int(u.get("total_bytes", 0)))
        total_rem_bytes += max(0, limit - used)

    print("=== lain42.top 迁移预检汇总 ===")
    print(f"  待迁移节点数         : {len(nodes)} (其中带 dialer-proxy 跳板: {dialer_count})")
    print(f"  待迁移老用户数       : {len(users)}")
    print(f"  老用户总剩余流量     : {total_rem_bytes / (1024 ** 3):.2f} GB")


def main() -> int:
    ap = argparse.ArgumentParser(description="lain42.top -> lilyco-proxy-studio 幂等平滑迁移工具")
    ap.add_argument("--extras-json", help="proxy-extras.json / lain42-nodes.json 路径")
    ap.add_argument("--users-json", help="老站用户导出 JSON 路径")
    ap.add_argument("--target", default="http://127.0.0.1:4820", help="目标 lilyco-proxy-studio 地址")
    ap.add_argument("--admin-token", default=os.environ.get("PROXY_STUDIO_ADMIN_TOKEN", ""), help="管理员 Token")
    ap.add_argument("--announce", default="", help="迁移前置顶公告，格式: 标题|正文")
    ap.add_argument("--apply", action="store_true", help="真正执行写入（默认仅 --dry-run 核对）")
    ap.add_argument("--verify", action="store_true", help="写入后抽检老用户 /studio/api/sub/{token}/clash")
    args = ap.parse_args()

    nodes = load_json_array(args.extras_json, "nodes")
    users = load_json_array(args.users_json, "users")
    summarize(nodes, users)

    if not args.apply:
        print("\n[DRY-RUN] 干跑模式未写入任何数据。核对无误后请加 --apply 执行正式幂等导入。")
        return 0

    if not args.admin_token:
        raise SystemExit("[FAIL] --apply 需要提供 --admin-token 或环境变量 PROXY_STUDIO_ADMIN_TOKEN")

    base = args.target.rstrip("/")

    # 1. 可选：先发置顶公告，让老用户提前知情
    if args.announce:
        parts = args.announce.split("|", 1)
        title = parts[0].strip()
        body = parts[1].strip() if len(parts) > 1 else title
        code, res = http_json(
            f"{base}/api/v1/admin/announcements",
            method="POST",
            token=args.admin_token,
            payload={"title": title, "body": body, "level": "info", "pinned": True},
        )
        print(f"[OK] 已发布置顶公告 (HTTP {code}): {title}")

    # 2. 幂等导入节点（支持 dialer-proxy）
    if nodes:
        code, res = http_json(
            f"{base}/api/v1/admin/nodes/import-extras",
            method="POST",
            token=args.admin_token,
            payload=nodes,
        )
        print(
            f"[OK] 节点导入完成 (HTTP {code}): inserted={res.get('inserted')}, "
            f"updated={res.get('updated')}, total={res.get('total')}"
        )

    # 3. 幂等导入老用户（保留原 sub_token & uuid）
    if users:
        code, res = http_json(
            f"{base}/api/v1/admin/users/import-legacy",
            method="POST",
            token=args.admin_token,
            payload=users,
        )
        print(
            f"[OK] 老用户导入完成 (HTTP {code}): inserted={res.get('inserted')}, "
            f"skipped={res.get('skipped')}, total_remaining_gb={res.get('total_remaining_gb')} GB"
        )

    # 4. 验证兼容接口可达性
    if args.verify:
        q_code, q_res = http_json(f"{base}/api/proxy/quality")
        print(f"[VERIFY] /api/proxy/quality -> HTTP {q_code}, nodes={len(q_res.get('nodes', []))}")
        for u in users[:3]:
            tok = u.get("sub_token")
            if not tok:
                continue
            sub_url = f"{base}/studio/api/sub/{tok}/clash"
            with urllib.request.urlopen(sub_url, timeout=10) as r:
                ui = r.headers.get("subscription-userinfo", "")
                print(f"[VERIFY] {sub_url} -> HTTP {r.status}, Subscription-Userinfo: {ui}")

    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except urllib.error.HTTPError as e:
        print(f"[FAIL] HTTP {e.code}: {e.read().decode('utf-8', errors='replace')}", file=sys.stderr)
        raise SystemExit(1)
