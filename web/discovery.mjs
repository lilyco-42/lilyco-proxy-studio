import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { parse } from "smol-toml";
import { buildHubHtml } from "./hub-page.mjs";
import { buildToolsHtml } from "./tools-page.mjs";
import { buildGamesHtml } from "./games-page.mjs";
import { buildLlmHtml } from "./llm-page.mjs";

const origin = "https://lilyco42.top";
const today = new Date().toISOString().slice(0, 10);
const copy = parse(readFileSync("portal.toml", "utf8"));
const items = parse(readFileSync("resources.toml", "utf8")).items;
const locales = { zh: "zh-CN", en: "en" };
const keys = Object.keys(locales);
const url = (key) => origin + "/apps/" + key + "/";
const escape = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const write = (name, body) => writeFileSync("dist/" + name, body);
const links = keys
  .map(
    (k) =>
      `<a lang="${locales[k]}" href="/apps/${k}/">${escape(copy[k].directory)}</a>`,
  )
  .join(" · ");
const alternates = keys
  .map(
    (k) => `<link rel="alternate" hreflang="${locales[k]}" href="${url(k)}">`,
  )
  .join("\n");
const icon = origin + "/assets/lilyco-icon.png";
const branding = `<link rel="icon" type="image/png" sizes="512x512" href="${icon}">
<link rel="apple-touch-icon" href="${icon}">
<meta property="og:site_name" content="Lilyco">
<meta property="og:image" content="${icon}">
<meta property="og:image:alt" content="Lilyco">
<meta name="twitter:card" content="summary">`;

const baseStyle = `<style>
:root{color-scheme:light dark;background:light-dark(#fcfcfc,#191919);color:light-dark(#1c1b1b,#e5e2e1);font:106%/1.65 "Google Sans Flex","Inter","PingFang SC","Noto Sans SC",system-ui,sans-serif;font-optical-sizing:auto}
body{max-inline-size:50rem;margin-inline:auto;padding-block:clamp(1rem,5vw,3.5rem) calc(2rem + env(safe-area-inset-bottom));padding-inline:clamp(1rem,4vw,2rem)}
nav{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;padding-block-end:.75rem;border-block-end:1px solid light-dark(rgba(28,28,28,.08),rgba(255,255,255,.08))}
a{color:light-dark(#1157ce,#a1c9ff);text-underline-offset:.24em;padding-block:.25rem}
a:focus-visible{outline:2px solid light-dark(#1157ce,#a1c9ff);outline-offset:3px;border-radius:4px}
h1{font-size:clamp(1.5rem,4.2vw,2.25rem);line-height:1.25;letter-spacing:-.025em;margin-block:1.1em .4em}
h2{font-size:1.15rem;margin:0 0 .45rem}
article,section.card{padding:1.1rem 1.25rem;margin-block-start:1rem;border-radius:16px;background:light-dark(#f0f4f9,#1e1f20);border:1px solid light-dark(rgba(28,28,28,.08),rgba(255,255,255,.08))}
article p,section.card p,li{margin:.35rem 0;color:light-dark(#45474a,#c6c6ca)}
.cta-row{display:flex;flex-wrap:wrap;gap:.75rem;margin-block:1.1rem 1.4rem}
.btn{display:inline-flex;align-items:center;min-block-size:44px;padding:.55rem 1.05rem;border-radius:999px;text-decoration:none;font-weight:600;font-size:.92rem;border:1px solid light-dark(rgba(28,28,28,.14),rgba(255,255,255,.16))}
.btn-primary{background:light-dark(#1c1b1b,#f0f4f9);color:light-dark(#fcfcfc,#191919);border-color:transparent}
.tbl-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;margin-block:.75rem .4rem;border-radius:12px;border:1px solid light-dark(rgba(28,28,28,.1),rgba(255,255,255,.12))}
table{width:100%;border-collapse:collapse;font-size:.86rem;line-height:1.45;font-variant-numeric:tabular-nums;background:light-dark(#fcfcfc,#161718)}
th,td{padding:.55rem .7rem;text-align:left;border-bottom:1px solid light-dark(rgba(28,28,28,.08),rgba(255,255,255,.08));white-space:nowrap}
th{font-weight:600;background:light-dark(#eef2f7,#222426);color:light-dark(#1c1b1b,#f0f4f9)}
tr:last-child td{border-bottom:none}
.note{font-size:.85rem;color:light-dark(#5f6368,#a8acb2);margin-top:.55rem}
footer{margin-block-start:2.5rem;padding-block-start:1rem;border-block-start:1px solid light-dark(rgba(28,28,28,.08),rgba(255,255,255,.08));font-size:.9rem;display:flex;flex-wrap:wrap;gap:.75rem 1.25rem}
@media(max-width:599px){
  body{padding-block:.5rem calc(1.75rem + env(safe-area-inset-bottom));padding-inline:14px}
  nav{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;gap:10px;min-block-size:56px;max-block-size:64px;padding-block:4px}
  nav::-webkit-scrollbar{display:none}
  nav > span{display:inline-flex;align-items:center;gap:8px;flex-shrink:0;white-space:nowrap}
  nav a{display:inline-flex;align-items:center;min-block-size:48px;white-space:nowrap;flex-shrink:0;font-size:.92rem}
  .btn{min-block-size:48px}
}
@media(forced-colors:active){article,section.card{border:1px solid CanvasText}a:focus-visible{outline:2px solid Highlight}}
</style>`;

