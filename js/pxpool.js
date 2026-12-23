'use strict';
/* ===== HADIS 彼世歸途 — 地上的岩漿、鬼火、泥沼 =====
   用和場景同樣大小的像素畫：表面有一塊塊浮動的硬殼、亮的裂縫、會破的泡泡，不是一團漸層。每種半徑算八格循環播放，算過的留著。 */
const POOL = (function () {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, FL = Math.floor, C = new Map(), hx = h => (0xff000000 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0;
  const h2 = (a, b, s) => { let v = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(s, 69069) | 0; v = Math.imul(v ^ v >>> 13, 1274126177); return ((v ^ v >>> 16) >>> 0) / 4294967296; }, sm = t => t * t * (3 - 2 * t);
  const noise = (x, y, s) => { const i = FL(x), j = FL(y), u = sm(x - i), v = sm(y - j); return (h2(i, j, s) * (1 - u) + h2(i + 1, j, s) * u) * (1 - v) + (h2(i, j + 1, s) * (1 - u) + h2(i + 1, j + 1, s) * u) * v; };
  const P = {
    lava: { p: ['#1e0606', '#4a0e08', '#8a1e0a', '#cc3e0c', '#f46a12', '#ff9a22', '#ffc844', '#fff0a0'].map(hx), crust: ['#2a0a08', '#44130c'].map(hx), bub: '#fff6c8' },
    ghost: { p: ['#04140c', '#0a2c1a', '#12482a', '#1e6e3e', '#34985a', '#64c884', '#a8f0b4', '#f0fff0'].map(hx), crust: ['#06180e', '#0c2a18'].map(hx), bub: '#d8ffe0' },
    bog: { p: ['#120a1c', '#22162f', '#342344', '#4a345e', '#664a80', '#886aa8', '#b496d4', '#e0ccf4'].map(hx), crust: ['#1a1026', '#281a38'].map(hx), bub: '#d8c0f0' }
  };
  function frame(kind, R, v, f) {
    const k = kind + R + '|' + v + '|' + f; let s = C.get(k); if (s) return s; if (C.size > 420) C.clear(); const m = P[kind], n = R * 2 + 5, o = R + 2, a = f / 8 * Math.PI * 2, dx = Math.cos(a) * 0.55, dy = Math.sin(a) * 0.55; s = mk(n, n); const x = s.getContext('2d'), im = x.createImageData(n, n), d = new Uint32Array(im.data.buffer);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const X = i - o, Y = j - o, an = Math.atan2(Y, X), e = R * (0.95 + Math.sin(an * 5 + v * 2) * 0.03 + Math.sin(an * 3 - v + a) * 0.03), q = Math.hypot(X, Y); if (q > e + 0.5) continue; const rim = e - q;
      const n1 = noise(i / 6.4 + v * 9 + dx, j / 5.2 + dy, 3) * 0.66 + noise(i / 2.9 + v * 5 - dx, j / 2.5 - dy, 8) * 0.34, cr = n1 - 0.52 - Math.min(0.16, rim / R * 0.24) + 0.08, heat = 1 - q / e;
      let c; if (rim < 1.1) c = m.p[0]; else if (rim < 2.4) c = m.p[1]; else if (rim < 3.6 && cr <= 0) c = m.p[2]; else if (cr > 0.05) c = m.crust[(i + j) & 1 && cr < 0.1 ? 1 : 0]; else if (cr > 0) c = m.p[2]; else { const l = 3.2 + heat * 2 + (-cr) * 9 + ((i + j) & 1) * 0.35; c = m.p[Math.max(3, Math.min(7, FL(l)))]; } d[j * n + i] = c;
    }
    x.putImageData(im, 0, 0); for (let b = 0; b < Math.max(2, R / 6); b++) { const u = (f / 8 + h2(b, v, 5)) % 1, an = h2(b, v, 1) * 6.28, q = h2(b, v, 2) * R * 0.66, X = Math.round(o + Math.cos(an) * q), Y = Math.round(o + Math.sin(an) * q), r = u < 0.7 ? 1 + FL(u * 2.4) : 3; x.fillStyle = m.bub; if (u < 0.7) { x.fillRect(X - r + 1, Y - r, r * 2 - 1, 1); x.fillRect(X - r, Y - r + 1, 1, Math.max(1, r)); } else if (u < 0.86) { x.fillRect(X - 3, Y, 1, 1); x.fillRect(X + 3, Y, 1, 1); x.fillRect(X, Y - 3, 1, 1); x.fillRect(X, Y + 3, 1, 1); } }
    C.set(k, s); return s;
  }
  /* 鬼火：水面上竄著幾簇火苗 */
  const TG = {}, tongue = (f, h) => TG[f + '|' + h] || (TG[f + '|' + h] = DGA.sprite(22, h + 12, part => part(g => { const w = Math.sin(f / 4 * 6.28), w2 = Math.sin(f / 4 * 6.28 + 2); for (const [dx, k, r] of [[-3, 0.6, 2], [3, 0.55, 1.9], [0, 1, 2.8]]) g.flame(DGA.bez([dx, 0], [dx * 1.2, -h * k * 0.5], [dx + (dx < 0 ? w : w2) * 2, -h * k], 7, r, 0.5), FIG.F.green, { amb: 0.94 }); }, { flat: true, line: '#0c4a24' })));
  return {
    draw(c, l, a, kind) {
      const K = PX.K, R = Math.max(4, Math.round(l.r * K)), v = Math.abs(FL(l.x * 0.37 + l.y * 0.21)) % 3, f = FL(G.t * 6 + v) % 8, s = frame(kind, R, v, f), n = s.width, X = Math.round(l.x * K), Y = Math.round(l.y * K), sm0 = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.globalAlpha = a * (kind === 'bog' ? 0.86 : 1); c.drawImage(s, (X - (n >> 1)) / K, (Y - (n >> 1)) / K, n / K, n / K);
      if (kind === 'ghost') for (let i = 0; i < 5; i++) { const an = i * 2.51 + l.x * 0.1, im = tongue(FL(G.t * 9 + i * 1.7) & 3, Math.max(8, Math.round(R * (0.7 + (i % 3) * 0.22)))), px = X + Math.round(Math.cos(an) * R * 0.55), py = Y + Math.round(Math.sin(an) * R * 0.5) + 3; c.drawImage(im, (px - (im.width >> 1)) / K, (py - im.height + 5) / K, im.width / K, im.height / K); }
      c.globalAlpha = 1; c.imageSmoothingEnabled = sm0;
    }
  };
})();
