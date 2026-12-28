'use strict';
/* Экран гостей: 3D-бочонки 1-40, мешок, песня */
const isPreview = new URLSearchParams(location.search).has('preview');
if (isPreview) document.body.classList.add('preview-flag');

let songs = [];
let state = null;
const video = document.getElementById('video');

/* ---------- фоновые эффекты: дым + частицы ---------- */
const smoke = document.getElementById('smoke'), sctx = smoke.getContext('2d');
const cv = document.getElementById('bgfx'), ctx = cv.getContext('2d');
let parts = [], blobs = [];
function resize() {
  cv.width = innerWidth; cv.height = innerHeight;
  smoke.width = Math.max(1, innerWidth >> 2); smoke.height = Math.max(1, innerHeight >> 2);
}
addEventListener('resize', resize); resize();
for (let i = 0; i < 22; i++) blobs.push({
  x: Math.random(), y: Math.random(), r: .14 + Math.random() * .22,
  vx: (Math.random() - .5) * .0007, vy: -.0004 - Math.random() * .0008,
  a: Math.random() * 6, hue: Math.random() < .7 ? '255,160,50' : '25,230,138', o: .05 + Math.random() * .09
});
for (let i = 0; i < 70; i++) parts.push(mkPart());
function mkPart() {
  return { x: Math.random() * cv.width, y: Math.random() * cv.height,
    r: .8 + Math.random() * 2.4, vy: .2 + Math.random() * .9,
    vx: (Math.random() - .5) * .4, a: Math.random() * Math.PI,
    hue: Math.random() < .7 ? '255,200,90' : '25,230,138', o: .25 + Math.random() * .65 };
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
    if (p.y < -10) { Object.assign(p, mkPart()); p.y = cv.height + 8; }
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.globalAlpha = p.o * (.5 + .5 * Math.sin(p.a * 2.5));
    ctx.fillStyle = `rgb(${p.hue})`;
    ctx.shadowColor = `rgb(${p.hue})`; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.fill();
    ctx.restore();
  }
  requestAnimationFrame(loop);
})();

/* ---------- табло из 3D-бочонков ---------- */
const grid = document.getElementById('grid');
for (let i = 1; i <= 40; i++) {
  const c = document.createElement('div');
  c.className = 'cell'; c.id = 'cell-' + i;
  c.style.animationDelay = (-(i * 0.37) % 4.5) + 's';
  c.innerHTML = `<img class="b-img" src="assets/barrel.png" alt=""><span class="num">${i}</span>`;
  grid.appendChild(c);
}
function markCells() {
  if (!state) return;
  for (let i = 1; i <= 40; i++) {
    const c = document.getElementById('cell-' + i);
    c.classList.toggle('played', state.played.includes(i));
    c.classList.toggle('now', state.current === i && state.mode !== 'playing');
  }
  document.getElementById('hud-played').textContent = state.played.length;
  document.getElementById('hud-cur').textContent = state.current || '—';
}

/* ---------- воспроизведение ---------- */
function playSong(n) {
  const song = songs.find(s => s.n === n) || { n, title: '', artist: '' };
  document.getElementById('badge-n').textContent = n;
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
  document.getElementById('prog-fill').style.width = '0%';
}
video.addEventListener('timeupdate', () => {
  if (!video.duration) return;
  document.getElementById('prog-fill').style.width = (video.currentTime / video.duration * 100) + '%';
});

/* ---------- сцена мешка ---------- */
const bagStage = document.getElementById('bag-stage');
const fly = document.getElementById('fly');
const caption = document.getElementById('draw-caption');
let drawTimers = [];
function clearDrawTimers() { drawTimers.forEach(clearTimeout); drawTimers = []; }

function spawnSparks() {
  if (isPreview) return;
  const wrap = document.getElementById('bag-wrap');
  for (let i = 0; i < 30; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    const ang = -Math.PI / 2 + (Math.random() - .5) * 2.3;
    const dist = 18 + Math.random() * 28;
    s.style.setProperty('--dx', (Math.cos(ang) * dist) + 'vmin');
    s.style.setProperty('--dy', (Math.sin(ang) * dist * .8) + 'vmin');
    s.style.animationDelay = (Math.random() * .35) + 's';
    wrap.appendChild(s);
    setTimeout(() => s.remove(), 1600);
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
