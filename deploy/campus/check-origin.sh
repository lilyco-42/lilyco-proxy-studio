#!/bin/bash
set -euo pipefail
cd /opt/lilyco-campus
python3 - <<'PY' | systemd-run --quiet --wait --pipe --collect -p PrivateNetwork=yes -p ProtectSystem=strict -p PrivateTmp=true -p InaccessiblePaths=/opt/studio-billing/.env -p WorkingDirectory=/opt/lilyco-campus /usr/bin/python3 -B smoke.py
import sqlite3,json
db=sqlite3.connect('file:/opt/studio-billing/billing.db?mode=ro',uri=True)
print(json.dumps([r[0] for r in db.execute("select sql from sqlite_master where sql is not null and type in ('table','index') and name not like 'sqlite_%' order by type desc")]))
PY
