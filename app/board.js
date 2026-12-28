'use strict';
/* Экран гостей: живая хохлома, 3D-бочонки 1-40, мешок, песня */
const isPreview = new URLSearchParams(location.search).has('preview');
if (isPreview) document.body.classList.add('preview-flag');

let songs = [];
let state = null;
const video = document.getElementById('video');

/* ---------- живой фон: хохлома ---------- */
Khokhloma.mount(document.getElementById('kho'), { seed: 11 });
const mandala = Khokhloma.mountMandala(document.getElementById('bag-bg'));

/* ---------- табло из 3D-бочонков ---------- */
const grid = document.getElementById('grid');
for (let i = 1; i <= 40; i++) {
  const c = document.createElement('div');
  c.className = 'cell'; c.id = 'cell-' + i;
  c.style.animationDelay = (-(i * 0.37) % 5) + 's';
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
const bagWrap = document.getElementById('bag-wrap');
const fly = document.getElementById('fly');
const caption = document.getElementById('draw-caption');
let drawTimers = [];
function clearDrawTimers() { drawTimers.forEach(clearTimeout); drawTimers = []; }

function spawnSparks() {
  const count = isPreview ? 16 : 34;
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    const ang = -Math.PI / 2 + (Math.random() - .5) * 2.4;
    const dist = 16 + Math.random() * 30;
    s.style.setProperty('--dx', (Math.cos(ang) * dist) + 'vmin');
    s.style.setProperty('--dy', (Math.sin(ang) * dist * .8) + 'vmin');
    s.style.animationDelay = (Math.random() * .3) + 's';
    bagWrap.appendChild(s);
    setTimeout(() => s.remove(), 1500);
  }
}

function showBag(n) {
  clearDrawTimers();
  document.getElementById('main').style.visibility = 'hidden';
  bagStage.classList.add('on', 'shaking');
  mandala.start();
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
  }, 1700));
  drawTimers.push(setTimeout(() => {
    const song = songs.find(x => x.n === n);
    caption.querySelector('.big').textContent = 'БОЧОНОК № ' + n;
    caption.querySelector('.sub').textContent = song ? song.title + ' — ' + song.artist : '';
    caption.classList.add('show');
  }, 2300));
}
function hideBag() {
  clearDrawTimers();
  bagStage.classList.remove('on', 'shaking');
  mandala.stop();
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