const GUIDES = [
  {
    slug: "ai-proxy",
    title: "ChatGPT / Claude / Gemini / Cursor 专线代理加速购买与一键使用指南 | Lilyco",
    description:
      "支持 OpenAI ChatGPT、Claude、Gemini、Grok 与 Cursor 的原生 AI 解锁专线加速教程：支付宝/微信充值购买套餐，使用 Lilyco Link 一键登录自动同步节点，也兼容 Clash Verge、sing-box 与 Shadowrocket。",
    keywords:
      "ChatGPT 加速,Claude 代理,Gemini 专线,Cursor 代理,OpenAI 解锁,Lilyco Link,FlClash,Clash Verge 教程,Shadowrocket 订阅,AI 专线套餐",
    h1: "ChatGPT / Claude / Gemini / Cursor AI 专线加速购买与 1 分钟使用指南",
    lead:
      "很多用户想稳定使用 ChatGPT、Claude、Gemini、Grok 或 Cursor，但不知道在哪里买、买完怎么配置。按下面 3 步，1 分钟即可零配置直连 AI 服务。",
    ctas: [
      { label: "¥14.9 尝鲜体验（领 8 折码 WELCOME20）→", href: "/#/vpn/plans?coupon=WELCOME20", primary: true },
      { label: "查看 2026 AI & Steam 11 国省钱攻略", href: "/guides/ai-steam-pricing/" },
      { label: "下载 Lilyco Link 一键客户端", href: "/downloads/" },
      { label: "查看完整客户端配置教程", href: "/setup/" },
    ],
    sections: [
      {
        h2: "支持哪些 AI 服务与客户端？",
        items: [
          "原生 AI 解锁：内置智能分流策略，自动避开不兼容地区，稳定访问 ChatGPT（Web/App/API）、Claude、Google Gemini、Grok、Cursor 与 Antigravity。",
          "新手零配置首选 Lilyco Link：基于 FlClash 深度定制，支持 Android / Windows / macOS / Linux，登录 Lilyco 账号即自动导入最新节点并开启一键加速，无需手动复制订阅链接或写 YAML。",
          "进阶客户端全兼容：同样提供标准订阅链接，支持 Clash Verge Rev、sing-box、Shadowrocket（小火箭）等主流客户端，并在控制台实时查看剩余流量与节点延迟。",
        ],
      },
      {
        h2: "怎么购买并立刻开始使用？（3 步完成）",
        items: [
          "第一步：注册并登录 Lilyco 统一账号（支持 30 秒免邮箱快速注册，全子站互通）。",
          "第二步：在「钱包」用支付宝或微信支付充值积分（自动实时到账），再到「VPN 套餐」按需选择 Plus / Pro / Ultra 专线套餐完成兑换。",
          "第三步：前往「资源下载中心」下载 Lilyco Link 一键代理（国内自动分流夸克高速源），安装后登录同一个 Lilyco 账号即可一键连接。",
        ],
      },
    ],
    faqs: [
      {
        q: "支持 ChatGPT、Claude、Gemini 和 Cursor 吗？",
        a: "支持。Lilyco 专线针对 OpenAI、Claude、Gemini、Grok 与 Cursor 做了原生流媒体/AI 分流优化，选择推荐 AI 节点或自动模式即可稳定访问。",
      },
      {
        q: "不会配置 Clash 或 YAML 订阅能用吗？",
        a: "完全可以。下载官方 Lilyco Link 客户端后，只需登录你的 Lilyco 账号就会自动同步套餐节点，点一下开关即可加速，无需任何手动配置。",
      },
      {
        q: "支持支付宝和微信支付吗？多久到账？",
        a: "支持支付宝收银台与微信扫码支付，付款后 5 秒内自动查单并实时到账积分，随后在套餐页选择心仪套餐即可立即开通。",
      },
    ],
  },
  {
    slug: "ai-steam-pricing",
    title: "2026 AI 会员（ChatGPT Plus/Go、Claude、Gemini）& Steam 各区价格对比与节点选购指南 | Lilyco",
    description:
      "2026 年最新实时汇率与 Steam 官方 API 抓取数据：完整对比 ChatGPT Plus/Go、Claude Pro、Google AI Pro、Cursor 与 Steam 11 大区域（国区/菲律宾/日区/乌克兰/印度/巴西/土耳其/美区）真实价格，揭秘菲律宾 ChatGPT Plus ¥104/月低价、弱日元省钱红利与高纯净度日本/美国节点选购方案。",
    keywords:
      "2026 ChatGPT Plus 价格,菲律宾 ChatGPT Plus,ChatGPT Go 印度 印尼,日区 ChatGPT 价格,Claude Pro 价格,Google AI Pro 土耳其 日本,Steam 哪个区最便宜,Steam 菲律宾 乌克兰 印度 国区,日本节点 代理,Claude 防封,日区苹果礼品卡",
    h1: "2026 AI 会员 & Steam 各区省钱对比与节点选购指南",
    lead:
      "土耳其、尼日利亚的“白菜价”时代已经结束，Steam 土区与阿区也已全面美元化。本文基于 2026 年 12 月实时汇率（1 USD ≈ ¥6.69，1 USD ≈ 161.9 JPY，1 USD ≈ 64.1 PHP）与 Steam 官方 API 实测价格，帮你一眼看清 ChatGPT、Claude、Gemini 与 Steam 真正最省钱的地区（如菲律宾 Plus ¥104/月、日区全线省 7-10%）和对应低风控节点选法。",
    ctas: [
      { label: "¥14.9 尝鲜日本 87ms 低风控节点（8 折码 WELCOME20）→", href: "/#/vpn/plans?coupon=WELCOME20", primary: true },
      { label: "下载 Lilyco Link v0.9.10 一键客户端", href: "/downloads/" },
      { label: "查看 AI 专线 1 分钟使用教程", href: "/guides/ai-proxy/" },
    ],
    sections: [
      {
        h2: "一、2026 主流 AI 会员各地区月费对比（实时换算人民币）",
        table: {
          headers: ["地区", "货币", "ChatGPT Go", "ChatGPT Plus", "Claude Pro", "Google AI Pro (2TB)", "风控与支付门槛"],
          rows: [
            ["🇺🇸 美国（基准）", "USD", "$8.00 (¥53.5)", "$20.00 (¥133.8)", "$20.00 (¥133.8)", "$19.99 (¥133.7)", "⭐⭐ 需美区卡或美区礼品卡"],
            ["🇵🇭 菲律宾（Plus 最低）", "PHP", "₱300 (¥31.3)", "₱999 (¥104.3) ★", "₱1,290 (¥134.7)", "约 ¥115-130", "⭐⭐⭐ Plus 年付合 ¥86.9/月、Pro 省 ¥295；需菲区礼品卡/GCash"],
            ["🇯🇵 日本（综合首选）", "JPY", "¥1,400 (¥57.8)", "¥3,000 (¥123.9)", "¥3,000 (¥123.9)", "¥2,900 (¥119.8)", "⭐ 最省心：弱日元省 7-10%，日区礼品卡极成熟"],
            ["🇧🇷 巴西", "BRL", "本地低档", "R$99.90 (¥118.3)", "约 ¥125-135", "R$96.99 (¥114.9)", "⭐⭐⭐⭐ 需本地税号/Pix/巴区卡"],
            ["🇹🇷 土耳其", "TRY", "₺249.99 (¥32.4)", "₺999.99 (¥129.5)", "₺999.99 (¥129.5)", "₺719.99-999.99 (¥93-130)", "⭐⭐⭐⭐ 仅 YouTube Premium(¥15.5) 与 Go/AI Plus(¥32) 仍低价"],
            ["🇮🇳 印度", "INR", "₹399 (¥28.7) ★", "₹1,999 (¥143.9)", "₹1,999 (¥143.9)", "₹1,950 (¥140.4)", "⭐⭐⭐ Go 性价比极高；Plus 含 18% GST 反更贵"],
            ["🇮🇩 印尼", "IDR", "Rp 75,000 (¥27.2) ★", "约 ¥126.7", "约 ¥130+", "约 ¥125", "⭐⭐⭐ Go 全球最低价"],
            ["🇰🇷 韩国", "KRW", "₩13,000 (¥65.1)", "₩29,000 (¥145.3)", "约 ¥145", "约 ¥145", "⭐⭐ 含税偏贵，但国内连接延迟低"],
            ["🇳🇬 尼日利亚", "NGN", "本地低档", "₦31,500 (¥151.0)", "₦29,900+ (¥144+)", "已调价无优势", "⭐⭐⭐⭐⭐ 涨价且严查锁卡，不再推荐"],
          ],
        },
        note: "说明：Cursor Pro（$20）、Midjourney（$10-$120）与 GitHub Copilot（$10）网页端全球统一美元定价，基本无低价区；Perplexity Pro 日区 iOS 内购 ¥3,000（约 ¥123.9）同样享弱日元优惠；菲律宾 ChatGPT Plus 年付 ₱9,990（合 ¥86.9/月）、Pro 200 为 ₱9,990（约 ¥1,043/月）。",
        items: [
          "追求轻量低价：优先关注印尼（¥27/月）、印度（¥29/月）、菲律宾（¥31/月）或土耳其（¥32/月）的 ChatGPT Go / Google AI Plus 档位。",
          "追求 ChatGPT Plus 最低价：菲律宾区月付仅 ₱999（约 ¥104.3，省 22%）、年付合 ¥86.9/月，是当前主流 App Store 最低档。",
          "追求全栈省心（ChatGPT Plus / Claude Pro / Google AI Pro）：日本区凭借弱日元汇率全线比美区便宜 7%–10%，且日区 Apple 礼品卡最容易买到、风控最友好。",
        ],
      },
      {
        h2: "二、2026 Steam 11 大区域实时价格对比（官方 API 冬季特卖实测，单位：折合人民币 原价/现价）",
        table: {
          headers: ["代表大作", "🇨🇳 国区", "🇵🇭 菲律宾", "🇯🇵 日区", "🇺🇦 乌克兰", "🇮🇳 印度", "🇧🇷 巴西", "🇹🇷 土区(USD)", "🇦🇷 阿区(USD)", "🇺🇸 美区"],
          rows: [
            ["黑神话：悟空 (-30%)", "¥268 / ¥188", "¥271 / ¥190", "¥314 / ¥220", "¥253 / ¥177 ★", "¥259 / ¥181", "¥272 / ¥191", "¥401 / ¥281", "¥401 / ¥281", "¥401 / ¥281"],
            ["艾尔登法环 (-35%)", "¥298 / ¥194", "¥250 / ¥163 ★", "¥382 / ¥248", "¥268 / ¥174", "¥259 / ¥168", "¥325 / ¥211", "¥268 / ¥174", "¥321 / ¥209", "¥401 / ¥261"],
            ["赛博朋克 2077 (-70%)", "¥298 / ¥89", "¥271 / ¥81", "¥363 / ¥109", "¥208 / ¥62 ★", "¥216 / ¥65", "¥237 / ¥71", "¥301 / ¥90", "¥301 / ¥90", "¥401 / ¥120"],
            ["博德之门 3 (-35%)", "¥268 / ¥174", "¥271 / ¥176", "¥351 / ¥228", "¥134 / ¥87 ★", "¥216 / ¥140", "¥237 / ¥154", "¥234 / ¥152", "¥234 / ¥152", "¥401 / ¥261"],
            ["怪物猎人：荒野 (-25%)", "¥198 / ¥148", "¥187 / ¥140", "¥206 / ¥155", "¥208 / ¥156", "¥180 / ¥135 ★", "¥200 / ¥150", "¥201 / ¥150", "¥194 / ¥146", "¥268 / ¥201"],
            ["星露谷物语 (-40%)", "¥48 / ¥29", "¥44 / ¥26", "¥61 / ¥37", "¥34 / ¥20", "¥34 / ¥21", "¥30 / ¥18 ★", "¥40 / ¥24", "¥33 / ¥20", "¥100 / ¥60"],
          ],
        },
        note: "数据来源：store.steampowered.com 官方 Store API 实时查询（2026-12-27）。",
        items: [
          "打破旧认知：Steam 土耳其与阿根廷早已改用美元结算（MENA-USD / LATAM-USD），像《黑神话：悟空》土/阿区现价 ¥281，反而比国区贵 50%。",
          "2026 Steam 真正低价四强：乌克兰（UA）、印度（IN）、菲律宾（PH，仍保留比索 PHP 本币结算，《艾尔登法环》仅 ¥163 全球最低）与国区（CN）。多数 3A 大作国区已非常便宜且零小红信风险。",
          "日区 Steam 并不比国区便宜（通常贵 5%–30%），玩家切日区主要是买锁国区日系游戏/DLC，或配合日区 Nintendo eShop / App Store 吃低汇率红利。",
        ],
      },
      {
        h2: "三、AI 订阅与日区使用：节点怎么选才能不降智、不封号？",
        items: [
          "首选高纯净度日本 / 美国节点：Lilyco 现已上线日本东京（实测国内 87–100 ms，Scamalytics 风险分 2/100，ProxyCheck risk=0 商业段，全解锁 ChatGPT / Claude API / Gemini / Netflix 非自制剧 / Steam 日区）与美国俄勒冈低风控专线（风险分 1/100）。",
          "使用 Claude 务必锁定单一固定节点：Claude 对“同账号短时间跨国乱跳 IP”极度敏感，请在 Lilyco Link 或 Clash 中将 AI 分组手动固定在「🇯🇵 日本东京」或「🇺🇸 美国俄勒冈」，避免自动切区触发风控。",
          "远离黑卡与批量脚本：无论是外区 Apple 礼品卡还是 ChatGPT 试用活动，请通过合规渠道充值，不要使用来路不明的黑卡或自动化脚本刷号，以免主账号被连坐封禁。",
        ],
      },
    ],
    faqs: [
      {
        q: "2026 年 ChatGPT Plus 哪个国家最便宜？菲律宾、土耳其和日本怎么选？",
        a: "按 2026 年 12 月汇率，菲律宾区最低（₱999 ≈ ¥104.3/月，年付合 ¥86.9/月，Pro 200 也便宜近 ¥300），其次是巴西（约 ¥118/月）和日本（¥3,000 ≈ ¥123.9/月）；土耳其已涨至 ₺999.99（约 ¥130/月），尼日利亚更涨至 ¥151/月。若图省心买礼品卡推荐日本，若能搞定菲区礼品卡/GCash 则菲律宾最划算。",
      },
      {
        q: "Steam 土耳其区和阿根廷区现在还能低价买游戏吗？",
        a: "不能了。Steam 已将土耳其与阿根廷全部切换为美元计价（MENA-USD / LATAM-USD），部分 3A 大作甚至与美区同价。目前 Steam 真正便宜的地区是乌克兰、印度、菲律宾（仍为 PHP 本币结算）以及中国大陆国区。",
      },
      {
        q: "想用日区低汇率买 ChatGPT / Claude / 苹果礼品卡，对代理节点有什么要求？",
        a: "要求日本出口 IP 归属地全库一致为 JP、风险分低且连接稳定。Lilyco 日本东京专线实测 Scamalytics 风险分仅 2/100、国内延迟 87–100 ms，可直接识别日区 JPY 定价并流畅完成日常 AI 对话与商店访问。",
      },
      {
        q: "为什么登 Claude 网页版容易被封号？怎么避免？",
        a: "Claude 风控最忌讳两件事：高风险共享机房 IP 和频繁跨国切换出口。建议在客户端手动锁定 Lilyco 日本东京或俄勒冈低风控节点，保持单一地区稳定登录。",
      },
      {
        q: "Cursor Pro 和 Midjourney 有没有便宜的低价区？",
        a: "目前没有。Cursor Pro（$20/月）与 Midjourney（$10–$120/月）网页端均为全球统一美元结算，切到土耳其或巴西反而可能被银行或当地数字税额外多收 10%–20%。",
      },
    ],
  },
  {
    slug: "moji-manga",
    title: "墨页漫画（Moji）十万册无广告漫画在线阅读、模糊搜索与多端书架同步指南 | Lilyco",
    description:
      "墨页漫画（moji.lilyco42.top）收录十万册热门日漫与国漫，支持中日英多别名毫秒模糊检索、无广告沉浸阅读、跨端书架云同步与离线包导入。",
    keywords:
      "墨页漫画,Moji 漫画,无广告漫画网站,在线漫画阅读,十万册漫画检索,漫画书架同步,葬送的芙莉莲,进击的巨人,海贼王",
    h1: "墨页漫画（Moji）：十万册无广告漫画检索与多端阅读指南",
    lead:
      "墨页漫画专注纯净阅读体验：零弹窗广告、毫秒级多别名搜索、单双页/条漫自由切换，并与 Lilyco 统一账号自动同步书架与阅读进度。",
    ctas: [
      { label: "立即进入墨页漫画 ↗", href: "https://moji.lilyco42.top/", primary: true },
      { label: "开通漫画会员 / 查看权益", href: "/#/apps" },
      { label: "下载手机 / 桌面客户端", href: "/downloads/" },
    ],
    sections: [
      {
        h2: "核心特性",
        items: [
          "十万册书目秒级召回：支持中文、日文、英文别名及漏字/异序模糊检索，找书不费力。",
          "多端云书架与签到额度：每日免费签到可领取阅读额度；登录 Lilyco 账号后，网页、Android 手机端与桌面端自动同步收藏和历史页码。",
          "会员无限畅读：需要大阅读量时，可在 Lilyco「应用会员」用钱包积分一键兑换墨页漫画会员，自动签发并生效。",
        ],
      },
    ],
    faqs: [
      {
        q: "墨页漫画免费吗？在哪里开通会员？",
        a: "墨页漫画无任何广告，登录账号后每日签到即可领取免费阅读额度；如需无限阅读或更高配额，可在 lilyco42.top 应用会员页用积分一键兑换。",
      },
    ],
  },
  {
    slug: "lyco-music",
    title: "Lyco Music 跨平台音乐播放器：免登试听、桌面/手机悬浮歌词与无损音质指南 | Lilyco",
    description:
      "Lyco Music（music.lilyco42.top）聚合多平台音源，网页端支持游客每日 5 首免登试听与同步歌词，搭配 Lilyco App 支持 Windows/macOS/Linux 桌面悬浮歌词与 Android 系统悬浮窗歌词。",
    keywords:
      "Lyco Music,跨平台音乐播放器,桌面悬浮歌词,Linux 悬浮歌词,Android 悬浮歌词,无损音乐,歌单导入,网易云歌单同步",
    h1: "Lyco Music：网页免登试听 + 全平台桌面/手机悬浮歌词指南",
    lead:
      "打开网页就能直接搜索并试听多音源歌曲；安装 Lilyco App 桌面端或 Android 手机端，更可解锁置顶防误触悬浮歌词、系统托盘与全局媒体键控制。",
    ctas: [
      { label: "立即打开 Lyco Music 网页版 ↗", href: "https://music.lilyco42.top/app/", primary: true },
      { label: "下载支持悬浮歌词的 Lilyco App", href: "/downloads/" },
      { label: "查看音乐会员与云同步", href: "/#/apps" },
    ],
    sections: [
      {
        h2: "为什么选择 Lyco Music？",
        items: [
          "游客零门槛试听：无需注册登录，打开即可每日免费试听 5 首歌曲并查看同步滚动歌词；免费登录 Lilyco 账号后解锁更高每日额度与歌单收藏。",
          "真正的跨平台悬浮歌词：Windows、macOS、Linux（自动适配 Wayland/XWayland 置顶与点击穿透）及 Android 系统悬浮窗均可实时跟随播放高亮当前句。",
          "外部歌单轻松导入与云同步：支持粘贴歌单链接快速导入，开通音乐会员即可跨设备实时云同步喜欢与自建歌单。",
        ],
      },
    ],
    faqs: [
      {
        q: "Lyco Music 必须登录才能听歌吗？",
        a: "不需要。未登录游客每天可直接试听 5 首歌曲并查看同步歌词；登录 Lilyco 账号后可解锁更多播放额度、下载歌曲与跨设备云同步。",
      },
    ],
  },
  {
    slug: "lilyco-app",
    title: "Lilyco App & Lilyco Link 官方客户端下载指南（Android / Windows / macOS / Linux）",
    description:
      "Lilyco 官方全平台客户端下载与安装指南：含 Lilyco App v0.5.2（Android 手机端与全平台桌面端，内置悬浮歌词与自动更新）及 Lilyco Link v0.9.10 一键代理客户端，提供国内夸克网盘满速与海外直链双通道。",
    keywords:
      "Lilyco App 下载,Lilyco Android APK,Lilyco 桌面端,Lilyco Link 下载,Windows MSI,Linux AppImage,夸克网盘满速下载",
    h1: "Lilyco App & Lilyco Link 全平台官方客户端下载与安装指南",
    lead:
      "所有官方安装包均提供 SHA-256 校验与正式签名，国内访问自动分流夸克网盘满速镜像，海外提供 Cloudflare R2 与 GitHub Releases 边缘直链。",
    ctas: [
      { label: "打开官方资源下载中心 →", href: "/downloads/", primary: true },
      { label: "查看 AI 专线配置教程", href: "/setup/" },
      { label: "返回全功能引导中心", href: "/guides/" },
    ],
    sections: [
      {
        h2: "两款客户端该怎么选？",
        items: [
          "Lilyco App（v0.5.2）：适合日常看漫画、听音乐、用 AI 绘图与管理账号。内置 Android 5 Tab 原生导航、手机/桌面悬浮歌词、原图直存相册、系统托盘与应用内自动更新。",
          "Lilyco Link（v0.9.10）：专门用于 AI 加速与海外网络访问的一键代理客户端（基于 FlClash）。登录 Lilyco 账号即自动同步订阅节点，一键开启加速，新手无需折腾任何配置。",
        ],
      },
    ],
    faqs: [
      {
        q: "国内下载 APK 或电脑端太慢怎么办？",
        a: "访问 lilyco42.top/downloads/ 资源下载中心，国内用户点击客户端按钮会自动优先提供夸克网盘满速分流，同时保留 R2 边缘直链与 GitHub Releases 归档。",
      },
    ],
  },
  {
    slug: "ai-studio",
    title: "Nano Banana 3 / GPT Image AI 绘图与高精度抠图使用与积分扣费指南 | Lilyco",
    description:
      "国内免代理直连使用 Google Nano Banana 3、GPT Image 文生图、反推提示词、复制画风、双图换装与高精度透明通道抠图（cutout.lilyco42.top），积分按次扣费、用多少充多少。",
    keywords:
      "Nano Banana 3,GPT Image,AI 绘图,免代理 AI 生图,反推提示词,AI 抠图,透明背景导出,cutout.lilyco42.top,draw.lilyco42.top",
    h1: "Nano Banana 3 / GPT Image AI 绘图与高精度抠图指南",
    lead:
      "无需自备海外信用卡或复杂代理环境，使用同一个 Lilyco 账号即可在浏览器或客户端内直接生图、反推提示词、学习画风并一键抠图导出透明 PNG。",
    ctas: [
      { label: "打开 AI 绘图工坊 ↗", href: "https://draw.lilyco42.top/", primary: true },
      { label: "打开高精度抠图库 ↗", href: "https://cutout.lilyco42.top/" },
      { label: "支付宝 / 微信充值积分", href: "/#/wallet" },
    ],
    sections: [
      {
        h2: "AI 绘图工坊（draw.lilyco42.top）核心玩法",
        items: [
          "多模型直连生图：支持 Google Nano Banana 3、GPT Image 等前沿图像模型，适合动漫插画、角色设计、电商海报与写实摄影。",
          "反推提示词与画风学习：上传参考图即可反推结构化英文/中文提示词，支持保持人物特征换装、复制画风与局部重绘。",
          "透明按次计费：消耗 Lilyco 统一积分，无强制包月捆绑，余额永久有效。",
        ],
      },
      {
        h2: "AI 高精度抠图与透明素材库（cutout.lilyco42.top）",
        items: [
          "发丝级高精度去背：针对二次元立绘、人像与商品图优化边缘抠图，一键导出无损透明背景 PNG。",
          "云端个人作品画廊：生成与抠图历史自动归档，移动端支持长按或一键原图直存手机相册。",
        ],
      },
    ],
    faqs: [
      {
        q: "AI 绘图需要单独开会员或绑定海外银行卡吗？",
        a: "不需要。直接在 lilyco42.top 钱包页使用支付宝或微信充值积分（1 元 = 10 积分），进入 draw.lilyco42.top 即可按次扣费使用。",
      },
      {
        q: "国内直接访问 draw.lilyco42.top 需要挂梯子吗？",
        a: "不需要，AI 绘图工坊与抠图作品库均支持免代理直连使用。",
      },
    ],
  },
  {
    slug: "topup-membership",
    title: "支付宝 / 微信 / 爱发电充值积分、礼品卡兑换与应用会员开通指南 | Lilyco",
    description:
      "Lilyco 统一积分充值与会员开通教程：支持支付宝收银台、微信扫码与爱发电原生充值（5 秒自动查单到账），也支持礼品卡一键兑换，可用于开通 AI 加速套餐、墨页漫画会员、Lyco Music 会员与 AI 绘图扣费。",
    keywords:
      "Lilyco 充值,支付宝充值,微信支付充值,爱发电充值,礼品卡兑换,墨页漫画会员,Lyco Music 会员,应用会员开通,积分余额",
    h1: "支付宝 / 微信充值积分、礼品卡与全应用会员开通指南",
    lead:
      "Lilyco 全生态使用同一份积分余额（1 元 = 10 积分）。充值后无需反复绑卡，随时随地一键兑换 AI 专线套餐、漫画会员、音乐会员或 AI 绘图额度。",
    ctas: [
      { label: "前往钱包充值积分 →", href: "/#/wallet", primary: true },
      { label: "兑换漫画 / 音乐应用会员", href: "/#/apps" },
      { label: "选购 AI 专线加速套餐", href: "/#/vpn/plans" },
    ],
    sections: [
      {
        h2: "3 种充值方式与到账说明",
        items: [
          "支付宝原生收银台：在钱包页输入金额发起订单，跳转支付宝付款后返回页面自动查单，通常 5 秒内自动入账积分。",
          "微信扫码支付：在钱包页生成微信 Native 收款二维码，扫码付款后页面每 5 秒自动核验状态并实时到账，也支持手动点「立即核验」。",
          "爱发电与礼品卡兑换：支持爱发电订单核验自动发分，或在钱包页输入礼品卡密直接兑换余额与指定会员时长。",
        ],
      },
      {
        h2: "积分能兑换哪些权益？",
        items: [
          "AI 专线加速套餐（Plus / Pro / Ultra）：在「VPN 套餐」页直接扣积分秒开订阅并同步至 Lilyco Link。",
          "墨页漫画会员 & Lyco Music 会员：在「应用会员」页一键兑换，系统自动签发权益到你的统一账号，刷新子站立即生效。",
          "AI 绘图、闲置集市担保交易与校园跑畅跑卡：全部直接复用同一积分账户，收支流水在钱包明细中逐笔可查。",
        ],
      },
    ],
    faqs: [
      {
        q: "支付宝或微信付款后没有立刻看到余额变化怎么办？",
        a: "请保持支付页打开约 5 秒等待自动查单，或点击「立即核验 / 刷新余额」按钮触发即时同步；系统内置幂等入账保护，绝不会重复扣费或漏单。如仍异常可在控制台提交工单并附订单号。",
      },
      {
        q: "充值的积分会过期吗？",
        a: "不会。充值获得的 Lilyco 积分永久有效，可自由分配用于专线套餐、应用会员、AI 绘图或闲置集市。",
      },
    ],
  },
  {
    slug: "market-campus",
    title: "Lilyco 闲置集市担保交易与校园跑（跑都不跑）下载、路线库与畅跑卡指南 | Lilyco",
    description:
      "了解 Lilyco 闲置集市（实物闲置与数字虚拟商品积分担保交易，验收后再结算）与校园跑（跑都不跑 Android APK 官方下载、历史路线分享与畅跑卡激活）完整使用流程。",
    keywords:
      "Lilyco 闲置集市,积分担保交易,数字商品交易,校园跑,跑都不跑 APK,校园跑路线库,畅跑卡,Lilyco Campus",
    h1: "闲置集市担保交易与校园跑（跑都不跑）使用指南",
    lead:
      "除了 AI 加速、漫画与音乐，Lilyco 还提供基于统一积分的闲置集市担保交易系统，以及面向高校用户的校园跑客户端与公开路线库。",
    ctas: [
      { label: "进入闲置集市 →", href: "/market/", primary: true },
      { label: "进入校园跑下载与路线库", href: "/campus/" },
      { label: "查看开发者 OpenAPI 文档", href: "/docs" },
    ],
    sections: [
      {
        h2: "闲置集市（/market/）如何保障交易安全？",
        items: [
          "积分托管担保：买家下单后积分先由平台托管冻结，待买家查看/验收数字卡密或确认收到实物后，积分才会结算给卖家。",
          "内置订单聊天与退款保护：每笔订单自带站内私信会话，支持卖家主动退款与高额交易二次验证（Step-up Auth）。",
          "支持实物与自动发货数字商品：卖家发布虚拟商品时可预设交付内容，买家付款后点「查看交付内容」即刻核验。",
        ],
      },
      {
        h2: "校园跑 · 跑都不跑（/campus/）使用流程",
        items: [
          "官方签名 APK 下载：在 /campus/ 页面或资源下载中心直接获取最新版 arm64-v8a 安装包，支持旧版平滑升级。",
          "路线库与账号管理：在 /campus/routes.html 浏览各校公开跑步路线，在 /campus/account.html 登录原账号查询积分与畅跑卡到期时间。",
          "畅跑卡与邀请奖励：支持支付宝原生开通畅跑卡，并在 /campus/referral.html 查看推广邀请记录。",
        ],
      },
    ],
    faqs: [
      {
        q: "闲置集市买虚拟商品会立刻把积分打给卖家吗？",
        a: "不会。买家必须先点击查看并验收交付内容，主动确认收货后系统才会将积分结算至卖家账户。",
      },
      {
        q: "校园跑提示签名冲突或更新失败怎么办？",
        a: "请确保仅从 lilyco42.top/campus/ 或 /downloads/ 下载官方正式签名包；若此前安装过第三方改包，请先卸载旧版再安装官方安装包。",
      },
    ],
  },
  {
    slug: "developer-api",
    title: "Lilyco 开发者文档：OpenAI 兼容密钥、一键开发换源与全生态 OpenAPI 3.1 接入指南",
    description:
      "面向开发者与效率用户的完整接入文档：在 draw.lilyco42.top 签发 sk-lilyco-* 兼容密钥接入 Cursor / Cherry Studio / OpenAI SDK，使用 chsrc 一行命令切换国内最快包管理镜像源，并查阅覆盖 5 大域名的 238 个 OpenAPI 3.1 接口。",
    keywords:
      "Lilyco OpenAPI,OpenAI 兼容接口,Cursor 自定义 API,Cherry Studio,sk-lilyco,chsrc 一键换源,Gemini 3 Pro API,Nano Banana API,Lilyco 开发者文档",
    h1: "开发者指南：OpenAI 兼容 API Key、一键换源脚本与全生态 OpenAPI 3.1",
    lead:
      "无论你是想在 Cursor / Cherry Studio / Python SDK 中直接调用 Gemini 3 Flash、Gemini 3.1 Pro 与 Nano Banana，还是给新装的 Linux / macOS / Windows 机器 10 秒换好国内最快镜像源，都在这一页搞定。",
    ctas: [
      { label: "打开主站 OpenAPI 3.1 文档 →", href: "/docs", primary: true },
      { label: "打开 AI 多模型与 /v1 文档 ↗", href: "https://draw.lilyco42.top/docs" },
      { label: "查看 AI 绘图与多模型工作台 ↗", href: "https://draw.lilyco42.top/" },
    ],
    sections: [
      {
        h2: "1. 使用 OpenAI 兼容接口接入 Cursor / Cherry Studio / SDK",
        items: [
          "签发密钥：登录 draw.lilyco42.top（自动复用 Lilyco 统一账号），在控制台创建 sk-lilyco-* 专属 API Key（SHA-256 哈希存储，创建时展示一次明文）。",
          "填入配置：Base URL 填写 https://draw.lilyco42.top/v1，API Key 填入刚刚生成的 sk-lilyco-*，即可兼容标准 OpenAI /v1/models、/v1/chat/completions、/v1/images/generations、/v1/audio/speech 与 /v1/embeddings。",
          "智能扣费策略：AI 会员优先消耗每日免费对话/生图/语音额度，超出后再按积分余额透明扣费。",
        ],
      },
      {
        h2: "2. 一行命令完成全语言国内镜像测速换源（0 代理流量）",
        items: [
          "Linux / macOS / Termux / WSL：执行 curl -fsSL https://lilyco42.top/sub/dev.sh | bash，自动安装 chsrc 并为本机已有的 npm / pnpm / yarn / pip / uv / cargo / go / brew 测速切换到最快国内镜像。",
          "Windows PowerShell：执行 iex (irm https://lilyco42.top/sub/dev.ps1)，自动测速切换 Windows 下常用开发工具与包管理器镜像源。",
          "零代理流量消耗：配合 Lilyco 专线默认直连分流规则，所有国内镜像下载均自动走 DIRECT 直连，不消耗任何海外专线流量。",
        ],
      },
      {
        h2: "3. 全生态 5 域 OpenAPI 3.1 交互式文档总览（共 238 个线上接口）",
        items: [
          "主站核心与支付/商城/集市/校园跑/下载（123 接口）：https://lilyco42.top/docs（JSON：https://lilyco42.top/api/v1/openapi.json）",
          "墨页漫画 Moji（50 接口）：https://moji.lilyco42.top/docs/（JSON：https://moji.lilyco42.top/openapi.json）",
          "Lyco Music 音乐平台（24 接口）：https://music.lilyco42.top/docs（JSON：https://music.lilyco42.top/openapi.json）",
          "AI 绘图与 OpenAI /v1 网关（28 接口）：https://draw.lilyco42.top/docs（JSON：https://draw.lilyco42.top/openapi.json）",
          "AI 高精度抠图作品库（13 接口）：https://cutout.lilyco42.top/docs（JSON：https://cutout.lilyco42.top/openapi.json）",
        ],
      },
    ],
    faqs: [
      {
        q: "OpenAI 兼容接口支持流式输出（SSE）和函数/视觉能力吗？",
        a: "支持。https://draw.lilyco42.top/v1/chat/completions 原生支持 stream=true 流式输出，并由 Vertex AI Gemini 3 Flash 与 Gemini 3.1 Pro 提供底层推理。",
      },
      {
        q: "一键换源脚本安全吗？会修改系统代理配置吗？",
        a: "脚本完全透明可读，直接用浏览器或 curl 打开即可审查源码；它只为已安装的开发包管理器切换官方国内镜像源，不会改动系统代理设置。",
      },
    ],
  },
  {
    slug: "chatgpt-claude-fix",
    title: "2026 ChatGPT / Claude / Gemini 地区不可用、降智与支付被拒完整排查指南 | Lilyco",
    description:
      "2026 年实测解决 ChatGPT 提示 Access Denied / 降智、Claude 封号风控、Gemini 地区不可用与 Stripe / Google Play 支付被拒：看懂 IP 欺诈分、香港节点误切与商店分流 3 大核心原因。",
    keywords:
      "ChatGPT 地区不可用,ChatGPT 降智解决,Claude 封号,Claude 403,Gemini 地区不支持,Stripe 支付被拒,Google Play 无法付款,低风控日本节点,OpenAI 代理",
    h1: "2026 ChatGPT / Claude / Gemini 地区不可用、降智与支付被拒完整排查指南",
    lead:
      "80% 的 ChatGPT 降智、Claude 封号、Gemini 地区不支持以及 Stripe / Google Play 砍单，都不是账号或银行卡问题，而是代理 IP 欺诈分过高或分流规则漏掉了支付域名。下面 3 分钟带你定位并彻底修好。",
    ctas: [
      { label: "体验日本 87ms 低风控节点（¥14.9 起 · 8 折码 WELCOME20）→", href: "/#/vpn/plans?coupon=WELCOME20", primary: true },
      { label: "查看 2026 AI & Steam 11 国省钱表", href: "/guides/ai-steam-pricing/" },
      { label: "Clash AI 与支付分流规则详解", href: "/guides/clash-ai-routing/" },
    ],
    sections: [
      {
        h2: "一、为什么总弹验证、降智或提示「所在地区不受支持」？",
        items: [
          "原因 1（最高频）：Clash 的 AI 策略组用了 url-test 自动测速，结果香港节点延迟最低被自动选中——而 OpenAI、Claude 与 Gemini 均不支持香港 IP，直接返回 403 或触发降智。",
          "原因 2：使用了万人共享的廉价机房 IP，Scamalytics 欺诈分高达 80–100，OpenAI 自动把模型降级为轻量版，Claude 直接风控封号。",
          "原因 3：WebRTC 或 DNS 泄露真实国内 IP，导致浏览器指纹与出口国家不一致。",
        ],
      },
      {
        h2: "二、为什么 Google Play / Stripe 订阅 ChatGPT Plus 总是被拒付？",
        items: [
          "多数默认规则把 play.google.com、pay.google.com、payments.google.com、js.stripe.com 漏在了 GEOSITE,cn,DIRECT 之后，造成“主站走日本、扣款走直连”的致命风控冲突。",
          "正确做法：将 🤖 AI 策略组改为手动选择并默认锁定日本（JP）或美国（US），并在国内直连规则之前增加独立的「🛒 商店与支付」策略组，确保账号区服、页面 IP 与支付网关 IP 三者完全一致。",
        ],
      },
      {
        h2: "三、1 分钟零折腾解决方案（Lilyco 日本 87ms 低风控专线）",
        items: [
          "东京节点实测延迟 87ms，IP 风险分 Scamalytics 2/100、ProxyCheck risk=0，4/4 DNSBL 全绿，原生解锁 ChatGPT / Claude / Gemini / Cursor 与 Steam 日区。",
          "订阅已内置修复后的 🤖 AI（默认日本）与 🛒 商店与支付前置分流规则，支持微信 / 支付宝一步扫码直购，尝鲜卡 ¥14.9 起，叠加新客码 WELCOME20 折后仅 ¥11.92。",
        ],
      },
    ],
    faqs: [
      {
        q: "换了低风控日本节点后，ChatGPT 降智会立刻恢复吗？",
        a: "通常切换干净 IP 并刷新会话（或清一次 Cookie 重新登录）后即可恢复完整推理能力，不再频繁弹出 Cloudflare 人机验证。",
      },
      {
        q: "不会手动改 Clash 规则怎么办？",
        a: "使用 Lilyco 订阅或直接下载 Lilyco Link v0.9.10 客户端登录，AI 与商店支付分流规则已默认配置完毕，无需手动写一行 YAML。",
      },
    ],
  },
  {
    slug: "clash-ai-routing",
    title: "2026 Clash Verge / sing-box 分流规则配置：解决 OpenAI 403 与 Google Play 砍单 | Lilyco",
    description:
      "2026 最新 Clash Verge Rev、Mihomo 与 sing-box 分流最佳实践：如何分离 TCP 极速与 UDP 游戏组、禁止 AI 组切入香港节点、并在 GEOSITE,cn 之前捕获 Google Play / Stripe / Auth0 / Steam 商店域名。",
    keywords:
      "Clash 分流规则,Clash Verge AI 分流,sing-box 规则,OpenAI 403 分流,Google Play 支付分流,Stripe 代理规则,Steam 分流配置,Lilyco 订阅",
    h1: "2026 Clash Verge / sing-box 分流规则配置：解决 OpenAI 403 与 Google Play 砍单",
    lead:
      "一套写对的 Clash / sing-box 分流规则，能让国内网站满速直连不费流量、AI 稳定锁在低风控日美节点、Google Play 与 Steam 支付零砍单。本文分享 Lilyco 生产环境实测跑通的规则结构。",
    ctas: [
      { label: "一键获取内置该规则的 Lilyco 订阅（¥14.9 起）→", href: "/#/vpn/plans?coupon=WELCOME20", primary: true },
      { label: "1 分钟客户端导入教程", href: "/setup/" },
      { label: "ChatGPT / Claude 风控排查指南", href: "/guides/chatgpt-claude-fix/" },
    ],
    sections: [
      {
        h2: "1. 必须避开的 3 个经典分流坑",
        items: [
          "坑 1：把 AI 组设成 url-test 自动测速——香港延迟 30ms 永远赢过日本 87ms，结果每次测速完 ChatGPT 和 Claude 立刻报地区不支持。",
          "坑 2：把商店和支付域名放在 GEOSITE,cn,DIRECT 后面——Google 支付接口常命中 CN 列表被放直连，直接触发跨区风控拒付。",
          "坑 3：TCP 浏览与 UDP 语音/游戏混在同一条线路，遇到丢包高的中转就会语音断续、网页转圈。",
        ],
      },
      {
        h2: "2. 推荐策略组顺序（Lilyco 生产订阅已内置）",
        items: [
          "🤖 AI（type: select，默认 🇯🇵 日本，备选 🇺🇸 美国，严禁包含香港/大陆节点）：覆盖 openai.com、chatgpt.com、anthropic.com、claude.ai、gemini.google.com、generativelanguage.googleapis.com、cursor.sh 等。",
          "🛒 商店与支付（type: select，置于 GEOSITE,cn,DIRECT 之前）：覆盖 play.google.com、pay.google.com、payments.google.com、stripe.com、auth0.com、apps.apple.com、store.steampowered.com。",
          "🎮 游戏与 UDP（Hysteria2 / TUIC v5 优先）与 ⚡ 自动测速（VLESS / AnyTLS TCP 优先）彻底分离。",
        ],
      },
    ],
    faqs: [
      {
        q: "这套分流规则支持哪些客户端？",
        a: "全面兼容 Clash Verge Rev、FlClash、Mihomo Party、Lilyco Link v0.9.10、Shadowrocket 与 sing-box。",
      },
      {
        q: "开启后访问百度、B 站或下载国内镜像会走代理流量吗？",
        a: "不会。国内域名与局域网 IP 全部直连 DIRECT，配合我们的 dev.sh 国内镜像测速换源脚本，日常开发几乎零流量损耗。",
      },
    ],
  },
];

