// Shared 1:1 2x.nz ("AcoFork") inspired warm editorial/ACG shell for /hub/, /tools/, /games/, /llm/
// 100% legal & zero proxy/VPN wording anywhere.

export function renderHubShell({
  activeNav,
  title,
  description,
  keywords,
  canonicalPath,
  origin,
  branding,
  escape,
  schema,
  extraHead = "",
  mainHtml,
  extraScript = "",
  pageHeading = "",
}) {
  const pageUrl = `${origin}${canonicalPath}`;
  const navItem = (id, href, icon, label, badge = "", external = false) => {
    const isAct = activeNav === id ? " active" : "";
    const extAttr = external ? ' target="_blank" rel="noreferrer"' : "";
    const badgeHtml = badge ? `<span class="sb-badge">${escape(badge)}</span>` : "";
    return `<a class="sb-item${isAct}" href="${href}"${extAttr}><span class="sb-ic">${icon}</span><span class="sb-lb">${escape(label)}</span>${badgeHtml}</a>`;
  };

  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title>
${branding}
<meta name="description" content="${escape(description)}">
<meta name="keywords" content="${escape(keywords)}">
<link rel="canonical" href="${pageUrl}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:url" content="${pageUrl}">
<meta property="og:type" content="website">
<meta property="og:description" content="${escape(description)}">
<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>
<style>
:root{
  --bg:#f8f7f5;--surface:#ffffff;--muted:#f2f0ec;--hover:#eae6df;
  --bd:rgba(24,24,27,.09);--fg:#18181b;--sub:#52525b;--sub2:#71717a;
  --acc:#ea580c;--acc-bg:rgba(234,88,12,.1);--acc-fg:#c2410c;
  --shadow:0 1px 3px rgba(0,0,0,.05),0 6px 20px rgba(0,0,0,.03);
}
html[data-theme="dark"]{
  --bg:#121316;--surface:#1a1c21;--muted:#23262d;--hover:#2b2f38;
  --bd:rgba(255,255,255,.1);--fg:#f4f4f5;--sub:#a1a1aa;--sub2:#71717a;
  --acc:#fb923c;--acc-bg:rgba(251,146,60,.16);--acc-fg:#fdba74;
  --shadow:0 2px 12px rgba(0,0,0,.28);
}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:var(--bg);color:var(--fg);font:14.5px/1.6 "Nunito","PingFang SC","Noto Sans SC",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
button,input,select,textarea{font:inherit;color:inherit}
.shell{display:flex;min-height:100dvh}
.sb{width:246px;flex-shrink:0;background:var(--surface);border-right:1px solid var(--bd);display:flex;flex-direction:column;position:sticky;top:0;height:100dvh;overflow-y:auto;z-index:40;transition:transform .2s ease}
.sb-head{display:flex;align-items:center;justify-content:space-between;padding:16px 16px 12px;border-bottom:1px solid var(--bd)}
.sb-logo{display:flex;align-items:center;gap:9px;font-weight:800;font-size:16px;letter-spacing:-.02em}
.sb-dot{width:28px;height:28px;border-radius:10px;background:linear-gradient(135deg,#f97316,#ea580c);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:14px;font-weight:900;box-shadow:0 4px 12px rgba(234,88,12,.3)}
.sb-body{flex:1;padding:10px 10px 16px;display:flex;flex-direction:column;gap:14px}
.sb-grp-t{font-size:11px;font-weight:700;color:var(--sub2);padding:4px 10px;letter-spacing:.04em}
.sb-list{display:flex;flex-direction:column;gap:2px}
.sb-item{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:11px;font-size:13.5px;font-weight:600;color:var(--sub);transition:.14s}
.sb-item:hover{background:var(--muted);color:var(--fg)}
.sb-item.active{background:var(--acc-bg);color:var(--acc-fg)}
.sb-ic{width:20px;text-align:center;font-size:15px;flex-shrink:0}
.sb-lb{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sb-badge{font-size:10px;font-weight:700;padding:1px 6px;border-radius:999px;background:var(--acc);color:#fff}
.sb-foot{padding:12px 10px;border-top:1px solid var(--bd);display:flex;flex-direction:column;gap:6px}
.sb-btn{display:flex;align-items:center;justify-content:center;gap:6px;padding:8px 12px;border-radius:11px;border:1px solid var(--bd);background:var(--muted);font-size:13px;font-weight:600;cursor:pointer}
.sb-btn:hover{background:var(--hover)}
.sb-btn.primary{background:var(--fg);color:var(--bg);border-color:transparent}
.main-col{flex:1;min-width:0;display:flex;flex-direction:column}
.topbar{position:sticky;top:0;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 22px;background:color-mix(in srgb,var(--bg) 86%,transparent);backdrop-filter:blur(12px);border-bottom:1px solid var(--bd)}
.tb-left{display:flex;align-items:center;gap:10px}
.menu-btn{display:none;width:36px;height:36px;border-radius:10px;border:1px solid var(--bd);background:var(--surface);cursor:pointer;font-size:18px;align-items:center;justify-content:center}
.tb-title{font-weight:700;font-size:14px;color:var(--sub)}
.tb-right{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.pill-btn{display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:999px;border:1px solid var(--bd);background:var(--surface);font-size:12.5px;font-weight:600;cursor:pointer;transition:.14s}
.pill-btn:hover{background:var(--muted)}
.pill-btn.acc{background:var(--acc);color:#fff;border-color:transparent}
.pill-btn.acc:hover{opacity:.92}
.page-wrap{max-width:1080px;width:100%;margin:0 auto;padding:24px 22px 56px}
.card{background:var(--surface);border:1px solid var(--bd);border-radius:18px;padding:18px;box-shadow:var(--shadow)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px 15px;border-radius:11px;font-weight:600;font-size:13px;cursor:pointer;border:1px solid var(--bd);background:var(--surface);color:var(--fg);transition:.14s}
.btn:hover{background:var(--muted)}
.btn-primary{background:var(--fg);color:var(--bg);border-color:transparent}
.btn-primary:hover{opacity:.9;background:var(--fg)}
.btn-acc{background:var(--acc);color:#fff;border-color:transparent}
.btn-acc:hover{opacity:.92;background:var(--acc)}
.site-foot{margin-top:auto;padding:18px 22px;border-top:1px solid var(--bd);font-size:12.5px;color:var(--sub2);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.site-foot .flinks{display:flex;flex-wrap:wrap;gap:14px}
.site-foot a:hover{color:var(--fg)}
.sb-mask{display:none;position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:35}
@media(max-width:900px){
  .sb{position:fixed;left:0;top:0;bottom:0;transform:translateX(-100%)}
  .sb.open{transform:translateX(0)}
  .sb-mask.open{display:block}
  .menu-btn{display:inline-flex}
  .page-wrap{padding:16px 14px 44px}
  .topbar{padding:10px 14px}
}
</style>
${extraHead}
</head><body>
<div class="sb-mask" id="sbMask"></div>
<div class="shell">
  <aside class="sb" id="sidebar">
    <div class="sb-head">
      <a class="sb-logo" href="/hub/"><span class="sb-dot">L</span><span>Lilyco Studio</span></a>
      <button class="pill-btn" id="themeBtn" type="button" title="切换浅色/深色">🌓</button>
    </div>
    <div class="sb-body">
      <div>
        <div class="sb-grp-t">创作与服务</div>
        <div class="sb-list">
          ${navItem("hub", "/hub/", "🏠", "创意广场首页")}
          ${navItem("draw", "https://draw.lilyco42.top/", "🎨", "AI 绘图工坊", "热门", true)}
          ${navItem("story", "https://draw.lilyco42.top/?tab=story", "📖", "AI 交互小说", "NEW", true)}
          ${navItem("llm", "/llm/", "⚡", "大模型 API")}
          ${navItem("moji", "https://moji.lilyco42.top/", "📚", "墨页漫画", "", true)}
          ${navItem("music", "https://music.lilyco42.top/", "🎵", "Lyco Music", "", true)}
          ${navItem("cutout", "https://cutout.lilyco42.top/", "✂️", "AI 发丝抠图", "", true)}
        </div>
      </div>
      <div>
        <div class="sb-grp-t">阅读与娱乐</div>
        <div class="sb-list">
          ${navItem("tools", "/tools/", "🧰", "实用工具", "15合1")}
          ${navItem("games", "/games/", "🎮", "离线小游戏", "3合1")}
          ${navItem("guides", "/guides/", "📑", "使用指南")}
        </div>
      </div>
      <div>
        <div class="sb-grp-t">社区与支持</div>
        <div class="sb-list">
          ${navItem("downloads", "/downloads/", "📱", "下载官方 App")}
          ${navItem("status", "https://status.lilyco42.top/", "🟢", "服务状态", "", true)}
          ${navItem("portal", "/", "🌐", "Lilyco 主站")}
        </div>
      </div>
    </div>
    <div class="sb-foot">
      <a class="sb-btn primary" href="https://draw.lilyco42.top/" target="_blank" rel="noreferrer">🎁 领 60–120 今日体验点</a>
      <a class="sb-btn" href="/#/wallet">💳 登录账号 / 积分钱包</a>
    </div>
  </aside>
  <div class="main-col">
    <header class="topbar">
      <div class="tb-left">
        <button class="menu-btn" id="menuBtn" type="button" aria-label="切换侧边栏">☰</button>
        <span class="tb-title">${escape(pageHeading || title.split("·")[0].trim())}</span>
      </div>
      <div class="tb-right">
        <a class="pill-btn" href="/downloads/">📱 下载 App</a>
        <a class="pill-btn acc" href="https://draw.lilyco42.top/?tab=story" target="_blank" rel="noreferrer">🎁 每日领 60–120 点</a>
      </div>
    </header>
    <main class="page-wrap">${mainHtml}</main>
    <footer class="site-foot">
      <span>Lilyco 创意与开发广场 · 100% 浏览器直连免折腾</span>
      <div class="flinks">
        <a href="/hub/">首页</a>
        <a href="/tools/">15合1 工具箱</a>
        <a href="/games/">离线小游戏</a>
        <a href="/llm/">大模型 API</a>
        <a href="https://status.lilyco42.top/" target="_blank" rel="noreferrer">服务状态</a>
        <a href="/docs">OpenAPI</a>
      </div>
    </footer>
  </div>
</div>
<script>
(function(){
  const saved = localStorage.getItem('lyco.hub.theme');
  const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const tbtn = document.getElementById('themeBtn');
  if(tbtn) tbtn.onclick = function(){
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('lyco.hub.theme', next);
  };
  const sb = document.getElementById('sidebar'), mask = document.getElementById('sbMask'), mbtn = document.getElementById('menuBtn');
  function toggle(on){ sb.classList.toggle('open', on); mask.classList.toggle('open', on); }
  if(mbtn) mbtn.onclick = function(){ toggle(!sb.classList.contains('open')); };
  if(mask) mask.onclick = function(){ toggle(false); };
})();
</script>
${extraScript ? `<script>${extraScript}</script>` : ""}
</body></html>\n`;
}
