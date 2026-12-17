# Lilyco 统一登录验收

主站账号中心位于 `/#/resources`，登录表单位于 `/account/`。密码与邮箱验证码会建立主站会话。只导入订阅链接不授予跨站身份。墨页的授权服务通过独立的 issuer 客户端向主站兑换一次性授权码，并按已验证的主站用户编号取回原有 D1/R2 身份。三个应用只接收原有 UUID，不传订阅令牌。旧版社区会话首次关联要在对应站点确认。

## 本地联测

需要 Chromium、Node、Python 3、OpenSSL、playwright-core 和已安装依赖的墨页工程。通过 MOJI_ROOT、CUTOUT_ROOT、MUSIC_ROOT 指定墨页、作品库和音乐 apps/desktop 目录。默认路径见脚本；非标准依赖位置可设置 NODE_PATH。

```sh
cargo build --locked
pnpm --dir web build
bash scripts/test_account_sso.sh
```

脚本用临时 SQLite 启动主站，在 Miniflare 内启动授权服务。只使用生成的测试账号，浏览器禁用外网 DNS。校验一次密码、三个客户端授权码兑换、四种视口宽度、退出主站与跨窗口通知。应用回调落地页和子站退出接口用模拟响应，包含音乐退出失败分支。墨页工程另跑 node scripts/test-lilyco-issuer.mjs 与 node scripts/test-lilyco-account.mjs。

## 上线顺序与回退

先更新主站后端与三个应用的退出页，检查音乐 /app/lilyco-logout.html、墨页与作品库 /lilyco-logout.html 可由主站嵌入。发布主站前端及墨页授权服务，最后启用 LILYCO_STUDIO_SSO=1。逐站核对同一个授权账号的旧资料、实际登录和退出。若失败先将墨页 LILYCO_STUDIO_SSO 设为 0，保留原 R2 绑定、D1 和 SQLite 数据。此流程不迁移余额、订阅或会员，不会注销其他设备。

## 2026-12-16 生产记录

主站实际服务为 lilyco42-proxy、lilyco42-wallet 和 lilyco42-account-anubis。主站发布前备份在服务器 /opt/lilyco42-proxy/backup-wallet-20261216-1252。静态资源先追加再替换 index.html。回退页面或程序时保留现有账本和已签发的凭证。

账号页使用反向代理模式。保留域名限制，不设置 Anubis 的 public-url，否则首次浏览器验证会丢失原登录地址与回跳参数。生产验证使用独立访客浏览器，覆盖钱包和三个应用的登录表单、回跳参数，以及主站嵌入三站退出页后各自的访客退出响应。未使用生产用户密码或实际付款。

| 部署 | 当前版本 | 前一版本 |
| --- | --- | --- |
| 墨页 Pages | d2c1695c | f98cfe3c |
| 作品库 Pages | 365bf603 | 15c3fda3 |
| 音乐网页版 Worker | a2f6f499-6a86-482b-95bd-adf43d075321 | 673f7995-4a9e-4e55-adf0-60a913b6e015 |

音乐网页版只更新 /app/ 静态资源，已比对 Worker 程序和绑定。墨页基于 3961d4b 发布。若需回退账号授权，保留会员凭证核销和支付回调。

## 账号维护和会员管理

