'use strict';
/* ===== 關卡第三批 =====
 * 會動的地形（room.mv）：平面圖的 m 欄位決定放什麼。敵我都會受影響，清場後停下來（浮石與石門照常運作）。
 *   ferry 浮石：在深淵上來回，站上去就會被載過去　crumb 碎石地：踩上去會裂、會塌，過幾秒長回來
 *   portal 傳送石門：成對，人、敵人、彈幕都能穿過　wind 風道：一陣一陣地推，近深淵的小怪會被吹下去　roll 滾石：沿著溝槽滾過整間房
 * 戰況（room.q）：戰鬥房約一半會換一種打法，不再只是把敵人清光。
 *   nest 拔除巢穴　hearth 守住聖火　tide 漲潮　dark 熄燈　cap 斬將　march 長征
 * 每層限定的岔路房：dance 妖精圓舞（一）　cattle 奪牛之路（二）　mirrors 光之迴廊（三）　hoard 龍的寢巢（四）
 * 畫面都在 pxstage.js；只有像素畫風會出現。 */

/* ================= 會動的地形 ================= */
const MVT = { dwell: 1.5, crack: 0.75, gone: 4.4, rise: 0.5, windPer: 5.4, windOn: 3.5, rollPer: 5.2, rollWarn: 1.3, rollV: 640, rollR: 36, gateR: 27 };
/* m：會動的東西
   ['ferry', 第幾個深淵, 'v'｜'h' 走的方向, 橫向位置 0～1, 寬格, 高格, 相位]　['crumb', 中心x, 中心y, 寬格, 高格]（一塊＝2×2 格）
   ['portal', x0, y0, x1, y1]　['wind', 中心x, 中心y, 寬格, 高格, dx, dy]　['roll', 'h'｜'v', 位置 0～1, 相位] */
