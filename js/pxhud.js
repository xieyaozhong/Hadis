'use strict';
/* ===== HADIS 彼世歸途 — 戰鬥畫面上的介面 =====
   血條、首領血條、按鈕、徽章、對話框的外框都是逐格畫的銅器：一格＝一個 CSS 像素左右，放大成整數倍，邊緣不會糊。
   圖示沿用 draw.js 的 drawIcon，先畫在小格子上再加亮邊、暗邊與描邊，變成同一種質感。 */
const HUD = (function () {
  const FL = Math.floor, R = Math.round, PI = Math.PI, T2 = PI * 2, mk = ROOM.mk, u32 = ROOM.u32, BAY = ROOM.BAY, ramp = ROOM.ramp, mix = mixHex, C = {}; let n = 0;
  const memo = (k, f) => { if (C[k]) return C[k]; if (++n > 420) { for (const q in C) delete C[q]; n = 1; } return C[k] = f(); };
  const px = () => Math.max(1, R(clamp(Math.min(G.vw, G.vh) / 420, 0.85, 1.25) * G.dpr)) / G.dpr;                    // 一格是幾個 CSS 像素（剛好是整數個螢幕像素）
  const on = () => PX.on;
  /* 對齊螢幕像素再貼，格子才會一樣大；(x, y) 是圖的中心 */
  function put(c, s, x, y, k) { const q = px() * (k || 1), w = s.width * q, h = s.height * q, d = G.dpr, sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(s, R((x - w / 2) * d) / d, R((y - h / 2) * d) / d, w, h); c.imageSmoothingEnabled = sm; }
  const BRZ = '#b07a34', cv = (w, h, f) => { const c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), D = new Uint32Array(im.data.buffer); f(D, w, h); x.putImageData(im, 0, 0); return c; };
  const RP = {}, rp = c => RP[c] || (RP[c] = ramp(c, { dark: '#0a0610', light: '#fff8dc', k: 1.25 }).map(u32)), INK = u32('#0b0710'), at = (P, t) => P[t < 0 ? 0 : t > 7 ? 7 : t | 0];

  /* ---------- 圖示 ---------- */
  function icon(type, size, col) {
    size = Math.max(7, R(size)); return memo('i' + type + size + col, () => { const w = size + 4, o = mk(w, w), x = o.getContext('2d', { willReadFrequently: true }); drawIcon(x, type, w / 2, w / 2, size, col); const d = x.getImageData(0, 0, w, w), S = new Uint32Array(d.data.buffer.slice(0)), a = i => i >= 0 && i < S.length && (S[i] >>> 24) > 118;
      return cv(w, w, D => { for (let y = 0; y < w; y++) for (let X = 0; X < w; X++) { const i = y * w + X; if (!a(i)) { if (X && a(i - 1) || X < w - 1 && a(i + 1) || a(i - w) || a(i + w)) D[i] = INK; continue; } const v = S[i], r = v & 255, g = v >> 8 & 255, b = v >> 16 & 255, lt = !a(i - w) || !a(i - 1), dk = !a(i + w) || !a(i + 1), k = lt && !dk ? 0.5 : dk && !lt ? -0.34 : size > 15 ? 0.16 - (y * 0.7 + X * 0.3) / w * 0.36 : 0, f = q => k > 0 ? q + (255 - q) * k : q * (1 + k); D[i] = (0xff000000 | f(b) << 16 | f(g) << 8 | f(r)) >>> 0; } }); });
  }
  /* ---------- 圓框：w 圈有多寬、col 金屬的顏色、in0 裡面的底色與透明度、rope 有沒有絞紋、st 幾顆鉚釘 ---------- */
  function ring(r, w, col, o) {
    o = o || {}; r = R(r); return memo('r' + r + w + col + (o.a || 0) + (o.rope || 0) + (o.st || 0) + (o.fill || '') + (o.lit || 0), () => { const s = r * 2 + 5, P = rp(col), G2 = rp(o.stc || '#e8c060'), f = parseInt((o.fill || '#0a0710').slice(1), 16), fr = f >> 16, fg = f >> 8 & 255, fb = f & 255, al = o.a === undefined ? 0.8 : o.a; return cv(s, s, D => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const dx = x + 0.5 - s / 2, dy = y + 0.5 - s / 2, d = Math.hypot(dx, dy), q = y * s + x, an = Math.atan2(dy, dx), b = BAY[(y & 3) << 2 | x & 3]; if (d > r + 1.2) continue; if (d > r + 0.2) { D[q] = INK; continue; }
      if (d > r - w) { const m = (r - d) / w, li = -(dx * 0.6 + dy * 0.8) / (d || 1); let t = 3.6 + li * 2.4 + (m < 0.3 ? 0.9 * li + 0.5 : m > 0.7 ? -1.2 * li - 0.4 : 0) + b * 0.7; if (o.rope) { const k = Math.sin(an * o.rope + (m - 0.5) * 4.4); t += k > 0.75 ? -2.4 : k < -0.3 ? 0.8 : 0; } D[q] = at(P, t); if (o.st) { const u = ((an / T2 * o.st + 0.5) % 1 + 1) % 1 - 0.5, L = u * T2 * r / o.st, e = Math.hypot(L, d - r + w / 2); if (e < w * 0.62 + 0.9) D[q] = e > w * 0.62 - 0.1 ? INK : at(G2, 4.6 - (L * 0.5 + (d - r + w / 2) * (dy > 0 ? 1 : -1)) * 1.1); } continue; }
      if (d > r - w - 1) { D[q] = INK; continue; } const sh = d > r - w - 3.4 && dy < 0 ? 0.55 : 1, lt = o.lit ? Math.max(0, 1 - d / (r - w)) * o.lit : 0, g = c => Math.min(255, (c * sh + 255 * lt * 0.3) | 0), aa = Math.min(255, (al + (b * 0.1)) * 255 | 0); D[q] = (aa << 24 | g(fb) << 16 | g(fg) << 8 | g(fr)) >>> 0; } }); });
  }
  /* ---------- 血條 ---------- */
  /* 兩端：hero 右端是矛尖；boss 是頭環兩端的獸頭；mini 是菱形的扣 */
  const beast = () => memo('beast', () => DGA.sprite(40, 34, part => { const { M } = FIG, g0 = M.gold; part(g => { for (const [a, l] of [[2.5, 9], [2.86, 11], [-2.9, 9]]) g.spike(-3, -13, a, l, 4, M.bronze, 0.3); g.tube(DGA.spline([[-12, -12, 4.6], [-6, -12.6, 5.4], [0, -13, 5.4], [6, -11.4, 3.8], [11, -10.4, 2.8]], 5), g0, { gain: 0.8 }); }); part(g => { g.tube([[1, -8.6, 2.2], [7, -7, 1.9], [10.4, -7.4, 1.2]], g0, {}); g.spike(1, -17, -2.4, 9, 3.4, M.bone, 0.6); g.spike(4, -16.6, -2, 5, 2.6, g0, 0.4); }); part(g => { g.e(3.4, -14, 1.9, 1.6, '#1a0608'); g.d(3.2, -14.4, '#ff5a3a'); g.d(4.2, -14.4, '#ffb08a'); g.d(10.8, -11.4, '#2a1206'); g.l(4, -9.4, 11, -9, '#2a1206'); for (const x of [5.4, 7.6, 9.6]) g.d(x, -8.8, '#fff6dc'); for (const x of [-9, -5, -1]) g.l(x, -16.6, x + 0.6, -9, g0.h[1], 0.8); }, { flat: true, noLine: true }); }));
  const tip = k => memo('tip' + k, () => { const L = k ? 9 : 14, h = k ? 13 : 21, P = rp(BRZ); return cv(L + 2, h + 2, (D, W) => { for (let y = 0; y < h + 2; y++) for (let x = 0; x < W; x++) { const dy = Math.abs(y - (h + 1) / 2) / (h / 2), lim = L * (1 - Math.pow(dy, k ? 1 : 1.25)); if (x > lim + 0.8 || dy > 1.08) continue; D[y * W + x] = x > lim - 0.3 || dy > 0.98 ? INK : at(P, y < h / 2 ? 5.8 - x * 0.12 : 2.8 - x * 0.06); if (!k && x > 3 && x < 8 && Math.abs(y - (h + 1) / 2) < 2.2) D[y * W + x] = Math.abs(y - (h + 1) / 2) < 1.2 && x > 4 && x < 7 ? u32('#ffb08a') : u32('#c83a2a'); } }); });
  /* 橫框：上下兩道銅邊，中間是凹下去的槽；kn＝邊上刻不刻繩紋 */
  const rail = (w, h, kn) => memo('rail' + w + '_' + h + kn, () => { const P = rp(BRZ), e = kn ? 4 : 3; return cv(w, h + e * 2, (D, W, H) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y * W + x, j = Math.min(y, H - 1 - y), up = y < H / 2; if (j === 0 || j === e - 1) { D[q] = INK; continue; } if (j < e - 1) { let t = up ? (j === 1 ? 6.2 : 4) : j === 1 ? 2 : 3.6; if (kn) { const k = Math.sin((x + (up ? y : -y) * 1.6) * 0.9); t += k > 0.7 ? -2.2 : k < -0.4 ? 0.6 : 0; } if (x % 46 === 22) t = 6.6; else if (x % 46 === 21 || x % 46 === 23) t = 1; D[q] = at(P, t); continue; } const v = (y - e) / h; D[q] = u32(mix('#0c0810', '#2a1c26', v)); if (y === e) D[q] = u32('#050308'); } }); });
  const FLC = {}, rows = (col, h) => FLC[col + h] || (FLC[col + h] = Array.from({ length: h }, (_, i) => { const v = i / Math.max(1, h - 1); return v < 0.1 ? mix(col, '#ffffff', 0.62) : v < 0.26 ? mix(col, '#ffffff', 0.26) : v < 0.56 ? col : v < 0.8 ? mix(col, '#1a0410', 0.2) : mix(col, '#14030c', 0.42); }));
  /* 填充：一列一列上色，有一道慢慢掃過去的光；k 是比例、g 是還沒扣完的白條、nt 每一格代表幾成 */
  function fill(c, x, y, w, h, k, col, o) {
    const q = px(), d = G.dpr, S = v => R(v * d) / d, C2 = rows(col, h), W = R(w * clamp(k, 0, 1)), W2 = R(w * clamp(o.g || 0, 0, 1)), dir = o.rev ? -1 : 1, X = (a, b) => o.rev ? x + (w - a - b) * q : x + a * q; void dir;
    if (W2 > W) { c.fillStyle = '#fff0c4'; c.fillRect(S(X(W, W2 - W)), S(y), (W2 - W) * q, h * q); c.fillStyle = '#d8a45a'; c.fillRect(S(X(W, W2 - W)), S(y + (h - 2) * q), (W2 - W) * q, 2 * q); }
    if (W > 0) { for (let i = 0; i < h; i++) { c.fillStyle = C2[i]; c.fillRect(S(X(0, W)), S(y + i * q), W * q, q + 0.02); } const u = ((G.t * 46) % (w + 160)) - 20; c.fillStyle = 'rgba(255,255,255,0.2)'; for (let i = 1; i < h - 1; i++) { const a = u - i * 0.7; if (a > 0 && a + 7 < W) c.fillRect(S(X(R(a), 7)), S(y + i * q), 7 * q, q + 0.02); } if (k < 0.995) { c.fillStyle = mix(col, '#ffffff', 0.75); c.fillRect(S(X(W - 1, 1)), S(y), q, h * q); } }
    if (o.nt && o.nt * w > 7) { c.fillStyle = 'rgba(10,3,8,0.42)'; for (let i = 1; i * o.nt < 1; i++) c.fillRect(S(X(R(i * o.nt * w), 1)), S(y + q), q, (h - (i % 4 ? h * 0.45 : 1)) * q); }
  }
  /* (x, y, w, h) 是槽的位置（CSS 像素）；o.s：hero／boss／mini */
  function bar(c, x, y, w, h, k, col, o) {
    o = o || {}; const q = px(), d = G.dpr, W = R(w / q), H = Math.max(4, R(h / q)), S = v => R(v * d) / d, kn = o.s === 'boss', e = kn ? 4 : 3, r = rail(W, H, kn), sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; x = S(x); y = S(y);
    c.drawImage(r, x, y - e * q, W * q, r.height * q); fill(c, x, y, W, H, k, col, o); const my = y + H * q / 2;
    if (o.s === 'boss') { const b = beast(); put(c, b, x + W * q + 11 * q, my + 0.5 * q); c.save(); c.translate(x - 11 * q, 0); c.scale(-1, 1); put(c, b, 0, my + 0.5 * q); c.restore(); }
    else { const b = tip(o.s === 'hero' ? 0 : 1); c.drawImage(b, S(x + W * q - q), S(my - b.height * q / 2), b.width * q, b.height * q); if (o.s !== 'hero') { c.save(); c.translate(x + q, 0); c.scale(-1, 1); c.drawImage(b, 0, S(my - b.height * q / 2), b.width * q, b.height * q); c.restore(); } } c.imageSmoothingEnabled = sm;
  }
  /* ---------- 框 ---------- */
  const frame = (w, h, col, o) => memo('f' + w + '_' + h + col + (o && o.a || ''), () => { const P = rp(col), al = (o && o.a || 0.9) * 255 | 0; return cv(w, h, D => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y * w + x, a = Math.min(x, w - 1 - x), b = Math.min(y, h - 1 - y), e = Math.min(a, b), cn = a + b; if (cn < 3) continue; if (e === 0 || cn === 3) { D[q] = INK; continue; } if (e === 1 || cn === 4) { D[q] = at(P, y < 3 || x < 3 && y < h - 4 ? 6 : y > h - 4 ? 2.4 : 3.8); continue; } if (e === 2 || cn === 5) { D[q] = INK; continue; } const s = BAY[(y & 3) << 2 | x & 3], v = y / h; D[q] = (al << 24 | (24 - v * 8 + s * 3) << 16 | (13 - v * 4 + s * 2) << 8 | (17 - v * 5 + s * 3)) >>> 0; if (a + b === 9 && a > 3 && b > 3) D[q] = at(P, 2); }
      for (const [X, Y] of [[5, 5], [w - 6, 5], [5, h - 6], [w - 6, h - 6]]) if (h > 24 && w > 30) { for (const [i, j, t] of [[0, 0, 7], [-1, 0, 5], [1, 0, 4], [0, -1, 6], [0, 1, 3]]) D[(Y + j) * w + X + i] = at(P, t); } }); });
  function panel(c, x, y, w, h, col, o) { const q = px(), s = frame(Math.max(12, R(w / q)), Math.max(10, R(h / q)), col || BRZ, o); put(c, s, x + w / 2, y + h / 2); }
  /* 徽章：圓框裡放一個圖示 */
  function badge(c, x, y, r, type, col, o) { o = o || {}; const q = px(), n2 = r / q; put(c, ring(n2, o.w || Math.max(2, R(n2 * 0.16)), o.rim || col, o), x, y); if (type) { if (o.ia !== undefined) c.globalAlpha *= o.ia; put(c, icon(type, (o.is || 1.3) * n2, o.ic || col), x, y); if (o.ia !== undefined) c.globalAlpha /= o.ia; } }
  /* 進度環：倒數、冷卻、蓄力 */
  function arc(c, x, y, r, k, col, w) { const q = px(), d = G.dpr, S = v => R(v * d) / d, n2 = r / q, N = Math.ceil(n2 * T2 / 1.2), m = FL(N * clamp(k, 0, 1)); c.fillStyle = col; const z = (w || 2) * q; for (let i = 0; i < m; i++) { const a = -PI / 2 + i / N * T2; c.fillRect(S(x + Math.cos(a) * r - z / 2), S(y + Math.sin(a) * r - z / 2), z, z); } }
  /* 血條左端的心：低血量時會跳 */
  const HRT = ['..ooo...ooo..', '.oWLRo.oRRDo.', 'oWLRRRoRRRRDo', 'oLRRRRRRRRRDo', 'oRRRRRRRRRRDo', '.oRRRRRRRRDo.', '..oRRRRRRDo..', '...oRRRRDo...', '....oRRDo....', '.....oDo.....', '......o......'], HC = { o: '#1a0408', W: '#fff0e0', L: '#ff9a86', R: '#e23c3a', D: '#96182a' };
  const heart = () => memo('heart', () => cv(13, 11, D => HRT.forEach((r, y) => { for (let x = 0; x < 13; x++) if (HC[r[x]]) D[y * 13 + x] = u32(HC[r[x]]); })));
  /* 敵人頭上的小血條：w 是 CSS 像素寬；a＝護甲（金色那條） */
  function foe(c, x, y, w, k, g, a, el) {
    const q = px(), d = G.dpr, S = v => R(v * d) / d, W = Math.max(14, R(w / q)), X = S(x - W * q / 2), one = (Y, k1, g1, A, B, C3) => { c.fillStyle = '#0b0710'; c.fillRect(X - q, Y - q, (W + 2) * q, 6 * q); c.fillRect(X - 2 * q, Y, (W + 4) * q, 4 * q); c.fillStyle = '#2a1a22'; c.fillRect(X, Y, W * q, 4 * q); const n1 = R(W * clamp(k1, 0, 1)), n2 = R(W * clamp(g1, 0, 1)); if (n2 > n1) { c.fillStyle = '#fff0c4'; c.fillRect(X, Y, n2 * q, 4 * q); } c.fillStyle = A; c.fillRect(X, Y, n1 * q, 4 * q); c.fillStyle = B; c.fillRect(X, Y, n1 * q, q); c.fillStyle = C3; c.fillRect(X, Y + 3 * q, n1 * q, q); };
    y = S(y); one(y, k, g, '#e0423a', '#ff9a86', '#9a1c2c'); if (el) { c.fillStyle = '#ffd76a'; for (const s of [X - 2 * q, X + (W + 1) * q]) c.fillRect(s, y + q, q, 2 * q); } if (a > 0) one(y - 7 * q, a, 0, '#e8b03a', '#fff0a8', '#94601a');
  }
  /* 進遊戲前先把常用的畫好 */
  function warm() { const L = PX.later; L(() => beast()); L(() => tip(0)); }
  return { on, px, put, icon, ring, bar, panel, badge, arc, heart, foe, warm, BRZ, beast };
})();
