'use strict';
/* Панель ведущего */
let songs = [];
let state = null;

const $ = id => document.getElementById(id);
const status = $('status');

/* мини-табло */
const mini = $('mini');
for (let i = 1; i <= 40; i++) {
  const c = document.createElement('div');
  c.className = 'mini-cell'; c.textContent = i; c.id = 'mc-' + i;
  mini.appendChild(c);
}

function renderState() {
  if (!state) return;
  $('cnt').textContent = state.played.length;
  $('guest-badge').textContent = 'Экран гостей: ' + (state.guestVisible ? 'вкл' : 'выкл');
  for (let i = 1; i <= 40; i++)
    $('mc-' + i).classList.toggle('played', state.played.includes(i));
  const rest = 40 - state.played.length;
  $('btn-draw').disabled = rest === 0;
  status.textContent = rest === 0 ? 'Все 40 песен сыграны! Проведите новую игру.'
    : `Сыграно ${state.played.length}, осталось ${rest}.`;
}
window.loto.onState(s => { state = s; renderState(); });

window.loto.songsList().then(list => { songs = list; });
window.loto.init().then(r => {
  state = r.state; renderState(); fillDisplays(r.displays);
});

/* --- рандом --- */
$('btn-draw').onclick = async () => {
  const r = await window.loto.drawRandom();
  if (!r.ok) status.textContent = r.reason;
};

/* --- ручной номер --- */
$('btn-play').onclick = async () => {
  const n = Number($('num').value);
  const r = await window.loto.playNumber(n);
  if (!r.ok) status.textContent = r.reason;
};
$('num').addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-play').click(); });

/* --- стоп / продолжить --- */
$('btn-stop').onclick = () => window.loto.stopSong();
addEventListener('keydown', e => {
  if (e.code === 'Space' && document.activeElement.tagName !== 'TEXTAREA' &&
      document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'SELECT') {
    e.preventDefault();
    window.loto.stopSong();
  }
});

/* --- новая игра с подтверждением --- */
$('btn-new').onclick = () => $('modal-new').classList.add('show');
$('modal-no').onclick = () => $('modal-new').classList.remove('show');
$('modal-yes').onclick = async () => {
  $('modal-new').classList.remove('show');
  await window.loto.newGame();
  status.textContent = 'Новая игра началась!';
};

/* --- мониторы --- */
async function fillDisplays(list) {
  if (!list) list = (await window.loto.init()).displays;
  const sel = $('disp');
  sel.innerHTML = '';
  list.forEach(d => {
    const o = document.createElement('option');
    o.value = d.id; o.textContent = d.label;
    sel.appendChild(o);
  });
  if (list.length > 1) sel.value = '1';
}
$('btn-refresh-disp').onclick = () => fillDisplays();
$('disp').onchange = async () => { await window.loto.setGuestDisplay($('disp').value); };
$('btn-guest-on').onclick = async () => {
  await window.loto.setGuestDisplay($('disp').value);
  await window.loto.guestShow();
};
$('btn-guest-off').onclick = () => window.loto.guestHide();

/* --- предпросмотр масштаб --- */
function fitPreview() {
  const box = $('preview-box');
  const s = box.clientWidth / 1280;
  $('preview').style.transform = `scale(${s})`;
  $('preview').style.height = (720 * s) + 'px';
}
addEventListener('resize', fitPreview);
fitPreview();

/* --- караоке-редактор --- */
let lyrData = null, lyrNum = null;
$('btn-lyr-load').onclick = async () => {
  lyrNum = Number($('lyr-n').value);
  if (!lyrNum) { $('lyr-status').textContent = 'Укажите номер песни'; return; }
  lyrData = await window.loto.getLyrics(lyrNum) || { n: lyrNum, lines: [] };
  if (!lyrData.lines.length) {
    const lines = $('lyr-text').value.split('\n').map(s => s.trim()).filter(Boolean);
    lyrData.lines = lines.map(l => ({ t: 0, words: l.split(/\s+/).filter(Boolean).map(w => ({ w, t: 0 })) }));
  }
  renderRows();
  $('lyr-status').textContent = `Песня ${lyrNum}: строк ${lyrData.lines.length}`;
};
function renderRows() {
  const box = $('lyr-rows'); box.innerHTML = '';
  (lyrData?.lines || []).forEach((line, i) => {
    const row = document.createElement('div');
    row.className = 'lyr-row';
    row.innerHTML = `<span class="t">${fmt(line.t)}</span><span>${line.words.map(w => w.w).join(' ')}</span>`;
    row.onclick = () => stamp(i);
    box.appendChild(row);
  });
}
function fmt(t) {
  if (!t) return '—:—';
  const m = Math.floor(t / 60), s = (t % 60).toFixed(1);
  return `${m}:${s.padStart(4, '0')}`;
}
let syncState = 'off'; // off | live
let curLine = 0;
$('btn-lyr-sync').onclick = () => {
  if (!lyrData) { $('lyr-status').textContent = 'Сначала загрузите песню'; return; }
  if (syncState === 'off') {
    syncState = 'live'; curLine = 0;
    $('lyr-status').textContent = 'Запись: играйте песню № ' + lyrNum + ' и кликайте строки в такт. Клик — время строки.';
    window.loto.playNumber(lyrNum);
    onTimeTick();
  } else {
    syncState = 'off';
    $('lyr-status').textContent = 'Запись остановлена. Сохраните результат.';
  }
};
async function onTimeTick() {
  if (syncState !== 'live') return;
  if (state && state.mode === 'playing' && state.current === lyrNum) {
    // время берём из видео предпросмотра
    const f = $('preview').contentWindow;
    if (f && f.__getVideoTime) {
      const t = f.__getVideoTime();
      stampUpTo(t);
    }
  }
  setTimeout(onTimeTick, 100);
}
function stampUpTo(t) {
  const rows = document.querySelectorAll('.lyr-row');
  rows.forEach((r, i) => r.classList.toggle('cur', i === curLine));
  window.__lyrTime = t;
}
function stamp(i) {
  if (syncState !== 'live' || !window.__lyrTime && window.__lyrTime !== 0) {
    $('lyr-status').textContent = 'Сначала включите запись таймингов во время песни';
    return;
  }
  const t = window.__lyrTime;
  const line = lyrData.lines[i];
  line.t = t;
  const shift = i + 1 < lyrData.lines.length ? lyrData.lines[i + 1].t : null;
  // слова внутри строки распределяются по длительности строки
  const nextT = lyrData.lines[i + 1]?.t;
  const n = line.words.length;
  line.words.forEach((w, k) => {
    w.t = nextT && nextT > t ? t + (nextT - t) * (k / n) : t + k * 0.35;
  });
  curLine = Math.min(i + 1, lyrData.lines.length - 1);
  renderRows();
  const rows = document.querySelectorAll('.lyr-row');
  rows[curLine]?.classList.add('cur');
}
$('btn-lyr-save').onclick = async () => {
  if (!lyrData) return;
  lyrData.lines.forEach(l => l.words.sort((a, b) => a.t - b.t));
  lyrData.lines.sort((a, b) => a.t - b.t);
  await window.loto.saveLyrics(lyrNum, lyrData);
  $('lyr-status').textContent = 'Сохранено для песни ' + lyrNum;
};
