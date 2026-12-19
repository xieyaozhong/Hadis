'use strict';
/* ===== HADIS 冥途 — 繪圖（全程序化，無外部圖片） ===== */
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const WALL_H = 150;
const FONT = '"Noto Serif TC","Songti TC","PingFang TC","Microsoft JhengHei",serif';

if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
function setScreen() { ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); }
function setGround(lift = 0) {
  const k = G.dpr * G.Z;
  ctx.setTransform(k * ISO_A, k * ISO_B, -k * ISO_A, k * ISO_B, G.dpr * (G.vw / 2 + G.shakeX - G.cam.x * G.Z), G.dpr * (G.vh / 2 + G.shakeY - (G.cam.y + lift) * G.Z));
}
function setLocal(x, y, z = 0, s = 1) { const k = G.dpr * G.Z * s; ctx.setTransform(k, 0, 0, k, G.dpr * sX(x, y), G.dpr * sY(x, y, z)); }
function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function poly(c, pts, stroke) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); stroke ? c.stroke() : c.fill(); }
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
function glow(c, x, y, r, color, a = 0.5) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

/* ===== 圖示 ===== */
function drawIcon(c, type, x, y, s, col) {
  c.save(); c.translate(x, y); c.scale(s / 24, s / 24); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 2.4; c.lineCap = 'round'; c.lineJoin = 'round';
  const dk = 'rgba(0,0,0,0.5)';
  switch (type) {
    case 'zeus': poly(c, [[2, -12], [-7, 2], [-1, 2], [-3, 12], [7, -3], [1, -3]]); break;
    case 'poseidon': c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -8); c.moveTo(-7, -8); c.lineTo(-7, -3); c.quadraticCurveTo(-7, 3, 0, 3); c.quadraticCurveTo(7, 3, 7, -3); c.lineTo(7, -8); c.stroke();
      for (const px of [-7, 0, 7]) poly(c, [[px, -13], [px - 2.6, -8], [px + 2.6, -8]]); break;
    case 'ares': case 'attack': if (type === 'attack') c.rotate(0.7); poly(c, [[0, -12], [3.5, -8], [3.5, 3], [-3.5, 3], [-3.5, -8]]); c.fillRect(-7, 3, 14, 2.6); c.fillRect(-1.5, 5, 3, 7); break;
    case 'artemis': c.beginPath(); c.arc(-3, 0, 11, -1.15, 1.15); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.moveTo(1.5, -10); c.lineTo(1.5, 10); c.stroke(); c.lineWidth = 2.2; c.beginPath(); c.moveTo(-10, 0); c.lineTo(9, 0); c.stroke(); poly(c, [[12, 0], [7, -3], [7, 3]]); break;
    case 'athena': c.beginPath(); c.moveTo(0, -11); c.lineTo(9, -8); c.lineTo(9, 0); c.quadraticCurveTo(8, 8, 0, 12); c.quadraticCurveTo(-8, 8, -9, 0); c.lineTo(-9, -8); c.closePath(); c.stroke(); circ(c, 0, -1, 3); break;
    case 'demeter': for (let i = 0; i < 3; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, -11); c.lineTo(0, 11); c.moveTo(-3, -8); c.lineTo(0, -5); c.lineTo(3, -8); c.moveTo(-3, 8); c.lineTo(0, 5); c.lineTo(3, 8); c.stroke(); } break;
    case 'hermes': c.beginPath(); c.moveTo(-10, 7); c.quadraticCurveTo(-9, -10, 11, -10); c.quadraticCurveTo(6, -6, 8, -3); c.quadraticCurveTo(3, -2, 5, 2); c.quadraticCurveTo(0, 2, 1, 6); c.quadraticCurveTo(-4, 5, -10, 7); c.fill(); break;
    case 'pom': circ(c, 0, 2, 9); poly(c, [[-4, -6], [-5, -12], [-1.5, -9], [0, -12], [1.5, -9], [5, -12], [4, -6]]); c.fillStyle = 'rgba(255,255,255,0.35)'; circ(c, -3, -1, 2.4); break;
    case 'hammer': c.rotate(-0.6); c.fillRect(-9, -11, 18, 9); c.fillRect(-1.7, -2, 3.4, 14); break;
    case 'gold': circ(c, 0, 0, 10); c.strokeStyle = dk; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 6.6, 0, TAU); c.stroke(); c.fillStyle = dk; c.fillRect(-1.1, -4, 2.2, 8); break;
    case 'dark': case 'cast': poly(c, [[0, -12], [8, -2], [0, 12], [-8, -2]]); c.strokeStyle = dk; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8, -2); c.lineTo(0, 1); c.lineTo(8, -2); c.moveTo(0, 1); c.lineTo(0, 12); c.stroke(); break;
    case 'heart': c.beginPath(); c.moveTo(0, 10); c.bezierCurveTo(-15, 0, -9, -12, 0, -5); c.bezierCurveTo(9, -12, 15, 0, 0, 10); c.fill(); break;
    case 'key': c.beginPath(); c.arc(0, -6, 5, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(0, -1); c.lineTo(0, 11); c.moveTo(0, 6); c.lineTo(5, 6); c.moveTo(0, 11); c.lineTo(5, 11); c.stroke(); break;
    case 'skull': circ(c, 0, -2, 9); c.fillRect(-5, 4, 10, 7); c.fillStyle = dk; circ(c, -3.6, -2, 2.6); circ(c, 3.6, -2, 2.6); c.fillRect(-0.6, 6, 1.2, 5); c.fillRect(-3.4, 6, 1.2, 5); c.fillRect(2.2, 6, 1.2, 5); break;
    case 'shop': c.beginPath(); c.moveTo(-5, -6); c.quadraticCurveTo(-13, 6, -7, 10); c.lineTo(7, 10); c.quadraticCurveTo(13, 6, 5, -6); c.closePath(); c.fill(); c.fillRect(-5, -10, 10, 3); c.fillStyle = dk; circ(c, 0, 3, 3); break;
    case 'heal': c.beginPath(); c.moveTo(0, -12); c.bezierCurveTo(11, 0, 9, 11, 0, 11); c.bezierCurveTo(-9, 11, -11, 0, 0, -12); c.fill(); c.fillStyle = 'rgba(255,255,255,0.4)'; circ(c, -3, 4, 2.2); break;
    case 'boonq': case 'special': { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 5 : 12; p.push([Math.cos(a) * r, Math.sin(a) * r]); } poly(c, p); break; }
    case 'door': c.beginPath(); c.moveTo(-7, 11); c.lineTo(-7, -3); c.arc(0, -3, 7, Math.PI, 0); c.lineTo(7, 11); c.stroke(); break;
    case 'dash': c.lineWidth = 3; c.beginPath(); c.moveTo(-9, -8); c.lineTo(-1, 0); c.lineTo(-9, 8); c.moveTo(1, -8); c.lineTo(9, 0); c.lineTo(1, 8); c.stroke(); break;
    case 'hand': c.lineWidth = 3; c.beginPath(); c.moveTo(0, 10); c.lineTo(0, -8); c.moveTo(-7, -1); c.lineTo(0, -9); c.lineTo(7, -1); c.stroke(); break;
    case 'pause': c.fillRect(-6, -8, 4, 16); c.fillRect(2, -8, 4, 16); break;
    case 'mirror': c.beginPath(); c.ellipse(0, -2, 7, 9, 0, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(0, 7); c.lineTo(0, 12); c.moveTo(-4, 12); c.lineTo(4, 12); c.stroke(); break;
  }
  c.restore();
}
const _iconCache = {};
function iconURL(type, col, size = 72) {
  const k = type + col + size; if (_iconCache[k]) return _iconCache[k];
  const c = document.createElement('canvas'); c.width = c.height = size; drawIcon(c.getContext('2d'), type, size / 2, size / 2, size * 0.78, col);
  return _iconCache[k] = c.toDataURL();
}

