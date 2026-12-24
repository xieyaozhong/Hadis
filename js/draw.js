'use strict';
/* ===== HADIS 彼世歸途 — 地面層、特效與 HUD 繪製（2D）；3D 角色與房間底圖見 gfx3d.js，備援的 2.5D 模型見 model.js ===== */
const cv = document.getElementById('cv'), cvb = document.getElementById('cvb');
const ctxT = cv.getContext('2d'), ctxB = cvb.getContext('2d');
let ctx = ctxT;   // 目前作畫的圖層：3D 模式下，地面層畫在 cvb（最底）、3D 角色在 cv3（中間）、特效與介面畫在 cv（最上）
const WALL_H = 150, MODEL_SCALE = 1.24;
const FONT = '"Noto Serif TC","Songti TC","PingFang TC","Microsoft JhengHei",serif';

if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
const layerDpr = () => ctx === ctxB ? G.dprB : G.dpr;   // 像素風模式下，底層畫布的解析度比介面層低
function setScreen() { const d = layerDpr(); ctx.setTransform(d, 0, 0, d, 0, 0); }
function setGround(lift = 0) {
  const d = layerDpr(), k = d * G.Z;
  if (TOPDOWN) { ctx.setTransform(k, 0, 0, k, d * (G.vw / 2 + G.shakeX - G.cam.x * G.Z), d * (G.vh / 2 + G.shakeY - (G.cam.y + lift) * G.Z)); return; }
  ctx.setTransform(k * ISO_A, k * ISO_B, -k * ISO_A, k * ISO_B, d * (G.vw / 2 + G.shakeX - G.cam.x * G.Z), d * (G.vh / 2 + G.shakeY - (G.cam.y + lift) * G.Z));
}
function setLocal(x, y, z = 0, s = 1) { const d = layerDpr(), k = d * G.Z * s; ctx.setTransform(k, 0, 0, k, d * sX(x, y), d * sY(x, y, z)); }
function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function poly(c, pts, stroke) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); stroke ? c.stroke() : c.fill(); }
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
function mixHex(a, b, k) { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), m = (s) => Math.round(((p >> s) & 255) * (1 - k) + ((q >> s) & 255) * k); return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); }
function glow(c, x, y, r, color, a = 0.5) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

/* ===== 圖示（凱爾特紋樣） ===== */
function spiralPath(c, cx, cy, r0, r1, turns, a0, dir = 1) {
  const n = Math.ceil(turns * 16);
  for (let i = 0; i <= n; i++) { const k = i / n, a = a0 + dir * k * turns * TAU, r = lerp(r0, r1, k), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? c.lineTo(x, y) : c.moveTo(x, y); }
}
/* 三螺旋（triskele）：三道自中心旋出的螺線 */
function triskele(c, cx, cy, R, a0 = 0) { for (let k = 0; k < 3; k++) { const a = a0 + k * TAU / 3; spiralPath(c, cx + Math.cos(a) * R * 0.5, cy + Math.sin(a) * R * 0.5, R * 0.5, R * 0.05, 1.3, a + Math.PI, 1); } }
function drawIcon(c, type, x, y, s, col) {
  c.save(); c.translate(x, y); c.scale(s / 24, s / 24); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 2.4; c.lineCap = 'round'; c.lineJoin = 'round';
  const dk = 'rgba(0,0,0,0.5)';
  let glyph = 'raidho'; if (type.slice(0, 5) === 'rune:') { glyph = type.slice(5); type = 'rune'; }   // rune:fehu＝刻著菲胡的符石
  switch (type) {
    case 'taranis': c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.stroke(); c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.26; c.moveTo(Math.cos(a) * 2.5, Math.sin(a) * 2.5); c.lineTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5); } c.stroke(); circ(c, 0, 0, 3); break;
    case 'manannan': c.lineWidth = 2.6; c.beginPath(); for (const yy of [-3, 5]) { c.moveTo(-11, yy + 2); c.bezierCurveTo(-8, yy - 5, -4, yy - 5, -1, yy + 1); c.bezierCurveTo(2, yy + 6, 7, yy + 6, 11, yy - 1); } c.stroke(); c.lineWidth = 2; c.beginPath(); spiralPath(c, 4, -8, 4.2, 0.6, 1.1, Math.PI, -1); c.stroke(); break;
    case 'morrigan': poly(c, [[-12, -3], [-7, -6.5], [-2, -7], [2, -4], [11, -11], [8, -2], [12.5, 3], [5, 2.5], [1, 8], [-3, 3], [-6.5, -2]]); c.fillStyle = dk; circ(c, -5.6, -4.2, 1.1); break;
    case 'lugh': poly(c, [[0, -12.5], [4.2, -3.5], [1.3, -1.5], [1.3, 11.5], [-1.3, 11.5], [-1.3, -1.5], [-4.2, -3.5]]); c.lineWidth = 1.8; c.beginPath(); for (const q of [[-9.5, -8, -6.5, -6], [9.5, -8, 6.5, -6], [-10.5, 0, -7, 0], [10.5, 0, 7, 0], [-8.5, 7, -6, 5], [8.5, 7, 6, 5]]) { c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); } c.stroke(); break;
    case 'brigid': for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.fillRect(-3.4, -12, 3.6, 9); c.fillRect(-4.3, -12.4, 5.4, 1.7); } c.lineWidth = 1.6; c.strokeRect(-3.4, -3.4, 6.8, 6.8); c.beginPath(); c.moveTo(-3.4, -3.4); c.lineTo(3.4, 3.4); c.moveTo(3.4, -3.4); c.lineTo(-3.4, 3.4); c.stroke(); break;
    case 'cailleach': for (let i = 0; i < 3; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, -11); c.lineTo(0, 11); c.moveTo(-3, -8); c.lineTo(0, -5); c.lineTo(3, -8); c.moveTo(-3, 8); c.lineTo(0, 5); c.lineTo(3, 8); c.stroke(); } break;
    case 'epona': poly(c, [[-7.5, 12], [-9, 2], [-6, -5], [-2, -9], [-1, -13], [2.5, -9.5], [6, -6.5], [11.5, 1.5], [11, 5], [7.5, 6], [3, 1.5], [1.5, 6], [3, 12]]); c.fillStyle = dk; circ(c, 3.4, -4.6, 1.3); c.strokeStyle = dk; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-6, -2); c.lineTo(-3, -1); c.moveTo(-7.5, 3); c.lineTo(-4, 4); c.stroke(); break;
    case 'cerridwen': c.beginPath(); c.moveTo(-10, -1); c.bezierCurveTo(-13, 12, 13, 12, 10, -1); c.closePath(); c.fill(); c.fillRect(-11.5, -3.6, 23, 3); c.fillRect(-7, 8.5, 2.4, 4); c.fillRect(4.6, 8.5, 2.4, 4); for (const q of [[-5.5, -7.5], [0, -11], [5.5, -7.5]]) { c.beginPath(); c.moveTo(q[0], q[1] - 3); c.bezierCurveTo(q[0] + 3, q[1] + 1, q[0] + 2, q[1] + 2.6, q[0], q[1] + 2.6); c.bezierCurveTo(q[0] - 2, q[1] + 2.6, q[0] - 3, q[1] + 1, q[0], q[1] - 3); c.fill(); } break;
    case 'cernunnos': c.lineWidth = 2; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * 2.5, 1); c.bezierCurveTo(s * 5, -3, s * 11, -3, s * 10, -12); c.moveTo(s * 8.6, -4.6); c.lineTo(s * 12.4, -6.5); c.moveTo(s * 6.4, -2.4); c.lineTo(s * 5.2, -9); } c.stroke(); poly(c, [[-4, 0], [4, 0], [3.2, 7], [0, 12.4], [-3.2, 7]]); c.fillStyle = dk; circ(c, -1.7, 4, 0.9); circ(c, 1.7, 4, 0.9); break;
    case 'ogma': c.lineWidth = 2.6; for (const q of [[-5.5, -5.5], [0, 0], [5.5, 5.5]]) { c.save(); c.translate(q[0], q[1]); c.rotate(0.785); c.beginPath(); c.ellipse(0, 0, 5.2, 3, 0, 0, TAU); c.stroke(); c.restore(); } c.lineWidth = 1.8; c.beginPath(); c.moveTo(3, -11); c.lineTo(11, -3); c.moveTo(4, -5); c.lineTo(7.4, -8.4); c.moveTo(-11, 3); c.lineTo(-3, 11); c.moveTo(-7.4, 8.4); c.lineTo(-4, 5); c.stroke(); break;
    case 'arianrhod': c.beginPath(); c.arc(-1, 0, 10.5, 0.9, TAU - 0.9); c.arc(3.4, 0, 8.6, TAU - 1.25, 1.25, true); c.closePath(); c.fill(); c.lineWidth = 1.6; c.beginPath(); c.arc(5.4, 0, 4.4, 0, TAU); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; c.moveTo(5.4 - Math.cos(a) * 4.4, -Math.sin(a) * 4.4); c.lineTo(5.4 + Math.cos(a) * 4.4, Math.sin(a) * 4.4); } c.stroke(); break;
    case 'nuada': poly(c, [[0, -12.5], [9.5, -9], [9, 1], [5.6, 8], [0, 12.5], [-5.6, 8], [-9, 1], [-9.5, -9]]); c.fillStyle = dk; poly(c, [[0, -8.5], [1.9, -5], [1.3, 2], [-1.3, 2], [-1.9, -5]]); c.fillRect(-4.4, 2, 8.8, 1.7); c.fillRect(-0.8, 3.6, 1.6, 4); break;
    case 'aengus': c.beginPath(); c.moveTo(0, 11); c.bezierCurveTo(-13, 2, -8.5, -8, 0, -2.4); c.bezierCurveTo(8.5, -8, 13, 2, 0, 11); c.fill(); c.lineWidth = 1.9; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * 1.2, -7.4); c.quadraticCurveTo(s * 5, -13.2, s * 8.6, -8.4); } c.stroke(); break;
    case 'duo': c.lineWidth = 2.4; c.beginPath(); c.arc(-4.4, 0, 6.8, 0, TAU); c.stroke(); c.beginPath(); c.arc(4.4, 0, 6.8, 0, TAU); c.stroke(); poly(c, [[0, -4.6], [1.4, -1.4], [4, 0], [1.4, 1.4], [0, 4.6], [-1.4, 1.4], [-4, 0], [-1.4, -1.4]]); break;
    case 'attack': c.rotate(0.7); poly(c, [[0, -13], [3.6, -6], [2.6, 3], [-2.6, 3], [-3.6, -6]]); c.fillRect(-6.5, 3, 13, 2.4); c.fillRect(-1.5, 5, 3, 6); circ(c, 0, 11.5, 2.2); break;
    case 'shield': c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, 10.6, 0, TAU); c.stroke(); circ(c, 0, 0, 3.6); for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.fillRect(-2.6, -12.6, 5.2, 4.4); c.fillRect(-0.9, -8.4, 1.8, 4.6); } break;
    case 'sling': c.lineWidth = 2; c.beginPath(); c.moveTo(-10, -9); c.quadraticCurveTo(-3, 10, 5, 5); c.moveTo(-6, -11); c.quadraticCurveTo(8, -6, 6, 3); c.stroke(); circ(c, 5.5, 5, 4.6); break;
    case 'fist': c.beginPath(); c.roundRect(-7.5, -3.5, 15, 11.5, 3.5); c.fill(); for (const q of [-5.4, -1.8, 1.8, 5.4]) circ(c, q, -4.6, 2.5); c.beginPath(); c.ellipse(-8, 2.5, 2.6, 4, 0.2, 0, TAU); c.fill(); c.strokeStyle = dk; c.lineWidth = 1; c.beginPath(); for (const q of [-3.6, 0, 3.6]) { c.moveTo(q, -3); c.lineTo(q, 1); } c.stroke(); break;
    case 'pom': c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(-12, 6, -10, -6, 0, -6); c.bezierCurveTo(10, -6, 12, 6, 0, 12); c.fill(); c.fillStyle = dk; c.beginPath(); c.moveTo(-9.5, -2); c.quadraticCurveTo(0, -14, 9.5, -2); c.quadraticCurveTo(0, -6.5, -9.5, -2); c.fill(); c.fillStyle = col; c.fillRect(-1.1, -12.5, 2.2, 3.6); c.fillStyle = 'rgba(255,255,255,0.35)'; circ(c, -3.6, 2, 2); break;
    case 'hammer': c.rotate(-0.6); c.fillRect(-9, -11, 18, 9); c.fillRect(-1.7, -2, 3.4, 14); break;
    case 'gold': c.lineWidth = 4.4; c.beginPath(); c.arc(0, 0, 7.6, -1.0, Math.PI + 1.0); c.stroke(); circ(c, Math.cos(-1.0) * 7.6, Math.sin(-1.0) * 7.6, 3.3); circ(c, Math.cos(Math.PI + 1.0) * 7.6, Math.sin(Math.PI + 1.0) * 7.6, 3.3); break;
    case 'rune': { poly(c, [[-8, 12], [-10.5, 0], [-8, -10], [0, -12.5], [8.5, -9.5], [10.5, 1], [7.5, 12]]); c.strokeStyle = 'rgba(0,0,0,0.62)'; c.lineWidth = 2.5; c.beginPath();   // 盧恩符石：刻上對應的符文
      for (const st of (RUNES[glyph] || RUNES.raidho).g) { st.forEach((p, i) => i ? c.lineTo(p[0] * 0.92, p[1] * 0.92) : c.moveTo(p[0] * 0.92, p[1] * 0.92)); } c.stroke(); break; }
    case 'dark': poly(c, [[-5.5, 12], [-6.5, -3], [-3.5, -11], [2.5, -12.5], [6.5, -5], [5.5, 12]]); c.strokeStyle = dk; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -8.5); c.lineTo(0, 9.5); for (const q of [[-6, 1], [-3, 1], [0, -1], [3, 1], [6, -1]]) { c.moveTo(q[1] < 0 ? -3.4 : 0, q[0]); c.lineTo(q[1] < 0 ? 0 : 3.4, q[0] - 1); } c.stroke(); break;
    case 'cast': circ(c, 0, 0, 9.5); c.strokeStyle = dk; c.lineWidth = 1.7; c.beginPath(); spiralPath(c, 0, 0, 7, 0.8, 1.6, 0.4, 1); c.stroke(); break;
    case 'heart': c.beginPath(); c.moveTo(0, 10); c.bezierCurveTo(-15, 0, -9, -12, 0, -5); c.bezierCurveTo(9, -12, 15, 0, 0, 10); c.fill(); break;
    case 'key': c.lineWidth = 2; c.beginPath(); c.moveTo(-9, 11); c.quadraticCurveTo(-2, 2, 8, -8); c.moveTo(-3, 3.5); c.lineTo(-7, -3); c.moveTo(1, -1); c.lineTo(8, 2); c.moveTo(3.5, -3.5); c.lineTo(0, -9); c.stroke(); for (const q of [[9, -9.5, 3], [-7.5, -4, 2.6], [9, 2.5, 2.6], [-0.5, -10, 2.6]]) circ(c, q[0], q[1], q[2]); break;
    case 'skull': circ(c, 0, -2, 9); c.fillRect(-5, 4, 10, 7); c.fillStyle = dk; circ(c, -3.6, -2, 2.6); circ(c, 3.6, -2, 2.6); c.fillRect(-0.6, 6, 1.2, 5); c.fillRect(-3.4, 6, 1.2, 5); c.fillRect(2.2, 6, 1.2, 5); break;
    case 'shop': c.beginPath(); c.moveTo(-5, -6); c.quadraticCurveTo(-13, 6, -7, 10); c.lineTo(7, 10); c.quadraticCurveTo(13, 6, 5, -6); c.closePath(); c.fill(); c.fillRect(-5, -10, 10, 3); c.fillStyle = dk; circ(c, 0, 3, 3); break;
    case 'apple': c.beginPath(); c.moveTo(0, -4.6); c.bezierCurveTo(-4, -8.6, -12, -7, -12, 1); c.bezierCurveTo(-12, 8, -6.4, 12, -3.4, 12); c.bezierCurveTo(-1.6, 12, -1, 11, 0, 11); c.bezierCurveTo(1, 11, 1.6, 12, 3.4, 12); c.bezierCurveTo(6.4, 12, 12, 8, 12, 1); c.bezierCurveTo(12, -7, 4, -8.6, 0, -4.6); c.fill(); c.lineWidth = 2; c.beginPath(); c.moveTo(0, -5); c.quadraticCurveTo(0.4, -9.4, 3.8, -11.6); c.stroke(); c.fillStyle = 'rgba(255,255,255,0.45)'; circ(c, -6, 0, 2.4); break;
    case 'fire': c.beginPath(); c.moveTo(1, -13); c.bezierCurveTo(3, -6, 10, -3, 9.4, 4); c.bezierCurveTo(9, 12.6, -9, 12.6, -9.4, 4); c.bezierCurveTo(-9.6, -1, -6, -3, -5.4, -7.4); c.bezierCurveTo(-3, -6, -1.6, -4.6, -1.4, -2.8); c.bezierCurveTo(1, -5.4, 1.6, -9, 1, -13); c.fill(); c.fillStyle = dk; c.beginPath(); c.moveTo(0.4, 0); c.bezierCurveTo(4.6, 4, 4, 9.4, 0, 9.4); c.bezierCurveTo(-4, 9.4, -4.4, 5, 0.4, 0); c.fill(); break;
    case 'paw': for (const q of [[-8.4, -2.4, 2.9], [-3.2, -8, 3.2], [3.2, -8, 3.2], [8.4, -2.4, 2.9]]) circ(c, q[0], q[1], q[2]); c.beginPath(); c.moveTo(0, -2.6); c.bezierCurveTo(5, -2.6, 8, 3.4, 7, 7.6); c.bezierCurveTo(6, 11.4, 2.4, 8.6, 0, 8.6); c.bezierCurveTo(-2.4, 8.6, -6, 11.4, -7, 7.6); c.bezierCurveTo(-8, 3.4, -5, -2.6, 0, -2.6); c.fill(); break;
    case 'heal': c.beginPath(); c.moveTo(0, -12); c.bezierCurveTo(11, 0, 9, 11, 0, 11); c.bezierCurveTo(-9, 11, -11, 0, 0, -12); c.fill(); c.fillStyle = 'rgba(255,255,255,0.4)'; circ(c, -3, 4, 2.2); break;
    case 'special': { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 5 : 12; p.push([Math.cos(a) * r, Math.sin(a) * r]); } poly(c, p); break; }
    case 'boonq': case 'triskele': c.lineWidth = 2.5; c.beginPath(); triskele(c, 0, 0, 11.5, -Math.PI / 2); c.stroke(); break;
    case 'door': c.lineWidth = 3; c.beginPath(); c.moveTo(-7, 11); c.lineTo(-7, -6); c.moveTo(7, 11); c.lineTo(7, -6); c.moveTo(-10, -8); c.lineTo(10, -8); c.stroke(); break;
    case 'dash': c.lineWidth = 3; c.beginPath(); c.moveTo(-9, -8); c.lineTo(-1, 0); c.lineTo(-9, 8); c.moveTo(1, -8); c.lineTo(9, 0); c.lineTo(1, 8); c.stroke(); break;
    case 'hand': c.lineWidth = 3; c.beginPath(); c.moveTo(0, 10); c.lineTo(0, -8); c.moveTo(-7, -1); c.lineTo(0, -9); c.lineTo(7, -1); c.stroke(); break;
    case 'talk': c.beginPath(); c.roundRect(-11.5, -10.5, 23, 15.5, 5.5); c.fill(); poly(c, [[-5, 3.5], [3, 3.5], [-7, 12]]); c.fillStyle = dk; for (const q of [-5.4, 0, 5.4]) circ(c, q, -2.8, 1.9); break;
    case 'book': poly(c, [[-0.8, -6], [-12, -9.5], [-12, 7.5], [-0.8, 11]]); poly(c, [[0.8, -6], [12, -9.5], [12, 7.5], [0.8, 11]]); c.strokeStyle = dk; c.lineWidth = 1.5; c.beginPath(); for (const s of [-1, 1]) for (const q of [-3.4, 0.6, 4.6]) { c.moveTo(s * 3.4, q + 0.6); c.lineTo(s * 9.4, q - 1.4); } c.stroke(); break;
    case 'anvil': poly(c, [[-12.5, -8.5], [8, -8.5], [13, -6.5], [8, -1.5], [3.4, 0], [3.4, 4.5], [8.5, 10.5], [-8.5, 10.5], [-3.4, 4.5], [-3.4, 0], [-9, -2.5]]); break;
    case 'stone': poly(c, [[-7.5, 12], [-8.5, -3], [-4, -11], [3, -12.5], [8.5, -5], [8, 12]]); c.strokeStyle = dk; c.lineWidth = 1.7; c.beginPath(); spiralPath(c, 0, -3.4, 5, 0.8, 1.5, 0.4, 1); c.stroke(); c.beginPath(); c.moveTo(-5.4, 6); c.lineTo(5.4, 4.4); c.moveTo(-5.4, 9); c.lineTo(5.4, 7.6); c.stroke(); break;
    case 'pause': c.fillRect(-6, -8, 4, 16); c.fillRect(2, -8, 4, 16); break;
    case 'cauldron': c.beginPath(); c.moveTo(-10, -2); c.bezierCurveTo(-11, 12, 11, 12, 10, -2); c.closePath(); c.fill(); c.fillRect(-11.5, -5, 23, 3.4); c.fillRect(-8, 8, 2.6, 4.5); c.fillRect(5.4, 8, 2.6, 4.5); c.lineWidth = 1.7; c.beginPath(); spiralPath(c, 0, -9.5, 3.2, 0.5, 1, 0, 1); c.stroke(); break;
  }
  c.restore();
}
const _iconCache = {};
function iconURL(type, col, size = 72) {
  const k = type + col + size; if (_iconCache[k]) return _iconCache[k];
  const c = document.createElement('canvas'); c.width = c.height = size; drawIcon(c.getContext('2d'), type, size / 2, size / 2, size * 0.78, col);
  return _iconCache[k] = c.toDataURL();
}