PLANS.push(
  { id: 'ferry1', name: '渡石', w: 12, h: 14, p: [[.3, .2, 30], [.72, .24, 30], [.34, .8, 30]], a: [[.5, .3, 4, 2, 0]], o: [[.2, .84]], v: [[.42, .5, 20, 7]], m: [['ferry', 0, 'v', .28, 4, 3, 0], ['ferry', 0, 'v', .72, 4, 3, .5]] },
  { id: 'ferry2', name: '長渡', w: 9, h: 16, p: [[.72, .2, 28], [.3, .5, 28]], a: [[.5, .5, 3, 2, 0]], o: [[.72, .8]], v: [[.36, .33, 13, 6], [.64, .66, 13, 6]], m: [['ferry', 0, 'v', .4, 4, 3, 0], ['ferry', 1, 'v', .5, 4, 3, .5]] },
  { id: 'ferry3', name: '湖心島', w: 14, h: 13, p: [[.5, .5, 30]], a: [[.12, .5, 2, 4, 0]], o: [[.86, .3]], v: [[.5, .27, 16, 4], [.5, .73, 16, 4], [.25, .5, 4, 8], [.75, .5, 4, 8]], m: [['ferry', 0, 'v', .5, 4, 2, 0], ['ferry', 1, 'v', .5, 4, 2, .5]], isle: [.5, .5, 9, 7] },
  { id: 'rot1', name: '朽石廳', w: 12, h: 12, p: [[.14, .16, 30], [.86, .16, 30], [.14, .84, 30]], a: [], o: [], m: [['crumb', .5, .5, 12, 10]] },
  { id: 'rot2', name: '朽橋', w: 11, h: 14, p: [[.3, .24, 30], [.7, .76, 26], [.24, .78, 30]], a: [[.5, .26, 4, 2, 0]], o: [], v: [[.135, .5, 6, 6], [.635, .5, 8, 6]], m: [['crumb', .365, .5, 4, 6]] },
  { id: 'rot3', name: '井邊碎地', w: 12, h: 12, p: [[.16, .5, 28], [.84, .5, 28]], a: [[.5, .12, 4, 2, 0]], o: [], v: [[.5, .5, 4, 4]], m: [['crumb', .5, .29, 8, 2], ['crumb', .5, .71, 8, 2], ['crumb', .33, .5, 2, 4], ['crumb', .67, .5, 2, 4]] },
  { id: 'gate1', name: '石門庭', w: 14, h: 12, p: [[.36, .36, 30], [.64, .36, 30], [.36, .66, 30], [.62, .68, 30]], a: [[.5, .5, 4, 3, 0]], o: [[.5, .16]], m: [['portal', .1, .55, .9, .36], ['portal', .5, .84, .3, .2]] },
  { id: 'gate2', name: '兩岸', w: 13, h: 13, p: [[.24, .24, 28], [.74, .78, 26]], a: [[.3, .78, 3, 2, 0]], o: [[.72, .24]], v: [[.42, .5, 22, 4]], m: [['portal', .2, .34, .2, .68], ['portal', .62, .3, .46, .8]] },
  { id: 'gale1', name: '風廊', w: 13, h: 13, p: [[.3, .5, 32], [.5, .5, 32], [.7, .5, 32]], a: [], o: [[.5, .16], [.24, .88]], m: [['wind', .5, .32, 26, 4, 1, 0], ['wind', .5, .67, 26, 4, -1, 0]] },
  { id: 'gale2', name: '崖上風', w: 12, h: 13, p: [[.2, .3, 28], [.2, .72, 28]], a: [], o: [[.36, .2]], v: [[.8, .32, 6, 7], [.12, .5, 5, 4]], m: [['wind', .42, .33, 12, 7, 1, 0], ['wind', .46, .62, 11, 3, -1, 0]] },
  { id: 'roll1', name: '滾石坡', w: 11, h: 15, p: [[.22, .2, 28], [.76, .22, 28], [.28, .5, 30], [.7, .5, 30], [.24, .8, 28]], a: [[.5, .5, 3, 2, 0]], o: [], m: [['roll', 'h', .36, 0], ['roll', 'h', .65, .5]] },
  { id: 'roll2', name: '十字溝', w: 13, h: 13, p: [[.2, .2, 30], [.78, .22, 30], [.2, .78, 30]], a: [[.7, .3, 3, 2, 0]], o: [], m: [['roll', 'h', .5, 0], ['roll', 'v', .42, .5]] }
);
/* 長征：一條很長的路，兩道關把它分成三段（座標同樣是比例；y 越小越裡面） */
const MARCHES = [
  { id: 'march1', name: '長征', w: 9, h: 27, p: [[.26, .92, 28], [.74, .8, 28], [.28, .74, 28], [.3, .56, 28], [.7, .56, 28], [.3, .42, 28], [.7, .42, 28], [.24, .24, 30], [.76, .24, 30], [.5, .13, 34]], a: [[.5, .6, 6, 2, 0], [.26, .49, 3, 2, .3], [.74, .49, 3, 2, .8], [.5, .39, 6, 2, .5], [.5, .19, 4, 2, 0]], o: [[.5, .49]] },
  { id: 'march2', name: '長征', w: 9, h: 27, p: [[.5, .88, 34], [.22, .78, 26], [.5, .6, 30], [.26, .5, 30], [.74, .5, 30], [.5, .4, 30], [.3, .28, 26], [.7, .28, 26], [.3, .17, 26], [.7, .17, 26]], a: [[.24, .6, 3, 2, 0], [.76, .6, 3, 2, .5], [.5, .5, 3, 3, .25], [.24, .4, 3, 2, .5], [.76, .4, 3, 2, 0], [.5, .22, 4, 2, .5]], o: [[.5, .29]] }
];
function mvPlace(room, list, fx, pv) {
  const W = room.W, H = room.H, T = 45, X = x => (fx ? 1 - x : x) * W, near = (o, x, y, r) => Math.hypot(o.x - x, o.y - y) < r, clear = (x, y, r) => { room.pillars = room.pillars.filter(p => !near(p, x, y, r + p.r)); room.haz = room.haz.filter(h => !(h.w ? rectDist(h, x, y) < r : near(h, x, y, r + 30))); };
  for (const m of list) {
    if (m[0] === 'ferry') {
      const p = pv[m[1]]; if (!p) continue; const v = m[2] === 'v', w = m[4] * T, h = m[5] * T, off = v && fx ? 1 - m[3] : m[3]; const c = v ? clamp(Math.round((p.x + off * p.w - w / 2) / T) * T, p.x, p.x + p.w - w) : clamp(Math.round((p.y + off * p.h - h / 2) / T) * T, p.y, p.y + p.h - h);
      const q = { k: 'ferry', v, w, h, a: v ? p.y : p.x, b: v ? p.y + p.h - h : p.x + p.w - w, x: v ? c : p.x, y: v ? p.y : c, dx: 0, dy: 0, ph: m[6] || 0, T: 0 }; q.T = Math.max(1.3, (q.b - q.a) / 105); room.mv.push(q);
    } else if (m[0] === 'crumb') {
      const nx = m[3] / 2, ny = m[4] / 2, x0 = Math.round((X(m[1]) - nx * T) / T) * T, y0 = Math.round((m[2] * H - ny * T) / T) * T;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = x0 + i * 90, y = y0 + j * 90; if (x < 0 || y < 0 || x + 90 > W || y + 90 > H || Math.hypot(x + 45 - W + 120, y + 45 - H + 120) < 170 || room.pits.some(p => x < p.x + p.w && x + 90 > p.x && y < p.y + p.h && y + 90 > p.y)) continue; room.mv.push({ k: 'crumb', x, y, w: 90, h: 90, st: 0, t: 0, s: Math.random() }); clear(x + 45, y + 45, 62); }
    } else if (m[0] === 'portal') {
      const A = { k: 'portal', x: X(m[1]), y: m[2] * H, i: room.mv.filter(q => q.k === 'portal').length }, B = { k: 'portal', x: X(m[3]), y: m[4] * H, i: A.i }; if ([A, B].some(q => room.pits.some(p => rectDist(p, q.x, q.y) < 46) || Math.hypot(q.x - W + 120, q.y - H + 120) < 150)) continue; A.to = B; B.to = A; for (const q of [A, B]) clear(q.x, q.y, 70); room.mv.push(A, B);
    } else if (m[0] === 'wind') { const w = m[3] * T, h = m[4] * T; room.mv.push({ k: 'wind', x: clamp(X(m[1]) - w / 2, 0, W - w), y: clamp(m[2] * H - h / 2, 0, H - h), w, h, dx: fx ? -m[5] : m[5], dy: m[6], ph: room.mv.length * 2.1, g: 0 }); }
    else if (m[0] === 'roll') { const v = m[1] === 'v', c = v ? X(m[2]) : m[2] * H, r = MVT.rollR; if (v ? Math.abs(c - W + 120) < 90 : Math.abs(c - H + 120) < 90) continue; const hit = (x, y, q) => Math.abs((v ? x : y) - c) < r + q; room.pillars = room.pillars.filter(p => !hit(p.x, p.y, p.r + 8)); room.haz = room.haz.filter(h => h.w ? !(v ? h.x < c + r && h.x + h.w > c - r : h.y < c + r && h.y + h.h > c - r) : !hit(h.x, h.y, 24)); room.mv.push({ k: 'roll', v, c, ph: (m[3] || 0) * MVT.rollPer, dir: 1, pos: -1, n: 0, spin: 0 }); }
  }
}
function mvBlocks(room, x, y, r) { return room.mv.some(h => h.k === 'crumb' ? rectDist(h, x, y) < r : h.k === 'portal' ? Math.hypot(h.x - x, h.y - y) < 60 : h.k === 'roll' ? Math.abs((h.v ? x : y) - h.c) < MVT.rollR + r : false); }
function ferryAt(x, y, m = 0) { const L = G.room && G.room.mv; if (!L || !L.length) return null; for (const h of L) if (h.k === 'ferry' && x > h.x - m && x < h.x + h.w + m && y > h.y - m && y < h.y + h.h + m) return h; return null; }
function crumbAt(x, y) { const L = G.room && G.room.mv; if (!L || !L.length) return null; for (const h of L) if (h.k === 'crumb' && x > h.x && x < h.x + 90 && y > h.y && y < h.y + 90) return h; return null; }
/* pitResolve 呼叫：主角站在浮石上就不會被推回岸邊；走到浮石邊緣會停住 */
function ferryHold(P) {
  const f = ferryAt(P.x, P.y, 10); if (f) { P.fy = f; return true; } const g = P.fy; if (!g) return false; if (!pitAt(P.x, P.y)) { P.fy = null; return false; }
  P.x = clamp(P.x, g.x + 2, g.x + g.w - 2); P.y = clamp(P.y, g.y + 2, g.y + g.h - 2); return true;
}
function updateMv(room, dt) {
  const P = G.P; if (!room.mv.length) return; if (P.dashT > 0) P.fy = null; const live = !room.cleared; room.mvOn = lerp(room.mvOn === undefined ? 1 : room.mvOn, live ? 1 : 0, Math.min(1, dt * 4)); room.mvT = (room.mvT || 0) + dt; const t = room.mvT;
  const foes = G.enemies.filter(e => !e.dead && !e.passive && e.state === 'active' && !e.jump && !((e.z || 0) > 20));
  for (const h of room.mv) {
    if (h.k === 'ferry') {
      const D = MVT.dwell, C = 2 * (h.T + D), u = (t + h.ph * C) % C, es = q => q * q * (3 - 2 * q), k = u < D ? 0 : u < D + h.T ? es((u - D) / h.T) : u < 2 * D + h.T ? 1 : 1 - es((u - 2 * D - h.T) / h.T), v = lerp(h.a, h.b, k), ox = h.x, oy = h.y; if (h.v) h.y = v; else h.x = v; h.dx = h.x - ox; h.dy = h.y - oy; const mvg = h.dx || h.dy;
      if (!P.dead && P.dashT <= 0 && !(P.fallT > 0) && (h.dx || h.dy) && ox - 10 < P.x && P.x < ox + h.w + 10 && oy - 10 < P.y && P.y < oy + h.h + 10 && pitAt(P.x, P.y)) { P.x += h.dx; P.y += h.dy; P.fy = h; }
      if (!!mvg !== h.on) { h.on = !!mvg; if (Math.hypot(h.x + h.w / 2 - P.x, h.y + h.h / 2 - P.y) < 300 && t > 0.5) Sfx.at(mvg ? 'boulder_lift' : 'stomp', { x: h.x + h.w / 2, y: h.y + h.h / 2 }, 0.35); }
    } else if (h.k === 'crumb') {
      h.t += dt; const on = o => o.x > h.x + 4 && o.x < h.x + 86 && o.y > h.y + 4 && o.y < h.y + 86;
      if (h.st === 0) { if (live && (!P.dead && P.dashT <= 0 && !(P.fallT > 0) && on(P) || foes.some(e => !e.def.fly && !e.boss && on(e)))) { h.st = 1; h.t = 0; Sfx.at('creak', { x: h.x + 45, y: h.y + 45 }, 0.8); } }
      else if (h.st === 1 && h.t > MVT.crack) {
        h.st = 2; h.t = 0; h.hole = { x: h.x, y: h.y, w: 90, h: 90, crumb: true }; room.pits.push(h.hole); NAV.room = null; Sfx.at('rockbreak', { x: h.x + 45, y: h.y + 45 }, 0.8); BFX.debris(h.x + 45, h.y + 45, 7, { rock: ['#8a8478', '#5a544a', '#b8b0a0'] }, 0.6);
        for (const e of foes) if (!e.def.fly && !e.boss && on(e) && !e.mini && !e.elite) enemyFall(e); if (on(P) && P.dashT <= 0 && !(P.fallT > 0) && !P.dead) P.hangT = 0.3;   // 塌下去的瞬間還來得及衝出來
      } else if (h.st === 2 && h.t > MVT.gone || h.st === 2 && !live && h.t > 0.6) { h.st = 3; h.t = 0; }
      else if (h.st === 3 && h.t > MVT.rise) { h.st = 0; h.t = 0; room.pits.splice(room.pits.indexOf(h.hole), 1); h.hole = null; NAV.room = null; }
    } else if (h.k === 'portal') {
      const go = (o, a, d, cd) => { o.ptT = G.t + cd; const q = h.to; for (const z of [h, q]) { ringFx(z.x, z.y, 46, PORTAL_COL[h.i % 2], 0.3); burst(z.x, z.y, 7, PORTAL_COL[h.i % 2], { s1: 130, z: 20, g: -40 }); } o.x = q.x + Math.cos(a) * d; o.y = q.y + Math.sin(a) * d; };
      if (!P.dead && !(P.ptT > G.t) && !(P.fallT > 0) && Math.hypot(P.x - h.x, P.y - h.y) < MVT.gateR) { go(P, P.dashT > 0 ? Math.atan2(P.dashDy, P.dashDx) : P.moveAng, 38, 0.8); P.trail = []; P._cape = null; P.inv = Math.max(P.inv, 0.25); collideRoom(P, false); Sfx.play('whoosh'); Sfx.at('poof', P, 0.8); }
      for (const e of foes) if (!e.boss && !e.mini && !(e.ptT > G.t) && e.def.speed && Math.hypot(e.x - h.x, e.y - h.y) < MVT.gateR) { go(e, e.mode === 'dir' ? Math.atan2(e.dy, e.dx) : e.facing, 40, 2.6); Sfx.at('poof', e, 0.5); }
      for (const p of G.projs) if (!(p.ptT > G.t) && Math.hypot(p.x - h.x, p.y - h.y) < 24) { p.ptT = G.t + 0.4; const a = Math.atan2(p.vy, p.vx); p.x = h.to.x + Math.cos(a) * 26; p.y = h.to.y + Math.sin(a) * 26; ringFx(h.to.x, h.to.y, 30, PORTAL_COL[h.i % 2], 0.2); }
    } else if (h.k === 'wind') {
      const c = (t + h.ph) % MVT.windPer, want = live && c < MVT.windOn ? Math.min(1, c * 2.5, (MVT.windOn - c) * 2.5) : 0; if (want > 0 && !(h.g > 0) && Math.hypot(clamp(P.x, h.x, h.x + h.w) - P.x, clamp(P.y, h.y, h.y + h.h) - P.y) < 260) Sfx.at('gust', P, 0.8); h.g = want; if (!h.g) continue; const inn = o => o.x > h.x && o.x < h.x + h.w && o.y > h.y && o.y < h.y + h.h;
      if (inn(P) && P.dashT <= 0 && !P.dead && !(P.fallT > 0)) { P.x += h.dx * 165 * h.g * dt; P.y += h.dy * 165 * h.g * dt; }
      for (const e of foes) if (!e.boss && !e.mini && e.def.speed && inn(e)) { const k = (e.def.heavy || e.elite ? 60 : 150) * h.g; e.x += h.dx * k * dt; e.y += h.dy * k * dt; if (!e.def.fly && !e.elite && !e.def.heavy && h.g > 0.8 && pitAt(e.x + h.dx * 26, e.y + h.dy * 26)) { e.kx = h.dx * 300; e.ky = h.dy * 300; } }
      for (const p of G.projs) if (inn(p)) { p.vx += h.dx * 460 * h.g * dt; p.vy += h.dy * 460 * h.g * dt; }
    } else if (h.k === 'roll') {
      const L = h.v ? room.H : room.W, c = (t + h.ph) % MVT.rollPer, n = Math.floor((t + h.ph) / MVT.rollPer); if (n !== h.n) { h.n = n; h.run = false; } h.dir = n % 2 ? -1 : 1; if (!live && !h.run) { h.pos = -1; h.warn = 0; continue; }
      if (c < MVT.rollWarn) { h.pos = -1; h.warn = c / MVT.rollWarn; if (!h.run && c < 0.2) { h.run = true; if (Math.abs((h.v ? P.x : P.y) - h.c) < 260) Sfx.at('rumble', P, 0.6); } continue; }
      h.warn = 0; const s = (c - MVT.rollWarn) * MVT.rollV; if (s > L + 90) { h.pos = -1; continue; } h.pos = s; h.spin += MVT.rollV * dt / MVT.rollR; const q = h.dir > 0 ? s - 45 : L + 45 - s; h.x = h.v ? h.c : q; h.y = h.v ? q : h.c; Sfx.hold('roll' + h.c, 'roll_loop', h, 0.55);
      if (Math.random() < 0.5) BFX.puff(h.x, h.y, 6, rand(-60, 60), rand(-60, 60), 30, rand(4, 8), '#c8b89a', 0.4);
      const R = MVT.rollR, a = h.v ? (h.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : h.dir > 0 ? 0 : Math.PI;
      if (!P.dead && P.dashT <= 0 && !(P.fallT > 0) && Math.hypot(P.x - h.x, P.y - h.y) < R + P.r - 4) { G.hurtSrc = 'roll'; if (hurtPlayer(12 * G.run.dmgScale, h, true)) { const sd = (h.v ? P.x : P.y) >= h.c ? 1 : -1; if (h.v) P.px += sd * 520; else P.py += sd * 520; shake(7); } }
      for (const e of foes) if (!e.boss && !(e.rlT > G.t) && !(e.def.fly && !e.def.heavy) && Math.hypot(e.x - h.x, e.y - h.y) < R + e.r) { e.rlT = G.t + 0.8; damageEnemy(e, 62 * G.run.hpScale * (e.elite || e.mini ? 0.35 : 1), { ang: a, kb: 520, slam: true, color: '#d8c8a8', stagger: true, hit: true }); }
      for (const p of room.pots) if (!p.dead && Math.hypot(p.x - h.x, p.y - h.y) < R + 12) breakPot(p, a, 'e');
    }
  }
}
const PORTAL_COL = ['#8fb8ff', '#ffc87a'];
Object.assign(HAZ_TIP, { ferry: '浮石會在深淵兩岸來回，站上去就好', crumb: '裂開的石板踩久了會塌——把敵人引上去', portal: '同色的石門彼此相通，彈幕也穿得過去', wind: '風會推人，也會把崖邊的敵人吹下去', roll: '溝槽亮起來就別站在上面，滾石要來了' });

/* ================= 戰況 ================= */
const QUESTS = {
  nest: { name: '拔除巢穴', sub: '打碎三座召魂石窩，敵人才會停', color: '#9be86b', icon: '巢' },
  hearth: { name: '守住聖火', sub: '別讓撲火者碰到布麗姬的火', color: '#ffb35a', icon: '火' },
  tide: { name: ['亡霧漫上來', '燼火漫上來', '潮水漫上來', '血湖漫上來'], sub: '待在乾淨的那一圈裡，它會移動', color: '#8fd8ff', icon: '潮' },
  dark: { name: '燈全滅了', sub: '打亮四座火盆，把黑暗趕回去', color: '#ffd76a', icon: '燈' },
  cap: { name: '斬將', sub: '先打倒掛旗的那一個，其他的就會散', color: '#ff7a5a', icon: '將' },
  march: { name: '長征', sub: '三段路、兩道關，一段一段打過去', color: '#d8c8ff', icon: '征' }
};
const qName = (k, b) => { const n = QUESTS[k].name; return Array.isArray(n) ? n[b] : n; };
Object.assign(ENEMIES, {
  nest: { name: '召魂石窩', ai: 'nest', form: 'nest', color: '#9be86b', hp: 175, speed: 0, r: 27, dmg: 0, cost: 99, gold: 12, heavy: true },
  snuffer: { name: '撲火者', ai: 'snuffer', form: 'snuffer', color: '#8fd8ff', hp: 24, speed: 92, r: 14, dmg: 0, cost: 99, gold: 1 }
});
function questPick(type, elite) {                            // 這間戰鬥房要不要換一種打法：六種輪完才會重複
  const run = G.run; if (type !== 'combat' || !PX.on) return null; if (run.fq) return run.fq; if (elite || window.BT || run.roomNo < 2 || run.axe) return null;
  if (Math.random() > (run.biome ? 0.55 : 0.45) && (run.qMiss || 0) < 2) { run.qMiss = (run.qMiss || 0) + 1; return null; } run.qMiss = 0;
  if (!run.qb || !run.qb.length) { run.qb = shuffle(Object.keys(QUESTS)); if (run.qb[run.qb.length - 1] === run.lastQ) run.qb.reverse(); } return run.lastQ = run.qb.pop();
}
const questPlanOk = { nest: p => !p.v && !p.m, hearth: p => !p.v && !p.m, tide: p => !p.v && !p.m, dark: p => !p.m, cap: p => !(p.m && p.m.some(q => q[0] === 'crumb')) };
/* 找 n 個彼此離得遠、又不在障礙物上的位置 */
function farSpots(room, n, r, mar = 110, from = 330) {
  const W = room.W, H = room.H, out = []; for (let i = 0; i < n; i++) { let best = null, bs = -1; for (let g = 0; g < 160; g++) { const x = rand(mar, W - mar), y = rand(mar, H - mar); if (Math.hypot(x - W + 120, y - H + 120) < from || room.pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + r + 20) || room.pits.some(p => rectDist(p, x, y) < r + 22) || room.lava.some(l => Math.hypot(l.x - x, l.y - y) < l.r + r + 14) || room.doors.some(d => Math.hypot(d.ix - x, d.iy - y) < 110) || mvBlocks(room, x, y, r)) continue; let d = Math.min(Math.hypot(x - W + 120, y - H + 120), 520); for (const o of out) d = Math.min(d, Math.hypot(o.x - x, o.y - y)); if (d > bs) { bs = d; best = { x, y }; } } out.push(best || { x: W * (0.25 + 0.25 * i), y: H * 0.3 }); } return out;
}
function clearAround(room, x, y, r) { room.pillars = room.pillars.filter(p => Math.hypot(p.x - x, p.y - y) > r + p.r); room.haz = room.haz.filter(h => h.w ? rectDist(h, x, y) > r * 0.7 : Math.hypot(h.x - x, h.y - y) > r + (h.rx || 30) * 0.8); room.lava = room.lava.filter(l => Math.hypot(l.x - x, l.y - y) > r + l.r); room.pots = room.pots.filter(p => Math.hypot(p.x - x, p.y - y) > r); }
/* buildRoom 呼叫：房間擺好之後、畫底圖之前 */
function questBuild(room, k) {
  const W = room.W, H = room.H, b = G.run.biome, q = room.q = { k, st: 'run', t: 0, sp: 0, n: 0 }; room.doors = [[W * .3, 46], [46, H * .3], [W * .72, 46]].map(([ix, iy]) => ({ ix, iy }));   // 門還沒擺，先留位置
  if (k === 'nest') { q.spots = farSpots(room, 3, 34); for (const s of q.spots) clearAround(room, s.x, s.y, 66); room.waves = room.waves.slice(0, 1); q.wave = room.waves[0]; room.waves = []; }
  else if (k === 'hearth') { q.fire = { x: W / 2, y: H / 2, r: 30, hp: 100 }; clearAround(room, W / 2, H / 2, 120); room.pillars.push({ x: W / 2, y: H / 2, r: 26, hide: true }); q.wave = room.waves[0].slice(0, 3 + (b > 1 ? 1 : 0)); room.waves = []; q.dur = 26 + b; }
  else if (k === 'tide') { room.lava = []; room.waves = room.waves.slice(0, 2); q.sh = { x: W / 2, y: H / 2, rx: W * 0.8, ry: H * 0.8 }; q.to = null; q.next = 2.2; q.col = [['#a8d8c8', '#1c3a34', '#2c5048'], ['#ff8a3a', '#3a1408', '#7a2a0c'], ['#8fd8f0', '#123a56', '#1f5a7c'], ['#ff6a6a', '#3a0a12', '#6e1420']][b]; }
  else if (k === 'dark') { q.fires = farSpots(room, 4, 24, 100, 240); for (const s of q.fires) { clearAround(room, s.x, s.y, 52); room.pillars.push({ x: s.x, y: s.y, r: 15, hide: true }); s.k = 0; } q.d = 1; }
  else if (k === 'cap') { q.wave = room.waves[0]; room.waves = []; }
  else if (k === 'march') { room.gates = [{ y: Math.round(H * .68), o: 0 }, { y: Math.round(H * .35), o: 0 }]; q.sec = 0; q.ws = room.waves.slice(); while (q.ws.length < 3) q.ws.push(trialPick(5 + 2 * b)); q.ws = q.ws.slice(0, 3).map(w => w.slice(0, 4)); q.ws[2] = q.ws[2].slice(0, 2).concat([{ kind: pick(CAPS[b]), elite: true }]); room.waves = []; room.sec = [H * .68 + 40, H]; room.pots = room.pots.filter(p => room.gates.every(g => Math.abs(g.y - p.y) > 40)); room.pillars = room.pillars.filter(p => room.gates.every(g => Math.abs(g.y - p.y) > 24 + p.r)); }
}
const CAPS = [['fomor', 'elf', 'bogman'], ['raider', 'fomor', 'banshee'], ['raider', 'darkman', 'selkie'], ['slayer', 'shaman', 'slayer']];
function questFoes() { return G.enemies.filter(e => !e.dead && !e.passive); }
function questFlee(col) { for (const e of questFoes()) { e.dead = true; e.fled = true; burst(e.x, e.y, 12, col, { s1: 200 }); } G.projs = G.projs.filter(p => p.from !== 'e'); G.teles = G.teles.filter(t => t.from === 'p'); G.zones = G.zones.filter(z => z.from === 'p'); }
function questEnd(room, ok, say) {
  const q = room.q, Q = QUESTS[q.k], run = G.run; if (q.st !== 'run') return; q.st = ok ? 'done' : 'fail'; if (!ok) { banner(say[0], say[1], '#9aa0a8', 2); Sfx.play('door'); return; }
  const g = Math.round(42 * (1 + 0.35 * run.biome) * goldMul()), d = 4 + 2 * run.biome; run.gold += g; run.dark += d; if (say) banner(say[0], say[1], Q.color, 2); flashScreen(Q.color, 0.22, 0.4); after(0.5, () => notice(`${qName(q.k, run.biome)}：+${g} 環幣　+${d} 歐甘石`, Q.color)); fateSet('q_' + q.k);
}
/* updateRoom 呼叫：回傳 true＝這間房還不能算清空 */
function questTick(room, dt) {
  const q = room.q, P = G.P, b = G.run.biome, k = q.k; if (q.over) return false; q.t += dt; const foes = questFoes();
  if (!q.on) { if (q.t < 0.9) return true; q.on = true; banner(qName(k, b), QUESTS[k].sub, QUESTS[k].color, 2.6); Sfx.play('roar'); if (k === 'nest') { for (const s of q.spots) { const e = spawnEnemy('nest', s.x, s.y, {}); e.form = 'nest' + b; e.hp = e.maxHp = Math.round(e.maxHp * [0.85, 0.7, 0.58, 0.55][b]); } spawnWave(q.wave); } else if (k === 'hearth') { spawnWave(q.wave); q.sp = 3; q.sn = 2.5; } else if (k === 'cap') { const s = randSpot(420), e = q.cap = spawnEnemy(pick(CAPS[b]), s.x, s.y, { elite: true }); e.cap = true; e.hp = e.maxHp = Math.round(e.maxHp * [1.4, 1.1, 0.9, 0.85][b]); e.dmgMul *= 0.85; spawnWave(q.wave); q.sp = 5; q.horn = 4; } else if (k === 'march') { spawnWave(q.ws[0]); q.live = true; } return true; }
  if (k === 'nest') { const n = foes.filter(e => e.kind === 'nest').length; if (n < q.n && n) { floatText(P.x, P.y - 60, '還剩 ' + n + ' 座', QUESTS.nest.color, true); } q.n = n; if (n || foes.some(e => e.state === 'spawn' && e.kind === 'nest')) return true; questFlee('#9be86b'); questEnd(room, true, ['巢穴空了', '裡面的東西一起化成了灰']); q.over = true; return false; }
  if (k === 'hearth') {
    const F = q.fire; if (q.st === 'run') {
      const left = q.dur - q.t; q.sp -= dt; q.sn -= dt; if (left > 5 && q.sp <= 0) { q.sp = 4.4; if (foes.filter(e => e.kind !== 'snuffer').length < 3 + (b > 1 ? 1 : 0)) spawnWave(trialPick(1.8 + 0.8 * b)); }
      if (left > 3 && q.sn <= 0) { q.sn = [3.2, 2.8, 2.5, 2.4][b]; const n = Math.random() < 0.35 + 0.1 * b ? 2 : 1, a0 = rand(TAU); for (let i = 0; i < n; i++) { const a = a0 + i * rand(1.4, 2.6), x = clamp(F.x + Math.cos(a) * room.W * 0.6, 40, room.W - 40), y = clamp(F.y + Math.sin(a) * room.H * 0.6, 40, room.H - 40), e = spawnEnemy('snuffer', x, y, { fast: true }); pushFree(e); } }
      if (F.hp <= 0) { F.hp = 0; questEnd(room, false, ['火熄了', '把剩下的敵人清乾淨吧']); Sfx.at('fire_end', F, 1); burst(F.x, F.y, 30, '#8a9098', { glow: false }); for (const e of foes) if (e.kind === 'snuffer') { e.dead = e.fled = true; } }
      else if (left <= 0) { boomFx(F.x, F.y, 520, '#ffb35a'); ringFx(F.x, F.y, 620, '#ffd08a', 0.7, true); shake(10); Sfx.at('fireburst', F, 1.2); questFlee('#ffb35a'); questEnd(room, true, ['聖火還亮著', '布麗姬替你把剩下的燒乾淨了']); healPlayer(P.maxHp * 0.1); q.over = true; return false; }
      return true;
    }
    if (foes.length) return true; q.over = true; return false;
  }
  if (k === 'cap') {
    const c = q.cap; if (!c.dead) { q.sp -= dt; q.horn -= dt; if (q.sp <= 0) { q.sp = 4.4; if (foes.length < 5 + b) spawnWave(trialPick(2 + 1.3 * b)); } if (q.horn <= 0 && c.state === 'active') { q.horn = 6; ringFx(c.x, c.y, 420, '#ff9a6a', 0.6); Sfx.at('horn', c, 1); say(c, pick(['站穩！', '跟著旗子！', '別讓他過來！'])); for (const e of foes) if (e !== c && e.state === 'active' && dist(e, c) < 420 && e.def.speed) { e.maxArmor = Math.max(e.maxArmor, Math.round(e.maxHp * 0.35)); e.armor = Math.max(e.armor, Math.round(e.maxHp * 0.35)); burst(e.x, e.y, 6, '#ffb08a', { g: -120 }); } } return true; }
    questFlee('#ff9a6a'); questEnd(room, true, ['旗子倒了', '剩下的一哄而散']); q.over = true; return false;
  }
  if (k === 'march') {
    if (q.live) { if (foes.length) return true; q.live = false; if (q.sec === 2) { room.pickAt = { x: room.W / 2, y: room.H * .22 }; questEnd(room, true, ['走到底了', '回頭看，一路都是你的腳印']); q.over = true; return false; } const g = room.gates[q.sec]; g.o = 0.01; q.sec++; room.sec = q.sec === 1 ? [room.H * .35 + 40, room.H * .68 - 40] : [60, room.H * .35 - 40]; NAV.room = null; Sfx.play('door'); shake(8); notice('關開了，往上走', '#d8c8ff'); healPlayer(P.maxHp * 0.08); return true; }
    if (P.y < room.gates[q.sec - 1].y - 70) { spawnWave(q.ws[q.sec]); q.live = true; } return true;
  }
  return false;                                              // 漲潮與熄燈：照原本的波數打完就好
}
function pushFree(e) { for (let i = 0; i < 4; i++) collideRoom(e, false); }
/* 每幀：潮水、黑暗、關門 */
function updateQuest(room, dt) {
  const q = room.q, P = G.P; for (const g of room.gates || []) if (g.o > 0 && g.o < 1) g.o = Math.min(1, g.o + dt * 1.6);
  if (room.gates) for (const p of G.projs) for (const g of room.gates) if (!g.o && Math.abs(p.y - g.y) < 13) p.life = 0;
  if (!q) return;
  if (q.sh) {
    const S = q.sh, T = q.to; if (room.cleared) { S.rx += dt * 420; S.ry += dt * 420; return; } q.next -= dt;
    if (q.next <= 0 && !q.pre) { const r = Math.max(235, 280 - 12 * (q.n++)), was = q.to || { x: P.x, y: P.y }; let best = null, bs = -1e9; for (let i = 0; i < 40; i++) { const x = rand(200, room.W - 200), y = rand(200, room.H - 200), d = Math.hypot(x - was.x, y - was.y), s = -Math.abs(d - (T ? 330 : 0)) - 40 * room.pillars.filter(p => Math.hypot(p.x - x, p.y - y) < 170).length; if (s > bs) { bs = s; best = { x, y, rx: r, ry: r * 0.9 }; } } q.pre = best; q.preT = T ? 1.6 : 0.6; }
    if (q.pre && (q.preT -= dt) <= 0) { q.to = q.pre; q.from = Object.assign({}, S); q.mt = 0; q.md = T ? 4 : 3; q.pre = null; q.next = q.md + 5.2; }
    if (q.from) { q.mt += dt; Sfx.hold('tide', 'tide_loop', P, 0.45); const u = clamp(q.mt / q.md, 0, 1), e = u * u * (3 - 2 * u); for (const z of ['x', 'y', 'rx', 'ry']) S[z] = lerp(q.from[z], q.to[z], e); if (u >= 1) q.from = null; }
    const wet = !tideDry(P, S) && !P.dead && P.dashT <= 0; q.wet = wet ? (q.wet || 0) + dt : Math.max(0, (q.wet || 0) - dt * 2); if (wet && q.wet > 0.7 && !(q.hurtT > G.t)) { q.hurtT = G.t + 0.7; G.hurtSrc = 'tide'; hurtPlayer(2.2 * G.run.dmgScale, null, true); }
  }
  if (q.fires) {
    q.d = lerp(q.d, room.cleared || q.st !== 'run' ? 0 : 1, Math.min(1, dt * (q.st === 'run' && !room.cleared ? 3 : 1.4))); for (const f of q.fires) { f.k = lerp(f.k, f.lit ? 1 : 0, Math.min(1, dt * 4)); if (!f.lit && !room.cleared) { const d = Math.hypot(P.x - f.x, P.y - f.y); if (P.dashT > 0 && d < 46) fireLight(room, f); else for (const p of G.projs) if (p.from === 'p' && Math.hypot(p.x - f.x, p.y - f.y) < p.r + 24) { fireLight(room, f); break; } } }
  }
}
function tideDry(o, S) { const dx = (o.x - S.x) / S.rx, dy = (o.y - S.y) / S.ry; return dx * dx + dy * dy < 1; }
function fireLight(room, f) {
  if (f.lit) return; f.lit = true; const q = room.q, n = q.fires.filter(z => z.lit).length; Sfx.at('fire_start', f, 1.1); Sfx.at('fireburst', f, 0.7); ringFx(f.x, f.y, 210, '#ffd08a', 0.5, true); burst(f.x, f.y, 22, '#ffb35a', { z: 30, g: -80, s1: 200 }); shake(4);
  for (const e of G.enemies) if (!e.dead && !e.passive && e.state === 'active' && Math.hypot(e.x - f.x, e.y - f.y) < 210) { damageEnemy(e, 24 * G.run.hpScale * (e.elite ? 0.5 : 1), { ang: Math.atan2(e.y - f.y, e.x - f.x), kb: 300, color: '#ffb35a', stagger: true }); if (!e.dead) stagger(e, 1.0, true); }
  if (n === 4) questEnd(room, true, ['燈都亮了', '躲在黑暗裡的，現在看得一清二楚']); else floatText(f.x, f.y - 50, n + ' / 4', '#ffd76a', true);
}
function stageHit(ang, range, arc) { const q = G.room.q, P = G.P; if (q && q.fires) for (const f of q.fires) if (!f.lit) { const d = Math.hypot(f.x - P.x, f.y - P.y); if (d < 50 || d < range + 18 && (!arc || Math.abs(angDiff(ang, Math.atan2(f.y - P.y, f.x - P.x))) < arc / 2 + 0.3)) fireLight(G.room, f); } }
function gateBlock(o) { let hit = false; for (const g of G.room.gates) if (!g.o || g.o < 0.5) { const m = 20 + o.r * 0.5, d = o.y - g.y; if (Math.abs(d) < m) { o.y = g.y + (d >= 0 ? m : -m); hit = true; } } return hit; }
/* 石窩：隔一陣子就吐出幾隻，一次最多養六、七隻 */
AI.nest = function* (e) {
  e.mode = 'still'; e.anim = null; yield rand(1.6, 3.2); for (;;) { const b = G.run.biome, n = G.enemies.filter(o => !o.dead && !o.passive && o.kind !== 'nest').length; if (n < 5 + b && G.room.q && G.room.q.st === 'run') { e.anim = 'windup'; e.act = 'cast'; Sfx.at('ghostlaugh', e, 0.5); ringFx(e.x, e.y, 70, '#9be86b', 0.6); yield 0.9; e.anim = 'strike'; Sfx.at('spawn', e, 0.8); const L = trialPick(1.4 + 0.9 * b).slice(0, 2 + (b > 1 ? 1 : 0)); for (const it of L) { const a = angTo(e, G.P) + rand(-0.9, 0.9), s = { x: clamp(e.x + Math.cos(a) * 76, 40, G.room.W - 40), y: clamp(e.y + Math.sin(a) * 76, 40, G.room.H - 40) }; spawnEnemy(it.kind, s.x, s.y, { fast: true }); } yield 0.4; e.anim = null; } yield rand(4.2, 5.6); }
};
/* 撲火者：眼裡只有火，一碰到就把水桶潑上去 */
AI.snuffer = function* (e) {
  for (;;) { const q = G.room.q, F = q && q.fire; if (!F || q.st !== 'run') { e.mode = 'still'; yield 0.5; continue; } const a = angTo(e, F), d = dist(e, F); if (d < F.r + e.r + 16) { e.mode = 'still'; e.facing = a; e.anim = 'windup'; e.act = 'throw'; Sfx.at('gurgle', e, 0.7); yield 0.6; e.anim = 'strike'; Sfx.at('splash', e, 0.9); F.hp -= 11; F.hitT = G.t; burst(F.x, F.y, 14, '#8fd8ff', { z: 30, s1: 180 }); floatText(F.x, F.y - 60, '−11', '#8fd8ff', true); shake(4); yield 0.35; e.fled = true; e.dead = true; burst(e.x, e.y, 10, '#8fd8ff', { s1: 140 }); return; }
    e.mode = 'dir'; e.wallStop = false; e.facing = a; let s = a; for (const p of G.room.pillars) if (!p.hide && Math.hypot(p.x - e.x, p.y - e.y) < p.r + 46 && Math.abs(angDiff(a, Math.atan2(p.y - e.y, p.x - e.x))) < 1.1) { s = a + (angDiff(Math.atan2(p.y - e.y, p.x - e.x), a) >= 0 ? 0.9 : -0.9); break; } e.dx = Math.cos(s); e.dy = Math.sin(s); e.dspeed = e.speed * (1 - e.chill * 0.05); yield 0.08; }
};
Object.assign(FOE_SND, { nest: { w: 'ghostlaugh', s: 'spawn', d: 'rockbreak' }, snuffer: { w: 'gurgle', s: 'splash', d: 'splash' } });
CL.addEnter({ nest: 'earth', snuffer: 'sky' }); JX.addMat({ nest: 'stone', snuffer: 'water' }, {});

