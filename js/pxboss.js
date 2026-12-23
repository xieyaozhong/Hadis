'use strict';
/* ===== HADIS 彼世歸途 — 像素首領 =====
   三名首領不用放大的小圖，而是以原尺寸逐格繪製：每個部位（披風、腿、胸甲、肩甲、手臂、頭……）各畫在自己的圖層，
   先各自做受光（左上亮、右下暗、中間以棋盤格過渡）與描邊，再疊成一格。姿勢與動作格在第一次用到時才畫，之後快取。 */
const PB = (function () {
  const INK = '#15101c', mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /* 畫筆：原點在腳底中央，y 向上為負；所有形狀都不做反鋸齒 */
  /* 縮小重畫：DS 不是 1 的時候，同一套座標按比例縮小後再落到像素上（不是把圖縮小，線條才不會糊掉） */
  let DS = 1; const small = (z, fn) => (...a) => { const o = DS; DS = o * z; try { return fn(...a); } finally { DS = o; } };
  /* 人型首領的大小：以前比主角高三、四倍，現在約兩倍，巴羅爾是巨人所以再大一點 */
  const BZ = { dullahan: 0.84, queen: 0.7, beowulf: 0.78, balor: 0.8, cethlenn: 0.7 };
  function pen(w, h, dx, dy) { const z = DS; if (z === 1) return pen0(w, h, dx, dy); const q = pen0(Math.round(w * z), Math.round(h * z), Math.round((dx || 0) * z), Math.round((dy || 0) * z)), o = scl(q, z); o.c = q.c; o.ox = q.ox; o.oy = q.oy; o.z = z; return o; }
  function scl(q, S) { const Z = v => v * S, o = {
      r(X, Y, W, H, c) { q.r(Z(X), Z(Y), Math.max(1, Math.round(W * S)), Math.max(1, Math.round(H * S)), c); return o; }, d(X, Y, c) { q.r(Z(X), Z(Y), 1, 1, c); return o; },
      e(cx, cy, rx, ry, c) { q.e(Z(cx), Z(cy), rx * S, ry * S, c); return o; }, p(pts, c) { q.p(pts.map(v => [Z(v[0]), Z(v[1])]), c); return o; },
      l(a, b, c2, d, col, t) { q.l(Z(a), Z(b), Z(c2), Z(d), col, Math.max(1, Math.round((t || 1) * S))); return o; }, cut(X, Y, W, H) { q.cut(Z(X), Z(Y), Math.round(W * S), Math.round(H * S)); return o; } }; return o; }
  function pen0(w, h, dx, dy) {
    const c = mk(w, h), x0 = c.getContext('2d', { willReadFrequently: true }), ox = (w >> 1) + (dx || 0), oy = h - 5 + (dy || 0), R = Math.round, bb = c.bb = [w, h, 0, 0];
    const x = { set fillStyle(v) { x0.fillStyle = v; }, fillRect(a, b, m, n) { x0.fillRect(a, b, m, n); if (a < bb[0]) bb[0] = a; if (b < bb[1]) bb[1] = b; if (a + m > bb[2]) bb[2] = a + m; if (b + n > bb[3]) bb[3] = b + n; }, clearRect(a, b, m, n) { x0.clearRect(a, b, m, n); } };   // 記下畫到的範圍，受光與描邊只處理那一塊
    const p = { c, ox, oy, z: 1,
      r(X, Y, W, H, col) { x.fillStyle = col; x.fillRect(ox + R(X), oy + R(Y), R(W), R(H)); return p; },
      d(X, Y, col) { return p.r(X, Y, 1, 1, col); },
      e(cx, cy, rx, ry, col) { x.fillStyle = col; for (let j = -Math.ceil(ry); j <= Math.ceil(ry); j++) { const q = 1 - j * j / (ry * ry + 0.01); if (q < 0) continue; const hw = R(rx * Math.sqrt(q)); x.fillRect(ox + R(cx) - hw, oy + R(cy) + j, hw * 2 + 1, 1); } return p; },
      p(pts, col) {
        x.fillStyle = col; let y0 = 1e9, y1 = -1e9; for (const q of pts) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
        for (let Y = R(y0); Y <= R(y1); Y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= Y && b[1] > Y) || (b[1] <= Y && a[1] > Y)) xs.push(a[0] + (Y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) x.fillRect(ox + R(xs[i]), oy + Y, Math.max(1, R(xs[i + 1]) - R(xs[i]) + 1), 1); }
        return p; },
      l(x0, y0, x1, y1, col, t) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), k = t || 1; x.fillStyle = col; for (let i = 0; i <= n; i++) x.fillRect(ox + R(x0 + (x1 - x0) * i / n - (k - 1) / 2), oy + R(y0 + (y1 - y0) * i / n - (k - 1) / 2), k, k); return p; },
      cut(X, Y, W, H) { x.clearRect(ox + R(X), oy + R(Y), W, H); return p; }
    };
    return p;
  }
  /* 受光與描邊：左上邊緣提亮、右下邊緣壓暗，第二圈用棋盤格過渡 */
  function finish(c, o) {
    o = o || {}; const b = c.bb || [0, 0, c.width, c.height], bx = Math.max(0, b[0] - 2), by = Math.max(0, b[1] - 2), x = c.getContext('2d'), w = Math.min(c.width, b[2] + 2) - bx, h = Math.min(c.height, b[3] + 2) - by; if (w <= 0 || h <= 0) return c;
    const im = x.getImageData(bx, by, w, h), p = im.data, src = new Uint8ClampedArray(p);
    const S = (i, j) => i >= 0 && j >= 0 && i < w && j < h && src[(j * w + i) * 4 + 3] > 128, mul = (i, j, k) => { const q = (j * w + i) * 4, a = k > 1 ? 16 : 0; p[q] = src[q] * k + a; p[q + 1] = src[q + 1] * k + a; p[q + 2] = src[q + 2] * k + a * 0.8; };
    if (!o.flat) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!S(i, j)) continue;
      const dk = !S(i + 1, j) || !S(i, j + 1), lit = !S(i - 1, j) || !S(i, j - 1), dk2 = !S(i + 2, j) || !S(i, j + 2) || !S(i + 1, j + 1), lit2 = !S(i - 2, j) || !S(i, j - 2) || !S(i - 1, j - 1);
      if (dk) mul(i, j, 0.6); else if (lit) mul(i, j, 1.32); else if (dk2 && (i + j) % 2) mul(i, j, 0.78); else if (lit2 && (i + j) % 2 === 0) mul(i, j, 1.15); }
    x.putImageData(im, bx, by);
    if (!o.noLine) { const add = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!S(i, j) && (S(i - 1, j) || S(i + 1, j) || S(i, j - 1) || S(i, j + 1))) add.push(i, j); x.fillStyle = o.line || INK; for (let k = 0; k < add.length; k += 2) x.fillRect(bx + add[k], by + add[k + 1], 1, 1); }
    return c;
  }
  function stack(W, H, build) {                             // build(part)：part(畫法, 選項, 位移x, 位移y) 依序疊上去
    const out = mk(Math.round(W * DS), Math.round(H * DS)), x = out.getContext('2d'), meta = {};
    build((fn, o, dx, dy) => { const q = pen(W, H, dx, dy); fn(q); x.globalAlpha = o && o.alpha || 1; x.drawImage(finish(q.c, o), 0, 0); x.globalAlpha = 1; }, meta);
    if (DS !== 1) for (const k in meta) meta[k] = Array.isArray(meta[k]) ? meta[k].map(v => Array.isArray(v) ? v.map(q => q * DS) : v * DS) : typeof meta[k] === 'number' ? meta[k] * DS : meta[k];
    out.meta = meta; return out;
  }
  const mask = src => { const c = mk(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return c; };
  const FLAT = { flat: true, noLine: true }, GLOW = { flat: true, line: '#1c5a2c' };
  const A1 = '#2e2840', A2 = '#3d3556', A3 = '#5a4f78', TR = '#9a8ab4', RED = '#8a1a2c', RED2 = '#5a0e1c', BONE = '#e8e2d0', G1 = '#2f9a46', G2 = '#8dff9a', G3 = '#f0ffd8', GOLD = '#f2c14a', GOLD2 = '#b8862a';

  /* ---------- 無頭騎士杜拉漢 ---------- */
  function soulFire(q, x, y, f) { q.e(x, y - 4 - (f & 1), 3.6, 5.5, G1).e(x + 0.5, y - 3, 2.3, 3.8, G2).e(x + 0.5, y - 2, 1, 2, G3).d(x - 2 + f % 3, y - 11 - f, G2).d(x + 3 - (f & 1), y - 9 - (f * 2) % 5, G1).d(x + 1, y - 12 - (f * 3) % 4, G1); }
  /* 上半身（站立與騎乘共用）：pose 決定持劍手的位置，回傳手的座標 */
  function knightTop(part, f, p, B, dx, dy) {               // p：姿勢參數（hf 持劍手、hh 提頭的手、nh 頭正飛在外面）
    const hand = p.hf, hh = p.hh, limb = (q, sx, sy, h, c, out) => { const ex = (sx + h[0]) / 2 + out, ey = (sy + h[1]) / 2 + (h[1] < sy - 8 ? 0 : 3); q.l(sx, sy, ex, ey, c, 6).l(ex, ey, h[0], h[1], c, 5); };
    part(q => { q.e(-11, -37 + B, 3, 5, A1); limb(q, -11, -36 + B, [hh[0], hh[1] + B], A1, -2); q.e(hh[0], hh[1] + B, 2.6, 2.6, A3); }, null, dx, dy);              // 提頭的那隻手
    if (!p.nh) {
      const X = hh[0], Y = hh[1] + 25;
      part(q => { q.l(X, Y - 23 + B, X, Y - 20 + B, '#2a2630').l(X + 1, Y - 23 + B, X + 2, Y - 20 + B, '#2a2630').e(X, Y - 15 + B, 4.6, 4.8, '#cdd6b8').r(X - 3, Y - 13 + B, 7, 2, '#a9b496').r(X - 3, Y - 20 + B, 7, 2, '#3a3440'); }, null, dx, dy);   // 自己的頭
      part(q => { q.r(X - 2, Y - 16 + B, 2, 2, G2).r(X + 1, Y - 16 + B, 2, 2, G2).r(X - 3, Y - 12 + B, 6, 1, INK).d(X - 2, Y - 12 + B, BONE).d(X, Y - 12 + B, BONE).d(X + 2, Y - 12 + B, BONE); }, FLAT, dx, dy);
    }
    part(q => {                                             // 胸甲
      q.p([[-10, -43 + B], [10, -43 + B], [11, -35 + B], [7, -25 + B], [-6, -25 + B], [-11, -35 + B]], A1).l(-9, -42 + B, 9, -42 + B, TR).l(1, -41 + B, 2, -27 + B, A3).l(-7, -33 + B, -4, -27 + B, A2).l(8, -33 + B, 5, -27 + B, A2).l(-6, -38 + B, 6, -38 + B, A2);
    }, null, dx, dy);
    part(q => { q.d(0, -36 + B, G2).d(2, -35 + B, G2).d(-1, -34 + B, G2).d(1, -33 + B, G2).d(1, -35 + B, G1).d(0, -34 + B, G3); }, FLAT, dx, dy);   // 胸前的符文
    part(q => { q.p([[-8, -26 + B], [8, -26 + B], [10, -18 + B], [-9, -18 + B]], A2).l(-9, -18 + B, 10, -18 + B, TR).l(-3, -25 + B, -4, -19 + B, A1).l(3, -25 + B, 4, -19 + B, A1).r(-8, -27 + B, 16, 2, '#5a4630').r(-1, -28 + B, 4, 4, BONE).d(0, -27 + B, INK).d(2, -27 + B, INK); }, null, dx, dy);   // 裙甲、腰帶、骷髏扣
    part(q => { q.e(0, -45 + B, 6, 3, '#1c1828').l(-6, -46 + B, 6, -46 + B, TR).e(0, -46 + B, 4, 1.5, '#07050a'); }, null, dx, dy);     // 空蕩蕩的領口
    part(q => soulFire(q, 0, -46 + B, f), GLOW, dx, dy);                                                                                // 頸口的鬼火
    part(q => { q.e(-10, -42 + B, 5, 4, A2).p([[-13, -45 + B], [-11, -52 + B], [-9, -45 + B]], A3); }, null, dx, dy);                   // 後肩甲
    part(q => { const h = hand; q.e(11, -37 + B, 3.5, 5, A2); limb(q, 11, -37 + B, [h[0], h[1] + B], A2, h[0] < 4 ? 3 : 1); q.e(h[0], h[1] + B, 3, 3, A3).d(h[0] - 1, h[1] - 1 + B, TR); }, null, dx, dy);   // 持劍手
    part(q => { q.e(10, -42 + B, 6, 5, A3).l(5, -40 + B, 15, -40 + B, TR).p([[8, -46 + B], [11, -54 + B], [13, -46 + B]], A3).p([[13, -45 + B], [16, -50 + B], [16, -44 + B]], A2).d(10, -43 + B, G2); }, null, dx, dy);   // 前肩甲與尖刺
    return [hand[0] + (dx || 0), hand[1] + B + (dy || 0)];
  }
  function dullahanFoot(f, pose, p) {
    return stack(76, 80, (part, meta) => {
      const run = pose === 'run', B = p.dn + (run ? f & 1 : f === 1 || f === 2 ? 1 : 0), wv = Math.round(Math.sin(f * Math.PI / 2) * 2), st = run ? [-4, 0, 4, 0][f] : p.st, cp = p.cp;
      part(q => { q.p([[-11, -43 + B], [5, -43 + B], [3, -22 + B], [-2 - cp, -8 + wv - cp * 0.6], [-9 - cp * 1.3, -3 - wv - cp], [-17 - cp * 1.3, -7 + wv - cp], [-21 - cp, -20 - cp * 0.5], [-16, -36 + B]], RED).l(-12, -38 + B, -15, -9, RED2).l(-6, -36 + B, -8, -7, RED2).l(-17, -30, -19, -12, RED2).cut(-13, -5, 2, 3).cut(-7, -5, 1, 3).cut(-19, -9, 1, 3); });   // 破爛的血紅披風
      const leg = (q, x0, s, dark) => { const c1 = dark ? '#1f1a2c' : A1, c2 = dark ? A2 : A3; q.p([[x0 - 3, -22 + B], [x0 + 4, -22 + B], [x0 + 4 + s, -11], [x0 - 2 + s, -11]], c1).p([[x0 - 2 + s, -11], [x0 + 4 + s, -11], [x0 + 4 + s * 1.6, -2], [x0 - 2 + s * 1.6, -2]], c1).e(x0 + 1 + s, -11.5, 3, 2.6, c2).r(x0 - 3 + s * 1.6, -3, 8, 3, c1).r(x0 + 4 + s * 1.6, -2, 3, 2, c2).l(x0 - 1 + s * 1.3, -8, x0 + 3 + s * 1.3, -8, c2); };
      part(q => leg(q, -5, -st, true)); part(q => leg(q, 3, st, false));
      meta.hand = knightTop(part, f, p, B, 0, 0); meta.top = 60;
    });
  }
  /* 戰馬：黑馬披甲，鬃毛、尾巴與蹄子燒著綠火 */
  const GAIT = { stand: [[0, 12, 0, 24], [0, 12, 0, 24]], gather: [[4, 9, -1, 17], [4, 10, 9, 20]], extend: [[7, 9, 14, 19], [-5, 10, -13, 20]] };
  function horse(part, f, run) {
    const H1 = '#241b32', H2 = '#171022', seq = run ? ['gather', 'stand', 'extend', 'stand'] : ['stand', 'stand', 'stand', 'stand'], B = run ? (f === 0 ? -2 : f === 2 ? -1 : 0) : f === 1 || f === 2 ? 1 : 0, wv = Math.round(Math.sin(f * Math.PI / 2) * 2);
    const leg = (q, hx, hy, g, col) => { const kx = hx + g[0], ky = hy + g[1], fx = hx + g[2], fy = hy + g[3]; q.l(hx, hy - 3, kx, ky, col, 6).e(kx, ky, 3, 3, col).l(kx, ky, fx, fy - 2, col, 4).r(fx - 3, fy - 2, 7, 4, '#0c0812').r(fx - 2, fy - 4, 5, 2, A2); };   // 大腿、膝、脛與蹄；蹄上一圈甲
    const fire = (q, pose, hx, hy) => { const g = GAIT[pose], fx = hx + g[2], fy = hy + g[3]; q.r(fx - 2, fy + 1, 5, 1, G2).d(fx - 3, fy, G1).d(fx + 3, fy - 1 - (f & 1), G1).d(fx, fy - 3 - (f & 1), G2); };
    const pa = seq[(f + 1) % 4], pb = seq[f];
    part(q => { for (let i = 0; i < 4; i++) { const ty = -39 + i * 4 + B, k = (i + f) & 1, tx = -40 - i * 2 + k * 3; q.p([[-24, ty], [tx, ty - 2 + wv * (k ? 1 : -1)], [-26, ty + 5]], G1).p([[-24, ty + 1], [tx + 6, ty + wv * (k ? 1 : -1)], [-25, ty + 4]], G2); } q.d(-42, -30 + B - wv, G1).d(-38, -22 + B + wv, G1).d(-30, -33 + B, G3); }, GLOW);   // 火尾：幾道往後飄的火舌
    part(q => { leg(q, 12, -24 + B, GAIT[pa][0], H2); leg(q, -18, -25 + B, GAIT[pa][1], H2); });                                             // 另一側的腿
    part(q => { q.e(-16, -33 + B, 11, 11, H1).e(0, -31 + B, 18, 11, H1).e(14, -34 + B, 10, 12, H1).p([[8, -43 + B], [21, -38 + B], [29, -54 + B], [21, -62 + B]], H1).l(-20, -27 + B, 14, -24 + B, H2).e(-17, -36 + B, 5, 4, '#33284a'); });   // 軀幹與脖子
    part(q => { q.p([[-13, -42 + B], [4, -43 + B], [5, -29 + B], [-12, -27 + B]], RED).l(-12, -28 + B, 5, -30 + B, GOLD).l(-12, -41 + B, -12, -28 + B, GOLD).d(-4, -35 + B, GOLD).d(-3, -36 + B, GOLD).d(-5, -36 + B, GOLD).d(-4, -37 + B, GOLD); });   // 鞍褥：紅底金邊
    part(q => { q.p([[8, -43 + B], [20, -40 + B], [22, -30 + B], [14, -23 + B], [8, -27 + B]], A2).l(9, -42 + B, 20, -39 + B, TR).l(21, -31 + B, 14, -24 + B, TR).d(15, -33 + B, G2).d(15, -32 + B, G1); });   // 胸甲
    part(q => { q.p([[20, -63 + B], [26, -65 + B], [36, -55 + B], [37, -50 + B], [32, -47 + B], [24, -52 + B]], H1).p([[21, -62 + B], [22, -68 + B], [24, -63 + B]], H1).l(32, -49 + B, 36, -50 + B, H2); });   // 頭與耳朵
    part(q => { q.p([[24, -64 + B], [27, -65 + B], [36, -55 + B], [34, -54 + B]], A3).l(27, -64 + B, 31, -71 + B, BONE).l(28, -64 + B, 31, -70 + B, BONE); });          // 面甲與額角
    part(q => { q.r(28, -58 + B, 2, 2, G2).d(29, -58 + B, G3).d(36, -52 + B, G2).l(33, -50 + B, 13, -43 + B, '#6a5238'); if (run && f % 2 === 0) q.d(38, -53 + B, G1).d(40, -55 + B, G1); }, FLAT);   // 眼、鼻息、韁繩
    part(q => { for (let i = 0; i < 6; i++) { const mx = 21 - i * 2.2, my = -61 + i * 3.6 + B, k = (i + f) & 1; q.p([[mx, my], [mx - 6 - k, my - 3 + k * 2], [mx - 2, my + 4]], G1).p([[mx, my + 1], [mx - 3 - k, my - 1 + k], [mx - 1, my + 3]], G2); } }, GLOW);   // 火鬃
    part(q => { leg(q, 15, -24 + B, GAIT[pb][0], H1); leg(q, -15, -25 + B, GAIT[pb][1], H1); });                                             // 靠近觀者的腿
    part(q => { fire(q, pb, 15, -24 + B); fire(q, pb, -15, -25 + B); fire(q, pa, 12, -24 + B); fire(q, pa, -18, -25 + B); }, FLAT);                                     // 蹄火
    return B;
  }
  function dullahanRide(f, p, run) {
    return stack(112, 104, (part, meta) => {
      const wv = Math.round(Math.sin(f * Math.PI / 2) * 2);
      const B = horse(part, f, run), dx = -2, dy = -21 + B;
      part(q => { q.p([[-11, -43], [4, -43], [1, -27], [-9, -22 + wv], [-20, -24 - wv], [-30, -31 + wv], [-24, -40]], RED).l(-9, -39, -20, -26, RED2).l(-15, -38, -27, -31, RED2).cut(-21, -25, 2, 2).cut(-13, -23, 1, 2); }, null, dx, dy);   // 向後飄的披風
      part(q => { q.p([[-3, -22], [4, -22], [8, -9], [2, -8]], A1).p([[2, -9], [8, -9], [8, 0], [3, 0]], A1).e(5, -9, 3, 2.6, A3).r(2, -1, 8, 3, A1).r(8, 0, 3, 2, A3).l(1, 2, 11, 2, '#6a5238'); }, null, dx, dy);   // 跨在馬側的腿與馬鐙
      const h = knightTop(part, f, p, Math.round(p.dn * 0.5), dx, dy); meta.hand = h; meta.top = 84;
    });
  }
  /* 杜拉漢的巨劍：黑鐵劍身、綠色符文溝、骨質護手（握把在畫布中心） */
  let SWORD = small(BZ.dullahan, () => finish((() => { const q = pen(17, 92, 0, -43); q.p([[-2, -36], [0, -41], [2, -36], [3, -8], [-3, -8]], '#3a3a4c').l(-2, -35, -3, -9, '#8a8aa4').r(-6, -8, 13, 2, BONE).d(-7, -9, BONE).d(7, -9, BONE).r(-1, -6, 3, 7, '#4a321e').e(0, 2, 1.6, 1.6, A3); return q.c; })()))();
  (() => { const x = SWORD.getContext('2d'); x.fillStyle = G1; x.fillRect(8, 11, 1, 26); x.fillStyle = G2; for (let i = 0; i < 5; i++) x.fillRect(8, 13 + i * 5, 1, 2); })();

  /* ---------- 邪眼巴羅爾 ---------- */
  const SK = '#7d5c6e', SK2 = '#5e4354', SK3 = '#96758a', IRON = '#4a4654', FUR = '#3a2a22';
  function balor(f, pose, lid, p) {                            // lid：0 閉、1 半開、2 全開
    return stack(120, 112, (part, meta) => {
      const walk = pose === 'walk', B = p.dn + (walk ? f & 1 : f === 1 || f === 2 ? 1 : 0), st = walk ? [-4, 0, 4, 0][f] : p.st;
      const limb = (q, sx, sy, h, c, out, th) => { const ex = (sx + h[0]) / 2 + out, ey = (sy + h[1]) / 2 + (h[1] < sy - 12 ? 2 : 5); q.l(sx, sy, ex, ey, c, th).e(ex, ey, th / 2, th / 2, c).l(ex, ey, h[0], h[1], c, th - 1); return [ex + (h[0] - ex) * 0.62, ey + (h[1] - ey) * 0.62]; };
      part(q => { const h = [p.hb[0], p.hb[1] + B], w = limb(q, -20, -57 + B, h, SK2, h[0] < -20 ? -4 : -1, 10); q.e(h[0], h[1], 5, 5, SK2).e(w[0], w[1], 5, 4, IRON); });                       // 後臂
      const leg = (q, x0, s, c) => { q.p([[x0 - 6, -26 + B], [x0 + 6, -26 + B], [x0 + 6 + s, -12], [x0 - 5 + s, -12]], c).p([[x0 - 5 + s, -12], [x0 + 6 + s, -12], [x0 + 6 + s * 1.5, -2], [x0 - 5 + s * 1.5, -2]], c).r(x0 - 6 + s * 1.5, -3, 14, 3, '#2a1a22').r(x0 - 5 + s, -15, 11, 3, IRON).p([[x0 + 1 + s, -15], [x0 + 3 + s, -20], [x0 + 5 + s, -15]], BONE); };
      part(q => leg(q, -9, -st, SK2)); part(q => leg(q, 8, st, SK));
      part(q => { q.p([[-17, -32 + B], [17, -32 + B], [20, -18 + B], [12, -14 + B], [4, -19 + B], [-4, -13 + B], [-12, -18 + B], [-19, -16 + B]], FUR).l(-16, -22 + B, -14, -16 + B, '#5a4232').l(-6, -24 + B, -5, -15 + B, '#5a4232').l(6, -24 + B, 7, -17 + B, '#5a4232').l(15, -23 + B, 16, -17 + B, '#5a4232'); });   // 獸皮腰布
      part(q => { q.e(0, -48 + B, 22, 19, SK).e(-9, -54 + B, 9, 7, SK3).e(10, -54 + B, 9, 7, SK3).l(0, -60 + B, 0, -36 + B, SK2).l(-8, -41 + B, 8, -41 + B, SK2).l(-7, -36 + B, 7, -36 + B, SK2).l(-14, -47 + B, -6, -45 + B, SK2).l(14, -47 + B, 6, -45 + B, SK2); });   // 軀幹、胸肌與腹肌
      part(q => { q.l(-15, -57 + B, -9, -50 + B, '#c8a8b8').l(-13, -58 + B, -7, -51 + B, '#c8a8b8').l(8, -44 + B, 14, -40 + B, '#c8a8b8'); q.d(13, -57 + B, RED).d(14, -56 + B, RED).d(15, -57 + B, RED).d(15, -58 + B, RED).d(14, -59 + B, RED).d(12, -58 + B, RED).d(12, -55 + B, RED).d(16, -55 + B, RED); }, FLAT);   // 舊傷與戰紋
      part(q => { q.r(-19, -33 + B, 38, 4, GOLD2).l(-19, -33 + B, 18, -33 + B, GOLD).r(-4, -35 + B, 8, 8, BONE).r(-3, -33 + B, 2, 2, INK).r(1, -33 + B, 2, 2, INK).r(-2, -29 + B, 4, 1, INK); });                // 金腰帶與骷髏扣
      part(q => { q.p([[-11, -80 + B], [-16, -86 + B], [-25, -88 + B], [-29, -82 + B], [-24, -84 + B], [-18, -80 + B], [-13, -74 + B]], '#d8cfb8').p([[11, -80 + B], [16, -86 + B], [25, -88 + B], [29, -82 + B], [24, -84 + B], [18, -80 + B], [13, -74 + B]], '#d8cfb8'); });   // 彎角
      part(q => { q.e(0, -72 + B, 13, 11, SK).e(0, -64 + B, 10, 6, SK).l(-10, -77 + B, 10, -77 + B, SK3).l(-9, -67 + B, -5, -65 + B, SK2).l(9, -67 + B, 5, -65 + B, SK2).d(-1, -66 + B, SK2).d(1, -66 + B, SK2); });   // 頭
      part(q => { q.r(-7, -63 + B, 14, 3 + p.jw, INK); if (p.jw > 2) q.r(-4, -61 + B + (p.jw >> 1), 9, p.jw >> 1, '#8a1a20'); q.d(-6, -63 + B, BONE).d(-3, -63 + B, BONE).d(0, -63 + B, BONE).d(3, -63 + B, BONE).d(5, -63 + B, BONE).r(-7, -65 + B, 2, 4, BONE).r(6, -65 + B, 2, 4, BONE); }, FLAT);   // 嘴與獠牙
      part(q => { q.p([[-7, -60 + B], [7, -60 + B], [5, -52 + B], [2, -46 + B + (f & 1)], [0, -52 + B], [-2, -46 + B + (f & 1)], [-5, -52 + B]], '#241a2c').r(-3, -50 + B, 2, 1, GOLD).r(1, -50 + B, 2, 1, GOLD); });   // 編成辮子的鬍鬚與金環
      part(q => {                                           // 邪眼：平時由沉重的眼皮蓋著，眼皮上穿著金環
        if (lid === 0) q.e(0, -73 + B, 8, 5, SK2).l(-8, -72 + B, 8, -72 + B, INK).l(-6, -70 + B, 6, -70 + B, '#3a2430').r(-1, -70 + B, 3, 3, GOLD).d(0, -69 + B, SK2);
        else { const o = lid === 2 ? 5 : 3; q.e(0, -73 + B, 8, o, '#fff2c8').e(0, -73 + B, o + 0.5, o, '#ff8a1a').e(0, -73 + B, o - 1.5, o - 1, '#ff3a0a').r(-1, -73 + B - o + 1, 2, o * 2 - 1, INK).d(-2, -75 + B, '#fff8e0').l(-8, -73 + B - o, 8, -73 + B - o, SK2).d(-6, -71 + B, '#c8402a').d(6, -74 + B, '#c8402a'); }
      }, lid ? { flat: true, line: INK } : null);
      part(q => { q.r(-13, -80 + B, 26, 3, IRON).l(-13, -80 + B, 12, -80 + B, '#7a7688'); for (let i = -11; i <= 9; i += 5) q.p([[i, -80 + B], [i + 1, -86 + B], [i + 3, -80 + B]], IRON); q.r(-1, -80 + B, 3, 2, RED); });   // 鐵冠
      part(q => { const h = [p.hf[0], p.hf[1] + B]; q.e(21, -57 + B, 7, 7, SK3); const w = limb(q, 21, -57 + B, h, SK, h[0] < 14 ? 5 : 3, 10); q.e(h[0], h[1], 6, 6, SK).e(w[0], w[1], 6, 5, GOLD2).e(w[0] - 1, w[1] - 1, 4, 3, GOLD); meta.hand = h; });   // 前臂與金護腕
      part(q => { q.e(22, -62 + B, 8, 6, IRON).p([[17, -66 + B], [19, -75 + B], [22, -67 + B]], BONE).p([[23, -67 + B], [27, -74 + B], [28, -65 + B]], BONE).l(15, -60 + B, 29, -60 + B, '#7a7688'); });   // 肩甲與骨刺
      meta.top = 92; meta.eye = [0, 73 - B];
    });
  }
  /* 巴羅爾的戰錘：粗木柄、鐵箍石錘頭 */
  let MAUL = small(BZ.balor, () => finish((() => { const q = pen(29, 104, 0, -49); q.r(-1, -34, 3, 42, '#5a3f28').r(-9, -46, 19, 13, '#6a6470').r(-11, -44, 2, 9, '#4a4654').r(10, -44, 2, 9, '#4a4654').r(-9, -41, 19, 2, GOLD2).p([[-2, -46], [0, -51], [2, -46]], BONE).r(-2, 6, 5, 3, GOLD2); return q.c; })()))();

  /* ---------- 克羅姆．克魯赫：黃金偶像的頭與一節節的金甲身軀 ---------- */
  const C1 = '#e0a83a', C2 = '#b07a24', C3 = '#ffd77a', BR = '#7a4a22', BLOOD = '#8a1420';
  const CP = [[C1, C2, C3, BR], ['#c98a2a', '#8a4a1a', '#ffc45a', '#5a2f1a'], ['#8f8a80', '#67635c', '#b4aea2', '#54504a']], HOT = '#ff6a1a', HOT2 = '#ffd040';
  function cromHead(f, jaw, view, pal) {                     // jaw 0 閉／1 張／2 大張；view 0 正面／1 側臉（朝右）／2 後腦；pal 0 黃金／1 裂出熔岩／2 石化
    const [A, D, L, H] = CP[pal], sd = view === 1, bk = view === 2, lk = sd ? 5 : 0, red = pal === 2 ? '#4a463f' : BLOOD, bone = pal === 2 ? '#a8a296' : BONE;
    return stack(92, 82, part => {
      const B = (f & 1) - (jaw === 2 ? 4 : 0), j = [1, 4, 6][jaw];
      const horn = (sg, dx) => part(q => q.p([[12, -40 + B], [20, -46 + B], [30, -44 + B], [34, -34 + B], [29, -27 + B], [24, -31 + B], [27, -37 + B], [21, -39 + B], [14, -33 + B]].map(v => [v[0] * sg + dx, v[1]]), H).l(sg * 21 + dx, -45 + B, sg * 23 + dx, -40 + B, D).l(sg * 32 + dx, -39 + B, sg * 28 + dx, -36 + B, D));   // 盤捲的羊角
      if (!bk) { horn(1, sd ? -8 : 0); if (!sd) horn(-1, 0); }
      if (!bk && jaw) part(q => q.p([[-13 + lk, -14 + B], [13 + lk, -14 + B], [11 + lk, -8 + j], [-11 + lk, -8 + j]], '#3a0a0c').r(-5 + lk, -10 + j, 11, 3, pal === 2 ? '#3a3732' : '#c0303a'), FLAT);   // 嘴裡與舌頭
      part(q => { q.p([[-15 + lk, -12 + j], [15 + lk, -12 + j], [12 + lk, -3 + j], [-12 + lk, -3 + j]], D); if (!bk) { q.r(-11 + lk, -13 + j, 22, 2, red); for (let i = -10; i <= 8; i += 4) q.p([[i + lk, -12 + j], [i + 1 + lk, -16 + j], [i + 3 + lk, -12 + j]], bone); } });   // 下顎與下排牙
      part(q => { q.e(0, -30 + B, 18, 17, A).p([[-17, -27 + B], [17, -27 + B], [15 + lk / 2, -13 + B], [-15 + lk / 2, -13 + B]], A).e(-7 + (bk ? 5 : lk), -38 + B, 7, 5, L); if (!bk) q.l(-15, -33 + B, 15, -33 + B, D).l(-16 + lk, -34 + B, -3 + lk, -31 + B, D).l(16, -34 + B, 3 + lk, -31 + B, D).l(lk, -30 + B, lk + (sd ? 2 : 0), -20 + B, D).r(-2 + lk, -20 + B, 5, 2, D); });   // 金面具
      if (bk) part(q => { for (let i = 0; i < 4; i++) { const y = -42 + i * 8 + B, w = 15 - Math.abs(i - 1) * 1.5; q.l(-w, y, 0, y + 5, D).l(w, y, 0, y + 5, D).d(0, y + 1, L); } q.l(0, -45 + B, 0, -14 + B, D); }, FLAT);   // 後腦：一片片交疊的金鱗
      else {
        part(q => { for (const g of [-1, 1]) { const cx = g * (sd && g > 0 ? 8 : 11) + lk, cy = -20 + B; q.l(cx - 2, cy - 2, cx + 2, cy - 2, D).l(cx + 2, cy - 2, cx + 2, cy + 2, D).l(cx + 2, cy + 2, cx - 1, cy + 2, D).l(cx - 1, cy + 2, cx - 1, cy, D).d(cx, cy, D); } for (let i = -12; i <= 12; i += 3) q.d(i, -44 + B + (Math.abs(i) > 8 ? 2 : 0), L); }, FLAT);   // 臉頰的螺旋刻紋
        part(q => { const w = sd ? 3 : 4, eye = pal === 2 ? '#2a2824' : pal ? HOT2 : '#ff3a1a'; q.e(-7 + lk, -28 + B, 4, 3, '#1a0608').e(7 + lk, -28 + B, w, 3, '#1a0608').r(-8 + lk, -29 + B, 3, 2, eye).r(6 + lk, -29 + B, sd ? 2 : 3, 2, eye); if (pal < 2) q.d(-7 + lk, -29 + B, '#ffd0a0').d(7 + lk, -29 + B, '#ffd0a0').l(-7 + lk, -25 + B, -8 + lk, -18 + B, red).l(7 + lk, -25 + B, 8 + lk, -19 + B, red).d(-8 + lk, -17 + B, red); }, FLAT);   // 空洞的紅眼與血淚
        part(q => { q.r(-13 + lk, -14 + B, 26, 3, '#2a0a0e'); for (let i = -12; i <= 10; i += 4) q.p([[i + lk, -14 + B], [i + 1 + lk, -10 + B + (jaw ? 2 : 0)], [i + 3 + lk, -14 + B]], bone); }, FLAT);   // 上排牙
      }
      if (pal === 1) part(q => { q.l(-13, -41 + B, -9, -36 + B, HOT).l(-9, -36 + B, -13, -31 + B, HOT).l(-9, -36 + B, -4, -38 + B, HOT2).l(12, -24 + B, 15, -18 + B, HOT).l(12, -24 + B, 8, -23 + B, HOT2).l(3, -45 + B, 5, -39 + B, HOT).d(5, -38 + B, HOT2); }, FLAT);   // 過半血後面具裂開，縫裡透出熔岩
      if (pal === 2) part(q => { q.l(-13, -41 + B, -8, -34 + B, '#3a3732').l(-8, -34 + B, -12, -24 + B, '#3a3732').l(-8, -34 + B, 2, -30 + B, '#3a3732').l(12, -38 + B, 7, -26 + B, '#3a3732').l(7, -26 + B, 11, -16 + B, '#3a3732'); }, FLAT);
      part(q => { for (let i = -12; i <= 12; i += 6) q.p([[i - 2, -45 + B + Math.abs(i) / 4], [i - (sd ? 3 : 0), -55 + B + Math.abs(i) / 3], [i + 2, -45 + B + Math.abs(i) / 4]], H); });       // 頭頂的尖刺
      if (bk) { horn(1, 0); horn(-1, 0); } else if (sd) horn(-1, 6);   // 側臉時靠近我們的那支角在最前面
    });
  }
  function cromSeg(r, v, pal) {
    const W = r * 2 + 14, H = r * 2 + 22, [A, D, L, S] = CP[pal || 0], red = pal === 2 ? '#4a463f' : BLOOD;
    return stack(W, H, part => {
      part(q => { q.p([[-2, -r * 2 + 1], [0, -r * 2 - 9], [3, -r * 2 + 1]], S).p([[-r + 1, -r - 2], [-r - 5, -r - 6], [-r + 2, -r + 2]], S).p([[r - 1, -r - 2], [r + 5, -r - 6], [r - 2, -r + 2]], S); });   // 背刺與側刺
      part(q => { q.e(0, -r, r, r, v ? D : A).e(-r * 0.3, -r * 1.35, r * 0.45, r * 0.3, L); });
      part(q => { const k = Math.max(2, r * 0.38 | 0); q.l(-k, -r - k, k, -r - k, S).l(k, -r - k, k, -r + k, S).l(k, -r + k, -k + 1, -r + k, S).l(-k + 1, -r + k, -k + 1, -r, S).d(0, -r, S).l(-r + 2, -r * 0.45, r - 2, -r * 0.45, v ? S : D).d(-r * 0.5, -2, red).d(-r * 0.5, -1, red); if (pal === 1) q.l(-r * 0.7, -r * 1.3, -r * 0.2, -r * 0.9, HOT).l(-r * 0.2, -r * 0.9, -r * 0.5, -r * 0.3, HOT).l(-r * 0.2, -r * 0.9, r * 0.5, -r * 0.7, HOT2).l(r * 0.5, -r * 0.7, r * 0.7, -r * 0.3, HOT); }, FLAT);   // 鱗甲上的螺旋、血跡與熔岩裂紋
    });
  }
  /* 尾巴尖端的一串骨鈴，會跟著身體的方向轉 */
  let TAILTIP = null; const tailTip = pal => TAILTIP ? TAILTIP(pal) : tailTip0(pal), tailTip0 = pal => stack(17, 34, part => { const [A, D, L, S] = CP[pal]; part(q => q.p([[-4, 0], [4, 0], [3, -8], [-3, -8]], D).p([[-5, -7], [5, -7], [3, -15], [-3, -15]], A).p([[-3, -14], [3, -14], [0, -27]], S).l(-2, -11, 2, -11, L).l(-2, -4, 2, -4, L)); });

  /* ---------- 三首火龍艾連．特雷亨 ---------- */
  const R1 = '#b42c1c', R2 = '#7c1812', R3 = '#e2602f', RS = '#96221a', BE = '#f0b452', BE2 = '#c47e2a', WM = '#8c1e18', WM2 = '#c9442c', HN = '#efe4c8', F1 = '#ff7a1a', F2 = '#ffd040', F3 = '#fff6c8';
  const bez = (a, b, c, n) => { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; o.push([v * v * a[0] + 2 * v * u * b[0] + u * u * c[0], v * v * a[1] + 2 * v * u * b[1] + u * u * c[1]]); } return o; };
  /* 一條頸子：沿曲線由粗到細的圓管，喉側一排腹甲，背側一排骨刺 */
  function drNeck(q, pts, t0, t1, col, be, be2) {
    const n = pts.length - 1, th = i => t0 + (t1 - t0) * i / n, nr = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    for (let i = 1; i < n; i += 2) { const v = nr(i), r = th(i) / 2, x = pts[i][0] - v[0] * r, y = pts[i][1] - v[1] * r; q.p([[x + v[1] * 2, y - v[0] * 2], [x - v[0] * 5, y - v[1] * 5], [x - v[1] * 2, y + v[0] * 2]], HN); }
    for (let i = 0; i <= n; i++) q.e(pts[i][0], pts[i][1], th(i) / 2, th(i) / 2, col);
    for (let i = 0; i <= n; i++) { const v = nr(i), r = th(i) / 2 - 1.5; q.r(pts[i][0] + v[0] * r - 1, pts[i][1] + v[1] * r - 1, 2, 2, i % 2 ? be2 : be); if (i < n) { const w = nr(i + 1), r2 = th(i + 1) / 2 - 1.5; q.r((pts[i][0] + v[0] * r + pts[i + 1][0] + w[0] * r2) / 2 - 1, (pts[i][1] + v[1] * r + pts[i + 1][1] + w[1] * r2) / 2 - 1, 2, 2, be); } }
  }
  const drHead = (q, x, y, s, open, col) => {                // 朝右的龍頭：吻部、下顎、後掠的雙角、頰鰭、鼻角
    const P = pts => pts.map(v => [x + v[0] * s, y + v[1] * s]), dk = col === R1 ? R2 : '#5a100c';
    q.p(P([[-7, -5], [-19, -13], [-17, -16], [-4, -8]]), HN).p(P([[-3, -7], [-12, -19], [-9, -21], [1, -9]]), HN);
    q.p(P([[-5, 2], [2, 3], [15, 3 + open], [12, 6 + open], [0, 7 + open * 0.4], [-5, 5]]), dk);          // 下顎以後端為軸張開
    q.p(P([[-8, -6], [2, -9], [14, -4], [19, 0], [15, 3], [2, 3], [-7, 2]]), col).p(P([[-7, 0], [-14, 6], [-5, 4]]), WM2).p(P([[-8, -3], [-14, -1], [-7, 0]]), WM2).p(P([[12, -5], [15, -9], [16, -3]]), HN).p(P([[4, -9], [6, -12], [8, -8]]), HN);
  };
  const drFace = (q, x, y, s, open, hot, awake) => {         // 眉、眼、鼻孔、牙與口中的火光（不受光）；沒醒的頭只睜著一條縫
    q.l(x + 2 * s, y - 5 * s - 2, x + 8 * s, y - 5 * s - 1, '#4a0e0c');
    if (awake) q.r(x + 4 * s, y - 5 * s, 3, 2, '#ffe060').d(x + 5 * s + 1, y - 5 * s, INK); else q.r(x + 4 * s, y - 5 * s + 1, 3, 1, '#c98a2c');
    q.d(x + 17 * s, y - 1 * s, INK).l(x + 2 * s, y + 3 * s, x + 14 * s, y + 3 * s, '#4a0e0c');
    for (let i = 3; i <= 12; i += 3) q.d(x + i * s, y + 3 * s, HN);
    if (open > 1) { const P = pts => pts.map(v => [x + v[0] * s, y + v[1] * s]); q.p(P([[3, 4], [15, 4], [14, 2 + open]]), hot ? F1 : '#3a0a08'); if (hot) q.p(P([[7, 4], [15, 4], [14, 1 + open]]), F2).p(P([[11, 4], [15, 4], [14.5, open]]), F3); for (let i = 5; i <= 13; i += 4) q.d(x + i * s, y + (2 + open * (i - 2) / 12) * s, HN); }
  };
  function wing(q, rx, ry, fl, c1, c2, c0) {                // 蝙蝠式的皮膜翅：腕、三根指骨，指骨之間是一片片下緣內凹的膜
    const w = [rx - 12, ry - 30 + fl], t1 = [rx - 46, ry - 36 + fl * 1.6], t2 = [rx - 56, ry - 12 + fl], t3 = [rx - 43, ry + 9 + fl * 0.4], t4 = [rx - 12, ry + 10], mid = (a, b, k) => [(a[0] + b[0]) / 2 + (w[0] - (a[0] + b[0]) / 2) * k, (a[1] + b[1]) / 2 + (w[1] - (a[1] + b[1]) / 2) * k];
    q.p([w, t1, mid(t1, t2, 0.3), t2], c1).p([w, t2, mid(t2, t3, 0.32), t3], c0).p([w, t3, mid(t3, t4, 0.3), t4, [rx, ry]], c1);
    q.l(w[0], w[1], t1[0], t1[1], c2).l(w[0], w[1], t2[0], t2[1], c2).l(w[0], w[1], t3[0], t3[1], c2).l(w[0], w[1], t4[0], t4[1], c2).l(rx, ry, w[0], w[1], c2, 3);
    q.p([[w[0] - 1, w[1]], [w[0] + 1, w[1] - 7], [w[0] + 3, w[1]]], HN).d(t1[0], t1[1], HN).d(t2[0], t2[1], HN).d(t3[0], t3[1], HN);
  }
  function dragon(f, pose, awake, p) {                      // pose：walk 或其他；p：姿勢參數（hM/hC/hA 三顆頭、fl 翅膀高低、op 張嘴、tk 收腳、dn 壓低、tl 尾巴）；awake：另外兩顆頭醒了沒
    return stack(176, 152, (part, meta) => {
      const walk = pose === 'walk', br = p.op > 3.5, B = Math.round(p.dn) + (walk ? f & 1 : f === 1 || f === 2 ? 1 : 0), sw = Math.round(Math.sin(f * Math.PI / 2) * 3 + p.tl), st = walk ? [-4, 0, 4, 0][f] : p.st, nod = [0, 1, 0, -1][f];
      const fl = p.fl + (p.fv ? 0 : [-6, 0, 8, 0][f]), tk = Math.round(p.tk), open = Math.round(p.op), so = awake ? Math.max(1, Math.round(p.op * 0.66)) : 1;
      part(q => wing(q, 20, -47 + B, fl + 6, '#5e1410', WM, '#4a0e0c'));                                  // 另一側的翅膀
      part(q => { let tx = 0, ty = 0; for (let i = 0; i < 10; i++) { tx = -28 - i * 5.2; ty = -22 + i * 1.1 - (i > 5 ? (i - 5) * 4.5 : 0) + sw * i / 9 + B; const r = 10 - i * 0.85; if (i % 2 === 1 && i < 9) q.p([[tx - 2, ty - r * 0.7], [tx - 1, ty - r * 0.8 - 6 + i * 0.3], [tx + 2, ty - r * 0.7]], HN); q.e(tx, ty, r, r * 0.85, R1); if (i < 8) q.r(tx - 3, ty + r * 0.85 - 2, 6, 2, i % 2 ? BE2 : BE); } q.p([[tx + 2, ty], [tx - 9, ty - 8], [tx - 5, ty], [tx - 9, ty + 7]], R3).l(tx, ty, tx - 8, ty, HN); });   // 尾巴與尾鰭
      const hind = (q, x0, s, c) => { q.e(x0, -19 + B - tk, 10, 11, c).l(x0 + 4, -11 + B - tk, x0 - 3 + s, -6 - tk, c, 6).r(x0 - 6 + s, -5 - tk, 13, 5, c).p([[x0 + 7 + s, -5 - tk], [x0 + 11 + s, -1 - tk], [x0 + 7 + s, -1 - tk]], HN).r(x0 + 2 + s, -2 - tk, 2, 2, HN).r(x0 - 3 + s, -2 - tk, 2, 2, HN); };
      const fore = (q, x0, s, c) => { q.e(x0, -19 + B - tk, 7, 9, c).l(x0 - 1, -12 + B - tk, x0 + 2 + s, -6 - tk, c, 5).r(x0 - 2 + s, -5 - tk, 11, 5, c).p([[x0 + 9 + s, -5 - tk], [x0 + 13 + s, -1 - tk], [x0 + 9 + s, -1 - tk]], HN).r(x0 + 5 + s, -2 - tk, 2, 2, HN).r(x0 + 1 + s, -2 - tk, 2, 2, HN); };
      part(q => { hind(q, -26, -st, R2); fore(q, 8, st, R2); });
      const hA = [p.hA[0], p.hA[1] + B + nod], hC = [p.hC[0], p.hC[1] + B - nod], hM = [p.hM[0], p.hM[1] + B + nod], mc = [12 + clamp((p.hM[0] - 44) * 0.5, -10, 7), -68 + B + clamp((p.hM[1] + 70) * 0.4, -10, 14)];
      part(q => { drNeck(q, bez([4, -40 + B], [-14, -62 + B], [hA[0] - 4, hA[1] + 4], 12), 11, 6, R2, BE2, '#8a5a1e'); drHead(q, hA[0], hA[1], 0.8, so > 1 ? 3 : 1, R2); });   // 後頸與後首
      part(q => drFace(q, hA[0], hA[1], 0.8, so > 1 ? 3 : 1, br && awake, awake), FLAT);
      part(q => {                                                                                         // 軀幹與鱗片
        q.e(-22, -24 + B, 12, 12, R1).e(-6, -26 + B, 24, 14, R1).e(14, -30 + B, 13, 13, R1);
        for (let gy = -37, k = 0; gy <= -15; gy += 4, k++) for (let gx = -27 + (k & 1) * 3; gx <= 22; gx += 6) { const u = (gx + 6) / 24, v = (gy + 26) / 14; if (u * u + v * v > 0.72) continue; q.d(gx, gy + B, RS).d(gx + 1, gy + 1 + B, RS).d(gx + 2, gy + B, RS); if (v < -0.05 && u < 0.45) q.d(gx + 1, gy - 1 + B, R3); }
      });
      part(q => { q.p([[-26, -17 + B], [16, -20 + B], [28, -32 + B], [24, -16 + B], [-18, -10 + B]], BE); for (let i = -22; i <= 20; i += 5) q.l(i, -18 + B, i + 1, -11 + B, BE2); });   // 腹甲
      if (p.gl > 0.3) part(q => { q.e(14, -24 + B, 9 * p.gl, 6 * p.gl, '#ff8a2a').e(15, -24 + B, 6 * p.gl, 4 * p.gl, '#ffd76a').e(16, -24 + B, 3 * p.gl, 2 * p.gl, '#fff6d0'); q.l(20, -32 + B, mc[0] + 6, mc[1] + 14, '#ff9a3c', 2); }, FLAT);   // 吸氣時胸口與喉嚨透出火光
      part(q => { for (let i = 0; i < 6; i++) { const bx = -30 + i * 8, by = -36 + B - Math.sin(i / 5 * Math.PI) * 4; q.p([[bx - 3, by], [bx - 1, by - 9], [bx + 3, by]], HN); } });           // 背棘
      part(q => { hind(q, -18, st, R1); fore(q, 16, -st, R1); });
      part(q => { drNeck(q, bez([20, -27 + B], [42, -17 + B], [hC[0] - 5, hC[1] + 2], 12), 11, 6, R1, BE, BE2); drHead(q, hC[0], hC[1], 0.85, so, R1); });   // 前頸與前首
      part(q => drFace(q, hC[0], hC[1], 0.85, so, br && awake, awake), FLAT);
      part(q => { drNeck(q, bez([14, -36 + B], mc, [hM[0] - 6, hM[1] + 3], 14), 13, 7, R1, BE, BE2); drHead(q, hM[0], hM[1], 1, open, R1); });   // 主頸與主首
      part(q => drFace(q, hM[0], hM[1], 1, open, br, true), FLAT);
      part(q => wing(q, -4, -40 + B, fl, WM, WM2, '#74161a'));                                             // 靠近觀者的翅膀
      part(q => { for (let i = 0; i < 4; i++) q.d(-50 + i * 13 + (f * 5) % 9, -8 - ((f * 7 + i * 5) % 12), i % 2 ? F2 : F1); if (br) { q.d(hM[0] + 21, hM[1] + 3, F3).d(hM[0] + 23, hM[1] + 6, F2); if (awake) q.d(hC[0] + 19, hC[1] + 3, F2).d(hA[0] + 17, hA[1] + 3, F2); } }, FLAT);   // 火星
      meta.mouth = [hM[0] + 17, hM[1] + 5]; meta.top = 100;
    });
  }

  /* ---------- 貝武夫：野豬盔、鎖子甲、熊皮披風的耶阿特老王 ---------- */
  const BS = '#d8a47c', BS2 = '#b07e58', BM = '#7f8ea3', BM2 = '#5d6b80', BM3 = '#b4c2d6', BT = '#2f4a7a', BF = '#4a3524', BF2 = '#6e5236', BW = '#e4e8ec', BW2 = '#aab2bc', BL = '#4a321e', BG = '#f4cf5a', BG2 = '#c9973a', BH = '#8894a8', BP = '#5a4630', BP2 = '#3e3020', BWD = '#7a5a3a';
  function beowulf(f, pose, armed, p) {                     // pose：run、bash（盾衝）、leap（躍起）或其他；p：姿勢參數（hf/hb 前後手、ln 前傾、dn 壓低、st 跨步）；armed：劍還在不在
    return stack(108, 104, (part, meta) => {
      const run = pose === 'run' || pose === 'bash', leap = pose === 'leap', bash = pose === 'bash';
      const B = Math.round(p.dn) + (run ? f & 1 : leap ? -1 : f === 1 || f === 2 ? 1 : 0), wv = Math.round(Math.sin(f * Math.PI / 2) * 2), st = run ? [-5, 0, 5, 0][f] : p.st, tk = leap ? 5 : 0, lean = p.ln;
      part(q => {                                                                                          // 熊皮披風：下襬參差，躍起與衝刺時往後揚
        const fly = leap || bash ? 6 : 0;
        q.p([[-12 + lean, -48 + B], [6 + lean, -48 + B], [4, -27 + B], [-2 - fly, -11 + wv - fly], [-9 - fly, -6 - wv - fly], [-17 - fly, -9 + wv - fly], [-22 - fly, -23 - fly * 0.5], [-18, -41 + B]], BF);
        for (let i = 0; i < 6; i++) q.l(-16 + i * 3, -41 + B + (i % 2) * 5, -18 + i * 3 - fly * 0.6, -29 + B + (i % 2) * 6 - fly * 0.5, BF2);
        q.cut(-13 - fly, -8 - fly, 2, 3).cut(-6 - fly, -7 - fly, 1, 3).cut(-19 - fly, -12 - fly, 1, 3);
      });
      const leg = (q, x0, s, dark) => {                                                                    // 褲管、綁腿與皮靴
        const c1 = dark ? BP2 : BP, by = -tk, kx = x0 + s * (leap ? 0.5 : 1);
        q.p([[x0 - 3, -24 + B], [x0 + 4, -24 + B], [kx + 4, -12 + by], [kx - 2, -12 + by]], c1).p([[kx - 2, -12 + by], [kx + 4, -12 + by], [x0 + 4 + s * 1.6, -3 + by], [x0 - 2 + s * 1.6, -3 + by]], c1);
        q.l(kx - 2, -10 + by, x0 + 4 + s * 1.5, -8 + by, '#b8a488').l(kx - 2 + s * 0.3, -7 + by, x0 + 4 + s * 1.6, -5 + by, '#b8a488');
        q.r(x0 - 3 + s * 1.6, -4 + by, 8, 4, '#2e2218').r(x0 + 4 + s * 1.6, -3 + by, 3, 3, '#2e2218');
      };
      part(q => leg(q, -6, -st, true)); part(q => leg(q, 4, st, false));
      const shield = (q, x, y) => { q.e(x, y, 10, 11, BH).e(x, y, 8, 9, BWD).p([[x, y - 9], [x + 8, y], [x, y]], '#8a2a22').p([[x, y + 9], [x - 8, y], [x, y]], '#8a2a22').l(x - 7, y, x + 7, y, '#4a3524').l(x, y - 8, x, y + 8, '#4a3524').e(x, y, 3, 3, BM3).d(x - 1, y - 1, '#ffffff'); };
      const hb = armed && bash ? [17, -36] : leap && !armed ? [0, -63] : p.hb, hf = armed && bash ? [-8, -30] : p.hf;   // 後手（持盾或空拳）、前手（持劍或空拳）
      const arm = (q, sx, sy, h, dark) => {                                                                // 粗壯的上臂與前臂、金臂環、皮護腕、拳頭
        const c = dark ? BS2 : BS, up = h[1] < sy - 8, ex = (sx + h[0]) / 2 + (up ? 4 : 2), ey = (sy + h[1]) / 2 + (up ? 1 : 3), wx = ex + (h[0] - ex) * 0.5, wy = ey + (h[1] - ey) * 0.5, vx = ex + (h[0] - ex) * 0.85, vy = ey + (h[1] - ey) * 0.85, rx = sx + (ex - sx) * 0.55, ry = sy + (ey - sy) * 0.55;
        q.l(sx, sy, ex, ey, c, 7).l(ex, ey, h[0], h[1], c, 6).l(wx, wy, vx, vy, BL, 6).e(h[0], h[1], 3.6, 3.6, c).r(rx - 4, ry - 1, 8, 2, BG);
      };
      if (!(armed && bash)) part(q => { arm(q, -11 + lean, -43 + B, [hb[0], hb[1] + B], true); if (armed) shield(q, -15, -32 + B); });   // 後手（與背在這一側的盾）
      part(q => { q.p([[-11 + lean, -31 + B], [11 + lean, -31 + B], [12, -19 + B], [-12, -19 + B]], BT).l(-12, -20 + B, 12, -20 + B, BG2).l(-4, -30 + B, -5, -21 + B, '#213659').l(4, -30 + B, 5, -21 + B, '#213659'); });   // 藍色短袍的下襬
      part(q => {                                                                                          // 鎖子甲：一環一環的紋理，下緣成鋸齒
        q.p([[-13 + lean, -48 + B], [13 + lean, -48 + B], [14 + lean, -39 + B], [10 + lean * 0.5, -28 + B], [-10 + lean * 0.5, -28 + B], [-14 + lean, -39 + B]], BM);
        for (let y = -46; y <= -29; y += 2) for (let x = -12 + ((y / 2) & 1); x <= 12; x += 2) { const w = 13 - Math.max(0, y + 39) * 0.3; if (Math.abs(x) < w) q.d(x + lean * (y < -38 ? 1 : 0.5), y + B, (x + y) % 4 === 0 ? BM3 : BM2); }
        for (let x = -8; x <= 8; x += 4) q.p([[x - 2 + lean * 0.5, -28 + B], [x + lean * 0.5, -25 + B], [x + 2 + lean * 0.5, -28 + B]], BM);
      });
      part(q => { q.r(-11 + lean * 0.5, -33 + B, 22, 3, BL).r(-2 + lean * 0.5, -34 + B, 5, 5, BG).d(lean * 0.5, -32 + B, BL).l(3 + lean * 0.5, -30 + B, 4 + lean * 0.5, -24 + B, BL); });   // 腰帶與金扣
      part(q => { q.e(lean, -48 + B, 15, 4.5, BF); for (let i = -13; i <= 13; i += 3) q.p([[i + lean - 1, -46 + B], [i + lean, -43 + B + (i & 1)], [i + lean + 2, -46 + B]], BF2); });   // 肩上的毛領
      const hx = 1 + lean * 1.5, hy = -56 + B;
      part(q => { q.p([[hx - 5, hy + 1], [hx + 6, hy + 1], [hx + 7, hy + 7], [hx + 4, hy + 14], [hx + 1, hy + 17], [hx - 2, hy + 13], [hx - 5, hy + 7]], BW).l(hx - 1, hy + 6, hx, hy + 15, BW2).l(hx + 3, hy + 6, hx + 3, hy + 13, BW2).r(hx, hy + 15, 2, 2, BG); });   // 編成辮的白鬚，末端一枚金環
      part(q => { q.e(hx, hy, 5.5, 5.5, BS).p([[hx - 2, hy + 2], [hx + 3, hy + 1], [hx + 7, hy + 3], [hx + 3, hy + 4], [hx - 1, hy + 4]], BW); });   // 臉與八字鬍
      part(q => { q.e(hx, hy - 4, 6.5, 5, BH).r(hx - 6, hy - 3, 13, 2, BG).r(hx + 2, hy - 2, 2, 5, BH).p([[hx - 6, hy - 2], [hx - 3, hy - 2], [hx - 3, hy + 4], [hx - 6, hy + 3]], BH).l(hx - 5, hy - 7, hx + 5, hy - 7, BM3).p([[hx - 6, hy - 1], [hx - 9, hy + 5], [hx - 5, hy + 4]], BM); });   // 鐵盔：金眉脊、護鼻、護頰與頸後的鎖子簾
      part(q => { q.e(hx, hy - 10, 5, 2.2, BG2).p([[hx + 4, hy - 12], [hx + 9, hy - 10], [hx + 4, hy - 8]], BG2).p([[hx - 5, hy - 11], [hx - 7, hy - 8], [hx - 4, hy - 9]], BG2); for (let i = -3; i <= 3; i += 2) q.p([[hx + i - 1, hy - 11], [hx + i, hy - 14], [hx + i + 1, hy - 11]], BG); q.d(hx + 8, hy - 9, '#ffffff').d(hx + 6, hy - 11, INK); });   // 盔頂的野豬：鬃毛、獠牙與眼
      part(q => { q.r(hx, hy - 1, 2, 2, INK).r(hx + 4, hy - 1, 2, 2, INK).d(hx + 1, hy - 1, '#bfe0ff').d(hx + 5, hy - 1, '#bfe0ff'); }, FLAT);                                    // 盔下的眼
      if (armed && bash) part(q => { arm(q, 10 + lean, -43 + B, [hb[0], hb[1] + B], false); shield(q, 18, -36 + B); });                                                         // 盾衝：盾頂在身前
      part(q => { arm(q, 12 + lean, -44 + B, [hf[0], hf[1] + B], false); });                                                                                                  // 前手
      meta.hand = [hf[0], hf[1] + B]; meta.top = 74;
    });
  }
  /* 巨人之劍：寬劍身、金色護手與柄頭，劍身上一排發亮的盧恩文（握把在畫布中心） */
  let GSWORD = small(BZ.beowulf, () => finish((() => { const q = pen(23, 112, 0, -51); q.p([[-4, -44], [0, -51], [4, -44], [4, -9], [-4, -9]], '#cfd8e6').l(0, -46, 0, -11, '#8a96aa').l(-3, -44, -3, -10, '#f4f8ff').r(-8, -9, 17, 3, BG).d(-9, -10, BG).d(9, -10, BG).r(-1, -6, 3, 9, BL).e(0, 5, 2.6, 2.6, BG); return q.c; })()))();
  (() => { const x = GSWORD.getContext('2d'); x.fillStyle = '#ffd76a'; for (let i = 0; i < 6; i++) { x.fillRect(12, 16 + i * 5, 1, 2); x.fillRect(11 + (i & 1) * 2, 17 + i * 5, 1, 1); } })();

  /* ---------- 凱思琳：蒙眼的佛摩爾預言王后 ---------- */
  const CS = '#b9d4d8', CS2 = '#8fb0b8', CH = '#1f2e3a', CH2 = '#3a566a', CR = '#263a5e', CR2 = '#3f5f8e', CR3 = '#1a2844', CM = '#2f7a78', CM2 = '#49a39c', CK = '#16323a', CK2 = '#24525c', CB = '#c9973a', CN = '#e8dcc0', CV = '#6a1f4a';
  function cethlenn(f, pose, ph, p) {                       // pose：walk 或其他；p：姿勢參數（hf/hb 前後手、ln 前傾、sp 披風揚起、cs 掌上的光）；ph：0 蒙眼、1 揭下眼罩
    return stack(128, 120, (part, meta) => {
      const walk = pose === 'walk', cast = p.cs > 0.5, B = walk ? f & 1 : f === 1 || f === 2 ? 1 : 0, sw = [0, 1, 0, -1][f], lean = p.ln, sp = Math.max(ph ? 7 : 0, p.sp);
      part(q => {                                                                                          // 海藻般的深色披風：下襬裂成幾條，施法與第二階段時向兩側揚起
        q.p([[-11 + lean, -59 + B], [9 + lean, -59 + B], [12, -32], [19 + sp, -9 - sp + sw], [14 + sp, -2 - sp], [9, -10], [3, -1 + sw], [-3, -10], [-9, -1 - sw], [-15 - sp, -10 - sp * 0.4], [-21 - sp, -2 - sw - sp], [-27 - sp, -11 - sp + sw], [-28 - sp, -27 - sp * 0.5], [-21, -47 + B]], CK);
        for (let i = 0; i < 7; i++) q.l(-19 + i * 6, -46 + B + (i % 2) * 4, -24 + i * 7 - (i < 3 ? sp : i > 4 ? -sp : 0), -13 + (i % 2) * 6 - sp * 0.6, CK2);
      });
      part(q => { for (let i = -2; i <= 2; i++) q.p([[lean + i * 3 - 2, -58 + B], [lean + i * 6.5, -79 + B + Math.abs(i) * 3.5], [lean + i * 3 + 2, -58 + B]], i % 2 ? CM : CM2); }, null);   // 頸後立起的扇貝高領
      part(q => { for (let i = 0; i < 3; i++) { const x0 = -9 - i * 2 + lean, y0 = -57 + B + i; q.l(x0, y0, x0 - 7, y0 - 21, '#d8c8a0').p([[x0 - 8, y0 - 21], [x0 - 8, y0 - 27], [x0 - 5, y0 - 21]], CB); } q.p([[-13 + lean, -59 + B], [-6 + lean, -61 + B], [-4 + lean, -44 + B], [-11 + lean, -42 + B]], '#4a321e').l(-12 + lean, -53 + B, -5 + lean, -55 + B, CB); });   // 背上的箭筒與備用標槍
      const hb = p.hb, hf = p.hf;
      const arm = (q, sx, sy, h, dark) => { const c = dark ? CS2 : CS, ex = (sx + h[0]) / 2 + (h[1] < sy - 6 ? (h[0] > sx ? 2 : -2) : 1), ey = (sy + h[1]) / 2 + (h[1] < sy - 6 ? 1 : 2); q.l(sx, sy, ex, ey, c, 4).l(ex, ey, h[0], h[1], c, 3).l(ex + (h[0] - ex) * 0.4, ey + (h[1] - ey) * 0.4, ex + (h[0] - ex) * 0.8, ey + (h[1] - ey) * 0.8, CB, 3).e(h[0], h[1], 2.4, 2.4, c); };   // 細長的手臂與青銅護腕
      part(q => arm(q, -7 + lean, -56 + B, [hb[0], hb[1] + B], true));                                     // 後手
      part(q => {                                                                                          // 深海藍長袍：兩側魚鱗紋，中間一幅淺色前襟；下襬是一圈浪形的青銅邊
        q.p([[-6 + lean, -42 + B], [6 + lean, -42 + B], [10, -28], [15, -12], [18 + sw, -1], [-17 + sw, -1], [-14, -12], [-9, -28]], CR);
        for (let y = -37, k = 0; y <= -7; y += 4, k++) { const w = 6 + (y + 42) * 0.3; for (let x = -w + (k & 1) * 2; x <= w; x += 4) if (Math.abs(x) > 3.5) q.d(x, y, CR2).d(x + 1, y + 1, CR2).d(x - 1, y + 1, CR2); }
        q.p([[-2 + lean * 0.5, -41 + B], [3 + lean * 0.5, -41 + B], [5, -4], [-4, -4]], '#34507e').l(-3, -39, -5, -5, CB).l(4, -39, 6, -5, CB);
        for (let x = -15; x <= 15; x += 4) q.p([[x + sw - 2, -1], [x + sw, -5], [x + sw + 2, -1]], CB);
        q.l(-9, -36, -13, -8, CR3).l(10, -36, 14, -8, CR3);
      });
      part(q => { for (const y of [-33, -24, -15]) q.e(0.5, y, 1.6, 1.6, CN).d(0, y, '#8fe6d6'); for (let x = -14; x <= 14; x += 4) q.d(x, -7, '#dff4f0'); }, FLAT);   // 前襟的貝飾與裙襬上的浪花
      part(q => { q.p([[-7 + lean, -57 + B], [7 + lean, -57 + B], [7 + lean, -49 + B], [6 + lean, -42 + B], [-6 + lean, -42 + B], [-7 + lean, -49 + B]], CR).p([[-2 + lean, -57 + B], [3 + lean, -57 + B], [1 + lean, -52 + B]], CS).r(-7 + lean, -44 + B, 14, 2, CB); for (let i = -5; i <= 5; i += 5) q.e(i + lean, -43 + B, 1.5, 1.5, CN); });   // 上身與貝殼腰帶
      part(q => { q.p([[-13 + lean, -55 + B], [-8 + lean, -60 + B], [8 + lean, -60 + B], [13 + lean, -55 + B], [12 + lean, -49 + B], [8 + lean, -52 + B], [4 + lean, -48 + B], [lean, -52 + B], [-4 + lean, -48 + B], [-8 + lean, -52 + B], [-12 + lean, -49 + B]], CM).l(-11 + lean, -55 + B, 11 + lean, -55 + B, CM2).r(-1 + lean, -58 + B, 3, 4, CB).d(lean, -56 + B, '#8fe6d6'); });   // 扇貝邊的披肩與胸針
      const hx = 1 + lean * 1.4, hy = -66 + B;
      part(q => {                                                                                          // 黑髮：兩條垂到腰的辮子（第二階段向外飄起）
        q.p([[hx - 9, hy + 8], [hx - 10, hy - 2], [hx - 7, hy - 8], [hx, hy - 10], [hx + 7, hy - 8], [hx + 9, hy - 1], [hx + 8, hy + 8], [hx + 5, hy + 3], [hx - 6, hy + 3]], CH);
        const br = (x0, sd) => { const ex = x0 + sd * (ph ? 11 + sw : 1) + sw * 0.5, ey = ph ? hy + 10 - sw : hy + 27, mx = (x0 + ex) / 2 + sd * (ph ? 3 : 0), my = (hy + 5 + ey) / 2 + (ph ? 5 : 0); q.l(x0, hy + 5, mx, my, CH, 3).l(mx, my, ex, ey, CH, 3).l(x0, hy + 7, mx, my, CH2).r(ex - 1, ey - 1, 3, 2, CB).r(mx - 1, my - 1, 3, 1, CB); };
        br(hx - 8, -1); br(hx + 8, 1);
      });
      part(q => { q.e(hx, hy, 6.5, 7, CS).r(hx - 1, hy + 6, 3, 2, CS); });                                                                      // 臉與頸
      part(q => { q.p([[hx - 8, hy - 3], [hx - 5, hy - 9], [hx + 1, hy - 10], [hx + 7, hy - 8], [hx + 8, hy - 3], [hx + 6, hy - 6], [hx + 1, hy - 7], [hx - 5, hy - 6]], CH); });   // 瀏海
      part(q => { q.r(hx - 7, hy - 9, 15, 2, CN); for (let i = -3; i <= 3; i++) { const cx = hx + i * 2.2, tall = i === 0 ? 9 : Math.abs(i) === 2 ? 7 : Math.abs(i) === 3 ? 4 : 5; q.p([[cx - 1, hy - 9], [cx + (i < 0 ? -1 : i > 0 ? 1 : 0) * 0.8, hy - 9 - tall], [cx + 1, hy - 9]], CN); } q.r(hx - 1, hy - 10, 3, 2, '#8fe6d6'); });   // 珊瑚與骨的王冠
      part(q => {                                                                                          // 眼罩（或揭下後發光的眼）與參差的尖牙
        if (ph) q.r(hx - 2, hy - 2, 3, 2, '#f4e8ff').r(hx + 3, hy - 2, 3, 2, '#f4e8ff').d(hx - 3, hy - 3, '#b48cff').d(hx + 6, hy - 3, '#b48cff').d(hx - 1, hy - 1, '#7a4ad8').d(hx + 4, hy - 1, '#7a4ad8');
        else q.r(hx - 7, hy - 3, 14, 3, CV).r(hx, hy - 2, 3, 1, '#ffd76a').d(hx + 1, hy - 3, CB).d(hx + 1, hy - 1, CB).l(hx - 7, hy - 1, hx - 11, hy + 4, CV).l(hx - 7, hy - 2, hx - 12, hy + 1, CV);
        q.r(hx - 2, hy + 3, 7, 2, '#3a1420').d(hx - 2, hy + 3, '#ffffff').d(hx, hy + 4, '#ffffff').d(hx + 1, hy + 3, '#ffffff').d(hx + 3, hy + 4, '#ffffff').d(hx + 4, hy + 3, '#ffffff');
      }, FLAT);
      part(q => arm(q, 7 + lean, -56 + B, [hf[0], hf[1] + B], false));                                     // 持槍的手
      if (cast) part(q => { q.e(hb[0], hb[1] + B - 5, 3, 3, ph ? '#e0c8ff' : '#bff7ec').d(hb[0], hb[1] + B - 5, '#ffffff').d(hb[0] - 4, hb[1] + B - 9, ph ? '#c9a8ff' : '#8fe6d6').d(hb[0] + 3, hb[1] + B - 10, '#ffffff'); }, FLAT);   // 掌上的預言之光
      meta.hand = [hf[0], hf[1] + B]; meta.eye = [hx + 2, hy - 1]; meta.palm = [hb[0], hb[1] + B - 5];
    });
  }
  /* 標槍：骨白色槍桿、帶倒鉤的青銅槍尖，尖端沾著毒（握點在槍身中段） */
  let JAVELIN = small(BZ.cethlenn, () => finish((() => { const q = pen(13, 96, 0, -43); q.r(-1, -32, 2, 72, '#d8c8a0').p([[0, -45], [3, -36], [1, -36], [1, -32], [-2, -32], [-2, -36], [-4, -36]], CB).r(-1, -30, 2, 3, CV).r(-1, 37, 2, 3, CB); return q.c; })()))();
  (() => { const x = JAVELIN.getContext('2d'); x.fillStyle = '#8ef0a0'; x.fillRect(6, 4, 1, 3); x.fillRect(5, 7, 1, 2); x.fillRect(7, 7, 1, 2); })();

  /* ---------- 精靈女王烏娜 ---------- */
  const QS = '#f8e2cc', QH = '#f2c64a', QH2 = '#c08a22', QH3 = '#ffe89a', QG = '#eef3f8', QG2 = '#b4c6dc', QG3 = '#8fa6c4', QO = '#f4cf5a', QO2 = '#b8862a';
  const QW = [{ a: '#f4fff0', b: '#a8f0d8', c: '#58c8c0', v: '#2f9a94', s: '#ffe08a', l: '#1f5a60' }, { a: '#fff0fa', b: '#e0a8f4', c: '#8a6ae0', v: '#5a3ab0', s: '#ffd0f0', l: '#2c1c5a' }];   // 翅膀：白晝（薄荷）與暮色（紫）
  function fwing(q, rx, ry, sx, W, up) {                    // 一片蝶翅：由翅根往外三層色帶、翅脈、邊緣的白點與眼斑；sx 的正負＝往哪一側展開，大小＝展開多少
    const sh = up ? [[0, 0], [-6, -24], [-20, -42], [-40, -50], [-52, -46], [-54, -34], [-46, -20], [-30, -8], [-14, -2]] : [[0, 0], [-20, 0], [-36, 6], [-42, 18], [-36, 26], [-32, 40], [-26, 28], [-16, 22], [-6, 12]];
    const P = k => sh.map(v => [rx + v[0] * sx * k, ry + v[1] * k]), t = up ? sh[4] : sh[4], n = sh.length;
    q.p(P(1), W.c).p(P(0.8), W.b).p(P(0.5), W.a);
    for (let i = 1; i < n; i++) q.l(rx, ry, rx + sh[i][0] * sx * 0.95, ry + sh[i][1] * 0.95, W.v);
    for (let i = 2; i < n - 2; i++) for (const k of [0.3, 0.7]) q.d(rx + (sh[i][0] + (sh[i + 1][0] - sh[i][0]) * k) * sx * 0.91, ry + (sh[i][1] + (sh[i + 1][1] - sh[i][1]) * k) * 0.91, '#ffffff');
    const ex = rx + t[0] * sx * 0.68, ey = ry + t[1] * 0.68; q.e(ex, ey, 3, 3, W.s).e(ex, ey, 1.5, 1.5, W.c).d(ex, ey - 1, '#ffffff');
  }
  function queen(f, ph, p) {                                // p：姿勢參數（fh/fe 持杖的手與肘、bh/be 後手與肘、wg 翅膀張開多少）；ph：0 白晝、1 暮色
    return stack(136, 124, (part, meta) => {
      const W = QW[ph], fs = [1, 0.84, 0.6, 0.84][f] * p.wg, sw = [0, 1, 0, -1][f], WO = { flat: true, line: W.l, alpha: 0.9 }, twk = (q, x, y, big) => { q.d(x, y, '#ffffff'); if (big) q.d(x - 1, y, W.b).d(x + 1, y, W.b).d(x, y - 1, W.b).d(x, y + 1, W.b); };
      part(q => { fwing(q, 0, -51, -0.72 * fs, W, true); fwing(q, 0, -47, -0.66 * fs, W, false); }, WO);                // 另一側的翅膀
      part(q => { fwing(q, -3, -51, fs, W, true); fwing(q, -3, -47, 0.94 * fs, W, false); }, WO);                        // 靠近觀者的翅膀
      part(q => { q.p([[-6, -43], [-13, -39], [-22 + sw, -27], [-27 + sw * 2, -13], [-20 + sw, -22], [-12, -33]], W.b).p([[5, -43], [12, -38], [19 - sw, -26], [22 - sw * 2, -15], [16 - sw, -24], [9, -34]], W.b); }, { flat: true, line: W.l, alpha: 0.75 });   // 腰間飄起的薄紗
      part(q => { q.p([[-9, -66], [2, -68], [6, -54], [2, -36], [-2 + sw, -15], [-8 + sw, -8], [-17 + sw, -11], [-19 + sw, -22], [-17, -38], [-14, -56]], QH); q.l(-10, -60, -14 + sw, -14, QH2).l(-5, -58, -7 + sw, -12, QH3).l(-14, -52, -17 + sw, -20, QH3).l(-1, -50, -3 + sw, -18, QH2); });   // 垂到裙襬的金髮
      part(q => {                                                                                                          // 銀紗長裙：外裙分開，露出中間繡金線的白色襯裙；下襬分成幾綹飄動
        q.p([[-6, -43], [6, -43], [10, -30], [14, -17], [16, -9], [12, -4 + sw], [8, -10], [4, -3 - sw], [0, -10], [-4, -3 + sw], [-8, -10], [-12, -4 - sw], [-15, -13], [-11, -28]], QG2);
        q.p([[-3, -43], [4, -43], [7, -22], [8, -10], [4, -3 - sw], [0, -10], [-4, -3 + sw], [-7, -11], [-6, -24]], '#ffffff');
        q.l(-6, -40, -12, -12, QG3).l(7, -38, 13, -13, QG3).l(-9, -30, -14, -14, QG).l(9, -30, 12, -20, QG);
        for (let y = -19; y <= -9; y += 2) for (let x = -5 + (y & 2 ? 1 : 0); x <= 6; x += 2) if ((x + y) % 4 === 0) q.d(x, y, '#dfeaf6');
      });
      part(q => {                                                                                                          // 襯裙的金線螺旋、裙襬金邊與露珠
        q.l(0, -40, 1, -14, QO2).d(-2, -34, QO).d(3, -30, QO).d(-2, -26, QO).d(4, -22, QO).d(-3, -18, QO).d(4, -15, QO).d(-1, -36, QO).d(2, -34, QO);
        for (let i = -13; i <= 14; i += 2) q.d(i, -12 + (Math.abs(i) > 9 ? 1 : 0), QO);
        for (const d of [[-9, -24], [10, -26], [-11, -17], [12, -17], [6, -33], [-7, -35]]) q.d(d[0], d[1], (d[0] + f) % 2 ? '#ffffff' : '#bff7ff');
      }, FLAT);
      const bh = p.bh, be = p.be, fh = p.fh, fe = p.fe;
      part(q => { q.p([[be[0] - 2, be[1] - 1], [be[0] + 3, be[1]], [be[0] + 2, be[1] + 15 + sw], [be[0] - 1, be[1] + 10], [be[0] - 5, be[1] + 12]], QG); q.l(-6, -55, be[0], be[1], QS, 2).l(be[0], be[1], bh[0], bh[1], QS, 2).r(bh[0] - 1, bh[1] - 1, 2, 2, QS); });   // 後手與垂袖
      part(q => { q.p([[-6, -57], [6, -57], [7, -50], [5, -43], [-5, -43], [-7, -50]], QG).p([[-3, -57], [4, -57], [1, -50]], QS).l(-4, -50, -5, -44, QG2).l(5, -50, 5, -44, QG2).r(-6, -44, 12, 2, QO).r(-1, -44, 3, 3, QO).d(0, -43, '#7af0c0').l(1, -41, 2, -33, QO).d(2, -32, QO2).r(-1, -59, 4, 3, QS).r(-3, -57, 7, 1, QO); });   // 上身、金頸環與腰帶
      part(q => { q.e(1, -64, 6, 6.2, QS); });                                                                             // 臉
      part(q => { q.p([[-6, -59], [-8, -64], [-7, -69], [-3, -72], [2, -73], [6, -71], [9, -67], [9, -63], [6, -68], [2, -70], [-1, -69], [-3, -66], [-4, -60]], QH); q.l(8, -64, 9 + sw * 0.5, -48, QH, 2).l(-5, -70, 1, -72, QH3).l(-6, -66, -6, -61, QH2).d(9, -47, QH2); });   // 前髮與垂在胸前的一綹
      part(q => { q.p([[-5, -66], [-10, -70], [-6, -62]], QS); }, { flat: true });                                                         // 尖耳
      part(q => { q.r(-6, -72, 14, 1, QO).l(-3, -72, -6, -81, QO).l(-5, -77, -10, -79, QO).l(-6, -80, -4, -84, QO).l(5, -73, 8, -82, QO).l(7, -78, 12, -80, QO).l(8, -81, 10, -85, QO).r(0, -74, 3, 3, '#7af0c0').d(1, -75, '#eafff4'); });   // 鹿角金冠與綠寶石
      part(q => { q.r(0, -65, 1, 2, '#1a6e52').r(4, -65, 1, 2, '#1a6e52').d(0, -66, '#7a5a2a').d(4, -66, '#7a5a2a').d(-2, -62, '#f4a8a0').d(6, -62, '#f4a8a0').r(2, -60, 2, 1, '#d0607a'); }, FLAT);   // 睫毛、眼、頰、唇
      part(q => { q.p([[fe[0] - 2, fe[1] - 1], [fe[0] + 3, fe[1]], [fe[0] + 4, fe[1] + 16 - sw], [fe[0] + 1, fe[1] + 11], [fe[0] - 3, fe[1] + 12]], QG); q.l(6, -55, fe[0], fe[1], QS, 2).l(fe[0], fe[1], fh[0], fh[1], QS, 2).r(fh[0] - 1, fh[1] - 1, 3, 3, QS); });   // 持杖的手與垂袖
      part(q => { for (let i = 0; i < 7; i++) twk(q, -46 + i * 15 + (f * 3) % 5, -24 - ((f * 11 + i * 17) % 62), (i + f) % 3 === 0); }, FLAT);   // 光點
      meta.hand = fh;
    });
  }
  /* 月杖：白樺杖身，頂端一彎托著光珠的新月（左右對稱，轉到哪個方向都不必翻面）；握點在杖身下段 */
  let STAFF = small(BZ.queen, () => finish((() => { const q = pen(21, 100, 0, -45); q.r(-1, -34, 2, 46, '#e8e4d8').d(0, -20, '#8a8478').d(-1, -6, '#8a8478').d(0, 6, '#8a8478').e(0, 12, 1.6, 1.6, QO).p([[-7, -46], [-6, -37], [-3, -33], [3, -33], [6, -37], [7, -46], [4, -39], [1, -36], [-1, -36], [-4, -39]], QO).p([[-1, -32], [-6, -29], [-1, -27]], '#7be08a').p([[1, -32], [6, -29], [1, -27]], '#7be08a').e(0, -42, 3, 3, '#eafff4'); return q.c; })()))();

  /* ===================== 菁英小首領（十二名，造型與一般怪物不重複） ===================== */
  const mp = (f, pose, p) => { const mv = pose === 'move'; return { mv, B: Math.round(p.dn || 0) + (mv ? f & 1 : f === 1 || f === 2 ? 1 : 0), st: mv ? [-4, 0, 4, 0][f] : p.st || 0, sw: [0, 1, 0, -1][f] }; };   // p：姿勢參數（見下方 PS 表）
  const arm2 = (q, sx, sy, h, col, th) => { const up = h[1] < sy - 6, ex = (sx + h[0]) / 2 + (up ? 3 : 1), ey = (sy + h[1]) / 2 + (up ? 0 : 2); q.l(sx, sy, ex, ey, col, th).l(ex, ey, h[0], h[1], col, Math.max(2, th - 1)); return [ex, ey]; };
  const wpn = (w, h, fn) => { const mw = () => { const q = pen(w, h, 0, -(h >> 1) + 5); fn(q); return finish(q.c); }, s = mw(); s.at = z => small(z, mw)(); return s; };
  const CLUB = wpn(20, 100, q => { q.r(-1.5, -6, 3, 18, '#5a3a22').p([[-3, -8], [3, -8], [6, -36], [1, -44], [-5, -37]], '#6e4a2a').l(-2, -12, -3, -36, '#8a6038'); for (const v of [[-5, -18], [5, -22], [-6, -30], [6, -33], [0, -44], [-3, -40], [4, -28]]) q.r(v[0] - 1, v[1], 2, 2, '#d8d8e0'); });
  const GAE = wpn(14, 120, q => { q.r(-1, -40, 2, 92, '#7a4a2a').l(0, -38, 0, 48, '#9a6a3a').p([[0, -56], [3, -46], [1, -42], [-1, -42], [-3, -46]], '#d8dce8'); for (let i = 0; i < 3; i++) q.p([[-1, -42 + i * 4], [-4, -38 + i * 4], [-1, -40 + i * 4]], '#b8bcc8').p([[1, -42 + i * 4], [4, -38 + i * 4], [1, -40 + i * 4]], '#b8bcc8'); q.r(-2, -39, 4, 2, '#c9973a'); });
  const AXEG = wpn(34, 120, q => { q.r(-1.5, -42, 3, 94, '#4a3a22').l(0, -40, 0, 50, '#6a5232').p([[1, -46], [14, -54], [16, -40], [14, -26], [1, -32]], '#a8c8a8').l(15, -52, 15, -28, '#e8f4e8').p([[-1, -44], [-7, -40], [-1, -36]], '#a8c8a8').r(-2, -48, 4, 4, '#3a6a3a'); for (let i = 0; i < 3; i++) q.d(0, -10 + i * 14, '#7ad87a'); });
  const KNIFE = wpn(10, 40, q => { q.p([[0, -14], [2, -4], [-2, -4]], '#e8eef8').l(0, -12, 0, -5, '#ffffff').r(-3, -4, 6, 2, '#c9973a').r(-1, -2, 2, 6, '#5a2a4a'); });
  const STAFFW = wpn(20, 96, q => { q.l(0, 46, 1, 20, '#4a3a2a', 3).l(1, 20, -2, -10, '#4a3a2a', 3).l(-2, -10, 2, -34, '#4a3a2a', 3).l(2, -34, -4, -42, '#4a3a2a', 2).l(2, -34, 7, -44, '#4a3a2a', 2).l(-2, -10, -7, -18, '#4a3a2a', 2); q.e(1, -38, 3, 3, '#b48cff').d(0, -39, '#ffffff'); });
  const sst = (S, W, H, build) => stack(Math.round(W * S), Math.round(H * S), (part, meta) => { build((fn, o, dx, dy) => part(q => fn(scl(q, S)), o, dx, dy), meta); for (const k of ['hand', 'eye', 'palm', 'mouth']) if (meta[k]) meta[k] = [meta[k][0] * S, meta[k][1] * S]; });   // 同一套座標放大畫：線條與色塊都跟著變粗
  const SC = { fachan: 1.15, glaistig: 1.35, afanc: 1.15, aillen: 1.3, twrch: 1, carman: 1.35, scathach: 1.22, roth: 1, muirdris: 1.05, greenknight: 1.1, fintan: 1, bricriu: 1.35, bard: 1.35, smith: 1.25, pilgrim: 1.3, seer: 1.35, pucabeast: 1.05 };
  const quadLeg = (q, x, y0, len, s, col, hoof, th) => { const kx = x + s * 0.55, ky = y0 + len * 0.58; q.e(x, y0 + len * 0.18, th * 0.75, len * 0.3, col).l(x, y0 + len * 0.3, kx, ky, col, th - 1).l(kx, ky, x + s, y0 + len - 2, col, Math.max(2, th - 3)).r(x + s - (th >> 1), y0 + len - 3, th + 1, 3, hoof).d(x + s, y0 + len - 1, '#000000'); };   // 腿：上粗下細，蹄子中間分趾
  const MA = {
    fachan: { top: Math.round(82 * SC.fachan), wep: CLUB, rot: { idle: 0.4, move: 0.55, wind: -0.75, strike: 2.1 }, back: { wind: 1 }, frame: (f, pose, ph, p) => sst(SC.fachan, 104, 100, (part, meta) => {   // 法漢：獨腳、獨臂、胸口正中伸出手臂，獨眼，頭頂一撮羽毛，披著羽毛斗篷
      const { mv, sw } = mp(f, pose, p), y0 = (mv ? [0, -3, -6, -3][f] : f & 1) + Math.round(p.dn), SK = '#8a96a8', SK2 = '#6a7488', FE = '#232742', FE2 = '#363c62', FE3 = '#58609a';
      part(q => { q.l(0, -24 + y0, 1, -10 + y0, SK2, 8).e(1, -12 + y0, 5, 5, SK2).l(1, -10 + y0, 1, -4 + (mv ? 0 : y0), SK2, 6); q.r(-5, -5, 14, 5, '#4a3a2a').r(8, -4, 3, 4, '#4a3a2a').d(10, -2, '#d8d8e0').d(6, -2, '#d8d8e0'); });
      part(q => { q.p([[-15, -58 + y0], [13, -58 + y0], [20, -34 + y0], [16, -20 + y0 + sw], [7, -24 + y0], [0, -17 + y0], [-7, -24 + y0], [-16, -19 + y0 - sw], [-21, -34 + y0]], FE); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const x = -15 + i * 6 + (j & 1) * 3, y = -52 + j * 8 + y0; if (j === 3 && Math.abs(x) > 14) continue; q.p([[x - 2, y], [x, y + 7], [x + 2, y]], j === 0 ? FE3 : FE2); } });
      const hx = 2, hy = -66 + y0;
      part(q => { q.e(hx, hy, 11, 10, SK).e(hx - 3, hy + 2, 7, 6, SK2).p([[hx - 4, hy - 8], [hx - 2, hy - 19], [hx + 1, hy - 10], [hx + 5, hy - 18], [hx + 6, hy - 8]], FE3).p([[hx - 6, hy + 4], [hx + 9, hy + 4], [hx + 7, hy + 8], [hx - 4, hy + 8]], '#3a2430'); });
      part(q => { q.e(hx + 1, hy - 2, 5 + p.eye, 4.5 + p.eye * 0.6, '#fff6d0').e(hx + 1, hy - 2, 2.6 + p.eye, 2.6 + p.eye, p.eye > 0.5 ? '#ffffff' : ph ? '#7fd8ff' : '#ffb030').r(hx, hy - 3, 2, 2, INK).l(hx - 5, hy - 7, hx + 7, hy - 7, '#2a2030', 2); for (let i = -4; i <= 6; i += 2) q.d(hx + i, hy + 5, '#f4ecd8'); }, FLAT);
      const sh = [4, -48 + y0], hand = [p.hf[0], p.hf[1] + y0];
      part(q => { arm2(q, sh[0], sh[1], hand, SK, 7); q.e(hand[0], hand[1], 4, 4, SK).r(sh[0] - 4, sh[1] + 5, 9, 2, '#c9a24a'); });
      meta.hand = hand; meta.eye = [hx + 1, hy - 2];
    }) },
    glaistig: { top: Math.round(66 * SC.glaistig), frame: (f, pose, ph, p) => sst(SC.glaistig, 80, 80, (part, meta) => {   // 格拉斯提格：上身是綠衣金髮的女子，裙下是一雙毛茸茸的羊腿與黑蹄，額上兩支小角
      const { mv, B, st, sw } = mp(f, pose, p), GS = '#f2dcc8', GR = ph ? '#2f7a5a' : '#3f8a4a', GR2 = '#245a36', GR3 = '#7ad08a', GT = '#7a5a3a', GT2 = '#5a4028', GH = '#f0d060', GH2 = '#c8a030';
      const gleg = (q, x, s, col, up) => q.l(x, -28, x + 4 + s, -16 - up, col, 6).l(x + 4 + s, -16 - up, x - 1 + s * 1.3, -8 - up * 1.4, col, 4).l(x - 1 + s * 1.3, -8 - up * 1.4, x + 1 + s * 1.6, -2 - up * 1.7, col, 3).r(x - 1 + s * 1.6, -3 - up * 1.7, 5, 3, '#1a1210');
      part(q => { q.p([[-4, -60 + B], [-14 + sw, -44], [-16 + sw, -26], [-8, -30], [-6, -46]], GH2); });                       // 背後垂下的長髮
      part(q => gleg(q, -2, mv ? -st : p.kb, GT2, 0)); part(q => gleg(q, 3, mv ? st : p.kk, GT, p.ky));
      part(q => { q.p([[-6, -46 + B], [6, -46 + B], [9, -36], [13, -24 + sw], [7, -27], [1, -22 - sw], [-5, -27], [-12, -24 - sw], [-9, -36]], GR).l(-8, -36, -11, -25, GR2).l(8, -36, 11, -25, GR3).l(-12, -25, 13, -25, GH2); for (let x = -9; x <= 10; x += 3) q.d(x, -26, '#f4e8a0'); });
      const hb = [p.hb[0], p.hb[1] + B], hf = [p.hf[0], p.hf[1] + B];
      part(q => arm2(q, -5, -50 + B, hb, '#d8c0aa', 3));
      part(q => { q.p([[-5, -52 + B], [5, -52 + B], [6, -45 + B], [-6, -45 + B]], GR).p([[-2, -52 + B], [3, -52 + B], [1, -48 + B]], GS).r(-6, -46 + B, 12, 2, GH2); });
      const hx = 1, hy = -58 + B;
      part(q => { q.e(hx, hy, 5, 5.5, GS); });
      part(q => { q.p([[hx - 6, hy + 5], [hx - 7, hy - 3], [hx - 3, hy - 7], [hx + 3, hy - 7], [hx + 6, hy - 3], [hx + 4, hy - 4], [hx, hy - 5], [hx - 4, hy - 2], [hx - 4, hy + 6]], GH).l(hx + 5, hy - 2, hx + 7, hy + 10, GH, 2).l(hx - 3, hy - 8, hx - 6, hy - 12, '#e8dcc0').l(hx + 2, hy - 8, hx + 1, hy - 12, '#e8dcc0'); });
      part(q => { q.r(hx, hy - 2, 2, 2, ph ? '#ffe060' : '#2a7a4a').r(hx + 3, hy - 2, 2, 2, ph ? '#ffe060' : '#2a7a4a').l(hx - 1, hy - 3, hx + 5, hy - 3, '#a87a40').r(hx + 2, hy + 2, 2, 1, '#c0506a'); }, FLAT);
      part(q => arm2(q, 5, -50 + B, hf, GS, 3));
      meta.hand = hf;
    }) },
    afanc: { top: Math.round(52 * SC.afanc), frame: (f, pose, ph, p) => sst(SC.afanc, 128, 72, (part, meta) => {   // 阿凡克：長長扁扁的身體，寬尾巴、滿口尖牙、背上一排鱗甲
      const { mv, B, st, sw: sw0 } = mp(f, pose, p), C1 = '#4a6a5a', C2 = '#2e4a3e', C3 = '#6a9078', BE = '#b0b88a', open = p.op, sw = sw0 + p.tl, hd = p.hd;
      part(q => { q.p([[-24, -18 + B], [-46, -22 + sw], [-58, -16 + sw * 2], [-52, -8 + sw], [-26, -10 + B]], C2); for (let i = 0; i < 4; i++) q.l(-50 + i * 7, -19 + sw, -48 + i * 7, -10 + sw, '#1e3028'); });
      part(q => { quadLeg(q, -14, -14 + B, 12, -st, C2, '#1a2a22', 5); quadLeg(q, 16, -14 + B, 12, st, C2, '#1a2a22', 5); });
      part(q => { q.e(-2, -18 + B, 30, 12, C1).e(-4, -12 + B, 24, 5, BE); for (let y = -26; y <= -16; y += 3) for (let x = -26 + ((y / 3) & 1) * 3; x <= 22; x += 6) if ((x / 30) ** 2 + ((y + 18) / 12) ** 2 < 0.8) q.d(x, y + B, '#3a5a4a').d(x + 1, y + B + 1, '#3a5a4a'); for (let i = 0; i < 7; i++) q.p([[-24 + i * 7, -27 + B - Math.sin(i / 6 * Math.PI) * 3], [-21 + i * 7, -33 + B - Math.sin(i / 6 * Math.PI) * 4], [-18 + i * 7, -27 + B - Math.sin(i / 6 * Math.PI) * 3]], ph ? '#8af0e0' : C3); });
      part(q => { q.p([[22, -26 + B], [42, -24 + B + hd * 0.7], [52, -20 + B + hd], [50, -17 + B + hd], [26, -17 + B]], C1).p([[24, -16 + B], [50, -16 + B + open * 0.6 + hd], [46, -11 + B + open + hd * 0.8], [26, -10 + B]], C2).e(26, -26 + B + hd * 0.2, 4, 3, C3); });
      part(q => { q.r(27, -28 + B + hd * 0.2, 3, 2, ph ? '#ffe060' : '#f0e060').d(28, -28 + B + hd * 0.2, INK).d(50, -20 + B + hd, INK); for (let x = 30; x <= 48; x += 3) { const h = hd * (x - 24) / 26; q.d(x, -16 + B + h, '#f4f0e0'); q.d(x + 1, -16 + B + open * 0.6 + h, '#f4f0e0'); } }, FLAT);
      part(q => { quadLeg(q, -10, -12 + B, 11, st, C1, '#1a2a22', 6); quadLeg(q, 20, -12 + B, 11, -st, C1, '#1a2a22', 6); });
      meta.hand = meta.mouth = [50, -18 + B + hd];
    }) },
    aillen: { top: Math.round(74 * SC.aillen), float: 7, frame: (f, pose, ph, p) => sst(SC.aillen, 84, 96, (part, meta) => {   // 艾倫：深紅長袍、火焰般的亂髮，抱著一把豎琴，下襬是燒著的碎布
      const { B, sw } = mp(f, pose, p), R1 = '#7a1e1e', R2 = '#561414', R3 = '#a83a2a', HR = '#ff7a2a', HR2 = '#ffb03a', SK = '#f0d8c8';
      part(q => { q.p([[-7, -56 + B], [7, -56 + B], [11, -34], [16, -6 + sw], [8, -12], [2, -4 - sw], [-4, -12], [-10, -5 + sw], [-16, -8 - sw], [-11, -34]], R1).l(-6, -50, -12, -10, R2).l(5, -50, 10, -10, R3).r(-8, -40 + B, 16, 2, '#c9973a'); });
      part(q => { for (let i = 0; i < 5; i++) q.d(-14 + i * 7 + (f * 3) % 4, -6 - ((f * 5 + i * 3) % 6), i % 2 ? HR2 : HR); }, FLAT);
      const hy = -64 + B, hx = 1 + p.ln;
      part(q => { q.p([[hx - 9, hy + 6], [hx - 12, hy - 4], [hx - 8, hy - 12], [hx - 4, hy - 9], [hx - 2, hy - 16], [hx + 2, hy - 10], [hx + 7, hy - 14], [hx + 7, hy - 5], [hx + 11, hy - 2], [hx + 7, hy + 4]], ph ? HR2 : HR); });
      part(q => { q.e(hx, hy, 5, 6, SK).l(hx - 2, hy + 5, hx + 3, hy + 5, '#3a1414'); });
      part(q => { q.r(hx, hy - 2, 2, 2, '#ffe060').r(hx + 3, hy - 2, 2, 2, '#ffe060').l(hx - 1, hy - 4, hx + 5, hy - 4, '#8a2a14'); if (p.op > 0) q.r(hx + 1, hy + 3, 3 + p.op, 1 + p.op, p.op > 2 ? HR2 : '#3a1414'); }, FLAT);
      const hy2 = p.hp[1] + B, hx2 = p.hp[0];
      part(q => { q.l(hx2 - 6, hy2 + 10, hx2 - 4, hy2 - 12, '#c9973a', 3).l(hx2 - 4, hy2 - 12, hx2 + 8, hy2 - 8, '#c9973a', 3).l(hx2 + 8, hy2 - 8, hx2 - 6, hy2 + 10, '#a87a2a', 2); for (let i = 0; i < 4; i++) q.l(hx2 - 4 + i * 3, hy2 - 11 + i, hx2 - 5 + i * 3, hy2 + 7 - i * 4, '#fff0c0'); q.d(hx2 - 4, hy2 - 13, '#ff5a3a'); });   // 豎琴
      part(q => { arm2(q, 5, -52 + B, [hx2 + 2 + p.sm, hy2 + 2 - Math.abs(p.sm) * 0.4], SK, 3); arm2(q, -5, -52 + B, [hx2 - 5, hy2 + 4], '#d8bca8', 3); });
      meta.hand = [hx + 4, hy + 4]; meta.mouth = [hx + 5, hy + 4];
    }) },
    twrch: { top: Math.round(70 * SC.twrch), frame: (f, pose, ph, p) => sst(SC.twrch, 124, 84, (part, meta) => {   // 特爾赫．特魯伊斯：黑色巨豬，背脊一排硬鬃，彎刀似的獠牙，耳朵中間夾著銀梳、剪刀與剃刀
      const { mv, B, st } = mp(f, pose, p), C1 = '#2e2426', C2 = '#1c1618', C3 = '#4a3a3e', low = p.low, br = p.br;
      part(q => { quadLeg(q, -24, -20 + B, 19, -st, C2, '#120c0c', 7); quadLeg(q, 18, -22 + B, 21, st, C2, '#120c0c', 7); });
      part(q => { q.e(-6, -34 + B, 34, 17, C1).e(14, -40 + B, 18, 14, C1).e(-6, -24 + B, 26, 6, C3); q.l(-38, -36 + B, -44, -30 + B, C1, 2).l(-44, -30 + B, -42, -26 + B, C1, 2); for (let i = 0; i < 12; i++) { const x = -30 + i * 5, y = -48 + B - Math.sin((i + 1) / 13 * Math.PI) * 9; q.p([[x - 2, y + 2], [x + 1 - br * 0.3, y - 7 - (i % 3) - br], [x + 3, y + 2]], ph && i % 2 ? '#ff7a2a' : br > 2 && i % 2 ? '#8a6a5a' : C3); } });
      const hx = 34, hy = -32 + B + low;
      part(q => { q.p([[hx - 10, hy - 14], [hx + 6, hy - 8], [hx + 18, hy + 4], [hx + 18, hy + 10], [hx + 4, hy + 10], [hx - 10, hy + 6]], C1).e(hx + 17, hy + 7, 3, 4, '#5a3a3a').p([[hx - 4, hy - 12], [hx - 8, hy - 22], [hx + 1, hy - 13]], C3); });
      part(q => { q.l(hx + 8, hy + 8, hx + 12, hy - 2, ph ? '#ffd0a0' : '#f4ecd8', 3).l(hx + 12, hy - 2, hx + 9, hy - 7, '#f4ecd8', 2).l(hx + 3, hy + 6, hx + 5, hy, '#f4ecd8', 2).l(hx - 6, hy - 16, hx - 1, hy - 24, '#d8dce8', 2).l(hx - 3, hy - 17, hx + 2, hy - 22, '#c0c4d0').d(hx - 1, hy - 24, '#ffffff'); });
      part(q => { q.r(hx + 2, hy - 6, 2, 2, ph ? '#ffb03a' : '#ff3a2a'); }, FLAT);
      part(q => { quadLeg(q, -18, -20 + B, 20, st, C1, '#120c0c', 8); quadLeg(q, 24, -22 + B, 22, -st, C1, '#120c0c', 8); });
      meta.hand = [hx + 16, hy + 6];
    }) },
    carman: { top: Math.round(64 * SC.carman), wep: STAFFW, rot: { idle: 0.15, move: 0.2, wind: -0.3, strike: 0.7 }, frame: (f, pose, ph, p) => sst(SC.carman, 84, 84, (part, meta) => {   // 卡爾曼：駝背的老巫婆，破爛的紫黑披肩、垂地白髮、尖鼻，肩上停著一隻烏鴉，空著的手冒出枯萎的光
      const { mv, B, st, sw } = mp(f, pose, p), SH = '#3a2a4a', SH2 = '#241a30', SH3 = '#5a4472', SK = '#c8c4a8', HW = '#e8e8e0';
      part(q => { q.p([[-2, -56 + B], [-9, -46], [-12 + sw, -24], [-7, -28], [-4, -44]], '#b8b8b0'); for (let i = 0; i < 3; i++) q.l(-4 - i * 2, -50 + B, -8 - i * 2 + sw, -26 + i * 2, '#d8d8d0'); });
      part(q => { q.l(-3, -16, -4 - st, -2, '#2a2020', 3).l(4, -16, 5 + st, -2, '#2a2020', 3).r(-6 - st, -3, 4, 3, '#1a1410').r(4 + st, -3, 4, 3, '#1a1410'); });
      part(q => { q.p([[-8, -50 + B], [8, -48 + B], [14, -30], [16, -12 + sw], [10, -16], [5, -9], [0, -15 - sw], [-6, -9], [-11, -15], [-16, -11 + sw], [-13, -30]], SH); for (let i = 0; i < 6; i++) q.l(-12 + i * 5, -40 + (i % 2) * 4, -14 + i * 6, -12, SH2); q.p([[-10, -50 + B], [10, -48 + B], [6, -38 + B], [-6, -38 + B]], SH3); });
      const hx = 5, hy = -52 + B;
      part(q => { q.e(hx, hy, 5, 5.5, SK).p([[hx + 3, hy - 1], [hx + 10, hy + 2], [hx + 4, hy + 2]], SK).p([[hx - 5, hy + 3], [hx - 6, hy - 4], [hx - 2, hy - 8], [hx + 4, hy - 8], [hx + 7, hy - 5], [hx + 3, hy - 6], [hx - 2, hy - 4], [hx - 3, hy + 5]], HW).l(hx - 4, hy + 2, hx - 6, hy + 10, HW).r(hx - 1, hy + 4, 2, 2, '#9a9880'); });
      part(q => { q.r(hx + 1, hy - 2, 2, 2, ph ? '#ff5aff' : '#b8ff5a').l(hx - 1, hy - 4, hx + 4, hy - 3, '#6a6a60').l(hx + 1, hy + 3, hx + 5, hy + 4, '#3a2a2a').d(hx + 3, hy + 4, '#e8e0c0'); }, FLAT);
      part(q => { q.e(-8, -52 + B, 4, 3, '#16121c').e(-5, -55 + B, 2.5, 2.5, '#16121c').p([[-3, -55 + B], [0, -54 + B], [-3, -53 + B]], '#3a3020').p([[-12, -52 + B], [-16, -49 + B], [-11, -50 + B]], '#16121c'); }, null);   // 肩上的烏鴉
      part(q => q.d(-5, -56 + B, '#ff3a3a'), FLAT);
      const hb = [p.hb[0], p.hb[1] + B], hf = [p.hf[0], p.hf[1] + B];
      part(q => { arm2(q, -5, -46 + B, hb, SK, 3); q.e(hb[0], hb[1], 3, 3, ph ? '#e0a8ff' : '#b8ff8a'); });
      part(q => arm2(q, 6, -46 + B, hf, SK, 3));
      meta.hand = hf; meta.palm = hb;
    }) },
    scathach: { top: Math.round(74 * SC.scathach), wep: GAE, rot: { idle: 0.15, move: 0.3, wind: 1.35, strike: 1.57 }, back: { wind: 1 }, frame: (f, pose, ph, p) => sst(SC.scathach, 88, 96, (part, meta) => {   // 斯卡哈：黑髮高馬尾、青銅與皮甲、深紅披風，手持帶倒鉤的長槍
      const { mv, B, st, sw } = mp(f, pose, p), lean = p.ln, SK = '#e8c8a8', AR = '#3a3040', AR2 = '#26202c', BR = '#c9973a', CL = ph ? '#ff3a4a' : '#9a1e2a';
      part(q => { q.p([[-6 + lean, -58 + B], [5 + lean, -58 + B], [4, -36], [-2 - (mv ? 6 : 0), -14 + sw], [-12 - (mv ? 8 : 0), -16 - sw], [-14, -36]], CL).l(-8, -50, -12 - (mv ? 6 : 0), -18, '#6a1018'); });
      part(q => { q.l(-3, -30, -4 - st, -16, AR2, 5).l(-4 - st, -16, -4 - st, -3, '#5a4a38', 4).r(-7 - st, -3, 6, 3, '#1a1410'); q.l(4, -30, 6 + st, -16, AR, 5).l(6 + st, -16, 6 + st, -3, '#7a6448', 4).r(4 + st, -3, 7, 3, '#1a1410').r(5 + st, -14, 3, 9, BR); });
      part(q => { q.p([[-7 + lean, -56 + B], [7 + lean, -56 + B], [8, -34 + B], [-8, -34 + B]], AR).p([[-8, -34 + B], [8, -34 + B], [10, -26], [-10, -26]], '#5a4a38'); for (let x = -8; x <= 8; x += 4) q.l(x, -34 + B, x + (x > 0 ? 1 : -1), -26, AR2); q.r(-7 + lean, -42 + B, 14, 2, BR).l(-5 + lean, -54 + B, 5 + lean, -46 + B, BR, 2); });
      const hx = 1 + lean, hy = -63 + B;
      part(q => { q.p([[hx - 6, hy - 6], [hx - 10, hy - 12], [hx - 16, hy - 4 + sw], [hx - 18, hy + 8 + sw], [hx - 12, hy], [hx - 5, hy + 1]], '#16121a'); });   // 馬尾
      part(q => { q.e(hx, hy, 5.5, 6, SK).p([[hx - 6, hy + 2], [hx - 6, hy - 5], [hx - 2, hy - 8], [hx + 4, hy - 8], [hx + 7, hy - 4], [hx + 3, hy - 5], [hx - 2, hy - 3]], '#16121a').r(hx - 5, hy - 7, 10, 1, BR); });
      part(q => { q.r(hx + 1, hy - 1, 2, 1, '#1a1410').r(hx + 4, hy - 1, 2, 1, '#1a1410').d(hx + 2, hy - 1, ph ? '#ff5a5a' : '#6a8ab0').r(hx + 2, hy + 3, 3, 1, '#a04050'); }, FLAT);
      const hb = [p.hb[0], p.hb[1] + B], hf = [p.hf[0], p.hf[1] + B];
      part(q => { arm2(q, -6 + lean, -53 + B, hb, '#d0b090', 3); q.r(hb[0] - 1, hb[1] - 3, 3, 3, BR); });
      part(q => { arm2(q, 6 + lean, -53 + B, hf, SK, 3); q.r(hf[0] - 2, hf[1] - 4, 3, 3, BR); });
      meta.hand = hf;
    }) },
    roth: { top: Math.round(68 * SC.roth), spin: true, frame: (f, pose, ph, p) => sst(SC.roth, 96, 96, (part, meta) => {   // 羅斯．拉瑪赫：鐵與青銅打成的飛輪，輻條末端是槳，輪心燒著雷火
      const a0 = f * Math.PI / 16, cy = -34, R = 26, RIM = ph ? '#f4e0b0' : '#4a4048', RIM2 = '#2e282e', G1 = '#c9973a';
      part(q => { for (let i = 0; i < 8; i++) { const a = a0 + i * Math.PI / 4, cs = Math.cos(a), sn = Math.sin(a); q.l(cs * 6, cy + sn * 6, cs * (R + 6), cy + sn * (R + 6), '#6a5032', 3); const px = cs * (R + 8), py = cy + sn * (R + 8); q.e(px, py, 3.5, 3.5, '#8a6a40'); } });
      part(q => { for (let k = 0; k < 64; k++) { const a = k / 64 * TAU, x = Math.cos(a), y = Math.sin(a); q.l(x * (R - 3), cy + y * (R - 3), x * (R + 1), cy + y * (R + 1), (k & 7) === 0 ? G1 : y < -0.3 ? RIM : RIM2, 2); } });
      part(q => { q.e(0, cy, 8, 8, '#3a3038').e(0, cy, 5, 5, ph ? '#ffffff' : '#ffe066').d(-1, cy - 2, '#ffffff'); }, null);
      part(q => { for (let i = 0; i < 6; i++) { const a = a0 * 2 + i * 1.05, r = R + 4 + ((f + i) % 3) * 2; q.d(Math.cos(a) * r, cy + Math.sin(a) * r, i % 2 ? '#ffe066' : '#ff8a2a'); } }, FLAT);
      meta.hand = [0, cy];
    }) },
    muirdris: { top: Math.round(58 * SC.muirdris), frame: (f, pose, ph, p) => sst(SC.muirdris, 128, 80, (part, meta) => {   // 穆爾德里斯：長滿藤壺的圓殼、一大一小的鉗子、細長的步足、眼柄
      const { mv, B, st } = mp(f, pose, p), C1 = '#2f6a7a', C2 = '#1e4a56', C3 = '#5aa0b0', SH = ph ? '#ff8a6a' : '#e86a5a', op = p.op, cl = p.cl, up = p.up, tk = p.tk > 0.5;
      if (!tk) part(q => { for (let i = 0; i < 3; i++) { const x = -20 + i * 12, s = (i % 2 ? st : -st) * 0.6; q.l(x, -18 + B, x - 8 + s, -10, C2, 3).l(x - 8 + s, -10, x - 12 + s, -1, C2, 2); } });
      if (!tk) part(q => { q.l(18, -24 + B, 30 + cl * 0.6, -30 + B, C2, 5).p([[28 + cl * 0.6, -34 + B], [40 + cl * 0.6, -36 + B - op], [44 + cl * 0.6, -30 + B], [36 + cl * 0.6, -28 + B]], C2); });   // 小鉗
      part(q => { q.e(0, -26 + B, 30, 17, C1).e(-4, -34 + B, 20, 8, C3); for (const v of [[-14, -36], [8, -38], [-2, -30], [14, -30], [-20, -26], [4, -24]]) q.e(v[0], v[1] + B, 2.5, 2, '#d8e0d0').d(v[0], v[1] + B, '#8a9888'); if (ph) for (let i = 0; i < 4; i++) q.l(-10 + i * 7, -40 + B, -6 + i * 7, -28 + B, '#ff8a6a'); });
      part(q => { q.l(10, -40 + B, 13, -50 + B, C2, 2).l(16, -40 + B, 20, -49 + B, C2, 2).e(13, -51 + B, 2, 2, '#f0f0a0').e(20, -50 + B, 2, 2, '#f0f0a0'); for (let i = 0; i < 4; i++) q.l(22 + i * 2, -22 + B, 24 + i * 2, -16 + B + (i % 2) * 2, '#a85a6a'); });
      if (!tk) part(q => { for (let i = 0; i < 3; i++) { const x = -16 + i * 12, s = (i % 2 ? -st : st) * 0.6; q.l(x, -16 + B, x + 6 + s, -9, C1, 4).l(x + 6 + s, -9, x + 8 + s, -1, C1, 3); } });
      if (!tk) part(q => { const Y = B - up; q.l(20, -20 + B, 34 + cl, -22 + Y, C1, 7); if (p.nc) { q.e(34 + cl, -22 + Y, 4, 4, C2); return; } q.p([[32 + cl, -30 + Y - op], [52 + cl, -34 + Y - op * 1.5], [58 + cl, -26 + Y - op], [46 + cl, -24 + Y]], SH).p([[32 + cl, -22 + Y], [52 + cl, -16 + Y + op], [56 + cl, -20 + Y + op * 0.5], [46 + cl, -24 + Y]], SH).d(56 + cl, -28 + Y - op, '#ffd8c8'); });   // 大鉗（射出去時手上是空的）
      meta.hand = [52 + cl, -24 + B - up];
    }) },
    greenknight: { top: Math.round(86 * SC.greenknight), wep: AXEG, rot: { idle: 0.2, move: 0.35, wind: -0.9, strike: 2.0 }, back: { wind: 1 }, frame: (f, pose, ph, p) => sst(SC.greenknight, 100, 112, (part, meta) => {   // 綠騎士：綠皮膚、綠鬍子、綠鎧甲的巨人，一手冬青枝、一手巨斧；二階段頭掉了，拎在手上
      const { mv, B, st, sw } = mp(f, pose, p), lean = p.ln, GK = '#9ad08a', GK2 = '#6aa860', GA = '#2f6a3a', GA2 = '#1e4a28', GA3 = '#6ac07a', GB = '#2e6a2a';
      part(q => { q.p([[-10 + lean, -70 + B], [8 + lean, -70 + B], [8, -44], [2, -16 + sw], [-12, -18 - sw], [-18, -44]], '#2a5a2a'); });
      part(q => { q.l(-5, -36, -6 - st, -18, GA2, 8).l(-6 - st, -18, -6 - st, -4, GA2, 7).r(-11 - st, -4, 10, 4, '#1a2a1a'); q.l(5, -36, 7 + st, -18, GA, 8).l(7 + st, -18, 7 + st, -4, GA, 7).r(3 + st, -4, 11, 4, '#1a2a1a').r(4 + st, -20, 6, 3, '#c9973a'); });
      part(q => { q.p([[-13 + lean, -70 + B], [13 + lean, -70 + B], [14 + lean, -46 + B], [11, -34], [-11, -34], [-14 + lean, -46 + B]], GA); for (let y = -66; y < -36; y += 3) for (let x = -11 + ((y / 3) & 1); x <= 11; x += 2) if ((x + y) % 3 === 0) q.d(x + lean * 0.5, y + B, GA3); q.r(-12 + lean, -46 + B, 24, 3, '#c9973a').p([[-11, -34], [11, -34], [13, -26], [-13, -26]], GA2); });
      part(q => { q.e(lean - 13, -66 + B, 6, 5, GA3).e(lean + 13, -66 + B, 6, 5, GA3); });
      const hx = 1 + lean, hy = -78 + B;
      const head = (q, x, y) => { q.e(x, y, 7, 7.5, GK).p([[x - 7, y + 2], [x + 8, y + 2], [x + 6, y + 14], [x + 1, y + 19], [x - 5, y + 12]], GB).l(x - 1, y + 6, x, y + 16, '#5aa04a').l(x + 3, y + 6, x + 4, y + 14, '#5aa04a').r(x + 1, y + 3, 5, 2, '#1a3a1a').p([[x - 8, y + 3], [x - 8, y - 5], [x - 3, y - 9], [x + 4, y - 9], [x + 8, y - 4], [x + 4, y - 6], [x - 3, y - 4]], GB); };
      if (!ph) { part(q => head(q, hx, hy)); part(q => { q.r(hx + 1, hy - 2, 2, 2, '#ffe060').r(hx + 5, hy - 2, 2, 2, '#ffe060').l(hx, hy - 4, hx + 7, hy - 4, '#2e5a2a'); }, FLAT); }
      else part(q => { q.e(hx, hy + 6, 5, 3, '#8a2a2a').e(hx, hy + 6, 3, 2, '#c84a4a'); });
      const hb = [p.hb[0] - (ph ? 5 : 0), p.hb[1] + B + (ph ? 9 : 0)], hf = [p.hf[0], p.hf[1] + B];
      part(q => { arm2(q, -12 + lean, -66 + B, hb, GA2, 6); q.e(hb[0], hb[1], 3.5, 3.5, GK2); if (ph) { if (!p.nh) head(q, hb[0], hb[1] - 14); } else { q.l(hb[0], hb[1], hb[0] - 4, hb[1] - 20, '#4a3a22', 2); for (const v of [[-4, -20], [-8, -16], [0, -16], [-6, -11], [-2, -24]]) q.p([[hb[0] + v[0] - 3, hb[1] + v[1]], [hb[0] + v[0], hb[1] + v[1] - 3], [hb[0] + v[0] + 3, hb[1] + v[1]], [hb[0] + v[0], hb[1] + v[1] + 3]], '#2a7a2a'); } });
      if (ph && p.nh) { /* 頭還在地上 */ } else if (ph) part(q => { q.r(hb[0] + 1, hb[1] - 16, 2, 2, '#ffe060').r(hb[0] + 5, hb[1] - 16, 2, 2, '#ffe060').r(hb[0] + 1, hb[1] - 10, 5, 2, '#1e3a1e'); }, FLAT);
      else part(q => { for (const v of [[-3, -22], [-7, -17], [1, -14]]) q.d(hb[0] + v[0], hb[1] + v[1], '#ff3a3a'); }, FLAT);
      part(q => { arm2(q, 12 + lean, -66 + B, hf, GA, 7); q.e(hf[0], hf[1], 4, 4, GK); });
      meta.hand = hf;
    }) },
    fintan: { wings: true, top: Math.round(92 * SC.fintan), float: 18, frame: (f, pose, ph, p) => sst(SC.fintan, 124, 112, (part, meta) => {   // 芬坦：化成巨鷹的長者，雙翼展開拍動，彎喙、利爪、帶橫斑的胸羽
      const flap = p.fv ? p.fl : [-14, -4, 10, -4][f], C1 = '#6a4a2a', C2 = '#4a3218', C3 = '#c8a070', C4 = '#f0e0c0', EY = ph ? '#ffe060' : '#ffb030';
      const wing = (q, sd, col, col2) => { const tx = sd * 56, ty = -64 + flap, mx = sd * 30, my = -62 + flap * 0.5;
        for (let i = 0; i < 7; i++) { const k = i / 6, bx = sd * (14 + k * 40), by = my + 12 + k * (ty - my) * 0.9, L = 12 - k * 2; q.p([[bx - sd * 3, by - 4], [bx + sd * 4, by - 4], [bx + sd * 2, by + L], [bx - sd * 1, by + L - 1]], i % 2 ? col2 : col); }   // 翼後緣一片片的飛羽
        for (let i = 0; i < 3; i++) q.p([[tx - sd * 6, ty - 2 + i * 4], [tx + sd * (8 + i * 2), ty - 4 + i * 6], [tx + sd * (4 + i), ty + 2 + i * 6]], col2);   // 翼尖的初級飛羽
        q.p([[sd * 4, -60], [mx, my - 8], [tx, ty - 6], [tx + sd * 4, ty + 4], [sd * 46, ty + 10], [sd * 30, my + 12], [sd * 14, -46]], col).p([[sd * 6, -58], [mx, my - 6], [sd * 44, ty], [sd * 30, my + 2], [sd * 12, -50]], shade(col, 0.18));
        for (let i = 0; i < 4; i++) q.l(sd * (14 + i * 9), my - 2 + i * (ty - my) * 0.22, sd * (18 + i * 9), my + 6 + i * (ty - my) * 0.22, col2);
        if (ph) q.l(sd * 14, -48, tx, ty, '#ffd76a'); };
      part(q => wing(q, -1, C2, '#2a1a0a'));
      part(q => { q.p([[-6, -30], [6, -30], [10, -14], [0, -10], [-10, -14]], C1); for (let x = -7; x <= 7; x += 3) q.l(x, -26, x * 1.3, -12, C2); });   // 尾羽
      part(q => { const T = p.tn; for (const s of [-1, 1]) { const x = 5 * s + T, y = -22 - Math.abs(T) * 0.2; q.l(4 * s, -32, x, y, '#d8b040', 2).l(x, y, x - 3 - T * 0.1, y + 3, '#1a1410').l(x, y, x + 3 + T * 0.2, y + 3, '#1a1410'); if (T > 2) q.l(x, y, x + 4, y + 1, '#1a1410'); } });   // 利爪
      part(q => { q.e(0, -48, 10, 17, C1).e(1, -44, 7, 12, C4); for (let y = -54; y < -34; y += 4) q.l(-4, y, 6, y + 1, C3); });
      part(q => { q.e(3, -66, 7, 7, C1).p([[8, -68], [14, -66], [15, -61], [12, -62], [9, -63]], '#d8b040').e(1, -63, 5, 3, C4); });
      part(q => { q.r(5, -68, 2, 2, EY).d(6, -68, INK).l(3, -71, 8, -70, '#2a1a0a'); }, FLAT);
      part(q => wing(q, 1, C1, C2));
      meta.hand = [14, -64];
    }) },
    bricriu: { top: Math.round(64 * SC.bricriu), wep: KNIFE, rot: { idle: 0.6, move: 0.9, wind: -0.8, strike: 1.8 }, frame: (f, pose, ph, p) => sst(SC.bricriu, 80, 84, (part, meta) => {   // 布里克留：五顏六色的格子斗篷、尖兜帽上掛著鈴鐺、咧到耳根的笑，出手時伸出一條毒舌
      const { mv, B, st, sw } = mp(f, pose, p), dance = mv ? [0, -2, 0, -2][f] : 0, SK = '#e8c8a8', C = ['#c0304a', '#e8b030', '#7a3ab0', '#2a8a7a'];
      part(q => { q.l(-3, -22 + dance, -4 - st, -6, '#3a2a4a', 3).l(3, -22 + dance, 4 + st, -6, '#e8b030', 3).p([[-7 - st, -6], [-2 - st, -6], [-1 - st, -3], [-9 - st, -2]], '#7a3ab0').p([[2 + st, -6], [7 + st, -6], [11 + st, -5], [8 + st, -2], [2 + st, -3]], '#c0304a').d(11 + st, -6, '#e8b030'); });
      part(q => { q.p([[-7, -44 + B + dance], [7, -44 + B + dance], [11, -24 + sw + dance], [-11, -24 - sw + dance]], C[0]); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) q.r(-8 + i * 4 + (j & 1) * 2, -42 + j * 5 + B + dance, 2, 2, C[(i + j) % 4]); q.r(-8, -26 + dance, 16, 2, '#e8b030'); });
      const hx = 1, hy = -52 + B + dance;
      part(q => { q.p([[hx - 7, hy + 4], [hx - 6, hy - 6], [hx - 2, hy - 12], [hx - 10, hy - 20 + sw], [hx - 14, hy - 17 + sw], [hx + 4, hy - 9], [hx + 7, hy - 2], [hx + 6, hy + 4]], C[2]); });
      part(q => { q.e(hx + 1, hy, 5, 5, SK); });
      part(q => { q.e(hx - 14, hy - 16 + sw, 2, 2, '#e8b030'); q.r(hx + 1, hy - 2, 2, 1, INK).r(hx + 5, hy - 2, 2, 1, INK).l(hx - 1, hy + 2, hx + 6, hy + 3, '#6a1a2a').l(hx + 6, hy + 3, hx + 7, hy + 1, '#6a1a2a'); if (p.tg > 1) q.l(hx + 4, hy + 3, hx + 5 + p.tg, hy + 3 + p.tg * 0.25, ph ? '#b8ff5a' : '#e05a8a', 2).d(hx + 6 + p.tg, hy + 4 + p.tg * 0.25, ph ? '#e0ffb0' : '#ff9ab8'); }, FLAT);
      const hb = [p.hb[0], p.hb[1] + B + dance], hf = [p.hf[0], p.hf[1] + B + dance];
      part(q => arm2(q, -5, -42 + B + dance, hb, C[3], 3));
      part(q => arm2(q, 5, -42 + B + dance, hf, C[1], 3));
      meta.hand = hf;
    }) }
  };
  /* ===== 流浪 NPC：用主角同一套人形產生器（pixel.js 的 human／quad）畫，和主角一樣大；翻臉後也不變大 =====
   * make(pose, ph) 回傳那個姿勢的造型設定；ex 裡依姿勢畫手臂與道具，並記下手的位置（給武器用） */
  const HAMMER_S = wpn(10, 22, q => { q.r(-0.5, -4, 2, 13, '#6a4428').d(0, -3, '#8a5e38').r(-4, -9, 9, 5, '#5a5a66').r(-4, -9, 9, 1, '#9a9aa8').r(-4, -5, 9, 1, '#3a3a44').d(-4, -8, '#7a7a86').d(0, 9, '#3a3a44'); });
  const LANTERN_S = wpn(12, 50, q => { q.r(-0.5, -18, 2, 26, '#6a5032').d(0, -17, '#8a6a42').r(0, -21, 1, 3, '#6a5032').r(1, -22, 3, 1, '#6a5032').d(3, -21, '#3a3a40').r(1, -20, 5, 1, '#5a5a66').r(1, -19, 5, 5, '#3a3a40').r(2, -18, 3, 3, '#ffe8a0').d(3, -17, '#ffffff').r(1, -14, 5, 1, '#5a5a66'); });   // 手握在杖的下段，燈籠高過頭
  const armPose = (g, pose, col, w) => {                   // 依姿勢畫前手，回傳手的位置
    const { R, ax, bt, bl } = g;
    if (/^(slamW|heaveS|roar|leap)$/.test(pose)) { R(col, ax - 1, bt - 4, w, 6); return [ax, bt - 5]; }                             // 舉過頭
    if (/^(sweepW|throwW|dashW)$/.test(pose)) { R(col, bl - 1, bt + 2, 4, w); R(col, bl - 3, bt + 1, 3, w); return [bl - 3, bt + 2]; }   // 收到身後
    if (/^(slamS|heaveW|plunge)$/.test(pose)) { R(col, ax, bt + 3, 4, w); R(col, ax + 3, bt + 4, w, 4); return [ax + 4, bt + 8]; }     // 往前下方砸
    if (/^cast/.test(pose)) { const u = pose === 'castW' ? 1 : 0; R(col, ax, bt + 1 - u * 3, u ? w : 4, u ? 5 : w); return u ? [ax + 1, bt - 3] : [ax + 5, bt + 1 + (w >> 1)]; }
    if (/S$/.test(pose)) { R(col, ax, bt + 2, 5, w); return [ax + 5, bt + 2 + (w >> 1)]; }                                             // 往前伸
    R(col, ax, bt + 2, w, 5 + (w > 2 ? 1 : 0)); return [ax + (w >> 1), bt + 7 + (w > 2 ? 1 : 0)];
  };
  const WS = pose => /W$|roar|leap|heaveS/.test(pose) ? 'wind' : /S$|plunge/.test(pose) ? 'strike' : pose;
  const NPC_DEF = {
    bard: { top: 31, make: (pose, ph) => ({ H: 25, leg: 5, bw: 8, hw: 8, hh: 7, hair: 'long', hairLen: 4, noArm: true, belt: 0,   // 菲莉：羽毛帽、紅色長辮、青綠斗篷，抱著魯特琴
      c: { skin: '#f6dcc6', skin2: '#dcb69c', hair: '#c8502a', top: ph ? '#2a8aa0' : '#2f7a86', top2: '#1f5560', bot: '#5a3e2a', shoe: '#2e2016', cloak: '#245a66', eye: '#1e5a6a' },
      ex(g) {
        const { R, bl, bw, bt, bodyH, hx, ht, hw, hh, ax, cx, gy, f, C } = g;
        R('#e8dcc0', bl + 2, bt, 4, 2); R('#e8dcc0', bl + 3, bt + 2, 2, 1); R('#3fa0aa', bl, bt + 1, 1, bodyH - 2); R('#c8a040', bl, bt + bodyH - 4, bw, 1); R('#f2c14a', bl + 4, bt + bodyH - 4, 1, 1);
        for (let j = 0; j < 6; j++) R(j % 2 ? '#a03a1e' : '#d8602e', bl + 1 + (j > 3 ? 1 : 0), bt + j, 2, 1); R('#2a8a9a', bl + 2, bt + 6, 2, 1);   // 垂在胸前的辮子
        R('#2f6a44', hx - 1, ht - 2, hw + 1, 2); R('#4f9a5a', hx, ht - 3, hw - 2, 1); R('#2f6a44', hx + hw - 2, ht - 1, 3, 1); R('#f2c14a', hx + 1, ht - 2, 1, 1);   // 帽子
        for (let i = 0; i < 5; i++) R(i < 4 ? '#f4f0e0' : '#c8c0a0', hx - 1 - i, ht - 3 - i, 2, 1); R('#c8502a', hx - 4, ht - 6, 1, 1);   // 帽上的白羽毛
        R('#e89a8a', hx + hw - 2, ht + 4, 1, 1); R('#c0506a', hx + hw - 3, ht + hh - 2, 2, 1);
        const pw = WS(pose), up = pose === 'roar' || pose === 'slamW' ? 5 : pw === 'wind' ? 2 : 0, lx = bl + 2 + (pose === 'sweepS' ? 2 : 0), ly = bt + 4 - up;                                                         // 魯特琴：琴身斜抱在身前，琴頸往前上方伸
        R('#8a5a22', lx, ly, 6, 4); R('#c88a3a', lx + 1, ly - 1, 4, 6); R('#d8a050', lx + 1, ly, 2, 1); R('#3a2210', lx + 2, ly + 2, 1, 1);
        for (let i = 0; i < 3; i++) R('#6a3a1a', lx + 5 + i, ly - 1 - i, 1, 1); R('#4a2a12', lx + 8, ly - 5, 1, 2); R('#fff0c0', lx + 3, ly + 1, 1, 1);
        R(C.top2, ax - 1, bt + 2, 2, 3); const sm = pw === 'strike' ? (g.i & 1 ? 2 : 0) : pw === 'wind' ? -1 : 1, hy = ly + 1 + sm; R(C.skin, lx + 3, hy, 2, 1); if (pw === 'strike') { R('#fff6c8', lx + 5, ly - 2, 1, 1); R('#ffffff', lx + 6, ly - 3, 1, 1); }
        g.meta.hand = [lx + 3 - cx, -(gy - hy)];
      } }) },
    smith: { top: 29, wep: HAMMER_S, rot: { idle: 2.75, move: 2.55, wind: -0.9, strike: 1.9 }, back: { wind: 1 }, make: (pose, ph) => ({ H: 23, leg: 5, bw: 11, hw: 8, hh: 7, belt: 0, noArm: true,   // 格倫：光頭、大把薑黃鬍子、皮圍裙、粗手臂
      c: { skin: '#d8a07a', skin2: '#b07e58', top: '#5a5a66', top2: '#3e3e48', bot: '#3a3a44', shoe: '#2a1e14', eye: '#2a3a1a' },
      ex(g) {
        const { R, bl, bw, bt, bodyH, hx, ht, hw, hh, cx, gy, C } = g, AP = '#6a4a2a', AP2 = '#4a321c', BD = ph ? '#ff8a3a' : '#d86a22';
        R(AP, bl + 2, bt + 2, bw - 4, bodyH - 1); R(AP2, bl + 2, bt + bodyH - 2, bw - 4, 1); R(AP2, bl + 3, bt, 1, 2); R(AP2, bl + bw - 4, bt, 1, 2); R(AP2, bl + 4, bt + 5, 3, 2); R('#8a6a4a', bl + 3, bt + 3, 1, 3);   // 皮圍裙
        R('#f0c49a', hx + 2, ht, 3, 1); R('#6a4a3a', hx + 1, ht + 3, 1, 1); R('#a8501a', hx + hw - 6, ht + 2, 2, 1); R('#a8501a', hx + hw - 3, ht + 2, 2, 1);   // 光頭反光、煤灰、粗眉
        R(BD, hx + 1, ht + hh - 3, hw, 3); R(BD, hx + 2, ht + hh, hw - 1, 3); R(BD, hx + 3, ht + hh + 3, hw - 3, 1); R('#ffb050', hx + hw - 3, ht + hh - 2, 1, 3); R('#a8501a', hx + 4, ht + hh + 1, 1, 2); R('#2a1412', hx + hw - 3, ht + hh - 3, 2, 1);   // 大鬍子
        const [px, py] = armPose(g, pose, C.skin, 3); R('#3a2a1a', px - 1, py, 3, 1);
        g.meta.hand = [px - cx, -(gy - py)];
      } }) },
    pilgrim: { top: 31, wep: LANTERN_S, rot: { idle: 0.05, move: 0.12, wind: -0.3, strike: 0.9 }, make: (pose, ph) => ({ H: 25, robe: true, bw: 9, hw: 7, hh: 7, hair: 'hood', noArm: true, belt: 0,   // 基蘭：灰兜帽長袍、垂到胸口的白鬍子、提燈杖
      c: { skin: '#e0c0a0', skin2: '#c09a7a', hair: '#6a6a62', top: '#7a7a72', top2: '#5a5a54', eye: '#3a4a5a' },
      ex(g) {
        const { R, bl, bw, bt, bodyH, hx, ht, hw, hh, cx, gy, C } = g;
        R('#8a6a3a', bl, bt + 6, bw, 1); R('#8a6a3a', bl + 3, bt + 7, 1, 3); R('#9a9a90', bl + 1, bt + 1, 1, bodyH - 2); R('#5a5a54', bl + 5, bt + 9, 1, Math.max(1, bodyH - 10));   // 繩腰帶、衣褶
        R('#3a3a34', hx - 1, ht, 1, hh - 1); R('#f0f0e8', hx + hw - 5, ht + 2, 2, 1); R('#f0f0e8', hx + hw - 2, ht + 2, 2, 1);
        R('#f0f0e8', hx + 1, ht + hh - 2, hw - 1, 2); R('#f0f0e8', hx + 2, ht + hh, hw - 2, 4); R('#f0f0e8', hx + 3, ht + hh + 4, hw - 4, 2); R('#c8c8c0', hx + 4, ht + hh + 1, 1, 4);   // 長白鬍子
        const [px, py] = armPose(g, pose, '#8a8a80', 3); R(C.skin, px - 1, py, 2, 2);
        if (pose === 'idle' || pose === 'move' || pose === 'tired') { g.meta.hand = [px + 2 - cx, -(gy - py)]; return; }   // 平常燈杖拄在身前一點，不擋臉
        g.meta.hand = [px - cx, -(gy - py)];
      } }) },
    seer: { top: 32, make: (pose, ph) => ({ H: 26, robe: true, bw: 9, hw: 8, hh: 7, hair: 'long', hairLen: 9, noArm: true, belt: 0,   // 莫伊拉：黑羽披肩、長黑髮、紫眼睛，肩上停著渡鴉
      c: { skin: '#ecd6cc', skin2: '#d0b4aa', hair: '#16121e', top: '#241e30', top2: '#14101c', eye: ph ? '#ff6aff' : '#b48cff' },
      ex(g) {
        const { R, bl, bw, bt, bodyH, hx, ht, hw, hh, cx, gy, f, C } = g;
        R('#2a2236', bl - 1, bt, bw + 2, 3); for (let i = 0; i < bw + 2; i += 2) R('#5a4a72', bl - 1 + i, bt + 2 + (i % 4 ? 1 : 0), 1, 1);   // 羽毛披肩
        for (let j = 5; j < bodyH - 1; j += 3) for (let i = 1; i < bw - 1; i += 2) R((i + j) % 4 ? '#3a2e4a' : '#4a3c60', bl + i, bt + j + (i % 4 ? 1 : 0), 1, 1);   // 裙上的羽紋
        R('#c8c8d8', hx, ht + 1, hw, 1); R('#b48cff', hx + hw - 3, ht + 1, 1, 1); R('#8a2a5a', hx + hw - 3, ht + hh - 2, 2, 1);   // 銀頭環、紫寶石、唇色
        const rx = bl - 2, ry = bt - 3, flap = WS(pose) !== pose || f === 1;   // 肩上的渡鴉
        R('#0e0c14', rx, ry, 4, 3); R('#0e0c14', rx + 2, ry - 2, 3, 2); R('#4a3a24', rx + 5, ry - 1, 2, 1); R('#ff3a3a', rx + 3, ry - 2, 1, 1); R('#0e0c14', rx - 2, ry + 2, 2, 1); if (flap) R('#2a2236', rx - 1, ry - 3, 2, 3);
        const [px, py] = armPose(g, pose, '#2a2236', 2); R(C.skin, px, py, 2, 1); if (pose !== 'idle' && pose !== 'move') R(ph ? '#ff6aff' : '#c9a8ff', px + 1, py - 1, 1, 1);
        g.meta.hand = [px - cx, -(gy - py)];
      } }) },
    ranger: { top: 33, make: (pose, ph) => ({ H: 26, leg: 6, bw: 8, hw: 8, hh: 7, hair: 'long', hairLen: 9, noArm: true, belt: 0,   // 艾斯琳：銀白長髮、尖耳、葉冠、綠衣皮甲，手持長弓
      c: { skin: '#fae6d8', skin2: '#e0c4b0', hair: '#f2ead2', top: ph ? '#4fa05a' : '#3f8a4a', top2: '#2a6234', bot: '#3a4a2a', shoe: '#5a3a22', cloak: '#2f6a3a', eye: '#2aa060' },
      ex(g) {
        const { R, bl, bw, bt, bodyH, hx, ht, hw, hh, cx, gy, f, ax, C } = g;
        R('#6a4428', bl - 2, bt - 1, 2, 7); R('#c84a3a', bl - 2, bt - 3, 1, 2); R('#e8e0c0', bl - 1, bt - 3, 1, 2);   // 背上的箭袋
        R('#7a5232', bl + 1, bt + 2, bw - 2, 3); for (let i = 0; i < bw; i++) R('#5a3a22', bl + i, bt + Math.floor(i * 0.6), 1, 1); R('#7a5232', bl, bt + bodyH - 4, bw, 1); R('#d8e8c8', bl + 3, bt + bodyH - 4, 1, 1);   // 皮胸甲、背帶、腰帶
        R('#fffaf0', hx + 1, ht - 1, 3, 1); R('#d8cca8', hx - 2, ht + hh + 2, 1, 5);   // 髮上的光
        R(C.skin, hx - 2, ht + 2, 2, 1); R(C.skin, hx - 3, ht + 1, 1, 1); R(C.skin2, hx - 1, ht + 3, 1, 1);   // 往後上翹的尖耳
        R('#6ab84a', hx, ht, hw - 1, 1); R('#8ad06a', hx + 2, ht - 1, 1, 1); R('#8ad06a', hx + 5, ht - 1, 1, 1);   // 葉冠
        R('#1b1420', hx + hw - 2, ht + (hh >> 1) - 2, 1, 1); R('#1b1420', hx + hw - 5, ht + (hh >> 1) - 2, 1, 1); R('#d0607a', hx + hw - 3, ht + hh - 2, 2, 1); R('#f4b0a8', hx + hw - 1, ht + 4, 1, 1);   // 睫毛、唇、腮紅
        const pw = WS(pose), pull = pw === 'wind' ? 1 : 0, bx = ax + 4, by = bt + 3, vib = pw === 'strike' ? (g.i & 1 ? 1 : -1) : 0;
        if (/^throw/.test(pose)) {                                   // 朝天放箭：弓舉在頭上、箭尖向上
          const Y = ht - 5, X = cx + 2; R(C.top2, ax - 1, bt - 3, 2, 6); R(C.skin, ax - 1, bt - 5, 2, 2); for (let j = -7; j <= 7; j++) R(Math.abs(j) < 2 ? '#3a2414' : '#8a5a2a', X + j, Y + Math.round(j * j / (pull ? 9 : 14)), 1, 1);
          const ty = Y + Math.round(49 / (pull ? 9 : 14)), nk = pull ? Y + 8 : ty; for (let j = -7; j <= 7; j++) R('#ece4cc', X + j, Math.round(ty + (nk - ty) * (1 - Math.abs(j) / 7)), 1, 1); if (pull) { R('#c8a878', X, Y - 3, 1, 11); R('#d8e0e8', X, Y - 4, 1, 1); } g.meta.hand = [X - cx, -(gy - Y)]; return;
        }   // 弓：垂直拿在身前，拉弓時弓臂彎得更深、弦拉到臉旁
        for (let j = -7; j <= 7; j++) R(Math.abs(j) < 2 ? '#3a2414' : Math.abs(j) > 5 ? '#c08a4a' : '#8a5a2a', bx - Math.round(j * j / (pull ? 9 : 14)), by + j, 1, 1);
        const tipX = bx - Math.round(49 / (pull ? 9 : 14)), nock = pull ? bx - 7 : tipX + (vib > 0 ? 1 : 0);
        for (let j = -7; j <= 7; j++) R('#ece4cc', Math.round(tipX + (nock - tipX) * (1 - Math.abs(j) / 7)), by + j, 1, 1);
        if (pull) { R('#c8a878', bx - 7, by, 10, 1); R('#d8e0e8', bx + 3, by, 1, 1); R('#c84a3a', bx - 7, by - 1, 1, 1); R(C.skin, bx - 8, by, 1, 1); }
        R(C.top2, ax, bt + 2, 3, 2); R(C.skin, bx - 1, by, 1, 1);
        g.meta.hand = [bx - cx, -(gy - by)];
      } }) },
    pucabeast: { top: 33, quad: true, hand: [12, -16], make: (pose, ph) => ({ L: 20, H: 9, leg: 9, neck: 5, hw: 7, hh: 6, up: 4, col: '#221c2a', dark: '#120e16', light: '#3e3450', eye: ph ? '#ff8a3a' : '#ffd76a', snout: '#2e2638', mane: '#3e3450', tail: '#221c2a', tailLen: 7, hoof: '#0a080c',   // 普卡真身：黑毛蓬亂的山羊馬
      ex(g) {
        const { R, bx, by, nx, ny, hx, hy, f, o } = g, HC = '#d8c8a0', HD = '#a8986a';
        for (let i = 1; i < o.L - 1; i += 2) { R(o.dark, bx + i, by + o.H, 1, 1 + ((i + f) % 3 === 0 ? 1 : 0)); R(o.light, bx + i + 1, by - 1 + ((i >> 1) % 2), 1, 1); }   // 蓬亂的毛
        R(HC, hx, hy - 2, 3, 1); R(HC, hx - 1, hy - 1, 1, 2); R(HC, hx - 2, hy, 1, 3); R(HD, hx - 1, hy + 3, 2, 1); R(HD, hx, hy + 2, 1, 1); R(HC, hx + 3, hy - 3, 2, 1); R(HD, hx + 5, hy - 4, 1, 1);   // 捲曲的羊角
        R('#6a5a40', hx + o.hw - 3, hy + o.hh, 1, 2); R(o.eye, hx + o.hw - 4, hy + 1, 2, 1);   // 山羊鬍、金色眼睛
        for (let i = 0; i < 5; i++) R(i % 2 ? '#ffd76a' : '#b8862a', nx - 1 + i, ny + o.neck - 1 + (i % 2), 1, 1);   // 脖子上的錢串
      } }) }
  };
  /* NPC 用主角那套人形骨架：每個姿勢挑其中的一兩格（身體前傾、跨步、後仰都有） */
  const NF = { idle: [0, 1], move: [2, 4, 5, 3, 6, 7], tired: [17, 18], roar: [14, 15], slamW: [9, 10], sweepW: [9, 10], backW: [9, 10], throwW: [9, 10], castW: [14, 15], heaveW: [17, 18], heaveS: [14, 14], dashW: [9, 17], dashS: [16, 16], leap: [14, 14], plunge: [11, 11] };
  const NPCQ = {};
  function npcSprite(id, f, pose, ph) {
    const N = NPC_DEF[id], key = id + pose + ph, fr = N.quad ? null : NF[pose] || [11, 12], set = NPCQ[key] || (NPCQ[key] = (N.quad ? PX.kit.quad : PX.kit.human)(Object.assign(N.make(pose, ph), fr ? { only: fr } : {})));
    const i = N.quad ? (pose === 'move' || /^dash/.test(pose) ? 2 + (f & 1) : f & 1) : fr[f % fr.length], src = set[i];
    const c = mk(src.width, src.height + 3); c.getContext('2d').drawImage(src, 0, 0); c.meta = { hand: N.hand || (set.meta && set.meta.hs && set.meta.hs[i]) || [4, -14] }; return c;   // 底下多留 3 格，讓腳踩在原點
  }
  for (const id in NPC_DEF) { const N = NPC_DEF[id]; MA[id] = { npc: true, quad: N.quad, top: N.top, wep: N.wep, frame: (f, pose, ph) => npcSprite(id, f, pose, ph) }; }
  const MINI_API = {}, colOf = e => (e.mini || e.def || {}).color || '#ffe9c8';
  MINI_API.miniTop = e => { const A = MA[e.form || e.mini.id]; return A && A.top || 70; };
  /* 人型小首領縮到主角的一倍半左右；巨人（法漢）再高一點，換成 NPC 的四位跟其他流浪者一樣大 */
  const shrink = (id, z) => { const A = MA[id]; A.frame = small(z, A.frame); A.top = Math.round(A.top * z); if (A.float) A.float = Math.max(2, Math.round(A.float * z)); if (A.wep && A.wep.at) A.wep = A.wep.at(z); };
  for (const [id, z] of Object.entries({ fachan: 0.64, aillen: 0.52, carman: 0.56, bricriu: 0.54, glaistig: 0.42, scathach: 0.44, greenknight: 0.46 })) shrink(id, z);
  MINI_API.hasMini = e => !!((e.form && MA[e.form]) || (e.mini && MA[e.mini.id]));   // form：第四章的龍與新小怪也走這一套（pxdragon.js）
  /* 小首領與 NPC 現在該畫哪一張：姿勢 → 補間 → 格數 */
  const miniKd = id => 'm_' + id;
  function miniPose(e, ghost) {
    const id = e.form || e.mini.id, A = MA[id], kd = miniKd(id), jk = ghost ? ghost.z || 0 : 0, air = ghost ? jk > 0.05 : !!e.jump, stk = e.anim === 'strike', mv = e.moving || (stk && e.mode === 'dir'), T = PS[kd];
    let pid = air ? (!ghost && (e.t - e.jump.t0) / e.jump.dur > 0.6 ? 'plunge' : 'leap') : poseId(e, kd); if (!T[pid] || A.spin) pid = 'idle'; const w = A.npc ? { key: pid, p: poseP(kd, pid) } : tween(e, kd, pid); return { id, A, kd, pid, w, mv, air, walk: mv && pid === 'idle' && !air };
  }
  MA.pucaeagle = Object.assign({}, MA.fintan, { frame: (f, pose, ph, p) => { const s = MA.fintan.frame(f, pose, ph, p), c = mk(s.width, s.height), x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.62; x.fillStyle = '#1e1630'; x.fillRect(0, 0, c.width, c.height); c.meta = s.meta; return c; } });   // 普卡化成的黑鷹
  MINI_API.miniFrame = (id, f, pose) => get('mn' + id + f + pose + 0, () => MA[id].frame(f, pose, 0, poseP(miniKd(id), pose === 'move' ? 'idle' : pose)));
  const SINK = { afanc: 1, jasconius: 1 };                                 // 會沉進水裡的（消失時往下沉，不是變透明）
  MINI_API.drawMini = function (c, e, t, x, y, flip, fl, al, k, ghost) {
    const { id, A, w, pid, mv, walk, air } = miniPose(e, ghost), dir = flip ? -1 : 1, ph = e.phase ? 1 : 0, m = M, whirl = e.anim === 'whirl', wu = e.anim === 'windup' || e.anim === 'roar'; let clip = ghost ? ghost.sq : k;
    const nc = id === 'muirdris' && e.noWep > G.t ? 1 : 0, nh = e._nh > G.t ? 1 : 0, p = nc || nh ? Object.assign({}, w.p, { nc: nc || w.p.nc, nh }) : w.p,   /* nc：大鉗射出去了；nh：頭還在地上 */ kx = nc ? 'c' : nh ? 'h' : '', spd = A.spin ? (mv ? 26 : wu ? 34 : whirl || e.anim === 'strike' ? 30 : 6) : walk ? (A.npc ? 11 : 9) : pid === 'idle' ? 3 : 5, n = walk && A.npc && !A.quad ? 6 : 4, ff = Math.floor((t + (e.t || 0)) * spd) % n, el = m ? G.t - m.at : 9, f = A.spin ? ff : A.npc ? (walk || pid === 'idle' || A.quad ? ff : el < 0.12 ? 0 : 1) : w.mid ? 0 : walk || pid === 'idle' || A.wings ? ff : ff & 2;
    const s = get('mn' + id + f + (walk ? 'move' : w.key) + ph + kx, () => A.frame(f, walk ? 'move' : pid, ph, p));
    if (e._alt === undefined) e._alt = 0; if (m) e._alt += ((e.alt || 0) - e._alt) * Math.min(1, m.dt * 9);
    if (SINK[id] && !ghost && k >= 1) { const dt = m ? m.dt : 0; e._sk = clamp((e._sk || 0) + (e.anim === 'vanish' ? dt / 0.34 : -dt / 0.16), 0, 1); al = 1; AL = 1; if (m) m.al = 1; if (e._sk > 0.02) { c.globalAlpha = 0.75 * Math.min(1, e._sk * 3) * (e._sk > 0.97 ? 0 : 1); c.fillStyle = '#0a2a30'; c.beginPath(); c.ellipse(x, y, 42 * (1 - e._sk * 0.4), 12, 0, 0, TAU); c.fill(); c.strokeStyle = '#bff0ea'; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1; } if (e._sk > 0.97) return; clip = 1 - e._sk; }
    const lift = ghost ? Math.round((ghost.z || 0) * 44) : Math.round(jumpK(e) * 44 + e._alt * PX.K + (A.float ? A.float + Math.sin(t * 2.6 + (e.t || 0)) * 2 : 0)), Y = y - lift, live = clip >= 1 && !ghost, h = s.meta.hand;
    if (live && e._alt > 12) { const q = Math.min(1, e._alt / 150), wv = Math.sin(t * 13) * 3; c.fillStyle = 'rgba(0,0,0,' + (0.42 - q * 0.12) + ')'; c.beginPath(); c.ellipse(x, y, 9, 5, 0, 0, TAU); c.fill(); if (A.wings) { c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x - 30 - wv, y - 5); c.lineTo(x - 22, y + 4); c.lineTo(x, y + 4); c.lineTo(x + 22, y + 4); c.lineTo(x + 30 + wv, y - 5); c.lineTo(x + 4, y); c.fill(); } }   // 飛在天上時，影子跟在地上
    const flp = live && e.jump && e.jump.flip ? clamp((e.t - e.jump.t0) / e.jump.dur, 0, 1) : 0; if (flp > 0 && flp < 1) { c.save(); c.translate(x, Y - 14); c.rotate(-dir * TAU * (flp * flp * (3 - 2 * flp))); blit(c, s, 0, 14, flip, al, clip, fl); c.restore(); return; }   // 後空翻
    if (live && ph) glow(c, x, Y - A.top * 0.5, A.top * 0.45, rgba(colOf(e), 0.16));
    const rot = A.wep ? (whirl ? t * 22 : dir * w.p.rot) : 0, behind = A.wep && w.p.bk > 0.5, held = A.wep && !(w.p.nw > 0.5) && !(e.noWep > G.t);
    if (behind && live && held) wield(c, A.wep, x + dir * h[0], Y + h[1], rot, fl, e);
    if (whirl && w.p.tk > 0.5 && live) { const sq = Math.cos(t * 26); c.save(); c.translate(x, 0); c.scale(Math.abs(sq) < 0.2 ? 0.2 : sq, 1); c.translate(-x, 0); blit(c, s, x, Y, false, al, clip, fl); c.restore(); }   // 縮進殼裡打轉
    else blit(c, s, x, Y, flip, al, clip, fl);
    if (A.wep && !behind && live && held) wield(c, A.wep, x + dir * h[0], Y + h[1], rot, fl, e);
    if (!live) return;
    if (A.over) A.over(c, e, t, x, Y, dir, s, w.p, glow);
    const M2 = s.meta, tipTo = q => { e._tip = [x + dir * q[0] - PX.ox, Y + q[1] - PX.oy]; };
    if (id === 'fachan' && (w.p.eye > 0.5 || ph)) { glow(c, x + dir * M2.eye[0], Y + M2.eye[1], w.p.eye > 0.5 ? 11 + Math.sin(t * 26) * 2 : 4, 'rgba(255,220,120,0.4)'); if (w.p.eye > 0.5) tipTo(M2.eye); }
    if (id === 'carman') { glow(c, x + dir * M2.palm[0], Y + M2.palm[1], wu ? 8 : 4, ph ? 'rgba(220,160,255,0.4)' : 'rgba(180,255,140,0.35)'); if (e.act !== 'slam') tipTo(M2.palm); }
    if (id === 'roth') { glow(c, x, Y + h[1], 14 + Math.sin(t * 20) * 2 + (wu ? 8 : 0), ph ? 'rgba(255,255,220,0.35)' : 'rgba(255,220,100,0.3)'); tipTo(h); }
    if (id === 'aillen' || id === 'afanc' || id === 'muirdris' || id === 'glaistig' || id === 'bard') tipTo(id === 'aillen' && e.act === 'blow' ? M2.mouth : h);
    if (id === 'aillen' && e.breath) { const a = scrAng(e.facing), cs = Math.cos(a), sn = Math.sin(a), mx = x + dir * s.meta.mouth[0], my = Y + s.meta.mouth[1]; for (let i = 0; i < 64; i++) { const u = (i * 0.618 + t * 2.3) % 1, d = u * 420 * PX.K, j = (((i * 7919) % 31) / 15 - 1) * d * 0.33, wd = Math.round(2 + u * 8), lf = Math.pow(1 - Math.min(1, u / 0.4), 2), px = Math.round(x + cs * d - sn * j + (mx - x) * lf), py = Math.round(y + sn * d + cs * j + (my - y) * lf); c.fillStyle = u < 0.25 ? '#fff6c8' : u < 0.55 ? '#ffd040' : u < 0.85 ? '#ff7a1a' : '#a8281c'; c.fillRect(px - (wd >> 1), py - (wd >> 1), wd, wd); } }
  };
  MINI_API.miniSheet = function (k, list) {                  // 測試用：每名小首領／NPC 姿勢表裡的每個姿勢（含武器）
    const ids = list || Object.keys(MA), rows = ids.map(id => Object.keys(PS[miniKd(id)]).filter(q => q !== '_')), CW = 140, CH = 130, N = Math.max(...rows.map(r => r.length)), cv = mk(N * CW * k, ids.length * CH * k), x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#2a3a34'; x.fillRect(0, 0, cv.width, cv.height); x.scale(k, k);
    ids.forEach((id, r) => rows[r].forEach((pid, i) => { const A = MA[id], p = poseP(miniKd(id), pid), s = A.frame(0, pid, 0, p), X = i * CW + 66, Y = r * CH + 122 - (A.float || 0), h = s.meta.hand, w = A.wep && !(p.nw > 0.5); if (w && p.bk > 0.5) wield(x, A.wep, X + h[0], Y + h[1], p.rot, false); blit(x, s, X, Y, false, 1, 1, false); if (w && !(p.bk > 0.5)) wield(x, A.wep, X + h[0], Y + h[1], p.rot, false); x.fillStyle = '#ffe9b0'; x.font = '9px sans-serif'; x.fillText(id + ' ' + pid, i * CW + 3, r * CH + 9); }));
    return cv;
  };

  /* ---------- 姿勢表 ----------
     每種招式各有一組「起手 W」與「出手 S」：slam 重劈、sweep 正手橫掃、back 反手上挑、thrust 突刺、dash 衝撞、cast 施法、throw 投擲、roar 咆哮……
     兩個姿勢之間會補間，手臂、重心、翅膀都是一格一格移過去。rot 是武器角度（0 朝上、正值朝前倒），bk 代表武器畫在身後 */
  const PS = {
    dullahan: { _: { hf: [13, -26], hh: [-14, -25], dn: 0, st: 0, cp: 0, rot: 0.25, bk: 0, nh: 0 }, idle: {}, tired: { hf: [18, -18], dn: 4, rot: 2.75 },
      slamW: { hf: [4, -61], dn: -1, st: -2, cp: 1, rot: -0.85, bk: 1 }, slamS: { hf: [20, -17], dn: 5, st: 4, cp: 8, rot: 2.45 }, sweepW: { hf: [-3, -45], dn: 1, st: -3, rot: -1.9, bk: 1 }, sweepS: { hf: [20, -32], dn: 1, st: 3, cp: 6, rot: 2.1 },
      backW: { hf: [9, -22], dn: 2, st: 2, rot: 2.9 }, backS: { hf: [17, -52], dn: -1, st: 3, cp: 5, rot: -0.5 }, dashW: { hf: [-1, -42], dn: 3, st: -4, rot: -1.2, bk: 1 }, dashS: { hf: [20, -36], dn: 2, cp: 9, rot: 1.45 },
      castW: { hf: [5, -58], dn: 0, rot: -0.6, bk: 1 }, castS: { hf: [20, -36], dn: 1, st: 2, cp: 4, rot: 1.75 }, throwW: { hf: [15, -30], hh: [-17, -46], dn: 1, st: -3, rot: 0.6 }, throwS: { hf: [12, -24], hh: [15, -44], dn: 1, st: 4, cp: 6, rot: 0.4, nh: 1 }, roar: { hf: [12, -62], hh: [-19, -46], dn: -1, cp: 5, rot: 0.08 }, pointW: { hf: [23, -50], hh: [-16, -44], dn: 0, st: 2, cp: 4, rot: 1.35 }, pointS: { hf: [25, -40], hh: [-18, -50], dn: 1, st: 4, cp: 7, rot: 1.7 } },
    balor: { _: { hf: [27, -34], hb: [-25, -33], dn: 0, st: 0, jw: 0, rot: 0.35, bk: 0, eye: 0 }, idle: {}, tired: { hf: [32, -20], hb: [-22, -26], dn: 6, jw: 2, rot: 2.6 },
      slamW: { hf: [9, -93], hb: [-9, -91], dn: -2, st: -3, jw: 3, rot: -0.7, bk: 1 }, slamS: { hf: [33, -18], hb: [18, -20], dn: 8, st: 5, jw: 1, rot: 2.4 }, sweepW: { hf: [-6, -58], hb: [-27, -46], dn: 1, st: -4, rot: -2.0, bk: 1 }, sweepS: { hf: [35, -38], hb: [-28, -40], dn: 2, st: 5, jw: 2, rot: 2.15 },
      backW: { hf: [16, -28], dn: 3, st: 3, rot: 3.0 }, backS: { hf: [32, -68], hb: [-28, -36], dn: 0, st: 4, jw: 2, rot: -0.4 }, thrustW: { hf: [4, -46], hb: [-20, -44], dn: 3, st: -5, rot: 1.25 }, thrustS: { hf: [40, -44], hb: [-30, -38], dn: 2, st: 7, jw: 3, rot: 1.57 },
      castW: { hf: [31, -42], hb: [-33, -58], dn: 1, st: 0, jw: 2, rot: 0.3, eye: 2 }, castS: { hf: [33, -48], hb: [-36, -64], dn: -1, jw: 4, rot: 0.5, eye: 2 }, roar: { hf: [34, -74], hb: [-35, -74], dn: -2, jw: 5, rot: 0.55, eye: 1 } },
    beoA: { _: { hf: [17, -27], hb: [-14, -31], ln: 0, dn: 0, st: 0, rot: 0.25, bk: 0 }, idle: {}, tired: { hf: [20, -18], ln: 3, dn: 5, st: 3, rot: 2.7 },
      slamW: { hf: [3, -67], ln: -3, dn: -1, st: -4, rot: -0.85, bk: 1 }, slamS: { hf: [23, -18], ln: 6, dn: 6, st: 7, rot: 2.45 }, sweepW: { hf: [-9, -46], ln: -3, dn: 1, st: -4, rot: -2.1, bk: 1 }, sweepS: { hf: [22, -33], ln: 4, dn: 1, st: 6, rot: 2.25 },
      backW: { hf: [7, -23], ln: 0, dn: 3, st: 4, rot: 2.95 }, backS: { hf: [18, -56], ln: 3, dn: -1, st: 6, rot: -0.5 }, dashW: { hf: [-9, -34], ln: -4, dn: 4, st: -5, rot: -2.1, bk: 1 }, dashS: { hf: [-8, -30], ln: 3, rot: -2.2, bk: 1 },
      castW: { hf: [8, -60], ln: -1, st: -2, rot: -0.5, bk: 1 }, castS: { hf: [22, -34], ln: 3, dn: 1, st: 4, rot: 2.0 }, throwW: { hf: [-11, -57], ln: -4, dn: 1, st: -5, rot: -1.9, bk: 1 }, throwS: { hf: [25, -45], ln: 6, dn: 2, st: 8, rot: 1.6 }, roar: { hf: [14, -68], hb: [-17, -42], ln: -1, dn: -1, rot: 0.12, bk: 1 }, leap: { hf: [7, -61], ln: -1, rot: -0.7, bk: 1 }, plunge: { hf: [20, -52], ln: 5, rot: 1.2 }, guardW: { hf: [-9, -34], hb: [15, -36], ln: 2, dn: 4, st: -4, rot: -2.0, bk: 1 }, guardS: { hf: [-8, -36], hb: [18, -37], ln: 4, dn: 3, st: 4, rot: -1.9, bk: 1 }, stanceW: { hf: [-6, -52], hb: [16, -34], ln: -2, dn: 4, st: 6, rot: 1.5 }, stanceS: { hf: [20, -44], hb: [-12, -34], ln: 5, dn: 2, st: 7, rot: 1.6 } },
    beoU: { _: { hf: [16, -42], hb: [9, -38], ln: 0, dn: 0, st: 0, rot: 0, bk: 0 }, idle: {}, tired: { hf: [17, -22], hb: [6, -20], ln: 5, dn: 7, st: 4 },
      slamW: { hf: [8, -68], hb: [-5, -67], ln: -4, dn: -2, st: -4 }, slamS: { hf: [21, -10], hb: [10, -9], ln: 7, dn: 9, st: 7 }, dashW: { hf: [-3, -47], hb: [-14, -40], ln: -5, dn: 6, st: -6 }, dashS: { hf: [26, -45], hb: [21, -35], ln: 7, dn: 2 }, sweepW: { hf: [-6, -46], hb: [-12, -36], ln: -4, dn: 2, st: -4 }, sweepS: { hf: [25, -36], hb: [-6, -36], ln: 5, dn: 2, st: 6 },
      castW: { hf: [5, -52], hb: [-9, -46], ln: -3, dn: 3, st: -4 }, castS: { hf: [24, -42], hb: [2, -36], ln: 5, dn: 2, st: 6 }, heaveW: { hf: [20, -8], hb: [7, -8], ln: 7, dn: 10, st: 5 }, heaveS: { hf: [9, -69], hb: [-8, -69], ln: -3, dn: 0, st: -3 }, throwW: { hf: [4, -70], hb: [-10, -68], ln: -6, dn: 1, st: -5 }, throwS: { hf: [24, -48], hb: [15, -45], ln: 8, dn: 3, st: 8 }, grabW: { hf: [-2, -52], hb: [-13, -50], ln: -5, dn: 5, st: -6 }, grabS: { hf: [24, -34], hb: [22, -26], ln: 8, dn: 5, st: 8 }, roar: { hf: [17, -64], hb: [-17, -62], ln: -2, dn: -1 }, leap: { hf: [9, -63], hb: [0, -63], ln: -1 }, plunge: { hf: [20, -50], hb: [12, -48], ln: 6 } },
    cethlenn: { _: { hf: [14, -44], hb: [-12, -42], ln: 0, sp: 0, cs: 0, rot: 0.1, bk: 0, nw: 0 }, idle: {}, tired: { hf: [16, -38], ln: 3, rot: 0.4 },
      throwW: { hb: [17, -55], hf: [-8, -65], ln: -3, sp: 1, rot: 1.42, bk: 1 }, throwS: { hb: [-14, -46], hf: [21, -53], ln: 4, sp: 3, rot: 2.1, nw: 1 }, sweepW: { hb: [3, -48], hf: [-13, -51], ln: -3, rot: -2.3, bk: 1 }, sweepS: { hb: [9, -44], hf: [21, -47], ln: 4, sp: 5, rot: 2.2 }, backW: { hb: [6, -42], hf: [14, -36], ln: 1, rot: 2.8 }, backS: { hb: [-6, -46], hf: [17, -62], ln: 2, sp: 4, rot: -0.5 },
      castW: { hb: [-16, -68], hf: [15, -70], sp: 3, cs: 1, rot: -0.08 }, castS: { hb: [14, -58], hf: [18, -60], ln: 3, sp: 6, cs: 1, rot: 0.9 }, slamW: { hb: [-10, -66], hf: [9, -76], ln: -1, sp: 2, cs: 1, rot: 0 }, slamS: { hb: [-15, -40], hf: [15, -42], ln: 2, sp: 8, rot: 0.02 }, roar: { hb: [-20, -72], hf: [17, -74], ln: -1, sp: 8, cs: 1, rot: 0 } },
    queen: { _: { bh: [-11, -41], be: [-9, -48], fh: [13, -45], fe: [9, -49], wg: 1, rot: 0.12, bk: 0, up: 0 }, idle: {}, tired: { fh: [15, -42], rot: 0.35, wg: 0.8 },
      castW: { bh: [-18, -64], be: [-12, -56], fh: [11, -70], fe: [9, -59], wg: 1.06, rot: -0.45, up: 3 }, castS: { bh: [-19, -50], be: [-12, -51], fh: [22, -57], fe: [13, -54], wg: 1.12, rot: 1.05 }, slamW: { bh: [-15, -66], be: [-11, -57], fh: [12, -78], fe: [10, -63], wg: 1.12, rot: 0, up: 9 }, slamS: { bh: [-20, -44], be: [-13, -47], fh: [16, -44], fe: [11, -48], wg: 0.9, rot: 0.04, up: -4 },
      sweepW: { bh: [-10, -46], be: [-9, -50], fh: [2, -62], fe: [8, -57], rot: -1.3 }, sweepS: { bh: [-20, -52], be: [-13, -52], fh: [23, -50], fe: [14, -51], wg: 1.1, rot: 1.6 }, roar: { bh: [-21, -70], be: [-13, -59], fh: [18, -72], fe: [12, -60], wg: 1.2, rot: 0.1, up: 7 } },
    dragon: { _: { hM: [44, -70], hC: [54, -41], hA: [0, -86], fl: 0, fv: 0, op: 1, tk: 0, dn: 0, st: 0, tl: 0, gl: 0 }, idle: {}, tired: { hM: [52, -44], hC: [54, -30], hA: [10, -66], op: 2, dn: 5, fl: 8 },
      castW: { hM: [28, -86], hC: [44, -58], hA: [-8, -93], fl: -16, op: 2, dn: -1, gl: 1 }, castS: { hM: [55, -50], hC: [55, -31], hA: [8, -84], fl: 4, op: 7, dn: 2, st: 2 }, flapW: { hM: [38, -80], hC: [50, -50], hA: [-4, -92], fl: -30, fv: 1, op: 2, dn: -2 }, flapS: { hM: [50, -62], hC: [55, -36], hA: [4, -82], fl: 20, fv: 1, op: 4, dn: 3 },
      slamW: { hM: [38, -74], hC: [50, -46], hA: [-4, -88], fl: -10, op: 2, dn: 3, tl: 9, st: -3 }, slamS: { hM: [48, -64], hC: [54, -38], hA: [2, -84], fl: -4, op: 5, dn: 1, tl: -9, st: 3 }, crouchW: { hM: [50, -54], hC: [55, -36], hA: [6, -76], fl: -28, fv: 1, dn: 8, op: 2 },
      fly0: { fl: -28, fv: 1, tk: 6, hM: [48, -64], hC: [56, -44], hA: [4, -80] }, fly1: { fl: -6, fv: 1, tk: 7, dn: -2, hM: [48, -65], hC: [56, -45], hA: [4, -81] }, fly2: { fl: 20, fv: 1, tk: 7, dn: -4, hM: [48, -66], hC: [56, -46], hA: [4, -82] }, fly3: { fl: 2, fv: 1, tk: 6, dn: -1, hM: [48, -65], hC: [56, -45], hA: [4, -81] },
      hover: { fl: -20, fv: 1, tk: 4, hM: [50, -58], hC: [55, -38], hA: [8, -86], op: 6, gl: 1 }, dive: { fl: -40, fv: 1, tk: 9, dn: 2, hM: [58, -38], hC: [58, -26], hA: [14, -64], op: 7, gl: 1, tl: -6 }, land: { fl: 16, fv: 1, dn: 9, hM: [52, -46], hC: [55, -30], hA: [10, -70], op: 5, st: 4 }, roar: { hM: [34, -92], hC: [46, -68], hA: [-12, -98], fl: -24, fv: 1, op: 8, dn: -2 } }
  };
  /* 小首領 */
  Object.assign(PS, {
    m_fachan: { _: { hf: [16, -36], dn: 0, eye: 0, rot: 0.4, bk: 0 }, idle: {}, tired: { hf: [20, -20], dn: 5, rot: 2.7 }, slamW: { hf: [-3, -76], dn: -2, rot: -0.9, bk: 1 }, slamS: { hf: [23, -20], dn: 6, rot: 2.45 }, backW: { hf: [10, -24], dn: 3, rot: 2.95 }, backS: { hf: [19, -60], dn: -2, rot: -0.5 }, castW: { hf: [13, -28], dn: 2, eye: 1, rot: 0.9 }, castS: { hf: [14, -26], dn: 1, eye: 2, rot: 1.1 }, dashW: { hf: [4, -44], dn: 7, rot: -0.9, bk: 1 }, dashS: { hf: [16, -52], rot: 0.6 }, leap: { hf: [4, -72], dn: -2, rot: -0.8, bk: 1 }, plunge: { hf: [20, -54], rot: 1.3 }, roar: { hf: [11, -74], dn: -2, eye: 1, rot: 0.05 } },
    m_glaistig: { _: { hb: [-9, -40], hf: [9, -40], kb: 0, kk: 0, ky: 0, dn: 0 }, idle: {}, tired: { hb: [-8, -34], hf: [8, -33], dn: 3 }, sweepW: { hb: [-13, -52], hf: [7, -50], kb: 1, kk: -7, ky: 4, dn: 2 }, sweepS: { hb: [-15, -54], hf: [6, -58], kb: -4, kk: 13, ky: 11, dn: -1 }, backW: { hb: [-8, -56], hf: [13, -46], kb: -5, kk: 3, ky: 2, dn: 2 }, backS: { hb: [-15, -44], hf: [10, -60], kb: 2, kk: 15, ky: 7, dn: 0 }, dashW: { hb: [-12, -44], hf: [3, -40], kb: -4, kk: 3, ky: 0, dn: 6 }, dashS: { hb: [-14, -52], hf: [14, -52], kb: -7, kk: 8, ky: 3 }, leap: { hb: [-14, -60], hf: [13, -62], kb: -6, kk: 2, ky: 6, dn: -2 }, plunge: { hb: [-15, -56], hf: [15, -54], kb: 3, kk: 9, ky: 3 }, castW: { hb: [-12, -64], hf: [12, -66], dn: -1 }, castS: { hb: [-17, -50], hf: [17, -50], dn: 1 }, roar: { hb: [-15, -63], hf: [15, -64], dn: -2 } },
    m_afanc: { _: { op: 1, hd: 0, tl: 0, dn: 0, st: 0 }, idle: {}, tired: { op: 3, hd: 2, dn: 3 }, dashW: { op: 1, hd: 3, dn: 3, st: -4 }, dashS: { op: 6, hd: -2 }, slamW: { op: 2, hd: -3, tl: -13, dn: 1, st: -2 }, slamS: { op: 5, hd: 3, tl: 5, dn: 1, st: 3 }, castW: { op: 2, hd: -9, dn: 1 }, castS: { op: 7, hd: -3 }, roar: { op: 7, hd: -10, tl: -6 } },
    m_aillen: { _: { hp: [6, -48], sm: 0, op: 0, ln: 0, dn: 0 }, idle: {}, tired: { hp: [7, -42], dn: 3, ln: 1 }, castW: { hp: [4, -56], sm: -4, ln: -1 }, castS: { hp: [8, -50], sm: 6, ln: 2, op: 1 }, slamW: { hp: [2, -68], sm: -3, dn: -2 }, slamS: { hp: [8, -44], sm: 7, dn: 2, op: 1 }, blowW: { hp: [-4, -42], ln: -4, op: 2, dn: 1 }, blowS: { hp: [-6, -40], ln: 4, op: 4, dn: 1 }, roar: { hp: [2, -68], op: 4, dn: -2 } },
    m_twrch: { _: { low: 0, br: 0, dn: 0, st: 0 }, idle: {}, tired: { low: 6, dn: 3 }, dashW: { low: 9, br: 3, dn: 3, st: -5 }, dashS: { low: 6, br: 1 }, slamW: { low: -5, br: 4, dn: -2, st: 3 }, slamS: { low: 7, dn: 4, br: 2, st: 5 }, castW: { low: 4, br: 6, dn: 2 }, castS: { low: -4, br: 1, dn: 0 }, roar: { low: -8, br: 6, dn: -1 } },
    m_carman: { _: { hb: [-10, -38], hf: [11, -40], dn: 0, st: 0, rot: 0.15, bk: 0 }, idle: {}, tired: { hb: [-8, -34], hf: [12, -36], dn: 3, rot: 0.3 }, castW: { hb: [-12, -60], hf: [12, -54], dn: -1, rot: -0.2 }, castS: { hb: [17, -47], hf: [10, -42], dn: 1, st: 2, rot: 0.3 }, throwW: { hb: [-15, -52], hf: [12, -44], rot: 0.05, dn: 1 }, throwS: { hb: [18, -52], hf: [9, -38], st: 3, dn: 1, rot: 0.35 }, slamW: { hb: [-9, -56], hf: [9, -68], dn: -2, rot: 0 }, slamS: { hb: [-14, -40], hf: [13, -35], dn: 3, rot: 0.04 }, roar: { hb: [-15, -62], hf: [13, -64], dn: -2, rot: 0.1 } },
    m_scathach: { _: { hb: [-9, -40], hf: [12, -42], ln: 0, dn: 0, st: 0, rot: 0.15, bk: 0, nw: 0 }, idle: {}, tired: { hb: [6, -44], hf: [11, -40], ln: 3, dn: 4, rot: 0.12 }, thrustW: { hb: [6, -42], hf: [-10, -42], ln: -3, dn: 3, st: -4, rot: 1.5, bk: 1 }, thrustS: { hb: [10, -42], hf: [25, -42], ln: 5, dn: 3, st: 8, rot: 1.57 }, throwW: { hb: [13, -55], hf: [-8, -62], ln: -4, dn: 1, st: -4, rot: 1.35, bk: 1 }, throwS: { hb: [-13, -42], hf: [22, -53], ln: 5, dn: 2, st: 7, rot: 1.57, nw: 1 }, dashW: { hb: [-10, -36], hf: [6, -34], ln: -2, dn: 8, st: -4, rot: 1.2 }, slamW: { hb: [3, -66], hf: [6, -72], ln: -2, dn: -2, rot: -0.4, bk: 1 }, slamS: { hb: [8, -36], hf: [15, -34], ln: 5, dn: 7, st: 6, rot: 2.9 }, leap: { hb: [2, -66], hf: [7, -70], ln: -2, dn: -2, rot: 0.5, bk: 1 }, plunge: { hb: [8, -50], hf: [13, -54], ln: 4, rot: 2.6 }, roar: { hb: [-13, -52], hf: [11, -72], dn: -2, rot: 0.02 } },
    m_roth: { _: { dn: 0 }, idle: {}, dashW: { dn: 0 }, dashS: {}, castW: {}, castS: {}, roar: {}, tired: {} },
    m_muirdris: { _: { op: 1, cl: 0, up: 0, tk: 0, nc: 0, dn: 0, st: 0 }, idle: {}, tired: { op: 3, up: -5, dn: 4 }, dashW: { op: 6, cl: -8, up: 3, dn: 4, st: -3 }, dashS: { op: 1, cl: 8, dn: 1 }, throwW: { op: 7, cl: -10, up: 5, dn: 2 }, throwS: { op: 2, cl: 4, up: 0, nc: 1, st: 3 }, castW: { op: 6, cl: -4, up: 12 }, castS: { op: 3, cl: 6, up: 2 }, slamW: { op: 6, cl: -6, up: 16, dn: -2 }, slamS: { op: 0, cl: 8, up: -6, dn: 4 }, roar: { op: 8, cl: 0, up: 14, dn: -2 }, sweepS: { tk: 1, dn: 5 }, sweepW: { tk: 0, op: 0, cl: -14, dn: 5 } },
    m_greenknight: { _: { hb: [-15, -48], hf: [16, -50], ln: 0, dn: 0, st: 0, rot: 0.2, bk: 0, nh: 0 }, idle: {}, tired: { hf: [22, -34], hb: [-14, -40], ln: 3, dn: 6, st: 3, rot: 2.65 }, slamW: { hf: [1, -90], ln: -3, dn: -2, st: -4, rot: -0.85, bk: 1 }, slamS: { hf: [25, -30], ln: 6, dn: 7, st: 7, rot: 2.45 }, sweepW: { hf: [-9, -62], ln: -3, dn: 1, st: -4, rot: -2.05, bk: 1 }, sweepS: { hf: [25, -46], ln: 5, dn: 2, st: 6, rot: 2.15 }, backW: { hf: [10, -38], ln: 1, dn: 3, st: 4, rot: 2.95 }, backS: { hf: [21, -78], ln: 3, dn: -1, st: 6, rot: -0.45 }, throwW: { hf: [-12, -74], ln: -5, dn: 1, st: -5, rot: -1.9, bk: 1 }, throwS: { hf: [27, -60], ln: 6, dn: 2, st: 8, rot: 1.55 }, castW: { hb: [-14, -84], hf: [14, -46], ln: -1, dn: -1, rot: 0.3 }, castS: { hb: [-17, -36], hf: [14, -44], ln: 2, dn: 5, rot: 0.4 }, pick: { hb: [6, -14], hf: [17, -40], ln: 6, dn: 14, st: 5, rot: 0.6 }, roar: { hb: [-19, -74], hf: [15, -84], ln: -2, dn: -2, rot: 0.05 } },
    m_fintan: { _: { fl: 0, fv: 0, tn: 0, dn: 0 }, idle: {}, tired: { fl: 14, fv: 1 }, castW: { fl: -26, fv: 1 }, castS: { fl: 14, fv: 1, tn: 2 }, flapW: { fl: -28, fv: 1 }, flapS: { fl: 18, fv: 1 }, dashW: { fl: -24, fv: 1, tn: -3 }, dashS: { fl: -17, fv: 1, tn: 9 }, roar: { fl: -30, fv: 1, tn: 3 } },
    m_bricriu: { _: { hb: [-10, -36], hf: [10, -36], dn: 0, st: 0, tg: 0, rot: 0.6, bk: 0 }, idle: {}, tired: { hb: [-8, -30], hf: [9, -30], dn: 3, tg: 5 }, sweepW: { hb: [6, -44], hf: [-7, -54], dn: 2, st: -3, tg: 3, rot: -1.2, bk: 1 }, sweepS: { hb: [-12, -44], hf: [18, -40], dn: 1, st: 5, tg: 6, rot: 1.9 }, backW: { hb: [-9, -44], hf: [8, -28], dn: 3, rot: 2.8 }, backS: { hb: [-12, -36], hf: [16, -54], dn: -1, st: 4, tg: 6, rot: -0.2 }, castW: { hb: [-13, -56], hf: [11, -58], dn: -1, tg: 2, rot: -0.3 }, castS: { hb: [-14, -44], hf: [16, -46], dn: 2, st: 3, tg: 11, rot: 1.2 }, slamW: { hb: [-9, -58], hf: [8, -60], tg: 2, rot: 0 }, slamS: { hb: [-14, -34], hf: [15, -34], dn: 4, tg: 9, rot: 1.8 }, roar: { hb: [-16, -52], hf: [16, -54], dn: -2, tg: 14, rot: 0.3 } }
  });
  PS.m_pucaeagle = PS.m_fintan;
  /* 流浪 NPC：身體用人形骨架的格子，這裡只記武器角度 */
  for (const [id, R0] of [['bard', null], ['seer', null], ['ranger', null], ['pucabeast', null], ['smith', { _: 2.75, move: 2.55, slamW: -0.75, slamS: 2.3, sweepW: -1.9, sweepS: 2.0, throwW: -1.7, throwS: 1.5, heaveW: 2.4, heaveS: 0.1, castW: 0, castS: 1.5, roar: 0.1, dashW: -1.4, dashS: 1.2, leap: -0.6, plunge: 1.3, tired: 2.9 }], ['pilgrim', { _: 0.05, slamW: 0, slamS: 0.05, castW: -0.25, castS: 0.75, sweepW: -1.2, sweepS: 1.6, throwW: -0.9, throwS: 1.2, roar: 0.02, leap: 0.3, plunge: 1.2, dashW: 0.6, dashS: 1.1, tired: 0.25 }]]) {
    const T = PS['m_' + id] = { _: { rot: R0 ? R0._ : 0, bk: 0, nw: 0, dn: 0 }, idle: {} }; for (const q of ['tired', 'roar', 'leap', 'plunge', 'slamW', 'slamS', 'sweepW', 'sweepS', 'castW', 'castS', 'throwW', 'throwS', 'dashW', 'dashS', 'heaveW', 'heaveS']) T[q] = R0 ? { rot: R0[q] === undefined ? R0._ : R0[q], bk: /^(slamW|sweepW|throwW|dashW|leap)$/.test(q) && id === 'smith' ? 1 : 0 } : {};
  }
  const PF = {}, poseP = (kd, id) => PF[kd + id] || (PF[kd + id] = Object.assign({}, PS[kd]._, PS[kd][id])), mixV = (a, b, k) => Array.isArray(a) ? a.map((v, i) => Math.round(v + (b[i] - v) * k)) : a + (b - a) * k;
  const mixP = (a, b, k) => { const o = {}; for (const q in a) { o[q] = mixV(a[q], b[q], k); if (['dn', 'ln', 'st', 'jw', 'cp', 'sp', 'fl', 'tl', 'op', 'kb', 'kk', 'ky', 'hd', 'sm', 'low', 'br', 'cl', 'up', 'tn', 'tg'].includes(q) && !Array.isArray(o[q])) o[q] = Math.round(o[q]); } return o; };
  const FALL = { throw: 'cast', heave: 'slam', grab: 'dash', thrust: 'sweep', back: 'sweep', sweep: 'cast', slam: 'cast', dash: 'cast', flap: 'slam', crouch: 'slam', blow: 'cast', pick: 'slam' };   // 沒有專屬姿勢時退回相近的一種
  function poseId(e, kd) {                                   // 現在該擺什麼姿勢
    const an = e.anim, T = PS[kd]; if (!an || an === 'hurt') return 'idle'; if (an === 'whirl') return T.sweepS ? 'sweepS' : 'idle'; if (T[an]) return an; if (an !== 'windup' && an !== 'strike') return 'idle';
    let a = e.act || 'cast'; const sx = an === 'windup' && !(M && M.pre) ? 'W' : 'S'; for (let i = 0; i < 4 && !T[a + sx]; i++) { if (sx === 'S' && T[a]) return a; a = FALL[a] || 'cast'; } return T[a + sx] ? a + sx : 'idle';
  }
  const still = (w, kd, on, id) => on && w.mid ? { key: id, p: poseP(kd, id) } : w;   // 走動或騰空時不補間，直接用那個姿勢
  const PAIR = {}, pairsOf = kd => {                        // 哪些姿勢之間有補間：起手→出手、出手→收招／下一次起手、喘氣、咆哮……
    if (PAIR[kd]) return PAIR[kd]; const T = PS[kd], S = new Set(), add = (a, b) => { if (T[a] && T[b]) S.add(a + '>' + b); };
    for (const id of Object.keys(T)) { if (id === '_' || id === 'idle' || /^fly/.test(id)) continue; add(id, 'idle'); if (/W$/.test(id)) { const sx = id.slice(0, -1) + 'S'; add('idle', id); add(id, sx); add(sx, id); } if (/^(slam|sweep|back|throw|cast|thrust|grab|flap|dash|blow)S$/.test(id)) add(id, 'tired'); }
    for (const [a, b] of [['idle', 'roar'], ['sweepS', 'backW'], ['backS', 'slamW'], ['backS', 'castW'], ['castS', 'backW'], ['castS', 'sweepW'], ['sweepS', 'castW'], ['heaveS', 'throwW'], ['throwS', 'roar'], ['hover', 'dive'], ['dive', 'land'], ['land', 'tired'], ['idle', 'tired'], ['roar', 'sweepS'], ['leap', 'plunge'], ['plunge', 'slamS'], ['tired', 'pick'], ['pick', 'roar']]) add(a, b);
    return PAIR[kd] = S;
  };
  function tween(e, kd, id) {                                // 姿勢之間補間：蓄力慢慢拉滿、出手極快、收招放鬆
    if (!M) return { key: id, p: poseP(kd, id) }; const q = e._pq && e._pq.kd === kd ? e._pq : (e._pq = { kd, id, from: id, t0: -9, d: 0.01 });
    if (id !== q.id) { q.from = (G.t - q.t0) / q.d < 0.45 ? q.from : q.id; q.id = id; q.t0 = G.t; q.d = /S$|^dive|^land|^plunge/.test(id) ? 0.09 : /W$/.test(id) ? 0.22 : /^fly/.test(id) ? 0.05 : 0.24; }
    const k = (G.t - q.t0) / q.d; if (k >= 1 || q.from === q.id || !pairsOf(kd).has(q.from + '>' + id)) return { key: id, p: poseP(kd, id) }; const n = k < 0.5 ? 1 : 2; return { key: q.from + '>' + id + n, mid: 1, p: mixP(poseP(kd, q.from), poseP(kd, id), n / 3) };
  }

  /* ---------- 快取與繪製 ---------- */
  const step = (key, make) => { let s = null, q = null; return () => { if (cache[key]) return 0; if (!q) q = DGA.later(() => { s = make(); }); else q.shift()(); if (q.length) return 'more'; cache[key] = s; s.w = null; return 0; }; };   // 預先畫一格：能拆開的（龍）一次只畫一個部位
  const cache = {}, get = (key, make) => { let v = cache[key]; if (!v) { v = cache[key] = make(); v.w = null; } return v; }, white = s => s.w || (s.w = PX.burn(s));
  /* ---------- 動態層 ----------
     每名首領身上有兩根彈簧：lean（上半身往前後甩）與 sq（壓低／拉高），武器角度另有一根。姿勢切換時給彈簧一個衝量，
     畫的時候把圖一條一條橫切、依高度位移，看起來就像身體真的有重量：蓄力往後坐、出手往前甩、收招盪回來、挨打會晃。 */
  let M = null, AL = 1;                                      // AL：這一次畫的整體透明度（殘影、消失時武器與光暈要一起變淡）
  /* 小首領與 NPC 的身體傾斜：四足的人立與後踢、巨鷹俯衝、鱷魚昂首 */
  function miniTilt(e, an, k, left) {
    const id = e.form || e.mini.id, a = e.act, wd = an === 'windup';
    if (id === 'twrch' || id === 'pucabeast') return wd && a === 'slam' ? -0.42 * k : wd && a === 'dash' ? -0.12 * k : an === 'roar' ? -0.34 : wd && a === 'kick' ? 0.1 * k : an === 'strike' && a === 'kick' ? 0.42 : an === 'strike' && e.mode === 'dir' ? 0.07 : 0;
    if (id === 'fintan' || id === 'pucaeagle') return an === 'strike' && e.mode === 'dir' ? 0.45 : wd && a === 'dash' ? -0.22 * k : an === 'roar' ? -0.12 : 0;
    if (id === 'afanc') return an === 'roar' || (wd && a === 'cast') ? -0.17 * k : wd && a === 'slam' ? 0.12 * k : 0; if (id === 'muirdris') return wd && a === 'dash' ? -0.1 * k : an === 'strike' && e.mode === 'dir' ? 0.1 : 0; return 0;
  }
  function motion(e, t, x, y, flip, H) {
    const m = e._m || (e._m = { L: 0, vL: 0, S: 1, vS: 0, r: undefined, vr: 0, up: 0, tl: 0, pu: e.pulse, t: G.t, an: '', at: G.t, dir: 0, st: 0, px: e.x, py: e.y, fl: 0 }), dir = flip ? -1 : 1, A = H / 90, an = e.anim || '';
    let dt = clamp(G.t - m.t, 0, 0.05); m.t = G.t; const dx = e.x - m.px, dy = e.y - m.py, d = Math.hypot(dx, dy); m.px = e.x; m.py = e.y; if (d < 80) m.st += d / 26; const sp = dt > 0 && d < 80 ? Math.min(1, d / dt / 320) : 0; m.sp = (m.sp || 0) + (sp - (m.sp || 0)) * Math.min(1, dt * 10);
    if (an !== m.an) {                                       // 換姿勢：給一個衝量
      const ac = e.act; if (an === 'strike' || an === 'whirl') { m.vL += (ac === 'back' ? 90 : ac === 'slam' ? 130 : 190) * dir * A; m.vS += ac === 'back' ? 2.4 : ac === 'slam' ? -5.2 : -2.6; m.smear = G.t; } else if (an === 'dive') { m.vL += 120 * dir * A; } else if (an === 'land') { m.vS -= 7; } else if (an === 'windup') { m.vL -= 70 * dir * A; m.vS -= 1.6; } else if (an === 'roar') { m.vS += 3.4; m.vL -= 60 * dir * A; } m.an = an; m.at = G.t;
    }
    if (m.dir && m.dir !== dir) { m.r = m.r === undefined ? undefined : -m.r; m.vr = -m.vr * 0.3; m.vL += 60 * dir * A; } m.dir = dir;
    if (e.hitT > 0 && !(m.hit > G.t)) { m.hit = G.t + 0.16; m.vL += Math.cos(e.hitAng || 0) * 60 * A; m.vS -= 0.5; }   // 挨打晃一下
    if (e.pulse !== m.pu) { m.pu = e.pulse; m.vL -= 120 * dir * A; m.vS -= 2.4; }   // 連續施放時，每一發都有後座力
    if (e.landT && e.landT !== m.land) { m.land = e.landT; m.vS -= 5; }
    const q = G.t - m.at; let left = 9; if (an === 'windup') for (const o of G.teles) if (o.owner === e && !o.done) left = Math.min(left, o.delay - o.t);
    m.pre = left < 0.085 && ['slam', 'sweep', 'back', 'thrust', 'flap', 'grab'].includes(e.act) && !(e.mini && e.act === 'thrust' && e.mini.id === 'fachan');   // 武器要比傷害早一點點落下，看起來才是「砸到了，地才裂」
    const gather = clamp(q / 0.35, 0, 1), tL = an === 'windup' ? (e.act === 'dash' ? -11 : e.act === 'back' ? 3 : -7) * dir * gather : an === 'tired' ? 6 * dir : an === 'strike' ? (q < 0.22 ? 8 : 4) * dir : an === 'roar' ? -3 * dir + Math.sin(t * 40) * 1.2 : m.sp * (e.mode === 'dir' ? 9 : 4) * Math.sign(dx || dir) + Math.sin(t * 1.7 + (e.t || 0)) * 0.9, tS = an === 'windup' ? 1 - (e.act === 'dash' ? 0.1 : e.act === 'slam' && left < 0.24 ? -0.05 : 0.055) * gather : an === 'tired' ? 0.965 + Math.sin(t * 9) * 0.022 : an === 'roar' ? 1.045 + Math.sin(t * 34) * 0.012 : 1 + Math.sin(t * 2.3) * 0.013 + m.sp * Math.abs(Math.sin(m.st * 1.4)) * 0.03;
    for (let i = 0; i < 2; i++) { const h = dt / 2; m.vL += ((tL * A - m.L) * 210 - m.vL * 15) * h; m.L += m.vL * h; m.vS += ((tS - m.S) * 300 - m.vS * 17) * h; m.S += m.vS * h; } m.L = clamp(m.L, -16 * A, 18 * A); m.S = clamp(m.S, 0.84, 1.14);
    if (an === 'windup' && e.act === 'slam' && left < 0.3 && !m.pre) m.up = Math.max(m.up, (e.kind === 'balor' || e.kind === 'dragon' ? 9 : 15) * A * Math.sin((0.3 - left) / 0.3 * Math.PI * 0.66)); else m.up *= Math.exp(-dt * 48);   // 重劈：最後一刻躍起，再整個人砸下去
    const tT = e.kind === 'dullahan' && e.mounted ? (an === 'windup' && e.act === 'dash' ? -0.36 * gather : an === 'windup' && e.act === 'slam' ? -0.3 * gather : an === 'roar' ? -0.3 : 0) : e.kind === 'dragon' ? (an === 'dive' ? 0.5 : an === 'windup' && (e.act === 'cast' || e.act === 'flap') ? -0.12 * gather : an === 'roar' ? -0.16 : an === 'hover' ? -0.18 : 0) : e.mini ? miniTilt(e, an, gather, left) : 0; m.tl += (tT - m.tl) * Math.min(1, dt * (an === 'strike' || an === 'dive' ? 26 : 11)); if (Math.abs(m.tl) < 0.02 && !tT) m.tl = 0;   // 戰馬人立、火龍昂首與俯衝：整個身體繞著後腳轉
    e._tip = [x - PX.ox, y - PX.oy - Math.round(H * 0.62)];
    m.left = left; m.jit = left < 0.22 ? Math.round(Math.sin(t * 75)) : 0; m.x = x; m.y = y; m.H = H; m.dt = dt; m.al = 1; m.dirn = dir; return m;
  }
  const bend = (m, h) => { const u = clamp(h / m.H, 0, 1.35); return m.L * u * Math.sqrt(u) + m.jit; };
  function blit(c, s, x, y, flip, al, clip, fl) {
    const src = fl ? white(s) : s, h = clip < 1 ? Math.max(1, Math.ceil(s.height * clip)) : s.height, m = M; c.globalAlpha = al; if (m) m.al = al;
    if (flip) { c.save(); c.translate(x, 0); c.scale(-1, 1); x = 0; } const w2 = s.width >> 1, f = flip ? -1 : 1;
    if (!m || clip < 1 || m.tl) c.drawImage(src, 0, 0, s.width, h, x - w2, y - s.height + 5 + (s.height - h), s.width, h);
    else { const B = 4, foot = y + 5; for (let a = 0; a < s.height; a += B) { const n = Math.min(B, s.height - a), y0 = foot - Math.round(a * m.S), y1 = foot - Math.round((a + n) * m.S); if (y0 > y1) c.drawImage(src, 0, s.height - a - n, s.width, n, x - w2 + f * Math.round(bend(m, a + n / 2)), y1, s.width, y0 - y1); } }   // 由腳往上一條一條畫
    if (flip) c.restore(); c.globalAlpha = 1;
  }
  /* 武器：握點跟著身體彎，角度用彈簧追，揮得快時留下殘影與一道弧光 */
  function wield(c, spr, x, y, rot, fl, e) {
    if (e && e.noWep > G.t) return; const m = M, im = fl ? white(spr) : spr, put = (r, a) => { c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(r); c.drawImage(im, -(spr.width >> 1), -(spr.height >> 1)); c.restore(); };
    if (!m) { c.globalAlpha = AL; put(rot, 1); c.globalAlpha = 1; return; }
    const h = m.y - y; x += Math.round(bend(m, h)); y = Math.round(m.y - h * m.S); c.globalAlpha = m.al; if (m.al < 0.06) { c.globalAlpha = 1; return; }
    if (m.an !== 'whirl') { const st = m.an === 'strike' || m.pre, k = st ? 2600 : m.an === 'windup' ? 150 : 190, z = st ? 66 : m.an === 'windup' ? 19 : 21; if (m.r === undefined || Math.abs(rot - m.r) > 7) { m.r = rot; m.vr = 0; } for (let i = 0; i < 4; i++) { const q = m.dt / 4; m.vr += ((rot - m.r) * k - m.vr * z) * q; m.r += m.vr * q; } rot = m.r + m.L * 0.012; } else m.vr = 22;
    if (Math.abs(m.vr) > 7) {
      const R1 = spr.height * 0.47, span = clamp(m.vr * 0.075, -1.9, 1.9), n = Math.ceil(Math.abs(span) * R1 / 1.6); c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) { const u = i / n, a = rot - span * u - Math.PI / 2, w = (1 - u) * 11; c.globalAlpha = m.al * 0.5 * (1 - u) * (1 - u); c.fillStyle = m.fx || '#ffe9c8'; for (let r = R1 - w; r <= R1; r += 1.5) c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 2); } c.restore();
      c.globalAlpha = m.al; for (const [g, a] of [[0.045, 0.22], [0.022, 0.4]]) put(rot - m.vr * g, a);
    }
    if (e) e._tip = [Math.round(x + Math.cos(rot - Math.PI / 2) * spr.height * 0.42) - PX.ox, Math.round(y + Math.sin(rot - Math.PI / 2) * spr.height * 0.42) - PX.oy];   // 武器尖端在哪：蓄力的光點往這裡吸
    c.globalAlpha = m.al; put(rot, 1);
    if (m.left < 0.18 && m.an === 'windup') {                // 出手前一刻，武器尖端閃一道十字光
      const n = Math.round(9 * Math.sin((1 - m.left / 0.18) * Math.PI)) + 2, R1 = spr.height * 0.44, X = Math.round(x + Math.cos(rot - Math.PI / 2) * R1), Y = Math.round(y + Math.sin(rot - Math.PI / 2) * R1); c.fillStyle = '#ffffff'; c.fillRect(X - n, Y, n * 2 + 1, 1); c.fillRect(X, Y - n, 1, n * 2 + 1); c.fillStyle = m.fx || '#fff3c0'; c.fillRect(X - 2, Y - 2, 5, 5); c.fillStyle = '#ffffff'; c.fillRect(X - 1, Y - 1, 3, 3);
    }
    c.globalAlpha = 1;
  }
  /* 光暈：中間亮、往外一階一階淡掉（用棋盤格過渡），不是一塊硬邊的圓 */
  const GLOWS = new Map(), BAY4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], glowSpr = (r, rgb) => {
    const k = r + '|' + rgb; let s = GLOWS.get(k); if (s) return s; if (GLOWS.size > 360) GLOWS.clear(); const n = r * 2 + 1, q = rgb.split(',').map(Number); s = mk(n, n); const x = s.getContext('2d'), im = x.createImageData(n, n), d = im.data;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = Math.hypot(i - r, j - r) / (r + 0.5); if (u >= 1) continue; const a = Math.floor(Math.pow(1 - u, 1.25) * 6 + BAY4[(j & 3) * 4 + (i & 3)] / 16) / 6; if (a <= 0) continue; const o = (j * n + i) * 4; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255 * Math.min(1, a); } x.putImageData(im, 0, 0); GLOWS.set(k, s); return s;
  };
  const glow = (c, x, y, r, col) => { if (M && M.al !== undefined) { const h = M.y - y; x += Math.round(bend(M, h)); y = Math.round(M.y - h * M.S); } const m = /rgba?\(([\d.]+), ?([\d.]+), ?([\d.]+)(?:, ?([\d.]+))?\)/.exec(col), R1 = Math.max(2, Math.round(r * 1.22)), ga = c.globalAlpha, rgb = m ? m[1] + ',' + m[2] + ',' + m[3] : [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)).join(','); c.globalAlpha = Math.min(1, ga * AL * (m && m[4] ? +m[4] : 1) * 1.5); c.globalCompositeOperation = 'lighter'; c.drawImage(glowSpr(R1, rgb), Math.round(x) - R1, Math.round(y) - R1); c.globalCompositeOperation = 'source-over'; c.globalAlpha = ga; };
  const FX = { dullahan: '#9dffb0', beowulf: '#ffe9b0', balor: '#ff9a5a', cethlenn: '#c8a8ff', queen: '#c8ffe8' };
  const api = { kinds: { dullahan: 1, balor: 1, dragon: 1, queen: 1, beowulf: 1, cethlenn: 1 }, top: e => Math.round((BZ[e.kind] || 1) * (e.kind === 'cethlenn' ? 90 : e.kind === 'beowulf' ? 78 : e.kind === 'dragon' ? 100 : e.kind === 'balor' ? 96 : e.kind === 'queen' ? 92 : e.mounted ? 88 : 62)) };
  dullahanFoot = small(BZ.dullahan, dullahanFoot); dullahanRide = small(BZ.dullahan, dullahanRide); queen = small(BZ.queen, queen); beowulf = small(BZ.beowulf, beowulf); balor = small(BZ.balor, balor); cethlenn = small(BZ.cethlenn, cethlenn);
  Object.assign(api, MINI_API);
  /* 重畫過的造型（pxlords.js）從這裡換上去：座標與姿勢參數不變，畫法改用龍的那一套 */
  const SETA = { dullahanFoot: v => { dullahanFoot = small(BZ.dullahan, v); }, dullahanRide: v => { dullahanRide = small(BZ.dullahan, v); }, queen: v => { queen = small(BZ.queen, v); }, beowulf: v => { beowulf = small(BZ.beowulf, v); }, balor: v => { balor = small(BZ.balor, v); }, cethlenn: v => { cethlenn = small(BZ.cethlenn, v); }, dragon: v => { dragon = v; }, cromHead: v => { cromHead = v; }, cromSeg: v => { cromSeg = v; }, tailTip: v => { TAILTIP = v; }, SWORD: v => { SWORD = v[0]; api.wep.SWORD = v[1]; }, MAUL: v => { MAUL = v[0]; api.wep.MAUL = v[1]; }, GSWORD: v => { GSWORD = v[0]; api.wep.GSWORD = v[1]; }, JAVELIN: v => { JAVELIN = v[0]; api.wep.JAVELIN = v[1]; }, STAFF: v => { STAFF = v[0]; api.wep.STAFF = v[1]; }, horseSpr: v => { api.horseSpr = v; }, headSpr: v => { api.headSpr = v; } };
  api.art = o => { for (const k in o) SETA[k](o[k]); };
  /* e：敵人（或死亡殘影的快照）；(x,y)＝腳底的畫布座標；k＝從地面升起的比例 */
  const draw0 = api.drawRaw = function (c, e, t, x, y, flip, fl, al, k, ghost) {
    const wu = e.anim === 'windup', stk = e.anim === 'strike', mv = e.moving || (stk && e.mode === 'dir'), dir = flip ? -1 : 1, f4 = n => Math.floor((t + (e.t || 0)) * n) % 4, clip = ghost ? ghost.sq : k, live = clip >= 1, now = live && !ghost, K = PX.K;
    const hold = f4(4) & 2;                                  // 擺著姿勢時，披風與鬍鬚仍在動
    if (e.kind === 'dullahan') {
      if (e.steedT !== undefined && !e.mounted && !ghost) { const rise = clamp((G.t - (e._s0 || (e._s0 = G.t))) / 1.1, 0.05, 1), hs = api.horseSpr(f4(3), true), hx = PX.ox + Math.round(e.sx * K), hy = PX.oy + Math.round(e.sy * K); blit(c, hs, hx, hy, flip, 1, rise, false); }
      const id = poseId(e, 'dullahan'), run = e.moving || e.mode === 'dir', w = still(tween(e, 'dullahan', id), 'dullahan', run, id), idle = id === 'idle', nh = e.noWep > G.t ? 1 : 0, q = nh === w.p.nh ? w.p : Object.assign({}, w.p, { nh }); let s;
      if (e.mounted) { const f = run ? f4(11) : w.mid ? 0 : idle ? f4(3) : hold; s = get('dr' + f + w.key + (run ? 1 : 0) + nh, () => dullahanRide(f, q, run)); }
      else { const f = mv ? f4(9) : w.mid ? 0 : idle ? f4(3) : hold; s = get('df' + f + w.key + (mv ? 1 : 0) + nh, () => dullahanFoot(f, mv ? 'run' : id, q)); }
      if (now) glow(c, x, y - 44 + (e.mounted ? -18 : 0), 10, 'rgba(120,255,150,0.2)');
      const h = s.meta.hand, rot = e.anim === 'whirl' ? dir * t * 20 : dir * w.p.rot, sw = !(e.noSword > G.t), back = w.p.bk > 0.5, keep = e.noWep; e.noWep = 0;
      if (back && live && sw) wield(c, SWORD, x + dir * h[0], y + h[1], rot, fl, e);
      blit(c, s, x, y, flip, al, clip, fl);
      if (!back && live && sw) wield(c, SWORD, x + dir * h[0], y + h[1], rot, fl, e); e.noWep = keep;
      return;
    }
    if (e.kind === 'cethlenn') {
      const ph = e.phase ? 1 : 0, id = poseId(e, 'cethlenn'), w = tween(e, 'cethlenn', id), walk = mv && id === 'idle', f = walk ? f4(8) : w.mid ? 0 : id === 'idle' ? f4(3) : hold, s = get('ce' + f + (walk ? 'walk' : w.key) + ph, () => cethlenn(f, walk ? 'walk' : id, ph, w.p)), h = s.meta.hand, held = w.p.nw < 0.5, rot = dir * w.p.rot, back = w.p.bk > 0.5;
      if (now && ph) glow(c, x, y - 31, 20, 'rgba(170,120,255,0.12)');
      if (held && back && live) wield(c, JAVELIN, x + dir * h[0], y + h[1], rot, fl, e);
      blit(c, s, x, y, flip, al, clip, fl);
      if (held && !back && live) wield(c, JAVELIN, x + dir * h[0], y + h[1], rot, fl, e);
      if (now) { if (ph) glow(c, x + dir * s.meta.eye[0], y + s.meta.eye[1], 5 + Math.sin(t * 9), 'rgba(200,160,255,0.45)'); if (w.p.cs > 0.5) { glow(c, x + dir * s.meta.palm[0], y + s.meta.palm[1], 8 + Math.sin(t * 16) * 1.5, ph ? 'rgba(200,160,255,0.4)' : 'rgba(150,240,220,0.4)'); e._tip = [x + dir * s.meta.palm[0] - PX.ox, y + s.meta.palm[1] - PX.oy]; } }
      return;
    }
    if (e.kind === 'beowulf') {
      const armed = e.phase ? 0 : 1, kd = armed ? 'beoA' : 'beoU', jk = ghost ? ghost.z || 0 : jumpK(e), up = Math.round(jk * 58), air = ghost ? jk > 0.05 : !!e.jump, late = air && !ghost && (e.t - e.jump.t0) / e.jump.dur > 0.6, bash = armed && !air && stk && mv;
      const id = air ? (late ? 'plunge' : 'leap') : poseId(e, kd), run = mv && !air && (id === 'idle' || (stk && !armed)), w = still(tween(e, kd, id), kd, run || air, id), look = air ? 'leap' : bash ? 'bash' : run ? 'run' : 'x', f = air || (w.mid && !bash) ? 0 : run || bash ? f4(10) : id === 'idle' ? f4(3) : hold;
      const s = get('bw' + f + look + (look === 'bash' ? '' : w.key) + armed, () => beowulf(f, look, armed, w.p)), h = s.meta.hand, rot = dir * w.p.rot, back = w.p.bk > 0.5;
      if (armed && back && live) wield(c, GSWORD, x + dir * h[0], y - up + h[1], rot, fl, e);
      blit(c, s, x, y - up, flip, al, clip, fl);
      if (armed && !back && live) wield(c, GSWORD, x + dir * h[0], y - up + h[1], rot, fl, e);
      if (!armed && now) { if (wu || stk) glow(c, x + dir * h[0], y - up + h[1], 6 + (wu ? Math.sin(t * 24) * 1.5 : 0), 'rgba(255,215,106,0.3)'); e._tip = [x + dir * h[0] - PX.ox, y - up + h[1] - PX.oy]; }   // 空手時拳頭上的金光
      return;
    }
    if (e.kind === 'queen') {
      const ph = e.phase ? 1 : 0, id = poseId(e, 'queen'), w = tween(e, 'queen', id), f = w.mid ? 0 : f4(id === 'idle' ? 6 : 10), s = get('q' + f + w.key + ph, () => queen(f, ph, w.p)), h = s.meta.hand;
      const m = M; if (m) m.fly = (m.fly || 0) + (w.p.up - (m.fly || 0)) * Math.min(1, m.dt * (id === 'slamS' ? 26 : 9)); const bob = ghost ? 0 : 5 + Math.round(Math.sin(t * 2.3 + (e.t || 0)) * 2 + (m ? m.fly : 0)), rot = dir * w.p.rot, hx = x + dir * h[0], hy = y - bob + h[1], tx = hx + Math.sin(rot) * 29, ty = hy - Math.cos(rot) * 29;
      if (now) glow(c, x, y - bob - 32, 19 + ph * 3, ph ? 'rgba(170,120,255,0.13)' : 'rgba(150,255,210,0.12)');
      blit(c, s, x, y - bob, flip, al, clip, fl);
      if (live) wield(c, STAFF, hx, hy, rot, fl, e);
      if (now) {                                              // 杖頂的光與飄落的光點
        glow(c, tx, ty, id !== 'idle' ? 8 + Math.sin(t * 18) * 1.5 : 4, ph ? 'rgba(220,170,255,0.4)' : 'rgba(190,255,220,0.4)');
        for (let i = 0; i < 6; i++) { const u = (t * 0.5 + i * 0.37) % 1; c.globalAlpha = al * (1 - u); c.fillStyle = i % 2 ? '#ffffff' : ph ? '#e0b8ff' : '#bfffe0'; c.fillRect(Math.round(x + Math.sin(i * 2.4 + t) * 16 - dir * 4), Math.round(y - bob - 49 + u * 43), 1, 1); }
        c.globalAlpha = 1;
      }
      return;
    }
    if (e.kind === 'dragon') {
      const van = ghost ? 0 : Math.round((1 - clamp(e.alpha, 0, 1)) * 70), up = van + Math.round((e.z || 0) * K), air = e.anim === 'fly' || van > 3, id = air ? 'fly' + f4(e.flapR || 7) : e.breath ? 'castS' : poseId(e, 'dragon'), w = tween(e, 'dragon', id), walk = mv && id === 'idle', f = air || (w.mid && !walk) ? 0 : walk ? f4(7) : id === 'idle' ? f4(3) : hold, aw = e.phase ? 1 : 0;
      const s = get('dg' + f + (walk ? 'walk' : w.key) + aw, () => dragon(f, walk ? 'walk' : id, aw, w.p)), m = s.meta.mouth, mx = x + dir * m[0], my = y + m[1] - up;
      if ((w.p.gl > 0.3 || e.breath) && !ghost) { glow(c, mx, my, e.breath ? 13 : 6 + w.p.gl * 4 + Math.sin(t * 26), 'rgba(255,150,40,0.3)'); }
      blit(c, s, x, y - up, flip, ghost || e.z > 12 ? al : Math.max(al, 0.55), clip, fl); if (now) e._tip = [mx - PX.ox, my - PX.oy];
      if (e.breath && !ghost) {                               // 火息：從口中噴出、落到地面的扇形預警範圍裡，一團團由小變大的像素火焰
        for (const off of e.breath === 3 ? [-0.75, 0, 0.75] : e.breath === 2 ? [-0.37, 0.37] : [0]) { const a = scrAng(e.facing) + off, cs = Math.cos(a), sn = Math.sin(a), L = 470 * K, sp = Math.tan(0.33), hx = mx - x, hy = my - y;
        for (let i = 0; i < 96; i++) { const u = (i * 0.618 + t * 2.1) % 1, ln = ((i * 7919) % 97) / 48 - 1 + Math.sin(t * 7 + i) * 0.12, d = u * L, lift = Math.pow(1 - Math.min(1, u / 0.42), 2), j = ln * d * sp, w = Math.round(3 + u * 9), heat = (1 - u) * (1 - Math.abs(ln) * 0.55) + (i % 5 === 0 ? 0.15 : 0), px = Math.round(x + cs * d - sn * j + hx * lift), py = Math.round(y + sn * d + cs * j + hy * lift);
          c.fillStyle = heat > 0.72 ? F3 : heat > 0.45 ? F2 : heat > 0.2 ? F1 : '#a8281c'; c.globalAlpha = heat > 0.2 ? 1 : 0.6; c.fillRect(px - (w >> 1), py - (w >> 1), w, w); } }
        c.globalAlpha = 1;
      }
      return;
    }
    const id = poseId(e, 'balor'), w = tween(e, 'balor', id), walk = mv && id === 'idle', lid = e.lasers ? 2 : Math.max(Math.round(w.p.eye), e.phase ? 1 : 0), f = walk ? f4(7) : w.mid ? 0 : id === 'idle' ? f4(2.5) : hold, s = get('b' + f + (walk ? 'walk' : w.key) + lid, () => balor(f, walk ? 'walk' : id, lid, w.p)), h = s.meta.hand, rot = dir * w.p.rot, back = w.p.bk > 0.5;
    if (lid && !ghost) glow(c, x, y - s.meta.eye[1], lid === 2 ? 16 + Math.sin(t * 20) * 2 : 9, lid === 2 ? 'rgba(255,150,40,0.3)' : 'rgba(255,90,20,0.2)');
    if (back && live) wield(c, MAUL, x + dir * h[0], y + h[1], rot, fl, e);
    blit(c, s, x, y, flip, al, clip, fl);
    if (!back && live) wield(c, MAUL, x + dir * h[0], y + h[1], rot, fl, e);
    if (now && w.p.eye > 0.5) e._tip = [x - PX.ox, y - s.meta.eye[1] - PX.oy];
  };
  /* 給 bossfx.js 用的零件：飛出去的武器、跑過去的馬、臨時要畫的小東西 */
  api.wep = { SWORD, MAUL, GSWORD, JAVELIN, STAFF, GAE: MA.scathach.wep, AXEG: MA.greenknight.wep };
  let CLAW = null, GKH = null;
  api.clawSpr = () => CLAW || (CLAW = stack(34, 44, part => { part(q => { q.p([[-3, 14], [3, 14], [5, 4], [-5, 4]], '#2f6a7a').p([[-6, 6], [-13, -6], [-11, -17], [-4, -20], [-5, -8], [-1, 2]], '#e86a5a').p([[6, 6], [13, -6], [11, -17], [4, -20], [5, -8], [1, 2]], '#c84a42').l(-11, -7, -9, -15, '#ff9a88').d(-4, -18, '#ffe0d8').d(4, -18, '#ffe0d8'); }); }));   // 穆爾德里斯射出去的大鉗
  api.gkHead = () => GKH || (GKH = small(0.62, stack)(34, 40, part => { part(q => { const x = 0, y = -20; q.e(x, y, 7, 7.5, '#9ad08a').p([[x - 7, y + 2], [x + 8, y + 2], [x + 6, y + 14], [x + 1, y + 19], [x - 5, y + 12]], '#2e6a2a').l(x - 1, y + 6, x, y + 16, '#5aa04a').r(x + 1, y + 3, 5, 2, '#1a3a1a').p([[x - 8, y + 3], [x - 8, y - 5], [x - 3, y - 9], [x + 4, y - 9], [x + 8, y - 4], [x + 4, y - 6], [x - 3, y - 4]], '#2e6a2a').r(x + 1, y - 2, 2, 2, '#ffe060').r(x + 5, y - 2, 2, 2, '#ffe060'); }); }));   // 綠騎士的頭
  api.horseSpr = (f, stand) => get('hs' + f + (stand ? 0 : 1), () => small(BZ.dullahan, stack)(112, 104, part => { horse(part, f, !stand); }));
  api.make = (w, h, ...fns) => stack(w, h, part => { for (const fn of fns) part(fn); });
  let HEAD = null; api.headSpr = () => HEAD || (HEAD = stack(26, 30, part => { part(q => { q.e(0, -9, 6, 6.5, '#cdd6b8').r(-4, -5, 9, 3, '#a9b496').r(-4, -16, 9, 3, '#3a3440'); }); part(q => { q.r(-4, -11, 3, 3, G2).r(2, -11, 3, 3, G2).r(-4, -5, 9, 2, INK).d(-3, -5, BONE).d(-1, -5, BONE).d(1, -5, BONE).d(3, -5, BONE); }, FLAT); }));
  /* 預先畫好：首領與小首領的每個姿勢第一次出現時要現場畫，會頓一下。趁營火房或前幾波敵人時，每幀先畫一張放進快取 */
  api.warmList = function (e0) {
    if (e0.kind === 'crom') return cromWarm();
    const c = mk(260, 260).getContext('2d'), out = [];
    if (!e0.mini && api.kinds[e0.kind]) {                    // 首領：姿勢表裡的每個姿勢，加上姿勢之間的補間格
      const TR = kd => ({ ids: Object.keys(PS[kd]).filter(k => k !== '_'), pairs: [...pairsOf(kd)].map(q => q.split('>')) });
      const S = (key, make) => out.push(step(key, make)), each = (kd, make, idleF) => { const { ids, pairs } = TR(kd); for (const id of ids) for (const f of id === 'idle' ? [0, 1, 2, 3] : /^fly/.test(id) ? [0] : idleF) make(id, poseP(kd, id), f); for (const [a, b] of pairs) for (const n of [1, 2]) make(a + '>' + b + n, mixP(poseP(kd, a), poseP(kd, b), n / 3), 0); };
      const H2 = [0, 2], F4 = [0, 1, 2, 3], k0 = e0.kind;
      if (k0 === 'dullahan') { each(k0, (key, p, f) => S('df' + f + key + '00', () => dullahanFoot(f, key, p)), H2); for (const f of F4) S('df' + f + 'idle10', () => dullahanFoot(f, 'run', poseP(k0, 'idle'))); each(k0, (key, p, f) => S('dr' + f + key + '00', () => dullahanRide(f, p, false)), H2); for (const f of F4) for (const id of ['idle', 'dashS']) S('dr' + f + id + '10', () => dullahanRide(f, poseP(k0, id), true)); for (const f of F4) { out.push(() => api.horseSpr(f, true)); out.push(() => api.horseSpr(f)); S('df' + f + 'dashS10', () => dullahanFoot(f, 'run', poseP(k0, 'dashS'))); } for (const id of ['throwS', 'idle']) for (const f of F4) { const p = Object.assign({}, poseP(k0, id), { nh: 1 }); S('df' + f + id + '01', () => dullahanFoot(f, id, p)); S('dr' + f + id + '01', () => dullahanRide(f, p, false)); } }
      else if (k0 === 'balor') { for (const lid of [0, 1]) for (const f of F4) S('b' + f + 'walk' + lid, () => balor(f, 'walk', lid, poseP(k0, 'idle'))); each(k0, (key, p, f) => { const l = Math.round(p.eye); S('b' + f + key + l, () => balor(f, key, l, p)); for (const q of l < 1 ? [1, 2] : [2]) if (q === 1 || /roar/.test(key)) S('b' + f + key + q, () => balor(f, key, q, p)); }, H2); }
      else if (k0 === 'dragon') for (const aw of [0, 1]) { for (const f of F4) S('dg' + f + 'walk' + aw, () => dragon(f, 'walk', aw, poseP(k0, 'idle'))); each(k0, (key, p, f) => S('dg' + f + key + aw, () => dragon(f, key, aw, p)), H2); }
      else if (k0 === 'beowulf') for (const ar of [1, 0]) { const kd = ar ? 'beoA' : 'beoU'; for (const f of F4) { S('bw' + f + 'runidle' + ar, () => beowulf(f, 'run', ar, poseP(kd, 'idle'))); if (ar) S('bw' + f + 'bash1', () => beowulf(f, 'bash', 1, poseP(kd, 'dashS'))); else S('bw' + f + 'rundashS0', () => beowulf(f, 'run', 0, poseP(kd, 'dashS'))); } for (const l of ['leap', 'plunge']) S('bw0leap' + l + ar, () => beowulf(0, 'leap', ar, poseP(kd, l))); each(kd, (key, p, f) => S('bw' + f + 'x' + key + ar, () => beowulf(f, 'x', ar, p)), H2); }
      else if (k0 === 'cethlenn') for (const ph of [0, 1]) { for (const f of F4) S('ce' + f + 'walk' + ph, () => cethlenn(f, 'walk', ph, poseP(k0, 'idle'))); each(k0, (key, p, f) => S('ce' + f + key + ph, () => cethlenn(f, key, ph, p)), H2); }
      else if (k0 === 'queen') for (const ph of [0, 1]) each(k0, (key, p, f) => S('q' + f + key + ph, () => queen(f, ph, p)), F4);
      return out;
    }
    const k1 = e0.mini ? e0.mini.id : FORMS[e0.kind] ? e0.kind : null;
    if (k1 && (MA[k1] || FORMS[k1])) {                       // 小首領與 NPC：同樣把姿勢表與補間格先畫好
      for (const id of k1 === 'pucabeast' ? ['pucabeast', 'pucaeagle'] : FORMS[k1] || [k1]) { const A = MA[id], kd = miniKd(id), ids = Object.keys(PS[kd]).filter(q => q !== '_'), put = (f, key, pid, ph, p) => out.push(step('mn' + id + f + key + ph, () => A.frame(f, pid, parseInt(ph), p)));
      for (const ph of A.phs || [0, 1]) { for (let f = 0; f < (A.npc && !A.quad ? 6 : 4); f++) put(f, 'move', 'move', ph, poseP(kd, 'idle')); for (const pid of ids) for (const f of pid === 'idle' || A.spin || (A.npc && A.quad) ? [0, 1, 2, 3] : A.npc ? [0, 1] : A.wings ? [0, 1, 2, 3] : [0, 2]) put(f, pid, pid, ph, poseP(kd, pid)); if (!A.npc && !A.spin) for (const q of pairsOf(kd)) { const [a, b] = q.split('>'); for (const n of [1, 2]) put(0, a + '>' + b + n, b, ph, mixP(poseP(kd, a), poseP(kd, b), n / 3)); } }
        const ex = id === 'muirdris' ? ['c', { nc: 1 }, ['throwS', 'throwW>throwS', 'throwS>idle', 'throwS>tired'], [0, 1]] : id === 'greenknight' ? ['h', { nh: 1 }, ['tired', 'pick', 'roar>tired', 'idle>tired', 'tired>idle', 'tired>pick'], [1]] : null;   // 大鉗射出去、頭還在地上時的樣子
        if (ex) for (const ph of ex[3]) for (const k of ex[2]) { const [a, b] = k.split('>'); if (!b) for (const f of [0, 2]) put(f, k, k, ph + ex[0], Object.assign({}, poseP(kd, k), ex[1])); else if (pairsOf(kd).has(k)) for (const n of [1, 2]) put(0, k + n, b, ph + ex[0], Object.assign({}, mixP(poseP(kd, a), poseP(kd, b), n / 3), ex[1])); }
      } return out;
    }
    const flags = [{}];
    for (const phase of [0, 1]) for (const fl of flags) for (const anim of [null, 'windup', 'strike', 'roar']) for (const moving of [false, true]) for (let i = 0; i < 6; i++) {
      const e = Object.assign({ x: 0, y: 0, r: 30, t: 0, alpha: 1, facing: 0, mode: moving ? 'dir' : 'still', armor: 0, hp: 1, maxHp: 1 }, e0, fl, { phase, anim, moving, warm: true });
      out.push(() => { const o = [PX.ox, PX.oy]; try { (e.mini ? api.drawMini : api.draw).call(api, c, e, i * 0.115, 130, 200, false, false, 1, 1, null); } catch (err) { /* 少了欄位就算了，之後照常現畫 */ } c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; PX.ox = o[0]; PX.oy = o[1]; });
    }
    return out;
  };
  const FORMS = {};                                         // 會換外形的首領：代號 → 牠的各種外形
  api.kit = { ds: () => DS, mk, pen, stack, finish, sst, mp, arm2, wpn, bez, quadLeg, FLAT, INK, MA, SC, PS, FORMS, get, blit, wield, glow, white, small, shrink };
  api.cacheSize = () => Object.keys(cache).length; api.cacheMem = () => { let m = 0; for (const k in cache) m += cache[k].width * cache[k].height * 4; return m / 1048576; }; api.cacheKeys = () => Object.keys(cache);
  const live = (e, k, ghost) => !ghost && k >= 1 && e.x !== undefined && !e.warm;
  const lay = (c, e, x, y, flip, fn) => {                  // 起跳往上移、後仰繞著後腳轉
    const m = M, up = m ? Math.round(m.up) : 0; if (m) m.y = y - up; if (!m || !m.tl) return fn(y - up); const d = flip ? -1 : 1, air = (e.z || 0) * PX.K, X = x - d * (air > 10 ? 0 : 20), Y = y - (air > 10 ? air + 40 : 0);
    c.save(); c.translate(X, Y); c.rotate(m.tl * d); c.translate(-X, -Y); fn(y - up); c.restore();
  };
  const skyShadow = (c, e, x, y) => {                        // 在天上時，地上有一片張著翅膀的影子：飛越高越小越淡，俯衝時快速變大變濃
    const r = clamp(1.12 - e.z / 700, 0.55, 1.12), a = clamp(0.5 - e.z / 900, 0.2, 0.46), fl = Math.sin(G.t * (e.flapR || 7) * Math.PI / 2), sp = (e.anim === 'dive' ? 26 : 44 + fl * 8) * r, d = Math.cos(scrAng(e.facing)) < 0 ? -1 : 1; c.fillStyle = `rgba(8,2,6,${a.toFixed(2)})`;
    c.beginPath(); c.ellipse(x, y, 24 * r, 7 * r, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + d * 27 * r, y, 9 * r, 3.5 * r, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - d * 18 * r, y - 3 * r); c.lineTo(x - d * 52 * r, y + 1); c.lineTo(x - d * 18 * r, y + 3 * r); c.fill();
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + d * 12 * r, y); c.quadraticCurveTo(x + d * 8 * r, y + s * sp * 0.34, x - d * 10 * r, y + s * sp * 0.5); c.lineTo(x - d * 14 * r, y + s * sp * 0.3); c.lineTo(x - d * 24 * r, y + s * sp * 0.32); c.lineTo(x - d * 16 * r, y); c.fill(); }
  };
  api.draw = function (c, e, t, x, y, flip, fl, al, k, ghost) { if (!ghost && (e.z || 0) > 12) { skyShadow(c, e, x, y); const P = G.P, over = Math.abs(P.x - e.x) < 220 && P.y - 20 < e.y - e.z + 10 && P.y > e.y - e.z - 270; e._sa = lerp(e._sa === undefined ? 1 : e._sa, over && e.anim !== 'dive' ? 0.42 : 1, 0.2); al *= e._sa; }   // 飛過主角頭上時變半透明，別擋住人
    M = live(e, k, ghost) ? motion(e, t, x, y, flip, api.top(e)) : null; AL = al; if (M) { M.fx = FX[e.kind]; M.al = al; } try { lay(c, e, x, y, flip, Y => draw0(c, e, t, x, Y, flip, fl, al, k, ghost)); } finally { M = null; AL = 1; } };
  api.drawAny = (c, g, t, X, Y, flip, al) => (MINI_API.hasMini(g) ? api.drawMini : api.draw).call(api, c, g, t, X, Y, flip, false, al, 1, { sq: 1, z: 0 });   // 分身與殘影：照本尊的樣子畫一份，不影響本尊的補間
  const mini0 = api.drawMini; api.drawMini = function (c, e, t, x, y, flip, fl, al, k, ghost) { M = live(e, k, ghost) ? motion(e, t, x, y, flip, api.miniTop(e)) : null; AL = al; if (M) { M.fx = colOf(e); M.al = al; } try { lay(c, e, x, y, flip, Y => mini0(c, e, t, x, Y, flip, fl, al, k, ghost)); } finally { M = null; AL = 1; } };
  /* ---------- 克羅姆：頭與每一節分開排序，回傳 [{y, f}]。
     頭有高度（抬頭蓄力、衝撞時壓低），前四節當脖子跟著抬；身體有橫向波動；蓄力時一道光從尾巴往頭部推；鑽地時由頭到尾一節節沉下去 ---------- */
  const cromPal = e => e.hp < e.maxHp * 0.5 ? 1 : 0, hole = (c, x, y, r, k) => { const a = Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.86 + 0.2); if (a <= 0) return; c.globalAlpha = Math.min(1, a * 1.5); c.fillStyle = '#5a3420'; c.beginPath(); c.ellipse(x, y + 1, r + 4, r * 0.45 + 3, 0, 0, TAU); c.fill(); c.fillStyle = '#1a0a08'; c.beginPath(); c.ellipse(x, y + 1, r + 1, r * 0.45, 0, 0, TAU); c.fill(); c.fillStyle = '#8a5a36'; for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + r; c.fillRect(Math.round(x + Math.cos(q) * (r + 4)) - 1, Math.round(y + 1 + Math.sin(q) * (r * 0.45 + 3)) - 1, 2 + (i & 1), 2); } c.globalAlpha = 1; };
  api.cromParts = function (c, e, t, P2, shadow) {
    const n = e.segs.length, m = e._c || (e._c = { t: G.t, lift: 0, vl: 0, sink: Array(n + 1).fill(e.state === 'spawn' ? 1 : 0), px: e.x, py: e.y, w: 0, sp: 0, an: '', at: G.t, van: e.state === 'spawn', vt: G.t, hit: -9, near: -1, view: 0, vw: -9, flip: false }), an = e.anim || '', P = G.P;
    const dt = clamp(G.t - m.t, 0, 0.05), d = Math.hypot(e.x - m.px, e.y - m.py); m.t = G.t; m.px = e.x; m.py = e.y; const sp = dt > 0 && d < 90 ? Math.min(1, d / dt / 320) : 0; m.sp += (sp - m.sp) * Math.min(1, dt * 8); m.w += dt * (2.2 + m.sp * 6.5);
    if (an !== m.an) { m.an = an; m.at = G.t; } const q = G.t - m.at, van = an === 'vanish' || (e.state === 'spawn' && e.st > 0.95); if (van !== m.van) { m.van = van; m.vt = G.t; } const vq = G.t - m.vt;
    const dash = an === 'strike' && e.mode === 'dir', goal = an === 'windup' ? 15 + Math.sin(t * 5) : an === 'roar' ? 17 + Math.sin(t * 38) : dash ? 0 : an === 'strike' ? 2 : 5 + Math.sin(t * 2.1) * 2; for (let i = 0; i < 2; i++) { const h = dt / 2, k = an === 'strike' ? 420 : 110; m.vl += ((goal - m.lift) * k - m.vl * (an === 'strike' ? 27 : 14)) * h; m.lift += m.vl * h; }
    for (let i = 0; i <= n; i++) m.sink[i] = clamp(m.sink[i] + (vq < i * (van ? 0.022 : 0.045) ? 0 : van ? dt / 0.2 : -dt / 0.22), 0, 1);
    if (e.hitT > 0 && G.t - m.hit > 0.12) { m.hit = G.t; let b = dist(e, P) - e.r; m.near = -1; e.segs.forEach((s, i) => { const k = Math.hypot(s.x - P.x, s.y - P.y) - s.r; if (k < b) { b = k; m.near = i; } }); }
    const look = an === 'windup' || an === 'roar' ? scrAng(angTo(e, P)) : scrAng(e.head || e.facing || 0); if (G.t - m.vw > 0.16) { const v = Math.sin(look) < -0.62 && an !== 'windup' && an !== 'roar' ? 2 : Math.abs(Math.cos(look)) < 0.42 ? 0 : 1, fp = Math.cos(look) < 0; if (v !== m.view || (v === 1 && fp !== m.flip)) { m.view = v; m.flip = fp; m.vw = G.t; } }
    const pal = cromPal(e), out = [], wave = an === 'windup' ? n + 1 - (q % 0.62) / 0.5 * (n + 3) : -99, white1 = i => e.flash > 0 && Math.abs(i - m.near) <= 2;
    for (let i = 0; i < n; i++) {
      const s = e.segs[i], pr = i ? e.segs[i - 1] : e, a = Math.atan2(s.y - pr.y, s.x - pr.x) + Math.PI / 2, u = (G.t - m.hit) * 24 - Math.abs(i - m.near), rip = u > 0 && u < 2 ? Math.sin(u * Math.PI) * 2.4 : 0, off = Math.sin(m.w - i * 0.72) * (0.8 + m.sp * 2.6) * Math.min(1, (i + 1) / 3) + rip, pu = Math.max(0, 1 - Math.abs(i - wave) / 1.5), sk = m.sink[i + 1], up = m.lift * ([0.7, 0.42, 0.2, 0.07][i] || 0);
      out.push({ y: s.y, f: () => {
        const [x0, y0] = P2(s.x, s.y), x = Math.round(x0 + Math.cos(a) * off), y = Math.round(y0 + Math.sin(a) * off * 0.7), r = Math.max(5, Math.round(s.r * PX.K)) + Math.round(pu * 2); if (sk > 0.02 && sk < 0.98) hole(c, x, y, r, sk); if (sk > 0.97) return; if (sk < 0.5) shadow(c, x, y, r * (1 - sk)); M = null;
        if (i === n - 1 && sk < 0.5) { const tp = get('ct' + pal, () => tailTip(pal)); c.save(); c.translate(x, y - r); c.rotate(Math.atan2(y0 - P2(pr.x, pr.y)[1], x0 - P2(pr.x, pr.y)[0]) + Math.PI / 2 + Math.sin(t * (an === 'windup' ? 40 : 7)) * (an === 'windup' ? 0.22 : 0.16)); c.drawImage(e.flash > 0 && white1(i) ? white(tp) : tp, -(tp.width >> 1), -tp.height + 3); c.restore(); }
        blit(c, get('cs' + r + (i & 1) + pal, () => cromSeg(r, i & 1, pal)), x, y - Math.round(up + Math.sin(t * 4 + i * 0.7) * 0.8), false, 1, 1 - sk, white1(i)); if (pu > 0.1) glow(c, x, y - r - Math.round(up), r + 3, `rgba(255,170,60,${(pu * 0.42).toFixed(2)})`); else if (pal && sk < 0.1) glow(c, x, y - r - Math.round(up), r * 0.8, `rgba(255,90,20,${(0.1 + 0.07 * Math.sin(t * 3 - i * 0.6)).toFixed(2)})`);
      } });
    }
    out.push({ y: e.y + 1, f: () => {
      const [x0, y] = P2(e.x, e.y), sk = m.sink[0], x = Math.round(x0 + Math.sin(m.w) * (0.6 + m.sp * 1.2)), up = Math.round(m.lift), near = dist(e, P) < 210; if (sk > 0.02 && sk < 0.98) hole(c, x, y, 17, sk); if (sk > 0.97) return; if (sk < 0.5) shadow(c, x, y, Math.max(6, 16 - up * 0.25));
      const jaw = an === 'roar' || an === 'strike' ? 2 : an === 'windup' ? (q > 0.28 ? 2 : 1) : near && (t * 2.2) % 1 < 0.4 ? 1 : 0, f = Math.floor(t * 3) % 2, hd = get('ch' + f + jaw + m.view + pal, () => cromHead(f, jaw, m.view, pal)), fl = m.view === 1 && m.flip;
      M = sk > 0.02 || e.state === 'spawn' ? null : motion(e, t, x, y - up, fl, 56); try { if (an === 'windup' && m.view < 2) glow(c, x, y - 26 - up, 22, `rgba(255,60,20,${(0.14 + 0.14 * Math.min(1, q / 0.5)).toFixed(2)})`); blit(c, hd, x, y + 2 - up, fl, 1, 1 - sk, white1(-1)); if (an === 'windup' && q > 0.28 && m.view < 2) glow(c, x + (m.view ? (fl ? -5 : 5) : 0), y - 10 - up, 6 + Math.sin(t * 30), 'rgba(255,190,80,0.6)'); } finally { M = null; }
    } });
    return out;
  };
  /* 倒下：黃金從尾巴往頭褪成灰石，一節一節崩碎，最後才輪到面具 */
  api.cromSpr = { seg: (r, v, p) => get('cs' + r + v + (p || 0), () => cromSeg(r, v, p || 0)), head: (f, j, v, p) => get('ch' + f + j + v + (p || 0), () => cromHead(f, j, v, p || 0)) };   // 場地大招借用的蛇身與蛇頭
  api.cromFall = e => { const K = PX.K, c = e._c || { lift: 0 }, n = e.segs.length, list = e.segs.map((s, i) => ({ x: s.x * K, y: s.y * K, r: Math.max(5, Math.round(s.r * K)), i, at: 0.55 + (n - 1 - i) * 0.095, z: c.lift * ([0.7, 0.42, 0.2, 0.07][i] || 0) })); list.push({ x: e.x * K, y: e.y * K, r: 17, head: true, i: -1, at: 0.75 + n * 0.095, z: c.lift }); list.sort((a, b) => a.y - b.y); return { crom: true, t: 0, T: 0.75 + n * 0.095 + 1.1, x: e.x * K, y: e.y * K, list, bits: [] }; };
  api.cromFallStep = (q, dt) => {
    q.t += dt; for (const o of q.list) if (!o.gone && q.t > o.at) { o.gone = true; const n = o.head ? 60 : 13; for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(8, o.head ? 70 : 38); q.bits.push({ x: o.x + rand(-o.r, o.r) * 0.7, y: o.y, z: rand(2, o.r * 1.9), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: rand(20, o.head ? 130 : 85), s: i % 4 ? 1 + (i & 1) : 3, col: ['#8f8a80', '#67635c', '#b4aea2', '#e0a83a', '#ffd77a'][i % 5], t: 0, l: rand(0.7, 1.5) }); } if (o.head) { shake(10); Sfx.play('explode'); } else if (o.i % 3 === 0) Sfx.play('hit'); }
    for (const b of q.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= 260 * dt; if (b.z < 0) { b.z = 0; b.vz *= -0.35; b.vx *= 0.5; b.vy *= 0.5; } } q.bits = q.bits.filter(b => b.t < b.l);
  };
  api.cromFallDraw = (c, q, shadow) => {
    for (const o of q.list) { if (o.gone) continue; const stone = q.t > o.at - 0.42, jit = q.t > o.at - 0.2 ? Math.round(Math.sin(q.t * 80 + o.i) * 1.4) : 0, x = Math.round(PX.ox + o.x) + jit, y = Math.round(PX.oy + o.y), z = Math.round(o.z * (1 - Math.min(1, q.t / 0.3) ** 2)); shadow(c, x, y, o.r); const p = stone ? 2 : 1; M = null; blit(c, o.head ? get('ch02' + '0' + p, () => cromHead(0, 2, 0, p)) : get('cs' + o.r + (o.i & 1) + p, () => cromSeg(o.r, o.i & 1, p)), x, y - z + (o.head ? 2 : 0), false, 1, 1, q.t < 0.06); }
    for (const b of q.bits) { c.globalAlpha = Math.min(1, (b.l - b.t) * 3); c.fillStyle = b.col; c.fillRect(Math.round(PX.ox + b.x), Math.round(PX.oy + b.y - b.z), b.s, b.s); } c.globalAlpha = 1;
  };
  const cromWarm = () => { const out = []; for (const p of [0, 1]) { for (const v of [0, 1, 2]) for (const j of [0, 1, 2]) for (const f of [0, 1]) out.push(step('ch' + f + j + v + p, () => cromHead(f, j, v, p))); for (let r = 5; r <= 14; r++) for (const v of [0, 1]) out.push(step('cs' + r + v + p, () => cromSeg(r, v, p))); } return out; };
  /* 測試用：把首領的幾個姿勢排成一張圖 */
  api.sheet = function (k, who, ph) {                        // 把某位首領姿勢表裡的每個姿勢排成一張圖（含武器）
    const kd = who === 'beowulf' ? (ph ? 'beoU' : 'beoA') : who === 'ride' ? 'dullahan' : who || 'dullahan', ids = Object.keys(PS[kd]).filter(q => q !== '_'), CW = kd === 'dragon' ? 180 : 140, CH = kd === 'dragon' ? 134 : 130, N = kd === 'dragon' ? 6 : 8, W = kd === 'dullahan' ? SWORD : kd === 'balor' ? MAUL : kd === 'beoA' ? GSWORD : kd === 'cethlenn' ? JAVELIN : kd === 'queen' ? STAFF : null;
    const c = mk(N * CW * k, Math.ceil(ids.length / N) * CH * k), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#2a3a34'; x.fillRect(0, 0, c.width, c.height); x.scale(k, k);
    ids.forEach((id, i) => { const p = poseP(kd, id), X = (i % N) * CW + CW / 2, Y = Math.floor(i / N) * CH + CH - 10, s = kd === 'dullahan' ? (who === 'ride' ? dullahanRide(0, p, false) : dullahanFoot(0, id, p)) : kd === 'balor' ? balor(0, id, Math.max(ph || 0, Math.round(p.eye)), p) : kd === 'dragon' ? dragon(0, id, ph || 0, p) : kd === 'cethlenn' ? cethlenn(0, id, ph || 0, p) : kd === 'queen' ? queen(0, ph || 0, p) : beowulf(0, id === 'leap' || id === 'plunge' ? 'leap' : 'x', kd === 'beoA' ? 1 : 0, p), h = s.meta.hand, w = W && !(p.nw > 0.5);
      if (w && p.bk > 0.5) wield(x, W, X + h[0], Y + h[1], p.rot, false); blit(x, s, X, Y, false, 1, 1, false); if (w && !(p.bk > 0.5)) wield(x, W, X + h[0], Y + h[1], p.rot, false); x.fillStyle = '#ffe9b0'; x.font = '9px sans-serif'; x.fillText(id, X - CW / 2 + 4, Y - CH + 20); }); return c;
  };
  return api;
})();