const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Lilyco",
  url: origin + "/",
  description: copy.zh.intro,
  image: icon,
  inLanguage: ["zh-CN", "en"],
};

const homeFaq = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "在 Lilyco 哪里购买支持 ChatGPT / Claude / Gemini 的加速专线？",
      acceptedAnswer: {
        "@type": "Answer",
        text: "在 lilyco42.top 注册登录后，先在「钱包」使用支付宝或微信充值积分，随后进入「VPN 套餐」选择对应套餐兑换；安装 Lilyco Link 客户端登录同一账号即可自动同步节点一键加速。",
      },
    },
    {
      "@type": "Question",
      name: "Lilyco 支持哪些设备和系统？",
      acceptedAnswer: {
        "@type": "Answer",
        text: "支持网页端、Android 手机端以及 Windows、macOS、Linux 全平台桌面端，客户端均可在 lilyco42.top/downloads/ 资源下载中心获取。",
      },
    },
    {
      "@type": "Question",
      name: "墨页漫画、Lyco Music 和 AI 绘图需要分别注册账号吗？",
      acceptedAnswer: {
        "@type": "Answer",
        text: "不需要。一个 Lilyco 统一账号自动互通墨页漫画（moji.lilyco42.top）、Lyco Music（music.lilyco42.top）、AI 绘图（draw.lilyco42.top）及专线订阅。",
      },
    },
  ],
};

