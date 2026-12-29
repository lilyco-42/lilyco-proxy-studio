# Lilyco Serverless AI Cursor Generator & 5% Royalty Community Marketplace

## Goal
Enable creators to upload a reference character/pet image on `https://lilyco42.top/tools/?tool=cursor`, generate a full 4-pose + 2-frame animated desktop cursor pack via a distributed Serverless AI worker pool (with VIP priority queue jumping), publish it to the Lilyco Community Cursor Marketplace, and automatically earn **5% points royalty** (`royalty_bps = 500` in `config/cursor-market.toml`) on every paid download.

## Architecture
1. **Stateless Serverless Worker (`serverless/cursor-gen-fn/app.py`)**:
   - Single zero-bloat Python + Pillow HTTP worker (`GET /health`, `POST /generate`) protected by Bearer `CURSOR_WORKER_SECRET`.
   - Generates `Arrow` (locking character consistency via `reference_image` `img2img` on Vertex AI Nano Banana 3), then `Hand`, `IBeam`, `Wait #1`, `Wait #2` in parallel, removes `#FFFFFF` backgrounds via 4-corner flood-fill + 2-pass fringe despill, auto-calibrates pixel hotspots, and returns crisp `96x96` transparent PNGs.
   - Deployed identically to:
     - **Distributed SSH `.pem` VPS Fleet** via `scripts/deploy-cursor-workers.sh` (`ssh-lain42-kr`, `ssh-racknerd-seattle`, expandable to N PEM hosts),
     - **Google Cloud Run Serverless Overflow** (`lilyco-cursor-gen-fn`, `us-central1`, `min-instances=0`, `max-instances=10`, `$0` idle cost).
2. **Rust VIP Priority Queue, Distributed Dispatcher & 5% Royalty Ledger (`src/cursor_market.rs`)**:
   - **VIP Priority Queue**: Paid/VIP users receive `priority = 100` (`5` pts/gen) and jump ahead of standard users (`priority = 10`, `10` pts/gen) via `ORDER BY priority DESC, created_at ASC`. Failed generations atomically refund consumed points.
   - **Failover & GCloud Elastic Spillover**: Dispatches to lowest-load healthy SSH PEM workers first; on `503 E_WORKER_BUSY` or timeout, trips a short circuit breaker and spills over to Google Cloud Run automatically.
   - **Atomic 5% Creator Royalty**: On `POST /api/v1/cursors/market/{id}/download`, a single `TransactionBehavior::Immediate` SQLite WAL transaction debits `price_points` from the buyer, credits `max(1, floor(price * 500 / 10000))` to the author's wallet (`kind = 'cursor_royalty'`), and records `UNIQUE(theme_id, buyer_user_id)` so re-downloads are free and self-downloads earn `0` royalty.
3. **Creator Studio & Community Store UI (`web/tools-page.mjs`)**:
   - Integrated live cluster telemetry, reference image uploader, VIP queue status polling, 1-click Publish with copyright attestation, and Community Marketplace browsing/hover preview/points download.
