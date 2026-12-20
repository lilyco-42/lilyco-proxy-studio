# lilyco42.top 公开门户

主站沿用现有 React、Lilyco UI 和 Axum 接口。构建生成两份产物。完整源站使用 web/dist，Cloudflare Worker 只上传 web/dist-edge。后者包含入口、门户和集市带指纹的 JS/CSS/PNG、双语目录、robots.txt、sitemap.xml 和 llms.txt。目录来自 portal.toml 和 resources.toml 中的三个公开应用，正文和 JSON-LD 共享数据。llms.txt 仅提供公开摘要，不能保证引用或收录。

## 路由边界

- web/wrangler.json 配置 HTTPS 首页、两个目录、三个发现文件、/assets/*、/market/assets/*、集市与校园静态入口、三个 APK 及下列五个精确 API 路由。使用已有代理域名的 Worker Routes，保留原 DNS 和回源服务。参见 [Cloudflare 路由规则](https://developers.cloudflare.com/workers/configuration/routing/routes/) 和 [静态资源绑定](https://developers.cloudflare.com/workers/static-assets/binding/)。
- Worker 分发静态文件并处理匿名只读查询，带查询参数、非 GET/HEAD、非白名单及旧资源缺失时回源。页面每次重新验证。哈希入口如 /#/wallet 共用首页外壳，用户数据仍从原接口读取。不要给全站配置 Cache Everything。
- 已登录会话、钱包、集市和校园业务接口、订阅及其他下载继续由现有服务处理。robots.txt 不提供鉴权。上线后确认 Cloudflare 托管规则和站点 Sitemap 行都保留，若托管配置覆盖站点文件，先回滚该路径并核对区域配置。
- 统一登录沿用 [现有验收流程](ACCOUNT_SSO.md)。保留源站会话与钱包、集市共享的 SQLite 事务。迁移前需验证跨实例会话撤销、一次性授权码原子消费、付款回调幂等、扣款与发货一致性。

## 复现与发布

从仓库根目录执行。需已安装 web 和 community 锁定依赖。浏览器检查使用本机 Chromium、playwright-core、axe-core，可用 NODE_PATH 指向测试依赖目录。

```sh
pnpm --dir web build
pnpm --dir web run edge
node --test web/*.test.mjs
(cd web && ../community/node_modules/.bin/wrangler deploy --dry-run)
(cd web && ../community/node_modules/.bin/wrangler dev --local --port 48913)
# 在另一个终端
node scripts/test_portal_edge.cjs
cargo build --locked
bash scripts/test_account_sso.sh
```

发布前保存上一版完整静态目录、Worker 版本和现有路由。先追加门户新资源并原子替换入口，保留旧哈希文件。集市资源须与线上版本核对哈希，不能用整份 dist 覆盖独立发布的校园、集市或下载目录，验证 /account/、/?setup=verge 和 /#/home，再在仓库根目录执行 `PATH="$PWD/community/node_modules/.bin:$PATH" lilyco-rapid deploy --target cloudflare --dir web --publish`。私有路径 X-Robots-Tag 由 Caddy 提供，更新生产配置时保留独立服务的 import。独立旧 Studio 只有在存在可验证的 JS 与 CSS 入口时才可在生成 dist-edge 前运行 prepare-portal.mjs。仅有模块入口的版本需同步发布整套前端，不能将门户加载器当作 Studio 入口。

检查线上 /apps/zh/、/apps/en/、/sitemap.xml、/robots.txt、/llms.txt 的 MIME 和正文，复测登录、退出和只读余额。发生异常时恢复旧 Worker 版本及路由，首次部署可移除本次八条路由让请求回源，必要时恢复旧静态目录。


## 2026-12-18 生产切换

Worker lilyco42-portal 版本 f70846f4-59ba-485e-a61d-f3b998da293a 已接入八条路由。前一版本 2cfb5312-810d-4a00-b9ed-c1ebe9c39aa1 提供门户七条路由，回退集市时另移除 /market/assets/* 路由。检查静态响应的 X-Lilyco-Delivery 为 worker。旧文件缺失时仍可回源。运行 `PORTAL_LIVE=1 node scripts/test_portal_edge.cjs` 验证线上门户。

源站备份位于 /opt/lilyco42-proxy/portal-20261218-103157，包含 previous/index.html 和 Caddyfile.before。回退时只还原门户入口及本次改动的配置段，保留后续校园定价与独立应用变更。原生服务、账本和会话均未替换。

## 2026-12-18 Clarity 命令面板

Worker 版本 `d6b26fa6-5337-49fc-8ea5-739d960e2979` 沿用上述八条路由。首页、教程和工作台可使用 Ctrl/⌘ + K。运行 `PORTAL_LIVE=1 node scripts/test_site_commands.cjs` 检查中英文搜索、键盘操作、焦点恢复和移动布局。

本次只追加源站静态资源并切换首页。若需回退，确认当前仍是此版本，再恢复 Worker 版本 `f70846f4-59ba-485e-a61d-f3b998da293a` 和源站 `/opt/lilyco42-proxy/clarity-20261218-105336/previous.html` 至 `web/index.html`，保留已缓存页面所用的哈希资源。

## 2026-12-18 站点图标与搜索摘要

Worker 版本 `c38e94e5-0439-40a1-bebe-83a467336b14` 在已有的 /assets/* 路由提供 /assets/lilyco-icon.png，固定地址需重新验证缓存。首页包含静态简介与 WebSite 结构化数据。登录页加载客户端后使用独立标题和描述，继续由源站提供并禁止索引。

如需回退，先核实当前版本，恢复 Worker 至 `d6b26fa6-5337-49fc-8ea5-739d960e2979`。源站旧版首页、中英文目录与 llms.txt 位于 `/opt/lilyco42-proxy/seo-20261218-105554/previous/`，按原相对路径还原至 web 目录。

## 2026-12-18 快捷菜单配色

Worker 版本 `d9ec98c2-bf2c-4662-99ac-00d89c53d4e6` 沿用八条路由。运行 `PORTAL_LIVE=1 node scripts/test_command_themes.cjs` 验证首页六种配色和选中项对比度。若需回退，核对当前版本后恢复 Worker 至 `c38e94e5-0439-40a1-bebe-83a467336b14`，源站入口备份位于 `/opt/lilyco42-proxy/sky-20261218-110038/previous.html`。

## 2026-12-18 工作台快捷搜索

Worker 版本 `7740636a-b420-4c01-b105-b28c8f2ccfa3` 沿用八条路由。工作台采用半透明面板，降低透明度时使用实色。需要回退时先核实当前版本，再恢复 Worker 至 `d9ec98c2-bf2c-4662-99ac-00d89c53d4e6`。源站入口备份位于 `/opt/lilyco42-proxy/glass-20261218-114909/previous.html`。


## 2026-12-18 公开接口与匿名访问

Worker `9bdd5a5a-f249-47bd-996b-a735b1fc1c01` 使用 13 条精确或静态资源路由。

- `/api/v1/account/session` 在没有账号 Cookie 及认证头时直接返回 401。可能携带身份的请求交给原鉴权服务。响应始终禁止共享缓存。
- `/api/v1/ecosystem/catalog` 由构建生成。源数据为 Rust 同样内嵌的 config/ecosystem-skus.toml。变更商品、兑换比率前需比对源站响应。实际扣款、签发凭据仍由原服务执行。
- `/api/v1/plans`、`/api/v1/nodes`、`/api/v1/announcements` 使用独立 D1 库 lilyco-portal-public。初始化时在 web 目录运行 `wrangler d1 execute CATALOG --remote --file public-catalog.sql`。定时任务每分钟匿名读取源站，按字段白名单保存。缺失、过期两分钟、读取异常时回源。后台公告编辑后以查询参数获取实时列表。该库不保存用户、凭证、交易或余额。

检查 `SELECT path, unixepoch()-refreshed_ms/1000 AS age FROM public_catalog`，至少跨两个调度周期确认三条记录的时间戳有更新。本次上线使用 `redirect: "manual"` 避免默认兼容性拒绝定时回源；跨周期时间戳更新与 `PORTAL_LIVE=1 node scripts/test_public_delivery.cjs`（匿名资源、节点、套餐、会员与钱包页）已通过。断开定时任务仍有读取回源，不能据此判断所有服务已迁移。

回滚时核实当前线上版本，恢复 Worker `7740636a-b420-4c01-b105-b28c8f2ccfa3`、原八条路由和空调度列表。还原源站 `/opt/lilyco42-proxy/catalog-20261218-115821/previous.html` 到 web/index.html，保留哈希资源和 D1 数据。


## 2026-12-18 集市与校园静态发布

Worker `cbb3caba-62fd-4213-8028-08837635c43a` 使用 26 条路由。集市首页保持源站的 CSP、禁止嵌套和 no-transform。校园的 4 个页面、3 个脚本和样式文件保留原 SAMEORIGIN，账户和支付服务仍由 Caddy 处理。边缘构建使用 public/campus/index.html 的原始同站下载链接，供本地构建的 GitHub 备用链接不会进入 Worker。

1. 核对当前页面、价格、有效期、APK 校验和以及源站业务版本。只同步审核过的公开资源。不要上传登录、支付或用户数据。
2. APK 使用独立私有桶 lilyco42-portal-downloads，键为 campus/ 加 64 位小写 SHA-256 十六进制和 .apk 后缀。新增版本时先验证签名和哈希，上传后更新 web/downloads.mjs 及 web/wrangler.json 的精确路径。不要清除客户端仍在使用的旧版本。
3. 构建、运行 edge 和测试，通过后部署。运行 `node scripts/test_app_delivery.cjs` 验证源站文件哈希、响应头、分段下载和整包哈希。运行 `PORTAL_LIVE=1 node scripts/test_public_delivery.cjs` 复查公开接口。
4. 需要回滚时，核实当前版本后恢复 Worker `9bdd5a5a-f249-47bd-996b-a735b1fc1c01` 和对应的 13 条路由，保留 D1 调度。此次未改源站和 DNS，无需删除桶内历史文件。