const sitemapEntries = [
  { loc: origin + "/", priority: "1.0" },
  { loc: origin + "/hub/", priority: "0.98" },
  { loc: origin + "/ai/", priority: "0.95" },
  { loc: origin + "/tools/", priority: "0.95" },
  { loc: origin + "/games/", priority: "0.9" },
  { loc: origin + "/llm/", priority: "0.92" },
  { loc: origin + "/guides/", priority: "0.95" },
  { loc: origin + "/setup/", priority: "0.9" },
  { loc: origin + "/downloads/", priority: "0.9" },
  { loc: origin + "/docs", priority: "0.85" },
  ...GUIDES.map((g) => ({ loc: `${origin}/guides/${g.slug}/`, priority: "0.9" })),
  { loc: origin + "/apps/zh/", priority: "0.8" },
  { loc: origin + "/apps/en/", priority: "0.8" },
  { loc: origin + "/campus/", priority: "0.7" },
];

let summary = `# Lilyco\n\n${copy.zh.intro}\n`;
for (const k of keys) {
  const t = copy[k];
  const lang = locales[k];
  const title = "Lilyco · " + t.directory;
  const apps = items.map(({ href }, i) => ({
    "@type": "ListItem",
    position: i + 1,
    url: href,
    name: t.names[i],
    description: t.details[i],
  }));
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    url: url(k),
    name: title,
    inLanguage: lang,
    description: t.intro,
    mainEntity: { "@type": "ItemList", itemListElement: apps },
  };
  summary +=
    `\n## [${title}](${url(k)})\n\n${t.intro}\n\n` +
    apps.map((a) => `- [${a.name}](${a.url}): ${a.description}\n`).join("");
  mkdirSync("dist/apps/" + k, { recursive: true });
  write(
    "apps/" + k + "/index.html",
    `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title>
${branding}
<meta name="description" content="${escape(t.intro)}">
<link rel="canonical" href="${url(k)}">
${alternates}
<meta property="og:title" content="${escape(title)}">
<meta property="og:url" content="${url(k)}">
<meta property="og:type" content="website">
<meta property="og:description" content="${escape(t.intro)}">
<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>
${baseStyle}</head><body>
<nav><a href="/">Lilyco · ${escape(t.home)}</a><span>${links}</span></nav>
<main><h1>${escape(title)}</h1><p>${escape(t.intro)}</p>
${apps.map((a) => `<article><h2><a href="${a.url}">${escape(a.name)}</a></h2><p>${escape(a.description)}</p></article>`).join("\n")}
<footer><a href="/guides/">全功能引导中心</a><a href="/guides/ai-proxy/">AI 专线加速指南</a><a href="/setup/">配置教程</a><a href="/downloads/">资源下载中心</a><a href="/docs">OpenAPI 文档</a></footer>
</main></body></html>\n`,
  );
}

