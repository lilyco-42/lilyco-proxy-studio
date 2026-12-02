#!/usr/bin/env bash
# ==============================================================================
# lilyco-proxy-studio 生产级零断流热更新 & 自动回滚脚本
#
# 核心稳定性保障：
#   1. 绝不重启 sing-box / 代理数据面 —— 老用户已建立的 VPN 隧道零断流
#   2. --web-only 仅热替换静态前端资源 —— 后端不重启，0ms 中断
#   3. --backend / --all 原子替换二进制 + 优雅排空（SIGTERM graceful shutdown）
#   4. 上线前可选自动发布置顶公告（--announce "标题|正文"）
#   5. 上线后 5 秒健康门禁（/health + /api/proxy/quality）；失败自动回滚到 .prev
# ==============================================================================
set -euo pipefail

MODE="all"
REMOTE_HOST=""
REMOTE_DIR="/opt/lilyco-proxy-studio"
SERVICE_NAME="lilyco-proxy-studio"
HEALTH_URL="http://127.0.0.1:4820"
ANNOUNCE_MSG=""
LOCAL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

usage() {
  cat <<'EOF'
用法:
  ./deploy/hot_update.sh --host <ssh_host> [--web-only | --backend | --all | --rollback] [--announce "标题|正文"]

示例:
  # 仅热更新前端静态资源（后端不重启，0ms 零中断）
  ./deploy/hot_update.sh --host racknerd-la --web-only

  # 全量原子热更新（发布公告 + 原子替换二进制 + 健康门禁 + 失败自动回滚）
  ./deploy/hot_update.sh --host racknerd-la --all --announce "系统平滑升级|控制面板已热更新，所有代理节点与老订阅链接保持在线不受影响。"

  # 1 秒极速回滚到上一版本
  ./deploy/hot_update.sh --host racknerd-la --rollback
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host)       REMOTE_HOST="$2"; shift 2 ;;
    --dir)        REMOTE_DIR="$2"; shift 2 ;;
    --service)    SERVICE_NAME="$2"; shift 2 ;;
    --web-only)   MODE="web"; shift ;;
    --backend)    MODE="backend"; shift ;;
    --all)        MODE="all"; shift ;;
    --rollback)   MODE="rollback"; shift ;;
    --announce)   ANNOUNCE_MSG="$2"; shift 2 ;;
    -h|--help)    usage; exit 0 ;;
    *)            echo "Unknown option: $1" >&2; usage; exit 1 ;;
  esac
done

if [[ -z "$REMOTE_HOST" ]]; then
  echo "[FAIL] 必须指定 --host <ssh_host>" >&2
  usage
  exit 1
fi

info() { echo -e "\033[36m[hot-update]\033[0m $*"; }
ok()   { echo -e "\033[32m[    OK    ]\033[0m $*"; }
warn() { echo -e "\033[33m[   WARN   ]\033[0m $*"; }
fail() { echo -e "\033[31m[   FAIL   ]\033[0m $*" >&2; exit 1; }

publish_announcement() {
  [[ -z "$ANNOUNCE_MSG" ]] && return 0
  local title="${ANNOUNCE_MSG%%|*}"
  local body="${ANNOUNCE_MSG#*|}"
  [[ "$title" == "$body" ]] && body="$title"
  info "正在发布置顶公告: ${title} ..."
  ssh "$REMOTE_HOST" "TITLE=$(printf %q "$title") BODY=$(printf %q "$body") REMOTE_DIR=$(printf %q "$REMOTE_DIR") HEALTH_URL=$(printf %q "$HEALTH_URL") python3 - <<'PY'
import json, os, urllib.request
tok_path = os.path.join(os.environ['REMOTE_DIR'], 'data', '.admin_token')
if not os.path.exists(tok_path):
    print('[warn] admin token not found, skipping announcement')
    raise SystemExit(0)
token = open(tok_path).read().strip()
payload = json.dumps({
    'title': os.environ['TITLE'],
    'body': os.environ['BODY'],
    'level': 'info',
    'pinned': True,
}).encode()
req = urllib.request.Request(
    os.environ['HEALTH_URL'] + '/api/v1/admin/announcements',
    data=payload,
    headers={'Content-Type': 'application/json', 'X-Admin-Token': token},
    method='POST',
)
with urllib.request.urlopen(req, timeout=5) as r:
    print('announcement published:', r.status)
PY"
}

