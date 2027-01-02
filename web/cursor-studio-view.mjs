// Flagship Commercial UI for Lilyco Cursor Skin Studio (/tools/?tool=cursor)
// Modular CSS + Editorial Split Hero + Interactive Mini-OS Playground + Unified Store + AI Studio + Creator Desk

const SVG = {
  sparkles: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/></svg>`,
  store: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/></svg>`,
  upload: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>`,
  sliders: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/></svg>`,
  download: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
  image: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>`,
  monitor: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>`,
  heart: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  sun: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
  moon: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
  refresh: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>`,
  search: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  arrowRight: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
  package: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>`,
  crown: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/></svg>`,
  folder: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>`,
  book: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>`,
  checkCircle: `<svg class="cur-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>`,
};

export function getCursorStudioCss() {
  return `
/* === Flagship Cursor Skin Studio === */
.cur-ic{width:15px;height:15px;flex-shrink:0;display:inline-block;vertical-align:middle}
.wb-bar.wb-cursor-focus .wb-quick-pills,.wb-bar.wb-cursor-focus .wb-switch-toggle{display:none!important}
.wb-bar.wb-cursor-focus::after{content:"Lilyco Cursor Studio · Win & Linux";font-size:12px;font-weight:700;color:var(--sub2);letter-spacing:.02em;padding:4px 10px;border-radius:999px;border:1px solid var(--bd);background:var(--surface)}
#panel-cursor{background:transparent;border:none;box-shadow:none;padding:0;border-radius:0;overflow:visible}

/* Checkerboard stage utility (bright & crisp in both themes) */
.cur-checker{
  background-color:#f8fafc;
  background-image:
    linear-gradient(45deg,#e2e8f0 25%,transparent 25%),
    linear-gradient(-45deg,#e2e8f0 25%,transparent 25%),
    linear-gradient(45deg,transparent 75%,#e2e8f0 75%),
    linear-gradient(-45deg,transparent 75%,#e2e8f0 75%);
  background-size:14px 14px;
  background-position:0 0,0 7px,7px -7px,-7px 0;
}
html[data-theme="dark"] .cur-checker{
  background-color:#1f2430;
  background-image:
    linear-gradient(45deg,#2a3040 25%,transparent 25%),
    linear-gradient(-45deg,#2a3040 25%,transparent 25%),
    linear-gradient(45deg,transparent 75%,#2a3040 75%),
    linear-gradient(-45deg,transparent 75%,#2a3040 75%);
}

/* Split Interactive Hero */
.cur-hero-card{
  position:relative;
  display:grid;
  grid-template-columns:minmax(0,1.06fr) minmax(0,1fr);
  gap:24px;
  align-items:center;
  padding:26px 28px;
  border-radius:24px;
  background:var(--surface);
  border:1px solid var(--bd);
  box-shadow:0 1px 2px rgba(0,0,0,.04),0 18px 48px rgba(15,23,42,.06);
  overflow:hidden;
}
html[data-theme="dark"] .cur-hero-card{
  background:linear-gradient(155deg,#171a22 0%,#12151c 100%);
  border-color:rgba(255,255,255,.08);
  box-shadow:0 20px 56px rgba(0,0,0,.42);
}
.cur-hero-card::before{
  content:"";position:absolute;top:-110px;right:-80px;width:360px;height:360px;border-radius:50%;
  background:radial-gradient(circle,rgba(234,88,12,.14),rgba(236,72,153,.06) 45%,transparent 72%);
  pointer-events:none;
}
html[data-theme="dark"] .cur-hero-card::before{
  background:radial-gradient(circle,rgba(251,146,60,.16),rgba(139,92,246,.08) 45%,transparent 72%);
}
.cur-hero-copy{position:relative;z-index:1;display:flex;flex-direction:column;gap:14px;min-width:0}
.cur-eyebrow{
  display:inline-flex;align-items:center;gap:8px;align-self:flex-start;
  padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700;
  color:var(--sub);background:var(--muted);border:1px solid var(--bd);
}
.cur-eyebrow-dot{width:7px;height:7px;border-radius:50%;background:#10b981;box-shadow:0 0 0 3px rgba(16,185,129,.22)}
.cur-hero-title{
  margin:0;font-size:clamp(24px,3vw,33px);font-weight:900;line-height:1.18;
  letter-spacing:-.03em;color:var(--fg);
}
.cur-hero-accent{
  background:linear-gradient(120deg,#ea580c 0%,#f97316 48%,#ec4899 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent;
}
html[data-theme="dark"] .cur-hero-accent{
  background:linear-gradient(120deg,#fb923c 0%,#fdba74 45%,#f472b6 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent;
}
.cur-hero-lead{margin:0;font-size:14px;line-height:1.65;color:var(--sub);max-width:48ch}

/* Interactive 5-Skin Hero Dock */
.cur-dock-wrap{display:flex;flex-direction:column;gap:7px}
.cur-dock-label{font-size:11.5px;font-weight:700;color:var(--sub2);letter-spacing:.03em;text-transform:uppercase}
.cur-dock{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
.cur-dock-item{
  display:flex;flex-direction:column;align-items:center;gap:5px;padding:8px 6px;
  border-radius:14px;border:1.5px solid var(--bd);background:var(--muted);
  cursor:pointer;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease,background .16s ease;
  min-width:0;
}
.cur-dock-item:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--acc) 55%,var(--bd));background:var(--surface)}
.cur-dock-item.active{
  border-color:var(--acc);background:var(--surface);
  box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 18%,transparent),0 8px 18px rgba(234,88,12,.14);
}
.cur-dock-art{
  width:46px;height:46px;border-radius:11px;display:grid;place-items:center;overflow:hidden;
  border:1px solid var(--bd);
}
.cur-dock-art img,.cur-dock-art canvas{width:40px;height:40px;object-fit:contain}
.cur-dock-art canvas{image-rendering:pixelated}
.cur-dock-item span{font-size:11.5px;font-weight:700;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}

.cur-hero-ctas{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:2px}
.cur-btn-primary{
  display:inline-flex;align-items:center;justify-content:center;gap:7px;
  padding:10px 18px;border-radius:12px;border:none;cursor:pointer;font-size:13.5px;font-weight:800;
  color:#fff;background:linear-gradient(135deg,#ea580c,#f97316);
  box-shadow:0 6px 18px rgba(234,88,12,.28);transition:transform .14s,box-shadow .14s,filter .14s;
  min-height:42px;
}
.cur-btn-primary:hover{transform:translateY(-1px);box-shadow:0 10px 24px rgba(234,88,12,.36);filter:brightness(1.04)}
.cur-btn-primary:disabled{opacity:.55;cursor:not-allowed;transform:none}
.cur-btn-secondary{
  display:inline-flex;align-items:center;justify-content:center;gap:7px;
  padding:10px 16px;border-radius:12px;border:1px solid var(--bd);cursor:pointer;
  font-size:13.5px;font-weight:700;color:var(--fg);background:var(--surface);
  transition:border-color .14s,background .14s,transform .14s;min-height:42px;
}
.cur-btn-secondary:hover{border-color:var(--acc);background:var(--muted);transform:translateY(-1px)}
.cur-btn-ghost{
  display:inline-flex;align-items:center;gap:5px;padding:8px 10px;border-radius:10px;border:none;
  background:transparent;color:var(--sub);font-size:13px;font-weight:700;cursor:pointer;transition:.14s;
}
.cur-btn-ghost:hover{color:var(--acc);background:var(--acc-bg)}

/* Right Column: Interactive Mini-OS Desktop Playground */
.cur-hero-stage{position:relative;z-index:1;display:flex;flex-direction:column;gap:10px;min-width:0}
.cur-os-win{
  border-radius:18px;border:1px solid var(--bd);overflow:hidden;
  box-shadow:0 14px 36px rgba(15,23,42,.12);
  background:var(--surface);
  transition:background .2s ease;
}
html[data-theme="dark"] .cur-os-win{box-shadow:0 16px 40px rgba(0,0,0,.45)}
.cur-os-bar{
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:9px 13px;border-bottom:1px solid var(--bd);
  background:color-mix(in srgb,var(--surface) 88%,var(--muted));
}
.cur-os-dots{display:flex;align-items:center;gap:6px}
.cur-os-dots i{display:block;width:10px;height:10px;border-radius:50%}
.cur-os-dots i:nth-child(1){background:#ff5f57}
.cur-os-dots i:nth-child(2){background:#febc2e}
.cur-os-dots i:nth-child(3){background:#28c840}
.cur-os-name{
  font-size:12px;font-weight:800;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  padding:2px 10px;border-radius:999px;background:var(--muted);border:1px solid var(--bd);
}
.cur-os-wall-toggle{
  display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:999px;
  border:1px solid var(--bd);background:var(--surface);color:var(--sub);font-size:11.5px;font-weight:700;cursor:pointer;
}
.cur-os-wall-toggle:hover{border-color:var(--acc);color:var(--fg)}

.cur-os-canvas{
  position:relative;padding:18px 16px 16px;min-height:208px;
  display:flex;flex-direction:column;justify-content:space-between;gap:14px;
  background:
    radial-gradient(circle at 18% 18%,rgba(251,146,60,.22),transparent 48%),
    radial-gradient(circle at 86% 78%,rgba(236,72,153,.18),transparent 52%),
    linear-gradient(145deg,#fffaf5 0%,#f1f5f9 100%);
  color:#0f172a;
  user-select:none;
}
.cur-os-canvas.wall-dark{
  background:
    radial-gradient(circle at 18% 18%,rgba(251,146,60,.22),transparent 50%),
    radial-gradient(circle at 86% 80%,rgba(99,102,241,.24),transparent 52%),
    linear-gradient(145deg,#0f172a 0%,#1e1b2e 100%);
  color:#f8fafc;
}
.cur-os-tip{
  display:inline-flex;align-items:center;gap:6px;align-self:flex-start;
  padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:700;
  background:rgba(255,255,255,.78);color:#1e293b;backdrop-filter:blur(8px);
  border:1px solid rgba(15,23,42,.08);
}
.cur-os-canvas.wall-dark .cur-os-tip{
  background:rgba(15,23,42,.66);color:#e2e8f0;border-color:rgba(255,255,255,.12);
}
.cur-os-widgets{
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:stretch;
}
.cur-os-zone{
  display:flex;align-items:center;justify-content:center;gap:7px;
  padding:11px 12px;border-radius:13px;font-size:12.5px;font-weight:800;
  background:rgba(255,255,255,.84);color:#0f172a;border:1px solid rgba(15,23,42,.1);
  backdrop-filter:blur(10px);transition:transform .14s,box-shadow .14s,border-color .14s;
  min-height:44px;
}
.cur-os-canvas.wall-dark .cur-os-zone{
  background:rgba(24,27,36,.78);color:#f8fafc;border-color:rgba(255,255,255,.12);
}
.cur-os-zone:hover{transform:translateY(-1px);border-color:var(--acc);box-shadow:0 6px 18px rgba(234,88,12,.16)}
.cur-os-like{background:linear-gradient(135deg,#ea580c,#f97316)!important;color:#fff!important;border-color:transparent!important}
.cur-os-input{
  grid-column:1 / -1;width:100%;padding:10px 13px!important;border-radius:12px!important;
  background:rgba(255,255,255,.92)!important;color:#0f172a!important;
  border:1px solid rgba(15,23,42,.12)!important;font-size:13px!important;
}
.cur-os-canvas.wall-dark .cur-os-input{
  background:rgba(15,23,42,.82)!important;color:#f8fafc!important;border-color:rgba(255,255,255,.14)!important;
}
.cur-os-busy{position:relative}
.cur-os-pulse{width:8px;height:8px;border-radius:50%;background:#38bdf8;box-shadow:0 0 0 4px rgba(56,189,248,.22);animation:curPulse 1.6s infinite}
@keyframes curPulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.3);opacity:.6}}
.cur-os-float{
  position:absolute;pointer-events:none;font-size:13px;font-weight:900;color:#fb7185;
  animation:curFloatUp .75s ease-out forwards;z-index:5;
}
@keyframes curFloatUp{0%{opacity:1;transform:translateY(0) scale(1)}100%{opacity:0;transform:translateY(-34px) scale(1.25)}}

/* 4-Action Filmstrip + Hero Export Bar */
.cur-filmstrip-bar{
  display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;
  padding:10px 12px;border-radius:15px;background:var(--muted);border:1px solid var(--bd);
}
.cur-filmstrip{display:flex;align-items:center;gap:6px}
.cur-film-chip{
  display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 6px;border-radius:10px;
  border:1px solid var(--bd);background:var(--surface);cursor:pointer;transition:.14s;min-width:52px;
}
.cur-film-chip:hover,.cur-film-chip.active{border-color:var(--acc)}
.cur-film-chip canvas{width:30px;height:30px;border-radius:6px}
.cur-film-chip span{font-size:10.5px;font-weight:700;color:var(--sub);line-height:1.1}
.cur-hero-exp{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.cur-mini-exp{
  display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border-radius:10px;
  border:1px solid var(--bd);background:var(--surface);color:var(--fg);font-size:12px;font-weight:800;
  cursor:pointer;transition:.14s;min-height:36px;
}
.cur-mini-exp:hover{border-color:var(--acc);color:var(--acc)}
.cur-mini-exp.primary{background:var(--fg);color:var(--bg);border-color:transparent}
.cur-mini-exp.primary:hover{opacity:.9;color:var(--bg)}

/* 4-Step End-to-End Visual Onboarding Journey Strip */
.cur-journey{
  display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;
  margin:14px 0 0;
}
.cur-jstep{
  display:flex;align-items:flex-start;gap:10px;padding:12px 13px;border-radius:15px;
  border:1px solid var(--bd);background:var(--surface);cursor:pointer;text-align:left;
  transition:border-color .15s,transform .15s,box-shadow .15s;min-width:0;
}
html[data-theme="dark"] .cur-jstep{background:#161921;border-color:rgba(255,255,255,.08)}
.cur-jstep:hover{border-color:var(--acc);transform:translateY(-2px);box-shadow:0 8px 20px rgba(15,23,42,.08)}
.cur-jnum{
  width:24px;height:24px;border-radius:8px;flex-shrink:0;display:grid;place-items:center;
  font-size:12px;font-weight:900;background:var(--acc-bg);color:var(--acc-fg);
}
.cur-jtxt{min-width:0}
.cur-jtxt b{display:block;font-size:12.5px;font-weight:800;color:var(--fg);line-height:1.25}
.cur-jtxt span{display:block;font-size:11.5px;color:var(--sub);line-height:1.38;margin-top:2px}

/* Vault Badge & My Skins Cards */
.cur-badge-cnt{
  display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;
  padding:0 6px;border-radius:999px;font-size:11px;font-weight:900;
  background:var(--acc);color:#fff;line-height:1;
}
.cur-badge-cnt:empty{display:none}
.cur-vault-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(272px,1fr));gap:14px;margin-top:4px}
.cur-vault-card{
  border-radius:18px;border:1px solid var(--bd);background:var(--surface);overflow:hidden;
  display:flex;flex-direction:column;transition:border-color .15s,box-shadow .15s;min-width:0;
}
html[data-theme="dark"] .cur-vault-card{background:#1b1f29;border-color:rgba(255,255,255,.08)}
.cur-vault-card:hover{border-color:color-mix(in srgb,var(--acc) 55%,var(--bd));box-shadow:0 12px 28px rgba(15,23,42,.09)}
.cur-vault-head{display:flex;align-items:center;gap:12px;padding:13px 14px;border-bottom:1px solid var(--bd)}
.cur-vault-thumb{
  width:56px;height:56px;border-radius:13px;border:1px solid var(--bd);display:grid;place-items:center;
  flex-shrink:0;overflow:hidden;
}
.cur-vault-thumb img{width:48px;height:48px;object-fit:contain;border-radius:8px}
.cur-vault-info{min-width:0;flex:1}
.cur-vault-info b{display:block;font-size:13.5px;font-weight:800;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cur-vault-meta{font-size:11.5px;color:var(--sub);margin-top:3px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.cur-st-pill{padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800}
.cur-st-pill.done{background:rgba(16,185,129,.15);color:#047857}
html[data-theme="dark"] .cur-st-pill.done{background:rgba(16,185,129,.22);color:#6ee7b7}
.cur-st-pill.run{background:rgba(234,88,12,.16);color:#c2410c}
html[data-theme="dark"] .cur-st-pill.run{background:rgba(251,146,60,.22);color:#fdba74}
.cur-st-pill.fail{background:rgba(239,68,68,.14);color:#b91c1c}
html[data-theme="dark"] .cur-st-pill.fail{background:rgba(239,68,68,.22);color:#fca5a5}
.cur-vault-acts{padding:11px 13px;display:flex;flex-wrap:wrap;gap:6px}
.cur-vault-acts button{flex:1 1 auto;min-height:34px;padding:5px 9px;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid var(--bd);background:var(--muted);color:var(--fg);transition:.14s}
.cur-vault-acts button:hover{border-color:var(--acc);color:var(--acc)}
.cur-vault-acts button.primary{background:var(--fg);color:var(--bg);border-color:transparent}
.cur-vault-acts button.primary:hover{background:var(--acc);color:#fff}
.cur-vault-empty{
  padding:22px 18px;border-radius:16px;border:1.5px dashed var(--bd);background:var(--muted);
  display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;
}

/* AI Post-Generation Next-Steps Card */
.cur-done-guide{
  margin-top:12px;padding:14px 16px;border-radius:16px;
  background:rgba(16,185,129,.09);border:1.5px solid rgba(16,185,129,.35);
  display:none;flex-direction:column;gap:10px;
}
html[data-theme="dark"] .cur-done-guide{background:rgba(16,185,129,.12);border-color:rgba(52,211,153,.32)}
.cur-done-guide.show{display:flex}
.cur-done-head{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:900;color:#047857}
html[data-theme="dark"] .cur-done-head{color:#6ee7b7}
.cur-done-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.cur-done-steps button{
  padding:9px 10px;border-radius:11px;border:1px solid var(--bd);background:var(--surface);
  color:var(--fg);font-size:12px;font-weight:800;cursor:pointer;text-align:center;transition:.14s;
}
.cur-done-steps button:hover{border-color:var(--acc);color:var(--acc)}
.cur-done-steps button.primary{background:var(--acc);color:#fff;border-color:transparent}

/* Segmented Studio Nav (5 tabs) */
.cur-hero-nav{
  display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;
  margin:14px 0 16px;padding:5px;border-radius:16px;
  background:var(--muted);border:1px solid var(--bd);
}
.cur-hero-tab{
  display:flex;align-items:center;justify-content:center;gap:8px;
  padding:11px 14px;border-radius:12px;border:1px solid transparent;
  background:transparent;cursor:pointer;text-align:left;transition:.16s;min-width:0;
}
.cur-hero-tab:hover{background:color-mix(in srgb,var(--surface) 60%,transparent)}
.cur-hero-tab.active{
  background:var(--surface);border-color:var(--bd);
  box-shadow:0 2px 10px rgba(15,23,42,.08);
}
html[data-theme="dark"] .cur-hero-tab.active{
  background:#222632;border-color:rgba(255,255,255,.1);box-shadow:0 4px 14px rgba(0,0,0,.32);
}
.cur-hero-tab .cur-ic{width:17px;height:17px;color:var(--sub)}
.cur-hero-tab.active .cur-ic{color:var(--acc)}
.cur-tab-txt{min-width:0;display:flex;flex-direction:column;gap:1px}
.cur-hero-tab b{font-size:13.5px;font-weight:800;color:var(--fg);line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cur-hero-tab.active b{color:var(--acc)}
.cur-hero-tab span{font-size:11.5px;color:var(--sub);line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* Panes & Surface Cards */
.cur-view-pane{display:none;min-width:0;max-width:100%}
.cur-view-pane.active{display:block;animation:curFadeIn .18s ease}
@keyframes curFadeIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.cur-surface{
  padding:22px 24px;border-radius:22px;background:var(--surface);
  border:1px solid var(--bd);box-shadow:var(--shadow);min-width:0;
}
html[data-theme="dark"] .cur-surface{background:#161921;border-color:rgba(255,255,255,.08)}
.cur-sec-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}
.cur-sec-head h3{margin:0;font-size:18px;font-weight:900;letter-spacing:-.02em;display:flex;align-items:center;gap:8px}
.cur-sec-sub{font-size:12.5px;color:var(--sub);margin-top:3px}

/* VIEW 1: Unified Showcase Store (Community UGC + 10 Official Themes) */
.cur-store-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;max-width:100%}
.cur-search-wrap{position:relative;display:flex;align-items:center;min-width:0}
.cur-search-wrap .cur-ic{position:absolute;left:11px;color:var(--sub2);pointer-events:none}
.cur-search-wrap input{padding-left:32px!important;width:210px;border-radius:11px!important}
.cur-cat-bar{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 16px}
.cur-cat-btn{
  padding:6px 13px;border-radius:999px;border:1px solid var(--bd);background:var(--muted);
  color:var(--sub);font-size:12.5px;font-weight:700;cursor:pointer;transition:.14s;min-height:36px;
}
.cur-cat-btn:hover{color:var(--fg);border-color:color-mix(in srgb,var(--acc) 45%,var(--bd))}
.cur-cat-btn.active{background:var(--fg);color:var(--bg);border-color:transparent}

.cur-ugc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(248px,1fr));gap:14px;margin-top:4px;min-width:0}
.cur-ugc-item{
  border-radius:18px;border:1px solid var(--bd);background:var(--surface);
  overflow:hidden;display:flex;flex-direction:column;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease;
  min-width:0;
}
html[data-theme="dark"] .cur-ugc-item{background:#1b1f29;border-color:rgba(255,255,255,.08)}
.cur-ugc-item:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--acc) 55%,var(--bd));box-shadow:0 14px 32px rgba(15,23,42,.1)}
.cur-ugc-stage{
  position:relative;height:118px;display:grid;place-items:center;padding:12px;
  border-bottom:1px solid var(--bd);overflow:hidden;
}
.cur-ugc-stage img{
  width:78px;height:78px;object-fit:contain;border-radius:12px;
  filter:drop-shadow(0 8px 14px rgba(15,23,42,.18));
  transition:transform .2s cubic-bezier(.22,1,.36,1);
}
.cur-ugc-item:hover .cur-ugc-stage img{transform:scale(1.1) rotate(-4deg)}
.cur-ugc-price-pill{
  position:absolute;top:10px;right:10px;padding:3px 9px;border-radius:999px;
  font-size:11.5px;font-weight:800;backdrop-filter:blur(8px);
  background:rgba(255,255,255,.88);color:#0f172a;border:1px solid rgba(15,23,42,.08);
}
.cur-ugc-price-pill.free{background:rgba(16,185,129,.16);color:#047857;border-color:rgba(16,185,129,.28)}
html[data-theme="dark"] .cur-ugc-price-pill.free{background:rgba(16,185,129,.22);color:#6ee7b7}
.cur-ugc-price-pill.paid{background:rgba(234,88,12,.16);color:#c2410c;border-color:rgba(234,88,12,.28)}
html[data-theme="dark"] .cur-ugc-price-pill.paid{background:rgba(251,146,60,.2);color:#fdba74}
.cur-ugc-body{padding:13px 14px 14px;display:flex;flex-direction:column;gap:8px;flex:1;min-width:0}
.cur-ugc-title{margin:0;font-size:14.5px;font-weight:800;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cur-ugc-meta{font-size:12px;color:var(--sub);display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.cur-ugc-desc{font-size:12px;color:var(--sub);line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;flex:1}
.cur-ugc-actions{display:flex;gap:8px;margin-top:4px}
.cur-ugc-actions .cur-ugc-prev{
  padding:7px 12px;border-radius:10px;border:1px solid var(--bd);background:var(--muted);
  color:var(--fg);font-size:12.5px;font-weight:700;cursor:pointer;transition:.14s;min-height:38px;
}
.cur-ugc-actions .cur-ugc-prev:hover{border-color:var(--acc);color:var(--acc)}
.cur-ugc-actions .cur-ugc-dl{
  flex:1;padding:7px 12px;border-radius:10px;border:none;background:var(--fg);color:var(--bg);
  font-size:12.5px;font-weight:800;cursor:pointer;transition:.14s;min-height:38px;
}
.cur-ugc-actions .cur-ugc-dl:hover{background:var(--acc);color:#fff}

/* Official 10-Theme Showcase Grid */
.cur-official-block{margin-top:18px}
.cur-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));gap:12px;margin:0}
.cur-theme-card{
  display:flex;flex-direction:column;border-radius:16px;border:1.5px solid var(--bd);
  background:var(--surface);cursor:pointer;text-align:left;overflow:hidden;padding:0;
  transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease;min-width:0;
}
html[data-theme="dark"] .cur-theme-card{background:#1b1f29;border-color:rgba(255,255,255,.08)}
.cur-theme-card:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--acc) 55%,var(--bd));box-shadow:0 12px 26px rgba(15,23,42,.09)}
.cur-theme-card.active{border-color:var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 18%,transparent)}
.cur-theme-stage{
  position:relative;height:96px;width:100%;display:grid;place-items:center;
  border-bottom:1px solid var(--bd);
}
.cur-theme-card canvas,.cur-theme-card img.cur-ai-thumb{
  width:64px;height:64px;object-fit:contain;border:none;background:transparent;
  filter:drop-shadow(0 6px 12px rgba(15,23,42,.16));
  transition:transform .18s ease;
}
.cur-theme-card canvas{image-rendering:pixelated}
.cur-theme-card:hover canvas,.cur-theme-card:hover img.cur-ai-thumb{transform:scale(1.1) rotate(-3deg)}
.cur-tier-tag{
  position:absolute;top:8px;right:8px;font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;
  background:rgba(16,185,129,.16);color:#047857;backdrop-filter:blur(6px);
}
html[data-theme="dark"] .cur-tier-tag{background:rgba(16,185,129,.22);color:#6ee7b7}
.cur-tier-tag.pro{background:rgba(234,88,12,.16);color:#c2410c}
html[data-theme="dark"] .cur-tier-tag.pro{background:rgba(251,146,60,.22);color:#fdba74}
.cur-theme-txt{padding:11px 12px 12px;min-width:0;width:100%}
.cur-theme-card b{display:block;font-size:13.5px;font-weight:800;line-height:1.25;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cur-theme-card span.cur-theme-desc{
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
  font-size:11.5px;color:var(--sub);line-height:1.4;margin-top:3px;
}

.cur-pay-strip{
  display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;
  padding:16px 20px;border-radius:18px;margin-top:16px;
  background:linear-gradient(125deg,color-mix(in srgb,var(--acc) 10%,var(--surface)),var(--muted) 70%);
  border:1px solid color-mix(in srgb,var(--acc) 30%,var(--bd));
}
.cur-pay-strip strong{font-size:15px;font-weight:900;display:flex;align-items:center;gap:7px}

/* VIEW 2: 2-Column AI Studio */
.cur-ai-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:20px;align-items:start}
.cur-ai-studio{
  padding:22px 24px;border-radius:22px;background:var(--surface);border:1px solid var(--bd);
  box-shadow:var(--shadow);min-width:0;transition:border-color .15s,box-shadow .15s;
}
html[data-theme="dark"] .cur-ai-studio{background:#161921;border-color:rgba(255,255,255,.08)}
.cur-ai-studio.dragover,.cur-dropzone.dragover{
  border-color:var(--acc)!important;box-shadow:0 0 0 4px color-mix(in srgb,var(--acc) 22%,transparent);
}
.cur-quiet-status{
  display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;
  font-size:11.5px;font-weight:700;color:var(--sub);background:var(--muted);border:1px solid var(--bd);
}
.cur-quiet-status.ok{color:#047857;border-color:rgba(16,185,129,.35);background:rgba(16,185,129,.1)}
html[data-theme="dark"] .cur-quiet-status.ok{color:#6ee7b7}
.cur-cluster-pills{display:flex;flex-wrap:wrap;gap:6px;margin:0}
.cur-cpill{font-size:11.5px;font-weight:700;padding:4px 10px;border-radius:999px;background:var(--muted);border:1px solid var(--bd);color:var(--sub)}
.cur-cpill.ok{border-color:rgba(16,185,129,.35);color:#047857;background:rgba(16,185,129,.1)}
html[data-theme="dark"] .cur-cpill.ok{color:#6ee7b7}

/* Visual Reference Image Upload Card */
.cur-ref-card{
  position:relative;display:flex;align-items:center;gap:14px;padding:14px 16px;
  border-radius:16px;border:1.5px dashed color-mix(in srgb,var(--acc) 45%,var(--bd));
  background:var(--muted);margin:14px 0;transition:.16s;cursor:pointer;
}
.cur-ref-card:hover{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 6%,var(--muted))}
.cur-ref-icon{
  width:52px;height:52px;border-radius:13px;background:var(--surface);border:1px solid var(--bd);
  display:grid;place-items:center;color:var(--acc);flex-shrink:0;overflow:hidden;
}
.cur-ref-icon img{width:100%;height:100%;object-fit:cover;display:none}
.cur-ref-copy{flex:1;min-width:0}
.cur-ref-copy b{display:block;font-size:13.5px;font-weight:800;color:var(--fg)}
.cur-ref-copy span{display:block;font-size:12px;color:var(--sub);margin-top:2px}
.cur-file-btn{position:relative;overflow:hidden;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.cur-file-overlay{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:0;z-index:2}

/* Visual Style Swatch Grid */
.cur-style-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0 14px}
.cur-style-card{
  display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:13px;
  border:1.5px solid var(--bd);background:var(--muted);cursor:pointer;text-align:left;transition:.14s;
}
.cur-style-card:hover{border-color:color-mix(in srgb,var(--acc) 50%,var(--bd));background:var(--surface)}
.cur-style-card.active{border-color:var(--acc);background:var(--surface);box-shadow:0 0 0 2px color-mix(in srgb,var(--acc) 18%,transparent)}
.cur-style-dot{width:28px;height:28px;border-radius:9px;flex-shrink:0}
.cur-style-card b{display:block;font-size:12.5px;font-weight:800;color:var(--fg)}
.cur-style-card span{display:block;font-size:11px;color:var(--sub)}

.cur-prompt-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
.cur-pchip{
  padding:5px 11px;border-radius:999px;border:1px solid var(--bd);background:var(--muted);
  color:var(--sub);font-size:12px;font-weight:700;cursor:pointer;transition:.14s;
}
.cur-pchip:hover{border-color:var(--acc);color:var(--acc);background:var(--surface)}
.cur-ai-prompt-row{display:flex;gap:8px;flex-wrap:wrap;align-items:stretch}
.cur-ai-prompt-row input{flex:1;min-width:200px;padding:11px 14px!important;border-radius:12px!important;font-size:13.5px!important}

/* Right Column: Live 4-Action Output Stage */
.cur-ai-stage-card{
  padding:20px;border-radius:22px;background:var(--surface);border:1px solid var(--bd);box-shadow:var(--shadow);
  display:flex;flex-direction:column;gap:14px;
}
html[data-theme="dark"] .cur-ai-stage-card{background:#161921;border-color:rgba(255,255,255,.08)}
.cur-ai-quad{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.cur-quad-cell{
  display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 10px;border-radius:15px;
  border:1px solid var(--bd);
}
.cur-quad-cell canvas{width:60px;height:60px;filter:drop-shadow(0 6px 10px rgba(15,23,42,.16))}
.cur-quad-cell span{font-size:11.5px;font-weight:800;color:var(--fg);padding:2px 8px;border-radius:999px;background:var(--surface);border:1px solid var(--bd)}
.cur-ext-strip{
  display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;
  margin-top:16px;padding:14px 18px;border-radius:16px;background:var(--muted);border:1px solid var(--bd);
}

/* Asset Finder + Chrome/Edge Clipper Helper inside AI Studio */
.cur-ref-helper{
  margin-top:16px;padding:18px 20px;border-radius:20px;background:var(--surface);
  border:1px solid var(--bd);box-shadow:var(--shadow);display:grid;
  grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:18px;align-items:start;
}
html[data-theme="dark"] .cur-ref-helper{background:#161921;border-color:rgba(255,255,255,.08)}
.cur-finder-row{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
.cur-finder-row input{flex:1;min-width:170px}
.cur-site-pills{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.cur-site-btn{
  display:flex;flex-direction:column;gap:2px;padding:9px 11px;border-radius:12px;
  border:1px solid var(--bd);background:var(--muted);color:var(--fg);cursor:pointer;text-align:left;transition:.14s;
}
.cur-site-btn:hover{border-color:var(--acc);background:var(--surface)}
.cur-site-btn b{font-size:12.5px;font-weight:800}
.cur-site-btn span{font-size:11px;color:var(--sub)}
.cur-clipper-box{
  padding:15px 16px;border-radius:16px;border:1px solid color-mix(in srgb,var(--acc) 32%,var(--bd));
  background:linear-gradient(135deg,color-mix(in srgb,var(--acc) 9%,var(--surface)),var(--muted) 75%);
  display:flex;flex-direction:column;gap:10px;
}
/* Honor of Kings Full Hero & Skin Picker */
.cur-hok-panel{
  margin-top:16px;padding:18px 20px;border-radius:20px;background:var(--surface);
  border:1px solid color-mix(in srgb,var(--acc) 28%,var(--bd));box-shadow:var(--shadow);
}
html[data-theme="dark"] .cur-hok-panel{background:#161921;border-color:rgba(251,146,60,.25)}
.cur-hok-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0 12px}
.cur-hok-bar input{flex:1;min-width:190px}
.cur-hok-heroes{
  display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:8px;
  max-height:228px;overflow-y:auto;padding:4px 2px;
}
.cur-hok-hero{
  display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 4px;border-radius:12px;
  border:1.5px solid var(--bd);background:var(--muted);cursor:pointer;transition:.14s;min-width:0;
}
.cur-hok-hero:hover,.cur-hok-hero.active{border-color:var(--acc);background:var(--surface);transform:translateY(-1px)}
.cur-hok-hero img{width:46px;height:46px;border-radius:10px;object-fit:cover;background:var(--surface)}
.cur-hok-hero span{font-size:11.5px;font-weight:800;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.cur-hok-skins-wrap{
  margin-top:12px;padding-top:12px;border-top:1px dashed var(--bd);display:none;
}
.cur-hok-skins-wrap.show{display:block}
.cur-hok-skins{
  display:grid;grid-template-columns:repeat(auto-fill,minmax(146px,1fr));gap:10px;margin-top:8px;
}
.cur-hok-skin{
  display:flex;flex-direction:column;border-radius:13px;border:1.5px solid var(--bd);background:var(--muted);
  overflow:hidden;cursor:pointer;text-align:left;padding:0;transition:.15s;
}
.cur-hok-skin:hover,.cur-hok-skin.active{border-color:var(--acc);box-shadow:0 6px 16px rgba(234,88,12,.16);transform:translateY(-1px)}
.cur-hok-skin img{width:100%;height:78px;object-fit:cover;object-position:center 22%;background:#0f172a}
.cur-hok-skin .cur-hok-skin-meta{padding:7px 9px;display:flex;flex-direction:column;gap:2px}
.cur-hok-skin b{font-size:12px;font-weight:800;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cur-hok-skin span{font-size:10.5px;color:var(--acc);font-weight:700}
@media(max-width:960px){.cur-ref-helper{grid-template-columns:1fr}}
@media(max-width:767px){.cur-site-pills{grid-template-columns:1fr}}

/* VIEW 3: 2-Column Creator Upload & 5% Royalty Desk */
.cur-upload-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:20px;align-items:start}
.cur-dropzone{
  position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;
  padding:28px 20px;border-radius:18px;border:2px dashed color-mix(in srgb,var(--acc) 55%,var(--bd));
  background:var(--muted);text-align:center;transition:.16s;margin-bottom:14px;
}
.cur-drop-ic{
  width:52px;height:52px;border-radius:15px;background:var(--surface);border:1px solid var(--bd);
  display:grid;place-items:center;color:var(--acc);box-shadow:var(--shadow);
}
.cur-drop-ic .cur-ic{width:24px;height:24px}
.cur-up-strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px}
.cur-up-slot{
  display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 8px;border-radius:14px;
  border:1px solid var(--bd);background:var(--muted);text-align:center;min-width:0;
}
.cur-up-slot img{width:46px;height:46px;border-radius:10px;border:1px solid var(--bd);object-fit:contain;padding:4px}
.cur-up-slot b{display:block;font-size:12px;font-weight:800;line-height:1.2}
.cur-up-slot span{display:block;font-size:11px;color:var(--sub)}

.cur-pub-box{
  padding:22px 24px;border-radius:22px;background:var(--surface);border:1px solid var(--bd);box-shadow:var(--shadow);
  display:flex;flex-direction:column;gap:12px;min-width:0;
}
html[data-theme="dark"] .cur-pub-box{background:#161921;border-color:rgba(255,255,255,.08)}
.cur-price-pills{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.cur-price-pill{
  padding:9px 8px;border-radius:11px;border:1.5px solid var(--bd);background:var(--muted);
  cursor:pointer;text-align:center;transition:.14s;
}
.cur-price-pill:hover{border-color:var(--acc)}
.cur-price-pill.active{border-color:var(--acc);background:var(--surface);box-shadow:0 0 0 2px color-mix(in srgb,var(--acc) 18%,transparent)}
.cur-price-pill b{display:block;font-size:13px;font-weight:800;color:var(--fg)}
.cur-price-pill.active b{color:var(--acc)}
.cur-price-pill span{display:block;font-size:10.5px;color:var(--sub);margin-top:1px}
.cur-royalty-callout{
  padding:11px 14px;border-radius:13px;font-size:12.5px;line-height:1.5;
  background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.28);color:#047857;
}
html[data-theme="dark"] .cur-royalty-callout{background:rgba(16,185,129,.14);color:#6ee7b7}

/* VIEW 4: Precision Hotspot Studio & Desktop App v0.4.1 */
.cur-primary-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 14px}
.cur-status-msg{font-size:12.5px;color:var(--sub);min-width:0;flex:1 1 100%;line-height:1.5}
.cur-status-msg:empty{display:none}
.cur-slots{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin-bottom:16px}
.cur-slot{
  display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 8px;border-radius:14px;
  border:1.5px solid var(--bd);background:var(--muted);cursor:pointer;text-align:center;transition:.14s;
}
.cur-slot:hover,.cur-slot.active{border-color:var(--acc);background:var(--surface)}
.cur-slot.active{box-shadow:0 0 0 2px color-mix(in srgb,var(--acc) 20%,transparent)}
.cur-thumb{
  width:42px;height:42px;border-radius:10px;border:1px solid var(--bd);
  background-image:linear-gradient(45deg,#cbd5e1 25%,transparent 25%),linear-gradient(-45deg,#cbd5e1 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#cbd5e1 75%),linear-gradient(-45deg,transparent 75%,#cbd5e1 75%);
  background-size:10px 10px;background-position:0 0,0 5px,5px -5px,-5px 0;background-color:#f8fafc;
  flex-shrink:0;image-rendering:pixelated;
}
.cur-slot b{display:block;font-size:12px;font-weight:800}
.cur-slot span{font-size:11px;color:var(--sub)}
.cur-stage-wrap{
  display:inline-block;position:relative;max-width:100%;border-radius:16px;overflow:hidden;
  border:2px solid var(--bd);cursor:crosshair;touch-action:pan-y;
}
.cur-stage-wrap canvas{display:block;width:min(256px,calc(100vw - 68px));height:min(256px,calc(100vw - 68px))}
.cur-export-card{
  padding:16px 18px;border-radius:16px;border:1px solid var(--bd);background:var(--muted);
}
.cur-export-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.cur-frames{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.cur-frame-chip{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px;border-radius:10px;border:1px solid var(--bd);background:var(--muted);cursor:pointer;font-size:12px}
.cur-frame-chip.active{border-color:var(--acc);background:var(--surface)}
.cur-frame-chip img{width:44px;height:44px;object-fit:contain;image-rendering:pixelated;border-radius:6px;background:#fff}
.cur-pad{
  border-radius:15px;border:1.5px dashed var(--acc);padding:16px;display:flex;flex-direction:column;gap:10px;
  background:linear-gradient(135deg,rgba(255,255,255,.9) 50%,rgba(15,23,42,.92) 50%);
  min-height:142px;justify-content:center;align-items:center;text-align:center;
}
.cur-pad-inner{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;max-width:100%}
.cur-steps{margin:12px 0 0;padding:12px 14px;border-radius:13px;background:var(--muted);font-size:12px;color:var(--sub);line-height:1.65;overflow-wrap:anywhere}

/* Desktop App v0.4.1 Showcase Card */
.cur-guide-card{
  margin-top:18px;padding:22px 24px;border-radius:22px;border:1px solid var(--bd);
  background:var(--surface);box-shadow:var(--shadow);min-width:0;max-width:100%;
}
html[data-theme="dark"] .cur-guide-card{background:#161921;border-color:rgba(255,255,255,.08)}
.cur-guide-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;margin-bottom:14px}
.cur-guide-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
.cur-guide-tab{padding:7px 13px;border-radius:10px;border:1px solid var(--bd);background:var(--muted);color:var(--sub);font-size:12.5px;font-weight:700;cursor:pointer;transition:.14s;min-height:38px}
.cur-guide-tab.active{border-color:var(--acc);background:var(--acc-bg);color:var(--acc-fg)}
.cur-guide-pane{display:none;background:var(--muted);border:1px solid var(--bd);border-radius:14px;padding:14px 16px;font-size:13px;line-height:1.65;min-width:0;max-width:100%;overflow-wrap:anywhere}
.cur-guide-pane.active{display:block}
.cur-step-list{margin:8px 0 10px;padding-left:20px}
.cur-step-list li{margin-bottom:6px}
.cur-cmd-box{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 11px;border-radius:10px;background:var(--surface);border:1px solid var(--bd);margin:6px 0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;max-width:100%;min-width:0}
.cur-cmd-box code{white-space:pre;overflow-x:auto;-webkit-overflow-scrolling:touch;min-width:0;flex:1;color:var(--fg)}
.cur-copy-btn{flex-shrink:0;padding:4px 10px;border-radius:8px;border:1px solid var(--bd);background:var(--muted);color:var(--fg);font-size:12px;font-weight:700;cursor:pointer;min-height:34px}
.cur-copy-btn:hover{border-color:var(--acc);color:var(--acc)}

#curTryDialog{width:min(430px,92vw);box-sizing:border-box;color:var(--fg);background:var(--surface);border:1px solid var(--bd);border-radius:20px;padding:18px;max-height:90dvh;overflow:auto}
#curTryDialog::backdrop{background:rgba(12,17,26,.56);backdrop-filter:blur(4px)}
#curTryTitle{font-size:16px;flex:1;min-width:0;overflow-wrap:anywhere;margin:0}
#curTryPad{display:grid;place-items:center;min-height:158px;border-radius:14px;margin:12px 0;background:linear-gradient(110deg,#f2eee6 49.8%,#28344a 50%)}
#curTryPad img{width:96px;height:96px;pointer-events:none}
#curTryDialog .row button{flex:1;min-width:120px}
#curTryMore:not([hidden]){display:block;margin:10px auto 0}
#curTryMore[hidden]{display:none}
/* In-Page Checkout Modal */
.pay-bg{display:none;position:fixed;inset:0;background:rgba(0,0,0,.58);backdrop-filter:blur(6px);z-index:95;align-items:center;justify-content:center;padding:14px}
.pay-bg.open{display:flex}
.pay-box{width:100%;max-width:480px;max-height:90dvh;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:var(--surface);border:1px solid var(--bd);border-radius:22px;padding:20px 22px;box-shadow:0 24px 60px rgba(0,0,0,.38)}
.pay-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}
.pay-tier{padding:11px;border-radius:13px;border:1.5px solid var(--bd);background:var(--muted);cursor:pointer;text-align:left;transition:.14s}
.pay-tier.active{border-color:var(--acc);background:var(--surface);box-shadow:0 0 0 2px rgba(234,88,12,.2)}
.pay-tier b{display:block;font-size:16px;color:var(--acc)}
.pay-tier span{display:block;font-size:12px;color:var(--sub);margin-top:2px}

/* Responsive Breakpoints */
@media(max-width:960px){
  .cur-hero-card{grid-template-columns:1fr;padding:20px}
  .cur-journey{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cur-hero-nav{grid-template-columns:repeat(3,minmax(0,1fr))}
  .cur-ai-grid,.cur-upload-grid{grid-template-columns:1fr}
  .cur-slots{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media(max-width:767px){
  .wb-bar.wb-cursor-focus::after{display:none}
  .cur-journey{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:10px}
  .cur-jstep{padding:9px 10px;gap:7px;border-radius:13px}
  .cur-jnum{width:20px;height:20px;font-size:11px;border-radius:6px}
  .cur-jtxt b{font-size:12px}
  .cur-jtxt span{font-size:10.5px}
  .cur-done-steps{grid-template-columns:1fr}
  .cur-vault-grid{grid-template-columns:minmax(0,1fr)}
  .cur-hero-card{padding:16px;border-radius:20px;gap:16px}
  .cur-hero-title{font-size:22px}
  .cur-hero-lead{font-size:13px}
  .cur-dock{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
  .cur-dock-item{padding:6px 4px;border-radius:12px}
  .cur-dock-art{width:38px;height:38px}
  .cur-dock-art img,.cur-dock-art canvas{width:32px;height:32px}
  .cur-dock-item span{font-size:10.5px}
  .cur-hero-ctas .cur-btn-primary,.cur-hero-ctas .cur-btn-secondary{flex:1 1 calc(50% - 5px);padding:9px 10px;font-size:13px}
  .cur-os-canvas{min-height:186px;padding:14px 12px}
  .cur-filmstrip-bar{flex-direction:column;align-items:stretch}
  .cur-filmstrip{justify-content:space-between}
  .cur-hero-exp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
  .cur-mini-exp{justify-content:center}
  .cur-hero-nav{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:12px 0 12px}
  .cur-hero-tab:last-child{grid-column:1 / -1}
  .cur-hero-tab{padding:9px 10px;justify-content:flex-start}
  .cur-hero-tab b{font-size:12.5px}
  .cur-hero-tab span{font-size:10.5px}
  .cur-surface,.cur-ai-studio,.cur-pub-box,.cur-ai-stage-card,.cur-guide-card{padding:15px;border-radius:18px}
  .cur-search-wrap,.cur-search-wrap input{width:100%!important}
  .cur-store-toolbar{width:100%}
  .cur-ugc-grid{grid-template-columns:minmax(0,1fr)}
  .cur-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
  .cur-theme-stage{height:82px}
  .cur-theme-card canvas,.cur-theme-card img.cur-ai-thumb{width:54px;height:54px}
  .cur-style-grid{grid-template-columns:1fr}
  .cur-up-strip{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cur-price-pills{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cur-slots{display:flex;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:6px;gap:6px}
  .cur-slot{flex:0 0 104px}
  .cur-cat-bar{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px}
  .cur-cat-btn{flex:0 0 auto;white-space:nowrap}
  .cur-guide-tabs{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px}
  .cur-guide-tab{flex:0 0 auto;white-space:nowrap}
  .cur-export-actions .btn{flex:1 1 100%;min-height:44px}
}
`;
}

