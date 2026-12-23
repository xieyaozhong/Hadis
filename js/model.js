'use strict';
/* ===== HADIS — 迷你 3D 建模系統 =====
 * 角色不再是平面貼圖：每個角色是一副 3D 骨架（關節以反向運動學求解），
 * 由球體、錐狀膠囊、圓盤、刀刃等基本體組成，經等角投影後依深度排序、
 * 以左上主光源做明暗與描邊。因此可以面向任意角度、四肢會真的擺動。
 * 局部座標：f＝前方、s＝右側、u＝上方（單位為畫面像素，縮放前）。 */
const M3 = { parts: [], c: 1, s: 0, flash: false };
const OUTLINE = 'rgba(14,9,18,0.82)';
const _shade = new Map();
function shade(col, k) {
  const key = col + k; let v = _shade.get(key); if (v) return v;
  const n = parseInt(col.slice(1), 16); let r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
  if (k > 0) { r += (255 - r) * k; g += (255 - g) * k * 0.94; b += (255 - b) * k * 0.82; }
  else { const m = 1 + k; r *= m * 0.9; g *= m * 0.93; b = Math.min(255, b * m * 1.12 + 6); }
  v = '#' + ((1 << 24) | (clamp(r | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(b | 0, 0, 255)).toString(16).slice(1); _shade.set(key, v); return v;
}
function m3begin(yaw, flash) { M3.c = Math.cos(yaw); M3.s = Math.sin(yaw); M3.parts.length = 0; M3.flash = !!flash; }
function P3(f, s, u) { const wx = f * M3.c - s * M3.s, wy = f * M3.s + s * M3.c; return { x: (wx - wy) * 0.7071, y: (wx + wy) * 0.35355 - u * 0.866, d: (wx + wy) * 0.6124 + u * 0.5 }; }
const PA = a => P3(a[0], a[1], a[2]);
function sph(p, r, col, b = 0) { M3.parts.push({ k: 0, d: p.d + b, p, r, col }); }
function cap(p, q, r, r1, col, b = 0) { M3.parts.push({ k: 1, d: (p.d + q.d) / 2 + b, p, q, r, r1, col }); }
function ply(pts, col, b = 0, col2) { let d = 0; for (const p of pts) d += p.d; M3.parts.push({ k: 2, d: d / pts.length + b, pts, col, col2 }); }
function bld(p, q, w, col, glowCol, b = 0) { M3.parts.push({ k: 3, d: (p.d + q.d) / 2 + b, p, q, r: w, col, glow: glowCol }); }
function lin(pts, w, col, b = 0, noOut) { let d = 0; for (const p of pts) d += p.d; M3.parts.push({ k: 4, d: d / pts.length + b, pts, r: w, col, noOut }); }
function dsc(p, U, V, col, deco, b = 0) { M3.parts.push({ k: 5, d: p.d + b, p, U, V, col, deco }); }
function fxp(p, fn, b = 0) { M3.parts.push({ k: 6, d: p.d + b, p, fn }); }
function m3draw(c) {
  const ps = M3.parts, fl = M3.flash; ps.sort((a, b) => a.d - b.d);
  c.lineJoin = 'round'; c.lineCap = 'round';
  for (const q of ps) {
    const col = fl && q.col ? '#ffffff' : q.col;
    switch (q.k) {
      case 0: {
        const r = q.r, p = q.p, g = c.createRadialGradient(p.x - r * 0.36, p.y - r * 0.44, r * 0.06, p.x, p.y, r * 1.03);
        g.addColorStop(0, shade(col, 0.4)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.52));
        c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.1; c.stroke(); break;
      }
      case 1: {
        const p = q.p, e = q.q, dx = e.x - p.x, dy = e.y - p.y, L = Math.hypot(dx, dy), R = Math.max(q.r, q.r1);
        c.beginPath();
        if (L < 0.6) c.arc(p.x, p.y, R, 0, TAU);
        else { const a = Math.atan2(dy, dx); c.arc(p.x, p.y, q.r, a + Math.PI / 2, a - Math.PI / 2); if (q.r1 > 0.2) c.arc(e.x, e.y, q.r1, a - Math.PI / 2, a + Math.PI / 2); else c.lineTo(e.x, e.y); c.closePath(); }
        let nx = L < 0.6 ? -0.6 : -dy / L, ny = L < 0.6 ? -0.8 : dx / L; if (nx * -0.6 + ny * -0.8 < 0) { nx = -nx; ny = -ny; }
        const mx = (p.x + e.x) / 2, my = (p.y + e.y) / 2, g = c.createLinearGradient(mx + nx * R, my + ny * R, mx - nx * R, my - ny * R);
        g.addColorStop(0, shade(col, 0.34)); g.addColorStop(0.42, col); g.addColorStop(1, shade(col, -0.5));
        c.fillStyle = g; c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.1; c.stroke(); break;
      }
      case 2: {
        const pts = q.pts; c.beginPath(); c.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y); c.closePath();
        if (q.col2 && !fl) { let y0 = 1e9, y1 = -1e9; for (const p of pts) { if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; } const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, col); g.addColorStop(1, q.col2); c.fillStyle = g; } else c.fillStyle = col;
        c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.1; c.stroke(); break;
      }
      case 3: {
        const p = q.p, e = q.q, dx = e.x - p.x, dy = e.y - p.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, w = q.r;
        if (q.glow && !fl) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = q.glow; c.globalAlpha *= 0.2; c.lineWidth = w * 2.3; c.beginPath(); c.moveTo(p.x + ux * L * 0.1, p.y + uy * L * 0.1); c.lineTo(e.x, e.y); c.stroke(); c.restore(); }
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + ux * L * 0.16 + nx * w * 0.42, p.y + uy * L * 0.16 + ny * w * 0.42); c.lineTo(p.x + ux * L * 0.62 + nx * w * 0.5, p.y + uy * L * 0.62 + ny * w * 0.5);
        c.lineTo(e.x, e.y); c.lineTo(p.x + ux * L * 0.62 - nx * w * 0.5, p.y + uy * L * 0.62 - ny * w * 0.5); c.lineTo(p.x + ux * L * 0.16 - nx * w * 0.42, p.y + uy * L * 0.16 - ny * w * 0.42); c.closePath();
        c.fillStyle = col; c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.1; c.stroke();
        c.strokeStyle = fl ? '#fff' : (q.glow || shade(col, 0.5)); c.lineWidth = 1; c.beginPath(); c.moveTo(p.x + ux * L * 0.12, p.y + uy * L * 0.12); c.lineTo(p.x + ux * L * 0.9, p.y + uy * L * 0.9); c.stroke(); break;
      }
      case 4: {
        const pts = q.pts; c.beginPath(); c.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
        if (!q.noOut) { c.strokeStyle = OUTLINE; c.lineWidth = q.r + 2; c.stroke(); } c.strokeStyle = col; c.lineWidth = q.r; c.stroke(); break;
      }
      case 5: {
        const p = q.p, U = q.U, V = q.V, R = Math.max(Math.hypot(U.x, U.y), Math.hypot(V.x, V.y));
        c.save(); c.transform(U.x, U.y, V.x, V.y, p.x, p.y); c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.restore();
        const g = c.createLinearGradient(p.x - R * 0.6, p.y - R * 0.8, p.x + R * 0.6, p.y + R * 0.8); g.addColorStop(0, shade(col, 0.3)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.45));
        c.fillStyle = g; c.fill(); c.strokeStyle = OUTLINE; c.lineWidth = 1.2; c.stroke();
        if (q.deco && !fl) { c.save(); c.transform(U.x, U.y, V.x, V.y, p.x, p.y); q.deco(c); c.restore(); } break;
      }
      case 6: q.fn(c, q.p); break;
    }
  }
  ps.length = 0;
}