/* ================= 每層限定的岔路房 ================= */
const STAGE_ROOM = ['dance', 'cattle', 'mirrors', 'hoard'], STAGE_SI = { dance: 3, cattle: 3, mirrors: 4, hoard: 1 };
const isStage = t => STAGE_SI[t] !== undefined;
Object.assign(REWARD_INFO, { dance: { name: '妖精圓舞', color: '#f0b8ff', icon: 'triskele' }, cattle: { name: '奪牛之路', color: '#ffb07a', icon: 'dash' }, mirrors: { name: '光之迴廊', color: '#cfe4ff', icon: 'triskele' }, hoard: { name: '龍的寢巢', color: '#ffcf5a', icon: 'gold' } });
Object.assign(SPECIAL_SAY, { dance: ['妖精圓舞', '記住石頭亮起的順序，照著踩一遍', '#f0b8ff'], cattle: ['奪牛之路', '穿過牛群，把走失的小牛帶到對岸', '#ffb07a'], mirrors: ['光之迴廊', '轉動鏡石，把光送進水晶裡', '#cfe4ff'], hoard: ['龍的寢巢', '能拿多少拿多少，別把牠吵醒', '#ffcf5a'] });
function stageSize(type, room) { if (type === 'dance') { room.W = 810; room.H = 810; } else if (type === 'cattle') { room.W = 900; room.H = 1710; } else if (type === 'mirrors') { room.W = 720; room.H = 1080; } else { room.W = 1080; room.H = 1080; } }
function chime(i, v = 0.13) { if (!SAVE.sfx || !Sfx.tone) return; const f = [392, 440, 494, 587, 659, 784, 880, 988][i % 8]; try { Sfx.tone(f, 0.45, 'triangle', v); Sfx.tone(f * 2, 0.25, 'sine', v * 0.4); } catch (e) { /* 還沒解鎖聲音 */ } }
function buildStage(room) {
  const W = room.W, H = room.H, run = G.run; room.cleared = true; room.special = true;
  if (room.type === 'dance') {
    const s = room.dance = { st: 'idle', round: 0, score: 0, t: 0, seq: [], i: 0, lit: -1, last: -1, stones: [] }; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2; s.stones.push({ x: W / 2 + Math.cos(a) * 205, y: H * 0.47 + Math.sin(a) * 190, i, g: 0 }); }
    room.objs.push({ kind: 'danceheart', x: W / 2, y: H * 0.47, r: 20, label: '加入圓舞（三輪，一輪比一輪長）', fn: o => { o.used = true; danceRound(room); } });
  } else if (room.type === 'cattle') {
    const L = [.77, .655, .54, .425, .31], h = room.herd = { lanes: [], calves: [], got: 0, hit: 0 };
    L.forEach((y, i) => { const dir = i % 2 ? 1 : -1, v = [190, 235, 275, 320, 0][i] * (1 + 0.08 * (run.biome - 1)), ln = { y: y * H, dir, v, cows: [], bull: i === 4 }; if (!ln.bull) { let x = 0; const L2 = W + 700; while (x < L2 - 330) { const n = randi(2, 3 + (i > 2 ? 1 : 0)); for (let j = 0; j < n; j++) ln.cows.push({ x: x + j * 74, k: randi(0, 2), s: Math.random() }); x += n * 74 + rand(215, 285); } ln.L = Math.max(L2, x); } else { ln.t = 1.2; ln.x = -200; } h.lanes.push(ln); });
    [[.2, .715], [.8, .598], [.3, .482]].forEach(([x, y]) => h.calves.push({ x: (x + rand(-.08, .08)) * W, y: y * H, st: 0, s: Math.random() }));
    pedestals(room, stageTrio(run), 150);
  } else if (room.type === 'mirrors') mirrorBuild(room);
  else if (room.type === 'hoard') {
    const h = room.hoard = { n: 0, sn: 0, st: 'sleep', t: 0, gold: 0, gems: [] }; h.dr = { x: W * 0.5, y: H * 0.36 }; for (const [x, y, r] of [[0, -8, 74], [-104, 4, 52], [108, 0, 48], [-180, 8, 34]]) room.pillars.push({ x: h.dr.x + x, y: h.dr.y + y, r, hide: true });
    const put = (n, near) => { for (let i = 0, g = 0; i < n && g < 300; g++) { const x = rand(90, W - 90), y = rand(110, H - 90), d = Math.hypot(x - h.dr.x, (y - h.dr.y) * 1.2); if (near ? d < 210 || d > 300 : d < 320) continue; if (Math.hypot(x - W + 120, y - H + 120) < 170 || room.pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 40) || h.gems.some(q => Math.hypot(q.x - x, q.y - y) < 74) || [[W * .3, 46], [46, H * .3], [W * .72, 46]].some(d => Math.hypot(d[0] - x, d[1] - y) < 100)) continue; h.gems.push({ x, y, k: 'pile', g: Math.round((near ? 26 : 15) * (1 + 0.3 * run.biome) * goldMul()), z: near ? 8 : 5, s: Math.random() }); i++; } };
    put(5, true); put(7, false); const up = Object.keys(G.P.boons).length > 0; h.gems.push({ x: h.dr.x + 168, y: h.dr.y + 96, k: 'crown', z: 26, s: 0, reward: { type: 'boon', god: pick(MAIN_GODS), elite: true } }, { x: h.dr.x - 60, y: h.dr.y + 128, k: 'relic', z: 18, s: 0, reward: Math.random() < 0.5 && up ? { type: 'pom' } : { type: 'heart' } });
  }
}
function stageTrio(run) { const g1 = pick(MAIN_GODS), g2 = pick(MAIN_GODS.filter(g => g !== g1)), up = Object.keys(G.P.boons).length > 0; return [{ type: 'boon', god: g1, elite: true }].concat(trio([{ type: 'boon', god: g2 }, { type: 'heart' }, { type: 'gold', elite: true }, { type: 'dark', elite: true }].concat(up ? [{ type: 'pom' }] : [], run.hammers < 2 ? [{ type: 'hammer' }] : [])).slice(0, 2)); }
function stagePrize(room, r, x, y) { room.gDone = true; room.pickup = { x, y, reward: r, t: 0 }; ringFx(x, y, 100, rewardColor(r), 0.6); }

