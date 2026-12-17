#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
d=$(mktemp -d)
export PROXY_STUDIO_DB="$d/test.db" PROXY_STUDIO_BIND=127.0.0.1:49387 PROXY_STUDIO_STATIC_DIR="$PWD/web/dist"
export PROXY_STUDIO_ADMIN_TOKEN=$(openssl rand -hex 32)
unset LILYCO_MOJI_DIRECTORY_KEY LILYCO_MUSIC_DIRECTORY_KEY
target/debug/lilyco-proxy-studio >"$d/server" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" || true; rm -rf -- "$d"' EXIT
sleep .6
kill -0 "$pid"
python3 - "$d/test.db" <<'PYTHON'
import sqlite3,sys
with sqlite3.connect(sys.argv[1]) as db:
    db.execute("INSERT OR IGNORE INTO resource_identities(user_id,subject) SELECT id,'local-demo' FROM users WHERE username='demo'")
PYTHON
node scripts/test_admin_accounts.cjs
node scripts/test_admin_purchases.cjs
