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

## Iris 首页

主站使用 Lyco-team/lilyco-ui 的 c14ee87（已合入 fb9fa9b）中 web/src/iris 的完整源码快照。升级后对比该目录，保留项目内的业务文案和链接。星夜插画、页面跳转反馈、原生链接可单独使用。根页面、旧版订阅中心共享内联星形加载页。React 挂载时自动替换加载页，无最低停留时间。4 秒后提示慢网，脚本失败可重新载入。首页提供三种天空配色预览。主题与语言沿用原有偏好，配色预览只在本页有效。

主站根路径可以用键盘跳到应用区，搜索框支持 Esc 清空。跨页面链接使用原生导航，保留组合键与中键。测试应覆盖 / 到 /#/home、浏览器后退、返回首页、直接打开 /#/wallet、/#/memberships、/#/vpn/plans、旧 /#/shop 和旧回调、慢网或脚本失败、系统减少动态效果及窄屏长文本。

## 订阅入门

分享 /?setup=verge 可直达独立教程。示意画面由 Lilyco 自行绘制，未嵌入桌面客户端代码。按钮只改变组件状态，不访问订阅接口、系统代理或剪贴板。按 [Clash Verge Rev 的订阅页](https://github.com/clash-verge-rev/clash-verge-rev/blob/ee8f770/src/pages/profiles.tsx) 和 [中文文案](https://github.com/clash-verge-rev/clash-verge-rev/blob/ee8f770/src/locales/zh/profiles.json) 核对操作。真实下载、复制和一键导入仍由 /#/guide 负责。

## 源站代理选型

[香港节点 Pingclair 与 Caddy 对照报告](https://github.com/lilyco-42/proxy-protocol-bench/tree/6689e1fe4f4017fbaec325f57791ea68a665c763/reports/pingclair-vs-caddy)记录了同机 HTTP/2 和 HTTP/3 压测。HTTP/3 小响应代理吞吐量提升 62.9%，但未压缩 JS 的 P99 延迟上升。建议先对小响应接口灰度，验证证书续签和真实访问延迟，并保留 Caddy 回滚路径。
