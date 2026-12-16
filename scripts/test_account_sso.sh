#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
if [ -z "${NODE_PATH:-}" ] && [ -d "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core" ]; then
  export NODE_PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules"
fi
d=$(mktemp -d)
export PROXY_STUDIO_DB=$(mktemp "$d/sso.XXXXXX") PROXY_STUDIO_BIND=127.0.0.1:49384 PROXY_STUDIO_STATIC_DIR="$PWD/web/dist"
export NEXT_PASS=$(openssl rand -hex 16)
export PROXY_STUDIO_ADMIN_TOKEN=$(openssl rand -hex 32) TEST_PASS=$(openssl rand -hex 16)
target/debug/lilyco-proxy-studio >"$d/ssolog" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" || true; rm -rf -- "$d"' EXIT
sleep .6
kill -0 "$pid"
python3 - <<'PY'
import sqlite3,os,hashlib,secrets
salt=secrets.token_hex(16)
h=hashlib.scrypt(os.environ["TEST_PASS"].encode(),salt=salt.encode(),n=16384,r=8,p=1,dklen=64).hex()
with sqlite3.connect(os.environ['PROXY_STUDIO_DB']) as db:
 db.execute("INSERT INTO account_credentials(username,email,password_hash,source,created_at,updated_at) VALUES('buyer','buyer@example.test',?,'legacy',1,1)",('scrypt$'+salt+'$'+h,))
PY
test_script="$PWD/scripts/test_account_sso.cjs"
cd "$d"
node "$test_script"
TEST_LOGOUT_FAILURE=1 node "$test_script"
