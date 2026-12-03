#!/usr/bin/env bash
# ==============================================================================
# lain42.top + dev.lain42.top 全量数据库安全在线备份 -> 本地滚动留存 + 夸克网盘 (kuake CLI)
#
# 安全保障：
#   1. 标准 SQLite 库优先使用 sqlite3 online backup API；Turso/libSQL WAL 库自动打包 .db + .db-wal + .db-shm（绝不阻塞）
#   2. 同时备份 lain42.top (billing.db, proxpanel.db, marketing.db) 与 dev.lain42.top (dev.db, lilyco-relay.db)
#   3. 生成 SHA-256 校验文件，本地留存 14 天
#   4. 自动通过 /home/lilyco/.config/kuake/run.sh 上传至夸克网盘 /Lain42-DB-Backups/
# ==============================================================================
set -euo pipefail

export HOME="/home/lilyco"
KUAKE_RUN="/home/lilyco/.config/kuake/run.sh"
BACKUP_ROOT="/home/lilyco/backups/lain42-dbs"
REMOTE_DIR="/Lain42-DB-Backups"
TS="$(date +%Y%m%d-%H%M%S)"
STAGE_DIR="$(mktemp -d)"
trap 'rm -rf "$STAGE_DIR"' EXIT

mkdir -p "$BACKUP_ROOT" "$STAGE_DIR/lain42-prod" "$STAGE_DIR/lain42-dev"

snapshot_sqlite_online() {
  local host="$1"
  local remote_db="$2"
  local out_file="$3"
  echo "[backup] online-backup ${host}:${remote_db} ..."
  ssh -o BatchMode=yes -o ConnectTimeout=10 "$host" "python3 - <<'PY'
import os, sqlite3, sys, tempfile
src_path = '${remote_db}'
if not os.path.exists(src_path):
    sys.exit(0)
tmp = tempfile.NamedTemporaryFile(delete=False, suffix='.db')
tmp.close()
try:
    src = sqlite3.connect(src_path, timeout=3)
    dst = sqlite3.connect(tmp.name)
    src.backup(dst)
    dst.close()
    src.close()
    with open(tmp.name, 'rb') as f:
        sys.stdout.buffer.write(f.read())
finally:
    if os.path.exists(tmp.name):
        os.remove(tmp.name)
PY" > "$out_file"
  if [[ -s "$out_file" ]]; then
    echo "[ok]   $(basename "$out_file") ($(du -h "$out_file" | cut -f1))"
  else
    rm -f "$out_file"
  fi
}

snapshot_wal_bundle() {
  local host="$1"
  local remote_db="$2"
  local out_tar="$3"
  echo "[backup] wal-bundle ${host}:${remote_db} ..."
  ssh -o BatchMode=yes -o ConnectTimeout=10 "$host" "
    dir=\$(dirname '${remote_db}')
    base=\$(basename '${remote_db}')
    files=()
    for suffix in '' '-wal' '-shm'; do
      if [[ -f \"\${dir}/\${base}\${suffix}\" ]]; then
        files+=(\"\${base}\${suffix}\")
      fi
    done
    if [[ \${#files[@]} -gt 0 ]]; then
      tar -czf - -C \"\$dir\" \"\${files[@]}\"
    fi
  " > "$out_tar"
  if [[ -s "$out_tar" ]]; then
    echo "[ok]   $(basename "$out_tar") ($(du -h "$out_tar" | cut -f1))"
  else
    rm -f "$out_tar"
  fi
}

# 1. lain42.top (Server A - standard SQLite online backup)
snapshot_sqlite_online "lain42-ip" "/opt/studio-billing/billing.db" "$STAGE_DIR/lain42-prod/billing.db"
snapshot_sqlite_online "lain42-ip" "/opt/proxy-panel/proxpanel.db" "$STAGE_DIR/lain42-prod/proxpanel.db"
snapshot_sqlite_online "lain42-ip" "/opt/studio-billing/marketing.db" "$STAGE_DIR/lain42-prod/marketing.db"
snapshot_sqlite_online "lain42-ip" "/opt/lilyco-proxy-studio/data/proxy-studio.db" "$STAGE_DIR/lain42-prod/proxy-studio.db"
snapshot_sqlite_online "lain42-ip" "/opt/lilyco-biz-core/data/campus-mvp.db" "$STAGE_DIR/lain42-prod/campus-mvp.db"

# 2. dev.lain42.top (Server B - Turso/libSQL WAL bundle + SQLite online backup)
snapshot_wal_bundle "lain42-dev" "/var/lib/lain42-portal/dev.db" "$STAGE_DIR/lain42-dev/dev-db-wal.tar.gz"
snapshot_wal_bundle "lain42-dev" "/opt/lilyco-relay/data/lilyco-relay.db" "$STAGE_DIR/lain42-dev/lilyco-relay-db-wal.tar.gz"
snapshot_sqlite_online "lain42-dev" "/opt/lilyco-biz-core/data/campus-mvp.db" "$STAGE_DIR/lain42-dev/campus-mvp-dev.db"

# 3. Pack master tarball + SHA-256
ARCHIVE="${BACKUP_ROOT}/lain42-dbs-${TS}.tar.gz"
tar -czf "$ARCHIVE" -C "$STAGE_DIR" .
sha256sum "$ARCHIVE" > "${ARCHIVE}.sha256"
echo "[ok]   archive created: ${ARCHIVE} ($(du -h "$ARCHIVE" | cut -f1))"

# 4. Upload to Quark Drive via kuake CLI
if [[ -x "$KUAKE_RUN" ]]; then
  echo "[kuake] ensuring remote dir ${REMOTE_DIR} ..."
  "$KUAKE_RUN" info "$REMOTE_DIR" >/dev/null 2>&1 || "$KUAKE_RUN" create "Lain42-DB-Backups" "/" >/dev/null 2>&1 || true
  REMOTE_PATH="${REMOTE_DIR}/$(basename "$ARCHIVE")"
  echo "[kuake] uploading to ${REMOTE_PATH} ..."
  UP_RES="$("$KUAKE_RUN" upload "$ARCHIVE" "$REMOTE_PATH" --max_upload_parallel 4 2>&1)"
  echo "[kuake] result: ${UP_RES}"
else
  echo "[warn] $KUAKE_RUN not found, skipped cloud upload" >&2
fi

# 5. Retain last 14 days locally
find "$BACKUP_ROOT" -name 'lain42-dbs-*.tar.gz*' -mtime +14 -delete 2>/dev/null || true
echo "[done] backup completed at $(date -Iseconds)"
