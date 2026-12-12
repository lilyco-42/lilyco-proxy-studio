# Lilyco 主站入口

## 目标与实现

根路径提供可搜索的应用与订阅目录，不请求账号、流量、支付或节点接口。已有哈希链接、账号路径、代理面板及带参数的回调继续进入 Studio。跨界面返回时重新装载相应入口，避免两个 React 根同时管理页面。

主题和偏好控件来自 Lyco-team/lilyco-ui 的 95e0c85（已合入 9b61f30）。为保持独立构建，在组件库正式发包前固定源码快照。同步文件为 src/preferences.tsx、src/styles.css 中从 Opt-in content surfaces 开始的样式及 locale-build.ts。中英词条在 web/portal.toml，前 3 项顺序与 resources.toml 一致，调整目录须一起复核图标与翻译。沿用系统设置，可独立指定语言和外观。搜索同时匹配两种语言，不发往服务器。

## 发布与回滚

在 web 目录运行 pnpm run build。仅更新首页时，先备份线上 web 目录并核对 index.html 散列，然后运行 node prepare-portal.mjs /path/to/backup/index.html。该步骤将已部署 Studio 的脚本和样式文件名固定到新入口。保留旧 assets，先复制新散列文件，最后在同一文件系统原子替换 index.html。验证根路径、/#/home、/#/shop、/#/guide、/account/、/health 及 /openapi.json。回滚只需原子换回备份的 index.html。这个流程无需更新数据库、重启服务或变更代理配置。

## 验收

- 分别在 320、390、768、1440 px 和两种语言、两种外观下检查页面宽度、44 px 点击区域及搜索。输入 Moji 后切换语言，保留输入与匹配项。
- Tab 首先可跳到搜索，Escape 清空并恢复焦点。无结果由状态区域播报。禁用持久存储时仍可操作。
- 进入我的订阅后浏览器返回应显示目录。含 order_no 或 out_trade_no 的回调须保留全部参数。禁止为验收创建真实订单。
- 现有 Studio、邮箱登录与付款页面沿用原界面，独立做后续本地化。WebView、VoiceOver 和 TalkBack 需单独验证。

切换主题时文字与行背景同步变化，避免深浅过渡期间对比度不足。验证时在切换后立即检查，不能只看动画结束后的截图。
