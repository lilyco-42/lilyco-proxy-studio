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

公网主站的管理接口保持关闭。墨页站长权限独立校验。统一账号仅负责身份，各应用保留自己的会员状态和权限。当前未提供跨站批量续期或统一风控处置后台。
