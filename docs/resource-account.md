# Lilyco 资源账号

Lilyco 邮箱验证码和账号密码登录会签发浏览器账号会话。会话用 host-only HttpOnly Cookie 保存，服务端只保存会话摘要。每个用户获得独立的资源账号 ID。漫画和音乐通过资源账号 ID 识别用户，各自持有业务会话。

客户端先保存随机 state 与 PKCE verifier，然后跳转到 `GET /api/v1/account/authorize`。请求字段为 `client_id`、`state` 和 SHA-256 的 `code_challenge`。服务器从 `config/resource-account.toml` 获取固定的回调。回调使用 `POST /api/v1/account/token`，提交 `client_id`、`code` 和 `code_verifier`，用一次性授权码获取 `id`。客户端在兑换之前验证 state，兑换后立即从浏览器地址栏移除授权码。

已有书架、歌单和会员授权的归属由各业务服务单独验证。客户端绑定既有记录时，应要求当前用户先登录对应服务，冲突时保留原绑定。资源账号 API 只返回资源账号 ID，代理订阅令牌继续用于原有订阅流程。

账号登出会撤销该浏览器的中央会话及尚未兑换的授权码。业务应用负责其本地会话的注销与到期。修改账号密码需要有效的账号会话和同一个用户的订阅凭证。

抠图作品库（`cutout`）使用同一授权协议。墨页与抠图作品库通过现有共享社区库读取同一账号映射，各自签发仅限本域名的业务 Cookie。

主站「我的资源」位于 `/#/resources`。入口读取 `web/resources.toml`，通过中央会话接口显示账号状态。原有账本与产品开通继续由各服务处理。
