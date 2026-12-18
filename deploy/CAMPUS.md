# 校园跑迁移与维护

正式入口 https://lilyco42.top/campus/ 。新版 Android 与浏览器均调用同源 /campus/api/。校园跑与 VPN 使用各自的登录体系。

## 运行方式

- 新站 Caddy 在 127.0.0.1:18842 接受 Cloudflare Tunnel 流量。campus.caddy 仅放行校园跑所需路径，将 /campus/api/ 改写为 /api/，通过回环端口 14719 访问独立的校园跑服务。不要将此监听器暴露给公网。客户端地址由受信任的 Cloudflare 入口提供。
- 账本主机上的 campus-link.service 使用受限账号 campuslink 反向转发到本机 4719。SSH 主机密钥需要通过原有管理通道核验，接收端公钥仅允许监听 127.0.0.1:14719。私钥仅存在于发起端。密钥和环境文件不得提交。
- campus-origin.service 位于账本主机。入口 /opt/lilyco-campus/origin.py 只注册业务路由白名单，独立进程不启动共享对账、链上扫描和聊天清理线程。原站的 HTTP 服务不在新站请求路径上。
- 账号、积分、路线交易、卡密和权益仍在 /opt/studio-billing/billing.db，预览图仍在 route_previews。共享库、依赖模块和支付配置必须保留。旧版应用继续使用原接口。不要创建第二份可写账本。

## 发布及验证

1. 在账本主机用 0700 权限目录存放 deploy/campus 下的 Python 文件。升级共享模块前保存当前版本，并用 python3 build_origin.py 从审核过的账本版本生成 ledger_api.py。审查其模块级调用，确保无额外扫描器。运行 bash check-origin.sh，测试仅复制表结构到临时目录，使用临时密钥、模拟账号和积分。禁止把生产环境文件加载进测试脚本。
2. 部署两个 systemd 单元并确认开机启用。确认 4719 与新站 14719 的 /api/routes 内容一致，/api/admin 返回 404。共享服务版本更新后要重复上述测试。
3. 安装 /etc/cloudflared-lilyco42/campus.caddy。保留线上其他配置并验证候选 Caddyfile，先通过临时端口测试，再切换。切换失败时恢复上个版本的片段及对应页面。涉及支付回调时须保留已签发订单中的通知地址。
4. 在仓库根目录运行 node deploy/campus/checkout.test.mjs，然后在 web 运行 pnpm run build。源站仅发布 dist/campus，保留旧 APK，最后原子替换 index.html。同步按 [门户发布流程](PORTAL_EDGE.md) 更新 Worker 和 R2 镜像。本机缺少对应 APK 时构建会使用 GitHub 备用地址。
5. 检查 /campus/api/routes?limit=1、/campus/api/routes/schools 和 /campus/api/register/challenge 返回 JSON。未登录请求 /campus/api/me 应返回 401，/campus/api/admin 应返回 404。下载 APK 后用 apksigner 核对签名，用 sha256sum 核对页面摘要。

## 支付与旧站退役

支付宝校园跑新订单由独立进程设置 /campus/api/payments/alipay/notify，回跳至新站充值区。Stripe 收银台成功和取消跳回新站。Stripe 与爱发电分别提供 /campus/api/payments/stripe/webhook 和 /campus/api/payments/afdian/webhook。商户后台是否投递到这些地址需独立核验，Stripe 端点签名密钥必须匹配。现有第三方通知、老订单和其他业务共用的对账服务保持运行。禁用旧网址前先确认旧客户端、第三方回调及所有共用业务已完成切换。旧站页面提示通过 data-campus-migration 定位。
