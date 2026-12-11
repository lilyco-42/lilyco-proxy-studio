#!/usr/bin/env python3
"""Migrate lain42.top points balances into lilyco42.top.

The old site (billing.db) and the new site (proxy-studio.db) assign different
`users.id` values, so balances are re-mapped through the imported
`account_credentials` table:

  1. old username -> account_credentials.username -> its linked `user_id`
  2. otherwise   -> account_credentials.email -> the single production user
                    with that email

A balance is only written when exactly one target user can be identified.
Shared or missing mappings are reported and skipped rather than guessed, because
crediting the wrong subscriber is worse than leaving the row for a human.

The script is idempotent: a user that already has a `points_accounts` row is
skipped, and a `points_ledger` row with reference `lain42-points:<old_user_id>`
is written so the import is auditable and never applied twice.

Usage:
    python3 scripts/migrate_points.py --source /tmp/billing.db \\
        --target /var/lib/lilyco42-proxy/proxy-studio.db --dry-run

    python3 scripts/migrate_points.py --source /tmp/billing.db \\
        --target /var/lib/lilyco42-proxy/proxy-studio.db
"""

from __future__ import annotations

import argparse
import sqlite3
import sys
import time
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone


@dataclass
class Balance:
    old_user_id: int
    username: str
    email: str
    balance: int
    paid: int
    bonus: int
    non_withdrawable: int


def load_source(path: str) -> list[Balance]:
    conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    conn.row_factory = sqlite3.Row
    rows = conn.execute(
        """SELECT p.user_id, COALESCE(u.username,'') AS username, COALESCE(u.email,'') AS email,
                  p.balance, p.paid_balance, p.bonus_balance, p.non_withdrawable
           FROM points_accounts p LEFT JOIN users u ON u.id = p.user_id
           ORDER BY p.user_id"""
    ).fetchall()
    conn.close()
    return [
        Balance(
            old_user_id=int(r["user_id"]),
            username=(r["username"] or "").strip(),
            email=(r["email"] or "").strip(),
            balance=int(r["balance"]),
            paid=int(r["paid_balance"]),
            bonus=int(r["bonus_balance"]),
            non_withdrawable=int(r["non_withdrawable"]),
        )
        for r in rows
    ]


def resolve(conn: sqlite3.Connection, row: Balance) -> tuple[int | None, str]:
    """Returns (production user id, how it was matched)."""
    name = row.username.lower()
    if name:
        creds = conn.execute(
            "SELECT user_id FROM account_credentials WHERE lower(username)=?1 LIMIT 2",
            (name,),
        ).fetchall()
        if len(creds) == 1 and creds[0][0] is not None:
            return int(creds[0][0]), "credential"

    email = row.email.lower()
    if email:
        users = conn.execute(
            "SELECT id FROM users WHERE lower(trim(email))=?1 LIMIT 2", (email,)
        ).fetchall()
        if len(users) == 1:
            return int(users[0][0]), "email"
    return None, "unmatched"


def create_user(conn: sqlite3.Connection, row: Balance, now: str) -> int | None:
    """Creates the subscription row a legacy account would get on first sign-in.

    A credential with no linked user has never opened a plan on the new site, but
    it can still hold points. Mirrors `resolve_subscription`: reuse the old
    username unless it is taken, then link the credential so sign-in finds it.
    """
    name = row.username.strip()
    if not name:
        return None
    cred = conn.execute(
        "SELECT id FROM account_credentials WHERE lower(username)=?1 AND user_id IS NULL LIMIT 1",
        (name.lower(),),
    ).fetchone()
    if not cred:
        return None
    taken = conn.execute(
        "SELECT 1 FROM users WHERE username=?1", (name,)
    ).fetchone()
    username = f"user_{uuid.uuid4().hex}" if taken else name
    token = f"sub_{uuid.uuid4().hex}"
    cursor = conn.execute(
        """INSERT INTO users(username,email,uuid,sub_token,created_at)
           VALUES (?1,?2,?3,?4,?5)""",
        (username, row.email.lower(), uuid.uuid4().hex, token, int(time.time())),
    )
    user_id = int(cursor.lastrowid)
    conn.execute(
        "UPDATE account_credentials SET user_id=?1, updated_at=?2 WHERE id=?3",
        (user_id, now, cred[0]),
    )
    return user_id