/* 兩節骨骼的反向運動學：回傳中間關節（膝／肘） */
function ik(a, t, l1, l2, pole) {
  let dx = t[0] - a[0], dy = t[1] - a[1], dz = t[2] - a[2], d = Math.hypot(dx, dy, dz) || 0.001; const mx = l1 + l2 - 0.05;
  if (d > mx) { const k = mx / d; dx *= k; dy *= k; dz *= k; t[0] = a[0] + dx; t[1] = a[1] + dy; t[2] = a[2] + dz; d = mx; }
  const al = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - al * al)), ux = dx / d, uy = dy / d, uz = dz / d;
  const pd = pole[0] * ux + pole[1] * uy + pole[2] * uz; let px = pole[0] - ux * pd, py = pole[1] - uy * pd, pz = pole[2] - uz * pd; const pl = Math.hypot(px, py, pz) || 1;
  return [a[0] + ux * al + px / pl * h, a[1] + uy * al + py / pl * h, a[2] + uz * al + pz / pl * h];
}
const nrm = (f, s, u) => { const l = Math.hypot(f, s, u) || 1; return [f / l, s / l, u / l]; };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/* ===== 人形骨架 ===== */
function human(o, ps) {
  const H = o.H, hipH = H * 0.47, tl = H * 0.31, sw = o.sw, hw = o.hw || sw * 0.52, hr = o.head, lr = o.leg, ar = o.arm, tr = o.tr;
  const th = hipH * 0.52, sn = hipH * 0.52, ua = H * 0.175, fa = H * 0.17, at = ps.at || [0, 0, 0];
  const lean = ps.lean || 0, tw = ps.twist || 0, cl = Math.cos(lean), sl = Math.sin(lean), ct = Math.cos(tw), st = Math.sin(tw);
  const pz = hipH + (ps.bob || 0) - (ps.crouch || 0) + (ps.float || 0) + at[2], pf = at[0];
  const up = (f, s, u) => { const f1 = f * ct - s * st, s1 = f * st + s * ct; return [pf + f1 * cl + u * sl, s1, pz - f1 * sl + u * cl]; };
  const wa = ps.wa || 0, wk = ps.walk || 0, J = { up, tl, hipH, pz };
  if (o.robe) {
    const rb = o.robe, sway = Math.sin((ps.t || 0) * 3) * 2;
    cap(P3(pf - (rb.trail || 0) - sway * 0.5, sway * 0.4, (ps.float || 0) * 0.25 + (rb.wisp ? 2 : 0)), PA(up(0, 0, 3)), rb.r, tr * 0.92, rb.col, -2);
  } else if (!o.noLegs) {
    for (const sd of [1, -1]) {
      const ph = wk + (sd > 0 ? 0 : Math.PI), hip = [pf, sd * hw, pz];
      const foot = [pf + Math.sin(ph) * H * 0.21 * wa - (1 - wa) * sd * (ps.stance === undefined ? 3.5 : ps.stance), sd * (hw + 1.2 + (1 - wa) * 1.6), Math.max(0, Math.cos(ph)) * H * 0.11 * wa + lr * 0.8];
      const knee = ik(hip, foot, th, sn, [1, sd * 0.22, 0.15]);
      cap(PA(hip), PA(knee), lr * 1.22, lr, o.legCol); cap(PA(knee), PA(foot), lr * 0.98, lr * 0.78, o.shin || o.legCol);
      cap(PA(foot), P3(foot[0] + lr * 1.5, foot[1], foot[2] - lr * 0.25), lr * 0.85, lr * 0.7, o.boot || o.legCol);
      if (sd > 0) J.footR = foot; else J.footL = foot;
    }
  }
  // 軀幹
  const chest = up(0, 0, tl - 2);
  cap(PA(up(0, 0, -3)), PA(up(0, 0, 5)), tr * (o.hipR || 0.94), tr * 0.84, o.skirt || o.top);
  cap(PA(up(0, 0, 4.5)), PA(chest), tr * 0.8, tr * (o.chestR || 1.04), o.top);
  if (o.belt) cap(PA(up(0, 0, 3.4)), PA(up(0, 0, 5.4)), tr * 0.88, tr * 0.86, o.belt, 0.3);
  // 手臂
  const hands = { R: ps.R, L: ps.L };
  for (const sd of [1, -1]) {
    const key = sd > 0 ? 'R' : 'L', sh = up(0, sd * sw, tl - 1.5), ph = wk + (sd > 0 ? 0 : Math.PI);
    const tg = hands[key] || [2 - Math.sin(ph) * H * 0.11 * wa, sd * (sw + 2.5), tl - ua - fa * 0.8];
    const hT = up(tg[0], tg[1], tg[2]), pl = up(-0.5, sd * 0.75, -0.55), o0 = up(0, 0, 0);
    const el = ik(sh, hT, ua, fa, [pl[0] - o0[0], pl[1] - o0[1], pl[2] - o0[2]]);
    sph(PA(sh), ar * (o.shR || 1.45), o.shoulder || o.top);
    cap(PA(sh), PA(el), ar * 1.15, ar, o.sleeve || o.skin); cap(PA(el), PA(hT), ar, ar * 0.86, (sd > 0 ? o.foreR : o.foreL) || o.fore || o.skin);
    sph(PA(hT), ar * (o.handR || 1.12), o.hand || o.skin);
    J['sh' + key] = sh; J['el' + key] = el; J['h' + key] = hT;
  }
  // 頸與頭
  J.chest = chest; J.neck = up(0.4, 0, tl + 1);
  if (!o.noHead) {
    const hu = tl + hr * 1.0 + 2.2 + (ps.headUp || 0), hf = 1.2 + (ps.headF || 0), head = up(hf, 0, hu), hp = PA(head);
    cap(PA(chest), hp, ar * 0.95, ar * 0.9, o.skin); sph(hp, hr, o.headCol || o.skin);
    J.head = head; J.hu = hu; J.hf = hf; J.hp = hp;
    if (o.eye) {
      const eyes = [];
      for (const sd of (o.oneEye ? [0] : [1, -1])) { const e = PA(up(hf + hr * 0.84, sd * hr * 0.42, hu + hr * 0.08)); if (e.d > hp.d + hr * 0.12) eyes.push(e); }
      if (eyes.length) fxp(hp, c => { for (const e of eyes) { c.fillStyle = 'rgba(10,6,12,0.85)'; c.beginPath(); c.arc(e.x, e.y, hr * (o.eyeR || 0.2), 0, TAU); c.fill(); c.fillStyle = M3.flash ? '#fff' : (ps.eyeCol || o.eye); c.beginPath(); c.arc(e.x, e.y, hr * (o.eyeR || 0.2) * 0.62, 0, TAU); c.fill(); } }, hr + 0.5);
    }
  }
  return J;
}
/* 上半身方向向量（不含位移） */
function upv(J, f, s, u) { const a = J.up(f, s, u), o = J.up(0, 0, 0); return [a[0] - o[0], a[1] - o[1], a[2] - o[2]]; }
function cloak(J, sw, col, col2, len, sway, plaid) {
  const tl = J.tl, pts = [J.up(-2.6, -sw * 0.95, tl + 0.5), J.up(-2.6, sw * 0.95, tl + 0.5), J.up(-6 - sway, sw * 1.2, tl * 0.4)];
  const o = J.up(0, 0, 0), bz = Math.max(3, J.pz - len);
  pts.push([o[0] - 9 - sway * 2.2, sw * 1.3, bz], [o[0] - 10 - sway * 2.6, 0, bz - 1.5], [o[0] - 9 - sway * 2.2, -sw * 1.3, bz], J.up(-6 - sway, -sw * 1.2, tl * 0.4));
  const pp = pts.map(PA); ply(pp, col, -1.2, col2);
  if (plaid) fxp(pp[4], c => {
    if (M3.flash) return; c.save(); c.beginPath(); c.moveTo(pp[0].x, pp[0].y); for (let i = 1; i < pp.length; i++) c.lineTo(pp[i].x, pp[i].y); c.closePath(); c.clip();
    c.strokeStyle = plaid; c.globalAlpha *= 0.6; c.lineWidth = 1.1;
    for (const k of [0.28, 0.72]) { c.beginPath(); c.moveTo(lerp(pp[0].x, pp[1].x, k), lerp(pp[0].y, pp[1].y, k)); c.lineTo(lerp(pp[6].x, pp[2].x, k), lerp(pp[6].y, pp[2].y, k)); c.lineTo(lerp(pp[5].x, pp[3].x, k), lerp(pp[5].y, pp[3].y, k)); c.stroke(); }
    for (const k of [0.3, 0.62, 0.9]) { const a = k < 0.5 ? [lerp(pp[0].x, pp[6].x, k * 2), lerp(pp[0].y, pp[6].y, k * 2)] : [lerp(pp[6].x, pp[5].x, k * 2 - 1), lerp(pp[6].y, pp[5].y, k * 2 - 1)], b = k < 0.5 ? [lerp(pp[1].x, pp[2].x, k * 2), lerp(pp[1].y, pp[2].y, k * 2)] : [lerp(pp[2].x, pp[3].x, k * 2 - 1), lerp(pp[2].y, pp[3].y, k * 2 - 1)]; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    c.restore();
  }, -1.1);
}
/* 圓盾：n 為盾面法線（上半身座標） */
function shield(J, center, n, R, col, rim, sym) {
  const nn = upv(J, n[0], n[1], n[2]), U = P3(0, 0, R), V = P3(nn[1] * R, -nn[0] * R, 0), nd = P3(nn[0], nn[1], nn[2]).d, cp = PA(add(center, nn, 1.5));
  dsc(cp, U, V, nd > 0 ? col : shade(col, -0.35), nd > 0 ? c => {
    c.strokeStyle = rim; c.lineWidth = 0.16; c.beginPath(); c.arc(0, 0, 0.9, 0, TAU); c.stroke();
    c.lineWidth = 0.09; c.beginPath(); for (let k = 0; k < 3; k++) { const a0 = k * TAU / 3; for (let i = 0; i <= 10; i++) { const a = a0 + i * 0.36, r = 0.2 + i * 0.045; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } } c.stroke();
    c.fillStyle = sym || rim; c.beginPath(); c.arc(0, 0, 0.24, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.arc(-0.07, -0.08, 0.08, 0, TAU); c.fill();
  } : null, nd > 0 ? 1.5 : -1.5);
}
function spikes(J, n, len, r, col, spread = 0.36, back = 0.55) {
  const hr = J._hr; for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, base = J.up(J.hf - back * hr * 0.5, k * hr * 0.3, J.hu + hr * 0.55), dir = nrm(-back - Math.abs(k) * 0.08, k * spread, 0.85 - Math.abs(k) * 0.14), dv = upv(J, dir[0], dir[1], dir[2]); cap(PA(base), PA(add(base, dv, len * (1 - Math.abs(k) * 0.1))), r, 0.25, col, 0.4); }
}
function horn(base, dir, len, r, col, curl = 0) {
  let p = base, d = dir.slice(); const n = 4;
  for (let i = 0; i < n; i++) { const q = add(p, d, len / n); cap(PA(p), PA(q), r * (1 - i / n), r * (1 - (i + 1) / n) + 0.2, col, 0.5); p = q; d = nrm(d[0] + curl * 0.5, d[1] * 0.85, d[2] + Math.abs(curl) * 0.35 - 0.02); }
}

/* ===== 四足骨架（獵犬、馬） ===== */
function quad(o, ps) {
  const L = o.L, h = o.h, br = o.br, rear = ps.rear || 0, wa = ps.wa || 0, wk = ps.walk || 0, bob = ps.bob || 0;
  const hip = [-L / 2, 0, h + bob], shd = [hip[0] + Math.cos(rear) * L, 0, hip[2] + Math.sin(rear) * L + (ps.dip || 0)];
  cap(PA(hip), PA(shd), br * 0.9, br, o.col); sph(PA(shd), br * 1.06, o.col); sph(PA(hip), br * 0.98, o.col);
  const na = (o.neckA || 0.7) + rear + (ps.neck || 0), nb = [shd[0] + br * 0.3, 0, shd[2] + br * 0.5], hb = [nb[0] + Math.cos(na) * o.nl, 0, nb[2] + Math.sin(na) * o.nl];
  cap(PA(nb), PA(hb), br * 0.72, o.hr * 1.05, o.col);
  const ha = (o.headA || -0.35) + rear * 0.5 + (ps.head || 0), tip = [hb[0] + Math.cos(ha) * o.hl, 0, hb[2] + Math.sin(ha) * o.hl], hp = PA(hb);
  if (!o.noHead) {
    cap(hp, PA(tip), o.hr, o.hr * 0.58, o.col, 0.2); sph(PA(tip), o.hr * 0.5, o.nose || shade(o.col, -0.3), 0.3);
    if (ps.jaw) cap(PA([hb[0] + 2, 0, hb[2] - o.hr * 0.7]), PA([tip[0] - 1, 0, tip[2] - o.hr * 0.5 - ps.jaw]), o.hr * 0.5, o.hr * 0.3, shade(o.col, -0.15));
    for (const sd of [1, -1]) {
      const eb = [hb[0] - o.hr * 0.2, sd * o.hr * 0.6, hb[2] + o.hr * 0.6]; cap(PA(eb), PA([eb[0] - o.ear * 0.3, sd * o.hr * 0.9, eb[2] + o.ear]), o.hr * 0.36, 0.3, o.earCol || o.col, 0.3);
      const e = PA([hb[0] + o.hl * 0.25, sd * o.hr * 0.82, hb[2] + o.hr * 0.2]); if (e.d > hp.d) fxp(hp, c => { c.fillStyle = '#12080a'; c.beginPath(); c.arc(e.x, e.y, o.hr * 0.3, 0, TAU); c.fill(); c.fillStyle = M3.flash ? '#fff' : o.eye; c.beginPath(); c.arc(e.x, e.y, o.hr * 0.19, 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter'; glow(c, e.x, e.y, o.hr * 1.1, o.eyeGlow || '#ff3a2a', 0.5); c.globalCompositeOperation = 'source-over'; }, o.hr + 1);
    }
  }
  const ul = h * 0.52, ll = h * 0.56, lg = o.lg;
  const legs = [[shd, 1, 0, 1], [shd, -1, o.gallop ? 0.9 : Math.PI, 1], [hip, 1, Math.PI, -1], [hip, -1, o.gallop ? Math.PI + 0.9 : 0, -1]];
  for (const [root, sd, off, fr] of legs) {
    const ph = wk + off, top = [root[0], sd * br * 0.62, root[2] - br * 0.2];
    const lift = fr > 0 && rear > 0.2 ? h * 0.45 : 0, foot = [root[0] + Math.sin(ph) * h * 0.55 * wa + (fr > 0 && rear > 0.2 ? h * 0.35 : 0), sd * br * 0.7, Math.max(0, Math.cos(ph)) * h * 0.3 * wa + lg * 0.6 + lift + (rear > 0.2 && fr > 0 ? Math.sin(ps.t * 9 + sd) * 3 : 0)];
    const knee = ik(top, foot, ul, ll, fr > 0 ? [0.7, 0, 0.1] : [-1, 0, 0.25]);
    cap(PA(top), PA(knee), lg * 1.5, lg, o.col); cap(PA(knee), PA(foot), lg * 0.9, lg * 0.7, o.col); sph(PA(foot), lg * 0.85, o.hoof || shade(o.col, -0.25));
  }
  const tw = Math.sin((ps.t || 0) * 5) * 3, t0 = [hip[0] - br * 0.7, 0, hip[2] + br * 0.5];
  if (o.tail) lin([PA(t0), PA([t0[0] - o.tail * 0.5, tw, t0[2] + (o.tailUp || 0) * o.tail * 0.5 - o.tail * 0.15]), PA([t0[0] - o.tail * 0.85, tw * 1.8, t0[2] + (o.tailUp || 0) * o.tail - o.tail * 0.6])], o.tailW || 3, o.tailCol || o.col);
  return { hip, shd, hb, tip, nb, na };
}

/* ===== 主角：凱爾特戰士（番紅花色長衫、茜紅格紋斗篷、金頸環、石灰刺髮、靛藍紋身） ===== */
const HERO = { H: 74, sw: 11.5, tr: 9, head: 9.4, leg: 4.3, arm: 3.6, skin: '#e7c19a', top: '#dfa233', skirt: '#8a2f26', legCol: '#3d5446', shin: '#33473b', boot: '#4a3222', belt: '#2a1c16', shoulder: '#e8b84a', eye: '#3fb8ff', eyeR: 0.2, hipR: 1.02 };
function mdlPlayer(P, t) {
  const W = P.weapon === 'shield' ? 'sword' : P.weapon, sg = P.slots.attack, wc = sg ? GODS[sg.def.god].color : WEAPONS[P.weapon].color, dash = P.dashT > 0, k = P.swingT > 0 ? 1 - P.swingT : -1;
  const o = W === 'fists' ? Object.assign({}, HERO, { fore: '#c4cedd', hand: '#eef3fa', handR: 1.55 }) : HERO;
  const ps = { t, walk: P.animT * 13, wa: P.moving ? 1 : 0, bob: P.moving ? Math.abs(Math.sin(P.animT * 13)) * 1.6 : Math.sin(t * 2.3) * 0.7, lean: dash ? 0.55 : P.moving ? 0.16 : 0.04, twist: 0 };
  const tl = HERO.H * 0.31, sw = HERO.sw; let wd = null, wd2 = null;
  if (W === 'sword') {
    let al = -0.35, ep = 0.75; if (k >= 0) { const e = k * k * (3 - 2 * k); al = P.swingDir > 0 ? lerp(1.8, -1.5, e) : lerp(-1.6, 1.7, e); ep = lerp(0.55, -0.05, Math.sin(k * Math.PI)); if (P.move === 'smash') { al = 0; ep = k < 0.36 ? lerp(0.6, 1.45, k / 0.36) : lerp(1.45, -0.35, Math.min(1, (k - 0.36) / 0.22)); }   /* 下劈：先舉過頭再砍下 */ ps.twist = al * 0.32; ps.lean = 0.22; }
    else if (P.moving) { al = 0.5; ep = 0.9; }
    wd = [Math.cos(al) * Math.cos(ep), Math.sin(al) * Math.cos(ep), Math.sin(ep)];
    ps.R = k >= 0 ? [wd[0] * 15 + 2, sw * 0.55 + wd[1] * 14, tl - 4 + wd[2] * 12] : [6, sw + 3.5, tl * 0.42];
    ps.L = [7, -(sw + 1.5), tl * 0.52];
  } else if (W === 'spear') {
    const th = k >= 0 ? Math.sin(k * Math.PI) * 15 : 0, sweep = k >= 0 && P.move === 'sweep';
    if (sweep) { const e = k * k * (3 - 2 * k), al = lerp(1.6, -1.6, e); wd = [Math.cos(al), Math.sin(al), 0.08]; ps.twist = al * 0.35; ps.R = [wd[0] * 8, sw * 0.4 + wd[1] * 8, tl - 9]; ps.L = [wd[0] * 20, wd[1] * 20 - 2, tl - 8]; }
    else { wd = nrm(1, -0.08, k >= 0 ? 0.02 : 0.42); ps.R = [th - 4, sw * 0.7, tl - 9 + (k >= 0 ? 0 : -3)]; ps.L = [th + 13, -2, tl - 8 + (k >= 0 ? 0 : 4)]; ps.lean = k >= 0 ? 0.3 : ps.lean; ps.twist = -0.35; }
  } else if (W === 'bow') {
    ps.L = [14, -4, tl - 2]; ps.R = k >= 0 ? [4, sw * 0.6, tl + 9] : [5, sw + 3, tl * 0.5];
  } else {
    const e = k >= 0 ? Math.sin(k * Math.PI) : 0, both = P.hand === 0, r = both || P.hand > 0, l = both || P.hand < 0, upc = P.move === 'upper' ? e * 9 : 0;
    ps.R = [8 + (r ? e * 16 : 0), 5, tl - 3 + (r ? e * 2 + upc : 0)]; ps.L = [9 + (l ? e * 16 : 0), -5, tl - 4 + (l ? e * 2 : 0)]; ps.twist = (r ? -1 : 1) * e * 0.45; ps.lean = Math.max(ps.lean, 0.14 + e * 0.12);
  }
  if (dash) { ps.R = [-8, sw + 3, tl * 0.5]; ps.L = [-6, -(sw + 3), tl * 0.5]; if (wd) wd = nrm(-0.8, 0.2, 0.35); }
  const J = human(o, ps); J._hr = o.head;
  // 石灰刺髮與後腦
  sph(PA(J.up(J.hf - 2.0, 0, J.hu + 1.4)), o.head * 1.0, '#efe6cf', -0.3); spikes(J, 5, 11, 3.1, '#f6efdc', 0.4, 0.75);
  // 金頸環
  const nk = []; for (let i = 1; i < 10; i++) { const a = i / 10 * TAU; nk.push(PA(J.up(0.6 + Math.cos(a) * 4.3, Math.sin(a) * 4.6, tl + 1.4))); } lin(nk, 1.7, '#f2c14a', 0.8);
  // 靛藍紋身（上臂螺旋）
  for (const key of ['R', 'L']) { const a = J['sh' + key], b = J['el' + key], m = PA([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); fxp(m, c => { if (M3.flash) return; c.strokeStyle = '#2f6fd0'; c.lineWidth = 1; c.beginPath(); c.arc(m.x, m.y, 1.9, 0.5, 5.2); c.stroke(); }, 3.4); }
  cloak(J, sw, '#b5332d', '#6e1a22', HERO.H * 0.3, (P.moving ? 4 : 0) + (dash ? 9 : 0) + Math.sin(t * 3.2) * 0.8, '#f0c85a');
  // 胸針
  sph(PA(J.up(3.5, -sw * 0.6, tl - 0.5)), 1.9, '#f2c14a', 5);
  if (W === 'sword') {
    const h = J.hR, dv = upv(J, wd[0], wd[1], wd[2]);
    bld(PA(add(h, dv, 3)), PA(add(h, dv, 40)), 6.2, '#eef4ff', wc, 0.6); lin([PA(add(h, dv, -4)), PA(add(h, dv, 3))], 2.6, '#5a3a22', 0.5);
    const g = upv(J, -wd[1], wd[0], 0); lin([PA(add(add(h, dv, 3), g, 4.5)), PA(add(add(h, dv, 3), g, -4.5))], 2.4, '#f2c14a', 0.7); sph(PA(add(h, dv, -5)), 2.1, '#f2c14a', 0.5);
    const m = [(J.elL[0] + J.hL[0]) / 2, (J.elL[1] + J.hL[1]) / 2, (J.elL[2] + J.hL[2]) / 2]; shield(J, m, nrm(0.45, -1, 0.05), 11.5, '#7a4a2a', '#e8b84a', wc);
  } else if (W === 'spear') {
    const h = J.hR, dv = upv(J, wd[0], wd[1], wd[2]), a = add(h, dv, -16), b = add(h, dv, 44);
    lin([PA(a), PA(b)], 2.4, '#6a4a2e', 0.4); bld(PA(b), PA(add(b, dv, 15)), 6.5, '#e6eef8', wc, 0.6);
    for (const q of [-3, -6]) { const s = add(b, dv, q), g = upv(J, -wd[1], wd[0], 0.3); lin([PA(s), PA(add(add(s, g, 3.5), dv, -3))], 1.5, '#e6eef8', 0.6); lin([PA(s), PA(add(add(s, g, -3.5), dv, -3))], 1.5, '#e6eef8', 0.6); }
  } else if (W === 'bow') {
    const h = J.hR;
    if (k >= 0) { const a = t * 34, st = add(h, [Math.cos(a) * 15, Math.sin(a) * 15, 5 + Math.sin(a * 0.5) * 2]); lin([PA(h), PA(st)], 1.1, '#d8c8a0', 0.5); sph(PA(st), 3.2, wc, 0.6); fxp(PA(st), (c, p) => { c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, 13, wc, 0.6); c.globalCompositeOperation = 'source-over'; }, 2); }
    else { const st = add(h, [1, 0.5, -15 + Math.sin(t * 3) * 1.5]); lin([PA(h), PA(st)], 1.1, '#d8c8a0', 0.5); sph(PA(st), 2.8, wc, 0.6); }
    sph(PA(J.up(4, sw * 0.4, 6)), 4.2, '#6a4a2e', 2);
  } else {
    for (const key of ['R', 'L']) { const p = PA(J['h' + key]); fxp(p, c => { if (M3.flash) return; c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, 12, wc, 0.5); c.globalCompositeOperation = 'source-over'; }, 3); }
  }
  m3draw(ctx);
}

/* ===== 敵人 ===== */
const SPEC = {
  sluagh: { H: 70, sw: 11, tr: 8.4, head: 8.4, leg: 3.2, arm: 3.3, skin: '#8fd9c8', top: '#3f6f66', skirt: '#345a54', robe: { r: 2.2, col: '#4f8a80', wisp: true, trail: 7 }, shoulder: '#6a5a3a', eye: '#e8fff6', eyeR: 0.22 },
  hunter: { H: 72, sw: 9.5, tr: 7, head: 7.8, leg: 3, arm: 2.6, skin: '#d9d2bc', top: '#2f4a3a', skirt: '#263d30', legCol: '#cfc8b2', shin: '#bdb6a0', boot: '#4a3a2a', shoulder: '#2f4a3a', eye: '#ffd76a', eyeR: 0.24 },
  bogman: { H: 62, sw: 12.5, tr: 10.5, head: 8, leg: 4, arm: 3.6, skin: '#5a3f2a', top: '#4a3322', skirt: '#3a2618', legCol: '#4a3322', boot: '#2a1a10', shoulder: '#5a3f2a', eye: '#ffb347', eyeR: 0.24, chestR: 1.12 },
  fomor: { H: 96, sw: 18, tr: 13.5, head: 10.5, leg: 5.6, arm: 5, skin: '#5f8f8a', top: '#4f7a78', skirt: '#2a3a2e', legCol: '#56827e', shin: '#4a726e', boot: '#2f4a48', shoulder: '#6fa29c', eye: '#ffe066', eyeR: 0.4, oneEye: true, chestR: 1.15, belt: '#2a1c16', shR: 1.6 },
  banshee: { H: 74, sw: 9, tr: 7, head: 8, leg: 3, arm: 2.6, skin: '#dfe8e2', top: '#5f8a78', skirt: '#4f7868', robe: { r: 13.5, col: '#8fa89c', trail: 4 }, shoulder: '#9fb8ac', eye: '#ff5a6e', eyeR: 0.24 },
  darkman: { H: 88, sw: 10, tr: 7.6, head: 8, leg: 3, arm: 2.6, skin: '#1b1626', top: '#1f1a2c', skirt: '#191424', robe: { r: 11, col: '#231c33', trail: 5 }, shoulder: '#2a2340', headCol: '#0d0a14', eye: '#ffffff', eyeR: 0.3 },
  puca: { H: 50, sw: 8, tr: 7, head: 7.6, leg: 3, arm: 2.6, skin: '#2a2430', top: '#4a3a2a', skirt: '#3a2c20', legCol: '#2a2430', boot: '#15121a', shoulder: '#4a3a2a', eye: '#ffd76a', eyeR: 0.3 },
  rider: { H: 74, sw: 12.5, tr: 9.4, head: 7, leg: 3.4, arm: 3.5, skin: '#3a3048', top: '#4a2a44', skirt: '#33203a', shoulder: '#6a3a5a', hand: '#cfd8c8', noLegs: true, noHead: true, chestR: 1.1 },
  balor: { H: 128, sw: 27, tr: 20, head: 16, leg: 8.5, arm: 7.4, skin: '#77866f', top: '#5f6e5a', skirt: '#2a2f26', legCol: '#66755f', shin: '#586650', boot: '#33382c', shoulder: '#8a987e', belt: '#c9a24a', chestR: 1.16, shR: 1.5, hipR: 1.0 }
};
function walkOf(e) { return { t: e.t, walk: e.t * 10, wa: e.moving && e.stun <= 0 ? 1 : 0, bob: e.moving ? Math.abs(Math.sin(e.t * 10)) * 1.3 : Math.sin(e.t * 2.4) * 0.6, lean: e.anim === 'hurt' ? -0.25 : e.moving ? 0.12 : 0.03 }; }
const MDL = {
  sluagh(e, t) {
    const o = SPEC.sluagh, ps = walkOf(e), tl = o.H * 0.31, sw = o.sw, wu = e.anim === 'windup', st = e.anim === 'strike'; ps.float = 5 + Math.sin(t * 2.6) * 2.5; ps.wa = 0;
    let wd = nrm(0.7, 0.25, 0.65); ps.R = [6, sw + 3, tl * 0.5]; ps.L = [7, -(sw + 1), tl * 0.55];
    if (wu) { ps.R = [-3, sw + 3, tl + 10]; wd = nrm(-0.45, 0.2, 0.9); ps.lean = -0.1; ps.twist = 0.4; ps.eyeCol = '#ff5a4a'; }
    else if (st) { ps.R = [17, 1, tl * 0.45]; wd = nrm(0.95, -0.25, -0.3); ps.lean = 0.35; ps.twist = -0.4; }
    const J = human(o, ps); J._hr = o.head;
    // 青銅雙角盔
    const hc = J.up(J.hf - 0.4, 0, J.hu + 1.8); sph(PA(hc), o.head * 1.02, '#6f7a4a', 0.2);
    for (const sd of [1, -1]) horn(J.up(J.hf - 0.4, sd * o.head * 0.8, J.hu + o.head * 0.6), nrm(0.1, sd * 0.8, 0.6), 11, 2.4, '#d9d2b0', 0);
    cloak(J, sw, '#3a6258', '#1f3a36', o.H * 0.3, 2 + Math.sin(t * 3) * 1.5, null);
    const h = J.hR, dv = upv(J, wd[0], wd[1], wd[2]); bld(PA(add(h, dv, 2)), PA(add(h, dv, 30)), 6, '#cfe8e0', wu ? '#ff5a4a' : '#7df0c0', 0.6); lin([PA(add(h, dv, -4)), PA(add(h, dv, 2))], 2.4, '#3a2a20', 0.5);
    shield(J, [(J.elL[0] + J.hL[0]) / 2, (J.elL[1] + J.hL[1]) / 2, (J.elL[2] + J.hL[2]) / 2], nrm(0.5, -1, 0), 10.5, '#3f5f58', '#8fd9c8', '#c9a24a');
  },
  hound(e, t) {
    const wu = e.anim === 'windup', st = e.anim === 'strike', run = e.moving || st;
    const o = { L: 29, h: 19, br: 7.6, lg: 2.3, nl: 8, hr: 5.4, hl: 10.5, ear: 8, col: '#f1eee6', earCol: '#d42a24', eye: '#ff3a2a', nose: '#2a1a1a', hoof: '#d8d2c6', neckA: 0.55, headA: wu ? -0.6 : -0.15, gallop: true, tail: 13, tailUp: st ? 0.2 : 0.8, tailW: 2.4 };
    quad(o, { t, walk: t * (st ? 26 : 15), wa: run ? 1 : 0, bob: run ? Math.abs(Math.sin(t * (st ? 26 : 15))) * 2 : Math.sin(t * 3) * 0.5, dip: wu ? -5 : 0, neck: wu ? -0.4 : st ? -0.25 : 0, jaw: wu || st ? 3 : 0 });
  },
  hunter(e, t) {
    const o = SPEC.hunter, ps = walkOf(e), tl = o.H * 0.31, wu = e.anim === 'windup';
    ps.L = [16, -3, tl - 2]; ps.R = wu ? [1, 4, tl - 2] : [10, 2, tl - 4]; ps.twist = wu ? 0.5 : 0.25; if (wu) ps.eyeCol = '#ff5a4a';
    const J = human(o, ps); J._hr = o.head;
    // 兜帽與鹿角
    cap(PA(J.up(J.hf - 1.5, 0, J.hu + 0.5)), PA(J.up(J.hf - 4.5, 0, J.hu + o.head * 1.35)), o.head * 1.06, 1.2, '#2f4a3a', -0.2);
    for (const sd of [1, -1]) { const b = J.up(J.hf, sd * o.head * 0.55, J.hu + o.head * 0.8), m = add(b, upv(J, -0.5, sd * 4, 8)), tp = add(m, upv(J, -1, sd * 3, 7)); lin([PA(b), PA(m), PA(tp)], 1.8, '#e6dcc0', 0.5); lin([PA(m), PA(add(m, upv(J, 2.5, sd * 4.5, 3)))], 1.5, '#e6dcc0', 0.5); lin([PA(add(b, upv(J, -0.2, sd * 2, 4))), PA(add(b, upv(J, 3, sd * 3.5, 6)))], 1.4, '#e6dcc0', 0.5); }
    cloak(J, o.sw, '#2f4a3a', '#182a20', o.H * 0.26, (e.moving ? 3 : 0) + Math.sin(t * 3) * 0.8, '#8fb890');
    // 長弓
    const h = J.hL, bow = []; for (let i = -4; i <= 4; i++) { const a = i * 0.3; bow.push(PA(add(h, upv(J, -(1 - Math.cos(a)) * 9, 0, Math.sin(a) * 17)))); } lin(bow, 2.2, '#8a6a3a', 0.6);
    const top = bow[0], bot = bow[8], hr = PA(J.hR); lin(wu ? [top, hr, bot] : [top, bot], 0.8, '#e8e2d0', 0.7, true);
    if (wu) { lin([hr, PA(add(h, upv(J, 9, 0, 0)))], 1.3, '#f3ead2', 0.8); }
  },
  bogman(e, t) {
    const o = SPEC.bogman, ps = walkOf(e), tl = o.H * 0.31, sw = o.sw, wu = e.anim === 'windup'; ps.lean = 0.42; ps.walk = e.t * 7; ps.headF = 3; ps.headUp = -2;
    ps.L = [9, -(sw + 2), tl * 0.05]; ps.R = wu ? [2, sw, tl + 15] : [9, sw + 2, tl * 0.05]; if (wu) { ps.lean = 0.2; ps.eyeCol = '#ffe066'; }
    const J = human(o, ps); J._hr = o.head;
    // 髮髻、頸索、泥炭裂紋
    sph(PA(J.up(J.hf - 4.5, 2.5, J.hu + 4)), 3.6, '#2a1a10', 0.2);
    const nk = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU; nk.push(PA(J.up(0.8 + Math.cos(a) * 5, Math.sin(a) * 5.2, tl + 0.6))); } lin(nk, 1.6, '#c9b68a', 0.9); lin([PA(J.up(5.6, 0, tl + 0.6)), PA(J.up(8, 1, tl - 9))], 1.6, '#c9b68a', 3);
    const cp = PA(J.up(o.tr * 0.9, 0, tl * 0.55)); fxp(cp, (c, p) => { if (M3.flash || p.d < PA(J.up(0, 0, tl * 0.55)).d) return; c.strokeStyle = wu ? '#ffe066' : '#ff8a2a'; c.globalAlpha *= 0.65 + Math.sin(t * 8) * 0.25; c.lineWidth = 1.3; c.beginPath(); c.moveTo(p.x - 5, p.y - 6); c.lineTo(p.x - 1, p.y - 1); c.lineTo(p.x - 4, p.y + 5); c.moveTo(p.x + 4, p.y - 7); c.lineTo(p.x + 2, p.y); c.lineTo(p.x + 6, p.y + 4); c.stroke(); c.globalAlpha = 1; }, 2);
    if (wu) { const b = PA(add(J.hR, [0, 0, 7])); sph(b, 6.5, '#ff7a2a', 1); fxp(b, (c, p) => { c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, 26 + Math.sin(t * 20) * 3, '#ff8a2a', 0.85); c.globalCompositeOperation = 'source-over'; }, 3); }
  },
  fomor(e, t) {
    const o = SPEC.fomor, ps = walkOf(e), tl = o.H * 0.31, sw = o.sw, wu = e.anim === 'windup', st = e.anim === 'strike'; ps.walk = e.t * (st ? 16 : 7); if (st) ps.wa = 1;
    let wd = nrm(-0.35, 0.15, 0.92); ps.R = [3, sw + 4, tl * 0.75]; ps.L = [7, -(sw + 3), tl * 0.25]; ps.headF = 2;
    if (wu) { ps.lean = 0.5; ps.crouch = 5; ps.R = [-8, sw + 5, tl * 0.6]; wd = nrm(-0.8, 0.3, 0.5); ps.L = [10, -(sw + 2), tl * 0.3]; ps.eyeCol = '#ff3a2a'; }
    else if (st) { ps.lean = 0.62; ps.R = [-10, sw + 4, tl * 0.5]; wd = nrm(-0.9, 0.2, 0.25); ps.L = [14, -4, tl * 0.5]; ps.eyeCol = '#ff3a2a'; }
    const J = human(o, ps); J._hr = o.head;
    horn(J.up(J.hf, o.head * 0.6, J.hu + o.head * 0.7), nrm(0.3, 0.5, 0.8), 15, 3.6, '#e6dcc0', 0.4); cap(PA(J.up(J.hf, -o.head * 0.6, J.hu + o.head * 0.7)), PA(J.up(J.hf + 1, -o.head * 0.85, J.hu + o.head * 1.2)), 3.2, 2.4, '#bdb49a', 0.4);
    for (const sd of [1, -1]) cap(PA(J.up(J.hf + o.head * 0.7, sd * 3.5, J.hu - o.head * 0.55)), PA(J.up(J.hf + o.head * 0.95, sd * 4.4, J.hu - o.head * 0.05)), 1.7, 0.4, '#f3ead2', o.head);
    // 海藻披掛、藤壺肩甲、巨棍
    cloak(J, sw * 0.9, '#2f4a3a', '#16261e', o.H * 0.26, (e.moving ? 3 : 0) + Math.sin(t * 2.4), null);
    sph(PA(add(J.shR, [0, 2, 4])), 6.5, '#8a8f84', 0.5); sph(PA(add(J.shR, [2, 4, 8])), 3, '#a8ad9f', 0.6);
    const h = J.hR, dv = upv(J, wd[0], wd[1], wd[2]); cap(PA(add(h, dv, -7)), PA(add(h, dv, 14)), 3, 4.6, '#5a4028', 0.5); cap(PA(add(h, dv, 14)), PA(add(h, dv, 40)), 5, 8.6, '#4a3320', 0.6);
    for (let i = 0; i < 3; i++) { const b = add(h, dv, 24 + i * 6), s = upv(J, -wd[2], i - 1, wd[0]); cap(PA(add(b, s, 5)), PA(add(b, s, 12)), 2.2, 0.3, '#d9d2c0', 0.7); }
  },
  banshee(e, t) {
    const o = SPEC.banshee, ps = walkOf(e), tl = o.H * 0.31, sw = o.sw, wu = e.anim === 'windup'; ps.wa = 0; ps.float = 12 + Math.sin(t * 2.2) * 4; ps.lean = e.moving ? 0.2 : 0.06;
    ps.R = [8, sw + 4, tl * 0.5]; ps.L = [8, -(sw + 4), tl * 0.5];
    if (wu) { ps.R = [3, sw + 12, tl + 7]; ps.L = [3, -(sw + 12), tl + 7]; ps.headUp = 1; ps.headF = -2; ps.lean = -0.15; ps.eyeCol = '#ffffff'; }
    const J = human(o, ps); J._hr = o.head;
    // 長髮飄散
    sph(PA(J.up(J.hf - 1.8, 0, J.hu + 1.2)), o.head * 1.04, '#e8eef0', -0.3);
    for (let i = 0; i < 5; i++) { const k = i - 2, b = J.up(J.hf - 3.2, k * 2.7, J.hu + 1.5), w = Math.sin(t * 3 + i * 1.3) * (wu ? 6 : 2.5), m = add(b, [-(8 + (wu ? 5 : 0)), k * 2.5 + w * 0.5, wu ? 7 : -9]), tp = add(m, [-(9 + (wu ? 8 : 0)), k * 3.5 + w, wu ? 11 : -16]); cap(PA(b), PA(m), 3.6 - Math.abs(k) * 0.4, 2.8 - Math.abs(k) * 0.3, '#dfe8ec', -0.4); cap(PA(m), PA(tp), 2.8 - Math.abs(k) * 0.3, 0.4, '#cfdade', -0.5); }
    cap(P3(-4, 0, ps.float * 0.25 - 1), P3(-3, 0, ps.float * 0.25 + 6), 14.5, 12.5, '#6f8a7e', -2.5);
    cloak(J, sw, '#93a79c', '#56695f', o.H * 0.36, 2 + Math.sin(t * 2.6) * 2, null);
    const mp = PA(J.up(J.hf + o.head * 0.86, 0, J.hu - o.head * 0.42)); if (mp.d > J.hp.d) fxp(J.hp, c => { c.fillStyle = '#12080c'; c.beginPath(); c.ellipse(mp.x, mp.y, wu ? 2.4 : 1.5, wu ? 3.6 : 1, 0, 0, TAU); c.fill(); }, o.head + 0.6);
    if (wu) fxp(J.hp, (c, p) => { c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba('#c8f0e0', 0.7); c.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const r = ((t * 2.2 + i / 3) % 1) * 34 + 8; c.globalAlpha = 1 - (r - 8) / 34; c.beginPath(); c.ellipse(p.x, p.y, r, r * 0.6, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }, 30);
  },
  darkman(e, t) {
    const o = SPEC.darkman, ps = walkOf(e), tl = o.H * 0.31, sw = o.sw, wu = e.anim === 'windup', st = e.anim === 'strike'; ps.wa = 0; ps.float = 3; ps.lean = 0.14;
    ps.R = [7, sw + 5, tl * 0.2]; ps.L = [7, -(sw + 5), tl * 0.2];
    if (wu) { ps.R = [-2, sw + 7, tl + 12]; ps.L = [9, -(sw + 3), tl * 0.6]; ps.lean = -0.05; ps.twist = 0.3; ps.eyeCol = '#ff5ab0'; }
    else if (st) { ps.R = [19, -2, tl * 0.5]; ps.L = [15, -6, tl * 0.4]; ps.lean = 0.42; ps.twist = -0.45; }
    const J = human(o, ps); J._hr = o.head;
    cap(PA(J.up(J.hf - 1.6, 0, J.hu + 0.4)), PA(J.up(J.hf - 5, 0, J.hu + o.head * 1.7)), o.head * 1.12, 1, '#2a2340', -0.2);
    dsc(PA(J.up(J.hf - 1, 0, J.hu + o.head * 0.55)), P3(o.head * 1.9, 0, 0), P3(0, o.head * 1.9, 0), '#231c33', null, -0.1);
    cloak(J, sw * 1.1, '#2a2340', '#0f0b18', o.H * 0.4, 3 + Math.sin(t * 2.2) * 2, null);
    for (const key of ['R', 'L']) { const h = J['h' + key], el = J['el' + key], d = nrm(h[0] - el[0], h[1] - el[1], h[2] - el[2]); for (const q of [-1, 0, 1]) bld(PA(h), PA(add(add(h, d, 10), upv(J, 0, q * 2.6, q ? -1 : 1))), 2.2, '#cfc8e0', wu || st ? '#ff5ab0' : null, 0.6); }
  },
  ogham(e, t) {
    const wu = e.anim === 'windup', fz = 7 + Math.sin(t * 2.2) * 3, gc = wu ? '#ffffff' : '#9fe8ff';
    cap(P3(0, 0, fz + 4), P3(1.5, -1, fz + 52), 13.5, 8.5, '#6f7c84'); sph(P3(1.5, -1, fz + 53), 8.3, '#7d8a92', 0.2);
    for (let i = 0; i < 4; i++) { const a = t * 0.9 + i * TAU / 4; sph(P3(Math.cos(a) * 21, Math.sin(a) * 21, fz + 6 + Math.sin(t * 2 + i) * 3), 3.2, '#5a666e'); }
    const base = P3(0, 0, fz + 28); fxp(base, (c, p) => {
      if (M3.flash) return; c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, wu ? 40 : 26, '#9fe8ff', wu ? 0.5 : 0.22); c.globalCompositeOperation = 'source-over';
      c.strokeStyle = gc; c.lineWidth = 1.6; c.beginPath(); c.moveTo(p.x, p.y + 20); c.lineTo(p.x + 1, p.y - 20); for (let i = 0; i < 7; i++) { const y = p.y + 16 - i * 5.6, w = (i * 37 % 3 === 0 ? -1 : 1) * (4 + (i * 13 % 3)), both = i % 3 === 1; c.moveTo(p.x + (both ? -4 : 0), y + (both ? 1.5 : 0)); c.lineTo(p.x + (both ? 4 : w), y - (both ? 1.5 : 0)); } c.stroke();
    }, 16);
  },
  /* 無頭騎士杜拉漢：黑馬、手提頭顱、脊骨長鞭 */
  dullahan(e, t) {
    const wu = e.anim === 'windup', st = e.anim === 'strike', roar = e.anim === 'roar', run = e.moving || st, sp = st ? 24 : 12;
    const o = { L: 56, h: 39, br: 14, lg: 3.9, nl: 25, hr: 7.6, hl: 18, ear: 7, col: '#3a3150', earCol: '#3a3150', eye: '#ff8a2a', eyeGlow: '#ff6a1a', nose: '#1a1424', hoof: '#15101c', neckA: 0.95, headA: -0.75, gallop: true, tail: 30, tailUp: st ? 0.3 : -0.1, tailW: 5, tailCol: '#7a4ac0' };
    const rear = wu || roar ? 0.5 : 0, Q = quad(o, { t, walk: t * sp, wa: run ? 1 : 0, bob: run ? Math.abs(Math.sin(t * sp)) * 2.5 : Math.sin(t * 2) * 0.6, rear, neck: st ? -0.35 : 0 });
    // 鬃毛（幽焰）
    for (let i = 0; i < 6; i++) { const k = i / 5, b = [lerp(Q.nb[0], Q.hb[0], k) - 2, 0, lerp(Q.nb[2], Q.hb[2], k) + 6]; cap(PA(b), PA([b[0] - 8 - (run ? 6 : 0), Math.sin(t * 7 + i) * 2, b[2] + 8 + Math.sin(t * 9 + i * 2) * 2]), 3.6, 0.3, '#8a5ad8', 0.4); }
    const sx = lerp(Q.hip[0], Q.shd[0], 0.52), sz = lerp(Q.hip[2], Q.shd[2], 0.52) + o.br * 0.9;
    for (const sd of [1, -1]) { cap(P3(sx, sd * o.br * 0.8, sz), P3(sx + 5, sd * (o.br + 3), sz - 15), 4.2, 3.4, '#2a1f2e'); cap(P3(sx + 5, sd * (o.br + 3), sz - 15), P3(sx + 3, sd * (o.br + 3), sz - 27), 3.2, 2.6, '#15101a'); }
    const R = SPEC.rider, tl = R.H * 0.31, ps = { t, at: [sx, 0, sz - R.H * 0.47 + 2], lean: st ? 0.4 : rear ? -0.25 : 0.06, twist: wu ? 0.5 : st ? -0.4 : 0 };
    ps.L = [8, -(R.sw + 7), tl + (roar ? 20 : 9) + Math.sin(t * 2) * 1.5]; ps.R = wu ? [-6, R.sw + 6, tl + 12] : st ? [18, 4, tl * 0.6] : [7, R.sw + 5, tl * 0.45];
    const J = human(R, ps);
    cap(PA(J.up(0, 0, tl - 1)), PA(J.up(0, 0, tl + 4.5)), 6.5, 7.4, '#3a2c40', 0.3); dsc(PA(J.up(0, 0, tl + 4.6)), P3(5.6, 0, 0), P3(0, 5.6, 0), '#5a1420', null, 0.6);
    cloak(J, R.sw, '#6a2a3a', '#24101c', R.H * 0.2, (run ? 9 : 2) + Math.sin(t * 3) * 1.5, null);
    // 提在手上的頭顱
    const hd = add(J.hL, [0, 0, 9]), hp = PA(hd); sph(hp, 9.5, '#c9dba0', 1);
    fxp(hp, (c, p) => { c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, 30 + Math.sin(t * 6) * 3, '#b8ff7a', 0.45); c.globalCompositeOperation = 'source-over'; if (M3.flash) return;
      const f = P3(1, 0, 0), s = P3(0, 1, 0); if (f.d < 0.1) return; const ex = s.x * 3.2, ey = s.y * 3.2, cx = p.x + f.x * 6.5, cy = p.y + f.y * 6.5 - 1;
      c.fillStyle = '#1a0d08'; for (const q of [-1, 1]) { c.beginPath(); c.arc(cx + ex * q, cy + ey * q, 2.1, 0, TAU); c.fill(); } c.fillStyle = wu || st || roar ? '#ffe066' : '#ff5a1a'; for (const q of [-1, 1]) { c.beginPath(); c.arc(cx + ex * q, cy + ey * q, 1.1, 0, TAU); c.fill(); }
      c.strokeStyle = '#1a0d08'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(cx - ex * 1.5, cy - ey * 1.5 + 4); c.quadraticCurveTo(cx, cy + 7.5, cx + ex * 1.5, cy + ey * 1.5 + 4); c.stroke(); }, 9);
    // 脊骨鞭
    const h = J.hR, wl = st ? 95 : wu ? 46 : 60, wob = wu ? 22 : 9, pts = [PA(h)], bones = [];
    for (let i = 1; i <= 9; i++) { const k = i / 9, q = [h[0] + wl * k * (wu ? -0.5 : 1), h[1] + Math.sin(t * 10 + k * 7) * wob * k, h[2] + (wu ? 22 * Math.sin(k * 3) : -k * k * (h[2] - 6)) + Math.cos(t * 9 + k * 6) * wob * 0.4 * k]; pts.push(PA(q)); if (i % 2 === 0) bones.push(q); }
    lin(pts, 2.6, wu ? '#ffe9a8' : '#e6dcc0', 0.6); for (const b of bones) sph(PA(b), 2.5, '#f3ead2', 0.8);
  },
  /* 邪眼巴羅爾 */
  balor(e, t) {
    const o = SPEC.balor, ps = walkOf(e), tl = o.H * 0.31, sw = o.sw, wu = e.anim === 'windup', st = e.anim === 'strike', roar = e.anim === 'roar', ph = e.phase, open = ph ? (e.lasers ? 1 : 0.8) : (wu || st || roar ? 0.45 : 0.22);
    ps.walk = e.t * 6; let wd = nrm(0.2, 0.1, 0.97); ps.R = [8, sw + 6, tl * 0.5]; ps.L = [8, -(sw + 6), tl * 0.3]; ps.headF = 3;
    if (wu) { ps.R = [-6, sw + 8, tl * 0.7]; wd = nrm(0.75, 0.25, 0.6); ps.lean = 0.12; ps.twist = 0.45; }
    else if (st) { ps.R = [34, 2, tl * 0.5]; wd = nrm(0.98, -0.1, -0.08); ps.lean = 0.35; ps.twist = -0.4; }
    else if (roar) { ps.R = [2, sw + 16, tl + 16]; ps.L = [2, -(sw + 16), tl + 16]; ps.lean = -0.18; wd = nrm(0, 0.2, 1); }
    const J = human(o, ps), hr = o.head; J._hr = hr;
    // 骨冠、鬍鬚、海藻斗篷
    for (let i = 0; i < 5; i++) { const k = i - 2; cap(PA(J.up(J.hf - 1, k * hr * 0.42, J.hu + hr * 0.75)), PA(J.up(J.hf - 2 - Math.abs(k), k * hr * 0.75, J.hu + hr * 1.75 - Math.abs(k) * 3)), 3.6, 0.4, '#e6dcc0', 0.5); }
    for (let i = 0; i < 5; i++) { const k = i - 2; cap(PA(J.up(J.hf + hr * 0.62, k * hr * 0.3, J.hu - hr * 0.6)), PA(J.up(J.hf + hr * 0.7 + Math.sin(t * 2 + i) * 1.5, k * hr * 0.42, J.hu - hr * 1.9 + Math.abs(k) * 4)), 4, 0.5, '#3a4a3a', hr * 0.5); }
    cloak(J, sw * 0.95, '#2a3f34', '#0f1a16', o.H * 0.34, (e.moving ? 4 : 0) + Math.sin(t * 2) * 1.5, '#5a8a6a');
    for (const key of ['R', 'L']) sph(PA(add(J['sh' + key], [0, key === 'R' ? 3 : -3, 5])), 10.5, '#8a8f7a', 0.4);
    // 邪眼
    const fv = upv(J, 1, 0, 0), ec = add(J.head, fv, hr * 0.78), fd = P3(fv[0], fv[1], fv[2]).d, sv = upv(J, 0, 1, 0), uv = upv(J, 0, 0, 1), ER = hr * 0.74;
    if (fd > 0.05) dsc(PA(add(ec, uv, hr * 0.12)), P3(sv[0] * ER, sv[1] * ER, sv[2] * ER), P3(uv[0] * ER, uv[1] * ER, uv[2] * ER), '#e8e0c8', c => {
      const g = c.createRadialGradient(0, 0, 0.05, 0, 0, 0.8); g.addColorStop(0, '#fff3c0'); g.addColorStop(0.35, ph ? '#ff5a1a' : '#d8a02a'); g.addColorStop(1, ph ? '#7a0a05' : '#5a3a0a'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 0.78, 0, TAU); c.fill();
      c.fillStyle = '#0a0406'; c.beginPath(); c.ellipse(0, 0, 0.14, 0.52, 0, 0, TAU); c.fill();
      c.fillStyle = '#5f6e5a'; c.beginPath(); c.rect(-1.1, -1.1, 2.2, 2.2 * (1 - open) * 0.92); c.fill(); c.fillStyle = '#4a5846'; c.beginPath(); c.rect(-1.1, 1.1 - 2.2 * (1 - open) * 0.12, 2.2, 0.4); c.fill();
      if (!ph) { c.strokeStyle = '#e8b84a'; c.lineWidth = 0.14; c.beginPath(); c.arc(0, -1.1 + 2.2 * (1 - open) * 0.92, 0.26, 0, TAU); c.stroke(); }
    }, hr * 0.9);
    if (fd > 0.05 && open > 0.3) fxp(PA(ec), (c, p) => { if (M3.flash) return; c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, (ph ? 60 : 30) + Math.sin(t * 9) * 5, ph ? '#ff4a1a' : '#ffb347', ph ? 0.75 : 0.4); c.globalCompositeOperation = 'source-over'; }, hr + 4);
    // 巨矛
    const h = J.hR, dv = upv(J, wd[0], wd[1], wd[2]), a = add(h, dv, -34), b = add(h, dv, 62); lin([PA(a), PA(b)], 4.6, '#3a2f2a', 0.4); bld(PA(b), PA(add(b, dv, 30)), 13, '#cfd8d0', wu || st ? '#ffffff' : (ph ? '#ff5a1a' : '#ffb347'), 0.6);
    sph(PA(add(b, dv, -3)), 5, '#c9a24a', 0.5);
  }
};

