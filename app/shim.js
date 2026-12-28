'use strict';
/* Fallback-мок Electron-моста: работает только когда приложение открыто без Electron */
if (!window.loto) {
  const state = { mode: 'idle', current: null, played: [], guestVisible: false };
  const subs = [];
  const setState = (p) => { Object.assign(state, p); subs.forEach(f => f({ ...state })); };
  window.loto = {
    init: async () => ({ state: { ...state }, displays: [{ id: 0, bounds: { width: 1920, height: 1080 }, label: 'Монитор 1 (1920×1080)' }] }),
    songsList: async () => fetch('../data/songs.json').then(r => r.json()),
    getLyrics: async (n) => { try { return await fetch(`../data/lyrics/song${n}.json`).then(r => r.json()); } catch (e) { return null; } },
    saveLyrics: async () => true,
    newGame: async () => setState({ mode: 'idle', current: null, played: [] }),
    drawRandom: async () => {
      const rem = []; for (let i = 1; i <= 40; i++) if (!state.played.includes(i)) rem.push(i);
      if (!rem.length) return { ok: false, reason: 'Все песни сыграны' };
      const n = rem[Math.floor(Math.random() * rem.length)];
      setState({ mode: 'drawing', current: n });
      setTimeout(() => { if (state.mode === 'drawing' && state.current === n)
        setState({ mode: 'playing', current: n, played: state.played.includes(n) ? state.played : state.played.concat(n) }); }, 4200);
      return { ok: true, n };
    },
    playNumber: async (n) => { setState({ mode: 'playing', current: n, played: state.played.includes(n) ? state.played : state.played.concat(n) }); return { ok: true, n }; },
    stopSong: async () => { setState({ mode: 'board', current: null }); return true; },
    guestShow: async () => { setState({ guestVisible: true }); return true; },
    guestHide: async () => { setState({ guestVisible: false }); return true; },
    guestRestart: async () => true,
    setGuestDisplay: async () => [],
    hostKey: () => {},
    onState: (cb) => subs.push(cb),
    onLyrics: () => {}
  };
}
