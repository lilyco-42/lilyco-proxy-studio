# lilyco42.top 公开门户

主站沿用现有 React、Lilyco UI 和 Axum 接口。构建生成两份产物。完整源站使用 web/dist，Cloudflare Worker 只上传 web/dist-edge。后者包含入口、带指纹的 JS/CSS、双语目录、robots.txt、sitemap.xml 和 llms.txt。目录来自 portal.toml 和 resources.toml 中的三个公开应用，正文和 JSON-LD 共享数据。llms.txt 仅提供公开摘要，不能保证引用或收录。

## 路由边界

- web/wrangler.json 只配置 HTTPS 首页、两个目录、三个发现文件及 /assets/*。使用已有代理域名的 Worker Routes，保留原 DNS 和回源服务。参见 [Cloudflare 路由规则](https://developers.cloudflare.com/workers/configuration/routing/routes/) 和 [静态资源绑定](https://developers.cloudflare.com/workers/static-assets/binding/)。
- Worker 只读静态文件，带查询参数、非 GET/HEAD、非白名单及旧资源缺失时回源。页面每次重新验证。哈希入口如 /#/wallet 共用首页外壳，用户数据仍从原接口读取。不要给全站配置 Cache Everything。
- 账号、钱包、集市、校园、订阅和下载继续由现有服务处理。robots.txt 不提供鉴权。上线后确认 Cloudflare 托管规则和站点 Sitemap 行都保留，若托管配置覆盖站点文件，先回滚该路径并核对区域配置。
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

发布前保存上一版完整静态目录、Worker 版本和现有路由。先将同一次构建的 dist 同步到源站并保留旧哈希文件，验证 /account/、/?setup=verge 和 /#/home，再在 web 下执行 ../community/node_modules/.bin/wrangler deploy。Rust 新增的 X-Robots-Tag 随源站二进制发布。独立旧 Studio 只有在存在可验证的 JS 与 CSS 入口时才可在生成 dist-edge 前运行 prepare-portal.mjs。仅有模块入口的版本需同步发布整套前端，不能将门户加载器当作 Studio 入口。

检查线上 /apps/zh/、/apps/en/、/sitemap.xml、/robots.txt、/llms.txt 的 MIME 和正文，复测登录、退出和只读余额。发生异常时恢复旧 Worker 版本及路由，首次部署可移除本次七条路由让请求回源，必要时恢复旧静态目录。
