#!/usr/bin/env bash
# ==============================================================================
# Multi-PEM Distributed SSH Cursor Worker Fleet Deployer
#
# Deploys the stateless `serverless/cursor-gen-fn/app.py` worker across N VPS
# nodes using their respective SSH .pem keys (~/.ssh/config or explicit host:pem),
# installs a minimal systemd service on port 18890, and verifies /healthz.
#
# Usage:
#   CURSOR_WORKER_SECRET=... VERTEX_RELAY_SECRET=... \
#     bash scripts/deploy-cursor-workers.sh lain42-kr:ap-northeast-2 gcp-us-free-1:us-west1
# ==============================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_SRC="$ROOT/serverless/cursor-gen-fn/app.py"
PORT="${WORKER_PORT:-18890}"
VERTEX_URL="${VERTEX_RELAY_URL:-https://lilyco-vertex-relay-r45ccy5xzq-uc.a.run.app/v1/images/generations}"

if [ -z "${CURSOR_WORKER_SECRET:-}" ] || [ -z "${VERTEX_RELAY_SECRET:-}" ]; then
  echo "ERROR: set CURSOR_WORKER_SECRET and VERTEX_RELAY_SECRET in env (never commit secrets)" >&2
  exit 1
fi
if [ "$#" -lt 1 ]; then
  echo "Usage: $0 <ssh_host[:region]> [ssh_host2[:region] ...]" >&2
  exit 1
fi

deploy_one() {
  local spec="$1"
  local host="${spec%%:*}"
  local region="${spec#*:}"
  if [ "$region" = "$host" ]; then region="edge"; fi
  local node_id="ssh-${host}"

  echo "[deploy-worker] >>> Deploying $node_id ($region) via SSH PEM ..."
  ssh -o ConnectTimeout=8 -o BatchMode=yes "$host" "sudo mkdir -p /opt/lilyco-cursor-worker /etc/lilyco-cursor-worker"
  scp -q -o ConnectTimeout=8 "$APP_SRC" "$host:/tmp/lilyco_cursor_worker_app.py"

  ssh -o ConnectTimeout=8 -o BatchMode=yes "$host" "sudo bash -s" <<EOF
set -euo pipefail
mv /tmp/lilyco_cursor_worker_app.py /opt/lilyco-cursor-worker/app.py
chmod 0755 /opt/lilyco-cursor-worker/app.py
if ! python3 -c "import PIL" >/dev/null 2>&1; then
  if command -v apt-get >/dev/null 2>&1; then
    DEBIAN_FRONTEND=noninteractive apt-get update -qq && apt-get install -y -qq python3-pil
  elif command -v dnf >/dev/null 2>&1; then
    dnf install -y -q python3-pillow
  elif command -v pip3 >/dev/null 2>&1; then
    pip3 install --break-system-packages -q Pillow
  fi
fi

cat > /etc/lilyco-cursor-worker/worker.env <<'ENVEOF'
PORT=${PORT}
WORKER_NODE_ID=${node_id}
WORKER_REGION=${region}
WORKER_MODE=ssh_pem_worker
WORKER_MAX_CONCURRENCY=2
CURSOR_WORKER_SECRET=${CURSOR_WORKER_SECRET}
VERTEX_RELAY_URL=${VERTEX_URL}
VERTEX_RELAY_SECRET=${VERTEX_RELAY_SECRET}
ENVEOF
chmod 0600 /etc/lilyco-cursor-worker/worker.env

cat > /etc/systemd/system/lilyco-cursor-worker.service <<'SVCEOF'
[Unit]
Description=Lilyco Distributed Cursor AI Generation Worker
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
EnvironmentFile=/etc/lilyco-cursor-worker/worker.env
ExecStart=/usr/bin/python3 /opt/lilyco-cursor-worker/app.py
Restart=always
RestartSec=2
MemoryMax=384M

[Install]
WantedBy=multi-user.target
SVCEOF

systemctl daemon-reload
systemctl enable --now lilyco-cursor-worker.service
systemctl restart lilyco-cursor-worker.service
sleep 1
curl -fsS "http://127.0.0.1:${PORT}/healthz"
echo ""
EOF
  echo "[deploy-worker] <<< OK $node_id"
}

for target in "$@"; do
  deploy_one "$target"
done
