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
- 当前登录账号并非超级管理员/安全联系人：页面 Vue 状态实测
  `isAdmin=false, isSecContact=false, hasApiSecPermission=false`；
  且 `GetMchApiCertStatus` 等 5 个状态接口报前端 JS 错误，页面上只有「查看指引」，
  没有「申请证书 / 设置 APIv3 密钥」按钮。证书、密钥和 AppID 也都还没有出现在任何
  本机下载目录或服务器配置中（实测 `ls /etc/lilyco42-wallet` 只有 `wechat.json.example`）。

因此真实收款的最后一步**只能由商户号超级管理员**在商户平台完成（或把管理员权限授予
当前账号），我无法代填/代扫码/绕过 signdocument。

需要管理员在商户平台完成：
1. 「账户中心 → API 安全 → 申请 API 证书 → 管理证书 → 申请新证书」，
   下载证书工具生成 `apiclient_key.pem`，复制证书序列号；
2. 设置 32 位 APIv3 密钥；
3. 确认与商户号绑定的 AppID（需支持 Native 支付）；
4. 若走 APIv2 路线：需要能**重置** APIv2 密钥（旧密钥不可见），拿到新密钥字符串。

然后把凭据文件或字符串放到本机可访问路径并告诉我，我会立即写入
`/etc/lilyco42-wallet/wechat.json`（权限 0600）。

切换到真实模式：把 `/etc/lilyco42-wallet/runtime.env` 的 `WALLET_WECHAT_MOCK=1` 去掉，
设置 `WALLET_WECHAT_CONFIG=/etc/lilyco42-wallet/wechat.json`，重启钱包服务即可。
回调地址：`https://lilyco42.top/wallet-api/api/payments/wechat/notify`。

## 前端展示微信二维码 — 已安全部署

前端 `WechatTopup.tsx` 已接入 `LocalTopup`/`WalletTopup`/`wallet.ts` 并通过 CI (`web` job pass)。

部署采用最小变更，避免覆盖用户未提交门户工作或回退线上：
1. 从 `origin/main` (b68a09f) 单独创建干净 worktree 构建，确认产物包含
   `生成微信支付二维码` 且不包含用户未提交文案 `统一账号连接墨页`；
2. 新 Studio 资源作为新哈希文件上传至 `/opt/lilyco42-proxy/web/assets/`
   (`main-DNIeyMW7.js` / `main-DmKXRM70.css`)，保留旧入口 loader 与旧资源不动；
3. 仅修改线上 `/opt/lilyco42-proxy/web/index.html` 的 `data-studio` / `data-style`
   指向新 bundle，原文件备份为 `index.html.bak-wechat-*`。

公开验证：
- `https://lilyco42.top/` → `data-studio="./assets/main-DNIeyMW7.js"`
- `https://lilyco42.top/assets/main-DNIeyMW7.js` → HTTP 200，包含 `生成微信支付二维码`
- `https://lilyco42.top/assets/main-DmKXRM70.css` → HTTP 200

回滚：把 `index.html` 从 `index.html.bak-wechat-*` 恢复即可，旧资源仍在服务器目录中。

## 回滚

- 钱包：`/opt/lilyco42-wallet/app/wallet_api.py.bak-20261215-060047`，
  `runtime.env.bak-wechat-*`，移除模块后重启。
- Caddy：`/etc/cloudflared-lilyco42/Caddyfile.bak-wechat-*`。
- 关闭微信入口：从 `runtime.env` 删掉 `WALLET_WECHAT_MOCK` 与 `WALLET_WECHAT_CONFIG`，重启钱包。
