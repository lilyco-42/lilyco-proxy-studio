#!/usr/bin/env bash
# Keep the console bound to the operator's loopback interface.
set -euo pipefail
host="${LILYCO_STUDIO_HOST:-racknerd-la}"
port="${LILYCO_CONSOLE_PORT:-49388}"
[[ $port =~ ^[1-9][0-9]{3,4}$ ]] && ((port<65536)) || exit 2
printf '统一账号管理  http://127.0.0.1:%s/#/admin/accounts\n' "$port"
exec ssh -NT -S none -o ControlMaster=no -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -L "127.0.0.1:$port:127.0.0.1:14820" "$host"
