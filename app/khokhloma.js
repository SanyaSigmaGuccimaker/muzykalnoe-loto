'use strict';
/* Живая хохлома: процедурные спрайты + параллакс-сцена на canvas */
(function () {
  const TAU = Math.PI * 2;

  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function petalPath(g, L, W) {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(W * 1.18, L * 0.16, W * 1.02, L * 0.72, 0, L);
    g.bezierCurveTo(-W * 1.02, L * 0.72, -W * 1.18, L * 0.16, 0, 0);
    g.closePath();
  }

  /* ---------- спрайты ---------- */
  function flowerSprite(size) {
    const c = mk(size, size), g = c.getContext('2d');
    g.translate(size / 2, size / 2); const S = size / 512; g.scale(S, S);
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 20; g.shadowOffsetY = 8;
    const nOuter = 8;
    for (let i = 0; i < nOuter; i++) {
      g.save(); g.rotate(i * TAU / nOuter);
      const L = 234, W = 64;
      petalPath(g, L, W);
      const gr = g.createLinearGradient(0, 0, 0, L);
      gr.addColorStop(0, '#a94f08'); gr.addColorStop(.32, '#e89414'); gr.addColorStop(.68, '#ffc93c'); gr.addColorStop(.9, '#ffe98f'); gr.addColorStop(1, '#fff6cf');
      g.fillStyle = gr; g.fill();
      g.shadowColor = 'transparent';
      g.lineWidth = 5; g.strokeStyle = '#571004'; g.stroke();
      g.beginPath(); g.moveTo(0, 34); g.quadraticCurveTo(12, L * .5, 0, L - 22);
      g.lineWidth = 3; g.strokeStyle = 'rgba(110,42,4,.55)'; g.stroke();
      g.beginPath(); g.moveTo(-W * .5, L * .26); g.quadraticCurveTo(-W * .62, L * .56, -W * .16, L * .82);
      g.lineWidth = 6; g.strokeStyle = 'rgba(255,250,215,.55)'; g.lineCap = 'round'; g.stroke();
      g.restore();
    }
    const nIn = 8;
    for (let i = 0; i < nIn; i++) {
      g.save(); g.rotate((i + .5) * TAU / nIn);
      const L = 130, W = 46;
      petalPath(g, L, W);
      const gr = g.createLinearGradient(0, 0, 0, L);
      gr.addColorStop(0, '#7a0b06'); gr.addColorStop(.45, '#d11f16'); gr.addColorStop(.82, '#f24a2c'); gr.addColorStop(1, '#ff8a5c');
      g.fillStyle = gr; g.fill();
      g.lineWidth = 4.5; g.strokeStyle = '#f2b92e'; g.stroke();
      g.beginPath(); g.moveTo(0, 28); g.lineTo(0, L - 22);
      g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,224,160,.55)'; g.stroke();
      g.restore();
    }
    const cg = g.createRadialGradient(-14, -16, 4, 0, 0, 56);
    cg.addColorStop(0, '#fff8d6'); cg.addColorStop(.5, '#f4bd2a'); cg.addColorStop(1, '#8f4a08');
    g.beginPath(); g.arc(0, 0, 54, 0, TAU); g.fillStyle = cg; g.fill();
    g.lineWidth = 5; g.strokeStyle = '#571004'; g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12, x = Math.cos(a) * 34, y = Math.sin(a) * 34;
      g.beginPath(); g.arc(x, y, 6.5, 0, TAU); g.fillStyle = '#ffe89a'; g.fill();
      g.lineWidth = 2.2; g.strokeStyle = '#7a0b06'; g.stroke();
      g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fillStyle = '#b0160c'; g.fill();
    }
    const rg = g.createRadialGradient(-5, -6, 1, 0, 0, 17);
    rg.addColorStop(0, '#ffb090'); rg.addColorStop(.5, '#e02a1e'); rg.addColorStop(1, '#6e0c06');
    g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fillStyle = rg; g.fill();
    g.lineWidth = 3.5; g.strokeStyle = '#f2b92e'; g.stroke();
    return c;
  }

  function leafSprite(w, pal) {
    const c = mk(w, w * 1.42), g = c.getContext('2d');
    g.translate(c.width / 2, c.height - 12); const S = w / 240; g.scale(S, S);
    const L = 320, W = 86;
    g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
    g.beginPath(); g.moveTo(0, 0);
    g.bezierCurveTo(W * 1.28, -L * .22, W * 1.05, -L * .72, 0, -L);
    g.bezierCurveTo(-W * 1.05, -L * .72, -W * 1.28, -L * .22, 0, 0);
    g.closePath();
    const gr = g.createLinearGradient(-W, 0, W, 0);
    gr.addColorStop(0, pal.dark); gr.addColorStop(.42, pal.mid); gr.addColorStop(.7, pal.light); gr.addColorStop(1, pal.mid);
    g.fillStyle = gr; g.fill();
    g.shadowColor = 'transparent';
    g.lineWidth = 5; g.strokeStyle = pal.edge; g.stroke();
    g.beginPath(); g.moveTo(0, -8); g.lineTo(0, -L + 24);
    g.lineWidth = 5; g.strokeStyle = pal.vein; g.stroke();
    g.lineWidth = 3; g.strokeStyle = pal.vein;
    for (let i = 1; i <= 5; i++) {
      const y = -L * .12 * i - 10, wv = W * .78 * (1 - i / 7.5);
      g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(wv * .55, y - 10, wv, y - 32); g.stroke();
      g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(-wv * .55, y - 10, -wv, y - 32); g.stroke();
    }
    g.beginPath(); g.moveTo(-W * .5, -L * .3); g.quadraticCurveTo(-W * .56, -L * .6, -W * .14, -L * .82);
    g.lineWidth = 7; g.strokeStyle = 'rgba(255,250,220,.3)'; g.lineCap = 'round'; g.stroke();
    return c;
  }

  function curlSprite(size) {
    const c = mk(size, size), g = c.getContext('2d');
    g.translate(size / 2, size / 2); const S = size / 360; g.scale(S, S);
    const maxT = 3.25 * Math.PI;
    const pts = [];
    for (let th = 0; th <= maxT; th += 0.08) {
      const k = th / maxT;
      const r = 158 * Math.pow(1 - k, 1.15) + 8;
      pts.push([Math.cos(th) * r, Math.sin(th) * r, k]);
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1, k1] = pts[i], [x2, y2] = pts[i + 1];
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
      g.lineWidth = 20 * Math.pow(1 - k1, .85) + 4;
      g.strokeStyle = '#6b2a05'; g.stroke();
    }
    g.shadowColor = 'transparent';
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1, k1] = pts[i], [x2, y2] = pts[i + 1];
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
      g.lineWidth = 15 * Math.pow(1 - k1, .85) + 2;
      g.strokeStyle = k1 < .5 ? '#e8a017' : '#ffc63a'; g.stroke();
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1, k1] = pts[i], [x2, y2] = pts[i + 1];
      g.beginPath(); g.moveTo(x1 - 2.5, y1 - 2.5); g.lineTo(x2 - 2.5, y2 - 2.5);
      g.lineWidth = 3.2 * Math.pow(1 - k1, .8) + .6;
      g.strokeStyle = 'rgba(255,244,200,.75)'; g.stroke();
    }
    const rg = g.createRadialGradient(-3, -4, 1, 0, 0, 12);
    rg.addColorStop(0, '#ffb090'); rg.addColorStop(.5, '#e02a1e'); rg.addColorStop(1, '#6e0c06');
    g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fillStyle = rg; g.fill();
    return c;
  }

  function berrySprite(size) {
    const c = mk(size, size), g = c.getContext('2d');
    g.translate(size / 2, size / 2); const S = size / 200; g.scale(S, S);
    g.lineCap = 'round';
    [[-34, -22, 40], [36, -18, 38]].forEach(([bx, by, r]) => {
      g.beginPath(); g.moveTo(0, 70); g.quadraticCurveTo(bx * .4, 10, bx, by + r * .5);
      g.lineWidth = 7; g.strokeStyle = '#b46a0c'; g.stroke();
    });
    g.beginPath(); g.moveTo(0, 78); g.lineTo(0, 10); g.lineWidth = 9; g.strokeStyle = '#c97a10'; g.stroke();
    const berries = [[-34, -24, 42], [36, -20, 40], [2, 20, 46]];
    for (const [bx, by, r] of berries) {
      const rg = g.createRadialGradient(bx - r * .32, by - r * .38, r * .08, bx, by, r * 1.05);
      rg.addColorStop(0, '#ffb59c'); rg.addColorStop(.28, '#f0442c'); rg.addColorStop(.72, '#c21a12'); rg.addColorStop(1, '#6b0a05');
      g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fillStyle = rg; g.fill();
      g.lineWidth = 4; g.strokeStyle = '#4d0703'; g.stroke();
      g.beginPath(); g.ellipse(bx - r * .34, by - r * .38, r * .26, r * .15, -0.6, 0, TAU);
      g.fillStyle = 'rgba(255,246,225,.85)'; g.fill();
      g.beginPath(); g.arc(bx + r * .36, by + r * .32, r * .12, 0, TAU);
      g.fillStyle = 'rgba(255,214,120,.55)'; g.fill();
    }
    return c;
  }

  function glowSprite(size) {
    const c = mk(size, size), g = c.getContext('2d');
    const rg = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    rg.addColorStop(0, 'rgba(255,236,170,1)'); rg.addColorStop(.25, 'rgba(255,196,70,.75)'); rg.addColorStop(.6, 'rgba(255,140,30,.22)'); rg.addColorStop(1, 'rgba(255,120,20,0)');
    g.fillStyle = rg; g.fillRect(0, 0, size, size);
    return c;
  }

  function blurOf(spr, r) {
    const c = mk(spr.width / 2, spr.height / 2), g = c.getContext('2d');
    g.filter = 'blur(' + r + 'px)';
    g.drawImage(spr, 0, 0, c.width, c.height);
    return c;
  }

  let SPR = null;
  function sprites() {
    if (SPR) return SPR;
    const flower = flowerSprite(512);
    const leafG = leafSprite(240, { dark: '#124a22', mid: '#2c8a48', light: '#8fd88a', vein: '#d6f0b0', edge: '#0c3316' });
    const leafY = leafSprite(240, { dark: '#8a4a08', mid: '#e09a16', light: '#ffe07a', vein: '#fff3c4', edge: '#571004' });
    const curl = curlSprite(360);
    const berry = berrySprite(200);
    const glow = glowSprite(64);
    const defs = { flower, leafG, leafY, curl, berry };
    const out = {};
    for (const k in defs) {
      out[k] = { img: defs[k], blur: blurOf(defs[k], 5), w: defs[k].width, h: defs[k].height };
    }
    out.glow = { img: glow, blur: glow, w: glow.width, h: glow.height };
    SPR = out;
    return SPR;
  }

  /* мировая величина спрайта в vmin (ширина) */
  const WORLD = { flower: 30, leafG: 14, leafY: 14, curl: 18, berry: 9 };

  const BIG = [
    ['flower', 10, 12, 30, 1.0, 0.0, 0.045],
    ['leafG', 15, 16, 15, 0.95, 0.55, 0.0],
    ['leafY', 5, 17, 13, 0.9, -0.75, 0.0],
    ['leafG', 18, 9, 12, 0.85, 1.75, 0.0],
    ['curl', -3, 4, 17, 0.8, 0.2, 0.12],
    ['curl', 22, 20, 13, 0.9, 2.0, -0.1],
    ['berry', 0, 21, 8, 0.85, 0.0, 0.06],
    ['leafY', -6, 13, 10, 0.75, -1.8, 0.0],
    ['flower', 24, -2, 13, 0.7, 0.4, -0.06],
    ['berry', 25, 11, 6, 0.7, 1.0, 0.08]
  ];
  const MED = [
    ['curl', 6, 8, 16, 0.8, 0.3, 0.11],
    ['leafG', 10, 12, 13, 0.85, 0.8, 0.0],
    ['leafY', 3, 12, 11, 0.8, -0.6, 0.0],
    ['berry', 11, 3, 7, 0.75, 0.4, 0.07],
    ['flower', -2, -1, 11, 0.65, 0.0, -0.05]
  ];

  function buildScene(lite, seed) {
    const R = mulberry(seed || 7);
    const parts = [];
    const anchors = lite
      ? [
          { fx: 0.02, fy: -0.04, sx: 1, sy: 1, k: 0.72, tpl: BIG },
          { fx: 0.98, fy: -0.04, sx: -1, sy: 1, k: 0.72, tpl: BIG },
          { fx: 0.5, fy: 0.5, sx: 1, sy: 1, k: 2.3, tpl: [['flower', 0, 0, 34, 0.42, 0.2, 0.02]], center: true }
        ]
      : [
          { fx: 0.0, fy: 0.0, sx: 1, sy: 1, k: 1.0, tpl: BIG },
          { fx: 1.0, fy: 0.0, sx: -1, sy: 1, k: 1.0, tpl: BIG },
          { fx: 0.0, fy: 1.0, sx: 1, sy: -1, k: 0.82, tpl: BIG },
          { fx: 1.0, fy: 1.0, sx: -1, sy: -1, k: 0.82, tpl: BIG },
          { fx: 0.0, fy: 0.52, sx: 1, sy: 1, k: 0.6, tpl: MED },
          { fx: 1.0, fy: 0.52, sx: -1, sy: 1, k: 0.6, tpl: MED },
          { fx: 0.5, fy: 0.5, sx: 1, sy: 1, k: 2.0, tpl: [['flower', 0, 0, 34, 0.42, 0.25, 0.02]], center: true }
        ];
    for (const a of anchors) {
      for (const [type, x, y, world, z, rot, spin] of a.tpl) {
        parts.push({
          type, anchor: a, ox: x, oy: y, world, z, rot, spin,
          ph: R() * TAU, alpha: a.center ? (lite ? 0.32 : 0.42) : (0.72 + z * 0.28)
        });
      }
    }
    const floaters = [];
    const nf = lite ? 7 : 16;
    const types = ['berry', 'leafY', 'leafG', 'curl', 'flower', 'berry', 'leafY'];
    for (let i = 0; i < nf; i++) {
      const t = types[Math.floor(R() * types.length)];
      const z = 0.35 + R() * 0.45;
      floaters.push({
        type: t, fx: R(), fy: R(), world: t === 'flower' ? 9 + R() * 6 : t === 'curl' ? 8 + R() * 5 : 5 + R() * 5,
        z, rot: R() * TAU, spin: (R() - .5) * 0.35, ph: R() * TAU,
        vx: (R() - .5) * 2.2, vy: -(0.35 + R() * 0.9), alpha: 0.3 + R() * 0.28
      });
    }
    const dust = [];
    const nd = lite ? 28 : 64;
    for (let i = 0; i < nd; i++) dust.push({
      fx: R(), fy: R(), r: 0.35 + R() * 0.9, vy: -(0.6 + R() * 1.6), vx: (R() - .5) * 0.7,
      ph: R() * TAU, sp: 0.6 + R() * 1.8, z: 0.3 + R() * 0.8
    });
    return { parts, floaters, dust };
  }

  function mount(canvas, opts) {
    opts = opts || {};
    const lite = !!opts.lite;
    const fps = opts.fps || (lite ? 30 : 0);
    const ctx = canvas.getContext('2d', { alpha: true });
    const SPR = sprites();
    const scene = buildScene(lite, opts.seed || 11);
    let W = 0, H = 0, vmin = 1, dpr = 1, raf = 0, last = 0, t = 0, running = true;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.35);
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      W = w; H = h; vmin = Math.min(w, h) / 100;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawSprite(name, x, y, wpx, rot, alpha, blur) {
      const s = SPR[name];
      const hpx = wpx * s.h / s.w;
      const img = blur ? s.blur : s.img;
      ctx.globalAlpha = alpha;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(rot);
      if (name === 'leafG' || name === 'leafY') ctx.drawImage(img, -wpx / 2, -hpx + wpx * 0.03, wpx, hpx);
      else ctx.drawImage(img, -wpx / 2, -hpx / 2, wpx, hpx);
      ctx.restore();
    }

    function frame(now) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      if (fps && now - last < 1000 / fps - 2) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now; t += dt;

      const Wv = W / vmin, Hv = H / vmin;
      ctx.clearRect(0, 0, W, H);

      const camX = Math.sin(t * 0.11) * 1.3 + Math.sin(t * 0.23 + 1) * 0.5;
      const camY = Math.cos(t * 0.09) * 0.9 + Math.sin(t * 0.19) * 0.4;
      const zoom = 1 + 0.03 * Math.sin(t * 0.17) + 0.01 * Math.sin(t * 0.41);
      const proj = (x, y, z) => {
        const k = 0.84 + 0.16 * z;
        return [
          W / 2 + ((x - Wv / 2) * k * zoom + camX * (z - 0.5) * 2.2) * vmin,
          H / 2 + ((y - Hv / 2) * k * zoom + camY * (z - 0.5) * 1.8) * vmin
        ];
      };

      const items = [];
      for (const p of scene.parts) {
        const a = p.anchor;
        const wx = a.fx * Wv + p.ox * a.sx * a.k;
        const wy = a.fy * Hv + p.oy * a.sy * a.k;
        items.push({ p, x: wx, y: wy, world: p.world * a.k, alpha: p.alpha, flip: a.sx * a.sy });
      }
      for (const f of scene.floaters) {
        f.fx += f.vx * dt / Wv; f.fy += f.vy * dt / Hv;
        if (f.fy < -0.15) { f.fy = 1.15; f.fx = Math.random(); }
        if (f.fx < -0.15) f.fx = 1.15; else if (f.fx > 1.15) f.fx = -0.15;
        items.push({ p: f, x: f.fx * Wv, y: f.fy * Hv, world: f.world, alpha: f.alpha, flip: 1 });
      }
      items.sort((a, b) => a.p.z - b.p.z);

      for (const it of items) {
        const p = it.p;
        const [sx, sy] = proj(it.x, it.y, p.z);
        const breathe = 1 + 0.055 * Math.sin(t * 0.7 + p.ph);
        const depth = 0.8 + 0.2 * p.z;
        const wpx = it.world * vmin * depth * zoom * breathe;
        const rot = (p.rot + p.spin * t + 0.08 * Math.sin(t * 0.55 + p.ph)) * it.flip;
        drawSprite(p.type, sx, sy, wpx, rot, it.alpha * (0.86 + 0.14 * Math.sin(t * 1.1 + p.ph)), p.z < 0.6);
      }

      /* золотая пыль */
      ctx.globalCompositeOperation = 'lighter';
      for (const d of scene.dust) {
        d.fx += d.vx * dt / Wv; d.fy += d.vy * dt / Hv;
        if (d.fy < -0.03) { d.fy = 1.03; d.fx = Math.random(); }
        if (d.fx < -0.03) d.fx = 1.03; else if (d.fx > 1.03) d.fx = -0.03;
        const [sx, sy] = proj(d.fx * Wv, d.fy * Hv, d.z);
        const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * d.sp + d.ph), 2);
        const r = d.r * (0.7 + 0.5 * d.z) * vmin * 2.6;
        ctx.globalAlpha = tw * 0.75;
        ctx.drawImage(SPR.glow.img, sx - r, sy - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    resize();
    addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => {
      running = !document.hidden;
      if (running) { last = 0; raf = requestAnimationFrame(frame); }
      else cancelAnimationFrame(raf);
    });
    raf = requestAnimationFrame(frame);
    return { stop() { running = false; cancelAnimationFrame(raf); removeEventListener('resize', resize); } };
  }

  /* ---------- вращающаяся мандала для сцены мешка ---------- */
  function mountMandala(canvas) {
    const ctx = canvas.getContext('2d');
    const SPR = sprites();
    let W = 0, H = 0, vmin = 1, dpr = 1, raf = 0, running = false, t = 0, last = 0;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      vmin = Math.min(W, H) / 100;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const sparks = [];
    for (let i = 0; i < 46; i++) sparks.push({ a: Math.random() * TAU, r: 20 + Math.random() * 40, sp: (Math.random() - .5) * 0.25, ph: Math.random() * TAU, s: 0.3 + Math.random() * 0.8 });
    function frame(now) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H * 0.47;
      /* вращающиеся розетки */
      const fl = SPR.flower;
      const drawRot = (spr, x, y, size, rot, alpha) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha;
        ctx.drawImage(spr.img, -size / 2, -size / 2, size, size); ctx.restore();
      };
      drawRot(fl, cx, cy, 78 * vmin, t * 0.12, 0.32);
      drawRot(fl, cx, cy, 54 * vmin, -t * 0.2 + 0.4, 0.22);
      const ringR = 34 * vmin, n = 10;
      for (let i = 0; i < n; i++) {
        const a = i * TAU / n + t * 0.22;
        const x = cx + Math.cos(a) * ringR, y = cy + Math.sin(a) * ringR;
        const size = (6 + 2 * Math.sin(t * 1.3 + i)) * vmin;
        drawRot(SPR.curl, x, y, size, a * 2 + t * 0.5, 0.55);
      }
      /* искры по кругу */
      ctx.globalCompositeOperation = 'lighter';
      for (const s of sparks) {
        s.a += s.sp * dt; s.r += 1.5 * dt;
        if (s.r > 60) s.r = 18 + Math.random() * 6;
        const x = cx + Math.cos(s.a) * s.r * vmin, y = cy + Math.sin(s.a) * s.r * vmin * 0.9;
        const rr = s.s * vmin * 2.2 * (0.6 + 0.4 * Math.sin(t * 2 + s.ph));
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + s.ph);
        ctx.drawImage(SPR.glow.img, x - rr, y - rr, rr * 2, rr * 2);
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    resize(); addEventListener('resize', resize);
    return {
      start() { if (running) return; running = true; last = 0; resize(); raf = requestAnimationFrame(frame); },
      stop() { running = false; cancelAnimationFrame(raf); }
    };
  }

  window.Khokhloma = { mount, mountMandala, sprites };
})();
