'use strict';
/* ===== HADIS 彼世歸途 — 轉階段大招的畫面 =====
   phasemv.js 管規則（哪裡安全、什麼時候打），這裡管樣子。每一招都有自己的地面材質、道具、光影與收尾：
   - 材質用可以無縫接起來的雜訊算出來，再套固定色盤與抖色，放大看仍是一格一格的像素
   - 大招開始時，場地從首領腳下往外一圈一圈變樣；結束時再收回去
   - 開場大字換成帶有首領立繪的橫幅
   PMA.dress[id](S, D) 會替 S 裝上 ground（地面）、tall（跟角色前後遮擋）、over（最上層的光影）。 */
const PMA = (function () {
  const R = Math.round, K = PX.K, OUT = '#15101c', FL = Math.floor, P2 = (x, y, z) => [PX.ox + R(x * K), PX.oy + R((y - (z || 0)) * K)], px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), Math.max(1, R(w)), Math.max(1, R(h))); };
  const add = c => { c.globalCompositeOperation = 'lighter'; }, nor = c => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }, rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${clamp(a, 0, 1).toFixed(3)})`;
  const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - FL(v); }, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, { stack, FLAT, small } = PB.kit, CA = {}, NIL = mk(1, 1); let WM = false; const JB = {}, later = (k, f) => { if (!CA[k] && !JB[k]) { JB[k] = 1; f.k = k; PX.later(f); } return NIL; }, get = (k, f0) => { if (CA[k]) return CA[k]; const f = () => PB.kit.ultPick(k) || f0(); return WM ? later(k, () => { CA[k] = CA[k] || f(); }) : CA[k] = f(); };   // WM：預先算圖的時候只排進佇列，趁打首領的空檔一點一點算完，大招開始那一刻才不會卡
  const easeO = k => 1 - (1 - k) * (1 - k), sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, hexc = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);

  /* ================= 無縫雜訊與材質 ================= */
  const TB = new Uint8Array(512); { let s = 1234567; const p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) TB[i] = p[i & 255]; }
  const mod = (a, n) => ((a % n) + n) % n, lat = (i, j, p, s) => TB[(TB[(mod(i, p) + s * 37) & 255] + mod(j, p)) & 255] / 255;
  const vn = (x, y, p, s) => { const i = FL(x), j = FL(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = lat(i, j, p, s), r = lat(i + 1, j, p, s), m = lat(i, j + 1, p, s), n = lat(i + 1, j + 1, p, s); return (q + (r - q) * a) * (1 - b) + (m + (n - m) * a) * b; };
  const fbm = (x, y, p, s, o) => { let a = 0.5, t = 0, n = 0; for (let k = 0; k < (o || 3); k++) { t += a * vn(x, y, p, s + k); n += a; x *= 2; y *= 2; p *= 2; a *= 0.5; } return t / n; };   // x、y 以格為單位，p 格之後重複
  const wor = (x, y, p, s) => { const i = FL(x), j = FL(y); let a = 9, b = 9, id = 0; for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const u = i + n, v = j + m, dx = u + lat(u, v, p, s) - x, dy = v + lat(u, v, p, s + 5) - y, d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; id = lat(u, v, p, s + 9); } else if (d < b) b = d; } return [a, b, id]; };   // 細胞狀：a 到最近的點、b 到第二近的點
  const ridge = (x, y, p, s, o) => 1 - Math.abs(fbm(x, y, p, s, o) * 2 - 1);   // 山脊狀的細線：裂縫、水紋、電光都用它
  /* fn(x, y) 回傳 0–1 的明暗（負的＝透明），對到色盤上；dt＝抖色的強度 */
  function tile(name, W, H, pal, fn, dt) {
    if (CA[name]) return CA[name]; const C = pal.map(hexc), n = C.length, z = dt === undefined ? 0.9 : dt; let I = null; const rows = (a, b) => { const D = (I = I || new ImageData(W, H)).data; for (let j = a; j < b; j++) for (let i = 0, k = j * W * 4; i < W; i++, k += 4) { const v = fn(i, j); if (v < 0) continue; const q = C[clamp(FL(v * n + BAY[(j & 3) * 4 + (i & 3)] * z), 0, n - 1)]; D[k] = q[0]; D[k + 1] = q[1]; D[k + 2] = q[2]; D[k + 3] = 255; } }, end = () => { const c = mk(W, H); c.getContext('2d').putImageData(I, 0, 0); return CA[name] = c; };
    if (WM) { if (!JB[name]) { JB[name] = 1; for (let a = 0; a < H; a += 8) PX.later(() => { if (!CA[name]) { rows(a, Math.min(H, a + 8)); if (a + 8 >= H) end(); } }); } return NIL; } rows(0, H); return end();
  }
  /* 很花時間的大圖：分成 n 小步，預先算的時候一步排一次 */
  const steps = (name, W, H, n, fn) => { if (CA[name]) return CA[name]; const run = c => { const x = c.getContext('2d'); return i => fn(x, i); }; if (WM) { if (!JB[name]) { JB[name] = 1; let c, g; for (let i = 0; i < n; i++) PX.later(() => { if (CA[name]) return; if (!c) g = run(c = mk(W, H)); g(i); if (i === n - 1) CA[name] = c; }); } return NIL; } const c = mk(W, H), g = run(c); for (let i = 0; i < n; i++) g(i); return CA[name] = c; };
  /* 一格一格決定顏色的小圖；回傳空的就是透明 */
  const art = (name, W, H, fn) => get(name, () => { const c = mk(W, H), x = c.getContext('2d'); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = fn(i, j); if (q) { x.fillStyle = q; x.fillRect(i, j, 1, 1); } } return c; });
  const shade = (pal, v, i, j, z) => pal[clamp(FL(v * pal.length + BAY[(j & 3) * 4 + (i & 3)] * (z === undefined ? 0.9 : z)), 0, pal.length - 1)];
  const pat = (c, im) => im._p || (im._p = c.createPattern(im, 'repeat'));
  /* 用材質填一塊形狀；dx、dy 是材質的位移（通常跟著地面，再加上流動） */
  const fill = (c, im, dx, dy, path, al, rule) => { c.save(); if (al !== undefined) c.globalAlpha *= al; c.beginPath(); path(c); c.translate(R(dx), R(dy)); c.fillStyle = pat(c, im); c.fill(rule || 'nonzero'); c.restore(); };
  const LY = []; const layer = (c, i) => { const w = c.canvas.width, h = c.canvas.height; let l = LY[i]; if (!l || l.width !== w || l.height !== h) l = LY[i] = mk(w, h); const x = l.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w, h); x.imageSmoothingEnabled = false; return x; };
  const view = c => { const r = G.room, [ax, ay] = P2(0, 0), [bx, by] = P2(r.W, r.H), x0 = Math.max(0, ax), y0 = Math.max(0, ay), x1 = Math.min(c.canvas.width, bx), y1 = Math.min(c.canvas.height, by); return [x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0)]; };
  const inV = (c, X, Y, m) => X > -m && Y > -m && X < c.canvas.width + m && Y < c.canvas.height + m, wx = X => (X - PX.ox) / K, wy = Y => (Y - PX.oy) / K, rect = v => x => x.rect(v[0], v[1], v[2], v[3]);
  const glow = (c, X, Y, r, col, al) => { const g = c.globalCompositeOperation, b = c.globalAlpha; add(c); c.fillStyle = col; for (const [k, q] of [[1, 0.3], [0.66, 0.45], [0.34, 0.8]]) { c.globalAlpha = clamp(al * q, 0, 1) * b; c.beginPath(); c.arc(R(X), R(Y), Math.max(1, r * k), 0, TAU); c.fill(); } c.globalCompositeOperation = g; c.globalAlpha = b; };
  const put = (c, s, X, Y, up, fl) => { const H = Math.max(1, R(s.height * (up === undefined ? 1 : up))); if (fl) { c.save(); c.translate(R(X), 0); c.scale(-1, 1); c.drawImage(s, 0, 0, s.width, H, -(s.width >> 1), R(Y) - H + 4, s.width, H); c.restore(); } else c.drawImage(s, 0, 0, s.width, H, R(X) - (s.width >> 1), R(Y) - H + 4, s.width, H); };   // up：從地裡冒出來多少
  /* 四周壓暗、帶一點顏色 */
  const vig = (c, col, al, r) => { const w = c.canvas.width, h = c.canvas.height, q = c.createRadialGradient(w / 2, h * 0.48, h * (r || 0.22), w / 2, h * 0.48, h * 0.62); q.addColorStop(0, rgba(col, 0)); q.addColorStop(1, rgba(col, al)); c.fillStyle = q; c.fillRect(0, 0, w, h); };
  /* 像素折線：一段一段的方點，不會糊 */
  const pline = (c, x0, y0, x1, y1, w, col) => { const n = Math.max(1, R(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); c.fillStyle = col; for (let i = 0; i <= n; i++) c.fillRect(R(x0 + (x1 - x0) * i / n) - (w >> 1), R(y0 + (y1 - y0) * i / n) - (w >> 1), w, w); };

  /* ================= 變樣與還原：從首領腳下往外推開的一圈 ================= */
  const FR = { dullahan: ['#8dff9a', 'ember'], queen: ['#ffb0e0', 'petal'], crom: ['#ffd76a', 'rock'], dragon: ['#ffb03a', 'fire'], beowulf: ['#ffc27a', 'ember'], balor: ['#ff9a4a', 'glass'], cethlenn: ['#a8f4ec', 'drop'], ddraig: ['#ffffff', 'glass'], beithir: ['#fff3a0', 'ember'], ramhorn: ['#dff0c8', 'petal'], oilliph: ['#bff4ff', 'drop'], caoranach: ['#ff8a7a', 'drop'], meiche: ['#ff5a78', 'ember'],
    dullahan1: ['#8dff9a', 'petal'], queen1: ['#c8a0ff', 'petal'], crom1: ['#ffe08a', 'petal'], dragon1: ['#ff8a2a', 'fire'], beowulf1: ['#8ff0f0', 'drop'], balor1: ['#ff6a3a', 'ember'], cethlenn1: ['#ffdf86', 'petal'], ddraig1: ['#ffd8ff', 'glass'], beithir1: ['#c8d8ff', 'ember'], ramhorn1: ['#ffe08a', 'petal'], oilliph1: ['#ff9ab0', 'drop'], caoranach0: ['#d8a878', 'rock'], caoranach1: ['#ff9a7a', 'drop'], meiche3: ['#9be86b', 'petal'], meiche2: ['#ff4a6a', 'ember'], meichex: ['#c8a0ff', 'petal'] };
  const FAR = 1500, rise = (S, x, y, w) => S.wr === undefined ? 0 : clamp((S.wr - Math.hypot(x - S.wx, y - S.wy)) / (w || 130), 0, 1);   // 那一圈推到了沒：道具照著順序從地裡冒出來，收尾時再沉回去
  function stage(c, S, t, a, fn) {                           // 前 0.9 秒往外推開；結束時往內收
    if (S.gt === undefined) { S.gt = G.t; S.wx = S.b.x; S.wy = S.b.y; } if (S.t1 && !S.w1) { S.w1 = 1; S.wx = S.b.x; S.wy = S.b.y; } const u = S.t1 ? 1 - sm((G.t - S.t1) / 0.75) : easeO(clamp((G.t - S.gt) / 0.95, 0, 1)); if (u <= 0) return; const [X, Y] = P2(S.wx, S.wy), r = u * FAR * K; S.wr = u * FAR; if (u >= 1) { S.wr = 9999; fn(1); return; }
    const pth = q => { for (let i = 0; i <= 40; i++) { const an = i / 40 * TAU, k = r * (1 + (hash(i % 40, 3) - 0.5) * 0.12) + Math.sin(an * 5 + t * 3) * 2; i ? q.lineTo(X + Math.cos(an) * k, Y + Math.sin(an) * k) : q.moveTo(X + k, Y); } q.closePath(); }; c.save(); c.beginPath(); pth(c); c.clip(); fn(u); c.restore();
    const [col, kind] = FR[S.id], v = view(c); c.save(); c.beginPath(); c.rect(...v); c.clip(); add(c); for (const [w, q] of [[9, 0.22], [4, 0.5], [1, 1]]) { c.strokeStyle = rgba(col, q * (S.t1 ? 0.7 : 1 - u * 0.5)); c.lineWidth = w; c.beginPath(); pth(c); c.stroke(); } nor(c); c.restore();
    if (G.dt > 0) for (let i = 0; i < 3; i++) { const an = rand(TAU), x = wx(X + Math.cos(an) * r), y = wy(Y + Math.sin(an) * r); if (x > 0 && y > 0 && x < G.room.W && y < G.room.H && Math.abs(x - G.P.x) < 300 && Math.abs(y - G.P.y) < 520) BFX.bit({ k: kind, x, y, z: 4, vx: Math.cos(an) * 90, vy: Math.sin(an) * 90, vz: rand(60, 200), g: kind === 'ember' || kind === 'fire' ? 0 : 420, dr: 1, s: 2, col, l: rand(0.4, 0.8), p: 1 }); }
  }
  /* 一顆會喘氣的光點，漂在場地上 */
  const wisps = (c, t, n, col, al, z) => { for (let i = 0; i < n; i++) { const x = mod(hash(i, 1) * 900 + Math.sin(t * 0.4 + i) * 60 + t * (8 + i % 5 * 4), 520) + G.P.x - 260, y = mod(hash(i, 2) * 900 + Math.cos(t * 0.5 + i * 2) * 50, 900) + G.P.y - 450, [X, Y] = P2(x, y, (z || 40) + Math.sin(t * 2 + i) * 8), b = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7); glow(c, X, Y, 4 + b * 2, col, al * b); px(c, X, Y, 1, 1, '#ffffff'); } };

  const D = {}, fns = { R, K, OUT, FL, P2, px, add, nor, rgba, hash, mk, stack, FLAT, small, get, easeO, sm, mod, vn, fbm, ridge, wor, tile, fill, layer, view, inV, wx, wy, rect, glow, put, vig, pline, wisps, art, shade, rise, steps };

  /* ================= 開場橫幅：首領立繪＋招式名＋躲法 ================= */
  const PIC = {}; const pic = id => { let i = PIC[id]; if (!i) { i = PIC[id] = new Image(); i.src = 'assets/portraits/' + (id === 'gwen' ? 'ddraig' : id) + '.webp'; } return i; };
  function banner(c, bn, vw, vh, u) {
    const t = bn.t, d = bn.dur, i = easeO(clamp(t / 0.22, 0, 1)), o = clamp((d - t) / 0.28, 0, 1), a = i * o, H = 92 * u, y = vh * 0.2, col = bn.color, sl = 26 * u, sh = (1 - i) * vw * 0.5 - (1 - o) * vw * 0.35; if (a <= 0) return; c.save(); c.globalAlpha = a;
    const band = (dy, h) => { c.beginPath(); c.moveTo(-10, y + dy + sl * 0.5); c.lineTo(vw + 10, y + dy - sl * 0.5); c.lineTo(vw + 10, y + dy + h - sl * 0.5); c.lineTo(-10, y + dy + h + sl * 0.5); c.closePath(); };
    const g = c.createLinearGradient(0, 0, vw, 0); g.addColorStop(0, rgba(col, 0.62)); g.addColorStop(0.36, 'rgba(14,8,18,0.93)'); g.addColorStop(0.86, 'rgba(10,6,14,0.86)'); g.addColorStop(1, rgba(col, 0.3)); band(0, H); c.fillStyle = g; c.fill(); c.save(); band(0, H); c.clip();
    for (let k = 0; k < 7; k++) { const x = ((k * 97 + t * 420) % 620) / 620 * (vw + 240) - 120; c.fillStyle = rgba(col, 0.09); c.beginPath(); c.moveTo(x, y - 30); c.lineTo(x + 34 * u, y - 30); c.lineTo(x - 26 * u, y + H + 30); c.lineTo(x - 60 * u, y + H + 30); c.fill(); }   // 斜斜劃過的光
    const im = pic((PMV.INFO[bn.pm] || [])[3] || bn.pm); if (im.complete && im.naturalWidth) { const w = im.naturalWidth / 2, h = im.naturalHeight / 2, sc = H * 1.95 / h, W = w * sc; c.globalAlpha = a * 0.35; c.drawImage(im, 0, h, w, h, sh * 0.5 - 22 * u - W * 0.16, y - H * 0.24, W * 1.12, h * sc * 1.12); c.globalAlpha = a; c.drawImage(im, 0, h, w, h, -sh * 0.8 - 26 * u + Math.sin(t * 40) * Math.max(0, 0.3 - t) * 16, y - H * 0.16, W, h * sc); } c.restore();
    for (const [dy, s] of [[0, -1], [H, 1]]) { c.strokeStyle = rgba(col, 0.95); c.lineWidth = 2 * u; c.beginPath(); c.moveTo(-10, y + dy + sl * 0.5); c.lineTo(vw + 10, y + dy - sl * 0.5); c.stroke(); c.lineWidth = 1.2 * u; for (const ph of [0, Math.PI]) { c.beginPath(); for (let x = -10; x <= vw + 10; x += 3) { const yy = y + dy + sl * 0.5 - (x + 10) / (vw + 20) * sl + s * 6 * u + Math.sin(x / (9 * u) + ph + t * 2) * 2.6 * u; x > -10 ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.strokeStyle = rgba(col, 0.55); c.stroke(); } }   // 上下兩道繩結邊
    const tx = vw * 0.985 + sh, W = vw * 0.6, F = 900, fs = Math.min(38 * u, W / Math.max(3.2, bn.title.length) * 0.98), ty = y + H * 0.42 - sl * 0.18, pop = 1 + Math.max(0, 0.18 - t) * 2.2; c.globalAlpha = a; c.save(); c.translate(tx, ty); c.rotate(-sl / vw); c.scale(pop, pop); text(c, bn.title, 0, 0, fs, col, 'right', F); c.restore();
    if (bn.sub) { const k = clamp((t - 0.16) / 0.2, 0, 1); c.globalAlpha = a * k; c.save(); c.translate(tx + (1 - k) * 30 * u, y + H * 0.77 - sl * 0.18); c.rotate(-sl / vw); let s2 = 14.5 * u; c.font = `700 ${s2}px ${FONT}`; const w = c.measureText(bn.sub).width; if (w > vw * 0.68) s2 *= vw * 0.68 / w; text(c, bn.sub, 0, 0, s2, '#fff6e4', 'right', 700); c.restore(); } c.restore();
  }
  /* 首領一登場就開始準備牠那一招要用的圖 */
  const NOP = () => 0;
  const warmAll = (kind, b) => { for (const id of PMV.order(kind)) { if (id === kind) warm(id, b); else if (D[id]) { const S = { b, id, room: G.room, t0: G.t }; D[id](S, { b, o: b.tw || b, P: G.P, cx: G.room.W / 2, cy: G.room.H / 2 }); WM = true; try { if (S.pre) S.pre(); } finally { WM = false; } } } };   // 照階段的先後排隊，先用到的先算
  function warm(id, b) {
    pic(id); const W = G.room.W, H = G.room.H, cx = W / 2, cy = H / 2, S = { b, id, room: G.room, t0: G.t, grow: 1, melt: 1, goal: NOP }, P = G.P, CS = (W - 24) / 6, RG = [165, 300, 432], X = { dullahan: { cells: [], CS, H2: CS / 2, LEAD: 1.2 }, queen: { b, tr: [], free: NOP, LIFE: 1.9 }, crom: { ps: [], cx, cy, RR: W * 0.465, L: W * 0.465 + 30, LEAD: 1.06 }, dragon: { sl: [], up: NOP, RS: 88 }, beowulf: { bm: [], W, b }, balor: { st: [], HW: 46, best: () => [0, null], b, P }, cethlenn: { Q: [[-1, -1], [1, -1], [-1, 1], [1, 1]], seq: [0, 1, 2, 3], shown: NOP, ins: NOP, cx, cy }, ddraig: { b, P, cx }, beithir: { pts: [], seg: [], P }, ramhorn: { out: true, RG, gap: [0, 0, 0], GP: 74, hedge: [], cx, cy, P }, oilliph: { cuts: [], path: NOP, P }, caoranach: { list: () => [], RB: 238, b, P }, meiche: { lanes: () => [], run: () => [], b, P, cocoon: NOP, coilSpr: NOP, SNK: PXD.SNK, HRT: '#ff4a6a' } }[id === 'gwen' ? 'ddraig' : id]; if (!X || !D[id === 'gwen' ? 'ddraig' : id]) return;
    const run = () => { if (G.room !== S.room) return; D[id === 'gwen' ? 'ddraig' : id](S, X); WM = true; try { if (S.pre) S.pre(); } finally { WM = false; } }; if (id !== 'ramhorn') { run(); return; }
    for (const k of ['rahorn', 'rapost', 'rapot']) PX.later(() => { CA[k] = CA[k] || PB.kit.ultPick(k); }); for (let f = 0; f < 6; f++) PX.later(() => { PB.kit.potSpill(f); }); PX.later(run);   // 大釜這幾張比較花時間，一張一張來
  }
  return { dress: D, stage, banner, pic, FR, fns, warm: warmAll };
})();
