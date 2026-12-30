// Shared 1:1 2x.nz ("AcoFork") inspired warm editorial/ACG shell for /hub/, /tools/, /games/, /llm/
// Hardened to /lyco_dev standards:
// - Externalized bilingual shell labels from cursor-studio.toml (zh-CN / en / follow-system)
// - Visible keyboard & touch controls for Theme (auto/light/dark), Language (auto/zh/en), Command Palette (Ctrl/Cmd+K)
// - Storage-safe persistence with in-memory fallback & state-preserving switches
// - 4-breakpoint (320/390/768/1440px) zero horizontal overflow + mobile >=16px inputs + >=44px touch targets + safe-area

import { CURSOR_STUDIO_CONFIG } from "./cursor-codec.mjs";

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
  const shellI18n = CURSOR_STUDIO_CONFIG.shell;
  const navItem = (id, href, icon, label, badge = "", external = false) => {
    const isAct = activeNav === id ? " active" : "";
    const extAttr = external ? ' target="_blank" rel="noreferrer"' : "";
    const badgeHtml = badge ? `<span class="sb-badge">${escape(badge)}</span>` : "";
    return `<a class="sb-item${isAct}" href="${href}"${extAttr}><span class="sb-ic">${icon}</span><span class="sb-lb">${escape(label)}</span>${badgeHtml}</a>`;
  };

  const shellScript = `const SHELL_I18N = ${JSON.stringify(shellI18n)};\n` + String.raw`
(function(){
  const memStore = {};
  function safeGet(k){ try { return localStorage.getItem(k); } catch { return memStore[k] || null; } }
  function safeSet(k, v){ memStore[k] = v; try { localStorage.setItem(k, v); } catch {} }
  function writeCookie(k, v){
    try {
      const h = location.hostname.toLowerCase();
      const dom = (h === 'lilyco42.top' || h.endsWith('.lilyco42.top')) ? '; Domain=.lilyco42.top' : '';
      const sec = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = k + '=' + encodeURIComponent(v) + dom + '; Path=/; Max-Age=31536000; SameSite=Lax' + sec;
    } catch {}
  }

  const mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : { matches: false, addEventListener: null };
  function resolveTheme(pref){
    if(pref === 'light' || pref === 'dark') return pref;
    return mqDark.matches ? 'dark' : 'light';
  }
  function resolveLang(pref){
    if(pref === 'zh-CN' || pref === 'en') return pref;
    const navLang = (navigator.language || 'zh-CN').toLowerCase();
    return navLang.startsWith('en') ? 'en' : 'zh-CN';
  }

  let themePref = safeGet('lyco.hub.theme') || 'auto';
  if(themePref !== 'light' && themePref !== 'dark' && themePref !== 'auto') themePref = 'auto';
  let langPref = safeGet('lyco.hub.lang') || 'auto';
  if(langPref !== 'zh-CN' && langPref !== 'en' && langPref !== 'auto') langPref = 'auto';

  function applyTheme(pref, persist){
    themePref = pref;
    const eff = resolveTheme(pref);
    document.documentElement.dataset.theme = eff;
    document.documentElement.style.colorScheme = eff;
    const sel = document.getElementById('hubThemeSelect');
    if(sel) sel.value = pref;
    if(persist){
      safeSet('lyco.hub.theme', pref);
      if(pref === 'light' || pref === 'dark') writeCookie('lyco_mode', pref);
    }
    window.dispatchEvent(new CustomEvent('lyco:theme-change', { detail: { theme: eff, pref } }));
  }

  function applyLang(pref, persist){
    langPref = pref;
    const eff = resolveLang(pref);
    const dict = SHELL_I18N[eff] || SHELL_I18N['zh-CN'];
    document.documentElement.lang = eff;
    const lsel = document.getElementById('hubLangSelect');
    if(lsel){
      lsel.value = pref;
      lsel.setAttribute('aria-label', dict.lang_aria);
      if(lsel.options[0]) lsel.options[0].textContent = dict.lang_auto;
      if(lsel.options[1]) lsel.options[1].textContent = dict.lang_zh;
      if(lsel.options[2]) lsel.options[2].textContent = dict.lang_en;
    }
    const tsel = document.getElementById('hubThemeSelect');
    if(tsel){
      tsel.setAttribute('aria-label', dict.theme_aria);
      if(tsel.options[0]) tsel.options[0].textContent = dict.theme_auto;
      if(tsel.options[1]) tsel.options[1].textContent = dict.theme_light;
      if(tsel.options[2]) tsel.options[2].textContent = dict.theme_dark;
    }
    const cbtn = document.getElementById('cmdOpenBtn');
    if(cbtn){ cbtn.textContent = dict.cmd_btn; cbtn.setAttribute('aria-label', dict.cmd_aria); }
    const cinp = document.getElementById('lycoCmdInput');
    if(cinp) cinp.placeholder = dict.cmd_placeholder;
    const sh = document.getElementById('lycoShortcutHint');
    if(sh) sh.textContent = dict.shortcut_hint;
    const backBtn = document.getElementById('backToGridBtn');
    if(backBtn) backBtn.textContent = dict.back_tools;
    if(persist) safeSet('lyco.hub.lang', pref);
    window.__lycoLang = eff;
    window.__lycoLangPref = pref;
    window.dispatchEvent(new CustomEvent('lyco:lang-change', { detail: { lang: eff, pref } }));
  }

  window.__lycoShell = {
    getLang: ()=>resolveLang(langPref),
    getTheme: ()=>resolveTheme(themePref),
    setLang: (p)=>applyLang(p, true),
    setTheme: (p)=>applyTheme(p, true),
  };

  applyTheme(themePref, false);
  applyLang(langPref, false);
  if(mqDark.addEventListener){
    mqDark.addEventListener('change', ()=>{ if(themePref === 'auto') applyTheme('auto', false); });
  }

  const tsel = document.getElementById('hubThemeSelect');
  if(tsel) tsel.onchange = ()=>applyTheme(tsel.value, true);
  const lsel = document.getElementById('hubLangSelect');
  if(lsel) lsel.onchange = ()=>applyLang(lsel.value, true);
  const tbtn = document.getElementById('themeBtn');
  if(tbtn) tbtn.onclick = ()=>{
    const order = ['auto', 'light', 'dark'];
    applyTheme(order[(order.indexOf(themePref) + 1) % order.length], true);
  };

  const sb = document.getElementById('sidebar'), mask = document.getElementById('sbMask'), mbtn = document.getElementById('menuBtn');
  function toggleSb(on){ sb.classList.toggle('open', on); mask.classList.toggle('open', on); }
  if(mbtn) mbtn.onclick = ()=>toggleSb(!sb.classList.contains('open'));
  if(mask) mask.onclick = ()=>toggleSb(false);

  // Mobile compact topbar preferences popover (keeps all controls 1-tap away without wrapping topbar)
  const topbar = document.querySelector('.topbar');
  const prefsBtn = document.getElementById('tbPrefsBtn');
  function togglePrefs(on){
    if(!topbar || !prefsBtn) return;
    topbar.classList.toggle('prefs-open', on);
    prefsBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  if(prefsBtn){
    prefsBtn.onclick = (e)=>{ e.stopPropagation(); togglePrefs(!topbar.classList.contains('prefs-open')); };
    document.addEventListener('click', (e)=>{
      if(topbar && topbar.classList.contains('prefs-open') && !topbar.contains(e.target)) togglePrefs(false);
    });
  }

  // Command Palette (Ctrl/Cmd+K, Esc, ArrowUp/Down, Enter)
  const cmdModal = document.getElementById('lycoCmdModal');
  const cmdInput = document.getElementById('lycoCmdInput');
  const cmdList = document.getElementById('lycoCmdList');
  let cmdActiveIdx = 0;
  let cmdFiltered = [];

  function getCommands(){
    const isEn = resolveLang(langPref) === 'en';
    return [
      { id: 'cursor', label: isEn ? '🐾 Pet / OC Cursor Maker (.cur/.ani/Xcur)' : '🐾 宠物/OC 鼠标指针制作器 (.cur/.ani/Linux)', run: ()=>{ location.href = '/tools/?tool=cursor'; } },
      { id: 'tools', label: isEn ? '🧰 All 16 Free Browser Tools' : '🧰 实用工具箱（全部 16 款）', run: ()=>{ location.href = '/tools/'; } },
      { id: 'draw', label: isEn ? '🎨 AI Pet Cursor Art Studio (draw.lilyco42.top)' : '🎨 AI 绘图工坊（宠物指针 4 动作模板）', run: ()=>{ window.open('https://draw.lilyco42.top/?template=pet-cursor-normal', '_blank', 'noopener'); } },
      { id: 'story', label: isEn ? '📖 AI Interactive Fiction' : '📖 AI 交互小说剧场', run: ()=>{ window.open('https://draw.lilyco42.top/?tab=story', '_blank', 'noopener'); } },
      { id: 'hub', label: isEn ? '🏠 Lilyco Creative Hub' : '🏠 创意广场首页', run: ()=>{ location.href = '/hub/'; } },
      { id: 'theme-light', label: isEn ? '☀️ Switch Theme: Light' : '☀️ 切换主题：浅色模式', run: ()=>applyTheme('light', true) },
      { id: 'theme-dark', label: isEn ? '🌙 Switch Theme: Dark' : '🌙 切换主题：深色模式', run: ()=>applyTheme('dark', true) },
      { id: 'theme-auto', label: isEn ? '🌓 Switch Theme: Follow System' : '🌓 切换主题：跟随系统', run: ()=>applyTheme('auto', true) },
      { id: 'lang-zh', label: '🌐 切换语言：中文 (zh-CN)', run: ()=>applyLang('zh-CN', true) },
      { id: 'lang-en', label: '🌐 Switch Language: English (en)', run: ()=>applyLang('en', true) },
      { id: 'lang-auto', label: isEn ? '🌐 Language: Follow System' : '🌐 切换语言：跟随系统', run: ()=>applyLang('auto', true) },
    ];
  }

  function renderCmdList(){
    const q = (cmdInput.value || '').trim().toLowerCase();
    const all = getCommands();
    cmdFiltered = q ? all.filter(c=>c.label.toLowerCase().includes(q) || c.id.includes(q)) : all;
    cmdActiveIdx = Math.max(0, Math.min(cmdActiveIdx, Math.max(0, cmdFiltered.length - 1)));
    cmdList.innerHTML = '';
    if(!cmdFiltered.length){
      const dict = SHELL_I18N[resolveLang(langPref)] || SHELL_I18N['zh-CN'];
      const em = document.createElement('div'); em.className = 'cmd-empty'; em.textContent = dict.cmd_empty;
      cmdList.appendChild(em); return;
    }
    cmdFiltered.forEach((item, idx)=>{
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cmd-item' + (idx === cmdActiveIdx ? ' active' : '');
      btn.textContent = item.label;
      btn.onclick = ()=>{ closeCmd(); item.run(); };
      cmdList.appendChild(btn);
    });
  }

  function openCmd(){
    cmdModal.classList.add('open');
    cmdInput.value = '';
    cmdActiveIdx = 0;
    renderCmdList();
    requestAnimationFrame(()=>cmdInput.focus());
  }
  function closeCmd(){ cmdModal.classList.remove('open'); }

  const cmdOpenBtn = document.getElementById('cmdOpenBtn');
  if(cmdOpenBtn) cmdOpenBtn.onclick = openCmd;
  const cmdCloseBtn = document.getElementById('lycoCmdClose');
  if(cmdCloseBtn) cmdCloseBtn.onclick = closeCmd;
  cmdModal.addEventListener('click', (e)=>{ if(e.target === cmdModal) closeCmd(); });
  cmdInput.addEventListener('input', ()=>{ cmdActiveIdx = 0; renderCmdList(); });
  cmdInput.addEventListener('keydown', (e)=>{
    if(e.isComposing) return;
    if(e.key === 'ArrowDown'){ e.preventDefault(); cmdActiveIdx = Math.min(cmdFiltered.length - 1, cmdActiveIdx + 1); renderCmdList(); }
    else if(e.key === 'ArrowUp'){ e.preventDefault(); cmdActiveIdx = Math.max(0, cmdActiveIdx - 1); renderCmdList(); }
    else if(e.key === 'Enter' && cmdFiltered[cmdActiveIdx]){ e.preventDefault(); const fn = cmdFiltered[cmdActiveIdx].run; closeCmd(); fn(); }
  });

  window.addEventListener('keydown', (e)=>{
    if(e.isComposing || e.repeat) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if(e.key === 'Escape'){
      if(cmdModal.classList.contains('open')){ e.preventDefault(); closeCmd(); return; }
      if(topbar && topbar.classList.contains('prefs-open')){ e.preventDefault(); togglePrefs(false); return; }
      if(sb.classList.contains('open')){ e.preventDefault(); toggleSb(false); return; }
    }
    if(mod && !e.shiftKey && !e.altKey && key === 'k'){
      e.preventDefault();
      if(cmdModal.classList.contains('open')) closeCmd(); else openCmd();
      return;
    }
    if(mod && e.shiftKey && !e.altKey && key === 'd'){
      e.preventDefault();
      const order = ['auto', 'light', 'dark'];
      applyTheme(order[(order.indexOf(themePref) + 1) % order.length], true);
      return;
    }
    if(mod && e.shiftKey && !e.altKey && key === 'l'){
      e.preventDefault();
      const order = ['auto', 'zh-CN', 'en'];
      applyLang(order[(order.indexOf(langPref) + 1) % order.length], true);
      return;
    }
    if(mod && !e.shiftKey && !e.altKey && e.key === 'Enter'){
      window.dispatchEvent(new CustomEvent('lyco:primary-action'));
    }
  });
})();
`;

  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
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
html{margin:0;padding:0;-webkit-text-size-adjust:100%;background:var(--bg);color:var(--fg);font:14.5px/1.6 "Nunito","PingFang SC","Noto Sans SC",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
body{margin:0;padding:0;min-height:100%;background:var(--bg);color:var(--fg)}
a{color:inherit;text-decoration:none}
button,input,select,textarea{font:inherit;color:inherit}
.shell{display:flex;min-height:100vh;min-height:100dvh;max-width:100%;overflow-x:clip}
.sb{width:246px;flex-shrink:0;background:var(--surface);border-right:1px solid var(--bd);display:flex;flex-direction:column;position:sticky;top:0;height:100dvh;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;z-index:40;transition:transform .2s ease}
.sb-head{display:flex;align-items:center;justify-content:space-between;padding:16px 16px 12px;border-bottom:1px solid var(--bd)}
.sb-logo{display:flex;align-items:center;gap:9px;font-weight:800;font-size:16px;letter-spacing:-.02em}
.sb-dot{width:28px;height:28px;border-radius:10px;background:linear-gradient(135deg,#f97316,#ea580c);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:14px;font-weight:900;box-shadow:0 4px 12px rgba(234,88,12,.3)}
.sb-body{flex:1;padding:10px 10px 16px;display:flex;flex-direction:column;gap:14px}
.sb-grp-t{font-size:12px;font-weight:700;color:var(--sub2);padding:4px 10px;letter-spacing:.03em}
.sb-list{display:flex;flex-direction:column;gap:2px}
.sb-item{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:11px;font-size:13.5px;font-weight:600;color:var(--sub);transition:.14s}
.sb-item:hover{background:var(--muted);color:var(--fg)}
.sb-item.active{background:var(--acc-bg);color:var(--acc-fg)}
.sb-ic{width:20px;text-align:center;font-size:15px;flex-shrink:0}
.sb-lb{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sb-badge{font-size:12px;font-weight:700;padding:1px 7px;border-radius:999px;background:var(--acc);color:#fff;line-height:1.35}
.sb-foot{padding:12px 10px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--bd);display:flex;flex-direction:column;gap:6px}
.sb-btn{display:flex;align-items:center;justify-content:center;gap:6px;padding:8px 12px;border-radius:11px;border:1px solid var(--bd);background:var(--muted);font-size:13px;font-weight:600;cursor:pointer;min-height:40px}
.sb-btn:hover{background:var(--hover)}
.sb-btn.primary{background:var(--fg);color:var(--bg);border-color:transparent}
.main-col{flex:1;min-width:0;max-width:100%;display:flex;flex-direction:column}
.topbar{position:sticky;top:0;z-index:30;display:flex;flex-wrap:nowrap;align-items:center;justify-content:space-between;gap:8px;padding:10px 18px;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(12px);border-bottom:1px solid var(--bd)}
.tb-left{display:flex;align-items:center;gap:8px;min-width:0;flex:1}
.menu-btn{display:none;min-width:40px;min-height:40px;border-radius:10px;border:1px solid var(--bd);background:var(--surface);cursor:pointer;font-size:18px;align-items:center;justify-content:center;flex-shrink:0}
.tb-prefs-btn{display:none;min-width:40px;min-height:40px;padding:0 10px;border-radius:999px;border:1px solid var(--bd);background:var(--surface);cursor:pointer;font-size:14px;font-weight:700;align-items:center;justify-content:center;flex-shrink:0}
.tb-title{font-weight:700;font-size:14px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.tb-right{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;flex-shrink:0}
.tb-select{border-radius:999px;border:1px solid var(--bd);background:var(--surface);color:var(--fg);padding:6px 10px;font-size:12.5px;font-weight:600;cursor:pointer;max-width:100%}
.pill-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:6px 12px;border-radius:999px;border:1px solid var(--bd);background:var(--surface);font-size:12.5px;font-weight:600;cursor:pointer;transition:.14s}
.pill-btn:hover{background:var(--muted)}
.pill-btn.acc{background:var(--acc);color:#fff;border-color:transparent}
.pill-btn.acc:hover{opacity:.92}
.page-wrap{max-width:1080px;width:100%;margin:0 auto;padding:20px 20px calc(52px + env(safe-area-inset-bottom))}
.card{background:var(--surface);border:1px solid var(--bd);border-radius:18px;padding:18px;box-shadow:var(--shadow)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px 14px;border-radius:11px;font-weight:600;font-size:13px;cursor:pointer;border:1px solid var(--bd);background:var(--surface);color:var(--fg);transition:.14s;max-width:100%}
.btn:hover{background:var(--muted)}
.btn-primary{background:var(--fg);color:var(--bg);border-color:transparent}
.btn-primary:hover{opacity:.9;background:var(--fg)}
.btn-acc{background:var(--acc);color:#fff;border-color:transparent}
.btn-acc:hover{opacity:.92;background:var(--acc)}
.site-foot{margin-top:auto;padding:16px 20px calc(18px + env(safe-area-inset-bottom));border-top:1px solid var(--bd);font-size:12.5px;color:var(--sub2);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.site-foot .flinks{display:flex;flex-wrap:wrap;gap:12px}
.site-foot a:hover{color:var(--fg)}
.sb-mask{display:none;position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:35}
/* Command Palette Modal */
.cmd-bg{display:none;position:fixed;inset:0;background:rgba(0,0,0,.52);backdrop-filter:blur(6px);z-index:90;align-items:flex-start;justify-content:center;padding:12vh 14px 14px}
.cmd-bg.open{display:flex}
.cmd-box{width:100%;max-width:520px;background:var(--surface);border:1px solid var(--bd);border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.35);overflow:hidden}
.cmd-head{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--bd)}
.cmd-head input{flex:1;min-width:0;border:none;background:transparent;outline:none;font-size:15px;padding:6px}
.cmd-list{max-height:52vh;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:8px;display:flex;flex-direction:column;gap:4px}
.cmd-item{display:flex;align-items:center;width:100%;text-align:left;padding:10px 12px;min-height:44px;border-radius:10px;border:none;background:transparent;cursor:pointer;font-size:13.5px;font-weight:600}
.cmd-item:hover,.cmd-item.active{background:var(--acc-bg);color:var(--acc-fg)}
.cmd-empty{padding:18px;text-align:center;color:var(--sub);font-size:13px}
.cmd-foot{padding:8px 12px;border-top:1px solid var(--bd);font-size:12px;color:var(--sub2);background:var(--muted)}
@media(max-width:900px){
  .sb{position:fixed;left:0;top:0;bottom:0;height:auto;max-height:100dvh;transform:translateX(-100%)}
  .sb.open{transform:translateX(0)}
  .sb-mask.open{display:block}
  .menu-btn{display:inline-flex}
  .page-wrap{padding:10px 10px calc(40px + env(safe-area-inset-bottom))}
  .topbar{padding:6px 10px}
}
@media(max-width:767px){
  input[type="text"],input[type="number"],input[type="search"],select,textarea{font-size:16px!important}
  .topbar{min-height:56px;max-height:64px;padding:6px 10px}
  .btn,.pill-btn,.tb-select,.sb-item,.cat-pill{min-height:44px}
  .tb-prefs-btn{display:inline-flex}
  .topbar .tb-right{display:none;position:absolute;left:10px;right:10px;top:calc(100% + 6px);background:var(--surface);border:1px solid var(--bd);border-radius:14px;padding:10px;box-shadow:0 14px 36px rgba(0,0,0,.18);z-index:45;flex-wrap:wrap;justify-content:stretch;gap:8px}
  .topbar.prefs-open .tb-right{display:flex}
  .topbar .tb-right > *{flex:1 1 calc(50% - 4px);min-width:0}
  .tb-title{font-size:14px}
  .menu-btn,.tb-prefs-btn{min-width:44px;min-height:44px}
}
@media(max-width:599px){
  .btn,.pill-btn,.tb-select,.sb-item,.cat-pill,.menu-btn,.tb-prefs-btn,.cmd-item,.sb-btn{min-height:48px}
  .menu-btn,.tb-prefs-btn{min-width:48px}
  .topbar{min-height:60px;max-height:64px;padding:6px 8px}
  .page-wrap{padding:10px 10px calc(52px + env(safe-area-inset-bottom))}
}
</style>
${extraHead}
</head><body>
<div class="sb-mask" id="sbMask"></div>
<div class="cmd-bg" id="lycoCmdModal" role="dialog" aria-modal="true" aria-label="Command Palette">
  <div class="cmd-box">
    <div class="cmd-head">
      <input id="lycoCmdInput" type="search" placeholder="${escape(shellI18n["zh-CN"].cmd_placeholder)}">
      <button class="pill-btn" id="lycoCmdClose" type="button" aria-label="Close">Esc</button>
    </div>
    <div class="cmd-list" id="lycoCmdList"></div>
    <div class="cmd-foot" id="lycoShortcutHint">${escape(shellI18n["zh-CN"].shortcut_hint)}</div>
  </div>
</div>
<div class="shell">
  <aside class="sb" id="sidebar">
    <div class="sb-head">
      <a class="sb-logo" href="/hub/"><span class="sb-dot">L</span><span>Lilyco Studio</span></a>
      <button class="pill-btn" id="themeBtn" type="button" aria-label="${escape(shellI18n["zh-CN"].theme_aria)}" title="Ctrl/Cmd+Shift+D">🌓</button>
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
          ${navItem("tools", "/tools/", "🧰", "实用工具", "16合1")}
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
        <button class="menu-btn" id="menuBtn" type="button" aria-label="Toggle sidebar">☰</button>
        <span class="tb-title">${escape(pageHeading || title.split("·")[0].trim())}</span>
      </div>
      <button class="tb-prefs-btn" id="tbPrefsBtn" type="button" aria-label="Settings" aria-expanded="false">⚙️</button>
      <div class="tb-right">
        <button class="pill-btn" id="cmdOpenBtn" type="button" aria-label="${escape(shellI18n["zh-CN"].cmd_aria)}">${escape(shellI18n["zh-CN"].cmd_btn)}</button>
        <select class="tb-select" id="hubLangSelect" aria-label="${escape(shellI18n["zh-CN"].lang_aria)}">
          <option value="auto">${escape(shellI18n["zh-CN"].lang_auto)}</option>
          <option value="zh-CN">${escape(shellI18n["zh-CN"].lang_zh)}</option>
          <option value="en">${escape(shellI18n["zh-CN"].lang_en)}</option>
        </select>
        <select class="tb-select" id="hubThemeSelect" aria-label="${escape(shellI18n["zh-CN"].theme_aria)}">
          <option value="auto">${escape(shellI18n["zh-CN"].theme_auto)}</option>
          <option value="light">${escape(shellI18n["zh-CN"].theme_light)}</option>
          <option value="dark">${escape(shellI18n["zh-CN"].theme_dark)}</option>
        </select>
        <a class="pill-btn acc" href="https://draw.lilyco42.top/?tab=story" target="_blank" rel="noreferrer">🎁 每日领点</a>
      </div>
    </header>
    <main class="page-wrap">${mainHtml}</main>
    <footer class="site-foot">
      <span>Lilyco 创意与开发广场 · 100% 浏览器直连免折腾</span>
      <div class="flinks">
        <a href="/hub/">首页</a>
        <a href="/tools/">16合1 工具箱</a>
        <a href="/games/">离线小游戏</a>
        <a href="/llm/">大模型 API</a>
        <a href="https://status.lilyco42.top/" target="_blank" rel="noreferrer">服务状态</a>
        <a href="/docs">OpenAPI</a>
      </div>
    </footer>
  </div>
</div>
<script>${shellScript}</script>
${extraScript ? `<script>${extraScript}</script>` : ""}
</body></html>\n`;
}