/* ===== 房間預繪 ===== */
function buildRoomCanvas(room) {
  const RS = G.RS, W = room.W, H = room.H, pal = BIOMES[room.biome].pal, mar = 40, ledge = 80;
  const minX = -H * ISO_A, maxX = W * ISO_A, maxY = (W + H) * ISO_B;
  const c = document.createElement('canvas'); c.width = Math.ceil((maxX - minX + mar * 2) * RS); c.height = Math.ceil((maxY + WALL_H + mar * 2 + ledge) * RS);
  const x = c.getContext('2d'), ox = -minX + mar, oy = WALL_H + mar;
  room.cv = c; room.cvOx = ox; room.cvOy = oy; room.cvRS = RS;
  const scr = () => x.setTransform(RS, 0, 0, RS, ox * RS, oy * RS), gnd = () => x.setTransform(RS * ISO_A, RS * ISO_B, -RS * ISO_A, RS * ISO_B, ox * RS, oy * RS);
  const A = [isoX(0, H), isoY(0, H)], B = [isoX(W, H), isoY(W, H)], C = [isoX(W, 0), isoY(W, 0)], O = [0, 0];
  // 前緣厚度（向虛空漸層）
  scr();
  for (let i = 0; i < 8; i++) { const y0 = i * ledge / 8, y1 = y0 + ledge / 8 + 1; x.globalAlpha = (1 - i / 8) * 0.95; x.fillStyle = i === 0 ? pal.wall0 : pal.wall1; poly(x, [[A[0], A[1] + y0], [B[0], B[1] + y0], [C[0], C[1] + y0], [C[0], C[1] + y1], [B[0], B[1] + y1], [A[0], A[1] + y1]]); }
  x.globalAlpha = 1;
  // 地板
  gnd(); x.fillStyle = pal.grout; x.fillRect(0, 0, W, H);
  const T = 90;
  for (let i = 0; i < W / T; i++) for (let j = 0; j < H / T; j++) {
    x.globalAlpha = 0.72 + Math.random() * 0.28; x.fillStyle = Math.random() < 0.5 ? pal.tileA : pal.tileB; x.fillRect(i * T + 2, j * T + 2, T - 4, T - 4);
    if (Math.random() < 0.14) { x.globalAlpha = 0.22; x.fillStyle = '#000'; x.fillRect(i * T + 2, j * T + 2, T - 4, T - 4); }
    if (Math.random() < 0.12) { x.globalAlpha = 0.55; x.strokeStyle = pal.grout; x.lineWidth = 2; x.beginPath(); let px = i * T + rand(10, 80), py = j * T + rand(5, 20); x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += rand(-18, 18); py += rand(10, 20); x.lineTo(px, py); } x.stroke(); }
    if (Math.random() < 0.05) { x.globalAlpha = 0.18; x.fillStyle = pal.trim; x.fillRect(i * T + 30, j * T + 30, T - 60, T - 60); }
  }
  // 中央紋章
  x.globalAlpha = 0.28; x.strokeStyle = pal.trim; const er = Math.min(W, H) * 0.2;
  x.lineWidth = 6; x.beginPath(); x.arc(W / 2, H / 2, er, 0, TAU); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(W / 2, H / 2, er * 1.16, 0, TAU); x.stroke();
  x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + 3) / 8 * TAU; x.moveTo(W / 2 + Math.cos(a) * er, H / 2 + Math.sin(a) * er); x.lineTo(W / 2 + Math.cos(b) * er, H / 2 + Math.sin(b) * er); } x.stroke();
  x.globalAlpha = 0.4; x.lineWidth = 4; x.strokeRect(10, 10, W - 20, H - 20);
  x.globalAlpha = 1;
  let g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.78); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.6)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // 熔岩池底座
  for (const l of room.lava) { x.fillStyle = '#1a0805'; x.beginPath(); x.arc(l.x, l.y, l.r + 8, 0, TAU); x.fill(); }
  // 後牆
  scr();
  const wall = (p0, p1, col, dark) => {
    x.fillStyle = col; poly(x, [p0, p1, [p1[0], p1[1] - WALL_H], [p0[0], p0[1] - WALL_H]]);
    const rows = 6, rh = WALL_H / rows, len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.max(2, Math.round(len / 64));
    for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) {
      if (Math.random() < 0.3) { const t0 = (i + (k % 2 ? 0.5 : 0)) / n, t1 = Math.min(1, t0 + 1 / n); if (t0 >= 1) continue; x.globalAlpha = rand(0.06, 0.2); x.fillStyle = Math.random() < 0.5 ? '#000' : '#fff';
        poly(x, [[lerp(p0[0], p1[0], t0), lerp(p0[1], p1[1], t0) - k * rh], [lerp(p0[0], p1[0], t1), lerp(p0[1], p1[1], t1) - k * rh], [lerp(p0[0], p1[0], t1), lerp(p0[1], p1[1], t1) - (k + 1) * rh], [lerp(p0[0], p1[0], t0), lerp(p0[1], p1[1], t0) - (k + 1) * rh]]); }
    }
    x.globalAlpha = 1; x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 1.5; x.beginPath();
    for (let k = 1; k < rows; k++) { x.moveTo(p0[0], p0[1] - k * rh); x.lineTo(p1[0], p1[1] - k * rh); }
    for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { const t = (i + (k % 2 ? 0.5 : 0)) / n; if (t >= 1 || t <= 0) continue; const bx = lerp(p0[0], p1[0], t), by = lerp(p0[1], p1[1], t); x.moveTo(bx, by - k * rh); x.lineTo(bx, by - (k + 1) * rh); }
    x.stroke();
    // 底部陰影與頂飾
    x.globalAlpha = dark; x.fillStyle = '#000'; poly(x, [p0, p1, [p1[0], p1[1] - WALL_H], [p0[0], p0[1] - WALL_H]]);
    x.globalAlpha = 0.35; poly(x, [p0, p1, [p1[0], p1[1] - 36], [p0[0], p0[1] - 36]]);
    x.globalAlpha = 0.85; x.fillStyle = pal.trim; poly(x, [[p0[0], p0[1] - WALL_H], [p1[0], p1[1] - WALL_H], [p1[0], p1[1] - WALL_H + 7], [p0[0], p0[1] - WALL_H + 7]]);
    x.globalAlpha = 0.5; x.fillStyle = '#000'; poly(x, [[p0[0], p0[1] - WALL_H + 7], [p1[0], p1[1] - WALL_H + 7], [p1[0], p1[1] - WALL_H + 13], [p0[0], p0[1] - WALL_H + 13]]);
    x.globalAlpha = 1;
  };
  wall(A, O, pal.wall0, 0.3); wall(O, C, pal.wall0, 0.05);
  // 轉角柱
  for (const p of [O, A, C]) { x.fillStyle = pal.wall1; x.fillRect(p[0] - 13, p[1] - WALL_H - 16, 26, WALL_H + 22); x.fillStyle = pal.trim; x.globalAlpha = 0.8; x.fillRect(p[0] - 16, p[1] - WALL_H - 20, 32, 9); x.globalAlpha = 1; x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(p[0] - 13, p[1] - WALL_H - 11, 7, WALL_H + 17); }
}

