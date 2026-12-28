'use strict';
/* Экран гостей: табло-бочонки 1-40, мешочек, песня */
const isPreview = new URLSearchParams(location.search).has('preview');
if (isPreview) document.body.classList.add('preview-flag');

let songs = [];
let state = null;
const video = document.getElementById('video');

/* ---------- фоновые эффекты: дым + искры ---------- */
const smoke = document.getElementById('smoke'), sctx = smoke.getContext('2d');
const cv = document.getElementById('bgfx'), ctx = cv.getContext('2d');
let parts = [], blobs = [];
function resize() {
  cv.width = innerWidth; cv.height = innerHeight;
  smoke.width = Math.max(1, innerWidth >> 2); smoke.height = Math.max(1, innerHeight >> 2);
}
addEventListener('resize', resize); resize();
for (let i = 0; i < 24; i++) blobs.push({
  x: Math.random(), y: Math.random(), r: .16 + Math.random() * .24,
  vx: (Math.random() - .5) * .0007, vy: -.0004 - Math.random() * .0009,
  a: Math.random() * 6, hue: Math.random() < .75 ? '247,180,60' : '230,70,40', o: .04 + Math.random() * .08
});
for (let i = 0; i < 80; i++) parts.push(mkPart());
function mkPart() {
  return { x: Math.random() * cv.width, y: Math.random() * cv.height,
    r: 1 + Math.random() * 3, vy: .22 + Math.random() * .8,
    vx: (Math.random() - .5) * .45, a: Math.random() * Math.PI,
    hue: Math.random() < .65 ? '255,210,90' : '245,90,50', o: .25 + Math.random() * .65 };
}
(function loop() {
  sctx.clearRect(0, 0, smoke.width, smoke.height);
  for (const b of blobs) {
    b.x += b.vx; b.y += b.vy; b.a += .002;
    if (b.y < -.3) { b.y = 1.3; b.x = Math.random(); }
    const px = (b.x + Math.sin(b.a) * .04) * smoke.width, py = b.y * smoke.height;
    const r = b.r * smoke.width;
    const g = sctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${b.hue},${b.o})`); g.addColorStop(1, `rgba(${b.hue},0)`);
    sctx.fillStyle = g; sctx.fillRect(px - r, py - r, r * 2, r * 2);
  }
  ctx.clearRect(0, 0, cv.width, cv.height);
  for (const p of parts) {
    p.y -= p.vy; p.x += p.vx; p.a += .05;
    if (p.y < -14) { Object.assign(p, mkPart()); p.y = cv.height + 10; }
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    ctx.globalAlpha = p.o * (.55 + .45 * Math.sin(p.a * 2.5));
    ctx.fillStyle = `rgb(${p.hue})`;
    ctx.shadowColor = `rgb(${p.hue})`; ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.7, p.r * .62, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  requestAnimationFrame(loop);
})();

/* ---------- табло из бочонков ---------- */
const BARREL_SHAPE = 'M12 4 Q50 -2 88 4 Q100 10 98 26 L92 86 Q90 101 50 104 Q10 101 8 86 L2 26 Q0 10 12 4 Z';
function barrelSvg(n) {
  return `<svg viewBox="0 0 100 108">
    <g class="wood">
      <path d="${BARREL_SHAPE}" fill="url(#gWood)"/>
      <path d="${BARREL_SHAPE}" fill="url(#gWoodV)"/>
      <path d="M13 5 Q50 0 87 5 L88 13 Q50 8 12 13 Z" fill="url(#gHoops)"/>
      <path d="M4 18 Q50 26 96 18 L95 30 Q50 38 5 30 Z" fill="url(#gHoops)" opacity=".95"/>
      <path d="M9 84 Q50 92 91 84 L90 95 Q50 103 10 95 Z" fill="url(#gHoops)"/>
      <ellipse cx="50" cy="9" rx="34" ry="4.5" fill="#2a1006" opacity=".75"/>
    </g>
    <g class="gold-fill">
      <path d="${BARREL_SHAPE}" fill="url(#gGoldBody)"/>
      <path d="M13 5 Q50 0 87 5 L88 13 Q50 8 12 13 Z" fill="url(#gHoops)"/>
      <path d="M4 18 Q50 26 96 18 L95 30 Q50 38 5 30 Z" fill="url(#gHoops)"/>
      <path d="M9 84 Q50 92 91 84 L90 95 Q50 103 10 95 Z" fill="url(#gHoops)"/>
      <ellipse cx="50" cy="9" rx="34" ry="4.5" fill="#7a4a08" opacity=".8"/>
    </g>
    <text x="50" y="68" text-anchor="middle" class="num">${n}</text>
  </svg>`;
}
const grid = document.getElementById('grid');
for (let i = 1; i <= 40; i++) {
  const b = document.createElement('div');
  b.className = 'barrel'; b.id = 'barrel-' + i;
  b.innerHTML = barrelSvg(i);
  grid.appendChild(b);
}
document.getElementById('fly-barrel').innerHTML = barrelSvg('');
document.getElementById('badge-barrel').innerHTML = barrelSvg('—');
function markCells() {
  if (!state) return;
  for (let i = 1; i <= 40; i++) {
    const b = document.getElementById('barrel-' + i);
    b.classList.toggle('played', state.played.includes(i));
    b.classList.toggle('now', state.current === i && state.mode !== 'playing');
  }
}

/* ---------- воспроизведение ---------- */
function playSong(n) {
  const song = songs.find(s => s.n === n) || { n, title: '', artist: '' };
  document.querySelector('#badge-barrel .num').textContent = n;
  document.getElementById('badge-song').textContent = song.title;
  document.getElementById('badge-artist').textContent = song.artist;
  const hasVid = n < 40;
  document.getElementById('stage').classList.add('on');
  video.muted = isPreview;
  video.src = hasVid ? '../songs/song' + n + '.mp4' : '';
  if (hasVid) { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
}
function stopStage() {
  try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
  document.getElementById('stage').classList.remove('on');
}

/* ---------- сцена мешочка ---------- */
const bagStage = document.getElementById('bag-stage');
const fly = document.getElementById('fly-barrel');
const caption = document.getElementById('draw-caption');
let drawTimers = [];
function clearDrawTimers() { drawTimers.forEach(clearTimeout); drawTimers = []; }

function spawnSparks() {
  if (isPreview) return;
  const wrap = document.getElementById('bag-wrap');
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    const ang = -Math.PI / 2 + (Math.random() - .5) * 2.2;
    const dist = 18 + Math.random() * 26;
    s.style.setProperty('--dx', (Math.cos(ang) * dist) + 'vmin');
    s.style.setProperty('--dy', (Math.sin(ang) * dist * .8) + 'vmin');
    s.style.animationDelay = (Math.random() * .35) + 's';
    wrap.appendChild(s);
    setTimeout(() => s.remove(), 1500);
  }
}

function showBag(n) {
  clearDrawTimers();
  document.getElementById('main').style.visibility = 'hidden';
  bagStage.classList.add('on', 'shaking');
  fly.classList.remove('show');
  fly.querySelector('.num').textContent = '';
  caption.classList.remove('show');
  caption.querySelector('.big').textContent = '';
  caption.querySelector('.sub').textContent = '';
  drawTimers.push(setTimeout(() => {
    spawnSparks();
    fly.querySelector('.num').textContent = n;
    fly.classList.add('show');
    bagStage.classList.remove('shaking');
  }, 1800));
  drawTimers.push(setTimeout(() => {
    const song = songs.find(x => x.n === n);
    caption.querySelector('.big').textContent = 'БОЧОНОК № ' + n;
    caption.querySelector('.sub').textContent = song ? song.title + ' — ' + song.artist : '';
    caption.classList.add('show');
  }, 2500));
}
function hideBag() {
  clearDrawTimers();
  bagStage.classList.remove('on', 'shaking');
  document.getElementById('main').style.visibility = '';
}

/* ---------- состояние ---------- */
function applyState(s) {
  state = s;
  markCells();
  if (s.mode === 'drawing') { stopStage(); showBag(s.current); }
  else if (s.mode === 'playing') { hideBag(); playSong(s.current); }
  else { hideBag(); stopStage(); }
}
window.loto.onState(applyState);
if (isPreview) addEventListener('message', (e) => {
  if (e.data && e.data.type === 'loto-state') applyState(e.data.state);
});

if (!isPreview) video.addEventListener('ended', () => window.loto.stopSong());

/* init */
(async () => {
  songs = await window.loto.songsList();
  const r = await window.loto.init();
  state = r.state; markCells();
  if (state.mode === 'drawing') showBag(state.current);
  else if (state.mode === 'playing') playSong(state.current);
})();
