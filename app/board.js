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
  smoke.width = Math.max(1, innerWidth / 4); smoke.height = Math.max(1, innerHeight / 4);
}
addEventListener('resize', resize); resize();
for (let i = 0; i < 26; i++) blobs.push({
  x: Math.random(), y: Math.random(), r: .18 + Math.random() * .25,
  vx: (Math.random() - .5) * .0007, vy: -.0004 - Math.random() * .0009,
  a: Math.random() * 6, hue: Math.random() < .75 ? '247,180,60' : '230,80,40', o: .05 + Math.random() * .08
});
for (let i = 0; i < 70; i++) parts.push(mkPart());
function mkPart() {
  return { x: Math.random() * cv.width, y: Math.random() * cv.height,
    r: 1.2 + Math.random() * 3.4, vy: 0.25 + Math.random() * 0.8,
    vx: (Math.random() - .5) * .45, a: Math.random() * Math.PI,
    hue: Math.random() < .6 ? '247,201,72' : '240,86,46', o: .25 + Math.random() * .6 };
}
(function loop() {
  /* дым */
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
  /* искры и лепестки */
  ctx.clearRect(0, 0, cv.width, cv.height);
  for (const p of parts) {
    p.y -= p.vy; p.x += p.vx; p.a += .05;
    if (p.y < -14) { Object.assign(p, mkPart()); p.y = cv.height + 10; }
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    const tw = .55 + .45 * Math.sin(p.a * 2.5);
    ctx.globalAlpha = p.o * tw;
    ctx.fillStyle = `rgb(${p.hue})`;
    ctx.shadowColor = `rgb(${p.hue})`; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.7, p.r * .65, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  requestAnimationFrame(loop);
})();

/* ---------- табло из бочонков ---------- */
const grid = document.getElementById('grid');
for (let i = 1; i <= 40; i++) {
  const b = document.createElement('div');
  b.className = 'barrel'; b.id = 'barrel-' + i;
  b.innerHTML = `<div class="body"></div><div class="num">${i}</div>`;
  grid.appendChild(b);
}
function markCells() {
  if (!state) return;
  for (let i = 1; i <= 40; i++) {
    const b = document.getElementById('barrel-' + i);
    b.classList.toggle('played', state.played.includes(i));
    b.classList.toggle('now', state.current === i && state.mode === 'drawing');
  }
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
}

/* ---------- сцена мешочка ---------- */
const bagStage = document.getElementById('bag-stage');
const fly = document.getElementById('fly-barrel');
const caption = document.getElementById('draw-caption');
let drawTimer = null;
function showBag(n) {
  clearTimeout(drawTimer);
  document.getElementById('main').style.visibility = 'hidden';
  bagStage.classList.add('on', 'shaking');
  fly.classList.remove('show'); fly.classList.remove('played');
  caption.classList.remove('show'); caption.textContent = '';
  fly.querySelector('.num').textContent = '';
  drawTimer = setTimeout(() => {
    fly.querySelector('.num').textContent = n;
    fly.classList.add('show');
    bagStage.classList.remove('shaking');
    const song = songs.find(x => x.n === n);
    caption.textContent = song ? '№ ' + n + ' · ' + song.title : '№ ' + n;
    caption.classList.add('show');
  }, 1500);
}
function hideBag() {
  clearTimeout(drawTimer);
  bagStage.classList.remove('on', 'shaking');
  document.getElementById('main').style.visibility = '';
}

/* ---------- состояние ---------- */
window.loto.onState((s) => {
  state = s;
  markCells();
  if (s.mode === 'drawing') { stopStage(); showBag(s.current); }
  else if (s.mode === 'playing') { hideBag(); playSong(s.current); }
  else { hideBag(); stopStage(); }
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