/* 地板圖樣（地面座標，寬 W、高 H）：石板、裂紋、中央三螺旋、繩結飾邊。2D 模式直接畫，3D 模式當地板貼圖 */
function paintFloor(x, room, pal) {
  const W = room.W, H = room.H;
  x.fillStyle = pal.grout; x.fillRect(0, 0, W, H);
  const T = 90, skip = new Set();
  for (let i = 0; i < W / T; i++) for (let j = 0; j < H / T; j++) {
    if (skip.has(i + ',' + j)) continue;
    const big = Math.random() < 0.16 && (i + 2) * T <= W, w = big ? T * 2 : T;
    x.globalAlpha = 0.72 + Math.random() * 0.28; x.fillStyle = Math.random() < 0.5 ? pal.tileA : pal.tileB; x.beginPath(); x.roundRect(i * T + 2.5, j * T + 2.5, w - 5, T - 5, 7); x.fill();
    if (big) skip.add((i + 1) + ',' + j);
    if (Math.random() < 0.14) { x.globalAlpha = 0.2; x.fillStyle = '#000'; x.fillRect(i * T + 3, j * T + 3, T - 6, T - 6); }
    if (Math.random() < 0.12) { x.globalAlpha = 0.55; x.strokeStyle = pal.grout; x.lineWidth = 2; x.beginPath(); let px = i * T + rand(10, 80), py = j * T + rand(5, 20); x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += rand(-18, 18); py += rand(10, 20); x.lineTo(px, py); } x.stroke(); }
    if (Math.random() < 0.07) { x.globalAlpha = 0.3; x.strokeStyle = pal.trim; x.lineWidth = 2.5; x.beginPath(); spiralPath(x, i * T + T / 2, j * T + T / 2, 26, 3, 2.2, rand(TAU), Math.random() < 0.5 ? 1 : -1); x.stroke(); }
    if (Math.random() < 0.05) { x.globalAlpha = 0.35; x.fillStyle = pal.moss; x.beginPath(); x.ellipse(i * T + rand(20, 70), j * T + rand(20, 70), rand(10, 22), rand(6, 12), rand(3), 0, TAU); x.fill(); }
  }
  // 中央三螺旋與同心環
  const er = Math.min(W, H) * 0.2, cx = W / 2, cy = H / 2;
  x.globalAlpha = 0.34; x.strokeStyle = pal.trim; x.lineWidth = 7; x.beginPath(); triskele(x, cx, cy, er * 0.92, rand(TAU)); x.stroke();
  x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, er * 1.08, 0, TAU); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, er * 1.2, 0, TAU); x.stroke();
  x.fillStyle = pal.trim; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; x.beginPath(); x.arc(cx + Math.cos(a) * er * 1.14, cy + Math.sin(a) * er * 1.14, 2.6, 0, TAU); x.fill(); }
  // 繩結飾邊（兩股交纏）
  x.globalAlpha = 0.38; x.lineWidth = 3.2;
  const braid = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, n = Math.round(L / 46) * 2, st = L / n; for (const ph of [0, Math.PI]) { x.beginPath(); for (let i = 0; i <= n * 4; i++) { const d = i / 4 * st, o = Math.sin(i / 4 * Math.PI + ph) * 7; i ? x.lineTo(x0 + ux * d - uy * o, y0 + uy * d + ux * o) : x.moveTo(x0 - uy * o, y0 + ux * o); } x.stroke(); } };
  braid(22, 22, W - 22, 22); braid(22, H - 22, W - 22, H - 22); braid(22, 22, 22, H - 22); braid(W - 22, 22, W - 22, H - 22);
  x.globalAlpha = 1;
  let g = x.createRadialGradient(cx, cy, Math.min(W, H) * 0.25, cx, cy, Math.max(W, H) * 0.78); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.6)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (const l of room.lava) { x.fillStyle = '#1a0805'; x.beginPath(); x.arc(l.x, l.y, l.r + 8, 0, TAU); x.fill(); }
}
/* ===== 房間預繪：巨石長廊（石板地、三螺旋、繩結飾邊、刻紋立石牆） ===== */
function buildRoomCanvas(room) {
  room.cv3d = false; if (PX.on) return PX.buildRoom(room);   // 像素風：圖塊拼成的房間
  if (GFX.on && GFX.buildRoom(room)) return;   // 3D 模式：由 gfx3d.js 算出底圖
  const RS = G.RS, W = room.W, H = room.H, pal = roomPal(room), mar = 40, ledge = 80;
  const minX = -H * ISO_A, maxX = W * ISO_A, maxY = (W + H) * ISO_B;
  const c = document.createElement('canvas'); c.width = Math.ceil((maxX - minX + mar * 2) * RS); c.height = Math.ceil((maxY + WALL_H + mar * 2 + ledge + 20) * RS);
  const x = c.getContext('2d'), ox = -minX + mar, oy = WALL_H + mar + 20;
  room.cv = c; room.cvOx = ox; room.cvOy = oy; room.cvRS = RS;
  const scr = () => x.setTransform(RS, 0, 0, RS, ox * RS, oy * RS), gnd = () => x.setTransform(RS * ISO_A, RS * ISO_B, -RS * ISO_A, RS * ISO_B, ox * RS, oy * RS);
  const A = [isoX(0, H), isoY(0, H)], B = [isoX(W, H), isoY(W, H)], C = [isoX(W, 0), isoY(W, 0)], O = [0, 0];
  x.lineCap = 'round'; x.lineJoin = 'round';
  scr();
  for (let i = 0; i < 8; i++) { const y0 = i * ledge / 8, y1 = y0 + ledge / 8 + 1; x.globalAlpha = (1 - i / 8) * 0.95; x.fillStyle = i === 0 ? pal.wall0 : pal.wall1; poly(x, [[A[0], A[1] + y0], [B[0], B[1] + y0], [C[0], C[1] + y0], [C[0], C[1] + y1], [B[0], B[1] + y1], [A[0], A[1] + y1]]); }
  x.globalAlpha = 1;
  gnd(); paintFloor(x, room, pal);
  // 後牆：並排的巨石立板，部分刻有螺旋、菱格與鋸齒紋
  scr();
  const wall = (p0, p1, dark) => {
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux = (p1[0] - p0[0]) / len, uy = (p1[1] - p0[1]) / len;
    x.fillStyle = pal.wall1; poly(x, [p0, p1, [p1[0], p1[1] - WALL_H + 22], [p0[0], p0[1] - WALL_H + 22]]);
    for (let d = 0; d < len;) {
      const w = Math.min(len - d, rand(58, 118)), h = WALL_H - 16 + rand(0, 28), a = [p0[0] + ux * d, p0[1] + uy * d], b = [p0[0] + ux * (d + w), p0[1] + uy * (d + w)], sl = rand(-5, 5);
      x.fillStyle = pal.wall0; poly(x, [a, b, [b[0] - ux * 3, b[1] - uy * 3 - h + sl], [a[0] + ux * 3, a[1] + uy * 3 - h - sl]]);
      x.globalAlpha = rand(0.03, 0.2); x.fillStyle = Math.random() < 0.55 ? '#000' : '#fff'; poly(x, [a, b, [b[0] - ux * 3, b[1] - uy * 3 - h + sl], [a[0] + ux * 3, a[1] + uy * 3 - h - sl]]);
      x.globalAlpha = 0.45; x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); x.moveTo(b[0], b[1]); x.lineTo(b[0] - ux * 3, b[1] - uy * 3 - h + sl); x.stroke();
      x.globalAlpha = 0.55; x.strokeStyle = shade(pal.wall0, 0.35); x.lineWidth = 2; x.beginPath(); x.moveTo(a[0] + ux * 4, a[1] + uy * 4 - h - sl + 1); x.lineTo(b[0] - ux * 4, b[1] - uy * 4 - h + sl + 1); x.stroke();
      if (w > 70 && Math.random() < 0.6) {
        x.save(); x.transform(ux, uy, 0, -1, a[0], a[1]); x.globalAlpha = 0.5; x.strokeStyle = pal.trim; x.lineWidth = 2.4; x.beginPath(); const k = Math.random();
        if (k < 0.45) { spiralPath(x, w * 0.36, h * 0.56, w * 0.2, 2, 2.4, rand(TAU), 1); spiralPath(x, w * 0.68, h * 0.42, w * 0.15, 2, 2, rand(TAU), -1); }
        else if (k < 0.75) { for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) { const lx = w * 0.3 + q * w * 0.36, ly = h * 0.28 + r * h * 0.2, s = w * 0.14; x.moveTo(lx, ly - s); x.lineTo(lx + s, ly); x.lineTo(lx, ly + s); x.lineTo(lx - s, ly); x.closePath(); } }
        else { for (let r = 0; r < 3; r++) { x.moveTo(w * 0.14, h * (0.3 + r * 0.16)); for (let q = 1; q <= 6; q++) x.lineTo(w * 0.14 + q * w * 0.12, h * (0.3 + r * 0.16) + (q % 2 ? 9 : 0)); } }
        x.stroke(); x.restore();
      }
      if (Math.random() < 0.4) { x.globalAlpha = 0.5; x.fillStyle = pal.moss; x.beginPath(); x.ellipse(a[0] + ux * w * 0.5, a[1] + uy * w * 0.5 - rand(6, 30), w * 0.3, 5, Math.atan2(uy, ux), 0, TAU); x.fill(); }
      x.globalAlpha = 1; d += w;
    }
    x.globalAlpha = dark; x.fillStyle = '#000'; poly(x, [p0, p1, [p1[0], p1[1] - WALL_H - 16], [p0[0], p0[1] - WALL_H - 16]]);
    x.globalAlpha = 0.4; poly(x, [p0, p1, [p1[0], p1[1] - 34], [p0[0], p0[1] - 34]]); x.globalAlpha = 1;
  };
  wall(A, O, 0.3); wall(O, C, 0.04);
  // 轉角巨石
  for (const p of [O, A, C]) { const gg = x.createLinearGradient(p[0] - 17, 0, p[0] + 17, 0); gg.addColorStop(0, shade(pal.stone, 0.12)); gg.addColorStop(1, shade(pal.stone, -0.5)); x.fillStyle = gg; poly(x, [[p[0] - 16, p[1] + 5], [p[0] + 16, p[1] + 5], [p[0] + 12, p[1] - WALL_H - 26], [p[0] - 3, p[1] - WALL_H - 38], [p[0] - 13, p[1] - WALL_H - 22]]); x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 1.5; x.stroke(); x.globalAlpha = 0.6; x.strokeStyle = pal.trim; x.lineWidth = 2.2; x.beginPath(); spiralPath(x, p[0], p[1] - WALL_H * 0.6, 10, 1.5, 2.2, 0, 1); x.stroke(); x.globalAlpha = 1; }
}