MDL.dragon = MDL.balor; MDL.queen = MDL.banshee; MDL.beowulf = MDL.fomor; MDL.cethlenn = MDL.hunter; MDL.redcap = MDL.ember = MDL.bogman; MDL.catsith = MDL.kelpie = MDL.hound; MDL.selkie = MDL.shaman = MDL.wisp = MDL.banshee; MDL.stag = MDL.bull = MDL.hound; MDL.elf = MDL.hunter; MDL.druid = MDL.banshee; MDL.lepre = MDL.bogman; MDL.raider = MDL.fomor;   // 3D 無法使用時，新敵人借用相近的舊模型
const MDL_TOP = { stag: 40, bull: 40, elf: 96, druid: 98, lepre: 70, raider: 112, sluagh: 86, hound: 40, hunter: 96, bogman: 70, fomor: 112, banshee: 98, darkman: 108, ogham: 78, dullahan: 130, crom: 96, balor: 150, dragon: 150, queen: 118, beowulf: 124, cethlenn: 110, redcap: 62, ember: 76, catsith: 34, kelpie: 60, selkie: 98, shaman: 100, wisp: 60 };

/* 克羅姆．克魯赫：黃金面具、公羊角的巨蛇 */
function mdlCromSeg(s, i, n, t) {
  const r = s.r; sph(P3(0, 0, r * 0.95), r, i % 3 === 1 ? '#8a6a2a' : '#4a352c');
  cap(P3(0, 0, r * 1.7), P3(-2, 0, r * 2.5 + (i % 2) * 3), r * 0.3, 0.4, '#e8d8a8', 0.5);
  fxp(P3(0, 0, r), (c, p) => { if (M3.flash) return; c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, r * 0.9, '#ff7a2a', 0.22 + 0.16 * Math.sin(t * 5 + i)); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#f2c14a'; c.lineWidth = 1.3; c.beginPath(); for (let k = 0; k <= 9; k++) { const a = k * 0.6, rr = 1.2 + k * r * 0.045; k ? c.lineTo(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr) : c.moveTo(p.x + rr, p.y); } c.stroke(); }, r + 1);
  m3draw(ctx);
}
function mdlCromHead(e, t) {
  const wu = e.anim === 'windup', st = e.anim === 'strike', roar = e.anim === 'roar', r = e.r, z = (wu || roar ? 30 : 12) + r, open = wu || st || roar;
  cap(P3(-r * 0.9, 0, r * 0.8), P3(0, 0, z), r * 0.9, r * 0.95, '#4a352c', -1);
  sph(P3(0, 0, z), r * 1.02, '#c9962a'); cap(P3(r * 0.5, 0, z + 2), P3(r * 1.75, 0, z - 1 + (open ? 5 : 0)), r * 0.72, r * 0.42, '#e0ac38', 0.3);
  cap(P3(r * 0.4, 0, z - r * 0.5), P3(r * 1.6, 0, z - r * 0.6 - (open ? 11 : 2)), r * 0.5, r * 0.3, '#8a6a2a', 0.1);
  for (const sd of [1, -1]) {
    // 公羊角：向後捲曲
    let p = [-r * 0.1, sd * r * 0.7, z + r * 0.55]; for (let i = 0; i < 7; i++) { const a = i * 0.62, q = [p[0] - Math.cos(a) * 8.5, p[1] + sd * (3.4 - i * 0.2), p[2] - Math.sin(a) * 8.5 + 2.4]; cap(PA(p), PA(q), 7 - i * 0.8, 6.2 - i * 0.8, '#e6dcc0', 0.6); p = q; }
    const ey = P3(r * 0.95, sd * r * 0.58, z + r * 0.35), hc = P3(0, 0, z); if (ey.d > hc.d - 4) fxp(hc, c => { c.fillStyle = '#1a0805'; c.beginPath(); c.arc(ey.x, ey.y, 5.4, 0, TAU); c.fill(); c.fillStyle = M3.flash ? '#fff' : (open ? '#ffe066' : '#ff5a1a'); c.beginPath(); c.arc(ey.x, ey.y, 3, 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter'; glow(c, ey.x, ey.y, 16, '#ff7a2a', 0.6); c.globalCompositeOperation = 'source-over'; }, r + 6);
    if (open) cap(P3(r * 1.3, sd * r * 0.25, z - 4), P3(r * 1.36, sd * r * 0.25, z - 13), 2.2, 0.3, '#f3ead2', 2);
  }
  if (open) fxp(P3(r * 1.5, 0, z - 4), (c, p) => { c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, 34, '#ff8a2a', 0.85); c.globalCompositeOperation = 'source-over'; }, 4);
  m3draw(ctx);
}

/* ===== 場景物件：立石、商人普卡、智慧之井 ===== */
function mdlPillar(p, pal, c = ctx) {
  const sd = (p.x * 7 + p.y * 13) % 10 / 10, h = 100 + sd * 44 + (p.r > 34 ? 24 : 0), R = p.r * 1.08, tx = (sd - 0.5) * 12, ty = (0.5 - sd) * 6, k1 = 0.8 - sd * 0.1, k2 = 0.5 + sd * 0.14;
  m3begin(sd * 6, false);
  cap(P3(0, 0, R * 0.3), P3(tx * 0.4, ty * 0.4, h * 0.55), R, R * k1, pal.stone);
  cap(P3(tx * 0.4, ty * 0.4, h * 0.55), P3(tx, ty, h), R * k1, R * k2, shade(pal.stone, 0.06), 0.1);
  cap(P3(tx, ty, h), P3(tx + 3, ty - 2, h + R * 0.3), R * k2, R * k2 * 0.55, shade(pal.stone, 0.12), 0.2);
  sph(P3(R * 0.95, -R * 0.5, 5), R * 0.4, shade(pal.stone, -0.12)); sph(P3(-R * 0.85, R * 0.7, 4), R * 0.33, shade(pal.stone, -0.2)); sph(P3(R * 0.2, R * 1.0, 3), R * 0.26, shade(pal.stone, -0.1));
  const m = P3(tx * 0.5, ty * 0.5, h * 0.6); fxp(m, (c, q) => {
    c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(q.x + R * 0.3, q.y - h * 0.3); c.lineTo(q.x + R * 0.12, q.y - h * 0.16); c.lineTo(q.x + R * 0.34, q.y - h * 0.04); c.moveTo(q.x - R * 0.2, q.y + h * 0.3); c.lineTo(q.x - R * 0.36, q.y + h * 0.4); c.stroke();
    c.strokeStyle = rgba(pal.trim, 0.7); c.lineWidth = 1.7; c.beginPath(); spiralPath(c, q.x - 3, q.y, R * 0.5, 1.2, 2.3, sd * 6, 1); c.stroke();
    c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 5; i++) { const y = q.y + h * 0.2 + i * 6; c.moveTo(q.x - R * 0.6, y); c.lineTo(q.x - R * 0.6 + 5 + (i * 7 % 4), y - 1.5); } c.stroke();
    c.fillStyle = rgba(pal.moss, 0.6); c.beginPath(); c.ellipse(q.x + R * 0.2, q.y + h * 0.42, R * 0.6, 5, -0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(q.x - R * 0.25, q.y - h * 0.44, R * 0.36, 3.5, 0.3, 0, TAU); c.fill();
  }, R + 2);
  m3draw(c);
}
/* 立石不會動，預先畫成貼圖以節省每幀的繪製成本 */
function pillarSprite(p, pal) {
  const k = G.dpr * G.Z; if (p.spr && p.sprK === k) return p.spr;
  const w = Math.ceil(p.r * 3.6 * k), h = Math.ceil(230 * k), cvs = document.createElement('canvas'); cvs.width = w; cvs.height = h;
  const c = cvs.getContext('2d'); c.setTransform(k, 0, 0, k, w / 2, h - 34 * k); mdlPillar(p, pal, c);
  p.spr = cvs; p.sprK = k; p.ox = w / 2; p.oy = h - 34 * k; return cvs;
}
function mdlObj(o, t) {
  if (o.kind === 'merchant') {
    m3begin(Math.PI * 0.25 + Math.sin(t * 0.7) * 0.15, false);
    const S = SPEC.puca, tl = S.H * 0.31, J = human(S, { t, bob: Math.sin(t * 2.4) * 0.8, lean: 0.1, stance: 2, R: [9, S.sw + 3, tl * 0.9 + Math.sin(t * 2) * 1.5], L: [6, -(S.sw + 6), tl + 8] }); J._hr = S.head;
    for (const sd of [1, -1]) { cap(PA(J.up(J.hf - 1, sd * S.head * 0.7, J.hu + S.head * 0.5)), PA(J.up(J.hf - 4, sd * S.head * 1.9, J.hu + S.head * 1.5 + Math.sin(t * 3 + sd) * 1.2)), 2.8, 0.4, '#2a2430', 0.4); horn(J.up(J.hf + 1, sd * S.head * 0.35, J.hu + S.head * 0.8), nrm(-0.2, sd * 0.3, 0.95), 7, 1.7, '#d9d2b0', -0.6); }
    cap(PA(J.up(J.hf + S.head * 0.6, 0, J.hu - 2)), PA(J.up(J.hf + S.head * 1.5, 0, J.hu - 4)), 3.4, 2.2, '#3a3242', 0.3);
    cloak(J, S.sw, '#5a3f2a', '#2a1c12', S.H * 0.3, 1 + Math.sin(t * 2), '#c9a24a');
    // 提燈、貨箱與大釜
    const h = J.hL, lp = add(h, [0, 0, -9]); lin([PA(h), PA(lp)], 1.2, '#c9a24a', 0.5); sph(PA(lp), 4.2, '#ffe9a8', 0.6); fxp(PA(lp), (c, p) => { c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, 42 + Math.sin(t * 5) * 4, '#ffd76a', 0.75); c.globalCompositeOperation = 'source-over'; }, 3);
    cap(P3(-26, 26, 3), P3(-26, 26, 15), 12, 13.5, '#2a2a30'); dsc(P3(-26, 26, 15.5), P3(11.5, 0, 0), P3(0, 11.5, 0), '#3f8a5a', c => { c.fillStyle = 'rgba(200,255,220,0.5)'; for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; c.beginPath(); c.arc(Math.cos(i * 2.1) * 0.5, Math.sin(i * 2.1) * 0.5, 0.1 + k * 0.14, 0, TAU); c.fill(); } }, 0.5);
    cap(P3(24, -26, 4), P3(24, -26, 14), 11, 11, '#6a4a2e'); dsc(P3(24, -26, 14.5), P3(11, 0, 0), P3(0, 11, 0), '#8a6238', null, 0.4); sph(P3(22, -24, 19), 3.6, '#e8b84a', 0.6); sph(P3(27, -29, 18.5), 3, '#9fe8ff', 0.6);
    m3draw(ctx);
  } else if (o.kind === 'fountain') {
    m3begin(0.3, false); const R = o.r * 1.05;
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; sph(P3(Math.cos(a) * R, Math.sin(a) * R, 7 + (i % 2) * 2), 8.5 + (i * 7 % 3), i % 3 ? '#6f7c84' : '#5d696f'); }
    dsc(P3(0, 0, 9), P3(R * 0.92, 0, 0), P3(0, R * 0.92, 0), o.used ? '#1c2a30' : '#2fc7b0', c => { if (o.used) return; c.strokeStyle = 'rgba(220,255,245,0.7)'; c.lineWidth = 0.05; for (let i = 0; i < 2; i++) { const k = (t * 0.45 + i / 2) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.arc(0, 0, 0.15 + k * 0.75, 0, TAU); c.stroke(); } c.globalAlpha = 1; }, -6);
    // 榛樹枝
    lin([P3(-R, -R * 0.4, 8), P3(-R * 0.9, -R * 0.2, 44), P3(-R * 0.3, 0, 66)], 3.4, '#5a4028', 2); lin([P3(-R * 0.9, -R * 0.2, 44), P3(-R * 1.5, R * 0.5, 60)], 2.4, '#5a4028', 2);
    for (const q of [[-R * 0.3, 0, 68], [-R * 1.5, R * 0.5, 62], [-R * 0.7, -R * 0.1, 56], [-R * 0.1, R * 0.3, 60]]) sph(P3(q[0], q[1], q[2]), 6.5, '#3f8a4a', 2.5);
    if (!o.used) { for (const q of [[-R * 0.2, R * 0.2, 55], [-R * 1.3, R * 0.4, 54]]) sph(P3(q[0], q[1], q[2]), 2.6, '#c98a3a', 4); fxp(P3(0, 0, 12), (c, p) => { c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, 64, '#3affd8', 0.3 + Math.sin(t * 3) * 0.08); for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4) % 1; c.fillStyle = rgba('#aaffee', 1 - k); c.beginPath(); c.arc(p.x + Math.sin(i * 2.4) * 16, p.y - k * 44, 2, 0, TAU); c.fill(); } c.globalCompositeOperation = 'source-over'; }, 8); }
    m3draw(ctx);
  }
}