/* ===== 背景 ===== */
const MOTES = []; for (let i = 0; i < 46; i++) MOTES.push({ x: Math.random(), y: Math.random(), s: rand(0.6, 2.4), v: rand(0.01, 0.045), p: rand(TAU) });
function drawBackground() {
  const b = G.state === 'play' && G.room ? G.room.biome : -1, pal = b >= 0 ? BIOMES[b].pal : { void0: '#07040c', void1: '#2a1030', ember: '#ff9a5a' };
  setScreen(); ctx.fillStyle = pal.void0; ctx.fillRect(0, 0, G.vw, G.vh);
  const g = ctx.createRadialGradient(G.vw / 2, G.vh * 1.05, 0, G.vw / 2, G.vh * 1.05, Math.max(G.vw, G.vh) * 0.95); g.addColorStop(0, pal.void1); g.addColorStop(1, rgba(pal.void0, 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, G.vw, G.vh);
  ctx.fillStyle = pal.ember;
  for (const m of MOTES) {
    const px = ((m.x + Math.sin(G.t * 0.3 + m.p) * 0.02 - G.cam.x * 0.00012 * m.s) % 1 + 1) % 1, py = ((m.y - G.t * m.v - G.cam.y * 0.00012 * m.s) % 1 + 1) % 1;
    ctx.globalAlpha = (0.25 + 0.25 * Math.sin(G.t * 2 + m.p)) * (0.4 + py * 0.6); circ(ctx, px * G.vw, py * G.vh, m.s);
  }
  ctx.globalAlpha = 1;
}

/* ===== 角色造型（局部座標：腳底為原點，y 向上為負） ===== */
function drawWeapon(c, P, hx, hy) {
  const W = P.weapon, sg = P.slots.attack, col = sg ? GODS[sg.def.god].color : WEAPONS[W].color, sa = scrAng(P.aim);
  const sw = P.swingT > 0 ? P.swingDir * lerp(1.5, -1.5, 1 - P.swingT) : 0.35 * P.face;
  c.save(); c.translate(hx, hy);
  if (W === 'sword') {
    c.rotate(sa + sw); c.fillStyle = '#3a2a22'; c.fillRect(-2, -2.5, 9, 5); c.fillStyle = '#e8b84a'; c.fillRect(6, -6, 3.5, 12);
    c.fillStyle = '#dfe6ee'; poly(c, [[9, -3.4], [44, -2.2], [50, 0], [44, 2.2], [9, 3.4]]); c.fillStyle = col; c.globalAlpha = 0.75; poly(c, [[10, -1], [46, 0], [10, 1]]); c.globalAlpha = 1;
  } else if (W === 'spear') {
    c.rotate(sa + sw * 0.25); const th = P.swingT > 0 ? Math.sin(P.swingT * Math.PI) * 22 : 0; c.translate(th, 0);
    c.strokeStyle = '#5a3d2a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-26, 0); c.lineTo(42, 0); c.stroke(); c.fillStyle = '#dfe6ee'; poly(c, [[40, -4.5], [60, 0], [40, 4.5]]); c.fillStyle = col; poly(c, [[36, -2.5], [42, 0], [36, 2.5]]);
  } else if (W === 'bow') {
    c.rotate(sa); const pull = P.swingT > 0 ? 0 : 6; c.strokeStyle = '#7a5a36'; c.lineWidth = 3.5; c.beginPath(); c.arc(2, 0, 20, -1.25, 1.25); c.stroke();
    c.strokeStyle = col; c.lineWidth = 1.1; c.beginPath(); c.moveTo(2 + Math.cos(1.25) * 20, -Math.sin(1.25) * 20); c.lineTo(2 - pull, 0); c.lineTo(2 + Math.cos(1.25) * 20, Math.sin(1.25) * 20); c.stroke();
  } else {
    c.rotate(sa); const ext = P.swingT > 0 ? Math.sin(P.swingT * Math.PI) * 16 : 0;
    c.fillStyle = '#8a5a2a'; circ(c, 12 + (P.swingDir > 0 ? ext : 0), -6, 6.5); circ(c, 12 + (P.swingDir < 0 ? ext : 0), 6, 6.5); c.fillStyle = col; circ(c, 14 + (P.swingDir > 0 ? ext : 0), -6, 3.2); circ(c, 14 + (P.swingDir < 0 ? ext : 0), 6, 3.2);
  }
  c.restore();
}
function figPlayer(c, P, t) {
  const run = P.moving, w = Math.sin(P.animT * 15), bob = run ? Math.abs(w) * 3 : Math.sin(t * 2.4) * 1.2, f = P.face, dash = P.dashT > 0;
  const behind = Math.sin(scrAng(P.aim)) < -0.2;
  if (behind) drawWeapon(c, P, f * 7, -30 - bob);
  c.save(); c.translate(0, -bob); c.rotate(dash ? 0.3 * f : run ? 0.1 * f : 0); c.scale(f, 1);
  c.strokeStyle = '#231720'; c.lineWidth = 5.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-4, -15); c.lineTo(-5 + (run ? w * 7 : 0), bob); c.moveTo(4, -15); c.lineTo(5 - (run ? w * 7 : 0), bob); c.stroke();
  const fl = Math.sin(t * 6) * 3 + (run ? 7 : 0) + (dash ? 16 : 0);
  c.fillStyle = '#4a0f1a'; c.beginPath(); c.moveTo(-7, -42); c.quadraticCurveTo(-22 - fl, -32, -19 - fl * 1.4, -7 + Math.sin(t * 7) * 2); c.lineTo(-6, -13); c.closePath(); c.fill();
  const g = c.createLinearGradient(-10, 0, 10, 0); g.addColorStop(0, '#7a1f2b'); g.addColorStop(1, '#c23a48');
  c.fillStyle = g; poly(c, [[-9, -43], [9, -43], [11.5, -14], [-11.5, -14]]);
  c.fillStyle = '#2a1820'; poly(c, [[-3, -43], [3, -43], [1.5, -22], [-1.5, -22]]);
  c.fillStyle = '#e8b84a'; c.fillRect(-11.5, -21, 23, 3.6); ell(c, 7, -42, 6.5, 4.2);
  c.fillStyle = '#ecd9c4'; circ(c, 1, -52, 9);
  c.fillStyle = '#1b1422'; c.beginPath(); c.arc(1, -53.5, 9.6, Math.PI * 0.92, TAU + 0.15); c.quadraticCurveTo(2, -56, -8, -47); c.closePath(); c.fill();
  c.fillStyle = '#ff9a3c'; circ(c, 5.5, -51.5, 1.7);
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) { const fx = -5 + i * 5, fh = 7 + Math.sin(t * 11 + i * 2) * 2.5; c.fillStyle = i === 1 ? '#ffcf6a' : '#ff7a2a'; c.beginPath(); c.moveTo(fx - 2.6, -61); c.quadraticCurveTo(fx - 1, -61 - fh * 0.6, fx + Math.sin(t * 9 + i) * 1.5, -61 - fh); c.quadraticCurveTo(fx + 2, -61 - fh * 0.5, fx + 2.6, -61); c.fill(); }
  c.globalCompositeOperation = 'source-over';
  c.restore();
  if (!behind) drawWeapon(c, P, f * 7, -30 - bob);
}
function eyes(c, x, y, col, s = 1.8, gap = 7) { c.fillStyle = col; circ(c, x - gap / 2, y, s); circ(c, x + gap / 2, y, s); }
const FIG = {
  wretch(c, e, t, F) {
    const wu = e.anim === 'windup', st = e.anim === 'strike', sw = Math.sin(t * 5) * 2;
    c.fillStyle = F('#3f6f66'); c.beginPath(); c.moveTo(-13, -30); c.quadraticCurveTo(-15, -6, -6 + sw, 2); c.quadraticCurveTo(0, -6, 5 - sw, 3); c.quadraticCurveTo(15, -8, 13, -30); c.quadraticCurveTo(0, -42, -13, -30); c.fill();
    c.fillStyle = F('#2a4a45'); poly(c, [[-11, -28], [11, -28], [8, -14], [-8, -14]]);
    c.fillStyle = F('#c9d6cf'); circ(c, 0, -42, 9.5); c.fillStyle = F('#6a5a3a'); c.beginPath(); c.arc(0, -44, 10.5, Math.PI, TAU); c.fill(); c.fillRect(-1.5, -58, 3, 6);
    eyes(c, 2, -42, wu ? '#ff5a4a' : '#9fffe0');
    c.save(); c.translate(11, -28); c.rotate(wu ? -2.2 : st ? 0.9 : -0.5 + sw * 0.03); c.strokeStyle = F('#c9d6cf'); c.lineWidth = 3.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(15, 0); c.stroke(); c.fillStyle = F('#aab4bd'); poly(c, [[12, -8], [32, -5], [34, 2], [12, 4]]); c.restore();
  },
  skull(c, e, t, F) {
    const st = e.anim === 'strike', wu = e.anim === 'windup', b = -30 + Math.sin(t * 6) * 3; c.translate(0, b);
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const fx = -8 + i * 5.3, fh = (st ? 26 : 15) + Math.sin(t * 13 + i * 1.7) * 5; c.fillStyle = i % 2 ? '#ff8a2a' : '#ff4a1a'; c.beginPath(); c.moveTo(fx - 4, -6); c.quadraticCurveTo(fx, -8 - fh, fx + Math.sin(t * 8 + i) * 3, -10 - fh); c.quadraticCurveTo(fx + 3, -8, fx + 4, -6); c.fill(); }
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = F('#ece4cf'); circ(c, 0, -2, 11); c.fillRect(-6.5, 5, 13, 7); c.fillStyle = '#1a0d08'; circ(c, -4, -2, 3.3); circ(c, 4, -2, 3.3); poly(c, [[0, 2], [-1.6, 5.5], [1.6, 5.5]]);
    eyes(c, 0, -2, wu || st ? '#ffe066' : '#ff7a2a', 1.5, 8);
  },
  archer(c, e, t, F) {
    const wu = e.anim === 'windup';
    c.strokeStyle = F('#d8d2bd'); c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-4, -18); c.lineTo(-6, 0); c.moveTo(4, -18); c.lineTo(6, 0); c.moveTo(0, -18); c.lineTo(0, -38); c.stroke();
    c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(-7, -22 - i * 4.5); c.quadraticCurveTo(0, -25 - i * 4.5, 7, -22 - i * 4.5); } c.stroke();
    c.fillStyle = F('#5a4636'); poly(c, [[-9, -38], [9, -38], [6, -30], [-6, -30]]);
    c.fillStyle = F('#e6dfc9'); circ(c, 0, -46, 8.5); c.fillRect(-4.5, -41, 9, 5); c.fillStyle = '#1a140f'; circ(c, -3, -46, 2.4); circ(c, 3, -46, 2.4); eyes(c, 0, -46, wu ? '#ff5a4a' : '#ffd76a', 1.1, 6);
    c.save(); c.translate(0, -30); c.rotate(scrAng(e.facing)); c.strokeStyle = F('#8a6a3a'); c.lineWidth = 3; c.beginPath(); c.arc(8, 0, 17, -1.2, 1.2); c.stroke();
    c.strokeStyle = '#ddd'; c.lineWidth = 1; const pl = wu ? 2 : 14; c.beginPath(); c.moveTo(8 + Math.cos(1.2) * 17, -Math.sin(1.2) * 17); c.lineTo(pl, 0); c.lineTo(8 + Math.cos(1.2) * 17, Math.sin(1.2) * 17); c.stroke();
    if (wu) { c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(pl, 0); c.lineTo(30, 0); c.stroke(); } c.restore();
  },
  bomber(c, e, t, F) {
    const wu = e.anim === 'windup', s = 1 + (wu ? 0.12 : 0) + Math.sin(t * 4) * 0.03; c.scale(s, s);
    c.fillStyle = F('#6a3f24'); c.fillRect(-9, -8, 6, 9); c.fillRect(3, -8, 6, 9);
    const g = c.createRadialGradient(-4, -26, 2, 0, -22, 22); g.addColorStop(0, F('#b06a34')); g.addColorStop(1, F('#5a3018')); c.fillStyle = g; circ(c, 0, -23, 20);
    c.strokeStyle = wu ? '#ffe066' : '#ff8a2a'; c.lineWidth = 2; c.globalAlpha = 0.6 + Math.sin(t * 9) * 0.3; c.beginPath(); c.moveTo(-10, -30); c.lineTo(-3, -22); c.lineTo(-8, -14); c.moveTo(8, -32); c.lineTo(4, -24); c.lineTo(11, -17); c.stroke(); c.globalAlpha = 1;
    eyes(c, 0, -27, '#ffe066', 2.2, 12); c.fillStyle = '#1a0d08'; c.fillRect(-6, -19, 12, 3);
    c.strokeStyle = '#3a2a1a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -43); c.quadraticCurveTo(5, -50, 2, -54); c.stroke(); c.fillStyle = '#ffe066'; circ(c, 2, -55, 2.2 + Math.sin(t * 20));
  },
  brute(c, e, t, F) {
    const wu = e.anim === 'windup', st = e.anim === 'strike'; c.rotate(st ? 0.25 * Math.sign(Math.cos(scrAng(e.facing))) : 0);
    c.fillStyle = F('#2c3038'); c.fillRect(-13, -14, 10, 15); c.fillRect(3, -14, 10, 15);
    const g = c.createLinearGradient(-22, 0, 22, 0); g.addColorStop(0, F('#3c4250')); g.addColorStop(0.5, F('#6a7386')); g.addColorStop(1, F('#3c4250'));
    c.fillStyle = g; poly(c, [[-22, -52], [22, -52], [18, -12], [-18, -12]]); c.fillStyle = F('#8a94a8'); ell(c, -21, -50, 9, 7); ell(c, 21, -50, 9, 7);
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -52); c.lineTo(0, -12); c.moveTo(-19, -32); c.lineTo(19, -32); c.stroke();
    c.fillStyle = F('#4a5060'); poly(c, [[-10, -68], [10, -68], [12, -50], [-12, -50]]); c.fillStyle = F('#d8d2bd'); poly(c, [[-10, -66], [-18, -76], [-8, -70]]); poly(c, [[10, -66], [18, -76], [8, -70]]);
    c.fillStyle = '#0c0c10'; c.fillRect(-8, -62, 16, 4.5); eyes(c, 0, -60, wu || st ? '#ff3a2a' : '#ffb347', 1.8, 8);
  },
  witch(c, e, t, F) {
    const wu = e.anim === 'windup', b = -12 + Math.sin(t * 3) * 4; c.translate(0, b);
    c.fillStyle = F('#4a2a6e'); c.beginPath(); c.moveTo(0, -52); c.quadraticCurveTo(18, -30, 15, -4); c.quadraticCurveTo(8, 2 + Math.sin(t * 6) * 2, 4, -3); c.quadraticCurveTo(0, 5, -4, -3); c.quadraticCurveTo(-8, 2 - Math.sin(t * 6) * 2, -15, -4); c.quadraticCurveTo(-18, -30, 0, -52); c.fill();
    c.fillStyle = F('#2a1640'); poly(c, [[0, -64], [11, -40], [-11, -40]]); c.fillStyle = '#0d0716'; ell(c, 0, -41, 7.5, 6); eyes(c, 0, -41, '#e0a8ff', 1.6, 6);
    c.globalCompositeOperation = 'lighter'; glow(c, 0, -22, wu ? 22 : 12, '#c77dff', wu ? 0.95 : 0.7); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#f0d8ff'; circ(c, 0, -22, wu ? 5 : 3.5);
  },
  assassin(c, e, t, F) {
    const wu = e.anim === 'windup', st = e.anim === 'strike';
    c.strokeStyle = F('#1c1c2a'); c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-4, -16); c.lineTo(-7, 0); c.moveTo(4, -16); c.lineTo(7, 0); c.stroke();
    c.fillStyle = F('#262638'); poly(c, [[-8, -42], [8, -42], [9, -14], [-9, -14]]);
    c.fillStyle = F('#8a2a5a'); c.beginPath(); c.moveTo(-7, -42); c.quadraticCurveTo(-22, -40 + Math.sin(t * 7) * 4, -26, -30 + Math.sin(t * 5) * 4); c.lineTo(-7, -36); c.fill();
    c.fillStyle = F('#1c1c2a'); circ(c, 0, -49, 8.5); c.fillStyle = F('#c9c0d8'); c.fillRect(-6, -51, 12, 4); eyes(c, 1, -49, '#ff5ab0', 1.3, 6);
    c.fillStyle = F('#dfe6ee'); for (const s of [-1, 1]) { c.save(); c.translate(s * 11, -28); c.rotate(wu ? -1.6 * s : st ? 1.2 * s : 0.5 * s); poly(c, [[-1.6, 0], [0, -20], [1.6, 0]]); c.restore(); }
  },
  crystal(c, e, t, F) {
    const wu = e.anim === 'windup', b = -22 + Math.sin(t * 2.4) * 4, w = 13 * Math.abs(Math.cos(t * 1.3)) + 5; c.translate(0, b);
    c.globalCompositeOperation = 'lighter'; glow(c, 0, -22, wu ? 42 : 26, '#9fb4ff', wu ? 0.8 : 0.4); c.globalCompositeOperation = 'source-over';
    c.fillStyle = F('#6f84d8'); poly(c, [[0, -48], [w, -22], [0, 4], [-w, -22]]); c.fillStyle = F('#b9c7ff'); poly(c, [[0, -48], [w, -22], [0, -22]]); c.fillStyle = F('#4a5ab0'); poly(c, [[0, 4], [-w, -22], [0, -22]]);
    c.fillStyle = wu ? '#fff' : '#e6ecff'; circ(c, 0, -22, wu ? 5 : 3);
  },
  alastor(c, e, t, F) {
    const wu = e.anim === 'windup', st = e.anim === 'strike', roar = e.anim === 'roar', sw = Math.sin(t * 3) * 2;
    c.fillStyle = F('#2a0f12'); c.beginPath(); c.moveTo(-20, -70); c.quadraticCurveTo(-36 - sw, -30, -30, 0); c.lineTo(30, 0); c.quadraticCurveTo(36 + sw, -30, 20, -70); c.fill();
    const g = c.createLinearGradient(-20, 0, 20, 0); g.addColorStop(0, F('#6a4a3a')); g.addColorStop(0.5, F('#a37a5e')); g.addColorStop(1, F('#6a4a3a')); c.fillStyle = g; poly(c, [[-20, -74], [20, -74], [15, -26], [-15, -26]]);
    c.fillStyle = F('#3a1418'); poly(c, [[-16, -30], [16, -30], [20, -4], [-20, -4]]); c.fillStyle = F('#c9a24a'); c.fillRect(-16, -32, 32, 5);
    c.strokeStyle = F('#c9a24a'); c.lineWidth = 2.5; c.beginPath(); c.moveTo(-18, -72); c.lineTo(14, -34); c.stroke();
    c.fillStyle = F('#4a1418'); poly(c, [[-13, -98], [13, -98], [15, -72], [0, -66], [-15, -72]]); c.fillStyle = '#0c0506'; poly(c, [[-8, -88], [8, -88], [6, -76], [-6, -76]]); eyes(c, 0, -83, wu || st || roar ? '#ffe066' : '#ff4a3a', 2, 8);
    // 鞭
    const a = scrAng(e.facing); c.save(); c.translate(22 * Math.sign(Math.cos(a) || 1), -52); c.strokeStyle = wu ? '#ffe066' : F('#ff5a3a'); c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0);
    const L = st ? 110 : wu ? 50 : 66, wob = wu ? 26 : 12; for (let i = 1; i <= 8; i++) { const k = i / 8; c.lineTo(Math.cos(a) * L * k + Math.sin(t * 9 + k * 6) * wob * k * Math.sin(a), Math.sin(a) * L * k + Math.cos(t * 9 + k * 6) * wob * k + k * k * 26); } c.stroke(); c.restore();
  },
  erebus(c, e, t, F) {
    const wu = e.anim === 'windup', st = e.anim === 'strike', roar = e.anim === 'roar', ph = e.phase, sw = Math.sin(t * 2.4) * 3, ac = ph ? '#b48cff' : '#8a6aff';
    if (ph) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const fx = -30 + i * 10, fh = 44 + Math.sin(t * 9 + i * 1.9) * 16; c.fillStyle = rgba('#7a3aff', 0.35); c.beginPath(); c.moveTo(fx - 9, -20); c.quadraticCurveTo(fx, -30 - fh, fx + Math.sin(t * 6 + i) * 6, -50 - fh); c.quadraticCurveTo(fx + 7, -30, fx + 9, -20); c.fill(); } c.globalCompositeOperation = 'source-over'; }
    c.fillStyle = F('#0d0a1a'); c.beginPath(); c.moveTo(-18, -80); c.quadraticCurveTo(-44 - sw, -30, -36, 2); c.quadraticCurveTo(-18, -6, 0, 3); c.quadraticCurveTo(18, -6, 36, 2); c.quadraticCurveTo(44 + sw, -30, 18, -80); c.fill();
    const g = c.createLinearGradient(0, -80, 0, 0); g.addColorStop(0, F('#2a1f4a')); g.addColorStop(1, F('#140f26')); c.fillStyle = g; poly(c, [[-17, -82], [17, -82], [20, -8], [-20, -8]]);
    c.fillStyle = ac; c.globalAlpha = 0.8; for (let i = 0; i < 6; i++) circ(c, -12 + (i * 37 % 25), -70 + (i * 53 % 56), 1.1 + (i % 2) * 0.6); c.globalAlpha = 1;
    c.fillStyle = F('#c9a24a'); c.fillRect(-18, -40, 36, 4.5); ell(c, -18, -80, 9, 5.5); ell(c, 18, -80, 9, 5.5);
    c.fillStyle = F('#cfc4dc'); circ(c, 0, -94, 10.5); c.fillStyle = F('#1a1230'); c.beginPath(); c.arc(0, -95, 11.5, Math.PI * 0.85, TAU + 0.5); c.quadraticCurveTo(14, -74, 8, -72); c.lineTo(9, -90); c.quadraticCurveTo(0, -98, -9, -90); c.lineTo(-8, -72); c.quadraticCurveTo(-14, -74, -11, -92); c.fill();
    c.fillStyle = F('#e8c05a'); poly(c, [[-10, -103], [-12, -116], [-5, -108], [0, -119], [5, -108], [12, -116], [10, -103]]);
    eyes(c, 0, -94, wu || st || roar ? '#ffffff' : ac, 1.9, 8);
    const a = scrAng(e.facing); c.save(); c.translate(22 * Math.sign(Math.cos(a) || 1), -50); const sg = Math.sign(Math.cos(a) || 1); c.rotate(wu ? a - 0.5 * sg : st ? a : -Math.PI / 2 + 0.3 * sg);
    c.strokeStyle = F('#3a2f5a'); c.lineWidth = 4; c.beginPath(); c.moveTo(-34, 0); c.lineTo(54, 0); c.stroke(); c.fillStyle = wu ? '#fff' : ac; poly(c, [[52, -8], [80, -5], [62, 0], [80, 5], [52, 8]]); c.restore();
  }
};
function figPythonSeg(c, s, i, n, t, F) {
  const r = s.r; const g = c.createRadialGradient(-r * 0.3, -r * 1.3, 2, 0, -r, r * 1.2); g.addColorStop(0, F('#8a3a22')); g.addColorStop(1, F('#3a1208'));
  c.fillStyle = g; circ(c, 0, -r * 0.9, r);
  c.fillStyle = F('#e6dcc4'); c.beginPath(); c.ellipse(0, -r * 1.5, r * 0.62, r * 0.3, 0, 0, TAU); c.fill(); poly(c, [[-3, -r * 1.6], [0, -r * 2.2 - (i % 2) * 4], [3, -r * 1.6]]);
  c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba('#ff7a2a', 0.35 + 0.25 * Math.sin(t * 5 + i)); circ(c, 0, -r * 0.7, r * 0.42); c.globalCompositeOperation = 'source-over';
}
function figPythonHead(c, e, t, F) {
  const wu = e.anim === 'windup', st = e.anim === 'strike', roar = e.anim === 'roar', r = e.r, a = scrAng(e.head), lift = wu || roar ? 26 : 8;
  c.translate(0, -lift);
  const g = c.createRadialGradient(-8, -r * 1.4, 3, 0, -r, r * 1.4); g.addColorStop(0, F('#a8482a')); g.addColorStop(1, F('#42150a')); c.fillStyle = g; circ(c, 0, -r, r * 1.05);
  c.save(); c.translate(0, -r); c.rotate(a);
  c.fillStyle = F('#ece2c8'); poly(c, [[-10, -r * 0.8], [r * 1.25, -r * 0.42], [r * 1.5, 0], [r * 1.25, r * 0.42], [-10, r * 0.8]]);
  if (wu || st || roar) { c.fillStyle = '#2a0805'; poly(c, [[r * 0.3, -6], [r * 1.5, 0], [r * 0.3, 6]]); c.globalCompositeOperation = 'lighter'; glow(c, r * 0.9, 0, 26, '#ff8a2a', 0.9); c.globalCompositeOperation = 'source-over'; }
  c.fillStyle = F('#ece2c8'); poly(c, [[-6, -r * 0.7], [-26, -r * 1.25], [-14, -r * 0.4]]); poly(c, [[-6, r * 0.7], [-26, r * 1.25], [-14, r * 0.4]]);
  c.fillStyle = '#1a0805'; circ(c, r * 0.45, -r * 0.38, 5.5); circ(c, r * 0.45, r * 0.38, 5.5); c.fillStyle = wu || st ? '#ffe066' : '#ff5a1a'; circ(c, r * 0.5, -r * 0.38, 2.6); circ(c, r * 0.5, r * 0.38, 2.6);
  c.restore();
}

