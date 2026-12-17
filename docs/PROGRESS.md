# 进展记录

## 2026-12-18

### 已发布

- **Lilyco 社区**：Cloudflare Worker `lilyco-community` 已部署至 `https://lilyco42.top/community/`，包含页面、API、OpenAPI、D1 和每 5 分钟投递队列 Cron。远程 D1 迁移 `0001_community.sql` 已应用。公网匿名检查通过：页面 200、`/api/v1/me` 200、`/api/v1/posts` 200、`/api/v1/openapi.json` 200、`/api/v1/admin` 401。
- 社区 Worker 当前版本：`ded45072-e7d3-4a8a-8930-44c9817841cd`。说明见 [community.md](community.md)。
- 修复登录态下社区接口 503：Cloudflare Workers 不支持未开启兼容标志的 `redirect: 'error'`，主站会话查询与推送投递改为 `redirect: 'manual'`。已验证携带 Cookie 访问 `/me`、`/posts`、`/openapi.json` 均为 200。

### 已完成但尚未上线部署

以下改动已在工作区完成并随本次提交推送，生产环境部署状态需逐项确认：

- **账号与管理**：统一账号权限角色与授权撤销、管理员会话进入后台网关、积分充值与流水/钱包审计页、账号会员与订阅线路拆分、套餐卡片与余额展示、VPN 多线路切换与暂停/恢复。
- **闲置集市**：`web/market` 前端、`deploy/market` 服务（FastAPI + SQLite 钱包事务、80/20 结算、退款与争议、自动交付加密、风控校验、每 5 分钟审计定时器）及部署文档。
- **校园跑**：`/campus/account.html`、`/campus/routes.html`、`/campus/referral.html`、v2.5.3 下载页更新，以及 `deploy/campus` 迁移/校验脚本与 Caddy 片段。
- **订阅线路**：`subscriptions.rs`、`vpn_lines` 拆分与节点同步补丁（`deploy/parts`）。

### 测试与验证

- `cd community && npm test`：3 项全部通过（OpenAPI；公告、楼中楼、未读、幂等、权限与投递；四渠道模拟传输）。
- 社区前端 `vite build` 成功，产物已上传 Worker。
- 此前的隔离测试覆盖：重复提交不重复发帖、并发 `drain()` 只发送一次、普通客户端凭证不能发布官方公告。
- 管理员发帖、普通成员回复与手机端未读提醒曾用本地注入测试身份通过浏览器验证；线上真实登录态流程尚未复测。
- 四个推送渠道尚未配置生产 secret，尚未向真实频道投递。

### 待办

1. 使用真实 Lilyco 管理员与普通成员账号，在电脑和手机浏览器复测登录、发帖、回复、未读提醒、关注和凭证签发/撤销。
2. 按需通过 `wrangler secret put` 配置 Telegram、Discord、QQ（OneBot v11）、GitHub Discussions，并先用测试频道验证；先在站内确认再补发 `uncertain` 任务。
3. 部署并核验账号管理、集市、校园跑与订阅线路相关后端、网关和静态页面；保留旧版静态资源与数据库备份。
4. 将集市、校园跑的线上发布记录补充到对应部署文档。
