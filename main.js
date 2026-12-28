'use strict';
const { app, BrowserWindow, ipcMain, screen, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let hostWin = null;
let guestWin = null;
let state = {
  mode: 'idle',        // idle | drawing | board | playing
  current: null,       // number 1..40 being played / drawn
  played: [],          // numbers already drawn
  guestVisible: false,
  preview: false
};

function broadcast(channel, payload) {
  for (const w of BrowserWindow.getAllWindows()) {
    if (!w.isDestroyed()) w.webContents.send(channel, payload);
  }
}

function setState(patch) {
  state = Object.assign({}, state, patch);
  broadcast('state', state);
}

function createHost() {
  hostWin = new BrowserWindow({
    width: 1280, height: 860,
    minWidth: 1024, minHeight: 700,
    title: 'Музыкальное лото — панель ведущего',
    backgroundColor: '#1a0d05',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  hostWin.loadFile(path.join(__dirname, 'app', 'host.html'));
  hostWin.on('closed', () => { hostWin = null; });
}

function createGuest() {
  guestWin = new BrowserWindow({
    width: 1280, height: 720,
    show: false,
    title: 'Музыкальное лото — экран гостей',
    backgroundColor: '#1a0d05',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  guestWin.loadFile(path.join(__dirname, 'app', 'board.html'), { query: { guest: '1' } });
  guestWin.on('closed', () => { guestWin = null; });
}

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-http-cache');

app.whenReady().then(() => {
  createHost();
  createGuest();
});

app.on('window-all-closed', () => app.quit());

/* ---------------- IPC ---------------- */

ipcMain.handle('init', () => ({
  state,
  displays: screen.getAllDisplays().map((d, i) => ({
    id: i,
    bounds: d.bounds,
    label: d.label || `Монитор ${i + 1} (${d.bounds.width}×${d.bounds.height})`
  })),
  primary: screen.getPrimaryDisplay().bounds
}));

ipcMain.handle('songs-list', () => {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'songs.json'), 'utf8'));
  } catch (e) { return []; }
});

ipcMain.handle('get-lyrics', (e, n) => {
  const f = path.join(__dirname, 'data', 'lyrics', `song${n}.json`);
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (err) { return null; }
});

ipcMain.handle('save-lyrics', (e, n, data) => {
  const dir = path.join(__dirname, 'data', 'lyrics');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `song${n}.json`), JSON.stringify(data, null, 2), 'utf8');
  broadcast('lyrics', { n, data });
  return true;
});

ipcMain.handle('new-game', () => {
  clearTimeout(drawTimer);
  setState({ mode: 'idle', current: null, played: [] });
  return true;
});

let drawTimer = null;

ipcMain.handle('draw-random', () => {
  const remaining = [];
  for (let i = 1; i <= 40; i++) if (!state.played.includes(i)) remaining.push(i);
  if (!remaining.length) return { ok: false, reason: 'Все 40 песен сыграны' };
  const n = remaining[Math.floor(Math.random() * remaining.length)];
  clearTimeout(drawTimer);
  setState({ mode: 'drawing', current: n });
  drawTimer = setTimeout(() => {
    if (state.mode !== 'drawing' || state.current !== n) return;
    const played = state.played.includes(n) ? state.played : state.played.concat(n);
    setState({ mode: 'playing', current: n, played });
  }, 4200);
  return { ok: true, n };
});

ipcMain.handle('play-number', (e, n) => {
  n = Number(n);
  if (!n || n < 1 || n > 40) return { ok: false, reason: 'Номер от 1 до 40' };
  clearTimeout(drawTimer);
  const played = state.played.includes(n) ? state.played : state.played.concat(n);
  setState({ mode: 'playing', current: n, played });
  return { ok: true, n };
});

ipcMain.handle('stop-song', () => {
  clearTimeout(drawTimer);
  setState({ mode: 'board', current: null });
  return true;
});

ipcMain.handle('guest-show', () => {
  if (guestWin && !guestWin.isDestroyed()) {
    guestWin.show();
    if (guestWin.isFullScreen()) guestWin.setFullScreen(true);
    else guestWin.setFullScreen(true);
    setState({ guestVisible: true });
  }
  return true;
});

ipcMain.handle('guest-hide', () => {
  if (guestWin && !guestWin.isDestroyed()) {
    guestWin.hide();
    setState({ guestVisible: false });
  }
  return true;
});

ipcMain.handle('guest-restart', () => {
  if (guestWin && !guestWin.isDestroyed()) {
    guestWin.webContents.reloadIgnoringCache();
  }
  return true;
});

ipcMain.handle('set-guest-display', (e, id) => {
  const displays = screen.getAllDisplays();
  const d = displays[Number(id)] || screen.getPrimaryDisplay();
  if (guestWin && !guestWin.isDestroyed()) {
    guestWin.unmaximize();
    guestWin.setBounds(d.bounds);
    if (state.guestVisible) guestWin.setFullScreen(true);
  }
  return displays.map((dd, i) => ({
    id: i, bounds: dd.bounds,
    label: dd.label || `Монитор ${i + 1} (${dd.bounds.width}×${dd.bounds.height})`
  }));
});

/* Пробел и управление из окна гостей */
ipcMain.on('host-key', (e, key) => {
  if (key === 'space' && state.mode === 'playing') setState({ mode: 'board', current: null });
});
