'use strict';
/* ===== HADIS 彼世歸途 — 六種新流派的效果與畫面 =====
   毒釜（凱麗德溫）：毒一層一層疊，每半秒扣一次血；疊得越高，身上冒的泡越多
   獸群（科爾努諾斯）：狼靈會自己跑去咬人，鹿靈往前衝撞
   金鍊（奧格瑪）：把敵人鎖在一起，打一個、其他的也痛；沒有同伴可鎖時自己多受傷
   月輪（阿麗安蘿德）：銀輪繞著主角轉，碰到就割一下
   銀盾（努阿達）：打出來的盾先替你挨打；被打穿後要隔六秒才長得回來
   迷心（安格斯）：心軟的敵人打人不痛，被迷住的會去打自己人
   資料在 newgods.js；掛勾散在 game.js、enemies.js、juice.js、pixel.js 裡，全都叫 DV.xxx */
const DV = (function () {
  const R = Math.round, K = PX.K, C = g => GODS[g].color, OUT = '#15101c', PAL = HFX.PAL;
  const P2 = (x, y, z) => [PX.ox + R(x * K), PX.oy + R((y - (z || 0)) * K)], px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), w, h); };
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, easeO = k => 1 - (1 - k) * (1 - k);
  const add = c => { c.globalCompositeOperation = 'lighter'; }, nor = c => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
  const alive = e => e && !e.dead && e.state !== 'spawn' && !e.passive, big = e => e.boss || e.mini;
  const around = (o, r, skip) => G.enemies.filter(e => alive(e) && e !== skip && dist(e, o) < r + e.r);
  const cd = (P, k, t) => { const q = P._dv || (P._dv = {}); if (q[k] > G.t) return false; q[k] = G.t + t; return true; };

  /* ================= 毒釜 ================= */
  const pv = () => Math.max(2.2, bv('cw_atk'));              // 每一層每秒的傷害：沒有拿攻擊祝福時用基本值
  function poison(e, n) { if (!alive(e)) return; const q = e.psn || (e.psn = { n: 0, acc: 0.3 }); q.n = Math.min(10, q.n + n); q.t = 5; if (PX.on && G.bits.length < 260) for (let i = 0; i < Math.min(4, n + 1); i++) BFX.bit({ k: 'drop', x: e.x + rand(-e.r, e.r) * 0.6, y: e.y, z: rand(10, 40), vx: rand(-60, 60), vy: rand(-40, 40), vz: rand(60, 180), g: 700, s: 2, col: pick(PAL.cerridwen.slice(1, 4)), l: 0.6 }); }
  function pool(x, y, r, dur, tick, dmg, n) {                // 地上的一灘毒
    G.zones.push({ from: 'p', kind: 'brew', x, y, r, dur, t: 0, tick, acc: tick * 0.7, hit: e => { hitEnemy(e, dmg, null, { color: C('cerridwen'), ang: rand(TAU), soft: true }); poison(e, n); } }); if (!PX.on) return;
    const sd = rand(99); BFX.act({ x, y, ground: true, dur, draw(c, k, q) { const [X, Y] = P2(x, y), al = Math.min(1, q.t * 6, (dur - q.t) * 3), a = r * K, b = a * 0.62, t = q.t, L = PAL.cerridwen; c.globalAlpha = 0.85 * al; for (const [m, col] of [[1.06, L[4]], [0.98, L[3]], [0.84, L[2]]]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 20; i++) { const h = i / 20 * TAU, w = m * (0.94 + 0.07 * Math.sin(h * 3 + sd) + 0.04 * Math.sin(h * 5 + t * 3 + sd)); c.lineTo(X + Math.cos(h) * a * w, Y + Math.sin(h) * b * w); } c.fill(); } c.globalAlpha = al; for (let i = 0; i < 6; i++) { const u = (t * 0.9 + hash(sd + i) * 3) % 1, h = hash(sd + i * 7) * TAU, d = hash(sd + i * 3) * 0.7, bx = X + Math.cos(h) * a * d, by = Y + Math.sin(h) * b * d, z = 1 + R(u * 2.4); if (u < 0.8) { px(c, bx - z, by - z - 1, z * 2 + 1, z * 2, L[1]); px(c, bx - z + 1, by - z, z * 2 - 1, z * 2 - 2, L[2]); px(c, bx - z + 1, by - z, 1, 1, L[0]); } else { px(c, bx - 4, by - 4, 1, 1, L[1]); px(c, bx + 4, by - 3, 1, 1, L[1]); px(c, bx, by - 6, 1, 1, L[0]); } } c.globalAlpha = 1; } });
  }
  function cauldronPop(p) {                                  // 大釜砸破：範圍傷害、四層毒，留下一灘
    const x = p.x, y = p.y, r = 125; for (const e of around(p, r)) { hitEnemy(e, p.dmg, null, { color: C('cerridwen'), ang: Math.atan2(e.y - y, e.x - x), kb: 160, final: true }); poison(e, 4); }
    pool(x, y, 92, 3.2, 0.6, 4, 1); ringFx(x, y, r, C('cerridwen'), 0.4, true); shake(7); Sfx.at('pot', p, 1); Sfx.at('squelch', p, 1.1); if (!PX.on) return; BFX.dustWave(x, y, r, HFX.GE.cerridwen, 0.4); BFX.extra(x, y, 60, 14, HFX.GE.cerridwen); BFX.debris(x, y, 7, { rock: ['#3a3440', '#5a5264', '#1c1822'] }, 0.9); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; BFX.spike(x + Math.cos(a) * 62, y + Math.sin(a) * 62, rand(16, 26), HFX.GE.cerridwen, 0.04, 0.4, 0); }
  }
  function burstBrew(e) { const v = bv('cw_burst'), n = Math.ceil(e.psn.n / 2), at = { x: e.x, y: e.y }; after(0.08, () => { ringFx(at.x, at.y, 135, C('cerridwen'), 0.35, true); Sfx.at('bubble', at, 1.2); if (PX.on) { BFX.extra(at.x, at.y, 30, 12, HFX.GE.cerridwen); HFX.stamp(at.x, at.y, 'cerridwen', 1.1); } for (const o of around(at, 135)) { damageEnemy(o, v, { color: C('cerridwen'), ang: angTo(at, o), kb: 120 }); poison(o, n); } }); }

  /* ================= 獸群 ================= */
  const beastV = v => v * (1 + bv('cn_pack') / 100), beastSp = () => bv('du_hunt') ? 1.4 : 1;
  function bite(o, e, v) { if (!alive(e)) return; hitEnemy(e, beastV(v), null, { color: C('cernunnos'), ang: o.a, kb: 110, chill: bv('du_whitewolf') ? 2 : 0 }); Sfx.at('bite', e, 0.8); }
  function beast(kind, x, y, dur) {                          // 靈獸：畫的時候借用敵人的動物造型，染成半透明的金褐色
    const white = bv('du_whitewolf'), g = { kind, def: { color: C('cernunnos') }, t: rand(9), facing: 0, phase: 0, anim: null, moving: true, mode: 'dir', dashing: true, hp: 1, maxHp: 1, armor: 0, alpha: 1, r: 15, state: 'active', kx: 0, ky: 0, flash: 0, chill: 0, trail: null, tintX: white ? ['#d8f4ff', 0.5] : ['#ffc860', 0.2] };
    const o = { x, y, dur, g, a: 0, hop: 0, draw(c, k, q) { const al = Math.min(1, q.t * 7, (q.dur - q.t) * 6), t = q.t, B = white ? PAL.cailleach : PAL.cernunnos; g.t += 0; g.x = q.x; g.y = q.y; g.facing = q.a; g.alpha = 0.92 * al; g.z = 0; const [X, Y] = P2(q.x, q.y); add(c); c.globalAlpha = 0.16 * al; c.fillStyle = B[2]; c.beginPath(); c.ellipse(X, Y - 6, kind === 'stag' ? 19 : 14, kind === 'stag' ? 13 : 9, 0, 0, TAU); c.fill(); nor(c); c.save(); if (q.hop) c.translate(0, -R(q.hop)); PX.drawEnemy(c, g, G.t); c.restore(); c.globalAlpha = 1; } };
    return BFX.act(o);
  }
  const trailBit = (q, dt) => { q.em = (q.em || 0) + dt; if (q.em > 0.045 && G.bits.length < 260) { q.em = 0; BFX.bit({ k: 'petal', x: q.x + rand(-8, 8), y: q.y, z: rand(4, 26), vx: rand(-20, 20), vy: rand(-20, 20), vz: rand(10, 50), g: 60, dr: 2, s: 2, col: pick(bv('du_whitewolf') ? ['#ffffff', '#bfe8ff'] : ['#f0dca8', '#c8a06a', '#7ac06a']), l: rand(0.35, 0.7), p: rand(9) }); } };
  function wolf(x, y, tg, v) {                               // 一頭狼靈：跳出來、追上去、咬、消失
    if (!PX.on) { const e = alive(tg) ? tg : nearestEnemy({ x, y }, 600); if (e) after(0.25, () => bite({ a: angTo({ x, y }, e) }, e, v)); return; }
    let left = bv('du_hunt') ? 2 : 1, seen = new Set(), pause = 0; const sp = 620 * beastSp(); Sfx.at('growl', { x, y }, 0.45);
    const o = beast('wolf', x, y, 2.2); o.a = tg ? angTo(o, tg) : G.P.aim; o.upd = (q, dt) => { q.x += 0; trailBit(q, dt); if (q.end) { q.x += Math.cos(q.a) * 240 * dt; q.y += Math.sin(q.a) * 240 * dt; q.hop = Math.max(0, q.hop - 90 * dt); return; } if (pause > 0) { pause -= dt; q.x += Math.cos(q.a) * 90 * dt; q.y += Math.sin(q.a) * 90 * dt; q.hop = Math.max(0, q.hop - 60 * dt); return; }
      if (!alive(tg)) { tg = nearestEnemy(q, 620, seen) || nearestEnemy(q, 620); if (!tg) { q.end = true; q.dur = Math.min(q.dur, q.t + 0.25); return; } } const e = bodyOf(tg) ? nearPart(q, tg) : tg, d = dist(q, e) - e.r; q.a = angTo(q, e); const s = sp * Math.min(1, 0.35 + q.t * 3); q.x += Math.cos(q.a) * s * dt; q.y += Math.sin(q.a) * s * dt; q.hop = d < 70 ? Math.min(9, q.hop + 70 * dt) : Math.abs(Math.sin(q.t * 13)) * 3;
      if (d < 14) { bite(q, tg, v); left--; seen.add(tg); if (left > 0) { pause = 0.22; const n = nearestEnemy(q, 420, seen); if (n) tg = n; } else { q.end = true; q.dur = q.t + 0.22; } } };
  }
  function pack(v, n, dur) {                                 // 獸角號：陪在身邊的狼，咬一口、退兩步、再上
    for (let i = 0; i < n; i++) { const P = G.P, a0 = i / n * TAU + rand(1), o = beast('wolf', P.x + Math.cos(a0) * 50, P.y + Math.sin(a0) * 50, dur); let rest = 0.1 + i * 0.2, tg = null; o.pk = true; burst(o.x, o.y, 8, C('cernunnos'));
      o.upd = (q, dt) => { trailBit(q, dt * 0.6); rest -= dt; if (!alive(tg)) tg = nearestEnemy(G.P, 520); const sp = 560 * beastSp(); if (!tg) { const X = G.P.x + Math.cos(a0 + q.t) * 62, Y = G.P.y + Math.sin(a0 + q.t) * 46, d = Math.hypot(X - q.x, Y - q.y); if (d > 12) { q.a = Math.atan2(Y - q.y, X - q.x); const s = Math.min(sp, d * 5); q.x += Math.cos(q.a) * s * dt; q.y += Math.sin(q.a) * s * dt; q.g.moving = true; } else q.g.moving = false; q.hop = 0; return; }
        q.g.moving = true; const e = bodyOf(tg) ? nearPart(q, tg) : tg, d = dist(q, e) - e.r; if (rest > 0) { const s = d < 90 ? -180 : 60; const a = angTo(q, e) + (i ? 0.9 : -0.9); q.x += Math.cos(a) * s * dt; q.y += Math.sin(a) * s * dt; q.a = angTo(q, e); q.hop = 0; return; }
        q.a = angTo(q, e); q.x += Math.cos(q.a) * sp * dt; q.y += Math.sin(q.a) * sp * dt; q.hop = d < 70 ? Math.min(9, q.hop + 70 * dt) : 0; if (d < 14) { bite(q, tg, v); if (bv('du_hunt')) after(0.16, () => bite(q, tg, v)); rest = 0.9; } }; }
  }
  function stag(P, a, v) {                                   // 鹿靈：低頭往前衝，沿路撞飛
    Sfx.at('hoof', P, 0.9); const hit = new Set(), sp = 780 * beastSp(); if (!PX.on) { for (const e of G.enemies) if (alive(e) && inLine(P.x, P.y, a, 460, 90, e)) hitEnemy(e, beastV(v), null, { color: C('cernunnos'), ang: a, kb: 520 }); return; }
    const o = beast('stag', P.x + Math.cos(a) * 24, P.y + Math.sin(a) * 24, 0.62); o.a = a; o.upd = (q, dt) => { trailBit(q, dt * 1.6); q.x += Math.cos(a) * sp * dt; q.y += Math.sin(a) * sp * dt; q.hop = Math.abs(Math.sin(q.t * 11)) * 4; for (const e of G.enemies) if (alive(e) && !hit.has(e) && hitCircles(e).some(s => dist(s, q) < s.r + 34)) { hit.add(e); hitEnemy(e, beastV(v), null, { color: C('cernunnos'), ang: a, kb: 520, final: true, chill: bv('du_whitewolf') ? 2 : 0 }); if (bv('du_hunt')) after(0.12, () => { if (alive(e)) hitEnemy(e, beastV(v) * 0.6, null, { color: C('cernunnos'), ang: a, kb: 60 }); }); shake(4); } };
  }

  /* ================= 金鍊 ================= */
  const linked = e => e.lk && e.lk.t > G.t, mates = e => linked(e) ? e.lk.s.filter(o => o !== e && alive(o)) : [];
  function link(list, dur) {                                 // 把一群敵人鎖進同一條鍊子；原本就鎖著的，整條接起來
    const S = new Set(); for (const e of list) if (alive(e)) { S.add(e); for (const o of mates(e)) S.add(o); } if (!S.size) return; const s = [...S].slice(0, 6), L = { s, t: G.t + dur, t0: G.t }, fresh = s.some(e => !linked(e)); for (const e of s) e.lk = L; if (fresh && cd(G.P, 'chain', 0.25)) Sfx.at('chain', s[0], 0.6);
  }
  function linkNear(e, n, dur) { const L = [e]; const near = around(e, 320, e).sort((a, b) => dist(a, e) - dist(b, e)); for (const o of near) { if (L.length > n) break; L.push(o); } link(L, dur); }
  const share = () => 0.25 + bv('og_share') / 100;
  function storm(e, d) { for (const o of mates(e)) { G.bolts.push({ x: o.x, y: o.y, t: 0, fx: e.x, fy: e.y }); damageEnemy(o, d, { color: C('taranis'), lnk: true }); } }

  /* ================= 月輪 ================= */
  const spin = () => 1 + bv('ar_tide') / 100;
  function moonAdd(v, dur) { const P = G.P, L = P.moons || (P.moons = []); L.push({ v, t: dur, k: 0 }); while (L.length > 5) L.shift(); if (cd(P, 'moonS', 0.2)) Sfx.at('silver', P, 0.6); }
  function moonList(P) {                                     // 現在繞著的每一枚：常月、銀王之月、暫時召來的
    const L = [], m = bv('ar_moon'), base = Math.max(m, bv('ar_dash'), bv('ar_cast'), 9); if (m) L.push({ v: m }); if (bv('du_kingmoon') && P.sh > 0) L.push({ v: base }, { v: base }); for (const q of P.moons || []) L.push(q); return L.slice(0, 8);
  }
  const moonAt = (P, i, n) => { const a = (P._ma || 0) + i / n * TAU; return { x: P.x + Math.cos(a) * 88, y: P.y + Math.sin(a) * 88, a }; };
  function moons(dt) {
    const P = G.P; for (const q of P.moons || []) q.t -= dt; if (P.moons) P.moons = P.moons.filter(q => q.t > 0); P._ma = (P._ma || 0) + dt * 3.5 * spin(); const L = moonList(P), n = L.length; P._mn = n; if (!n || P.dead) return;
    const T = P._mh || (P._mh = new Map()); for (const [e, t] of T) if (t < G.t || e.dead) T.delete(e); for (let i = 0; i < n; i++) { const m = moonAt(P, i, n); for (const e of G.enemies) if (alive(e) && !T.has(e) && hitCircles(e).some(s => dist(s, m) < s.r + 17)) { T.set(e, G.t + 0.38 / spin()); hitEnemy(e, L[i].v * spin(), null, { color: C('arianrhod'), ang: m.a + Math.PI / 2, soft: true, crit: bv('du_sunmoon') ? 0.25 : 0 }); Sfx.at('silver', e, 0.35); } }
  }
  function moonThrow(a, v) {                                 // 甩出去、會飛回來的一枚
    fireP(a, 700, v * spin(), null, { kind: 'moon', color: C('arianrhod'), pierce: 99, thru: true, life: 1.5, r: 13, soft: true, crit: bv('du_sunmoon') ? 0.25 : 0, upd(p, dt) { if (p.t < 0.3) { p.vx *= Math.exp(-3.2 * dt); p.vy *= Math.exp(-3.2 * dt); return; } if (!p.bk) { p.bk = true; p.hit = new Set(); } const b = angTo(p, G.P), s = Math.min(900, 200 + (p.t - 0.3) * 2200); p.vx = Math.cos(b) * s; p.vy = Math.sin(b) * s; if (dist(p, G.P) < 26) p.life = 0; } });
  }

  /* ================= 銀盾 ================= */
  const cap = () => 10 + bv('nu_king');
  function shield(n) { const P = G.P; if (!P || P.dead || P.shB > G.t) return; const was = P.sh || 0; P.sh = Math.min(cap(), was + n); P.shT = G.t; if (P.sh > was && was <= 0) { Sfx.at('ward', P, 0.6); ringFx(P.x, P.y, 60, C('nuada'), 0.25); } }
  function block(dmg, src, quiet) {                          // 回傳還剩多少傷害要由血量承受
    const P = G.P; if (!(P.sh > 0)) return dmg; const a = Math.min(Math.ceil(P.sh), dmg); P.sh = Math.max(0, P.sh - a); P.shH = G.t; P.shA = src ? angTo(P, src) : null; const left = dmg - a; floatText(P.x, P.y - 20, '盾 -' + a, '#d4deea'); Sfx.at(P.sh > 0 ? 'shellhit' : 'shell', P, 1); if (!quiet) buzz(14);
    if (P.sh <= 0) { P.sh = 0; P.shB = G.t + 6; burst(P.x, P.y, 18, '#ffffff', { s1: 320 }); if (PX.on) for (let i = 0; i < 10; i++) { const q = i / 10 * TAU; BFX.bit({ k: 'glass', x: P.x + Math.cos(q) * 24, y: P.y + Math.sin(q) * 24, z: rand(10, 50), vx: Math.cos(q) * rand(120, 300), vy: Math.sin(q) * rand(120, 300), vz: rand(80, 260), g: 900, s: 3, col: pick(['#ffffff', '#d4deea', '#8c98ac']), l: rand(0.5, 1), p: rand(9) }); } const v = bv('nu_ret'); if (v) { for (const e of around(P, 175)) hitEnemy(e, v, null, { color: C('nuada'), ang: angTo(P, e), kb: 520, final: true }); ringFx(P.x, P.y, 175, C('nuada'), 0.4, true); if (PX.on) { BFX.dustWave(P.x, P.y, 175, HFX.GE.nuada, 0.4); HFX.stamp(P.x, P.y, 'nuada', 1.8); } shake(9); Sfx.play('explode'); } }
    if (!left) { P.inv = Math.max(P.inv, quiet ? 0.25 : 0.45); if (!quiet) shake(4); } return left;
  }
  function verdict(a, v) {                                   // 王之裁決：一道巨大的銀光從天上劈下來
    const P = G.P, L = 350, W = 96, d = v + 2 * Math.floor(P.sh || 0), x = P.x, y = P.y; Sfx.play('whoosh'); if (PX.on) blade(x, y, a, L);
    after(0.17, () => { if (P.dead) return; for (const e of G.enemies) if (alive(e) && hitCircles(e).some(s => inLine(x, y, a, L, W, s))) { hitEnemy(e, d, null, { color: C('nuada'), ang: a, kb: 300, final: true, mv: 'smash' }); cutMark(e, a, 'ray', '#ffffff', true, 'nuada'); } shake(12); kick(a, 12); Sfx.play('cleave'); Sfx.at('greatsword', P, 1); if (!PX.on) return; for (let i = 1; i <= 7; i++) { const X = x + Math.cos(a) * L * i / 7, Y = y + Math.sin(a) * L * i / 7; BFX.spike(X, Y, 15 + i * 2, HFX.GE.nuada, i * 0.018, 0.42, Math.cos(a) * 0.5); if (i % 2) BFX.debris(X, Y, 3, HFX.GE.nuada, 0.9, a, 1.2); } BFX.scar(x + Math.cos(a) * 20, y + Math.sin(a) * 20, HFX.GE.nuada, { type: 'line', len: L, w: 60, ang: a, dur: 1.4, hot: 1 }); BFX.dustWave(x + Math.cos(a) * L * 0.75, y + Math.sin(a) * L * 0.75, 90, HFX.GE.nuada, 0.35); });
  }
  function blade(x, y, a, L) {                               // 舉起、劈下、留在地上一瞬間的光刃
    BFX.act({ x, y: y + 400, dur: 0.42, draw(c, k, q) { const [X, Y] = P2(x, y, 10), dir = Math.cos(a) >= 0 ? 1 : -1, u = Math.min(1, q.t / 0.17), an = q.t < 0.17 ? lerp(-Math.PI / 2 - dir * 0.7, dir > 0 ? a : (a < 0 ? a : a - TAU), u * u * u) : a, al = q.t < 0.2 ? Math.min(1, q.t * 14) : Math.max(0, 1 - (q.t - 0.2) / 0.22), n = L * K, B = PAL.nuada; c.save(); c.translate(X, Y); c.rotate(an); c.globalAlpha = al; for (const [w, col, h] of [[13, B[3], 0.35], [9, B[2], 0.8], [5, B[1], 1], [2, '#ffffff', 1]]) { c.globalAlpha = al * h; c.fillStyle = col; const ww = w * (q.t > 0.2 ? al : 1); for (let i = 0; i < 12; i++) { const s = i / 12, z = Math.max(1, R(ww * (s > 0.8 ? (1 - s) * 5 : 1))); c.fillRect(R(12 + n * s), -z >> 1, Math.ceil(n / 12) + 1, z); } } c.globalAlpha = al; c.fillStyle = '#c9973a'; c.fillRect(8, -9, 4, 18); c.fillStyle = '#ffe29a'; c.fillRect(8, -9, 1, 18); c.fillStyle = '#5a3a22'; c.fillRect(0, -2, 8, 4); c.restore(); c.globalAlpha = 1; } });
  }

  /* ================= 迷心 ================= */
  const soft = e => e.wkT > G.t || e.chmT > G.t;
  function weak(e, t) { if (!alive(e)) return; if (!(e.wkT > G.t)) hearts(e, 2); e.wkT = Math.max(e.wkT || 0, G.t + t); }
  function hearts(e, n) { if (!PX.on || G.bits.length > 260) return; for (let i = 0; i < n; i++) BFX.act({ x: e.x + rand(-e.r, e.r) * 0.8, y: e.y + 2, dur: rand(0.6, 0.95), vz: rand(26, 44), draw(c, k, q) { const [X, Y] = P2(q.x, q.y, 34 + e.r * 0.6 + q.t * q.vz); c.globalAlpha = Math.min(1, (1 - k) * 2.4); heart(c, X + Math.sin(q.t * 7) * 2, Y, k < 0.25 ? 1 : 2); c.globalAlpha = 1; } }); }
  function heart(c, X, Y, s, dark) { X = R(X); Y = R(Y); const B = PAL.aengus, a = dark ? '#8a3a62' : B[2], h = dark ? '#c87aa0' : '#ffffff'; if (s < 2) { px(c, X - 1, Y - 1, 1, 1, a); px(c, X + 1, Y - 1, 1, 1, a); px(c, X - 1, Y, 3, 1, a); px(c, X, Y + 1, 1, 1, a); return; } px(c, X - 4, Y - 3, 9, 5, OUT); px(c, X - 3, Y + 1, 7, 2, OUT); px(c, X - 2, Y + 2, 5, 2, OUT); px(c, X - 1, Y + 3, 3, 2, OUT); px(c, X, Y - 3, 1, 1, OUT); px(c, X - 3, Y - 2, 3, 3, a); px(c, X + 1, Y - 2, 3, 3, a); px(c, X - 3, Y - 1, 7, 2, a); px(c, X - 2, Y + 1, 5, 1, a); px(c, X - 1, Y + 2, 3, 1, a); px(c, X, Y + 3, 1, 1, a); px(c, X - 2, Y - 2, 1, 1, h); px(c, X + 2, Y + 1, 1, 1, B[3]); }
  function charm(e, t, sub) {
    if (!alive(e)) return; if (big(e)) { weak(e, 4); return; } if (e.chmC > G.t) { weak(e, 2.5); return; } if (e.elite) t *= 0.6;
    stagger(e, 0.12, true); e.chmT = G.t + t; e.chmC = G.t + t + 4; e.chmA = 0.3; e.alpha = 1; if (e.inv > 0) e.inv = 0; e.dashing = false; hearts(e, 4); floatText(e.x, e.y - 40, '迷住了', '#ff9ac8', true); Sfx.at('sing', e, 0.7); if (!sub && bv('du_heartlock')) for (const o of mates(e)) charm(o, t, true);
  }
  function heartbreak(e) { const v = bv('ao_break'); if (!v || e.brkT === G.t) return; e.brkT = G.t; const at = { x: e.x, y: e.y }; after(0.05, () => { ringFx(at.x, at.y, 140, C('aengus'), 0.35, true); Sfx.at('glass', at, 0.8); if (PX.on) BFX.extra(at.x, at.y, 26, 14, HFX.GE.aengus); for (const o of around(at, 140, e)) damageEnemy(o, v, { color: C('aengus'), ang: angTo(at, o), kb: 140 }); }); }
  function charmed(e, slow) {                                // 被迷住的敵人：找最近的同伴去打；沒有同伴就只是發呆
    const tg = around(e, 900, e).filter(o => !(o.chmT > G.t) && !(o.inv > 0)).sort((a, b) => dist(a, e) - dist(b, e))[0]; e.contact = 0; e.mode = 'still'; if (e.anim === 'hurt') e.anim = null; if (!tg) { e.anim = null; e.facing = angTo(e, G.P); return [0, 0]; }
    const a = angTo(e, tg), d = dist(e, tg) - e.r - tg.r; e.facing = a; if (d > 16) { e.anim = null; const s = Math.max(130, e.speed) * 1.15 * slow; return [Math.cos(a) * s, Math.sin(a) * s]; }
    if (G.t > (e.chmN || 0)) { e.chmN = G.t + 0.75; e.anim = 'windup'; after(0.22, () => { if (e.dead || !(e.chmT > G.t)) return; e.anim = 'strike'; if (alive(tg)) { damageEnemy(tg, Math.max(20, e.maxHp * 0.16), { color: C('aengus'), ang: a, kb: 220, stagger: true, hit: true, mv: 'jab' }); hearts(tg, 1); } after(0.16, () => { if (!e.dead && e.anim === 'strike') e.anim = null; }); }); } return [0, 0];
  }
  function bird(a, v) { fireP(a, rand(330, 420), v, null, { kind: 'kiss', homing: 6.5, color: C('aengus'), life: 2.6, r: 10, thru: false, onHit: e => weak(e, 4), sd: rand(9) }); }

  /* ================= 掛勾：打中敵人 ================= */
  function pre(e, slot, g, v, o) {                           // 傷害加成、暴擊、擊退
    const P = G.P; let m = 0, c = 0, kb = 0; if (g === 'cerridwen') poison(e, slot === 'attack' ? 1 : 3);   // 毒先上身：這一下就打倒的，也會沸騰 if (g === 'cerridwen' && slot === 'special' || g === 'ogma') m += v / 100; else if (g === 'nuada') m += slot === 'attack' ? (P.sh > 0 ? v / 100 : 0) : 0.2; else if (g === 'aengus' && slot === 'attack') m += v / 100;
    if (e.psn) m += e.psn.n * bv('cw_brew') / 100; if (soft(e)) m += bv('ao_swan') / 100; return [m, c, kb];
  }
  function post(e, slot, g, v, crit, o) {
    const P = G.P, at = slot === 'attack';
    if (g === 'cernunnos') { if (at && (P.cnN = (P.cnN || 0) + 1) % 4 === 0) { const a = angTo(P, e) + Math.PI + rand(-0.9, 0.9); wolf(P.x + Math.cos(a) * 60, P.y + Math.sin(a) * 60, e, v); } }
    else if (g === 'ogma') linkNear(e, at ? 1 : 3, at ? 3 : 4);
    else if (g === 'arianrhod') { if (at && (P.arN = (P.arN || 0) + 1) % 3 === 0 && !P.dead) moonThrow(angTo(P, e), v); }
    else if (g === 'nuada') { if (!at) shield(v); else if (cd(P, 'nuA', 0.6)) shield(1); }
    else if (g === 'aengus') { if (at) weak(e, 2.5); else if (Math.random() * 100 < v) charm(e, 3); else weak(e, 2.5); }
    if (crit && bv('du_skyspear') && cd(P, 'sky', 0.1)) after(0.05, () => { if (alive(e)) lightning(e, 20); });
  }
  function damage(e, d, o) {                                 // 金鍊：打一個、其他的也痛
    if (o.lnk) return d; if (linked(e)) { const L = mates(e); if (L.length) { const q = d * share(); for (const m of L) after(0.04, () => { if (alive(m)) damageEnemy(m, q, { color: C('ogma'), dot: true, lnk: true }); }); e.lk.p = G.t; } else return d * (1.15 + bv('og_share') / 200); } return d;
  }
  function kill(e) { if (e.psn && bv('cw_burst') && !e.fled) burstBrew(e); if (soft(e) && !e.fled) heartbreak(e); }
  function status(e, dt) {                                   // 每格更新；回傳 true＝倒下了
    if (e.psn) { const q = e.psn; q.t -= dt; q.acc -= dt; if (q.acc <= 0) { q.acc = 0.5; damageEnemy(e, q.n * pv() * 0.5 * (bv('du_boil') ? 1.6 : 1) * (e.armor > 0 && bv('du_boil') ? 2.5 : 1), { color: C('cerridwen'), dot: true }); if (e.dead) return true; } if (q.t <= 0) e.psn = null; }
    if (e.chmT && e.chmT <= G.t) { e.chmT = 0; e.anim = null; if (e.stun <= 0) { stagger(e, 0.3, true); } heartbreak(e); } return false;
  }
  const slow = e => linked(e) && bv('og_weak') && !e.boss ? 0.7 : 1, kiss = e => bv('du_kiss') && soft(e) ? 1.6 : 1;
  const srcOf = s => s && (s.owner || s.by || (s.def ? s : null));
  function weaken(dmg, src) { const e = srcOf(src); if (!e) return dmg; if (soft(e)) dmg *= big(e) ? 0.88 : 0.75; if (linked(e)) dmg *= 1 - bv('og_weak') / 100 * (e.boss ? 0.6 : 1); return dmg; }
  function hurt(src) { const v = bv('cn_thorn'); if (v && cd(G.P, 'thorn', 0.6)) { const P = G.P, e = srcOf(src), L = [alive(e) ? e : nearestEnemy(P, 600), nearestEnemy(P, 600)]; L.forEach((t, i) => { if (t) wolf(P.x + (i ? 40 : -40), P.y + 14, t, v); }); } }

  /* ================= 掛勾：特技、衝刺、施法 ================= */
  function special(a) {
    const P = G.P, g = slotGod('special'), v = slotVal('special'); if (g === 'cernunnos') after(0.06, () => { if (!P.dead) stag(P, a, v); });
    else if (g === 'arianrhod') { const n = Math.min(10, 4 + (P._mn || 0)); Sfx.at('silver', P, 0.9); for (let i = 0; i < n; i++) moonThrow(a + i / n * TAU, v); }
  }
  function dash(g, v) {
    const P = G.P; if (g === 'nuada' && cd(P, 'nuD', 2.5)) shield(v); if (g === 'ogma') P.dhL = []; if (g === 'cerridwen') P.brT = 0;
  }
  function dashMove(g, v) {                                  // 衝刺途中每一格
    const P = G.P; if (g === 'cerridwen') { if (P.brT === undefined || P.brT <= 0) { P.brT = 0.075; pool(P.x, P.y, 46, 2.1, 0.45, v, 1); } P.brT -= 1 / 60; return true; } if (g !== 'ogma' && g !== 'aengus' && g !== 'nuada') return false;
    const a = Math.atan2(P.dashDy, P.dashDx); for (const e of G.enemies) { if (!alive(e) || P.dashHit.has(e) || !hitCircles(e).some(c => dist(c, P) < P.r + c.r + 18)) continue; P.dashHit.add(e); if (g === 'ogma') { hitEnemy(e, v, null, { ang: a, kb: 60, color: C(g) }); P.dhL.push(e); if (P.dhL.length === 1) linkNear(e, 1, 4); else link(P.dhL, 4); } else if (g === 'aengus') { hitEnemy(e, v, null, { ang: a, kb: 60, color: C(g) }); weak(e, 4); hearts(e, 3); Sfx.at('giggle', e, 0.35); } else hitEnemy(e, 8, null, { ang: a, kb: 420, color: C(g) }); } return true;
  }
  function dashEnd(g, v) {
    const P = G.P; if (g === 'cernunnos' && cd(P, 'cnD', 0.8)) { const e = nearestEnemy(P, 620); if (e) wolf(P.x - P.dashDx * 30, P.y - P.dashDy * 30, e, v); } else if (g === 'arianrhod') moonAdd(v, 4);
  }
  function cast(g, v, a) {
    const P = G.P;
    if (g === 'cerridwen') { const e = nearestEnemy(P, 560), d = e ? clamp(dist(e, P), 120, 460) : 300; fireP(a, d / 0.42, v, null, { kind: 'brewpot', color: C(g), life: 0.42, r: 15, pop: cauldronPop, z: 26, upd(p) { p.z = 26 + Math.sin(Math.min(1, p.t / 0.42) * Math.PI) * 70; } }); return true; }
    if (g === 'cernunnos') { Sfx.at('horn', P, 1); ringFx(P.x, P.y, 170, C(g), 0.5, true); if (PX.on) { BFX.dustWave(P.x, P.y, 150, HFX.GE.cernunnos, 0.45); pack(v, 2, 6); } else for (let i = 0; i < 8; i++) after(0.5 + i * 0.8, () => { const e = nearestEnemy(P, 500); if (e) bite({ a: 0 }, e, v); }); return true; }
    if (g === 'ogma') {                                      // 金言：把一群拉成一團
      const t = nearestEnemy(P, 620), x = t ? lerp(P.x, t.x, 0.8) : P.x + Math.cos(a) * 240, y = t ? lerp(P.y, t.y, 0.8) : P.y + Math.sin(a) * 240, L = around({ x, y }, 330); word(x, y); Sfx.at('chainout', P, 1); for (const e of L) { const b = Math.atan2(y - e.y, x - e.x), d = Math.hypot(x - e.x, y - e.y), k = big(e) ? 0 : e.def.heavy || e.elite ? 0.5 : 1; e.kx += Math.cos(b) * d * 6.4 * k; e.ky += Math.sin(b) * d * 6.4 * k; }
      link(L, 5); after(0.24, () => { for (const e of L) if (alive(e)) hitEnemy(e, v, null, { color: C(g), ang: angTo(P, e), final: true }); ringFx(x, y, 130, C(g), 0.35, true); if (PX.on) { BFX.extra(x, y, 60, 14, HFX.GE.ogma); HFX.stamp(x, y, 'ogma', 2.2); } shake(7); Sfx.at('clang', { x, y }, 0.9); }); return true;
    }
    if (g === 'arianrhod') { moonAdd(v, 8); moonAdd(v, 8); ringFx(P.x, P.y, 100, C(g), 0.45, true); Sfx.at('holy', P, 0.7); return true; }
    if (g === 'nuada') { verdict(a, v); return true; }
    if (g === 'aengus') { for (let i = 0; i < 4; i++) after(i * 0.05, () => { if (!P.dead) bird(a + (i - 1.5) * 0.5, v); }); Sfx.at('sing', P, 0.6); return true; }
    return false;
  }
  const word = (x, y) => { if (PX.on) BFX.act({ x, y: y - 300, ground: true, dur: 0.55, draw(c, k) { const [X, Y] = P2(x, y), q = 1 - easeO(k), B = PAL.ogma; c.globalAlpha = 1 - k; for (let j = 0; j < 3; j++) HFX.ring(c, X, Y, (26 + j * 22) * q + 6, (15 + j * 13) * q + 4, j % 2 ? B[1] : B[2]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + k * 2, d = 78 * q + 8; px(c, X + Math.cos(a) * d - 1, Y + Math.sin(a) * d * 0.6 - 1, 3, 3, i & 1 ? '#ffe29a' : B[2]); } c.globalAlpha = 1; } }); };

  /* ================= 每格 ================= */
  let room = null;
  function update(dt) {
    const P = G.P; if (!P || P.dead) return; if (room !== G.room) { room = G.room; P._mh = null; if (bv('nu_king') && room && room.waves && room.waves.length) { P.shB = 0; const c = Math.ceil(cap() / 2); if ((P.sh || 0) < c) after(0.5, () => { if (!P.dead) shield(Math.max(0, c - (P.sh || 0))); }); } }
    moons(dt);
  }

  /* ================= 畫面 ================= */
  function tint(e, t) { if (e.tintX) return e.tintX; if (e.chmT > G.t) return ['#ff9ac8', 0.36 + 0.12 * Math.sin(t * 8)]; if (e.psn) return ['#7ac83a', 0.14 + e.psn.n * 0.035]; if (e.wkT > G.t) return ['#ff9ac8', 0.2]; return null; }
  function over(c, e, t) {                                   // 畫在敵人身上的狀態
    const [x, y] = P2(e.x, e.y, e.z || 0), r = Math.max(5, e.r * K), top = Math.min(90, PX.top(e) * K);
    if (e.psn) { const n = e.psn.n, L = PAL.cerridwen, m = 2 + Math.ceil(n / 2); for (let i = 0; i < m; i++) { const u = (t * (0.8 + (i % 3) * 0.2) + i * 0.37) % 1, X = x + Math.sin(i * 2.4) * r * 0.85, Y = y - 3 - u * top * 0.95, z = u < 0.75 ? 1 + (i % 2) : 0; c.globalAlpha = Math.min(1, (1 - u) * 2.2); if (z) { px(c, X - z, Y - z, z * 2 + 1, z * 2 + 1, L[2]); px(c, X - z + 1, Y - z, z * 2 - 1, z * 2 + 1, L[1]); px(c, X - z, Y - z, 1, 1, L[0]); } else { px(c, X - 2, Y, 1, 1, L[1]); px(c, X + 2, Y - 1, 1, 1, L[1]); } } c.globalAlpha = 1; const w = 11; for (let i = 0; i < 10; i++) px(c, x - w + i * 2.3, y + 3, 1, 2, i < n ? L[1] : '#2a1848'); }   // 泡泡越多毒越深；腳下一排刻度就是層數
    if (e.chmT > G.t) { const b = Math.abs(Math.sin(t * 5)) * 2; heart(c, x, y - top - 6 - b, 2); for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.09; heart(c, x + Math.cos(a) * (r + 4), y - top * 0.8 + Math.sin(a) * 3, 1); } } else if (e.wkT > G.t) for (let i = 0; i < 2; i++) { const a = t * 2.4 + i * Math.PI; heart(c, x + Math.cos(a) * (r + 3), y - top + 1 + Math.sin(a) * 3, 1); }
    if (linked(e)) { const B = PAL.ogma, k = Math.min(1, (e.lk.t - G.t) * 2); c.globalAlpha = k; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * 0.8, X = x + Math.cos(a) * r * 1.05, Y = y - top * 0.32 + Math.sin(a) * r * 0.36; if (Math.sin(a) < -0.25) continue; px(c, X - 1, Y - 1, 3, 3, OUT); px(c, X - 1, Y - 1, 2, 2, i & 1 ? '#ffd76a' : B[1]); } c.globalAlpha = 1; }   // 腰上纏一圈金鍊
  }
  function chain(c, a, b, t, k, hot) {                       // 兩個敵人之間的鍊子：中間往下垂
    const [x0, y0] = P2(a.x, a.y, 20 + (a.z || 0)), [x1, y1] = P2(b.x, b.y, 20 + (b.z || 0)), d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(3, R(d / 4)), sag = Math.min(14, 4 + d * 0.08) * (hot ? 0.2 : 1); c.globalAlpha = k; for (let i = 0; i <= n; i++) { const u = i / n, X = R(x0 + (x1 - x0) * u), Y = R(y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag + (hot ? (hash(i + Math.floor(t * 30)) - 0.5) * 3 : 0)); if (i & 1) { px(c, X - 1, Y, 3, 2, OUT); px(c, X - 1, Y, 3, 1, hot ? '#ffffff' : '#e0a83a'); } else { px(c, X - 2, Y - 1, 5, 4, OUT); px(c, X - 1, Y - 1, 3, 1, hot ? '#ffffff' : '#ffe29a'); px(c, X - 1, Y + 1, 3, 1, hot ? '#d8fff0' : '#c9973a'); px(c, X, Y, 1, 1, OUT); } } c.globalAlpha = 1;
  }
  const MS = {}; function moonSpr(f, z) { const id = f + '|' + z; let m = MS[id]; if (m) return m; const N = z + 4; m = MS[id] = document.createElement('canvas'); m.width = m.height = N * 2 + 1; const c = m.getContext('2d'), B = PAL.arianrhod, a = f / 8 * TAU; for (let j = -N; j <= N; j++) for (let i = -N; i <= N; i++) { const d = Math.hypot(i, j), e = Math.hypot(i - Math.cos(a) * z * 0.5, j - Math.sin(a) * z * 0.5); if (d <= z + 0.4 && e > z * 0.72) px(c, N + i, N + j, 1, 1, d > z - 0.9 ? B[1] : d > z - 2 ? '#ffffff' : B[2]); else if (d <= z + 1.4 && e > z * 0.62) px(c, N + i, N + j, 1, 1, OUT); } return m; }   // 一彎邊緣發亮的新月，轉著飛
  function moonDraw(c, X, Y, t, z, al) { const f = Math.floor(t * 18) % 8, m = moonSpr(f, z), N = m.width >> 1; add(c); c.globalAlpha = 0.22 * al; c.fillStyle = PAL.arianrhod[2]; c.beginPath(); c.arc(X, Y, z + 4, 0, TAU); c.fill(); nor(c); c.globalAlpha = al; c.drawImage(m, X - N, Y - N); c.globalAlpha = 1; }
  function list(out, c, t) {                                 // 跟角色一起依前後排序的東西：月輪、鎖鏈、銀盾
    const P = G.P; if (!P || P.dead) return; const n = P._mn || 0; for (let i = 0; i < n; i++) { const m = moonAt(P, i, n); out.push({ y: m.y, f: () => { const [X, Y] = P2(m.x, m.y, 22), q = P._ma || 0; for (let k = 5; k > 0; k--) { const a = m.a - k * 0.13, [x1, y1] = P2(P.x + Math.cos(a) * 88, P.y + Math.sin(a) * 88, 22); c.globalAlpha = 0.34 * (1 - k / 6); const z = 5 - (k >> 1); px(c, x1 - (z >> 1), y1 - (z >> 1), z, z, PAL.arianrhod[k < 3 ? 1 : 2]); } c.globalAlpha = 1; const [gx, gy] = P2(m.x, m.y); c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(gx - 3, gy, 7, 2); moonDraw(c, X, Y, t, 6, 1); } }); }
    const seen = new Set(); for (const e of G.enemies) { if (!linked(e) || seen.has(e.lk) || !alive(e)) continue; const L = e.lk; seen.add(L); const s = L.s.filter(alive); for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i]; out.push({ y: Math.max(a.y, b.y) + 1, f: () => chain(c, a, b, t, Math.min(1, (L.t - G.t) * 2, (G.t - L.t0) * 8), G.t - (L.p || -9) < 0.12) }); } }
    if (P.sh > 0 && P.dashT <= 0) for (const fr of [0, 1]) out.push({ y: P.y + (fr ? 1 : -1), f: () => ward(c, P, t, fr) });
  }
  function ward(c, P, t, front) {                            // 身邊浮著的一圈銀盾片：剩幾分就亮幾片
    const [X, Y] = P2(P.x, P.y, 16), n = 6, k = P.sh / cap(), hit = G.t - (P.shH || -9) < 0.16, B = PAL.nuada, pop = Math.max(0, 1 - (G.t - (P.shT || -9)) * 6); for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 1.1, s = Math.sin(a); if ((s >= 0 ? 1 : 0) !== front) continue; if (i / n >= k) continue; const x = R(X + Math.cos(a) * (13 + pop * 2)), y = R(Y + s * 5.5), w = 2 + R(Math.abs(s) * 2); c.globalAlpha = front ? 0.95 : 0.7; px(c, x - w - 1, y - 5, w * 2 + 3, 9, OUT); px(c, x - w, y + 4, w * 2 + 1, 1, OUT); px(c, x - w, y - 4, w * 2 + 1, 7, hit ? '#ffffff' : B[2]); px(c, x - w, y - 4, w * 2 + 1, 1, '#ffffff'); px(c, x - w, y - 4, 1, 6, B[1]); px(c, x + w, y - 3, 1, 6, B[3]); px(c, x - w + 1, y + 3, Math.max(1, w * 2 - 1), 1, B[3]); px(c, x, y - 2, 1, 3, '#c9973a'); } c.globalAlpha = 1;
  }
  /* 被動祝福在身上看得到的樣子 */
  function wear(c, P, x, y, t, dir, moving, Y) {
    const b = P.boons, f = Math.floor(t * 12);
    if (b.cw_burst) for (let i = 0; i < 4; i++) { const u = (t * 0.8 + i * 0.26) % 1, X = x + Math.sin(i * 2.4) * 10; c.globalAlpha = 1 - u; px(c, X - 1, y - u * 11 - 1, 3, 3, PAL.cerridwen[2]); px(c, X - 1, y - u * 11 - 1, 1, 1, '#f8ffe8'); }
    c.globalAlpha = 1; if (b.cw_brew) for (let i = 0; i < 3; i++) { const a = t * 1.8 + i * 2.09, X = R(x + Math.cos(a) * 7), q = R(Y - 30 + Math.sin(a) * 2); px(c, X - 1, q, 3, 3, OUT); px(c, X, q - 1, 1, 3, PAL.cerridwen[1]); px(c, X, q + 1, 1, 1, '#ffffff'); }
    if (b.cn_pack) { px(c, x - 6, Y - 17, 12, 4, OUT); px(c, x - 5, Y - 17, 10, 2, '#a8a094'); for (let i = 0; i < 5; i++) px(c, x - 5 + i * 2, Y - 15, 1, 1 + (i & 1), '#e8e2d4'); px(c, x - dir * 5 - 1, Y - 19, 2, 2, '#6e675e'); }
    if (b.cn_thorn) { const X = R(x - dir * 13), bl = f % 40 < 2; c.globalAlpha = 0.85; if (!bl) { px(c, X, y - 9, 2, 1, '#ffd76a'); px(c, X + dir * 4, y - 9, 2, 1, '#ffd76a'); } c.globalAlpha = 1; }
    if (b.og_share) for (let i = 0; i < 4; i++) px(c, x + dir * 4 + (i % 2), Y - 11 + i, 2, 1, i & 1 ? '#e0a83a' : '#ffe29a');
    if (b.og_weak) for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i * 0.33) % 1; c.globalAlpha = Math.sin(u * Math.PI); px(c, x + dir * (6 + u * 12), Y - 20 - u * 5, 1, 3, '#ffe29a'); px(c, x + dir * (6 + u * 12) - (i % 2), Y - 19 - u * 5, 3, 1, '#ffe29a'); } c.globalAlpha = 1;
    if (b.ar_tide) { const k = (t * 0.8) % 1; c.globalAlpha = 0.7 * (1 - k); HFX.ring(c, x, y, 5 + k * 12, 2 + k * 5, PAL.arianrhod[1]); c.globalAlpha = 1; }
    if (b.nu_ret) { px(c, x + dir * 4 - 2, Y - 17, 5, 5, OUT); px(c, x + dir * 4 - 1, Y - 17, 3, 4, '#c2ccda'); px(c, x + dir * 4 - 1, Y - 17, 3, 1, '#ffffff'); px(c, x + dir * 4 + 1, Y - 15, 1, 2, '#7a8698'); }
    if (b.nu_king) { px(c, x - 4, Y - 27, 9, 2, OUT); px(c, x - 3, Y - 27, 7, 1, '#f4f8fc'); for (const o of [-3, 0, 3]) { px(c, x + o - 1, Y - 30, 3, 3, OUT); px(c, x + o, Y - 29, 1, 2, '#f4f8fc'); } }
    if (b.ao_break) heart(c, x + dir * 2, Y - 13, 1); if (b.ao_swan) for (let i = 0; i < 3; i++) { const u = (t * 0.45 + i * 0.34) % 1; c.globalAlpha = Math.min(1, (1 - u) * 2); px(c, x - dir * 7 + Math.sin(u * 7 + i) * 4, Y - 20 + u * 20, 3, 1, '#ffffff'); px(c, x - dir * 7 + Math.sin(u * 7 + i) * 4 + 1, Y - 19 + u * 20, 1, 1, '#ffe0f0'); } c.globalAlpha = 1;
    /* 雙神祝福 */
    if (b.du_skyspear) { px(c, x - 6, Y - 38, 13, 5, OUT); px(c, x - 5, Y - 37, 11, 3, '#6a7088'); px(c, x - 3, Y - 38, 6, 2, '#9aa0b8'); if (f % 9 < 2) px(c, x + (f % 5) - 2, Y - 33, 1, 4, '#ffe04a'); }
    if (b.du_floe) for (let i = 0; i < 2; i++) { const a = t * 0.9 + i * Math.PI, X = R(x + Math.cos(a) * 13), q = R(y - 1 + Math.sin(a) * 4); px(c, X - 3, q - 2, 6, 4, OUT); px(c, X - 2, q - 2, 4, 2, '#dff4ff'); px(c, X - 2, q, 4, 1, '#56c0f0'); }
    if (b.du_boil) { const h = 3 + (f % 3); px(c, x - dir * 8 - 1, y - h, 3, h, '#dc441c'); px(c, x - dir * 8, y - h + 1, 1, h - 1, '#ffe88a'); }
    if (b.du_kiss) { px(c, x + dir * 1, Y - 19, 2, 1, '#4e0e24'); px(c, x + dir * 1, Y - 18, 1, 1, '#b01c38'); }
    if (b.du_heartlock) { px(c, x - 3, Y - 8, 5, 5, OUT); px(c, x - 2, Y - 7, 3, 3, '#e0a83a'); px(c, x - 1, Y - 6, 1, 1, '#ff9ac8'); }
    if (b.du_sunmoon) { const a = t * 1.4, X = R(x + Math.cos(a) * 11), q = R(Y - 30 + Math.sin(a) * 3); px(c, X - 1, q - 1, 3, 3, '#ffb840'); px(c, X, q, 1, 1, '#ffffff'); }
    if (b.du_aegis && P.sh > 0 && f % 2) px(c, x + dir * 13, Y - 14 - (f % 5), 2, 2, '#ff9a34');
    if (b.du_ferry) { const u = (t * 0.9) % 1; c.globalAlpha = 1 - u; px(c, x - dir * 8, Y - 16 + u * 14, 1, 2, PAL.cerridwen[2]); c.globalAlpha = 1; }
    if (b.du_storm && hash(Math.floor(t * 7)) > 0.6) px(c, x + dir * 4 + (f % 3), Y - 12 + (f % 4), 3, 1, '#ffffff');
    if (b.du_hunt) { px(c, x - dir * 5 - 2, Y - 11, 5, 3, OUT); px(c, x - dir * 5 - 1, Y - 10, 3, 1, '#f0dca8'); px(c, x - dir * 6 - 1, Y - 12, 2, 2, '#c8a06a'); }
  }
  function proj(c, p, t) {                                   // 飛出去的：月輪、大釜、吻之鳥。回傳 true＝畫好了
    const [X, Y] = P2(p.x, p.y, p.z), [gx, gy] = P2(p.x, p.y);
    if (p.kind === 'moon') { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(gx - 4, gy, 8, 2); const a = Math.atan2(p.vy, p.vx); for (let i = 7; i > 0; i--) { c.globalAlpha = 0.4 * (1 - i / 8); const z = 7 - (i >> 1); px(c, X - Math.cos(a) * i * 3 - z / 2, Y - Math.sin(a) * i * 3 - z / 2, z, z, PAL.arianrhod[i < 3 ? 0 : i < 5 ? 1 : 2]); } c.globalAlpha = 1; moonDraw(c, X, Y, t * 1.6, 8, 1); return true; }
    if (p.kind === 'brewpot') { c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(gx - 6, gy - 1, 12, 3); const L = PAL.cerridwen; c.save(); c.translate(X, Y); c.rotate(p.t * 11 * (p.vx < 0 ? -1 : 1)); px(c, -9, -6, 19, 13, OUT); px(c, -7, 6, 15, 3, OUT); px(c, -8, -4, 17, 10, '#3a3440'); px(c, -8, -4, 5, 9, '#5a5264'); px(c, -6, 6, 13, 2, '#1c1822'); px(c, -10, -7, 21, 3, OUT); px(c, -9, -6, 19, 1, '#7a7088'); px(c, -7, -8, 15, 2, L[2]); px(c, -4, -9, 4, 1, L[1]); px(c, -3, -1, 7, 1, '#c9973a'); c.restore(); if (G.bits.length < 260) BFX.bit({ k: 'drop', x: p.x, y: p.y, z: p.z, vx: rand(-40, 40), vy: rand(-40, 40), vz: 20, g: 700, s: 2, col: pick(L.slice(0, 3)), l: 0.5 }); return true; }
    if (p.kind === 'kiss') { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(gx - 3, gy, 6, 2); const d = p.vx >= 0 ? 1 : -1, f = Math.floor(t * 16 + p.sd) % 4, B = PAL.aengus, yy = Y + R(Math.sin(t * 9 + p.sd) * 2), w = [-5, -2, 2, -1][f]; for (let i = 1; i < 5; i++) { c.globalAlpha = 0.55 * (1 - i / 5); heart(c, X - d * i * 5, yy + Math.sin(i * 2 + t * 8) * 2, 1); } c.globalAlpha = 1; px(c, X - 4, yy - 3, 9, 6, OUT); px(c, X + d * 4 - 1, yy - 5, 4, 5, OUT); px(c, X - 3, yy - 2, 7, 4, B[2]); px(c, X - 3, yy + 1, 7, 1, '#ffffff'); px(c, X + d * 4 - 1, yy - 4, 3, 3, B[2]); px(c, X + d * 4, yy - 4, 1, 1, OUT); px(c, X + d * 6 - (d < 0 ? 0 : 0), yy - 3, 1, 1, '#ffd76a'); px(c, X - d * 6 - 1, yy - 1, 3, 2, B[3]); px(c, X - 2, yy + Math.min(0, w), 4, Math.abs(w) + 1, B[1]); return true; }
    return false;
  }
  return { poison, pool, wolf, pack, stag, link, linkNear, mates, linked, storm, moonAdd, moonThrow, shield, block, cap, weak, charm, charmed, soft, pre, post, damage, kill, status, slow, kiss, weaken, hurt, special, dash, dashMove, dashEnd, cast, update, tint, over, list, wear, proj, heart, moonDraw };
})();
