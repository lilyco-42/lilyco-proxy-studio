// 1:1 2x.nz ("AcoFork") inspired Home Hub at /hub/
// Features: Hero + 3 flagship tiles + Daily 60-120 blind-box bonus bar + 6 feature cards
// + Quick tool chips + Latest Announcements + First-visit Announcement Modal.

import { renderHubShell } from "./hub-shell.mjs";

export function buildHubHtml({ origin, branding, escape }) {
  const title = "Lilyco 创意广场 · AI 绘图、交互小说、大模型 API、16合1免费工具与离线小游戏";
  const description =
    "创作 · 游玩 · 开发一站式聚合站：每日登录随机抽领 60–120 当日有效体验点，畅玩 AI 交互小说、Nano Banana 3 绘图、OpenAI 兼容大模型 API、16 款免登录免费实用工具（含宠物/OC鼠标指针制作器）与 3 款离线小游戏。";
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Lilyco 创意广场",
    url: `${origin}/hub/`,
    description,
  };

  const extraHead = `<style>
.hero{padding:18px 4px 10px}
.hero-kicker{font-size:13px;font-weight:700;color:var(--acc);letter-spacing:.08em}
.hero-title{margin:4px 0 18px;font-size:clamp(36px,6vw,56px);font-weight:900;letter-spacing:-.04em;line-height:1.05}
.hero-title span{color:var(--acc)}
.flag-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;margin-bottom:14px}
.flag-card{position:relative;overflow:hidden;border-radius:20px;padding:20px;border:1px solid var(--bd);background:var(--surface);box-shadow:var(--shadow);display:flex;flex-direction:column;gap:6px;transition:transform .16s,border-color .16s}
.flag-card:hover{transform:translateY(-2px);border-color:var(--acc)}
.flag-ic{width:42px;height:42px;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;font-size:21px;background:var(--muted);margin-bottom:4px}
.flag-card h2{margin:0;font-size:18px;font-weight:800}
.flag-card p{margin:0;font-size:13px;color:var(--sub)}
.flag-tag{position:absolute;top:16px;right:16px;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--acc-bg);color:var(--acc-fg)}
.bonus-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-radius:18px;background:linear-gradient(120deg,rgba(234,88,12,.14),rgba(245,158,11,.12),rgba(99,102,241,.1));border:1px solid rgba(234,88,12,.3);margin-bottom:26px}
.bonus-bar strong{font-size:15px;display:block}
.bonus-bar span{font-size:12.5px;color:var(--sub)}
.sec-head{display:flex;align-items:center;justify-content:space-between;margin:24px 0 12px}
.sec-head h3{margin:0;font-size:16px;font-weight:800}
.sec-head a{font-size:12.5px;color:var(--acc);font-weight:600}
.more-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}
.more-card{padding:16px;border-radius:16px;border:1px solid var(--bd);background:var(--surface);display:flex;align-items:flex-start;gap:12px;transition:.14s}
.more-card:hover{border-color:var(--acc);transform:translateY(-1px)}
.more-ic{width:38px;height:38px;border-radius:12px;background:var(--muted);display:inline-flex;align-items:center;justify-content:center;font-size:19px;flex-shrink:0}
.more-card b{display:block;font-size:14.5px;margin-bottom:2px}
.more-card span{font-size:12px;color:var(--sub)}
.chip-row{display:flex;flex-wrap:wrap;gap:8px}
.chip{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;background:var(--surface);border:1px solid var(--bd);font-size:13px;font-weight:600;transition:.14s}
.chip:hover{border-color:var(--acc);color:var(--acc)}
.ann-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px}
.ann-card{padding:16px;border-radius:16px;background:var(--surface);border:1px solid var(--bd);display:flex;flex-direction:column;gap:6px;cursor:pointer;transition:.14s}
.ann-card:hover{border-color:var(--acc)}
.ann-meta{display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--sub2)}
.ann-pill{padding:1px 8px;border-radius:999px;background:var(--acc-bg);color:var(--acc-fg);font-weight:700}
.ann-card h4{margin:2px 0 0;font-size:14.5px;font-weight:800;line-height:1.4}
.ann-card p{margin:0;font-size:12.5px;color:var(--sub);line-height:1.55}
/* First-visit announcement modal */
.modal-bg{display:none;position:fixed;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(6px);z-index:80;align-items:center;justify-content:center;padding:16px}
.modal-bg.open{display:flex}
.modal-box{max-width:540px;width:100%;background:var(--surface);border:1px solid var(--bd);border-radius:22px;padding:22px 24px;box-shadow:0 24px 60px rgba(0,0,0,.3)}
.modal-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.modal-box h3{margin:0 0 10px;font-size:19px;font-weight:800;line-height:1.35}
.modal-box ul{margin:8px 0 14px;padding-left:18px;font-size:13.5px;color:var(--sub);line-height:1.7}
.modal-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-top:12px;border-top:1px solid var(--bd)}
</style>`;

  const mainHtml = `
<section class="hero">
  <div class="hero-kicker">创作 · 游玩 · 开发</div>
  <h1 class="hero-title">Lilyco<span>.</span></h1>
  <div class="flag-grid">
    <a class="flag-card" href="https://draw.lilyco42.top/" target="_blank" rel="noreferrer">
      <span class="flag-tag">热门</span>
      <span class="flag-ic">🎨</span>
      <h2>AI 绘图</h2>
      <p>Nano Banana 3 / Seedream 5 / Anima 二次元立绘，支持参考图换角、风格复制与反推提示词。</p>
    </a>
    <a class="flag-card" href="https://draw.lilyco42.top/?tab=story" target="_blank" rel="noreferrer">
      <span class="flag-tag">重磅上新</span>
      <span class="flag-ic">📖</span>
      <h2>AI 交互小说</h2>
      <p>6 套沉浸中文剧本 + 导入 Chub / SillyTavern 角色卡，每幕 3 分支选择并可一键画 CG。</p>
    </a>
    <a class="flag-card" href="/llm/">
      <span class="flag-tag">OpenAI /v1</span>
      <span class="flag-ic">⚡</span>
      <h2>大模型 API</h2>
      <p>一个密钥直连 Gemini 4 Hydrogen / 3.8 Flash / 3.1 Pro / Nano Banana 3，接入 Cursor / Cherry Studio。</p>
    </a>
  </div>

  <a class="bonus-bar" href="https://draw.lilyco42.top/" target="_blank" rel="noreferrer">
    <div>
      <strong>🎁 每日免费 · 登录抽领 60–120 当日有效体验点（24:00 清零）</strong>
      <span>优先消耗当日体验点，不扣永久钱包余额；足够免费玩 60+ 轮交互小说或出 6–12 张二次元图！</span>
    </div>
    <span class="btn btn-acc">立即去抽盲盒 →</span>
  </a>
</section>

<div class="sec-head">
  <h3>更多功能</h3>
  <a href="/tools/">查看全部 16 款工具 →</a>
</div>
<section class="more-grid">
  <a class="more-card" href="/tools/">
    <span class="more-ic">🧰</span>
    <div><b>实用工具（16合1）</b><span>宠物鼠标指针(.cur/.ani)、图片裁切压缩加水印、九宫格、二维码、JSON、从夯到拉等</span></div>
  </a>
  <a class="more-card" href="/games/">
    <span class="more-ic">🎮</span>
    <div><b>小游戏（打开即玩）</b><span>4 轨节奏方格音游、离线像素小恐龙、经典 2048</span></div>
  </a>
  <a class="more-card" href="https://moji.lilyco42.top/" target="_blank" rel="noreferrer">
    <span class="more-ic">📚</span>
    <div><b>墨页漫画 Moji</b><span>清爽无广告漫画阅读 + AI 气泡一键汉化</span></div>
  </a>
  <a class="more-card" href="https://music.lilyco42.top/" target="_blank" rel="noreferrer">
    <span class="more-ic">🎵</span>
    <div><b>Lyco Music 音乐</b><span>高品质曲库 + 手机/桌面全局悬浮歌词</span></div>
  </a>
  <a class="more-card" href="https://cutout.lilyco42.top/" target="_blank" rel="noreferrer">
    <span class="more-ic">✂️</span>
    <div><b>AI 发丝级抠图</b><span>立绘、人像、商品图一键无损透明 PNG</span></div>
  </a>
  <a class="more-card" href="/downloads/">
    <span class="more-ic">📱</span>
    <div><b>官方客户端下载</b><span>Android / Windows / macOS / Linux 全平台直装</span></div>
  </a>
</section>

<div class="sec-head">
  <h3>常用工具</h3>
  <a href="/tools/">全部 16 个 →</a>
</div>
<div class="chip-row">
  <a class="chip" href="/tools/?tool=cursor">🐾 宠物鼠标指针</a>
  <a class="chip" href="/tools/?tool=cover">🎨 封面生成器</a>
  <a class="chip" href="/tools/?tool=bili">📺 B站封面提取</a>
  <a class="chip" href="/tools/?tool=tier">🏆 从夯到拉</a>
  <a class="chip" href="/tools/?tool=grid">🧩 九宫格切图</a>
  <a class="chip" href="/tools/?tool=crop">✂️ 图片裁切</a>
  <a class="chip" href="/tools/?tool=watermark">💧 图片加水印</a>
  <a class="chip" href="/tools/?tool=compress">🗜️ 图片压缩</a>
  <a class="chip" href="/tools/?tool=qrcode">📱 二维码生成</a>
  <a class="chip" href="/tools/?tool=json">{ } JSON 格式化</a>
  <a class="chip" href="/tools/?tool=color">🎯 取色与颜色转换</a>
</div>

<div class="sec-head">
  <h3>最新公告</h3>
  <button class="pill-btn" type="button" id="openAnnBtn">打开弹窗公告</button>
</div>
<section class="ann-list">
  <article class="ann-card" onclick="document.getElementById('annModal').classList.add('open')">
    <div class="ann-meta"><span class="ann-pill">重磅升级</span><span>2026-12-29</span></div>
    <h4>每日免费体验点升级为 60–120 随机盲盒 + 15 合 1 免费工具箱与 3 款离线小游戏全量上线！</h4>
    <p>登录 draw.lilyco42.top 每天免费抽领 60–120 当日有效体验点（24:00 清零），同时免费开放 15 款纯本地实用工具与 3 款浏览器小游戏。</p>
  </article>
  <a class="ann-card" href="https://draw.lilyco42.top/?tab=story" target="_blank" rel="noreferrer">
    <div class="ann-meta"><span class="ann-pill">新功能</span><span>2026-12-29</span></div>
    <h4>「AI 交互小说剧场」支持导入 Chub / SillyTavern PNG & JSON 角色卡与一键画 CG</h4>
    <p>内置 6 套精选中文世界观，每轮生成 3 个分支选择，遇到名场面一键召唤 AI 配图并支持 Markdown 导出。</p>
  </a>
  <a class="ann-card" href="/llm/">
    <div class="ann-meta"><span class="ann-pill">开发者</span><span>2026-12-29</span></div>
    <h4>大模型 API 广场上线：支持 Gemini 4 Hydrogen / 3.8 Flash / 3.1 Pro 与 7 天 ¥4.9 体验卡</h4>
    <p>一键复制 Base URL 接入 Cursor 与 Cherry Studio，微信/支付宝 5 元起站内扫码 5 秒自动到账。</p>
  </a>
</section>

<div class="modal-bg" id="annModal" role="dialog" aria-modal="true" aria-label="站内最新公告">
  <div class="modal-box">
    <div class="modal-top">
      <div class="ann-meta"><span class="ann-pill">重磅升级</span><span>2026-12-29</span></div>
      <button class="pill-btn" type="button" id="closeAnnBtn">✕</button>
    </div>
    <h3>Lilyco 创意广场全面升级：每日领 60–120 体验点 + 15 合 1 工具箱 + 小游戏上线！</h3>
    <ul>
      <li><strong>每日免费盲盒</strong>：登录即随机领 <strong>60–120 当日有效体验点</strong>（24:00 清零），优先扣除体验点，不花一分钱也能畅玩交互小说与生图。</li>
      <li><strong>15 合 1 实用工具箱</strong>：新增图片裁切、加水印、九宫格切图、二维码、取色器、JSON 格式化、随机密码/UUID、时间戳、字数统计与本地视频抽帧。</li>
      <li><strong>3 款离线小游戏</strong>：4 轨节奏方格音游、像素小恐龙、2048，打开即玩并自动保存本地最高分。</li>
    </ul>
    <div class="modal-foot">
      <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--sub);cursor:pointer">
        <input type="checkbox" id="muteAnnToday"> 今日不再弹出
      </label>
      <div style="display:flex;gap:8px">
        <button class="btn" type="button" id="okAnnBtn">知道了</button>
        <a class="btn btn-acc" href="https://draw.lilyco42.top/?tab=story" target="_blank" rel="noreferrer">去领 60–120 点 ↗</a>
      </div>
    </div>
  </div>
</div>
`;

  const extraScript = `
(function(){
  const modal = document.getElementById('annModal');
  const today = new Date().toISOString().slice(0,10);
  const key = 'lyco.hub.ann.muted';
  function closeModal(){
    if(document.getElementById('muteAnnToday').checked) localStorage.setItem(key, today);
    modal.classList.remove('open');
  }
  document.getElementById('closeAnnBtn').onclick = closeModal;
  document.getElementById('okAnnBtn').onclick = closeModal;
  document.getElementById('openAnnBtn').onclick = function(){ modal.classList.add('open'); };
  modal.addEventListener('click', function(e){ if(e.target === modal) closeModal(); });
  if(localStorage.getItem(key) !== today){
    setTimeout(function(){ modal.classList.add('open'); }, 350);
  }
})();
`;

  return renderHubShell({
    activeNav: "hub",
    title,
    description,
    keywords: "Lilyco 创意广场,AI 交互小说,AI 绘图,每日免费体验点,从夯到拉,免费在线工具箱,离线小游戏,大模型 API",
    canonicalPath: "/hub/",
    origin,
    branding,
    escape,
    schema,
    extraHead,
    mainHtml,
    extraScript,
    pageHeading: "首页 · 创意广场",
  });
}