用户可在 [账号中心](https://lilyco42.top/#/resources) 登录后设置密码。忘记密码时打开 [邮箱验证](https://lilyco42.top/account/?from=password)，务必使用原账号绑定的邮箱。验证新邮箱会创建另一个账号。管理员重置订阅链接与修改登录密码是两项独立操作。

| 管理范围 | 操作入口 | 可用操作 |
| --- | --- | --- |
| VPN | 主站受限管理环境的 `/#/admin/users` | 维护用户、订阅期限与流量额度 |
| 主站交易 | `/#/admin/commerce` 与 `/#/admin/audit` | 管理订单、工单、礼品卡及查询操作记录 |
| 墨页 | [站长后台](https://moji.lilyco42.top/#/admin) → 用户详情 | 查看会员到期时间、开通或取消会员，封禁或解封用户 |
| 用户自助 | [应用会员](https://lilyco42.top/#/memberships) | 查询本人兑换记录，继续激活未完成的订单 |

公网主站的管理接口保持关闭。墨页站长权限独立校验。统一账号仅负责身份，各应用保留自己的会员状态和权限。统一账号页支持按账号核对权益。跨站批量续期和全站风险处置尚未接入。

## 统一账号管理

在有运维权限的电脑运行 `bash scripts/admin_accounts.sh`，打开 [受限后台](http://127.0.0.1:49388/#/admin/accounts) 并使用已有管理员凭证。关闭该进程即停止本机转发。可通过 LILYCO_STUDIO_HOST 和 LILYCO_CONSOLE_PORT 指定 SSH 目标和本机端口。公共域名继续关闭管理接口。

1. 在统一账号管理里搜索用户编号、用户名或邮箱。历史登录名未绑定时只读展示，禁止凭同名或相同邮箱自动合并。
2. 查看钱包、历史积分、最近 25 条各类交易、兑换记录、主站有效会话、近期失败计数和可用的社区设备摘要。设备信息可能缺失。音乐按独立会员关联查询，抠图显示社区权益记录，应用离线时手动刷新。
3. 授权后可延长有到期日的 VPN 订阅、为已关联墨页用户开通或续期 30 天、切换档位或取消会员。切换档位保留到期日。手动控制权益不会发起收款、扣积分或退款。管理员操作需要原因，提交前核对账号编号。结果未确认时先核对权益和记录。
4. 停用账号会暂停主站身份认证、钱包使用与 VPN，撤销主站会话及其授权码。恢复不找回已撤销的会话。已有支付通知仍可入账。单独撤销主站登录不会更换订阅链接。已签发的应用本地会话和独立会员由各站管理。社区封禁仍在墨页站长后台执行。

主站模块在 src/account_admin.rs 与 src/account_admin/apps.rs。主站服务与钱包共用 SQLite，钱包生产源同步应用 deploy/account-holds.patch。账号控制表由服务初始化。私有服务配置由 /etc/lilyco42-proxy/directory.env 提供。LILYCO_MOJI_DIRECTORY_KEY 与墨页 Pages 同名变量配对，LILYCO_MUSIC_DIRECTORY_KEY 单独供音乐 Worker 查询。两个服务分别使用独立配置。墨页通过原有 R2 或 D1 绑定读取社区资料。音乐查询不返回订阅链接或关联凭证。

本机执行 cargo test --locked、cargo build --locked、pnpm --dir web build，准备好 Chromium 与 playwright-core 后运行 bash scripts/test_admin_accounts.sh。该浏览器测试使用临时数据库，不针对线上账号执行变更。墨页另跑 node scripts/test-studio-directory.mjs；音乐运行 node deploy/music-access/directory.test.mjs。

## 统一账号进入管理后台

服务端读取 PROXY_STUDIO_ADMIN_SUBJECTS，多个身份标识用英文逗号分隔。默认列表为空。使用生产库 resource_identities.subject，通过 user_id 核对受权账号。不要填写可修改的用户名、邮箱、订阅令牌或浏览器 Cookie。列表内账号拥有完整后台管理权限。

先发布后端，再验证并加载 lilyco42-site.caddy，最后更新 web/dist。网关只放行带 X-Lilyco-Admin 会话标记的同源浏览器管理请求，移除独立令牌头。后端逐次检查登录状态、账号启用状态和授权列表。公网入口需要 HTTPS。原有独立令牌入口保留在受限管理通道。

验收时从 /account/ 登录，进入 /#/admin/accounts，选择使用当前账号进入后台。分别验证未登录返回 401、普通账号返回 403、授权账号能读取账号列表、退出后再次访问返回 401。撤权时从列表移除对应身份并重启服务。紧急关闭公网管理入口时先恢复原网关配置，再回退前后端。
