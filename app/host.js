'use strict';
/* Панель ведущего */
let songs = [];
let state = null;

const $ = id => document.getElementById(id);
const status = $('status');

/* живой хохломский фон (облегчённый) */
Khokhloma.mount($('kho-bg'), { lite: true, seed: 23 });

/* мини-табло из бочонков */
const mini = $('mini');
for (let i = 1; i <= 40; i++) {
  const c = document.createElement('div');
  c.className = 'mini-b'; c.id = 'mc-' + i;
  c.innerHTML = `<img src="assets/barrel.png" alt=""><span>${i}</span>`;
  mini.appendChild(c);
}

function renderState() {
  if (!state) return;
  $('cnt').textContent = state.played.length;
  $('guest-badge').textContent = 'Экран гостей: ' + (state.guestVisible ? 'вкл' : 'выкл');
  for (let i = 1; i <= 40; i++)
    $('mc-' + i).classList.toggle('played', state.played.includes(i));
  const rest = 40 - state.played.length;
  $('btn-draw').disabled = rest === 0 || state.mode === 'drawing';
  status.textContent = rest === 0 ? 'Все 40 песен сыграны! Запустите новую игру.'
    : `Сыграно ${state.played.length}, осталось ${rest}.`;
  $('p-dot').classList.toggle('on', state.mode === 'playing' || state.mode === 'drawing');
  const song = songs.find(s => s.n === state.current);
  $('p-txt').textContent = state.mode === 'playing' && song
    ? `Играет № ${state.current}: ${song.title} — ${song.artist}`
    : state.mode === 'drawing' ? `Достаём бочонок № ${state.current}…` : 'Режим: табло';
}
function pushPreview() {
  const frame = $('preview');
  if (frame && frame.contentWindow && state) {
    frame.contentWindow.postMessage({ type: 'loto-state', state }, '*');
  }
}
window.loto.onState(s => { state = s; renderState(); pushPreview(); });
$('preview').addEventListener('load', () => { pushPreview(); });

window.loto.songsList().then(list => { songs = list; renderState(); });
window.loto.init().then(r => {
  state = r.state; renderState(); fillDisplays(r.displays); pushPreview();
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
  if (e.code === 'Escape') {
    if ($('modal-new').classList.contains('show')) { $('modal-no').click(); return; }
    if ($('preview-panel').classList.contains('full')) { setPreviewFull(false); return; }
  }
  if (e.code === 'Space' && !['TEXTAREA', 'INPUT', 'SELECT'].includes(document.activeElement.tagName)) {
    e.preventDefault();
    if ($('modal-new').classList.contains('show')) return;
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
$('btn-guest-restart').onclick = async () => {
  await window.loto.guestRestart();
  try { $('preview').contentWindow.location.reload(); } catch (e) { $('preview').src = $('preview').src; }
};

/* --- предпросмотр: масштаб iframe 1280x720 под блок --- */
const previewBox = $('preview-box'), preview = $('preview'), previewPanel = $('preview-panel');
function fitPreview() {
  const s = previewBox.clientWidth / 1280;
  preview.style.transform = `scale(${s})`;
}
function setPreviewFull(on) {
  previewPanel.classList.toggle('full', on);
  $('btn-preview-full').textContent = on ? 'Свернуть (Esc)' : 'На весь экран';
  requestAnimationFrame(fitPreview);
}
$('btn-preview-full').onclick = () => setPreviewFull(!previewPanel.classList.contains('full'));
if (window.ResizeObserver) new ResizeObserver(fitPreview).observe(previewBox);
addEventListener('resize', fitPreview);
fitPreview();