/* ===== 背景 ===== */
const MOTES = []; for (let i = 0; i < 46; i++) MOTES.push({ x: Math.random(), y: Math.random(), s: rand(0.6, 2.4), v: rand(0.01, 0.045), p: rand(TAU) });
function drawBackground() {
  const b = G.state === 'play' && G.room ? G.room.biome : -1, pal = b >= 0 ? roomPal(G.room) : { void0: '#030807', void1: '#0f3a2a', ember: '#b8ffd8' };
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

/* ===== 門（三石牌坊）與壁火 ===== */
function doorPts(d) {
  const hw = 50, a = d.wall === 'y' ? [d.p - hw, 0] : [0, d.p + hw], b = d.wall === 'y' ? [d.p + hw, 0] : [0, d.p - hw];
  return { ax: sX(a[0], a[1]), ay: sY(a[0], a[1]), bx: sX(b[0], b[1]), by: sY(b[0], b[1]) };
}
function drawDoor(d, pal, t) {
  const c = ctx, p = doorPts(d), Z = G.Z, h = 116 * Z, col = d.reward ? rewardColor(d.reward) : pal.trim;
  const L = Math.hypot(p.bx - p.ax, p.by - p.ay), ux = (p.bx - p.ax) / L, uy = (p.by - p.ay) / L, jw = 15 * Z;
  const ia = [p.ax + ux * jw, p.ay + uy * jw], ib = [p.bx - ux * jw, p.by - uy * jw];
  setScreen(); c.lineJoin = 'round';
  c.fillStyle = '#050308'; poly(c, [ia, ib, [ib[0], ib[1] - h], [ia[0], ia[1] - h]]);
  if (d.glow > 0.02) {
    const g = c.createLinearGradient(0, Math.min(p.ay, p.by) - h, 0, Math.max(p.ay, p.by)); g.addColorStop(0, rgba(col, 0.12 * d.glow)); g.addColorStop(1, rgba(col, (0.62 + Math.sin(t * 3) * 0.1) * d.glow));
    c.fillStyle = g; poly(c, [ia, ib, [ib[0], ib[1] - h], [ia[0], ia[1] - h]]);
    c.strokeStyle = rgba('#ffffff', 0.25 * d.glow); c.lineWidth = 1.5 * Z; for (let i = 0; i < 3; i++) { const k = (t * 0.25 + i / 3) % 1, mx = lerp(ia[0], ib[0], 0.5), my = lerp(ia[1], ib[1], 0.5) - h * (0.15 + k * 0.7); c.globalAlpha = (1 - k) * d.glow; c.beginPath(); spiralPath(c, mx, my, 9 * Z, 1, 1.5, t + i * 2, 1); c.stroke(); } c.globalAlpha = 1;
  }
  if (!d.open) { c.fillStyle = shade(pal.wall1, 0.06); poly(c, [ia, ib, [ib[0], ib[1] - h], [ia[0], ia[1] - h]]); c.strokeStyle = rgba(pal.trim, 0.3); c.lineWidth = 2 * Z; c.beginPath(); spiralPath(c, (ia[0] + ib[0]) / 2, (ia[1] + ib[1]) / 2 - h * 0.5, 20 * Z, 2, 2.6, 1, 1); c.stroke(); }
  // 兩根門柱與橫楣
  const stone = (pts, k) => { const g = c.createLinearGradient(pts[0][0], 0, pts[1][0] + 0.01, 0); g.addColorStop(0, shade(pal.stone, 0.16 + k)); g.addColorStop(1, shade(pal.stone, -0.3 + k)); c.fillStyle = g; poly(c, pts); c.strokeStyle = 'rgba(8,5,12,0.75)'; c.lineWidth = 1.4 * Z; c.stroke(); };
  stone([[p.ax - ux * 3 * Z, p.ay - uy * 3 * Z], ia, [ia[0] - ux * 2 * Z, ia[1] - h - 4 * Z], [p.ax, p.ay - h - 8 * Z]], 0);
  stone([ib, [p.bx + ux * 3 * Z, p.by + uy * 3 * Z], [p.bx, p.by - h - 6 * Z], [ib[0] + ux * 2 * Z, ib[1] - h - 4 * Z]], -0.08);
  const la = [p.ax - ux * 9 * Z, p.ay - uy * 9 * Z - h - 3 * Z], lb = [p.bx + ux * 9 * Z, p.by + uy * 9 * Z - h - 3 * Z];
  stone([la, lb, [lb[0] - ux * 3 * Z, lb[1] - 24 * Z], [la[0] + ux * 4 * Z, la[1] - 21 * Z]], 0.06);
  const mx = (la[0] + lb[0]) / 2, my = (la[1] + lb[1]) / 2 - 11 * Z;
  c.strokeStyle = d.open ? col : rgba(pal.trim, 0.5); c.lineWidth = 1.8 * Z; c.beginPath(); triskele(c, mx, my, 8 * Z, t * (d.open ? 0.6 : 0)); c.stroke();
  if (d.open) { c.globalCompositeOperation = 'lighter'; glow(c, mx, my, 30 * Z, col, 0.5); c.globalCompositeOperation = 'source-over'; }
  if (d.open && d.reward) {
    const iy = my - 46 * Z + Math.sin(t * 2.4) * 4, s = 46 * Z;
    c.globalCompositeOperation = 'lighter'; glow(c, mx, iy, s * 1.3, col, 0.55); c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(8,5,14,0.85)'; circ(c, mx, iy, s * 0.62); c.strokeStyle = d.elite ? '#ff5a4a' : col; c.lineWidth = 2.5 * Z; c.beginPath(); c.arc(mx, iy, s * 0.62, 0, TAU); c.stroke();
    drawIcon(c, rewardIcon(d.reward), mx, iy, s * 0.78, col);
    if (d.elite) { c.fillStyle = '#12060a'; circ(c, mx + s * 0.5, iy - s * 0.48, s * 0.27); drawIcon(c, 'skull', mx + s * 0.5, iy - s * 0.48, s * 0.36, '#ff5a4a'); }
  }
}
function drawTorch(tc, pal, t) {
  const g3 = G.room.cv3d, off = g3 ? 25 : 0, wx = tc.wall === 'y' ? tc.p : off, wy = tc.wall === 'y' ? off : tc.p, x = sX(wx, wy), y = sY(wx, wy, g3 ? 99 : 92), c = ctx, Z = G.Z;
  setScreen(); if (!g3) { c.fillStyle = '#1a1414'; c.fillRect(x - 3 * Z, y, 6 * Z, 16 * Z); poly(c, [[x - 8 * Z, y], [x + 8 * Z, y], [x + 5 * Z, y + 7 * Z], [x - 5 * Z, y + 7 * Z]]); }   // 3D 模式的火把座已經算進底圖
  c.globalCompositeOperation = 'lighter'; glow(c, x, y - 8 * Z, (70 + Math.sin(t * 9 + tc.p) * 8) * Z, pal.glow, g3 ? 0.3 : 0.42);
  for (let i = 0; i < 3; i++) { const fh = (16 + Math.sin(t * 12 + i * 2 + tc.p) * 5) * Z, fx = x + (i - 1) * 3.5 * Z; c.fillStyle = i === 1 ? '#fff3c0' : pal.glow; c.beginPath(); c.moveTo(fx - 4 * Z, y); c.quadraticCurveTo(fx, y - fh * 0.5, fx + Math.sin(t * 8 + i) * 2 * Z, y - fh); c.quadraticCurveTo(fx + 3 * Z, y - fh * 0.4, fx + 4 * Z, y); c.fill(); }
  c.globalCompositeOperation = 'source-over';
}

/* ===== 地面層 ===== */
function drawTele(t) {                                     // 預警：底色＋轉動的虛線外框＋由內往外長的填色（前緣發亮），最後兩成時間閃爍
  if (t.art) return;                                         // 這一招自己畫預警
  const c = ctx, k = clamp(t.t / t.delay, 0, 1), col = t.color || (t.from === 'p' ? '#ffe066' : '#ff4a3a'), a = t.visual ? 0.7 : 1, tt = G.t, late = k > 0.78 && !t.visual, bl = late ? (Math.sin(tt * 42) > 0 ? 1 : 0.5) : 1, hot = mixHex(col, '#ffffff', 0.55);
  const dashed = (fn, w) => { c.setLineDash([14, 9]); c.lineDashOffset = -tt * 46; c.strokeStyle = rgba(col, 0.85 * a * bl); c.lineWidth = w; c.beginPath(); fn(); c.stroke(); c.setLineDash([]); };
  if (t.type === 'circle') {
    c.fillStyle = rgba(col, (late ? 0.2 : 0.1) * a); circ(c, t.x, t.y, t.r); dashed(() => c.arc(t.x, t.y, t.r, 0, TAU), 3);
    const g = c.createRadialGradient(t.x, t.y, 0, t.x, t.y, Math.max(1, t.r * k)); g.addColorStop(0, rgba(col, 0.08 * a)); g.addColorStop(1, rgba(col, 0.42 * a)); c.fillStyle = g; circ(c, t.x, t.y, t.r * k);
    c.strokeStyle = rgba(hot, 0.9 * a); c.lineWidth = 2.5; c.beginPath(); c.arc(t.x, t.y, t.r * k, 0, TAU); c.stroke();
  } else if (t.type === 'ring') {
    c.fillStyle = rgba(col, (late ? 0.2 : 0.1) * a); c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.arc(t.x, t.y, t.r0, 0, TAU, true); c.fill();
    dashed(() => c.arc(t.x, t.y, t.r, 0, TAU), 3); dashed(() => c.arc(t.x, t.y, Math.max(1, t.r0), 0, TAU), 2);
    const rr = lerp(t.r0, t.r, k); c.fillStyle = rgba(col, 0.34 * a); c.beginPath(); c.arc(t.x, t.y, rr, 0, TAU); c.arc(t.x, t.y, t.r0, 0, TAU, true); c.fill();
    c.strokeStyle = rgba(hot, 0.9 * a); c.lineWidth = 2.5; c.beginPath(); c.arc(t.x, t.y, rr, 0, TAU); c.stroke();
  } else if (t.type === 'cone') {
    const sec = r => { c.beginPath(); c.moveTo(t.x, t.y); c.arc(t.x, t.y, r, t.ang - t.half, t.ang + t.half); c.closePath(); };
    c.fillStyle = rgba(col, (late ? 0.2 : 0.1) * a); sec(t.r); c.fill(); c.strokeStyle = rgba(col, 0.7 * a * bl); c.lineWidth = 2.5; c.stroke(); dashed(() => c.arc(t.x, t.y, t.r, t.ang - t.half, t.ang + t.half), 3);
    c.fillStyle = rgba(col, 0.34 * a); sec(t.r * k); c.fill(); c.strokeStyle = rgba(hot, 0.9 * a); c.lineWidth = 2.5; c.beginPath(); c.arc(t.x, t.y, t.r * k, t.ang - t.half, t.ang + t.half); c.stroke();
  } else if (t.type === 'line') {
    c.save(); c.translate(t.x, t.y); c.rotate(t.ang); const hw = t.w / 2;
    c.fillStyle = rgba(col, (late ? 0.18 : 0.1) * a); c.fillRect(0, -hw, t.len, t.w); c.strokeStyle = rgba(col, 0.75 * a * bl); c.lineWidth = 2; c.strokeRect(0, -hw, t.len, t.w);
    if (t.visual) { c.strokeStyle = rgba(hot, 0.6 * a); c.lineWidth = 3; const step = 54, off = (tt * 260) % step; for (let x = off; x < t.len - 10; x += step) { c.beginPath(); c.moveTo(x - 10, -hw * 0.55); c.lineTo(x + 6, 0); c.lineTo(x - 10, hw * 0.55); c.stroke(); } }   // 衝撞路線：沿方向流動的箭頭
    c.fillStyle = rgba(col, 0.36 * a); c.fillRect(0, -hw * k, t.len, t.w * k); c.fillStyle = rgba(hot, 0.85 * a); c.fillRect(0, -hw * k - 1, t.len, 2); c.fillRect(0, hw * k - 1, t.len, 2);
    if (t.beam && late) { c.fillStyle = rgba('#ffffff', 0.5 * bl); c.fillRect(0, -1.5, t.len, 3); }
    c.restore();
  }
}
function drawGround(t) {
  const c = ctx, room = G.room, P = G.P;
  setGround();
  // 門前光
  for (const d of room.doors) if (d.glow > 0.02) { c.globalCompositeOperation = 'lighter'; glow(c, d.ix, d.iy, 150, rewardColor(d.reward), 0.28 * d.glow); c.globalCompositeOperation = 'source-over'; }
  // 熔岩
  const lavaDraw = (l, a) => {
    if (PX.on) return POOL.draw(c, l, a, l.ghost ? 'ghost' : 'lava');
    if (l.ghost) {                                           // 鬼火：地上一片暗綠，上面竄著幾簇火苗
      c.fillStyle = rgba('#14402a', 0.5 * a); circ(c, l.x, l.y, l.r); c.fillStyle = rgba('#3fae5a', 0.32 * a); circ(c, l.x, l.y, l.r * 0.72);
      for (let i = 0; i < 5; i++) { const an = i * 2.51 + l.x * 0.1, x = l.x + Math.cos(an) * l.r * 0.55, y = l.y + Math.sin(an) * l.r * 0.5 + 8, h = l.r * (0.62 + Math.sin(t * 11 + i * 2.3 + l.y) * 0.24), w = l.r * 0.17; for (const [k, col] of [[1, '#3fae5a'], [0.66, '#8dff9a'], [0.32, '#f0ffe8']]) { c.fillStyle = rgba(col, a); c.beginPath(); c.moveTo(x - w * k, y); c.quadraticCurveTo(x - w * k, y - h * k * 0.5, x + Math.sin(t * 9 + i) * 4, y - h * k); c.quadraticCurveTo(x + w * k, y - h * k * 0.5, x + w * k, y); c.fill(); } }
      return;
    }
    const C = ['#ffd76a', '#ff6a1a', '#7a1505', '#fff3c0', '#ff6a1a'], g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r); g.addColorStop(0, rgba(C[0], a)); g.addColorStop(0.55, rgba(C[1], a)); g.addColorStop(1, rgba(C[2], a));
    c.fillStyle = g; c.beginPath(); for (let i = 0; i <= 24; i++) { const an = i / 24 * TAU, rr = l.r * (1 + Math.sin(an * 5 + t * 1.5 + l.x) * 0.045); i ? c.lineTo(l.x + Math.cos(an) * rr, l.y + Math.sin(an) * rr) : c.moveTo(l.x + Math.cos(an) * rr, l.y + Math.sin(an) * rr); } c.fill();
    c.fillStyle = rgba(C[3], 0.5 * a); for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i * 0.37 + l.x * 0.01) % 1; c.beginPath(); c.arc(l.x + Math.cos(i * 2.2 + l.y) * l.r * 0.5, l.y + Math.sin(i * 2.9 + l.x) * l.r * 0.5, 2 + k * 7, 0, TAU); c.globalAlpha = 1 - k; c.fill(); } c.globalAlpha = 1;
    c.globalCompositeOperation = 'lighter'; glow(c, l.x, l.y, l.r * 1.7, C[4], 0.22 * a); c.globalCompositeOperation = 'source-over';
  };
  for (const l of room.lava) lavaDraw(l, 1);
  for (const z of G.zones) {
    const a = Math.min(1, z.t * 4, (z.dur - z.t) * 2);
    if (z.kind === 'lava') lavaDraw(z, a);
    else if (z.kind === 'bog') { if (z.hide) continue; if (PX.on) { POOL.draw(c, z, a, 'bog'); continue; } c.fillStyle = rgba('#3a2a4a', 0.55 * a); circ(c, z.x, z.y, z.r); c.strokeStyle = rgba('#8a6ab0', 0.6 * a); c.lineWidth = 3; c.beginPath(); c.arc(z.x, z.y, z.r * 0.92, 0, TAU); c.stroke(); c.fillStyle = rgba('#b89ad8', 0.5 * a); for (let i = 0; i < 5; i++) { const k = (t * 0.6 + i * 0.21) % 1, an = i * 2.4 + z.x; circ(c, z.x + Math.cos(an) * z.r * 0.5, z.y + Math.sin(an) * z.r * 0.5, 4 + k * 6); } }   // 卡爾曼的枯萎之地：會讓人變慢
    else if (!PX.on) { c.save(); c.translate(z.x, z.y); c.rotate(t * 9); c.strokeStyle = rgba(GODS.morrigan.color, 0.8 * a); c.lineWidth = 4; for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.beginPath(); c.arc(0, 0, z.r * 0.72, 0, 1.0); c.stroke(); } c.fillStyle = rgba(GODS.morrigan.color, 0.14 * a); circ(c, 0, 0, z.r); c.restore(); }
  }
  if (!PX.on) for (const p of G.projs) if (p.kind === 'rift') { c.save(); c.translate(p.x, p.y); c.rotate(t * 11); c.strokeStyle = rgba(p.color, 0.85); c.lineWidth = 5; for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.beginPath(); c.arc(0, 0, p.r * 0.7, 0, 1.3); c.stroke(); } c.fillStyle = rgba(p.color, 0.16); circ(c, 0, 0, p.r); c.restore(); }
  // 召喚陣
  for (const e of G.enemies) if (e.state === 'spawn') {
    if (PX.on && !e.boss && !e.mini) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const ok = CL.spawnGround(c, e, t); c.restore(); if (ok) continue; }
    const k = 1 - e.st / (e.boss ? 1.5 : 0.75), col = e.boss ? '#ff4a3a' : e.elite ? '#ffd76a' : '#58e0b0', r = e.r * 1.8;
    c.save(); c.translate(e.x, e.y); c.rotate(t * 2); c.strokeStyle = rgba(col, 0.9); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, TAU * clamp(k * 1.3, 0, 1)); c.stroke(); c.lineWidth = 1.5; c.beginPath(); triskele(c, 0, 0, r * 0.92, 0); c.stroke(); c.fillStyle = rgba(col, 0.2 * k); circ(c, 0, 0, r); c.restore();
  }
  for (const tl of G.teles) drawTele(tl);
  // 首領雷射
  for (const e of G.enemies) if (e.lasers) {
    const L = e.lasers, warm = L.warm > 0;
    for (let k = 0; k < L.n; k++) { c.save(); c.translate(e.x, e.y); c.rotate(L.ang + k * TAU / L.n); if (warm) { c.fillStyle = rgba('#ff7a3a', 0.3 + 0.2 * Math.sin(t * 20)); c.fillRect(0, -3, L.len, 6); } else { c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba('#ff3a0a', 0.5); c.fillRect(0, -L.w / 2 - 8, L.len, L.w + 16); c.fillStyle = '#fff0c8'; c.fillRect(0, -L.w / 4, L.len, L.w / 2); c.globalCompositeOperation = 'source-over'; } c.restore(); }
  }
  // 爆炸：地上留一圈焦痕、一閃白光、一道往外擴的衝擊波
  for (const bm of G.booms || []) {
    const k = bm.t / bm.dur, sk = Math.min(1, bm.t / 1.4);
    c.fillStyle = rgba('#120808', 0.35 * (1 - sk)); circ(c, bm.x, bm.y, bm.r * 0.9);
    if (k < 1) { c.globalCompositeOperation = 'lighter'; const f = Math.pow(1 - k, 3); glow(c, bm.x, bm.y, bm.r * 1.4, bm.color, 0.85 * f); c.fillStyle = rgba('#ffffff', 0.55 * f); circ(c, bm.x, bm.y, bm.r * (0.35 + k * 0.4)); c.globalCompositeOperation = 'source-over';
      c.strokeStyle = rgba(mixHex(bm.color, '#ffffff', 0.4), 0.95 * (1 - k)); c.lineWidth = 12 * (1 - k) + 1.5; c.beginPath(); c.arc(bm.x, bm.y, bm.r * (0.55 + k * 0.75), 0, TAU); c.stroke(); }
  }
  // 特效環
  const gco = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over';   // 地裂是暗色，不能用疊加模式
  for (const k of G.cracks || []) {                        // 跳砸落地留下的地裂
    const a = 1 - Math.pow(k.t / k.dur, 2); c.strokeStyle = rgba('#1a120c', 0.55 * a); c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) { let rs = k.seed + i * 7.3, an = i / 8 * TAU + Math.sin(rs) * 0.3, px = k.x, py = k.y; c.beginPath(); c.moveTo(px, py); const L = k.r * (0.55 + 0.45 * Math.abs(Math.sin(rs * 1.7)));
      for (let j = 1; j <= 3; j++) { an += Math.sin(rs * j) * 0.35; px = k.x + Math.cos(an) * L * j / 3; py = k.y + Math.sin(an) * L * j / 3; c.lineTo(px, py); } c.stroke(); }
    c.fillStyle = rgba('#1a120c', 0.25 * a); c.beginPath(); c.ellipse(k.x, k.y, k.r * 0.32, k.r * 0.32, 0, 0, TAU); c.fill();
  }
  c.globalCompositeOperation = gco;
  for (const e of G.enemies) if (e.dashing) {              // 衝刺的速度線
    const ang = Math.atan2(e.dy || 0, e.dx || 1), cs = Math.cos(ang), sn = Math.sin(ang); c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const off = (i - 2) * e.r * 0.42, L = e.r * (1.6 + ((i * 7 + Math.floor(G.t * 30)) % 5) * 0.45), sx = e.x - cs * e.r * 0.9 - sn * off, sy = e.y - sn * e.r * 0.9 + cs * off;
      c.strokeStyle = rgba('#ffffff', 0.5 - Math.abs(i - 2) * 0.12); c.lineWidth = i === 2 ? 4 : 2.5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - cs * L, sy - sn * L); c.stroke(); }
  }
  for (const r of G.rings) { const k = r.t / r.dur, rr = r.r * (0.35 + 0.65 * k); if (r.fill) { c.fillStyle = rgba(r.color, 0.3 * (1 - k)); circ(c, r.x, r.y, rr); } c.strokeStyle = rgba(r.color, 1 - k); c.lineWidth = 6 * (1 - k) + 1; c.beginPath(); c.arc(r.x, r.y, rr, 0, TAU); c.stroke(); }
  // 互動圈
  if (G.interact) { const it = G.interact; c.strokeStyle = rgba('#ffffff', 0.5 + 0.3 * Math.sin(t * 5)); c.lineWidth = 3; c.setLineDash([14, 10]); c.lineDashOffset = -t * 30; c.beginPath(); c.arc(it.x, it.y, 46, 0, TAU); c.stroke(); c.setLineDash([]); }
  // 首領腳下的氣場
  for (const e of G.enemies) if (e.boss && e.state !== 'spawn') { const bc = e.kind === 'dullahan' ? '#b8ff7a' : e.kind === 'queen' ? (e.phase ? '#c9a8ff' : '#9ff5d0') : e.kind === 'beowulf' ? '#9cc4ff' : e.kind === 'cethlenn' ? (e.phase ? '#c9a8ff' : '#8fe6d6') : e.kind === 'crom' ? '#ff8a2a' : e.form && e.def.color || '#ff5a1a'; c.globalCompositeOperation = 'lighter'; glow(c, e.x, e.y, e.r * 5.5, bc, (0.2 + 0.06 * Math.sin(t * 4)) * e.alpha); c.globalCompositeOperation = 'source-over'; }
  // 投影：主光在左上，影子落向右下
  const blob = !(GFX.on && GFX.shadows) && !PX.on;   // 3D 模式有即時陰影，不畫假影子
  const shadow = (x, y, r, a = 1, len = 1.4) => { if (!blob) return; c.fillStyle = `rgba(0,0,0,${0.3 * a})`; ell(c, x + r * 0.5 * len, y + r * 0.04, r * len, r * 0.88); c.fillStyle = `rgba(0,0,0,${0.24 * a})`; circ(c, x, y, r * 0.72); };
  for (const p of room.pillars) shadow(p.x, p.y, p.r, 1, 2.3);
  for (const o of room.objs) if (o.kind !== 'npctalk') shadow(o.x, o.y, o.r, 1, 1.8);
  for (const e of G.enemies) { if (e.state === 'spawn' || e.hidden) continue; shadow(e.x, e.y, e.r * (e.kind === 'dullahan' ? 1.25 : 0.95), e.alpha, e.boss ? 1.7 : 1.45); if (e.segs) for (const s of e.segs) shadow(s.x, s.y, s.r * 0.9, 1, 1.3); }
  c.fillStyle = 'rgba(0,0,0,0.3)';
  for (const p of G.projs) if (p.kind !== 'rift') circ(c, p.x, p.y, p.r * 0.7);
  for (const l of G.lobs) { const k = l.t / l.dur; circ(c, lerp(l.x0, l.x1, k), lerp(l.y0, l.y1, k), 8); }
  if (!P.dead) {
    shadow(P.x, P.y, P.r, 1, 1.45);
    c.globalCompositeOperation = 'lighter'; glow(c, P.x, P.y, 210, '#ffb890', 0.11); c.globalCompositeOperation = 'source-over';
    // 瞄準指示
    c.save(); c.translate(P.x, P.y); c.rotate(P.aim); c.fillStyle = 'rgba(255,240,220,0.55)'; poly(c, [[40, -9], [56, 0], [40, 9], [45, 0]]);
    c.strokeStyle = 'rgba(255,240,220,0.22)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 30, -0.5, 0.5); c.stroke(); c.restore();
  }
  if (GFX.on || PX.on) {   // 3D 與像素模式：菁英腳下的金環與衝刺殘影畫在地面
    for (const e of G.enemies) if (e.elite && e.state !== 'spawn' && e.alpha > 0.3) { c.strokeStyle = rgba('#ffd76a', 0.8); c.lineWidth = 3; c.beginPath(); c.arc(e.x, e.y, e.r * 1.75, 0, TAU); c.stroke(); c.lineWidth = 1.4; c.beginPath(); c.arc(e.x, e.y, e.r * 2.05, 0, TAU); c.stroke(); }
    if (!PX.on) c.fillStyle = '#ff9a5a'; if (!PX.on) for (const tr of P.trail) { c.globalAlpha = 0.4 * (1 - tr.t / 0.25); circ(c, tr.x, tr.y, 17); } c.globalAlpha = 1;
  }
  if (room.pickup) { const pk = room.pickup; c.globalCompositeOperation = 'lighter'; glow(c, pk.x, pk.y, 130, rewardColor(pk.reward), 0.4 + 0.1 * Math.sin(t * 3)); c.globalCompositeOperation = 'source-over'; }
}