summary += "\n## 全功能使用引导与文档中心\n\n";
summary += `- [Lilyco 创意广场（创作·游玩·开发一站式入口）](${origin}/hub/): 聚合 AI 绘图、AI 交互小说、每日随机 60–120 体验点、大模型 API 广场、15 合 1 免费工具与 3 款离线小游戏。\n`;
summary += `- [Lilyco 15合1 免费创意工具箱](${origin}/tools/): 免费免登录使用封面生成器、B站高清封面提取、从夯到拉排行榜、图片裁切压缩加水印九宫格、二维码、取色器、JSON 格式化、密码/UUID、时间戳与视频抽帧。\n`;
summary += `- [Lilyco 离线小游戏中心](${origin}/games/): 4 轨节奏方格音游、离线像素小恐龙、经典 2048，打开即玩。\n`;
summary += `- [Lilyco 大模型 API 模型广场](${origin}/llm/): 兼容 OpenAI /v1 协议直连 Gemini 4 Hydrogen / 3.8 Flash / 3.1 Pro / Nano Banana 3。\n`;
summary += `- [Lilyco 全功能使用引导中心](${origin}/guides/): 按场景直达 AI 专线加速、墨页漫画、Lyco Music、AI 绘图抠图、充值与会员、客户端下载、闲置集市与校园跑完整教程。\n`;
summary += `- [客户端 1 分钟配置教程](${origin}/setup/): Lilyco Link 一键代理与 Clash Verge / sing-box / Shadowrocket 图文导入步骤。\n`;
summary += `- [官方资源下载中心](${origin}/downloads/): Android / Windows / macOS / Linux 全平台客户端直链与夸克网盘高速分流。\n`;
summary += `- [OpenAPI 3.1 完整接口文档](${origin}/docs): 覆盖统一认证、AI 专线订阅、支付充值、应用会员、闲置集市、校园跑与客户端更新清单的交互式 API 文档。\n`;