/* ---------- 妖精圓舞 ---------- */
function danceRound(room) { const s = room.dance; s.round++; s.st = 'show'; s.t = -0.7; s.i = 0; s.lit = -1; s.last = -1; s.seq = []; const n = 2 + s.round; while (s.seq.length < n) { const k = randi(0, 7); if (k !== s.seq[s.seq.length - 1]) s.seq.push(k); } notice(`第 ${s.round} 輪：${n} 步`, '#f0b8ff'); }
function updateDance(room, dt) {
  const s = room.dance, P = G.P, step = Math.max(0.42, 0.66 - 0.08 * s.round); for (const q of s.stones) q.g = Math.max(0, q.g - dt * 2.2);
  if (s.st === 'show') { s.t += dt; const i = Math.floor(s.t / step); if (s.t >= 0 && i < s.seq.length && i !== s.lit) { s.lit = i; const q = s.stones[s.seq[i]]; q.g = 1; chime(q.i); ringFx(q.x, q.y, 54, DANCE_COL[q.i], 0.35); } if (i >= s.seq.length) { s.st = 'play'; s.i = 0; s.t = 4.5 + 2.1 * s.seq.length; s.last = danceOn(s, P); floatText(P.x, P.y - 50, '換你了', '#f0b8ff', true); } return; }
  if (s.st === 'play') {
    s.t -= dt; const on = P.dashT > 0 || P.dead ? -1 : danceOn(s, P); if (on < 0) { if (P.dashT <= 0) s.last = -1; } else if (on !== s.last) { s.last = on; const q = s.stones[on]; q.g = 1; chime(on); if (on === s.seq[s.i]) { s.i++; ringFx(q.x, q.y, 70, DANCE_COL[on], 0.4, true); burst(q.x, q.y, 8, DANCE_COL[on], { g: -90, s1: 110 }); if (s.i >= s.seq.length) return danceDone(room, true); } else return danceDone(room, false, '踩錯了'); }
    if (s.t <= 0) danceDone(room, false, '音樂停了'); return;
  }
  if (s.st === 'fight' && isCalm()) { s.t -= dt; if (s.t <= 0) danceNext(room); }
}
const DANCE_COL = ['#ff9ac8', '#ffc87a', '#fff08a', '#a8f08a', '#7fe8d8', '#8fc8ff', '#b8a8ff', '#f0a8ff'];
function danceOn(s, P) { for (const q of s.stones) if (Math.hypot(P.x - q.x, (P.y - q.y) * 1.1) < 34) return q.i; return -1; }
function danceDone(room, ok, why) {
  const s = room.dance, W = room.W, H = room.H; if (ok) { s.score++; Sfx.play('clear'); flashScreen('#f0b8ff', 0.2, 0.4); for (const q of s.stones) { q.g = 1; burst(q.x, q.y, 5, DANCE_COL[q.i], { g: -80 }); } s.st = 'fight'; s.t = 0.8; }
  else { Sfx.play('deny'); banner(why, '妖精們笑成一團，撲了過來', '#c08ac8', 1.6); s.st = 'fight'; s.t = 0.8; for (let i = 0; i < 2 + s.round; i++) { const a = i / (2 + s.round) * TAU; const e = spawnEnemy('wisp', W / 2 + Math.cos(a) * 130, H * 0.47 + Math.sin(a) * 120, {}); e.state = 'active'; } }
}
function danceNext(room) {
  const s = room.dance; if (s.round < 3) { danceRound(room); return; } s.st = 'done'; const n = s.score, x = room.W / 2, y = room.H * 0.47 + 60; banner(n === 3 ? '一步都沒錯' : n ? '舞散了' : '踩了一地的腳', `完成 ${n} / 3 輪`, '#f0b8ff', 2.2); if (n === 3) { gainRune(wantedRune(), 1, 1); fateSet('dance'); }
  stagePrize(room, n >= 2 ? { type: 'boon', god: pick(MAIN_GODS), elite: true } : n === 1 ? { type: 'boon', god: pick(MAIN_GODS) } : { type: 'gold' }, x, y);
}