/* ===== 實體 ===== */
function drawEnemy(e, t) {
  const c = ctx, sc = (isNpc(e) ? 1.05 : e.mini ? 1.7 : e.elite ? 1.28 : 1) * (e.kind === 'dullahan' ? 1.3 : e.boss ? 1.12 : MODEL_SCALE); setLocal(e.x, e.y);
  if (e.elite) { c.strokeStyle = rgba('#ffd76a', 0.75); c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 0, e.r * 1.6, e.r * 0.8, 0, 0, TAU); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 0, e.r * 1.85, e.r * 0.92, 0, 0, TAU); c.stroke(); }
  const fn = MDL[e.kind];
  if (fn) { const ho = hitOff(e); setLocal(e.x + ho[0], e.y + ho[1], 0, sc); c.globalAlpha = e.alpha * (e.kind === 'sluagh' ? 0.9 : 1); m3begin(e.facing, e.flash > 0); fn(e, e.t); m3draw(c); c.globalAlpha = 1; setLocal(e.x, e.y); }
  enemyStatus(e, (MDL_TOP[e.kind] || 80) * sc * 0.9);
}
/* 頭頂的狀態圖示與血條（2D、3D 模式共用） */
function enemyStatus(e, top) {
  const c = ctx;
  if (e.chill > 0 && !PX.on) { if (!GFX.on) { c.fillStyle = rgba('#b8ecff', 0.12 + e.chill * 0.03); ell(c, 0, -top * 0.42, e.r * 1.15, top * 0.5); } drawIcon(c, 'cailleach', -e.r - 4, -top, 13, '#b8ecff'); }
  if (e.doom && !PX.on) { const k = 1 - e.doom.t; drawIcon(c, 'morrigan', 0, -top - 14 + k * 8, 15 + k * 7, GODS.morrigan.color); }
  if (!e.boss && (e.hpShow > 0 || e.elite) && e.alpha > 0.5) {
    const w = e.elite ? 54 : 40, y = -top - 6; if (PX.on) { setScreen(); HUD.foe(c, sX(e.x, e.y), sY(e.x, e.y, top + 8), w * G.Z * 1.1, e.hp / e.maxHp, (e.hpG || 0) / e.maxHp, e.maxArmor > 0 ? e.armor / e.maxArmor : 0, e.elite); return; } c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(-w / 2 - 1, y - 1, w + 2, 7); if (e.hpG > e.hp) { c.fillStyle = '#ffe9b0'; c.fillRect(-w / 2, y, w * clamp(e.hpG / e.maxHp, 0, 1), 5); } c.fillStyle = '#e8453a'; c.fillRect(-w / 2, y, w * clamp(e.hp / e.maxHp, 0, 1), 5);
    if (e.maxArmor > 0 && e.armor > 0) { c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(-w / 2 - 1, y - 8, w + 2, 6); c.fillStyle = '#ffd76a'; c.fillRect(-w / 2, y - 7, w * clamp(e.armor / e.maxArmor, 0, 1), 4); }
  }
}
function drawProj(p, t) {
  const c = ctx; setLocal(p.x, p.y, p.z); const a = scrAng(Math.atan2(p.vy, p.vx));
  c.rotate(a);
  if (p.from === 'e') {
    if (p.kind === 'bolt') { c.strokeStyle = '#1a1410'; c.lineWidth = 5; c.beginPath(); c.moveTo(-18, 0); c.lineTo(8, 0); c.stroke(); c.strokeStyle = p.color; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#ff5a4a'; poly(c, [[6, -4.5], [16, 0], [6, 4.5]]); return; }
    if (p.kind === 'javelin') { c.globalCompositeOperation = 'lighter'; glow(c, 6, 0, 26, p.color, 0.55); const g = c.createLinearGradient(-70, 0, 0, 0); g.addColorStop(0, rgba(p.color, 0)); g.addColorStop(1, rgba(p.color, 0.6)); c.fillStyle = g; poly(c, [[-70, 0], [-6, -4], [-6, 4]]); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#1a1410'; c.lineWidth = 6; c.beginPath(); c.moveTo(-30, 0); c.lineTo(14, 0); c.stroke(); c.strokeStyle = '#d8c8a0'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#1a1410'; poly(c, [[10, -6], [28, 0], [10, 6]]); c.fillStyle = p.color; poly(c, [[12, -4], [25, 0], [12, 4]]); return; }   // 凱思琳的毒標槍：長槍桿、發光的槍尖與拖尾
    if (p.hold > 0) {                                        // 還在凝聚：外圈往內收、光球由小長大，收攏的瞬間才會飛出去
      const k = 1 - p.hold / p.hold0, R = p.r * (0.35 + 0.65 * k); c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, p.r * (1.4 + k * 1.6), p.color, 0.25 + 0.4 * k); c.globalCompositeOperation = 'source-over'; c.strokeStyle = rgba(p.color, 0.35 + 0.5 * k); c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, p.r * (2.7 - 1.7 * k), 0, TAU); c.stroke(); c.fillStyle = p.color; circ(c, 0, 0, R); c.fillStyle = '#fff'; circ(c, 0, 0, R * 0.45); return;
    }
    c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, p.r * 2.8, p.color, 0.6); for (let i = 1; i <= 3; i++) { c.fillStyle = rgba(p.color, 0.42 / i); circ(c, -i * p.r * 1.15, 0, p.r * (1 - i * 0.2)); } c.globalCompositeOperation = 'source-over';   // 拖尾
    c.fillStyle = '#18060a'; circ(c, 0, 0, p.r + 2); c.fillStyle = p.color; circ(c, 0, 0, p.r); c.fillStyle = rgba(mixHex(p.color, '#ffffff', 0.6), 1); circ(c, 0.5, -0.5, p.r * 0.62); c.fillStyle = '#fff'; circ(c, 1.5, -1.5, p.r * 0.32); return;
  }
  c.globalCompositeOperation = 'lighter';
  if (p.kind === 'arrow') { const g = c.createLinearGradient(-50, 0, 6, 0); g.addColorStop(0, rgba(p.color, 0)); g.addColorStop(1, rgba(p.color, 0.85)); c.fillStyle = g; poly(c, [[-50, 0], [2, -4.5], [2, 4.5]]); glow(c, 4, 0, 16, p.color, 0.6); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#2a2420'; circ(c, 4, 0, 5.6); c.fillStyle = '#d8d2c6'; circ(c, 4, 0, 4.4); c.fillStyle = '#fff'; circ(c, 2.8, -1.4, 1.6); }
  else if (p.kind === 'spear' || p.kind === 'lance' || p.kind === 'seek') { const L = p.kind === 'lance' ? 70 : 50; glow(c, 0, 0, p.r * 2.2, p.color, 0.5); const g = c.createLinearGradient(-L, 0, 20, 0); g.addColorStop(0, rgba(p.color, 0)); g.addColorStop(1, p.color); c.fillStyle = g; poly(c, [[-L, -p.r * 0.3], [10, -p.r * 0.45], [30, 0], [10, p.r * 0.45], [-L, p.r * 0.3]]); c.fillStyle = '#fff'; poly(c, [[10, -3], [30, 0], [10, 3]]); }
  else if (p.kind === 'frost') { glow(c, 0, 0, 30, p.color, 0.6); c.fillStyle = '#eaf9ff'; poly(c, [[-12, 0], [0, -8], [16, 0], [0, 8]]); }
  else { glow(c, 0, 0, p.r * 3, p.color, 0.7); c.fillStyle = p.color; circ(c, 0, 0, p.r); c.fillStyle = '#fff'; circ(c, 2, 0, p.r * 0.45); const g = c.createLinearGradient(-40, 0, 0, 0); g.addColorStop(0, rgba(p.color, 0)); g.addColorStop(1, rgba(p.color, 0.7)); c.fillStyle = g; poly(c, [[-40, 0], [0, -p.r * 0.8], [0, p.r * 0.8]]); }
  c.globalCompositeOperation = 'source-over';
}
function drawPickup(pk, t) {
  const c = ctx, col = rewardColor(pk.reward), z = 44 + Math.sin(t * 2.6) * 7, k = Math.min(1, pk.t * 3);
  if (PX.on) { setScreen(); const X = sX(pk.x, pk.y), Y = sY(pk.x, pk.y, z), Z = G.Z * k, r = 29 * Z; if (k < 0.05) return; c.globalCompositeOperation = 'lighter'; glow(c, X, Y, 66 * Z, col, 0.6); c.globalCompositeOperation = 'source-over'; HUD.badge(c, X, Y, r, rewardIcon(pk.reward), col, { rim: HUD.BRZ, w: 3, rope: 11, a: 0.96, is: 1.2 }); const q = HUD.px(); c.fillStyle = col; for (let i = 0; i < 10; i++) { const a = t * 0.8 + i / 10 * TAU; c.fillRect(X + Math.cos(a) * (r + 7 * Z) - q, Y + Math.sin(a) * (r + 7 * Z) - q, i & 1 ? q : 2 * q, i & 1 ? q : 2 * q); } return; }
  setLocal(pk.x, pk.y, z, k);
  c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, 62, col, 0.6); c.globalCompositeOperation = 'source-over';
  c.fillStyle = 'rgba(8,5,14,0.88)'; circ(c, 0, 0, 27); c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 27, 0, TAU); c.stroke();
  c.save(); c.rotate(t * 0.8); c.lineWidth = 1.5; c.setLineDash([6, 8]); c.beginPath(); c.arc(0, 0, 34, 0, TAU); c.stroke(); c.restore(); c.setLineDash([]);
  drawIcon(c, rewardIcon(pk.reward), 0, 0, 36, col);
}
function drawEntities(t) {
  const c = ctx, room = G.room, P = G.P, pal = roomPal(room), list = [], g3 = GFX.on || PX.on, topOf = e => PX.on ? PX.top(e) : GFX.top(e);   // g3：角色、立石、物件由 3D 圖層畫，這裡只畫疊在上面的東西
  for (const p of room.pillars) {
    const py = isoY(p.x, p.y), dy = py - isoY(P.x, P.y), dx = Math.abs(isoX(p.x, p.y) - isoX(P.x, P.y));
    const hide = !P.dead && dy > 0 && dy < 150 && dx < p.r * 1.1 + 18;
    p.a = lerp(p.a === undefined ? 1 : p.a, hide ? 0.35 : 1, 0.2);
    if (!g3) list.push({ y: py, f: () => { const sp = pillarSprite(p, pal); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = p.a; c.drawImage(sp, Math.round(G.dpr * sX(p.x, p.y) - p.ox), Math.round(G.dpr * sY(p.x, p.y) - p.oy)); c.globalAlpha = 1; } });
  }
  if (!PX.on) for (const o of room.objs) if (PROP_DRAW[o.kind]) list.push({ y: isoY(o.x, o.y), f: () => PROP_DRAW[o.kind](ctx, o, t) });   // 隨機事件的道具（3D 也畫在疊加層上）
  if (!g3) for (const o of room.objs) if (o.kind !== 'npctalk' && !PROP_DRAW[o.kind]) list.push({ y: isoY(o.x, o.y), f: () => { setLocal(o.x, o.y, 0, o.kind === 'merchant' ? MODEL_SCALE : 1); mdlObj(o, t); } });
  for (const e of G.enemies) {
    if (e.state === 'spawn' || e.hidden) continue;
    if (g3) { if (!e.segs) list.push({ y: isoY(e.x, e.y), f: () => { setLocal(e.x, e.y); enemyStatus(e, topOf(e)); } }); continue; }
    if (e.segs) {
      const fl = e.flash > 0;
      e.segs.forEach((sg, i) => list.push({ y: isoY(sg.x, sg.y), f: () => { setLocal(sg.x, sg.y); m3begin(0, fl); mdlCromSeg(sg, i, e.segs.length, t); } }));
      list.push({ y: isoY(e.x, e.y) + 1, f: () => { setLocal(e.x, e.y); m3begin(e.head, fl); mdlCromHead(e, t); } });
    } else list.push({ y: isoY(e.x, e.y), f: () => drawEnemy(e, t) });
  }
  if (!PX.on) for (const p of G.projs) if (p.kind !== 'rift') list.push({ y: isoY(p.x, p.y), f: () => drawProj(p, t) });
  if (!PX.on) for (const l of G.lobs) list.push({ y: isoY(l.x1, l.y1), f: () => { const k = l.t / l.dur; setLocal(lerp(l.x0, l.x1, k), lerp(l.y0, l.y1, k), Math.sin(k * Math.PI) * 190 + 20); c.fillStyle = '#1a0d08'; circ(c, 0, 0, 10); c.fillStyle = l.color; circ(c, 0, 0, 6.5); c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, 26, l.color, 0.7); c.globalCompositeOperation = 'source-over'; } });
  if (PX.on) for (const o of room.objs) if (o.kind === 'pedestal' && !o.used) { setScreen(); const f = sY(o.x, o.y, 24 / PX.K) + Math.round(Math.sin(t * 2.4 + o.x) * 2) / PX.K * G.Z; HUD.put(ctx, HUD.icon(rewardIcon(o.reward), 40 * G.Z / HUD.px(), rewardColor(o.reward)), sX(o.x, o.y), f); }
  if (room.pickup) list.push({ y: isoY(room.pickup.x, room.pickup.y), f: () => drawPickup(room.pickup, t) });
  if (g3) { if (!P.dead && P.huntT > 0) list.push({ y: isoY(P.x, P.y), f: () => { setLocal(P.x, P.y); c.globalCompositeOperation = 'lighter'; glow(c, 0, -48, 56, GODS.lugh.color, 0.3); c.globalCompositeOperation = 'source-over'; } }); }
  else if (!P.dead) list.push({ y: isoY(P.x, P.y), f: () => {
    for (const tr of P.trail) { setLocal(tr.x, tr.y); c.globalAlpha = 0.4 * (1 - tr.t / 0.25); c.fillStyle = '#ff7a4a'; ell(c, 0, -40, 15, 38); }
    c.globalAlpha = P.inv > 0 && P.dashT <= 0 && Math.sin(t * 40) > 0 ? 0.45 : 1; setLocal(P.x, P.y, 0, MODEL_SCALE); m3begin(P.aim, false); mdlPlayer(P, t); c.globalAlpha = 1; setLocal(P.x, P.y);
    if (P.huntT > 0) { c.globalCompositeOperation = 'lighter'; glow(c, 0, -40, 50, GODS.lugh.color, 0.35); c.globalCompositeOperation = 'source-over'; }
  } });
  list.sort((a, b) => a.y - b.y); for (const it of list) it.f();
  if (g3) for (const d of room.doors) drawDoorIcon(d, pal, t);
}
/* 3D 模式：門本身是 3D，楣石上方的獎勵圖示疊在最上層 */
function drawDoorIcon(d, pal, t) {
  if (!d.open || !d.reward) return;
  const c = ctx, Z = G.Z, wx = d.wall === 'y' ? d.p : 0, wy = d.wall === 'y' ? 0 : d.p, col = rewardColor(d.reward), mx = sX(wx, wy) + (PX.on && d.wall !== 'y' ? 26 * Z : 0), iy = sY(wx, wy, PX.on ? (d.wall === 'y' ? 150 : 70) : 196) + Math.sin(t * 2.4) * 4, s = 46 * Z;
  setScreen(); c.globalCompositeOperation = 'lighter'; glow(c, mx, iy, s * 1.3, col, 0.55); c.globalCompositeOperation = 'source-over';
  if (PX.on) { HUD.badge(c, mx, iy, s * 0.64, rewardIcon(d.reward), col, { rim: d.elite ? '#d8402e' : HUD.BRZ, w: 3, rope: 11, a: 0.94, is: 1.22 }); if (d.elite) HUD.badge(c, mx + s * 0.52, iy - s * 0.5, s * 0.3, 'skull', '#ff6a5a', { rim: '#d8402e', w: 2, a: 1, is: 1.3 }); } else {
  c.fillStyle = 'rgba(8,5,14,0.85)'; circ(c, mx, iy, s * 0.62); c.strokeStyle = d.elite ? '#ff5a4a' : col; c.lineWidth = 2.5 * Z; c.beginPath(); c.arc(mx, iy, s * 0.62, 0, TAU); c.stroke();
  drawIcon(c, rewardIcon(d.reward), mx, iy, s * 0.78, col);
  if (d.elite) { c.fillStyle = '#12060a'; circ(c, mx + s * 0.5, iy - s * 0.48, s * 0.27); drawIcon(c, 'skull', mx + s * 0.5, iy - s * 0.48, s * 0.36, '#ff5a4a'); } }
  if (!window.BT) { const nm = doorName(d), fs = clamp(17 * Z, 11, 15); c.font = `700 ${fs}px ${FONT}`; const hw = c.measureText(nm).width / 2 + 6; text(c, nm, clamp(mx, hw, G.vw - hw), iy + s * 0.62 + fs * 0.8, fs, d.elite ? '#ffb0a0' : '#fff0cc', 'center'); }
}
/* 連段的刀光：回傳 true 表示已經畫好（在地面座標，原點是出手位置） */
function crescent(c, s, k, a, r0, r1, lag, alpha) {
  const full = s.arc >= TAU - 0.01, kk = Math.max(0, k - lag), sweep = full ? TAU : s.arc * Math.min(1, kk * 2.6 + 0.3), a0 = full ? 0 : (s.dir > 0 ? s.ang - s.arc / 2 : s.ang + s.arc / 2 - sweep);
  const g = c.createRadialGradient(s.x, s.y, s.range * r0, s.x, s.y, s.range * r1); g.addColorStop(0, rgba(s.color, 0)); g.addColorStop(0.72, rgba(s.color, 0.8 * a * alpha)); g.addColorStop(1, rgba('#ffffff', a * alpha));
  c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, s.range * r1, a0, a0 + sweep); c.arc(s.x, s.y, s.range * r0, a0 + sweep, a0, true); c.closePath(); c.fill();
  return [a0, sweep];
}
const SLASH_FX = {
  crescent(c, s, k, a) { const [a0, sw] = crescent(c, s, k, a, 0.55, 1, 0, 1); c.strokeStyle = rgba('#ffffff', a); c.lineWidth = 3; c.beginPath(); c.arc(s.x, s.y, s.range * 0.99, a0 + sw * 0.15, a0 + sw); c.stroke(); return true; },   // 細長的新月，外緣一條白線
  double(c, s, k, a) { crescent(c, s, k, a, 0.62, 0.9, 0.12, 0.45); crescent(c, s, k, a, 0.42, 1.04, 0, 1); return true; },                                                                              // 厚的刀光＋落後一點的殘影
  hook(c, s, k, a) { crescent(c, s, k, a, 0.5, 0.95, 0, 0.9); return true; },
  smash(c, s, k, a) {                                                                      // 下劈：一道又長又亮的直線劈痕，兩側淡淡的扇形
    crescent(c, s, k, a, 0.3, 0.95, 0, 0.35);
    c.save(); c.translate(s.x, s.y); c.rotate(s.ang); const L = s.range * 1.12 * Math.min(1, 0.35 + k * 3), w = 30 * (1 - k * 0.7);
    const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, rgba(s.color, 0.1 * a)); g.addColorStop(0.6, rgba(s.color, 0.9 * a)); g.addColorStop(1, rgba('#ffffff', a));
    c.fillStyle = g; poly(c, [[14, -w * 0.3], [L * 0.7, -w], [L, 0], [L * 0.7, w], [14, w * 0.3]]); c.fillStyle = rgba('#ffffff', a); poly(c, [[20, -2], [L * 0.95, -1.5], [L * 1.02, 0], [L * 0.95, 1.5], [20, 2]]); c.restore(); return true;
  },
  punch(c, s, k, a) {                                                                      // 直拳：短而粗的一道風，拳頭到的地方爆一圈
    c.save(); c.translate(s.x, s.y); c.rotate(s.ang); const L = s.range, w = 16 * (1 - k * 0.5), e = Math.min(1, k * 4);
    const g = c.createLinearGradient(L * 0.2, 0, L, 0); g.addColorStop(0, rgba(s.color, 0)); g.addColorStop(1, rgba('#ffffff', 0.9 * a)); c.fillStyle = g; poly(c, [[L * 0.2, -w * 0.4], [L * 0.85, -w], [L, 0], [L * 0.85, w], [L * 0.2, w * 0.4]]);
    c.strokeStyle = rgba(s.color, a); c.lineWidth = 3.5 * a + 1; c.beginPath(); c.ellipse(L * 0.92, 0, 6 + e * 22, 10 + e * 30, 0, 0, TAU); c.stroke(); c.restore(); return true;
  },
  upper(c, s, k, a) { SLASH_FX.punch(c, s, k, a); c.save(); c.translate(s.x + Math.cos(s.ang) * s.range * 0.8, s.y + Math.sin(s.ang) * s.range * 0.8); c.fillStyle = rgba('#ffffff', 0.8 * a); for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(i * 14, -k * 50, 2.5, 18 * a + 4, 0, 0, TAU); c.fill(); } c.restore(); return true; },   // 上勾拳：再往上竄三道光
  palm(c, s, k, a) {                                                                       // 雙掌：一片往前推出去的扇形衝擊波
    const sweep = s.arc, a0 = s.ang - sweep / 2, R = s.range * (0.5 + k * 0.75);
    const g = c.createRadialGradient(s.x, s.y, R * 0.4, s.x, s.y, R); g.addColorStop(0, rgba(s.color, 0)); g.addColorStop(0.8, rgba(s.color, 0.7 * a)); g.addColorStop(1, rgba('#ffffff', a));
    c.fillStyle = g; c.beginPath(); c.moveTo(s.x, s.y); c.arc(s.x, s.y, R, a0, a0 + sweep); c.closePath(); c.fill();
    c.strokeStyle = rgba('#ffffff', a); c.lineWidth = 4 * a + 1; c.beginPath(); c.arc(s.x, s.y, R * 1.04, a0 + 0.1, a0 + sweep - 0.1); c.stroke(); return true;
  }
};
/* 隨機事件的道具（2.5D 與 3D 共用的向量畫法；像素畫風在 pixel.js） */
const PROP_DRAW = (() => {
  let cur = null; const P = (o, z) => { cur = o; return [sX(o.x, o.y), sY(o.x, o.y, z || 0)]; }, Z = () => (cur ? (sY(cur.x, cur.y, 0) - sY(cur.x, cur.y, 100)) / 100 : G.Z) * (GFX.on ? 1.8 : 1);   // 每單位高度在畫面上的像素數（3D 與 2.5D 的縮放不同）
  const glowAt = (c, x, y, r, col, a) => { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y, r, col, a); c.restore(); };
  const shadowE = (c, o, r) => { const [x, y] = P(o); c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y, r * Z(), r * Z() * 0.5, 0, 0, TAU); c.fill(); };
  const box = (c, x, y, w, h, col, line) => { c.fillStyle = col; c.fillRect(x - w / 2, y - h, w, h); c.strokeStyle = line || 'rgba(0,0,0,0.55)'; c.lineWidth = 2; c.strokeRect(x - w / 2, y - h, w, h); };
  return {
    wishwell(c, o, t) { shadowE(c, o, 40); const [x, y] = P(o), z = Z(); box(c, x, y, 70 * z, 30 * z, '#7a8088'); c.fillStyle = o.used ? '#1c3a48' : '#2fa8c8'; c.beginPath(); c.ellipse(x, y - 30 * z, 32 * z, 9 * z, 0, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#6a4428'; c.fillRect(x - 34 * z, y - 92 * z, 6 * z, 62 * z); c.fillRect(x + 28 * z, y - 92 * z, 6 * z, 62 * z); c.fillStyle = '#8a3a2a'; c.beginPath(); c.moveTo(x - 46 * z, y - 88 * z); c.lineTo(x, y - 112 * z); c.lineTo(x + 46 * z, y - 88 * z); c.closePath(); c.fill(); c.stroke();
      if (!o.used) glowAt(c, x, y - 30 * z, 40 * z, '#8fe0ff', 0.5); },
    ring(c, o, t) { P(o); const n = 11, z = Z(); if (!o.used) { const [x, y] = P(o); glowAt(c, x, y, o.r * 1.6 * z, '#f0b8ff', 0.4); }
      for (let i = 0; i < n; i++) { const a = i / n * TAU, mx = sX(o.x + Math.cos(a) * o.r * 1.3, o.y + Math.sin(a) * o.r * 1.3), my = sY(o.x + Math.cos(a) * o.r * 1.3, o.y + Math.sin(a) * o.r * 1.3, 0); c.fillStyle = '#e8e0d0'; c.fillRect(mx - 2 * z, my - 10 * z, 4 * z, 10 * z); c.fillStyle = i % 3 ? '#c83a3a' : '#e8a040'; c.beginPath(); c.ellipse(mx, my - 11 * z, 8 * z, 5 * z, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(mx - 3 * z, my - 14 * z, 2 * z, 2 * z); } },
    chest(c, o, t) { shadowE(c, o, 26); const [x, y] = P(o), z = Z(); box(c, x, y, 46 * z, 26 * z, '#8a5a2a'); c.fillStyle = '#c8a040'; c.fillRect(x - 23 * z, y - 16 * z, 46 * z, 3 * z); c.fillRect(x - 3 * z, y - 20 * z, 6 * z, 8 * z);
      c.save(); c.translate(x, y - 26 * z); if (o.open) c.rotate(-0.9); c.fillStyle = '#9a6a32'; c.fillRect(-23 * z, -12 * z, 46 * z, 12 * z); c.strokeStyle = 'rgba(0,0,0,0.55)'; c.strokeRect(-23 * z, -12 * z, 46 * z, 12 * z); c.restore(); if (!o.used) glowAt(c, x, y - 14 * z, 30 * z, '#ffd76a', 0.45); },
    hourglass(c, o, t) { this.riddle(c, o, t); }, pedestal(c, o, t) { this.riddle(c, o, t); }, riftgate(c, o, t) { this.riddle(c, o, t); },
    trialstone(c, o, t) { this.riddle(c, Object.assign({}, o, { used: G.room && G.room.trial && G.room.trial.state === 'done' }), t); },
    riddle(c, o, t) { shadowE(c, o, 20); const [x, y] = P(o), z = Z(); box(c, x, y, 30 * z, 82 * z, '#8a9098'); c.strokeStyle = o.used ? '#4a6a8a' : '#8ad0ff'; c.lineWidth = 2 * z; c.beginPath(); c.moveTo(x, y - 76 * z); c.lineTo(x, y - 8 * z); for (let i = 0; i < 6; i++) { c.moveTo(x, y - (18 + i * 10) * z); c.lineTo(x + (i % 2 ? 8 : -8) * z, y - (18 + i * 10) * z); } c.stroke();
      if (o.cracked) { c.strokeStyle = '#1a1a1a'; c.beginPath(); c.moveTo(x - 6 * z, y - 60 * z); c.lineTo(x + 3 * z, y - 40 * z); c.lineTo(x - 4 * z, y - 20 * z); c.stroke(); } if (!o.used) glowAt(c, x, y - 40 * z, 34 * z, '#8ad0ff', 0.45); },
    altar(c, o, t) { shadowE(c, o, 40); const [x, y] = P(o), z = Z(); box(c, x, y, 76 * z, 36 * z, '#5a5258'); c.fillStyle = o.lit ? '#ff4a4a' : '#8a2a2a'; for (let i = 0; i < 4; i++) c.fillRect(x - 28 * z + i * 18 * z, y - 24 * z, 9 * z, 3 * z);
      c.fillStyle = '#6a1a1a'; c.beginPath(); c.ellipse(x, y - 38 * z, 13 * z, 5 * z, 0, 0, TAU); c.fill(); for (const sx of [-32, 30]) { c.fillStyle = '#e8e0c8'; c.fillRect(x + sx * z, y - 50 * z, 5 * z, 14 * z); c.fillStyle = '#ffd76a'; c.beginPath(); c.ellipse(x + sx * z + 2.5 * z, y - 54 * z + Math.sin(t * 9 + sx) * z, 3 * z, 5 * z, 0, 0, TAU); c.fill(); }
      if (!o.used || o.lit) glowAt(c, x, y - 30 * z, 46 * z, '#ff4a4a', 0.45); }
  };
})();
function drawEffects(t) {
  const c = ctx;
  // 斬擊
  setGround(26); c.globalCompositeOperation = 'lighter';
  for (const s of G.slashes) {
    if (PX.on && (s.hero || !s.line && !s.beam)) continue; const k = s.t / s.dur, a = 1 - k;   // 像素模式的主角刀光在 herofx.js
    if (s.style && SLASH_FX[s.style] && SLASH_FX[s.style](c, s, k, a, t)) continue;   // 各招自己的刀光
    if (s.line) { c.save(); c.translate(s.x, s.y); c.rotate(s.ang); if (s.off) c.translate(0, s.off); const w = s.width * (s.beam ? 1 : 0.55) * (1 - k * 0.6);
      if (s.beam) { const fl = 0.85 + Math.sin(t * 60 + s.x) * 0.15; c.fillStyle = rgba(s.color, 0.28 * a); c.fillRect(0, -w * 0.85, s.range, w * 1.7); c.fillStyle = rgba(s.color, 0.85 * a * fl); c.fillRect(0, -w / 2, s.range, w); c.fillStyle = rgba('#ffffff', 0.95 * a); c.fillRect(0, -w * 0.16 * (1 - k), s.range, w * 0.32 * (1 - k)); }   // 光束：外暈、本體、白熱的核心
      else { const g = c.createLinearGradient(0, 0, s.range, 0); g.addColorStop(0, rgba(s.color, 0.15 * a)); g.addColorStop(0.7, rgba(s.color, 0.85 * a)); g.addColorStop(1, rgba('#ffffff', a)); c.fillStyle = g; poly(c, [[10, -w / 2], [s.range * 0.85, -w / 2], [s.range, 0], [s.range * 0.85, w / 2], [10, w / 2]]); }
      c.restore(); }
    else {
      const full = s.arc >= TAU - 0.01, sweep = full ? TAU : s.arc * Math.min(1, k * 2.4 + 0.35), a0 = full ? 0 : (s.dir > 0 ? s.ang - s.arc / 2 : s.ang + s.arc / 2 - sweep);
      const g = c.createRadialGradient(s.x, s.y, s.range * 0.5, s.x, s.y, s.range); g.addColorStop(0, rgba(s.color, 0)); g.addColorStop(0.75, rgba(s.color, 0.75 * a)); g.addColorStop(1, rgba('#ffffff', 0.95 * a));
      c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, s.range, a0, a0 + sweep); c.arc(s.x, s.y, s.range * 0.5, a0 + sweep, a0, true); c.closePath(); c.fill();
    }
  }
  // 野獵：一群半透明的幽靈獵犬沿著路線衝過去
  setScreen(); c.save(); c.globalCompositeOperation = 'lighter';
  for (const h of G.hounds || []) { const k = h.t / h.dur, cs = Math.cos(h.ang), sn = Math.sin(h.ang);
    for (let i = 0; i < 5; i++) { const d = (k * 1.25 - i * 0.07) * h.L, off = (i - 2) * 22; if (d < 0 || d > h.L) continue; const wx = h.x0 + cs * d - sn * off, wy = h.y0 + sn * d + cs * off, x = sX(wx, wy), y = sY(wx, wy, 26), sx = sX(wx + cs * 40, wy + sn * 40) - x, sy = sY(wx + cs * 40, wy + sn * 40, 26) - y, a = Math.atan2(sy, sx), z = G.Z;
      c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = rgba('#9fd8ff', 0.55 * (1 - k * 0.5)); c.beginPath(); c.ellipse(0, 0, 26 * z, 9 * z, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(24 * z, -5 * z, 10 * z, 7 * z, -0.3, 0, TAU); c.fill(); c.beginPath(); c.moveTo(30 * z, -10 * z); c.lineTo(26 * z, -20 * z); c.lineTo(22 * z, -10 * z); c.fill();
      c.fillStyle = rgba('#9fd8ff', 0.25); c.fillRect(-70 * z, -4 * z, 44 * z, 8 * z); c.fillStyle = '#ffffff'; c.fillRect(28 * z, -7 * z, 3 * z, 2 * z); c.restore(); } }
  // 星墜：拖著火尾的星石從天上掉下來
  for (const m of G.meteors || []) { const k = m.t / m.dur, z = 700 * (1 - k), x = sX(m.x, m.y) + (1 - k) * 160 * G.Z, y = sY(m.x, m.y, z), tx = x + 60 * G.Z, ty = y - 90 * G.Z;
    const g = c.createLinearGradient(x, y, tx, ty); g.addColorStop(0, rgba('#fff2b0', 0.95)); g.addColorStop(0.3, rgba('#ff8a3a', 0.7)); g.addColorStop(1, rgba('#ff3a1a', 0)); c.strokeStyle = g; c.lineWidth = 12 * G.Z; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
    c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(x, y, 7 * G.Z, 0, TAU); c.fill(); }
  c.restore();
  // 艾斯琳的箭：一道帶綠光尾巴的箭飛向目標
  setScreen(); c.lineCap = 'round';
  for (const ar of G.arrows || []) {
    if (ar.t < 0 || ar.t > ar.dur) continue; const k = ar.t / ar.dur, tx = ar.e.x, ty = ar.e.y, wx = lerp(ar.x0, tx, k), wy = lerp(ar.y0, ty, k), bx = lerp(ar.x0, tx, Math.max(0, k - 0.12)), by = lerp(ar.y0, ty, Math.max(0, k - 0.12));
    const x1 = sX(wx, wy), y1 = sY(wx, wy, 22), x0 = sX(bx, by), y0 = sY(bx, by, 22), ang = Math.atan2(y1 - y0, x1 - x0), L = 16 * G.Z;
    c.strokeStyle = rgba('#b8f0a0', 0.5); c.lineWidth = 4 * G.Z; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = '#e8dcc0'; c.lineWidth = 2 * G.Z; c.beginPath(); c.moveTo(x1 - Math.cos(ang) * L, y1 - Math.sin(ang) * L); c.lineTo(x1, y1); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x1, y1, 2.5 * G.Z, 0, TAU); c.fill();
  }
  // 斬痕：命中瞬間劃過敵人身體的一道白光
  setScreen(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  if (!PX.on) for (const s of G.cuts) {
    const k = s.t / s.dur, a = 1 - k, x = sX(s.x, s.y), y = sY(s.x, s.y, s.z), L = s.len * G.Z * (0.55 + 0.6 * Math.min(1, k * 3)), an = s.ang === -Math.PI / 2 ? s.ang : scrAng(s.ang), dx = Math.cos(an) * L / 2, dy = Math.sin(an) * L / 2;
    c.strokeStyle = rgba(s.color === '#ffffff' ? '#ffe6b0' : s.color, 0.55 * a); c.lineWidth = (s.big ? 13 : 8) * G.Z * a; c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy); c.stroke();
    c.strokeStyle = rgba('#ffffff', a); c.lineWidth = (s.big ? 4.5 : 3) * G.Z * a; c.beginPath(); c.moveTo(x - dx * 1.08, y - dy * 1.08); c.lineTo(x + dx * 1.08, y + dy * 1.08); c.stroke();
  }
  // 閃電
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  if (!PX.on) for (const b of G.bolts) {
    const a = 1 - b.t / 0.22, x1 = sX(b.x, b.y), y1 = sY(b.x, b.y, b.fx != null ? 30 : 0); let x0, y0;
    if (b.fx != null) { x0 = sX(b.fx, b.fy); y0 = sY(b.fx, b.fy, 30); } else { x0 = x1 + rand(-40, 40) * G.Z; y0 = y1 - 520 * G.Z; }
    c.beginPath(); c.moveTo(x0, y0); for (let i = 1; i < 7; i++) { const k = i / 7; c.lineTo(lerp(x0, x1, k) + rand(-16, 16) * G.Z, lerp(y0, y1, k) + rand(-8, 8) * G.Z); } c.lineTo(x1, y1);
    c.strokeStyle = rgba('#ffe066', 0.45 * a); c.lineWidth = (b.big ? 18 : 10) * G.Z; c.stroke(); c.strokeStyle = rgba('#ffffff', a); c.lineWidth = (b.big ? 5 : 3) * G.Z; c.stroke();
    glow(c, x1, y1, (b.big ? 110 : 60) * G.Z, '#ffe066', 0.5 * a);
  }
  // 命中火花：打擊點上一道沿攻擊方向的長光、一道垂直的短光與斜向的小十字；頓幀時會停在最亮的那一格
  c.globalCompositeOperation = 'lighter';
  if (!PX.on) for (const h of G.hits) {
    const k = h.t / h.dur, a = 1 - k, x = sX(h.x, h.y), y = sY(h.x, h.y, 34), R = (h.big ? 60 : 38) * G.Z * (0.75 + k * 0.6), w = R * (0.1 * a + 0.02);
    c.save(); c.translate(x, y); c.rotate(scrAng(h.ang) + h.rot);
    c.fillStyle = rgba(h.color, 0.9 * a); poly(c, [[-R * 1.5, 0], [0, -w], [R * 1.5, 0], [0, w]]);
    c.fillStyle = rgba('#ffffff', a); poly(c, [[0, -R * 0.8], [w * 0.8, 0], [0, R * 0.8], [-w * 0.8, 0]]);
    c.rotate(Math.PI / 4); c.fillStyle = rgba(h.color, 0.55 * a); poly(c, [[-R * 0.55, 0], [0, -w * 0.6], [R * 0.55, 0], [0, w * 0.6]]); poly(c, [[0, -R * 0.55], [w * 0.6, 0], [0, R * 0.55], [-w * 0.6, 0]]);
    c.restore(); glow(c, x, y, R * 0.75, h.color, 0.5 * a);
  }
  // 粒子
  if (!PX.on) for (const p of G.parts) {                     // 像素模式的粒子在 strike.js，畫在低解析度的底層
    const k = p.t / p.life, x = sX(p.x, p.y), y = sY(p.x, p.y, p.z), s = p.size * (1 - k * 0.6) * G.Z;
    c.globalCompositeOperation = p.glow ? 'lighter' : 'source-over'; c.globalAlpha = 1 - k; c.fillStyle = p.color; c.fillRect(x - s, y - s, s * 2, s * 2);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  // 傷害數字
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const tx of G.texts) {
    const k = tx.t / 0.8, x = sX(tx.x, tx.y), y = sY(tx.x, tx.y, tx.z), sz = (tx.size || (tx.big ? 29 : 19)) * clamp(G.Z, 0.75, 1.1) * (k < 0.14 ? 1.5 - k / 0.14 * 0.5 : 1);
    if (tx.crit && k < 0.75) { const w = sz * (0.44 + tx.text.length * 0.2), h = sz * 0.62; c.globalAlpha = 0.7 * (1 - k / 0.75); c.fillStyle = '#c8341c'; c.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + 0.15, r = i & 1 ? 0.72 : 1.12; c.lineTo(x + Math.cos(a) * w * r, y + Math.sin(a) * h * r); } c.closePath(); c.fill(); }   // 暴擊：底下一塊爆炸形的紅底   // 數字先放大再彈回
    c.font = `900 ${sz}px ${FONT}`; c.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.strokeText(tx.text, x, y); c.fillStyle = tx.color; c.fillText(tx.text, x, y);
  }
  c.globalAlpha = 1;
}