export function getCursorStudioHtml({ desktopRel, escape }) {
  return `
  <!-- 16. Flagship Cursor Skin Studio -->
  <section id="panel-cursor" class="panel" aria-label="Lilyco 鼠标皮肤工坊">
    <!-- Split Interactive Hero (Always visible above workspace tabs) -->
    <div class="cur-hero-card">
      <div class="cur-hero-copy">
        <div class="cur-eyebrow">
          <span class="cur-eyebrow-dot"></span>
          <span>Windows 10/11 · Linux · 桌面端 ${escape(desktopRel.version)}</span>
        </div>
        <h2 id="curHeading" class="cur-hero-title">把喜欢的角色与萌宠<br><span class="cur-hero-accent">变成会动的桌面鼠标</span></h2>
        <p id="curSubtitle" class="cur-hero-lead">传参考图让 AI 自动生成 4 动作动态光标，或逛社区一键换肤；原创作品上架永久享 5% 积分分成。</p>

        <div class="cur-dock-wrap">
          <span class="cur-dock-label">点选下方皮肤 · 右侧桌面立即换鼠标</span>
          <div class="cur-dock" id="curHeroDock" role="group" aria-label="快速切换皮肤预览">
            <button class="cur-dock-item active" type="button" data-hero-theme="NanoRagdollCat">
              <span class="cur-dock-art cur-checker"><img src="/cursors/ragdoll_arrow_f0.png" alt="AI 软萌布偶猫"></span>
              <span>AI 布偶猫</span>
            </button>
            <button class="cur-dock-item" type="button" data-hero-theme="NanoCorgiDog">
              <span class="cur-dock-art cur-checker"><img src="/cursors/corgi_arrow_f0.png" alt="AI 奶油柯基犬"></span>
              <span>奶油柯基</span>
            </button>
            <button class="cur-dock-item" type="button" data-hero-theme="OrangeCat">
              <span class="cur-dock-art cur-checker"><canvas data-dock-canvas="OrangeCat" width="40" height="40"></canvas></span>
              <span>摸鱼胖橘</span>
            </button>
            <button class="cur-dock-item" type="button" data-hero-theme="PixelDino">
              <span class="cur-dock-art cur-checker"><canvas data-dock-canvas="PixelDino" width="40" height="40"></canvas></span>
              <span>像素恐龙</span>
            </button>
            <button class="cur-dock-item" type="button" data-hero-theme="CyberNeon">
              <span class="cur-dock-art cur-checker"><canvas data-dock-canvas="CyberNeon" width="40" height="40"></canvas></span>
              <span>赛博霓虹</span>
            </button>
          </div>
        </div>

        <div class="cur-hero-ctas">
          <button class="cur-btn-primary" id="curHeroCtaAi" type="button">${SVG.sparkles} AI 定制专属皮肤</button>
          <button class="cur-btn-secondary" id="curHeroCtaMine" type="button">${SVG.folder} 我的皮肤 / 生成记录 <span class="cur-badge-cnt" id="curHeroVaultBadge"></span></button>
          <button class="cur-btn-ghost" id="curOpenGuideModalBtn" type="button">${SVG.book} 30 秒使用指南</button>
          <a class="cur-btn-ghost" href="#curDesktopGuide" id="curJumpDesktopGuide">${SVG.monitor} 桌面端 ${escape(desktopRel.version)} ${SVG.arrowRight}</a>
        </div>
      </div>

      <!-- Interactive Mini-OS Desktop Playground -->
      <div class="cur-hero-stage">
        <div class="cur-os-win">
          <div class="cur-os-bar">
            <div class="cur-os-dots" aria-hidden="true"><i></i><i></i><i></i></div>
            <span class="cur-os-name" id="curOsActiveName">AI 软萌布偶猫</span>
            <button class="cur-os-wall-toggle" id="curOsWallBtn" type="button" aria-label="切换桌面壁纸明暗">${SVG.moon} <span>深色壁纸</span></button>
          </div>
          <div class="cur-os-canvas" id="curHeroPlayground">
            <div class="cur-os-tip" id="curOsHoverHint">移动鼠标进来 · 悬停按钮、输入框、动图区实时切换 4 种指针</div>
            <div class="cur-os-widgets">
              <button class="cur-os-zone cur-os-like" id="curOsLikeBtn" type="button" data-os-role="Hand">${SVG.heart} <span>喜欢</span> <b id="curOsLikeNum">128</b></button>
              <div class="cur-os-zone cur-os-busy" id="curOsBusyZone" data-os-role="Wait"><span class="cur-os-pulse"></span><span>忙碌动图</span></div>
              <input class="cur-os-input" id="curOsInput" type="text" data-os-role="IBeam" value="" placeholder="悬停这里体验文本输入指针，或试着打字…" aria-label="文本输入指针体验区">
            </div>
          </div>
        </div>

        <div class="cur-filmstrip-bar">
          <div class="cur-filmstrip" id="curHeroFilmstrip" aria-label="当前皮肤 4 动作实时预览">
            <button class="cur-film-chip active" type="button" data-film-role="Arrow"><canvas class="cur-checker" width="32" height="32"></canvas><span>常规</span></button>
            <button class="cur-film-chip" type="button" data-film-role="Hand"><canvas class="cur-checker" width="32" height="32"></canvas><span>指路</span></button>
            <button class="cur-film-chip" type="button" data-film-role="IBeam"><canvas class="cur-checker" width="32" height="32"></canvas><span>输入</span></button>
            <button class="cur-film-chip" type="button" data-film-role="Wait"><canvas class="cur-checker" width="32" height="32"></canvas><span>动图</span></button>
          </div>
          <div class="cur-hero-exp">
            <button class="cur-mini-exp primary" id="curHeroExpWin" type="button">${SVG.download} Win .zip</button>
            <button class="cur-mini-exp" id="curHeroExpLinux" type="button">${SVG.download} Linux .tar.gz</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 4-Step Full-Flow Interactive Onboarding Journey -->
    <div class="cur-journey" id="curJourneyBar" aria-label="4 步完成鼠标换肤引导">
      <button class="cur-jstep" type="button" data-journey="ai">
        <span class="cur-jnum">1</span>
        <span class="cur-jtxt"><b>选皮肤或 AI 定制</b><span>逛商店直拿，或传宠物/角色图 AI 出 4 动作</span></span>
      </button>
      <button class="cur-jstep" type="button" data-journey="playground">
        <span class="cur-jnum">2</span>
        <span class="cur-jtxt"><b>顶部桌面实时试滑</b><span>移入迷你桌面验证 4 种指针，满意再导出</span></span>
      </button>
      <button class="cur-jstep" type="button" data-journey="mine">
        <span class="cur-jnum">3</span>
        <span class="cur-jtxt"><b>我的皮肤永不丢失</b><span>AI 生成、已购、已发作品全存在「我的皮肤」</span></span>
      </button>
      <button class="cur-jstep" type="button" data-journey="guide">
        <span class="cur-jnum">4</span>
        <span class="cur-jtxt"><b>30 秒换上你的电脑</b><span>导出 .zip 右键 Install.inf，或装客户端秒切</span></span>
      </button>
    </div>

    <!-- Refined Segmented Workspace Navigation (5 tabs) -->
    <div class="cur-hero-nav" id="curHeroNav" role="tablist" aria-label="鼠标皮肤工坊模式">
      <button class="cur-hero-tab active" type="button" data-cur-view="market" role="tab" aria-selected="true">
        ${SVG.store}
        <span class="cur-tab-txt"><b>皮肤商店</b><span>社区精选 · 10 套官方</span></span>
      </button>
      <button class="cur-hero-tab" type="button" data-cur-view="ai" role="tab" aria-selected="false">
        ${SVG.sparkles}
        <span class="cur-tab-txt"><b>AI 定制工坊</b><span>传参考图出 4 动作</span></span>
      </button>
      <button class="cur-hero-tab" type="button" data-cur-view="mine" role="tab" aria-selected="false">
        ${SVG.folder}
        <span class="cur-tab-txt"><b style="display:flex;align-items:center;gap:6px">我的皮肤 <span class="cur-badge-cnt" id="curTabVaultBadge"></span></b><span>AI 生成记录 · 已购</span></span>
      </button>
      <button class="cur-hero-tab" type="button" data-cur-view="upload" role="tab" aria-selected="false">
        ${SVG.upload}
        <span class="cur-tab-txt"><b>上传赚 5%</b><span>.zip / .cur / PNG</span></span>
      </button>
      <button class="cur-hero-tab" type="button" data-cur-view="studio" role="tab" aria-selected="false">
        ${SVG.sliders}
        <span class="cur-tab-txt"><b>精修 &amp; 桌面端</b><span>热区校准 · App ${escape(desktopRel.version)}</span></span>
      </button>
    </div>

    <!-- VIEW 1 (DEFAULT): 皮肤商店（社区创作者精选 + 10 套官方动态皮肤） -->
    <div class="cur-view-pane active" data-cur-pane="market" id="curPaneMarket">
      <div id="curCommunityMarket" class="cur-surface">
        <div class="cur-sec-head">
          <div>
            <h3>${SVG.store} 社区创作者精选</h3>
            <div id="curCreatorStatsLine" class="cur-sec-sub">点「试滑」预览箭头，选择 Windows 或 Linux 下载；积分下载实时向原作者结算 5% 永久分成，已购皮肤永久免费重下。</div>
          </div>
          <div class="cur-store-toolbar">
            <div class="cur-search-wrap">
              ${SVG.search}
              <input id="curUgcSearch" type="text" placeholder="搜索皮肤 / 作者 / 标签…">
            </div>
            <button class="cur-btn-secondary" id="curUgcRefreshBtn" type="button" style="min-height:38px;padding:7px 12px">${SVG.refresh} 刷新</button>
            <button class="cur-btn-primary" id="curMarketGoUploadBtn" type="button" style="min-height:38px;padding:7px 14px">${SVG.upload} 发布赚 5%</button>
          </div>
        </div>
        <div class="cur-cat-bar" id="curUgcTabs" style="margin-bottom:8px">
          <button class="cur-cat-btn active" type="button" data-ugc-sort="hot">热门下载</button>
          <button class="cur-cat-btn" type="button" data-ugc-sort="new">最新发布</button>
          <button class="cur-cat-btn" type="button" data-ugc-sort="free">免费领用</button>
          <button class="cur-cat-btn" type="button" data-ugc-sort="mine">我的发布与收益</button>
        </div>
        <div class="cur-cat-bar" id="curUgcSeriesBar" style="margin-bottom:14px">
          <button class="cur-cat-btn active" type="button" data-ugc-series="">全部系列</button>
          <button class="cur-cat-btn" type="button" data-ugc-series="明日方舟">♟️ 明日方舟</button>
          <button class="cur-cat-btn" type="button" data-ugc-series="热度榜Top100">热度榜 Top 100</button>
          <button class="cur-cat-btn" type="button" data-ugc-series="王者荣耀">王者荣耀</button>
          <button class="cur-cat-btn" type="button" data-ugc-series="HappySugarLife">Happy Sugar Life 全员 (7)</button>
          <button class="cur-cat-btn" type="button" data-ugc-series="原创萌宠">原创萌宠 · 桌搭爆款</button>
          <button class="cur-cat-btn" type="button" data-ugc-series="顶流二次元">顶流二次元</button>
        </div>
        <div id="curHokOffer" hidden style="margin-bottom:14px">
          <div class="row" style="padding:14px;border:1px solid var(--bd);border-radius:16px;background:var(--muted);justify-content:space-between">
            <div>
              <strong>想换一款本命英雄的皮肤？</strong>
              <div class="cur-sec-sub">选图免费，登录后点击生成扣积分。<span id="curHokRate">标准 10 积分/套，VIP 5 积分/套</span> · ¥1 = 10 积分</div>
            </div>
            <button class="cur-btn-primary" type="button" id="curHokOfferBtn">选皮肤做鼠标 →</button>
          </div>
        </div>
        <div class="cur-ugc-grid" id="curUgcGrid">
          <div style="font-size:13px;color:var(--sub);padding:12px 0">正在加载社区创作者作品…</div>
        </div>
      </div>

      <!-- 10 套官方精选皮肤（直接展开展示，不再藏在折叠框里） -->
      <div class="cur-surface cur-official-block" id="curOfficialStore">
        <div class="cur-sec-head">
          <div>
            <h3>${SVG.crown} 官方精选 · 10 套原创动态皮肤</h3>
            <div class="cur-sec-sub">包含 2 套 96px 超清 AI 手绘萌宠与 8 套动图主题，点选即可在顶部桌面实时试滑。</div>
          </div>
          <div class="cur-cat-bar" id="curStoreCatBar" style="margin:0">
            <button class="cur-cat-btn active" type="button" data-cur-cat="all">全部 (10)</button>
            <button class="cur-cat-btn" type="button" data-cur-cat="ai">AI 精绘 (2)</button>
            <button class="cur-cat-btn" type="button" data-cur-cat="cat">猫猫党 (3)</button>
            <button class="cur-cat-btn" type="button" data-cur-cat="dog">汪星人 (1)</button>
            <button class="cur-cat-btn" type="button" data-cur-cat="fun">极客梗图 (4)</button>
          </div>
        </div>
        <div class="cur-gallery" id="curThemeGallery"></div>
        <div class="cur-pay-strip">
          <div>
            <strong>${SVG.crown} 解锁全套 10 款动态皮肤 + 10 合 1 双端合集</strong>
            <div id="curProBadgeLine" class="cur-sec-sub">AI 布偶猫 / 摸鱼胖橘 / 像素恐龙直接免费导；¥1 尝鲜赞助永久解锁全套 10 款 + 10 AI 积分，¥5 送 50 积分可定制自家萌宠。</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="cur-btn-primary" id="curOpenPayBtn" type="button">${SVG.sparkles} ¥1 / ¥5 解锁全套 + 领积分</button>
            <button class="cur-btn-secondary" id="curExportAll8Btn" type="button">${SVG.package} 打包 10 合 1 (.zip)</button>
          </div>
        </div>
      </div>
    </div>

    <!-- VIEW 2: AI 定制工坊（双栏：左侧可视化配置 + 右侧 4 动作实时预览） -->
    <div class="cur-view-pane" data-cur-pane="ai" id="curPaneAi">
      <div class="cur-ai-grid">
        <div id="curAiGenStudio" class="cur-ai-studio">
          <div class="cur-sec-head" style="margin-bottom:10px">
            <div>
              <h3>${SVG.sparkles} AI 定制专属动态鼠标</h3>
              <div class="cur-sec-sub">上传宠物/角色参考图 + 描述，自动生成 4 动作并完成边缘抠图与热区校准。</div>
            </div>
            <div class="cur-cluster-pills" id="curClusterPills">
              <span class="cur-quiet-status ok"><span class="cur-eyebrow-dot"></span> AI 引擎在线</span>
            </div>
          </div>

          <div style="margin-bottom:4px">
            <span class="cur-quiet-status" id="curVipTierHint">VIP 优先通道 · 5 积分/套（标准 10 积分，失败全额退）</span>
          </div>

          <!-- Visual Reference Image Drop/Paste Card -->
          <div class="cur-ref-card" id="curAiRefCard">
            <input id="curAiRefInput" class="cur-file-overlay" type="file" accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif,image/*" aria-label="上传参考图">
            <div class="cur-ref-icon">
              ${SVG.image}
              <img id="curAiRefThumb" alt="参考图预览">
            </div>
            <div class="cur-ref-copy">
              <b id="curAiRefTitle">上传宠物或角色参考图（可选 · 保持角色一致推荐）</b>
              <span>支持点击选择、拖入图片，或直接按 Ctrl+V 粘贴剪贴板截图</span>
            </div>
            <button class="cur-btn-secondary" id="curAiRefClearBtn" type="button" style="display:none;position:relative;z-index:3;min-height:34px;padding:4px 10px;font-size:12px">清除</button>
          </div>

          <!-- Visual Style Swatch Cards (synced to hidden/select #curAiStyle) -->
          <div style="font-size:12px;font-weight:800;color:var(--sub);margin-bottom:6px">选择画风</div>
          <select id="curAiStyle" aria-label="生成画风" style="display:none">
            <option value="chibi_sticker" selected>日系 Q 版贴纸</option>
            <option value="pastel_watercolor">奶油粉彩软萌</option>
            <option value="pixel_16bit">16-bit 复古像素</option>
            <option value="cyber_neon">赛博霓虹机甲</option>
          </select>
          <div class="cur-style-grid" id="curStyleCards">
            <button class="cur-style-card active" type="button" data-style-val="chibi_sticker">
              <span class="cur-style-dot" style="background:linear-gradient(135deg,#fb923c,#f472b6)"></span>
              <span><b>日系 Q 版贴纸</b><span>粗描边最清晰 · 推荐</span></span>
            </button>
            <button class="cur-style-card" type="button" data-style-val="pastel_watercolor">
              <span class="cur-style-dot" style="background:linear-gradient(135deg,#fda4af,#fde68a)"></span>
              <span><b>奶油粉彩萌宠</b><span>柔和治愈手绘感</span></span>
            </button>
            <button class="cur-style-card" type="button" data-style-val="pixel_16bit">
              <span class="cur-style-dot" style="background:linear-gradient(135deg,#34d399,#3b82f6)"></span>
              <span><b>16-bit 像素风</b><span>复古游戏清晰锐利</span></span>
            </button>
            <button class="cur-style-card" type="button" data-style-val="cyber_neon">
              <span class="cur-style-dot" style="background:linear-gradient(135deg,#22d3ee,#a855f7)"></span>
              <span><b>赛博霓虹机甲</b><span>深色桌面发光电竞感</span></span>
            </button>
          </div>

          <div style="font-size:12px;font-weight:800;color:var(--sub);margin-bottom:6px">灵感词（点选填入）</div>
          <div class="cur-prompt-chips" id="curPromptChips">
            <button class="cur-pchip" type="button" data-prompt="圆滚滚蓝眼睛布偶猫，白毛带奶油斑点，Q版软萌扒箭头">软萌布偶猫</button>
            <button class="cur-pchip" type="button" data-prompt="粉发双丸子头水手服原创Q版少女，大眼睛微笑，粗描边贴纸风">粉发双丸子少女</button>
            <button class="cur-pchip" type="button" data-prompt="微笑奶油柯基犬，大耳朵短腿吐舌头，Q版立体描边">奶油柯基犬</button>
            <button class="cur-pchip" type="button" data-prompt="戴墨镜的复古16-bit像素绿色小恐龙，元气奔跑">复古像素小恐龙</button>
          </div>

          <div class="cur-ai-prompt-row">
            <input id="curAiPrompt" type="text" maxlength="240" placeholder="描述你想做的鼠标主角，如：戴红围巾的三花猫 / 粉发双丸子少女">
            <button class="cur-btn-primary" id="curAiGenBtn" type="button">${SVG.sparkles} 生成 4 动作皮肤</button>
          </div>
          <div class="cur-sec-sub" style="margin-top:8px">登录后点击生成即扣积分 · <span id="curGenRate">标准 10 积分/套，VIP 5 积分/套</span> · 生成失败退还积分</div>
          <div id="curAiJobStatus" role="status" style="font-size:12.5px;color:var(--sub);min-height:18px;margin-top:10px"></div>
          <div style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <span style="font-size:12px;color:var(--sub)">所有生成任务都会自动保存在云端，刷新或切换页面不会丢失。</span>
            <button class="cur-btn-ghost" type="button" id="curAiOpenMineBtn" style="padding:4px 8px;font-size:12px">${SVG.folder} 查看我的全部生成记录 ${SVG.arrowRight}</button>
          </div>
          <div id="curAiAfterActions" class="cur-done-guide">
            <div class="cur-done-head">${SVG.checkCircle} <span>生成完成！已自动载入顶部迷你桌面并存入「我的皮肤」</span></div>
            <div style="font-size:12.5px;color:var(--sub)">接下来 3 步把新鼠标换到你的电脑（随时可在「我的皮肤」找回重下）：</div>
            <div class="cur-done-steps">
              <button class="primary" type="button" id="curAiDoneWinBtn">1. 下载 Win 安装包 (.zip)</button>
              <button type="button" id="curAiGoUploadBtn">2. 上架商店赚 5% 积分</button>
              <button type="button" id="curAiGoStudioBtn">3. 去精修热区 / 导 Linux</button>
            </div>
          </div>
        </div>

        <!-- Right Column: Live 4-Action Output Stage -->
        <div class="cur-ai-stage-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div>
              <strong style="font-size:15px;font-weight:900">实时 4 动作预览台</strong>
              <div class="cur-sec-sub">生成完成后自动填充全部 4 个光标状态</div>
            </div>
            <span class="cur-quiet-status">32 / 48 / 64px</span>
          </div>
          <div class="cur-ai-quad" id="curAiQuadPreview">
            <div class="cur-quad-cell cur-checker" data-quad-role="Arrow"><canvas width="64" height="64"></canvas><span>常规箭头</span></div>
            <div class="cur-quad-cell cur-checker" data-quad-role="Hand"><canvas width="64" height="64"></canvas><span>伸爪指路</span></div>
            <div class="cur-quad-cell cur-checker" data-quad-role="IBeam"><canvas width="64" height="64"></canvas><span>文本输入</span></div>
            <div class="cur-quad-cell cur-checker" data-quad-role="Wait"><canvas width="64" height="64"></canvas><span>忙碌动图</span></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="cur-btn-secondary" id="curAiStageWinBtn" type="button" style="flex:1">${SVG.download} 导出 Win .zip</button>
            <button class="cur-btn-secondary" id="curJumpUploadFromAi" type="button" style="flex:1">${SVG.upload} 上传已有皮肤包</button>
          </div>
        </div>
      </div>

      <!-- Honor of Kings Official Full Hero & Skin Picker (141+ Heroes × 870+ Skins) -->
      <div class="cur-hok-panel" id="curHokPanel">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
          <div>
            <strong style="font-size:15.5px;font-weight:900;display:flex;align-items:center;gap:7px">⚔️ 王者荣耀 · 全英雄 &amp; 全皮肤参考图库 <span id="curHokCountBadge" class="cur-st-pill done">同步官方 141 英雄 · 870+ 皮肤</span></strong>
            <div class="cur-sec-sub" style="margin-top:3px">实时同步官方全部英雄与每一款皮肤立绘（含少司缘、伽罗、姬小满、小乔、西施、云缨、孙权等）；点选任意皮肤 <b>一键载入 AI 参考图 + 自动填提示词与商店标签</b>！</div>
          </div>
          <button class="cur-btn-secondary" id="curHokToggleBtn" type="button" style="min-height:34px;padding:5px 12px;font-size:12px">展开 / 收起全英雄库</button>
        </div>
        <div id="curHokBody" style="margin-top:10px">
          <div class="cur-hok-bar">
            <input id="curHokSearch" type="text" placeholder="搜英雄名或皮肤名，如：少司缘 / 小乔 / 天鹅之梦 / 伽罗 / 姬小满…">
            <div class="cur-cat-bar" id="curHokRoleTabs" style="margin:0">
              <button class="cur-cat-btn active" type="button" data-hok-role="hot">热度榜 Top20</button>
              <button class="cur-cat-btn" type="button" data-hok-role="all">全部英雄</button>
              <button class="cur-cat-btn" type="button" data-hok-role="2">法师</button>
              <button class="cur-cat-btn" type="button" data-hok-role="5">射手</button>
              <button class="cur-cat-btn" type="button" data-hok-role="4">刺客</button>
              <button class="cur-cat-btn" type="button" data-hok-role="1">战士</button>
              <button class="cur-cat-btn" type="button" data-hok-role="6">辅助</button>
              <button class="cur-cat-btn" type="button" data-hok-role="3">坦克</button>
            </div>
          </div>
          <div class="cur-hok-heroes" id="curHokHeroGrid">
            <div style="font-size:12.5px;color:var(--sub);grid-column:1/-1;padding:10px 4px">正在同步王者荣耀官方全英雄列表…</div>
          </div>
          <div class="cur-hok-skins-wrap" id="curHokSkinsWrap">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
              <strong id="curHokSkinsTitle" style="font-size:13.5px;font-weight:900">选择皮肤（点击立即设为 AI 参考图）</strong>
              <span style="font-size:11.5px;color:var(--sub)">选中皮肤后会自动填好参考图、Q 版贴纸提示词与「王者荣耀」上架标签</span>
            </div>
            <div class="cur-hok-skins" id="curHokSkinsGrid"></div>
          </div>
        </div>
      </div>

      <!-- Arknights Official Full Operator & Skin Picker (441 Operators × 1,390 Skins) -->
      <div class="cur-hok-panel" id="curAkPanel">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
          <div>
            <strong style="font-size:15.5px;font-weight:900;display:flex;align-items:center;gap:7px">♟️ 明日方舟 · 全干员 &amp; 全时装参考图库 <span id="curAkCountBadge" class="cur-st-pill done">同步官方 441 干员 · 1390 时装</span></strong>
            <div class="cur-sec-sub" style="margin-top:3px">内置《卫戍协议》同源官图 CDN 与全干员立绘库（含阿米娅、凯尔希、维什戴尔、W、德克萨斯、拉普兰德、逻各斯、黍、令、澄闪等）；点选任意立绘或时装 <b>一键载入 AI 参考图 + 自动填提示词与商店标签</b>！</div>
          </div>
          <button class="cur-btn-secondary" id="curAkToggleBtn" type="button" style="min-height:34px;padding:5px 12px;font-size:12px">展开 / 收起全干员库</button>
        </div>
        <div id="curAkBody" style="margin-top:10px">
          <div class="cur-hok-bar">
            <input id="curAkSearch" type="text" placeholder="搜干员名、英文名或时装名，如：阿米娅 / 维什戴尔 / 凯尔希 / 德克萨斯 / W / 黍…">
            <div class="cur-cat-bar" id="curAkRoleTabs" style="margin:0">
              <button class="cur-cat-btn active" type="button" data-ak-role="hot">人气 Top24</button>
              <button class="cur-cat-btn" type="button" data-ak-role="6">6★ 干员</button>
              <button class="cur-cat-btn" type="button" data-ak-role="all">全部干员</button>
              <button class="cur-cat-btn" type="button" data-ak-role="近卫">近卫</button>
              <button class="cur-cat-btn" type="button" data-ak-role="狙击">狙击</button>
              <button class="cur-cat-btn" type="button" data-ak-role="术师">术师</button>
              <button class="cur-cat-btn" type="button" data-ak-role="先锋">先锋</button>
              <button class="cur-cat-btn" type="button" data-ak-role="重装">重装</button>
              <button class="cur-cat-btn" type="button" data-ak-role="医疗">医疗</button>
              <button class="cur-cat-btn" type="button" data-ak-role="辅助">辅助</button>
              <button class="cur-cat-btn" type="button" data-ak-role="特种">特种</button>
            </div>
          </div>
          <div class="cur-hok-heroes" id="curAkOpGrid">
            <div style="font-size:12.5px;color:var(--sub);grid-column:1/-1;padding:10px 4px">正在同步明日方舟全干员图鉴…</div>
          </div>
          <div class="cur-hok-skins-wrap" id="curAkSkinsWrap">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
              <strong id="curAkSkinsTitle" style="font-size:13.5px;font-weight:900">选择干员立绘 / 时装（点击立即设为 AI 参考图）</strong>
              <span style="font-size:11.5px;color:var(--sub)">选中立绘后会自动填好参考图、Q 版贴纸提示词与「明日方舟」上架标签</span>
            </div>
            <div class="cur-hok-skins" id="curAkSkinsGrid"></div>
          </div>
        </div>
      </div>

      <!-- Reference Image / Character Sheet Finder + Chrome/Edge Clipper Extension -->
      <div class="cur-ref-helper" id="curRefAssetHelper">
        <div>
          <strong style="font-size:15px;font-weight:900;display:flex;align-items:center;gap:7px">${SVG.search} 找不到角色参考图 / 三视图？一键直搜高清立绘</strong>
          <div class="cur-sec-sub" style="margin-top:3px">输入角色名直达专业二次元立绘与三视图库；看到清晰正脸图无需下载，直接 <b>右键「复制图片」→ 切回本页按 Ctrl+V 秒粘贴</b>！</div>
          <div class="cur-finder-row">
            <input id="curRefSearchInput" type="text" placeholder="输入角色名，如：神户盐 / 初音未来 / 芙莉莲 / 雷电将军" value="神户盐">
          </div>
          <div class="cur-site-pills" id="curRefSiteBtns">
            <button class="cur-site-btn" type="button" data-ref-site="moegirl"><b>萌娘百科 · 角色立绘 ↗</b><span>中文动漫角色官图最全，右键复制即用</span></button>
            <button class="cur-site-btn" type="button" data-ref-site="safebooru"><b>Safebooru · 角色三视图 ↗</b><span>自动附加 reference_sheet 搜设定稿</span></button>
            <button class="cur-site-btn" type="button" data-ref-site="bangumi"><b>Bangumi 番组计划 ↗</b><span>番剧全员官方高清头像与人物档案</span></button>
            <button class="cur-site-btn" type="button" data-ref-site="wiki"><b>维基百科 / Wikimedia ↗</b><span>公共领域角色与真实动物萌宠素材</span></button>
          </div>
        </div>

        <div class="cur-clipper-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <strong style="font-size:14.5px;font-weight:900">Chrome / Edge 框选截图插件 (v1.0)</strong>
            <span class="cur-st-pill done">免下载传图</span>
          </div>
          <div style="font-size:12.5px;color:var(--sub);line-height:1.55">
            在萌娘百科、B 站、小红书或任意网页 <b>框选任意区域 / 截取整页 / 右键任意图片</b>，一键自动送入本页参考图框并填好角色名！
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a class="cur-btn-primary" href="/downloads/LilycoCursorClipper-v1.0.0.zip" download="LilycoCursorClipper-v1.0.0.zip" style="flex:1;min-height:38px;padding:7px 12px;font-size:12.5px">${SVG.download} 下载浏览器插件 (.zip · 23 KB)</a>
          </div>
          <div style="font-size:11.5px;color:var(--sub);line-height:1.5">
            20 秒安装：解压 ZIP → 打开 <code>chrome://extensions</code>（Edge 打开 <code>edge://extensions</code>）→ 开右上角「开发者模式」→ 点「加载已解压的扩展程序」选中 <code>cursor-clipper</code> 文件夹即可。
          </div>
        </div>
      </div>

      <div class="cur-ext-strip">
        <div>
          <strong id="curBannerTitle" style="font-size:13.5px">需要单张大图精绘或独立发丝抠图？</strong>
          <div id="curBannerDesc" class="cur-sec-sub">每日登录 AI 绘图工坊可免费领取 60–120 当日体验点，内置鼠标指针专属模板。</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a id="curAiDrawLink" class="cur-btn-secondary" href="https://draw.lilyco42.top/?template=pet-cursor-normal" target="_blank" rel="noreferrer" style="min-height:36px;padding:6px 12px;font-size:12.5px">AI 绘图工坊 ↗</a>
          <a id="curCutoutLink" class="cur-btn-secondary" href="https://cutout.lilyco42.top/" target="_blank" rel="noreferrer" style="min-height:36px;padding:6px 12px;font-size:12.5px">AI 发丝抠图 ↗</a>
        </div>
      </div>
    </div>

    <!-- VIEW 2.5: 我的皮肤库（云端 AI 生成历史 + 已购/已发布 + 本机草稿箱） -->
    <div class="cur-view-pane" data-cur-pane="mine" id="curPaneMine">
      <div class="cur-surface">
        <div class="cur-sec-head">
          <div>
            <h3>${SVG.sparkles} 我的 AI 生成记录（云端永久保存）</h3>
            <div id="curMyJobsSub" class="cur-sec-sub">你用 AI 生成过的每一套鼠标皮肤都在这里，支持随时试滑、导出 Windows / Linux 安装包或上架赚 5% 积分。</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="cur-btn-secondary" id="curMyJobsRefreshBtn" type="button" style="min-height:38px;padding:7px 12px">${SVG.refresh} 刷新记录</button>
            <button class="cur-btn-primary" id="curMyJobsNewAiBtn" type="button" style="min-height:38px;padding:7px 14px">${SVG.sparkles} 新建 AI 皮肤</button>
          </div>
        </div>
        <div id="curMyJobsGrid" class="cur-vault-grid">
          <div style="font-size:13px;color:var(--sub);padding:8px 0">正在读取你的云端生成记录…</div>
        </div>
      </div>

      <div class="cur-surface" style="margin-top:18px">
        <div class="cur-sec-head">
          <div>
            <h3>${SVG.store} 我已购买 &amp; 我发布的社区皮肤</h3>
            <div id="curMyOwnedSub" class="cur-sec-sub">已购与自创皮肤永久绑定你的账号，随时免费重下 Win / Linux 双端安装包。</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="cur-btn-secondary" id="curMyOwnedGoMarketBtn" type="button" style="min-height:36px;padding:6px 12px">逛社区商店</button>
            <button class="cur-btn-secondary" id="curMyOwnedGoUploadBtn" type="button" style="min-height:36px;padding:6px 12px">${SVG.upload} 上传新皮肤赚 5%</button>
          </div>
        </div>
        <div id="curMyOwnedGrid" class="cur-vault-grid">
          <div style="font-size:13px;color:var(--sub);padding:8px 0">正在读取你的已购与已发布皮肤…</div>
        </div>
      </div>

      <div class="cur-surface" style="margin-top:18px">
        <div class="cur-sec-head">
          <div>
            <h3>${SVG.folder} 本机最近保存（当前浏览器自动备份）</h3>
            <div class="cur-sec-sub">即使未登录，你最近在本机导入或生成过的皮肤也会自动留底，点一下立刻恢复。</div>
          </div>
          <button class="cur-btn-ghost" id="curVaultGuideBtn" type="button">${SVG.book} 导出后怎么换到电脑？</button>
        </div>
        <div id="curLocalVaultGrid" class="cur-vault-grid"></div>
      </div>
    </div>

    <!-- VIEW 3: 上传发布 · 赚 5%（双栏创作者工作台） -->
    <div class="cur-view-pane" data-cur-pane="upload" id="curPaneUpload">
      <div class="cur-upload-grid">
        <div class="cur-surface">
          <div class="cur-sec-head" style="margin-bottom:12px">
            <div>
              <h3>${SVG.package} 导入你的鼠标皮肤素材</h3>
              <div class="cur-sec-sub">支持 Windows <code>.zip</code>、单文件 <code>.cur/.ani</code> 或多张透明图片，自动映射 6 槽位与动图。</div>
            </div>
          </div>
          <div class="cur-dropzone" id="curPackDropzone">
            <div class="cur-drop-ic">${SVG.upload}</div>
            <strong style="font-size:15px">拖入皮肤文件，或按 Ctrl+V 直接粘贴图片</strong>
            <div style="font-size:12.5px;color:var(--sub)">按文件名自动识别 <code>Normal / Link / Text / Busy / Working / Unavailable</code></div>
            <div class="row" style="justify-content:center;margin:4px 0 0">
              <label class="cur-btn-primary cur-file-btn">${SVG.package} 选择皮肤包 (.zip/.cur/.ani)<input id="curPackFileInput" class="cur-file-overlay" type="file" accept=".zip,.cur,.ani,application/zip,application/octet-stream,*/*" multiple></label>
              <label class="cur-btn-secondary cur-file-btn">${SVG.image} 上传图片 (PNG/WebP)<input id="curPackImgInput" class="cur-file-overlay" type="file" accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif,image/*" multiple></label>
            </div>
          </div>
          <div id="curPackParseMsg" style="font-size:12.5px;color:var(--sub);margin-bottom:10px;min-height:18px"></div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <strong style="font-size:13px">待发布 6 槽位状态</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="pill-btn" type="button" id="curUploadGoStudioBtn">精修热区</button>
              <button class="pill-btn" type="button" id="curUploadGoAiBtn">用 AI 生成一套</button>
            </div>
          </div>
          <div class="cur-up-strip" id="curUploadPreviewStrip"></div>
        </div>

        <div class="cur-pub-box" id="curPubBox">
          <div>
            <h3 style="margin:0;font-size:18px;font-weight:900;display:flex;align-items:center;gap:8px">${SVG.store} 上架社区商店 · 赚 5% 分成</h3>
            <div class="cur-sec-sub">同时展示于网页商店与桌面客户端，他人每次积分下载实时向你的账号结算 5% 永久积分。</div>
          </div>

          <label class="field" style="margin:0"><span>皮肤名称</span>
            <input id="curPubTitle" type="text" maxlength="40" placeholder="起个吸睛名字，如：松坂砂糖 Q 版动态鼠标皮肤">
          </label>

          <label class="field" style="margin:0"><span>亮点介绍</span>
            <input id="curPubDesc" type="text" maxlength="240" placeholder="含 6 动作 + 2 帧动图，Win11 / Linux 高分屏清晰">
          </label>

          <label class="field" style="margin:0"><span>标签（逗号分隔）</span>
            <input id="curPubTags" type="text" maxlength="60" placeholder="如：二次元, 萌宠, AI精绘">
          </label>

          <div>
            <div style="font-size:12px;color:var(--sub);margin-bottom:6px">设置下载定价（积分）</div>
            <select id="curPubPrice" aria-label="下载定价" style="display:none">
              <option value="0">0</option>
              <option value="5">5</option>
              <option value="10">10</option>
              <option value="20" selected>20</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
            <div class="cur-price-pills" id="curPricePills">
              <button class="cur-price-pill" type="button" data-price="0"><b>免费</b><span>拉人气涨粉</span></button>
              <button class="cur-price-pill" type="button" data-price="5"><b>5 积分</b><span>赚 +1 / 次</span></button>
              <button class="cur-price-pill" type="button" data-price="10"><b>10 积分</b><span>赚 +1 / 次</span></button>
              <button class="cur-price-pill active" type="button" data-price="20"><b>20 积分</b><span>推荐 · 赚 +1</span></button>
              <button class="cur-price-pill" type="button" data-price="50"><b>50 积分</b><span>赚 +2 / 次</span></button>
              <button class="cur-price-pill" type="button" data-price="100"><b>100 积分</b><span>赚 +5 / 次</span></button>
            </div>
          </div>

          <div class="cur-royalty-callout" id="curRoyaltyCalc">
            预估收益：定价 <b>20 积分</b>，每次下载实收 <b>+1 积分</b>，每 100 次下载自动入账 <b>+100 积分</b>（全站通用永不过期）。
          </div>

          <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--sub);cursor:pointer">
            <input id="curPubAttest" type="checkbox"> 我确认本皮肤为原创或已获合规授权，遵守社区规范
          </label>

          <button class="cur-btn-primary" id="curPubSubmitBtn" type="button" style="width:100%">${SVG.upload} 立即发布到社区商店 · 开启 5% 分成</button>
          <div id="curPubStatus" style="font-size:12.5px;color:var(--sub);min-height:18px"></div>
        </div>
      </div>
    </div>

    <!-- VIEW 4: 热区精修 & 桌面端 v0.4.1 -->
    <div class="cur-view-pane" data-cur-pane="studio" id="curPaneStudio">
      <div class="cur-surface">
        <div class="cur-primary-bar">
          <label class="cur-btn-primary cur-file-btn">${SVG.image} <span id="curUploadLbl">上传图片到当前槽位（可多选做动图）</span><input id="curFileInput" class="cur-file-overlay" type="file" accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif,image/*" multiple></label>
          <button class="cur-btn-secondary" id="curLoadDemoBtn" type="button">载入「橘猫」示例</button>
          <button class="cur-btn-secondary btn-clear-slot" id="curClearSlotBtn" type="button">清空槽位</button>
          <button class="cur-btn-secondary" id="curStudioGoUploadBtn" type="button">${SVG.upload} 发布当前作品赚 5%</button>
          <span id="curStatusMsg" class="cur-status-msg"></span>
        </div>

        <div class="cur-slots" id="curSlotGrid"></div>

        <div class="two-col">
          <div style="min-width:0">
            <div id="curStep1Title" style="font-size:13.5px;font-weight:800;margin-bottom:8px">① 点击画布定位实际点击热区（红十字）</div>
            <div class="cur-stage-wrap cur-checker">
              <canvas id="curStageCanvas" width="256" height="256"></canvas>
            </div>
            <div class="row" style="margin-top:10px;gap:6px">
              <span style="font-size:12px;font-weight:700"><span id="curHotLbl">热区坐标</span>：(<span id="curHotX">2</span>, <span id="curHotY">2</span>) / 32px</span>
              <button class="pill-btn" id="curHotTopLeft" type="button">尖端 (2,2)</button>
              <button class="pill-btn" id="curHotPaw" type="button">指尖 (9,2)</button>
              <button class="pill-btn" id="curHotCenter" type="button">居中 (16,16)</button>
            </div>
            <label class="field"><span><span id="curBgTolLbl">边缘去白底容差：</span><b id="curBgTolVal">0</b><span id="curBgTolHint">（白底图推荐 28–45，透明 PNG 保持 0）</span></span>
              <input id="curBgTol" type="range" min="0" max="90" value="0">
            </label>
            <div class="row" style="margin-bottom:6px">
              <label style="font-size:12px"><span id="curDelayLbl">动图帧间隔(ms)：</span><input id="curDelayMs" type="number" value="260" min="50" max="2000" step="20" style="width:88px"></label>
              <button class="cur-btn-secondary" id="curPlayBtn" type="button" style="min-height:36px;padding:6px 12px;font-size:12.5px">播放 / 暂停动效</button>
            </div>
            <div id="curFramesHint" style="font-size:12px;color:var(--sub)">当前槽位帧序列（上传 ≥2 张图自动导出为动态光标）：</div>
            <div class="cur-frames" id="curFramesRow"></div>
          </div>

          <div style="min-width:0">
            <div class="cur-export-card">
              <div id="curStep3Title" style="font-size:14px;font-weight:900;margin-bottom:10px">② 导出 Windows &amp; Linux 双端安装包</div>
              <label class="field"><span id="curThemeLbl">主题方案名（建议英文/拼音，防止 Windows Install.inf 乱码）</span>
                <input id="curThemeName" type="text" value="LilycoPetCat" maxlength="36" style="width:100%">
              </label>
              <label class="field"><span id="curDpiLbl">输出分辨率模式</span>
                <select id="curDpiMode" style="width:100%">
                  <option value="multi">多尺寸高 DPI 合一（32+48+64px，推荐）</option>
                  <option value="32">标准 32×32 px（经典像素风）</option>
                  <option value="48">高清 48×48 px（150% 缩放清晰）</option>
                  <option value="64">超大 64×64 px（4K 屏大图标）</option>
                </select>
              </label>
              <div class="cur-export-actions">
                <button class="cur-btn-primary" id="curExportZipBtn" type="button">${SVG.download} 导出 Windows (.zip)</button>
                <button class="cur-btn-secondary" id="curExportLinuxBtn" type="button">${SVG.download} 导出 Linux (.tar.gz)</button>
                <button class="cur-btn-secondary" id="curExportOneBtn" type="button">单槽位 (.cur / .ani)</button>
              </div>
            </div>

            <div style="margin-top:14px">
              <div id="curStep2Title" style="font-size:13.5px;font-weight:800;margin-bottom:6px">③ 单槽位双底试滑测试</div>
              <div class="cur-pad" id="curPreviewPad">
                <div id="curPadHint" style="background:rgba(255,255,255,.92);color:#0f172a;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700">移入此区域检验当前槽位热区与明暗对比</div>
                <div class="cur-pad-inner">
                  <button class="cur-btn-primary" id="curTestClickBtn" type="button" style="min-height:36px;padding:6px 14px;font-size:12.5px">点我测试准度 (0)</button>
                  <input id="curPadInput" type="text" placeholder="悬停测试文本输入" style="width:155px;max-width:100%;background:#fff;color:#0f172a">
                </div>
              </div>
            </div>

            <div class="cur-steps">
              <b id="curWinGuideTitle">Windows 10 / 11 安装与还原：</b><span id="curWinGuideBody">解压 <code>.zip</code> → 右键 <code>Install.inf</code> 点<b>安装</b> → 鼠标属性「指针」下拉选中方案（随时可切回默认）。</span><br>
              <b id="curLinuxGuideTitle">Linux (KDE / GNOME) 安装：</b><span id="curLinuxGuideBody">KDE 系统设置 → 光标 → 点「从文件安装…」选中 <code>.tar.gz</code>；或终端执行 <code>tar -xzf 包名.tar.gz -C ~/.local/share/icons/</code>。</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Desktop App v0.4.1 Showcase & Install Tutorial -->
      <div id="curDesktopGuide" class="cur-guide-card">
        <div class="cur-guide-head">
          <div>
            <h3 style="margin:0;font-size:18px;font-weight:900;display:flex;align-items:center;gap:8px">${SVG.monitor} Lilyco Cursor Studio 桌面端 (${escape(desktopRel.version)})</h3>
            <div class="cur-sec-sub">不想折腾 Install.inf 或命令行？桌面端内置 OAuth 一键登录、社区商店试滑与系统鼠标秒切。</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a class="cur-btn-primary" href="${escape(desktopRel.win_msi_url)}" target="_blank" rel="noreferrer">${SVG.download} Windows 安装包 (.msi · 2.3 MB)</a>
            <a class="cur-btn-secondary" href="${escape(desktopRel.linux_appimage_url)}" target="_blank" rel="noreferrer">${SVG.download} Linux AppImage (4.2 MB)</a>
            <a class="cur-btn-ghost" href="${escape(desktopRel.releases_url)}" target="_blank" rel="noreferrer">全部版本与 SHA-256 ↗</a>
          </div>
        </div>

        <div class="cur-guide-tabs" id="curGuideTabs">
          <button class="cur-guide-tab active" type="button" data-guide-tab="win-msi">Windows 10/11 (MSI 一键安装)</button>
          <button class="cur-guide-tab" type="button" data-guide-tab="linux-appimage">Linux (AppImage · KDE / GNOME)</button>
          <button class="cur-guide-tab" type="button" data-guide-tab="manual-pack">纯网页导出包手动安装 (ZIP / TAR.GZ)</button>
        </div>

        <div class="cur-guide-pane active" data-guide-pane="win-msi">
          <strong>Windows 10 / 11 一键安装（自动创建桌面 + 开始菜单快捷方式 · 约 30 秒）</strong>
          <ol class="cur-step-list">
            <li><b>方式 A（最省事 · PowerShell 一行自动下载校验并安装）</b>：按 <code>Win+X</code> 打开终端，粘贴运行：
              <div class="cur-cmd-box"><code>${escape(desktopRel.win_install_cmd)}</code><button class="cur-copy-btn" type="button" data-copy-cmd="${escape(desktopRel.win_install_cmd)}">复制</button></div>
            </li>
            <li><b>方式 B（双击 MSI 安装包）</b>：下载 <code>${escape(desktopRel.win_msi_name)}</code> 并双击安装，自动写入开始菜单与桌面快捷方式（SmartScreen 提示点 <b>「更多信息」→「仍要运行」</b>）。</li>
            <li>打开桌面 <b>Lilyco Cursor Studio</b> → 一键 OAuth 登录 → 选择 289+ 社区或自创皮肤 → 点击 <b>「⚡ 一键应用到本机」</b>，实时生效无需重启。</li>
            <li><b>恢复默认鼠标</b>：在软件顶部点 <b>「恢复系统默认」</b>，或在 <code>控制面板 → 鼠标 → 指针</code> 选回 Windows 默认。</li>
          </ol>
          <div class="cur-cmd-box"><code>msiexec /i "${escape(desktopRel.win_msi_name)}" /qb</code><button class="cur-copy-btn" type="button" data-copy-cmd='msiexec /i "${escape(desktopRel.win_msi_name)}" /qb'>复制</button></div>
        </div>

        <div class="cur-guide-pane" data-guide-pane="linux-appimage">
          <strong>Linux（Arch / Ubuntu / Fedora · KDE Plasma 6 / GNOME / Hyprland）一键安装与注册快捷方式</strong>
          <ol class="cur-step-list">
            <li><b>方式 A（推荐 · 终端一行安装并自动注册桌面图标、开始菜单与 <code>lilyco-cursor-studio</code> 命令）</b>：
              <div class="cur-cmd-box"><code>${escape(desktopRel.linux_install_cmd)}</code><button class="cur-copy-btn" type="button" data-copy-cmd="${escape(desktopRel.linux_install_cmd)}">复制</button></div>
            </li>
            <li><b>方式 B（手动运行 AppImage）</b>：下载 <code>${escape(desktopRel.linux_appimage_name)}</code>（免 root），赋权并启动（或在软件顶部点「一键注册桌面/菜单快捷方式」）：
              <div class="cur-cmd-box"><code>chmod +x ~/Downloads/${escape(desktopRel.linux_appimage_name)} &amp;&amp; ~/Downloads/${escape(desktopRel.linux_appimage_name)}</code><button class="cur-copy-btn" type="button" data-copy-cmd="chmod +x ~/Downloads/${escape(desktopRel.linux_appimage_name)} && ~/Downloads/${escape(desktopRel.linux_appimage_name)}">复制</button></div>
            </li>
            <li>点击 <b>「⚡ 一键应用到本机」</b> 自动写入 <code>~/.local/share/icons/</code> 并建立 <code>~/.icons/</code> 软链接，调用 <code>plasma-apply-cursortheme</code> / <code>gsettings</code> 秒切换。</li>
            <li><b>一键还原系统默认光标</b>：
              <div class="cur-cmd-box"><code>plasma-apply-cursortheme breeze_cursors</code><button class="cur-copy-btn" type="button" data-copy-cmd="plasma-apply-cursortheme breeze_cursors">复制</button></div>
            </li>
          </ol>
          <div style="font-size:12px;color:var(--sub)">提示：若 Ubuntu 22.04/24.04 提示缺少 FUSE，运行 <code>sudo apt install libfuse2</code> 或附加 <code>--appimage-extract-and-run</code> 即可直接启动。</div>
        </div>

        <div class="cur-guide-pane" data-guide-pane="manual-pack">
          <strong>不装桌面端：直接用网页导出的 .zip / .tar.gz 手动安装</strong>
          <ol class="cur-step-list">
            <li><b>Windows (.zip)</b>：右键压缩包选择 <b>「全部解压缩」</b> → 右键 <code>Install.inf</code> 点 <b>「安装」</b> → 在鼠标属性「指针」方案中选择并确定。</li>
            <li><b>Linux (.tar.gz)</b>：解压到 <code>~/.local/share/icons/</code> 并软链到 <code>~/.icons/</code>：
              <div class="cur-cmd-box"><code>mkdir -p ~/.local/share/icons ~/.icons &amp;&amp; tar -xzf 主题包.tar.gz -C ~/.local/share/icons/ &amp;&amp; ln -sfn ~/.local/share/icons/主题名 ~/.icons/主题名 &amp;&amp; plasma-apply-cursortheme 主题名</code><button class="cur-copy-btn" type="button" data-copy-cmd="mkdir -p ~/.local/share/icons ~/.icons && tar -xzf 主题包.tar.gz -C ~/.local/share/icons/ && ln -sfn ~/.local/share/icons/主题名 ~/.icons/主题名 && plasma-apply-cursortheme 主题名">复制</button></div>
            </li>
          </ol>
        </div>
      </div>
    </div>
  </section>

  <!-- 30-Second Post-Export & Newcomer Interactive Install Guide Modal -->
  <div class="pay-bg" id="curInstallGuideModal" role="dialog" aria-modal="true" aria-label="30 秒把鼠标皮肤换上电脑使用指南">
    <div class="pay-box" style="max-width:560px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
        <h3 id="curGuideModalTitle" style="margin:0;font-size:17px;font-weight:900">30 秒把鼠标皮肤换上你的电脑</h3>
        <button class="pill-btn" id="curGuideModalCloseBtn" type="button" aria-label="Close">✕</button>
      </div>
      <div id="curGuideModalFileBanner" style="display:none;padding:9px 12px;border-radius:12px;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.32);font-size:12.5px;margin-bottom:10px"></div>

      <div class="cur-guide-tabs" id="curModalOsTabs" style="margin-bottom:10px">
        <button class="cur-guide-tab active" type="button" data-modal-os="win">Windows 10 / 11 安装</button>
        <button class="cur-guide-tab" type="button" data-modal-os="linux">Linux (KDE / GNOME)</button>
        <button class="cur-guide-tab" type="button" data-modal-os="desktop">最省事：桌面端一键秒切</button>
      </div>

      <div class="cur-guide-pane active" data-modal-pane="win">
        <ol class="cur-step-list" style="margin-top:2px">
          <li><b>解压压缩包</b>：在浏览器下载文件夹找到 <code>*_Windows_CursorPack.zip</code>，右键点击 <b>「全部解压缩」</b>（切勿在压缩包预览里直接安装）。</li>
          <li><b>一键写入方案</b>：打开解压后的文件夹，右键 <code>Install.inf</code>（Win11 先点「显示更多选项」）→ 点击 <b>「安装」</b>。</li>
          <li><b>启用新鼠标</b>：打开 Windows <code>设置 → 蓝牙和其他设备 → 鼠标 → 其他鼠标设置 → 指针</code>，在「方案」下拉菜单选中你的皮肤名称 → 点 <b>「应用」→「确定」</b> 立即生效！</li>
        </ol>
        <div style="font-size:12px;color:var(--sub)">想还原默认鼠标？在同一页面的「方案」下拉选回「Windows 默认（系统方案）」点确定即可 5 秒恢复。</div>
      </div>

      <div class="cur-guide-pane" data-modal-pane="linux">
        <ol class="cur-step-list" style="margin-top:2px">
          <li><b>KDE Plasma 图形安装</b>：打开 <code>系统设置 → 颜色和主题 → 鼠标指针</code> → 点击「从文件安装…」直接选中刚下载的 <code>.tar.gz</code>。</li>
          <li><b>或终端 1 行安装并应用</b>（自动兼容 KDE / GNOME / Hyprland）：
            <div class="cur-cmd-box"><code id="curModalLinuxCmd">mkdir -p ~/.local/share/icons ~/.icons &amp;&amp; tar -xzf ~/Downloads/*_Linux_Xcursor.tar.gz -C ~/.local/share/icons/</code><button class="cur-copy-btn" type="button" id="curModalCopyLinuxBtn">复制</button></div>
          </li>
          <li><b>随时恢复默认</b>：在系统设置选回 Breeze / Adwaita，或执行 <code>plasma-apply-cursortheme breeze_cursors</code>。</li>
        </ol>
      </div>

      <div class="cur-guide-pane" data-modal-pane="desktop">
        <div style="font-size:13px;line-height:1.6;margin-bottom:10px">不想手动解压或找系统设置？安装 <b>Lilyco Cursor Studio 桌面端 (${escape(desktopRel.version)})</b>，自动注册桌面与开始菜单快捷方式；登录同一账号即可直接看到你的全部 AI 生成皮肤与社区已购皮肤，点一下 <b>「⚡ 一键应用到本机」</b> 实时换鼠标、随时一键恢复默认！</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="cur-btn-primary" href="${escape(desktopRel.win_msi_url)}" target="_blank" rel="noreferrer" style="flex:1">${SVG.download} 下载 Windows (.msi · 2.3 MB)</a>
          <a class="cur-btn-secondary" href="${escape(desktopRel.linux_appimage_url)}" target="_blank" rel="noreferrer" style="flex:1">${SVG.download} 下载 Linux (.AppImage)</a>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid var(--bd)">
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--sub);cursor:pointer">
          <input id="curGuideNoAutoChk" type="checkbox"> 以后下载时不再自动弹出此指引
        </label>
        <div style="display:flex;gap:8px">
          <button class="cur-btn-secondary" id="curGuideGoMineBtn" type="button" style="min-height:36px;padding:6px 12px;font-size:12.5px">查看我的皮肤库</button>
          <button class="cur-btn-primary" id="curGuideDoneBtn" type="button" style="min-height:36px;padding:6px 14px;font-size:12.5px">我知道了</button>
        </div>
      </div>
    </div>
  </div>

  <dialog id="curTryDialog" aria-labelledby="curTryTitle">
    <div style="display:flex;align-items:center;gap:8px">
      <h3 id="curTryTitle"></h3>
      <button id="curTryClose" type="button" class="pill-btn" aria-label="关闭试滑">✕</button>
    </div>
    <div id="curTryPad"><img alt="常规箭头预览"></div>
    <div class="cur-sec-sub">在深浅色区域试滑常规箭头。下载后可在电脑上安装整套光标。</div>
    <p id="curTryCost" role="status" style="font-size:14px;font-weight:700"></p>
    <p id="curTryLogin" hidden><a href="/#/login" target="_blank" rel="noopener">登录后返回本页，再选平台下载 →</a></p>
    <div class="row">
      <button type="button" class="cur-btn-primary" id="curTryWin">Windows .zip</button>
      <button type="button" class="cur-btn-secondary" id="curTryLinux">Linux .tar.gz</button>
    </div>
    <button type="button" class="cur-btn-ghost" id="curTryMore" hidden>选同英雄其他皮肤做鼠标 →</button>
  </dialog>

  <!-- In-Page 1-Click WeChat QR + Alipay Instant Checkout Modal -->
  <div class="pay-bg" id="curPayModal" role="dialog" aria-modal="true" aria-labelledby="curPayTitle">
    <div class="pay-box">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
        <h3 id="curPayTitle" style="margin:0;font-size:17px;font-weight:900">解锁原创合集</h3>
        <button class="pill-btn" id="curPayCloseBtn" type="button" aria-label="Close">✕</button>
      </div>
      <div style="font-size:12.5px;color:var(--sub)"><strong id="curPayReason"></strong><br>¥1 = 10 积分，全站通用。另含 10 套原创主题导出，不含社区付费作品。</div>
      <p id="curPayEstimate" role="status" style="font-size:13px;line-height:1.55;font-weight:700;margin:10px 0 4px" hidden></p>
      <div class="pay-grid" id="curPayTiers">
        <button class="pay-tier active" type="button" data-fen="100" data-cny="1" data-pts="10"><b>¥1.00</b><span>10 积分</span></button>
        <button class="pay-tier" type="button" data-fen="500" data-cny="5" data-pts="50"><b>¥5.00</b><span>50 积分</span></button>
        <button class="pay-tier" type="button" data-fen="1000" data-cny="10" data-pts="100"><b>¥10.00</b><span>100 积分</span></button>
        <button class="pay-tier" type="button" data-fen="5000" data-cny="50" data-pts="500"><b>¥50.00</b><span>500 积分</span></button>
      </div>
      <div class="row" style="margin-bottom:8px">
        <button class="cur-btn-primary" id="curPayWechatBtn" type="button" style="flex:1">微信扫码直付</button>
        <button class="cur-btn-secondary" id="curPayAlipayBtn" type="button" style="flex:1">支付宝收银台</button>
      </div>
      <div id="curPayQrWrap" style="display:none;text-align:center;padding:12px;border-radius:14px;background:var(--muted);margin-top:8px">
        <a id="curPayAlipayLink" hidden rel="noopener noreferrer" target="_blank">点击打开支付宝收银台 ↗</a>
        <canvas id="curPayQrCanvas" width="210" height="210" style="background:#fff;padding:8px;border-radius:12px;max-width:100%"></canvas>
        <div id="curPayQrText" style="font-size:12.5px;font-weight:700;margin-top:6px"></div>
        <button class="pill-btn" id="curPayManualCheckBtn" type="button" style="margin-top:8px">我已支付，立即核验到账</button>
        <button class="pill-btn" id="curPayChange" type="button">切换支付方式</button>
      </div>
      <div id="curPayMsg" role="status" style="font-size:12.5px;color:var(--sub);margin-top:8px;line-height:1.5"></div>
      <div id="curPayLoginRow" style="display:none;margin-top:10px">
        <a class="cur-btn-primary" href="/#/login" target="_blank" rel="noopener" style="width:100%">新窗口登录，完成后返回本页 →</a>
      </div>
    </div>
  </div>`;
}

