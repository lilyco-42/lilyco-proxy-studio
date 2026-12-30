// 1:1 2x.nz/tools/ Full 16-in-1 Free Browser Utility Toolkit (/tools/)
// Wrapped in the unified 2x.nz-inspired hub shell. Zero proxy mentions, 100% local processing.

import { renderHubShell } from "./hub-shell.mjs";
import { CURSOR_STUDIO_CONFIG, getCursorCodecInlineJs } from "./cursor-codec.mjs";
import { getCursorThemesInlineJs } from "./cursor-themes.mjs";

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
/* Cursor Skin Maker */
.cur-banner{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-radius:14px;background:linear-gradient(120deg,rgba(234,88,12,.12),rgba(245,158,11,.10),rgba(99,102,241,.09));border:1px solid rgba(234,88,12,.28);margin-bottom:14px;font-size:13px}
.cur-slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-bottom:14px}
.cur-slot{display:flex;align-items:center;gap:10px;padding:10px;border-radius:12px;border:1px solid var(--bd);background:var(--muted);cursor:pointer;text-align:left;transition:.14s}
.cur-slot:hover,.cur-slot.active{border-color:var(--acc);background:var(--surface)}
.cur-slot.active{box-shadow:0 0 0 2px rgba(234,88,12,.22)}
.cur-thumb{width:40px;height:40px;border-radius:8px;border:1px solid var(--bd);background-image:linear-gradient(45deg,#cbd5e1 25%,transparent 25%),linear-gradient(-45deg,#cbd5e1 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#cbd5e1 75%),linear-gradient(-45deg,transparent 75%,#cbd5e1 75%);background-size:10px 10px;background-position:0 0,0 5px,5px -5px,-5px 0;background-color:#f8fafc;flex-shrink:0;image-rendering:pixelated}
.cur-slot b{display:block;font-size:13px}
.cur-slot span{font-size:12px;color:var(--sub)}
.cur-stage-wrap{display:inline-block;position:relative;max-width:100%;border-radius:14px;overflow:hidden;border:2px solid var(--bd);background-image:linear-gradient(45deg,#d1d5db 25%,transparent 25%),linear-gradient(-45deg,#d1d5db 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#d1d5db 75%),linear-gradient(-45deg,transparent 75%,#d1d5db 75%);background-size:16px 16px;background-position:0 0,0 8px,8px -8px,-8px 0;background-color:#fff;cursor:crosshair;touch-action:pan-y}
.cur-stage-wrap canvas{display:block;width:min(256px,calc(100vw - 68px));height:min(256px,calc(100vw - 68px))}
.cur-primary-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0 12px}
.cur-status-msg{font-size:12px;color:var(--sub);min-width:0;flex:1 1 100%;line-height:1.45}
.cur-status-msg:empty{display:none}
.cur-fold{margin-top:12px;border:1px solid var(--bd);border-radius:15px;background:var(--surface);overflow:hidden;min-width:0;max-width:100%}
.cur-fold > summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;font-size:13.5px;font-weight:800;background:var(--muted);user-select:none;min-height:46px}
.cur-fold > summary::-webkit-details-marker{display:none}
.cur-fold > summary::after{content:"展开 ▾";font-size:12px;font-weight:700;color:var(--sub);flex-shrink:0}
.cur-fold[open] > summary::after{content:"收起 ▴"}
.cur-fold > summary .cur-fold-sub{font-size:12px;font-weight:600;color:var(--sub);margin-left:auto;margin-right:4px;white-space:nowrap}
.cur-fold-body{padding:12px;min-width:0;max-width:100%}
.cur-fold-body .cur-banner,.cur-fold-body .cur-pay-strip,.cur-fold-body .cur-ai-studio,.cur-fold-body .cur-pub-box,.cur-fold-body .cur-ugc-card,.cur-fold-body .cur-guide-card{margin:0;border:none;padding:0;background:transparent}
.cur-export-card{margin-top:12px;padding:13px;border-radius:14px;border:1px solid rgba(234,88,12,.28);background:linear-gradient(135deg,rgba(234,88,12,.06),var(--muted) 65%)}
.cur-export-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.cur-frames{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.cur-frame-chip{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px;border-radius:10px;border:1px solid var(--bd);background:var(--muted);cursor:pointer;font-size:12px}
.cur-frame-chip.active{border-color:var(--acc);background:var(--surface)}
.cur-frame-chip img{width:44px;height:44px;object-fit:contain;image-rendering:pixelated;border-radius:6px;background:#fff}
.cur-pad{border-radius:14px;border:1px dashed var(--acc);padding:14px;display:flex;flex-direction:column;gap:10px;background:linear-gradient(135deg,rgba(255,255,255,.85) 50%,rgba(15,23,42,.88) 50%);min-height:140px;justify-content:center;align-items:center;text-align:center}
.cur-pad-inner{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;max-width:100%}
.cur-steps{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:var(--muted);font-size:12px;color:var(--sub);line-height:1.65;overflow-wrap:anywhere}
.cur-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:8px;margin:0}
.cur-theme-card{display:flex;flex-direction:column;gap:6px;padding:9px 10px;border-radius:13px;border:1px solid var(--bd);background:var(--muted);cursor:pointer;text-align:left;transition:.14s;min-width:0;max-width:100%;overflow:hidden}
.cur-theme-card:hover,.cur-theme-card.active{border-color:var(--acc);background:var(--surface)}
.cur-theme-card.active{box-shadow:0 0 0 2px rgba(234,88,12,.22)}
.cur-theme-top{display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;min-width:0}
.cur-theme-card canvas,.cur-theme-card img.cur-ai-thumb{width:38px;height:38px;border-radius:9px;border:1px solid var(--bd);background:#fff;flex-shrink:0;object-fit:contain}
.cur-theme-card canvas{image-rendering:pixelated}
.cur-theme-txt{min-width:0;width:100%}
.cur-theme-card b{display:block;font-size:12.5px;line-height:1.25;overflow-wrap:anywhere}
.cur-theme-card span.cur-theme-desc{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12px;color:var(--sub);line-height:1.35;margin-top:2px}
.cur-tier-tag{font-size:12px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(16,185,129,.16);color:#047857;white-space:nowrap;flex-shrink:0}
.cur-tier-tag.pro{background:var(--acc-bg);color:var(--acc-fg)}
.cur-pay-strip{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 15px;border-radius:14px;background:linear-gradient(125deg,rgba(234,88,12,.14),rgba(236,72,153,.09),var(--surface) 75%);border:1px solid rgba(234,88,12,.34);margin-bottom:12px;font-size:13px}
.pay-bg{display:none;position:fixed;inset:0;background:rgba(0,0,0,.58);backdrop-filter:blur(6px);z-index:95;align-items:center;justify-content:center;padding:14px}
.pay-bg.open{display:flex}
.pay-box{width:100%;max-width:480px;max-height:90dvh;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:var(--surface);border:1px solid var(--bd);border-radius:20px;padding:18px 20px;box-shadow:0 24px 60px rgba(0,0,0,.38)}
.pay-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}
.pay-tier{padding:11px;border-radius:13px;border:1px solid var(--bd);background:var(--muted);cursor:pointer;text-align:left;transition:.14s}
.pay-tier.active{border-color:var(--acc);background:var(--surface);box-shadow:0 0 0 2px rgba(234,88,12,.2)}
.pay-tier b{display:block;font-size:16px;color:var(--acc)}
.pay-tier span{display:block;font-size:12px;color:var(--sub);margin-top:2px}
.cur-cat-bar{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
.cur-cat-btn{padding:5px 11px;border-radius:999px;border:1px solid var(--bd);background:var(--surface);color:var(--sub);font-size:12px;font-weight:700;cursor:pointer;transition:.14s;min-height:36px}
.cur-cat-btn.active{background:var(--fg);color:var(--bg);border-color:transparent}
.cur-guide-card{margin-top:14px;padding:14px 16px;border-radius:16px;border:1px solid var(--bd);background:var(--muted);min-width:0;max-width:100%}
.cur-guide-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.cur-guide-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.cur-guide-tab{padding:7px 11px;border-radius:11px;border:1px solid var(--bd);background:var(--surface);color:var(--sub);font-size:12px;font-weight:700;cursor:pointer;transition:.14s;min-height:40px}
.cur-guide-tab.active{border-color:var(--acc);background:var(--acc-bg);color:var(--acc-fg)}
.cur-guide-pane{display:none;background:var(--surface);border:1px solid var(--bd);border-radius:14px;padding:12px 14px;font-size:13px;line-height:1.65;min-width:0;max-width:100%;overflow-wrap:anywhere}
.cur-guide-pane.active{display:block}
.cur-step-list{margin:8px 0 10px;padding-left:20px}
.cur-step-list li{margin-bottom:6px}
.cur-cmd-box{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:var(--muted);border:1px solid var(--bd);margin:6px 0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;max-width:100%;min-width:0}
.cur-cmd-box code{white-space:pre;overflow-x:auto;-webkit-overflow-scrolling:touch;min-width:0;flex:1;color:var(--fg)}
.cur-copy-btn{flex-shrink:0;padding:4px 10px;border-radius:8px;border:1px solid var(--bd);background:var(--surface);color:var(--fg);font-size:12px;font-weight:700;cursor:pointer;min-height:36px}
.cur-copy-btn:hover{border-color:var(--acc);color:var(--acc)}
.cur-ai-studio{margin:12px 0;padding:14px 16px;border-radius:16px;border:1px solid rgba(234,88,12,.34);background:linear-gradient(135deg,rgba(234,88,12,.09),rgba(99,102,241,.07),var(--surface) 75%);min-width:0;max-width:100%}
.cur-cluster-pills{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 10px}
.cur-cpill{font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;background:var(--muted);border:1px solid var(--bd);color:var(--fg);max-width:100%;overflow-wrap:anywhere}
.cur-cpill.ok{border-color:rgba(16,185,129,.45);color:#047857;background:rgba(16,185,129,.1)}
[data-theme="dark"] .cur-cpill.ok{color:#6ee7b7}
.cur-ugc-card{margin-top:14px;padding:14px 16px;border-radius:16px;border:1px solid var(--bd);background:var(--muted);min-width:0;max-width:100%}
.cur-ugc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin-top:10px;min-width:0}
.cur-ugc-item{padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--surface);display:flex;flex-direction:column;gap:8px;min-width:0;max-width:100%;overflow:hidden}
.cur-ugc-top{display:flex;align-items:center;gap:10px;min-width:0}
.cur-ugc-top img{width:46px;height:46px;border-radius:10px;border:1px solid var(--bd);background:#fff;object-fit:contain;flex-shrink:0}
.cur-ugc-meta{font-size:12px;color:var(--sub);display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-width:0}
.cur-pub-box{margin-top:12px;padding:14px;border-radius:14px;border:1px dashed var(--acc);background:var(--surface);min-width:0;max-width:100%}
@media(max-width:767px){
  .panel{padding:12px;border-radius:16px}
  .panel h2{font-size:18px;line-height:1.3}
  .wb-bar{flex-wrap:nowrap;margin-bottom:10px;gap:6px}
  .wb-bar .btn{padding:6px 10px;font-size:12.5px;white-space:nowrap}
  .wb-switch-toggle{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
  .wb-quick-pills{display:none;position:absolute;left:0;right:0;top:calc(100% + 6px);background:var(--surface);border:1px solid var(--bd);border-radius:14px;padding:10px;box-shadow:0 12px 32px rgba(0,0,0,.16);z-index:25;gap:6px}
  .wb-bar.open .wb-quick-pills{display:flex}
  .wb-quick-pills .pill-btn{flex:1 1 calc(50% - 3px);font-size:12.5px}
  #curSubtitle{font-size:12.5px;line-height:1.45;margin-bottom:8px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .cur-primary-bar{gap:6px;margin:8px 0 10px}
  .cur-primary-bar .btn{flex:1 1 calc(50% - 3px);padding:8px 10px;font-size:13px;min-height:42px;text-align:center}
  .cur-primary-bar label.btn-acc{flex:1 1 100%;font-size:13.5px;min-height:44px}
  .cur-primary-bar .btn-clear-slot{flex:1 1 calc(50% - 3px);min-height:42px}
  .cur-slots{display:flex;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;scroll-snap-type:x proximity;gap:6px;padding-bottom:6px;margin-bottom:10px}
  .cur-slot{flex:0 0 auto;width:132px;padding:7px 8px;gap:7px;scroll-snap-align:start;min-height:54px}
  .cur-thumb{width:34px;height:34px}
  .cur-slot b{font-size:12px;line-height:1.2}
  .cur-slot span{font-size:12px;line-height:1.25;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .cur-stage-wrap{display:flex;justify-content:center;width:100%}
  .cur-stage-wrap canvas{width:min(240px,calc(100vw - 56px));height:min(240px,calc(100vw - 56px))}
  .cur-export-actions .btn{flex:1 1 100%;min-height:44px}
  .cur-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
  .cur-cat-bar{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;padding-bottom:4px}
  .cur-cat-btn{flex:0 0 auto;white-space:nowrap}
  .cur-ugc-grid{grid-template-columns:minmax(0,1fr)}
  .panel .row input[type="text"],.panel .row select,.cur-ugc-card input[type="text"],.cur-pub-box input[type="text"],.cur-pub-box select{min-width:0!important;width:100%}
  .cur-ai-studio .row select{flex:1 1 100%}
  .cur-fold > summary{font-size:13px;padding:11px 12px}
  .cur-fold > summary .cur-fold-sub{display:none}
  .cur-guide-tabs{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px}
  .cur-guide-tab{flex:0 0 auto;white-space:nowrap}
}
@media(min-width:901px){
  .cur-fold-body{padding:14px 16px}
  .cur-fold > summary{padding:12px 16px}
}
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

  <!-- 16. 宠物/OC 鼠标指针制作器 -->
  <section id="panel-cursor" class="panel">
    <h2 id="curHeading" style="margin:0 0 4px">🐾 宠物 / OC 鼠标指针皮肤制作器</h2>
    <p id="curSubtitle" class="sub" style="margin:0 0 8px">把自家猫猫狗狗或原创 OC 做成 Windows 10/11 与 Linux 专属动态鼠标皮肤，纯本地生成、支持去白底与热区校准。</p>

    <div class="cur-primary-bar">
      <label class="btn btn-acc" style="cursor:pointer"><span id="curUploadLbl">📷 上传图片到当前槽位（可多选做动图）</span><input id="curFileInput" type="file" accept="image/*" multiple hidden></label>
      <button class="btn" id="curLoadDemoBtn" type="button">🐱 载入「橘猫」示例</button>
      <button class="btn btn-clear-slot" id="curClearSlotBtn" type="button">清空槽位</button>
      <span id="curStatusMsg" class="cur-status-msg"></span>
    </div>

    <div class="cur-slots" id="curSlotGrid"></div>

    <div class="two-col">
      <div style="min-width:0">
        <div id="curStep1Title" style="font-size:13px;font-weight:700;margin-bottom:8px">① 点击画布定位「实际点击热区（红十字）」</div>
        <div class="cur-stage-wrap">
          <canvas id="curStageCanvas" width="256" height="256"></canvas>
        </div>
        <div class="row" style="margin-top:10px;gap:6px">
          <span style="font-size:12px;font-weight:700"><span id="curHotLbl">热区坐标</span>：(<span id="curHotX">2</span>, <span id="curHotY">2</span>) / 32px</span>
          <button class="pill-btn" id="curHotTopLeft" type="button">↖ 尖端(2,2)</button>
          <button class="pill-btn" id="curHotPaw" type="button">👆 指尖(9,2)</button>
          <button class="pill-btn" id="curHotCenter" type="button">🎯 居中(16,16)</button>
        </div>
        <label class="field"><span><span id="curBgTolLbl">边缘智能去白底容差：</span><b id="curBgTolVal">0</b><span id="curBgTolHint">（AI 白底图推荐 28–45，透明 PNG 保持 0）</span></span>
          <input id="curBgTol" type="range" min="0" max="90" value="0">
        </label>
        <div class="row" style="margin-bottom:6px">
          <label style="font-size:12px"><span id="curDelayLbl">动图帧间隔(ms)：</span><input id="curDelayMs" type="number" value="260" min="50" max="2000" step="20" style="width:88px"></label>
          <button class="btn" id="curPlayBtn" type="button">▶️ 播放/暂停动效</button>
        </div>
        <div id="curFramesHint" style="font-size:12px;color:var(--sub)">当前槽位帧序列（上传 ≥2 张图自动导出为动态光标）：</div>
        <div class="cur-frames" id="curFramesRow"></div>
      </div>

      <div style="min-width:0">
        <div class="cur-export-card">
          <div id="curStep3Title" style="font-size:13.5px;font-weight:800;margin-bottom:8px">② 导出光标文件与双端安装包（Windows + Linux）</div>
          <label class="field"><span id="curThemeLbl">主题方案名（建议英文/拼音，防止中文 Windows Install.inf 乱码）</span>
            <input id="curThemeName" type="text" value="LilycoPetCat" maxlength="36" style="width:100%">
          </label>
          <label class="field"><span id="curDpiLbl">输出分辨率模式</span>
            <select id="curDpiMode" style="width:100%">
              <option value="multi">多尺寸高 DPI 合一（32+48+64px，Win11/Linux 缩放最清晰 · 推荐）</option>
              <option value="32">标准 32×32 px（经典像素风）</option>
              <option value="48">高清 48×48 px（150% 缩放清晰）</option>
              <option value="64">超大 64×64 px（4K 屏 / 可爱大图标）</option>
            </select>
          </label>
          <div class="cur-export-actions">
            <button class="btn btn-acc" id="curExportZipBtn" type="button">🪟 导出 Windows 安装包 (.zip)</button>
            <button class="btn" id="curExportLinuxBtn" type="button">🐧 导出 Linux 主题包 (.tar.gz)</button>
            <button class="btn" id="curExportOneBtn" type="button">⬇️ 导出当前槽位 (.cur / .ani)</button>
          </div>
        </div>

        <div style="margin-top:12px">
          <div id="curStep2Title" style="font-size:13px;font-weight:700;margin-bottom:6px">③ 网页实时试滑（移动鼠标至下方区域体验）</div>
          <div class="cur-pad" id="curPreviewPad">
            <div id="curPadHint" style="background:rgba(255,255,255,.92);color:#0f172a;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700">👇 移动鼠标到这里，实时预览当前指针（浅色+深色双底）</div>
            <div class="cur-pad-inner">
              <button class="btn btn-acc" id="curTestClickBtn" type="button">点我测试准度 (0)</button>
              <input id="curPadInput" type="text" placeholder="悬停测试文本输入" style="width:155px;max-width:100%;background:#fff;color:#0f172a">
            </div>
          </div>
        </div>

        <div class="cur-steps">
          <b id="curWinGuideTitle">🪟 Windows 10 / 11 安装与还原：</b><span id="curWinGuideBody">解压 <code>.zip</code> → 右键 <code>Install.inf</code> 点<b>安装</b> → 鼠标属性「指针」下拉选中你的方案（随时可切回 Windows 默认）。</span><br>
          <b id="curLinuxGuideTitle">🐧 Linux (KDE / GNOME / Wayland / X11) 安装：</b><span id="curLinuxGuideBody">KDE 系统设置 → 光标 → 点「从文件安装…」直接选中 <code>.tar.gz</code>；或终端执行 <code>tar -xzf 包名.tar.gz -C ~/.local/share/icons/</code> 后在系统设置切换！</span>
        </div>
      </div>
    </div>

    <details class="cur-fold" id="curStoreFold">
      <summary><span>🛍️ 主题商店（10 套原创动态皮肤）</span><span class="cur-fold-sub">3 套免费 · 含 AI 精绘</span></summary>
      <div class="cur-fold-body">
        <div class="cur-cat-bar" id="curStoreCatBar">
          <button class="cur-cat-btn active" type="button" data-cur-cat="all">全部商店 (10)</button>
          <button class="cur-cat-btn" type="button" data-cur-cat="ai">✨ AI 精绘超清 (2)</button>
          <button class="cur-cat-btn" type="button" data-cur-cat="cat">🐱 猫猫党 (3)</button>
          <button class="cur-cat-btn" type="button" data-cur-cat="dog">🐶 汪星人 (1)</button>
          <button class="cur-cat-btn" type="button" data-cur-cat="fun">🎮 极客 &amp; 梗图 (4)</button>
        </div>
        <div class="cur-gallery" id="curThemeGallery"></div>
        <div class="cur-pay-strip" style="margin-top:12px;margin-bottom:0">
          <div>
            <strong>⚡ 解锁全套 10 款皮肤 + 10 合 1 豪华打包</strong>
            <div id="curProBadgeLine" style="font-size:12px;color:var(--sub);margin-top:2px">AI 软萌布偶猫 / 摸鱼胖橘 / 像素恐龙直接免费导！¥1 尝鲜赞助永久解锁全套 10 款（含 AI 奶油柯基等）+ 10 AI 绘图积分；¥5 送 50 积分可定制自家宠物！</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-acc" id="curOpenPayBtn" type="button">⚡ ¥1 / ¥5 解锁全套 10 款 + 领 AI 积分</button>
            <button class="btn" id="curExportAll8Btn" type="button">🎁 一键打包 10 合 1 豪华合集 (.zip)</button>
          </div>
        </div>
      </div>
    </details>

    <details class="cur-fold" id="curAiGenFold">
      <summary><span>🤖 AI 参考图生成专属鼠标套图</span><span class="cur-fold-sub">Serverless · VIP 优先</span></summary>
      <div class="cur-fold-body">
        <div id="curAiGenStudio" class="cur-ai-studio">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
            <div>
              <strong style="font-size:14.5px">上传参考图 + 一句话描述，自动生成 4 动作动态鼠标</strong>
              <div style="font-size:12px;color:var(--sub);margin-top:2px">分布式 Agent 自动生成 <b>正常箭头 / 伸爪指路 / 工字文本 / 2帧吹泡泡动图</b> + 自动抠图校准点击热区！</div>
            </div>
            <span class="cur-cpill" id="curVipTierHint">⚡ VIP 会员优先插队 · 5 积分/套（标准 10 积分，失败全额退）</span>
          </div>
          <div class="cur-cluster-pills" id="curClusterPills">
            <span class="cur-cpill">⏳ 正在探测分布式算力引擎…</span>
          </div>
          <div class="row" style="margin-bottom:8px">
            <label class="btn" style="cursor:pointer">🖼️ 上传参考图（可选·推荐）<input id="curAiRefInput" type="file" accept="image/*" hidden></label>
            <img id="curAiRefThumb" alt="参考图预览" style="display:none;width:44px;height:44px;border-radius:10px;border:1px solid var(--bd);object-fit:cover;background:#fff">
            <button class="pill-btn" id="curAiRefClearBtn" type="button" style="display:none">清除参考图</button>
            <select id="curAiStyle" aria-label="生成画风">
              <option value="chibi_sticker">✨ 日系 Q 版贴纸（粗描边最清晰 · 推荐）</option>
              <option value="pastel_watercolor">🌸 奶油粉彩软萌萌宠</option>
              <option value="pixel_16bit">🎮 16-bit 复古像素风</option>
              <option value="cyber_neon">🔮 赛博霓虹机甲风</option>
            </select>
          </div>
          <div class="row" style="margin-bottom:6px">
            <input id="curAiPrompt" type="text" maxlength="240" placeholder="描述你想做的鼠标主角，如：粉发双丸子头水手服Q版少女 / 圆滚滚银渐层小猫 / 戴墨镜的柴犬" style="flex:1;min-width:220px">
            <button class="btn btn-acc" id="curAiGenBtn" type="button">🚀 一键生成 4 动作动态鼠标</button>
          </div>
          <div id="curAiJobStatus" style="font-size:12.5px;color:var(--sub);min-height:18px"></div>
        </div>
      </div>
    </details>

    <details class="cur-fold" id="curAiBannerFold">
      <summary><span>✨ 没有透明底素材？AI 生图 / 发丝抠图</span><span class="cur-fold-sub">外部辅助工具</span></summary>
      <div class="cur-fold-body">
        <div class="cur-banner">
          <div>
            <strong id="curBannerTitle">✨ 没有透明底素材？上传你家宠物照 → AI 一键出 4 动作指针图</strong>
            <div id="curBannerDesc" style="font-size:12px;color:var(--sub);margin-top:2px">每日登录 AI 绘图可免费抽领 60–120 当日体验点，内置「正常箭头 / 伸爪指路 / 工字文本 / 趴睡吹泡泡」专属模板！</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a id="curAiDrawLink" class="btn btn-acc" href="https://draw.lilyco42.top/?template=pet-cursor-normal" target="_blank" rel="noreferrer">🎨 AI 生成宠物指针图 ↗</a>
            <a id="curCutoutLink" class="btn" href="https://cutout.lilyco42.top/" target="_blank" rel="noreferrer">✂️ AI 发丝级抠图 ↗</a>
            <a class="btn" href="#curDesktopGuide" id="curJumpDesktopGuide">🖥️ 一键切换客户端 (AppImage / MSI) ↓</a>
          </div>
        </div>
      </div>
    </details>

    <details class="cur-fold" id="curPubFold">
      <summary><span>🌍 发布到社区商店 · 赚 5% 积分分成</span><span class="cur-fold-sub">原创分享</span></summary>
      <div class="cur-fold-body">
        <div class="cur-pub-box">
          <div style="font-size:12px;color:var(--sub);margin-bottom:8px">把你的原创或 AI 作品挂到全站商店获流！他人消耗积分下载时，<b>原作者自动实时获得 5% 积分分成</b>（最低 1 积分），可直接在全站生图或兑换服务。</div>
          <div class="row" style="margin-bottom:8px">
            <input id="curPubTitle" type="text" maxlength="40" placeholder="给你的主题起个吸睛名字（如：星空软萌布偶猫）" style="flex:1;min-width:170px">
            <select id="curPubPrice" aria-label="下载定价">
              <option value="0">免费分享 (0 积分)</option>
              <option value="5">5 积分（作者得 1 积分）</option>
              <option value="10">10 积分（作者得 1 积分）</option>
              <option value="20" selected>20 积分（作者得 5% = 1 积分）</option>
              <option value="50">50 积分（作者得 5% = 2 积分）</option>
              <option value="100">100 积分（作者得 5% = 5 积分）</option>
            </select>
          </div>
          <div class="row" style="margin-bottom:8px">
            <input id="curPubDesc" type="text" maxlength="240" placeholder="一句话介绍亮点（如：含4动作+吹泡泡动图，高分屏清晰）" style="flex:1;min-width:180px">
            <input id="curPubTags" type="text" maxlength="60" placeholder="标签（逗号分隔，如：萌宠,AI精绘）" style="width:170px">
          </div>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--sub);margin-bottom:8px;cursor:pointer">
            <input id="curPubAttest" type="checkbox"> 我确认本主题为原创或已获合规授权，遵守社区版权规范
          </label>
          <div class="row" style="margin-bottom:0">
            <button class="btn btn-acc" id="curPubSubmitBtn" type="button">🚀 发布到社区商店，开启 5% 分成</button>
            <span id="curPubStatus" style="font-size:12px;color:var(--sub)"></span>
          </div>
        </div>
      </div>
    </details>

    <details class="cur-fold" id="curUgcFold">
      <summary><span>🌐 社区创作者鼠标主题广场</span><span class="cur-fold-sub">积分下载 · 5% 分成</span></summary>
      <div class="cur-fold-body">
        <div id="curCommunityMarket" class="cur-ugc-card">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
            <div>
              <strong style="font-size:14.5px">发作品享全站流量曝光，已购主题永久免费重复下载！</strong>
              <div id="curCreatorStatsLine" style="font-size:12px;color:var(--sub);margin-top:2px">每次积分下载实时入账原作者 5% 积分！</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;max-width:100%">
              <input id="curUgcSearch" type="text" placeholder="搜索社区皮肤 / 作者 / 标签…" style="width:190px;max-width:100%">
              <button class="pill-btn" id="curUgcRefreshBtn" type="button">🔄 刷新广场</button>
            </div>
          </div>
          <div class="cur-cat-bar" id="curUgcTabs" style="margin-top:10px">
            <button class="cur-cat-btn active" type="button" data-ugc-sort="hot">🔥 热门下载</button>
            <button class="cur-cat-btn" type="button" data-ugc-sort="new">🆕 最新发布</button>
            <button class="cur-cat-btn" type="button" data-ugc-sort="free">🆓 免费分享</button>
            <button class="cur-cat-btn" type="button" data-ugc-sort="mine">👤 我的发布 &amp; 5% 收益</button>
          </div>
          <div class="cur-ugc-grid" id="curUgcGrid">
            <div style="font-size:12.5px;color:var(--sub)">正在加载社区创作者作品…</div>
          </div>
        </div>
      </div>
    </details>

    <details class="cur-fold" id="curGuideFold">
      <summary><span>🖥️ 桌面端 App（${escape(DESKTOP_REL.version)}）与安装教程</span><span class="cur-fold-sub">Windows MSI / Linux AppImage</span></summary>
      <div class="cur-fold-body">
        <!-- Desktop App Download & One-Click Install Tutorial (Windows MSI + Linux AppImage + Manual ZIP/TAR.GZ) -->
        <div id="curDesktopGuide" class="cur-guide-card">
          <div class="cur-guide-head">
            <div>
              <strong style="font-size:14.5px">不想折腾 Install.inf 或命令行？用桌面端一键 OAuth 登录、预览并切换本机鼠标</strong>
              <div style="font-size:12px;color:var(--sub);margin-top:2px">v0.4.1 已打通 lilyco42.top OAuth 浏览器一键登录、社区皮肤免费试滑预览、微信/支付宝扫码购买（原作者享 5% 积分分成）与一键切系统鼠标！</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <a class="btn btn-acc" href="${escape(DESKTOP_REL.win_msi_url)}" target="_blank" rel="noreferrer">🪟 下载 Windows 安装包 (.msi · 2.3 MB)</a>
              <a class="btn btn-acc" href="${escape(DESKTOP_REL.linux_appimage_url)}" target="_blank" rel="noreferrer">🐧 下载 Linux AppImage (.AppImage · 4.2 MB)</a>
              <a class="btn" href="${escape(DESKTOP_REL.releases_url)}" target="_blank" rel="noreferrer">📦 全部版本 &amp; SHA-256 ↗</a>
            </div>
          </div>

          <div class="cur-guide-tabs" id="curGuideTabs">
            <button class="cur-guide-tab active" type="button" data-guide-tab="win-msi">🪟 Windows 10/11（MSI 一键安装）</button>
            <button class="cur-guide-tab" type="button" data-guide-tab="linux-appimage">🐧 Linux（AppImage · KDE / GNOME）</button>
            <button class="cur-guide-tab" type="button" data-guide-tab="manual-pack">📦 纯网页导出包手动安装（ZIP / TAR.GZ）</button>
          </div>

          <div class="cur-guide-pane active" data-guide-pane="win-msi">
            <strong>🪟 Windows 10 / 11 使用 MSI 安装器一键换鼠标（约 30 秒）</strong>
            <ol class="cur-step-list">
              <li>点击上方 <b>「下载 Windows 安装包 (.msi)」</b>，下载 <code>${escape(DESKTOP_REL.win_msi_name)}</code>（体积仅 2.3 MB，原生 Rust + WebView2 无需额外运行库）。</li>
              <li>双击 <code>.msi</code> 按向导完成安装。若 Windows Defender SmartScreen 弹出「已保护你的电脑」，点击 <b>「更多信息」→「仍要运行」</b> 即可（开源项目未购商业签名属正常现象，可在 Releases 核对 SHA-256）。</li>
              <li>从开始菜单打开 <b>Lilyco Cursor Studio</b> → 点击任意内置萌宠皮肤（或上传你自己的宠物透明图）→ 点击顶部橙色按钮 <b>「⚡ 一键安装并切换本机鼠标」</b>，系统会通过 Win32 <code>SystemParametersInfoW</code> 实时切换，无需重启电脑！</li>
              <li><b>随时恢复默认鼠标</b>：在软件顶部点 <b>「↩️ 恢复系统默认」</b>，或打开 <code>控制面板 → 鼠标 → 指针 → 方案</code> 选回「Windows 默认（系统方案）」。</li>
            </ol>
            <div class="cur-cmd-box"><code>winget / MSI 静默安装可选命令：msiexec /i "${escape(DESKTOP_REL.win_msi_name)}" /qb</code><button class="cur-copy-btn" type="button" data-copy-cmd='msiexec /i "${escape(DESKTOP_REL.win_msi_name)}" /qb'>复制</button></div>
          </div>

          <div class="cur-guide-pane" data-guide-pane="linux-appimage">
            <strong>🐧 Linux（Arch / Ubuntu / Fedora · KDE Plasma 6 / GNOME / Hyprland）运行 AppImage 教程</strong>
            <ol class="cur-step-list">
              <li>点击上方 <b>「下载 Linux AppImage」</b>，获取免安装单文件 <code>${escape(DESKTOP_REL.linux_appimage_name)}</code>（无需 root 权限、不污染系统目录）。</li>
              <li>赋予可执行权限并启动（也可右键文件 → 属性 → 权限 → 勾选「允许作为程序执行」后双击打开）：
                <div class="cur-cmd-box"><code>chmod +x ~/Downloads/${escape(DESKTOP_REL.linux_appimage_name)} &amp;&amp; ~/Downloads/${escape(DESKTOP_REL.linux_appimage_name)}</code><button class="cur-copy-btn" type="button" data-copy-cmd="chmod +x ~/Downloads/${escape(DESKTOP_REL.linux_appimage_name)} && ~/Downloads/${escape(DESKTOP_REL.linux_appimage_name)}">复制</button></div>
              </li>
              <li>打开软件后：下方选主题点 <b>「⚡ 一键安装并切换本机鼠标」</b> 会自动写入 <code>~/.local/share/icons/</code> 并建立 <code>~/.icons/</code> 软链接，同时调用 <code>plasma-apply-cursortheme</code> / <code>gsettings</code> 秒切换！顶部「已安装主题」一排胶囊也可一键切换本机已装的所有光标（刚装的新主题点「刷新主题」即可看到）。</li>
              <li><b>让二次元/萌宠大图更清晰（推荐 36–48px）</b>：在 KDE <code>系统设置 → 颜色和主题 → 鼠标指针</code> 中将大小设为 <b>36 或 48</b>（内置 32/48/64/96px 四档高清不模糊）。</li>
              <li><b>一键还原系统默认光标</b>：在软件里点「恢复系统默认」，或终端执行：
                <div class="cur-cmd-box"><code>plasma-apply-cursortheme breeze_cursors</code><button class="cur-copy-btn" type="button" data-copy-cmd="plasma-apply-cursortheme breeze_cursors">复制</button></div>
              </li>
            </ol>
            <div style="font-size:12px;color:var(--sub)">💡 提示：若 Ubuntu 22.04/24.04 首次运行 AppImage 提示缺少 FUSE，运行 <code>sudo apt install libfuse2</code> 或加上 <code>--appimage-extract-and-run</code> 即可免 FUSE 直接运行。</div>
          </div>

          <div class="cur-guide-pane" data-guide-pane="manual-pack">
            <strong>📦 不装桌面端：直接用网页导出的 .zip / .tar.gz 手动安装</strong>
            <ol class="cur-step-list">
              <li><b>Windows 手动安装 (.zip)</b>：务必先右键压缩包选择 <b>「全部解压缩」</b>（切勿在压缩包预览窗口里点安装）→ 右键 <code>Install.inf</code>（Win11 先点「显示更多选项」）→ 点 <b>「安装」</b> → 打开 <code>设置 → 蓝牙和其他设备 → 鼠标 → 其他鼠标设置 → 指针</code>，在「方案」下拉选中主题并点「确定」。</li>
              <li><b>Linux 手动安装 (.tar.gz)</b>：解压到 <code>~/.local/share/icons/</code> 并建立 <code>~/.icons/</code> 软链接（KDE Plasma 6 识别必需）：
                <div class="cur-cmd-box"><code>mkdir -p ~/.local/share/icons ~/.icons &amp;&amp; tar -xzf 主题包.tar.gz -C ~/.local/share/icons/ &amp;&amp; ln -sfn ~/.local/share/icons/主题名 ~/.icons/主题名 &amp;&amp; plasma-apply-cursortheme 主题名</code><button class="cur-copy-btn" type="button" data-copy-cmd="mkdir -p ~/.local/share/icons ~/.icons && tar -xzf 主题包.tar.gz -C ~/.local/share/icons/ && ln -sfn ~/.local/share/icons/主题名 ~/.icons/主题名 && plasma-apply-cursortheme 主题名">复制</button></div>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </details>
  </section>

  <!-- In-Page 1-Click WeChat QR + Alipay Instant Checkout Modal -->
  <div class="pay-bg" id="curPayModal" role="dialog" aria-modal="true" aria-label="解锁全套宠物鼠标皮肤与AI定制积分">
    <div class="pay-box">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
        <h3 style="margin:0;font-size:17px;font-weight:900">⚡ 一键解锁全部 10 套动态皮肤 + AI 宠物定制积分</h3>
        <button class="pill-btn" id="curPayCloseBtn" type="button" aria-label="Close">✕</button>
      </div>
      <div style="font-size:12.5px;color:var(--sub)">实付积分永不过期（1 元 = 10 积分，全站 AI 绘图/交互小说通用），支付成功 5 秒内自动解锁全部 10 套（含 AI 精绘）与 10 合 1 打包！</div>
      <div class="pay-grid" id="curPayTiers">
        <button class="pay-tier" type="button" data-fen="100" data-cny="1" data-pts="10"><b>¥1.00</b><span>尝鲜赞助 · 解锁 10 套 + 10 积分</span></button>
        <button class="pay-tier active" type="button" data-fen="500" data-cny="5" data-pts="50"><b>¥5.00 🔥</b><span>宠物定制主力 · 解锁 10 套 + 50 积分（4张AI宠物图）</span></button>
        <button class="pay-tier" type="button" data-fen="1000" data-cny="10" data-pts="100"><b>¥10.00</b><span>深度玩家 · 解锁 10 套 + 100 积分</span></button>
        <button class="pay-tier" type="button" data-fen="5000" data-cny="50" data-pts="500"><b>¥50.00</b><span>小红书接单工作室 · 500 积分（接1单回本）</span></button>
      </div>
      <div class="row" style="margin-bottom:8px">
        <button class="btn btn-acc" id="curPayWechatBtn" type="button" style="flex:1">💚 微信扫码直付</button>
        <button class="btn" id="curPayAlipayBtn" type="button" style="flex:1">💙 支付宝收银台</button>
      </div>
      <div id="curPayQrWrap" style="display:none;text-align:center;padding:12px;border-radius:14px;background:var(--muted);margin-top:8px">
        <canvas id="curPayQrCanvas" width="210" height="210" style="background:#fff;padding:8px;border-radius:12px;max-width:100%"></canvas>
        <div id="curPayQrText" style="font-size:12.5px;font-weight:700;margin-top:6px"></div>
        <button class="pill-btn" id="curPayManualCheckBtn" type="button" style="margin-top:8px">🔄 我已支付，立即核验到账</button>
      </div>
      <div id="curPayMsg" style="font-size:12.5px;color:var(--sub);margin-top:8px;line-height:1.5"></div>
      <div id="curPayLoginRow" style="display:none;margin-top:10px">
        <a class="btn btn-acc" href="/#/login?redirect=%2Ftools%2F%3Ftool%3Dcursor" style="width:100%">🔑 先用 30 秒登录 / 注册 Lilyco 账号（到账永不丢失）→</a>
      </div>
    </div>
  </div>
</div>
`;

  // Use String.raw so regexes and newlines inside JS stay 100% literal!
  const extraScript = getCursorCodecInlineJs() + "\n" + getCursorThemesInlineJs() + "\n" + String.raw`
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
  allPanels.forEach(p=>p.classList.toggle('active', p === target));
  if(id === 'cover') drawCover();
  if(id === 'qrcode') renderQr();
  if(id === 'color') syncColorFromHex(document.getElementById('colHex').value);
  if(id === 'cursor') initCursorTool();
  history.replaceState(null, '', '/tools/?tool=' + encodeURIComponent(id));
  window.scrollTo(0, 0);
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
  const padIn = document.getElementById('curPadInput');
  if(padIn) padIn.placeholder = curT('pad_input_ph');
  const padBtn = document.getElementById('curTestClickBtn');
  if(padBtn) padBtn.textContent = curT('pad_btn') + ' (' + curState.clickCount + ')';
  const dpiSel = document.getElementById('curDpiMode');
  if(dpiSel && dpiSel.options.length >= 4){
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
      const gf = document.getElementById('curGuideFold');
      if(gf){ gf.open = true; }
      const target = document.getElementById('curDesktopGuide');
      if(target){ e.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
  }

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
    if(!files.length) return;
    const st = curState.slots[curState.activeRole];
    for(const f of files){
      const url = URL.createObjectURL(f);
      const im = await new Promise((res, rej)=>{
        const img = new Image();
        img.onload = ()=>{ URL.revokeObjectURL(url); res(img); };
        img.onerror = rej;
        img.src = url;
      });
      st.frames.push({ img: im });
    }
    st.activeFrame = st.frames.length - 1;
    // If uploaded image has opaque corners (e.g. white-bg AI output) and bgTol is 0, hint user gently
    try {
      const probe = curRenderSourceToCanvas(st.frames[0].img, 32, 0).getContext('2d').getImageData(0, 0, 32, 32).data;
      if(probe[3] > 240 && st.bgTol === 0){
        st.bgTol = CURSOR_STUDIO_CONFIG.meta.auto_bg_tolerance;
        document.getElementById('curStatusMsg').textContent = curT('msg_auto_bg');
      } else {
        document.getElementById('curStatusMsg').textContent = '✅ +' + files.length + ' (' + curSlotLabel(CUR_SLOTS.find(s=>s.role===curState.activeRole)) + ')';
      }
    } catch {}
    e.target.value = '';
    curRenderAll();
    curRestartAnimLoop();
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
    curDownloadBytes(zipBytes, safeTheme + '_Windows_CursorPack.zip', 'application/zip');
    document.getElementById('curStatusMsg').textContent = '🎉 已打包 Windows 主题：' + Object.keys(roleMap).length + ' 个光标 + Install.inf（' + (zipBytes.length/1024).toFixed(1) + ' KB）';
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
      curDownloadBytes(gzBytes, safeTheme + '_Linux_Xcursor.tar.gz', 'application/gzip');
      document.getElementById('curStatusMsg').textContent = '🐧 已导出 Linux Xcursor 主题包（' + count + ' 槽位含多帧动图与软链接，' + (gzBytes.length/1024).toFixed(1) + ' KB）';
    } else {
      curDownloadBytes(tarBytes, safeTheme + '_Linux_Xcursor.tar', 'application/x-tar');
      document.getElementById('curStatusMsg').textContent = '🐧 已导出 Linux Xcursor 主题包 (.tar，' + (tarBytes.length/1024).toFixed(1) + ' KB）';
    }
  };

  // === 10-Theme Store (with AI HD Pets + Category Filter) & Interactive Desktop Tutorial ===
  let curActiveThemeId = 'NanoRagdollCat';
  let curStoreCat = 'all';
  let curUserUploaded = false;
  let curProUnlocked = (function(){ try { return localStorage.getItem('lyco.cursor.pro') === '1'; } catch { return false; } })();
  let curPaySel = { fen: 500, cny: 5, pts: 50 };
  let curWxPollTimer = null;
  let curWxOrderNo = null;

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
    if(tMeta && tMeta.imageTheme){
      document.getElementById('curStatusMsg').textContent = '⏳ 正在加载 Google AI 96px 超清素材「' + tMeta.nameZh + '」…';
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
    document.getElementById('curStatusMsg').textContent = '✅ 已切换到「' + (tMeta ? (tMeta.icon + ' ' + tMeta.nameZh) : themeId) + '」（含多槽位与 2 帧动图）！快移入右侧试滑区体验';
    curApplyI18n();
    curRenderAll();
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
      const top = document.createElement('div');
      top.className = 'cur-theme-top';
      if(item.imageTheme && item.sprites && item.sprites.Arrow){
        const img = document.createElement('img');
        img.className = 'cur-ai-thumb';
        img.src = item.sprites.Arrow.urls[0];
        img.alt = isEn ? item.nameEn : item.nameZh;
        top.appendChild(img);
      } else {
        const pack = curBuildThemePackById(item.id);
        const thumb = document.createElement('canvas');
        thumb.width = 40; thumb.height = 40;
        thumb.getContext('2d').drawImage(pack.Arrow.frames[0], 0, 0, 40, 40);
        top.appendChild(thumb);
      }
      const badge = document.createElement('span');
      const unlocked = item.tier === 'free' || curProUnlocked;
      badge.className = 'cur-tier-tag' + (unlocked ? '' : ' pro');
      badge.textContent = unlocked ? (item.imageTheme ? (isEn ? 'AI Free' : 'AI免费') : (isEn ? 'Free' : '已解锁')) : (isEn ? item.tagEn : item.tagZh);
      top.appendChild(badge);
      const txt = document.createElement('div');
      txt.className = 'cur-theme-txt';
      txt.innerHTML = '<b>' + item.icon + ' ' + (isEn ? item.nameEn : item.nameZh) + '</b><span class="cur-theme-desc">' + (isEn ? item.descEn : item.descZh) + '</span>';
      card.appendChild(top); card.appendChild(txt);
      card.onclick = ()=>{ void curLoadThemeById(item.id); };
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

  function curClosePayModal(){
    document.getElementById('curPayModal').classList.remove('open');
    if(curWxPollTimer){ clearInterval(curWxPollTimer); curWxPollTimer = null; }
  }
  function curOpenPayModal(msg){
    document.getElementById('curPayModal').classList.add('open');
    document.getElementById('curPayQrWrap').style.display = 'none';
    document.getElementById('curPayLoginRow').style.display = 'none';
    document.getElementById('curPayMsg').textContent = msg || '选择套餐后点击微信扫码或支付宝，到账后自动解锁全部 8 套动态皮肤！';
  }

  document.getElementById('curOpenPayBtn').onclick = ()=>curOpenPayModal();
  document.getElementById('curPayCloseBtn').onclick = curClosePayModal;
  document.getElementById('curPayModal').addEventListener('click', (e)=>{ if(e.target.id === 'curPayModal') curClosePayModal(); });
  document.querySelectorAll('#curPayTiers .pay-tier').forEach(btn=>{
    btn.onclick = ()=>{
      document.querySelectorAll('#curPayTiers .pay-tier').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      curPaySel = { fen: Number(btn.dataset.fen), cny: Number(btn.dataset.cny), pts: Number(btn.dataset.pts) };
    };
  });

  async function curCheckWechatOrder(orderNo){
    const r = await fetch('/wallet-api/api/payments/wechat/orders/' + encodeURIComponent(orderNo) + '/check', { credentials: 'include' });
    const d = await r.json().catch(()=>({}));
    if(d && d.status === 'paid'){
      if(curWxPollTimer){ clearInterval(curWxPollTimer); curWxPollTimer = null; }
      curMarkProUnlocked('付款成功！永久积分已到账，全部 8 套动态皮肤与 8 合 1 打包已永久解锁！');
      document.getElementById('curPayMsg').textContent = '✅ 支付成功！已解锁全套 8 款皮肤导出 + 积分已入账！';
      setTimeout(curClosePayModal, 1400);
      return true;
    }
    return false;
  }

  document.getElementById('curPayManualCheckBtn').onclick = async ()=>{
    if(!curWxOrderNo) return;
    const ok = await curCheckWechatOrder(curWxOrderNo);
    if(!ok) document.getElementById('curPayMsg').textContent = '暂未检测到到账，请完成微信扫码后稍等 3 秒再试。';
  };

  document.getElementById('curPayWechatBtn').onclick = async ()=>{
    const msgEl = document.getElementById('curPayMsg');
    msgEl.textContent = '正在创建微信收款码…';
    document.getElementById('curPayLoginRow').style.display = 'none';
    try {
      const ref = 'cur_wx_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
      const r = await fetch('/wallet-api/api/payments/wechat/intents', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount_fen: curPaySel.fen, reference: ref, plan_name: '宠物光标8合1解锁+' + curPaySel.pts + 'AI积分' }),
      });
      const d = await r.json().catch(()=>({}));
      if(r.status === 401){
        msgEl.textContent = '请先登录 Lilyco 账号（确保积分与解锁状态永久绑定到你的账号），登录后立即扫码！';
        document.getElementById('curPayLoginRow').style.display = 'block';
        return;
      }
      if(!r.ok || !d.ok || !d.code_url){
        msgEl.textContent = '❌ ' + (d.message || '微信下单失败，请改用支付宝或稍后重试');
        return;
      }
      curWxOrderNo = d.order_no;
      curDrawQrOnCanvas(document.getElementById('curPayQrCanvas'), d.code_url);
      document.getElementById('curPayQrText').textContent = '微信扫码支付 ¥' + curPaySel.cny.toFixed(2) + ' → 解锁 8 套 + 到账 ' + curPaySel.pts + ' 积分';
      document.getElementById('curPayQrWrap').style.display = 'block';
      msgEl.textContent = '订单 ' + d.order_no + ' 已创建，每 3 秒自动检测付款状态…';
      if(curWxPollTimer) clearInterval(curWxPollTimer);
      curWxPollTimer = setInterval(()=>{ curCheckWechatOrder(d.order_no).catch(()=>{}); }, 3000);
    } catch (err) {
      msgEl.textContent = '❌ 网络错误：' + err.message;
    }
  };

  document.getElementById('curPayAlipayBtn').onclick = async ()=>{
    const msgEl = document.getElementById('curPayMsg');
    msgEl.textContent = '正在创建支付宝收银台…';
    document.getElementById('curPayLoginRow').style.display = 'none';
    try {
      const ref = 'cur_ap_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
      const r = await fetch('/wallet-api/api/payments/alipay/intents', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount_cny: curPaySel.cny, reference: ref, plan_name: '宠物光标8合1解锁+' + curPaySel.pts + 'AI积分', return_url: location.href }),
      });
      const d = await r.json().catch(()=>({}));
      if(r.status === 401){
        msgEl.textContent = '请先登录 Lilyco 账号（确保积分与解锁状态永久绑定到你的账号），登录后立即支付！';
        document.getElementById('curPayLoginRow').style.display = 'block';
        return;
      }
      if(!r.ok || !d.ok || !d.payment_url){
        msgEl.textContent = '❌ ' + (d.message || '支付宝创建失败，请改用微信扫码');
        return;
      }
      window.open(d.payment_url, '_blank', 'noopener,noreferrer');
      msgEl.textContent = '✅ 已打开支付宝收银台（订单 ' + d.order_no + '），支付完成后刷新本页即自动解锁全部 8 套！';
    } catch (err) {
      msgEl.textContent = '❌ 网络错误：' + err.message;
    }
  };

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
  document.getElementById('curAiRefInput').onchange = async (e)=>{
    const file = e.target.files && e.target.files[0];
    if(!file) return;
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej)=>{ const i = new Image(); i.onload = ()=>res(i); i.onerror = rej; i.src = url; });
      const maxDim = 512;
      const sc = Math.min(1, maxDim / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.width * sc));
      cv.height = Math.max(1, Math.round(img.height * sc));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      curAiRefB64 = cv.toDataURL('image/jpeg', 0.86);
      const th = document.getElementById('curAiRefThumb');
      th.src = curAiRefB64; th.style.display = 'inline-block';
      document.getElementById('curAiRefClearBtn').style.display = 'inline-flex';
      document.getElementById('curAiJobStatus').textContent = '✅ 参考图已就绪（' + cv.width + '×' + cv.height + '），输入描述即可生成同角色 4 动作鼠标！';
    } finally {
      URL.revokeObjectURL(url);
      e.target.value = '';
    }
  };
  document.getElementById('curAiRefClearBtn').onclick = ()=>{
    curAiRefB64 = '';
    document.getElementById('curAiRefThumb').style.display = 'none';
    document.getElementById('curAiRefClearBtn').style.display = 'none';
  };

  async function curRefreshClusterStatus(){
    const box = document.getElementById('curClusterPills');
    if(!box) return;
    try {
      const r = await fetch('/api/v1/cursors/workers/status', { credentials: 'include' });
      const d = await r.json();
      if(!r.ok || !d.ok) throw new Error('offline');
      const pills = [];
      pills.push('<span class="cur-cpill ' + (d.ssh_pool_online > 0 ? 'ok' : '') + '">🖥️ SSH 分布式引擎: ' + d.ssh_pool_online + ' 台在线</span>');
      pills.push('<span class="cur-cpill ' + (d.gcloud_overflow_ready ? 'ok' : '') + '">☁️ GCloud Serverless 弹性算力: ' + (d.gcloud_overflow_ready ? '就绪' : '待机') + '</span>');
      pills.push('<span class="cur-cpill">📋 当前排队任务: ' + d.queued_jobs + '</span>');
      pills.push('<span class="cur-cpill ok">🪙 创作者分成: ' + d.royalty_percent + '% 永久积分</span>');
      box.innerHTML = pills.join('');
      const vipHint = document.getElementById('curVipTierHint');
      if(vipHint) vipHint.textContent = '⚡ VIP 优先插队 · ' + d.vip_gen_cost + ' 积分/套（标准 ' + d.standard_gen_cost + ' 积分，失败全额退）';
    } catch {
      box.innerHTML = '<span class="cur-cpill">☁️ Serverless 集群待连接（刷新重试）</span>';
    }
  }

  async function curApplyGeneratedSlots(slotsObj, themeLabel){
    for(const meta of CUR_SLOTS){
      const s = slotsObj[meta.role];
      if(s && Array.isArray(s.frames_b64) && s.frames_b64.length){
        const imgs = await Promise.all(s.frames_b64.map(b64 => curLoadImageToCanvas(b64.startsWith('data:') ? b64 : ('data:image/png;base64,' + b64))));
        curState.slots[meta.role] = {
          frames: imgs.map(cv=>({ img: cv })),
          hotX: Number(s.hotX) ?? meta.defHot[0],
          hotY: Number(s.hotY) ?? meta.defHot[1],
          bgTol: 0,
          delayMs: Number(s.delayMs) || 340,
          activeFrame: 0,
        };
      } else {
        curState.slots[meta.role] = { frames: [], hotX: meta.defHot[0], hotY: meta.defHot[1], bgTol: 0, delayMs: 320, activeFrame: 0 };
      }
    }
    curUserUploaded = true;
    curState.activeRole = 'Arrow';
    if(themeLabel) document.getElementById('curThemeName').value = sanitizeAsciiThemeName(themeLabel);
    curRenderAll();
    curRestartAnimLoop();
  }

  document.getElementById('curAiGenBtn').onclick = async ()=>{
    const prompt = (document.getElementById('curAiPrompt').value || '').trim();
    const style = document.getElementById('curAiStyle').value;
    const stEl = document.getElementById('curAiJobStatus');
    if(prompt.length < 2){
      stEl.textContent = '⚠️ 请先输入角色或宠物描述（至少 2 个字）';
      return;
    }
    const btn = document.getElementById('curAiGenBtn');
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
        stEl.innerHTML = '🔑 请先 <a href="/#/login?redirect=%2Ftools%2F%3Ftool%3Dcursor" style="color:var(--acc);font-weight:800">登录 Lilyco 账号 →</a> 再调用 AI 分布式生成（支持 VIP 优先插队）。';
        return;
      }
      if(r.status === 402){
        stEl.textContent = '🪙 ' + (d.message || '积分不足，请先充值积分');
        curOpenPayModal(d.message || '积分不足：¥1 = 10 积分即可生成整套 AI 动态鼠标并自动开启 VIP 优先插队！');
        return;
      }
      if(!r.ok || !d.ok){
        stEl.textContent = '❌ ' + (d.message || '提交任务失败');
        return;
      }
      const tierBadge = d.tier === 'vip' ? '⚡ VIP 优先插队通道' : '📋 标准队列';
      stEl.textContent = tierBadge + ' · 已入队（第 ' + d.queue_position + ' 位，消耗 ' + d.cost_points + ' 积分），等待分布式引擎接单…';

      for(let i = 0; i < 65; i++){
        await new Promise(res=>setTimeout(res, 2500));
        const pr = await fetch('/api/v1/cursors/jobs/' + encodeURIComponent(d.job_id), {
          credentials: 'include',
          headers: curAuthHeaders(),
        });
        const pd = await pr.json().catch(()=>({}));
        if(!pr.ok || !pd.ok) continue;
        if(pd.status === 'queued'){
          stEl.textContent = tierBadge + ' · 排队第 ' + pd.queue_position + ' 位，即将分配至分布式算力引擎…';
        } else if(pd.status === 'running'){
          stEl.textContent = '⚙️ 算力引擎 ' + (pd.worker_node || 'distributed-worker') + ' 正在并行生成 4 动作 + 自动抠图校准热区（约 25–45 秒）…';
        } else if(pd.status === 'completed' && pd.result && pd.result.slots){
          await curApplyGeneratedSlots(pd.result.slots, 'LilycoAI_' + Date.now().toString(36).slice(-4));
          stEl.textContent = '🎉 生成完成（执行引擎：' + (pd.worker_node || 'serverless') + '，耗时 ' + ((pd.result.duration_ms||0)/1000).toFixed(1) + 's）！已载入编辑器，可立即试滑、导出或发布到社区商店赚 5% 分成！';
          document.getElementById('curPubTitle').value = prompt.slice(0, 20);
          void curRefreshClusterStatus();
          return;
        } else if(pd.status === 'failed'){
          stEl.textContent = '❌ ' + (pd.error || '生成失败，消耗积分已自动全额退回');
          return;
        }
      }
      stEl.textContent = '⏳ 生成耗时较长，请稍后刷新或重试。';
    } catch (err) {
      stEl.textContent = '❌ 网络异常：' + err.message;
    } finally {
      btn.disabled = false;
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
  async function curLoadCommunityMarket(){
    const grid = document.getElementById('curUgcGrid');
    if(!grid) return;
    const q = (document.getElementById('curUgcSearch')?.value || '').trim();
    try {
      const url = '/api/v1/cursors/market?sort=' + encodeURIComponent(curUgcSort) + (q ? ('&q=' + encodeURIComponent(q)) : '');
      const r = await fetch(url, { credentials: 'include', headers: curAuthHeaders() });
      const d = await r.json().catch(()=>({}));
      if(!r.ok || !d.ok) throw new Error(d.message || '加载失败');
      if(d.creator_summary){
        const cs = d.creator_summary;
        const line = document.getElementById('curCreatorStatsLine');
        if(line) line.textContent = '👤 我的创作者收益：已发布 ' + cs.published_count + ' 套 · 累计下载 ' + cs.total_downloads + ' 次 · 累计 5% 分成入账 +' + cs.total_royalty_earned + ' 积分！';
      }
      if(!d.themes || !d.themes.length){
        grid.innerHTML = '<div style="font-size:12.5px;color:var(--sub);padding:10px">暂无符合条件的社区作品 —— 成为第一位在上方发布原创鼠标皮肤、赚取 5% 积分分成的创作者吧！</div>';
        return;
      }
      grid.innerHTML = '';
      for(const item of d.themes){
        const el = document.createElement('div');
        el.className = 'cur-ugc-item';
        const imgSrc = item.preview_arrow_b64.startsWith('data:') ? item.preview_arrow_b64 : ('data:image/png;base64,' + item.preview_arrow_b64);
        const priceLabel = item.price_points === 0 ? '🆓 免费' : (item.already_owned ? '✅ 已拥有 (免费重下)' : ('🪙 ' + item.price_points + ' 积分 · 作者得 ' + item.royalty_points + ' 积分'));
        const dlBtnText = item.price_points === 0 || item.already_owned ? '⬇️ 载入并导出双端包' : ('🪙 ' + item.price_points + ' 积分下载双端包');
        el.innerHTML =
          '<div class="cur-ugc-top">' +
            '<img src="' + imgSrc + '" alt="">' +
            '<div style="min-width:0;flex:1">' +
              '<b style="display:block;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></b>' +
              '<div class="cur-ugc-meta"><span>@</span><span>⬇️ ' + item.downloads_count + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="cur-ugc-desc" style="font-size:12px;color:var(--sub);line-height:1.45"></div>' +
          '<div class="cur-ugc-meta"><span class="cur-cpill" style="padding:2px 8px">' + priceLabel + '</span></div>' +
          '<div class="row" style="margin:2px 0 0;gap:6px">' +
            '<button class="pill-btn cur-ugc-prev" type="button">👀 试滑箭头</button>' +
            '<button class="btn btn-acc cur-ugc-dl" type="button" style="flex:1;padding:6px 10px;font-size:12px">' + dlBtnText + '</button>' +
          '</div>';
        el.querySelector('b').textContent = item.title;
        el.querySelector('.cur-ugc-meta span').textContent = '@' + item.author_name;
        el.querySelector('.cur-ugc-desc').textContent = item.description || '';
        el.querySelector('.cur-ugc-prev').onclick = async ()=>{
          const cv = await curLoadImageToCanvas(imgSrc);
          curState.slots.Arrow = { frames: [{ img: cv }], hotX: 2, hotY: 2, bgTol: 0, delayMs: 320, activeFrame: 0 };
          curState.activeRole = 'Arrow';
          curRenderAll();
          document.getElementById('curPreviewPad')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          document.getElementById('curStatusMsg').textContent = '👀 正在免费试滑社区作品《' + item.title + '》箭头，喜欢可点击积分下载全套 Win/Linux 双端包！';
        };
        el.querySelector('.cur-ugc-dl').onclick = async ()=>{
          try {
            const dr = await fetch('/api/v1/cursors/market/' + encodeURIComponent(item.id) + '/download', {
              method: 'POST',
              credentials: 'include',
              headers: curAuthHeaders(),
            });
            const dd = await dr.json().catch(()=>({}));
            if(dr.status === 401){
              curOpenPayModal('请先登录 Lilyco 账号再下载积分社区皮肤（已购皮肤永久绑定账号免费重下）！');
              document.getElementById('curPayLoginRow').style.display = 'block';
              return;
            }
            if(dr.status === 402){
              curOpenPayModal(dd.message || ('下载《' + item.title + '》需要 ' + item.price_points + ' 积分，充值后立即解锁！'));
              return;
            }
            if(!dr.ok || !dd.ok){
              document.getElementById('curStatusMsg').textContent = '❌ ' + (dd.message || '下载失败');
              return;
            }
            await curApplyGeneratedSlots(dd.slots, item.title);
            document.getElementById('curStatusMsg').textContent = dd.price_paid > 0
              ? ('🎉 已解锁《' + item.title + '》（消耗 ' + dd.price_paid + ' 积分，已向原作者结算 5% 分成 +' + dd.royalty_paid + ' 积分），正在导出 Windows 包，Linux 包可点右侧按钮导出！')
              : ('🎉 已免费载入《' + item.title + '》，点击导出按钮即可保存 Win/Linux 双端包！');
            void curLoadCommunityMarket();
            document.getElementById('curExportZipBtn')?.click();
          } catch (err) {
            document.getElementById('curStatusMsg').textContent = '❌ 网络异常：' + err.message;
          }
        };
        grid.appendChild(el);
      }
    } catch {
      grid.innerHTML = '<div style="font-size:12.5px;color:var(--sub)">社区广场暂未响应，点击上方「刷新广场」重试。</div>';
    }
  }

  document.querySelectorAll('#curUgcTabs .cur-cat-btn').forEach(btn=>{
    btn.onclick = ()=>{
      document.querySelectorAll('#curUgcTabs .cur-cat-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      curUgcSort = btn.dataset.ugcSort || 'hot';
      void curLoadCommunityMarket();
    };
  });
  document.getElementById('curUgcRefreshBtn').onclick = ()=>{ void curLoadCommunityMarket(); void curRefreshClusterStatus(); };
  document.getElementById('curUgcSearch').addEventListener('keydown', (e)=>{ if(e.key === 'Enter') void curLoadCommunityMarket(); });
  void curRefreshClusterStatus();
  void curLoadCommunityMarket();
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
