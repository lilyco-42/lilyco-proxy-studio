// 10 Original 100% Copyright-Safe Animated Mouse Cursor Themes:
// - 2 Google Nano Banana 3 AI-illustrated 96x96 HD pet themes (NanoRagdollCat [Free], NanoCorgiDog [Pro])
// - 8 procedural chibi & pixel-art 64x64 animated themes (2 Free + 6 Pro)
// Free tier: NanoRagdollCat, OrangeCat, PixelDino. Pro showcase tier (live preview free; unlock via ¥1/¥5/¥10/¥50): 7 packs.

export const CURSOR_THEME_CATALOG = [
  {
    id: "NanoRagdollCat",
    cat: "ai",
    tier: "free",
    imageTheme: true,
    icon: "✨",
    nameZh: "AI 软萌布偶猫",
    nameEn: "AI Ragdoll Kitten",
    tagZh: "AI精绘·免费",
    tagEn: "AI HD · Free",
    descZh: "Google AI 96px 超清手绘布偶猫 + 吹泡泡动图",
    descEn: "96px AI-illustrated Ragdoll kitten with bubble animation",
    sprites: {
      Arrow: { urls: ["/cursors/ragdoll_arrow_f0.png"], hotX: 1, hotY: 1, delayMs: 360 },
      Hand: { urls: ["/cursors/ragdoll_hand_f0.png"], hotX: 1, hotY: 10, delayMs: 360 },
      IBeam: { urls: ["/cursors/ragdoll_ibeam_f0.png"], hotX: 13, hotY: 16, delayMs: 360 },
      Wait: { urls: ["/cursors/ragdoll_wait_f0.png", "/cursors/ragdoll_wait_f1.png"], hotX: 16, hotY: 16, delayMs: 360 },
      AppStarting: { urls: ["/cursors/ragdoll_appstarting_f0.png", "/cursors/ragdoll_appstarting_f1.png"], hotX: 1, hotY: 1, delayMs: 360 },
    },
  },
  {
    id: "NanoCorgiDog",
    cat: "ai",
    tier: "pro",
    imageTheme: true,
    icon: "✨",
    nameZh: "AI 奶油柯基犬",
    nameEn: "AI Cream Corgi",
    tagZh: "AI精绘·热卖",
    tagEn: "AI HD · Pro",
    descZh: "Google AI 96px 超清奶油柯基 + 睡觉吹泡泡动图",
    descEn: "96px AI-illustrated cream Corgi with sleeping bubble",
    sprites: {
      Arrow: { urls: ["/cursors/corgi_arrow_f0.png"], hotX: 1, hotY: 4, delayMs: 360 },
      Hand: { urls: ["/cursors/corgi_hand_f0.png"], hotX: 1, hotY: 8, delayMs: 360 },
      IBeam: { urls: ["/cursors/corgi_ibeam_f0.png"], hotX: 10, hotY: 16, delayMs: 360 },
      Wait: { urls: ["/cursors/corgi_wait_f0.png", "/cursors/corgi_wait_f1.png"], hotX: 16, hotY: 16, delayMs: 360 },
      AppStarting: { urls: ["/cursors/corgi_appstarting_f0.png", "/cursors/corgi_appstarting_f1.png"], hotX: 1, hotY: 3, delayMs: 360 },
    },
  },
  { id: "OrangeCat", cat: "cat", tier: "free", icon: "🍊", nameZh: "摸鱼胖橘", nameEn: "Orange Tabby", tagZh: "免费爆款", tagEn: "Free", descZh: "胖橘扒箭头 + 伸粉爪 + 趴睡吹泡泡动图", descEn: "Chibi orange tabby with sleeping bubble" },
  { id: "PixelDino", cat: "fun", tier: "free", icon: "🦖", nameZh: "复古像素恐龙", nameEn: "Pixel Dino", tagZh: "免费极客", tagEn: "Free", descZh: "16-bit 绿色小恐龙 + 奔跑动图 + 喷火禁用", descEn: "Retro 16-bit dino with running animation" },
  { id: "CalicoCat", cat: "cat", tier: "pro", icon: "🌸", nameZh: "三花招财猫", nameEn: "Calico Lucky Cat", tagZh: "小红书热卖", tagEn: "Pro", descZh: "橘黑三花 + 红铃铛 + 招财晃爪 2 帧动图", descEn: "Lucky calico cat waving golden bell paw" },
  { id: "TuxedoCat", cat: "cat", tier: "pro", icon: "🐮", nameZh: "奶牛小猫咪", nameEn: "Tuxedo Cat", tagZh: "呼声最高", tagEn: "Pro", descZh: "黑白小奶牛 + 粉嫩肉垫 + 眨眼动图", descEn: "Black & white tuxedo cat with pink paws" },
  { id: "ShibaInu", cat: "dog", tier: "pro", icon: "🐶", nameZh: "微笑柴犬", nameEn: "Happy Shiba", tagZh: "狗党必入", tagEn: "Pro", descZh: "元气柴犬 + 骨头工字 + 吐舌摇尾动图", descEn: "Cheerful Shiba Inu wagging tail" },
  { id: "WorkerGhost", cat: "fun", tier: "pro", icon: "👻", nameZh: "打工人摸鱼幽灵", nameEn: "Slacking Ghost", tagZh: "职场热梗", tagEn: "Pro", descZh: "白胖小幽灵 + 咖啡杯后台 + 加班冒汗动图", descEn: "Cute office ghost with coffee & sweat" },
  { id: "StrawberryBear", cat: "fun", tier: "pro", icon: "🍓", nameZh: "草莓布丁小熊", nameEn: "Strawberry Bear", tagZh: "奶油高颜", tagEn: "Pro", descZh: "粉白草莓小熊 + 草莓箭头 + Q弹布丁动图", descEn: "Pastel strawberry bear & wobbly pudding" },
  { id: "CyberNeon", cat: "fun", tier: "pro", icon: "🔮", nameZh: "赛博霓虹机甲", nameEn: "Cyber Neon", tagZh: "深色电竞", tagEn: "Pro", descZh: "青紫全息发光箭头 + 脉冲雷达旋转动图", descEn: "Glowing cyan-violet holographic cursor" },
];

