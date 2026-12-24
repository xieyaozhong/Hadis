'use strict';
/* ===== HADIS 彼世歸途 — 出手與命中 =====
   - 出手：命中的那一格刀刃就碰在敵人身上，頓幀定住的是「砍進去」的樣子；之後才甩過去、收回來（SK.rot／push／ext）
   - 身體：前壓、踩穩、彈回，每一招不同（SK.body／step） */
const SK = (function () {
  const R = Math.round, K = PX.K, OUT = '#15101c', PAL = HFX.PAL;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  const P2 = (x, y, z) => [PX.ox + R(x * K), PX.oy + R((y - (z || 0)) * K)], px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), w, h); };
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, out = k => 1 - (1 - k) * (1 - k), ease = k => k * k * (3 - 2 * k);
  const angLerp = (a, b, q) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * q;
  const biome = () => G.run ? G.run.biome : 0, DUST = ['#b8b49a', '#d8a888', '#eef6ff', '#e0c89a'];

  /* ================= 出手：k＝這一招的進度（0＝普通招式命中的那一格；小於 0＝命中之前，畫殘影用） ================= */
  /* 伸出去多少：命中時在最遠的地方，停一下再收 */
  const ext = (k, hold = 0.14, back = 0.6) => k < 0 ? Math.max(0, 1 + k / 0.17) : k < hold ? 1 : 1 - ease(Math.min(1, (k - hold) / back));
  const HIT = 0.385;                                         // 先蓄一下才落的重招（下劈、盾緣）：這時候碰到敵人
  function rot(mv, a, k, flip, dir) {                        // 劍的角度（0＝劍尖朝上；a + π/2＝劍尖朝出手方向）
    const f = a + Math.PI / 2, s = flip ? -1 : 1, D = dir || 1;
    if (mv === 'smash' || mv === 'edge') {                   // 舉過頭 → 停一下 → 一口氣劈到底
      const up = -0.85 * s; if (k < 0.25) return angLerp(0.6 * s, up, out(Math.max(0, k) / 0.25)); if (k < HIT - 0.05) return up - s * (k - 0.25) * 1.6;
      return k < HIT ? angLerp(up, f - 0.1 * s, (k - HIT + 0.05) / 0.05) : f - 0.1 * s + 0.7 * s * out(Math.min(1, (k - HIT) / 0.24));
    }
    if (mv === 'spc') return f + (k < 0 ? k * 9 : out(k) * TAU * 2) * D;                                       // 特技：連轉兩圈
    const from = mv === 'back' ? 2.0 : mv === 'rush' ? 2.5 : 2.15, to = mv === 'back' ? 1.8 : mv === 'rush' ? 1.0 : 1.55;
    return k < 0 ? f - D * Math.min(from, 0.1 - k * 11) : f + D * (-0.1 + (to + 0.1) * out(Math.min(1, k / 0.45)));
  }
  const spearRot = (a, k, dir) => a + Math.PI / 2 + (dir || 1) * (k < 0 ? Math.max(-2, -0.12 + k * 10) : -0.12 + 2.2 * out(Math.min(1, k / 0.5)));   // 掄槍橫掃
  const push = (mv, k) => mv === 'rush' ? 20 * ext(k, 0.3, 0.6) : mv === 'jab' ? 18 * ext(k) - 4 * (k > 0.74 ? Math.sin((k - 0.74) / 0.26 * Math.PI) : 0) : mv === 'twin' ? (k < 0.42 ? 15 * ext(k, 0.08, 0.32) - 3 * ease(Math.max(0, k) / 0.42) : 17 * ext(k - 0.5, 0.1, 0.4)) : 0;
  /* 拉長：揮最快的那兩格，武器被速度拉長 */
  const stretch = (mv, k) => { const u = mv === 'smash' || mv === 'edge' ? k - HIT + 0.05 : k; return u < 0 || u > 0.17 ? 1 : 1 + 0.32 * (1 - u / 0.17); };

  /* 身體：前壓的角度、壓扁多少、離地、往前送幾格 */
  const BD = { diag: [0.3, 0.07, 4], back: [0.26, 0.05, 3], rush: [0.46, 0.1, 5], jab: [0.36, 0.07, 5], twin: [0.24, 0.04, 4], sweep: [0.32, 0.1, 3], jabL: [0.2, 0.03, 3], jabR: [0.24, 0.03, 4], hook: [0.24, 0.05, 3], knee: [0.3, 0.02, 4], bash: [0.34, 0.08, 5], ram: [0.42, 0.1, 5] };
  const fall = (k, k0, T) => { const u = (k - k0) / T; return u < 0 || u > 1 ? 0 : (1 - u) * (1 - u); };
  function pose(mv, k) {                                     // [前壓, 壓扁, 往前送]
    if (k < 0) return null; if (mv === 'smash' || mv === 'edge') { const up = k < HIT - 0.05 ? Math.sin(Math.min(1, k / 0.25) * Math.PI / 2) : 0, h = fall(k, HIT - 0.05, 0.5); return [0.44 * h - 0.24 * up, 0.18 * h - 0.1 * up, 5 * h - 2 * up]; }
    if (mv === 'palm') { const up = k < 0.24 ? Math.sin(k / 0.24 * Math.PI / 2) : 0, h = fall(k, 0.24, 0.55); return [0.42 * h - 0.16 * up, 0.06 * h + 0.1 * up, 6 * h - 2 * up]; }
    if (mv === 'upper') { const h = fall(k, 0, 0.6); return [0.08 * h, -0.16 * h, 3 * h]; } const B = BD[mv]; if (!B) return null; const h = Math.max(fall(k, 0, 0.62), mv === 'twin' ? fall(k, 0.5, 0.45) : 0); return [B[0] * h, B[1] * h, B[2] * h];
  }
  function body(P) {                                         // 給 pixel.js：整個人的形變（受擊的踉蹌優先）
    const z = P.ex ? P.ex.z * K : 0, c = Math.cos(P.aim), d = c >= 0 ? 1 : -1, u = (G.t - (P.clAt === undefined ? -9 : P.clAt)) / 0.3; if (u < 1 && !P.ex) return { z: 0, ln: -d * 0.42 * (1 - u) * (1 - u), sq: 1 - 0.06 * (1 - u) };   // 拼刀：整個人被彈得往後仰
    if (P.dead || P.dashT > 0 || P.swingT <= 0) return z ? { z, ln: 0, sq: 1 } : null; const p = pose(P.move, 1 - P.swingT); if (!p) return z ? { z, ln: 0, sq: 1 } : null; return { z, ln: d * p[0] * Math.max(0.25, Math.abs(c)), sq: 1 - p[1] };
  }
  const lean = (mv, k) => { const p = pose(mv, k); return p ? p[2] : 0; };

  /* 踏出去的那一步：後腳蹬起一團塵、鞋底在地上拖出兩道痕 */
  function step(P, mv, heavy) {
    if (!PX.on || G.bits.length > 230 || pitAt(P.x, P.y, 0)) return; const a = P.aim, cs = Math.cos(a), sn = Math.sin(a), col = DUST[biome()], x = P.x - cs * 9, y = P.y - sn * 6, n = heavy ? 6 : 3;
    for (let i = 0; i < n; i++) BFX.puff(x + rand(-5, 5), y + rand(-3, 3), 2, -cs * rand(40, heavy ? 190 : 130) + rand(-30, 30), -sn * rand(40, 130) + rand(-20, 20), rand(12, 46), rand(2, heavy ? 6 : 4.4), col, rand(0.26, 0.46));
    const L = heavy ? 17 : 10; BFX.act({ x: P.x, y: P.y - 500, ground: true, dur: heavy ? 0.7 : 0.42, draw(c, k) { const [X, Y] = P2(x, y), n = R(L * Math.min(1, 0.4 + k * 4)); c.globalAlpha = 0.34 * (1 - k); for (const s of [-1, 1]) for (let i = 0; i < n; i++) if ((i * 7 + s) % 5) px(c, X - cs * i - sn * s * 3, Y - sn * i * 0.8 + cs * s * 2, 1, 1, i < 3 ? '#ffffff' : col); c.globalAlpha = 1; } });
  }

  /* ================= 命中：斬、刺、鈍、投，打擊點各長各的 ================= */
  const MT = { diag: 'slash', back: 'slash', smash: 'slash', sweep: 'slash', edge: 'slash', jab: 'pierce', twin: 'pierce', jabL: 'blunt', jabR: 'blunt', hook: 'blunt', upper: 'blunt', knee: 'blunt', palm: 'blunt', bash: 'blunt', ram: 'blunt' }, WT = { sword: 'slash', spear: 'pierce', fists: 'blunt', shield: 'blunt', bow: 'shot' };
  const hitType = mv => MT[mv] || (mv === 'chg' && G.P.weapon === 'bow' ? 'blunt' : WT[mv] || (mv ? WT[G.P.weapon] : 'shot'));
  /* 刀路的方向：刀往哪邊掃，火花就往哪邊噴 */
  const travel = (mv, ang) => mv === 'smash' || mv === 'edge' ? ang + 0.25 : ang + (G.P.swingDir || 1) * 1.05;
  const spike = (c, X, Y, q, r0, L, w, cols) => { const cs = Math.cos(q), sn = Math.sin(q), n = R(L); for (let i = 0; i < n; i++) { const u = i / n, z = Math.max(1, R(w * (u < 0.3 ? 0.4 + u * 2 : (1 - u) / 0.7))); px(c, X + cs * (r0 + i) - z / 2, Y + sn * (r0 + i) - z / 2, z, z, cols[Math.min(cols.length - 1, Math.floor(u * cols.length))]); } };
  const star = (c, X, Y, n, r1, r0, rot, col) => { c.fillStyle = col; const lim = R(r1) + 1; for (let j = -lim; j <= lim; j++) for (let i = -lim; i <= lim; i++) { const d = Math.hypot(i, j); if (d > r1 + 0.4) continue; const u = Math.abs((((Math.atan2(j, i) + rot) / TAU * n % 1) + 1) % 1 - 0.5) * 2; if (d <= lerp(r0, r1, Math.pow(u, 1.6))) c.fillRect(X + i, Y + j, 1, 1); } };
  const ringP = (c, X, Y, a, b, w, col) => { const n = Math.max(12, R((a + b) * 3.4)); for (let i = 0; i < n; i++) { const q = i / n * TAU; px(c, X + Math.cos(q) * a - w / 2, Y + Math.sin(q) * b - w / 2, w, w, col); } };
  /* 圖的 +x：斬＝刀掃過去的方向，其他＝出手方向。k：0～1，五格 */
  function shape(c, X, Y, k, ty, big, B) {
    const a = 1 - k, W = '#ffffff', z = big ? 1.45 : 1;
    if (ty === 'slash') {
      for (const [q, L, d] of [[0, 25, 5], [-0.26, 17, 7], [0.24, 19, 6], [-0.62, 10, 9], [0.56, 12, 8]]) spike(c, X, Y, q, (d + k * 15) * z, L * z * (0.35 + a * 0.75), (q ? 2.4 : 3.6) * a * z, [W, B[1], B[2]]);
      if (k < 0.5) { const L = (big ? 17 : 11) * (1 - k); for (let i = -L; i <= L; i++) { const w = Math.max(1, R(3 * (1 - Math.abs(i) / L))); px(c, X + i - w / 2, Y - w / 2, w, w, W); if (Math.abs(i) < L * 0.55) px(c, X - w / 2, Y + i - w / 2, w, w, W); } }
    } else if (ty === 'pierce') {                            // 從另一頭穿出去
      for (const [q, L, w] of [[0, 34, 4.6], [-0.17, 23, 3], [0.17, 23, 3], [-0.42, 14, 2.4], [0.42, 14, 2.4]]) spike(c, X, Y, q, (4 + k * 13) * z, L * z * (0.4 + a * 0.7), w * a * z, [W, W, B[1], B[2]]);
      if (k > 0.1) ringP(c, X - 3, Y, (1.4 + k * 2.6) * z, (3 + k * 8) * z, 1, k < 0.4 ? W : B[1]); if (big) ringP(c, X + 9, Y, (2 + k * 3) * z, (4 + k * 7) * z, 1, B[2]);
    } else if (ty === 'blunt') {                             // 悶悶的一大塊：白星、震開的圈
      const r = (big ? 15 : 8.5) * (0.85 + k * 0.45); if (k < 0.45) { star(c, X, Y, 8, r + 2, r * 0.56 + 2, 0.2, OUT); star(c, X, Y, 8, r + 1, r * 0.56 + 1, 0.2, B[2]); star(c, X, Y, 8, r - 1, r * 0.5, 0.2, W); if (k > 0.2) star(c, X, Y, 8, r * 0.55, r * 0.3, 0.2, B[1]); }
      const q = (big ? 11 : 6) + (1 - a * a) * (big ? 23 : 8); if (big || k > 0.2) ringP(c, X, Y, q, q, big && k < 0.5 ? 2 : 1, k < 0.3 ? W : B[1]); for (let i = 0; i < (big ? 8 : 5); i++) { const d = i / (big ? 8 : 5) * TAU + 0.4; spike(c, X, Y, d, q + 1, (big ? 9 : 5) * a, 2.6 * a, [W, B[2]]); }
    } else {                                                 // 投：啪一下碎開
      const r = (big ? 11 : 7) * (0.9 + k * 0.3); if (k < 0.4) { star(c, X, Y, 6, r + 1, r * 0.5 + 1, 0.1, B[2]); star(c, X, Y, 6, r, r * 0.45, 0.1, W); } const q = 5 * z + (1 - a * a) * 8 * z; ringP(c, X, Y, q, q, 1, B[1]); for (let i = 0; i < 6; i++) { const d = i / 6 * TAU + 0.2, e = q * 1.15, s = R(3 * a); if (s) px(c, X + Math.cos(d) * e - s / 2, Y + Math.sin(d) * e - s / 2, s, s, i & 1 ? W : B[1]); }
    }
  }
  /* 碎屑往哪裡飛：斬沿著刀路、刺從背後穿出去、鈍往四周炸 */
  const spray = (mv, ang) => { const t = hitType(mv); return t === 'slash' ? [(travel(mv, ang) + ang * 1) / 2, 0.55] : t === 'pierce' ? [ang, 0.28] : [ang, 1.1]; };
  /* 被打中的瞬間先白一下，接著染上這一下的顏色退掉：不會整段頓幀都白成一片 */
  const white = e => e.flash > 0 && !(G.t - e.flT > 0.045);
  function hurtTint(e, t) { const u = (t - (e.flT === undefined ? -9 : e.flT) - 0.045) / 0.2; if (u < 0 || u >= 1 || !e.boss && e.flash <= -0.25) return null; return [e.kEl && e.kEl !== 'none' ? PAL[e.kEl][2] : '#ff5a3a', 0.46 * (1 - u)]; }

  /* ================= 地上留下的痕跡：直接印在房間的底圖上，不用每一格重畫 ================= */
  const okAt = (room, x, y) => x > 12 && y > 12 && x < room.W - 12 && y < room.H - 12 && !(room.pits || []).some(p => x > p.x - 8 && x < p.x + p.w + 8 && y > p.y - 4 && y < p.y + p.h + 8) && !room.lava.some(l => Math.hypot(l.x - x, l.y - y) < l.r + 10);
  function blot(room, x, y, col, s, al) {                    // 一小灘不規則的漬
    const c = room.cv.getContext('2d'), X = R(room.pxMx + x * K), Y = R(room.pxMy + y * K); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = al; c.fillStyle = col; const h = Math.max(1, R(s * 0.55)); for (let j = -h; j <= h; j++) { const w = Math.max(1, R(s * Math.sqrt(1 - (j / (h + 0.6)) ** 2) + rand(-0.8, 0.8))); c.fillRect(X - w, Y + j, w * 2 + 1, 1); } c.restore();
  }
  function stain(e, mv, ang, big, M, dead) {
    const room = G.room; if (!PX.on || !room || !room.cv || room.pxMx === undefined || (e.z || 0) > 12 || (room.stN = (room.stN || 0) + 1) > 420) return; const [a, sp] = spray(mv, ang), wet = M.k === 'drop' || M === JX.MT.scale || M === JX.MT.hide, n = dead ? 9 : big ? 5 : 2;
    for (let i = 0; i < n; i++) { const q = a + rand(-sp, sp), d = e.r * 0.6 + rand(6, big || dead ? 86 : 44), x = e.x + Math.cos(q) * d, y = e.y + Math.sin(q) * d * 0.8; if (!okAt(room, x, y)) continue; if (wet) blot(room, x, y, M.col[1], rand(0.6, big || dead ? 3.2 : 2), 0.5); else { const c = room.cv.getContext('2d'), X = R(room.pxMx + x * K), Y = R(room.pxMy + y * K); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 0.75; c.fillStyle = OUT; c.fillRect(X, Y + 1, 2, 1); c.fillStyle = pick(M.col); c.fillRect(X, Y, i % 3 ? 2 : 1, 1); c.restore(); } }
    if (dead && wet && okAt(room, e.x, e.y)) { blot(room, e.x + rand(-6, 6), e.y + rand(-3, 3), M.col[1], clamp(e.r * K * 0.9, 4, 13), 0.42); blot(room, e.x, e.y, M.col[2], clamp(e.r * K * 0.45, 2, 7), 0.25); }
  }

  /* ================= 聚焦：背景暗下去，只剩場上的人是亮的（處決、拼刀、最後一擊） ================= */
  let F = null; const focus = (dur, a) => { const on = F && G.t - F.t < F.dur * 0.8; if (on && F.a > a && G.t - F.t < F.dur * 0.6) return; F = { t: G.t, dur, a, on }; };
  function shade(c, t) { if (!F) return; const u = (t - F.t) / F.dur; if (u >= 1 || u < 0) { F = null; return; } const k = Math.min(1, F.on ? 1 : u * 9, (1 - u) * 4); c.globalAlpha = F.a * k; c.fillStyle = '#08060e'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.globalAlpha = 1; }

  /* 一般的粒子：跟角色同樣大小的方格，剛噴出來是白熱的，之後才變成自己的顏色 */
  function parts(c) { const w = c.canvas.width, h = c.canvas.height; for (const p of G.parts) { const k = p.t / p.life, [X, Y] = P2(p.x, p.y, p.z), s = Math.max(1, R(p.size * (1 - k * 0.6) * K * 1.55)); if (X < -4 || Y < -4 || X > w + 4 || Y > h + 4) continue; c.globalCompositeOperation = p.glow ? 'lighter' : 'source-over'; c.globalAlpha = 1 - k * k; c.fillStyle = p.glow && k < 0.16 ? '#ffffff' : p.color; const x = X - (s >> 1), y = Y - (s >> 1); if (s < 3) c.fillRect(x, y, s, s); else { c.fillRect(x + 1, y, s - 2, s); c.fillRect(x, y + 1, s, s - 2); if (!p.glow) { c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(x + 1, y + 1, 1, 1); } } } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }

  /* ================= 光影：場景本身暗一點，火把、熔岩、彈體、刀光、爆炸把周圍照亮 =================
     光的底圖是畫面的一半大小，格子釘在地上（鏡頭移動時不會閃），用「相乘」蓋上去；預警圈自己會發光，不會被壓暗 */
  let LC = null, lx = null, lbN = 0, LX = 0, LY = 0, LW = 0, LH = 0; const SC = 2, LB = {}, GLOW = [], AMB = ['#7e92a6', '#a0867c', '#8898be', '#988680'], CALM = '#bcbcc4';
  const lit = () => SAVE.light !== false && !G.slowGpu;       // 降到最低解析度還是慢的手機：自動不畫光影
  function blob(r, col) {                                    // 一圈一圈往外變暗的光
    r = clamp(R(r / 5) * 5, 5, 150); const id = r + col; let s = LB[id]; if (s) return s; if (++lbN > 150) { for (const k in LB) delete LB[k]; lbN = 0; }
    s = LB[id] = mk(r * 2, R(r * 1.72)); const x = s.getContext('2d'), h = s.height / 2, n = 8; x.fillStyle = col; for (let i = 0; i < n; i++) { const u = 1 - i / n; x.globalAlpha = 0.2; x.beginPath(); x.ellipse(r, h, r * u, h * u, 0, 0, TAU); x.fill(); } return s;
  }
  function lamp(x, y, z, r, col, k, glow) {                  // 世界座標、離地高度、半徑、顏色、強度；glow＝在光的中心再加一層亮暈
    if (k <= 0.02) return; const s = blob(r * K / SC, col), X = (PX.ox + x * K - LX) / SC, Y = (PX.oy + (y - (z || 0)) * K - LY) / SC, w = s.width / 2, h = s.height / 2; if (X < -w || Y < -h || X > LW + w || Y > LH + h) return;
    lx.globalAlpha = Math.min(1, k); lx.drawImage(s, R(X - w), R(Y - h)); if (glow) GLOW.push([s, X * SC + LX, Y * SC + LY, Math.min(1, k) * glow]);
  }
  const hexOf = c => typeof c === 'string' && c[0] === '#' && c.length === 7 ? c : '#ffd8a8';
  function teleLamp(q) {
    const k = clamp(q.t / q.delay, 0, 1), I = 0.3 + 0.4 * k, col = hexOf(q.color || '#ff5a4a'); if (q.type === 'circle' || q.type === 'ring') lamp(q.x, q.y, 0, q.r * 1.3 + 20, col, I);
    else if (q.type === 'cone') lamp(q.x + Math.cos(q.ang) * q.r * 0.55, q.y + Math.sin(q.ang) * q.r * 0.55, 0, q.r * 0.85 + 20, col, I); else if (q.type === 'line') { const L = Math.min(q.len, 900), n = Math.max(1, Math.min(6, Math.ceil(L / 150))); for (let i = 0; i < n; i++) lamp(q.x + Math.cos(q.ang) * L * (i + 0.5) / n, q.y + Math.sin(q.ang) * L * (i + 0.5) / n, 0, Math.max(q.w * 0.7, L / n * 0.7) + 24, col, I); }
  }
  function light(c, t) {
    const room = G.room, P = G.P; if (!room || !lit() || room.q && room.q.fires && !room.cleared) return; const W = c.canvas.width, H = c.canvas.height, w = Math.ceil(W / SC) + 2, h = Math.ceil(H / SC) + 2; if (!LC || LW !== w || LH !== h) { LC = mk(w, h); lx = LC.getContext('2d'); LW = w; LH = h; }
    LX = ((PX.ox % SC) + SC) % SC - SC; LY = ((PX.oy % SC) + SC) % SC - SC; GLOW.length = 0; const pal = roomPal(room), b = room.biome, calm = !G.enemies.some(e => !e.passive && !e.dead) && room.type !== 'boss', aT = calm ? 1 : room.type === 'boss' ? 0.4 : 0, am = room._am = lerp(room._am === undefined ? aT : room._am, aT, 0.04);   // 沒有敵人的時候亮一點
    lx.globalCompositeOperation = 'source-over'; lx.globalAlpha = 1; lx.fillStyle = room.amb || mixHex(AMB[b] || AMB[0], CALM, am * 0.8); lx.fillRect(0, 0, w, h); lx.globalCompositeOperation = 'lighter';
    const fl = i => 0.9 + 0.1 * Math.sin(t * 11 + i * 2.1) * Math.sin(t * 7.3 + i);
    const el = P.slots.attack ? P.slots.attack.def.god : null; if (!P.dead) { lamp(P.x, P.y, 14, 235, '#ffeed6', 0.72); if (el && P.swingT > 0) lamp(P.x + Math.cos(P.aim) * 50, P.y + Math.sin(P.aim) * 50, 14, 130, PAL[el][2], 0.4 * P.swingT); }
    room.torches.forEach((q, i) => q.wall === 'y' ? lamp(q.p, 10, 20, 230 * fl(i), pal.glow, 0.72, 0.13) : lamp(6, q.p, 10, 230 * fl(i), pal.glow, 0.72, 0.13));
    for (const l of room.lava) lamp(l.x, l.y, 0, l.r + 120, '#ff8a3a', 0.6 * fl(l.x), 0.12); for (const d of room.doors) if (d.open && d.glow > 0.05) { const col = hexOf(d.reward ? rewardColor(d.reward) : pal.trim); d.wall === 'y' ? lamp(d.p, 14, 0, 170, col, 0.6 * d.glow, 0.1) : lamp(14, d.p, 0, 170, col, 0.6 * d.glow, 0.1); }
    for (const o of room.objs) if (o.x !== undefined && o.kind !== 'npctalk' && !o.used) lamp(o.x, o.y, 10, 120, '#ffe8c0', 0.42); if (room.pickup) lamp(room.pickup.x, room.pickup.y, 20, 170, '#ffe6b0', 0.6, 0.1); if (room.lights) room.lights.forEach((q, i) => lamp(q.x, q.y, q.z, q.r * (0.95 + 0.05 * fl(i)), q.col, q.k * fl(i), q.glow));
    for (const e of G.enemies) { if (e.dead || e.hidden || e.state === 'spawn') continue; if (e.boss) { const h = Math.min(PX.top(e), 300); lamp(e.x, e.y - (e.alt || 0), h * 0.42, Math.max(e.r * 3 + 90, h * 1.15), mixHex(hexOf(BFX.elOf(e).glow), '#ffffff', 0.62), 0.62); } else if (e.mini || e.elite) lamp(e.x, e.y, e.r * 0.8, e.r * 2.6 + 80, mixHex(hexOf(BFX.elOf(e).glow), '#ffffff', 0.4), 0.46); else lamp(e.x, e.y, 16, 78, '#ffffff', e.anim === 'windup' ? 0.42 : 0.24); }   // 敵人身上都留一點光，不會躲在暗處看不見
    let n = 0; for (const q of G.teles) if (q.from === 'e' && !q.done && !q.cancel && !q.visual && ++n < 16) teleLamp(q); n = 0; for (const z of G.zones) if (++n < 12) lamp(z.x, z.y, 0, z.r * 1.3 + 40, z.kind === 'lava' ? '#ff8a3a' : z.kind === 'bog' ? '#8fc0a0' : hexOf(z.color || (z.from === 'p' ? '#c86a8a' : '#9ad0ff')), 0.5 * Math.min(1, (z.dur - z.t) * 2), z.kind === 'lava' ? 0.1 : 0);
    PET.lights(lamp); n = 0; for (const p of G.projs) if (++n < 26) lamp(p.x, p.y, p.z || 20, 62 + (p.r || 8) * 3.2, hexOf(p.color), 0.55, 0.12);
    for (const s of G.slashes) { const k = s.t / s.dur, q = s.arc >= TAU - 0.1 ? 0 : s.range * (s.beam ? 0.5 : 0.55); lamp(s.x + Math.cos(s.ang) * q, s.y + Math.sin(s.ang) * q, 14, s.range * (s.beam ? 0.7 : 1.1) + 40, s.hero ? s.el && s.el !== 'none' ? PAL[s.el][1] : '#fff0cc' : hexOf(s.color), (s.hero ? 0.6 : 0.5) * (1 - k), 0.1); }
    for (const q of G.hits) { const k = q.t / q.dur; lamp(q.x, q.y, 24, q.big ? 200 : 110, q.el && q.el !== 'none' ? PAL[q.el][1] : '#fff6e0', (q.big ? 0.8 : 0.45) * (1 - k), q.big ? 0.16 : 0.08); }
    for (const q of G.booms || []) if (q.t < 0.45) lamp(q.x, q.y, 10, q.r * 2 + 60, hexOf(q.color), 0.95 * (1 - q.t / 0.45), 0.2); for (const q of G.bolts) lamp(q.x, q.y, 20, 220, '#fff2a0', 0.8 * (1 - q.t / 0.22), 0.2); for (const m of G.meteors || []) lamp(m.x, m.y, 0, 90 + 130 * m.t / m.dur, '#ff9a4a', 0.6, 0.1);
    for (const a of G.acts) if (a.lt && a.t > 0) { const q = a.lt(a); if (q) lamp(q[0], q[1], q[2], q[3], q[4], q[5], q[6] || 0.12); } if (P.chg && P._tip) lamp(P.x, P.y, 20, 110 + 130 * Math.min(1, P.chg.k), el ? PAL[el][1] : '#ffe9a8', 0.3 + 0.45 * Math.min(1, P.chg.k), 0.12);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.globalCompositeOperation = 'multiply'; c.drawImage(LC, LX, LY, w * SC, h * SC); c.globalCompositeOperation = 'lighter'; for (const [s, X, Y, k] of GLOW) { c.globalAlpha = k; c.drawImage(s, R(X - s.width * SC / 2), R(Y - s.height * SC / 2), s.width * SC, s.height * SC); } c.restore(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }

  return { parts, focus, shade, light, lit, lamp, hitType, travel, shape, spray, white, hurtTint, stain, blot, okAt, ext, rot, spearRot, push, stretch, pose, body, lean, step, HIT, biome, DUST };
})();
