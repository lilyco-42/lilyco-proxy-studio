# Lilyco Proxy Studio

> **Single-binary Rust + SQLite WAL + Shizuku × NapCat UI** — A hardened, zero-bloat commercial proxy subscription, billing, and node management studio with **exact Clash Verge / sing-box / Shadowrocket byte-level accounting**.

## Why Lilyco Proxy Studio?

| Capability | Traditional Panels (PHP/MySQL/Redis) | **Lilyco Proxy Studio (Rust)** |
| :--- | :--- | :--- |
| **Deployment** | PHP + MySQL + Redis + Queue + Nginx | **1 single binary + SQLite WAL + embedded SPA (~15 MB RAM)** |
| **Clash Verge Quota Accuracy** | Async queue drift / dual-ledger mismatch | **Single-ledger atomic accounting**, exact `Subscription-Userinfo` bytes |
| **Multi-Client Subscription** | Manual format endpoints | **Auto UA detection + `?format=clash\|singbox\|base64`** (`sing-box check` verified) |
| **Commercial Coverage** | Full | **Plans CRUD (price/GB/days/speed), Coupons (`percent`/`fixed`), Announcements, 2-Phase Idempotent Orders, Node Multiplier Billing, `lain42-node-sync` API** |
| **Security Posture** | Often permissive defaults | **Fail-closed CSPRNG Admin Token (`0600`), constant-time auth, YAML/URI sanitization, 64 KB body limit, rate limiter, `nosniff`/`DENY`/`no-store` headers** |
| **API & AI Automation** | Hand-written docs | **OpenAPI 3.1 (`/openapi.json`) + Scalar Interactive Docs (`/docs`)** |

## Quick Start

```bash
# 1. Build frontend SPA
pnpm --dir web install && pnpm --dir web build

# 2. Run single-binary server (auto-generates 0600 Admin Token at data/.admin_token)
cargo run --release
```

- **Web UI (Shizuku × NapCat)**: `http://127.0.0.1:4820/`
- **Interactive OpenAPI 3.1 Docs**: `http://127.0.0.1:4820/docs`
- **Multi-Client Subscription**: `http://127.0.0.1:4820/sub/demo_token_2026` (auto-adapts to Clash Verge, sing-box, Shadowrocket; supports `?format=clash|singbox|base64`)

## Security Model

1. **Fail-Closed Admin Auth**: All `/api/v1/admin/*`, `/api/v1/orders/{order_no}/confirm`, `/api/v1/nodes/report`, and `/api/v1/nodes/active-users` endpoints require `X-Admin-Token` or `Authorization: Bearer <token>` verified in constant time.
2. **Two-Phase Idempotent Billing**: Public `POST /api/v1/orders/checkout` creates a `pending` order only (never grants free quota). Only authenticated payment confirmation (`POST /api/v1/orders/{order_no}/confirm`) credits bytes inside an atomic SQLite transaction (`WHERE status = 'pending'`), returning `409 Conflict` on replay.
3. **Production TLS**: Place Pingap, Caddy, or Nginx with HTTPS in front of `:4820` before exposing on a public domain.

## 广告 / 遥测拦截规则

- 内置精确遥测清单：Firebase、Crashlytics、Google Analytics、微软遥测、Sentry、Datadog、腾讯/B站/豆包埋点等；
- 社区规则集：**anti-AD（MIT，10 万条）** 与 **dnsmasq-china-list（WTFPL，10.9 万条大陆域名）**
  经 `scripts/sync_ad_rules.py` 每日同步为 `data/rules/anti-ad.yaml`、`cn-domains.yaml`
  （Clash rule-provider）与对应的 sing-box rule-set，通过 `/rules/*` 自托管分发，避免依赖 GitHub 直连；
- 大陆直连：`RULE-SET,cn-domains,DIRECT` 补齐长尾国内 `.com` 域名，配合 `GEOIP,CN,DIRECT,no-resolve`
  覆盖 IP 直连场景；
- Clash 策略组「🛡️ 遥测省流拦截」默认 `REJECT`，用户可一键切为 `DIRECT`；
- 选型、许可证与验证方法见 [`docs/adblock-rulesets.md`](docs/adblock-rulesets.md)。

## License

Dual-licensed under **MIT OR Apache-2.0**.
