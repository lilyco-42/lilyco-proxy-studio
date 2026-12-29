// Standalone 100% legal viral free utility tools hub (/tools/)
// Zero proxy/VPN mentions; designed for Bilibili / Xiaohongshu / Douyin sharing & organic SEO.

export function buildToolsHtml({ origin, branding, escape }) {
  const title = "Lilyco 免费创意小工具箱 · 从夯到拉排行榜、B站高清封面提取、小红书/B站封面生成、图片压缩";
  const desc =
    "免费免登录、打开即用：一键制作「从夯到拉」排行榜长图、提取 B 站高清视频原图封面、生成 3:4 小红书与 16:9 B 站爆款封面卡片、浏览器本地批量压缩与转换 WebP/PNG/JPG。";
  const pageUrl = `${origin}/tools/`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Lilyco 免费创意小工具箱",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web",
    url: pageUrl,
    description: desc,
    offers: { "@type": "Offer", price: "0", priceCurrency: "CNY" },
  };

  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title>
${branding}
<meta name="description" content="${escape(desc)}">
<meta name="keywords" content="从夯到拉生成器,排行榜生成器,Tier List 制作,B站封面提取,B站高清封面下载,小红书封面生成器,B站封面制作,图片本地压缩,WebP转换,免费在线工具箱">
<link rel="canonical" href="${pageUrl}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:url" content="${pageUrl}">
<meta property="og:type" content="website">
<meta property="og:description" content="${escape(desc)}">
<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>
<style>
:root{color-scheme:light dark;--bg:light-dark(#f8fafc,#111315);--card:light-dark(#ffffff,#191c20);--muted:light-dark(#f1f5f9,#22262c);--bd:light-dark(rgba(15,23,42,.1),rgba(255,255,255,.12));--fg:light-dark(#0f172a,#f1f5f9);--sub:light-dark(#475569,#94a3b8);--acc:light-dark(#2563eb,#60a5fa)}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.6 "Inter","PingFang SC","Noto Sans SC",system-ui,sans-serif}
a{color:var(--acc);text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:1080px;margin:0 auto;padding:18px 16px 56px}
.topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding-bottom:14px;border-bottom:1px solid var(--bd)}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:16px;color:var(--fg)}
.navlinks{display:flex;flex-wrap:wrap;gap:12px;font-size:13px}
.promo{margin:16px 0;padding:13px 16px;border-radius:16px;background:linear-gradient(120deg,rgba(245,158,11,.16),rgba(99,102,241,.14));border:1px solid rgba(245,158,11,.35);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.promo strong{font-size:14px}.promo span{font-size:12px;color:var(--sub);display:block}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px 15px;border-radius:999px;font-weight:600;font-size:13px;cursor:pointer;border:1px solid var(--bd);background:var(--card);color:var(--fg);transition:.15s}
.btn:hover{opacity:.9;text-decoration:none}
.btn-primary{background:var(--fg);color:var(--bg);border-color:transparent}
.btn-amber{background:#f59e0b;color:#fff;border-color:transparent}
.tabs{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 14px}
.tab{padding:9px 16px;border-radius:999px;border:1px solid var(--bd);background:var(--card);color:var(--sub);font-weight:600;font-size:13px;cursor:pointer}
.tab.active{background:var(--fg);color:var(--bg);border-color:transparent}
.panel{display:none;background:var(--card);border:1px solid var(--bd);border-radius:20px;padding:20px}
.panel.active{display:block}
h1{margin:12px 0 6px;font-size:clamp(22px,4vw,30px);letter-spacing:-.02em}
h2{margin:0 0 8px;font-size:18px}
.sub{margin:0 0 14px;color:var(--sub);font-size:13px}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}
input[type="text"],input[type="url"],select,textarea{background:var(--muted);color:var(--fg);border:1px solid var(--bd);border-radius:12px;padding:9px 12px;font:inherit;font-size:13px}
input[type="text"]:focus,select:focus,textarea:focus{outline:2px solid var(--acc);border-color:transparent}
/* Tier List */
.tier-board{display:flex;flex-direction:column;gap:8px;margin:14px 0}
.tier-row{display:flex;min-height:82px;border-radius:14px;overflow:hidden;border:1px solid var(--bd);background:var(--muted)}
.tier-label{width:96px;flex-shrink:0;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:800;font-size:16px;color:#fff;padding:6px;cursor:text}
.tier-drop{flex:1;display:flex;flex-wrap:wrap;gap:8px;padding:8px;align-items:flex-start;min-height:80px}
.tier-drop.over{outline:2px dashed var(--acc);outline-offset:-3px}
.t-item{position:relative;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;min-width:68px;max-width:130px;min-height:64px;padding:6px 10px;border-radius:10px;background:var(--card);border:1px solid var(--bd);font-size:12px;font-weight:600;cursor:grab;user-select:none;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.08)}
.t-item.selected{outline:2px solid var(--acc);transform:scale(1.03)}
.t-item img{width:64px;height:64px;object-fit:cover;border-radius:8px;display:block}
.t-item .del{position:absolute;top:-6px;right:-6px;width:18px;height:18px;border-radius:50%;border:none;background:#ef4444;color:#fff;font-size:11px;line-height:18px;cursor:pointer;display:none}
.t-item:hover .del{display:block}
.pool-box{padding:12px;border-radius:14px;border:1px dashed var(--bd);background:var(--muted);min-height:88px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
/* Bili Cover */
.bili-card{display:grid;grid-template-columns:1fr;gap:16px;margin-top:14px}
@media(min-width:740px){.bili-card{grid-template-columns:1.25fr 1fr}}
.bili-preview{width:100%;border-radius:14px;border:1px solid var(--bd);display:block;background:#000}
.stat-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:10px 0}
.stat{padding:10px 12px;border-radius:12px;background:var(--muted);font-size:12px;color:var(--sub)}
.stat b{display:block;font-size:16px;color:var(--fg)}
/* Cover Designer */
.designer{display:grid;grid-template-columns:1fr;gap:18px}
@media(min-width:800px){.designer{grid-template-columns:340px 1fr}}
.field{display:flex;flex-direction:column;gap:5px;margin-bottom:10px;font-size:12px;color:var(--sub)}
.canvas-box{display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--muted);border-radius:16px;padding:16px;border:1px solid var(--bd)}
.canvas-box canvas{max-width:100%;max-height:520px;border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.22)}
/* Compressor */
.comp-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin-top:14px}
.comp-card{padding:12px;border-radius:14px;background:var(--muted);border:1px solid var(--bd);display:flex;flex-direction:column;gap:8px;font-size:12px}
.comp-card img{width:100%;height:140px;object-fit:contain;border-radius:10px;background:var(--card)}
.eco-foot{margin-top:26px;padding:18px;border-radius:18px;background:var(--card);border:1px solid var(--bd);display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.eco-card{padding:12px;border-radius:14px;background:var(--muted);display:flex;flex-direction:column;gap:4px}
.eco-card strong{font-size:14px;color:var(--fg)}.eco-card span{font-size:12px;color:var(--sub)}
</style>
</head><body>
<div class="wrap">
  <header class="topbar">
    <a class="brand" href="/">← Lilyco 创意工具箱</a>
    <nav class="navlinks">
      <a href="https://draw.lilyco42.top/?tab=story" target="_blank" rel="noreferrer">AI 交互小说</a>
      <a href="https://draw.lilyco42.top/" target="_blank" rel="noreferrer">Nano Banana 3 生图</a>
      <a href="https://moji.lilyco42.top/" target="_blank" rel="noreferrer">墨页漫画</a>
      <a href="https://music.lilyco42.top/" target="_blank" rel="noreferrer">Lyco Music</a>
    </nav>
  </header>

  <h1>免费创意小工具箱</h1>
  <p class="sub">免登录、纯本地处理、零广告水印。支持「从夯到拉」排行榜导出、B 站高清封面提取、小红书/B 站封面卡片设计与图片无损压缩。</p>

  <div class="promo">
    <div>
      <strong>🎁 每日登录免费领 20 当日有效体验点（24:00 清零）</strong>
      <span>可直接畅玩 20 轮「AI 交互小说剧场（支持导入 Chub/SillyTavern 角色卡）」或生成 2 张 Nano Banana 3 高清插画</span>
    </div>
    <div class="row" style="margin:0">
      <a class="btn btn-amber" href="https://draw.lilyco42.top/?tab=story" target="_blank" rel="noreferrer">立即领 20 点玩 AI 交互小说 →</a>
      <a class="btn" href="https://draw.lilyco42.top/" target="_blank" rel="noreferrer">去 AI 绘图工坊 ↗</a>
    </div>
  </div>

  <div class="tabs" role="tablist">
    <button class="tab active" data-tab="tier" role="tab">🏆 「从夯到拉」排行榜</button>
    <button class="tab" data-tab="bili" role="tab">📺 B 站高清封面提取</button>
    <button class="tab" data-tab="cover" role="tab">🎨 小红书/B站封面卡片</button>
    <button class="tab" data-tab="compress" role="tab">🗜️ 图片压缩 / 转 WebP</button>
  </div>

  <!-- TOOL 1: 从夯到拉 -->
  <section id="panel-tier" class="panel active">
    <h2>🏆 「从夯到拉」排行榜生成器（Tier List）</h2>
    <p class="sub">拖拽卡片放入对应梯队（手机端可先点一下卡片，再点目标行直接放入）。梯队标题可直接点击修改，支持一键导出高清 PNG 长图。</p>
    <div class="row">
      <input id="tierTitle" type="text" value="2026 必看榜单 · 从夯到拉" style="flex:1;min-width:210px" placeholder="排行榜大标题">
      <button class="btn" id="presetAi">预设：2026 AI 模型</button>
      <button class="btn" id="presetAnime">预设：二次元番剧</button>
      <button class="btn" id="presetTea">预设：热门奶茶</button>
      <button class="btn btn-primary" id="exportTierBtn">⬇️ 导出高清 PNG 长图</button>
    </div>
    <div class="row">
      <input id="newItemText" type="text" placeholder="输入文字卡片（逗号可批量添加，如：原神, 鸣潮, 崩铁）" style="flex:1;min-width:220px">
      <button class="btn" id="addTextBtn">+ 添加文字卡</button>
      <label class="btn" style="cursor:pointer">📷 批量上传图片卡<input id="tierImgInput" type="file" accept="image/*" multiple hidden></label>
      <button class="btn" id="resetTierBtn">重置</button>
    </div>
    <div id="tierBoard" class="tier-board"></div>
    <div style="font-size:12px;color:var(--sub);margin:8px 0 6px">待评级候选池（拖拽到上方梯队，或点击卡片选中后再点某一行放入）：</div>
    <div id="tierPool" class="pool-box"></div>
  </section>

  <!-- TOOL 2: B站封面提取 -->
  <section id="panel-bili" class="panel">
    <h2>📺 B 站高清视频封面 & 数据提取器</h2>
    <p class="sub">粘贴任意 B 站视频链接或 BV 号（例如 <code>BV1ak2czxEga</code>），秒提取无水印高清原图封面与播放/点赞/投币/收藏数据。</p>
    <div class="row">
      <input id="biliInput" type="text" value="" placeholder="粘贴 B 站链接或 BV 号，如 https://www.bilibili.com/video/BV1ak2czxEga" style="flex:1;min-width:240px">
      <button class="btn btn-primary" id="biliFetchBtn">提取高清封面</button>
      <button class="btn" id="biliDemoBtn">试试示例视频</button>
    </div>
    <div id="biliStatus" class="sub"></div>
    <div id="biliResult" class="bili-card" style="display:none">
      <div>
        <img id="biliImg" class="bili-preview" alt="B站视频封面">
        <div class="row" style="margin-top:10px">
          <a id="biliDownloadBtn" class="btn btn-primary" download="bili-cover.jpg">⬇️ 下载高清原图</a>
          <button id="biliToCoverBtn" class="btn">🎨 发送到封面卡片二次加工</button>
        </div>
      </div>
      <div>
        <h3 id="biliTitle" style="margin:0 0 6px;font-size:17px"></h3>
        <div id="biliOwner" class="sub" style="margin-bottom:8px"></div>
        <div class="stat-grid">
          <div class="stat">播放量<b id="biliView">-</b></div>
          <div class="stat">点赞数<b id="biliLike">-</b></div>
          <div class="stat">投币数<b id="biliCoin">-</b></div>
          <div class="stat">收藏数<b id="biliFav">-</b></div>
        </div>
        <p id="biliDesc" class="sub" style="white-space:pre-wrap;max-height:160px;overflow:auto"></p>
      </div>
    </div>
  </section>

  <!-- TOOL 3: 爆款封面卡片 -->
  <section id="panel-cover" class="panel">
    <h2>🎨 爆款封面卡片生成器（3:4 小红书 / 16:9 B 站）</h2>
    <p class="sub">实时预览排版与高对比度大字封面，支持上传自定义底图，1 秒导出无损高清 PNG。</p>
    <div class="designer">
      <div>
        <label class="field">画面比例
          <select id="covRatio">
            <option value="3:4">3:4 小红书爆款封面 (1080×1440)</option>
            <option value="16:9">16:9 B站横版封面 (1280×720)</option>
            <option value="1:1">1:1 方形分享卡 (1080×1080)</option>
          </select>
        </label>
        <label class="field">配色风格
          <select id="covTheme">
            <option value="tech">科技极光蓝黑</option>
            <option value="sunset">落日橘红高点击</option>
            <option value="alert">B站爆款黄黑冲击</option>
            <option value="editorial">极简杂志米白</option>
            <option value="neon">赛博紫粉霓虹</option>
            <option value="forest">高级松林暗绿</option>
          </select>
        </label>
        <label class="field">顶部角标
          <input id="covBadge" type="text" value="2026 实测合集 · 建议收藏">
        </label>
        <label class="field">主标题（可换行）
          <textarea id="covTitle" rows="3">免费好用的 AI 工具箱
每天白嫖 20 点体验</textarea>
        </label>
        <label class="field">副标题 / 卖点补充
          <input id="covSub" type="text" value="AI 交互小说 · Nano Banana 3 生图 · 从夯到拉榜单">
        </label>
        <label class="field">底部署名
          <input id="covFooter" type="text" value="lilyco42.top/tools">
        </label>
        <div class="row">
          <label class="btn" style="cursor:pointer">🖼️ 上传背景图<input id="covBgInput" type="file" accept="image/*" hidden></label>
          <button class="btn" id="covClearBg">清除底图</button>
          <button class="btn btn-primary" id="covDownloadBtn">⬇️ 导出 PNG</button>
        </div>
      </div>
      <div class="canvas-box">
        <canvas id="covCanvas" width="1080" height="1440"></canvas>
      </div>
    </div>
  </section>

  <!-- TOOL 4: 图片压缩转换 -->
  <section id="panel-compress" class="panel">
    <h2>🗜️ 图片本地无损压缩 & WebP / PNG / JPG 格式转换</h2>
    <p class="sub">100% 在你的浏览器本地 Canvas 完成，图片绝不上传服务器，支持多图批量处理。</p>
    <div class="row">
      <label class="btn btn-primary" style="cursor:pointer">📂 选择多张图片<input id="compInput" type="file" accept="image/*" multiple hidden></label>
      <label style="font-size:13px">输出格式：
        <select id="compFmt">
          <option value="image/webp">WebP（体积最小）</option>
          <option value="image/jpeg">JPG（通用高压缩）</option>
          <option value="image/png">PNG（无损透明）</option>
        </select>
      </label>
      <label style="font-size:13px">质量：<span id="compQVal">85%</span>
        <input id="compQ" type="range" min="30" max="100" value="85">
      </label>
      <label style="font-size:13px">最大宽(px)：
        <input id="compMaxW" type="text" value="1920" style="width:82px">
      </label>
    </div>
    <div id="compList" class="comp-list"></div>
  </section>

  <section class="eco-foot">
    <a class="eco-card" href="https://draw.lilyco42.top/?tab=story" target="_blank" rel="noreferrer">
      <strong>📖 AI 交互小说 & 角色剧场 ↗</strong>
      <span>内置 6 大原创剧本 + 导入 Chub/SillyTavern 角色卡，每日领 20 体验点免费玩</span>
    </a>
    <a class="eco-card" href="https://draw.lilyco42.top/" target="_blank" rel="noreferrer">
      <strong>🎨 Nano Banana 3 AI 绘图 ↗</strong>
      <span>国内浏览器直连生图、反推提示词与换角立绘，支持微信/支付宝按次快充</span>
    </a>
    <a class="eco-card" href="https://moji.lilyco42.top/" target="_blank" rel="noreferrer">
      <strong>📚 墨页漫画 Moji ↗</strong>
      <span>清爽无广告漫画阅读 + AI 气泡一键汉化，多端进度同步</span>
    </a>
    <a class="eco-card" href="https://music.lilyco42.top/" target="_blank" rel="noreferrer">
      <strong>🎵 Lyco Music 悬浮歌词 ↗</strong>
      <span>高音质曲库 + 手机/桌面全局悬浮歌词客户端，免费畅听</span>
    </a>
  </section>
</div>

<script>
// Tabs
const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.panel');
function switchTab(id){
  tabs.forEach(t=>t.classList.toggle('active', t.dataset.tab===id));
  panels.forEach(p=>p.classList.toggle('active', p.id==='panel-'+id));
}
tabs.forEach(t=>t.addEventListener('click', ()=>switchTab(t.dataset.tab)));
const urlTab = new URLSearchParams(location.search).get('tool');
if(urlTab && document.getElementById('panel-'+urlTab)) switchTab(urlTab);

// ===== TOOL 1: 从夯到拉 =====
const DEFAULT_TIERS = [
  { id:'t0', name:'夯', color:'#ef4444' },
  { id:'t1', name:'顶级', color:'#f97316' },
  { id:'t2', name:'人上人', color:'#eab308' },
  { id:'t3', name:'NPC', color:'#22c55e' },
  { id:'t4', name:'拉完了', color:'#64748b' },
];
let tiers = DEFAULT_TIERS.map(t=>({...t}));
let items = [];
let selectedId = null;
let dragId = null;

function makeId(){ return 'i'+Math.random().toString(36).slice(2,9); }

function loadPreset(title, list){
  document.getElementById('tierTitle').value = title;
  items = list.map((txt, idx)=>({ id: makeId(), text: txt, img: null, tier: idx < 5 ? 't'+idx : 'pool' }));
  renderTier();
}

function renderTier(){
  const board = document.getElementById('tierBoard');
  const pool = document.getElementById('tierPool');
  board.innerHTML = '';
  pool.innerHTML = '';

  const makeCard = (it) => {
    const el = document.createElement('div');
    el.className = 't-item' + (selectedId === it.id ? ' selected' : '');
    el.draggable = true;
    el.dataset.id = it.id;
    if(it.img){
      const im = document.createElement('img');
      im.src = it.img; im.alt = it.text || '';
      el.appendChild(im);
      if(it.text){
        const sp = document.createElement('span');
        sp.textContent = it.text; sp.style.marginTop = '3px';
        el.appendChild(sp);
      }
    } else {
      el.textContent = it.text;
    }
    const del = document.createElement('button');
    del.className = 'del'; del.textContent = '×'; del.title = '删除';
    del.onclick = (e)=>{ e.stopPropagation(); items = items.filter(x=>x.id!==it.id); if(selectedId===it.id) selectedId=null; renderTier(); };
    el.appendChild(del);
    el.addEventListener('dragstart', ()=>{ dragId = it.id; });
    el.addEventListener('click', (e)=>{ e.stopPropagation(); selectedId = selectedId === it.id ? null : it.id; renderTier(); });
    return el;
  };

  tiers.forEach(t=>{
    const row = document.createElement('div');
    row.className = 'tier-row';
    const lbl = document.createElement('div');
    lbl.className = 'tier-label';
    lbl.style.background = t.color;
    lbl.contentEditable = 'true';
    lbl.textContent = t.name;
    lbl.addEventListener('input', ()=>{ t.name = lbl.textContent.trim() || '未命名'; });
    const drop = document.createElement('div');
    drop.className = 'tier-drop';
    drop.addEventListener('dragover', e=>{ e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', ()=>drop.classList.remove('over'));
    drop.addEventListener('drop', e=>{
      e.preventDefault(); drop.classList.remove('over');
      const it = items.find(x=>x.id===dragId);
      if(it){ it.tier = t.id; dragId = null; renderTier(); }
    });
    drop.addEventListener('click', ()=>{
      if(selectedId){
        const it = items.find(x=>x.id===selectedId);
        if(it){ it.tier = t.id; selectedId = null; renderTier(); }
      }
    });
    items.filter(x=>x.tier===t.id).forEach(it=>drop.appendChild(makeCard(it)));
    row.appendChild(lbl); row.appendChild(drop);
    board.appendChild(row);
  });

  pool.addEventListener('dragover', e=>e.preventDefault());
  pool.addEventListener('drop', e=>{
    e.preventDefault();
    const it = items.find(x=>x.id===dragId);
    if(it){ it.tier = 'pool'; dragId = null; renderTier(); }
  });
  pool.addEventListener('click', ()=>{
    if(selectedId){
      const it = items.find(x=>x.id===selectedId);
      if(it){ it.tier = 'pool'; selectedId = null; renderTier(); }
    }
  });
  const poolItems = items.filter(x=>x.tier==='pool');
  if(!poolItems.length){
    pool.innerHTML = '<span style="font-size:12px;color:var(--sub)">候选池已空，可在上方继续添加文字卡或上传图片卡</span>';
  } else {
    poolItems.forEach(it=>pool.appendChild(makeCard(it)));
  }
}

document.getElementById('addTextBtn').onclick = ()=>{
  const inp = document.getElementById('newItemText');
  const raw = inp.value.trim();
  if(!raw) return;
  raw.split(/[,，\\n]+/).map(s=>s.trim()).filter(Boolean).forEach(text=>{
    items.push({ id: makeId(), text, img: null, tier: 'pool' });
  });
  inp.value = '';
  renderTier();
};
document.getElementById('tierImgInput').onchange = async (e)=>{
  for(const f of Array.from(e.target.files || [])){
    const url = await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(f); });
    const name = f.name.replace(/\\.[^.]+$/, '').slice(0, 12);
    items.push({ id: makeId(), text: name, img: url, tier: 'pool' });
  }
  e.target.value = '';
  renderTier();
};
document.getElementById('resetTierBtn').onclick = ()=>{ tiers = DEFAULT_TIERS.map(t=>({...t})); items = []; renderTier(); };
document.getElementById('presetAi').onclick = ()=>loadPreset('2026 AI 大模型 · 从夯到拉', ['Gemini 4','Claude 4.6','GPT-5','DeepSeek V4','Nano Banana 3','Cursor','Kimi','豆包','通义千问']);
document.getElementById('presetAnime').onclick = ()=>loadPreset('二次元神作 · 从夯到拉', ['葬送的芙莉莲','孤独摇滚','命运石之门','进击的巨人','败犬女主','咒术回战','电锯人','我推的孩子']);
document.getElementById('presetTea').onclick = ()=>loadPreset('热门奶茶品牌 · 从夯到拉', ['霸王茶姬','喜茶','茶颜悦色','蜜雪冰城','一点点','古茗','茶百道','沪上阿姨']);

document.getElementById('exportTierBtn').onclick = async ()=>{
  const W = 1200, pad = 28, labelW = 148, cardW = 124, cardH = 112, gap = 12;
  const cols = Math.floor((W - pad*2 - labelW - 24) / (cardW + gap));
  const rowHeights = tiers.map(t=>{
    const cnt = Math.max(1, items.filter(x=>x.tier===t.id).length);
    const lines = Math.ceil(cnt / cols);
    return Math.max(128, lines * (cardH + gap) + 20);
  });
  const headerH = 92, footerH = 44;
  const H = headerH + rowHeights.reduce((a,b)=>a+b+10, 0) + footerH + pad;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a'; ctx.fillRect(0,0,W,H);
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 34px "PingFang SC",sans-serif';
  ctx.fillText(document.getElementById('tierTitle').value || '从夯到拉排行榜', pad, 56);
  ctx.fillStyle = '#94a3b8'; ctx.font = '15px "PingFang SC",sans-serif';
  ctx.fillText('由 lilyco42.top/tools 免费制作', W - 245, 52);

  let y = headerH;
  for(let i=0;i<tiers.length;i++){
    const t = tiers[i], rh = rowHeights[i];
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.roundRect(pad, y, W - pad*2, rh, 14); ctx.fill();
    ctx.fillStyle = t.color;
    ctx.beginPath(); ctx.roundRect(pad, y, labelW, rh, [14,0,0,14]); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 28px "PingFang SC",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t.name.slice(0,5), pad + labelW/2, y + rh/2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';

    const rowItems = items.filter(x=>x.tier===t.id);
    for(let j=0;j<rowItems.length;j++){
      const it = rowItems[j];
      const col = j % cols, ln = Math.floor(j / cols);
      const cx = pad + labelW + 14 + col * (cardW + gap);
      const cy = y + 12 + ln * (cardH + gap);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.roundRect(cx, cy, cardW, cardH, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.stroke();
      if(it.img){
        const imgObj = await new Promise(res=>{ const im=new Image(); im.onload=()=>res(im); im.onerror=()=>res(null); im.src=it.img; });
        if(imgObj){
          ctx.save(); ctx.beginPath(); ctx.roundRect(cx+6, cy+6, cardW-12, cardH-30, 8); ctx.clip();
          ctx.drawImage(imgObj, cx+6, cy+6, cardW-12, cardH-30);
          ctx.restore();
        }
        ctx.fillStyle = '#e2e8f0'; ctx.font = '600 13px "PingFang SC",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText((it.text||'').slice(0,9), cx + cardW/2, cy + cardH - 20);
        ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 16px "PingFang SC",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText((it.text||'').slice(0,8), cx + cardW/2, cy + cardH/2);
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      }
    }
    y += rh + 10;
  }
  ctx.fillStyle = '#64748b'; ctx.font = '14px "PingFang SC",sans-serif';
  ctx.fillText('Lilyco 免费创意工具箱 · https://lilyco42.top/tools/', pad, H - 28);
  const a = document.createElement('a');
  a.download = 'cong-hang-dao-la.png';
  a.href = c.toDataURL('image/png');
  a.click();
};
loadPreset('2026 AI 大模型 · 从夯到拉', ['Gemini 4','Claude 4.6','Nano Banana 3','DeepSeek V4','GPT-5','Cursor','Kimi','豆包']);

// ===== TOOL 2: B站高清封面提取 =====
let lastBiliImgUrl = '';
let lastBiliTitle = '';
function fetchBiliJsonp(bvid){
  return new Promise((resolve, reject)=>{
    const cb = '__lyBiliCb_' + Math.random().toString(36).slice(2, 9);
    const s = document.createElement('script');
    const timer = setTimeout(()=>{ cleanup(); reject(new Error('JSONP timeout')); }, 7000);
    function cleanup(){ clearTimeout(timer); delete window[cb]; s.remove(); }
    window[cb] = (res)=>{
      cleanup();
      const d = res && res.data;
      if(res && res.code === 0 && d && d.pic){
        resolve({
          ok: true,
          bvid: d.bvid || bvid,
          title: d.title || bvid,
          pic: String(d.pic).replace(/^http:\\/\\//i, 'https://'),
          owner_name: (d.owner && d.owner.name) || '',
          view: Number((d.stat && d.stat.view) || 0),
          like: Number((d.stat && d.stat.like) || 0),
          coin: Number((d.stat && d.stat.coin) || 0),
          favorite: Number((d.stat && d.stat.favorite) || 0),
          desc: String(d.desc || '').slice(0, 600),
        });
      } else {
        reject(new Error((res && res.message) || '未找到该视频'));
      }
    };
    s.onerror = ()=>{ cleanup(); reject(new Error('JSONP failed')); };
    s.src = 'https://api.bilibili.com/x/web-interface/view?bvid=' + encodeURIComponent(bvid) + '&jsonp=jsonp&callback=' + cb;
    document.head.appendChild(s);
  });
}
async function fetchBili(raw){
  const st = document.getElementById('biliStatus');
  const box = document.getElementById('biliResult');
  const m = String(raw || '').match(/BV[0-9A-Za-z]{10}/);
  if(!m){ st.textContent = '请粘贴包含 BV 号的 B 站视频链接或直接输入 BV 号（如 BV1ak2czxEga）'; return; }
  st.textContent = '正在提取高清封面与视频数据…';
  box.style.display = 'none';
  try{
    let data = null;
    try{
      data = await fetchBiliJsonp(m[0]);
    }catch(_e){
      const resp = await fetch('/api/v1/tools/bili-cover?bvid=' + encodeURIComponent(m[0]));
      const j = await resp.json();
      if(!resp.ok || !j.ok) throw new Error(j.message || '提取失败');
      data = j;
    }
    const proxyImg = '/api/v1/tools/bili-img?url=' + encodeURIComponent(data.pic);
    lastBiliImgUrl = proxyImg;
    lastBiliTitle = data.title || m[0];
    document.getElementById('biliImg').src = proxyImg;
    const dl = document.getElementById('biliDownloadBtn');
    dl.href = proxyImg; dl.download = m[0] + '-cover.jpg';
    document.getElementById('biliTitle').textContent = data.title;
    document.getElementById('biliOwner').textContent = 'UP主：' + (data.owner_name || '-') + ' · ' + data.bvid;
    document.getElementById('biliView').textContent = Number(data.view||0).toLocaleString('zh-CN');
    document.getElementById('biliLike').textContent = Number(data.like||0).toLocaleString('zh-CN');
    document.getElementById('biliCoin').textContent = Number(data.coin||0).toLocaleString('zh-CN');
    document.getElementById('biliFav').textContent = Number(data.favorite||0).toLocaleString('zh-CN');
    document.getElementById('biliDesc').textContent = data.desc || '';
    st.textContent = '提取成功！';
    box.style.display = 'grid';
  }catch(err){
    st.textContent = '提取失败：' + (err.message || err);
  }
}
document.getElementById('biliFetchBtn').onclick = ()=>fetchBili(document.getElementById('biliInput').value);
document.getElementById('biliDemoBtn').onclick = ()=>{ document.getElementById('biliInput').value = 'BV1ak2czxEga'; fetchBili('BV1ak2czxEga'); };
document.getElementById('biliToCoverBtn').onclick = ()=>{
  if(!lastBiliImgUrl) return;
  const img = new Image(); img.crossOrigin = 'anonymous';
  img.onload = ()=>{ coverBgImg = img; document.getElementById('covTitle').value = lastBiliTitle.slice(0,26); document.getElementById('covRatio').value = '16:9'; drawCover(); switchTab('cover'); };
  img.src = lastBiliImgUrl;
};

// ===== TOOL 3: 爆款封面卡片 =====
const COV_THEMES = {
  tech: { g:['#0f172a','#1e3a8a','#0284c7'], fg:'#ffffff', sub:'#cbd5e1', badgeBg:'#38bdf8', badgeFg:'#0f172a' },
  sunset: { g:['#450a0a','#c2410c','#f59e0b'], fg:'#ffffff', sub:'#ffedd5', badgeBg:'#fef08a', badgeFg:'#7c2d12' },
  alert: { g:['#111111','#18181b','#27272a'], fg:'#facc15', sub:'#f4f4f5', badgeBg:'#ef4444', badgeFg:'#ffffff' },
  editorial: { g:['#faf8f5','#f3efe6','#e7e1d3'], fg:'#1c1917', sub:'#57534e', badgeBg:'#1c1917', badgeFg:'#faf8f5' },
  neon: { g:['#1e1b4b','#581c87','#be185d'], fg:'#ffffff', sub:'#f5d0fe', badgeBg:'#22d3ee', badgeFg:'#0f172a' },
  forest: { g:['#052e16','#064e3b','#0f766e'], fg:'#ecfdf5', sub:'#a7f3d0', badgeBg:'#facc15', badgeFg:'#052e16' },
};
let coverBgImg = null;
function drawCover(){
  const ratio = document.getElementById('covRatio').value;
  const th = COV_THEMES[document.getElementById('covTheme').value] || COV_THEMES.tech;
  const cv = document.getElementById('covCanvas');
  const dims = ratio==='16:9' ? [1280,720] : ratio==='1:1' ? [1080,1080] : [1080,1440];
  cv.width = dims[0]; cv.height = dims[1];
  const [W,H] = dims;
  const ctx = cv.getContext('2d');
  const grad = ctx.createLinearGradient(0,0,W,H);
  grad.addColorStop(0, th.g[0]); grad.addColorStop(0.55, th.g[1]); grad.addColorStop(1, th.g[2]);
  ctx.fillStyle = grad; ctx.fillRect(0,0,W,H);
  if(coverBgImg){
    const s = Math.max(W/coverBgImg.width, H/coverBgImg.height);
    const dw = coverBgImg.width*s, dh = coverBgImg.height*s;
    ctx.drawImage(coverBgImg, (W-dw)/2, (H-dh)/2, dw, dh);
    ctx.fillStyle = 'rgba(0,0,0,0.48)'; ctx.fillRect(0,0,W,H);
  }
  const pad = Math.round(W * 0.08);
  const badge = document.getElementById('covBadge').value.trim();
  if(badge){
    ctx.font = 'bold 34px "PingFang SC",sans-serif';
    const bw = ctx.measureText(badge).width + 48;
    ctx.fillStyle = th.badgeBg;
    ctx.beginPath(); ctx.roundRect(pad, pad, bw, 58, 999); ctx.fill();
    ctx.fillStyle = th.badgeFg; ctx.textBaseline = 'middle';
    ctx.fillText(badge, pad + 24, pad + 29);
  }
  const lines = (document.getElementById('covTitle').value || '').split('\\n').filter(Boolean);
  const fSize = ratio==='16:9' ? 88 : 98;
  ctx.fillStyle = coverBgImg ? '#ffffff' : th.fg;
  ctx.font = '900 ' + fSize + 'px "PingFang SC","Noto Sans SC",sans-serif';
  ctx.textBaseline = 'top';
  let ty = Math.round(H * 0.30);
  lines.slice(0,4).forEach(line=>{
    ctx.fillText(line, pad, ty, W - pad*2);
    ty += fSize * 1.24;
  });
  const sub = document.getElementById('covSub').value.trim();
  if(sub){
    ctx.fillStyle = coverBgImg ? '#e2e8f0' : th.sub;
    ctx.font = '600 38px "PingFang SC",sans-serif';
    ctx.fillText(sub, pad, ty + 24, W - pad*2);
  }
  const foot = document.getElementById('covFooter').value.trim();
  if(foot){
    ctx.fillStyle = coverBgImg ? 'rgba(255,255,255,0.85)' : th.sub;
    ctx.font = '600 30px "PingFang SC",sans-serif';
    ctx.fillText(foot, pad, H - pad - 34);
  }
}
['covRatio','covTheme','covBadge','covTitle','covSub','covFooter'].forEach(id=>{
  document.getElementById(id).addEventListener('input', drawCover);
  document.getElementById(id).addEventListener('change', drawCover);
});
document.getElementById('covBgInput').onchange = (e)=>{
  const f = e.target.files?.[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ()=>{ const im = new Image(); im.onload=()=>{ coverBgImg = im; drawCover(); }; im.src = r.result; };
  r.readAsDataURL(f);
};
document.getElementById('covClearBg').onclick = ()=>{ coverBgImg = null; drawCover(); };
document.getElementById('covDownloadBtn').onclick = ()=>{
  const a = document.createElement('a');
  a.download = 'lilyco-cover-' + document.getElementById('covRatio').value.replace(':','x') + '.png';
  a.href = document.getElementById('covCanvas').toDataURL('image/png');
  a.click();
};
drawCover();

// ===== TOOL 4: 图片本地压缩 =====
const compQ = document.getElementById('compQ');
compQ.oninput = ()=>{ document.getElementById('compQVal').textContent = compQ.value + '%'; };
document.getElementById('compInput').onchange = async (e)=>{
  const list = document.getElementById('compList');
  list.innerHTML = '';
  const fmt = document.getElementById('compFmt').value;
  const q = Number(compQ.value) / 100;
  const maxW = Math.max(256, Number(document.getElementById('compMaxW').value) || 1920);
  const ext = fmt === 'image/webp' ? 'webp' : fmt === 'image/jpeg' ? 'jpg' : 'png';
  for(const f of Array.from(e.target.files || [])){
    const dataUrl = await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(f); });
    const img = await new Promise(res=>{ const im=new Image(); im.onload=()=>res(im); im.src=dataUrl; });
    const scale = img.width > maxW ? maxW / img.width : 1;
    const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(img, 0, 0, w, h);
    const blob = await new Promise(res=>cv.toBlob(res, fmt, q));
    const outUrl = URL.createObjectURL(blob);
    const pct = Math.max(0, Math.round((1 - blob.size / f.size) * 100));
    const card = document.createElement('div'); card.className = 'comp-card';
    card.innerHTML = '<img src="'+outUrl+'"><b>'+f.name+'</b><span>'+(f.size/1024).toFixed(1)+' KB → <strong>'+(blob.size/1024).toFixed(1)+' KB</strong>（省 '+pct+'% · '+w+'×'+h+'）</span>';
    const dl = document.createElement('a'); dl.className = 'btn btn-primary'; dl.href = outUrl;
    dl.download = f.name.replace(/\\.[^.]+$/, '') + '.' + ext; dl.textContent = '⬇️ 下载 ' + ext.toUpperCase();
    card.appendChild(dl);
    list.appendChild(card);
  }
};
</script>
</body></html>\n`;
}