/* ===== 場景物件 ===== */
function drawPillar(p, pal) {
  setLocal(p.x, p.y); const c = ctx, rx = p.r * 1.1, ry = p.r * 0.56, h = 118 + (p.r > 34 ? 24 : 0);
  const g = c.createLinearGradient(-rx, 0, rx, 0); g.addColorStop(0, pal.wall1); g.addColorStop(0.35, pal.wall0); g.addColorStop(0.6, pal.wall0); g.addColorStop(1, pal.wall1);
  c.fillStyle = pal.wall1; ell(c, 0, 0, rx + 5, ry + 3);
  c.fillStyle = g; c.beginPath(); c.moveTo(-rx, 0); c.lineTo(-rx, -h); c.lineTo(rx, -h); c.lineTo(rx, 0); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2; c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * rx * 0.36, -h + 8); c.lineTo(i * rx * 0.36, ry * (1 - Math.abs(i) * 0.2)); } c.stroke();
  c.fillStyle = pal.trim; c.globalAlpha = 0.85; c.fillRect(-rx - 4, -h - 4, rx * 2 + 8, 9); c.globalAlpha = 1; c.fillStyle = pal.wall0; ell(c, 0, -h - 4, rx + 4, ry + 2);
  c.fillStyle = 'rgba(255,255,255,0.1)'; ell(c, 0, -h - 4, rx - 4, ry - 3);
}
function drawObj(o, t) {
  const c = ctx; setLocal(o.x, o.y);
  if (o.kind === 'merchant') {
    c.fillStyle = '#3a2a1c'; poly(c, [[-46, -6], [-30, -22], [34, -22], [50, -6], [34, 6], [-30, 6]]); c.fillStyle = '#5a4028'; poly(c, [[-30, -22], [34, -22], [28, -14], [-24, -14]]);
    c.fillStyle = '#14101c'; c.beginPath(); c.moveTo(0, -78); c.quadraticCurveTo(22, -50, 18, -14); c.lineTo(-18, -14); c.quadraticCurveTo(-22, -50, 0, -78); c.fill();
    c.fillStyle = '#07050c'; ell(c, 0, -60, 9, 10); eyes(c, 0, -60, '#ffd76a', 1.8, 7);
    c.strokeStyle = '#6a5030'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(22, -8); c.lineTo(30, -92); c.stroke();
    c.globalCompositeOperation = 'lighter'; glow(c, 30, -96, 34 + Math.sin(t * 5) * 3, '#ffd76a', 0.8); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#fff3c0'; circ(c, 30, -96, 5);
  } else {
    const rx = o.r * 1.1, ry = o.r * 0.56;
    c.fillStyle = '#4a5260'; c.beginPath(); c.moveTo(-rx, -16); c.lineTo(-rx, 0); c.ellipse(0, 0, rx, ry, 0, Math.PI, 0, true); c.lineTo(rx, -16); c.fill();
    c.fillStyle = '#6a7486'; ell(c, 0, -16, rx, ry); c.fillStyle = o.used ? '#1a2230' : '#3ad0c0'; ell(c, 0, -16, rx - 7, ry - 4);
    if (!o.used) { c.globalCompositeOperation = 'lighter'; glow(c, 0, -22, 60, '#3affd8', 0.35 + Math.sin(t * 3) * 0.1); for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4) % 1; c.fillStyle = rgba('#aaffee', 1 - k); circ(c, Math.sin(i * 2.4) * 18, -18 - k * 46, 2.2); } c.globalCompositeOperation = 'source-over'; }
    c.fillStyle = '#6a7486'; c.fillRect(-5, -52, 10, 36); ell(c, 0, -52, 11, 6);
  }
}
function doorPts(d) {
  const hw = 50, a = d.wall === 'y' ? [d.p - hw, 0] : [0, d.p + hw], b = d.wall === 'y' ? [d.p + hw, 0] : [0, d.p - hw];
  return { ax: sX(a[0], a[1]), ay: sY(a[0], a[1]), bx: sX(b[0], b[1]), by: sY(b[0], b[1]) };
}
function drawDoor(d, pal, t) {
  const c = ctx, p = doorPts(d), h = 120 * G.Z, col = d.reward ? rewardColor(d.reward) : pal.trim;
  setScreen();
  c.fillStyle = '#050308'; poly(c, [[p.ax, p.ay], [p.bx, p.by], [p.bx, p.by - h], [p.ax, p.ay - h]]);
  if (d.glow > 0.02) {
    const g = c.createLinearGradient(0, Math.min(p.ay, p.by) - h, 0, Math.max(p.ay, p.by)); g.addColorStop(0, rgba(col, 0.1 * d.glow)); g.addColorStop(1, rgba(col, (0.6 + Math.sin(t * 3) * 0.1) * d.glow));
    c.fillStyle = g; poly(c, [[p.ax, p.ay], [p.bx, p.by], [p.bx, p.by - h], [p.ax, p.ay - h]]);
  }
  if (!d.open) { c.strokeStyle = 'rgba(120,120,140,0.5)'; c.lineWidth = 3 * G.Z; c.beginPath(); for (let i = 1; i < 5; i++) { const k = i / 5, x = lerp(p.ax, p.bx, k), y = lerp(p.ay, p.by, k); c.moveTo(x, y); c.lineTo(x, y - h); } c.stroke(); }
  c.strokeStyle = d.open ? col : pal.wall1; c.lineWidth = 7 * G.Z; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p.ax, p.ay); c.lineTo(p.ax, p.ay - h); c.lineTo(p.bx, p.by - h); c.lineTo(p.bx, p.by); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2 * G.Z; c.stroke();
  if (d.open && d.reward) {
    const mx = (p.ax + p.bx) / 2, my = (p.ay + p.by) / 2 - h - 34 * G.Z + Math.sin(t * 2.4) * 4, s = 46 * G.Z;
    c.globalCompositeOperation = 'lighter'; glow(c, mx, my, s * 1.3, col, 0.55); c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(8,5,14,0.85)'; circ(c, mx, my, s * 0.62); c.strokeStyle = d.elite ? '#ff5a4a' : col; c.lineWidth = 2.5 * G.Z; c.beginPath(); c.arc(mx, my, s * 0.62, 0, TAU); c.stroke();
    drawIcon(c, rewardIcon(d.reward), mx, my, s * 0.78, col);
    if (d.elite) { c.fillStyle = '#12060a'; circ(c, mx + s * 0.5, my - s * 0.48, s * 0.27); drawIcon(c, 'skull', mx + s * 0.5, my - s * 0.48, s * 0.36, '#ff5a4a'); }
  }
}
function drawTorch(tc, pal, t) {
  const wx = tc.wall === 'y' ? tc.p : 0, wy = tc.wall === 'y' ? 0 : tc.p, x = sX(wx, wy), y = sY(wx, wy, 92), c = ctx, Z = G.Z;
  setScreen(); c.fillStyle = '#1a1414'; c.fillRect(x - 3 * Z, y, 6 * Z, 16 * Z); poly(c, [[x - 8 * Z, y], [x + 8 * Z, y], [x + 5 * Z, y + 7 * Z], [x - 5 * Z, y + 7 * Z]]);
  c.globalCompositeOperation = 'lighter'; glow(c, x, y - 8 * Z, (70 + Math.sin(t * 9 + tc.p) * 8) * Z, pal.glow, 0.42);
  for (let i = 0; i < 3; i++) { const fh = (16 + Math.sin(t * 12 + i * 2 + tc.p) * 5) * Z, fx = x + (i - 1) * 3.5 * Z; c.fillStyle = i === 1 ? '#fff3c0' : pal.glow; c.beginPath(); c.moveTo(fx - 4 * Z, y); c.quadraticCurveTo(fx, y - fh * 0.5, fx + Math.sin(t * 8 + i) * 2 * Z, y - fh); c.quadraticCurveTo(fx + 3 * Z, y - fh * 0.4, fx + 4 * Z, y); c.fill(); }
  c.globalCompositeOperation = 'source-over';
}

