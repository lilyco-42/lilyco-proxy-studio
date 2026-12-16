# lilyco42.top 支付渠道接入记录（2026-12-15）

## 当前状态

`https://lilyco42.top/wallet-api/status` →

```json
{"ok":true,"mode":"live","stripe":false,"usdt":false,"wechat":true,"alipay":true,"afdian":true}
```

- **微信支付 Native**：真实生产模式已上线，APIv3 + 微信支付公钥模式，真实下单/支付/回调验签/自动入账已跑通。
- **支付宝**：正式环境，已接入（`/wallet-api/api/payments/alipay/*`），未改动。
- **爱发电**：正式环境，已接入（`/wallet-api/api/payments/afdian/*`），未改动。
- **Stripe / USDT**：保持关闭/测试状态，未改动。

## 微信支付 Native 接入点

- 钱包服务源码（生产）：`/opt/lilyco42-wallet/app`
- 新增模块：`wechat_native.py`
- 钱包接口注册：`wallet_api.py`
- 网关路由：`/etc/cloudflared-lilyco42/Caddyfile` 的 `@wechatPay` → `127.0.0.1:14821`
- 仓库副本：`deploy/wallet-app/`、`deploy/lilyco42-site.caddy`

接口：

```
GET  /wallet-api/api/payments/wechat
POST /wallet-api/api/payments/wechat/intents        {product, amount_fen, reference}
POST /wallet-api/api/payments/wechat/orders/{no}/check
POST /wallet-api/api/payments/wechat/notify         （微信支付回调）
```

计费规则：`1 元 = 10 积分`，仅支持积分充值 `points_topup`；最低 100 分（1 元）。

## 生产配置（敏感值不入库）

服务器 `racknerd-la` 的 `/etc/lilyco42-wallet/`（目录 `root:lilyco42-proxy 0750`）：

| 文件 | 权限/属主 | 说明 |
| --- | --- | --- |
| `wechat.json` | `0600 lilyco42-proxy` | 商户号、AppID、序列号、APIv3 密钥、路径、公钥 ID |
| `apiclient_key.pem` | `0600 lilyco42-proxy` | 商户 API 私钥 |
| `apiclient_cert.pem` | `0600 lilyco42-proxy` | 商户 API 证书 |
| `wechatpay_pubkey.pem` | `0600 lilyco42-proxy` | 微信支付公钥（PEM） |
| `runtime.env` | — | `WALLET_MODE=live`、`WALLET_WECHAT_CONFIG=/etc/lilyco42-wallet/wechat.json`，已移除 `WALLET_WECHAT_MOCK` |

商户参数（非敏感）：

- 商户号 `1112214792`
- 小程序 AppID `wx3dce77b1ee13a3cd`（云枢智创）
- 使用 **微信支付公钥模式**：`platform_serial_no = PUB_KEY_ID_...`，`platform_cert_path` 指向公钥 PEM

## 公钥模式实现要点

1. 请求头：当 `platform_serial_no` 以 `PUB_KEY_ID_` 开头时，所有 APIv3 请求自动带
   `Wechatpay-Serial: PUB_KEY_ID_...`（`_request_headers`）。
2. 回调验签：
   - 校验 `Wechatpay-Serial` 等于配置的公钥 ID；
   - 校验 `Wechatpay-Timestamp` 与当前时间偏差 ≤ 300 秒；
   - 用公钥 PEM 验证 `Wechatpay-Signature`（RSA-SHA256，验签串为
     `timestamp\nnonce\nraw_body\n`）。
3. 回调解密（微信 APIv3 真实报文格式）：
   - `resource.nonce` 直接按 **UTF-8 字符串**取字节，**不是** Base64；
   - `resource.ciphertext` Base64 解码后为 `密文 || 16字节GCM tag`（报文没有独立 `tag` 字段）；
   - 使用 APIv3 密钥、`associated_data` 做 AES-256-GCM 解密。
4. 幂等入账 `accept()`：
   - 仅处理 `TRANSACTION.SUCCESS` 且 `trade_state=SUCCESS`；
   - 校验订单存在、`mchid` 一致、金额一致、交易号一致；
   - `wallet_payment_events(provider,event_id)` 唯一去重 + 事务内 `wallet_orders.status='pending'` 才加积分；
   - 重复回调/重复查单返回 `paid`，不重复加积分。
