#!/usr/bin/env python3
"""Import lain42.top / dev.lain42.top username+password accounts into lilyco42.top.

Reads `studio_users` from the old portal database (scrypt hashes are reused as-is,
since both sides use Python-compatible `hashlib.scrypt`), and writes rows into the
production `account_credentials` table. Rows whose hash cannot be verified without the
old portal secret (the legacy HMAC format) are skipped and must sign in with an email
code instead.

The script is idempotent: an existing credential with the same username is left alone,
and an existing subscription is linked by email only when that email maps to exactly one
user (shared addresses are never auto-linked).

Usage:
    # Dry run against local copies (dev.db first so newer passwords win over billing.db)
    python3 scripts/import_password_accounts.py --source /tmp/dev-copy2.db \
        --source /tmp/billing.db --target /tmp/proxy-copy.db --dry-run

    # Real import (run on the production host, DB path is local there)
    python3 scripts/import_password_accounts.py \
        --source /tmp/dev-copy2.db \
        --target /var/lib/lilyco42-proxy/proxy-studio.db
"""

from __future__ import annotations

import argparse
import sqlite3
import sys
import time
from dataclasses import dataclass


@dataclass
class Account:
    username: str
    email: str
    password_hash: str


def load_source(path: str) -> tuple[list[Account], set[str]]:
    """Reads dev.lain42.top `studio_users` or lain42.top billing `users`."""
    conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    tables = {row[0] for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    if "studio_users" in tables:
        query = "SELECT username, email, password_hash FROM studio_users ORDER BY id"
    elif "users" in tables and "pass_salt" in {r[1] for r in conn.execute("PRAGMA table_info(users)")}:
        # The billing service stores the same Python scrypt output split into two columns.
        query = "SELECT username, email, 'scrypt$' || pass_salt || '$' || pass_hash FROM users ORDER BY id"
    else:
        conn.close()
        raise SystemExit(f"[fail] {path}: no studio_users or billing users table")
    rows = conn.execute(query).fetchall()
    conn.close()
    accounts: list[Account] = []
    seen = {(row[0] or "").strip().lower() for row in rows}
    for username, email, password_hash in rows:
        username = (username or "").strip()
        email = (email or "").strip()
        password_hash = (password_hash or "").strip()
        if not username or not password_hash:
            continue
        # Only scrypt hashes are portable; the legacy portal HMAC needs a secret we
        # deliberately do not copy.
        if not password_hash.startswith("scrypt$"):
            continue
        accounts.append(Account(username=username, email=email, password_hash=password_hash))
    return accounts, seen


def ensure_tables(conn: sqlite3.Connection) -> None:
    conn.execute(
        """CREATE TABLE IF NOT EXISTS account_credentials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            email TEXT NOT NULL DEFAULT '',
            password_hash TEXT NOT NULL,
            user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
            source TEXT NOT NULL DEFAULT 'local',
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL
        )"""
    )
    conn.execute("CREATE INDEX IF NOT EXISTS account_credentials_email ON account_credentials(email)")


def linkable_user(conn: sqlite3.Connection, email: str) -> int | None:
    """Returns the user id when the email maps to exactly one unclaimed subscription."""
    email = email.strip().lower()
    if not email:
        return None
    rows = conn.execute(
        "SELECT id FROM users WHERE lower(trim(email))=? LIMIT 2", (email,)
    ).fetchall()
    if len(rows) != 1:
        return None
    user_id = rows[0][0]
    # `user_id` is unique, so a subscription can be claimed by only one credential.
    taken = conn.execute(
        "SELECT 1 FROM account_credentials WHERE user_id=? LIMIT 1", (user_id,)
    ).fetchone()
    return None if taken else user_id


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--source", required=True, action="append",
                        help="dev.lain42.top dev.db or lain42.top billing.db; repeat to merge, first wins")
    parser.add_argument("--target", required=True, help="production proxy-studio.db")
    parser.add_argument("--dry-run", action="store_true", help="report only, never write")
    args = parser.parse_args()

    # An earlier source owns its usernames even when its hash is not portable, so an
    # older billing.db password never revives an account changed on dev.lain42.top.
    accounts: list[Account] = []
    owned: set[str] = set()
    for path in args.source:
        loaded, seen = load_source(path)
        accounts += [a for a in loaded if a.username.lower() not in owned]
        owned |= seen
    print(f"[source] {len(accounts)} portable scrypt accounts")

    conn = sqlite3.connect(args.target, timeout=10)
    conn.row_factory = sqlite3.Row
    if not args.dry_run:
        ensure_tables(conn)

    has_table = conn.execute(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='account_credentials'"
    ).fetchone()
    existing = (
        {
            row["username"].strip().lower()
            for row in conn.execute("SELECT username FROM account_credentials")
        }
        if has_table
        else set()
    )

    now = int(time.time())
    inserted = skipped = linked = 0
    try:
        for account in accounts:
            key = account.username.lower()
            if key in existing:
                skipped += 1
                continue
            user_id = linkable_user(conn, account.email) if has_table or not args.dry_run else None
            if args.dry_run:
                print(f"  would import {account.username!r} <{account.email or '-'}> -> user {user_id}")
                existing.add(key)
                inserted += 1
                if user_id:
                    linked += 1
                continue
            conn.execute(
                """INSERT INTO account_credentials
                   (username, email, password_hash, user_id, source, created_at, updated_at)
                   VALUES (?, ?, ?, ?, 'lain42', ?, ?)""",
                (account.username, account.email, account.password_hash, user_id, now, now),
            )
            existing.add(key)
            inserted += 1
            if user_id:
                linked += 1
        if not args.dry_run:
            conn.commit()
    except sqlite3.Error as exc:
        conn.rollback()
        print(f"[fail] {exc}", file=sys.stderr)
        return 1
    finally:
        conn.close()

    verb = "would import" if args.dry_run else "imported"
    print(f"[done] {verb} {inserted}, skipped {skipped} existing, linked {linked} to subscriptions")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