/* ===== 地面層 ===== */
function drawTele(t) {
  const c = ctx, k = clamp(t.t / t.delay, 0, 1), col = t.color || (t.from === 'p' ? '#ffe066' : '#ff4a3a'), a = t.visual ? 0.75 : 1;
  c.fillStyle = rgba(col, 0.16 * a); c.strokeStyle = rgba(col, 0.75 * a); c.lineWidth = 3;
  if (t.type === 'circle') { c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = rgba(col, 0.3 * a); c.beginPath(); c.arc(t.x, t.y, t.r * k, 0, TAU); c.fill(); }
  else if (t.type === 'ring') { c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.arc(t.x, t.y, t.r0, 0, TAU, true); c.fill(); c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.stroke(); c.beginPath(); c.arc(t.x, t.y, t.r0, 0, TAU); c.stroke(); c.fillStyle = rgba(col, 0.28 * a); c.beginPath(); c.arc(t.x, t.y, lerp(t.r0, t.r, k), 0, TAU); c.arc(t.x, t.y, t.r0, 0, TAU, true); c.fill(); }
  else if (t.type === 'cone') { c.beginPath(); c.moveTo(t.x, t.y); c.arc(t.x, t.y, t.r, t.ang - t.half, t.ang + t.half); c.closePath(); c.fill(); c.stroke(); c.fillStyle = rgba(col, 0.3 * a); c.beginPath(); c.moveTo(t.x, t.y); c.arc(t.x, t.y, t.r * k, t.ang - t.half, t.ang + t.half); c.closePath(); c.fill(); }
  else if (t.type === 'line') { c.save(); c.translate(t.x, t.y); c.rotate(t.ang); c.fillRect(0, -t.w / 2, t.len, t.w); c.lineWidth = 2; c.strokeRect(0, -t.w / 2, t.len, t.w); c.fillStyle = rgba(col, 0.32 * a); c.fillRect(0, -t.w / 2 * k, t.len, t.w * k); c.restore(); }
}
function drawGround(t) {
  const c = ctx, room = G.room, P = G.P;
  setGround();
  // 門前光
  for (const d of room.doors) if (d.glow > 0.02) { c.globalCompositeOperation = 'lighter'; glow(c, d.ix, d.iy, 150, rewardColor(d.reward), 0.28 * d.glow); c.globalCompositeOperation = 'source-over'; }
  // 熔岩
  const lavaDraw = (l, a) => {
    const g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r); g.addColorStop(0, rgba('#ffd76a', a)); g.addColorStop(0.55, rgba('#ff6a1a', a)); g.addColorStop(1, rgba('#7a1505', a));
    c.fillStyle = g; c.beginPath(); for (let i = 0; i <= 24; i++) { const an = i / 24 * TAU, rr = l.r * (1 + Math.sin(an * 5 + t * 1.5 + l.x) * 0.045); i ? c.lineTo(l.x + Math.cos(an) * rr, l.y + Math.sin(an) * rr) : c.moveTo(l.x + Math.cos(an) * rr, l.y + Math.sin(an) * rr); } c.fill();
    c.fillStyle = rgba('#fff3c0', 0.5 * a); for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i * 0.37 + l.x * 0.01) % 1; c.beginPath(); c.arc(l.x + Math.cos(i * 2.2 + l.y) * l.r * 0.5, l.y + Math.sin(i * 2.9 + l.x) * l.r * 0.5, 2 + k * 7, 0, TAU); c.globalAlpha = 1 - k; c.fill(); } c.globalAlpha = 1;
    c.globalCompositeOperation = 'lighter'; glow(c, l.x, l.y, l.r * 1.7, '#ff6a1a', 0.22 * a); c.globalCompositeOperation = 'source-over';
  };
  for (const l of room.lava) lavaDraw(l, 1);
  for (const z of G.zones) {
    const a = Math.min(1, z.t * 4, (z.dur - z.t) * 2);
    if (z.kind === 'lava') lavaDraw(z, a);
    else { c.save(); c.translate(z.x, z.y); c.rotate(t * 9); c.strokeStyle = rgba(GODS.ares.color, 0.8 * a); c.lineWidth = 4; for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.beginPath(); c.arc(0, 0, z.r * 0.72, 0, 1.0); c.stroke(); } c.fillStyle = rgba(GODS.ares.color, 0.14 * a); circ(c, 0, 0, z.r); c.restore(); }
  }
  for (const p of G.projs) if (p.kind === 'rift') { c.save(); c.translate(p.x, p.y); c.rotate(t * 11); c.strokeStyle = rgba(p.color, 0.85); c.lineWidth = 5; for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.beginPath(); c.arc(0, 0, p.r * 0.7, 0, 1.3); c.stroke(); } c.fillStyle = rgba(p.color, 0.16); circ(c, 0, 0, p.r); c.restore(); }
  // 召喚陣
  for (const e of G.enemies) if (e.state === 'spawn') {
    const k = 1 - e.st / (e.boss ? 1.5 : 0.75), col = e.boss ? '#ff4a3a' : e.elite ? '#ffd76a' : '#58e0b0', r = e.r * 1.8;
    c.save(); c.translate(e.x, e.y); c.rotate(t * 2); c.strokeStyle = rgba(col, 0.9); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, TAU * clamp(k * 1.3, 0, 1)); c.stroke(); c.lineWidth = 1.5; poly(c, [[r, 0], [-r / 2, r * 0.87], [-r / 2, -r * 0.87]], true); c.fillStyle = rgba(col, 0.2 * k); circ(c, 0, 0, r); c.restore();
  }
  for (const tl of G.teles) drawTele(tl);
  // 首領雷射
  for (const e of G.enemies) if (e.lasers) {
    const L = e.lasers, warm = L.warm > 0;
    for (let k = 0; k < L.n; k++) { c.save(); c.translate(e.x, e.y); c.rotate(L.ang + k * TAU / L.n); if (warm) { c.fillStyle = rgba('#b48cff', 0.25 + 0.2 * Math.sin(t * 20)); c.fillRect(0, -3, L.len, 6); } else { c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba('#7a3aff', 0.45); c.fillRect(0, -L.w / 2 - 8, L.len, L.w + 16); c.fillStyle = '#e6d8ff'; c.fillRect(0, -L.w / 4, L.len, L.w / 2); c.globalCompositeOperation = 'source-over'; } c.restore(); }
  }
  // 特效環
  for (const r of G.rings) { const k = r.t / r.dur, rr = r.r * (0.35 + 0.65 * k); if (r.fill) { c.fillStyle = rgba(r.color, 0.3 * (1 - k)); circ(c, r.x, r.y, rr); } c.strokeStyle = rgba(r.color, 1 - k); c.lineWidth = 6 * (1 - k) + 1; c.beginPath(); c.arc(r.x, r.y, rr, 0, TAU); c.stroke(); }
  // 互動圈
  if (G.interact) { const it = G.interact; c.strokeStyle = rgba('#ffffff', 0.5 + 0.3 * Math.sin(t * 5)); c.lineWidth = 3; c.setLineDash([14, 10]); c.lineDashOffset = -t * 30; c.beginPath(); c.arc(it.x, it.y, 46, 0, TAU); c.stroke(); c.setLineDash([]); }
  // 陰影
  c.fillStyle = 'rgba(0,0,0,0.36)';
  for (const e of G.enemies) { if (e.state === 'spawn') continue; c.globalAlpha = e.alpha; circ(c, e.x, e.y, e.r * 0.95); if (e.segs) for (const s of e.segs) circ(c, s.x, s.y, s.r * 0.9); }
  c.globalAlpha = 1;
  for (const p of G.projs) if (p.kind !== 'rift') circ(c, p.x, p.y, p.r * 0.7);
  for (const l of G.lobs) { const k = l.t / l.dur; circ(c, lerp(l.x0, l.x1, k), lerp(l.y0, l.y1, k), 8); }
  if (!P.dead) {
    circ(c, P.x, P.y, P.r);
    c.globalCompositeOperation = 'lighter'; glow(c, P.x, P.y, 210, '#ffb890', 0.11); c.globalCompositeOperation = 'source-over';
    // 瞄準指示
    c.save(); c.translate(P.x, P.y); c.rotate(P.aim); c.fillStyle = 'rgba(255,240,220,0.55)'; poly(c, [[40, -9], [56, 0], [40, 9], [45, 0]]);
    c.strokeStyle = 'rgba(255,240,220,0.22)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 30, -0.5, 0.5); c.stroke(); c.restore();
  }
  if (room.pickup) { const pk = room.pickup; c.globalCompositeOperation = 'lighter'; glow(c, pk.x, pk.y, 130, rewardColor(pk.reward), 0.4 + 0.1 * Math.sin(t * 3)); c.globalCompositeOperation = 'source-over'; }
}