5. 回调失败返回 `400 fail`，微信按 `15s/15s/30s/3m/10m/...` 重试。

## AppID 关联（不同主体）

商户主体为个体工商户，小程序主体为个人「周浩宇」，走不同主体授权路径：

1. 商户平台 `账户中心 → AppID 账号管理 → 关联 AppID` 发起申请，填写 AppID 认证主体「周浩宇」。
2. 小程序管理员登录 `mp.weixin.qq.com`：
   `微信支付 → 商户号管理 → 待关联经营场景的商户号 → 查看申请 → 同意关联`。
3. 关联完成后，Native 下单不再返回 `APPID_MCHID_NOT_MATCH`，成功返回
   `code_url: weixin://wxpay/bizpayurl?...`。

## 真实支付验证记录（2026-12-15）

生产服务创建真实 1 元测试单并完成两次真实付款（均为测试账号，非真实用户）：

| 订单号 | 金额 | 微信交易号 | 支付时间（UTC） | 入账方式 |
| --- | --- | --- | --- | --- |
| `WXC5CE774C312A9CF924660EF4` | 100 分 | `4500000503202612152170906541` | 15:07:48 | 首次由 `/orders/{no}/check` 主动查单入账 |
| `WXFB2DC373AC1CEB75AFCB6489` | 100 分 | `4500000641202612152925215868` | 15:33:50 | **微信自动回调直接入账**（`last_check=0`） |

验证结论：

- Native 下单返回有效 `code_url`，真实微信扫码支付成功，微信侧 `trade_state=SUCCESS`。
- 第一笔支付后微信回调重试暴露并修复了两个真实报文差异：
  1. 回调 `resource` 没有独立 `tag` 字段，tag 附在 `ciphertext` 末尾（修复 `KeyError: 'tag'`）；
  2. `resource.nonce` 是原始 UTF-8 字符串而非 Base64（修复 `MAC check failed`）。
- 修复后第二笔订单无需手动查单，微信回调自动验签、解密并完成 `pending → paid`，到账 10 积分。
- 幂等性：对两笔订单各重复执行 2 次 HTTP 查单与 `accept()` 回调重放，积分/账本/流水/审计行数均不变。
- 测试费已原路退回（退款状态 `SUCCESS`）：
  - `WXC5CE774C312A9CF924660EF4`：退款单 `RFC5CE774C312A9CF92466`（退款号 `50302109582026121529517437637`）
  - `WXFB2DC373AC1CEB75AFCB6489`：退款单 `RFFB2DC373AC1CEB75AFCB`（退款号 `50302809462026121534083346506`）
- 测试数据已清理：测试用户、订单、意图、积分账户/账本、支付事件、审计记录均已删除，无残留（并清理了此前 mock 测试遗留的测试账本记录）。

## 测试

```bash
cd 项目/lilyco-proxy-studio
python3 -W ignore::ResourceWarning -m unittest discover -s deploy/wallet-app -p 'test_wechat_*.py'
```

18 项离线测试使用实际 points.py 记账，覆盖下单、参考号幂等、金额/参考号校验、回调入账与重复回调去重、伪造商户/金额/交易号拒绝、V3 签名验签、公钥模式请求头、AES-GCM 解密（真实格式：nonce 明文 + ciphertext 内嵌 tag）与篡改拒绝。

相关提交：

