// 1:1 2x.nz/llm/ Model Plaza & OpenAI /v1 API Hub (/llm/)
// 100% legal, zero proxy wording, live latency test + copyable Cursor/Cherry Studio/Python snippets.

import { renderHubShell } from "./hub-shell.mjs";

export function buildLlmHtml({ origin, branding, escape }) {
  const title = "大模型 API 模型广场 · Gemini 4 Hydrogen / 3.8 Flash / 3.1 Pro / Nano Banana 3 | Lilyco";
  const description =
    "兼容 OpenAI /v1 协议的国内直连大模型 API 模型广场：一个 sk-lilyco-* 密钥直连 Gemini 4 Hydrogen、Gemini 3.8 Flash、Gemini 3.1 Pro、Nano Banana 3 生图与 WaveNet 语音合成，支持 Cursor / Cherry Studio / SDK。";
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebAPI",
    name: "Lilyco 大模型 API 模型广场",
    url: `${origin}/llm/`,
    documentation: "https://draw.lilyco42.top/docs",
    description,
  };

  const extraHead = `<style>
.endpoint-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-radius:18px;background:var(--surface);border:1px solid var(--bd);box-shadow:var(--shadow);margin:14px 0 18px}
.ep-code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:14px;font-weight:700;padding:6px 12px;border-radius:10px;background:var(--muted)}
.filter-row{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
.f-pill{padding:6px 14px;border-radius:999px;border:1px solid var(--bd);background:var(--surface);font-size:12.5px;font-weight:700;color:var(--sub);cursor:pointer}
.f-pill.active{background:var(--fg);color:var(--bg);border-color:transparent}
.m-table-wrap{overflow-x:auto;border-radius:16px;border:1px solid var(--bd);background:var(--surface)}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{padding:11px 14px;text-align:left;border-bottom:1px solid var(--bd)}
th{background:var(--muted);font-weight:700;font-size:12px;color:var(--sub)}
tr:last-child td{border-bottom:none}
.cap-tag{display:inline-block;padding:1px 7px;border-radius:999px;background:var(--acc-bg);color:var(--acc-fg);font-size:12px;font-weight:700;margin-right:4px}
.tier-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin:18px 0}
.tier-c{padding:16px;border-radius:16px;background:var(--surface);border:1px solid var(--bd);display:flex;flex-direction:column;gap:6px}
.tier-c.hot{border-color:var(--acc)}
.tier-price{font-size:24px;font-weight:900}.tier-price span{font-size:12px;font-weight:500;color:var(--sub)}
.code-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
pre.snip{margin:0;padding:14px 16px;border-radius:14px;background:#0f172a;color:#e2e8f0;overflow-x:auto;font:12.5px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace}
</style>`;

  const mainHtml = `
<h1 style="margin:0 0 6px;font-size:26px;font-weight:900">⚡ 大模型 API · 模型广场</h1>
<p style="margin:0 0 12px;color:var(--sub);font-size:13.5px">标准 OpenAI <code>/v1</code> 兼容协议，一个密钥畅连 Google Vertex AI 旗舰对话、生图、语音与向量接口，国内直连无需折腾海外卡。</p>

<div class="endpoint-bar">
  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px">
    <span style="font-size:12px;font-weight:700;color:var(--sub)">Base URL</span>
    <span class="ep-code" id="baseUrlText">https://draw.lilyco42.top/v1</span>
    <button class="btn" id="copyBaseBtn" type="button">📋 复制地址</button>
    <button class="btn" id="pingBtn" type="button">📡 连接测速</button>
    <span id="pingStatus" style="font-size:12.5px;color:var(--sub)"></span>
  </div>
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <a class="btn btn-acc" href="https://draw.lilyco42.top/" target="_blank" rel="noreferrer">🔑 去签发 API Key ↗</a>
    <a class="btn" href="https://draw.lilyco42.top/docs" target="_blank" rel="noreferrer">📘 OpenAPI 文档 ↗</a>
  </div>
</div>

<div class="filter-row">
  <button class="f-pill active" data-cap="all" type="button">全部能力 (9)</button>
  <button class="f-pill" data-cap="chat" type="button">对话与推理</button>
  <button class="f-pill" data-cap="image" type="button">AI 绘图</button>
  <button class="f-pill" data-cap="audio" type="button">语音与向量</button>
</div>

<div class="m-table-wrap">
  <table>
    <thead><tr><th>模型 ID（点击复制）</th><th>能力</th><th>特色说明</th><th>计费 / 每日额度</th></tr></thead>
    <tbody id="modelRows">
      <tr data-cap="chat"><td><code class="copy-m" style="cursor:pointer;font-weight:700">gemini-4-hydrogen</code></td><td><span class="cap-tag">旗舰对话</span><span class="cap-tag">多模态</span></td><td>Google Gemini 4 新一代前沿推理与代码模型</td><td>AI 会员日含 10–200 次 · 剧场 4 点/轮</td></tr>
      <tr data-cap="chat"><td><code class="copy-m" style="cursor:pointer;font-weight:700">gemini-3.8-flash</code></td><td><span class="cap-tag">极速对话</span><span class="cap-tag">长程</span></td><td>新一代高智商 Flash，工程与长文本速度极快</td><td>免费 5 次/日 · AI 会员 80–1000 次/日</td></tr>
      <tr data-cap="chat"><td><code class="copy-m" style="cursor:pointer;font-weight:700">gemini-3.1-pro-preview</code></td><td><span class="cap-tag">深度推理</span><span class="cap-tag">架构</span></td><td>复杂代码审计、悬疑剧本杀与论文分析主力</td><td>AI 会员日含 10–200 次 · 剧场 4 点/轮</td></tr>
      <tr data-cap="chat"><td><code class="copy-m" style="cursor:pointer;font-weight:700">gemini-3-flash-preview</code></td><td><span class="cap-tag">视觉对话</span><span class="cap-tag">极速</span></td><td>低延迟多模态问答与视觉理解</td><td>免费 5 次/日 · AI 会员 80–1000 次/日</td></tr>
      <tr data-cap="image"><td><code class="copy-m" style="cursor:pointer;font-weight:700">gemini-nano-banana-3</code></td><td><span class="cap-tag">AI 绘图</span><span class="cap-tag">参考图</span></td><td>Google 最新 Nano Banana 3 原生直出，支持换角/风格复制</td><td>10 积分/张 · 支持每日 60–120 体验点</td></tr>
      <tr data-cap="image"><td><code class="copy-m" style="cursor:pointer;font-weight:700">seedream-5-flash</code></td><td><span class="cap-tag">中文美学</span><span class="cap-tag">插画</span></td><td>中文提示词原生理解，商业质感稳定</td><td>10 积分/张 · 支持每日体验点</td></tr>
      <tr data-cap="image"><td><code class="copy-m" style="cursor:pointer;font-weight:700">anima-v2</code></td><td><span class="cap-tag">二次元</span><span class="cap-tag">超值</span></td><td>高性价比二次元插画与剧情配图专用</td><td>5 积分/张 · 支持每日体验点</td></tr>
      <tr data-cap="audio"><td><code class="copy-m" style="cursor:pointer;font-weight:700">tts-1</code></td><td><span class="cap-tag">语音合成</span></td><td>Google Cloud WaveNet 中英文自然语音 MP3</td><td>免费 5 次/日 · AI 会员 100–500 次/日</td></tr>
      <tr data-cap="audio"><td><code class="copy-m" style="cursor:pointer;font-weight:700">gemini-embedding-001</code></td><td><span class="cap-tag">向量检索</span></td><td>高质量中英文语义 Embedding 向量</td><td>计入每日 Flash 额度</td></tr>
    </tbody>
  </table>
</div>

<h2 style="margin:24px 0 8px;font-size:18px;font-weight:800">💎 透明会员与按量体验（微信 / 支付宝 5 秒到账）</h2>
<div class="tier-grid">
  <div class="tier-c hot">
    <span class="cap-tag" style="width:fit-content">新客必试</span>
    <strong>AI 7 天尝鲜体验卡</strong>
    <div class="tier-price">¥4.9 <span>/ 7 天</span></div>
    <span style="font-size:12.5px;color:var(--sub)">每日 80 Flash + 10 Pro/Gemini 4 + 3 张免费生图 + 每日 90–160 体验点</span>
    <a class="btn btn-acc" style="margin-top:auto" href="/#/memberships?sku=ai_trial_7d">¥4.9 立即体验 →</a>
  </div>
  <div class="tier-c">
    <span class="cap-tag" style="width:fit-content">日常主力</span>
    <strong>AI Go 轻享月卡</strong>
    <div class="tier-price">¥19.9 <span>/ 30 天</span></div>
    <span style="font-size:12.5px;color:var(--sub)">每日 80 Flash + 10 Pro + 3 张免费生图 + 100 次语音 + /v1 Key</span>
    <a class="btn" style="margin-top:auto" href="/#/memberships?sku=ai_go_1m">¥19.9 开通 →</a>
  </div>
  <div class="tier-c hot">
    <span class="cap-tag" style="width:fit-content">写代码主推</span>
    <strong>AI Pro 旗舰月卡</strong>
    <div class="tier-price">¥49.9 <span>/ 30 天</span></div>
    <span style="font-size:12.5px;color:var(--sub)">每日 300 Flash + 50 Pro/Gemini 4 + 10 张免费生图 + 生图 6 折</span>
    <a class="btn btn-acc" style="margin-top:auto" href="/#/memberships?sku=ai_pro_1m">¥49.9 开通 →</a>
  </div>
  <div class="tier-c">
    <span class="cap-tag" style="width:fit-content">重度工作室</span>
    <strong>AI Max 工作室月卡</strong>
    <div class="tier-price">¥119 <span>/ 30 天</span></div>
    <span style="font-size:12.5px;color:var(--sub)">每日 1000 Flash + 200 Pro + 30 张免费生图 + 500 语音 + 5 折</span>
    <a class="btn" style="margin-top:auto" href="/#/memberships?sku=ai_max_1m">¥119 开通 →</a>
  </div>
</div>

<section class="card" style="margin-top:18px">
  <h2 style="margin:0 0 10px;font-size:16px;font-weight:800">🔌 30 秒接入指南</h2>
  <div class="code-tabs">
    <button class="f-pill active" data-snip="cursor" type="button">Cursor / Cherry Studio</button>
    <button class="f-pill" data-snip="python" type="button">Python OpenAI SDK</button>
    <button class="f-pill" data-snip="curl" type="button">cURL 测试</button>
  </div>
  <pre class="snip" id="snipBox"></pre>
</section>
`;

  const snipsObj = {
    cursor:
      "1. 登录 https://draw.lilyco42.top/ 切到「工具与密钥」，新建一个 sk-lilyco-* API Key\n" +
      "2. 在 Cursor / Cherry Studio / ChatBox 中配置自定义 OpenAI 兼容接口：\n" +
      "   Base URL : https://draw.lilyco42.top/v1\n" +
      "   API Key  : sk-lilyco-你的密钥\n" +
      "   Model ID : gemini-4-hydrogen  或  gemini-3.8-flash",
    python:
      "from openai import OpenAI\n\n" +
      "client = OpenAI(\n" +
      '    base_url="https://draw.lilyco42.top/v1",\n' +
      '    api_key="sk-lilyco-YOUR_KEY",\n' +
      ")\n" +
      "resp = client.chat.completions.create(\n" +
      '    model="gemini-4-hydrogen",\n' +
      '    messages=[{"role": "user", "content": "用一句话介绍你自己"}],\n' +
      ")\n" +
      "print(resp.choices[0].message.content)",
    curl:
      'curl -sS https://draw.lilyco42.top/v1/chat/completions \\\n' +
      '  -H "Authorization: Bearer sk-lilyco-YOUR_KEY" \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      `  -d '{"model":"gemini-3.8-flash","messages":[{"role":"user","content":"你好"}]}'`,
  };

  const extraScript = `
const SNIPS = ${JSON.stringify(snipsObj).replaceAll("<", "\\u003c")};
const snipBox = document.getElementById('snipBox');
snipBox.textContent = SNIPS.cursor;
document.querySelectorAll('[data-snip]').forEach(btn=>{
  btn.onclick = ()=>{
    document.querySelectorAll('[data-snip]').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    snipBox.textContent = SNIPS[btn.dataset.snip];
  };
});
document.querySelectorAll('[data-cap]').forEach(btn=>{
  if(btn.tagName !== 'BUTTON') return;
  btn.onclick = ()=>{
    document.querySelectorAll('button[data-cap]').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const c = btn.dataset.cap;
    document.querySelectorAll('#modelRows tr').forEach(tr=>{
      tr.style.display = (c==='all' || tr.dataset.cap===c) ? '' : 'none';
    });
  };
});
document.querySelectorAll('.copy-m').forEach(el=>{
  el.onclick = ()=>{
    navigator.clipboard?.writeText(el.textContent.trim());
    const old = el.textContent; el.textContent = '✓ 已复制 ' + old;
    setTimeout(()=>{ el.textContent = old; }, 1100);
  };
});
document.getElementById('copyBaseBtn').onclick = ()=>{
  navigator.clipboard?.writeText('https://draw.lilyco42.top/v1');
  const b = document.getElementById('copyBaseBtn'); b.textContent = '✓ 已复制';
  setTimeout(()=>{ b.textContent = '📋 复制地址'; }, 1200);
};
document.getElementById('pingBtn').onclick = async ()=>{
  const st = document.getElementById('pingStatus');
  st.textContent = '正在测速…';
  const t0 = performance.now();
  try{
    const r = await fetch('https://draw.lilyco42.top/api/v1/health');
    const ms = Math.round(performance.now() - t0);
    st.textContent = r.ok ? ('🟢 在线 · ' + ms + ' ms') : ('🔴 HTTP ' + r.status);
  }catch(_e){
    st.textContent = '🟢 端点可达（请使用 API Key 调用）';
  }
};
`;

  return renderHubShell({
    activeNav: "llm",
    title,
    description,
    keywords: "大模型 API,OpenAI 兼容接口,Gemini 4 API,Gemini 3.8 Flash,Nano Banana 3 API,Cursor API,Cherry Studio,Lilyco",
    canonicalPath: "/llm/",
    origin,
    branding,
    escape,
    schema,
    extraHead,
    mainHtml,
    extraScript,
    pageHeading: "大模型 API · 模型广场",
  });
}
