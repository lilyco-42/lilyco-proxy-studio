// 1:1 2x.nz/tools/ Full 15-in-1 Free Browser Utility Toolkit (/tools/)
// Wrapped in the unified 2x.nz-inspired hub shell. Zero proxy/VPN mentions, 100% local processing.

import { renderHubShell } from "./hub-shell.mjs";

const TOOL_CARDS = [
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
  const title = "实用工具箱（15合1）· 封面生成器、B站封面提取、从夯到拉、图片压缩裁切加水印、九宫格、JSON | Lilyco";
  const description =
    "免费免登录、纯本地浏览器运行的 15 合 1 实用工具箱：封面生成器、B站高清封面提取、从夯到拉排行榜、图片裁切/压缩/加水印/九宫格/格式转换、字数统计、二维码、取色器、JSON 格式化、随机密码与时间戳。";
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Lilyco 15合1 免费实用工具箱",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web",
    url: `${origin}/tools/`,
    description,
    offers: { "@type": "Offer", price: "0", priceCurrency: "CNY" },
  };

  const extraHead = `<style>
.t-hero{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
.t-hero h1{margin:0;font-size:26px;font-weight:900}
.t-search{padding:9px 14px;border-radius:12px;border:1px solid var(--bd);background:var(--surface);min-width:220px;font-size:13.5px}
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
.wb-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
.panel{display:none;background:var(--surface);border:1px solid var(--bd);border-radius:20px;padding:20px;box-shadow:var(--shadow)}
.panel.active{display:block}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}
input[type="text"],input[type="number"],select,textarea{background:var(--muted);color:var(--fg);border:1px solid var(--bd);border-radius:11px;padding:8px 12px;font-size:13px}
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
</style>`;

  const mainHtml = `
<div id="toolsDirectory">
  <div class="t-hero">
    <div>
      <h1>🧰 实用工具（15合1）</h1>
      <p class="sub" style="margin:4px 0 0">全部免费免登录、纯本地浏览器完成，零弹窗广告。</p>
    </div>
    <input id="toolSearch" class="t-search" type="text" placeholder="搜索 15 款工具（如 九宫格 / JSON / 水印）">
  </div>
  <div class="cat-row" id="catRow">
    <button class="cat-pill active" data-cat="all" type="button">全部 (15)</button>
    <button class="cat-pill" data-cat="image" type="button">图片工具 (6)</button>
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
  <div class="wb-bar">
    <button class="btn" id="backToGridBtn" type="button">← 返回全部 15 款工具</button>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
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
</div>
`;

  // Use String.raw so regexes and newlines inside JS stay 100% literal!
  const extraScript = String.raw`
// === Directory & Workbench routing ===
const dirEl = document.getElementById('toolsDirectory');
const wbEl = document.getElementById('toolWorkbench');
const allPanels = document.querySelectorAll('.panel');
let currentCat = 'all';

function openTool(id){
  const target = document.getElementById('panel-' + id);
  if(!target) return;
  dirEl.style.display = 'none';
  wbEl.style.display = 'block';
  allPanels.forEach(p=>p.classList.toggle('active', p === target));
  if(id === 'cover') drawCover();
  if(id === 'qrcode') renderQr();
  if(id === 'color') syncColorFromHex(document.getElementById('colHex').value);
  history.replaceState(null, '', '/tools/?tool=' + encodeURIComponent(id));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function showDir(){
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

// Deep link ?tool=...
const initTool = new URLSearchParams(location.search).get('tool');
if(initTool && document.getElementById('panel-' + initTool)) openTool(initTool);
`;

  return renderHubShell({
    activeNav: "tools",
    title,
    description,
    keywords: "实用工具箱,封面生成器,B站封面提取,从夯到拉,图片裁切,图片压缩,图片加水印,九宫格切图,二维码生成,取色器,JSON格式化,随机密码,时间戳转换",
    canonicalPath: "/tools/",
    origin,
    branding,
    escape,
    schema,
    extraHead,
    mainHtml,
    extraScript,
    pageHeading: "实用工具 · 15 合 1",
  });
}