/* ===== 實體 ===== */
function drawEnemy(e, t) {
  const c = ctx; setLocal(e.x, e.y);
  if (e.elite) { c.strokeStyle = rgba('#ffd76a', 0.7); c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 0, e.r * 1.5, e.r * 0.75, 0, 0, TAU); c.stroke(); }
  const fl = e.flash > 0, F = col => fl ? '#ffffff' : col, sc = e.elite ? 1.3 : 1;
  c.save(); c.globalAlpha = e.alpha; c.scale(sc, sc);
  if (e.anim === 'hurt') c.rotate(Math.sin(t * 40) * 0.08);
  const fn = FIG[e.kind]; if (fn) { if (!e.boss && e.kind !== 'archer' && Math.cos(scrAng(e.facing)) < 0) c.scale(-1, 1); fn(c, e, e.t, F); }
  c.restore();
  const top = e.boss ? 124 : (e.def.heavy ? 84 : 66) * sc;
  if (e.chill > 0) { c.fillStyle = rgba('#b8ecff', 0.14 + e.chill * 0.03); ell(c, 0, -top * 0.42, e.r * 1.15, top * 0.5); drawIcon(c, 'demeter', -e.r - 4, -top, 13, '#b8ecff'); }
  if (e.doom) { const k = 1 - e.doom.t; drawIcon(c, 'ares', 0, -top - 14 + k * 8, 14 + k * 6, GODS.ares.color); }
  if (!e.boss && (e.hpShow > 0 || e.elite) && e.alpha > 0.5) {
    const w = e.elite ? 54 : 40, y = -top - 6; c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(-w / 2 - 1, y - 1, w + 2, 7); c.fillStyle = '#e8453a'; c.fillRect(-w / 2, y, w * clamp(e.hp / e.maxHp, 0, 1), 5);
    if (e.maxArmor > 0 && e.armor > 0) { c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(-w / 2 - 1, y - 8, w + 2, 6); c.fillStyle = '#ffd76a'; c.fillRect(-w / 2, y - 7, w * clamp(e.armor / e.maxArmor, 0, 1), 4); }
  }
}
function drawProj(p, t) {
  const c = ctx; setLocal(p.x, p.y, p.z); const a = Math.atan2((p.vx + p.vy) * ISO_B, (p.vx - p.vy) * ISO_A);
  c.rotate(a);
  if (p.from === 'e') {
    if (p.kind === 'bolt') { c.strokeStyle = '#1a1410'; c.lineWidth = 5; c.beginPath(); c.moveTo(-18, 0); c.lineTo(8, 0); c.stroke(); c.strokeStyle = p.color; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#ff5a4a'; poly(c, [[6, -4.5], [16, 0], [6, 4.5]]); return; }
    c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, p.r * 2.8, p.color, 0.6); c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#18060a'; circ(c, 0, 0, p.r + 2); c.fillStyle = p.color; circ(c, 0, 0, p.r); c.fillStyle = '#fff'; circ(c, 1.5, -1.5, p.r * 0.4); return;
  }
  c.globalCompositeOperation = 'lighter';
  if (p.kind === 'arrow' || p.kind === 'seek') { const g = c.createLinearGradient(-44, 0, 10, 0); g.addColorStop(0, rgba(p.color, 0)); g.addColorStop(1, rgba(p.color, 0.9)); c.strokeStyle = g; c.lineWidth = 4; c.beginPath(); c.moveTo(-44, 0); c.lineTo(8, 0); c.stroke(); c.fillStyle = '#fff'; poly(c, [[6, -4], [18, 0], [6, 4]]); }
  else if (p.kind === 'spear' || p.kind === 'lance') { const L = p.kind === 'lance' ? 70 : 50; glow(c, 0, 0, p.r * 2.2, p.color, 0.5); const g = c.createLinearGradient(-L, 0, 20, 0); g.addColorStop(0, rgba(p.color, 0)); g.addColorStop(1, p.color); c.fillStyle = g; poly(c, [[-L, -p.r * 0.3], [10, -p.r * 0.45], [30, 0], [10, p.r * 0.45], [-L, p.r * 0.3]]); c.fillStyle = '#fff'; poly(c, [[10, -3], [30, 0], [10, 3]]); }
  else if (p.kind === 'frost') { glow(c, 0, 0, 30, p.color, 0.6); c.fillStyle = '#eaf9ff'; poly(c, [[-12, 0], [0, -8], [16, 0], [0, 8]]); }
  else { glow(c, 0, 0, p.r * 3, p.color, 0.7); c.fillStyle = p.color; circ(c, 0, 0, p.r); c.fillStyle = '#fff'; circ(c, 2, 0, p.r * 0.45); const g = c.createLinearGradient(-40, 0, 0, 0); g.addColorStop(0, rgba(p.color, 0)); g.addColorStop(1, rgba(p.color, 0.7)); c.fillStyle = g; poly(c, [[-40, 0], [0, -p.r * 0.8], [0, p.r * 0.8]]); }
  c.globalCompositeOperation = 'source-over';
}
function drawPickup(pk, t) {
  const c = ctx, col = rewardColor(pk.reward), z = 44 + Math.sin(t * 2.6) * 7, k = Math.min(1, pk.t * 3);
  setLocal(pk.x, pk.y, z, k);
  c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, 62, col, 0.6); c.globalCompositeOperation = 'source-over';
  c.fillStyle = 'rgba(8,5,14,0.88)'; circ(c, 0, 0, 27); c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 27, 0, TAU); c.stroke();
  c.save(); c.rotate(t * 0.8); c.lineWidth = 1.5; c.setLineDash([6, 8]); c.beginPath(); c.arc(0, 0, 34, 0, TAU); c.stroke(); c.restore(); c.setLineDash([]);
  drawIcon(c, rewardIcon(pk.reward), 0, 0, 36, col);
}
function drawEntities(t) {
  const c = ctx, room = G.room, P = G.P, pal = BIOMES[room.biome].pal, list = [];
  for (const p of room.pillars) {
    const py = isoY(p.x, p.y), dy = py - isoY(P.x, P.y), dx = Math.abs(isoX(p.x, p.y) - isoX(P.x, P.y));
    const hide = !P.dead && dy > 0 && dy < 150 && dx < p.r * 1.1 + 18;
    p.a = lerp(p.a === undefined ? 1 : p.a, hide ? 0.35 : 1, 0.2);
    list.push({ y: py, f: () => { c.globalAlpha = p.a; drawPillar(p, pal); c.globalAlpha = 1; } });
  }
  for (const o of room.objs) list.push({ y: isoY(o.x, o.y), f: () => drawObj(o, t) });
  for (const e of G.enemies) {
    if (e.state === 'spawn') continue;
    if (e.segs) {
      const fl = e.flash > 0, F = col => fl ? '#ffffff' : col;
      e.segs.forEach((s, i) => list.push({ y: isoY(s.x, s.y), f: () => { setLocal(s.x, s.y); figPythonSeg(c, s, i, e.segs.length, t, F); } }));
      list.push({ y: isoY(e.x, e.y) + 1, f: () => { setLocal(e.x, e.y); figPythonHead(c, e, t, F); } });
    } else list.push({ y: isoY(e.x, e.y), f: () => drawEnemy(e, t) });
  }
  for (const p of G.projs) if (p.kind !== 'rift') list.push({ y: isoY(p.x, p.y), f: () => drawProj(p, t) });
  for (const l of G.lobs) list.push({ y: isoY(l.x1, l.y1), f: () => { const k = l.t / l.dur; setLocal(lerp(l.x0, l.x1, k), lerp(l.y0, l.y1, k), Math.sin(k * Math.PI) * 190 + 20); c.fillStyle = '#1a0d08'; circ(c, 0, 0, 10); c.fillStyle = l.color; circ(c, 0, 0, 6.5); c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, 26, l.color, 0.7); c.globalCompositeOperation = 'source-over'; } });
  if (room.pickup) list.push({ y: isoY(room.pickup.x, room.pickup.y), f: () => drawPickup(room.pickup, t) });
  if (!P.dead) list.push({ y: isoY(P.x, P.y), f: () => {
    for (const tr of P.trail) { setLocal(tr.x, tr.y); c.globalAlpha = 0.4 * (1 - tr.t / 0.25); c.fillStyle = '#ff6a5a'; ell(c, 0, -30, 12, 28); }
    c.globalAlpha = P.inv > 0 && P.dashT <= 0 && Math.sin(t * 40) > 0 ? 0.45 : 1; setLocal(P.x, P.y); figPlayer(c, P, t); c.globalAlpha = 1;
    if (P.huntT > 0) { c.globalCompositeOperation = 'lighter'; glow(c, 0, -30, 40, GODS.artemis.color, 0.35); c.globalCompositeOperation = 'source-over'; }
  } });
  list.sort((a, b) => a.y - b.y); for (const it of list) it.f();
}
function drawEffects(t) {
  const c = ctx;
  // 斬擊
  setGround(26); c.globalCompositeOperation = 'lighter';
  for (const s of G.slashes) {
    const k = s.t / s.dur, a = 1 - k;
    if (s.line) { c.save(); c.translate(s.x, s.y); c.rotate(s.ang); const w = s.width * (s.beam ? 1 : 0.55) * (1 - k * 0.6); const g = c.createLinearGradient(0, 0, s.range, 0); g.addColorStop(0, rgba(s.color, 0.15 * a)); g.addColorStop(0.7, rgba(s.color, 0.85 * a)); g.addColorStop(1, rgba('#ffffff', a)); c.fillStyle = g; poly(c, [[10, -w / 2], [s.range * 0.85, -w / 2], [s.range, 0], [s.range * 0.85, w / 2], [10, w / 2]]); c.restore(); }
    else {
      const full = s.arc >= TAU - 0.01, sweep = full ? TAU : s.arc * Math.min(1, k * 2.4 + 0.35), a0 = full ? 0 : (s.dir > 0 ? s.ang - s.arc / 2 : s.ang + s.arc / 2 - sweep);
      const g = c.createRadialGradient(s.x, s.y, s.range * 0.5, s.x, s.y, s.range); g.addColorStop(0, rgba(s.color, 0)); g.addColorStop(0.75, rgba(s.color, 0.75 * a)); g.addColorStop(1, rgba('#ffffff', 0.95 * a));
      c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, s.range, a0, a0 + sweep); c.arc(s.x, s.y, s.range * 0.5, a0 + sweep, a0, true); c.closePath(); c.fill();
    }
  }
  // 閃電
  setScreen(); c.lineCap = 'round';
  for (const b of G.bolts) {
    const a = 1 - b.t / 0.22, x1 = sX(b.x, b.y), y1 = sY(b.x, b.y, b.fx != null ? 30 : 0); let x0, y0;
    if (b.fx != null) { x0 = sX(b.fx, b.fy); y0 = sY(b.fx, b.fy, 30); } else { x0 = x1 + rand(-40, 40) * G.Z; y0 = y1 - 520 * G.Z; }
    c.beginPath(); c.moveTo(x0, y0); for (let i = 1; i < 7; i++) { const k = i / 7; c.lineTo(lerp(x0, x1, k) + rand(-16, 16) * G.Z, lerp(y0, y1, k) + rand(-8, 8) * G.Z); } c.lineTo(x1, y1);
    c.strokeStyle = rgba('#ffe066', 0.45 * a); c.lineWidth = (b.big ? 18 : 10) * G.Z; c.stroke(); c.strokeStyle = rgba('#ffffff', a); c.lineWidth = (b.big ? 5 : 3) * G.Z; c.stroke();
    glow(c, x1, y1, (b.big ? 110 : 60) * G.Z, '#ffe066', 0.5 * a);
  }
  // 粒子
  for (const p of G.parts) {
    const k = p.t / p.life, x = sX(p.x, p.y), y = sY(p.x, p.y, p.z), s = p.size * (1 - k * 0.6) * G.Z;
    c.globalCompositeOperation = p.glow ? 'lighter' : 'source-over'; c.globalAlpha = 1 - k; c.fillStyle = p.color; c.fillRect(x - s, y - s, s * 2, s * 2);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  // 傷害數字
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const tx of G.texts) {
    const k = tx.t / 0.8, x = sX(tx.x, tx.y), y = sY(tx.x, tx.y, tx.z), sz = (tx.big ? 26 : 19) * clamp(G.Z, 0.75, 1.1) * (k < 0.12 ? 0.6 + k * 4 : 1);
    c.font = `900 ${sz}px ${FONT}`; c.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.strokeText(tx.text, x, y); c.fillStyle = tx.color; c.fillText(tx.text, x, y);
  }
  c.globalAlpha = 1;
}