/* ---------- 奪牛之路 ---------- */
function updateCattle(room, dt) {
  const h = room.herd, P = G.P, W = room.W; if (room.gDone) { h.off = Math.min(1, (h.off || 0) + dt); return; }
  const bump = (x, y, dir, dmg, hw, hh) => { if (P.dead || P.dashT > 0 || Math.abs(P.x - x) > hw + P.r * 0.7 || Math.abs(P.y - y) > hh + P.r * 0.6) return; G.hurtSrc = 'cattle'; if (hurtPlayer(dmg * G.run.dmgScale, { x, y }, true)) { h.hit++; P.px += dir * 620; P.py += (P.y >= y ? 1 : -1) * 320; shake(8); Sfx.at('stomp', P, 1); const c = h.calves.filter(q => q.st === 1).pop(); if (c) { c.st = 0; c.x = clamp(P.x + rand(-60, 60), 60, W - 60); c.y = c.y0; floatText(c.x, c.y - 30, '小牛嚇跑了', '#ffcf9a'); } } };
  for (const l of h.lanes) {
    if (!l.bull) { for (const c of l.cows) { c.x += l.v * dt; if (c.x > l.L) c.x -= l.L; const x = l.dir > 0 ? c.x - 350 : W + 350 - c.x; c.wx = x; if (x > -60 && x < W + 60) bump(x, l.y, l.dir, 9, 32, 22); } if (Math.random() < dt * 3) Sfx.at('hoof', { x: W / 2, y: l.y }, 0.25); }
    else { l.t -= dt; if (l.t <= 0 && !l.run) { l.run = true; l.dir = Math.random() < 0.5 ? 1 : -1; l.x = l.dir > 0 ? -160 : W + 160; if (Math.abs(P.y - l.y) < 420) Sfx.at('bull', { x: W / 2, y: l.y }, 1); } if (l.run) { l.x += l.dir * 760 * dt; Sfx.hold('donn', 'stampede_loop', { x: l.x, y: l.y }, 0.8); if (Math.random() < 0.7) BFX.puff(l.x - l.dir * 50, l.y + rand(-14, 20), 6, -l.dir * 80, rand(-40, 40), 40, rand(5, 9), '#c8a88a', 0.5); bump(l.x, l.y, l.dir, 15, 70, 36); if (l.x < -220 || l.x > W + 220) { l.run = false; l.t = rand(2.1, 2.9); } } }
  }
  let n = 0; for (const c of h.calves) { if (c.y0 === undefined) c.y0 = c.y; if (c.st === 0) { if (Math.hypot(P.x - c.x, P.y - c.y) < 46 && !P.dead) { c.st = 1; Sfx.at('grunt', c, 0.8); floatText(c.x, c.y - 30, '跟上來了', '#ffe0a8', true); } } else if (c.st === 1) { const tr = 46 + 38 * n++, d = Math.hypot(P.x - c.x, P.y - c.y); c.mv = d > tr; if (c.mv) { const v = Math.min(560, (d - tr) * 7); c.x += (P.x - c.x) / d * v * dt; c.y += (P.y - c.y) / d * v * dt; c.f = P.x > c.x ? 1 : -1; } if (c.y < room.H * 0.26) { c.st = 2; h.got++; const g = Math.round(28 * (1 + 0.3 * G.run.biome) * goldMul()); G.run.gold += g; coinFly(c.x, c.y, 5); floatText(c.x, c.y - 34, '+' + g + ' 環幣', '#ffd76a', true); Sfx.play('coin'); if (h.got === 3) { gainRune(wantedRune(), 1, 0.7); fateSet('cattle'); notice('三隻小牛都回來了', '#ffb07a'); } } } }
}