const guideNavHtml =
  `<a href="/guides/">全部指南总览</a> · ` +
  GUIDES.map(
    (g) => `<a href="/guides/${g.slug}/">${escape(g.h1.split("：")[0].split(" ")[0])}</a>`,
  ).join(" · ") +
  ` · <a href="/docs">OpenAPI 文档</a>`;

const guidesHubTitle =
  "Lilyco 全功能使用引导与文档中心 · AI 专线、漫画、音乐、AI 绘图、充值会员与 OpenAPI 文档";
const guidesHubDesc =
  "Lilyco 全生态官方使用指南与文档入口：涵盖 ChatGPT/Claude/Gemini AI 专线购买与 Lilyco Link 一键配置、墨页漫画、Lyco Music 悬浮歌词、Nano Banana 3 AI 绘图抠图、支付宝/微信充值与应用会员、闲置集市、校园跑及 OpenAPI 3.1 开发者文档。";
const guidesHubSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  url: `${origin}/guides/`,
  name: guidesHubTitle,
  inLanguage: "zh-CN",
  description: guidesHubDesc,
  mainEntity: {
    "@type": "ItemList",
    itemListElement: [
      ...GUIDES.map((g, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `${origin}/guides/${g.slug}/`,
        name: g.h1,
        description: g.description,
      })),
      {
        "@type": "ListItem",
        position: GUIDES.length + 1,
        url: `${origin}/setup/`,
        name: "客户端 1 分钟配置教程",
        description: "Lilyco Link 一键代理、Clash Verge、sing-box 与 Shadowrocket 图文导入指南。",
      },
      {
        "@type": "ListItem",
        position: GUIDES.length + 2,
        url: `${origin}/downloads/`,
        name: "官方资源下载中心",
        description: "Android / Windows / macOS / Linux 官方安装包、校验值与国内夸克高速源。",
      },
      {
        "@type": "ListItem",
        position: GUIDES.length + 3,
        url: `${origin}/docs`,
        name: "OpenAPI 3.1 开发者接口文档",
        description: "覆盖全平台 89 个接口的交互式 Scalar OpenAPI 3.1 文档。",
      },
    ],
  },
};
const guidesHubBreadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Lilyco 首页", item: origin + "/" },
    { "@type": "ListItem", position: 2, name: "全功能引导与文档中心", item: `${origin}/guides/` },
  ],
};

mkdirSync("dist/guides", { recursive: true });
write(
  "guides/index.html",
  `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(guidesHubTitle)}</title>
${branding}
<meta name="description" content="${escape(guidesHubDesc)}">
<meta name="keywords" content="Lilyco 使用指南,Lilyco 文档中心,ChatGPT 代理教程,墨页漫画教程,Lyco Music 悬浮歌词,Nano Banana 3 教程,Lilyco 充值教程,OpenAPI 文档">
<link rel="canonical" href="${origin}/guides/">
<meta property="og:title" content="${escape(guidesHubTitle)}">
<meta property="og:url" content="${origin}/guides/">
<meta property="og:type" content="website">
<meta property="og:description" content="${escape(guidesHubDesc)}">
<script type="application/ld+json">${JSON.stringify(guidesHubSchema).replaceAll("<", "\\u003c")}</script>
<script type="application/ld+json">${JSON.stringify(guidesHubBreadcrumb).replaceAll("<", "\\u003c")}</script>
${baseStyle}</head><body>
<nav><a href="/">← Lilyco 首页</a><span><a href="/setup/">配置教程</a> · <a href="/downloads/">资源下载中心</a> · <a href="/docs">OpenAPI 文档</a> · <a href="/apps/zh/">应用目录</a></span></nav>
<main>
<h1>Lilyco 全功能使用引导与文档中心</h1>
<p>把你要用的功能一步讲清：从 ChatGPT / Claude / Gemini 专线购买与一键客户端，到漫画、音乐悬浮歌词、AI 绘图、支付宝微信充值、闲置集市、校园跑与开发者 OpenAPI 3.1 接口，全站所有能力都在这里按场景归档。</p>
<div class="cta-row">
  <a class="btn btn-primary" href="/guides/ai-proxy/">🔥 AI 专线加速 1 分钟上手 →</a>
  <a class="btn" href="/setup/">客户端图文配置教程</a>
  <a class="btn" href="/downloads/">资源下载中心</a>
  <a class="btn" href="/docs">OpenAPI 3.1 接口文档</a>
</div>
${GUIDES.map(
  (g, idx) =>
    `<article><h2><a href="/guides/${g.slug}/">${idx + 1}. ${escape(g.h1)}</a></h2><p>${escape(g.description)}</p><p><a href="/guides/${g.slug}/">查看完整指南与常见问题 →</a></p></article>`,
).join("\n")}
<article><h2><a href="/docs">${GUIDES.length + 1}. OpenAPI 3.1 开发者接口文档（覆盖 123 个主站接口 + 全生态 238 接口）</a></h2><p>面向开发者与自动化工具的完整交互式 API 文档，涵盖统一 OAuth2 PKCE 认证、AI 专线订阅与节点状态、支付宝/微信/爱发电/USDT 支付、应用会员、闲置集市、校园跑（含全部路线库与支付）、R2 客户端下载与自动更新清单，并直连墨页漫画（50）、Lyco Music（24）、AI 绘图（28）与抠图（13）子站 OpenAPI 3.1 规范。</p><p><a href="/docs">打开交互式 OpenAPI 文档 →</a> · <a href="/docs/openapi.json">主站 OpenAPI JSON</a> · <a href="https://music.lilyco42.top/docs" target="_blank" rel="noreferrer">Music API</a> · <a href="https://moji.lilyco42.top/docs/" target="_blank" rel="noreferrer">Moji API</a> · <a href="https://draw.lilyco42.top/docs" target="_blank" rel="noreferrer">Draw AI API</a> · <a href="https://cutout.lilyco42.top/docs" target="_blank" rel="noreferrer">Cutout API</a></p></article>
<footer><a href="/">返回首页</a><a href="/setup/">配置教程</a><a href="/downloads/">资源下载中心</a><a href="/apps/zh/">中文应用目录</a><a href="/apps/en/">English Directory</a><a href="/docs">OpenAPI 文档</a></footer>
</main></body></html>\n`,
);