def main() -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--source", required=True, help="old billing.db")
    parser.add_argument("--target", required=True, help="production proxy-studio.db")
    parser.add_argument("--dry-run", action="store_true", help="report only, never write")
    args = parser.parse_args()

    balances = load_source(args.source)
    print(f"[source] {len(balances)} point accounts, "
          f"{sum(b.balance for b in balances)} points total")

    conn = sqlite3.connect(args.target, timeout=10)
    conn.row_factory = sqlite3.Row

    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    written = skipped_existing = skipped_unmatched = conflict = created = 0
    written_points = 0
    report: list[tuple[Balance, int | None, str]] = []

    try:
        for row in balances:
            user_id, how = resolve(conn, row)
            if user_id is None and row.balance > 0:
                if args.dry_run:
                    pending = conn.execute(
                        "SELECT 1 FROM account_credentials"
                        " WHERE lower(username)=?1 AND user_id IS NULL LIMIT 1",
                        (row.username.lower(),),
                    ).fetchone()
                    if pending:
                        user_id, how = -1, "would-create"
                else:
                    user_id = create_user(conn, row, now)
                    if user_id is not None:
                        how = "created"
                        created += 1
            report.append((row, user_id, how))
            if user_id is None:
                skipped_unmatched += 1
                continue
            if row.paid + row.bonus != row.balance:
                print(f"[skip] {row.username or row.old_user_id}: "
                      f"paid {row.paid} + bonus {row.bonus} != balance {row.balance}")
                conflict += 1
                continue
            if user_id > 0:
                existing = conn.execute(
                    "SELECT 1 FROM points_accounts WHERE user_id=?1", (user_id,)
                ).fetchone()
                if existing:
                    skipped_existing += 1
                    continue
            if args.dry_run:
                written += 1
                written_points += row.balance
                continue
            reference = f"lain42-points:{row.old_user_id}"
            conn.execute(
                """INSERT INTO points_accounts
                   (user_id, balance, updated_at, non_withdrawable, paid_balance, bonus_balance)
                   VALUES (?1,?2,?3,?4,?5,?6)""",
                (user_id, row.balance, now, row.non_withdrawable, row.paid, row.bonus),
            )
            conn.execute(
                """INSERT INTO points_ledger
                   (user_id, delta, balance_after, reason, reference, created_at, meta)
                   VALUES (?1,?2,?2,?3,?4,?5,?6)""",
                (
                    user_id,
                    row.balance,
                    "lain42.top 积分迁移",
                    reference,
                    now,
                    f'{{"source":"lain42","old_user_id":{row.old_user_id},'
                    f'"paid_delta":{row.paid},"bonus_delta":{row.bonus}}}',
                ),
            )
            written += 1
            written_points += row.balance
        if not args.dry_run:
            conn.commit()
    except sqlite3.Error as exc:
        conn.rollback()
        print(f"[fail] {exc}", file=sys.stderr)
        return 1
    finally:
        conn.close()

    if args.dry_run:
        print("\n--- mapping detail ---")
        for row, user_id, how in report:
            print(f"  {row.username or row.old_user_id:<24} {row.balance:>7} pts "
                  f"-> user {user_id} ({how})")

    verb = "would write" if args.dry_run else "wrote"
    print(f"\n[done] {verb} {written} accounts / {written_points} points, "
          f"created {created} users, skipped {skipped_existing} existing, "
          f"{skipped_unmatched} unmatched, {conflict} inconsistent")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