/* ---------- 光之迴廊：從左牆射進來的光，靠鏡石一次一次轉彎 ---------- */
const MIR = { nc: 5, nr: 5, X: (r, c) => r.W * (0.16 + 0.17 * c), Y: (r, j) => r.H * (0.26 + 0.125 * j) };
function mirrorBuild(room) {
  const { nc, nr } = MIR; let best = null; for (let g = 0; g < 400 && !best; g++) {
    const r0 = randi(1, nr - 1), M = {}, used = new Set(); let x = -1, y = r0, dx = 1, dy = 0, ok = true; const cells = [];
    for (let k = 0; k < 4 && ok; k++) { const mx = dx > 0 ? nc - 1 - x : dx < 0 ? x : 0, my = dy > 0 ? nr - 1 - y : dy < 0 ? y : 0, room2 = dx ? mx : my; if (room2 < 1) { ok = false; break; } const n = randi(1, room2); for (let i = 0; i < n; i++) { x += dx; y += dy; const key = x + ',' + y; if (used.has(key) || M[key]) { ok = false; break; } if (i < n - 1) used.add(key); } if (!ok) break; const s = Math.random() < 0.5 ? 1 : -1, [nx, ny] = dx ? [0, s] : [s, 0]; if (x + nx < 0 || x + nx >= nc || y + ny < 0 || y + ny >= nr) { ok = false; break; } M[x + ',' + y] = dx * ny + dy * nx > 0 ? 1 : 0; cells.push([x, y]); dx = nx; dy = ny; }   // 1＝「＼」、0＝「／」
    if (!ok) continue; const mx = dx > 0 ? nc - 1 - x : dx < 0 ? x : 0, my = dy > 0 ? nr - 1 - y : dy < 0 ? y : 0, n = randi(1, Math.max(1, dx ? mx : my)); let cx = x, cy = y; for (let i = 0; i < n; i++) { cx += dx; cy += dy; const key = cx + ',' + cy; if (used.has(key) || M[key]) { ok = false; break; } if (i < n - 1) used.add(key); } if (!ok) continue; best = { r0, M, rc: [cx, cy], used, cells };
  }
  const B = best || { r0: 2, M: { '2,2': 1, '2,4': 1 }, rc: [4, 4], used: new Set(), cells: [[2, 2], [2, 4]] }, m = room.mir = { r0: B.r0, rc: { x: MIR.X(room, B.rc[0]), y: MIR.Y(room, B.rc[1]), c: B.rc, k: 0 }, L: [], turns: 0, need: 0, beam: [], done: false }, free = []; for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) { const key = i + ',' + j; if (!(key in B.M) && !B.used.has(key) && !(i === B.rc[0] && j === B.rc[1])) free.push([i, j]); }
  const add = (c, o, real) => { const q = { kind: 'mirror', c, o, a: o, x: MIR.X(room, c[0]), y: MIR.Y(room, c[1]), r: 18, label: '轉動鏡石', fn: z => { if (m.done) return; z.o ^= 1; m.turns++; Sfx.at('glasswalk', z, 0.9); Sfx.play('select'); ringFx(z.x, z.y, 44, '#cfe4ff', 0.25); mirrorTrace(room); } }; q.want = real ? o : -1; m.L.push(q); room.objs.push(q); return q; };
  for (const c of B.cells) add(c, B.M[c[0] + ',' + c[1]], true); const flips = shuffle(m.L.slice()).slice(0, randi(2, Math.max(2, m.L.length))); for (const q of flips) { q.o ^= 1; q.a = q.o; } m.need = flips.length; for (const c of shuffle(free).slice(0, 2)) add(c, randi(0, 1), false); mirrorTrace(room); if (m.hit) { room.objs = room.objs.filter(o => o.kind !== 'mirror'); mirrorBuild(room); }   // 一開場就通了：重擺一次
}
function mirrorTrace(room) {
  const m = room.mir, { nc, nr } = MIR, by = {}; for (const q of m.L) by[q.c[0] + ',' + q.c[1]] = q; let x = -1, y = m.r0, dx = 1, dy = 0; const P = [[0, MIR.Y(room, y)]]; m.hit = false;
  for (let g = 0; g < 60; g++) { x += dx; y += dy; if (x < 0 || y < 0 || x >= nc || y >= nr) { P.push([x < 0 ? 0 : x >= nc ? room.W : MIR.X(room, x), y < 0 ? 0 : y >= nr ? room.H : MIR.Y(room, y)]); break; } if (x === m.rc.c[0] && y === m.rc.c[1]) { P.push([m.rc.x, m.rc.y]); m.hit = true; break; } const q = by[x + ',' + y]; if (q) { P.push([q.x, q.y]); if (q.o) [dx, dy] = [dy, dx]; else [dx, dy] = [-dy, -dx]; } } m.beam = P;
}
function updateMirrors(room, dt) {
  const m = room.mir; for (const q of m.L) q.a = lerp(q.a, q.o, Math.min(1, dt * 14)); m.rc.k = clamp(m.rc.k + (m.hit ? dt / 0.7 : -dt * 2), 0, 1); if (m.done || m.rc.k < 1) return;
  m.done = true; for (const q of m.L) q.used = true; const x = m.rc.x, y = m.rc.y; Sfx.play('boon'); Sfx.at('glass', m.rc, 1); flashScreen('#e8f4ff', 0.45, 0.6); ringFx(x, y, 300, '#cfe4ff', 0.7, true); burst(x, y, 40, '#dff0ff', { s1: 320, z: 30 }); shake(6);
  const neat = m.turns <= m.need + 2; banner(neat ? '一氣呵成' : '光進來了', `轉了 ${m.turns} 次鏡石`, '#cfe4ff', 2.2); if (neat) { gainRune(wantedRune(), 1, 1); fateSet('mirrors'); } pedestals(room, stageTrio(G.run), 150);
}

