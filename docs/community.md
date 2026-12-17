# Lilyco 社区

入口 <https://lilyco42.top/community/>，接口前缀 <https://lilyco42.top/community/api/v1>，OpenAPI 3.1 位于 `/community/api/v1/openapi.json`。社区由独立的 Cloudflare Worker（`community/`）提供页面与 API，使用 D1 数据库 `lilyco-community`，主站只负责账号会话与管理员身份校验。

## 范围

- 七个项目频道：Lilyco、闲置集市、校园跑、Lilyco VPN、Lyco Music、墨页漫画、抠图作品库。
- 帖子类型：公告、版本更新、讨论、建议、问题反馈、教程。公告与版本更新只能由管理员发布。
- 关注项目、未读提醒、帖子点赞与收藏、楼中楼回复、举报、管理员置顶/锁定/隐藏主题与隐藏回复、反馈状态（待跟进/处理中/已排期/已解决）。
- 独立客户端凭证：`POST /tokens` 签发或轮换、`POST /tokens/revoke` 撤销，最长 30 天。凭证仅在网页登录会话下签发，只能以 `Authorization: Bearer lc_…` 调用普通成员接口，不继承管理员发布与审核权限，也不能签发新凭证。

## 身份与权限边界

- 网页请求读取 `__Host-lilyco_account`，交主站 `/api/v1/account/session` 验证后映射为社区 `actor`（`SHA-256("lilyco-community-v1:" + id)` 前 24 位）。
- 管理员身份仅在需要时查询主站 `/api/v1/admin/accounts/roles`，并要求 `X-Lilyco-Admin: session` 与 `Sec-Fetch-Site: same-origin`。主站管理接口对公网保持关闭。
- 网页写操作要求同源 JSON；Bearer 请求不要求网页 Origin，但不能调用仅限网页的凭证接口与管理员接口。
- 内容标题、正文、回复由 `community/policy` 的 WASM 策略检查长度、空内容、控制字符和双向控制字符；接口层另有长度限制。

## 投递队列

公告和版本更新可勾选站外渠道，仅推送摘要与原帖链接。投递状态按 `(post, channel)` 记录：`pending`、`sending`、`sent`、`retry`、`failed`、`blocked`、`uncertain`。

- Worker Cron 每 5 分钟执行一次 `drain()`，认领任务后写入 `sending`，成功记 `sent`。
- 对方返回 429 时记 `retry` 并按指数退避重试；连续 4 次仍限流转为 `failed`。
- 网络异常、超时或 5xx 无法确认是否已经发出时记 `uncertain`，不会自动重发，需管理员先到对方渠道确认未收到，再在「管理与同步」里人工补发。
- 超过 5 分钟仍为 `sending` 的任务会转为 `uncertain`，避免重复刷屏。
- 主题被隐藏后不再投递；未配置渠道为 `blocked`。
- 已送达、正在投递或非有效公告不允许补发。

渠道配置通过 Worker secret 提供，值为 JSON：

| 渠道 | Secret | 字段 |
| --- | --- | --- |
| Telegram | `PUSH_TELEGRAM` | `enabled`, `token`, `chat` |
| Discord | `PUSH_DISCORD` | `enabled`, `webhook` |
| QQ 群（OneBot v11，Lilyco Bot） | `PUSH_QQ` | `enabled`, `endpoint`, `token`, `group` |
| GitHub Discussions | `PUSH_GITHUB` | `enabled`, `token`, `repositoryId`, `categoryId` |

```sh
cd community
npx wrangler secret put PUSH_TELEGRAM
# 其余渠道同理
```

## 本地检查与发布

```sh
cd community
npm ci
npm test                 # OpenAPI、幂等、权限、未读、并发投递、四渠道模拟传输
npm run build            # 重新编译 WASM 策略并构建 web/community 到 community/site（需 Rust wasm32 目标）
npx wrangler d1 migrations apply lilyco-community --remote
npx wrangler deploy
```

仅构建前端可使用 `pnpm --dir web exec vite build community --base=/community/ --outDir=../../community/site --emptyOutDir`。`community/site`、`community/src/policy.wasm` 与 `policy/target` 属于构建产物，不提交。

发布后在公网核对：

- `/community/` 返回页面且 CSP 生效。
- `/community/api/v1/me`、`/posts`、`/openapi.json` 返回 JSON。
- 未登录访问 `/community/api/v1/admin` 返回 401。

## 当前验证状态（2026-12-18）

- 已部署 Worker `lilyco-community`，触发器为 `lilyco42.top/community`、`lilyco42.top/community/*` 和每 5 分钟 Cron；版本 `dde3bc98-293b-4061-8921-889535e71728`。
- D1 迁移 `0001_community.sql` 已应用到远程库。
- 公网匿名访问页面、`/me`、`/posts`、`/openapi.json` 与 `/admin` 401 已核对。
- 四个渠道仅用模拟接收端验证，尚未配置生产 secret，也未向真实频道发送消息。
- 管理员登录发帖、普通成员回复与手机端未读提醒的完整浏览器流程仍需使用真实登录态复测；此前仅通过测试注入身份在本地验证。
