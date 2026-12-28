'use strict';
/* Экран гостей: табло 1-40, мешочек, песня с караоке */
const isPreview = new URLSearchParams(location.search).has('preview');

let songs = [];
let state = null;
let lyrics = null;
let lyricsN = null;
const video = document.getElementById('video');

/* ---------- фон: хохломские искры ---------- */
const cv = document.getElementById('bgfx'), ctx = cv.getContext('2d');
let parts = [];
function resize() {
  cv.width = innerWidth; cv.height = innerHeight;
}
addEventListener('resize', resize); resize();
for (let i = 0; i < 60; i++) parts.push(mkPart());
function mkPart() {
  return { x: Math.random() * cv.width, y: Math.random() * cv.height,
    r: 1.5 + Math.random() * 3.5, vy: 0.2 + Math.random() * 0.6,
    vx: (Math.random() - .5) * .3, a: Math.random() * Math.PI,
    hue: Math.random() < .5 ? '#f6c445' : '#e8542f', o: .25 + Math.random() * .5 };
}
(function loop() {
  ctx.clearRect(0, 0, cv.width, cv.height);
  for (const p of parts) {
    p.y -= p.vy; p.x += p.vx; p.a += .04;
    if (p.y < -12) { Object.assign(p, mkPart()); p.y = cv.height + 10; }
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    ctx.globalAlpha = p.o * (.6 + .4 * Math.sin(p.a * 2));
    ctx.fillStyle = p.hue;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.7, p.r * .7, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  requestAnimationFrame(loop);
})();

/* ---------- табло ---------- */
const grid = document.getElementById('grid');
function buildGrid() {
  grid.innerHTML = '';
  for (let i = 1; i <= 40; i++) {
    const c = document.createElement('div');
    c.className = 'cell'; c.id = 'cell-' + i; c.textContent = i;
    grid.appendChild(c);
  }
}
buildGrid();
function markCells() {
  if (!state) return;
  for (let i = 1; i <= 40; i++) {
    const c = document.getElementById('cell-' + i);
    if (!c) continue;
    c.classList.toggle('played', state.played.includes(i));
    c.classList.toggle('now', state.current === i && state.mode !== 'playing');
  }
}

/* ---------- караоке ---------- */
async function loadLyrics(n) {
  if (lyricsN === n && lyrics) return lyrics;
  lyrics = await window.loto.getLyrics(n);
  lyricsN = n;
  return lyrics;
}
function renderKaraoke(t) {
  if (!lyrics || !lyrics.lines || !lyrics.lines.length) return;
  let idx = -1;
  for (let i = 0; i < lyrics.lines.length; i++) if (lyrics.lines[i].t <= t) idx = i;
  const lineEl = document.getElementById('kara-line');
  const nextEl = document.getElementById('next-line');
  if (idx < 0) { lineEl.innerHTML = '&nbsp;'; nextEl.textContent = ''; return; }
  const line = lyrics.lines[idx];
  let html = '';
  for (const w of line.words || []) {
    const done = w.t <= t ? ' done' : '';
    html += `<span class="w${done}">${escapeHtml(w.w)} </span>`;
  }
  lineEl.innerHTML = html || '&nbsp;';
  const nxt = lyrics.lines[idx + 1];
  nextEl.textContent = nxt ? nxt.words.map(w => w.w).join(' ') : '';
}
function escapeHtml(s) { return s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

/* ---------- воспроизведение ---------- */
async function playSong(n) {
  const song = songs.find(s => s.n === n) || { n, title: '', artist: '' };
  document.getElementById('badge-n').textContent = n;
  document.getElementById('badge-song').textContent = song.title + ' — ' + song.artist;
  lyrics = null; lyricsN = null;
  const hasVid = n < 40;
  video.src = hasVid ? '../songs/song' + n + '.mp4' : '';
  const stage = document.getElementById('stage');
  stage.classList.add('on');
  if (hasVid) {
    try { await video.play(); } catch (e) {}
    if (!isPreview) loadLyrics(n).then(() => renderKaraoke(video.currentTime || 0));
  }
}

function stopStage() {
  video.pause(); video.removeAttribute('src'); video.load();
  document.getElementById('stage').classList.remove('on');
  lyrics = null; lyricsN = null;
}

/* ---------- реакция на состояние ---------- */
window.loto.onState(async (s) => {
  state = s;
  markCells();
  const name = document.getElementById('song-name');
  const drawn = document.getElementById('drawn');
  const hint = document.getElementById('idle-hint');
  const bagZone = document.getElementById('bag-zone');

  if (s.mode === 'playing') {
    stopStage();
    await playSong(s.current);
    drawn.classList.remove('show');
    name.classList.remove('show');
    hint.style.display = 'none';
  } else if (s.mode === 'drawing') {
    stopStage();
    hint.style.display = 'block';
    hint.textContent = 'Ведущий достаёт бочонок…';
    bagZone.classList.add('shaking');
    drawn.classList.remove('show');
    name.classList.remove('show');
    void drawn.offsetWidth;
    setTimeout(() => {
      document.getElementById('drawn-n').textContent = s.current;
      drawn.classList.add('show');
      bagZone.classList.remove('shaking');
      const song = songs.find(x => x.n === s.current);
      if (song) { name.textContent = '№ ' + s.current + ' — ' + song.title + ' — ' + song.artist; name.classList.add('show'); }
    }, 1400);
  } else if (s.mode === 'board') {
    hint.style.display = 'none';
  } else { /* idle — новая игра */
    stopStage();
    hint.style.display = 'block';
    hint.textContent = 'Новая игра! Ведущий тянет бочонок…';
    document.getElementById('drawn').classList.remove('show');
    name.classList.remove('show');
  }
});

/* для караоке-синхронизатора в панели ведущего */
window.__getVideoTime = () => (video.currentTime && !video.paused) ? video.currentTime : (window.__lyrTime || 0);

video.addEventListener('timeupdate', () => {
  if (isPreview) return;
  renderKaraoke(video.currentTime);
});
video.addEventListener('ended', () => { if (!isPreview) window.loto.stopSong(); });

/* init */
(async () => {
  songs = await window.loto.songsList();
  const r = await window.loto.init();
  state = r.state;
  markCells();
})();