/* ---------- 龍的寢巢：聲響越積越多，龍打呼的時候比較安全 ---------- */
const HOARD = { per: 4.6, snore: 1.9 };
function hoardNoise(room, v) { const h = room.hoard; if (!h || h.st !== 'sleep') return; const q = h.sn > 0 ? 0.25 : 1; h.n = clamp(h.n + v * q, 0, 100); if (v > 3) h.bump = G.t; if (h.n >= 100) hoardWake(room); }
function hoardWake(room) { const h = room.hoard; h.st = 'wake'; h.t = 0; h.k = 0; banner('牠醒了！', '快從門口出去', '#ff6a3a', 2.4); Sfx.play('roar'); Sfx.at('dragon_big', h.dr, 1.3); shake(18); flashScreen('#ff7a2a', 0.45, 0.6); for (const g of h.gems) if (!g.got) { g.got = 'burn'; burst(g.x, g.y, 6, '#ff8a3a', { g: -60 }); } Music.set('boss:' + bossDef().id); }
function updateHoard(room, dt) {
  const h = room.hoard, P = G.P; h.t += dt; if (h.st === 'sleep') {
    if (!room.doors.some(d => d.open) && h.t > 0.6) openDoors(); const c = h.t % HOARD.per; const was = h.sn; h.sn = c > HOARD.per - HOARD.snore ? 1 : 0; if (h.sn && !was) Sfx.at('snort', h.dr, 0.9);
    const v = Math.hypot(P.vx || 0, P.vy || 0); if (P.dashT > 0) { if (!h.ds) { h.ds = true; hoardNoise(room, 9); } } else { h.ds = false; if (v > 210) hoardNoise(room, 7 * dt); } if (P.swingT > 0.9 && !h.sw) { h.sw = true; hoardNoise(room, 7); } else if (P.swingT < 0.5) h.sw = false;
    if (v < 60 && P.dashT <= 0) h.n = Math.max(0, h.n - 9 * dt); if (h.st !== 'sleep') return;
    for (const g of h.gems) if (!g.got && !P.dead && Math.hypot(P.x - g.x, P.y - g.y) < 40) {
      if (g.reward) { g.got = 'take'; stageTake(room, g); } else { g.got = 'take'; G.run.gold += g.g; h.gold += g.g; coinFly(g.x, g.y, 5); floatText(g.x, g.y - 24, '+' + g.g, '#ffd76a', true); Sfx.play('coin'); } hoardNoise(room, g.z); if (h.gems.every(q => q.got === 'take')) { fateSet('hoard'); gainRune(wantedRune(), 1, 0.8); notice('連一枚硬幣都沒留給牠', '#ffcf5a'); } if (h.st !== 'sleep') return;
    }
  } else {
    h.k -= dt; if (h.k <= 0 && !P.dead && G.fade.dir !== 1) { h.k = 1.35; const a = Math.atan2(P.y - h.dr.y, P.x - h.dr.x), d = 11 * G.run.dmgScale; addTele({ type: 'line', x: h.dr.x + Math.cos(a) * 60, y: h.dr.y + Math.sin(a) * 60, ang: a, len: 900, w: 92, delay: 0.85, dmg: d, color: '#ff7a2a', onDone() { for (let i = 0; i < 12; i++) { const q = 60 + i * 62, x = h.dr.x + Math.cos(a) * q, y = h.dr.y + Math.sin(a) * q; BFX.bit({ k: 'fire', x, y, z: 14, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, vz: rand(20, 90), g: 0, dr: 2, s: rand(3, 6), col: '', l: 0.6, p: 1 }); if (i % 3 === 2) G.zones.push({ from: 'e', kind: 'lava', x, y, r: 36, dur: 2.2, t: 0, tick: 0.5, acc: 0 }); } Sfx.at('flame', h.dr, 1); shake(5); } }); Sfx.at('inhale', h.dr, 0.8); const s = spotNear(200, 1); addTele({ type: 'circle', x: s.x, y: s.y, r: 70, delay: 1.1, dmg: d, color: '#ff9a4a', quiet: true, boom: true }); }
  }
}
function stageTake(room, g) { Sfx.play('boon'); burst(g.x, g.y, 16, rewardColor(g.reward), { g: -60 }); giveReward(g.reward, () => { }); }
function stageUpdate(dt) {
  const room = G.room; if (!room || G.state !== 'play') return; updateMv(room, dt); updateQuest(room, dt);
  if (room.dance) updateDance(room, dt); else if (room.herd) updateCattle(room, dt); else if (room.mir) updateMirrors(room, dt); else if (room.hoard) updateHoard(room, dt);
}
/* 畫面上方的進度 */
function stageHud(room) {
  const q = room.q, b = G.run.biome; if (q && q.on && !room.cleared && q.st === 'run') {
    const c = QUESTS[q.k].color, n = qName(q.k, b); if (q.k === 'nest') return [`${n}　還剩 ${q.n} 座`, c]; if (q.k === 'hearth') return [`聖火 ${Math.max(0, Math.round(q.fire.hp))}%　還剩 ${Math.max(0, Math.ceil(q.dur - q.t))} 秒`, q.fire.hp < 35 ? '#ff7a5a' : c]; if (q.k === 'dark') return [`火盆 ${q.fires.filter(f => f.lit).length} / 4`, c]; if (q.k === 'cap') return ['先打倒掛旗的' + q.cap.def.name, c]; if (q.k === 'march') return [q.live ? `長征　第 ${q.sec + 1} / 3 段` : '關開了，往上走 ↑', c]; if (q.k === 'tide') return [q.pre ? '潮水要移動了，往虛線走' : '待在乾淨的那一圈裡', q.wet > 0 ? '#ff8a7a' : c];
  }
  const s = room.dance; if (s && s.st === 'play') return [`圓舞　${s.i} / ${s.seq.length} 步　${Math.max(0, Math.ceil(s.t))} 秒`, '#f0b8ff']; if (s && s.st === 'show') return ['看好順序……', '#f0b8ff'];
  if (room.herd && !room.gDone) return [`小牛 ${room.herd.got} / 3　跟著你 ${room.herd.calves.filter(c => c.st === 1).length}`, '#ffb07a'];
  const h = room.hoard; if (h) return h.st === 'sleep' ? [h.sn ? '呼……嚕……（趁現在）' : h.n > 70 ? '牠的眼皮在動' : '噓', h.n > 70 ? '#ff7a4a' : h.sn ? '#a8f0b8' : '#ffcf5a'] : ['快逃！', '#ff6a3a']; return null;
}
