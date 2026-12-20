# 私有 Worker 的隔离验证

`web/private` 独立于门户 Worker。配置只包含本地测试绑定 PRIVATE，未配置生产域名、生产库和密钥。不能把公开 CATALOG 库绑定为 PRIVATE。测试基于 workerd、Miniflare D1、合成的用户与积分，Turnstile 和 Resend 使用测试替身，不会发信。运行前在仓库根目录安装依赖并生成公开商品目录。

```sh
npm --prefix community ci --ignore-scripts
pnpm --dir web install --frozen-lockfile
pnpm --dir web build
pnpm --dir web run edge
bash scripts/test_private_edge.sh
```

- 密码登录使用原 scrypt 参数，支持已经绑定的账号。未关联的历史凭据返回冲突，需要核对归属。SSO 使用同一份 config/resource-account.toml，验证客户端、PKCE、过期、撤销和单次消费。
- 邮箱验证读取 config/email-auth.toml。缺少服务配置时拒绝发送。未启用辅助发信，除非另有等效的防机器人机制，否则不要开放。未在线上调用邮件供应商。
- 会员钱包区分历史积分、实付余额、赠送和不可提现额度。兑换要求非空幂等键。测试覆盖不同余额来源、重复请求、不同键并发及中途写入失败。生产切换前需验证所有充值、退款、集市交易、权益和审计写入使用同一个权威账本。
- 切换前须完成账号和钱包快照核对、冻结旧写入和增量同步、验证 session 撤销及支付幂等、确认反向同步与回退。旧服务若仍可写，禁止将生产读写拆分至两个库。此目录当前没有生产写入或迁移脚本。
