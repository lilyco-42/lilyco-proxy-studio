// 1:1 2x.nz/tools/ Full 16-in-1 Free Browser Utility Toolkit (/tools/)
// Wrapped in the unified 2x.nz-inspired hub shell. Zero proxy mentions, 100% local processing.

import { renderHubShell } from "./hub-shell.mjs";
import { CURSOR_STUDIO_CONFIG, getCursorCodecInlineJs } from "./cursor-codec.mjs";
import { getCursorThemesInlineJs } from "./cursor-themes.mjs";
import { getCursorStudioCss, getCursorStudioHtml, getCursorStudioHeroJs } from "./cursor-studio-view.mjs";

const DESKTOP_REL = CURSOR_STUDIO_CONFIG.desktop;

const TOOL_CARDS = [
  { id: "cursor", cat: "image", ic: "🐾", name: "宠物/OC 鼠标主题商店 & 制作器", desc: "内置 10 套原创动态皮肤商店（含 Google AI 96px 超清萌宠），支持自定义传图、双端导出，并附 Windows MSI / Linux AppImage 一键切换桌面端与教程。" },
  { id: "cover", cat: "image", ic: "🎨", name: "封面生成器", desc: "自由组合文字、角标与配色/底图，实时导出 3:4 小红书、16:9 B站与 1:1 封面。" },
  { id: "bili", cat: "rankvideo", ic: "📺", name: "B站封面提取", desc: "输入 B 站视频链接或 BV 号，一键获取超高清未裁剪原图封面与四维数据。" },
  { id: "tier", cat: "rankvideo", ic: "🏆", name: "从夯到拉", desc: "上传图片或文字卡拖入不同梯队，按自己的标准排出一张可保存的高清分级长图。" },
  { id: "crop", cat: "image", ic: "✂️", name: "在线图片裁切", desc: "锁定 1:1 / 3:4 / 16:9 / 自由比例裁剪，支持旋转、翻转与圆形头像导出。" },
  { id: "compress", cat: "image", ic: "🗜️", name: "在线图片压缩", desc: "本地批量压缩图片体积，支持画质调节与最大边长控制，不上传服务器。" },
  { id: "watermark", cat: "image", ic: "💧", name: "图片加水印", desc: "一键添加平铺防盗斜角水印或角落版权文字水印，自定义透明度与字号。" },
  { id: "grid", cat: "image", ic: "🧩", name: "九宫格切图", desc: "无损将图片切成 3×3 九宫格、2×2 四宫格、3×2 六宫格或 3×1 三联图。" },
  { id: "convert", cat: "image", ic: "🔄", name: "图片格式转换", desc: "纯本地批量互转 PNG、JPEG、WebP 与 BMP 图片格式。" },
  { id: "wordcount", cat: "text", ic: "📝", name: "在线字数统计", desc: "实时统计中文字数、英文单词、标点、段落、UTF-8 字节与阅读时长，支持排版清理。" },
  { id: "qrcode", cat: "eff", ic: "📱", name: "二维码生成器", desc: "纯前端生成网址、文本或 Wi-Fi 二维码，支持自定义配色与 PNG / SVG 导出。" },
  { id: "color", cat: "eff", ic: "🎯", name: "取色器与颜色转换", desc: "HEX、RGB、HSL、CMYK 实时双向互转，支持上传图片吸管取色与色板复制。" },
  { id: "json", cat: "dev", ic: "{ }", name: "JSON 格式化与校验", desc: "JSON 美化缩进、单行压缩、递归键名排序、转义反转义与语法错误定位。" },
  { id: "password", cat: "eff", ic: "🔐", name: "随机密码与 UUID", desc: "基于浏览器密码学随机数批量生成高强度密码、易读短语与标准 UUID v4。" },
  { id: "timestamp", cat: "dev", ic: "⏱️", name: "时间戳转换", desc: "实时显示秒/毫秒 Unix 时间戳，支持时间戳与北京时间 / UTC / ISO8601 互转。" },
  { id: "videoframe", cat: "text", ic: "🎬", name: "本地视频抽帧/拼图", desc: "加载本地 MP4/WebM 视频，精准截取当前高清帧或一键生成 3×3 九宫格预览拼图。" },
];