- `b68a09f` feat(pay): add WeChat Pay Native channel to wallet topup (#22)
- `7e5b720` fix(pay): support WeChat Pay public-key mode and APIv3 notify envelope
- `75441d0` fix(pay): use raw UTF-8 nonce for WeChat Pay APIv3 callback decryption

## 前端微信二维码

前端 `WechatTopup.tsx` 已接入 `LocalTopup` / `WalletTopup` / `wallet.ts` 并通过 CI。
线上 Studio 的 `index.html` 指向包含「生成微信支付二维码」的新 bundle
（`/opt/lilyco42-proxy/web/assets/main-DNIeyMW7.js` / `main-DmKXRM70.css`），旧资源保留。

## 回滚与备份

- 钱包代码备份：`/opt/lilyco42-wallet/app/wechat_native.py.bak-20261215-*`
- 运行时配置备份：`/etc/lilyco42-wallet/runtime.env.bak-wechat-20261215-143437`
- Caddy 配置备份：`/etc/cloudflared-lilyco42/Caddyfile.bak-wechat-20261215-060101`
- 关闭微信入口：从 `runtime.env` 删除 `WALLET_WECHAT_CONFIG`，重启 `lilyco42-wallet`；
  或从 Caddy 移除 `@wechatPay` 路由后重载。
- 切勿把 `wechat.json`、`apiclient_key.pem` 或 APIv3 密钥提交到 git 或贴到聊天记录。

## 微信充值与墨页会员联动（2026-12-16 已发布）

- 微信 Native 下单与查单 HTTP 成功响应均需通过平台签名校验。须配置有效的 appid、平台公钥或证书及其序列号。代理须保留微信原始应答与 Wechatpay 签名头。前台可见时每 16 秒查询一次，10 分钟后改为手动查询，不表示微信订单已关闭。
- Wallet 与 Studio 必须指向同一个 SQLite 文件，且使用同一 users.id。先用钱包服务初始化 points_accounts 和 points_ledger。无需复制或迁移余额。会员兑换优先用旧生态实付积分，不足部分才从钱包实付余额扣除。一次混合支付有两条分账流水，可按同一 ECO 订单号核对。赠送积分不参与。
- 先发布墨页的页面与核销函数，再发布钱包服务、Studio 后端与钱包页面。主站 LILYCO_RECEIPT_SECRET 与墨页 LILYCO_STUDIO_RECEIPT_SECRET 使用同一私密配置。墨页原有 LILYCO_RECEIPT_SECRET 继续核验旧凭证。仅在接收站能核销 Studio 凭证时设置 accepts_wallet = true，SKU 编入 Rust 二进制，修改后要重新构建。Cutout 暂未开放该选项。
- 会员订单可在应用会员页的兑换记录中重新打开激活入口，凭证有效期 7 天。墨页用户需登录并确认接收账号。同档续期按原到期时间增加时长。请勿记录或转发含凭证的链接。
- 回退应先撤下新兑换入口，保留墨页核销与微信回调处理已有订单。不要回滚已入账的数据库或重复导入余额。

## 统一入口与旧链接兼容（2026-12-16 已发布）

| 页面 | 用途 | 模块 |
|---|---|---|
| `/#/resources` | 登录、应用入口和退出 | ResourcesPage |
| `/#/wallet` | 各渠道充值、订单查询、积分流水 | WalletPage、WalletTopup、WechatTopup、LocalTopup |
| `/#/memberships` | 应用会员兑换、找回激活凭证 | MembershipsPage |
| `/#/vpn/plans` | 专线套餐与优惠码 | VpnPlansPage |

各应用的前端充值链接指向 `https://lilyco42.top/#/wallet`。支付渠道服务端通知仍使用各自的 HTTP 接口。不要把带有 # 的页面地址填到支付通知配置里。

旧 `/#/shop` 默认转到 VPN 套餐。含 tab=ecosystem 或 sku 转到应用会员。含 pack、tab=wallet、order_no 或 out_trade_no 优先转到钱包。路由跳转不会确认收款。

发布时先确保主站支持新路由并验证钱包可用，再切换音乐和墨页的入口。墨页启用 LILYCO_CENTRAL_BILLING=1 后停止创建本地充值订单和复制历史积分，保留旧单查询、通知及原余额消费。墨页旧余额与主站钱包分开显示。音乐会员仍通过已有账号或订阅链接激活。

本地构建后运行 `uv run scripts/preview_wechat.py`。在可加载 playwright-core 的环境运行 `node scripts/test_wallet_routes.cjs`。在本地钱包选 ¥20，生成测试码并点模拟付款，等待自动刷新后查看 +200 明细。再兑换 199 积分的墨页会员，返回钱包核对 -199。预览不会签发可在线上使用的权益。
