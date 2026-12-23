'use strict';
/* ===== HADIS 彼世歸途 — 立繪（透明圖集與備用向量圖） =====
 * 圖集無法載入時，改用以下向量圖。風格取自凱爾特泥金手抄本與彩繪玻璃：粗墨線、平塗色塊、單側陰影、身後的光環紋樣。
 * 每張立繪以 400×520 的座標繪製，表情參數 ex：n 平常／s 微笑／a 嚴厲／o 張口。 */
const PT = { W: 400, H: 520, INK: '#170e16', sheets: new Map(), urls: {} };
function ptPath(c, pts, close = true) {
  const n = pts.length; c.beginPath();
  if (close) { c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.closePath(); }
  else { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n - 1; i++) { const a = pts[i], b = pts[i + 1]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.lineTo(pts[n - 1][0], pts[n - 1][1]); }
}
function ptPoly(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }
function ptFill(c, fill, lw, stroke) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.strokeStyle = stroke || PT.INK; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
function ptS(c, pts, fill, lw = 3, stroke) { ptPath(c, pts); ptFill(c, fill, lw, stroke); }
function ptG(c, pts, fill, lw = 3, stroke) { ptPoly(c, pts); ptFill(c, fill, lw, stroke); }
function ptL(c, pts, lw = 2.5, stroke) { ptPath(c, pts, false); c.strokeStyle = stroke || PT.INK; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
function ptM(pts) { return pts.concat(pts.slice().reverse().filter(p => p[0] !== 200).map(p => [400 - p[0], p[1]])); }
function ptClip(c, pts, fn, smooth = true) { c.save(); smooth ? ptPath(c, pts) : ptPoly(c, pts); c.clip(); fn(); c.restore(); }
function ptC(c, x, y, r, fill, lw = 0, stroke) { c.beginPath(); c.arc(x, y, r, 0, TAU); ptFill(c, fill, lw, stroke); }
function ptSpikes(cx, cy, r0, r1, a0, a1, n, seed = 1) { const p = []; for (let i = 0; i <= n * 2; i++) { const a = lerp(a0, a1, i / (n * 2)), tip = i % 2 === 1, r = tip ? r1 * (0.86 + ((i * 37 * seed) % 10) / 36) : r0; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }
function ptSpiral(c, x, y, r, col, lw = 2, turns = 2, a0 = 0, dir = 1) { c.beginPath(); spiralPath(c, x, y, r, r * 0.08, turns, a0, dir); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); }
function ptDark(col, k) { const n = parseInt(col.slice(1), 16), r = (n >> 16 & 255) * (1 - k * 0.8), g = (n >> 8 & 255) * (1 - k * 1.1), b = (n & 255) * (1 - k); return '#' + ((1 << 24) | (r << 16) | (g << 8) | (b | 0)).toString(16).slice(1); }
function ptGlow(c, x, y, r, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y, r, col, a); c.restore(); }
/* 身後光環：漸層、雙環、環上小珠與三螺旋 */
function ptHalo(c, col, o = {}) {
  const x = 200, y = o.y || 205, r = o.r || 172;
  const g = c.createRadialGradient(x, y, 20, x, y, r * 1.25); g.addColorStop(0, rgba(col, 0.5)); g.addColorStop(0.6, rgba(col, 0.16)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(0, 0, 400, 520);
  c.strokeStyle = rgba(col, 0.75); c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 13, 0, TAU); c.stroke(); c.beginPath(); c.arc(x, y, r + 9, 0, TAU); c.stroke();
  c.fillStyle = rgba(col, 0.8); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * (r - 6.5), y + Math.sin(a) * (r - 6.5), 2.3, 0, TAU); c.fill(); }
  c.strokeStyle = rgba(col, 0.28); c.lineWidth = 9; c.beginPath(); triskele(c, x, y, r * 0.8, o.a || -0.5); c.stroke();
}
function ptHeadPts(o) { const cy = o.cy, w = o.w, h = o.h; return ptM([[200, cy - h], [200 - w * 0.62, cy - h * 0.97], [200 - w, cy - h * 0.45], [200 - w * 0.98, cy + h * 0.1], [200 - w * o.jaw, cy + h * 0.6], [200 - w * o.chin, cy + h * 0.96], [200, cy + h * 1.02]]); }
function ptEyes(c, o, e, lidX = 0) {
  const lid = clamp((e.lid || 0) + lidX, 0, 0.9);
  for (const s of [-1, 1]) {
    if (e.only && e.only !== s) continue;
    const cx = 200 + s * e.dx, y = e.y, ew = e.ew || 15, eh = e.eh || 8, xi = cx - s * ew * 0.9, yi = y + 1.5, xo = cx + s * ew, yo = y - (e.tilt || 0);
    const path = () => { c.beginPath(); c.moveTo(xi, yi); c.quadraticCurveTo(cx, y - eh * 2 * (1 - lid * 0.8), xo, yo); c.quadraticCurveTo(cx, y + eh * 1.3, xi, yi); };
    path(); c.fillStyle = e.sclera || '#f7f1e6'; c.fill();
    c.save(); path(); c.clip(); const ir = e.ir || 6.6; ptC(c, cx + (e.look || 0), y - 0.5, ir, e.iris); if (e.pupil !== false) ptC(c, cx + (e.look || 0), y - 0.5, ir * 0.45, '#0c0810'); ptC(c, cx - 2.2 + (e.look || 0), y - 3, 1.9, '#ffffff'); c.fillStyle = 'rgba(20,10,20,0.28)'; c.fillRect(cx - ew, y - eh * 2, ew * 2, eh * 0.9); c.restore();
    c.strokeStyle = PT.INK; c.lineCap = 'round'; c.lineWidth = 3.6; c.beginPath(); c.moveTo(xi, yi); c.quadraticCurveTo(cx, y - eh * 2 * (1 - lid * 0.8), xo, yo); if (e.lash) c.lineTo(xo + s * 5, yo - 4); c.stroke();
    c.lineWidth = 1.2; c.beginPath(); c.moveTo(xo, yo); c.quadraticCurveTo(cx, y + eh * 1.3, xi, yi); c.stroke();
    if (e.glow) ptGlow(c, cx, y, 26, e.glow, 0.55);
  }
}
function ptBrows(c, e, b, ang) { for (const s of [-1, 1]) { const cx = 200 + s * e.dx, by = e.y + (b.y || -17), w = b.w || 20, th = b.th || 5.5; ptG(c, [[cx - s * w * 0.6, by + ang * 7], [cx, by + 1 - ang], [cx + s * w * 0.7, by - ang * 3 + 2], [cx, by - th - ang], [cx - s * w * 0.62, by + ang * 7 - th]], b.col, 0); } }
function ptNose(c, o, y, w = 7) { const ey = o.eye.y; c.fillStyle = o.sh; c.beginPath(); c.moveTo(204, ey + 8); c.lineTo(200 + w + 4, y - 1); c.lineTo(204, y + 2); c.fill(); ptL(c, [[203, ey + 8], [200 + w + 2, y - 7], [200 + w * 0.7, y]], 2); ptL(c, [[200 - w, y + 1], [200, y + 5], [200 + w, y + 1]], 2); }
function ptMouth(c, y, w, type, lip) {
  const L = 200 - w, R = 200 + w; c.strokeStyle = lip || PT.INK; c.lineWidth = 2.8; c.lineCap = 'round'; c.beginPath();
  if (type === 'smile') { c.moveTo(L, y - 2); c.quadraticCurveTo(200, y + 8, R, y - 2); c.stroke(); }
  else if (type === 'smirk') { c.moveTo(L, y + 1); c.quadraticCurveTo(202, y + 5, R + 2, y - 5); c.stroke(); }
  else if (type === 'frown') { c.moveTo(L, y + 3); c.quadraticCurveTo(200, y - 4, R, y + 3); c.stroke(); }
  else if (type === 'open' || type === 'grin') { const d = type === 'grin' ? 15 : 13, up = type === 'grin' ? -3 : 0; c.moveTo(L, y + up); c.quadraticCurveTo(200, y + (type === 'grin' ? 4 : -4), R, y + up); c.quadraticCurveTo(200, y + d + 6, L, y + up); c.closePath(); c.fillStyle = '#3a0f16'; c.fill(); c.save(); c.clip(); c.fillStyle = '#f3ead8'; c.fillRect(L, y - 6, w * 2, type === 'grin' ? 10 : 7); c.fillStyle = '#c2475a'; c.beginPath(); c.ellipse(200, y + d + 2, w * 0.6, 6, 0, 0, TAU); c.fill(); c.restore(); c.strokeStyle = PT.INK; c.lineWidth = 2.6; c.stroke(); }
  else { c.moveTo(L, y); c.quadraticCurveTo(200, y + 2.5, R, y); c.stroke(); }
  c.strokeStyle = 'rgba(20,10,20,0.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(200 - w * 0.45, y + (type === 'open' || type === 'grin' ? 21 : 9)); c.quadraticCurveTo(200, y + (type === 'open' || type === 'grin' ? 24 : 12), 200 + w * 0.45, y + (type === 'open' || type === 'grin' ? 21 : 9)); c.stroke();
}
function ptTorc(c, y, w = 30, col = '#f2c14a') { c.strokeStyle = PT.INK; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(200 - w, y - 12); c.quadraticCurveTo(200, y + 22, 200 + w, y - 12); c.stroke(); c.strokeStyle = col; c.lineWidth = 7.5; c.stroke(); c.strokeStyle = shade(col, 0.45); c.lineWidth = 2; c.beginPath(); c.moveTo(200 - w + 4, y - 9); c.quadraticCurveTo(200, y + 16, 200 + w - 12, y - 2); c.stroke(); ptC(c, 200 - 7, y + 6, 6.5, col, 2.5); ptC(c, 200 + 7, y + 6, 6.5, col, 2.5); }
function ptBrooch(c, x, y, r = 13, col = '#f2c14a') { ptC(c, x, y, r, null, 7, PT.INK); ptC(c, x, y, r, null, 4, col); ptL(c, [[x - r - 6, y + r + 5], [x + r + 5, y - r - 6]], 5.5); ptL(c, [[x - r - 6, y + r + 5], [x + r + 5, y - r - 6]], 2.5, shade(col, 0.4)); }
function ptPlaid(c, col, a = 0.5, gap = 34) { c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); for (let i = -520; i < 520; i += gap) { c.moveTo(i, 250); c.lineTo(i + 300, 550); c.moveTo(i + 300 + 60, 250); c.lineTo(i + 60, 550); } c.stroke(); c.restore(); }
/* 一般人形胸像：依序畫後髮→頸→衣→頭→五官→前髮 */
function ptHuman(c, o, ex) {
  const e = o.eye, sy = o.sy || 320, sw = o.sw || 122, nw = o.nw || 25; o.sh = o.sh || ptDark(o.skin, 0.2);
  if (o.back) o.back(c);
  ptG(c, [[200 - nw, o.cy + o.h * 0.5], [200 - nw - 4, sy + 10], [200 + nw + 4, sy + 10], [200 + nw, o.cy + o.h * 0.5]], o.skin, 3);
  ptClip(c, [[200 - nw, o.cy], [200 - nw - 4, sy + 10], [200 + nw + 4, sy + 10], [200 + nw, o.cy]], () => { c.fillStyle = o.sh; c.beginPath(); c.ellipse(204, o.cy + o.h * 0.98, o.w * 0.95, 27, 0, 0, TAU); c.fill(); }, false);
  const torso = ptM([[200, sy + 2], [200 - nw - 8, sy - 5], [200 - sw * 0.72, sy + 6], [200 - sw, sy + 30], [200 - sw - 14, sy + 110], [200 - sw - 8, 580], [200, 580]]);
  ptS(c, torso, o.cloth, 3.4); ptClip(c, torso, () => { c.fillStyle = 'rgba(12,6,16,0.2)'; ptPath(c, [[250, 250], [236, 400], [262, 600], [460, 600], [460, 250]]); c.fill(); if (o.clothIn) o.clothIn(c); c.strokeStyle = 'rgba(23,14,22,0.55)'; c.lineWidth = 2.6; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(200 + sd * sw * 0.8, sy + 52); c.quadraticCurveTo(200 + sd * sw * 0.7, sy + 130, 200 + sd * sw * 0.76, 580); c.stroke(); } });
  if (o.cloak) o.cloak(c, torso);
  const head = ptHeadPts(o); ptS(c, head, o.skin, 3.4);
  ptClip(c, head, () => { c.fillStyle = o.sh; ptPath(c, [[200 + o.w * 0.7, o.cy - o.h * 1.1], [200 + o.w * 0.52, o.cy - o.h * 0.25], [200 + o.w * 0.72, o.cy + o.h * 0.3], [200 + o.w * 0.3, o.cy + o.h * 1.1], [200 + o.w * 1.3, o.cy + o.h * 1.1], [200 + o.w * 1.3, o.cy - o.h * 1.1]]); c.fill(); c.globalAlpha = 0.5; for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(200 + sd * e.dx, e.y - 9, (e.ew || 15) * 1.25, 9, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); c.ellipse(200 - o.w * 0.42, o.cy - o.h * 0.5, o.w * 0.3, o.h * 0.2, -0.3, 0, TAU); c.fill(); if (o.skinIn) o.skinIn(c); });
  if (o.mid) o.mid(c);
  const ang = ex === 'a' ? 0.95 : ex === 's' ? -0.25 : (o.browAng === undefined ? 0.2 : o.browAng);
  ptEyes(c, o, e, ex === 'a' ? 0.28 : ex === 's' ? 0.12 : 0); ptBrows(c, e, o.brow, ang); ptNose(c, o, o.noseY || e.y + 34, o.noseW || 7);
  ptMouth(c, o.mouthY || e.y + 54, o.mouthW || 15, ex === 's' ? (o.smile || 'smile') : ex === 'a' ? (o.angry || 'frown') : ex === 'o' ? 'open' : (o.mouth || 'neutral'), o.lip);
  if (o.front) o.front(c);
}
const PORTRAITS = {
  /* 凱爾：主角。石灰刺髮、靛藍紋身、金頸環、番紅花長衫與茜紅格紋斗篷 */
  cael(c, ex) {
    ptHalo(c, '#f2c14a', { a: 0.3 });
    ptHuman(c, { skin: '#e7c19a', cy: 205, w: 60, h: 78, jaw: 0.8, chin: 0.34, cloth: '#dfa233', nw: 26,
      eye: { y: 205, dx: 27, iris: '#3fa8ff', glow: null, tilt: 2 }, brow: { col: '#6a5a44', w: 22, th: 6 }, mouth: 'neutral', browAng: 0.35,
      back(c) { ptG(c, ptSpikes(200, 196, 64, 128, -Math.PI * 1.02, Math.PI * 0.02, 7, 3), '#e9dfc4', 3.4); },
      clothIn(c) { c.fillStyle = '#b97f1e'; c.fillRect(120, 300, 160, 16); c.strokeStyle = PT.INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(200, 330); c.lineTo(200, 560); c.stroke(); },
      cloak(c) { const k = [[62, 344], [120, 318], [215, 400], [318, 520], [330, 580], [50, 580]]; ptS(c, k, '#b5332d', 3.4); ptClip(c, k, () => { ptPlaid(c, '#f0c85a', 0.55); ptPlaid(c, '#5a141c', 0.5, 17); c.fillStyle = 'rgba(12,6,16,0.25)'; c.fillRect(40, 440, 320, 140); }); ptBrooch(c, 128, 348, 14); ptTorc(c, 306, 31); },
      skinIn(c) { ptSpiral(c, 160, 236, 12, '#2f6fd0', 2.6, 1.8, 0.5, 1); c.strokeStyle = '#2f6fd0'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(226, 226); c.lineTo(250, 222); c.moveTo(228, 235); c.lineTo(248, 233); c.moveTo(196, 140); c.lineTo(200, 160); c.lineTo(204, 140); c.stroke(); },
      front(c) { ptG(c, [[140, 172], [146, 134], [160, 160], [172, 122], [186, 154], [200, 118], [214, 154], [228, 122], [240, 160], [254, 134], [260, 172], [262, 150], [250, 124], [200, 108], [150, 124], [138, 150]], '#f6efdc', 3.2); }
    }, ex);
  },
  /* 達格達：善神、大釜之主。赤褐大鬍、編辮金環 */
  dagda(c, ex) {
    ptHalo(c, '#ffb066', { a: 1.2 });
    ptHuman(c, { skin: '#dba882', cy: 196, w: 68, h: 80, jaw: 0.92, chin: 0.5, cloth: '#6a4a2c', sw: 140, sy: 318, nw: 34,
      eye: { y: 192, dx: 30, ew: 14, eh: 6.5, iris: '#6a4a22', lid: 0.2 }, brow: { col: '#7a3a1c', w: 28, th: 9, y: -16 }, mouth: 'smile', smile: 'grin', browAng: -0.1, noseW: 10, noseY: 230, mouthY: 250, mouthW: 19,
      back(c) { ptS(c, [[118, 150], [140, 96], [200, 78], [260, 96], [284, 150], [300, 250], [272, 300], [128, 300], [100, 250]], '#8a3f1c', 3.4); },
      clothIn(c) { c.fillStyle = '#4a3220'; c.fillRect(0, 430, 400, 150); c.fillStyle = '#c9a24a'; c.fillRect(0, 424, 400, 9); },
      cloak(c) { ptS(c, [[40, 372], [110, 322], [200, 352], [290, 322], [360, 372], [372, 440], [200, 412], [28, 440]], '#8a6a44', 3.2); ptC(c, 200, 392, 10, '#c9a24a', 3); },
      front(c) {
        const beard = [[132, 226], [140, 268], [128, 330], [150, 400], [182, 372], [200, 430], [218, 372], [250, 400], [272, 330], [260, 268], [268, 226], [246, 250], [222, 236], [200, 244], [178, 236], [154, 250]];
        ptS(c, beard, '#a84f22', 3.4); ptClip(c, beard, () => { c.fillStyle = 'rgba(12,6,16,0.25)'; c.fillRect(214, 220, 80, 230); c.strokeStyle = 'rgba(60,20,8,0.55)'; c.lineWidth = 2.2; for (const x of [150, 168, 186, 214, 232, 250]) { c.beginPath(); c.moveTo(x, 262); c.quadraticCurveTo(x + (x < 200 ? -6 : 6), 320, x + (x < 200 ? 4 : -4), 392); c.stroke(); } });
        ptS(c, [[150, 240], [172, 228], [198, 236], [200, 246], [202, 236], [228, 228], [250, 240], [226, 254], [200, 250], [174, 254]], '#b85a28', 3);
        ptMouth(c, 262, 15, ex === 'a' ? 'frown' : ex === 'o' ? 'open' : 'smile');
        for (const x of [164, 236]) { c.fillStyle = '#f2c14a'; c.strokeStyle = PT.INK; c.lineWidth = 2.4; c.beginPath(); c.roundRect(x - 9, 386, 18, 11, 3); c.fill(); c.stroke(); }
        ptS(c, [[126, 176], [136, 126], [170, 104], [200, 112], [230, 104], [264, 126], [274, 176], [258, 148], [230, 134], [200, 142], [170, 134], [142, 148]], '#a84f22', 3.2);
        c.strokeStyle = PT.INK; c.lineWidth = 8; c.beginPath(); c.moveTo(134, 150); c.quadraticCurveTo(200, 122, 266, 150); c.stroke(); c.strokeStyle = '#f2c14a'; c.lineWidth = 4.5; c.stroke(); ptC(c, 200, 135, 7, '#ff8a3c', 2.5);
      }
    }, ex);
  },
  /* 塔拉尼斯：雷輪之主 */
  taranis(c, ex) {
    ptHalo(c, '#ffe066', { a: 2 });
    c.strokeStyle = rgba('#ffe066', 0.7); c.lineWidth = 7; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2; c.beginPath(); c.moveTo(200 + Math.cos(a) * 60, 205 + Math.sin(a) * 60); c.lineTo(200 + Math.cos(a) * 158, 205 + Math.sin(a) * 158); c.stroke(); }
    ptHuman(c, { skin: '#cbb9a8', cy: 205, w: 61, h: 80, jaw: 0.84, chin: 0.4, cloth: '#27365e', sw: 128, nw: 28,
      eye: { y: 203, dx: 27, iris: '#fff7c0', pupil: false, sclera: '#fffbe0', glow: '#ffe066', lid: 0.15 }, brow: { col: '#dfe4ea', w: 26, th: 8 }, mouth: 'frown', browAng: 0.7, noseW: 8,
      back(c) { ptG(c, ptSpikes(200, 190, 64, 138, -Math.PI * 1.2, Math.PI * 0.2, 8, 5), '#aeb8c4', 3.4); },
      clothIn(c) { c.strokeStyle = '#ffe066'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(150, 410); c.lineTo(172, 440); c.lineTo(158, 446); c.lineTo(184, 490); c.stroke(); ptC(c, 250, 420, 22, null, 4, '#ffe066'); ptC(c, 250, 420, 5, '#ffe066'); c.lineWidth = 2.5; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.beginPath(); c.moveTo(250, 420); c.lineTo(250 + Math.cos(a) * 21, 420 + Math.sin(a) * 21); c.stroke(); } },
      cloak(c) { ptS(c, [[58, 350], [118, 316], [200, 348], [282, 316], [342, 350], [356, 400], [200, 384], [44, 400]], '#3a4c7c', 3.2); ptTorc(c, 304, 30, '#d8dde6'); },
      front(c) {
        const b = [[140, 236], [146, 290], [170, 380], [190, 330], [200, 400], [210, 330], [230, 380], [254, 290], [260, 236], [236, 262], [200, 250], [164, 262]]; ptS(c, b, '#c4ccd6', 3.4); ptClip(c, b, () => { c.fillStyle = 'rgba(12,6,16,0.25)'; c.fillRect(212, 230, 60, 180); });
        ptS(c, [[156, 246], [178, 236], [200, 244], [222, 236], [244, 246], [222, 258], [200, 252], [178, 258]], '#dfe4ea', 2.8); ptMouth(c, 268, 12, ex === 'o' ? 'open' : ex === 's' ? 'smile' : 'frown');
        ptG(c, [[138, 170], [150, 128], [166, 152], [182, 116], [200, 146], [218, 116], [234, 152], [250, 128], [262, 170], [246, 150], [200, 136], [154, 150]], '#dfe4ea', 3.2);
        c.strokeStyle = '#ffe066'; c.lineWidth = 3; c.beginPath(); c.moveTo(236, 180); c.lineTo(244, 196); c.lineTo(238, 198); c.lineTo(248, 218); c.stroke();
      }
    }, ex);
  },
  /* 馬南南：海之子，霧的兜帽 */
  manannan(c, ex) {
    ptHalo(c, '#4fc3f7', { a: 3 });
    c.strokeStyle = rgba('#bfefff', 0.5); c.lineWidth = 4; for (const y of [120, 170, 290]) { c.beginPath(); for (let x = 30; x <= 370; x += 10) { const yy = y + Math.sin(x * 0.05 + y) * 9; x === 30 ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke(); }
    ptHuman(c, { skin: '#cddccc', cy: 208, w: 58, h: 78, jaw: 0.78, chin: 0.36, cloth: '#2c5f74', sw: 126,
      eye: { y: 206, dx: 26, iris: '#2fb6c8', lid: 0.3, eh: 7 }, brow: { col: '#7fa8a8', w: 22, th: 5 }, mouth: 'smile', browAng: -0.1,
      back(c) { ptS(c, [[104, 240], [96, 150], [140, 88], [200, 70], [260, 88], [304, 150], [296, 240], [318, 330], [82, 330]], '#3d7f96', 3.4); ptS(c, [[124, 226], [120, 160], [152, 110], [200, 96], [248, 110], [280, 160], [276, 226], [284, 300], [116, 300]], '#16303c', 0); },
      clothIn(c) { c.strokeStyle = '#8fdcf0'; c.lineWidth = 3; for (const y of [420, 456, 492]) { c.beginPath(); for (let x = 60; x <= 340; x += 8) { const yy = y + Math.sin(x * 0.09 + y) * 6; x === 60 ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke(); } },
      cloak(c) { ptS(c, [[52, 360], [112, 312], [176, 340], [200, 372], [224, 340], [288, 312], [348, 360], [360, 410], [200, 396], [40, 410]], '#3d7f96', 3.2); ptC(c, 200, 372, 13, '#e8f6f0', 3); ptSpiral(c, 200, 372, 9, '#3d7f96', 2, 1.6); },
      front(c) {
        const b = [[144, 240], [140, 300], [158, 372], [176, 336], [190, 410], [204, 344], [222, 396], [240, 330], [258, 300], [256, 240], [232, 262], [200, 252], [168, 262]]; ptS(c, b, '#8fc8c0', 3.4); ptClip(c, b, () => { c.fillStyle = 'rgba(12,6,16,0.22)'; c.fillRect(212, 230, 60, 190); c.strokeStyle = 'rgba(20,70,80,0.5)'; c.lineWidth = 2; for (const x of [160, 180, 220, 240]) { c.beginPath(); c.moveTo(x, 270); c.quadraticCurveTo(x - 8, 310, x + 4, 360); c.stroke(); } });
        ptS(c, [[158, 248], [180, 238], [200, 246], [220, 238], [242, 248], [220, 260], [200, 254], [180, 260]], '#a8dcd4', 2.8); ptMouth(c, 268, 12, ex === 'a' ? 'frown' : ex === 'o' ? 'open' : 'smile');
        ptS(c, [[122, 214], [118, 158], [150, 110], [200, 94], [250, 110], [282, 158], [278, 214], [262, 160], [236, 132], [200, 124], [164, 132], [138, 160]], '#4a94ac', 3.4);
      }
    }, ex);
  },
  /* 茉莉甘：戰鴉女王 */
  morrigan(c, ex) {
    ptHalo(c, '#ff5a5a', { a: 4 });
    ptHuman(c, { skin: '#ece2e2', cy: 206, w: 56, h: 78, jaw: 0.7, chin: 0.22, cloth: '#1c1420', sw: 116, nw: 21, lip: '#8a1424',
      eye: { y: 206, dx: 25, iris: '#e8203a', glow: '#ff3a4a', tilt: 5, lash: true, ew: 16 }, brow: { col: '#17101c', w: 22, th: 4.5 }, mouth: 'smirk', smile: 'smirk', browAng: 0.45, noseW: 5.5,
      back(c) { ptS(c, [[120, 150], [140, 92], [200, 74], [260, 92], [280, 150], [300, 300], [322, 470], [262, 520], [138, 520], [78, 470], [100, 300]], '#17101c', 3.4);
        for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.93 + i * 0.26, x = 200 + Math.cos(a) * 82, y = 168 + Math.sin(a) * 82; c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); ptS(c, [[0, 8], [-9, -18], [0, -52], [9, -18]], i % 2 ? '#2a1c30' : '#17101c', 2.6); c.strokeStyle = '#7a2a3a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 4); c.lineTo(0, -44); c.stroke(); c.restore(); } },
      cloak(c) { for (let i = 0; i < 9; i++) { const k = i - 4, x = 200 + k * 36, y = 348 + Math.abs(k) * 7; c.save(); c.translate(x, y); c.rotate(k * 0.16); ptS(c, [[0, -34], [-22, 10], [0, 78], [22, 10]], i % 2 ? '#2a1c30' : '#1c1420', 3); c.strokeStyle = '#7a2a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -22); c.lineTo(0, 62); c.stroke(); c.restore(); } ptTorc(c, 302, 26, '#c8ccd6'); },
      skinIn(c) { c.fillStyle = 'rgba(200,24,44,0.78)'; c.fillRect(120, 195, 160, 21); },
      front(c) { ptS(c, [[136, 250], [130, 170], [150, 120], [200, 100], [250, 120], [270, 170], [264, 250], [252, 180], [226, 138], [204, 150], [196, 132], [170, 142], [148, 184]], '#17101c', 3.2); ptL(c, [[150, 150], [144, 200], [140, 246]], 2, '#4a3a58'); ptL(c, [[250, 150], [256, 200], [260, 246]], 2, '#4a3a58'); }
    }, ex);
  },
  /* 魯格：長臂的光之神 */
  lugh(c, ex) {
    ptHalo(c, '#ffb347', { a: 5 });
    c.fillStyle = rgba('#ffe9a8', 0.55); for (let i = 0; i < 16; i++) { const a = i * TAU / 16; c.beginPath(); c.moveTo(200 + Math.cos(a - 0.05) * 96, 205 + Math.sin(a - 0.05) * 96); c.lineTo(200 + Math.cos(a) * (i % 2 ? 150 : 168), 205 + Math.sin(a) * (i % 2 ? 150 : 168)); c.lineTo(200 + Math.cos(a + 0.05) * 96, 205 + Math.sin(a + 0.05) * 96); c.fill(); }
    c.save(); c.translate(326, 150); c.rotate(0.2); ptG(c, [[-5, 400], [-5, 20], [5, 20], [5, 400]], '#7a5a34', 3); ptG(c, [[0, -70], [17, -18], [7, 10], [7, 26], [-7, 26], [-7, 10], [-17, -18]], '#f6f2e0', 3.2); c.strokeStyle = '#ffb347'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -56); c.lineTo(0, 18); c.stroke(); c.restore(); ptGlow(c, 318, 120, 60, '#ffd76a', 0.55);
    ptHuman(c, { skin: '#f0cfa0', cy: 205, w: 57, h: 77, jaw: 0.74, chin: 0.28, cloth: '#f3ead2', sw: 120, nw: 23,
      eye: { y: 205, dx: 26, iris: '#ff9a1a', glow: '#ffb347', tilt: 3 }, brow: { col: '#b8862a', w: 22, th: 5 }, mouth: 'smirk', smile: 'smile', browAng: 0.1, noseW: 6,
      back(c) { ptS(c, [[118, 160], [136, 96], [200, 76], [264, 96], [282, 160], [296, 250], [286, 330], [246, 300], [154, 300], [114, 330], [104, 250]], '#e8b23a', 3.4); },
      clothIn(c) { c.strokeStyle = '#e0a83a'; c.lineWidth = 3; c.beginPath(); triskele(c, 200, 440, 34, 0); c.stroke(); },
      cloak(c) { const k = [[338, 344], [282, 318], [196, 396], [96, 520], [84, 580], [350, 580]]; ptS(c, k, '#2f8a5a', 3.4); ptClip(c, k, () => { ptPlaid(c, '#f2c14a', 0.45, 40); c.fillStyle = 'rgba(12,6,16,0.22)'; c.fillRect(250, 300, 120, 280); }); ptBrooch(c, 274, 348, 13); ptTorc(c, 304, 28); },
      front(c) { ptS(c, [[132, 232], [126, 166], [148, 118], [200, 100], [252, 118], [274, 166], [268, 232], [254, 176], [232, 146], [214, 162], [196, 136], [176, 158], [150, 168], [142, 200]], '#f2c24a', 3.2); ptL(c, [[160, 128], [152, 160]], 2, '#b8862a'); ptL(c, [[238, 126], [246, 156]], 2, '#b8862a');
        c.strokeStyle = PT.INK; c.lineWidth = 8; c.beginPath(); c.moveTo(136, 156); c.quadraticCurveTo(200, 134, 264, 156); c.stroke(); c.strokeStyle = '#fff3c0'; c.lineWidth = 4.5; c.stroke(); ptC(c, 200, 143, 9, '#ffb347', 2.6); ptGlow(c, 200, 143, 22, '#ffe9a8', 0.7); }
    }, ex);
  },
  /* 布麗姬：聖焰女神 */
  brigid(c, ex) {
    ptHalo(c, '#f7e3a6', { a: 0.9 });
    ptHuman(c, { skin: '#f3d3b4', cy: 207, w: 55, h: 76, jaw: 0.7, chin: 0.24, cloth: '#f3efe2', sw: 114, nw: 21, lip: '#b0443a',
      eye: { y: 206, dx: 25, iris: '#3f9a5a', tilt: 3, lash: true }, brow: { col: '#a8431c', w: 21, th: 4.5 }, mouth: 'smile', browAng: -0.15, noseW: 5.5,
      back(c) { const h = [[114, 170], [132, 100], [200, 78], [268, 100], [286, 170], [312, 260], [300, 330], [332, 400], [300, 470], [318, 540], [82, 540], [100, 470], [68, 400], [100, 330], [88, 260]]; ptS(c, h, '#d8501c', 3.4); ptClip(c, h, () => { c.fillStyle = '#ff9a2a'; for (const q of [[92, 420, 28], [306, 430, 30], [120, 500, 30], [280, 506, 30]]) { c.beginPath(); c.ellipse(q[0], q[1], q[2], q[2] * 1.7, 0, 0, TAU); c.fill(); } c.fillStyle = 'rgba(12,6,16,0.2)'; c.fillRect(250, 80, 120, 470); });
        for (const q of [[70, 330, -0.4], [330, 322, 0.4], [56, 420, -0.2], [344, 414, 0.25]]) { c.save(); c.translate(q[0], q[1]); c.rotate(q[2]); ptS(c, [[0, 18], [-11, -4], [0, -34], [11, -4]], '#ffb43a', 2.4); c.restore(); ptGlow(c, q[0], q[1], 30, '#ff8a2a', 0.5); } },
      clothIn(c) { c.fillStyle = '#3f8a5a'; c.fillRect(0, 300, 400, 12); c.fillRect(193, 310, 14, 270); },
      cloak(c) { ptS(c, [[64, 352], [122, 316], [200, 356], [278, 316], [336, 352], [348, 404], [200, 388], [52, 404]], '#e8e2d0', 3.2); c.save(); c.translate(200, 372); for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); ptG(c, [[-4.5, -17], [0.5, -17], [0.5, -4], [-4.5, -4]], '#c9a24a', 2); } ptG(c, [[-4.5, -4.5], [4.5, -4.5], [4.5, 4.5], [-4.5, 4.5]], '#e8c86a', 2); c.restore(); },
      skinIn(c) { c.fillStyle = 'rgba(170,90,50,0.55)'; for (const q of [[166, 228], [174, 234], [160, 236], [226, 228], [234, 234], [240, 227], [200, 224]]) { c.beginPath(); c.arc(q[0], q[1], 1.7, 0, TAU); c.fill(); } c.fillStyle = 'rgba(230,110,90,0.22)'; c.beginPath(); c.ellipse(164, 238, 15, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(236, 238, 15, 9, 0, 0, TAU); c.fill(); },
      front(c) { ptS(c, [[134, 240], [128, 168], [150, 120], [200, 102], [250, 120], [272, 168], [266, 240], [256, 184], [238, 150], [200, 164], [176, 140], [150, 176]], '#e8601f', 3.2); ptL(c, [[176, 122], [160, 160], [150, 210]], 2, '#ffb43a'); ptL(c, [[226, 122], [244, 160], [254, 214]], 2, '#a8380e');
        c.strokeStyle = PT.INK; c.lineWidth = 7; c.beginPath(); c.moveTo(138, 160); c.quadraticCurveTo(200, 140, 262, 160); c.stroke(); c.strokeStyle = '#f2c14a'; c.lineWidth = 4; c.stroke(); ptS(c, [[200, 158], [191, 144], [200, 120], [209, 144]], '#ffb43a', 2.4); ptGlow(c, 200, 138, 22, '#ff9a2a', 0.7); }
    }, ex);
  },
  /* 凱莉亞赫：寒冬老嫗，藍面獨眼 */
  cailleach(c, ex) {
    ptHalo(c, '#b8ecff', { a: 2.4 });
    c.strokeStyle = rgba('#e6f8ff', 0.75); c.lineWidth = 2.5; for (const q of [[70, 120, 16], [330, 150, 20], [60, 290, 13], [342, 300, 15], [200, 48, 12]]) { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(q[0] - Math.cos(a) * q[2], q[1] - Math.sin(a) * q[2]); c.lineTo(q[0] + Math.cos(a) * q[2], q[1] + Math.sin(a) * q[2]); c.stroke(); } }
    ptHuman(c, { skin: '#9fb9cc', cy: 212, w: 57, h: 76, jaw: 0.72, chin: 0.26, cloth: '#3a3f5a', sw: 118, sy: 326, nw: 20,
      eye: { y: 210, dx: 26, iris: '#e6fbff', glow: '#b8ecff', pupil: true, lid: 0.3, only: -1, eh: 7.5 }, brow: { col: '#eef4f8', w: 24, th: 6 }, mouth: 'frown', smile: 'smirk', browAng: 0.7, noseW: 10, noseY: 252, mouthY: 270,
      back(c) { ptG(c, ptSpikes(200, 200, 70, 150, -Math.PI * 1.25, Math.PI * 0.25, 11, 7), '#eef4f8', 3.2); ptS(c, [[92, 300], [86, 170], [128, 96], [200, 74], [272, 96], [314, 170], [308, 300], [340, 380], [60, 380]], '#2c3048', 3.4); ptS(c, [[118, 280], [114, 176], [146, 118], [200, 102], [254, 118], [286, 176], [282, 280], [298, 340], [102, 340]], '#12141f', 0); },
      cloak(c) { ptS(c, [[46, 372], [104, 322], [176, 346], [200, 388], [224, 346], [296, 322], [354, 372], [368, 440], [200, 420], [32, 440]], '#2c3048', 3.2); c.strokeStyle = '#b8ecff'; c.lineWidth = 2.5; c.beginPath(); for (let x = 60; x <= 340; x += 20) { c.moveTo(x, 420 + Math.abs(x - 200) * 0.06); c.lineTo(x + 10, 404 + Math.abs(x - 200) * 0.06); c.lineTo(x + 20, 420 + Math.abs(x - 200) * 0.06); } c.stroke(); ptC(c, 200, 384, 11, '#b8ecff', 3); },
      skinIn(c) { c.strokeStyle = 'rgba(40,60,90,0.55)'; c.lineWidth = 1.8; c.beginPath(); for (const q of [[150, 176, 250, 176], [156, 166, 244, 166], [146, 232, 164, 244], [254, 232, 236, 244], [170, 262, 180, 284], [230, 262, 220, 284]]) { c.moveTo(q[0], q[1]); c.quadraticCurveTo((q[0] + q[2]) / 2, (q[1] + q[3]) / 2 - 5, q[2], q[3]); } c.stroke(); },
      front(c) { ptL(c, [[210, 210], [226, 206], [244, 212]], 3.4); ptL(c, [[220, 196], [234, 224]], 2, '#5a7088'); ptL(c, [[230, 194], [242, 220]], 2, '#5a7088');
        ptS(c, [[124, 238], [120, 172], [148, 124], [200, 106], [252, 124], [280, 172], [276, 238], [262, 176], [236, 146], [212, 158], [190, 138], [162, 150], [140, 186]], '#eef4f8', 3.2); ptL(c, [[148, 150], [136, 200], [132, 246]], 2, '#a8bccc'); }
    }, ex);
  },
  /* 艾波娜：馬之女神 */
  epona(c, ex) {
    ptHalo(c, '#9be86b', { a: 1.6 });
    ptHuman(c, { skin: '#eac6a0', cy: 207, w: 56, h: 76, jaw: 0.74, chin: 0.26, cloth: '#3f8a4a', sw: 116, nw: 22, lip: '#a8483a',
      eye: { y: 206, dx: 25, iris: '#7a4a1c', tilt: 2, lash: true, ew: 16, eh: 9 }, brow: { col: '#5a2f14', w: 21, th: 5 }, mouth: 'smile', smile: 'smile', browAng: -0.25, noseW: 5.5,
      back(c) { const m = [[250, 96], [300, 70], [346, 110], [352, 200], [330, 300], [352, 400], [318, 480], [300, 400], [296, 300], [280, 200], [262, 150]]; ptS(c, m, '#7a3f1a', 3.4); ptClip(c, m, () => { c.strokeStyle = '#a8602a'; c.lineWidth = 3; for (const k of [0, 14, 28]) { c.beginPath(); c.moveTo(280 + k, 100); c.quadraticCurveTo(330 + k, 240, 304 + k, 460); c.stroke(); } });
        ptS(c, [[120, 180], [136, 100], [200, 80], [264, 100], [280, 180], [284, 260], [116, 260]], '#7a3f1a', 3.4); ptS(c, [[272, 96], [292, 84], [300, 106], [284, 116]], '#f2c14a', 2.6); },
      clothIn(c) { c.strokeStyle = '#d8f0a8'; c.lineWidth = 3; c.beginPath(); c.moveTo(150, 520); c.quadraticCurveTo(170, 440, 160, 400); for (const q of [[156, 420, -14], [162, 440, 14], [158, 460, -14], [164, 480, 14]]) { c.moveTo(q[0], q[1]); c.lineTo(q[0] + q[2], q[1] - 16); } c.stroke(); },
      cloak(c) { ptS(c, [[62, 354], [120, 316], [200, 350], [280, 316], [338, 354], [350, 404], [200, 386], [50, 404]], '#2f6a3a', 3.2); ptC(c, 200, 370, 14, '#f2c14a', 3); c.fillStyle = PT.INK; ptPoly(c, [[193, 378], [192, 368], [197, 362], [200, 357], [203, 362], [209, 368], [209, 374], [204, 373], [202, 378]]); c.fill(); ptTorc(c, 302, 26); },
      skinIn(c) { c.fillStyle = 'rgba(230,110,80,0.25)'; c.beginPath(); c.ellipse(164, 238, 15, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(236, 238, 15, 9, 0, 0, TAU); c.fill(); },
      front(c) { ptS(c, [[134, 226], [128, 164], [150, 118], [200, 100], [250, 118], [272, 164], [268, 226], [258, 176], [236, 142], [206, 150], [180, 172], [150, 174]], '#8a4a20', 3.2); ptL(c, [[236, 130], [252, 164], [258, 204]], 2, '#5a2f14'); ptL(c, [[170, 124], [152, 160]], 2, '#b8702f');
        for (const q of [[140, 150, -0.5], [150, 132, -0.2], [166, 120, 0.1]]) { c.save(); c.translate(q[0], q[1]); c.rotate(q[2]); ptS(c, [[0, 6], [-5, -4], [0, -18], [5, -4]], '#f2d76a', 2); c.restore(); } }
    }, ex);
  },
  /* 菲莉：流浪的吟遊詩人，紅色長辮、羽毛帽、背著魯特琴 */
  bard(c, ex) {
    ptHalo(c, '#7fd8e8', { a: 1.1 });
    c.strokeStyle = rgba('#e8f8ff', 0.7); c.lineWidth = 2.4;
    for (const q of [[64, 140, 0], [338, 170, 1], [52, 280, 1], [350, 300, 0]]) { c.beginPath(); c.ellipse(q[0], q[1] + 14, 6, 4.5, -0.4, 0, TAU); c.fillStyle = rgba('#e8f8ff', 0.7); c.fill(); c.beginPath(); c.moveTo(q[0] + 5, q[1] + 13); c.lineTo(q[0] + 5, q[1] - 12); c.lineTo(q[0] + 15, q[1] - 6 + q[2] * 4); c.stroke(); }   // 飄在身後的音符
    ptHuman(c, { skin: '#f6dcc6', cy: 212, w: 53, h: 75, jaw: 0.7, chin: 0.24, cloth: '#e8dcc0', sw: 110, nw: 20, lip: '#c0506a',
      eye: { y: 211, dx: 24, iris: '#2a8a9a', tilt: 3, lash: true, ew: 15 }, brow: { col: '#a03a1e', w: 20, th: 4 }, mouth: 'smile', smile: 'grin', browAng: -0.2, noseW: 5,
      back(c) {
        ptS(c, [[118, 186], [130, 110], [200, 86], [270, 110], [284, 186], [282, 266], [118, 266]], '#b8441e', 3.4);
        c.save(); c.translate(318, 430); c.rotate(-0.55);                                           // 背在身後的魯特琴
        ptL(c, [[0, -40], [0, -250]], 15); ptL(c, [[0, -40], [0, -250]], 9, '#7a4a22'); ptS(c, [[-14, -250], [-10, -290], [12, -292], [14, -250]], '#5a3416', 3);
        c.beginPath(); c.ellipse(0, 20, 62, 74, 0, 0, TAU); ptFill(c, '#c88a3a', 3.4); c.beginPath(); c.ellipse(-12, 14, 40, 54, 0, 0, TAU); c.fillStyle = 'rgba(255,230,170,0.25)'; c.fill();
        ptC(c, 0, 0, 15, '#3a2210', 2.4); c.restore();
      },
      clothIn(c) { c.fillStyle = '#a87a3a'; c.fillRect(0, 404, 400, 12); c.strokeStyle = '#2a6a7a'; c.lineWidth = 3; c.beginPath(); for (let x = 140; x <= 260; x += 16) { c.moveTo(x, 330); c.lineTo(x + 8, 346); c.lineTo(x + 16, 330); } c.stroke(); },
      cloak(c) { ptS(c, [[56, 356], [118, 316], [176, 340], [200, 372], [224, 340], [282, 316], [344, 356], [356, 420], [200, 396], [44, 420]], '#2a6a7a', 3.2); ptL(c, [[80, 392], [130, 352]], 2, '#4a9aaa'); ptL(c, [[320, 392], [272, 352]], 2, '#1c4a56'); ptBrooch(c, 200, 378, 12, '#f2c14a'); },
      skinIn(c) { c.fillStyle = 'rgba(230,110,90,0.25)'; c.beginPath(); c.ellipse(166, 240, 14, 8, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(234, 240, 14, 8, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(170,90,50,0.5)'; for (const q of [[160, 232], [168, 237], [232, 233], [240, 237]]) { c.beginPath(); c.arc(q[0], q[1], 1.6, 0, TAU); c.fill(); } },
      front(c) {
        ptS(c, [[136, 236], [130, 170], [152, 126], [200, 110], [250, 126], [272, 170], [266, 236], [256, 186], [232, 154], [196, 166], [172, 150], [150, 180]], '#d0582a', 3.2); ptL(c, [[172, 128], [156, 166], [148, 214]], 2, '#ff9a5a');
        for (let i = 0; i < 9; i++) { const y = 246 + i * 24, x = 136 - Math.sin(i * 0.45) * 10; c.beginPath(); c.ellipse(x, y, 15 - i * 0.5, 15, 0.4, 0, TAU); ptFill(c, i % 2 ? '#c8502a' : '#b8441e', 2.6); ptL(c, [[x - 9, y - 2], [x + 7, y + 6]], 1.8, '#8a2e12'); }   // 垂在肩前的長辮
        ptS(c, [[120, 462], [150, 470], [150, 482], [120, 478]], '#2a8a9a', 2.4);
        ptS(c, [[124, 178], [140, 122], [200, 96], [262, 112], [284, 164], [262, 154], [200, 140], [146, 156]], '#2f6a44', 3.2); ptL(c, [[130, 172], [200, 150], [276, 160]], 3, '#8ac87a');   // 羽毛帽
        c.save(); c.translate(250, 124); c.rotate(-0.95); ptS(c, [[0, 0], [-10, -40], [-4, -100], [6, -110], [12, -60], [8, 0]], '#f4f0e0', 2.6); ptL(c, [[2, 0], [0, -104]], 1.6, '#c8c0a0'); for (let k = 1; k < 7; k++) ptL(c, [[1, -k * 14], [-8, -k * 14 - 8]], 1.2, '#c8c0a0'); c.restore();
        ptS(c, [[226, 104], [236, 92], [246, 104], [236, 114]], '#c8502a', 2.2);
      }
    }, ex);
  },
  /* 格倫：戈布紐的學徒鐵匠，光頭、大鬍子、皮圍裙，鎚子扛在肩上 */
  smith(c, ex) {
    ptHalo(c, '#ffb347', { a: 0.4 });
    c.save(); c.globalCompositeOperation = 'lighter'; for (const q of [[70, 400, 90], [330, 420, 80]]) glow(c, q[0], q[1], q[2], '#ff6a1a', 0.35); c.restore();
    c.fillStyle = '#ffd76a'; for (const q of [[60, 210], [84, 160], [330, 140], [350, 230], [44, 330], [356, 330], [110, 110], [300, 96]]) { c.beginPath(); c.arc(q[0], q[1], 2.6, 0, TAU); c.fill(); }   // 火星
    ptHuman(c, { skin: '#d8a07a', cy: 214, w: 60, h: 72, jaw: 0.88, chin: 0.42, cloth: '#5a5a66', sw: 134, nw: 30,
      eye: { y: 208, dx: 26, iris: '#4a7a3a', ew: 14, eh: 7, lid: 0.15 }, brow: { col: '#a8501a', w: 24, th: 7 }, mouth: 'neutral', smile: 'smile', browAng: 0.35, noseW: 10, noseY: 246, mouthY: 262,
      cloak(c) {
        c.save(); c.translate(318, 520); c.rotate(0.32);                                            // 扛在肩上的大鎚
        ptL(c, [[0, 0], [0, -250]], 17); ptL(c, [[0, 0], [0, -250]], 10, '#7a5232'); ptL(c, [[-3, -20], [-3, -240]], 2, '#9a6a42');
        ptG(c, [[-46, -300], [46, -300], [46, -240], [-46, -240]], '#6a6a76', 3.4); ptG(c, [[-46, -300], [46, -300], [46, -288], [-46, -288]], '#9a9aa8', 0); ptG(c, [[-46, -252], [46, -252], [46, -240], [-46, -240]], '#3a3a44', 0); ptG(c, [[-46, -300], [46, -300], [46, -240], [-46, -240]], null, 3.4);
        c.restore();
        ptS(c, [[126, 362], [274, 362], [292, 580], [108, 580]], '#6a4a2a', 3.2); ptL(c, [[134, 362], [150, 320]], 6); ptL(c, [[266, 362], [250, 320]], 6); ptL(c, [[134, 362], [150, 320]], 3, '#4a321c'); ptL(c, [[266, 362], [250, 320]], 3, '#4a321c');
        ptG(c, [[172, 430], [228, 430], [228, 470], [172, 470]], '#4a321c', 2.4); ptL(c, [[120, 500], [280, 500]], 2, '#4a321c');
        c.fillStyle = 'rgba(30,20,20,0.35)'; for (const q of [[160, 400, 18], [240, 520, 22], [140, 540, 14]]) { c.beginPath(); c.ellipse(q[0], q[1], q[2], q[2] * 0.6, 0.3, 0, TAU); c.fill(); }
      },
      skinIn(c) { c.fillStyle = 'rgba(40,28,28,0.3)'; for (const q of [[160, 178, 12], [246, 236, 10], [228, 162, 7]]) { c.beginPath(); c.ellipse(q[0], q[1], q[2], q[2] * 0.6, 0.4, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,240,220,0.35)'; c.beginPath(); c.ellipse(180, 156, 22, 9, -0.3, 0, TAU); c.fill(); c.strokeStyle = 'rgba(80,40,30,0.5)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(236, 186); c.lineTo(250, 214); c.stroke(); },
      front(c) {
        ptS(c, [[138, 226], [150, 264], [176, 284], [200, 288], [224, 284], [250, 264], [262, 226], [278, 282], [264, 344], [232, 388], [200, 400], [168, 388], [136, 344], [122, 282]], '#d86a22', 3.2);   // 大把薑黃鬍子
        c.strokeStyle = '#ffa24a'; c.lineWidth = 2.2; for (const q of [[170, 300, 166, 360], [200, 306, 200, 380], [230, 300, 234, 360], [150, 280, 146, 320], [250, 280, 254, 320]]) { c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] + 4, (q[1] + q[3]) / 2, q[2], q[3]); c.stroke(); }
        ptS(c, [[176, 266], [200, 278], [224, 266], [226, 284], [200, 296], [174, 284]], '#2a1412', 2.4); if (ex === 'o' || ex === 's') { ptS(c, [[184, 274], [216, 274], [212, 284], [188, 284]], '#f3ead8', 0); }
        for (const s of [-1, 1]) ptS(c, [[200, 254], [200 + s * 22, 252], [200 + s * 44, 266], [200 + s * 32, 274], [200 + s * 12, 266]], '#e07a2a', 3);   // 八字鬍
      }
    }, ex);
  },
  /* 基蘭：提燈的老朝聖者，灰兜帽、長長的白鬍子 */
  pilgrim(c, ex) {
    ptHalo(c, '#ffe8a0', { a: 0.2 });
    ptHuman(c, { skin: '#e0c0a0', cy: 222, w: 52, h: 72, jaw: 0.74, chin: 0.32, cloth: '#7a7a72', sw: 118, nw: 20,
      eye: { y: 216, dx: 23, iris: '#6a8aa0', lid: 0.35, ew: 14, eh: 7 }, brow: { col: '#f0f0e8', w: 23, th: 6.5 }, mouth: 'neutral', smile: 'smile', browAng: 0.15, noseW: 9, noseY: 254, mouthY: 270,
      back(c) { ptS(c, [[94, 340], [98, 196], [134, 112], [200, 84], [266, 112], [302, 196], [306, 340]], '#6a6a62', 3.4); ptS(c, [[120, 330], [124, 206], [150, 136], [200, 116], [250, 136], [276, 206], [280, 330]], '#24241f', 0); },
      cloak(c) {
        ptS(c, [[64, 362], [116, 318], [200, 360], [284, 318], [336, 362], [348, 430], [200, 408], [52, 430]], '#8a8a80', 3.2); ptL(c, [[90, 400], [130, 356]], 2, '#a8a8a0');
        ptL(c, [[350, 580], [350, 260]], 10); ptL(c, [[350, 580], [350, 260]], 5, '#6a5032'); ptL(c, [[350, 262], [330, 238]], 4);   // 燈杖
        c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 326, 290, 90, '#ffe08a', 0.75); c.restore();
        ptG(c, [[306, 262], [346, 262], [350, 318], [302, 318]], '#3a3a40', 3); ptG(c, [[312, 270], [340, 270], [343, 310], [309, 310]], '#ffe8a0', 1.6); ptC(c, 326, 292, 8, '#ffffff'); ptG(c, [[300, 256], [352, 256], [344, 246], [308, 246]], '#5a5a66', 2.6);
      },
      skinIn(c) { c.strokeStyle = 'rgba(90,60,40,0.5)'; c.lineWidth = 1.8; c.beginPath(); for (const q of [[156, 180, 244, 180], [162, 170, 238, 170], [146, 236, 160, 250], [254, 236, 240, 250]]) { c.moveTo(q[0], q[1]); c.quadraticCurveTo((q[0] + q[2]) / 2, (q[1] + q[3]) / 2 - 5, q[2], q[3]); } c.stroke(); },
      front(c) {
        ptS(c, [[152, 256], [172, 282], [200, 288], [228, 282], [248, 256], [262, 310], [246, 390], [200, 446], [154, 390], [138, 310]], '#f0f0e8', 3);   // 垂到胸前的白鬍子
        c.strokeStyle = '#c8c8c0'; c.lineWidth = 1.8; for (const q of [[176, 300, 180, 400], [200, 300, 200, 430], [224, 300, 220, 400]]) { c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] - 4, (q[1] + q[3]) / 2, q[2], q[3]); c.stroke(); }
        ptS(c, [[184, 274], [200, 282], [216, 274], [214, 288], [186, 288]], '#3a2420', 2); for (const s of [-1, 1]) ptS(c, [[200, 262], [200 + s * 20, 260], [200 + s * 40, 278], [200 + s * 26, 282], [200 + s * 10, 272]], '#f4f4ee', 2.6);
        ptS(c, [[126, 262], [120, 176], [146, 124], [200, 104], [254, 124], [280, 176], [274, 262], [266, 186], [240, 146], [200, 136], [160, 146], [134, 186]], '#7a7a72', 3.2); ptL(c, [[146, 150], [134, 200], [132, 252]], 2, '#9a9a90');   // 兜帽的邊
      }
    }, ex);
  },
  /* 莫伊拉：養渡鴉的占卜女巫，黑羽披肩、紫色眼睛 */
  seer(c, ex) {
    ptHalo(c, '#c9a8ff', { a: 2.0 });
    const eye = ex === 'a' ? '#ff5aff' : '#b48cff';
    ptHuman(c, { skin: '#ecd6cc', cy: 208, w: 52, h: 76, jaw: 0.68, chin: 0.2, cloth: '#2a2236', sw: 108, nw: 19, lip: '#8a2a5a',
      eye: { y: 207, dx: 24, iris: eye, glow: ex === 'a' || ex === 'o' ? eye : null, tilt: 5, lash: true, ew: 16 }, brow: { col: '#14101c', w: 20, th: 4 }, mouth: 'neutral', smile: 'smirk', browAng: -0.05, noseW: 5,
      back(c) { const h = [[118, 170], [134, 100], [200, 76], [266, 100], [282, 170], [300, 290], [318, 420], [306, 540], [94, 540], [82, 420], [100, 290]]; ptS(c, h, '#14101c', 3.4); ptClip(c, h, () => { c.strokeStyle = '#3a2e4a'; c.lineWidth = 2; for (const q of [[112, 300, 100, 520], [288, 300, 300, 520], [130, 330, 124, 520], [270, 330, 276, 520]]) { c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] - 8, (q[1] + q[3]) / 2, q[2], q[3]); c.stroke(); } }); },
      cloak(c) {
        for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const x = 52 + i * 37 + (j & 1) * 18, y = 336 + j * 24 - Math.abs(x - 200) * 0.12 * (j === 0 ? 1 : 0.4); ptS(c, [[x - 18, y], [x, y + 40], [x + 18, y], [x, y - 6]], ['#1e1a28', '#3a2e4a', '#2a2236', '#5a4a72'][(i + j) % 4], 2.4); }   // 黑羽披肩
        ptC(c, 200, 352, 10, '#c9a8ff', 2.6); ptGlow(c, 200, 352, 20, '#c9a8ff', 0.6);
        c.save(); c.translate(92, 300);                                                                // 停在肩上的渡鴉
        ptS(c, [[-30, 20], [-14, -18], [20, -24], [40, 0], [30, 30], [-4, 40]], '#0e0c14', 3); ptS(c, [[-30, 20], [-60, 44], [-50, 50], [-20, 34]], '#0e0c14', 2.6);
        ptS(c, [[12, -24], [20, -54], [44, -60], [56, -46], [44, -30]], '#0e0c14', 3); ptG(c, [[54, -52], [78, -46], [54, -40]], '#3a3020', 2.4); ptC(c, 44, -48, 4, '#ff3a3a'); ptL(c, [[-6, -4], [24, 8]], 1.8, '#3a2e4a');
        c.restore();
      },
      front(c) {
        ptS(c, [[136, 236], [130, 168], [154, 122], [200, 104], [246, 122], [270, 168], [264, 236], [252, 176], [222, 144], [200, 150], [178, 144], [148, 176]], '#14101c', 3.2); ptL(c, [[200, 108], [200, 148]], 1.8, '#3a2e4a');
        c.strokeStyle = PT.INK; c.lineWidth = 6; c.beginPath(); c.moveTo(140, 156); c.quadraticCurveTo(200, 136, 260, 156); c.stroke(); c.strokeStyle = '#c8c8d8'; c.lineWidth = 3; c.stroke();
        ptS(c, [[200, 152], [192, 140], [200, 126], [208, 140]], '#8a5aff', 2.2); ptGlow(c, 200, 140, 16, '#c9a8ff', 0.6);
      }
    }, ex);
  },
  /* 艾連．特雷亨：三首火龍。中間的頭正對著你，兩側的頭從後面探出來 */
  dragon(c, ex) {
    ptHalo(c, '#ff6a2a', { a: 0.6 });
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 200, 470, 200, '#ff4a1a', 0.45); c.restore();
    const R1 = '#a8341e', R2 = '#7a2216', BELLY = '#e0a050', HORN = '#e8d6a8', EYE = ex === 'a' || ex === 'o' ? '#ffffff' : '#ffd23a';
    const scales = (pts) => ptClip(c, pts, () => { c.strokeStyle = 'rgba(40,8,8,0.45)'; c.lineWidth = 1.6; for (let y = 60; y < 560; y += 16) for (let x = (y / 16 & 1) * 12; x < 400; x += 24) { c.beginPath(); c.arc(x, y, 12, 0.2, Math.PI - 0.2); c.stroke(); } });
    for (const s of [-1, 1]) {                                                       // 兩側的頭
      c.save(); c.translate(-s * 40, -56);                                           // 往內、往上收，免得兩顆頭被畫框切掉
      const X = v => 200 + s * v, neck = [[X(70), 640], [X(84), 420], [X(110), 320], [X(150), 250], [X(176), 236], [X(186), 268], [X(150), 330], [X(140), 430], [X(150), 640]];
      ptS(c, neck, R2, 3.4); scales(neck);
      const hd = [[X(126), 236], [X(146), 196], [X(184), 178], [X(210), 196], [X(200), 228], [X(168), 262], [X(140), 262]]; ptS(c, hd, R2, 3.2);
      ptS(c, [[X(150), 200], [X(136), 150], [X(124), 128], [X(146), 150], [X(164), 192]], HORN, 2.6);
      ptG(c, [[X(170), 206], [X(188), 200], [X(186), 210]], ex === 'a' ? '#ffffff' : '#ffd23a', 2); ptGlow(c, X(180), 206, 14, '#ffb020', 0.6);
      ptL(c, [[X(156), 246], [X(196), 222]], 2.4); c.restore();
    }
    const neck = ptM([[200, 580], [128, 580], [136, 470], [150, 380], [166, 320], [200, 310]]); ptS(c, neck, R1, 3.4); scales(neck);
    ptClip(c, neck, () => { for (let y = 330; y < 580; y += 30) ptG(c, [[170, y], [230, y], [226, y + 24], [174, y + 24]], BELLY, 2.4); });
    for (const s of [-1, 1]) ptS(c, [[200 + s * 50, 170], [200 + s * 86, 110], [200 + s * 118, 64], [200 + s * 104, 110], [200 + s * 72, 180]], HORN, 3);   // 彎角
    for (const s of [-1, 1]) ptG(c, [[200 + s * 74, 220], [200 + s * 120, 200], [200 + s * 96, 236], [200 + s * 126, 250], [200 + s * 80, 262]], R2, 2.8);   // 臉側的鰭
    const head = ptM([[200, 118], [160, 124], [128, 160], [120, 214], [136, 260], [150, 300], [170, 336], [200, 344]]); ptS(c, head, R1, 3.4); scales(head);
    ptClip(c, head, () => { c.fillStyle = 'rgba(30,6,6,0.25)'; c.fillRect(214, 100, 200, 260); });
    for (const s of [-1, 1]) { ptG(c, [[200 + s * 18, 214], [200 + s * 62, 196], [200 + s * 66, 214], [200 + s * 24, 226]], EYE, 3); ptG(c, [[200 + s * 40, 200], [200 + s * 44, 200], [200 + s * 44, 222], [200 + s * 40, 222]], '#1a0606', 0); ptGlow(c, 200 + s * 42, 210, 26, '#ffb020', 0.7); ptL(c, [[200 + s * 14, 196], [200 + s * 70, 178]], 4); }
    for (const s of [-1, 1]) { ptC(c, 200 + s * 16, 300, 5, '#2a0808'); c.save(); c.globalAlpha = 0.5; ptC(c, 200 + s * 24, 284, 9, '#8a8a8a'); ptC(c, 200 + s * 36, 266, 12, '#6a6a6a'); c.restore(); }
    if (ex === 'o') { ptS(c, [[160, 318], [200, 306], [240, 318], [228, 350], [200, 362], [172, 350]], '#3a0808', 3); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 200, 340, 60, '#ffa020', 0.9); c.restore(); }
    else { ptL(c, [[160, 322], [200, 330], [240, 322]], 3.4); c.fillStyle = '#f3ead8'; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = 200 + s * (12 + k * 12); ptG(c, [[x - 4, 324 + k * 0.5], [x + 4, 324 + k * 0.5], [x, 336]], '#f3ead8', 1.4); } }
  },
  /* 艾斯琳：精靈遊俠。銀白長髮、尖耳、翠綠眼睛、葉冠，綠色兜帽披在肩上，背著長弓 */
  ranger(c, ex) {
    ptHalo(c, '#b8f0a0', { a: 0.9 });
    c.fillStyle = 'rgba(200,255,190,0.55)'; for (const q of [[58, 150], [340, 120], [70, 300], [346, 290], [110, 90]]) { c.save(); c.translate(q[0], q[1]); c.rotate(q[0] * 0.03); c.beginPath(); c.ellipse(0, 0, 9, 4, 0, 0, TAU); c.fill(); c.restore(); }   // 飄落的葉子
    const HAIR = '#f2ead2', HAIR2 = '#d8cca8';
    ptHuman(c, { skin: '#fae6d8', cy: 210, w: 51, h: 74, jaw: 0.64, chin: 0.18, cloth: '#3f8a4a', sw: 106, nw: 18, lip: '#d0607a',
      eye: { y: 208, dx: 24, iris: ex === 'a' ? '#4ad07a' : '#2aa060', tilt: 4, lash: true, ew: 17, eh: 9, glow: ex === 'o' ? '#b8f0a0' : null }, brow: { col: '#c8bc98', w: 20, th: 3.5 }, mouth: ex === 'a' ? 'frown' : 'smile', smile: ex === 's' ? 'grin' : 'smirk', browAng: ex === 'a' ? 0.3 : -0.15, noseW: 5,
      back(c) {
        c.save(); c.translate(300, 300); c.rotate(0.38); c.strokeStyle = PT.INK; c.lineWidth = 12; c.beginPath(); c.moveTo(0, -250); c.quadraticCurveTo(46, 0, 0, 250); c.stroke(); c.strokeStyle = '#8a5a2a'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#e8e0c8'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -250); c.lineTo(0, 250); c.stroke(); c.restore();   // 背上的長弓
        ptG(c, [[78, 330], [120, 300], [128, 470], [86, 480]], '#6a4428', 3); for (let i = 0; i < 4; i++) { ptL(c, [[92 + i * 8, 300], [88 + i * 8, 250]], 3, '#c8a878'); ptG(c, [[84 + i * 8, 252], [92 + i * 8, 240], [96 + i * 8, 256]], i % 2 ? '#e8e0c0' : '#c84a3a', 1.6); }   // 箭袋
        const h = [[118, 170], [130, 100], [200, 76], [270, 100], [282, 170], [296, 300], [312, 430], [298, 540], [102, 540], [86, 430], [104, 300]]; ptS(c, h, HAIR, 3.4);
        ptClip(c, h, () => { c.strokeStyle = HAIR2; c.lineWidth = 2.4; for (const q of [[110, 300, 98, 520], [290, 300, 302, 520], [126, 330, 120, 520], [276, 330, 282, 520]]) { c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] - 8, (q[1] + q[3]) / 2, q[2], q[3]); c.stroke(); } });
      },
      clothIn(c) { ptS(c, [[150, 380], [250, 380], [262, 600], [138, 600]], '#7a5232', 0); c.strokeStyle = '#4a3220'; c.lineWidth = 3; c.beginPath(); for (let y = 400; y < 600; y += 26) { c.moveTo(170, y); c.lineTo(230, y + 10); } c.stroke(); ptL(c, [[110, 330], [300, 600]], 9, '#5a3a22'); },   // 皮胸甲、交叉的繫帶、箭袋背帶
      cloak(c) { ptS(c, [[58, 360], [112, 316], [168, 330], [200, 372], [232, 330], [288, 316], [342, 360], [356, 430], [300, 400], [200, 412], [100, 400], [44, 430]], '#2f6a3a', 3.2); ptL(c, [[86, 396], [130, 350]], 2, '#4f9a5a'); ptBrooch(c, 200, 384, 11, '#d8e8c8'); },   // 放下來的綠兜帽
      skinIn(c) { c.fillStyle = 'rgba(240,140,140,0.22)'; c.beginPath(); c.ellipse(164, 240, 15, 8, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(236, 240, 15, 8, 0, 0, TAU); c.fill(); },
      front(c) {
        for (const sd of [-1, 1]) ptG(c, [[200 + sd * 48, 196], [200 + sd * 102, 150], [200 + sd * 52, 236]], '#fae6d8', 3);                                   // 尖耳
        ptS(c, [[134, 238], [128, 166], [152, 118], [200, 100], [252, 116], [274, 164], [268, 238], [258, 180], [236, 146], [208, 164], [184, 140], [156, 176]], HAIR, 3.2);   // 側分瀏海
        ptL(c, [[176, 116], [158, 160], [150, 220]], 2, '#ffffff'); ptL(c, [[236, 128], [256, 170]], 2, HAIR2);
        c.strokeStyle = PT.INK; c.lineWidth = 6; c.beginPath(); c.moveTo(136, 150); c.quadraticCurveTo(200, 122, 264, 150); c.stroke(); c.strokeStyle = '#6ab84a'; c.lineWidth = 3; c.stroke();   // 葉冠
        for (const q of [[150, 140, -0.6], [176, 128, -0.3], [224, 128, 0.3], [250, 140, 0.6]]) { c.save(); c.translate(q[0], q[1]); c.rotate(q[2]); ptS(c, [[0, 0], [-6, -12], [0, -20], [6, -12]], '#8ad06a', 2); c.restore(); }
        ptS(c, [[200, 130], [192, 118], [200, 106], [208, 118]], '#e8f8d8', 2); ptGlow(c, 200, 118, 14, '#b8f0a0', 0.6);
      }
    }, ex);
  },
  /* 普卡：變形妖精商人 */
  puca(c, ex) {
    ptHalo(c, '#ffd76a', { a: 0.2 });
    for (const s of [-1, 1]) { c.save(); c.translate(200 + s * 62, 196); c.rotate(s * 1.05 + (s > 0 ? 0.1 : 0)); ptS(c, [[-18, 10], [-14, -60], [0, -118], [14, -60], [18, 10]], '#2a2430', 3.4); ptS(c, [[-8, 0], [-6, -54], [0, -94], [6, -54], [8, 0]], '#8a5a6a', 0); c.restore(); }
    for (const s of [-1, 1]) { c.save(); c.translate(200 + s * 30, 140); c.rotate(s * 0.25); ptS(c, [[-10, 6], [-7, -30], [s * 4, -58], [8, -28], [10, 6]], '#d9d2b0', 3.2); c.restore(); }
    const body = ptM([[200, 330], [150, 326], [92, 352], [62, 440], [56, 580], [200, 580]]); ptS(c, body, '#5a3f2a', 3.4); ptClip(c, body, () => { ptPlaid(c, '#c9a24a', 0.35, 44); c.fillStyle = 'rgba(12,6,16,0.26)'; c.fillRect(230, 300, 200, 280); });
    const head = ptM([[200, 122], [150, 128], [118, 176], [122, 230], [150, 276], [178, 304], [200, 312]]); ptS(c, head, '#2f2836', 3.4); ptClip(c, head, () => { c.fillStyle = 'rgba(8,4,12,0.4)'; c.fillRect(224, 110, 80, 220); c.fillStyle = '#463a50'; c.beginPath(); c.ellipse(200, 268, 34, 36, 0, 0, TAU); c.fill(); });
    for (const s of [-1, 1]) { const x = 200 + s * 34, y = 202; ptC(c, x, y, 20, '#ffd76a', 3.2); ptC(c, x, y, 20, null, 0); c.fillStyle = '#12080a'; c.beginPath(); c.ellipse(x, y, ex === 'o' ? 7 : 4, 15, 0, 0, TAU); c.fill(); ptC(c, x - 6, y - 7, 4, '#fff'); ptGlow(c, x, y, 34, '#ffd76a', 0.5); if (ex === 'a' || ex === 's') { c.fillStyle = '#2f2836'; c.strokeStyle = PT.INK; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 24, y - 24); c.lineTo(x + 24, y - 24); c.lineTo(x + 24, y - (ex === 'a' ? (s > 0 ? 14 : 4) : 9) + (ex === 'a' && s < 0 ? -10 : 0)); c.lineTo(x - 24, y - (ex === 'a' ? (s > 0 ? 4 : 14) : 9)); c.closePath(); c.fill(); c.stroke(); } }
    ptS(c, [[190, 250], [200, 244], [210, 250], [204, 260], [196, 260]], '#12080a', 2); ptMouth(c, 276, 30, ex === 'a' ? 'frown' : 'grin');
    ptS(c, [[186, 308], [200, 352], [214, 308]], '#2f2836', 3); ptS(c, [[170, 124], [184, 96], [200, 118], [216, 92], [232, 124], [200, 136]], '#2f2836', 3);
    c.strokeStyle = PT.INK; c.lineWidth = 5; c.beginPath(); c.moveTo(318, 300); c.lineTo(318, 410); c.stroke(); c.strokeStyle = '#c9a24a'; c.lineWidth = 2.5; c.stroke(); ptG(c, [[300, 410], [336, 410], [342, 462], [294, 462]], '#ffe9a8', 3.2); ptG(c, [[296, 404], [340, 404], [336, 414], [300, 414]], '#c9a24a', 2.6); ptGlow(c, 318, 436, 80, '#ffd76a', 0.7);
  },
  /* 杜拉漢：無頭騎士，頭提在手上 */
  queen(c, ex) {
    ptHalo(c, '#ffc8ec', { a: 2.2 });
    const dusk = ex === 'a', WA = dusk ? ['#fff0fa', '#e0a8f4', '#8a6ae0', '#5a3ab0', '#2c1c5a'] : ['#f4fff0', '#a8f0d8', '#58c8c0', '#2f9a94', '#1f5a60'], gold2 = (pts, w) => { ptL(c, pts, w + 4.5); ptL(c, pts, w, '#f4cf5a'); };
    ptHuman(c, { skin: '#f8e2cc', cy: 208, w: 53, h: 76, jaw: 0.68, chin: 0.2, cloth: '#eef3f8', sw: 108, nw: 19, lip: '#c8506e',
      eye: { y: 207, dx: 24, iris: '#2fae7c', tilt: 5, lash: true, ew: 16, glow: dusk ? '#b48cff' : null }, brow: { col: '#b8862a', w: 20, th: 3.6 }, mouth: 'smile', smile: 'smirk', browAng: -0.1, noseW: 5,
      back(c) {
        for (const sd of [-1, 1]) {                           // 蝶翅：翅根往外漸層、翅脈、邊緣白點與眼斑
          const X = v => 200 + sd * v, root = [X(36), 300];
          for (const [pts, eye] of [[[[X(34), 296], [X(56), 190], [X(106), 96], [X(168), 58], [X(194), 108], [X(182), 204], [X(122), 282]], [X(150), 128]], [[[X(40), 308], [X(122), 298], [X(184), 348], [X(180), 430], [X(142), 506], [X(96), 440], [X(60), 380]], [X(146), 398]]]) {
            ptS(c, pts, WA[2], 3.2, WA[4]);
            ptClip(c, pts, () => { const g = c.createRadialGradient(root[0], root[1], 10, root[0], root[1], 230); g.addColorStop(0, WA[0]); g.addColorStop(0.45, WA[1]); g.addColorStop(1, WA[2]); c.fillStyle = g; c.fillRect(0, 0, 400, 520);
              c.strokeStyle = WA[3]; c.lineWidth = 1.6; for (const q of pts) { c.beginPath(); c.moveTo(root[0], root[1]); c.lineTo(q[0], q[1]); c.stroke(); }
              c.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 1; i < pts.length - 1; i++) for (const k of [0.25, 0.6]) { const a = pts[i], b = pts[i + 1] || pts[i], x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; c.beginPath(); c.arc(x + (root[0] - x) * 0.09, y + (root[1] - y) * 0.09, 2.6, 0, TAU); c.fill(); } });
            ptC(c, eye[0], eye[1], 13, '#ffe08a', 2.4, WA[4]); ptC(c, eye[0], eye[1], 6.5, WA[2]); ptC(c, eye[0] - 2, eye[1] - 3, 2.2, '#ffffff');
          }
        }
        const h = [[118, 170], [134, 100], [200, 76], [266, 100], [282, 170], [298, 280], [312, 400], [304, 540], [96, 540], [88, 400], [102, 280]]; ptS(c, h, '#dcaa3a', 3.4);   // 垂到腰下的金髮
        ptClip(c, h, () => { c.fillStyle = 'rgba(12,6,16,0.18)'; c.fillRect(250, 80, 120, 470); for (const q of [[112, 300, 104, 520], [132, 330, 128, 520], [288, 300, 296, 520], [270, 330, 274, 520], [98, 380, 96, 520], [304, 380, 306, 520]]) ptL(c, [[q[0], q[1]], [q[2], q[3]]], 2.4, q[0] < 200 ? '#ffe89a' : '#b8862a'); });
        for (const sd of [-1, 1]) ptG(c, [[200 + sd * 46, 194], [200 + sd * 96, 160], [200 + sd * 50, 238]], '#f8e2cc', 3);                                   // 尖耳
      },
      clothIn(c) { for (const sd of [-1, 1]) { ptSpiral(c, 200 + sd * 62, 440, 20, '#d8b04a', 2.6, 2, 0, sd); ptSpiral(c, 200 + sd * 30, 486, 14, '#d8b04a', 2.2, 2, 1, -sd); } c.fillStyle = '#d8b04a'; c.fillRect(196, 380, 8, 200); c.fillStyle = '#ffffff'; for (const q of [[150, 400], [252, 412], [170, 470], [236, 462], [128, 452], [276, 448]]) { c.beginPath(); c.arc(q[0], q[1], 3, 0, TAU); c.fill(); } },
      cloak(c) { ptS(c, [[66, 352], [124, 314], [200, 354], [276, 314], [334, 352], [346, 404], [200, 388], [54, 404]], dusk ? 'rgba(224,190,250,0.78)' : 'rgba(200,245,232,0.78)', 3.2); ptTorc(c, 302, 26, '#f4cf5a'); ptS(c, [[200, 356], [189, 372], [200, 390], [211, 372]], '#7af0c0', 2.6); ptGlow(c, 200, 372, 20, '#7af0c0', 0.5); },
      skinIn(c) { c.fillStyle = 'rgba(240,130,140,0.24)'; c.beginPath(); c.ellipse(164, 240, 15, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(236, 240, 15, 9, 0, 0, TAU); c.fill(); },
      front(c) {
        ptS(c, [[134, 246], [128, 170], [150, 120], [200, 102], [250, 120], [272, 170], [266, 246], [258, 188], [238, 150], [200, 130], [162, 150], [142, 188]], '#f2c64a', 3.2); ptL(c, [[176, 118], [156, 152], [144, 204]], 2.2, '#ffe89a'); ptL(c, [[224, 118], [246, 154], [258, 210]], 2.2, '#b8862a');
        for (const sd of [-1, 1]) { const X = v => 200 + sd * v; gold2([[X(34), 150], [X(46), 104], [X(60), 62]], 5); gold2([[X(42), 120], [X(70), 104]], 4); gold2([[X(52), 86], [X(40), 56]], 4); gold2([[X(58), 70], [X(78), 54]], 3.4); }   // 鹿角金冠
        c.strokeStyle = PT.INK; c.lineWidth = 8; c.beginPath(); c.moveTo(138, 162); c.quadraticCurveTo(200, 138, 262, 162); c.stroke(); c.strokeStyle = '#f4cf5a'; c.lineWidth = 4.5; c.stroke();
        ptS(c, [[200, 162], [190, 146], [200, 124], [210, 146]], '#7af0c0', 2.4); ptGlow(c, 200, 142, 24, dusk ? '#b48cff' : '#7af0c0', 0.7);
        c.fillStyle = '#ffffff'; for (const q of [[150, 190, 3], [256, 226, 2.6], [140, 300, 3], [270, 330, 2.6], [120, 420, 3]]) { c.beginPath(); c.arc(q[0], q[1], q[2], 0, TAU); c.fill(); }   // 髮上的露珠
      }
    }, ex);
  },
  beowulf(c, ex) {
    ptHalo(c, '#9cc4ff', { a: 3.1 });
    const IRON = '#8894a8', GOLDC = '#f4cf5a', BRZ = '#c9973a', WHT = '#e4e8ec';
    ptHuman(c, { skin: '#d8a47c', cy: 204, w: 64, h: 80, jaw: 0.9, chin: 0.46, cloth: '#7f8ea3', sw: 138, sy: 318, nw: 32,
      eye: { y: 206, dx: 28, ew: 14, eh: 6.5, iris: '#5a8ac8', lid: 0.22 }, brow: { col: '#dfe3e8', w: 27, th: 8, y: -15 }, mouth: 'frown', smile: 'grin', browAng: 0.35, noseW: 9, noseY: 238, mouthY: 258, mouthW: 17,
      back(c) { ptS(c, [[110, 170], [128, 110], [200, 92], [272, 110], [290, 170], [304, 280], [280, 336], [120, 336], [96, 280]], '#b8c0ca', 3.4); },   // 披在肩後的白髮
      clothIn(c) { c.strokeStyle = 'rgba(36,46,66,0.6)'; c.lineWidth = 2; for (let y = 336, k = 0; y < 570; y += 11, k++) for (let x = 30 + (k & 1) * 9; x < 380; x += 18) { c.beginPath(); c.arc(x, y, 7, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke(); } },   // 鎖子甲
      cloak(c) {                                              // 熊皮披風：毛邊、金頸環與胸針
        const fur = [[24, 392], [92, 328], [150, 318], [200, 354], [250, 318], [308, 328], [376, 392], [386, 476], [322, 432], [200, 410], [78, 432], [14, 476]]; ptS(c, fur, '#4a3524', 3.4);
        ptClip(c, fur, () => { c.strokeStyle = '#6e5236'; c.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = 20 + i * 14.5, y = 350 + Math.abs(200 - x) * 0.22 + (i % 3) * 12; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (x < 200 ? -5 : 5), y + 22); c.stroke(); } c.fillStyle = 'rgba(12,6,16,0.22)'; c.fillRect(250, 300, 150, 200); });
        ptTorc(c, 306, 32, GOLDC); ptBrooch(c, 286, 372, 13, GOLDC);
      },
      skinIn(c) { c.strokeStyle = 'rgba(140,60,44,0.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(150, 186); c.lineTo(160, 222); c.lineTo(156, 250); c.stroke(); c.strokeStyle = 'rgba(90,50,30,0.4)'; c.lineWidth = 1.8; for (const q of [[168, 228, 182, 232], [232, 228, 218, 232], [226, 222, 240, 218]]) { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.stroke(); } },   // 臉上的舊疤與皺紋
      front(c) {
        const beard = [[136, 232], [142, 274], [132, 334], [154, 410], [180, 370], [200, 436], [220, 370], [246, 410], [268, 334], [258, 274], [264, 232], [244, 256], [222, 244], [200, 252], [178, 244], [156, 256]];
        ptS(c, beard, WHT, 3.4); ptClip(c, beard, () => { c.fillStyle = 'rgba(12,6,16,0.2)'; c.fillRect(214, 226, 80, 230); c.strokeStyle = 'rgba(90,100,116,0.7)'; c.lineWidth = 2.2; for (const x of [152, 170, 188, 212, 230, 248]) { c.beginPath(); c.moveTo(x, 270); c.quadraticCurveTo(x + (x < 200 ? -6 : 6), 326, x + (x < 200 ? 4 : -4), 398); c.stroke(); } });
        ptS(c, [[152, 248], [174, 236], [198, 244], [200, 254], [202, 244], [226, 236], [248, 248], [226, 262], [200, 258], [174, 262]], '#f4f6f8', 3);
        ptMouth(c, 270, 14, ex === 'a' ? 'frown' : ex === 'o' ? 'open' : ex === 's' ? 'smile' : 'neutral');
        for (const x of [160, 240]) { c.fillStyle = GOLDC; c.strokeStyle = PT.INK; c.lineWidth = 2.4; c.beginPath(); c.roundRect(x - 9, 392, 18, 11, 3); c.fill(); c.stroke(); }
        ptS(c, [[126, 184], [130, 132], [158, 98], [200, 88], [242, 98], [270, 132], [274, 184], [250, 176], [200, 170], [150, 176]], IRON, 3.4);                                   // 鐵盔
        ptClip(c, [[126, 184], [130, 132], [158, 98], [200, 88], [242, 98], [270, 132], [274, 184], [250, 176], [200, 170], [150, 176]], () => { c.fillStyle = 'rgba(12,6,16,0.22)'; c.fillRect(236, 80, 60, 120); c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.ellipse(164, 124, 18, 26, -0.4, 0, TAU); c.fill(); });
        for (const sd of [-1, 1]) ptG(c, [[200 + sd * 74, 180], [200 + sd * 56, 178], [200 + sd * 52, 236], [200 + sd * 68, 250]], IRON, 3);                                        // 護頰
        ptG(c, [[193, 168], [207, 168], [205, 226], [195, 226]], IRON, 3); ptG(c, [[194, 170], [206, 170], [204, 92], [196, 92]], GOLDC, 2.6);                                      // 護鼻與盔脊
        c.strokeStyle = PT.INK; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 182); c.quadraticCurveTo(200, 160, 272, 182); c.stroke(); c.strokeStyle = GOLDC; c.lineWidth = 5; c.stroke();   // 金眉脊
        ptS(c, [[162, 84], [174, 64], [200, 56], [228, 62], [242, 76], [230, 90], [200, 92], [174, 92]], BRZ, 3); ptG(c, [[238, 68], [262, 78], [240, 88]], BRZ, 3); ptG(c, [[250, 80], [258, 70], [254, 82]], '#ffffff', 1.6); ptC(c, 234, 72, 2.6, PT.INK);   // 盔頂的野豬
        for (let i = 0; i < 6; i++) ptG(c, [[170 + i * 10, 66 - Math.sin(i / 5 * Math.PI) * 8], [176 + i * 10, 46 - Math.sin(i / 5 * Math.PI) * 10], [182 + i * 10, 66 - Math.sin((i + 0.6) / 5 * Math.PI) * 8]], GOLDC, 2.2);
      }
    }, ex);
  },
  dullahan(c, ex) {
    ptHalo(c, '#b8ff7a', { a: 1, y: 215 });
    const body = ptM([[200, 232], [150, 214], [84, 250], [50, 340], [40, 580], [200, 580]]); ptS(c, body, '#2e2338', 3.4); ptClip(c, body, () => { c.fillStyle = 'rgba(8,4,12,0.35)'; c.fillRect(236, 200, 200, 380); c.fillStyle = '#6a2a3a'; ptPoly(c, [[200, 250], [150, 560], [250, 560]]); c.fill(); c.strokeStyle = '#c9a24a'; c.lineWidth = 3; for (const y of [300, 350, 400, 450]) { c.beginPath(); c.moveTo(184, y); c.lineTo(216, y); c.stroke(); } });
    ptS(c, [[132, 232], [118, 150], [150, 190], [200, 214], [250, 190], [282, 150], [268, 232], [200, 262]], '#3d2f4c', 3.4); ptS(c, [[156, 226], [200, 240], [244, 226], [200, 252]], '#07040a', 2.4);
    for (let i = 0; i < 5; i++) { const x = 172 + i * 14, h = 40 + Math.sin(i * 2.1) * 16; ptS(c, [[x - 9, 232], [x - 4, 232 - h * 0.5], [x + (i - 2) * 3, 232 - h], [x + 6, 232 - h * 0.4], [x + 9, 232]], i % 2 ? '#d8ffa0' : '#8fe05a', 0); } ptGlow(c, 200, 196, 70, '#b8ff7a', 0.6);
    const hx = 200, hy = 398; ptL(c, [[hx - 6, hy - 70], [hx - 2, hy - 100], [hx + 8, hy - 122]], 9, '#1c1424'); ptGlow(c, hx, hy, 110, '#b8ff7a', 0.45);
    const hd = [[hx, hy - 66], [hx - 44, hy - 58], [hx - 58, hy - 14], [hx - 50, hy + 30], [hx - 22, hy + 60], [hx, hy + 64], [hx + 22, hy + 60], [hx + 50, hy + 30], [hx + 58, hy - 14], [hx + 44, hy - 58]]; ptS(c, hd, '#c9dba0', 3.4); ptClip(c, hd, () => { c.fillStyle = 'rgba(40,60,20,0.35)'; c.fillRect(hx + 16, hy - 80, 60, 160); c.fillStyle = 'rgba(40,60,20,0.3)'; for (const q of [[hx - 30, hy - 36, 9], [hx + 34, hy + 30, 7], [hx - 38, hy + 22, 6]]) { c.beginPath(); c.arc(q[0], q[1], q[2], 0, TAU); c.fill(); } });
    for (const s of [-1, 1]) { const x = hx + s * 24, y = hy - 14; ptS(c, [[x - 15, y + (ex === 'a' ? -2 * s : 2)], [x, y - 12], [x + 15, y + (ex === 'a' ? 2 * s : 2)], [x, y + 11]], '#12080a', 2.6); ptC(c, x, y, 5.5, ex === 'a' ? '#ffe066' : '#ff8a1a'); ptGlow(c, x, y, 24, '#ffb43a', 0.7); }
    c.fillStyle = '#12080a'; ptPoly(c, [[hx, hy + 2], [hx - 5, hy + 14], [hx + 5, hy + 14]]); c.fill();
    c.beginPath(); c.moveTo(hx - 46, hy + 14); c.quadraticCurveTo(hx, hy + 34, hx + 46, hy + 14); c.quadraticCurveTo(hx, hy + 66, hx - 46, hy + 14); c.closePath(); c.fillStyle = '#1a0a0c'; c.fill(); c.save(); c.clip(); c.fillStyle = '#f3ead2'; c.strokeStyle = PT.INK; c.lineWidth = 1.6; for (let i = -4; i <= 4; i++) { c.fillRect(hx + i * 10 - 4.5, hy + 16, 9, 12 - Math.abs(i)); c.strokeRect(hx + i * 10 - 4.5, hy + 16, 9, 12 - Math.abs(i)); c.fillRect(hx + i * 10 - 4, hy + 38 + Math.abs(i) * -2.6 + 6, 8, 9); } c.restore(); c.strokeStyle = PT.INK; c.lineWidth = 3; c.stroke();
    ptS(c, [[hx - 40, hy - 62], [hx - 20, hy - 82], [hx - 6, hy - 64], [hx + 8, hy - 86], [hx + 24, hy - 62], [hx + 44, hy - 70], [hx + 40, hy - 50], [hx, hy - 58], [hx - 44, hy - 48]], '#3a3040', 3);
    for (const s of [-1, 1]) ptS(c, [[hx + s * 60, hy + 40], [hx + s * 84, hy + 24], [hx + s * 96, hy + 60], [hx + s * 76, hy + 86], [hx + s * 52, hy + 76]], '#1c1424', 3.2);
  },
  /* 克羅姆．克魯赫：黃金面具的公羊角巨蛇 */
  crom(c, ex) {
    ptHalo(c, '#ff8a2a', { a: 2.2 });
    const neck = ptM([[200, 340], [130, 330], [100, 420], [96, 580], [200, 580]]); ptS(c, neck, '#4a352c', 3.4); ptClip(c, neck, () => { c.fillStyle = 'rgba(8,4,12,0.3)'; c.fillRect(236, 300, 100, 280); for (const y of [400, 452, 504]) { c.fillStyle = '#c9962a'; c.fillRect(80, y, 240, 15); c.strokeStyle = PT.INK; c.lineWidth = 2.4; c.strokeRect(80, y, 240, 15); } for (const q of [[160, 376], [240, 376], [200, 432], [150, 484], [250, 484]]) ptSpiral(c, q[0], q[1], 10, '#ff8a2a', 2, 1.6); });
    for (const s of [-1, 1]) { c.save(); c.translate(200 + s * 74, 176); c.scale(s, 1); c.beginPath(); spiralPath(c, 34, 30, 62, 10, 1.35, -Math.PI * 0.75, 1); c.strokeStyle = PT.INK; c.lineWidth = 36; c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#e6dcc0'; c.lineWidth = 29; c.stroke(); c.strokeStyle = 'rgba(90,70,40,0.5)'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { const k = i / 12, a = -Math.PI * 0.75 + k * 1.35 * TAU, r = lerp(62, 10, k), x = 34 + Math.cos(a) * r, y = 30 + Math.sin(a) * r, w = 14 * (1 - k * 0.6); c.beginPath(); c.moveTo(x - Math.cos(a) * w, y - Math.sin(a) * w); c.lineTo(x + Math.cos(a) * w, y + Math.sin(a) * w); c.stroke(); } c.restore(); }
    const head = ptM([[200, 96], [140, 106], [104, 170], [112, 240], [150, 312], [178, 362], [200, 372]]); ptS(c, head, '#d9a52e', 3.6); ptClip(c, head, () => { c.fillStyle = 'rgba(70,30,0,0.3)'; c.fillRect(226, 80, 100, 320); c.fillStyle = '#f2c85a'; c.beginPath(); c.ellipse(176, 150, 30, 44, 0.4, 0, TAU); c.fill(); ptSpiral(c, 200, 150, 26, '#8a5a12', 3, 2.2, 0, 1); ptSpiral(c, 150, 258, 13, '#8a5a12', 2.4, 1.6, 1, 1); ptSpiral(c, 250, 258, 13, '#8a5a12', 2.4, 1.6, 2, -1); c.strokeStyle = '#8a5a12'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(200, 180); c.lineTo(200, 300); c.stroke(); });
    for (const s of [-1, 1]) { const x = 200 + s * 46, y = 214; ptS(c, [[x - s * 30, y + 10], [x - s * 4, y - 12 - (ex === 'a' ? 0 : 4)], [x + s * 30, y - 14], [x + s * 6, y + 12]], '#1a0805', 3); c.fillStyle = ex === 'a' || ex === 'o' ? '#ffe066' : '#ff6a1a'; c.beginPath(); c.ellipse(x + s * 2, y - 1, 9, 9, 0, 0, TAU); c.fill(); c.fillStyle = '#1a0805'; c.beginPath(); c.ellipse(x + s * 2, y - 1, 2.6, 9, 0, 0, TAU); c.fill(); ptGlow(c, x, y, 36, '#ff7a2a', 0.7); }
    for (const s of [-1, 1]) ptS(c, [[200 + s * 10, 318], [200 + s * 18, 312], [200 + s * 20, 324]], '#3a1c08', 2);
    if (ex === 'o' || ex === 'a') { const m = [[150, 330], [200, 346], [250, 330], [226, 398], [200, 410], [174, 398]]; ptS(c, m, '#2a0805', 3.2); for (const s of [-1, 1]) ptG(c, [[200 + s * 34, 338], [200 + s * 24, 342], [200 + s * 28, 378]], '#f3ead2', 2.4); ptL(c, [[200, 372], [196, 400], [190, 418]], 4, '#c2273a'); ptL(c, [[196, 400], [204, 420]], 4, '#c2273a'); ptGlow(c, 200, 372, 50, '#ff8a2a', 0.6); }
    else ptL(c, [[154, 334], [200, 352], [246, 334]], 3.2);
  },
  /* 巴羅爾：邪眼之王。ex o＝邪眼全開 */
  cethlenn(c, ex) {
    const open = ex === 'a', COL = open ? '#c9a8ff' : '#8fe6d6'; ptHalo(c, COL, { a: 4.4 });
    ptHuman(c, { skin: '#b9d4d8', cy: 208, w: 54, h: 78, jaw: 0.7, chin: 0.22, cloth: '#263a5e', sw: 112, nw: 20, lip: '#5a2a44',
      eye: { y: 207, dx: 24, iris: '#f0e0ff', pupil: false, sclera: '#f4e8ff', glow: '#b48cff', tilt: 4, lash: true, ew: 16 }, brow: { col: '#1f2e3a', w: 21, th: 4.2 }, mouth: 'neutral', browAng: open ? 0.6 : 0.15, noseW: 5.5,
      back(c) {
        for (let i = -3; i <= 3; i++) { c.save(); c.translate(200 + i * 30, 318); c.rotate(i * 0.2); ptS(c, [[-20, 0], [-12, -150 + Math.abs(i) * 22], [0, -176 + Math.abs(i) * 24], [12, -150 + Math.abs(i) * 22], [20, 0]], i % 2 ? '#2f7a78' : '#49a39c', 3); c.strokeStyle = '#16323a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -6); c.lineTo(0, -160 + Math.abs(i) * 24); c.stroke(); c.restore(); }   // 頸後的扇貝高領
        for (const q of [[88, 300, 40], [106, 292, 28], [122, 300, 18]]) { ptL(c, [[q[0], q[1]], [q[0] - 22, q[1] - 190 + q[2]]], 7.5); ptL(c, [[q[0], q[1]], [q[0] - 22, q[1] - 190 + q[2]]], 3.4, '#d8c8a0'); ptG(c, [[q[0] - 30, q[1] - 188 + q[2]], [q[0] - 26, q[1] - 222 + q[2]], [q[0] - 14, q[1] - 192 + q[2]]], '#c9973a', 2.4); }   // 背上的標槍
        const h = [[116, 176], [132, 102], [200, 80], [268, 102], [284, 176], [296, 262], [286, 320], [114, 320], [104, 262]]; ptS(c, h, '#1f2e3a', 3.4); ptClip(c, h, () => { c.fillStyle = 'rgba(80,120,150,0.3)'; c.beginPath(); c.ellipse(160, 140, 26, 60, -0.3, 0, TAU); c.fill(); });
      },
      clothIn(c) { c.fillStyle = '#34507e'; c.fillRect(178, 330, 44, 250); c.fillStyle = '#c9973a'; c.fillRect(174, 330, 5, 250); c.fillRect(221, 330, 5, 250); c.strokeStyle = 'rgba(100,150,210,0.55)'; c.lineWidth = 2; for (let y = 392, k = 0; y < 570; y += 14, k++) for (let x = 40 + (k & 1) * 11; x < 380; x += 22) { if (x > 168 && x < 232) continue; c.beginPath(); c.arc(x, y, 8, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke(); } for (const y of [420, 470]) ptC(c, 200, y, 9, '#e8dcc0', 2.4); },   // 魚鱗紋長袍與前襟
      cloak(c) { const m = [[52, 372], [112, 318], [160, 312], [200, 350], [240, 312], [288, 318], [348, 372], [352, 398], [318, 384], [286, 406], [252, 384], [226, 408], [200, 386], [174, 408], [148, 384], [114, 406], [82, 384], [48, 398]]; ptG(c, m, '#2f7a78', 3.2); c.strokeStyle = '#49a39c'; c.lineWidth = 3; c.beginPath(); c.moveTo(70, 366); c.quadraticCurveTo(200, 330, 330, 366); c.stroke(); ptS(c, [[200, 346], [188, 364], [200, 384], [212, 364]], '#c9973a', 2.6); ptC(c, 200, 365, 5, '#8fe6d6'); ptGlow(c, 200, 365, 18, COL, 0.5); },   // 扇貝邊披肩與胸針
      skinIn(c) { c.fillStyle = 'rgba(60,110,130,0.25)'; c.beginPath(); c.ellipse(164, 242, 14, 8, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(236, 242, 14, 8, 0, 0, TAU); c.fill(); },
      front(c) {
        if (!open) {                                          // 眼罩：酒紅色的布，中央繡著一隻金色的眼
          ptG(c, [[140, 192], [260, 192], [262, 224], [138, 224]], '#6a1f4a', 3); ptG(c, [[140, 200], [112, 226], [104, 262], [122, 240], [142, 220]], '#6a1f4a', 3); ptG(c, [[260, 200], [282, 222], [290, 250], [272, 236], [258, 220]], '#541838', 3);
          c.strokeStyle = '#ffd76a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(176, 208); c.quadraticCurveTo(200, 194, 224, 208); c.quadraticCurveTo(200, 222, 176, 208); c.stroke(); ptC(c, 200, 208, 5, '#ffd76a'); ptC(c, 200, 208, 2, PT.INK);
        }
        const mw = 17, my = 262; c.fillStyle = '#3a1420'; ptPoly(c, [[200 - mw, my - 2], [200 + mw, my - 4], [200 + mw - 3, my + 9], [200 - mw + 4, my + 10]]); c.fill(); c.strokeStyle = PT.INK; c.lineWidth = 2.6; c.stroke();   // 參差的尖牙
        for (const q of [[-14, 0, 9], [-8, -1, 12], [-2, 0, 8], [4, -2, 13], [10, -3, 9]]) ptG(c, [[200 + q[0], my - 2 + q[1]], [200 + q[0] + 5, my - 2 + q[1]], [200 + q[0] + 3, my - 2 + q[1] + q[2]]], '#f4f1e6', 1.6);
        for (const q of [[-11, 0, 7], [-4, 0, 9], [2, 0, 6], [8, 0, 8]]) ptG(c, [[200 + q[0], my + 10], [200 + q[0] + 5, my + 9], [200 + q[0] + 2, my + 10 - q[2]]], '#e4dfd0', 1.6);
        ptS(c, [[134, 244], [128, 172], [150, 122], [200, 104], [250, 122], [272, 172], [266, 244], [258, 190], [238, 152], [200, 138], [162, 152], [142, 190]], '#1f2e3a', 3.2); ptL(c, [[176, 122], [158, 156], [146, 206]], 2.2, '#3a566a');
        for (const sd of [-1, 1]) { const X = v => 200 + sd * v; ptS(c, [[X(58), 236], [X(70), 300], [X(64), 380], [X(74), 440], [X(52), 440], [X(46), 380], [X(52), 300], [X(46), 240]], '#1f2e3a', 3); for (const y of [300, 350, 400]) ptL(c, [[X(48), y], [X(70), y + 10]], 2, '#3a566a'); c.fillStyle = '#c9973a'; c.strokeStyle = PT.INK; c.lineWidth = 2.4; c.beginPath(); c.roundRect(X(63) - 13, 432, 26, 12, 3); c.fill(); c.stroke(); }   // 垂在胸前的兩條辮子
        c.strokeStyle = PT.INK; c.lineWidth = 9; c.beginPath(); c.moveTo(136, 160); c.quadraticCurveTo(200, 136, 264, 160); c.stroke(); c.strokeStyle = '#e8dcc0'; c.lineWidth = 5.5; c.stroke();   // 骨與珊瑚的王冠
        for (let i = -3; i <= 3; i++) { const x = 200 + i * 19, y = 150 + Math.abs(i) * 3.2, t = i === 0 ? 62 : Math.abs(i) === 2 ? 48 : Math.abs(i) === 3 ? 26 : 36; ptG(c, [[x - 8, y], [x + i * 2.4, y - t], [x + 8, y]], '#e8dcc0', 2.6); }
        ptS(c, [[200, 160], [191, 147], [200, 132], [209, 147]], '#8fe6d6', 2.4); ptGlow(c, 200, 146, 22, COL, 0.6);
      }
    }, ex);
  },
  balor(c, ex) {
    const open = ex === 'o' ? 1 : ex === 'a' ? 0.55 : 0.3, fire = ex === 'o';
    ptHalo(c, fire ? '#ff3a0a' : '#ff7a3a', { a: 3.3, r: 180 });
    const body = ptM([[200, 380], [120, 372], [40, 400], [-10, 480], [-10, 580], [200, 580]]); ptS(c, body, '#2a3f34', 3.4); ptClip(c, body, () => { c.fillStyle = 'rgba(8,4,12,0.3)'; c.fillRect(240, 360, 200, 220); c.strokeStyle = '#4f8a6a'; c.lineWidth = 3; for (const x of [40, 90, 310, 360]) { c.beginPath(); c.moveTo(x, 400); c.quadraticCurveTo(x + 14, 470, x - 6, 560); c.stroke(); } });
    for (let i = 0; i < 7; i++) { const k = i - 3, x = 200 + k * 34, y = 92 + Math.abs(k) * 12; c.save(); c.translate(x, y); c.rotate(k * 0.14); ptS(c, [[-13, 26], [-7, -18], [0, -58 + Math.abs(k) * 6], [7, -18], [13, 26]], '#e6dcc0', 3.2); c.restore(); }
    const head = ptM([[200, 84], [120, 92], [70, 160], [64, 250], [96, 330], [150, 386], [200, 396]]); ptS(c, head, '#77866f', 3.6); ptClip(c, head, () => { c.fillStyle = 'rgba(12,16,10,0.34)'; ptPath(c, [[250, 60], [228, 200], [262, 300], [220, 410], [360, 410], [360, 60]]); c.fill(); c.strokeStyle = 'rgba(30,40,26,0.6)'; c.lineWidth = 2.6; c.beginPath(); for (const q of [[110, 150, 150, 132], [250, 132, 290, 150], [96, 286, 130, 300], [270, 300, 304, 286], [150, 108, 250, 108]]) { c.moveTo(q[0], q[1]); c.quadraticCurveTo((q[0] + q[2]) / 2, (q[1] + q[3]) / 2 - 8, q[2], q[3]); } c.stroke(); });
    // 邪眼
    const ex0 = 200, ey = 196, RW = 76, RH = 50;
    if (fire) ptGlow(c, ex0, ey, 170, '#ff3a0a', 0.75);
    c.beginPath(); c.ellipse(ex0, ey, RW, RH, 0, 0, TAU); c.fillStyle = '#1a0805'; c.fill(); c.save(); c.clip();
    const g = c.createRadialGradient(ex0, ey, 4, ex0, ey, RW); g.addColorStop(0, '#fff3c0'); g.addColorStop(0.3, fire ? '#ff5a1a' : '#e0a02a'); g.addColorStop(1, fire ? '#5a0a05' : '#4a2f08'); c.fillStyle = g; c.fillRect(ex0 - RW, ey - RH, RW * 2, RH * 2);
    c.strokeStyle = 'rgba(40,10,0,0.5)'; c.lineWidth = 2; for (let i = 0; i < 24; i++) { const a = i * TAU / 24; c.beginPath(); c.moveTo(ex0 + Math.cos(a) * 16, ey + Math.sin(a) * 16); c.lineTo(ex0 + Math.cos(a) * 72, ey + Math.sin(a) * 50); c.stroke(); }
    c.fillStyle = '#0a0406'; c.beginPath(); c.ellipse(ex0, ey, 9, 34, 0, 0, TAU); c.fill(); ptC(c, ex0 - 16, ey - 16, 6, 'rgba(255,255,255,0.85)');
    c.fillStyle = '#66755f'; c.fillRect(ex0 - RW, ey - RH, RW * 2, RH * 2 * (1 - open) * 0.9); c.fillStyle = '#56644f'; c.fillRect(ex0 - RW, ey + RH - RH * 2 * (1 - open) * 0.14, RW * 2, RH);
    c.strokeStyle = PT.INK; c.lineWidth = 3; c.beginPath(); c.moveTo(ex0 - RW, ey - RH + RH * 2 * (1 - open) * 0.9); c.lineTo(ex0 + RW, ey - RH + RH * 2 * (1 - open) * 0.9); c.stroke(); c.restore();
    c.beginPath(); c.ellipse(ex0, ey, RW, RH, 0, 0, TAU); c.strokeStyle = PT.INK; c.lineWidth = 5; c.stroke();
    if (!fire) { const ry = ey - RH + RH * 2 * (1 - open) * 0.9; ptC(c, ex0, ry + 6, 13, null, 7, PT.INK); ptC(c, ex0, ry + 6, 13, null, 3.6, '#e8b84a'); }
    ptS(c, [[110, 146], [150, 120], [200, 128], [250, 120], [290, 146], [250, 136], [200, 144], [150, 136]], '#4a5846', 3.2);
    ptS(c, [[176, 262], [200, 252], [224, 262], [232, 300], [200, 312], [168, 300]], '#66755f', 3); ptC(c, 188, 298, 4, '#1a1410'); ptC(c, 212, 298, 4, '#1a1410');
    c.beginPath(); c.moveTo(136, 330); c.quadraticCurveTo(200, fire ? 322 : 344, 264, 330); c.quadraticCurveTo(200, fire ? 384 : 356, 136, 330); c.closePath(); c.fillStyle = '#1a0a0c'; c.fill(); c.strokeStyle = PT.INK; c.lineWidth = 3; c.stroke();
    for (const s of [-1, 1]) { ptS(c, [[200 + s * 58, 344], [200 + s * 44, 340], [200 + s * 52, 286], [200 + s * 64, 318]], '#f3ead2', 3); ptS(c, [[200 + s * 22, 350], [200 + s * 12, 348], [200 + s * 18, 322]], '#f3ead2', 2.4); }
    for (let i = 0; i < 7; i++) { const k = i - 3, x = 200 + k * 24; ptS(c, [[x - 12, 378 - Math.abs(k) * 7], [x - 5 + k * 2, 440], [x + k * 5, 500 - Math.abs(k) * 16], [x + 7 + k * 2, 440], [x + 12, 378 - Math.abs(k) * 7]], i % 2 ? '#2f4a3a' : '#3a5a46', 3); }
  }
};
/* 每列依序對應 faces.webp 的一位角色。調整人物誌的順序不影響圖集。 */
const PT_ROWS = ['cael', 'dagda', 'taranis', 'manannan', 'morrigan', 'lugh', 'brigid', 'cailleach',
  'epona', 'puca', 'bard', 'smith', 'pilgrim', 'ranger', 'seer', 'queen', 'beowulf', 'dullahan',
  'crom', 'dragon', 'cethlenn', 'balor'];
/* 第四章的龍類首領與後來加入的四位住民，頭像在另一張 faces2.webp */
const PT_ROWS2 = ['beithir', 'ramhorn', 'oilliph', 'ddraig', 'caoranach', 'meiche', 'glaistig', 'scathach', 'greenknight', 'myrddin', 'cerridwen', 'cernunnos', 'ogma', 'arianrhod', 'nuada', 'aengus'];
const PT_FRAMES = 'nsao';
function ptFrame(ex) { return Math.max(0, PT_FRAMES.indexOf(ex)); }

/* 大圖每人一張。只保留最近的四人，避免手機長時間遊玩時常駐所有圖檔。 */
function portraitSheet(id) {
  if (!PT_ROWS.includes(id) && !PT_ROWS2.includes(id)) return null;
  let img = PT.sheets.get(id);
  if (img) PT.sheets.delete(id);
  else {
    img = new Image();
    img.onerror = () => { if (PT.sheets.get(id) === img) PT.sheets.delete(id); };
    img.src = 'assets/portraits/' + id + '.webp';
  }
  PT.sheets.set(id, img);
  if (PT.sheets.size > 4) PT.sheets.delete(PT.sheets.keys().next().value);
  return img;
}

/* 疊在人物背後的雙絞繩，依角色代表色上光。 */
function ptKnotHalo(c, color) {
  c.save();
  c.translate(200, 196);
  const light = c.createRadialGradient(0, 0, 48, 0, 0, 198);
  light.addColorStop(0, rgba(color, 0.54));
  light.addColorStop(0.78, rgba(color, 0.18));
  light.addColorStop(1, rgba(color, 0));
  ptC(c, 0, 0, 198, light);
  for (const r of [167, 185]) ptC(c, 0, 0, r, null, 1.25, rgba(color, 0.85));
  for (const sign of [-1, 1]) {
    c.beginPath();
    for (let i = 0; i <= 480; i++) {
      const a = TAU * i / 480, r = 176 + sign * 4.8 * Math.sin(24 * a);
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ptFill(c, null, 1.65, rgba(color, 0.93));
  }
  for (let i = 0; i < 48; i++) {
    if (i % 6 === 0) {
      ptG(c, [[0, -195], [7, -176], [0, -157], [-7, -176]], '#13201d', 1.4, color);
      ptG(c, [[0, -186], [3, -176], [0, -166], [-3, -176]], color, 0);
    } else ptC(c, 0, -190, 1.25, rgba(color, 0.85));
    c.rotate(TAU / 48);
  }
  ptC(c, 0, 0, 176, null, 14, 'rgba(5,15,16,0.78)');
  c.restore();
}

/* 圖還沒載到、又沒有向量備用圖的角色：先放牠在場上的像素造型 */
function ptPixel(c, id) {
  ptKnotHalo(c, CAST[id].color);
  try {
    const kit = PB.kit, f = (kit.FORMS[id] || [id])[0], A = kit.MA[f], s = A.frame(0, '_', 0, Object.assign({}, kit.PS['m_' + f]._)), k = Math.min(330 / s.width, 360 / s.height);
    c.save(); c.imageSmoothingEnabled = false; c.drawImage(s, 200 - s.width * k / 2, 420 - s.height * k, s.width * k, s.height * k); c.restore();
  } catch (e) { if (GODS[id]) drawIcon(c, id, 200, 220, 210, CAST[id].color); }   // 後來現身的神沒有場上的造型：先放祂的徽記
}
function portraitCanvas(id, ex = 'n', sheet = PT.sheets.get(id), cv = document.createElement('canvas')) {
  cv.width = PT.W * 2; cv.height = PT.H * 2;
  const c = cv.getContext('2d');
  c.scale(2, 2); c.lineJoin = 'round'; c.lineCap = 'round';
  if (sheet && sheet.naturalWidth) {
    const frame = ptFrame(ex), w = sheet.naturalWidth / 2, h = sheet.naturalHeight / 2;
    c.imageSmoothingQuality = 'high';
    c.drawImage(sheet, (frame % 2) * w, (frame >> 1) * h, w, h, 0, 20, 400, 500);
    // 讓髮絲、肩部和衣襬融入場景，保留臉部的清晰邊緣。
    c.globalCompositeOperation = 'destination-in';
    const side = c.createLinearGradient(0, 0, PT.W, 0);
    side.addColorStop(0, 'transparent'); side.addColorStop(0.075, '#000');
    side.addColorStop(0.925, '#000'); side.addColorStop(1, 'transparent');
    c.fillStyle = side; c.fillRect(0, 0, PT.W, PT.H);
    const fade = c.createLinearGradient(0, 20, 0, 520);
    fade.addColorStop(0, 'transparent'); fade.addColorStop(0.035, '#000');
    fade.addColorStop(0.73, '#000'); fade.addColorStop(0.96, 'transparent');
    c.fillStyle = fade; c.fillRect(0, 0, PT.W, PT.H);
    c.globalCompositeOperation = 'destination-over';
    const color = id === 'cethlenn' && ex === 'a' ? '#c9a8ff' : id === 'balor' && ex === 'o' ? '#ff3a0a' : CAST[id].color;
    ptKnotHalo(c, color);
  } else {
    PORTRAITS[id] ? PORTRAITS[id](c, ex) : ptPixel(c, id);
    c.globalCompositeOperation = 'destination-out';
    const fade = c.createLinearGradient(0, PT.H - 90, 0, PT.H);
    fade.addColorStop(0, 'transparent'); fade.addColorStop(1, '#000');
    c.fillStyle = fade; c.fillRect(0, PT.H - 90, PT.W, 90);
  }
  return cv;
}

/* 對話與圖鑑共用。網路慢時先顯示向量圖，晚到的圖不可蓋過現在的角色或表情。 */
function showPortrait(canvas, id, ex, isCurrent) {
  const img = portraitSheet(id);
  const paint = () => {
    if (isCurrent()) portraitCanvas(id, ex, img, canvas);
  };
  if (!img || img.complete) return paint();
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  img.decode().then(paint, paint);
  setTimeout(() => { if (!img.complete) paint(); }, 220);
}

/* 頭像共用兩張小圖，不必為了開人物誌解碼三十二張大圖。 */
function portraitAvatar(id, ex, cls = 'av') {
  const two = PT_ROWS2.includes(id), key = two ? 'faces2' : 'faces', rows = two ? PT_ROWS2 : PT_ROWS;
  if (!PT[key]) {
    const img = PT[key] = new Image();
    img.onerror = () => {
      document.querySelectorAll('[data-face]').forEach(el => {
        if (rows.includes(el.dataset.face)) el.style.cssText = ptFallbackStyle(el.dataset.face, el.dataset.ex);
      });
    };
    img.src = `assets/portraits/${key}.webp`;
  }
  const row = rows.indexOf(id), x = ptFrame(ex) * 100 / 3, y = row * 100 / (rows.length - 1);
  const style = row < 0 || (PT[key].complete && !PT[key].naturalWidth)
    ? ptFallbackStyle(id, ex)
    : `background-image:url(assets/portraits/${key}.webp);background-size:400% ${rows.length * 100}%;background-position:${x}% ${y}%`;
  return `<i class="${cls}" aria-hidden="true" data-face="${id}" data-ex="${ex}" style="${style}"></i>`;
}

function ptFallbackStyle(id, ex) {
  const key = id + ex;
  if (!PT.urls[key]) {
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 260;
    const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
    c.drawImage(portraitCanvas(id, ex, null), 0, 0, cv.width, cv.height);
    PT.urls[key] = cv.toDataURL();
  }
  return 'background-image:url(' + PT.urls[key] + ')';
}
