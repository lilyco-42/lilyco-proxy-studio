#!/usr/bin/env python3
"""Replace the retail plan catalog with the five Go / Plus / Pro tiers.

Existing subscribers are untouched: their `users.plan_name`, `total_bytes` and
`expire_at` are snapshots, so retiring a plan only removes it from the shop.

Old plans are disabled rather than deleted, because `orders.plan_code` still
references them and a deleted row would break order history lookups.

Pricing anchor: ¥30 / 220 GB / 30 days, with a volume discount as the tier rises.

    Go        ¥30   220 GB   ¥0.136/GB
    Plus      ¥100  800 GB   ¥0.125/GB
    Pro       ¥200  1800 GB  ¥0.111/GB
    Pro       ¥500  5000 GB  ¥0.100/GB
    Pro       ¥1000 11000 GB ¥0.091/GB

Idempotent: a plan is inserted by `code`, and an existing code is updated in
place so re-running converges instead of duplicating.

Usage:
    python3 scripts/set_plan_catalog.py --target /path/proxy-studio.db --dry-run
    python3 scripts/set_plan_catalog.py --target /path/proxy-studio.db
"""

from __future__ import annotations

import argparse
import sqlite3
import sys

# code, name, tagline, price_cny, traffic_gb, duration_days, speed_limit_mbps, featured
TIERS = [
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
]

NEW_CODES = {tier[0] for tier in TIERS}


def main() -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--target", required=True, help="proxy-studio.db")
    parser.add_argument("--dry-run", action="store_true", help="report only, never write")
    args = parser.parse_args()

    conn = sqlite3.connect(args.target, timeout=10)
    conn.row_factory = sqlite3.Row

    try:
        existing = {
            row["code"]: dict(row) for row in conn.execute("SELECT * FROM plans")
        }
        print(f"[current] {len(existing)} plans: {sorted(existing)}")

        to_disable = [
            code
            for code, plan in existing.items()
            if code not in NEW_CODES and plan["enabled"]
        ]

        for code, name, tagline, price, gb, days, speed, featured in TIERS:
            if code in existing:
                if args.dry_run:
                    print(f"  update {code}: ¥{price:g} / {gb}GB / {days}d")
                    continue
                conn.execute(
                    """UPDATE plans SET name=?,tagline=?,price_cny=?,traffic_gb=?,
                       duration_days=?,speed_limit_mbps=?,featured=?,enabled=1
                       WHERE code=?""",
                    (name, tagline, price, gb, days, speed, featured, code),
                )
                print(f"  updated {code}: ¥{price:g} / {gb}GB / {days}d")
            else:
                if args.dry_run:
                    print(f"  insert {code}: ¥{price:g} / {gb}GB / {days}d")
                    continue
                conn.execute(
                    """INSERT INTO plans
                       (code,name,tagline,price_cny,traffic_gb,duration_days,
                        speed_limit_mbps,featured,enabled)
                       VALUES (?,?,?,?,?,?,?,?,1)""",
                    (code, name, tagline, price, gb, days, speed, featured),
                )
                print(f"  inserted {code}: ¥{price:g} / {gb}GB / {days}d")

        if to_disable:
            print(f"[retire] disabling {len(to_disable)}: {sorted(to_disable)}")
            if not args.dry_run:
                conn.executemany(
                    "UPDATE plans SET enabled=0 WHERE code=?",
                    [(code,) for code in to_disable],
                )
        else:
            print("[retire] nothing to disable")

        if not args.dry_run:
            conn.commit()

        rows = conn.execute(
            "SELECT code,name,price_cny,traffic_gb,duration_days,enabled"
            " FROM plans ORDER BY enabled DESC, price_cny"
        ).fetchall()
        print("\n--- catalog after ---")
        for row in rows:
            state = "on " if row["enabled"] else "off"
            per_gb = row["price_cny"] / row["traffic_gb"] if row["traffic_gb"] else 0
            print(
                f"  [{state}] {row['code']:<14} {row['name']:<6} "
                f"¥{row['price_cny']:<8g} {row['traffic_gb']:>6} GB "
                f"{row['duration_days']:>4}d  ¥{per_gb:.3f}/GB"
            )
    except sqlite3.Error as exc:
        conn.rollback()
        print(f"[fail] {exc}", file=sys.stderr)
        return 1
    finally:
        conn.close()

    verb = "would apply" if args.dry_run else "applied"
    print(f"\n[done] {verb} {len(TIERS)} tiers, retired {len(to_disable)} plans")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
