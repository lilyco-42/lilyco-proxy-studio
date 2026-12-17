# Lilyco 闲置集市

入口 https://lilyco42.top/market/ 。前端位于 web/market，主站入口由 web/portal.toml 和 Portal.tsx 提供。交互参考 [闲鱼](https://www.goofish.com/item) 与 [Vue 示例](https://github.com/gybber/vue-ali-xianyu) 的搜索、分类、发布和交易流程。Vue 示例最后提交于 2017-06-15，未声明许可证。未引入其代码或资产。沿用已有 React 与 Lucide，使用独立的商品照片和原创横幅。

## 结算和范围

- 每件商品只允许一笔未退款订单。价格 5 至 100000 积分，步长 5。站内实付积分交易，暂不提现。实物面交或卖家包邮，私聊约定细节。聊天为站内双方可见，服务端存储，最近 120 条展示。
- 交易与钱包使用同一 SQLite 写事务。拍下扣实付积分，待交付时双方均可撤单，已交付后卖家可退款，买家可发起争议或确认。确认后卖家获得 80% 站内积分，20% 计入 market_fees。退款恢复原积分属性并下架物品。没有自动超时确认。
- 运营需定期检查举报、争议和交付超过七天的订单。运营工具仅能在服务器使用，不提供公网管理路由。切勿在公共日志输出举报内容。

## 服务和测试

在项目根目录执行以下命令，测试使用临时数据库。需 Python、FastAPI、Pillow、httpx。

```sh
PYTHONPATH=deploy/wallet-app python3 deploy/market/test_market.py
pnpm --dir web run build
```

生产目录 /opt/lilyco42-market。使用钱包虚拟环境、部署目录内 deps 中的 Pillow 13.0.0 和钱包 points.py。媒体目录 /var/lib/lilyco42-market 与共享数据库应一并备份。市场进程监听回环端口 14826。Caddy 只对 /market/api/ 去除 /market 前缀。重新部署时先上传带哈希资源，检查 API 健康后原子替换 market/index.html，保留旧版资源。回退时保留所有订单和流水，不以旧库覆盖在线账本。

只读查看汇总与待处理事项时，在账本主机执行以下命令。

```sh
cd /opt/lilyco42-market
runuser -u lilyco42-proxy -- env PYTHONPATH=deps:/opt/lilyco42-wallet/app MARKET_DB=/var/lib/lilyco42-proxy/proxy-studio.db MARKET_MEDIA=/var/lib/lilyco42-market /opt/lilyco42-wallet/.venv/bin/python -B review.py
```

核实争议后才可使用 --apply。需要明确提供 --order 订单号、--price 原始积分金额、--result 裁定结果和 --reason 核实依据。refund 全额退买家，done 按 80/20 结算。裁定写入 market_reviews。普通在售物品举报仅供人工核查，现阶段未接入自动屏蔽或自动裁定。

## Lilyco 集成及数字交付

- 在构建中使用 @lyco-team/lilyco-ui 的 PortalLink、RadialFillButton 和共用样式。登录使用主站 HttpOnly 会话。订单与 wallet 的 points 模块共用事务，个人余额沿用 paid_balance 和 bonus_balance。暂存为未完结买单的合计，净收入为历史已结算卖单的净额。两者均不可再加到余额上。
- 自动交付包括虚拟卡密、软件授权和数字资源。每个商品单份库存。使用 AES-GCM 按商品和订单分别绑定密文，主密钥由 systemd LoadCredential 从 /etc/lilyco42-market/delivery.key 加载。独立保管和备份原有 32 字节密钥，严禁覆盖、提交或打印密钥。新环境需要先配置密钥和 deps 的 cryptography 依赖。数字服务、技术服务由卖家手动填写私密凭据。退款后停止查看，无法收回买家已复制的内容，重新上架自动交付商品需更换交付内容。
- 原有实物商品不做数据覆盖，允许卖家编辑类型和金额。命中代充关键词的商品暂停购买。先核实商品为数字服务、有实际授权且不要求交出登录凭据。使用前述 review.py 命令查看商品和版本，仅在授权核验后追加 --apply --approve-item 商品编号 --revision 版本号 --reason 核实依据。修改商品后需重审。匹配关键词不能替代人工核查。
- 单笔满 1000 积分，或滚动 24 小时含本单满 3000 积分、已有 10 单，或最近一小时主站仍记录至少 5 次关联密码失败，会要求买家在五分钟内重新登录同一账号。挑战绑定商品编号、卖家、价格、版本、买家及先前会话，扣款成功后消费。重新登录不等同于双因素认证。
- 集市对 IP 和账号的速率限制使用进程内计数。网关覆盖 X-Market-Peer，请保持后端回环监听。实际交易状态、审核记录与验证挑战在共享库内持久化。
- 每五分钟由 lilyco42-market-audit.timer 核对全站余额分类、积分流水、重复引用和集市结算。异常写入 market_checks 和系统日志，阻止集市新扣款与结算，保留退款。修复差异后可启动 lilyco42-market-audit.service 再核对。该保护不停止其他业务接口，需监控计时器与服务本身是否正常。未接入站外通知。
- 测试需安装 cryptography。除原有测试外，从项目根目录执行 PYTHONPATH=deploy/wallet-app python3 deploy/market/test_digital.py。两项测试分别使用临时数据库，不需要生产密钥。