/* ===== HUD ===== */
function bar(c, x, y, w, h, k, col, back = 'rgba(0,0,0,0.6)') { c.fillStyle = back; c.fillRect(x - 2, y - 2, w + 4, h + 4); c.fillStyle = col; c.fillRect(x, y, w * clamp(k, 0, 1), h); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3); }
function text(c, s, x, y, size, col, align = 'left', weight = 700) { c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.lineWidth = Math.max(3, size * 0.18); c.strokeStyle = 'rgba(0,0,0,0.75)'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
function drawHUD(t) {
  const c = ctx, P = G.P, run = G.run, vw = G.vw, vh = G.vh, u = clamp(Math.min(vw, vh) / 420, 0.85, 1.25), top = G.safeTop + 12 * u, L = 14 * u + G.safeLeft;
  setScreen();
  // 生命
  const hw = Math.min(210 * u, vw * 0.46);
  bar(c, L, top, hw, 15 * u, P.hp / P.maxHp, P.hp / P.maxHp < 0.3 ? '#ff3a3a' : '#e0453f');
  text(c, `${Math.max(0, Math.ceil(P.hp))} / ${P.maxHp}`, L + hw / 2, top + 8 * u, 12 * u, '#fff', 'center');
  let x = L, y = top + 32 * u;
  for (let i = 0; i < P.defy; i++) { drawIcon(c, 'skull', x + 8 * u, y, 17 * u, '#ff8a5a'); x += 19 * u; }
  if (P.defy) x += 6 * u;
  for (let i = 0; i < P.castMax; i++) { drawIcon(c, 'dark', x + 7 * u, y, 16 * u, i < P.cast ? '#ff5a7a' : 'rgba(255,255,255,0.18)'); x += 15 * u; }
  x += 8 * u;
  for (let i = 0; i < P.dashMax; i++) { drawIcon(c, 'dash', x + 7 * u, y, 14 * u, i < P.dashes ? '#ffe9b0' : 'rgba(255,255,255,0.18)'); x += 17 * u; }
  // 祝福欄位
  x = L; y += 24 * u;
  for (const s of ['attack', 'special', 'dash', 'cast']) { const b = P.slots[s]; c.fillStyle = 'rgba(0,0,0,0.5)'; circ(c, x + 11 * u, y, 11 * u); if (b) { c.strokeStyle = GODS[b.def.god].color; c.lineWidth = 1.5; c.beginPath(); c.arc(x + 11 * u, y, 11 * u, 0, TAU); c.stroke(); drawIcon(c, b.def.god, x + 11 * u, y, 14 * u, GODS[b.def.god].color); } else drawIcon(c, s, x + 11 * u, y, 11 * u, 'rgba(255,255,255,0.22)'); x += 26 * u; }
  // 資源（右上）
  const R = vw - 62 * u - G.safeRight;
  drawIcon(c, 'gold', R - 4 * u, top + 8 * u, 18 * u, '#ffd76a'); text(c, String(run.gold), R - 16 * u, top + 8 * u, 15 * u, '#ffe9b0', 'right');
  drawIcon(c, 'dark', R - 4 * u, top + 30 * u, 18 * u, '#c08bff'); text(c, String(run.dark), R - 16 * u, top + 30 * u, 15 * u, '#e0c8ff', 'right');
  if (run.keys) { drawIcon(c, 'key', R - 4 * u, top + 52 * u, 16 * u, '#9fd8ff'); text(c, String(run.keys), R - 16 * u, top + 52 * u, 15 * u, '#cfeaff', 'right'); }
  // 地區
  const b = BIOMES[run.biome];
  text(c, `${b.name}　${run.roomNo} / ${ROOMS_PER_BIOME}${run.heat ? '　懲戒 ' + run.heat : ''}`, vw / 2, vh - 14 * u - G.safeBottom, 12 * u, 'rgba(255,255,255,0.55)', 'center', 500);
  // 首領血條
  const boss = G.boss;
  if (boss && !boss.dead && G.enemies.includes(boss) && boss.state !== 'spawn') {
    const bw = Math.min(vw * 0.7, 520), by = top + 86 * u + (vw > 700 ? -70 * u : 0);
    bar(c, vw / 2 - bw / 2, by, bw, 11 * u, boss.hp / boss.maxHp, boss.phase ? '#b48cff' : '#ff5a3a');
    text(c, boss.def.name, vw / 2, by - 13 * u, 15 * u, '#ffe9d0', 'center', 900);
  }
  // 畫面外敵人指示
  for (const e of G.enemies) {
    if (e.state === 'spawn') continue; const ex = sX(e.x, e.y), ey = sY(e.x, e.y, 30), m = 26 * u;
    if (ex > 0 && ex < vw && ey > 0 && ey < vh) continue;
    const px = clamp(ex, m, vw - m), py = clamp(ey, m + 60 * u, vh - m), a = Math.atan2(ey - py, ex - px);
    c.save(); c.translate(px, py); c.rotate(a); c.fillStyle = e.boss || e.elite ? '#ffd76a' : '#ff5a4a'; c.globalAlpha = 0.6 + 0.3 * Math.sin(t * 8); poly(c, [[11 * u, 0], [-7 * u, -8 * u], [-3 * u, 0], [-7 * u, 8 * u]]); c.restore();
  }
  c.globalAlpha = 1;
  // 通知
  let ny = vh * 0.24;
  for (const n of G.notices) { c.globalAlpha = n.t < 0.2 ? n.t * 5 : n.t > 2 ? 1 - (n.t - 2) / 0.6 : 1; text(c, n.text, vw / 2, ny - Math.min(1, n.t * 4) * 8, 17 * u, n.color, 'center', 900); ny += 26 * u; }
  c.globalAlpha = 1;
  // 互動提示
  if (G.interact && !G.paused) {
    const lab = (Input.touch ? '' : '［E］ ') + G.interact.label; c.font = `700 ${15 * u}px ${FONT}`; const w = c.measureText(lab).width + 30 * u, yy = vh * 0.72;
    c.fillStyle = 'rgba(8,5,14,0.8)'; c.beginPath(); c.roundRect(vw / 2 - w / 2, yy - 17 * u, w, 34 * u, 17 * u); c.fill(); c.strokeStyle = 'rgba(255,215,106,0.7)'; c.lineWidth = 1.5; c.stroke();
    text(c, lab, vw / 2, yy + 1, 15 * u, '#ffe9b0', 'center');
  }
  // 橫幅
  if (G.banner) {
    const bn = G.banner, k = bn.t / bn.dur, a = k < 0.12 ? k / 0.12 : k > 0.8 ? (1 - k) / 0.2 : 1, yy = vh * 0.36;
    c.globalAlpha = a * 0.75; const g = c.createLinearGradient(0, 0, vw, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, yy - 46 * u, vw, 96 * u);
    c.globalAlpha = a; text(c, bn.title, vw / 2, yy - 6 * u, 36 * u, bn.color, 'center', 900); if (bn.sub) text(c, bn.sub, vw / 2, yy + 28 * u, 14 * u, 'rgba(255,255,255,0.8)', 'center', 500);
    c.globalAlpha = 1;
  }
  drawControls(t, u);
}
function drawControls(t, u) {
  const c = ctx, P = G.P, calm = !G.enemies.length;
  for (const b of G.btns) {
    if (b.n !== 'pause' && !Input.touch) continue;
    let icon = b.n, col = '#ffe9b0', k = 1;
    if (b.n === 'attack') { if (G.interact && calm) { icon = 'hand'; col = '#ffd76a'; } }
    else if (b.n === 'special') k = clamp(1 - P.spcCd / WEAPONS[P.weapon].special.cd, 0, 1);
    else if (b.n === 'dash') k = P.dashes > 0 ? 1 : P.dashRegen / 0.5;
    else if (b.n === 'cast') k = P.cast > 0 ? 1 : P.castRegen / 3.2;
    const down = Input.btn[b.n];
    c.fillStyle = down ? 'rgba(255,220,160,0.28)' : 'rgba(10,6,16,0.42)'; circ(c, b.x, b.y, b.r);
    c.strokeStyle = rgba('#ffe9b0', k >= 1 ? 0.65 : 0.25); c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.stroke();
    if (k < 1) { c.strokeStyle = rgba('#ffe9b0', 0.8); c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y, b.r, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); }
    const sg = b.n !== 'pause' && icon !== 'hand' && P.slots[b.n]; if (sg) col = GODS[sg.def.god].color;
    c.globalAlpha = k >= 1 ? 0.95 : 0.4; drawIcon(c, icon, b.x, b.y, b.r * (b.n === 'pause' ? 0.9 : 1.0), col); c.globalAlpha = 1;
    if (b.n === 'cast') text(c, String(P.cast), b.x + b.r * 0.72, b.y - b.r * 0.72, 13 * u, '#ff9ab0', 'center');
  }
  if (Input.touch && Input.joy.active) {
    const j = Input.joy, dx = j.x - j.ox, dy = j.y - j.oy, l = Math.hypot(dx, dy) || 1, m = Math.min(l, 52);
    c.fillStyle = 'rgba(10,6,16,0.35)'; circ(c, j.ox, j.oy, 56); c.strokeStyle = 'rgba(255,233,176,0.4)'; c.lineWidth = 2; c.beginPath(); c.arc(j.ox, j.oy, 56, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(255,233,176,0.55)'; circ(c, j.ox + dx / l * m, j.oy + dy / l * m, 24);
  }
}

/* ===== 主繪製 ===== */
function render() {
  const c = ctx, t = G.t;
  drawBackground();
  if (G.state === 'play' && G.room) {
    const room = G.room, pal = BIOMES[room.biome].pal;
    setScreen();
    const s = G.Z / room.cvRS; c.imageSmoothingEnabled = true;
    c.drawImage(room.cv, sX(0, 0) - room.cvOx * G.Z, sY(0, 0) - room.cvOy * G.Z, room.cv.width * s, room.cv.height * s);
    for (const d of room.doors) drawDoor(d, pal, t);
    for (const tc of room.torches) drawTorch(tc, pal, t);
    drawGround(t); drawEntities(t); drawEffects(t);
    setScreen();
    const g = c.createRadialGradient(G.vw / 2, G.vh / 2, Math.min(G.vw, G.vh) * 0.35, G.vw / 2, G.vh / 2, Math.max(G.vw, G.vh) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.62)');
    c.fillStyle = g; c.fillRect(0, 0, G.vw, G.vh);
    const low = G.P.hp / G.P.maxHp < 0.3 && !G.P.dead ? 0.25 + 0.12 * Math.sin(t * 5) : 0, hf = Math.max(G.hurtFlash * 0.7, low);
    if (hf > 0.01) { const h = c.createRadialGradient(G.vw / 2, G.vh / 2, Math.min(G.vw, G.vh) * 0.3, G.vw / 2, G.vh / 2, Math.max(G.vw, G.vh) * 0.7); h.addColorStop(0, 'rgba(255,0,0,0)'); h.addColorStop(1, `rgba(255,20,20,${hf})`); c.fillStyle = h; c.fillRect(0, 0, G.vw, G.vh); }
    drawHUD(t);
  }
  if (G.fade.a > 0) { setScreen(); c.fillStyle = `rgba(3,2,6,${G.fade.a})`; c.fillRect(0, 0, G.vw, G.vh); }
}