export function getCursorThemesInlineJs() {
  return (
    `const CURSOR_THEME_CATALOG = ${JSON.stringify(CURSOR_THEME_CATALOG)};\n` +
    String.raw`
function curMkCv(drawFn){
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 64;
  drawFn(cv.getContext('2d'));
  return cv;
}
function curDrawBaseArrow(ctx, fill, stroke){
  ctx.lineJoin = 'round';
  ctx.fillStyle = fill || '#ffffff';
  ctx.strokeStyle = stroke || '#1e293b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(5,5); ctx.lineTo(5,45); ctx.lineTo(16,35); ctx.lineTo(25,51);
  ctx.lineTo(32,47); ctx.lineTo(23,32); ctx.lineTo(37,30);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
function curDrawBaseIBeam(ctx, fill, stroke){
  ctx.fillStyle = fill || '#ffffff'; ctx.strokeStyle = stroke || '#1e293b'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(19,8); ctx.lineTo(43,8); ctx.lineTo(43,15); ctx.lineTo(34,15);
  ctx.lineTo(34,49); ctx.lineTo(43,49); ctx.lineTo(43,56); ctx.lineTo(19,56);
  ctx.lineTo(19,49); ctx.lineTo(28,49); ctx.lineTo(28,15); ctx.lineTo(19,15);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
function curDrawCrossBadge(ctx, cx, cy, r){
  ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(cx-r*0.45, cy-r*0.45); ctx.lineTo(cx+r*0.45, cy+r*0.45);
  ctx.moveTo(cx+r*0.45, cy-r*0.45); ctx.lineTo(cx-r*0.45, cy+r*0.45); ctx.stroke();
}
function curDrawSpinner(ctx, cx, cy, r, phase, color){
  ctx.strokeStyle = color || '#f97316'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, phase, phase + Math.PI*1.3); ctx.stroke();
}

function curDrawPetFace(ctx, spec){
  const { cx, cy, fur, earIn, outline, cheeks, sleeping, variant } = spec;
  // Ears
  ctx.fillStyle = outline;
  if(variant === 'bear'){
    ctx.beginPath(); ctx.arc(cx-11, cy-11, 6.5, 0, Math.PI*2); ctx.arc(cx+11, cy-11, 6.5, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.arc(cx-11, cy-11, 4.5, 0, Math.PI*2); ctx.arc(cx+11, cy-11, 4.5, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = earIn;
    ctx.beginPath(); ctx.arc(cx-11, cy-11, 2.4, 0, Math.PI*2); ctx.arc(cx+11, cy-11, 2.4, 0, Math.PI*2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(cx-12,cy-4); ctx.lineTo(cx-14,cy-18); ctx.lineTo(cx-3,cy-12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx+12,cy-4); ctx.lineTo(cx+14,cy-18); ctx.lineTo(cx+3,cy-12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = earIn;
    ctx.beginPath(); ctx.moveTo(cx-10,cy-6); ctx.lineTo(cx-11,cy-15); ctx.lineTo(cx-4,cy-11); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx+10,cy-6); ctx.lineTo(cx+11,cy-15); ctx.lineTo(cx+4,cy-11); ctx.closePath(); ctx.fill();
  }
  // Head
  ctx.fillStyle = outline; ctx.beginPath(); ctx.ellipse(cx, cy, 16, 14, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = fur; ctx.beginPath(); ctx.ellipse(cx, cy, 13.5, 11.5, 0, 0, Math.PI*2); ctx.fill();

  // Markings per variant
  if(variant === 'orange'){
    ctx.fillStyle = '#d97706';
    ctx.fillRect(cx-1.5, cy-11, 3, 5); ctx.fillRect(cx-6, cy-10, 2.5, 4); ctx.fillRect(cx+3.5, cy-10, 2.5, 4);
  } else if(variant === 'calico'){
    ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(cx-8, cy-6, 6.5, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.arc(cx+8, cy-6, 6, 0, Math.PI*2); ctx.fill();
  } else if(variant === 'tuxedo'){
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(cx, cy+5, 9, 6.5, 0, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx, cy-4); ctx.lineTo(cx-6, cy+4); ctx.lineTo(cx+6, cy+4); ctx.closePath(); ctx.fill();
  } else if(variant === 'shiba'){
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.ellipse(cx, cy+4.5, 11, 7, 0, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx-5.5, cy-4.5, 1.8, 0, Math.PI*2); ctx.arc(cx+5.5, cy-4.5, 1.8, 0, Math.PI*2); ctx.fill();
  } else if(variant === 'bear'){
    ctx.fillStyle = '#fff1f2'; ctx.beginPath(); ctx.ellipse(cx, cy+3.5, 6.5, 4.8, 0, 0, Math.PI*2); ctx.fill();
    // Little strawberry stem on top
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(cx, cy-12, 3, 0, Math.PI*2); ctx.fill();
  }

  // Cheeks
  ctx.fillStyle = cheeks || '#fda4af';
  ctx.beginPath(); ctx.arc(cx-7.5, cy+3, 2.3, 0, Math.PI*2); ctx.arc(cx+7.5, cy+3, 2.3, 0, Math.PI*2); ctx.fill();

  // Eyes
  ctx.strokeStyle = '#1e1b18'; ctx.fillStyle = '#1e1b18'; ctx.lineWidth = 2;
  if(sleeping){
    ctx.beginPath(); ctx.moveTo(cx-8, cy); ctx.quadraticCurveTo(cx-5, cy+3, cx-2, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx+2, cy); ctx.quadraticCurveTo(cx+5, cy+3, cx+8, cy); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(cx-5.5, cy-1, 2.3, 0, Math.PI*2); ctx.arc(cx+5.5, cy-1, 2.3, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx-6.2, cy-1.8, 0.9, 0, Math.PI*2); ctx.arc(cx+4.8, cy-1.8, 0.9, 0, Math.PI*2); ctx.fill();
  }
  ctx.fillStyle = variant === 'shiba' ? '#29150b' : '#fb7185';
  ctx.beginPath(); ctx.arc(cx, cy+2, 1.6, 0, Math.PI*2); ctx.fill();
}

function curBuildPetTheme(spec){
  const arrow = curMkCv((ctx)=>{
    curDrawPetFace(ctx, { ...spec, cx: 41, cy: 38, sleeping: false });
    curDrawBaseArrow(ctx, spec.arrowFill, spec.outline);
    ctx.fillStyle = spec.pawFill; ctx.strokeStyle = spec.outline; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(27, 34, 4.5, 3.5, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(31, 44, 4.5, 3.5, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
  });
  const hand = curMkCv((ctx)=>{
    curDrawPetFace(ctx, { ...spec, cx: 36, cy: 40, sleeping: false });
    ctx.fillStyle = spec.pawFill; ctx.strokeStyle = spec.outline; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(14, 5, 11, 28, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.arc(19.5, 11, 2.8, 0, Math.PI*2); ctx.fill();
  });
  const ibeam = curMkCv((ctx)=>{
    curDrawPetFace(ctx, { ...spec, cx: 43, cy: 33, sleeping: false });
    curDrawBaseIBeam(ctx, spec.arrowFill, spec.outline);
  });
  const busy1 = curMkCv((ctx)=>{
    ctx.fillStyle = spec.outline; ctx.beginPath(); ctx.ellipse(32, 42, 22, 14, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = spec.bodyFill; ctx.beginPath(); ctx.ellipse(32, 42, 19, 11, 0, 0, Math.PI*2); ctx.fill();
    curDrawPetFace(ctx, { ...spec, cx: 26, cy: 34, sleeping: true });
    ctx.fillStyle = spec.accent; ctx.strokeStyle = spec.outline; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(15, 37, 5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
  });
  const busy2 = curMkCv((ctx)=>{
    ctx.fillStyle = spec.outline; ctx.beginPath(); ctx.ellipse(32, 42, 22, 14, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = spec.bodyFill; ctx.beginPath(); ctx.ellipse(32, 42, 19, 11, 0, 0, Math.PI*2); ctx.fill();
    curDrawPetFace(ctx, { ...spec, cx: 26, cy: 34, sleeping: spec.variant !== 'tuxedo' });
    ctx.fillStyle = spec.accent; ctx.strokeStyle = spec.outline; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(13, 35, 9.5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(10, 32, 2.5, 0, Math.PI*2); ctx.fill();
  });
  const app1 = curMkCv((ctx)=>{
    curDrawPetFace(ctx, { ...spec, cx: 43, cy: 40, sleeping: false });
    curDrawBaseArrow(ctx, spec.arrowFill, spec.outline);
    curDrawSpinner(ctx, 46, 16, 9, 0, spec.accentStroke || '#f97316');
  });
  const app2 = curMkCv((ctx)=>{
    curDrawPetFace(ctx, { ...spec, cx: 43, cy: 40, sleeping: false });
    curDrawBaseArrow(ctx, spec.arrowFill, spec.outline);
    curDrawSpinner(ctx, 46, 16, 9, Math.PI, spec.accentStroke || '#f97316');
  });
  const unavail = curMkCv((ctx)=>{
    curDrawPetFace(ctx, { ...spec, cx: 32, cy: 34, sleeping: true });
    curDrawCrossBadge(ctx, 46, 18, 11);
  });
  return {
    Arrow: { frames: [arrow], hotX: 2, hotY: 2, bgTol: 0, delayMs: 260, activeFrame: 0 },
    Hand: { frames: [hand], hotX: 9, hotY: 3, bgTol: 0, delayMs: 260, activeFrame: 0 },
    IBeam: { frames: [ibeam], hotX: 16, hotY: 16, bgTol: 0, delayMs: 260, activeFrame: 0 },
    Wait: { frames: [busy1, busy2], hotX: 16, hotY: 16, bgTol: 0, delayMs: 340, activeFrame: 0 },
    AppStarting: { frames: [app1, app2], hotX: 2, hotY: 2, bgTol: 0, delayMs: 260, activeFrame: 0 },
    Unavailable: { frames: [unavail], hotX: 16, hotY: 16, bgTol: 0, delayMs: 260, activeFrame: 0 },
  };
}

function curDrawPixelDino(ctx, ox, oy, step){
  const px = (x, y, w, h, c)=>{ ctx.fillStyle = c; ctx.fillRect(ox + x*3, oy + y*3, w*3, h*3); };
  const g = '#22c55e', dk = '#14532d', lt = '#bbf7d0';
  px(3,0,6,5,g); px(2,1,1,3,dk); px(9,1,1,3,dk); px(4,1,1,1,'#ffffff'); px(5,1,1,1,'#0f172a');
  px(2,5,6,5,g); px(1,6,1,3,dk); px(0,7,2,2,g); px(4,6,3,3,lt);
  if(step === 0){ px(2,10,2,3,dk); px(6,10,2,2,g); }
  else { px(2,10,2,2,g); px(6,10,2,3,dk); }
}

function curBuildDinoTheme(){
  const arrow = curMkCv((ctx)=>{ curDrawPixelDino(ctx, 26, 20, 0); curDrawBaseArrow(ctx, '#ecfdf5', '#14532d'); });
  const hand = curMkCv((ctx)=>{
    curDrawPixelDino(ctx, 22, 22, 1);
    ctx.fillStyle = '#4ade80'; ctx.strokeStyle = '#14532d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(14, 5, 10, 26, 4); ctx.fill(); ctx.stroke();
  });
  const ibeam = curMkCv((ctx)=>{ curDrawPixelDino(ctx, 30, 18, 0); curDrawBaseIBeam(ctx, '#ecfdf5', '#14532d'); });
  const w1 = curMkCv((ctx)=>{ curDrawPixelDino(ctx, 16, 14, 0); });
  const w2 = curMkCv((ctx)=>{ curDrawPixelDino(ctx, 16, 11, 1); });
  const a1 = curMkCv((ctx)=>{ curDrawPixelDino(ctx, 28, 22, 0); curDrawBaseArrow(ctx, '#ecfdf5', '#14532d'); curDrawSpinner(ctx, 46, 15, 8, 0, '#16a34a'); });
  const a2 = curMkCv((ctx)=>{ curDrawPixelDino(ctx, 28, 22, 1); curDrawBaseArrow(ctx, '#ecfdf5', '#14532d'); curDrawSpinner(ctx, 46, 15, 8, Math.PI, '#16a34a'); });
  const un = curMkCv((ctx)=>{ curDrawPixelDino(ctx, 14, 18, 0); curDrawCrossBadge(ctx, 46, 18, 11); });
  return {
    Arrow: { frames: [arrow], hotX: 2, hotY: 2, bgTol: 0, delayMs: 220, activeFrame: 0 },
    Hand: { frames: [hand], hotX: 9, hotY: 3, bgTol: 0, delayMs: 220, activeFrame: 0 },
    IBeam: { frames: [ibeam], hotX: 16, hotY: 16, bgTol: 0, delayMs: 220, activeFrame: 0 },
    Wait: { frames: [w1, w2], hotX: 16, hotY: 16, bgTol: 0, delayMs: 220, activeFrame: 0 },
    AppStarting: { frames: [a1, a2], hotX: 2, hotY: 2, bgTol: 0, delayMs: 240, activeFrame: 0 },
    Unavailable: { frames: [un], hotX: 16, hotY: 16, bgTol: 0, delayMs: 220, activeFrame: 0 },
  };
}

function curDrawGhost(ctx, cx, cy, sweat){
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy-4, 15, Math.PI, 0);
  ctx.lineTo(cx+15, cy+14); ctx.lineTo(cx+9, cy+10); ctx.lineTo(cx+3, cy+15);
  ctx.lineTo(cx-3, cy+10); ctx.lineTo(cx-9, cy+15); ctx.lineTo(cx-15, cy+11);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(cx-5, cy-4, 2.4, 0, Math.PI*2); ctx.arc(cx+5, cy-4, 2.4, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#fda4af';
  ctx.beginPath(); ctx.arc(cx-9, cy+1, 2.2, 0, Math.PI*2); ctx.arc(cx+9, cy+1, 2.2, 0, Math.PI*2); ctx.fill();
  if(sweat){
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cx+12, cy-11, 3.5, 0, Math.PI*2); ctx.fill();
  }
}

function curBuildGhostTheme(){
  const arrow = curMkCv((ctx)=>{ curDrawGhost(ctx, 41, 38, false); curDrawBaseArrow(ctx, '#ffffff', '#334155'); });
  const hand = curMkCv((ctx)=>{
    curDrawGhost(ctx, 37, 38, false);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(14, 5, 11, 26, 6); ctx.fill(); ctx.stroke();
  });
  const ibeam = curMkCv((ctx)=>{ curDrawGhost(ctx, 43, 34, false); curDrawBaseIBeam(ctx, '#ffffff', '#334155'); });
  const w1 = curMkCv((ctx)=>{ curDrawGhost(ctx, 32, 34, false); });
  const w2 = curMkCv((ctx)=>{ curDrawGhost(ctx, 32, 30, true); });
  const a1 = curMkCv((ctx)=>{ curDrawGhost(ctx, 42, 40, false); curDrawBaseArrow(ctx, '#ffffff', '#334155'); curDrawSpinner(ctx, 46, 15, 8, 0, '#6366f1'); });
  const a2 = curMkCv((ctx)=>{ curDrawGhost(ctx, 42, 38, true); curDrawBaseArrow(ctx, '#ffffff', '#334155'); curDrawSpinner(ctx, 46, 15, 8, Math.PI, '#6366f1'); });
  const un = curMkCv((ctx)=>{ curDrawGhost(ctx, 30, 36, true); curDrawCrossBadge(ctx, 46, 18, 11); });
  return {
    Arrow: { frames: [arrow], hotX: 2, hotY: 2, bgTol: 0, delayMs: 280, activeFrame: 0 },
    Hand: { frames: [hand], hotX: 9, hotY: 3, bgTol: 0, delayMs: 280, activeFrame: 0 },
    IBeam: { frames: [ibeam], hotX: 16, hotY: 16, bgTol: 0, delayMs: 280, activeFrame: 0 },
    Wait: { frames: [w1, w2], hotX: 16, hotY: 16, bgTol: 0, delayMs: 320, activeFrame: 0 },
    AppStarting: { frames: [a1, a2], hotX: 2, hotY: 2, bgTol: 0, delayMs: 280, activeFrame: 0 },
    Unavailable: { frames: [un], hotX: 16, hotY: 16, bgTol: 0, delayMs: 280, activeFrame: 0 },
  };
}

function curBuildCyberTheme(){
  const drawHoloArrow = (ctx)=>{
    ctx.lineJoin = 'miter';
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(4,4); ctx.lineTo(4,48); ctx.lineTo(17,36); ctx.lineTo(27,54);
    ctx.lineTo(34,50); ctx.lineTo(24,33); ctx.lineTo(40,31); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a855f7'; ctx.beginPath(); ctx.moveTo(10,14); ctx.lineTo(10,33); ctx.lineTo(22,27); ctx.closePath(); ctx.fill();
  };
  const arrow = curMkCv(drawHoloArrow);
  const hand = curMkCv((ctx)=>{
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(15, 4, 12, 34, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a855f7'; ctx.beginPath(); ctx.roundRect(10, 26, 36, 26, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#22d3ee'; ctx.fillRect(19, 9, 4, 10);
  });
  const ibeam = curMkCv((ctx)=>{ curDrawBaseIBeam(ctx, '#0f172a', '#22d3ee'); });
  const radar = (phase)=>curMkCv((ctx)=>{
    ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(32, 32, 22, 0, Math.PI*2); ctx.stroke();
    ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(32, 32, 14, phase, phase + Math.PI*1.2); ctx.stroke();
    ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(32, 32, 5, 0, Math.PI*2); ctx.fill();
  });
  const a1 = curMkCv((ctx)=>{ drawHoloArrow(ctx); curDrawSpinner(ctx, 46, 16, 9, 0, '#a855f7'); });
  const a2 = curMkCv((ctx)=>{ drawHoloArrow(ctx); curDrawSpinner(ctx, 46, 16, 9, Math.PI, '#22d3ee'); });
  const un = curMkCv((ctx)=>{
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(32, 32, 22, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18,18); ctx.lineTo(46,46); ctx.moveTo(46,18); ctx.lineTo(18,46); ctx.stroke();
  });
  return {
    Arrow: { frames: [arrow], hotX: 2, hotY: 2, bgTol: 0, delayMs: 200, activeFrame: 0 },
    Hand: { frames: [hand], hotX: 10, hotY: 2, bgTol: 0, delayMs: 200, activeFrame: 0 },
    IBeam: { frames: [ibeam], hotX: 16, hotY: 16, bgTol: 0, delayMs: 200, activeFrame: 0 },
    Wait: { frames: [radar(0), radar(Math.PI)], hotX: 16, hotY: 16, bgTol: 0, delayMs: 220, activeFrame: 0 },
    AppStarting: { frames: [a1, a2], hotX: 2, hotY: 2, bgTol: 0, delayMs: 220, activeFrame: 0 },
    Unavailable: { frames: [un], hotX: 16, hotY: 16, bgTol: 0, delayMs: 200, activeFrame: 0 },
  };
}

function curBuildThemePackById(themeId){
  if(themeId === 'PixelDino') return curBuildDinoTheme();
  if(themeId === 'WorkerGhost') return curBuildGhostTheme();
  if(themeId === 'CyberNeon') return curBuildCyberTheme();
  if(themeId === 'CalicoCat'){
    return curBuildPetTheme({ variant: 'calico', fur: '#fffbeb', bodyFill: '#fff7ed', earIn: '#f97316', outline: '#292524', arrowFill: '#ffffff', pawFill: '#fff7ed', accent: '#facc15', accentStroke: '#ef4444' });
  }
  if(themeId === 'TuxedoCat'){
    return curBuildPetTheme({ variant: 'tuxedo', fur: '#1f2937', bodyFill: '#111827', earIn: '#fda4af', outline: '#09090b', arrowFill: '#ffffff', pawFill: '#ffffff', accent: '#f472b6', accentStroke: '#ec4899' });
  }
  if(themeId === 'ShibaInu' || themeId === 'NanoCorgiDog'){
    return curBuildPetTheme({ variant: 'shiba', fur: '#f59e0b', bodyFill: '#ea580c', earIn: '#fef3c7', outline: '#451a03', arrowFill: '#fffbeb', pawFill: '#fef3c7', accent: '#fb7185', accentStroke: '#f59e0b' });
  }
  if(themeId === 'StrawberryBear'){
    return curBuildPetTheme({ variant: 'bear', fur: '#fbcfe8', bodyFill: '#f472b6', earIn: '#f43f5e', outline: '#831843', arrowFill: '#fff1f2', pawFill: '#fff1f2', accent: '#fb7185', accentStroke: '#ec4899' });
  }
  if(themeId === 'NanoRagdollCat'){
    return curBuildPetTheme({ variant: 'calico', fur: '#f8fafc', bodyFill: '#f1f5f9', earIn: '#cbd5e1', outline: '#475569', arrowFill: '#ffffff', pawFill: '#ffffff', accent: '#7dd3fc', accentStroke: '#0284c7' });
  }
  return curBuildPetTheme({ variant: 'orange', fur: '#fbbf24', bodyFill: '#f59e0b', earIn: '#f59e0b', outline: '#3b2416', arrowFill: '#ffffff', pawFill: '#fef3c7', accent: 'rgba(125,211,252,0.85)', accentStroke: '#0284c7' });
}

const curImagePackCache = {};
function curLoadImageToCanvas(url){
  return new Promise((resolve, reject)=>{
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = ()=>{
      const cv = document.createElement('canvas');
      cv.width = im.naturalWidth || 96;
      cv.height = im.naturalHeight || 96;
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      resolve(cv);
    };
    im.onerror = ()=>reject(new Error('load failed: ' + url));
    im.src = url;
  });
}

async function curEnsureThemePack(themeId){
  const meta = CURSOR_THEME_CATALOG.find(t=>t.id === themeId);
  if(!meta || !meta.imageTheme || !meta.sprites) return curBuildThemePackById(themeId);
  if(curImagePackCache[themeId]) return curImagePackCache[themeId];
  try {
    const out = {};
    const entries = Object.entries(meta.sprites);
    for(const [role, spec] of entries){
      const frames = await Promise.all(spec.urls.map(curLoadImageToCanvas));
      out[role] = { frames, hotX: spec.hotX, hotY: spec.hotY, bgTol: 0, delayMs: spec.delayMs, activeFrame: 0 };
    }
    curImagePackCache[themeId] = out;
    return out;
  } catch {
    return curBuildThemePackById(themeId);
  }
}
`
  );
}
