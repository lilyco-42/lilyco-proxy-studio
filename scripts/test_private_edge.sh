#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../web/private"
export WRANGLER_SEND_METRICS=false
node prepare.mjs
../../community/node_modules/.bin/wrangler deploy --dry-run --outdir generated/bundle
node --test ./*.test.mjs