export function getCursorStudioHeroJs() {
  return String.raw`
// === Flagship Hero Playground, Live Skin Dock, AI Quad Preview & Price Pills ===
let curHeroAnimTick = 0;
let curHeroWaitTimer = null;
let curHeroWallDark = false;
let curHeroLikeCount = 128;

function curCursorCssForRole(role, frameOffset){
  const st = curState.slots[role] || curState.slots.Arrow;
  if(!st || !st.frames || !st.frames.length) return 'auto';
  const idx = st.frames.length > 1 ? ((frameOffset || 0) % st.frames.length) : 0;
  const cv = curRenderSourceToCanvas(st.frames[idx].img, 32, st.bgTol);
  const url = cv.toDataURL('image/png');
  const hx = Math.max(0, Math.min(31, Math.round(st.hotX)));
  const hy = Math.max(0, Math.min(31, Math.round(st.hotY)));
  return 'url("' + url + '") ' + hx + ' ' + hy + ', auto';
}

function curSyncHeroVisuals(displayName){
  const pg = document.getElementById('curHeroPlayground');
  const nameEl = document.getElementById('curOsActiveName');
  if(nameEl && displayName) nameEl.textContent = displayName;
  if(pg){
    pg.style.cursor = curCursorCssForRole('Arrow', 0);
    const likeBtn = document.getElementById('curOsLikeBtn');
    if(likeBtn) likeBtn.style.cursor = curCursorCssForRole('Hand', 0);
    const inp = document.getElementById('curOsInput');
    if(inp) inp.style.cursor = curCursorCssForRole('IBeam', 0);
    const busy = document.getElementById('curOsBusyZone');
    if(busy) busy.style.cursor = curCursorCssForRole('Wait', curHeroAnimTick);
  }
  // Update 4-action filmstrip & AI 2x2 output quad
  const roles = ['Arrow', 'Hand', 'IBeam', 'Wait'];
  for(const role of roles){
    const st = curState.slots[role];
    const idx = (st && st.frames && st.frames.length > 1) ? (curHeroAnimTick % st.frames.length) : 0;
    const filmCv = document.querySelector('#curHeroFilmstrip [data-film-role="' + role + '"] canvas');
    if(filmCv){
      const ctx = filmCv.getContext('2d');
      ctx.clearRect(0, 0, filmCv.width, filmCv.height);
      if(st && st.frames && st.frames.length){
        const r = curRenderSourceToCanvas(st.frames[idx].img, 32, st.bgTol);
        ctx.drawImage(r, 0, 0, filmCv.width, filmCv.height);
      }
    }
    const quadCv = document.querySelector('#curAiQuadPreview [data-quad-role="' + role + '"] canvas');
    if(quadCv){
      const ctx = quadCv.getContext('2d');
      ctx.clearRect(0, 0, quadCv.width, quadCv.height);
      if(st && st.frames && st.frames.length){
        const r = curRenderSourceToCanvas(st.frames[idx].img, 64, st.bgTol);
        ctx.drawImage(r, 0, 0, quadCv.width, quadCv.height);
      }
    }
  }
}

function curInitHeroShowcase(loadThemeFn, setViewFn){
  // Render procedural icons on hero dock canvases
  document.querySelectorAll('#curHeroDock canvas[data-dock-canvas]').forEach(cv=>{
    const tid = cv.dataset.dockCanvas;
    try {
      const pack = curBuildThemePackById(tid);
      if(pack && pack.Arrow && pack.Arrow.frames[0]){
        cv.getContext('2d').drawImage(pack.Arrow.frames[0], 0, 0, cv.width, cv.height);
      }
    } catch {}
  });

  // Hero dock theme buttons
  document.querySelectorAll('#curHeroDock .cur-dock-item').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const tid = btn.dataset.heroTheme;
      document.querySelectorAll('#curHeroDock .cur-dock-item').forEach(b=>b.classList.toggle('active', b === btn));
      void loadThemeFn(tid);
    });
  });

  // Hero CTAs & 4-Step Journey Strip
  const ctaAi = document.getElementById('curHeroCtaAi');
  if(ctaAi) ctaAi.onclick = ()=>{
    setViewFn('ai');
    document.getElementById('curHeroNav')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const ctaMine = document.getElementById('curHeroCtaMine');
  if(ctaMine) ctaMine.onclick = ()=>{
    setViewFn('mine');
    document.getElementById('curHeroNav')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const openGuideBtn = document.getElementById('curOpenGuideModalBtn');
  if(openGuideBtn) openGuideBtn.onclick = ()=>curOpenInstallGuide('auto', '');
  const vaultGuideBtn = document.getElementById('curVaultGuideBtn');
  if(vaultGuideBtn) vaultGuideBtn.onclick = ()=>curOpenInstallGuide('auto', '');

  document.querySelectorAll('#curJourneyBar .cur-jstep').forEach(btn=>{
    btn.onclick = ()=>{
      const act = btn.dataset.journey;
      if(act === 'ai'){ setViewFn('ai'); document.getElementById('curHeroNav')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else if(act === 'playground'){ document.getElementById('curHeroPlayground')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      else if(act === 'mine'){ setViewFn('mine'); document.getElementById('curHeroNav')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else if(act === 'guide'){ curOpenInstallGuide('auto', ''); }
    };
  });

  // 30-Second Install Guide Modal Controller
  function curSelectModalOs(os){
    document.querySelectorAll('#curModalOsTabs .cur-guide-tab').forEach(b=>b.classList.toggle('active', b.dataset.modalOs === os));
    document.querySelectorAll('#curInstallGuideModal .cur-guide-pane').forEach(p=>p.classList.toggle('active', p.dataset.modalPane === os));
  }
  document.querySelectorAll('#curModalOsTabs .cur-guide-tab').forEach(b=>{
    b.onclick = ()=>curSelectModalOs(b.dataset.modalOs);
  });
  const closeGuideModal = ()=>{ document.getElementById('curInstallGuideModal')?.classList.remove('open'); };
  document.getElementById('curGuideModalCloseBtn')?.addEventListener('click', closeGuideModal);
  document.getElementById('curGuideDoneBtn')?.addEventListener('click', closeGuideModal);
  document.getElementById('curInstallGuideModal')?.addEventListener('click', (e)=>{ if(e.target.id === 'curInstallGuideModal') closeGuideModal(); });
  document.getElementById('curGuideGoMineBtn')?.addEventListener('click', ()=>{
    closeGuideModal();
    setViewFn('mine');
    document.getElementById('curHeroNav')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  const noAutoChk = document.getElementById('curGuideNoAutoChk');
  if(noAutoChk){
    try { noAutoChk.checked = localStorage.getItem('lyco.cursor.no_auto_guide') === '1'; } catch {}
    noAutoChk.onchange = ()=>{ try { localStorage.setItem('lyco.cursor.no_auto_guide', noAutoChk.checked ? '1' : '0'); } catch {} };
  }
  document.getElementById('curModalCopyLinuxBtn')?.addEventListener('click', async (e)=>{
    const cmd = document.getElementById('curModalLinuxCmd')?.textContent || '';
    try {
      await navigator.clipboard.writeText(cmd);
      e.currentTarget.textContent = '已复制';
      setTimeout(()=>{ e.currentTarget.textContent = '复制'; }, 1500);
    } catch {}
  });
  window.curOpenInstallGuide = function(osHint, downloadedFile, isAuto){
    if(isAuto){
      try { if(localStorage.getItem('lyco.cursor.no_auto_guide') === '1') return; } catch {}
    }
    const modal = document.getElementById('curInstallGuideModal');
    if(!modal) return;
    const isLinuxUa = /linux/i.test(navigator.userAgent || '') && !/android/i.test(navigator.userAgent || '');
    const os = osHint === 'win' || osHint === 'linux' || osHint === 'desktop' ? osHint : (isLinuxUa ? 'linux' : 'win');
    curSelectModalOs(os);
    const titleEl = document.getElementById('curGuideModalTitle');
    if(titleEl) titleEl.textContent = downloadedFile ? '皮肤已导出！30 秒换上你的电脑' : '30 秒把鼠标皮肤换上你的电脑';
    const banner = document.getElementById('curGuideModalFileBanner');
    if(banner){
      if(downloadedFile){
        banner.style.display = 'block';
        banner.innerHTML = '已开始下载：<b>' + downloadedFile.replace(/[<>&"]/g, '') + '</b>（也已自动留底至「我的皮肤」，随时可重新下载）';
        if(os === 'linux'){
          const safeF = downloadedFile.replace(/[^A-Za-z0-9._-]/g, '');
          const cmdEl = document.getElementById('curModalLinuxCmd');
          if(cmdEl) cmdEl.textContent = 'mkdir -p ~/.local/share/icons ~/.icons && tar -xzf ~/Downloads/' + safeF + ' -C ~/.local/share/icons/';
        }
      } else {
        banner.style.display = 'none';
      }
    }
    modal.classList.add('open');
  };
  const expWin = document.getElementById('curHeroExpWin');
  if(expWin) expWin.onclick = ()=>document.getElementById('curExportZipBtn')?.click();
  const expLin = document.getElementById('curHeroExpLinux');
  if(expLin) expLin.onclick = ()=>document.getElementById('curExportLinuxBtn')?.click();
  const aiExpWin = document.getElementById('curAiStageWinBtn');
  if(aiExpWin) aiExpWin.onclick = ()=>document.getElementById('curExportZipBtn')?.click();

  // Playground dark/light wallpaper switcher (auto-sync with page theme unless user manually toggles)
  let curWallManual = false;
  const syncWall = ()=>{
    const pg = document.getElementById('curHeroPlayground');
    const btn = document.getElementById('curOsWallBtn');
    if(!pg || !btn) return;
    pg.classList.toggle('wall-dark', curHeroWallDark);
    const sp = btn.querySelector('span');
    if(sp) sp.textContent = curHeroWallDark ? '浅色壁纸' : '深色壁纸';
  };
  curHeroWallDark = document.documentElement.dataset.theme === 'dark';
  syncWall();
  window.addEventListener('lyco:theme-change', (ev)=>{
    if(curWallManual) return;
    curHeroWallDark = (ev.detail && ev.detail.theme) === 'dark' || document.documentElement.dataset.theme === 'dark';
    syncWall();
  });
  const wallBtn = document.getElementById('curOsWallBtn');
  if(wallBtn) wallBtn.onclick = ()=>{ curWallManual = true; curHeroWallDark = !curHeroWallDark; syncWall(); };

  // Playground interactive Like button with floating +1
  const likeBtn = document.getElementById('curOsLikeBtn');
  if(likeBtn){
    likeBtn.onclick = (ev)=>{
      curHeroLikeCount++;
      const num = document.getElementById('curOsLikeNum');
      if(num) num.textContent = String(curHeroLikeCount);
      const pg = document.getElementById('curHeroPlayground');
      if(pg){
        const rect = pg.getBoundingClientRect();
        const tag = document.createElement('span');
        tag.className = 'cur-os-float';
        tag.textContent = '+1';
        tag.style.left = Math.max(16, Math.min(rect.width - 36, (ev.clientX - rect.left) || rect.width * 0.25)) + 'px';
        tag.style.top = Math.max(16, Math.min(rect.height - 32, (ev.clientY - rect.top - 12) || rect.height * 0.5)) + 'px';
        pg.appendChild(tag);
        setTimeout(()=>tag.remove(), 780);
      }
    };
  }

  // Hover status feedback inside playground
  const hintEl = document.getElementById('curOsHoverHint');
  const roleHint = {
    Arrow: '当前指针：常规选择 (Arrow) · 悬停下方控件实时变换',
    Hand: '当前指针：链接指路 (Hand) · 点一下试试互动效果',
    IBeam: '当前指针：文本输入 (IBeam) · 支持选中文字与光标对齐',
    Wait: '当前指针：系统忙碌 (Wait 动图) · 实时播放 2 帧动画',
  };
  const pgEl = document.getElementById('curHeroPlayground');
  if(pgEl && hintEl){
    pgEl.addEventListener('pointerover', (e)=>{
      const z = e.target.closest('[data-os-role]');
      const r = z ? z.dataset.osRole : 'Arrow';
      hintEl.textContent = roleHint[r] || roleHint.Arrow;
    });
  }

  // Filmstrip click jumps to studio slot or highlights
  document.querySelectorAll('#curHeroFilmstrip .cur-film-chip').forEach(ch=>{
    ch.onclick = ()=>{
      document.querySelectorAll('#curHeroFilmstrip .cur-film-chip').forEach(c=>c.classList.toggle('active', c === ch));
      curState.activeRole = ch.dataset.filmRole || 'Arrow';
      curRenderAll();
    };
  });

  // Style swatch cards -> sync #curAiStyle
  document.querySelectorAll('#curStyleCards .cur-style-card').forEach(card=>{
    card.onclick = ()=>{
      document.querySelectorAll('#curStyleCards .cur-style-card').forEach(c=>c.classList.toggle('active', c === card));
      const sel = document.getElementById('curAiStyle');
      if(sel) sel.value = card.dataset.styleVal || 'chibi_sticker';
    };
  });

  // Price pill selector -> sync #curPubPrice + live 5% royalty calc
  const syncRoyalty = (price)=>{
    const p = Number(price) || 0;
    const sel = document.getElementById('curPubPrice');
    if(sel) sel.value = String(p);
    const calc = document.getElementById('curRoyaltyCalc');
    if(!calc) return;
    if(p === 0){
      calc.innerHTML = '免费分享模式：全站零门槛曝光涨粉，可附带创作者主页与定制联系方式。';
    } else {
      const per = Math.max(1, Math.floor(p * 0.05));
      calc.innerHTML = '预估收益：定价 <b>' + p + ' 积分</b>，每次下载实收 <b>+' + per + ' 积分</b>，每 100 次下载自动入账 <b>+' + (per * 100) + ' 积分</b>（全站通用永不过期）。';
    }
  };
  document.querySelectorAll('#curPricePills .cur-price-pill').forEach(btn=>{
    btn.onclick = ()=>{
      document.querySelectorAll('#curPricePills .cur-price-pill').forEach(b=>b.classList.toggle('active', b === btn));
      syncRoyalty(btn.dataset.price);
    };
  });

  // Animated Wait cursor ticker for Hero Playground & Filmstrip
  if(curHeroWaitTimer) clearInterval(curHeroWaitTimer);
  curHeroWaitTimer = setInterval(()=>{
    const p = document.getElementById('panel-cursor');
    if(!p || !p.classList.contains('active')) return;
    curHeroAnimTick = (curHeroAnimTick + 1) % 2;
    const waitSt = curState.slots.Wait;
    if(waitSt && waitSt.frames && waitSt.frames.length > 1){
      const busy = document.getElementById('curOsBusyZone');
      if(busy) busy.style.cursor = curCursorCssForRole('Wait', curHeroAnimTick);
      const fCv = document.querySelector('#curHeroFilmstrip [data-film-role="Wait"] canvas');
      if(fCv){
        const ctx = fCv.getContext('2d'); ctx.clearRect(0, 0, fCv.width, fCv.height);
        ctx.drawImage(curRenderSourceToCanvas(waitSt.frames[curHeroAnimTick % waitSt.frames.length].img, 32, waitSt.bgTol), 0, 0, fCv.width, fCv.height);
      }
      const qCv = document.querySelector('#curAiQuadPreview [data-quad-role="Wait"] canvas');
      if(qCv){
        const ctx = qCv.getContext('2d'); ctx.clearRect(0, 0, qCv.width, qCv.height);
        ctx.drawImage(curRenderSourceToCanvas(waitSt.frames[curHeroAnimTick % waitSt.frames.length].img, 64, waitSt.bgTol), 0, 0, qCv.width, qCv.height);
      }
    }
  }, 420);
}
`;
}