for (const g of GUIDES) {
  const pageUrl = `${origin}/guides/${g.slug}/`;
  summary += `- [${g.h1}](${pageUrl}): ${g.description}\n`;
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Lilyco 首页", item: origin + "/" },
      { "@type": "ListItem", position: 2, name: "全功能引导中心", item: `${origin}/guides/` },
      { "@type": "ListItem", position: 3, name: g.h1, item: pageUrl },
    ],
  };
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.h1,
    description: g.description,
    url: pageUrl,
    inLanguage: "zh-CN",
    datePublished: today,
    dateModified: today,
    author: { "@type": "Organization", name: "Lilyco", url: origin + "/" },
    publisher: {
      "@type": "Organization",
      name: "Lilyco",
      logo: { "@type": "ImageObject", url: icon },
    },
  };
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: g.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  mkdirSync(`dist/guides/${g.slug}`, { recursive: true });
  write(
    `guides/${g.slug}/index.html`,
    `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(g.title)}</title>
${branding}
<meta name="description" content="${escape(g.description)}">
<meta name="keywords" content="${escape(g.keywords)}">
<link rel="canonical" href="${pageUrl}">
<meta property="og:title" content="${escape(g.title)}">
<meta property="og:url" content="${pageUrl}">
<meta property="og:type" content="article">
<meta property="og:description" content="${escape(g.description)}">
<script type="application/ld+json">${JSON.stringify(articleSchema).replaceAll("<", "\\u003c")}</script>
<script type="application/ld+json">${JSON.stringify(breadcrumb).replaceAll("<", "\\u003c")}</script>
<script type="application/ld+json">${JSON.stringify(faqSchema).replaceAll("<", "\\u003c")}</script>
${baseStyle}</head><body>
<nav><a href="/guides/">← 全功能引导中心</a><span><a href="/">首页</a> · <a href="/downloads/">资源下载中心</a> · <a href="/setup/">配置教程</a> · <a href="/docs">OpenAPI 文档</a></span></nav>
<main>
<h1>${escape(g.h1)}</h1>
<p>${escape(g.lead)}</p>
<div class="cta-row">${g.ctas
      .map(
        (c) =>
          `<a class="btn${c.primary ? " btn-primary" : ""}" href="${escape(c.href)}"${c.href.startsWith("http") ? ' target="_blank" rel="noreferrer"' : ""}>${escape(c.label)}</a>`,
      )
      .join("")}</div>
${g.sections
      .map((s) => {
        const tbl = s.table
          ? `<div class="tbl-wrap"><table><thead><tr>${s.table.headers
              .map((h) => `<th>${escape(h)}</th>`)
              .join("")}</tr></thead><tbody>${s.table.rows
              .map(
                (row) =>
                  `<tr>${row.map((cell) => `<td>${escape(cell)}</td>`).join("")}</tr>`,
              )
              .join("")}</tbody></table></div>`
          : "";
        const note = s.note ? `<p class="note">${escape(s.note)}</p>` : "";
        const list = s.items?.length
          ? `<ul>${s.items.map((it) => `<li>${escape(it)}</li>`).join("")}</ul>`
          : "";
        return `<section class="card"><h2>${escape(s.h2)}</h2>${tbl}${note}${list}</section>`;
      })
      .join("\n")}
<section class="card"><h2>常见问题（FAQ）</h2>${g.faqs
      .map((f) => `<p><strong>${escape(f.q)}</strong></p><p>${escape(f.a)}</p>`)
      .join("")}</section>
<footer><span>更多指南：</span>${guideNavHtml}</footer>
</main></body></html>\n`,
  );
}

mkdirSync("dist/ai", { recursive: true });
{
  const aiTitle = "国内免代理 AI 对话与绘图工作台 · Gemini 4 / 3.1 Pro / Nano Banana 3 浏览器直用 | Lilyco";
  const aiDesc = "无需代理、无需海外银行卡：国内浏览器直接对话 Google Gemini 4 Hydrogen / 3.1 Pro / 3.8 Flash，使用 Nano Banana 3 与 GPT Image 高清生图抠图，并支持 OpenAI /v1 Key 接入 Cursor。每日 5 次免费试聊，7 天体验仅 ¥4.9，月卡 ¥19.9。";
  const aiUrl = `${origin}/ai/`;
  const aiSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Lilyco AI 对话与绘图工作台",
    applicationCategory: "ProductivityApplication",
    operatingSystem: "Web",
    url: aiUrl,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "CNY",
      lowPrice: "4.9",
      highPrice: "119",
      offerCount: "4",
    },
  };
  write(
    "ai/index.html",
    `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(aiTitle)}</title>
${branding}
<meta name="description" content="${escape(aiDesc)}">
<meta name="keywords" content="国内免代理 AI,Gemini 4 中文直连,Gemini 3.1 Pro,Nano Banana 3 生图,Cursor API,国内直连 AI 绘图,GPT Image,Lilyco AI">
<link rel="canonical" href="${aiUrl}">
<meta property="og:title" content="${escape(aiTitle)}">
<meta property="og:url" content="${aiUrl}">
<meta property="og:type" content="website">
<meta property="og:description" content="${escape(aiDesc)}">
<script type="application/ld+json">${JSON.stringify(aiSchema).replaceAll("<", "\\u003c")}</script>
${baseStyle}
<style>
.ai-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:.85rem;margin-block:1rem}
.ai-tier{display:flex;flex-direction:column;gap:.5rem;padding:1.1rem;border-radius:16px;background:light-dark(#f0f4f9,#1e1f20);border:1px solid light-dark(rgba(28,28,28,.1),rgba(255,255,255,.12))}
.ai-tier.hot{border-color:light-dark(#1157ce,#a1c9ff);box-shadow:0 6px 24px light-dark(rgba(17,87,206,.12),rgba(161,201,255,.1))}
.ai-badge{display:inline-block;width:fit-content;font-size:.76rem;font-weight:600;padding:.15rem .55rem;border-radius:999px;background:light-dark(#dbeafe,#1e3a5f);color:light-dark(#1157ce,#a1c9ff)}
.ai-price{font-size:1.65rem;font-weight:700;letter-spacing:-.02em;margin:.2rem 0}
.ai-price span{font-size:.85rem;font-weight:400;opacity:.75}
.ai-tier ul{margin:.2rem 0 .6rem;padding-left:1.15rem;font-size:.88rem}
.ai-tier .btn{margin-top:auto;justify-content:center}
</style>
</head><body>
<nav><a href="/">← Lilyco 首页</a><span><a href="/#/vpn/plans?plan=trial_3d">¥1.9 AI 专线体验</a> · <a href="/#/memberships">应用会员</a> · <a href="/downloads/">客户端下载</a> · <a href="/docs">OpenAPI</a></span></nav>
<main>
<h1>国内免代理 · 浏览器直接用 Gemini 4 对话 + Nano Banana 3 生图</h1>
<p>不用折腾代理客户端、不用海外手机号和外币卡：打开浏览器即可直接用 Google Vertex AI 旗舰模型写代码、读论文、生成商业海报与透明抠图，还支持一键签发 OpenAI <code>/v1</code> Key 接入 Cursor / Cherry Studio。每天自带 <strong>5 次免费试聊</strong>，微信 / 支付宝 10 秒自动开通。</p>
<div class="cta-row">
  <a class="btn btn-primary" href="/#/memberships?sku=ai_trial_7d">🔥 ¥4.9 体验 7 天全功能 →</a>
  <a class="btn" href="https://draw.lilyco42.top/?tab=story" target="_blank" rel="noreferrer">🎁 每日领 20 体验点 · 玩 AI 交互小说 ↗</a>
  <a class="btn" href="https://draw.lilyco42.top/" target="_blank" rel="noreferrer">进入 AI 绘图 & 试聊 ↗</a>
  <a class="btn" href="/tools/">免费创意工具箱（从夯到拉 / B站封面）</a>
</div>

<section class="card">
  <h2>为什么大家直接用 Lilyco AI 工作台？</h2>
  <div class="tbl-wrap"><table>
    <thead><tr><th>对比维度</th><th>自己折腾海外官方会员</th><th>Lilyco 国内直连 AI 工作台</th></tr></thead>
    <tbody>
      <tr><td>月均开销</td><td>¥140–¥160 / 月 + 代理费</td><td><strong>¥4.9 体验 7 天 · 月卡仅 ¥19.9</strong></td></tr>
      <tr><td>网络与门槛</td><td>需海外卡、手机号、防封环境</td><td><strong>国内浏览器直接打开即用，零配置</strong></td></tr>
      <tr><td>核心能力</td><td>单一对话，生图常限流</td><td><strong>Gemini 4 + 3.1 Pro + Nano Banana 3 生图 + 抠图 + TTS</strong></td></tr>
      <tr><td>开发者接入</td><td>需另购官方 API 额度</td><td><strong>内置 OpenAI /v1 Key，直连 Cursor / Cherry Studio</strong></td></tr>
      <tr><td>支付方式</td><td>外币信用卡 / 代充易封号</td><td><strong>微信 / 支付宝扫码 10 秒自动生效</strong></td></tr>
    </tbody>
  </table></div>
</section>

<h2 style="margin-top:1.5rem">选择适合你的 AI 会员档位（微信 / 支付宝一步直购）</h2>
<div class="ai-grid">
  <div class="ai-tier hot">
    <span class="ai-badge">新客破冰 · 推荐先试</span>
    <strong>AI 7 天尝鲜体验卡</strong>
    <div class="ai-price">¥4.9 <span>/ 7 天</span></div>
    <ul>
      <li>每日 80 次 Gemini 3.8 Flash</li>
      <li>每日 10 次 Gemini 4 / 3.1 Pro</li>
      <li>每日 3 张免费 Nano Banana 3 生图</li>
      <li>自带 OpenAI /v1 Key + 语音合成</li>
    </ul>
    <a class="btn btn-primary" href="/#/memberships?sku=ai_trial_7d">¥4.9 微信/支付宝体验 →</a>
  </div>
  <div class="ai-tier">
    <span class="ai-badge">日常主力 · 高性价比</span>
    <strong>AI Go 轻享月卡</strong>
    <div class="ai-price">¥19.9 <span>/ 30 天</span></div>
    <ul>
      <li>每日 80 次 Gemini 3.8 Flash</li>
      <li>每日 10 次 Gemini 4 / 3.1 Pro</li>
      <li>每日 3 张免费生图 + 超额 8 折</li>
      <li>每日 100 次语音 + OpenAI /v1 Key</li>
    </ul>
    <a class="btn" href="/#/memberships?sku=ai_go_1m">¥19.9 立即开通 →</a>
  </div>
  <div class="ai-tier hot">
    <span class="ai-badge">主推爆款 · 写代码/设计</span>
    <strong>AI Pro 旗舰月卡</strong>
    <div class="ai-price">¥49.9 <span>/ 30 天</span></div>
    <ul>
      <li>每日 300 次 Gemini 3.8 Flash</li>
      <li>每日 50 次 Gemini 4 / 3.1 Pro</li>
      <li>每日 10 张免费生图 + 超额 6 折</li>
      <li>每日 300 次语音 + OpenAI /v1 Key</li>
    </ul>
    <a class="btn btn-primary" href="/#/memberships?sku=ai_pro_1m">¥49.9 立即开通 →</a>
  </div>
  <div class="ai-tier">
    <span class="ai-badge">重度工作室 · 生图 5 折</span>
    <strong>AI Max 工作室月卡</strong>
    <div class="ai-price">¥119 <span>/ 30 天</span></div>
    <ul>
      <li>每日 1000 次 Gemini 3.8 Flash</li>
      <li>每日 200 次 Gemini 4 / 3.1 Pro</li>
      <li>每日 30 张免费生图 + 超额 5 折</li>
      <li>每日 500 次语音 + 高并发 /v1 Key</li>
    </ul>
    <a class="btn" href="/#/memberships?sku=ai_max_1m">¥119 立即开通 →</a>
  </div>
</div>

<section class="card">
  <h2>30 秒上手步骤</h2>
  <ul>
    <li><strong>第 1 步</strong>：点击上方「¥4.9 体验 7 天」或「先免费试聊 5 次」，用邮箱 10 秒注册/登录 Lilyco 统一账号。</li>
    <li><strong>第 2 步</strong>：微信或支付宝扫码付款，系统 10 秒自动到账并激活你的 AI 会员权益。</li>
    <li><strong>第 3 步</strong>：直接访问 <a href="https://draw.lilyco42.top/" target="_blank" rel="noreferrer">draw.lilyco42.top</a> 开聊 Gemini 4 / 生图，或在页面右上角生成 <code>sk-lilyco-*</code> 填入 Cursor / Cherry Studio。</li>
  </ul>
</section>

<footer>
  <a href="/">Lilyco 首页</a>
  <a href="/#/vpn/plans?plan=trial_3d">¥1.9 代理专线体验</a>
  <a href="https://draw.lilyco42.top/" target="_blank" rel="noreferrer">进入 AI 工作台 ↗</a>
  <a href="https://draw.lilyco42.top/docs" target="_blank" rel="noreferrer">AI OpenAPI 文档 ↗</a>
  <a href="/guides/">全部使用指南</a>
  <a href="/tools/">免费创意工具箱</a>
</footer>
</main></body></html>\n`,
  );
}

