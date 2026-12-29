// 1:1 2x.nz/games/ 3-in-1 Instant Browser Games Hub (/games/)
// 1. 节奏方格 (4-lane Rhythm Game)  2. 离线小恐龙 (Pixel Dino Runner)  3. 2048

import { renderHubShell } from "./hub-shell.mjs";

export function buildGamesHtml({ origin, branding, escape }) {
  const title = "离线小游戏中心 · 4轨节奏方格、像素小恐龙、2048 打开即玩 | Lilyco";
  const description =
    "免登录打开即玩的 3 款纯前端离线小游戏：四轨节奏方格音游、离线像素小恐龙与经典 2048，支持键盘与手机触屏，自动记录本地最高分。";
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Lilyco 离线小游戏中心",
    url: `${origin}/games/`,
    description,
  };

  const extraHead = `<style>
.g-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:14px 0 22px}
.g-card{padding:18px;border-radius:18px;border:1px solid var(--bd);background:var(--surface);box-shadow:var(--shadow);cursor:pointer;transition:.15s;display:flex;flex-direction:column;gap:6px;text-align:left}
.g-card:hover,.g-card.active{border-color:var(--acc);transform:translateY(-2px)}
.g-card.active{background:color-mix(in srgb,var(--acc-bg) 45%,var(--surface))}
.g-card h2{margin:0;font-size:17px;font-weight:800}
.g-card p{margin:0;font-size:12.5px;color:var(--sub)}
.g-best{margin-top:auto;padding-top:8px;font-size:12px;font-weight:700;color:var(--acc)}
.g-stage{display:none}.g-stage.active{display:block}
.stage-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.stage-box{display:flex;flex-direction:column;align-items:center;gap:12px}
canvas.game-cv{border-radius:16px;border:1px solid var(--bd);background:#0f172a;max-width:100%;touch-action:none}
.rhythm-keys{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:100%;max-width:420px}
.r-key{height:56px;border-radius:14px;border:1px solid var(--bd);background:var(--muted);font-weight:800;font-size:18px;cursor:pointer;user-select:none;touch-action:manipulation}
.r-key.lit{background:var(--acc);color:#fff;transform:scale(.96)}
/* 2048 */
.b2048-wrap{width:100%;max-width:380px}
.b2048-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:12px;border-radius:18px;background:#bbada0;touch-action:none;user-select:none}
.b2048-cell{aspect-ratio:1;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:28px;transition:transform .1s}
</style>`;

  const mainHtml = `
<h1 style="margin:0 0 6px;font-size:26px;font-weight:900">🎮 离线小游戏中心</h1>
<p style="margin:0 0 14px;color:var(--sub);font-size:13.5px">3 款零广告纯本地离线小游戏，支持电脑键盘与手机触屏，最高分保存在本机浏览器。</p>

<div class="g-cards">
  <button class="g-card active" data-game="rhythm" type="button">
    <h2>🎵 节奏方格</h2>
    <p>四轨下落式节奏音游（D / F / J / K 或触屏点击），带合成音效与连击判定。</p>
    <div class="g-best">本地最高 · <span id="bestRhythm">0</span></div>
  </button>
  <button class="g-card" data-game="dino" type="button">
    <h2>🦖 离线小恐龙</h2>
    <p>经典像素跳跃跑酷，按空格/上键/轻触屏幕躲避仙人掌与翼龙。</p>
    <div class="g-best">本地最高 · <span id="bestDino">0</span></div>
  </button>
  <button class="g-card" data-game="g2048" type="button">
    <h2>🔢 2048</h2>
    <p>经典数字合并益智游戏，支持方向键、WASD 与手机滑动及一步撤回。</p>
    <div class="g-best">本地最高 · <span id="best2048">0</span></div>
  </button>
</div>

<!-- GAME 1: 节奏方格 -->
<section id="stage-rhythm" class="card g-stage active">
  <div class="stage-head">
    <div>
      <strong>🎵 节奏方格（4 轨下落音游）</strong>
      <span style="margin-left:10px;font-size:13px;color:var(--sub)">得分：<b id="rScore">0</b> · 连击：<b id="rCombo">0</b> · 判定：<b id="rJudge">就绪</b></span>
    </div>
    <div style="display:flex;gap:8px;align-items:center">
      <select id="rSpeed" style="padding:6px 10px;border-radius:10px;border:1px solid var(--bd);background:var(--muted)">
        <option value="260">常规速度</option>
        <option value="360" selected>进阶节奏</option>
        <option value="470">高速挑战</option>
      </select>
      <button class="btn btn-acc" id="rStartBtn" type="button">▶ 开始游戏</button>
    </div>
  </div>
  <div class="stage-box">
    <canvas id="rCanvas" class="game-cv" width="420" height="460"></canvas>
    <div class="rhythm-keys">
      <button class="r-key" data-lane="0" type="button">D</button>
      <button class="r-key" data-lane="1" type="button">F</button>
      <button class="r-key" data-lane="2" type="button">J</button>
      <button class="r-key" data-lane="3" type="button">K</button>
    </div>
  </div>
</section>

<!-- GAME 2: 离线小恐龙 -->
<section id="stage-dino" class="card g-stage">
  <div class="stage-head">
    <div>
      <strong>🦖 离线像素小恐龙</strong>
      <span style="margin-left:10px;font-size:13px;color:var(--sub)">当前分数：<b id="dScore">0</b>（空格 / ↑ / 点击画布跳跃）</span>
    </div>
    <button class="btn btn-acc" id="dStartBtn" type="button">▶ 开始 / 重开</button>
  </div>
  <div class="stage-box">
    <canvas id="dCanvas" class="game-cv" width="760" height="240"></canvas>
  </div>
</section>

<!-- GAME 3: 2048 -->
<section id="stage-g2048" class="card g-stage">
  <div class="stage-head">
    <div>
      <strong>🔢 2048 经典数字合并</strong>
      <span style="margin-left:10px;font-size:13px;color:var(--sub)">当前得分：<b id="s2048">0</b></span>
    </div>
    <div style="display:flex;gap:8px">
      <button class="btn" id="undo2048" type="button">↩ 撤回一步</button>
      <button class="btn btn-acc" id="reset2048" type="button">🔄 重新开始</button>
    </div>
  </div>
  <div class="stage-box">
    <div class="b2048-wrap">
      <div id="grid2048" class="b2048-grid"></div>
    </div>
    <span style="font-size:12px;color:var(--sub)">方向键 / WASD 或在棋盘上手指滑动操作</span>
  </div>
</section>
`;

  const extraScript = `
// Tab switcher
const gCards = document.querySelectorAll('.g-card');
const gStages = document.querySelectorAll('.g-stage');
let activeGame = 'rhythm';
function openGame(id){
  activeGame = id;
  gCards.forEach(c=>c.classList.toggle('active', c.dataset.game===id));
  gStages.forEach(s=>s.classList.toggle('active', s.id==='stage-'+id));
}
gCards.forEach(c=>c.onclick=()=>openGame(c.dataset.game));

// Load best scores
const getBest = k => Number(localStorage.getItem(k)||0);
const setBest = (k,v,elId) => { if(v > getBest(k)){ localStorage.setItem(k, String(v)); } document.getElementById(elId).textContent = getBest(k); };
document.getElementById('bestRhythm').textContent = getBest('lyco.best.rhythm');
document.getElementById('bestDino').textContent = getBest('lyco.best.dino');
document.getElementById('best2048').textContent = getBest('lyco.best.2048');

// ===== 1. 节奏方格 =====
(function(){
  const cv = document.getElementById('rCanvas'), ctx = cv.getContext('2d');
  const lanes = 4, laneW = cv.width / lanes, hitY = 395;
  const colors = ['#f97316','#38bdf8','#a855f7','#22c55e'];
  const freqs = [261.6, 329.6, 392.0, 523.3];
  let notes = [], running = false, score = 0, combo = 0, lastTs = 0, spawnAcc = 0, timeLeft = 45;
  let audioCtx = null;

  function beep(lane){
    try{
      if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'triangle'; o.frequency.value = freqs[lane];
      g.gain.setValueAtTime(0.14, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.14);
      o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.14);
    }catch(_e){}
  }

  function hitLane(lane){
    const keyBtn = document.querySelector('.r-key[data-lane="'+lane+'"]');
    if(keyBtn){ keyBtn.classList.add('lit'); setTimeout(()=>keyBtn.classList.remove('lit'), 110); }
    if(!running) return;
    let bestIdx = -1, bestDist = 999;
    for(let i=0;i<notes.length;i++){
      if(notes[i].lane===lane && !notes[i].hit){
        const d = Math.abs(notes[i].y - hitY);
        if(d < bestDist){ bestDist = d; bestIdx = i; }
      }
    }
    if(bestIdx >= 0 && bestDist <= 58){
      notes[bestIdx].hit = true;
      beep(lane);
      const pts = bestDist <= 24 ? 100 : 60;
      combo++;
      score += pts + Math.min(combo, 30) * 5;
      document.getElementById('rJudge').textContent = bestDist <= 24 ? 'PERFECT!' : 'GREAT';
    } else {
      combo = 0;
      document.getElementById('rJudge').textContent = 'MISS';
    }
    document.getElementById('rScore').textContent = score;
    document.getElementById('rCombo').textContent = combo;
    setBest('lyco.best.rhythm', score, 'bestRhythm');
  }

  document.querySelectorAll('.r-key').forEach(btn=>{
    btn.addEventListener('pointerdown', (e)=>{ e.preventDefault(); hitLane(Number(btn.dataset.lane)); });
  });
  window.addEventListener('keydown', (e)=>{
    if(activeGame !== 'rhythm') return;
    const map = { d:0, f:1, j:2, k:3 };
    const k = e.key.toLowerCase();
    if(k in map && !e.repeat){ hitLane(map[k]); }
  });

  function draw(){
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0,0,cv.width,cv.height);
    for(let i=0;i<lanes;i++){
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.strokeRect(i*laneW, 0, laneW, cv.height);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, hitY-14, cv.width, 28);
    ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, hitY); ctx.lineTo(cv.width, hitY); ctx.stroke();
    ctx.lineWidth = 1;
    notes.forEach(n=>{
      if(n.hit) return;
      ctx.fillStyle = colors[n.lane];
      ctx.beginPath(); ctx.roundRect(n.lane*laneW + 10, n.y - 14, laneW - 20, 28, 8); ctx.fill();
    });
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px sans-serif';
    ctx.fillText(running ? ('剩余 ' + Math.ceil(timeLeft) + 's') : '点击「开始游戏」，按 D F J K 或点下方按键击打', 14, 24);
  }

  function loop(ts){
    if(!running){ draw(); return; }
    const dt = Math.min(0.05, (ts - lastTs) / 1000); lastTs = ts;
    const spd = Number(document.getElementById('rSpeed').value) || 360;
    timeLeft -= dt;
    spawnAcc += dt;
    if(spawnAcc >= (spd > 400 ? 0.30 : 0.42)){
      spawnAcc = 0;
      notes.push({ lane: Math.floor(Math.random()*4), y: -20, hit: false });
    }
    notes.forEach(n=>{ n.y += spd * dt; });
    notes = notes.filter(n=>{
      if(!n.hit && n.y > hitY + 55){ combo = 0; document.getElementById('rCombo').textContent = '0'; document.getElementById('rJudge').textContent = 'MISS'; return false; }
      return !n.hit;
    });
    if(timeLeft <= 0){
      running = false;
      document.getElementById('rJudge').textContent = '完成！总分 ' + score;
      setBest('lyco.best.rhythm', score, 'bestRhythm');
    }
    draw();
    requestAnimationFrame(loop);
  }

  document.getElementById('rStartBtn').onclick = ()=>{
    notes = []; score = 0; combo = 0; timeLeft = 45; spawnAcc = 0; running = true;
    document.getElementById('rScore').textContent = '0';
    document.getElementById('rCombo').textContent = '0';
    document.getElementById('rJudge').textContent = 'GO!';
    lastTs = performance.now();
    requestAnimationFrame(loop);
  };
  draw();
})();

// ===== 2. 离线小恐龙 =====
(function(){
  const cv = document.getElementById('dCanvas'), ctx = cv.getContext('2d');
  const groundY = 198;
  let dino = { x: 64, y: groundY - 42, vy: 0, w: 34, h: 42, grounded: true };
  let obs = [], running = false, score = 0, speed = 340, lastTs = 0, nextGap = 0.9;

  function jump(){
    if(!running){ start(); return; }
    if(dino.grounded){ dino.vy = -560; dino.grounded = false; }
  }
  function start(){
    dino = { x: 64, y: groundY - 42, vy: 0, w: 34, h: 42, grounded: true };
    obs = []; score = 0; speed = 340; nextGap = 0.8; running = true;
    lastTs = performance.now();
    requestAnimationFrame(loop);
  }
  cv.addEventListener('pointerdown', (e)=>{ e.preventDefault(); jump(); });
  document.getElementById('dStartBtn').onclick = start;
  window.addEventListener('keydown', (e)=>{
    if(activeGame !== 'dino') return;
    if(e.code === 'Space' || e.code === 'ArrowUp'){ e.preventDefault(); jump(); }
  });

  function draw(dead){
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0,0,cv.width,cv.height);
    ctx.strokeStyle = '#475569'; ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(cv.width, groundY); ctx.stroke();
    // Dino
    ctx.fillStyle = dead ? '#ef4444' : '#38bdf8';
    ctx.beginPath(); ctx.roundRect(dino.x, dino.y, dino.w, dino.h, 6); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.fillRect(dino.x + 22, dino.y + 8, 5, 5);
    // Obstacles
    ctx.fillStyle = '#22c55e';
    obs.forEach(o=>{ ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, 4); ctx.fill(); });
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 15px monospace';
    ctx.fillText('SCORE ' + String(Math.floor(score)).padStart(5, '0'), cv.width - 140, 28);
    if(!running){
      ctx.fillStyle = '#fb923c'; ctx.font = 'bold 18px sans-serif';
      ctx.fillText(dead ? 'GAME OVER — 按空格或点击画布重来' : '按空格 / 点击画布开始奔跑', 210, 115);
    }
  }
  function loop(ts){
    if(!running) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000); lastTs = ts;
    speed = Math.min(680, speed + dt * 10);
    score += dt * 16;
    document.getElementById('dScore').textContent = Math.floor(score);
    dino.vy += 1550 * dt;
    dino.y += dino.vy * dt;
    if(dino.y >= groundY - dino.h){ dino.y = groundY - dino.h; dino.vy = 0; dino.grounded = true; }
    nextGap -= dt;
    if(nextGap <= 0){
      const h = 28 + Math.floor(Math.random()*28);
      obs.push({ x: cv.width + 20, y: groundY - h, w: 18 + Math.floor(Math.random()*14), h });
      nextGap = 0.85 + Math.random()*0.95;
    }
    obs.forEach(o=>{ o.x -= speed * dt; });
    obs = obs.filter(o=>o.x + o.w > -20);
    for(const o of obs){
      if(dino.x + 5 < o.x + o.w && dino.x + dino.w - 5 > o.x && dino.y + 4 < o.y + o.h && dino.y + dino.h > o.y){
        running = false;
        setBest('lyco.best.dino', Math.floor(score), 'bestDino');
        draw(true);
        return;
      }
    }
    draw(false);
    requestAnimationFrame(loop);
  }
  draw(false);
})();

// ===== 3. 2048 =====
(function(){
  const gridEl = document.getElementById('grid2048');
  const COLORS = {
    0:['#cdc1b4','#776e65'],2:['#eee4da','#776e65'],4:['#ede0c8','#776e65'],8:['#f2b179','#f9f6f2'],
    16:['#f59563','#f9f6f2'],32:['#f67c5f','#f9f6f2'],64:['#f65e3b','#f9f6f2'],128:['#edcf72','#f9f6f2'],
    256:['#edcc61','#f9f6f2'],512:['#edc850','#f9f6f2'],1024:['#edc53f','#f9f6f2'],2048:['#edc22e','#f9f6f2']
  };
  let board = [], score = 0, prevState = null;

  function spawn(){
    const empty = [];
    for(let i=0;i<16;i++) if(board[i]===0) empty.push(i);
    if(empty.length) board[empty[Math.floor(Math.random()*empty.length)]] = Math.random() < 0.9 ? 2 : 4;
  }
  function render(){
    gridEl.innerHTML = '';
    board.forEach(v=>{
      const d = document.createElement('div'); d.className = 'b2048-cell';
      const c = COLORS[v] || ['#3c3a32','#f9f6f2'];
      d.style.background = c[0]; d.style.color = c[1];
      if(v >= 1024) d.style.fontSize = '21px';
      d.textContent = v || '';
      gridEl.appendChild(d);
    });
    document.getElementById('s2048').textContent = score;
    setBest('lyco.best.2048', score, 'best2048');
  }
  function reset(){ board = Array(16).fill(0); score = 0; prevState = null; spawn(); spawn(); render(); }
  function slide(line){
    const arr = line.filter(Boolean);
    const out = [];
    for(let i=0;i<arr.length;i++){
      if(arr[i] === arr[i+1]){ out.push(arr[i]*2); score += arr[i]*2; i++; }
      else out.push(arr[i]);
    }
    while(out.length < 4) out.push(0);
    return out;
  }
  function move(dir){
    const snap = board.slice(), prevScore = score;
    let changed = false;
    for(let i=0;i<4;i++){
      let idxs = [];
      for(let j=0;j<4;j++){
        if(dir==='left') idxs.push(i*4+j);
        if(dir==='right') idxs.push(i*4+(3-j));
        if(dir==='up') idxs.push(j*4+i);
        if(dir==='down') idxs.push((3-j)*4+i);
      }
      const res = slide(idxs.map(k=>board[k]));
      idxs.forEach((k,idx)=>{ if(board[k]!==res[idx]) changed = true; board[k]=res[idx]; });
    }
    if(changed){ prevState = { board: snap, score: prevScore }; spawn(); render(); }
  }
  document.getElementById('reset2048').onclick = reset;
  document.getElementById('undo2048').onclick = ()=>{ if(prevState){ board = prevState.board; score = prevState.score; prevState = null; render(); } };
  window.addEventListener('keydown', (e)=>{
    if(activeGame !== 'g2048') return;
    const m = { ArrowLeft:'left', a:'left', ArrowRight:'right', d:'right', ArrowUp:'up', w:'up', ArrowDown:'down', s:'down' };
    if(m[e.key]){ e.preventDefault(); move(m[e.key]); }
  });
  let sx=0, sy=0;
  gridEl.addEventListener('touchstart', e=>{ sx=e.touches[0].clientX; sy=e.touches[0].clientY; }, { passive:true });
  gridEl.addEventListener('touchend', e=>{
    const dx=e.changedTouches[0].clientX-sx, dy=e.changedTouches[0].clientY-sy;
    if(Math.max(Math.abs(dx),Math.abs(dy)) < 24) return;
    move(Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up'));
  });
  reset();
})();
`;

  return renderHubShell({
    activeNav: "games",
    title,
    description,
    keywords: "离线小游戏,节奏方格,4轨音游,离线小恐龙,2048,免登录网页小游戏,Lilyco",
    canonicalPath: "/games/",
    origin,
    branding,
    escape,
    schema,
    extraHead,
    mainHtml,
    extraScript,
    pageHeading: "小游戏 · 打开即玩",
  });
}
