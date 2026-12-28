'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('loto', {
  init: () => ipcRenderer.invoke('init'),
  songsList: () => ipcRenderer.invoke('songs-list'),
  getLyrics: (n) => ipcRenderer.invoke('get-lyrics', n),
  saveLyrics: (n, data) => ipcRenderer.invoke('save-lyrics', n, data),
  newGame: () => ipcRenderer.invoke('new-game'),
  drawRandom: () => ipcRenderer.invoke('draw-random'),
  playNumber: (n) => ipcRenderer.invoke('play-number', n),
  stopSong: () => ipcRenderer.invoke('stop-song'),
  guestShow: () => ipcRenderer.invoke('guest-show'),
  guestHide: () => ipcRenderer.invoke('guest-hide'),
  guestRestart: () => ipcRenderer.invoke('guest-restart'),
  setGuestDisplay: (id) => ipcRenderer.invoke('set-guest-display', id),
  hostKey: (k) => ipcRenderer.send('host-key', k),
  onState: (cb) => ipcRenderer.on('state', (e, s) => cb(s)),
  onLyrics: (cb) => ipcRenderer.on('lyrics', (e, p) => cb(p))
});