/* ===== HUD ===== */
function bar(c, x, y, w, h, k, col, back = 'rgba(0,0,0,0.6)', g = 0, st = 'mini') { if (PX.on) { HUD.bar(c, x, y, w, h, k, col, { s: st, g }); return; } c.fillStyle = back; c.fillRect(x - 2, y - 2, w + 4, h + 4); if (g > k) { c.fillStyle = '#ffe9b0'; c.fillRect(x, y, w * clamp(g, 0, 1), h); } c.fillStyle = col; c.fillRect(x, y, w * clamp(k, 0, 1), h); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3); }
function text(c, s, x, y, size, col, align = 'left', weight = 700) { c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.lineWidth = Math.max(3, size * 0.18); c.strokeStyle = 'rgba(0,0,0,0.75)'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
function drawHUD(t) {
  const c = ctx, P = G.P, run = G.run, vw = G.vw, vh = G.vh, u = clamp(Math.min(vw, vh) / 420, 0.85, 1.25), top = G.safeTop + 12 * u, L = 14 * u + G.safeLeft;
  setScreen(); const px2 = PX.on;
  bars: { if (HALL.on()) { HALL.hud(c, t, u, top, L); break bars; }   // 大廳：不看血條，看帶回來的東西
  // 生命
  const hw = Math.min(210 * u, vw * 0.46);
  const low = P.hp / P.maxHp < 0.3, hx = px2 ? L + 17 * u : L; if (!px2) bar(c, L, top, hw, 15 * u, P.hp / P.maxHp, low ? '#ff3a3a' : '#e0453f'); P.hpG = P.hp >= (P.hpG === undefined ? P.hp : P.hpG) ? P.hp : G.hurtFlash > 0.25 ? P.hpG : Math.max(P.hp, P.hpG - P.maxHp * 0.012);
  if (px2) { const beat = low ? 0.5 + 0.5 * Math.sin(t * 7) : 0; HUD.bar(c, hx, top + u, L + hw - hx, 14 * u, P.hp / P.maxHp, low ? (beat > 0.5 ? '#ff5a4a' : '#e02a2a') : '#d83a36', { s: 'hero', g: P.hpG / P.maxHp, nt: 25 / P.maxHp }); HUD.badge(c, L + 10 * u, top + 8 * u, 14 * u, null, HUD.BRZ, { w: 3, rope: 9, fill: low ? '#5a1018' : '#123026', a: 1 }); HUD.put(c, HUD.heart(), L + 10 * u, top + 8.6 * u - (beat > 0.6 ? 1 : 0)); }
  else if (P.hpG > P.hp) { c.fillStyle = '#ffe9b0'; c.fillRect(L + hw * clamp(P.hp / P.maxHp, 0, 1), top, hw * clamp((P.hpG - P.hp) / P.maxHp, 0, 1), 15 * u); }
  if (P.sh > 0) { const w = hw * Math.min(1, P.sh / P.maxHp); c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(L, top - 5 * u, Math.max(w, hw * DV.cap() / P.maxHp), 4 * u); c.fillStyle = G.t - (P.shH || -9) < 0.15 ? '#ffffff' : '#c2ccda'; c.fillRect(L, top - 5 * u, w, 4 * u); c.fillStyle = '#ffffff'; c.fillRect(L, top - 5 * u, w, 1.4 * u); text(c, '盾 ' + Math.ceil(P.sh), L + hw + 6 * u, top + 8 * u, 11 * u, '#d4deea', 'left'); }   // 銀盾
  text(c, `${Math.max(0, Math.ceil(P.hp))} / ${P.maxHp}`, (hx + L + hw) / 2, top + 8 * u, 12 * u, '#fff', 'center');
  const ic = (type, X, Y, s, col, off) => { if (!px2) { drawIcon(c, type, X, Y, s, off ? 'rgba(255,255,255,0.18)' : col); return; } if (off) c.globalAlpha = 0.34; HUD.put(c, HUD.icon(type, s / HUD.px(), off ? '#8a8694' : col), X, Y); c.globalAlpha = 1; };
  let x = L, y = top + (px2 ? 35 : 32) * u;
  for (let i = 0; i < P.defy; i++) { ic('cauldron', x + 8 * u, y, 17 * u, '#ff8a5a'); x += 19 * u; }
  if (P.defy) x += 6 * u;
  for (let i = 0; i < P.castMax; i++) { ic('dark', x + 7 * u, y, 16 * u, '#ff5a7a', i >= P.cast); x += 15 * u; }
  x += 8 * u;
  for (let i = 0; i < P.dashMax; i++) { ic('dash', x + 7 * u, y, 14 * u, '#ffe9b0', i >= P.dashes); x += 17 * u; }
  // 祝福欄位
  x = L; y += 24 * u;
  for (const s of ['attack', 'special', 'dash', 'cast']) { const b = P.slots[s]; if (px2) { const col = b ? GODS[b.def.god].color : '#6a5a48'; HUD.badge(c, x + 11 * u, y, 11 * u, b ? b.def.god : s, col, { w: 2, a: 0.72, ic: b ? col : '#8a8290', ia: b ? 1 : 0.5, is: b ? 1.24 : 1 }); x += 26 * u; continue; } c.fillStyle = 'rgba(0,0,0,0.5)'; circ(c, x + 11 * u, y, 11 * u); if (b) { c.strokeStyle = GODS[b.def.god].color; c.lineWidth = 1.5; c.beginPath(); c.arc(x + 11 * u, y, 11 * u, 0, TAU); c.stroke(); drawIcon(c, b.def.god, x + 11 * u, y, 14 * u, GODS[b.def.god].color); } else drawIcon(c, s, x + 11 * u, y, 11 * u, 'rgba(255,255,255,0.22)'); x += 26 * u; }
  // 資源（右上）
  const R = vw - 62 * u - G.safeRight; if (run.memo) MEMO.hud(c, u, R, top); else {               // 立石裡的回憶：看時間與被打中幾次
  ic('gold', R - 4 * u, top + 8 * u, 17 * u, '#ffd76a'); text(c, String(run.gold), R - 16 * u, top + 8 * u, 15 * u, '#ffe9b0', 'right');
  ic('dark', R - 4 * u, top + 30 * u, 18 * u, '#c08bff'); text(c, String(run.dark), R - 16 * u, top + 30 * u, 15 * u, '#e0c8ff', 'right');
  let ry = top + 52 * u;
  if (run.keys) { ic('key', R - 4 * u, ry, 17 * u, '#9fd8ff'); text(c, String(run.keys), R - 16 * u, ry, 15 * u, '#cfeaff', 'right'); ry += 22 * u; }
  const rn = runeTotal(run.runes); if (rn) { ic('rune', R - 4 * u, ry, 17 * u, '#8fe0c8'); text(c, String(rn), R - 16 * u, ry, 15 * u, '#c8fff0', 'right'); }
  }
  // 地區
  const b = BIOMES[run.biome];
  text(c, run.memo ? '石頭裡的回憶' : `${b.name}${G.room && G.room.scene && G.room.type !== 'rest' ? '．' + (G.room.arena ? G.room.arena.name : G.room.scene.name) : ''}　${run.roomNo} / ${ROOMS_PER_BIOME}${run.heat ? '　禁制 ' + run.heat : ''}`, vw / 2, vh - 14 * u - G.safeBottom, 12 * u, 'rgba(255,255,255,0.55)', 'center', 500);
  if (!run.memo) drawRoute(c, vw / 2, top + 62 * u, u);
  // 英雄試煉的進度
  const trh = G.room && trialHudText(G.room); if (trh) text(c, trh[0], vw / 2, top + 64 * u, 16 * u, trh[1], 'center', 900);
  // 首領血條
  DR.bellyDraw(c); DUEL.hud(c, u);
  const mini = G.mini && !G.mini.dead && G.enemies.includes(G.mini) ? G.mini : null, boss = mini || G.boss;   // 小首領沿用首領血條，窄一點、金色
  if (boss && !boss.dead && G.enemies.includes(boss) && boss.state !== 'spawn') {
    const bw = Math.min(vw * (px2 ? 0.66 : 0.7), 520) * (mini ? 0.72 : 1), by = top + 86 * u + (vw > 700 ? -70 * u : 0);
    const tw = !mini && boss.tw && !boss.tw.dead ? boss.tw : null; if (tw) { const w2 = bw / 2 - 4 * u, one = (e, x, col) => { bar(c, x, by, w2, 11 * u, e.hp / e.maxHp, col, undefined, (e.hpG || 0) / e.maxHp); CL.bar2(c, x + w2 * 0.15, by + 16 * u, w2 * 0.7, 3 * u, e); }, red = boss.kind === 'ddraig' ? boss : tw, wh = red === boss ? tw : boss; one(red, vw / 2 - bw / 2, '#ff5a3a'); one(wh, vw / 2 + 4 * u, '#bfe0f4'); } else {   // 紅白雙龍：左右各一條
    bar(c, vw / 2 - bw / 2, by, bw, (mini ? 8 : 11) * u, boss.hp / boss.maxHp, mini ? '#ffb03a' : boss.pw ? (boss.kind === 'gwen' ? '#ffb87a' : '#8fc8ff') : boss.phase ? '#ff7a1a' : '#ff5a3a', undefined, (boss.hpG || 0) / boss.maxHp, mini ? 'mini' : 'boss'); CL.bar2(c, vw / 2 - bw * 0.3, by + (mini ? 13 : 16) * u, bw * 0.6, 3 * u, boss); }
    text(c, boss.def.name, vw / 2, by - 13 * u, 15 * u, '#ffe9d0', 'center', 900);
    BFX.drawName(c, vw / 2, by + 30 * u, u);             // 正在出的招式
  }
  }
  // 小首領頭上的台詞泡泡
  for (const s of G.says || []) {
    const e = s.e; if (!e.dead) { s.x = e.x; s.y = e.y; } if (s.t > s.dur) continue;
    const top = (PX.on ? PX.top(e) : GFX.on ? GFX.top(e) : 110) + (e.passive ? 46 : 18),   // 還沒翻臉的 NPC 頭上有名牌，泡泡再往上推
      x = sX(s.x, s.y), y = sY(s.x, s.y, top), a = Math.min(1, s.t * 6, (s.dur - s.t) * 3), fs = 13 * u;
    c.save(); c.globalAlpha = a; c.font = `700 ${fs}px 'Noto Serif TC', serif`; const w = Math.min(vw * 0.8, c.measureText(s.text).width + 18 * u), h = fs + 12 * u, bx = clamp(x - w / 2, 6, vw - w - 6), by = clamp(y - h - 8 * u, 70 * u, vh - h - 10);
    if (px2) HUD.panel(c, bx, by, w, h, e.mini ? e.mini.color : '#d8a94a'); else { c.fillStyle = 'rgba(12,10,18,0.86)'; c.strokeStyle = e.mini ? e.mini.color : '#ffd76a'; c.lineWidth = 1.5 * u; c.beginPath(); c.roundRect(bx, by, w, h, 7 * u); c.fill(); c.stroke(); } if (px2) { const X = clamp(x, bx + 12, bx + w - 12), q = HUD.px(); for (let i = 0; i < 5; i++) { c.fillStyle = '#0b0710'; c.fillRect(X - (6 - i) * q, by + h - q + i * q, (12 - i * 2) * q, q); if (i < 4) { c.fillStyle = e.mini ? e.mini.color : '#d8a94a'; c.fillRect(X - (5 - i) * q, by + h - q + i * q, (10 - i * 2) * q, q); } } c.beginPath(); } else
    c.beginPath(); c.moveTo(clamp(x, bx + 10, bx + w - 10) - 5 * u, by + h); c.lineTo(clamp(x, bx + 10, bx + w - 10), by + h + 7 * u); c.lineTo(clamp(x, bx + 10, bx + w - 10) + 5 * u, by + h); c.fill();
    c.fillStyle = '#f6e9d2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s.text, bx + w / 2, by + h / 2 + 1, w - 12 * u); c.restore();
  }
  // 畫面外敵人指示
  for (const e of G.enemies) {
    if (e.state === 'spawn' || e.passive) continue; const ex = sX(e.x, e.y), ey = sY(e.x, e.y, 30), m = 26 * u;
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
  if (G.interact && !G.paused && !HALL.card(c, u, t)) {
    const lab = (Input.touch ? '' : '［E］ ') + G.interact.label; c.font = `700 ${15 * u}px ${FONT}`; const cut = lab.indexOf('（'), two = cut > 0 && c.measureText(lab).width + 30 * u > vw - 16, L = two ? [lab.slice(0, cut), lab.slice(cut + 1).replace(/）$/, '')] : [lab], yy = vh * 0.72, h = two ? 54 : 34;   // 太長就把括號裡的說明放到第二行
    let s2 = 13; if (two) { c.font = `700 ${13 * u}px ${FONT}`; s2 = Math.min(13, 13 * (vw - 40 * u) / c.measureText(L[1]).width); } c.font = `700 ${15 * u}px ${FONT}`; const w = Math.min(vw - 8, Math.max(...L.map((q, i) => c.measureText(q).width * (i ? s2 / 15 : 1))) + 30 * u);
    if (px2) HUD.panel(c, vw / 2 - w / 2, yy - h / 2 * u, w, h * u, '#d8a94a'); else { c.fillStyle = 'rgba(8,5,14,0.84)'; c.beginPath(); c.roundRect(vw / 2 - w / 2, yy - h / 2 * u, w, h * u, 17 * u); c.fill(); c.strokeStyle = 'rgba(255,215,106,0.7)'; c.lineWidth = 1.5; c.stroke(); }
    if (two) { text(c, L[0], vw / 2, yy - 11 * u, 15 * u, '#ffe9b0', 'center'); text(c, L[1], vw / 2, yy + 12 * u, s2 * u, '#c8d8c8', 'center'); } else text(c, lab, vw / 2, yy + 1, 15 * u, '#ffe9b0', 'center');
  }
  // 橫幅
  if (G.banner && G.banner.pm) PMA.banner(c, G.banner, vw, vh, u);
  else if (G.banner) {
    const bn = G.banner, k = bn.t / bn.dur, a = k < 0.12 ? k / 0.12 : k > 0.8 ? (1 - k) / 0.2 : 1, yy = vh * 0.36;
    if (PX.on) HUD.banner(c, bn, vw, vh, u, a, bn.t); else { c.globalAlpha = a * 0.75; const g = c.createLinearGradient(0, 0, vw, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, yy - 46 * u, vw, 96 * u); }
    c.globalAlpha = a; text(c, bn.title, vw / 2, yy - 6 * u, 36 * u, bn.color, 'center', 900); if (bn.sub) text(c, bn.sub, vw / 2, yy + 28 * u, 14 * u, 'rgba(255,255,255,0.8)', 'center', 500);
    c.globalAlpha = 1;
  }
  drawControls(t, u);
}
/* 路線圖：剛進房與門打開時，在畫面上方顯示這一層走到哪裡 */
function drawRoute(c, cx, y, u) {
  const room = G.room, run = G.run; if (window.BT || !run.route || G.banner || room.trial && room.trial.state === 'run' || room.vault && room.vault.state !== 'done') return;
  const age = G.t - (room.t0 || 0), open = room.doors.some(d => d.open), a = open ? Math.min(1, (G.t - (room.doorT || 0)) * 3) : clamp(Math.min(age * 3, 4 - age), 0, 1); if (a <= 0) return;
  const ns = routeNodes(), gap = Math.min(21 * u, G.vw * 0.56 / ns.length), x0 = cx - gap * (ns.length - 1) / 2; c.save(); c.globalAlpha = a * 0.95;
  if (PX.on) { const q = HUD.px(); for (let X = x0; X < x0 + gap * (ns.length - 1); X += 4 * q) { c.fillStyle = '#0b0710'; c.fillRect(X, y - 1.5 * q, 4 * q, 3 * q); c.fillStyle = '#b07a34'; c.fillRect(X, y - q / 2, 3 * q, q); } ns.forEach((n, i) => { const x = x0 + gap * i, r = (n.cur ? 10.5 : 8.6) * u; HUD.badge(c, x, y, r, n.icon, n.done && !n.cur ? mixHex(n.col, '#2a2430', 0.5) : n.col, { rim: n.cur ? '#ffe9a8' : n.elite ? '#e04a3a' : n.done ? '#6a5a48' : '#b07a34', w: 2, a: 1, is: 1.34 }); }); c.restore(); return; }
  c.strokeStyle = 'rgba(255,233,176,0.35)'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + gap * (ns.length - 1), y); c.stroke();
  ns.forEach((n, i) => { const x = x0 + gap * i, r = (n.cur ? 9.5 : 7) * u; c.fillStyle = 'rgba(8,5,14,0.92)'; circ(c, x, y, r); c.strokeStyle = n.cur ? '#fff3c8' : n.elite ? '#ff5a4a' : n.done ? rgba(n.col, 0.55) : rgba(n.col, 0.9); c.lineWidth = (n.cur ? 2 : 1.3) * u; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); if (n.icon) { c.globalAlpha = a * (n.done ? 0.5 : 1); drawIcon(c, n.icon, x, y, r * 1.35, n.col); c.globalAlpha = a * 0.95; } });
  c.restore();
}
/* 門牌：打開的門上寫清楚通往哪裡 */
function doorName(d) { return d.nextBiome ? BIOMES[G.run.biome + 1].name : d.type === 'boss' ? '首領' : rewardName(d.reward).replace('盧恩符石．', '符石．').replace('（菁英）', '') + (d.elite ? '．菁英' : ''); }
function drawControls(t, u) {
  const c = ctx, P = G.P, calm = isCalm();
  for (const b of G.btns) {
    if (b.n !== 'pause' && !Input.touch) continue;
    let icon = b.n, col = '#ffe9b0', k = 1;
    if (b.n === 'attack') { if (G.interact && calm) { icon = 'hand'; col = '#ffd76a'; } }
    else if (b.n === 'special') k = clamp(1 - P.spcCd / WEAPONS[P.weapon].special.cd, 0, 1);
    else if (b.n === 'dash') k = P.dashes > 0 ? 1 : P.dashRegen / 0.5;
    else if (b.n === 'cast') k = P.cast > 0 ? 1 : P.castRegen / 3.2;
    const cg = b.n === 'special' ? P.chg || P.gd : null, ck = cg ? Math.min(1, cg.k) : 0; if (b.n === 'special' && P.weapon === 'shield') icon = 'shield';
    const down = Input.btn[b.n];
    if (PX.on) {                                            // 銅框石鈕：攻擊鍵有絞紋與鉚釘；沒準備好時整顆暗下去，外圈照進度亮起來
      const at = b.n === 'attack', sg = b.n !== 'pause' && icon !== 'hand' && P.slots[b.n], r = b.r * (down ? 0.96 : 1); if (sg) col = GODS[sg.def.god].color; c.globalAlpha = k >= 1 ? 0.96 : 0.5;
      HUD.badge(c, b.x, b.y, r, icon, col, { rim: HUD.BRZ, w: at ? 6 : b.n === 'pause' ? 2 : 4, rope: at ? 22 : b.n === 'pause' ? 0 : 16, st: at ? 8 : 0, stc: sg ? col : '#e8c060', fill: down ? '#4a3420' : '#140e18', a: down ? 0.74 : 0.52, lit: down ? 1 : 0, is: b.n === 'pause' ? 0.92 : 1.02 }); c.globalAlpha = 1;
      if (k < 1) HUD.arc(c, b.x, b.y, b.r - 2, k, '#ffe9b0', 2); if (ck > 0) HUD.arc(c, b.x, b.y, b.r + 6, ck, ck >= 1 && Math.floor(t * 12) & 1 ? '#ffffff' : '#ffd76a', 4);
      if (b.n === 'cast') { const X = b.x + b.r * 0.74, Y = b.y - b.r * 0.74; HUD.badge(c, X, Y, 9 * u, null, HUD.BRZ, { w: 2, a: 0.95 }); text(c, String(P.cast), X, Y + 0.5, 12 * u, '#ff9ab0', 'center'); } continue;
    }
    c.fillStyle = down ? 'rgba(255,220,160,0.28)' : 'rgba(10,6,16,0.42)'; circ(c, b.x, b.y, b.r);
    c.strokeStyle = rgba('#ffe9b0', k >= 1 ? 0.65 : 0.25); c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.stroke();
    if (k < 1) { c.strokeStyle = rgba('#ffe9b0', 0.8); c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y, b.r, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); }
    if (ck > 0) { c.strokeStyle = ck >= 1 ? (Math.floor(t * 12) & 1 ? '#ffffff' : '#ffd76a') : '#ffd76a'; c.lineWidth = 5; c.beginPath(); c.arc(b.x, b.y, b.r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * ck); c.stroke(); }
    const sg = b.n !== 'pause' && icon !== 'hand' && P.slots[b.n]; if (sg) col = GODS[sg.def.god].color;
    c.globalAlpha = k >= 1 ? 0.95 : 0.4; drawIcon(c, icon, b.x, b.y, b.r * (b.n === 'pause' ? 0.9 : 1.0), col); c.globalAlpha = 1;
    if (b.n === 'cast') text(c, String(P.cast), b.x + b.r * 0.72, b.y - b.r * 0.72, 13 * u, '#ff9ab0', 'center');
  }
  if (Input.touch && Input.joy.active) {
    const j = Input.joy, dx = j.x - j.ox, dy = j.y - j.oy, l = Math.hypot(dx, dy) || 1, m = Math.min(l, 52);
    if (PX.on) { HUD.badge(c, j.ox, j.oy, 56, null, '#8a6a3c', { w: 3, rope: 18, a: 0.3, st: 4 }); HUD.badge(c, j.ox + dx / l * m, j.oy + dy / l * m, 24, null, '#c89a4a', { w: 4, rope: 12, fill: '#5a4428', a: 0.86, lit: 1 }); return; }
    c.fillStyle = 'rgba(10,6,16,0.35)'; circ(c, j.ox, j.oy, 56); c.strokeStyle = 'rgba(255,233,176,0.4)'; c.lineWidth = 2; c.beginPath(); c.arc(j.ox, j.oy, 56, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(255,233,176,0.55)'; circ(c, j.ox + dx / l * m, j.oy + dy / l * m, 24);
  }
}