if [[ "$MODE" == "rollback" ]]; then
  info "正在对 ${REMOTE_HOST} 执行 1 秒极速回滚（不触碰 sing-box 代理数据面）..."
  ssh "$REMOTE_HOST" "set -euo pipefail
    BIN='${REMOTE_DIR}/lilyco-proxy-studio'
    test -x \"\${BIN}.prev\" || { echo '未找到 .prev 回滚备份'; exit 1; }
    mv -f \"\${BIN}.prev\" \"\${BIN}\"
    systemctl restart '${SERVICE_NAME}'
    sleep 1
    curl -fsS '${HEALTH_URL}/health' >/dev/null
    echo 'rollback verified OK'
  "
  ok "已成功回滚至上一稳定版本，且 sing-box 隧道未中断。"
  exit 0
fi

publish_announcement

if [[ "$MODE" == "web" || "$MODE" == "all" ]]; then
  info "正在本地构建前端静态资源 (pnpm build)..."
  pnpm --dir "${LOCAL_DIR}/web" build
  info "正在原子同步前端 web/dist 到 ${REMOTE_HOST}（无需重启后端，0ms 中断）..."
  ssh "$REMOTE_HOST" "mkdir -p '${REMOTE_DIR}/web/dist.staging'"
  rsync -az --delete "${LOCAL_DIR}/web/dist/" "${REMOTE_HOST}:${REMOTE_DIR}/web/dist.staging/"
  ssh "$REMOTE_HOST" "set -euo pipefail
    rm -rf '${REMOTE_DIR}/web/dist.old'
    if [[ -d '${REMOTE_DIR}/web/dist' ]]; then mv '${REMOTE_DIR}/web/dist' '${REMOTE_DIR}/web/dist.old'; fi
    mv '${REMOTE_DIR}/web/dist.staging' '${REMOTE_DIR}/web/dist'
    rm -rf '${REMOTE_DIR}/web/dist.old'
  "
  ok "前端静态资源已原子热切换（0ms 中断）。"
fi

if [[ "$MODE" == "backend" || "$MODE" == "all" ]]; then
  info "正在本机编译静态 musl 二进制（zig cc，零占生产服务器 CPU/内存）..."
  ZIG_CC="${LOCAL_DIR}/deploy/zig-musl-cc.sh"
  chmod +x "${ZIG_CC}"
  (
    cd "${LOCAL_DIR}"
    CC_x86_64_unknown_linux_musl="${ZIG_CC}" \
    AR_x86_64_unknown_linux_musl="zig ar" \
    CARGO_TARGET_X86_64_UNKNOWN_LINUX_MUSL_LINKER="${ZIG_CC}" \
    cargo build --release --locked --target x86_64-unknown-linux-musl
  )
  LOCAL_BIN="${LOCAL_DIR}/target/x86_64-unknown-linux-musl/release/lilyco-proxy-studio"
  info "正在上传 3MB 静态二进制到 ${REMOTE_HOST}:${REMOTE_DIR}/lilyco-proxy-studio.new ..."
  rsync -az --chmod=755 "${LOCAL_BIN}" "${REMOTE_HOST}:${REMOTE_DIR}/lilyco-proxy-studio.new"
  info "正在 ${REMOTE_HOST} 执行预检 + 备份 .prev + 原子替换 + 优雅排空重启（绝不触碰 sing-box）..."
  ssh "$REMOTE_HOST" "set -euo pipefail
    CUR_BIN='${REMOTE_DIR}/lilyco-proxy-studio'
    NEW_BIN='${REMOTE_DIR}/lilyco-proxy-studio.new'
    \"\${NEW_BIN}\" --version
    if [[ -x \"\${CUR_BIN}\" ]]; then
      cp -f \"\${CUR_BIN}\" \"\${CUR_BIN}.prev\"
    fi
    mv -f \"\${NEW_BIN}\" \"\${CUR_BIN}\"
    systemctl restart '${SERVICE_NAME}'

    # 5 秒健康门禁：失败则自动回滚
    healthy=0
    for i in 1 2 3 4 5; do
      if curl -fsS '${HEALTH_URL}/health' >/dev/null && curl -fsS '${HEALTH_URL}/api/proxy/quality' >/dev/null; then
        healthy=1
        break
      fi
      sleep 1
    done
    if [[ \"\$healthy\" -ne 1 ]]; then
      echo '[ERR] 健康门禁未通过，触发自动回滚...' >&2
      if [[ -x \"\${CUR_BIN}.prev\" ]]; then
        mv -f \"\${CUR_BIN}.prev\" \"\${CUR_BIN}\"
        systemctl restart '${SERVICE_NAME}'
      fi
      exit 1
    fi
    systemctl is-active '${SERVICE_NAME}'
    if systemctl list-unit-files | grep -q 'lilyco-proxy-singbox.service'; then
      echo \"sing-box status (untouched): \$(systemctl is-active lilyco-proxy-singbox.service)\"
    fi
  "
  ok "后端原子热更新完成，健康门禁全绿，sing-box 代理隧道保持在线。"
fi