export function buildToolsHtml({ origin, branding, escape }) {
  const title = "实用工具箱（16合1）· 宠物鼠标指针(.cur/.ani)、封面生成器、B站封面提取、从夯到拉、九宫格、JSON | Lilyco";
  const description =
    "免费免登录、纯本地浏览器运行的 16 合 1 实用工具箱：宠物/OC 鼠标指针皮肤制作(.cur/.ani + Windows Install.inf 打包)、封面生成器、B站高清封面提取、从夯到拉排行榜、图片裁切/压缩/加水印/九宫格/格式转换、字数统计、二维码、取色器、JSON 格式化、随机密码与时间戳。";
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Lilyco 16合1 免费实用工具箱",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web",
    url: `${origin}/tools/`,
    description,
    offers: { "@type": "Offer", price: "0", priceCurrency: "CNY" },
  };

  const extraHead = `<style>
.t-hero{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
.t-hero h1{margin:0;font-size:26px;font-weight:900}
.t-search{padding:9px 14px;border-radius:12px;border:1px solid var(--bd);background:var(--surface);min-width:0;width:100%;max-width:300px;font-size:13.5px}
.cat-row{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}
.cat-pill{padding:7px 14px;border-radius:999px;border:1px solid var(--bd);background:var(--surface);font-size:12.5px;font-weight:700;color:var(--sub);cursor:pointer;transition:.14s}
.cat-pill.active{background:var(--fg);color:var(--bg);border-color:transparent}
.t-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.t-card{padding:16px;border-radius:16px;border:1px solid var(--bd);background:var(--surface);box-shadow:var(--shadow);cursor:pointer;text-align:left;display:flex;flex-direction:column;gap:6px;transition:.14s}
.t-card:hover{border-color:var(--acc);transform:translateY(-2px)}
.t-card-top{display:flex;align-items:center;gap:10px}
.t-ic{width:36px;height:36px;border-radius:11px;background:var(--muted);display:inline-flex;align-items:center;justify-content:center;font-size:18px;font-weight:800;flex-shrink:0}
.t-card strong{font-size:14.5px;font-weight:800}
.t-card p{margin:0;font-size:12px;color:var(--sub);line-height:1.5}
.wb-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;position:relative}
.wb-switch-toggle{display:none}
.wb-quick-pills{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.panel{display:none;background:var(--surface);border:1px solid var(--bd);border-radius:20px;padding:20px;box-shadow:var(--shadow);min-width:0;max-width:100%;overflow-x:clip}
.panel.active{display:block}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px;min-width:0;max-width:100%}
input[type="text"],input[type="number"],select,textarea{background:var(--muted);color:var(--fg);border:1px solid var(--bd);border-radius:11px;padding:8px 12px;font-size:13px;max-width:100%;min-width:0}
input[type="text"]:focus,select:focus,textarea:focus{outline:2px solid var(--acc);border-color:transparent}
.sub{margin:0 0 12px;color:var(--sub);font-size:13px}
.two-col{display:grid;grid-template-columns:1fr;gap:16px}
@media(min-width:780px){.two-col{grid-template-columns:340px 1fr}}
.field{display:flex;flex-direction:column;gap:4px;margin-bottom:10px;font-size:12px;color:var(--sub)}
.canvas-box{display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--muted);border-radius:16px;padding:14px;border:1px solid var(--bd);min-height:240px}
.canvas-box canvas,.canvas-box img{max-width:100%;max-height:480px;border-radius:10px}
/* Tier List */
.tier-board{display:flex;flex-direction:column;gap:8px;margin:12px 0}
.tier-row{display:flex;min-height:78px;border-radius:13px;overflow:hidden;border:1px solid var(--bd);background:var(--muted)}
.tier-label{width:92px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;color:#fff;padding:6px;cursor:text}
.tier-drop{flex:1;display:flex;flex-wrap:wrap;gap:8px;padding:8px;align-items:flex-start}
.tier-drop.over{outline:2px dashed var(--acc);outline-offset:-3px}
.t-item{position:relative;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;min-width:66px;max-width:128px;min-height:58px;padding:6px 10px;border-radius:10px;background:var(--surface);border:1px solid var(--bd);font-size:12px;font-weight:600;cursor:grab;user-select:none;text-align:center}
.t-item.selected{outline:2px solid var(--acc)}
.t-item img{width:60px;height:60px;object-fit:cover;border-radius:8px}
.t-item .del{position:absolute;top:-6px;right:-6px;width:18px;height:18px;border-radius:50%;border:none;background:#ef4444;color:#fff;font-size:11px;cursor:pointer;display:none}
.t-item:hover .del{display:block}
.pool-box{padding:12px;border-radius:13px;border:1px dashed var(--bd);background:var(--muted);min-height:80px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:10px 0}
.stat{padding:10px 12px;border-radius:12px;background:var(--muted);font-size:12px;color:var(--sub)}
.stat b{display:block;font-size:18px;color:var(--fg)}
.out-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-top:12px}
.out-card{padding:10px;border-radius:12px;background:var(--muted);border:1px solid var(--bd);display:flex;flex-direction:column;gap:6px;font-size:12px}
.out-card img{width:100%;height:120px;object-fit:contain;border-radius:8px;background:var(--surface)}
@media(max-width:767px){
  .panel{padding:12px;border-radius:16px}
  .panel h2{font-size:18px;line-height:1.3}
  .wb-bar{flex-wrap:nowrap;margin-bottom:10px;gap:6px}
  .wb-bar .btn{padding:6px 10px;font-size:12.5px;white-space:nowrap}
  .wb-switch-toggle{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
  .wb-quick-pills{display:none;position:absolute;left:0;right:0;top:calc(100% + 6px);background:var(--surface);border:1px solid var(--bd);border-radius:14px;padding:10px;box-shadow:0 12px 32px rgba(0,0,0,.16);z-index:25;gap:6px}
  .wb-bar.open .wb-quick-pills{display:flex}
  .wb-quick-pills .pill-btn{flex:1 1 calc(50% - 3px);font-size:12.5px}
}
${getCursorStudioCss()}
</style>`;

  const mainHtml = `
<div id="toolsDirectory">
  <div class="t-hero">
    <div>
      <h1>🧰 实用工具（16合1）</h1>
      <p class="sub" style="margin:4px 0 0">全部免费免登录、纯本地浏览器完成，零弹窗广告。</p>
    </div>
    <input id="toolSearch" class="t-search" type="text" placeholder="搜索 16 款工具（如 鼠标指针 / 九宫格 / JSON / 水印）">
  </div>
  <div class="cat-row" id="catRow">
    <button class="cat-pill active" data-cat="all" type="button">全部 (16)</button>
    <button class="cat-pill" data-cat="image" type="button">图片工具 (7)</button>
    <button class="cat-pill" data-cat="rankvideo" type="button">排名与 B 站 (2)</button>
    <button class="cat-pill" data-cat="eff" type="button">效率工具 (3)</button>
    <button class="cat-pill" data-cat="dev" type="button">开发工具 (2)</button>
    <button class="cat-pill" data-cat="text" type="button">文字与视频 (2)</button>
  </div>
  <div class="t-grid" id="toolGrid">
    ${TOOL_CARDS.map(
      (c) => `<button class="t-card" type="button" data-open-tool="${c.id}" data-cat="${c.cat}" data-kw="${escape(c.name + " " + c.desc)}">
        <div class="t-card-top"><span class="t-ic">${c.ic}</span><strong>${escape(c.name)}</strong></div>
        <p>${escape(c.desc)}</p>
      </button>`,
    ).join("")}
  </div>
</div>

<div id="toolWorkbench" style="display:none">
  <div class="wb-bar" id="wbBar">
    <button class="btn" id="backToGridBtn" type="button">← 返回全部 16 款工具</button>
    <button class="btn wb-switch-toggle" id="wbSwitchToggleBtn" type="button" aria-expanded="false">切换工具 ▾</button>
    <div class="wb-quick-pills" id="wbQuickPills">
      <button class="pill-btn" data-open-tool="cursor" type="button">🐾 鼠标指针</button>
      <button class="pill-btn" data-open-tool="tier" type="button">🏆 从夯到拉</button>
      <button class="pill-btn" data-open-tool="bili" type="button">📺 B站封面</button>
      <button class="pill-btn" data-open-tool="cover" type="button">🎨 封面生成</button>
      <button class="pill-btn" data-open-tool="grid" type="button">🧩 九宫格</button>
      <button class="pill-btn" data-open-tool="qrcode" type="button">📱 二维码</button>
      <button class="pill-btn" data-open-tool="json" type="button">{ } JSON</button>
    </div>
  </div>

  <!-- 1. 从夯到拉 -->
  <section id="panel-tier" class="panel">
    <h2 style="margin:0 0 6px">🏆 「从夯到拉」排行榜生成器</h2>
    <p class="sub">拖拽或手机点选卡片放入梯队，梯队名可直接点击编辑，一键导出高清 PNG 长图。</p>
    <div class="row">
      <input id="tierTitle" type="text" value="2026 热门榜单 · 从夯到拉" style="flex:1;min-width:200px">
      <button class="btn" id="presetAi" type="button">预设：AI 模型</button>
      <button class="btn" id="presetAnime" type="button">预设：二次元番剧</button>
      <button class="btn" id="presetHok" type="button">预设：王者荣耀</button>
      <button class="btn" id="presetTea" type="button">预设：热门奶茶</button>
      <button class="btn btn-acc" id="exportTierBtn" type="button">⬇️ 导出高清 PNG</button>
    </div>
    <div class="row">
      <input id="newItemText" type="text" placeholder="输入文字卡（逗号分隔可批量添加）" style="flex:1;min-width:200px">
      <button class="btn" id="addTextBtn" type="button">+ 添加文字卡</button>
      <label class="btn" style="cursor:pointer">📷 批量传图<input id="tierImgInput" type="file" accept="image/*" multiple hidden></label>
      <button class="btn" id="resetTierBtn" type="button">重置</button>
    </div>
    <div id="tierBoard" class="tier-board"></div>
    <div class="sub" style="margin:6px 0">待评级候选池：</div>
    <div id="tierPool" class="pool-box"></div>
  </section>

  <!-- 2. B站封面提取 -->
  <section id="panel-bili" class="panel">
    <h2 style="margin:0 0 6px">📺 B 站高清视频封面 & 数据提取</h2>
    <p class="sub">输入任意 B 站视频链接或 BV 号，提取无水印高清原图与播放/点赞/投币/收藏。</p>
    <div class="row">
      <input id="biliInput" type="text" placeholder="粘贴 B 站链接或 BV 号，如 BV1ak2czxEga" style="flex:1;min-width:220px">
      <button class="btn btn-acc" id="biliFetchBtn" type="button">提取封面</button>
      <button class="btn" id="biliDemoBtn" type="button">试试示例</button>
    </div>
    <div id="biliStatus" class="sub"></div>
    <div id="biliResult" class="two-col" style="display:none">
      <div>
        <img id="biliImg" style="width:100%;border-radius:14px;border:1px solid var(--bd)" alt="B站封面">
        <div class="row" style="margin-top:10px">
          <a id="biliDownloadBtn" class="btn btn-acc" download="bili-cover.jpg">⬇️ 下载高清原图</a>
          <button id="biliToCoverBtn" class="btn" type="button">🎨 送去封面生成器</button>
        </div>
      </div>
      <div>
        <h3 id="biliTitle" style="margin:0 0 6px"></h3>
        <div id="biliOwner" class="sub"></div>
        <div class="stat-grid">
          <div class="stat">播放量<b id="biliView">-</b></div>
          <div class="stat">点赞数<b id="biliLike">-</b></div>
          <div class="stat">投币数<b id="biliCoin">-</b></div>
          <div class="stat">收藏数<b id="biliFav">-</b></div>
        </div>
        <p id="biliDesc" class="sub" style="white-space:pre-wrap;max-height:150px;overflow:auto"></p>
      </div>
    </div>
  </section>

  <!-- 3. 封面生成器 -->
  <section id="panel-cover" class="panel">
    <h2 style="margin:0 0 6px">🎨 爆款封面卡片生成器（3:4 小红书 / 16:9 B 站 / 1:1）</h2>
    <div class="two-col">
      <div>
        <label class="field">比例<select id="covRatio"><option value="3:4">3:4 小红书 (1080×1440)</option><option value="16:9">16:9 B站 (1280×720)</option><option value="1:1">1:1 方图 (1080×1080)</option></select></label>
        <label class="field">配色风格<select id="covTheme"><option value="alert">黄黑高点击</option><option value="tech">科技极光蓝</option><option value="sunset">落日橘红</option><option value="neon">赛博紫粉</option><option value="editorial">杂志米白</option><option value="forest">高级松林绿</option></select></label>
        <label class="field">顶部角标<input id="covBadge" type="text" value="免费免登录 · 建议收藏"></label>
        <label class="field">主标题（可换行）<textarea id="covTitle" rows="3">免费 15合1 实用工具箱
每天白领 60–120 体验点</textarea></label>
        <label class="field">副标题<input id="covSub" type="text" value="从夯到拉 · B站封面 · 九宫格 · AI 交互小说"></label>
        <label class="field">底部署名<input id="covFooter" type="text" value="lilyco42.top/tools"></label>
        <div class="row">
          <label class="btn" style="cursor:pointer">🖼️ 上传底图<input id="covBgInput" type="file" accept="image/*" hidden></label>
          <button class="btn" id="covClearBg" type="button">清除底图</button>
          <button class="btn btn-acc" id="covDownloadBtn" type="button">⬇️ 导出 PNG</button>
        </div>
      </div>
      <div class="canvas-box"><canvas id="covCanvas" width="1080" height="1440"></canvas></div>
    </div>
  </section>

  <!-- 4. 在线图片裁切 -->
  <section id="panel-crop" class="panel">
    <h2 style="margin:0 0 6px">✂️ 在线图片裁切（支持圆形头像 / 旋转 / 翻转）</h2>
    <div class="two-col">
      <div>
        <div class="row"><label class="btn btn-acc" style="cursor:pointer">📂 选择图片<input id="cropInput" type="file" accept="image/*" hidden></label></div>
        <label class="field">裁切比例<select id="cropRatio"><option value="1:1">1:1 头像/方图</option><option value="3:4">3:4 竖版</option><option value="16:9">16:9 横版</option><option value="4:3">4:3 插画</option></select></label>
        <label class="field">缩放：<span id="cropZoomVal">100%</span><input id="cropZoom" type="range" min="100" max="260" value="100"></label>
        <label class="field">水平偏移<input id="cropOffX" type="range" min="-100" max="100" value="0"></label>
        <label class="field">垂直偏移<input id="cropOffY" type="range" min="-100" max="100" value="0"></label>
        <label style="display:flex;align-items:center;gap:6px;font-size:13px;margin-bottom:10px"><input id="cropCircle" type="checkbox"> 导出透明圆形头像</label>
        <div class="row">
          <button class="btn" id="cropRotBtn" type="button">↻ 旋转 90°</button>
          <button class="btn" id="cropFlipBtn" type="button">⇄ 水平翻转</button>
          <button class="btn btn-acc" id="cropDlBtn" type="button">⬇️ 导出 PNG</button>
        </div>
      </div>
      <div class="canvas-box"><canvas id="cropCanvas" width="800" height="800"></canvas></div>
    </div>
  </section>

  <!-- 5. 在线图片压缩 -->
  <section id="panel-compress" class="panel">
    <h2 style="margin:0 0 6px">🗜️ 在线图片压缩（纯本地批量）</h2>
    <div class="row">
      <label class="btn btn-acc" style="cursor:pointer">📂 选择多张图片<input id="compInput" type="file" accept="image/*" multiple hidden></label>
      <select id="compFmt"><option value="image/webp">WebP（最小）</option><option value="image/jpeg">JPG（通用）</option><option value="image/png">PNG（无损）</option></select>
      <label style="font-size:13px">质量：<span id="compQVal">82%</span><input id="compQ" type="range" min="25" max="100" value="82"></label>
      <label style="font-size:13px">最大边(px)：<input id="compMaxW" type="number" value="1920" style="width:88px"></label>
    </div>
    <div id="compList" class="out-grid"></div>
  </section>

  <!-- 6. 图片加水印 -->
  <section id="panel-watermark" class="panel">
    <h2 style="margin:0 0 6px">💧 图片加水印（平铺防盗 / 角落版权）</h2>
    <div class="two-col">
      <div>
        <div class="row"><label class="btn btn-acc" style="cursor:pointer">📂 选择图片<input id="wmInput" type="file" accept="image/*" hidden></label></div>
        <label class="field">水印文字<input id="wmText" type="text" value="© Lilyco 仅供预览"></label>
        <label class="field">模式<select id="wmMode"><option value="tile">全图平铺防盗水印</option><option value="corner">右下角版权水印</option></select></label>
        <label class="field">透明度：<span id="wmOpVal">28%</span><input id="wmOp" type="range" min="8" max="90" value="28"></label>
        <label class="field">字号(px)：<span id="wmSizeVal">32</span><input id="wmSize" type="range" min="16" max="96" value="32"></label>
        <label class="field">颜色<input id="wmColor" type="color" value="#ffffff" style="height:36px;width:64px"></label>
        <button class="btn btn-acc" id="wmDlBtn" type="button">⬇️ 导出水印 PNG</button>
      </div>
      <div class="canvas-box"><canvas id="wmCanvas" width="800" height="500"></canvas></div>
    </div>
  </section>

  <!-- 7. 九宫格切图 -->
  <section id="panel-grid" class="panel">
    <h2 style="margin:0 0 6px">🧩 九宫格切图（3×3 / 2×2 / 3×2 / 3×1 三联图）</h2>
    <div class="row">
      <label class="btn btn-acc" style="cursor:pointer">📂 选择图片<input id="gridInput" type="file" accept="image/*" hidden></label>
      <select id="gridMode">
        <option value="3x3">3×3 九宫格（朋友圈/小红书）</option>
        <option value="2x2">2×2 四宫格</option>
        <option value="3x2">3×2 六宫格</option>
        <option value="3x1">3×1 横版三联图</option>
      </select>
      <button class="btn" id="gridDlAllBtn" type="button">⬇️ 逐张全部下载</button>
    </div>
    <div id="gridOut" class="out-grid"></div>
  </section>

  <!-- 8. 图片格式转换 -->
  <section id="panel-convert" class="panel">
    <h2 style="margin:0 0 6px">🔄 图片格式转换（PNG / JPEG / WebP / BMP）</h2>
    <div class="row">
      <label class="btn btn-acc" style="cursor:pointer">📂 批量选图<input id="convInput" type="file" accept="image/*" multiple hidden></label>
      <select id="convFmt"><option value="image/png">转为 PNG</option><option value="image/webp">转为 WebP</option><option value="image/jpeg">转为 JPG</option></select>
    </div>
    <div id="convList" class="out-grid"></div>
  </section>

  <!-- 9. 在线字数统计 -->
  <section id="panel-wordcount" class="panel">
    <h2 style="margin:0 0 6px">📝 在线字数统计 & 排版一键清理</h2>
    <div class="stat-grid">
      <div class="stat">总字符<b id="wcTotal">0</b></div>
      <div class="stat">中文字数<b id="wcZh">0</b></div>
      <div class="stat">英文单词<b id="wcEn">0</b></div>
      <div class="stat">段落数<b id="wcPara">0</b></div>
      <div class="stat">UTF-8 字节<b id="wcBytes">0</b></div>
      <div class="stat">预计阅读<b id="wcRead">0 秒</b></div>
    </div>
    <textarea id="wcInput" rows="8" style="width:100%" placeholder="粘贴文章、笔记或小说正文，实时统计字数并支持一键清理空行与中英文混排空格…"></textarea>
    <div class="row" style="margin-top:10px">
      <button class="btn" id="wcCleanBlank" type="button">清理多余空行</button>
      <button class="btn" id="wcSpaceBtn" type="button">中英文自动加空格</button>
      <button class="btn" id="wcCopyBtn" type="button">📋 复制正文</button>
      <button class="btn" id="wcClearBtn" type="button">清空</button>
    </div>
  </section>

  <!-- 10. 二维码生成 -->
  <section id="panel-qrcode" class="panel">
    <h2 style="margin:0 0 6px">📱 二维码生成器（纯前端零上传 · 支持 PNG / SVG）</h2>
    <div class="two-col">
      <div>
        <label class="field">内容（网址 / 文本 / 微信号）<textarea id="qrText" rows="3">https://lilyco42.top/hub/</textarea></label>
        <div class="row">
          <label class="field" style="flex:1">前景色<input id="qrFg" type="color" value="#111827" style="height:36px;width:100%"></label>
          <label class="field" style="flex:1">背景色<input id="qrBg" type="color" value="#ffffff" style="height:36px;width:100%"></label>
        </div>
        <div class="row">
          <button class="btn btn-acc" id="qrDlPng" type="button">⬇️ 下载高清 PNG</button>
          <button class="btn" id="qrDlSvg" type="button">⬇️ 下载矢量 SVG</button>
        </div>
      </div>
      <div class="canvas-box"><canvas id="qrCanvas" width="320" height="320"></canvas></div>
    </div>
  </section>

  <!-- 11. 取色器与颜色转换 -->
  <section id="panel-color" class="panel">
    <h2 style="margin:0 0 6px">🎯 取色器与颜色转换（HEX / RGB / HSL / CMYK + 图片吸管）</h2>
    <div class="two-col">
      <div>
        <div class="row">
          <input id="colPick" type="color" value="#ea580c" style="width:64px;height:46px;border-radius:10px">
          <input id="colHex" type="text" value="#EA580C" style="width:120px;font-family:monospace;font-weight:700">
          <label class="btn" style="cursor:pointer">🖼️ 从图片吸管取色<input id="colImgIn" type="file" accept="image/*" hidden></label>
        </div>
        <div class="stat-grid" style="grid-template-columns:1fr">
          <div class="stat">RGB<b id="colRgb" style="font-size:14px;cursor:pointer">rgb(234, 88, 12)</b></div>
          <div class="stat">HSL<b id="colHsl" style="font-size:14px;cursor:pointer">hsl(21, 90%, 48%)</b></div>
          <div class="stat">CMYK<b id="colCmyk" style="font-size:14px;cursor:pointer">cmyk(0%, 62%, 95%, 8%)</b></div>
        </div>
      </div>
      <div class="canvas-box"><canvas id="colCanvas" width="460" height="280" style="cursor:crosshair"></canvas></div>
    </div>
  </section>

  <!-- 12. JSON 格式化 -->
  <section id="panel-json" class="panel">
    <h2 style="margin:0 0 6px">{ } JSON 格式化、校验与键名排序</h2>
    <div class="row">
      <button class="btn btn-acc" id="jsonFmtBtn" type="button">✨ 美化缩进</button>
      <button class="btn" id="jsonMinBtn" type="button">压缩单行</button>
      <button class="btn" id="jsonSortBtn" type="button">按 Key 排序</button>
      <button class="btn" id="jsonEscBtn" type="button">转义字符串</button>
      <button class="btn" id="jsonCopyBtn" type="button">📋 复制结果</button>
    </div>
    <div id="jsonMsg" class="sub"></div>
    <textarea id="jsonIn" rows="12" style="width:100%;font-family:ui-monospace,monospace">{"site":"Lilyco","tools":15,"daily_bonus":"60-120","features":["AI交互小说","AI绘图","从夯到拉"]}</textarea>
  </section>

  <!-- 13. 随机密码与 UUID -->
  <section id="panel-password" class="panel">
    <h2 style="margin:0 0 6px">🔐 密码学安全随机密码 & UUID v4 批量生成</h2>
    <div class="row">
      <label style="font-size:13px">长度：<input id="pwLen" type="number" value="20" min="8" max="64" style="width:72px"></label>
      <label style="font-size:13px">数量：<input id="pwCnt" type="number" value="6" min="1" max="20" style="width:72px"></label>
      <label style="font-size:13px"><input id="pwSym" type="checkbox" checked> 含特殊符号</label>
      <button class="btn btn-acc" id="pwGenBtn" type="button">生成密码</button>
      <button class="btn" id="uuidGenBtn" type="button">批量生成 UUID v4</button>
    </div>
    <textarea id="pwOut" rows="8" readonly style="width:100%;font-family:ui-monospace,monospace"></textarea>
  </section>

  <!-- 14. 时间戳转换 -->
  <section id="panel-timestamp" class="panel">
    <h2 style="margin:0 0 6px">⏱️ Unix 时间戳转换（北京时间 UTC+8 / ISO8601）</h2>
    <div class="stat-grid">
      <div class="stat">当前 Unix 秒<b id="tsNowSec" style="font-family:monospace">-</b></div>
      <div class="stat">当前 Unix 毫秒<b id="tsNowMs" style="font-family:monospace">-</b></div>
      <div class="stat">北京时间<b id="tsNowBj" style="font-size:14px">-</b></div>
    </div>
    <div class="row" style="margin-top:12px">
      <input id="tsIn" type="text" placeholder="输入 Unix 秒或毫秒，如 1798537200" style="flex:1;min-width:220px;font-family:monospace">
      <button class="btn btn-acc" id="tsToDateBtn" type="button">时间戳 → 日期</button>
    </div>
    <div class="row">
      <input id="dateIn" type="text" placeholder="输入日期，如 2026-12-29 18:00:00" style="flex:1;min-width:220px;font-family:monospace">
      <button class="btn" id="dateToTsBtn" type="button">日期 → 时间戳</button>
    </div>
    <div id="tsResult" class="card" style="margin-top:8px;font-family:monospace;font-size:13px">转换结果将显示在这里</div>
  </section>

  <!-- 15. 本地视频抽帧/拼图 -->
  <section id="panel-videoframe" class="panel">
    <h2 style="margin:0 0 6px">🎬 本地视频高清抽帧 & 3×3 故事板拼图</h2>
    <p class="sub">选择本地 MP4 / WebM 视频（绝不上传），随时截取当前帧原图或一键拼出 3×3 预览长图。</p>
    <div class="row">
      <label class="btn btn-acc" style="cursor:pointer">📂 选择本地视频<input id="vfInput" type="file" accept="video/*" hidden></label>
      <button class="btn" id="vfSnapBtn" type="button">📸 截取当前帧 PNG</button>
      <button class="btn" id="vfSheetBtn" type="button">🧩 生成 3×3 拼图长图</button>
    </div>
    <video id="vfVideo" controls style="width:100%;max-height:360px;border-radius:14px;background:#000;display:none"></video>
    <div id="vfOut" class="out-grid"></div>
  </section>

${getCursorStudioHtml({ desktopRel: DESKTOP_REL, escape })}
</div>
`;

  // Use String.raw so regexes and newlines inside JS stay 100% literal!
  const extraScript = getCursorCodecInlineJs() + "\n" + getCursorThemesInlineJs() + "\n" + getCursorStudioHeroJs() + "\n" + String.raw`
// === Directory & Workbench routing ===
const dirEl = document.getElementById('toolsDirectory');
const wbEl = document.getElementById('toolWorkbench');
const allPanels = document.querySelectorAll('.panel');
let currentCat = 'all';

const wbBarEl = document.getElementById('wbBar');
const wbSwitchBtn = document.getElementById('wbSwitchToggleBtn');
function closeWbSwitch(){
  if(wbBarEl) wbBarEl.classList.remove('open');
  if(wbSwitchBtn) wbSwitchBtn.setAttribute('aria-expanded', 'false');
}
if(wbSwitchBtn){
  wbSwitchBtn.addEventListener('click', (e)=>{
    e.stopPropagation();
    const next = !wbBarEl.classList.contains('open');
    wbBarEl.classList.toggle('open', next);
    wbSwitchBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
  });
  document.addEventListener('click', (e)=>{
    if(wbBarEl && wbBarEl.classList.contains('open') && !wbBarEl.contains(e.target)) closeWbSwitch();
  });
}

function openTool(id){
  const target = document.getElementById('panel-' + id);
  if(!target) return;
  closeWbSwitch();
  dirEl.style.display = 'none';
  wbEl.style.display = 'block';
  if(wbBarEl) wbBarEl.classList.toggle('wb-cursor-focus', id === 'cursor');
  allPanels.forEach(p=>p.classList.toggle('active', p === target));
  if(id === 'cover') drawCover();
  if(id === 'qrcode') renderQr();
  if(id === 'color') syncColorFromHex(document.getElementById('colHex').value);
  if(id === 'cursor') initCursorTool();
  const qs = new URLSearchParams(location.search);
  const view = id === 'cursor' ? qs.get('view') : null;
  history.replaceState(null, '', '/tools/?tool=' + encodeURIComponent(id) + (view ? ('&view=' + encodeURIComponent(view)) : ''));
  window.scrollTo(0, 0);
}
function showDir(){
  if(wbBarEl) wbBarEl.classList.remove('wb-cursor-focus');
  wbEl.style.display = 'none';
  dirEl.style.display = 'block';
  history.replaceState(null, '', '/tools/');
}
document.querySelectorAll('[data-open-tool]').forEach(el=>{
  el.addEventListener('click', ()=>openTool(el.dataset.openTool));
});
document.getElementById('backToGridBtn').onclick = showDir;

function filterCards(){
  const q = document.getElementById('toolSearch').value.trim().toLowerCase();
  document.querySelectorAll('#toolGrid .t-card').forEach(card=>{
    const matchCat = currentCat === 'all' || card.dataset.cat === currentCat;
    const matchQ = !q || (card.dataset.kw || '').toLowerCase().includes(q);
    card.style.display = (matchCat && matchQ) ? '' : 'none';
  });
}
document.querySelectorAll('#catRow .cat-pill').forEach(btn=>{
  btn.onclick = ()=>{
    document.querySelectorAll('#catRow .cat-pill').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    currentCat = btn.dataset.cat;
    filterCards();
  };
});
document.getElementById('toolSearch').oninput = filterCards;

// === 1. 从夯到拉 ===
const DEFAULT_TIERS = [
  { id:'t0', name:'夯', color:'#ef4444' },
  { id:'t1', name:'顶级', color:'#f97316' },
  { id:'t2', name:'人上人', color:'#eab308' },
  { id:'t3', name:'NPC', color:'#22c55e' },
  { id:'t4', name:'拉完了', color:'#64748b' },
];
let tiers = DEFAULT_TIERS.map(t=>({...t})), tItems = [], selectedId = null, dragId = null;
const mkId = ()=>'i'+Math.random().toString(36).slice(2,9);
function loadPreset(title, list){
  document.getElementById('tierTitle').value = title;
  tItems = list.map((txt, idx)=>({ id: mkId(), text: txt, img: null, tier: idx < 5 ? 't'+idx : 'pool' }));
  renderTier();
}
function renderTier(){
  const board = document.getElementById('tierBoard'), pool = document.getElementById('tierPool');
  board.innerHTML = ''; pool.innerHTML = '';
  const mkCard = (it)=>{
    const el = document.createElement('div');
    el.className = 't-item' + (selectedId === it.id ? ' selected' : '');
    el.draggable = true;
    if(it.img){
      const im = document.createElement('img'); im.src = it.img; el.appendChild(im);
      if(it.text){ const sp = document.createElement('span'); sp.textContent = it.text; el.appendChild(sp); }
    } else el.textContent = it.text;
    const del = document.createElement('button'); del.className = 'del'; del.textContent = '×';
    del.onclick = (e)=>{ e.stopPropagation(); tItems = tItems.filter(x=>x.id!==it.id); renderTier(); };
    el.appendChild(del);
    el.ondragstart = ()=>{ dragId = it.id; };
    el.onclick = (e)=>{ e.stopPropagation(); selectedId = selectedId === it.id ? null : it.id; renderTier(); };
    return el;
  };
  tiers.forEach(t=>{
    const row = document.createElement('div'); row.className = 'tier-row';
    const lbl = document.createElement('div'); lbl.className = 'tier-label'; lbl.style.background = t.color;
    lbl.contentEditable = 'true'; lbl.textContent = t.name;
    lbl.oninput = ()=>{ t.name = lbl.textContent.trim() || '梯队'; };
    const drop = document.createElement('div'); drop.className = 'tier-drop';
    drop.ondragover = e=>{ e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = ()=>drop.classList.remove('over');
    drop.ondrop = e=>{ e.preventDefault(); drop.classList.remove('over'); const it = tItems.find(x=>x.id===dragId); if(it){ it.tier = t.id; dragId = null; renderTier(); } };
    drop.onclick = ()=>{ if(selectedId){ const it = tItems.find(x=>x.id===selectedId); if(it){ it.tier = t.id; selectedId = null; renderTier(); } } };
    tItems.filter(x=>x.tier===t.id).forEach(it=>drop.appendChild(mkCard(it)));
    row.appendChild(lbl); row.appendChild(drop); board.appendChild(row);
  });
  pool.ondragover = e=>e.preventDefault();
  pool.ondrop = e=>{ e.preventDefault(); const it = tItems.find(x=>x.id===dragId); if(it){ it.tier = 'pool'; dragId = null; renderTier(); } };
  const pList = tItems.filter(x=>x.tier==='pool');
  if(!pList.length) pool.innerHTML = '<span class="sub" style="margin:0">候选池已空，可在上方继续添加</span>';
  else pList.forEach(it=>pool.appendChild(mkCard(it)));
}
document.getElementById('addTextBtn').onclick = ()=>{
  const inp = document.getElementById('newItemText');
  inp.value.split(/[,，\n]+/).map(s=>s.trim()).filter(Boolean).forEach(text=>tItems.push({ id: mkId(), text, img: null, tier: 'pool' }));
  inp.value = ''; renderTier();
};
document.getElementById('tierImgInput').onchange = async e=>{
  for(const f of Array.from(e.target.files || [])){
    const url = await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(f); });
    tItems.push({ id: mkId(), text: f.name.replace(/\.[^.]+$/, '').slice(0,12), img: url, tier: 'pool' });
  }
  e.target.value = ''; renderTier();
};
document.getElementById('resetTierBtn').onclick = ()=>{ tiers = DEFAULT_TIERS.map(t=>({...t})); tItems = []; renderTier(); };
document.getElementById('presetAi').onclick = ()=>loadPreset('2026 AI 大模型 · 从夯到拉', ['Gemini 4','Claude 4.6','Nano Banana 3','DeepSeek V4','GPT-5','Cursor','Kimi','豆包']);
document.getElementById('presetAnime').onclick = ()=>loadPreset('二次元神作 · 从夯到拉', ['葬送的芙莉莲','孤独摇滚','命运石之门','进击的巨人','败犬女主','咒术回战','电锯人']);
document.getElementById('presetHok').onclick = ()=>loadPreset('王者荣耀热门英雄 · 从夯到拉', ['少司缘','伽罗','姬小满','西施','云缨','百里守约','小乔','貂蝉','公孙离','大乔','瑶','孙悟空','李白','澜','镜']);
document.getElementById('presetTea').onclick = ()=>loadPreset('热门奶茶品牌 · 从夯到拉', ['霸王茶姬','喜茶','茶颜悦色','蜜雪冰城','一点点','古茗','茶百道']);
document.getElementById('exportTierBtn').onclick = async ()=>{
  const W = 1200, pad = 28, labelW = 148, cardW = 124, cardH = 112, gap = 12;
  const cols = Math.floor((W - pad*2 - labelW - 24) / (cardW + gap));
  const rowHeights = tiers.map(t=>Math.max(128, Math.ceil(Math.max(1, tItems.filter(x=>x.tier===t.id).length) / cols) * (cardH + gap) + 20));
  const H = 92 + rowHeights.reduce((a,b)=>a+b+10, 0) + 44 + pad;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a'; ctx.fillRect(0,0,W,H);
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 34px "PingFang SC",sans-serif';
  ctx.fillText(document.getElementById('tierTitle').value || '从夯到拉排行榜', pad, 56);
  ctx.fillStyle = '#94a3b8'; ctx.font = '15px "PingFang SC",sans-serif';
  ctx.fillText('由 lilyco42.top/tools 免费制作', W - 245, 52);
  let y = 92;
  for(let i=0;i<tiers.length;i++){
    const t = tiers[i], rh = rowHeights[i];
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(pad, y, W - pad*2, rh, 14); ctx.fill();
    ctx.fillStyle = t.color; ctx.beginPath(); ctx.roundRect(pad, y, labelW, rh, [14,0,0,14]); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 28px "PingFang SC",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t.name.slice(0,5), pad + labelW/2, y + rh/2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const rowItems = tItems.filter(x=>x.tier===t.id);
    for(let j=0;j<rowItems.length;j++){
      const it = rowItems[j], cx = pad + labelW + 14 + (j % cols)*(cardW + gap), cy = y + 12 + Math.floor(j / cols)*(cardH + gap);
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(cx, cy, cardW, cardH, 10); ctx.fill();
      if(it.img){
        const im = await new Promise(res=>{ const o=new Image(); o.onload=()=>res(o); o.onerror=()=>res(null); o.src=it.img; });
        if(im){ ctx.save(); ctx.beginPath(); ctx.roundRect(cx+6, cy+6, cardW-12, cardH-30, 8); ctx.clip(); ctx.drawImage(im, cx+6, cy+6, cardW-12, cardH-30); ctx.restore(); }
        ctx.fillStyle = '#e2e8f0'; ctx.font = '600 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText((it.text||'').slice(0,9), cx + cardW/2, cy + cardH - 20); ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText((it.text||'').slice(0,8), cx + cardW/2, cy + cardH/2); ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      }
    }
    y += rh + 10;
  }
  ctx.fillStyle = '#64748b'; ctx.font = '14px sans-serif';
  ctx.fillText('Lilyco 15合1 工具箱 · https://lilyco42.top/tools/', pad, H - 28);
  const a = document.createElement('a'); a.download = 'cong-hang-dao-la.png'; a.href = c.toDataURL('image/png'); a.click();
};
loadPreset('2026 AI 大模型 · 从夯到拉', ['Gemini 4','Claude 4.6','Nano Banana 3','DeepSeek V4','GPT-5','Cursor','Kimi','豆包']);

// === 2. B站封面提取 ===
let lastBiliImg = '', lastBiliTitle = '';
function fetchBiliJsonp(bvid){
  return new Promise((resolve, reject)=>{
    const cb = '__lyBili_' + Math.random().toString(36).slice(2,9);
    const s = document.createElement('script');
    const tm = setTimeout(()=>{ clean(); reject(new Error('timeout')); }, 7000);
    function clean(){ clearTimeout(tm); delete window[cb]; s.remove(); }
    window[cb] = (res)=>{
      clean();
      const d = res && res.data;
      if(res && res.code === 0 && d && d.pic){
        resolve({ ok:true, bvid: d.bvid||bvid, title: d.title||bvid, pic: String(d.pic).replace(/^http:\/\//i,'https://'), owner_name: (d.owner&&d.owner.name)||'', view: Number((d.stat&&d.stat.view)||0), like: Number((d.stat&&d.stat.like)||0), coin: Number((d.stat&&d.stat.coin)||0), favorite: Number((d.stat&&d.stat.favorite)||0), desc: String(d.desc||'').slice(0,600) });
      } else reject(new Error((res&&res.message)||'未找到该视频'));
    };
    s.onerror = ()=>{ clean(); reject(new Error('load failed')); };
    s.src = 'https://api.bilibili.com/x/web-interface/view?bvid=' + encodeURIComponent(bvid) + '&jsonp=jsonp&callback=' + cb;
    document.head.appendChild(s);
  });
}
async function fetchBili(raw){
  const st = document.getElementById('biliStatus'), box = document.getElementById('biliResult');
  const m = String(raw||'').match(/BV[0-9A-Za-z]{10}/);
  if(!m){ st.textContent = '请输入有效 BV 号或 B 站视频链接'; return; }
  st.textContent = '正在提取高清封面…'; box.style.display = 'none';
  try{
    let data;
    try{ data = await fetchBiliJsonp(m[0]); }
    catch(_e){ const r = await fetch('/api/v1/tools/bili-cover?bvid='+encodeURIComponent(m[0])); data = await r.json(); if(!r.ok||!data.ok) throw new Error(data.message||'提取失败'); }
    const pImg = '/api/v1/tools/bili-img?url=' + encodeURIComponent(data.pic);
    lastBiliImg = pImg; lastBiliTitle = data.title;
    document.getElementById('biliImg').src = pImg;
    const dl = document.getElementById('biliDownloadBtn'); dl.href = pImg; dl.download = m[0] + '-cover.jpg';
    document.getElementById('biliTitle').textContent = data.title;
    document.getElementById('biliOwner').textContent = 'UP主：' + data.owner_name + ' · ' + data.bvid;
    document.getElementById('biliView').textContent = data.view.toLocaleString('zh-CN');
    document.getElementById('biliLike').textContent = data.like.toLocaleString('zh-CN');
    document.getElementById('biliCoin').textContent = data.coin.toLocaleString('zh-CN');
    document.getElementById('biliFav').textContent = data.favorite.toLocaleString('zh-CN');
    document.getElementById('biliDesc').textContent = data.desc || '';
    st.textContent = '提取成功！'; box.style.display = 'grid';
  }catch(err){ st.textContent = '提取失败：' + (err.message || err); }
}
document.getElementById('biliFetchBtn').onclick = ()=>fetchBili(document.getElementById('biliInput').value);
document.getElementById('biliDemoBtn').onclick = ()=>{ document.getElementById('biliInput').value = 'BV1ak2czxEga'; fetchBili('BV1ak2czxEga'); };
document.getElementById('biliToCoverBtn').onclick = ()=>{
  if(!lastBiliImg) return;
  const im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = ()=>{ coverBgImg = im; document.getElementById('covTitle').value = lastBiliTitle.slice(0,26); document.getElementById('covRatio').value = '16:9'; openTool('cover'); };
  im.src = lastBiliImg;
};

// === 3. 封面生成器 ===
const COV_THEMES = {
  alert: { g:['#111111','#18181b','#27272a'], fg:'#facc15', sub:'#f4f4f5', badgeBg:'#ef4444', badgeFg:'#ffffff' },
  tech: { g:['#0f172a','#1e3a8a','#0284c7'], fg:'#ffffff', sub:'#cbd5e1', badgeBg:'#38bdf8', badgeFg:'#0f172a' },
  sunset: { g:['#450a0a','#c2410c','#f59e0b'], fg:'#ffffff', sub:'#ffedd5', badgeBg:'#fef08a', badgeFg:'#7c2d12' },
  neon: { g:['#1e1b4b','#581c87','#be185d'], fg:'#ffffff', sub:'#f5d0fe', badgeBg:'#22d3ee', badgeFg:'#0f172a' },
  editorial: { g:['#faf8f5','#f3efe6','#e7e1d3'], fg:'#1c1917', sub:'#57534e', badgeBg:'#1c1917', badgeFg:'#faf8f5' },
  forest: { g:['#052e16','#064e3b','#0f766e'], fg:'#ecfdf5', sub:'#a7f3d0', badgeBg:'#facc15', badgeFg:'#052e16' },
};
let coverBgImg = null;
function drawCover(){
  const ratio = document.getElementById('covRatio').value;
  const th = COV_THEMES[document.getElementById('covTheme').value] || COV_THEMES.alert;
  const cv = document.getElementById('covCanvas');
  const dims = ratio==='16:9' ? [1280,720] : ratio==='1:1' ? [1080,1080] : [1080,1440];
  cv.width = dims[0]; cv.height = dims[1];
  const [W,H] = dims, ctx = cv.getContext('2d');
  const grad = ctx.createLinearGradient(0,0,W,H);
  grad.addColorStop(0,th.g[0]); grad.addColorStop(0.55,th.g[1]); grad.addColorStop(1,th.g[2]);
  ctx.fillStyle = grad; ctx.fillRect(0,0,W,H);
  if(coverBgImg){
    const s = Math.max(W/coverBgImg.width, H/coverBgImg.height);
    ctx.drawImage(coverBgImg, (W-coverBgImg.width*s)/2, (H-coverBgImg.height*s)/2, coverBgImg.width*s, coverBgImg.height*s);
    ctx.fillStyle = 'rgba(0,0,0,0.48)'; ctx.fillRect(0,0,W,H);
  }
  const pad = Math.round(W*0.08);
  const badge = document.getElementById('covBadge').value.trim();
  if(badge){
    ctx.font = 'bold 34px "PingFang SC",sans-serif';
    const bw = ctx.measureText(badge).width + 48;
    ctx.fillStyle = th.badgeBg; ctx.beginPath(); ctx.roundRect(pad, pad, bw, 58, 999); ctx.fill();
    ctx.fillStyle = th.badgeFg; ctx.textBaseline = 'middle'; ctx.fillText(badge, pad + 24, pad + 29);
  }
  const lines = (document.getElementById('covTitle').value||'').split('\n').filter(Boolean);
  const fSize = ratio==='16:9' ? 84 : 94;
  ctx.fillStyle = coverBgImg ? '#fff' : th.fg;
  ctx.font = '900 ' + fSize + 'px "PingFang SC",sans-serif'; ctx.textBaseline = 'top';
  let ty = Math.round(H*0.29);
  lines.slice(0,4).forEach(line=>{ ctx.fillText(line, pad, ty, W-pad*2); ty += fSize*1.24; });
  const sub = document.getElementById('covSub').value.trim();
  if(sub){ ctx.fillStyle = coverBgImg ? '#e2e8f0' : th.sub; ctx.font = '600 38px "PingFang SC",sans-serif'; ctx.fillText(sub, pad, ty + 24, W-pad*2); }
  const foot = document.getElementById('covFooter').value.trim();
  if(foot){ ctx.fillStyle = coverBgImg ? 'rgba(255,255,255,0.85)' : th.sub; ctx.font = '600 30px "PingFang SC",sans-serif'; ctx.fillText(foot, pad, H - pad - 34); }
}
['covRatio','covTheme','covBadge','covTitle','covSub','covFooter'].forEach(id=>{
  document.getElementById(id).oninput = drawCover;
  document.getElementById(id).onchange = drawCover;
});
document.getElementById('covBgInput').onchange = e=>{
  const f = e.target.files?.[0]; if(!f) return;
  const r = new FileReader(); r.onload = ()=>{ const im = new Image(); im.onload=()=>{ coverBgImg = im; drawCover(); }; im.src = r.result; }; r.readAsDataURL(f);
};
document.getElementById('covClearBg').onclick = ()=>{ coverBgImg = null; drawCover(); };
document.getElementById('covDownloadBtn').onclick = ()=>{
  const a = document.createElement('a'); a.download = 'lilyco-cover.png'; a.href = document.getElementById('covCanvas').toDataURL('image/png'); a.click();
};

// === 4. 在线图片裁切 ===
let cropImg = null, cropRot = 0, cropFlip = 1;
function drawCrop(){
  const cv = document.getElementById('cropCanvas'), ctx = cv.getContext('2d');
  const ratio = document.getElementById('cropRatio').value;
  const dims = ratio==='3:4' ? [750,1000] : ratio==='16:9' ? [1280,720] : ratio==='4:3' ? [1000,750] : [800,800];
  cv.width = dims[0]; cv.height = dims[1];
  ctx.clearRect(0,0,cv.width,cv.height);
  if(!cropImg){ ctx.fillStyle = '#334155'; ctx.fillRect(0,0,cv.width,cv.height); ctx.fillStyle='#e2e8f0'; ctx.font='24px sans-serif'; ctx.fillText('请先选择要裁切的图片', 40, cv.height/2); return; }
  const zoom = Number(document.getElementById('cropZoom').value)/100;
  document.getElementById('cropZoomVal').textContent = Math.round(zoom*100) + '%';
  const ox = Number(document.getElementById('cropOffX').value) * 3;
  const oy = Number(document.getElementById('cropOffY').value) * 3;
  const circle = document.getElementById('cropCircle').checked;
  ctx.save();
  if(circle){
    ctx.beginPath(); ctx.arc(cv.width/2, cv.height/2, Math.min(cv.width,cv.height)/2, 0, Math.PI*2); ctx.clip();
  }
  ctx.translate(cv.width/2 + ox, cv.height/2 + oy);
  ctx.rotate(cropRot * Math.PI / 180);
  ctx.scale(cropFlip, 1);
  const s = Math.max(cv.width/cropImg.width, cv.height/cropImg.height) * zoom;
  ctx.drawImage(cropImg, -cropImg.width*s/2, -cropImg.height*s/2, cropImg.width*s, cropImg.height*s);
  ctx.restore();
}
document.getElementById('cropInput').onchange = e=>{
  const f = e.target.files?.[0]; if(!f) return;
  const r = new FileReader(); r.onload=()=>{ const im=new Image(); im.onload=()=>{ cropImg=im; drawCrop(); }; im.src=r.result; }; r.readAsDataURL(f);
};
['cropRatio','cropZoom','cropOffX','cropOffY','cropCircle'].forEach(id=>{ document.getElementById(id).oninput = drawCrop; document.getElementById(id).onchange = drawCrop; });
document.getElementById('cropRotBtn').onclick = ()=>{ cropRot = (cropRot + 90) % 360; drawCrop(); };
document.getElementById('cropFlipBtn').onclick = ()=>{ cropFlip *= -1; drawCrop(); };
document.getElementById('cropDlBtn').onclick = ()=>{ const a=document.createElement('a'); a.download='cropped.png'; a.href=document.getElementById('cropCanvas').toDataURL('image/png'); a.click(); };
drawCrop();

// === 5. 图片压缩 ===
document.getElementById('compQ').oninput = ()=>{ document.getElementById('compQVal').textContent = document.getElementById('compQ').value + '%'; };
document.getElementById('compInput').onchange = async e=>{
  const list = document.getElementById('compList'); list.innerHTML = '';
  const fmt = document.getElementById('compFmt').value, q = Number(document.getElementById('compQ').value)/100;
  const maxW = Math.max(256, Number(document.getElementById('compMaxW').value)||1920);
  const ext = fmt==='image/webp'?'webp':fmt==='image/jpeg'?'jpg':'png';
  for(const f of Array.from(e.target.files||[])){
    const u = await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(f); });
    const im = await new Promise(res=>{ const o=new Image(); o.onload=()=>res(o); o.src=u; });
    const sc = im.width > maxW ? maxW/im.width : 1, w = Math.round(im.width*sc), h = Math.round(im.height*sc);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im,0,0,w,h);
    const blob = await new Promise(res=>cv.toBlob(res, fmt, q));
    const out = URL.createObjectURL(blob), pct = Math.max(0, Math.round((1 - blob.size/f.size)*100));
    const d = document.createElement('div'); d.className = 'out-card';
    d.innerHTML = '<img src="'+out+'"><b>'+f.name+'</b><span>'+(f.size/1024).toFixed(1)+'KB → <b>'+(blob.size/1024).toFixed(1)+'KB</b> (省'+pct+'%)</span>';
    const a = document.createElement('a'); a.className='btn btn-acc'; a.href=out; a.download=f.name.replace(/\.[^.]+$/,'')+'.'+ext; a.textContent='⬇️ 下载'; d.appendChild(a);
    list.appendChild(d);
  }
};

// === 6. 图片加水印 ===
let wmImg = null;
function drawWm(){
  const cv = document.getElementById('wmCanvas'), ctx = cv.getContext('2d');
  if(!wmImg){ ctx.fillStyle='#334155'; ctx.fillRect(0,0,cv.width,cv.height); ctx.fillStyle='#e2e8f0'; ctx.font='22px sans-serif'; ctx.fillText('请先上传需要加水印的图片', 40, cv.height/2); return; }
  cv.width = wmImg.width; cv.height = wmImg.height;
  ctx.drawImage(wmImg, 0, 0);
  const txt = document.getElementById('wmText').value || '© Lilyco';
  const op = Number(document.getElementById('wmOp').value)/100;
  const sz = Number(document.getElementById('wmSize').value);
  document.getElementById('wmOpVal').textContent = Math.round(op*100)+'%';
  document.getElementById('wmSizeVal').textContent = sz;
  ctx.save(); ctx.globalAlpha = op; ctx.fillStyle = document.getElementById('wmColor').value;
  ctx.font = 'bold ' + sz + 'px "PingFang SC",sans-serif';
  if(document.getElementById('wmMode').value === 'tile'){
    ctx.rotate(-25 * Math.PI / 180);
    const stepX = Math.max(220, ctx.measureText(txt).width + 90), stepY = Math.max(120, sz * 3.5);
    for(let y = -cv.height; y < cv.height * 2; y += stepY){
      for(let x = -cv.width; x < cv.width * 2; x += stepX) ctx.fillText(txt, x, y);
    }
  } else {
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.fillText(txt, cv.width - 24, cv.height - 20);
  }
  ctx.restore();
}
document.getElementById('wmInput').onchange = e=>{
  const f = e.target.files?.[0]; if(!f) return;
  const r = new FileReader(); r.onload=()=>{ const im=new Image(); im.onload=()=>{ wmImg=im; drawWm(); }; im.src=r.result; }; r.readAsDataURL(f);
};
['wmText','wmMode','wmOp','wmSize','wmColor'].forEach(id=>{ document.getElementById(id).oninput=drawWm; document.getElementById(id).onchange=drawWm; });
document.getElementById('wmDlBtn').onclick = ()=>{ const a=document.createElement('a'); a.download='watermarked.png'; a.href=document.getElementById('wmCanvas').toDataURL('image/png'); a.click(); };
drawWm();

// === 7. 九宫格切图 ===
let gridPieces = [];
async function runGrid(file){
  if(!file) return;
  const u = await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(file); });
  const im = await new Promise(res=>{ const o=new Image(); o.onload=()=>res(o); o.src=u; });
  const [cols, rows] = document.getElementById('gridMode').value.split('x').map(Number);
  const pw = Math.floor(im.width / cols), ph = Math.floor(im.height / rows);
  const out = document.getElementById('gridOut'); out.innerHTML = ''; gridPieces = [];
  let idx = 1;
  for(let r=0;r<rows;r++){
    for(let c=0;c<cols;c++){
      const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph;
      cv.getContext('2d').drawImage(im, c*pw, r*ph, pw, ph, 0, 0, pw, ph);
      const url = cv.toDataURL('image/png'), fname = 'grid-' + idx + '.png';
      gridPieces.push({ url, fname });
      const d = document.createElement('div'); d.className='out-card';
      d.innerHTML = '<img src="'+url+'"><span>第 '+idx+' 格 ('+pw+'×'+ph+')</span>';
      const a = document.createElement('a'); a.className='btn'; a.href=url; a.download=fname; a.textContent='⬇️ 下载'; d.appendChild(a);
      out.appendChild(d); idx++;
    }
  }
}
let lastGridFile = null;
document.getElementById('gridInput').onchange = e=>{ lastGridFile = e.target.files?.[0]; runGrid(lastGridFile); };
document.getElementById('gridMode').onchange = ()=>{ if(lastGridFile) runGrid(lastGridFile); };
document.getElementById('gridDlAllBtn').onclick = ()=>{ gridPieces.forEach((p,i)=>setTimeout(()=>{ const a=document.createElement('a'); a.href=p.url; a.download=p.fname; a.click(); }, i*180)); };

// === 8. 图片格式转换 ===
document.getElementById('convInput').onchange = async e=>{
  const list = document.getElementById('convList'); list.innerHTML = '';
  const fmt = document.getElementById('convFmt').value;
  const ext = fmt==='image/webp'?'webp':fmt==='image/jpeg'?'jpg':'png';
  for(const f of Array.from(e.target.files||[])){
    const u = await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(f); });
    const im = await new Promise(res=>{ const o=new Image(); o.onload=()=>res(o); o.src=u; });
    const cv = document.createElement('canvas'); cv.width=im.width; cv.height=im.height;
    const ctx = cv.getContext('2d');
    if(fmt==='image/jpeg'){ ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,cv.width,cv.height); }
    ctx.drawImage(im,0,0);
    const blob = await new Promise(res=>cv.toBlob(res, fmt, 0.92)), out = URL.createObjectURL(blob);
    const d = document.createElement('div'); d.className='out-card';
    d.innerHTML = '<img src="'+out+'"><b>'+f.name+'</b><span>'+(blob.size/1024).toFixed(1)+' KB · '+ext.toUpperCase()+'</span>';
    const a = document.createElement('a'); a.className='btn btn-acc'; a.href=out; a.download=f.name.replace(/\.[^.]+$/,'')+'.'+ext; a.textContent='⬇️ 下载'; d.appendChild(a);
    list.appendChild(d);
  }
};

// === 9. 在线字数统计 ===
function updateWc(){
  const s = document.getElementById('wcInput').value;
  const zh = (s.match(/[\u4e00-\u9fa5]/g)||[]).length;
  const en = (s.match(/[A-Za-z0-9]+(?:'[A-Za-z]+)?/g)||[]).length;
  const para = s.trim() ? s.trim().split(/\n+/).length : 0;
  const bytes = new TextEncoder().encode(s).length;
  const sec = Math.max(0, Math.ceil((zh + en) / 6));
  document.getElementById('wcTotal').textContent = s.length;
  document.getElementById('wcZh').textContent = zh;
  document.getElementById('wcEn').textContent = en;
  document.getElementById('wcPara').textContent = para;
  document.getElementById('wcBytes').textContent = bytes;
  document.getElementById('wcRead').textContent = sec >= 60 ? (Math.floor(sec/60)+'分'+(sec%60)+'秒') : (sec+' 秒');
}
document.getElementById('wcInput').oninput = updateWc;
document.getElementById('wcCleanBlank').onclick = ()=>{
  const el = document.getElementById('wcInput');
  el.value = el.value.split('\n').map(l=>l.trim()).filter(Boolean).join('\n');
  updateWc();
};
document.getElementById('wcSpaceBtn').onclick = ()=>{
  const el = document.getElementById('wcInput');
  el.value = el.value.replace(/([\u4e00-\u9fa5])([A-Za-z0-9])/g,'$1 $2').replace(/([A-Za-z0-9])([\u4e00-\u9fa5])/g,'$1 $2');
  updateWc();
};
document.getElementById('wcCopyBtn').onclick = ()=>navigator.clipboard?.writeText(document.getElementById('wcInput').value);
document.getElementById('wcClearBtn').onclick = ()=>{ document.getElementById('wcInput').value=''; updateWc(); };

// === 10. 纯前端二维码生成 (QR Version 1-6 Byte Mode EC-L) ===
const QR = (function(){
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  let x = 1;
  for(let i=0;i<255;i++){ EXP[i]=x; LOG[x]=i; x<<=1; if(x&256) x^=285; }
  for(let i=255;i<512;i++) EXP[i]=EXP[i-255];
  function gfMul(a,b){ return (a&&b)?EXP[LOG[a]+LOG[b]]:0; }
  function rsGen(deg){
    let g=[1];
    for(let i=0;i<deg;i++){
      const next = new Array(g.length+1).fill(0);
      for(let j=0;j<g.length;j++){ next[j]^=g[j]; next[j+1]^=gfMul(g[j], EXP[i]); }
      g = next;
    }
    return g;
  }
  function rsRem(data, ecLen){
    const gen = rsGen(ecLen), res = data.concat(new Array(ecLen).fill(0));
    for(let i=0;i<data.length;i++){
      const f = res[i]; if(!f) continue;
      for(let j=0;j<gen.length;j++) res[i+j] ^= gfMul(gen[j], f);
    }
    return res.slice(data.length);
  }
  // [ver, size, dataCodewords, ecCodewords, alignPos]
  const VERS = [
    [1,21,19,7,[]],[2,25,34,10,[6,18]],[3,29,55,15,[6,22]],
    [4,33,80,20,[6,26]],[5,37,108,26,[6,30]],[6,41,136,18,[6,34]]
  ];
  function encode(text){
    const bytes = Array.from(new TextEncoder().encode(text || 'https://lilyco42.top/'));
    let cfg = VERS.find(v => bytes.length + 2 <= v[2]) || VERS[VERS.length-1];
    const [ver, sz, dcw, ecw, aligns] = cfg;
    const payload = bytes.slice(0, dcw - 2);
    const bits = [];
    const push = (v, n)=>{ for(let i=n-1;i>=0;i--) bits.push((v>>i)&1); };
    push(4, 4); push(payload.length, 8);
    payload.forEach(b=>push(b, 8));
    push(0, Math.min(4, dcw*8 - bits.length));
    while(bits.length % 8) bits.push(0);
    const data = [];
    for(let i=0;i<bits.length;i+=8){ let b=0; for(let j=0;j<8;j++) b=(b<<1)|bits[i+j]; data.push(b); }
    for(let i=0;data.length<dcw;i++) data.push(i%2?17:236);
    let codewords;
    if(ver === 6){
      const b1 = data.slice(0,68), b2 = data.slice(68,136);
      const e1 = rsRem(b1, 18), e2 = rsRem(b2, 18);
      codewords = [];
      for(let i=0;i<68;i++){ codewords.push(b1[i], b2[i]); }
      for(let i=0;i<18;i++){ codewords.push(e1[i], e2[i]); }
    } else {
      codewords = data.concat(rsRem(data, ecw));
    }
    const m = Array.from({length:sz}, ()=>new Int8Array(sz).fill(-1));
    const resv = Array.from({length:sz}, ()=>new Uint8Array(sz));
    const set = (r,c,v,rsv=1)=>{ if(r>=0&&c>=0&&r<sz&&c<sz){ m[r][c]=v; if(rsv) resv[r][c]=1; } };
    const finder = (r0,c0)=>{
      for(let r=-1;r<=7;r++) for(let c=-1;c<=7;c++){
        const on = r>=0&&r<=6&&c>=0&&c<=6&&(r===0||r===6||c===0||c===6||(r>=2&&r<=4&&c>=2&&c<=4));
        set(r0+r, c0+c, on?1:0, 1);
      }
    };
    finder(0,0); finder(0,sz-7); finder(sz-7,0);
    for(let i=8;i<sz-8;i++){ set(6,i,i%2?0:1,1); set(i,6,i%2?0:1,1); }
    set(sz-8, 8, 1, 1);
    if(aligns.length){
      const p = aligns[1];
      for(let r=-2;r<=2;r++) for(let c=-2;c<=2;c++) set(p+r, p+c, (Math.max(Math.abs(r),Math.abs(c))!==1)?1:0, 1);
    }
    for(let i=0;i<9;i++){ resv[8][i]=1; resv[i][8]=1; }
    for(let i=0;i<8;i++){ resv[8][sz-1-i]=1; resv[sz-1-i][8]=1; }
    // Data placement
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    for(let col=sz-1; col>0; col-=2){
      if(col===6) col--;
      const up = ((sz - 1 - col) >> 1) % 2 === 0;
      for(let k=0;k<sz;k++){
        const r = up ? (sz - 1 - k) : k;
        for(let dc=0;dc<2;dc++){
          const c = col - dc;
          if(resv[r][c]) continue;
          const bit = bitIdx < totalBits ? ((codewords[bitIdx>>3] >> (7 - (bitIdx&7))) & 1) : 0;
          bitIdx++;
          m[r][c] = bit ^ (((r + c) % 2 === 0) ? 1 : 0); // Mask 0
        }
      }
    }
    // Format info for EC-L (01) + Mask 0 (000) => 111011111000100
    const fmt = 0b111011111000100;
    const coords1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
    const coords2 = [[sz-1,8],[sz-2,8],[sz-3,8],[sz-4,8],[sz-5,8],[sz-6,8],[sz-7,8],[8,sz-8],[8,sz-7],[8,sz-6],[8,sz-5],[8,sz-4],[8,sz-3],[8,sz-2],[8,sz-1]];
    for(let i=0;i<15;i++){
      const v = (fmt >> (14 - i)) & 1;
      m[coords1[i][0]][coords1[i][1]] = v;
      m[coords2[i][0]][coords2[i][1]] = v;
    }
    return m;
  }
  return { encode };
})();
let lastQrMatrix = null;
function renderQr(){
  const txt = document.getElementById('qrText').value || 'https://lilyco42.top/hub/';
  const fg = document.getElementById('qrFg').value, bg = document.getElementById('qrBg').value;
  const m = QR.encode(txt); lastQrMatrix = m;
  const cv = document.getElementById('qrCanvas'), ctx = cv.getContext('2d');
  const sz = m.length, pad = 4, cell = Math.floor(320 / (sz + pad*2));
  const dim = cell * (sz + pad*2);
  cv.width = dim; cv.height = dim;
  ctx.fillStyle = bg; ctx.fillRect(0,0,dim,dim);
  ctx.fillStyle = fg;
  for(let r=0;r<sz;r++) for(let c=0;c<sz;c++) if(m[r][c]===1) ctx.fillRect((c+pad)*cell, (r+pad)*cell, cell, cell);
}
['qrText','qrFg','qrBg'].forEach(id=>{ document.getElementById(id).oninput=renderQr; });
document.getElementById('qrDlPng').onclick = ()=>{ const a=document.createElement('a'); a.download='lilyco-qrcode.png'; a.href=document.getElementById('qrCanvas').toDataURL('image/png'); a.click(); };
document.getElementById('qrDlSvg').onclick = ()=>{
  if(!lastQrMatrix) renderQr();
  const m = lastQrMatrix, sz = m.length, fg = document.getElementById('qrFg').value, bg = document.getElementById('qrBg').value;
  let rects = '';
  for(let r=0;r<sz;r++) for(let c=0;c<sz;c++) if(m[r][c]===1) rects += '<rect x="'+(c+4)+'" y="'+(r+4)+'" width="1" height="1"/>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(sz+8)+' '+(sz+8)+'"><rect width="100%" height="100%" fill="'+bg+'"/><g fill="'+fg+'">'+rects+'</g></svg>';
  const a = document.createElement('a'); a.download='lilyco-qrcode.svg'; a.href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})); a.click();
};

// === 11. 取色器与颜色转换 ===
function syncColorFromHex(hex){
  const m = String(hex||'').trim().match(/^#?([0-9a-f]{6})$/i);
  if(!m) return;
  const n = parseInt(m[1], 16), r=(n>>16)&255, g=(n>>8)&255, b=n&255;
  const norm = '#' + m[1].toUpperCase();
  document.getElementById('colPick').value = norm;
  document.getElementById('colHex').value = norm;
  const rf=r/255, gf=g/255, bf=b/255, max=Math.max(rf,gf,bf), min=Math.min(rf,gf,bf), d=max-min;
  let h=0, l=(max+min)/2, s=d===0?0:d/(1-Math.abs(2*l-1));
  if(d){ if(max===rf) h=((gf-bf)/d)%6; else if(max===gf) h=(bf-rf)/d+2; else h=(rf-gf)/d+4; h=Math.round(h*60); if(h<0) h+=360; }
  const k = 1 - max, cy = k<1?(1-rf-k)/(1-k):0, mg = k<1?(1-gf-k)/(1-k):0, yl = k<1?(1-bf-k)/(1-k):0;
  document.getElementById('colRgb').textContent = 'rgb('+r+', '+g+', '+b+')';
  document.getElementById('colHsl').textContent = 'hsl('+h+', '+Math.round(s*100)+'%, '+Math.round(l*100)+'%)';
  document.getElementById('colCmyk').textContent = 'cmyk('+Math.round(cy*100)+'%, '+Math.round(mg*100)+'%, '+Math.round(yl*100)+'%, '+Math.round(k*100)+'%)';
}
document.getElementById('colPick').oninput = e=>syncColorFromHex(e.target.value);
document.getElementById('colHex').oninput = e=>syncColorFromHex(e.target.value);
['colRgb','colHsl','colCmyk'].forEach(id=>{ document.getElementById(id).onclick = function(){ navigator.clipboard?.writeText(this.textContent); }; });
document.getElementById('colImgIn').onchange = e=>{
  const f = e.target.files?.[0]; if(!f) return;
  const r = new FileReader(); r.onload=()=>{
    const im = new Image(); im.onload=()=>{
      const cv = document.getElementById('colCanvas'); cv.width = Math.min(600, im.width); cv.height = Math.round(im.height * (cv.width / im.width));
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    }; im.src = r.result;
  }; r.readAsDataURL(f);
};
document.getElementById('colCanvas').onclick = e=>{
  const cv = document.getElementById('colCanvas'), r = cv.getBoundingClientRect();
  const x = Math.floor((e.clientX - r.left) * cv.width / r.width), y = Math.floor((e.clientY - r.top) * cv.height / r.height);
  const p = cv.getContext('2d').getImageData(x, y, 1, 1).data;
  const hex = '#' + [p[0],p[1],p[2]].map(v=>v.toString(16).padStart(2,'0')).join('');
  syncColorFromHex(hex);
};

// === 12. JSON 格式化 ===
function sortObj(v){
  if(Array.isArray(v)) return v.map(sortObj);
  if(v && typeof v === 'object'){
    return Object.keys(v).sort().reduce((acc,k)=>{ acc[k]=sortObj(v[k]); return acc; }, {});
  }
  return v;
}
function runJson(mode){
  const el = document.getElementById('jsonIn'), msg = document.getElementById('jsonMsg');
  try{
    if(mode==='esc'){ el.value = JSON.stringify(el.value); msg.textContent = '✓ 已转义为 JSON 字符串'; return; }
    const parsed = JSON.parse(el.value);
    if(mode==='fmt') el.value = JSON.stringify(parsed, null, 2);
    if(mode==='min') el.value = JSON.stringify(parsed);
    if(mode==='sort') el.value = JSON.stringify(sortObj(parsed), null, 2);
    msg.textContent = '✓ JSON 合法有效';
  }catch(err){ msg.textContent = '✗ 语法错误：' + err.message; }
}
document.getElementById('jsonFmtBtn').onclick = ()=>runJson('fmt');
document.getElementById('jsonMinBtn').onclick = ()=>runJson('min');
document.getElementById('jsonSortBtn').onclick = ()=>runJson('sort');
document.getElementById('jsonEscBtn').onclick = ()=>runJson('esc');
document.getElementById('jsonCopyBtn').onclick = ()=>navigator.clipboard?.writeText(document.getElementById('jsonIn').value);

// === 13. 随机密码与 UUID ===
document.getElementById('pwGenBtn').onclick = ()=>{
  const len = Math.max(8, Math.min(64, Number(document.getElementById('pwLen').value)||20));
  const cnt = Math.max(1, Math.min(20, Number(document.getElementById('pwCnt').value)||6));
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789' + (document.getElementById('pwSym').checked ? '!@#$%^&*_-+=' : '');
  const out = [];
  for(let i=0;i<cnt;i++){
    const buf = new Uint32Array(len); crypto.getRandomValues(buf);
    out.push(Array.from(buf, v=>chars[v % chars.length]).join(''));
  }
  document.getElementById('pwOut').value = out.join('\n');
};
document.getElementById('uuidGenBtn').onclick = ()=>{
  const cnt = Math.max(1, Math.min(20, Number(document.getElementById('pwCnt').value)||6));
  document.getElementById('pwOut').value = Array.from({length:cnt}, ()=>crypto.randomUUID()).join('\n');
};
document.getElementById('pwGenBtn').click();

// === 14. 时间戳转换 ===
function fmtBj(ms){
  const d = new Date(ms + 8*3600*1000);
  return d.toISOString().replace('T',' ').slice(0,19) + ' (UTC+8)';
}
setInterval(()=>{
  const now = Date.now();
  const sEl = document.getElementById('tsNowSec');
  if(sEl){ sEl.textContent = Math.floor(now/1000); document.getElementById('tsNowMs').textContent = now; document.getElementById('tsNowBj').textContent = fmtBj(now); }
}, 1000);
document.getElementById('tsToDateBtn').onclick = ()=>{
  const v = Number(document.getElementById('tsIn').value.trim());
  if(!Number.isFinite(v)){ document.getElementById('tsResult').textContent = '请输入有效数字时间戳'; return; }
  const ms = v > 1e12 ? v : v * 1000;
  document.getElementById('tsResult').textContent = '北京时间：' + fmtBj(ms) + ' | UTC：' + new Date(ms).toISOString();
};
document.getElementById('dateToTsBtn').onclick = ()=>{
  const raw = document.getElementById('dateIn').value.trim().replace(' ','T');
  const d = new Date(raw.includes('Z') || raw.includes('+') ? raw : (raw + '+08:00'));
  if(isNaN(d.getTime())){ document.getElementById('tsResult').textContent = '日期格式无效，示例：2026-12-29 18:00:00'; return; }
  document.getElementById('tsResult').textContent = '秒：' + Math.floor(d.getTime()/1000) + ' | 毫秒：' + d.getTime();
};

// === 15. 本地视频抽帧/拼图 ===
const vfVid = document.getElementById('vfVideo');
document.getElementById('vfInput').onchange = e=>{
  const f = e.target.files?.[0]; if(!f) return;
  vfVid.src = URL.createObjectURL(f); vfVid.style.display = 'block';
};
document.getElementById('vfSnapBtn').onclick = ()=>{
  if(!vfVid.videoWidth) return;
  const cv = document.createElement('canvas'); cv.width = vfVid.videoWidth; cv.height = vfVid.videoHeight;
  cv.getContext('2d').drawImage(vfVid, 0, 0);
  const url = cv.toDataURL('image/png');
  const d = document.createElement('div'); d.className='out-card';
  d.innerHTML = '<img src="'+url+'"><span>帧 @ '+vfVid.currentTime.toFixed(1)+'s</span>';
  const a = document.createElement('a'); a.className='btn btn-acc'; a.href=url; a.download='frame-'+Math.round(vfVid.currentTime)+'s.png'; a.textContent='⬇️ 下载'; d.appendChild(a);
  document.getElementById('vfOut').prepend(d);
};
document.getElementById('vfSheetBtn').onclick = async ()=>{
  if(!vfVid.videoWidth || !vfVid.duration) return;
  const cw = 420, ch = Math.round(cw * vfVid.videoHeight / vfVid.videoWidth);
  const cv = document.createElement('canvas'); cv.width = cw*3; cv.height = ch*3;
  const ctx = cv.getContext('2d');
  for(let i=0;i<9;i++){
    vfVid.currentTime = (vfVid.duration / 10) * (i + 1);
    await new Promise(res=>{ vfVid.onseeked = res; });
    ctx.drawImage(vfVid, (i%3)*cw, Math.floor(i/3)*ch, cw, ch);
  }
  const url = cv.toDataURL('image/png');
  const d = document.createElement('div'); d.className='out-card';
  d.innerHTML = '<img src="'+url+'"><b>3×3 故事板拼图</b>';
  const a = document.createElement('a'); a.className='btn btn-acc'; a.href=url; a.download='storyboard-3x3.png'; a.textContent='⬇️ 下载长图'; d.appendChild(a);
  document.getElementById('vfOut').prepend(d);
};

// === 16. 宠物 / OC 鼠标指针皮肤制作器（TOML 驱动双语 + 状态保留） ===
const CUR_SLOTS = CURSOR_STUDIO_CONFIG.slots.map(s=>({
  role: s.role,
  fileBase: s.file_base,
  defHot: [s.hot_x, s.hot_y],
  labelZh: s.label_zh,
  labelEn: s.label_en,
  hintZh: s.hint_zh,
  hintEn: s.hint_en,
}));
function curLang(){ return (window.__lycoShell && window.__lycoShell.getLang()) || 'zh-CN'; }
function curT(k){ const d = CURSOR_STUDIO_CONFIG.i18n[curLang()] || CURSOR_STUDIO_CONFIG.i18n['zh-CN']; return d[k] || k; }
function curSlotLabel(meta){ return curLang() === 'en' ? meta.labelEn : meta.labelZh; }

function curApplyI18n(){
  const setText = (id, key)=>{ const el = document.getElementById(id); if(el) el.textContent = curT(key); };
  if(curLang() === 'en'){
    setText('curHeading', 'heading');
    setText('curSubtitle', 'subtitle');
    setText('curBannerTitle', 'banner_title');
    setText('curBannerDesc', 'banner_desc');
    setText('curAiDrawLink', 'btn_ai_draw');
    setText('curCutoutLink', 'btn_cutout');
    setText('curLoadDemoBtn', 'btn_demo');
    setText('curUploadLbl', 'btn_upload');
    setText('curClearSlotBtn', 'btn_clear');
    setText('curStep1Title', 'step1_title');
    setText('curHotLbl', 'hot_label');
    setText('curHotTopLeft', 'hot_tl');
    setText('curHotPaw', 'hot_paw');
    setText('curHotCenter', 'hot_center');
    setText('curBgTolLbl', 'bg_tol_label');
    setText('curBgTolHint', 'bg_tol_hint');
    setText('curDelayLbl', 'delay_label');
    setText('curPlayBtn', 'btn_play');
    setText('curFramesHint', 'frames_hint');
    setText('curStep2Title', 'step2_title');
    setText('curPadHint', 'pad_hint');
    setText('curStep3Title', 'step3_title');
    setText('curThemeLbl', 'theme_label');
    setText('curDpiLbl', 'dpi_label');
    setText('curExportOneBtn', 'btn_export_one');
    setText('curExportZipBtn', 'btn_export_win');
    setText('curExportLinuxBtn', 'btn_export_linux');
    setText('curWinGuideTitle', 'install_win_title');
    setText('curWinGuideBody', 'install_win_body');
    setText('curLinuxGuideTitle', 'install_linux_title');
    setText('curLinuxGuideBody', 'install_linux_body');
  }
  const padIn = document.getElementById('curPadInput');
  if(padIn && curLang() === 'en') padIn.placeholder = curT('pad_input_ph');
  const padBtn = document.getElementById('curTestClickBtn');
  if(padBtn) padBtn.textContent = (curLang() === 'en' ? curT('pad_btn') : '点我测试准度') + ' (' + curState.clickCount + ')';
  const dpiSel = document.getElementById('curDpiMode');
  if(dpiSel && curLang() === 'en' && dpiSel.options.length >= 4){
    dpiSel.options[0].textContent = curT('dpi_multi');
    dpiSel.options[1].textContent = curT('dpi_32');
    dpiSel.options[2].textContent = curT('dpi_48');
    dpiSel.options[3].textContent = curT('dpi_64');
  }
  if(curState.inited) curRenderAll();
}
window.addEventListener('lyco:lang-change', curApplyI18n);
window.addEventListener('lyco:primary-action', ()=>{
  const p = document.getElementById('panel-cursor');
  if(p && p.classList.contains('active')) document.getElementById('curExportZipBtn')?.click();
});
const curState = {
  inited: false,
  activeRole: 'Arrow',
  playing: true,
  animIdx: 0,
  animTimer: null,
  clickCount: 0,
  slots: {},
};
for(const s of CUR_SLOTS){
  curState.slots[s.role] = { frames: [], hotX: s.defHot[0], hotY: s.defHot[1], bgTol: 0, delayMs: 260, activeFrame: 0 };
}

function curDownloadBytes(bytes, filename, mime){
  const blob = new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(()=>URL.revokeObjectURL(url), 4000);
}

function curRenderSourceToCanvas(srcImg, size, bgTol){
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const scale = Math.min(size / srcImg.width, size / srcImg.height);
  const dw = Math.max(1, Math.round(srcImg.width * scale));
  const dh = Math.max(1, Math.round(srcImg.height * scale));
  const dx = Math.floor((size - dw) / 2);
  const dy = Math.floor((size - dh) / 2);
  ctx.imageSmoothingEnabled = size >= 48;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(srcImg, dx, dy, dw, dh);
  if(bgTol > 0){
    const imgData = ctx.getImageData(0, 0, size, size);
    const cleaned = removeEdgeBackground(imgData.data, size, size, bgTol);
    imgData.data.set(cleaned);
    ctx.putImageData(imgData, 0, 0);
  }
  return cv;
}

function curGetSizes(){
  const mode = document.getElementById('curDpiMode').value;
  if(mode === 'multi') return [32, 48, 64];
  const n = Number(mode) || 32;
  return [n];
}

function curBuildSlotBinary(role){
  const slotMeta = CUR_SLOTS.find(s=>s.role===role);
  const st = curState.slots[role];
  if(!st || !st.frames.length) return null;
  const sizes = curGetSizes();
  const buildSizeFrames = (frameObj)=>sizes.map(sz=>{
    const cv = curRenderSourceToCanvas(frameObj.img, sz, st.bgTol);
    const rgba = cv.getContext('2d').getImageData(0, 0, sz, sz).data;
    return {
      size: sz,
      xhot: Math.max(0, Math.min(sz - 1, Math.round(st.hotX * sz / 32))),
      yhot: Math.max(0, Math.min(sz - 1, Math.round(st.hotY * sz / 32))),
      rgba,
    };
  });
  if(st.frames.length > 1){
    const animFrames = st.frames.map(fr=>({ delayMs: st.delayMs, sizeFrames: buildSizeFrames(fr) }));
    return { filename: slotMeta.fileBase + '.ani', bytes: encodeAni(animFrames), ext: 'ani' };
  }
  return { filename: slotMeta.fileBase + '.cur', bytes: encodeCur(buildSizeFrames(st.frames[0])), ext: 'cur' };
}

function curUpdatePreviewCursor(){
  const pad = document.getElementById('curPreviewPad');
  const st = curState.slots[curState.activeRole];
  if(!pad || !st || !st.frames.length){
    if(pad) pad.style.cursor = 'default';
    return;
  }
  const idx = st.frames.length > 1 ? (curState.animIdx % st.frames.length) : 0;
  const cv = curRenderSourceToCanvas(st.frames[idx].img, 32, st.bgTol);
  const dataUrl = cv.toDataURL('image/png');
  const hx = Math.max(0, Math.min(31, Math.round(st.hotX)));
  const hy = Math.max(0, Math.min(31, Math.round(st.hotY)));
  pad.style.cursor = 'url("' + dataUrl + '") ' + hx + ' ' + hy + ', auto';
}

function curRenderStage(){
  const stage = document.getElementById('curStageCanvas');
  if(!stage) return;
  const ctx = stage.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  const st = curState.slots[curState.activeRole];
  if(st && st.frames.length){
    const idx = Math.min(st.activeFrame, st.frames.length - 1);
    const cv64 = curRenderSourceToCanvas(st.frames[idx].img, 64, st.bgTol);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cv64, 0, 0, 256, 256);
  } else {
    ctx.fillStyle = 'rgba(100,116,139,0.55)';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(curT('stage_empty_1'), 128, 124);
    ctx.font = '12px sans-serif';
    ctx.fillText(curT('stage_empty_2'), 128, 148);
  }
  // Subtle 32x32 grid every 8px (256/32 = 8)
  ctx.strokeStyle = 'rgba(15,23,42,0.08)';
  ctx.lineWidth = 1;
  for(let g=8;g<256;g+=8){
    ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(256, g); ctx.stroke();
  }
  // Hotspot crosshair (red + white outline)
  if(st){
    const cx = st.hotX * 8 + 4;
    const cy = st.hotY * 8 + 4;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 14, cy); ctx.lineTo(cx + 14, cy); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx, cy + 14); ctx.stroke();
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx - 14, cy); ctx.lineTo(cx + 14, cy); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx, cy + 14); ctx.stroke();
    ctx.strokeRect(st.hotX * 8, st.hotY * 8, 8, 8);
    document.getElementById('curHotX').textContent = st.hotX;
    document.getElementById('curHotY').textContent = st.hotY;
    document.getElementById('curBgTol').value = st.bgTol;
    document.getElementById('curBgTolVal').textContent = st.bgTol;
    document.getElementById('curDelayMs').value = st.delayMs;
  }
  curUpdatePreviewCursor();
}

function curRenderSlotsUI(){
  const grid = document.getElementById('curSlotGrid');
  if(!grid) return;
  grid.innerHTML = '';
  for(const meta of CUR_SLOTS){
    const st = curState.slots[meta.role];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cur-slot' + (curState.activeRole === meta.role ? ' active' : '');
    const thumb = document.createElement('canvas');
    thumb.width = 40; thumb.height = 40; thumb.className = 'cur-thumb';
    if(st.frames.length){
      const mini = curRenderSourceToCanvas(st.frames[0].img, 40, st.bgTol);
      thumb.getContext('2d').drawImage(mini, 0, 0);
    }
    const info = document.createElement('div');
    const tag = st.frames.length === 0 ? curT('slot_empty') : (st.frames.length > 1 ? (curT('slot_anim_prefix') + st.frames.length + curT('slot_anim_suffix')) : curT('slot_static'));
    info.innerHTML = '<b>' + curSlotLabel(meta) + '</b><span>' + tag + '</span>';
    btn.appendChild(thumb);
    btn.appendChild(info);
    btn.onclick = ()=>{
      curState.activeRole = meta.role;
      curState.animIdx = 0;
      curRenderAll();
    };
    grid.appendChild(btn);
  }
}

function curRenderFramesUI(){
  const row = document.getElementById('curFramesRow');
  if(!row) return;
  row.innerHTML = '';
  const st = curState.slots[curState.activeRole];
  if(!st.frames.length){
    row.innerHTML = '<span style="font-size:12px;color:var(--sub)">' + curT('frames_empty') + '</span>';
    return;
  }
  st.frames.forEach((fr, idx)=>{
    const chip = document.createElement('div');
    chip.className = 'cur-frame-chip' + (idx === st.activeFrame ? ' active' : '');
    const cv = curRenderSourceToCanvas(fr.img, 48, st.bgTol);
    const im = document.createElement('img');
    im.src = cv.toDataURL('image/png');
    const lbl = document.createElement('span');
    lbl.textContent = curT('frame_prefix') + (idx + 1);
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'pill-btn'; del.textContent = curT('frame_del');
    del.style.padding = '2px 7px'; del.style.fontSize = '11px';
    del.onclick = (ev)=>{
      ev.stopPropagation();
      st.frames.splice(idx, 1);
      st.activeFrame = Math.max(0, Math.min(st.activeFrame, st.frames.length - 1));
      curRenderAll();
    };
    chip.onclick = ()=>{ st.activeFrame = idx; curRenderAll(); };
    chip.appendChild(im); chip.appendChild(lbl); chip.appendChild(del);
    row.appendChild(chip);
  });
}

function curRenderAll(){
  curRenderSlotsUI();
  curRenderFramesUI();
  curRenderStage();
  if(typeof curSyncHeroVisuals === 'function') curSyncHeroVisuals();
}

function curRestartAnimLoop(){
  if(curState.animTimer) clearInterval(curState.animTimer);
  const st = curState.slots[curState.activeRole];
  const delay = Math.max(60, Math.min(2000, Number(st?.delayMs) || 260));
  curState.animTimer = setInterval(()=>{
    const curSlot = curState.slots[curState.activeRole];
    if(!curState.playing || !curSlot || curSlot.frames.length <= 1) return;
    curState.animIdx = (curState.animIdx + 1) % curSlot.frames.length;
    curSlot.activeFrame = curState.animIdx;
    curRenderStage();
  }, delay);
}

// Built-in 100% original procedural pixel-art Orange Cat 4-pose starter pack!
function curMakeDemoCanvas(drawFn){
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 64;
  drawFn(cv.getContext('2d'));
  return cv;
}
function curDrawCatHead(ctx, cx, cy, sleeping){
  // Ears
  ctx.fillStyle = '#3b2416';
  ctx.beginPath(); ctx.moveTo(cx-12,cy-4); ctx.lineTo(cx-14,cy-18); ctx.lineTo(cx-3,cy-12); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx+12,cy-4); ctx.lineTo(cx+14,cy-18); ctx.lineTo(cx+3,cy-12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.moveTo(cx-10,cy-6); ctx.lineTo(cx-11,cy-15); ctx.lineTo(cx-4,cy-11); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx+10,cy-6); ctx.lineTo(cx+11,cy-15); ctx.lineTo(cx+4,cy-11); ctx.closePath(); ctx.fill();
  // Head outline + fill
  ctx.fillStyle = '#3b2416';
  ctx.beginPath(); ctx.ellipse(cx, cy, 16, 14, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath(); ctx.ellipse(cx, cy, 13.5, 11.5, 0, 0, Math.PI*2); ctx.fill();
  // Forehead tabby stripes
  ctx.fillStyle = '#d97706';
  ctx.fillRect(cx-1.5, cy-11, 3, 5);
  ctx.fillRect(cx-6, cy-10, 2.5, 4);
  ctx.fillRect(cx+3.5, cy-10, 2.5, 4);
  // Cheeks
  ctx.fillStyle = '#fda4af';
  ctx.beginPath(); ctx.arc(cx-7.5, cy+3, 2.4, 0, Math.PI*2); ctx.arc(cx+7.5, cy+3, 2.4, 0, Math.PI*2); ctx.fill();
  // Eyes & mouth
  ctx.strokeStyle = '#29150b'; ctx.fillStyle = '#29150b'; ctx.lineWidth = 2;
  if(sleeping){
    ctx.beginPath(); ctx.moveTo(cx-8, cy); ctx.quadraticCurveTo(cx-5, cy+3, cx-2, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx+2, cy); ctx.quadraticCurveTo(cx+5, cy+3, cx+8, cy); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(cx-5.5, cy-1, 2.3, 0, Math.PI*2); ctx.arc(cx+5.5, cy-1, 2.3, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx-6.2, cy-1.8, 0.9, 0, Math.PI*2); ctx.arc(cx+4.8, cy-1.8, 0.9, 0, Math.PI*2); ctx.fill();
  }
  // Tiny nose + w mouth
  ctx.fillStyle = '#fb7185';
  ctx.beginPath(); ctx.arc(cx, cy+2, 1.5, 0, Math.PI*2); ctx.fill();
}

function curLoadOrangeCatDemo(){
  // 1. Arrow: classic white arrow + chibi orange cat hugging right edge
  const arrowCv = curMakeDemoCanvas((ctx)=>{
    curDrawCatHead(ctx, 41, 38, false);
    // White arrow pointing strictly to (4, 4) = (2, 2) in 32px
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(5, 5); ctx.lineTo(5, 45); ctx.lineTo(16, 35); ctx.lineTo(25, 51); ctx.lineTo(32, 47); ctx.lineTo(23, 32); ctx.lineTo(37, 30);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Two cute paws hugging arrow edge
    ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#3b2416'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(27, 34, 4.5, 3.5, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(31, 44, 4.5, 3.5, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
  });
  // 2. Hand / Link: cat extending cute paw upward-left
  const linkCv = curMakeDemoCanvas((ctx)=>{
    curDrawCatHead(ctx, 36, 40, false);
    // Pointing paw to (18, 6) = (9, 3) in 32px
    ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#3b2416'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(14, 5, 11, 28, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath(); ctx.arc(19.5, 11, 2.8, 0, Math.PI*2); ctx.fill();
  });
  // 3. IBeam / Text: crisp white I-beam + cat peeking on right
  const textCv = curMakeDemoCanvas((ctx)=>{
    curDrawCatHead(ctx, 43, 33, false);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, 8); ctx.lineTo(44, 8); ctx.lineTo(44, 15); ctx.lineTo(35, 15);
    ctx.lineTo(35, 49); ctx.lineTo(44, 49); ctx.lineTo(44, 56); ctx.lineTo(20, 56);
    ctx.lineTo(20, 49); ctx.lineTo(29, 49); ctx.lineTo(29, 15); ctx.lineTo(20, 15);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  });
  // 4. Busy (.ani 2 frames): sleeping cat blowing small -> big translucent bubble!
  const busyF1 = curMakeDemoCanvas((ctx)=>{
    ctx.fillStyle = '#3b2416'; ctx.beginPath(); ctx.ellipse(32, 42, 22, 14, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.ellipse(32, 42, 19, 11, 0, 0, Math.PI*2); ctx.fill();
    curDrawCatHead(ctx, 26, 34, true);
    ctx.fillStyle = 'rgba(125,211,252,0.75)'; ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(16, 37, 5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
  });
  const busyF2 = curMakeDemoCanvas((ctx)=>{
    ctx.fillStyle = '#3b2416'; ctx.beginPath(); ctx.ellipse(32, 42, 22, 14, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.ellipse(32, 42, 19, 11, 0, 0, Math.PI*2); ctx.fill();
    curDrawCatHead(ctx, 26, 34, true);
    ctx.fillStyle = 'rgba(125,211,252,0.85)'; ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(13, 35, 10, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(10, 32, 2.5, 0, Math.PI*2); ctx.fill();
  });
  curState.slots.Arrow = { frames: [{ img: arrowCv }], hotX: 2, hotY: 2, bgTol: 0, delayMs: 260, activeFrame: 0 };
  curState.slots.Hand = { frames: [{ img: linkCv }], hotX: 9, hotY: 3, bgTol: 0, delayMs: 260, activeFrame: 0 };
  curState.slots.IBeam = { frames: [{ img: textCv }], hotX: 16, hotY: 16, bgTol: 0, delayMs: 260, activeFrame: 0 };
  curState.slots.Wait = { frames: [{ img: busyF1 }, { img: busyF2 }], hotX: 16, hotY: 16, bgTol: 0, delayMs: 360, activeFrame: 0 };
  curState.activeRole = 'Arrow';
  document.getElementById('curStatusMsg').textContent = curT('msg_demo_loaded');
  curApplyI18n();
  curRenderAll();
  curRestartAnimLoop();
}

function initCursorTool(){
  if(curState.inited){ curRenderAll(); return; }
  curState.inited = true;

  const stage = document.getElementById('curStageCanvas');
  const setHotFromEvent = (ev)=>{
    const rect = stage.getBoundingClientRect();
    const x = Math.max(0, Math.min(31, Math.floor((ev.clientX - rect.left) * 32 / rect.width)));
    const y = Math.max(0, Math.min(31, Math.floor((ev.clientY - rect.top) * 32 / rect.height)));
    const st = curState.slots[curState.activeRole];
    st.hotX = x; st.hotY = y;
    curRenderStage();
  };
  let draggingHot = false;
  stage.addEventListener('pointerdown', (ev)=>{
    if(ev.pointerType === 'mouse'){ draggingHot = true; setHotFromEvent(ev); }
  });
  window.addEventListener('pointerup', ()=>{ draggingHot = false; });
  window.addEventListener('pointercancel', ()=>{ draggingHot = false; });
  stage.addEventListener('pointermove', (ev)=>{ if(draggingHot && ev.pointerType === 'mouse') setHotFromEvent(ev); });
  stage.addEventListener('click', (ev)=>{ setHotFromEvent(ev); });

  // Desktop (>=901px): expand all secondary sections by default for full workbench view.
  // Mobile (<=900px): keep secondary promo/store/AI/UGC/guide collapsed to focus on core maker.
  const syncFoldByViewport = ()=>{
    const isDesktop = window.matchMedia && window.matchMedia('(min-width: 901px)').matches;
    document.querySelectorAll('#panel-cursor details.cur-fold').forEach(d=>{
      if(isDesktop && !d.dataset.userToggled) d.open = true;
    });
  };
  document.querySelectorAll('#panel-cursor details.cur-fold').forEach(d=>{
    d.addEventListener('toggle', ()=>{ d.dataset.userToggled = '1'; });
  });
  syncFoldByViewport();
  const jumpGuide = document.getElementById('curJumpDesktopGuide');
  if(jumpGuide){
    jumpGuide.addEventListener('click', (e)=>{
      e.preventDefault();
      if(typeof curSetCursorView === 'function') curSetCursorView('studio');
      const gf = document.getElementById('curGuideFold');
      if(gf){ gf.open = true; }
      const target = document.getElementById('curDesktopGuide');
      if(target){ setTimeout(()=>target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40); }
    });
  }

  // Top-level 4-Tab View Controller (ai | upload | market | studio) + URL ?view= deep-linking
  function curRenderUploadStrip(){
    const strip = document.getElementById('curUploadPreviewStrip');
    if(!strip) return;
    strip.innerHTML = '';
    for(const meta of CUR_SLOTS){
      const s = curState.slots[meta.role];
      const box = document.createElement('div');
      box.className = 'cur-up-slot';
      const has = s && s.frames && s.frames.length > 0;
      const thumbSrc = has ? curRenderSourceToCanvas(s.frames[0].img, 48, s.bgTol).toDataURL('image/png') : '';
      box.innerHTML = (has ? ('<img class="cur-checker" src="' + thumbSrc + '" alt="' + meta.role + '">') : '<div class="cur-checker" style="width:46px;height:46px;border-radius:10px;border:1px dashed var(--bd);display:grid;place-items:center;color:var(--sub);font-size:11px;flex-shrink:0">空</div>')
        + '<div style="min-width:0"><b>' + meta.role + '</b><span>' + (has ? (s.frames.length + ' 帧 · (' + s.hotX + ',' + s.hotY + ')') : '未上传') + '</span></div>';
      strip.appendChild(box);
    }
  }

  function curSetCursorView(view){
    const allowed = ['market', 'ai', 'mine', 'upload', 'studio'];
    const target = allowed.includes(view) ? view : 'market';
    document.querySelectorAll('#curHeroNav .cur-hero-tab').forEach(btn=>{
      const on = btn.dataset.curView === target;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('#panel-cursor .cur-view-pane').forEach(p=>{
      p.classList.toggle('active', p.dataset.curPane === target);
    });
    if(target === 'upload') curRenderUploadStrip();
    if(target === 'market' && typeof curLoadCommunityMarket === 'function') void curLoadCommunityMarket();
    if(target === 'mine' && typeof curLoadMyVault === 'function') void curLoadMyVault();
    try {
      const u = new URL(location.href);
      if(u.searchParams.get('tool') === 'cursor'){
        u.searchParams.set('view', target);
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
    } catch {}
  }

  document.querySelectorAll('#curHeroNav .cur-hero-tab').forEach(btn=>{
    btn.addEventListener('click', ()=>curSetCursorView(btn.dataset.curView));
  });
  document.querySelectorAll('#curPromptChips .cur-pchip').forEach(chip=>{
    chip.addEventListener('click', ()=>{
      const inp = document.getElementById('curAiPrompt');
      if(inp){ inp.value = chip.dataset.prompt || ''; inp.focus(); }
    });
  });
  const wireJump = (id, view)=>{
    const el = document.getElementById(id);
    if(el) el.addEventListener('click', ()=>curSetCursorView(view));
  };
  wireJump('curAiGoUploadBtn', 'upload');
  wireJump('curAiGoStudioBtn', 'studio');
  wireJump('curAiOpenMineBtn', 'mine');
  wireJump('curMyJobsNewAiBtn', 'ai');
  wireJump('curMyOwnedGoMarketBtn', 'market');
  wireJump('curMyOwnedGoUploadBtn', 'upload');
  wireJump('curJumpUploadFromAi', 'upload');
  wireJump('curUploadGoStudioBtn', 'studio');
  wireJump('curUploadGoAiBtn', 'ai');
  wireJump('curMarketGoUploadBtn', 'upload');
  wireJump('curStudioGoUploadBtn', 'upload');
  const aiDoneWinBtn = document.getElementById('curAiDoneWinBtn');
  if(aiDoneWinBtn) aiDoneWinBtn.onclick = ()=>document.getElementById('curExportZipBtn')?.click();

  // Pure-JS .zip / .cur / .ani / PNG Pack Importer for the Upload & Publish Page
  async function curInflateRaw(u8){
    if(typeof DecompressionStream === 'undefined') throw new Error('当前浏览器不支持 Deflate ZIP 解压，请改用未压缩 .zip 或直接多选 .cur/.ani/PNG');
    const ds = new DecompressionStream('deflate-raw');
    const w = ds.writable.getWriter();
    w.write(u8); w.close();
    const buf = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(buf);
  }
  async function curExtractZipFiles(buf){
    const u8 = new Uint8Array(buf), dv = new DataView(buf), dec = new TextDecoder();
    let eocd = -1;
    for(let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--){
      if(dv.getUint32(i, true) === 0x06054b50){ eocd = i; break; }
    }
    if(eocd < 0) throw new Error('不是有效的 ZIP 压缩包');
    const cdCount = dv.getUint16(eocd + 10, true);
    let pos = dv.getUint32(eocd + 16, true);
    const files = [];
    for(let i = 0; i < cdCount && pos + 46 <= u8.length; i++){
      if(dv.getUint32(pos, true) !== 0x02014b50) break;
      const method = dv.getUint16(pos + 10, true);
      const compSz = dv.getUint32(pos + 20, true);
      const nameLen = dv.getUint16(pos + 28, true);
      const extraLen = dv.getUint16(pos + 30, true);
      const commLen = dv.getUint16(pos + 32, true);
      const lho = dv.getUint32(pos + 42, true);
      const name = dec.decode(u8.subarray(pos + 46, pos + 46 + nameLen));
      pos += 46 + nameLen + extraLen + commLen;
      if(name.endsWith('/')) continue;
      const lName = dv.getUint16(lho + 26, true), lExtra = dv.getUint16(lho + 28, true);
      const dataStart = lho + 30 + lName + lExtra;
      const slice = u8.subarray(dataStart, dataStart + compSz);
      const raw = method === 0 ? slice : (method === 8 ? await curInflateRaw(slice) : null);
      if(raw) files.push({ name, bytes: raw });
    }
    return files;
  }
  async function curDibToCanvas(bytes){
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const hdrSz = dv.getUint32(0, true);
    const w = dv.getInt32(4, true), h2 = dv.getInt32(8, true), bpp = dv.getUint16(14, true);
    const h = Math.abs(h2) >> 1;
    if(bpp !== 32 || w <= 0 || h <= 0) throw new Error('仅支持 32 位透明光标');
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(w, h);
    for(let y = 0; y < h; y++){
      const sy = h2 > 0 ? (h - 1 - y) : y;
      for(let x = 0; x < w; x++){
        const so = hdrSz + (sy * w + x) * 4, d = (y * w + x) * 4;
        img.data[d] = bytes[so + 2]; img.data[d + 1] = bytes[so + 1]; img.data[d + 2] = bytes[so]; img.data[d + 3] = bytes[so + 3];
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
  async function curParseCurBytes(bytes){
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const typ = dv.getUint16(2, true), count = dv.getUint16(4, true);
    if((typ !== 1 && typ !== 2) || count < 1) throw new Error('无效 .cur 文件');
    let best = null;
    for(let i = 0; i < count; i++){
      const o = 6 + i * 16;
      const hx = dv.getUint16(o + 4, true), hy = dv.getUint16(o + 6, true);
      const sz = dv.getUint32(o + 8, true), imgOff = dv.getUint32(o + 12, true);
      const chunk = bytes.subarray(imgOff, imgOff + sz);
      const isPng = chunk.length > 24 && chunk[0] === 0x89 && chunk[1] === 0x50 && chunk[2] === 0x4e && chunk[3] === 0x47;
      let cv;
      if(isPng){
        const blobUrl = URL.createObjectURL(new Blob([chunk], { type: 'image/png' }));
        cv = await curLoadImageToCanvas(blobUrl);
        URL.revokeObjectURL(blobUrl);
      } else {
        cv = await curDibToCanvas(chunk);
      }
      if(!best || cv.width > best.cv.width){
        const hotX = Math.max(0, Math.min(31, Math.round(hx * 32 / Math.max(1, cv.width))));
        const hotY = Math.max(0, Math.min(31, Math.round(hy * 32 / Math.max(1, cv.height))));
        best = { cv, hotX, hotY };
      }
    }
    return best;
  }
  async function curParseAniBytes(bytes){
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const dec = new TextDecoder();
    if(dec.decode(bytes.subarray(0, 4)) !== 'RIFF' || dec.decode(bytes.subarray(8, 12)) !== 'ACON') throw new Error('无效 .ani 文件');
    let delayMs = 260, hotX = 16, hotY = 16;
    const frames = [];
    let pos = 12;
    while(pos + 8 <= bytes.length){
      const id = dec.decode(bytes.subarray(pos, pos + 4));
      const sz = dv.getUint32(pos + 4, true);
      const body = bytes.subarray(pos + 8, pos + 8 + sz);
      if(id === 'anih' && body.length >= 32){
        const jif = new DataView(body.buffer, body.byteOffset, body.byteLength).getUint32(28, true);
        if(jif > 0) delayMs = Math.max(60, Math.round(jif * 1000 / 60));
      } else if(id === 'LIST' && body.length >= 4 && dec.decode(body.subarray(0, 4)) === 'fram'){
        let fp = 4;
        const fdv = new DataView(body.buffer, body.byteOffset, body.byteLength);
        while(fp + 8 <= body.length){
          const fid = dec.decode(body.subarray(fp, fp + 4));
          const fsz = fdv.getUint32(fp + 4, true);
          if(fid === 'icon'){
            const parsed = await curParseCurBytes(body.subarray(fp + 8, fp + 8 + fsz));
            if(parsed){ frames.push(parsed.cv); hotX = parsed.hotX; hotY = parsed.hotY; }
          }
          fp += 8 + fsz + (fsz & 1);
        }
      }
      pos += 8 + sz + (sz & 1);
    }
    return { frames, hotX, hotY, delayMs };
  }
  function curGuessRoleFromName(name){
    const n = String(name || '').toLowerCase();
    if(/(appstart|progress|working|half-busy)/.test(n)) return 'AppStarting';
    if(/(busy|wait|watch|clock)/.test(n)) return 'Wait';
    if(/(unavail|forbidden|no-drop|not-allowed|^no\.)/.test(n)) return 'Unavailable';
    if(/(link|hand|pointer)/.test(n)) return 'Hand';
    if(/(text|ibeam|xterm)/.test(n)) return 'IBeam';
    if(/(normal|arrow|default|left_ptr)/.test(n)) return 'Arrow';
    return null;
  }
  async function curImportCursorFiles(fileList){
    const msgEl = document.getElementById('curPackParseMsg');
    if(!fileList || !fileList.length) return;
    msgEl.textContent = '⏳ 正在解析皮肤文件（支持 .zip / .cur / .ani / PNG）…';
    const items = [];
    let inferredName = '';
    for(const f of Array.from(fileList)){
      const low = f.name.toLowerCase();
      if(low.endsWith('.zip')){
        if(!inferredName) inferredName = f.name.replace(/(_windows_cursorpack|_cursorpack|\.zip)$/i, '').replace(/[_-]+/g, ' ').trim();
        const extracted = await curExtractZipFiles(await f.arrayBuffer());
        for(const ex of extracted){
          const el = ex.name.toLowerCase();
          if(el.endsWith('.cur') || el.endsWith('.ani') || /\.(png|webp|gif|jpg|jpeg)$/.test(el)) items.push(ex);
        }
      } else {
        if(!inferredName) inferredName = f.name.replace(/\.(cur|ani|png|webp|gif|jpg|jpeg)$/i, '').trim();
        items.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
      }
    }
    if(!items.length){ msgEl.textContent = '⚠️ 未在所选文件中找到 .cur / .ani / PNG 光标素材'; return; }
    const nextSlots = {};
    let fallbackIdx = 0;
    const roleOrder = ['Arrow', 'Hand', 'IBeam', 'Wait', 'AppStarting', 'Unavailable'];
    for(const it of items){
      const base = it.name.split('/').pop() || it.name;
      const low = base.toLowerCase();
      let role = curGuessRoleFromName(base);
      if(!role){
        while(fallbackIdx < roleOrder.length && nextSlots[roleOrder[fallbackIdx]]) fallbackIdx++;
        role = roleOrder[Math.min(fallbackIdx++, roleOrder.length - 1)];
      }
      if(low.endsWith('.ani')){
        const parsed = await curParseAniBytes(it.bytes);
        if(parsed.frames.length){
          nextSlots[role] = { frames: parsed.frames.map(cv=>({ img: cv })), hotX: parsed.hotX, hotY: parsed.hotY, bgTol: 0, delayMs: parsed.delayMs, activeFrame: 0 };
        }
      } else if(low.endsWith('.cur')){
        const parsed = await curParseCurBytes(it.bytes);
        if(parsed){
          nextSlots[role] = { frames: [{ img: parsed.cv }], hotX: parsed.hotX, hotY: parsed.hotY, bgTol: 0, delayMs: 260, activeFrame: 0 };
        }
      } else {
        const mime = low.endsWith('.jpg') || low.endsWith('.jpeg') ? 'image/jpeg' : (low.endsWith('.webp') ? 'image/webp' : (low.endsWith('.gif') ? 'image/gif' : 'image/png'));
        const dataUrl = await new Promise((res, rej)=>{
          const fr = new FileReader();
          fr.onload = ()=>res(String(fr.result || ''));
          fr.onerror = ()=>rej(new Error('图片读取失败'));
          fr.readAsDataURL(new Blob([it.bytes], { type: mime }));
        });
        const cv = await curLoadImageToCanvas(dataUrl);
        let autoTol = 0;
        try {
          const probe = curRenderSourceToCanvas(cv, 32, 0).getContext('2d').getImageData(0, 0, 32, 32).data;
          if(probe[3] > 240) autoTol = CURSOR_STUDIO_CONFIG.meta.auto_bg_tolerance;
        } catch {}
        const meta = CUR_SLOTS.find(s=>s.role===role) || CUR_SLOTS[0];
        if(!nextSlots[role]) nextSlots[role] = { frames: [], hotX: meta.defHot[0], hotY: meta.defHot[1], bgTol: autoTol, delayMs: 260, activeFrame: 0 };
        nextSlots[role].frames.push({ img: cv });
      }
    }
    const loadedRoles = Object.keys(nextSlots);
    if(!loadedRoles.length){ msgEl.textContent = '❌ 解析失败，请确认文件为有效的 .zip / .cur / .ani 或图片'; return; }
    for(const meta of CUR_SLOTS){
      curState.slots[meta.role] = nextSlots[meta.role] || { frames: [], hotX: meta.defHot[0], hotY: meta.defHot[1], bgTol: 0, delayMs: 260, activeFrame: 0 };
    }
    curUserUploaded = true;
    curState.activeRole = nextSlots.Arrow ? 'Arrow' : loadedRoles[0];
    if(inferredName){
      const titleInp = document.getElementById('curPubTitle');
      if(titleInp && (!titleInp.value.trim() || titleInp.dataset.autoFilled === '1')){
        titleInp.value = inferredName.slice(0, 40);
        titleInp.dataset.autoFilled = '1';
      }
      document.getElementById('curThemeName').value = sanitizeAsciiThemeName(inferredName);
    }
    curRenderAll();
    curRenderUploadStrip();
    if(typeof curSaveToLocalVault === 'function') curSaveToLocalVault(inferredName || '本地导入皮肤', '本机导入');
    curRestartAnimLoop();
    const totalFrames = loadedRoles.reduce((acc, r)=>acc + curState.slots[r].frames.length, 0);
    msgEl.textContent = '✅ 解析成功！已自动载入 ' + loadedRoles.length + ' 个槽位（共 ' + totalFrames + ' 帧，含动图与热区），直接在下方填写信息即可发布赚 5% 积分！';
  }

  const titleInpEl = document.getElementById('curPubTitle');
  if(titleInpEl) titleInpEl.addEventListener('input', ()=>{ titleInpEl.dataset.autoFilled = '0'; });

  const handlePackPicked = (e)=>{
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if(!picked.length) return;
    void curImportCursorFiles(picked).catch(err=>{
      document.getElementById('curPackParseMsg').textContent = '❌ ' + (err && err.message ? err.message : String(err));
    });
  };
  const packInput = document.getElementById('curPackFileInput');
  const packImgInput = document.getElementById('curPackImgInput');
  const dropzone = document.getElementById('curPackDropzone');
  if(packInput) packInput.onchange = handlePackPicked;
  if(packImgInput) packImgInput.onchange = handlePackPicked;
  if(dropzone){
    dropzone.addEventListener('dragover', (e)=>{ e.preventDefault(); dropzone.classList.add('dragover'); });
    dropzone.addEventListener('dragleave', ()=>dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e)=>{
      e.preventDefault(); dropzone.classList.remove('dragover');
      const dropped = Array.from(e.dataTransfer?.files || []);
      if(dropped.length){
        void curImportCursorFiles(dropped).catch(err=>{ document.getElementById('curPackParseMsg').textContent = '❌ ' + (err && err.message ? err.message : String(err)); });
      }
    });
  }

  const initView = new URLSearchParams(location.search).get('view') || 'market';


  document.getElementById('curHotTopLeft').onclick = ()=>{ const s = curState.slots[curState.activeRole]; s.hotX = 2; s.hotY = 2; curRenderStage(); };
  document.getElementById('curHotPaw').onclick = ()=>{ const s = curState.slots[curState.activeRole]; s.hotX = 9; s.hotY = 2; curRenderStage(); };
  document.getElementById('curHotCenter').onclick = ()=>{ const s = curState.slots[curState.activeRole]; s.hotX = 16; s.hotY = 16; curRenderStage(); };

  document.getElementById('curBgTol').oninput = (e)=>{
    const s = curState.slots[curState.activeRole];
    s.bgTol = Number(e.target.value) || 0;
    document.getElementById('curBgTolVal').textContent = s.bgTol;
    curRenderAll();
  };
  document.getElementById('curDelayMs').onchange = (e)=>{
    const s = curState.slots[curState.activeRole];
    s.delayMs = Math.max(50, Math.min(2000, Number(e.target.value) || 260));
    curRestartAnimLoop();
  };
  document.getElementById('curPlayBtn').onclick = ()=>{
    curState.playing = !curState.playing;
    document.getElementById('curStatusMsg').textContent = curState.playing ? curT('msg_play_on') : curT('msg_play_off');
  };
  document.getElementById('curTestClickBtn').onclick = ()=>{
    curState.clickCount++;
    document.getElementById('curTestClickBtn').textContent = curT('pad_btn') + ' (' + curState.clickCount + ')';
  };
  document.getElementById('curLoadDemoBtn').onclick = curLoadOrangeCatDemo;
  document.getElementById('curClearSlotBtn').onclick = ()=>{
    const meta = CUR_SLOTS.find(s=>s.role===curState.activeRole);
    curState.slots[curState.activeRole] = { frames: [], hotX: meta.defHot[0], hotY: meta.defHot[1], bgTol: 0, delayMs: 260, activeFrame: 0 };
    curRenderAll();
  };

  document.getElementById('curFileInput').onchange = async (e)=>{
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if(!files.length) return;
    const st = curState.slots[curState.activeRole];
    try {
      for(const f of files){
        const dataUrl = await new Promise((res, rej)=>{
          const fr = new FileReader();
          fr.onload = ()=>res(String(fr.result || ''));
          fr.onerror = ()=>rej(new Error('文件读取失败'));
          fr.readAsDataURL(f);
        });
        const im = await new Promise((res, rej)=>{
          const img = new Image();
          img.onload = ()=>res(img);
          img.onerror = ()=>rej(new Error('不支持的图片格式'));
          img.src = dataUrl;
        });
        st.frames.push({ img: im });
      }
      st.activeFrame = st.frames.length - 1;
      try {
        const probe = curRenderSourceToCanvas(st.frames[0].img, 32, 0).getContext('2d').getImageData(0, 0, 32, 32).data;
        if(probe[3] > 240 && st.bgTol === 0){
          st.bgTol = CURSOR_STUDIO_CONFIG.meta.auto_bg_tolerance;
          document.getElementById('curStatusMsg').textContent = curT('msg_auto_bg');
        } else {
          document.getElementById('curStatusMsg').textContent = '✅ +' + files.length + ' (' + curSlotLabel(CUR_SLOTS.find(s=>s.role===curState.activeRole)) + ')';
        }
      } catch {}
      curRenderAll();
      if(typeof curRenderUploadStrip === 'function') curRenderUploadStrip();
      curRestartAnimLoop();
    } catch (err) {
      document.getElementById('curStatusMsg').textContent = '❌ 上传图片失败：' + (err && err.message ? err.message : String(err));
    }
  };

  document.getElementById('curExportOneBtn').onclick = ()=>{
    if(!curCanExportCurrent()) return;
    const built = curBuildSlotBinary(curState.activeRole);
    if(!built){ document.getElementById('curStatusMsg').textContent = curT('msg_empty_slot'); return; }
    curDownloadBytes(built.bytes, built.filename, 'application/octet-stream');
    document.getElementById('curStatusMsg').textContent = '✅ ' + built.filename + ' (' + (built.bytes.length/1024).toFixed(1) + ' KB)';
  };

  document.getElementById('curExportZipBtn').onclick = ()=>{
    if(!curCanExportCurrent()) return;
    const rawTheme = document.getElementById('curThemeName').value;
    const safeTheme = sanitizeAsciiThemeName(rawTheme);
    const entries = [];
    const roleMap = {};
    for(const meta of CUR_SLOTS){
      const built = curBuildSlotBinary(meta.role);
      if(!built) continue;
      entries.push({ name: built.filename, data: built.bytes });
      roleMap[meta.role] = built.filename;
    }
    if(!entries.length){
      document.getElementById('curStatusMsg').textContent = curT('msg_empty_pack');
      return;
    }
    const infText = buildInstallInf(safeTheme, roleMap);
    const readmeText = [
      '=== ' + safeTheme + ' Windows 鼠标指针皮肤包 ===',
      '由 Lilyco 免费宠物/OC 鼠标指针制作器生成：https://lilyco42.top/tools/?tool=cursor',
      '',
      '【安装步骤（Windows 10 / 11）】',
      '1. 请先右键此 ZIP 压缩包选择「全部解压缩」到任意文件夹（不要在压缩包里直接安装）。',
      '2. 打开解压后的文件夹，右键 Install.inf ->（Win11 先点「显示更多选项」）-> 点击「安装」。',
      '3. 打开「设置 -> 蓝牙和其他设备 -> 鼠标 -> 其他鼠标设置 -> 指针」。',
      '4. 在「方案」下拉列表中选择 "' + safeTheme + '"，点击「应用」和「确定」即可生效！',
      '',
      '【如何恢复默认鼠标】',
      '在「鼠标属性 -> 指针 -> 方案」下拉列表中选回「Windows 默认（系统方案）」点确定即可秒还原。',
      '',
      '【常见问题排错】',
      '- 若重启后指针变回白色：请在鼠标属性中勾选/保存一次方案，或关闭「启用指针阴影」。',
      '- 想用自家猫猫狗狗照片生成 4 动作指针图：访问 https://draw.lilyco42.top/?template=pet-cursor-normal',
      '',
    ].join('\r\n');
    const te = new TextEncoder();
    entries.push({ name: 'Install.inf', data: te.encode(infText) });
    entries.push({ name: '使用说明.txt', data: te.encode(readmeText) });
    const zipBytes = buildStoreZip(entries);
    const zipName = safeTheme + '_Windows_CursorPack.zip';
    curDownloadBytes(zipBytes, zipName, 'application/zip');
    if(curUserUploaded && typeof curSaveToLocalVault === 'function') curSaveToLocalVault(safeTheme, '已导出');
    document.getElementById('curStatusMsg').textContent = '🎉 已打包 Windows 主题：' + Object.keys(roleMap).length + ' 个光标 + Install.inf（' + (zipBytes.length/1024).toFixed(1) + ' KB）';
    if(typeof window.curOpenInstallGuide === 'function') window.curOpenInstallGuide('win', zipName, true);
  };

  document.getElementById('curExportLinuxBtn').onclick = async ()=>{
    if(!curCanExportCurrent()) return;
    const safeTheme = sanitizeAsciiThemeName(document.getElementById('curThemeName').value);
    const sizes = curGetSizes();
    const roleToXcur = {};
    for(const meta of CUR_SLOTS){
      const st = curState.slots[meta.role];
      if(!st || !st.frames.length) continue;
      const chunks = [];
      for(const sz of sizes){
        for(const fr of st.frames){
          const cv = curRenderSourceToCanvas(fr.img, sz, st.bgTol);
          const rgba = cv.getContext('2d').getImageData(0, 0, sz, sz).data;
          chunks.push({
            size: sz,
            xhot: Math.max(0, Math.min(sz - 1, Math.round(st.hotX * sz / 32))),
            yhot: Math.max(0, Math.min(sz - 1, Math.round(st.hotY * sz / 32))),
            rgba,
            delayMs: st.frames.length > 1 ? st.delayMs : 50,
          });
        }
      }
      if(chunks.length) roleToXcur[meta.role] = encodeXcursor(chunks);
    }
    const count = Object.keys(roleToXcur).length;
    if(!count){
      document.getElementById('curStatusMsg').textContent = curT('msg_empty_pack');
      return;
    }
    const tarBytes = buildLinuxXcursorTar(safeTheme, roleToXcur);
    if(typeof CompressionStream !== 'undefined'){
      const cs = new CompressionStream('gzip');
      const writer = cs.writable.getWriter();
      writer.write(tarBytes);
      writer.close();
      const gzBuf = await new Response(cs.readable).arrayBuffer();
      const gzBytes = new Uint8Array(gzBuf);
      const gzName = safeTheme + '_Linux_Xcursor.tar.gz';
      curDownloadBytes(gzBytes, gzName, 'application/gzip');
      document.getElementById('curStatusMsg').textContent = '🐧 已导出 Linux Xcursor 主题包（' + count + ' 槽位含多帧动图与软链接，' + (gzBytes.length/1024).toFixed(1) + ' KB）';
      if(typeof window.curOpenInstallGuide === 'function') window.curOpenInstallGuide('linux', gzName, true);
    } else {
      const tarName = safeTheme + '_Linux_Xcursor.tar';
      curDownloadBytes(tarBytes, tarName, 'application/x-tar');
      document.getElementById('curStatusMsg').textContent = '🐧 已导出 Linux Xcursor 主题包 (.tar，' + (tarBytes.length/1024).toFixed(1) + ' KB）';
      if(typeof window.curOpenInstallGuide === 'function') window.curOpenInstallGuide('linux', tarName, true);
    }
  };

  // === 10-Theme Store (with AI HD Pets + Category Filter) & Interactive Desktop Tutorial ===
  let curActiveThemeId = 'NanoRagdollCat';
  let curStoreCat = 'all';
  let curUserUploaded = false;
  let curProUnlocked = (function(){ try { return localStorage.getItem('lyco.cursor.pro') === '1'; } catch { return false; } })();
  // Store category pills
  document.querySelectorAll('#curStoreCatBar .cur-cat-btn').forEach(btn=>{
    btn.onclick = ()=>{
      document.querySelectorAll('#curStoreCatBar .cur-cat-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      curStoreCat = btn.dataset.curCat || 'all';
      curRenderThemeGallery();
    };
  });

  // Desktop App Install Tutorial tabs (auto-detect Linux vs Windows) + copy buttons
  function curSelectGuideTab(tabId){
    document.querySelectorAll('#curGuideTabs .cur-guide-tab').forEach(b=>{
      b.classList.toggle('active', b.dataset.guideTab === tabId);
    });
    document.querySelectorAll('#curDesktopGuide .cur-guide-pane').forEach(p=>{
      p.classList.toggle('active', p.dataset.guidePane === tabId);
    });
  }
  document.querySelectorAll('#curGuideTabs .cur-guide-tab').forEach(btn=>{
    btn.onclick = ()=>curSelectGuideTab(btn.dataset.guideTab);
  });
  if(/linux/i.test(navigator.userAgent || '') && !/android/i.test(navigator.userAgent || '')){
    curSelectGuideTab('linux-appimage');
  }
  document.querySelectorAll('#curDesktopGuide .cur-copy-btn').forEach(btn=>{
    btn.onclick = async ()=>{
      const cmd = btn.dataset.copyCmd || '';
      try {
        await navigator.clipboard.writeText(cmd);
        const orig = btn.textContent;
        btn.textContent = '✅ 已复制';
        setTimeout(()=>{ btn.textContent = orig; }, 1600);
      } catch {
        btn.textContent = '请手动复制';
      }
    };
  });

  function curMarkProUnlocked(reason){
    curProUnlocked = true;
    try { localStorage.setItem('lyco.cursor.pro', '1'); } catch {}
    const line = document.getElementById('curProBadgeLine');
    if(line) line.textContent = '🎉 ' + (reason || '已解锁全部 10 套原创动态皮肤（含 AI 精绘）+ 10 合 1 豪华打包导出权限！');
    curRenderThemeGallery();
  }

  // Only check wallet balance when a Bearer session token exists (prevents anonymous 401 console noise)
  const walletAuthHeaders = curAuthHeaders();
  if(walletAuthHeaders.Authorization){
    fetch('/api/v1/ecosystem/wallet', { credentials: 'include', headers: walletAuthHeaders })
      .then(r=>r.ok ? r.json() : null)
      .then(d=>{ if(d && (Number(d.paid_points) > 0 || Number(d.total_points) >= 10)) curMarkProUnlocked('检测到已登录付费/积分会员，已自动解锁全部 10 套原创动态皮肤导出！'); })
      .catch(()=>{});
  }

  function curCanExportCurrent(){
    if(curUserUploaded || curProUnlocked) return true;
    const meta = CURSOR_THEME_CATALOG.find(t=>t.id === curActiveThemeId);
    if(!meta || meta.tier === 'free') return true;
    curOpenPayModal('「' + meta.nameZh + '」为 Pro 主题包：¥1 尝鲜赞助即可永久解锁全部 10 套（含 AI 奶油柯基）导出 + 送 10 AI 绘图积分！');
    return false;
  }

  async function curLoadThemeById(themeId){
    const tMeta = CURSOR_THEME_CATALOG.find(t=>t.id === themeId);
    curActiveThemeId = themeId;
    curUserUploaded = false;
    curRenderThemeGallery();
    document.querySelectorAll('#curHeroDock .cur-dock-item').forEach(b=>b.classList.toggle('active', b.dataset.heroTheme === themeId));
    const osNameEl = document.getElementById('curOsActiveName');
    if(osNameEl) osNameEl.textContent = tMeta ? tMeta.nameZh : themeId;
    if(tMeta && tMeta.imageTheme){
      document.getElementById('curStatusMsg').textContent = '正在加载 96px 超清素材「' + tMeta.nameZh + '」…';
    }
    const pack = await curEnsureThemePack(themeId);
    if(curActiveThemeId !== themeId) return;
    for(const meta of CUR_SLOTS){
      const src = pack[meta.role];
      curState.slots[meta.role] = src
        ? { frames: src.frames.map(cv=>({ img: cv })), hotX: src.hotX, hotY: src.hotY, bgTol: 0, delayMs: src.delayMs, activeFrame: 0 }
        : { frames: [], hotX: meta.defHot[0], hotY: meta.defHot[1], bgTol: 0, delayMs: 260, activeFrame: 0 };
    }
    curState.activeRole = 'Arrow';
    document.getElementById('curThemeName').value = themeId.startsWith('Nano') ? themeId : ('Lilyco' + themeId);
    document.getElementById('curStatusMsg').textContent = '已切换到「' + (tMeta ? tMeta.nameZh : themeId) + '」（含多槽位与 2 帧动图）';
    curApplyI18n();
    curRenderAll();
    if(typeof curSyncHeroVisuals === 'function') curSyncHeroVisuals(tMeta ? tMeta.nameZh : themeId);
    curRestartAnimLoop();
  }

  function curRenderThemeGallery(){
    const g = document.getElementById('curThemeGallery');
    if(!g) return;
    g.innerHTML = '';
    const isEn = curLang() === 'en';
    const visible = curStoreCat === 'all'
      ? CURSOR_THEME_CATALOG
      : CURSOR_THEME_CATALOG.filter(item => item.cat === curStoreCat);
    for(const item of visible){
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'cur-theme-card' + (curActiveThemeId === item.id ? ' active' : '');
      const stageBox = document.createElement('div');
      stageBox.className = 'cur-theme-stage cur-checker';
      if(item.imageTheme && item.sprites && item.sprites.Arrow){
        const img = document.createElement('img');
        img.className = 'cur-ai-thumb';
        img.src = item.sprites.Arrow.urls[0];
        img.alt = isEn ? item.nameEn : item.nameZh;
        stageBox.appendChild(img);
      } else {
        const pack = curBuildThemePackById(item.id);
        const thumb = document.createElement('canvas');
        thumb.width = 64; thumb.height = 64;
        thumb.getContext('2d').drawImage(pack.Arrow.frames[0], 0, 0, 64, 64);
        stageBox.appendChild(thumb);
      }
      const badge = document.createElement('span');
      const unlocked = item.tier === 'free' || curProUnlocked;
      badge.className = 'cur-tier-tag' + (unlocked ? '' : ' pro');
      badge.textContent = unlocked ? (item.imageTheme ? (isEn ? 'AI Free' : 'AI 免费') : (isEn ? 'Free' : '免费')) : (isEn ? item.tagEn : item.tagZh);
      stageBox.appendChild(badge);
      const txt = document.createElement('div');
      txt.className = 'cur-theme-txt';
      txt.innerHTML = '<b></b><span class="cur-theme-desc"></span>';
      txt.querySelector('b').textContent = isEn ? item.nameEn : item.nameZh;
      txt.querySelector('.cur-theme-desc').textContent = isEn ? item.descEn : item.descZh;
      card.appendChild(stageBox); card.appendChild(txt);
      card.onclick = ()=>{
        void curLoadThemeById(item.id);
        document.getElementById('curHeroPlayground')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
      g.appendChild(card);
    }
  }

  // Mark custom uploaded images as always free to export
  const origFileHandler = document.getElementById('curFileInput').onchange;
  document.getElementById('curFileInput').onchange = async (e)=>{
    curUserUploaded = true;
    await origFileHandler(e);
  };

  function curDrawQrOnCanvas(canvas, text){
    const m = QR.encode(text);
    const n = m.length, pad = 2, cell = Math.floor(canvas.width / (n + pad*2));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#111827';
    const off = Math.floor((canvas.width - cell * n) / 2);
    for(let r=0;r<n;r++) for(let c=0;c<n;c++) if(m[r][c]) ctx.fillRect(off + c*cell, off + r*cell, cell, cell);
  }

  const payMsg = document.getElementById('curPayMsg');
  const payQr = document.getElementById('curPayQrWrap');
  const payLink = document.getElementById('curPayAlipayLink');
  const payButtons = [...document.querySelectorAll('#curPayWechatBtn, #curPayAlipayBtn')];
  const payTiers = [...document.querySelectorAll('#curPayTiers .pay-tier')];
  let checkout = null;
  let payPurpose = 'bundle';
  let payHokReference = false;
  let marketGap = null;
  let resumeMarketPreview = null;

  // Never detach a pending QR during a status check or while the intent is in flight.
  function lockOrderChanges(locked){
    payTiers.forEach(b=>b.disabled = locked);
    document.getElementById('curPayChange').disabled = locked;
    document.getElementById('curPayManualCheckBtn').disabled = locked;
  }
  function resetCheckout(){
    lockOrderChanges(false);
    clearTimeout(checkout?.timer);
    checkout = null;
    payQr.style.display = 'none';
    payLink.removeAttribute('href');
    payButtons.forEach(b=>b.disabled = false);
  }
  function curClosePayModal(){
    resetCheckout();
    document.getElementById('curPayModal').classList.remove('open');
    const resume = resumeMarketPreview;
    resumeMarketPreview = null;
    if(resume) resume();
  }
  function selectTier(btn){
    resetCheckout();
    payTiers.forEach(b=>{
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-pressed', String(b === btn));
    });
    document.getElementById('curPayWechatBtn').textContent = '微信扫码 ¥' + btn.dataset.cny;
    document.getElementById('curPayAlipayBtn').textContent = '支付宝 ¥' + btn.dataset.cny;
    const estimate = document.getElementById('curPayEstimate');
    estimate.hidden = marketGap === null;
    if(marketGap !== null){
      const leftover = Number(btn.dataset.pts) - marketGap;
      estimate.textContent = '还需 ' + marketGap + ' 积分。充值 ¥' + btn.dataset.cny + ' 后' +
        (leftover < 0 ? '仍差 ' + (-leftover) + ' 积分，不能直接下载。' :
        '，再确认下载，预计剩余 ' + leftover + ' 积分。');
    }
    payMsg.textContent = '本次充值 ' + btn.dataset.pts + ' 积分，到账后由你确认使用。';
  }
  function curOpenPayModal(msg, purpose = 'bundle', shortfall = 10, hokSource = false){
    payPurpose = purpose;
    marketGap = purpose === 'market' && Number.isInteger(shortfall) && shortfall > 0 ? shortfall : null;
    resumeMarketPreview = null;
    payHokReference = purpose === 'ai' && hokSource;
    payTiers.forEach(b=>b.disabled = false);
    document.getElementById('curPayModal').classList.add('open');
    document.getElementById('curPayLoginRow').style.display = 'none';
    document.getElementById('curPayTitle').textContent = purpose === 'ai' ? '充值后继续定制' :
      purpose === 'market' ? '充值后返回皮肤商店' : '解锁 10 套原创皮肤 + AI 积分';
    document.getElementById('curPayReason').textContent = msg || '选择充值金额，解锁原创合集和双端打包。';
    selectTier(payTiers.find(b=>Number(b.dataset.pts) >= shortfall) || payTiers[0]);
  }
  document.getElementById('curOpenPayBtn').onclick = ()=>curOpenPayModal();
  document.getElementById('curPayCloseBtn').onclick = curClosePayModal;
  document.getElementById('curPayModal').addEventListener('click', (e)=>{ if(e.target.id === 'curPayModal') curClosePayModal(); });
  async function changeOrder(nextTier){
    const order = checkout;
    if(order){
      if(!order.number || order.checking) return;
      payMsg.textContent = '正在核验原订单，请稍候…';
      const state = await checkPayment(order);
      if(order !== checkout || state !== 'pending') return;
      if(!window.confirm('原订单仍可付款。只有在确认尚未付款时才切换，切换后请勿使用旧订单。继续吗？')) return;
    }
    if(nextTier) selectTier(nextTier);
    else resetCheckout();
    if(order) payMsg.textContent = '原订单未取消。如已支付，请勿再次付款。';
  }
  payTiers.forEach(btn=>btn.onclick = ()=>{
    if(!btn.classList.contains('active')) void changeOrder(btn);
  });

  async function walletPost(path, body){
    const r = await fetch('/wallet-api/api/payments/' + path, {
      method: 'POST', credentials: 'include',
      headers: curAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body), signal: AbortSignal.timeout(15000),
    });
    const d = await r.json().catch(()=>({}));
    if(r.status === 401) throw Object.assign(new Error('请先登录 Lilyco 账号再支付。'), { login: true });
    if(!r.ok || d.ok !== true) throw new Error(d.message || '钱包暂不可用，请稍后重试。');
    return d;
  }

  async function checkPayment(order){
    if(!order?.number || order !== checkout || order.checking) return;
    clearTimeout(order.timer);
    order.checking = true;
    lockOrderChanges(true);
    let state;
    try {
      const d = await walletPost(order.method + '/orders/' + encodeURIComponent(order.number) + '/check', {});
      if(order !== checkout) return;
      if(d.order_no !== order.number) throw new Error('订单号不匹配');
      if(d.status === 'paid'){
        resetCheckout();
        payButtons.forEach(b=>b.disabled = true);
        payTiers.forEach(b=>b.disabled = true);
        document.getElementById('curPayEstimate').hidden = true;
        curMarkProUnlocked('积分已到账，已解锁 10 套原创皮肤与合集导出。');
        payMsg.textContent = order.pts + ' 积分已到账。' + (payPurpose === 'ai' ? '关闭后点击生成，使用当前参考图。' :
          payPurpose === 'market' ? '关闭后请重新点击下载。' : '现在可以导出原创合集。');
        if(payPurpose === 'ai') document.getElementById('curAiJobStatus').textContent = payMsg.textContent;
        return;
      }
      if(['closed','refunded','cancelled','failed'].includes(d.status)){
        resetCheckout();
        payMsg.textContent = '订单未完成，请到钱包查看状态。';
        return;
      }
      if(d.status !== 'pending') throw new Error('暂时无法确认订单状态。');
      state = 'pending';
      payMsg.textContent = '等待付款，到账后自动更新。已支付请勿重复付款。';
    } catch(err){
      if(order !== checkout) return;
      payMsg.textContent = '暂未核验到账，请勿重复付款。' + err.message;
      if(err.login){
        document.getElementById('curPayLoginRow').style.display = 'block';
        return;
      }
    } finally {
      order.checking = false;
      if(checkout === order) lockOrderChanges(false);
    }
    if(Date.now() < order.until) order.timer = setTimeout(()=>checkPayment(order), 5000);
    else payMsg.textContent = '自动查询已暂停，请手动核验到账。';
    return state;
  }
  document.getElementById('curPayManualCheckBtn').onclick = ()=>checkPayment(checkout);

  async function startPayment(method){
    if(checkout) return;
    const tier = payTiers.find(b=>b.classList.contains('active')).dataset;
    const source = payPurpose === 'ai' && payHokReference ? 'hok' : payPurpose;
    const order = { method, pts: Number(tier.pts), fen: Number(tier.fen) };
    checkout = order;
    lockOrderChanges(true);
    payButtons.forEach(b=>b.disabled = true);
    payMsg.textContent = '正在创建订单…';
    document.getElementById('curPayLoginRow').style.display = 'none';
    try {
      const wx = method === 'wechat';
      const d = await walletPost(method + '/intents', {
        product: 'points_topup', amount_fen: order.fen,
        ...(!wx ? { amount_cny: Number(tier.cny) } : {}),
        reference: (wx ? 'cur_wx_' : 'cur_ap_') + source + '_' + crypto.randomUUID(),
      });
      if(order !== checkout) return;
      if(!d.order_no || (d.amount_fen ?? d.amount_cny * 100) !== order.fen || d.points_credit !== order.pts)
        throw new Error('订单金额或积分不匹配，请勿付款。');
      const canvas = document.getElementById('curPayQrCanvas');
      canvas.hidden = !wx;
      payLink.hidden = wx;
      if(wx){
        if(!d.code_url?.startsWith('weixin://wxpay/')) throw new Error('收款码无效');
        curDrawQrOnCanvas(canvas, d.code_url);
      } else {
        const url = new URL(d.payment_url);
        if(url.protocol !== 'https:' || !url.hostname.endsWith('.alipay.com')) throw new Error('收银台地址无效');
        payLink.href = url.href;
        window.open(url.href, '_blank', 'noopener,noreferrer');
      }
      order.number = d.order_no;
      lockOrderChanges(false);
      order.until = Date.now() + 600000;
      document.getElementById('curPayQrText').textContent = (wx ? '微信扫码' : '支付宝') + ' ¥' + tier.cny + ' · 到账 ' + order.pts + ' 积分';
      payQr.style.display = 'block';
      payMsg.textContent = '正在等待付款，保留本页即可自动核验。';
      order.timer = setTimeout(()=>checkPayment(order), 3000);
    } catch(err){
      if(order !== checkout) return;
      resetCheckout();
      if(err.login) document.getElementById('curPayLoginRow').style.display = 'block';
      payMsg.textContent = err.message;
    }
  }
  document.getElementById('curPayWechatBtn').onclick = ()=>startPayment('wechat');
  document.getElementById('curPayAlipayBtn').onclick = ()=>startPayment('alipay');

  document.getElementById('curPayChange').onclick = ()=>changeOrder(null);

  // Export ALL 10 themes (including 2 AI HD pets + 8 animated themes) in one mega ZIP!
  document.getElementById('curExportAll8Btn').onclick = async ()=>{
    if(!curProUnlocked){
      curOpenPayModal('「10 合 1 豪华全套打包（含 2 套 AI 精绘 + 8 套原创 Win + Linux 双端主题）」：¥1 尝鲜赞助即可永久解锁！');
      return;
    }
    document.getElementById('curStatusMsg').textContent = '⏳ 正在打包 10 套 Win + Linux 双端豪华合集（含 AI 96px 超清萌宠）…';
    const te = new TextEncoder();
    const entries = [];
    const sizes = curGetSizes();
    for(const item of CURSOR_THEME_CATALOG){
      const safe = item.id.startsWith('Nano') ? item.id : ('Lilyco' + item.id);
      const pack = await curEnsureThemePack(item.id);
      const roleMap = {};
      const roleToXcur = {};
      for(const meta of CUR_SLOTS){
        const st = pack[meta.role];
        if(!st || !st.frames.length) continue;
        const buildSizeFrames = (cv)=>sizes.map(sz=>{
          const rcv = curRenderSourceToCanvas(cv, sz, 0);
          return { size: sz, xhot: Math.round(st.hotX * sz / 32), yhot: Math.round(st.hotY * sz / 32), rgba: rcv.getContext('2d').getImageData(0, 0, sz, sz).data };
        });
        const isAnim = st.frames.length > 1;
        const fname = meta.fileBase + (isAnim ? '.ani' : '.cur');
        const bin = isAnim
          ? encodeAni(st.frames.map(cv=>({ delayMs: st.delayMs, sizeFrames: buildSizeFrames(cv) })))
          : encodeCur(buildSizeFrames(st.frames[0]));
        entries.push({ name: 'Windows/' + safe + '/' + fname, data: bin });
        roleMap[meta.role === 'Unavailable' ? 'No' : meta.role] = fname;
        const xChunks = [];
        for(const sz of sizes) for(const cv of st.frames){
          const rcv = curRenderSourceToCanvas(cv, sz, 0);
          xChunks.push({ size: sz, xhot: Math.round(st.hotX * sz / 32), yhot: Math.round(st.hotY * sz / 32), rgba: rcv.getContext('2d').getImageData(0, 0, sz, sz).data, delayMs: isAnim ? st.delayMs : 50 });
        }
        roleToXcur[meta.role] = encodeXcursor(xChunks);
      }
      entries.push({ name: 'Windows/' + safe + '/Install.inf', data: te.encode(buildInstallInf(safe, roleMap)) });
      entries.push({ name: 'Linux/' + safe + '_Linux_Xcursor.tar', data: buildLinuxXcursorTar(safe, roleToXcur) });
    }
    entries.push({ name: 'README_使用说明.txt', data: te.encode('=== Lilyco 10合1 原创动态鼠标皮肤豪华合集（含 Google AI 精绘） ===\r\nWindows：进入 Windows/<主题名>/ 右键 Install.inf 点安装，再到鼠标属性切换；或下载 Lilyco Cursor Studio (.msi) 一键切换。\r\nLinux：解压 Linux/<主题名>_Linux_Xcursor.tar 到 ~/.local/share/icons/ 并软链至 ~/.icons/ 即可；或用 AppImage 一键切换。\r\n桌面端下载：https://github.com/lilyco-42/lilyco-cursor-studio/releases/latest\r\nAI 来图定制：https://draw.lilyco42.top/?template=pet-cursor-normal\r\n') });
    const megaZip = buildStoreZip(entries);
    curDownloadBytes(megaZip, 'Lilyco_10in1_All_Pet_Cursors_Win_Linux.zip', 'application/zip');
    document.getElementById('curStatusMsg').textContent = '🎉 已导出 10 合 1 豪华双端合集（' + (megaZip.length/1024/1024).toFixed(2) + ' MB，含 10 套 Win + 10 套 Linux）！';
  };

  document.getElementById('curLoadDemoBtn').onclick = ()=>{ void curLoadThemeById('OrangeCat'); };
  if(typeof curInitHeroShowcase === 'function') curInitHeroShowcase(curLoadThemeById, curSetCursorView);
  void curLoadThemeById('NanoRagdollCat');

  // === Serverless AI Cursor Generator (VIP Queue + Multi-PEM SSH + GCloud Overflow) & 5% Royalty Community Market ===
  function curAuthHeaders(extra){
    const h = Object.assign({}, extra || {});
    try {
      const tok = localStorage.getItem('lilyco42_wallet_session') || localStorage.getItem('lilyco_sub_token') || '';
      if(tok && !/\s/.test(tok)) h['Authorization'] = 'Bearer ' + tok;
    } catch {}
    return h;
  }

  let curAiRefB64 = '';
  let curHokReference = false;
  let refRequest = 0;
  let refPending = false;
  let generationBusy = false;
  function setRefPending(value){
    refPending = value;
    document.getElementById('curAiGenBtn').disabled = value || generationBusy;
  }
  function beginReference(){
    setRefPending(true);
    document.getElementById('curAiRefClearBtn').style.display = 'inline-flex';
    document.querySelectorAll('.cur-hok-skin.active').forEach(b=>b.classList.remove('active'));
    return ++refRequest;
  }
  function failReference(seq){
    if(seq !== refRequest) return;
    document.getElementById('curAiRefClearBtn').click();
    document.getElementById('curAiJobStatus').textContent = '参考图载入失败，已清空图片，请重新选择。';
  }
  async function curApplyRefDataUrl(seq, dataUrl, labelName, autoPrompt, fromHok = false){
    if(seq !== refRequest) return false;
    const stEl = document.getElementById('curAiJobStatus');
    const img = await new Promise((res, rej)=>{
      const i = new Image();
      if(/^https?:\/\//i.test(dataUrl) || dataUrl.startsWith('/')) i.crossOrigin = 'anonymous';
      const timer = setTimeout(()=>rej(new Error('载入参考图超时')), 12000);
      i.onload = ()=>{ clearTimeout(timer); res(i); };
      i.onerror = ()=>{ clearTimeout(timer); rej(new Error('图片无法载入')); };
      i.src = dataUrl;
    });
    if(seq !== refRequest) return false;
    const maxDim = 512;
    const sc = Math.min(1, maxDim / Math.max(img.width, img.height));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(img.width * sc));
    cv.height = Math.max(1, Math.round(img.height * sc));
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    curAiRefB64 = cv.toDataURL('image/jpeg', 0.88);
    curHokReference = fromHok;
    const th = document.getElementById('curAiRefThumb');
    th.src = curAiRefB64; th.style.display = 'block';
    const refSvg = document.querySelector('#curAiRefCard .cur-ref-icon svg');
    if(refSvg) refSvg.style.display = 'none';
    const refTitle = document.getElementById('curAiRefTitle');
    if(refTitle) refTitle.textContent = '已就绪 · ' + (labelName || '参考图') + ' (' + cv.width + '×' + cv.height + ')';
    document.getElementById('curAiRefClearBtn').style.display = 'inline-flex';
    if(autoPrompt){
      const pinp = document.getElementById('curAiPrompt');
      if(pinp && (fromHok || !pinp.value.trim())) pinp.value = fromHok ? autoPrompt : (autoPrompt + '，严格按参考图发色瞳色服饰画 Q 版贴纸风动态鼠标');
    }
    stEl.textContent = '✅ 参考图已就绪（' + (labelName || '剪贴板图片') + ' · ' + cv.width + '×' + cv.height + '），点击「生成 4 动作皮肤」即可锁定角色特征出套！';
    setRefPending(false);
    return true;
  }
  async function curLoadAiRefFile(file){
    const stEl = document.getElementById('curAiJobStatus');
    if(!file) return;
    const seq = beginReference();
    stEl.textContent = '⏳ 正在读取参考图…';
    try {
      const dataUrl = await new Promise((res, rej)=>{
        const fr = new FileReader();
        fr.onload = ()=>res(String(fr.result || ''));
        fr.onerror = ()=>rej(new Error('文件读取失败'));
        fr.readAsDataURL(file);
      });
      await curApplyRefDataUrl(seq, dataUrl, file.name || '剪贴板图片', '');
    } catch (err) {
      failReference(seq);
    }
  }
  // Receive one-click screenshots & right-clicked images from Lilyco Cursor Clipper extension
  window.addEventListener('message', (ev)=>{
    if(ev.origin !== window.location.origin) return;
    const d = ev.data;
    if(!d || d.type !== 'LILYCO_CLIPPER_REF' || !d.dataUrl) return;
    curSetCursorView('ai');
    const seq = beginReference();
    void curApplyRefDataUrl(seq, d.dataUrl, d.title ? ('插件截图：' + d.title) : '插件截图参考图', d.title || '').then(ok=>{
      if(ok && seq === refRequest) document.getElementById('curAiGenStudio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }).catch(()=>failReference(seq));
  });
  // One-click reference sheet / portrait search launcher
  document.querySelectorAll('#curRefSiteBtns .cur-site-btn').forEach(btn=>{
    btn.onclick = ()=>{
      const q = (document.getElementById('curRefSearchInput')?.value || '').trim() || 'Happy Sugar Life';
      const eq = encodeURIComponent(q);
      const site = btn.dataset.refSite;
      let url = 'https://zh.moegirl.org.cn/index.php?search=' + eq;
      if(site === 'safebooru') url = 'https://safebooru.org/index.php?page=post&s=list&tags=' + encodeURIComponent(q + ' reference_sheet');
      else if(site === 'bangumi') url = 'https://bgm.tv/subject_search/' + eq + '?cat=all';
      else if(site === 'wiki') url = 'https://commons.wikimedia.org/w/index.php?search=' + eq + '&title=Special:MediaSearch&type=image';
      window.open(url, '_blank', 'noopener,noreferrer');
    };
  });
  // Honor of Kings Official Full Hero & Skin Picker (141+ Heroes × 870+ Skins)
  let openHokPicker;
  (function initHokPicker(){
    const heroGrid = document.getElementById('curHokHeroGrid');
    const skinsWrap = document.getElementById('curHokSkinsWrap');
    const skinsGrid = document.getElementById('curHokSkinsGrid');
    const skinsTitle = document.getElementById('curHokSkinsTitle');
    const countBadge = document.getElementById('curHokCountBadge');
    const searchInp = document.getElementById('curHokSearch');
    const bodyEl = document.getElementById('curHokBody');
    const toggleBtn = document.getElementById('curHokToggleBtn');
    if(!heroGrid || !skinsGrid) return;
    const HOT_NAMES = ['少司缘','伽罗','姬小满','西施','云缨','百里守约','小乔','貂蝉','公孙离','大乔','瑶','朵莉亚','弈星','孙权','孙悟空','李白','韩信','澜','镜','安琪拉'];
    let hokHeroes = [];
    let hokLoaded = false;
    let hokRole = 'hot';
    let hokActiveId = null;

    let requestedTheme = '';
    function applyThemeSearch(){
      if(!requestedTheme) return;
      const hero = hokHeroes.filter(h=>requestedTheme.includes(h.name)).sort((a,b)=>b.name.length-a.name.length)[0];
      if(hero) searchInp.value = hero.name;
      requestedTheme = '';
    }
    document.getElementById('curHokOfferBtn').onclick = ()=>openHokPicker();
    openHokPicker = (title = '')=>{
      curSetCursorView('ai');
      bodyEl.style.display = '';
      searchInp.value = document.getElementById('curUgcSearch').value.trim();
      requestedTheme = title;
      if(hokHeroes.length){ applyThemeSearch(); renderHokHeroes(); }
      else void loadHokCatalog();
      document.getElementById('curHokPanel').scrollIntoView({block:'start'});
      searchInp.focus({ preventScroll: true });
    };
    if(toggleBtn && bodyEl){
      toggleBtn.onclick = ()=>{
        const hidden = bodyEl.style.display === 'none';
        bodyEl.style.display = hidden ? '' : 'none';
      };
    }

    function selectHokHero(h){
      hokActiveId = h.id;
      heroGrid.querySelectorAll('.cur-hok-hero').forEach(b=>b.classList.toggle('active', Number(b.dataset.heroId) === h.id));
      if(skinsWrap) skinsWrap.classList.add('show');
      if(skinsTitle) skinsTitle.textContent = '⚔️ ' + h.name + '（共 ' + h.skins.length + ' 款官方皮肤）— 点击皮肤立即设为 AI 参考图';
      skinsGrid.innerHTML = '';
      h.skins.forEach((skinName, i)=>{
        const idx = i + 1;
        const directUrl = 'https://game.gtimg.cn/images/yxzj/img201606/skin/hero-info/' + h.id + '/' + h.id + '-bigskin-' + idx + '.jpg';
        const proxyUrl = '/api/v1/tools/hok-img?url=' + encodeURIComponent(directUrl);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cur-hok-skin';
        const img = document.createElement('img');
        img.loading = 'lazy';
        img.alt = h.name + ' ' + skinName;
        img.src = directUrl;
        img.onerror = ()=>{ img.onerror = null; img.src = proxyUrl; };
        const meta = document.createElement('div');
        meta.className = 'cur-hok-skin-meta';
        meta.innerHTML = '<b></b><span>一键设为参考图 →</span>';
        meta.querySelector('b').textContent = (idx === 1 ? '原皮 · ' : '') + skinName;
        btn.appendChild(img);
        btn.appendChild(meta);
        btn.onclick = async ()=>{
          const seq = beginReference();
          btn.classList.add('active');
          const stEl = document.getElementById('curAiJobStatus');
          if(stEl) stEl.textContent = '⏳ 正在载入王者荣耀「' + h.name + ' · ' + skinName + '」官方高清皮肤参考图…';
          const promptTxt = '王者荣耀「' + h.name + ' · ' + skinName + '」，严格还原参考图发型发色、服装配饰与武器细节，日系 Q 版大头贴纸风粗描边动态鼠标指针';
          const label = '王者·' + h.name + '·' + skinName;
          try {
            await curApplyRefDataUrl(seq, directUrl, label, promptTxt, true);
          } catch {
            if(seq !== refRequest) return;
            try {
              await curApplyRefDataUrl(seq, proxyUrl, label, promptTxt, true);
            } catch {
              if(seq !== refRequest) return;
              failReference(seq);
              skinsTitle.textContent = label + ' 加载失败，请点击皮肤重试。';
              return;
            }
          }
          if(seq !== refRequest) return;
          skinsTitle.textContent = label + ' · 参考图已就绪';
          const pubTitle = document.getElementById('curPubTitle');
          if(pubTitle) pubTitle.value = '王者荣耀 ' + h.name + '·' + skinName + ' Q版动态鼠标皮肤';
          const pubTags = document.getElementById('curPubTags');
          if(pubTags) pubTags.value = '王者荣耀, ' + h.name + ', ' + skinName + ', 游戏角色';
          document.getElementById('curAiGenStudio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
        skinsGrid.appendChild(btn);
      });
    }

    function renderHokHeroes(){
      const q = (searchInp?.value || '').trim().toLowerCase();
      let list = hokHeroes;
      if(q){
        list = hokHeroes.filter(h=>h.name.toLowerCase().includes(q) || h.title.toLowerCase().includes(q) || h.skins.some(s=>s.toLowerCase().includes(q)));
      } else if(hokRole === 'hot'){
        const byName = new Map(hokHeroes.map(h=>[h.name, h]));
        list = HOT_NAMES.map(n=>byName.get(n)).filter(Boolean);
      } else if(hokRole !== 'all'){
        const rNum = Number(hokRole);
        list = hokHeroes.filter(h=>h.role === rNum || h.role2 === rNum);
      }
      if(!list.some(h=>h.id === hokActiveId)) skinsWrap.classList.remove('show');
      heroGrid.innerHTML = '';
      if(!list.length){
        heroGrid.innerHTML = '<div style="font-size:12.5px;color:var(--sub);grid-column:1/-1;padding:10px 4px">没有匹配的王者荣耀英雄或皮肤，换个关键词试试。</div>';
        return;
      }
      list.forEach(h=>{
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cur-hok-hero' + (hokActiveId === h.id ? ' active' : '');
        btn.dataset.heroId = String(h.id);
        btn.title = h.name + '（' + h.skins.length + ' 款皮肤）';
        const img = document.createElement('img');
        img.loading = 'lazy';
        img.alt = h.name;
        img.src = 'https://game.gtimg.cn/images/yxzj/img201606/heroimg/' + h.id + '/' + h.id + '.jpg';
        const sp = document.createElement('span');
        sp.textContent = h.name;
        btn.appendChild(img);
        btn.appendChild(sp);
        btn.onclick = ()=>selectHokHero(h);
        heroGrid.appendChild(btn);
      });
      if(list.length === 1 || (list.length && !skinsWrap.classList.contains('show'))) selectHokHero(list[0]);
    }

    async function loadHokCatalog(){
      if(hokLoaded) return;
      hokLoaded = true;
      try {
        const r = await fetch('/api/v1/tools/hok-heroes');
        const d = await r.json();
        if(d && d.ok && Array.isArray(d.heroes)){
          hokHeroes = d.heroes;
          applyThemeSearch();
          if(countBadge) countBadge.textContent = '已同步官方 ' + d.total_heroes + ' 英雄 · ' + d.total_skins + ' 款皮肤';
          renderHokHeroes();
        } else {
          hokLoaded = false;
          heroGrid.innerHTML = '<div style="font-size:12.5px;color:var(--sub);grid-column:1/-1;padding:10px 4px">官方英雄库暂未响应，请刷新重试。</div>';
        }
      } catch {
        hokLoaded = false;
        heroGrid.innerHTML = '<div style="font-size:12.5px;color:var(--sub);grid-column:1/-1;padding:10px 4px">加载王者荣耀官方英雄库失败，请稍后重试。</div>';
      }
    }

    document.querySelectorAll('#curHokRoleTabs .cur-cat-btn').forEach(btn=>{
      btn.onclick = ()=>{
        document.querySelectorAll('#curHokRoleTabs .cur-cat-btn').forEach(b=>b.classList.toggle('active', b === btn));
        hokRole = btn.dataset.hokRole || 'hot';
        renderHokHeroes();
      };
    });
    if(searchInp) searchInp.addEventListener('input', ()=>{ requestedTheme = ''; renderHokHeroes(); });
    void loadHokCatalog();
  })();
  // Arknights Full Operator & Skin Picker (441 Operators × 1,390 Skins via Stronghold-Protocol CDN + ArknightsGameResource)
  (function initArknightsPicker(){
    const opGrid = document.getElementById('curAkOpGrid');
    const skinsWrap = document.getElementById('curAkSkinsWrap');
    const skinsGrid = document.getElementById('curAkSkinsGrid');
    const skinsTitle = document.getElementById('curAkSkinsTitle');
    const searchInp = document.getElementById('curAkSearch');
    const countBadge = document.getElementById('curAkCountBadge');
    const toggleBtn = document.getElementById('curAkToggleBtn');
    const bodyEl = document.getElementById('curAkBody');
    if(!opGrid || !skinsWrap || !skinsGrid) return;
    let akOps = [];
    let akRole = 'hot';
    let akActiveId = null;
    let akLoaded = false;
    const AK_HOT = ['阿米娅','凯尔希','维什戴尔','W','缄默德克萨斯','德克萨斯','荒芜拉普兰德','拉普兰德','能天使','银灰','玛恩纳','史尔特尔','艾雅法拉','纯烬艾雅法拉','澄闪','逻各斯','浊心斯卡蒂','令','黍','夕','年','缪尔赛思','铃兰','妮芙'];
    if(toggleBtn && bodyEl){
      toggleBtn.onclick = ()=>{
        const hidden = bodyEl.style.display === 'none';
        bodyEl.style.display = hidden ? '' : 'none';
        toggleBtn.textContent = hidden ? '收起全干员库' : '展开全干员库';
      };
    }
    function selectAkOp(op){
      akActiveId = op.id;
      opGrid.querySelectorAll('.cur-hok-hero').forEach(b=>b.classList.toggle('active', b.dataset.opId === op.id));
      skinsWrap.classList.add('show');
      if(skinsTitle) skinsTitle.textContent = '♟️ ' + op.name + '（' + op.rarity + '★ ' + op.prof + ' · 共 ' + op.skins.length + ' 款立绘/时装）— 点击立即设为 AI 参考图';
      skinsGrid.innerHTML = '';
      op.skins.forEach((sk)=>{
        const proxyUrl = '/api/v1/tools/ak-img?url=' + encodeURIComponent(sk.portrait);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cur-hok-skin';
        const img = document.createElement('img');
        img.loading = 'lazy';
        img.alt = op.name + ' - ' + sk.name;
        img.src = sk.portrait;
        img.style.objectPosition = 'center 15%';
        const meta = document.createElement('div');
        meta.className = 'cur-hok-skin-meta';
        const bEl = document.createElement('b');
        bEl.textContent = sk.name;
        const sEl = document.createElement('span');
        sEl.textContent = '点击设为参考图 →';
        meta.appendChild(bEl);
        meta.appendChild(sEl);
        btn.appendChild(img);
        btn.appendChild(meta);
        btn.onclick = async ()=>{
          skinsGrid.querySelectorAll('.cur-hok-skin').forEach(x=>x.classList.toggle('active', x === btn));
          sEl.textContent = '载入官图中…';
          try {
            const resp = await fetch(proxyUrl);
            if(!resp.ok) throw new Error('HTTP ' + resp.status);
            const blob = await resp.blob();
            const imgUrl = URL.createObjectURL(blob);
            const loaded = await new Promise((resolve, reject)=>{
              const im = new Image();
              im.onload = ()=>resolve(im);
              im.onerror = ()=>reject(new Error('decode'));
              im.src = imgUrl;
            });
            const c = document.createElement('canvas');
            const scale = Math.min(1, 768 / Math.max(loaded.width || 1, loaded.height || 1));
            c.width = Math.max(1, Math.round(loaded.width * scale));
            c.height = Math.max(1, Math.round(loaded.height * scale));
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(loaded, 0, 0, c.width, c.height);
            URL.revokeObjectURL(imgUrl);
            aiRefDataUrl = c.toDataURL('image/jpeg', 0.9);
            const prev = document.getElementById('curAiRefPreview');
            if(prev) prev.innerHTML = '<img src="' + aiRefDataUrl + '" alt="ref">';
            const rmBtn = document.getElementById('curAiRefClearBtn');
            if(rmBtn) rmBtn.style.display = 'inline-flex';
            sEl.textContent = '✅ 已载入参考图';
          } catch {
            sEl.textContent = '直载失败，点此重试';
            return;
          }
          const promptInp = document.getElementById('curAiPrompt');
          if(promptInp){
            promptInp.value = '明日方舟 ' + op.rarity + '星干员「' + op.name + '（' + sk.name + '）」Q版可爱贴纸风鼠标指针，严格还原官图参考中的发型发色、兽耳/萨卡兹角/光环、瞳色与服装配饰';
          }
          const pubTitle = document.getElementById('curPubTitle');
          if(pubTitle) pubTitle.value = '明日方舟 ' + op.name + (sk.name && sk.name !== '默认立绘' ? '·' + sk.name : '') + ' Q版动态鼠标皮肤';
          const pubTags = document.getElementById('curPubTags');
          if(pubTags) pubTags.value = '明日方舟, ' + op.name + ', ' + op.prof + ', ' + op.rarity + '星干员';
          document.getElementById('curAiGenStudio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
        skinsGrid.appendChild(btn);
      });
    }
    function renderAkOps(){
      const q = (searchInp?.value || '').trim().toLowerCase();
      let list = akOps;
      if(q){
        list = akOps.filter(o=>o.name.toLowerCase().includes(q) || (o.en||'').toLowerCase().includes(q) || o.prof.includes(q) || o.skins.some(s=>s.name.toLowerCase().includes(q)));
      } else if(akRole === 'hot'){
        const byName = new Map(akOps.map(o=>[o.name, o]));
        list = AK_HOT.map(n=>byName.get(n)).filter(Boolean);
      } else if(akRole === '6'){
        list = akOps.filter(o=>o.rarity === 6);
      } else if(akRole !== 'all'){
        list = akOps.filter(o=>o.prof === akRole);
      }
      if(!list.some(o=>o.id === akActiveId)) skinsWrap.classList.remove('show');
      opGrid.innerHTML = '';
      if(!list.length){
        opGrid.innerHTML = '<div style="font-size:12.5px;color:var(--sub);grid-column:1/-1;padding:10px 4px">没有匹配的明日方舟干员或时装，换个关键词试试。</div>';
        return;
      }
      list.slice(0, 160).forEach(op=>{
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cur-hok-hero' + (akActiveId === op.id ? ' active' : '');
        btn.dataset.opId = op.id;
        btn.title = op.name + '（' + op.rarity + '★ ' + op.prof + ' · ' + op.skins.length + ' 款立绘/时装）';
        const img = document.createElement('img');
        img.loading = 'lazy';
        img.alt = op.name;
        img.src = op.avatar;
        const sp = document.createElement('span');
        sp.textContent = op.name;
        btn.appendChild(img);
        btn.appendChild(sp);
        btn.onclick = ()=>selectAkOp(op);
        opGrid.appendChild(btn);
      });
      if(list.length === 1 || (list.length && !skinsWrap.classList.contains('show'))) selectAkOp(list[0]);
    }
    async function loadAkCatalog(){
      if(akLoaded) return;
      akLoaded = true;
      try {
        const r = await fetch('/api/v1/tools/arknights-operators');
        const d = await r.json();
        if(d && Array.isArray(d.operators)){
          akOps = d.operators;
          if(countBadge) countBadge.textContent = '已同步官方 ' + d.count + ' 干员 · ' + d.skin_count + ' 款立绘/时装';
          renderAkOps();
        } else {
          akLoaded = false;
          opGrid.innerHTML = '<div style="font-size:12.5px;color:var(--sub);grid-column:1/-1;padding:10px 4px">明日方舟干员库暂未响应，请刷新重试。</div>';
        }
      } catch {
        akLoaded = false;
        opGrid.innerHTML = '<div style="font-size:12.5px;color:var(--sub);grid-column:1/-1;padding:10px 4px">加载明日方舟干员图鉴失败，请稍后重试。</div>';
      }
    }
    document.querySelectorAll('#curAkRoleTabs .cur-cat-btn').forEach(btn=>{
      btn.onclick = ()=>{
        document.querySelectorAll('#curAkRoleTabs .cur-cat-btn').forEach(b=>b.classList.toggle('active', b === btn));
        akRole = btn.dataset.akRole || 'hot';
        renderAkOps();
      };
    });
    if(searchInp) searchInp.addEventListener('input', ()=>renderAkOps());
    void loadAkCatalog();
  })();
  document.getElementById('curAiRefInput').onchange = (e)=>{
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if(file) void curLoadAiRefFile(file);
  };
  const aiBoxEl = document.getElementById('curAiGenStudio');
  if(aiBoxEl){
    aiBoxEl.addEventListener('dragover', (e)=>{ e.preventDefault(); aiBoxEl.classList.add('dragover'); });
    aiBoxEl.addEventListener('dragleave', ()=>aiBoxEl.classList.remove('dragover'));
    aiBoxEl.addEventListener('drop', (e)=>{
      e.preventDefault(); aiBoxEl.classList.remove('dragover');
      const file = Array.from(e.dataTransfer?.files || []).find(f=>/^image\//i.test(f.type) || /\.(png|jpe?g|webp|gif)$/i.test(f.name));
      if(file) void curLoadAiRefFile(file);
    });
  }
  document.addEventListener('paste', (e)=>{
    const panel = document.getElementById('panel-cursor');
    if(!panel || !panel.classList.contains('active')) return;
    const files = Array.from(e.clipboardData?.files || []).filter(f=>/^image\//i.test(f.type));
    if(!files.length) return;
    const activePane = document.querySelector('.cur-view-pane.active')?.dataset?.curPane || 'ai';
    if(activePane === 'ai'){
      e.preventDefault();
      void curLoadAiRefFile(files[0]);
    } else if(activePane === 'upload'){
      e.preventDefault();
      void curImportCursorFiles(files).catch(err=>{ document.getElementById('curPackParseMsg').textContent = '❌ ' + (err && err.message ? err.message : String(err)); });
    }
  });
  document.getElementById('curAiRefClearBtn').onclick = ()=>{
    ++refRequest;
    setRefPending(false);
    document.querySelectorAll('.cur-hok-skin.active').forEach(b=>b.classList.remove('active'));
    curAiRefB64 = '';
    curHokReference = false;
    document.getElementById('curAiRefThumb').style.display = 'none';
    const refSvg = document.querySelector('#curAiRefCard .cur-ref-icon svg');
    if(refSvg) refSvg.style.display = '';
    const refTitle = document.getElementById('curAiRefTitle');
    if(refTitle) refTitle.textContent = '上传宠物或角色参考图（可选 · 保持角色一致推荐）';
    document.getElementById('curAiRefClearBtn').style.display = 'none';
    document.getElementById('curAiJobStatus').textContent = '';
  };

  async function curRefreshClusterStatus(){
    const box = document.getElementById('curClusterPills');
    if(!box) return;
    try {
      const r = await fetch('/api/v1/cursors/workers/status', { credentials: 'include' });
      const d = await r.json();
      if(!r.ok || !d.ok) throw new Error('offline');
      const ready = d.ssh_pool_online > 0 || d.gcloud_overflow_ready;
      const waitTxt = d.queued_jobs > 0 ? (' · 当前排队 ' + d.queued_jobs) : ' · 约 35 秒出套';
      box.innerHTML = '<span class="cur-quiet-status ' + (ready ? 'ok' : '') + '"><span class="cur-eyebrow-dot"></span> ' + (ready ? ('AI 引擎在线' + waitTxt) : '算力弹性唤醒中') + '</span>';
      document.getElementById('curGenRate').textContent = document.getElementById('curHokRate').textContent = '标准 ' + d.standard_gen_cost + ' 积分/套，VIP ' + d.vip_gen_cost + ' 积分/套';
      const vipHint = document.getElementById('curVipTierHint');
      if(vipHint) vipHint.textContent = 'VIP 优先通道 · ' + d.vip_gen_cost + ' 积分/套（标准 ' + d.standard_gen_cost + ' 积分，失败全额退 · 创作者享 ' + d.royalty_percent + '% 分成）';
    } catch {
      box.innerHTML = '<span class="cur-quiet-status">AI 引擎待连接</span>';
    }
  }

  async function curApplyGeneratedSlots(slotsObj, themeLabel){
    const decoded = {};
    for(const meta of CUR_SLOTS){
      const s = slotsObj[meta.role];
      const list = s && (Array.isArray(s.frames_b64) && s.frames_b64.length ? s.frames_b64 : (Array.isArray(s.frames) && s.frames.length ? s.frames : null));
      if(list){
        const imgs = await Promise.all(list.map(b64 => curLoadImageToCanvas(b64.startsWith('data:') ? b64 : ('data:image/png;base64,' + b64))));
        decoded[meta.role] = {
          frames: imgs.map(cv=>({ img: cv })),
          hotX: Number(s.hotX ?? meta.defHot[0]),
          hotY: Number(s.hotY ?? meta.defHot[1]),
          bgTol: 0,
          delayMs: Number(s.delayMs) || 340,
          activeFrame: 0,
        };
      } else {
        decoded[meta.role] = { frames: [], hotX: meta.defHot[0], hotY: meta.defHot[1], bgTol: 0, delayMs: 320, activeFrame: 0 };
      }
    }
    if(!decoded.Arrow?.frames.length) throw new Error('皮肤缺少箭头，未替换当前作品');
    Object.assign(curState.slots, decoded);
    curUserUploaded = true;
    curState.activeRole = 'Arrow';
    if(themeLabel) document.getElementById('curThemeName').value = sanitizeAsciiThemeName(themeLabel);
    curRenderAll();
    if(typeof curRenderUploadStrip === 'function') curRenderUploadStrip();
    curRestartAnimLoop();
  }

  document.getElementById('curAiGenBtn').onclick = async ()=>{
    if(refPending || generationBusy) return;
    const prompt = (document.getElementById('curAiPrompt').value || '').trim();
    const style = document.getElementById('curAiStyle').value;
    const stEl = document.getElementById('curAiJobStatus');
    if(prompt.length < 2){
      stEl.textContent = '⚠️ 请先输入角色或宠物描述（至少 2 个字）';
      return;
    }
    const btn = document.getElementById('curAiGenBtn');
    const hokSource = curHokReference;
    generationBusy = true;
    btn.disabled = true;
    stEl.textContent = '⏳ 正在提交至 Serverless VIP 优先队列…';
    try {
      const r = await fetch('/api/v1/cursors/jobs', {
        method: 'POST',
        credentials: 'include',
        headers: curAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ prompt, style, reference_image_b64: curAiRefB64 }),
      });
      const d = await r.json().catch(()=>({}));
      if(r.status === 401){
        stEl.innerHTML = '🔑 请先 <a href="/#/login" target="_blank" rel="noopener" style="color:var(--acc);font-weight:800">在新窗口登录 →</a> 登录后回到本页点击生成，无需重选参考图。';
        return;
      }
      if(r.status === 402){
        stEl.textContent = '🪙 ' + (d.message || '积分不足，请先充值积分');
        curOpenPayModal(d.message || '积分不足，充值后再确认生成。', 'ai', d.required - d.available, hokSource);
        return;
      }
      if(!r.ok || !d.ok){
        stEl.textContent = '❌ ' + (d.message || '提交任务失败');
        return;
      }
      const tierBadge = d.tier === 'vip' ? '⚡ VIP 优先插队通道' : '📋 标准队列';
      stEl.textContent = tierBadge + ' · 已入队（第 ' + d.queue_position + ' 位，消耗 ' + d.cost_points + ' 积分），已自动记入「我的皮肤」，可放心切换页面…';
      void curLoadMyVault();

      for(let i = 0; i < 65; i++){
        await new Promise(res=>setTimeout(res, 2500));
        const pr = await fetch('/api/v1/cursors/jobs/' + encodeURIComponent(d.job_id), {
          credentials: 'include',
          headers: curAuthHeaders(),
        });
        const pd = await pr.json().catch(()=>({}));
        if(!pr.ok || !pd.ok) continue;
        if(pd.status === 'queued'){
          stEl.textContent = tierBadge + ' · 排队第 ' + pd.queue_position + ' 位，即将分配至算力引擎…';
        } else if(pd.status === 'running'){
          stEl.textContent = '⚙️ 正在并行生成 4 动作 + 自动抠图校准热区（约 25–45 秒）…';
        } else if(pd.status === 'completed' && pd.result && pd.result.slots){
          const shortTitle = prompt.slice(0, 20) || 'AI 定制皮肤';
          await curApplyGeneratedSlots(pd.result.slots, 'LilycoAI_' + Date.now().toString(36).slice(-4));
          if(typeof curSyncHeroVisuals === 'function') curSyncHeroVisuals(shortTitle);
          curSaveToLocalVault(shortTitle, 'AI 生成');
          stEl.textContent = '🎉 生成完成（耗时 ' + ((pd.result.duration_ms||0)/1000).toFixed(1) + 's）！已载入顶部桌面试滑并同步保存至「我的皮肤」。';
          document.getElementById('curPubTitle').value = shortTitle;
          const after = document.getElementById('curAiAfterActions');
          if(after){ after.classList.add('show'); after.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
          void curRefreshClusterStatus();
          void curLoadMyVault();
          return;
        } else if(pd.status === 'failed'){
          stEl.textContent = '❌ ' + (pd.error || '生成失败，消耗积分已自动全额退回');
          void curLoadMyVault();
          return;
        }
      }
      stEl.textContent = '⏳ 生成耗时较长，任务仍在云端运行，请到「我的皮肤」查看最新结果。';
      void curLoadMyVault();
    } catch (err) {
      stEl.textContent = '❌ 网络异常：' + err.message;
    } finally {
      generationBusy = false;
      btn.disabled = refPending;
    }
  };

  // Publish current editor theme to Community Marketplace (5% creator royalty!)
  document.getElementById('curPubSubmitBtn').onclick = async ()=>{
    const stEl = document.getElementById('curPubStatus');
    const title = (document.getElementById('curPubTitle').value || '').trim();
    const desc = (document.getElementById('curPubDesc').value || '').trim();
    const price = Number(document.getElementById('curPubPrice').value || 0);
    const attest = document.getElementById('curPubAttest').checked;
    const tags = (document.getElementById('curPubTags').value || '').split(/[,，\s]+/).map(s=>s.trim()).filter(Boolean).slice(0, 6);
    if(!title){ stEl.textContent = '⚠️ 请填写主题标题'; return; }
    if(!attest){ stEl.textContent = '⚠️ 请先勾选原创/合规授权声明'; return; }
    if(!curState.slots.Arrow || !curState.slots.Arrow.frames.length){
      stEl.textContent = '⚠️ 请先至少设置「正常选择」箭头槽位';
      return;
    }
    stEl.textContent = '⏳ 正在打包透明 96px 精灵并发布至社区商店…';
    const slotsPayload = {};
    for(const meta of CUR_SLOTS){
      const s = curState.slots[meta.role];
      if(!s || !s.frames.length) continue;
      slotsPayload[meta.role] = {
        frames_b64: s.frames.map(fr => curRenderSourceToCanvas(fr.img, 96, s.bgTol).toDataURL('image/png').replace(/^data:image\/png;base64,/, '')),
        hotX: s.hotX,
        hotY: s.hotY,
        delayMs: s.delayMs,
      };
    }
    const previewB64 = slotsPayload.Arrow.frames_b64[0];
    try {
      const r = await fetch('/api/v1/cursors/market/publish', {
        method: 'POST',
        credentials: 'include',
        headers: curAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title,
          description: desc || '创作者原创动态鼠标皮肤（Win + Linux 双端通用）',
          tags,
          price_points: price,
          preview_arrow_b64: previewB64,
          slots: slotsPayload,
          attest_original: true,
        }),
      });
      const d = await r.json().catch(()=>({}));
      if(r.status === 401){
        stEl.innerHTML = '🔑 请先 <a href="/#/login?redirect=%2Ftools%2F%3Ftool%3Dcursor" style="color:var(--acc);font-weight:800">登录账号 →</a> 后再发布到社区商店。';
        return;
      }
      if(!r.ok || !d.ok){
        stEl.textContent = '❌ ' + (d.message || '发布失败');
        return;
      }
      stEl.textContent = '🎉 ' + (d.message || '已发布成功！');
      document.getElementById('curPubTitle').value = '';
      document.getElementById('curPubDesc').value = '';
      void curLoadCommunityMarket();
    } catch (err) {
      stEl.textContent = '❌ 网络异常：' + err.message;
    }
  };

  let curUgcSort = 'hot';
  let curUgcSeries = '';
  let marketRequest = 0;
  let downloadBusy = false;
  const tryDialog = document.getElementById('curTryDialog');
  document.getElementById('curTryClose').onclick = ()=>tryDialog.close();
  // A market preview has only an arrow. Never combine it with the user's editor slots.
  function showMarketPreview(item, imgSrc, owned, download){
    const pad = document.getElementById('curTryPad');
    const img = pad.querySelector('img');
    const cost = document.getElementById('curTryCost');
    document.getElementById('curTryTitle').textContent = item.title;
    document.getElementById('curTryLogin').hidden = true;
    cost.textContent = owned ? (item.price_points ? '已拥有 · 免费重下' : '免费 · 无需登录') :
      '免费试滑 · 登录后点击平台即扣 ' + item.price_points + ' 积分解锁双端，已购可免费重下。';
    pad.style.cursor = 'auto';
    img.onload = ()=>{
      const arrow = curRenderSourceToCanvas(img, 32, 0);
      pad.style.cursor = 'url("' + arrow.toDataURL() + '") 2 2, auto';
    };
    img.onerror = ()=>{ img.alt = '预览图未加载'; };
    img.src = imgSrc;
    for(const os of ['Win','Linux']){
      const action = document.getElementById('curTry' + os);
      action.textContent = (os === 'Win' ? 'Windows' : 'Linux') + (owned ? (os === 'Win' ? ' .zip' : ' .tar.gz') : ' · ' + item.price_points + ' 积分');
      action.onclick = ()=>download(os);
    }
    const more = document.getElementById('curTryMore');
    more.hidden = !(item.tags?.includes('王者荣耀') || item.title.includes('王者荣耀') || curUgcSeries === '王者荣耀');
    more.onclick = ()=>{ tryDialog.close(); openHokPicker(item.title); };
    tryDialog.showModal();
  }
  async function curLoadCommunityMarket(){
    const grid = document.getElementById('curUgcGrid');
    if(!grid) return;
    const rawQ = (document.getElementById('curUgcSearch')?.value || '').trim();
    const request = ++marketRequest;
    const hok = curUgcSeries === '王者荣耀';
    document.getElementById('curHokOffer').hidden = !hok;
    const q = hok ? curUgcSeries : rawQ || curUgcSeries;
    try {
      const url = '/api/v1/cursors/market?sort=' + encodeURIComponent(curUgcSort) + (q ? ('&q=' + encodeURIComponent(q)) : '');
      const r = await fetch(url, { credentials: 'include', headers: curAuthHeaders() });
      const d = await r.json().catch(()=>({}));
      if(!r.ok || !d.ok) throw new Error(d.message || '加载失败');
      if(request !== marketRequest) return;
      if(hok && rawQ && Array.isArray(d.themes)){
        const keyword = rawQ.toLowerCase();
        d.themes = d.themes.filter(t=>[t.title,t.author_name,t.description,...(t.tags || [])].join(' ').toLowerCase().includes(keyword));
      }
      if(d.creator_summary){
        const cs = d.creator_summary;
        const line = document.getElementById('curCreatorStatsLine');
        if(line) line.textContent = '👤 我的创作者收益：已发布 ' + cs.published_count + ' 套 · 累计下载 ' + cs.total_downloads + ' 次 · 累计 5% 分成入账 +' + cs.total_royalty_earned + ' 积分！';
      }
      if(!d.themes || !d.themes.length){
        if(hok){
          grid.textContent = '没有匹配的现成作品。可换个关键词，或从上方参考图库定制。';
          return;
        }
        grid.innerHTML = '<div style="font-size:12.5px;color:var(--sub);padding:10px">暂无符合条件的社区作品 —— 成为第一位在上方发布原创鼠标皮肤、赚取 5% 积分分成的创作者吧！</div>';
        return;
      }
      grid.innerHTML = '';
      for(const item of d.themes){
        const el = document.createElement('div');
        el.className = 'cur-ugc-item';
        const imgSrc = item.preview_arrow_b64.startsWith('data:') ? item.preview_arrow_b64 : ('data:image/png;base64,' + item.preview_arrow_b64);
        const isFreeOrOwned = item.price_points === 0 || item.already_owned;
        const priceLabel = item.price_points === 0 ? '免费' : (item.already_owned ? '已拥有' : (item.price_points + ' 积分'));
        const dlBtnText = isFreeOrOwned ? 'Win 免费下载' : (item.price_points + ' 积分下载');
        el.innerHTML =
          '<div class="cur-ugc-stage cur-checker">' +
            '<img loading="lazy" alt="">' +
            '<span class="cur-ugc-price-pill ' + (isFreeOrOwned ? 'free' : 'paid') + '">' + priceLabel + '</span>' +
          '</div>' +
          '<div class="cur-ugc-body">' +
            '<h4 class="cur-ugc-title"></h4>' +
            '<div class="cur-ugc-meta"><span class="cur-ugc-author"></span><span>·</span><span>' + item.downloads_count + ' 次下载</span>' + (item.royalty_points > 0 ? ('<span>· 作者 +' + item.royalty_points + '</span>') : '') + '</div>' +
            '<div class="cur-ugc-desc"></div>' +
            '<div class="cur-ugc-actions">' +
              '<button class="cur-ugc-prev" type="button">试滑</button>' +
              '<button class="cur-ugc-dl" type="button">' + dlBtnText + '</button>' +
            '</div>' +
          '</div>';
        el.querySelector('.cur-ugc-stage img').src = imgSrc;
        el.querySelector('.cur-ugc-title').textContent = item.title;
        el.querySelector('.cur-ugc-author').textContent = '@' + item.author_name;
        el.querySelector('.cur-ugc-desc').textContent = item.description || 'Win / Linux 双端高清动态鼠标皮肤';
        const link = el.querySelector('.cur-ugc-dl');
        const preview = el.querySelector('.cur-ugc-prev');
        preview.onclick = ()=>{ if(!downloadBusy) showMarketPreview(item, imgSrc, isFreeOrOwned, download); };
        link.onclick = ()=>isFreeOrOwned ? download('Win') : preview.click();
        async function download(os){
          if(downloadBusy) return;
          downloadBusy = true;
          const fromPreview = tryDialog.open;
          const controls = [link, preview, ...tryDialog.querySelectorAll('button')];
          controls.forEach(b=>b.disabled = true);
          const feedback = fromPreview ? document.getElementById('curTryCost') : el.querySelector('.cur-ugc-desc');
          const original = feedback.textContent;
          feedback.textContent = '正在载入整套皮肤…';
          try {
            const dr = await fetch('/api/v1/cursors/market/' + encodeURIComponent(item.id) + '/download', {
              method: 'POST',
              credentials: 'include',
              headers: curAuthHeaders(), signal: AbortSignal.timeout(30000),
            });
            const dd = await dr.json().catch(()=>({}));
            if(dr.status === 401){
              feedback.textContent = original;
              if(!tryDialog.open) showMarketPreview(item, imgSrc, isFreeOrOwned, download);
              document.getElementById('curTryLogin').hidden = false;
              return;
            }
            if(dr.status === 402){
              if(fromPreview) tryDialog.close();
              feedback.textContent = original;
              curOpenPayModal('《' + item.title + '》解锁双端需 ' + item.price_points +
                ' 积分。充值不会自动购买。', 'market', dd.required - dd.available);
              if(fromPreview) resumeMarketPreview = ()=>showMarketPreview(item, imgSrc, isFreeOrOwned, download);
              return;
            }
            if(!dr.ok || !dd.ok){
              feedback.textContent = '❌ ' + (dd.message || '下载失败');
              return;
            }
            await curApplyGeneratedSlots(dd.slots, marketThemeName(item));
            if(fromPreview) tryDialog.close();
            feedback.textContent = original;
            curSyncHeroVisuals(item.title);
            document.getElementById(os === 'Linux' ? 'curExportLinuxBtn' : 'curExportZipBtn').click();
            void curLoadCommunityMarket();
          } catch (err) {
            feedback.textContent = '载入失败，请重试：' + err.message;
          } finally {
            downloadBusy = false;
            controls.forEach(b=>b.disabled = false);
          }
        }
        grid.appendChild(el);
      }
    } catch {
      if(request !== marketRequest) return;
      grid.innerHTML = '<div style="font-size:12.5px;color:var(--sub)">社区广场暂未响应，点击上方「刷新广场」重试。</div>';
    }
  }

  // === My Skins Vault: Cloud AI History + Purchased/Published + Local Backup ===
  const CUR_LOCAL_VAULT_KEY = 'lyco.cursor.local_vault_v1';
  let curVaultPollTimer = null;

  function curReadLocalVault(){
    try {
      const arr = JSON.parse(localStorage.getItem(CUR_LOCAL_VAULT_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }
  function curSaveToLocalVault(title, source){
    try {
      const arrow = curState.slots.Arrow;
      if(!arrow || !arrow.frames || !arrow.frames.length) return;
      const slots = {};
      for(const meta of CUR_SLOTS){
        const s = curState.slots[meta.role];
        if(!s || !s.frames || !s.frames.length) continue;
        slots[meta.role] = {
          frames_b64: s.frames.slice(0, 2).map(fr => curRenderSourceToCanvas(fr.img, 48, s.bgTol).toDataURL('image/png').replace(/^data:image\/png;base64,/, '')),
          hotX: s.hotX, hotY: s.hotY, delayMs: s.delayMs,
        };
      }
      const list = curReadLocalVault().filter(x => x.title !== title);
      list.unshift({
        id: 'loc_' + Date.now().toString(36),
        title: String(title || '我的鼠标皮肤').slice(0, 36),
        source: source || '本机保存',
        savedAt: Date.now(),
        preview: slots.Arrow.frames_b64[0],
        slots,
      });
      while(list.length > 6) list.pop();
      for(let tries = 0; tries < 4; tries++){
        try { localStorage.setItem(CUR_LOCAL_VAULT_KEY, JSON.stringify(list)); break; }
        catch { list.pop(); }
      }
      curRenderLocalVault();
    } catch {}
  }

  function curFmtTime(tsSecOrMs){
    const d = new Date(tsSecOrMs > 1e12 ? tsSecOrMs : tsSecOrMs * 1000);
    const pad = n => String(n).padStart(2, '0');
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function curUpdateVaultBadges(count){
    const txt = count > 0 ? String(count) : '';
    const b1 = document.getElementById('curHeroVaultBadge');
    const b2 = document.getElementById('curTabVaultBadge');
    if(b1) b1.textContent = txt;
    if(b2) b2.textContent = txt;
  }

  function curRenderLocalVault(){
    const grid = document.getElementById('curLocalVaultGrid');
    if(!grid) return;
    const list = curReadLocalVault();
    if(!list.length){
      grid.innerHTML = '<div class="cur-vault-empty" style="grid-column:1/-1"><span style="font-size:12.5px;color:var(--sub)">当前浏览器暂无本地暂存作品；AI 生成、导入皮肤包或下载后会自动在这里留底。</span></div>';
      return;
    }
    grid.innerHTML = '';
    for(const item of list){
      const card = document.createElement('div');
      card.className = 'cur-vault-card';
      const src = item.preview.startsWith('data:') ? item.preview : ('data:image/png;base64,' + item.preview);
      card.innerHTML =
        '<div class="cur-vault-head">' +
          '<div class="cur-vault-thumb cur-checker"><img src="' + src + '" alt=""></div>' +
          '<div class="cur-vault-info"><b></b><div class="cur-vault-meta"><span class="cur-st-pill done"></span><span>' + curFmtTime(item.savedAt) + '</span></div></div>' +
        '</div>' +
        '<div class="cur-vault-acts">' +
          '<button type="button" class="v-try">去桌面试滑</button>' +
          '<button type="button" class="primary v-win">导出 Win</button>' +
          '<button type="button" class="v-pub">上架赚 5%</button>' +
        '</div>';
      card.querySelector('b').textContent = item.title;
      card.querySelector('.cur-st-pill').textContent = item.source;
      card.querySelector('.v-try').onclick = async ()=>{
        await curApplyGeneratedSlots(item.slots, item.title);
        if(typeof curSyncHeroVisuals === 'function') curSyncHeroVisuals(item.title);
        document.getElementById('curHeroPlayground')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      card.querySelector('.v-win').onclick = async ()=>{
        await curApplyGeneratedSlots(item.slots, item.title);
        if(typeof curSyncHeroVisuals === 'function') curSyncHeroVisuals(item.title);
        document.getElementById('curExportZipBtn')?.click();
      };
      card.querySelector('.v-pub').onclick = async ()=>{
        await curApplyGeneratedSlots(item.slots, item.title);
        document.getElementById('curPubTitle').value = item.title;
        curSetCursorView('upload');
      };
      grid.appendChild(card);
    }
  }

  async function curFetchAndLoadJob(jobId, promptTitle, afterAction){
    const pr = await fetch('/api/v1/cursors/jobs/' + encodeURIComponent(jobId), { credentials: 'include', headers: curAuthHeaders() });
    const pd = await pr.json().catch(()=>({}));
    if(!pr.ok || !pd.ok || !pd.result || !pd.result.slots){
      document.getElementById('curStatusMsg').textContent = '❌ 载入该生成记录失败，请稍后重试';
      return;
    }
    const label = (promptTitle || 'AI皮肤').slice(0, 24);
    await curApplyGeneratedSlots(pd.result.slots, 'LilycoAI_' + jobId.slice(-5));
    if(typeof curSyncHeroVisuals === 'function') curSyncHeroVisuals(label);
    curSaveToLocalVault(label, 'AI 生成');
    if(afterAction === 'try'){
      document.getElementById('curHeroPlayground')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if(afterAction === 'win'){
      document.getElementById('curExportZipBtn')?.click();
    } else if(afterAction === 'linux'){
      document.getElementById('curExportLinuxBtn')?.click();
    } else if(afterAction === 'publish'){
      document.getElementById('curPubTitle').value = label;
      curSetCursorView('upload');
      document.getElementById('curHeroNav')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  async function curLoadMyVault(){
    curRenderLocalVault();
    const jobsGrid = document.getElementById('curMyJobsGrid');
    const ownedGrid = document.getElementById('curMyOwnedGrid');
    if(!jobsGrid || !ownedGrid) return;
    let totalCount = curReadLocalVault().length;
    let hasActiveJob = false;

    try {
      const jr = await fetch('/api/v1/cursors/jobs', { credentials: 'include', headers: curAuthHeaders() });
      if(jr.status === 401){
        jobsGrid.innerHTML =
          '<div class="cur-vault-empty" style="grid-column:1/-1">' +
            '<div><b style="font-size:14px">登录后同步查看你的云端 AI 生成记录</b><div style="font-size:12px;color:var(--sub);margin-top:3px">每次 AI 生成的 4 动作鼠标皮肤都会绑定到账号永久保存，换电脑或刷新页面都能找回。</div></div>' +
            '<a class="cur-btn-primary" href="/#/login?redirect=%2Ftools%2F%3Ftool%3Dcursor%26view%3Dmine" style="min-height:38px;padding:7px 14px;font-size:13px">登录查看我的生成 →</a>' +
          '</div>';
      } else {
        const jd = await jr.json().catch(()=>({}));
        const jobs = (jd && jd.ok && Array.isArray(jd.jobs)) ? jd.jobs : [];
        totalCount += jobs.filter(j => j.status === 'completed' || j.status === 'running' || j.status === 'queued').length;
        if(!jobs.length){
          jobsGrid.innerHTML =
            '<div class="cur-vault-empty" style="grid-column:1/-1">' +
              '<div><b style="font-size:13.5px">还没有 AI 生成记录</b><div style="font-size:12px;color:var(--sub);margin-top:2px">传一张宠物照或喜欢的角色图，约 35 秒自动生成 4 动作动态鼠标并永久存到这里！</div></div>' +
              '<button class="cur-btn-primary" type="button" id="curEmptyGoAiBtn" style="min-height:38px;padding:7px 14px;font-size:13px">立即去 AI 定制一套 →</button>' +
            '</div>';
          document.getElementById('curEmptyGoAiBtn')?.addEventListener('click', ()=>curSetCursorView('ai'));
        } else {
          jobsGrid.innerHTML = '';
          for(const j of jobs){
            if(j.status === 'queued' || j.status === 'running') hasActiveJob = true;
            const card = document.createElement('div');
            card.className = 'cur-vault-card';
            const stCls = j.status === 'completed' ? 'done' : (j.status === 'failed' ? 'fail' : 'run');
            const stTxt = j.status === 'completed' ? ('已完成 · ' + (j.slots_count || 4) + ' 动作')
              : (j.status === 'running' ? '正在生成中…' : (j.status === 'queued' ? ('排队第 ' + j.queue_position + ' 位') : '失败已退积分'));
            const prevHtml = j.preview_arrow_b64
              ? ('<img src="' + (j.preview_arrow_b64.startsWith('data:') ? j.preview_arrow_b64 : ('data:image/png;base64,' + j.preview_arrow_b64)) + '" alt="">')
              : '<span style="font-size:11px;font-weight:800;color:var(--sub)">' + (j.status === 'failed' ? '已退款' : 'AI') + '</span>';
            card.innerHTML =
              '<div class="cur-vault-head">' +
                '<div class="cur-vault-thumb cur-checker">' + prevHtml + '</div>' +
                '<div class="cur-vault-info"><b></b><div class="cur-vault-meta"><span class="cur-st-pill ' + stCls + '">' + stTxt + '</span><span>' + curFmtTime(j.created_at) + '</span><span>' + j.cost_points + ' 积分</span></div></div>' +
              '</div>' +
              '<div class="cur-vault-acts"></div>';
            card.querySelector('b').textContent = j.prompt || 'AI 定制鼠标皮肤';
            const acts = card.querySelector('.cur-vault-acts');
            if(j.status === 'completed'){
              acts.innerHTML = '<button type="button" class="v-try">去桌面试滑</button><button type="button" class="primary v-win">Win .zip</button><button type="button" class="v-lin">Linux</button><button type="button" class="v-pub">上架赚 5%</button>';
              acts.querySelector('.v-try').onclick = ()=>void curFetchAndLoadJob(j.job_id, j.prompt, 'try');
              acts.querySelector('.v-win').onclick = ()=>void curFetchAndLoadJob(j.job_id, j.prompt, 'win');
              acts.querySelector('.v-lin').onclick = ()=>void curFetchAndLoadJob(j.job_id, j.prompt, 'linux');
              acts.querySelector('.v-pub').onclick = ()=>void curFetchAndLoadJob(j.job_id, j.prompt, 'publish');
            } else if(j.status === 'failed'){
              acts.innerHTML = '<span style="font-size:11.5px;color:var(--sub);flex:1 1 100%;margin-bottom:4px"></span><button type="button" class="primary v-retry">带原描述重新生成</button>';
              acts.querySelector('span').textContent = j.error || '生成异常，消耗积分已自动全额退回';
              acts.querySelector('.v-retry').onclick = ()=>{
                const inp = document.getElementById('curAiPrompt');
                if(inp) inp.value = j.prompt || '';
                curSetCursorView('ai');
              };
            } else {
              acts.innerHTML = '<span style="font-size:12px;color:var(--sub)">云端算力正在处理中，页面每 4 秒自动刷新状态…</span>';
            }
            jobsGrid.appendChild(card);
          }
        }
      }
    } catch {
      jobsGrid.innerHTML = '<div style="font-size:12.5px;color:var(--sub)">暂未连接到云端生成记录，点击右上角「刷新记录」重试。</div>';
    }

    try {
      const mr = await fetch('/api/v1/cursors/market?sort=owned', { credentials: 'include', headers: curAuthHeaders() });
      const md = await mr.json().catch(()=>({}));
      const owned = (mr.ok && md && md.ok && Array.isArray(md.themes)) ? md.themes : [];
      totalCount += owned.length;
      if(!owned.length){
        ownedGrid.innerHTML =
          '<div class="cur-vault-empty" style="grid-column:1/-1">' +
            '<span style="font-size:12.5px;color:var(--sub)">暂无已购或已发布的社区皮肤。去「皮肤商店」挑一套或把你的作品上架赚 5% 积分！</span>' +
          '</div>';
      } else {
        ownedGrid.innerHTML = '';
        for(const item of owned){
          const card = document.createElement('div');
          card.className = 'cur-vault-card';
          const src = item.preview_arrow_b64.startsWith('data:') ? item.preview_arrow_b64 : ('data:image/png;base64,' + item.preview_arrow_b64);
          const roleTag = item.is_mine ? ('我发布 · ' + item.downloads_count + '次下载 · 赚 +' + item.royalty_earned_points) : '已拥有 · 永久免费重下';
          card.innerHTML =
            '<div class="cur-vault-head">' +
              '<div class="cur-vault-thumb cur-checker"><img src="' + src + '" alt=""></div>' +
              '<div class="cur-vault-info"><b></b><div class="cur-vault-meta"><span class="cur-st-pill done">' + roleTag + '</span><span>@' + item.author_name + '</span></div></div>' +
            '</div>' +
            '<div class="cur-vault-acts">' +
              '<button type="button" class="v-try">去桌面试滑</button>' +
              '<button type="button" class="primary v-win">免费重下 Win</button>' +
              '<button type="button" class="v-lin">免费重下 Linux</button>' +
            '</div>';
          card.querySelector('b').textContent = item.title;
          const loadOwned = async (mode)=>{
            const dr = await fetch('/api/v1/cursors/market/' + encodeURIComponent(item.id) + '/download', { method: 'POST', credentials: 'include', headers: curAuthHeaders() });
            const dd = await dr.json().catch(()=>({}));
            if(!dr.ok || !dd.ok || !dd.slots) return;
            await curApplyGeneratedSlots(dd.slots, marketThemeName(item));
            if(typeof curSyncHeroVisuals === 'function') curSyncHeroVisuals(item.title);
            if(mode === 'try') document.getElementById('curHeroPlayground')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            else if(mode === 'win') document.getElementById('curExportZipBtn')?.click();
            else if(mode === 'linux') document.getElementById('curExportLinuxBtn')?.click();
          };
          card.querySelector('.v-try').onclick = ()=>void loadOwned('try');
          card.querySelector('.v-win').onclick = ()=>void loadOwned('win');
          card.querySelector('.v-lin').onclick = ()=>void loadOwned('linux');
          ownedGrid.appendChild(card);
        }
      }
    } catch {
      ownedGrid.innerHTML = '<div style="font-size:12.5px;color:var(--sub)">暂未加载已购皮肤。</div>';
    }

    curUpdateVaultBadges(totalCount);
    if(curVaultPollTimer){ clearTimeout(curVaultPollTimer); curVaultPollTimer = null; }
    if(hasActiveJob){
      curVaultPollTimer = setTimeout(()=>{
        const p = document.getElementById('panel-cursor');
        if(p && p.classList.contains('active')) void curLoadMyVault();
      }, 4500);
    }
  }

  document.getElementById('curMyJobsRefreshBtn')?.addEventListener('click', ()=>{ void curLoadMyVault(); });
  document.querySelectorAll('#curUgcTabs .cur-cat-btn').forEach(btn=>{
    btn.onclick = ()=>{
      document.querySelectorAll('#curUgcTabs .cur-cat-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      curUgcSort = btn.dataset.ugcSort || 'hot';
      void curLoadCommunityMarket();
    };
  });
  document.querySelectorAll('#curUgcSeriesBar .cur-cat-btn').forEach(btn=>{
    btn.onclick = ()=>{
      document.querySelectorAll('#curUgcSeriesBar .cur-cat-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      curUgcSeries = btn.dataset.ugcSeries || '';
      const sinp = document.getElementById('curUgcSearch');
      if(sinp && curUgcSeries) sinp.value = '';
      void curLoadCommunityMarket();
    };
  });
  document.getElementById('curUgcRefreshBtn').onclick = ()=>{ void curLoadCommunityMarket(); void curRefreshClusterStatus(); };
  document.getElementById('curUgcSearch').addEventListener('keydown', (e)=>{ if(e.key === 'Enter') void curLoadCommunityMarket(); });
  curSetCursorView(initView);
  void curRefreshClusterStatus();
  if(initView !== 'mine') void curLoadMyVault();
}

// Deep link ?tool=...
const initTool = new URLSearchParams(location.search).get('tool');
if(initTool && document.getElementById('panel-' + initTool)) openTool(initTool);
`;

  return renderHubShell({
    activeNav: "tools",
    title,
    description,
    keywords: "实用工具箱,宠物鼠标指针,鼠标皮肤制作,cur生成,ani动图光标,Install.inf,封面生成器,B站封面提取,从夯到拉,图片裁切,图片压缩,九宫格切图,二维码生成,JSON格式化",
    canonicalPath: "/tools/",
    origin,
    branding,
    escape,
    schema,
    extraHead,
    mainHtml,
    extraScript,
    pageHeading: "实用工具 · 16 合 1",
  });
}