/* ===== 主繪製 ===== */
function render() {
  const t = G.t, g3 = GFX.on || PX.on, play = G.state === 'play' && G.room;
  const toTop = () => { GFX.render(); ctx = ctxT; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); };
  ctxB.imageSmoothingEnabled = true;
  ctx = g3 ? ctxB : ctxT; if (!PX.on) drawBackground(); else if (!play) TITLE.draw(ctxB, t);   // 像素風：房間外面由 pxroom.js 畫，標題畫面由 pxtitle.js 畫
  if (play) {
    const room = G.room, pal = roomPal(room); let c = ctx;
    if (PX.on) PX.world(t);   // 像素風：整個世界由 pixel.js 畫在低解析度的底層
    else {
      setScreen();
      const s = G.Z / room.cvRS; c.imageSmoothingEnabled = true;
      c.drawImage(room.cv, sX(0, 0) - room.cvOx * G.Z, sY(0, 0) - room.cvOy * G.Z, room.cv.width * s, room.cv.height * s);
      if (!room.cv3d) for (const d of room.doors) drawDoor(d, pal, t);
      for (const tc of room.torches) drawTorch(tc, pal, t);
      drawGround(t);
    }
    if (g3) { toTop(); c = ctx; }
    drawEntities(t); drawEffects(t);
    setScreen();
    const g = c.createRadialGradient(G.vw / 2, G.vh / 2, Math.min(G.vw, G.vh) * 0.35, G.vw / 2, G.vh / 2, Math.max(G.vw, G.vh) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, PX.on && SK.lit() ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.62)');
    c.fillStyle = g; c.fillRect(0, 0, G.vw, G.vh);
    if (G.flash && G.flash.t < G.flash.dur) { const f = 1 - G.flash.t / G.flash.dur; c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(G.flash.color, G.flash.a * f * f); c.fillRect(0, 0, G.vw, G.vh); c.globalCompositeOperation = 'source-over'; }
    const low = G.P.hp / G.P.maxHp < 0.3 && !G.P.dead ? 0.25 + 0.12 * Math.sin(t * 5) : 0, hf = Math.max(G.hurtFlash * 0.7, low);
    if (hf > 0.01) { const h = c.createRadialGradient(G.vw / 2, G.vh / 2, Math.min(G.vw, G.vh) * 0.3, G.vw / 2, G.vh / 2, Math.max(G.vw, G.vh) * 0.7); h.addColorStop(0, 'rgba(255,0,0,0)'); h.addColorStop(1, `rgba(255,20,20,${hf})`); c.fillStyle = h; c.fillRect(0, 0, G.vw, G.vh); }
    if (G.hurtFlash > 0.02 && G.P.hurtA !== null && G.P.hurtA !== undefined) { const a = scrAng(G.P.hurtA), x = sX(G.P.x, G.P.y), y = sY(G.P.x, G.P.y, 24), r = Math.min(G.vw, G.vh) * 0.3; c.strokeStyle = `rgba(255,70,50,${Math.min(1, G.hurtFlash * 1.3)})`; c.lineCap = 'round'; for (const [w, q] of [[9, 0.34], [4, 0.52]]) { c.lineWidth = w; c.beginPath(); c.arc(x, y, r + (1 - G.hurtFlash) * 14, a - q, a + q); c.stroke(); } c.lineCap = 'butt'; }   // 被打的方向
    drawHUD(t);
  } else if (g3) { if (PX.on) PX.tick(5); toTop(); }
  BFX.applyZoom(G.rawDt || 1 / 60);
  if (G.fade.a > 0) { setScreen(); ctx.fillStyle = `rgba(3,2,6,${G.fade.a})`; ctx.fillRect(0, 0, G.vw, G.vh); }
}
