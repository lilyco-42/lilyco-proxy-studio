# lilyco42.top 支付渠道接入记录（2026-12-15）

## 现状（已上线，公开接口实测）

`https://lilyco42.top/wallet-api/status` →
`{"ok":true,"mode":"live","stripe":false,"usdt":false,"wechat":true,"alipay":true,"afdian":true}`

- **支付宝**：正式环境，已接入（`/wallet-api/api/payments/alipay/*`）。
- **爱发电**：正式环境，已接入（`/wallet-api/api/payments/afdian/*`）。
- **微信支付 Native**：本次新增，接口已上线，当前 **mock 模式**（见下）。
- Stripe：仍是 test 模式，未改动。

## 微信支付 Native 接入点

- 钱包服务源码（生产）：`/opt/lilyco42-wallet/app`
- 新增模块：`wechat_native.py`（APIv3 签名、回调验签、AES-256-GCM 解密、下单、查单、幂等入账）
- 改动：`wallet_api.py` 注册 `/api/payments/wechat/*` 并在 `/status` 暴露 `wechat` 字段
- 网关：`/etc/cloudflared-lilyco42/Caddyfile` 增加 `@wechatPay` 路由 → `127.0.0.1:14821`
- 配置样例：`/etc/lilyco42-wallet/wechat.json.example`
- 本地仓库副本：`deploy/wallet-app/`、`deploy/lilyco42-site.caddy`

接口：
```
GET  /wallet-api/api/payments/wechat
POST /wallet-api/api/payments/wechat/intents        {product, amount_fen, reference}
POST /wallet-api/api/payments/wechat/orders/{no}/check
POST /wallet-api/api/payments/wechat/notify         （微信回调，公网可达）
```

## 测试（13 项全通过）

```bash
cd 项目/lilyco-proxy-studio
python3 -W ignore::ResourceWarning -m unittest discover -s deploy/wallet-app -p 'test_wechat_*.py'
```

覆盖：下单、参考号幂等、金额/参考号校验、回调入账与重复回调去重、伪造商户/金额/交易号拒绝、
V3 签名验签、AES-GCM 解密与篡改拒绝。生产库用一次性测试账号做过 E2E（订单 pending→paid、
到账 100 积分），测试账号已删除。

## 待办 1：切真实微信支付（需要用户提供凭据）

商户平台（`pay.weixin.qq.com`，商户号 `1112214792`）当前：
- 商户 API 证书：**未申请**
- APIv3 密钥：**未设置**
- 微信支付公钥：未启用

需在商户平台申请/设置后，写入 `/etc/lilyco42-wallet/wechat.json`（权限 0600）：
`appid, mch_id, api_v3_key, certificate_serial_no, private_key_path,
platform_cert_path, platform_serial_no, notify_url`。

然后把 `/etc/lilyco42-wallet/runtime.env` 的 `WALLET_WECHAT_MOCK=1` 去掉，
`WALLET_WECHAT_CONFIG=/etc/lilyco42-wallet/wechat.json`，重启钱包服务即可切真实模式。
回调地址：`https://lilyco42.top/wallet-api/api/payments/wechat/notify`。

## 待办 2：前端展示微信二维码

前端已写好 `WechatTopup.tsx` 并接入 `LocalTopup`/`WalletTopup`/`wallet.ts`，
本地 `pnpm run build` 通过（typecheck + vite build）。

**未部署前端静态产物**，原因：
1. 本地工作区有未提交的门户改版（`web/portal.toml`、`web/src/portal/*`、新增
   `web/src/portal/components/*`），属于用户进行中的工作，未纳入本次部署；
2. 线上 bundle 为 `index-C5fuuLsp.js`，本地 `dist` 不是线上逐字节快照，
   直接覆盖可能回退线上门户。

部署前端前需先确认如何处理上述未提交改动，再用 `deploy/hot_update.sh --web-only` 发布。

## 回滚

- 钱包：`/opt/lilyco42-wallet/app/wallet_api.py.bak-20261215-060047`，
  `runtime.env.bak-wechat-*`，移除模块后重启。
- Caddy：`/etc/cloudflared-lilyco42/Caddyfile.bak-wechat-*`。
- 关闭微信入口：从 `runtime.env` 删掉 `WALLET_WECHAT_MOCK` 与 `WALLET_WECHAT_CONFIG`，重启钱包。