mkdirSync("dist/hub", { recursive: true });
write("hub/index.html", buildHubHtml({ origin, branding, escape }));

mkdirSync("dist/tools", { recursive: true });
write("tools/index.html", buildToolsHtml({ origin, branding, escape }));

mkdirSync("dist/games", { recursive: true });
write("games/index.html", buildGamesHtml({ origin, branding, escape }));

mkdirSync("dist/llm", { recursive: true });
write("llm/index.html", buildLlmHtml({ origin, branding, escape }));

write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map(
    (e) =>
      `  <url><loc>${e.loc}</loc><lastmod>${today}</lastmod><priority>${e.priority}</priority></url>`,
  )
  .join("\n")}
</urlset>\n`,
);
write(
  "robots.txt",
  "User-agent: *\nAllow: /\n" +
    [
      "/api/",
      "/internal/",
      "/wallet-api/",
      "/sub/",
      "/account/",
      "/proxy-studio/",
      "/studio/",
      "/panel/",
      "/downloads/*.apk",
      "/downloads/*.exe",
      "/downloads/*.msi",
      "/downloads/*.AppImage",
      "/downloads/*.dmg",
      "/lyco/",
      "/*?",
    ]
      .map((path) => "Disallow: " + path)
      .join("\n") +
    "\n\nSitemap: " +
    origin +
    "/sitemap.xml\n",
);
write("llms.txt", summary);

const crawlerLinks = [
  '<a href="/hub/">Lilyco 创意广场（AI 绘图 / AI 交互小说 / 每日 60–120 体验点 / 15合1工具 / 小游戏）</a>',
  '<a href="/ai/">国内免代理 AI 对话、交互小说与绘图工作台</a>',
  '<a href="/tools/">15合1 免费创意工具箱（从夯到拉 / B站封面 / 封面卡片 / 九宫格 / 二维码 / JSON）</a>',
  '<a href="/games/">离线小游戏中心（节奏方格 / 像素小恐龙 / 2048）</a>',
  '<a href="/llm/">大模型 API 模型广场（OpenAI /v1 · Gemini 4 / 3.8 Flash / Nano Banana 3）</a>',
  '<a href="/guides/">全功能使用引导中心</a>',
  '<a href="/guides/ai-proxy/">ChatGPT / Claude / Gemini 代理加速指南</a>',
  '<a href="/guides/ai-steam-pricing/">2026 AI 会员与 Steam 各区价格对比指南</a>',
  '<a href="/guides/chatgpt-claude-fix/">ChatGPT / Claude 地区不可用与支付被拒排查</a>',
  '<a href="/guides/clash-ai-routing/">Clash / sing-box AI 与支付分流规则配置</a>',
  '<a href="/guides/moji-manga/">墨页漫画阅读指南</a>',
  '<a href="/guides/lyco-music/">Lyco Music 音乐与悬浮歌词</a>',
  '<a href="/guides/ai-studio/">Nano Banana 3 AI 绘图与抠图指南</a>',
  '<a href="/guides/topup-membership/">支付宝/微信充值与应用会员指南</a>',
  '<a href="/guides/market-campus/">闲置集市与校园跑指南</a>',
  '<a href="/guides/developer-api/">开发者 API Key 与一键换源指南</a>',
  '<a href="/guides/lilyco-app/">全平台客户端下载指南</a>',
  '<a href="/downloads/">资源下载中心</a>',
  '<a href="/setup/">配置教程</a>',
  '<a href="/docs">OpenAPI 3.1 接口文档</a>',
  links,
].join(" · ");

const index = readFileSync("dist/index.html", "utf8");
if (!index.includes('id="ly-retry"') || index.includes('rel="canonical"'))
  throw Error("Unexpected portal template");
write(
  "index.html",
  index
    .replace(
      "<title>Lilyco · 应用与订阅</title>",
      `<title>${escape(copy.zh.title)}</title>`,
    )
    .replace(
      "</head>",
      `<noscript><style>#ly-start [data-nosnippet]{display:none}</style></noscript>
${branding}
<script type="application/ld+json">${JSON.stringify(website).replaceAll("<", "\\u003c")}</script>
<script type="application/ld+json">${JSON.stringify(homeFaq).replaceAll("<", "\\u003c")}</script>
<link rel="canonical" href="${origin}/">
<meta name="description" content="${escape(copy.zh.intro)}">
<meta name="keywords" content="Lilyco,ChatGPT 加速,Claude 代理,Gemini 专线,Cursor 加速,Lilyco Link,墨页漫画,Lyco Music,Nano Banana 3 AI 绘图,全平台客户端下载">
<meta property="og:title" content="${escape(copy.zh.title)}">
<meta property="og:description" content="${escape(copy.zh.intro)}">
<meta property="og:url" content="${origin}/">
<meta property="og:type" content="website">
</head>`,
    )
    .replace(
      "<strong>Lilyco</strong>",
      `<strong>Lilyco</strong>
      <p style="max-width:34em;padding:0 1.5em">${escape(copy.zh.intro)}</p>
      <noscript><nav>${crawlerLinks}</nav></noscript>`,
    ),
);
