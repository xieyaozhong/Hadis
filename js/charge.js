'use strict';
/* ===== HADIS 彼世歸途 — 蓄力攻擊與格檔 =====
   特技鍵點一下照舊放特技；按住會開始蓄力，放開出招，每把神器一招：
   - 光之劍　日輪斬：一道立起來的光往前掃，經過的都會被砍到
   - 塔斯蘭投石索　碎眼巨石：甩出一顆大石頭，打中就炸
   - 蓋伯格　倒鉤綻放：長刺，刺中之後三十根倒鉤在體內張開
   - 銀臂　銀臂貫星：整個人衝穿敵人，盡頭再炸一拳
   - 歐恆　舉盾格檔：正面的攻擊擋得住，擋下的力道存進盾裡，放開時喊出去（歐恆的尖叫）
   腳下的圈縮到底＝蓄滿；閃光的那一瞬間放開，傷害再 +30%。蓄力攻擊吃特技的祝福與強化。
   格檔看耐力：每擋一下扣一截，扣完會被打開。剛舉起就擋到＝彈開：不扣耐力、彈回彈幕、敵人失去平衡，下一擊 +50%。
   地上的火、陷阱、深淵擋不住（沒有來源，或 src.nb）。 */
const CHG = (function () {
  const R = Math.round, K = PX.K, OUT = '#15101c', GOLD = '#ffd76a', P2 = (x, y, z) => [PX.ox + R(x * K), PX.oy + R((y - (z || 0)) * K)], px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), Math.max(1, R(w)), Math.max(1, R(h))); };
  const add = c => { c.globalCompositeOperation = 'lighter'; }, nor = c => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }, easeO = k => 1 - (1 - k) * (1 - k);
  const TAP = 0.17, MIN = 0.35, FULL = { sword: 0.75, bow: 0.7, spear: 0.75, fists: 0.6, shield: 1.05 }, NAME = { sword: '日輪斬', bow: '碎眼巨石', spear: '倒鉤綻放', fists: '銀臂貫星', shield: '歐恆的尖叫' }, HALF = 1.25;
  const el = P => P.slots.special ? P.slots.special.def.god : 'none', col = P => P.slots.special ? GODS[P.slots.special.def.god].color : WEAPONS[P.weapon].color, haste = P => 1 + bv('ep_haste') / 200 + (P.mods.swift ? 0.2 : 0) + (window.BT ? 0 : 0.1 * (SAVE.mirror.focus || 0));

  /* ================= 按鍵 ================= */
  function input(dt) {
    const P = G.P, held = !!(Input.btn.special || Input.keys.KeyK), sh = P.weapon === 'shield'; if (P.gs === undefined) P.gs = 100; if (P.shOut && (G.t > P.shOut || P.shRm !== G.room)) P.shOut = 0;   // 換房間時盾會自己回到手上
   
    if (Input.take('special')) { P.spcDn = G.t; P.spcPend = true; if (sh && held) raise(P); }
    if (sh) guardStep(P, dt, held);
    else if (P.spcPend) { if (!held) { P.spcPend = false; P.spcBuf = 0.4; } else if (G.t - P.spcDn >= TAP && P.spcCd <= 0 && P.atkCd <= 0.1) { P.spcPend = false; P.chg = { t0: G.t, k: Math.min(0.4, (G.t - P.spcDn) / FULL[P.weapon]), full: 0, sn: 0 }; Sfx.at('draw', P, 0.8); hint(); } }
    const C = P.chg; if (C) {
      if (P.fallT > 0) { P.chg = null; return; } if (!mouseAim()) { const e = nearestEnemy(P, P.weapon === 'fists' ? 460 : 720); if (e) P.aim = angTo(P, bodyOf(e) ? nearPart(P, e) : e); else if (P.moving) P.aim = P.moveAng; }
      if (C.hp !== undefined && P.hp < C.hp - 0.5) C.k = Math.max(0, C.k - 0.35); C.hp = P.hp; const k0 = C.k; C.k = Math.min(1, C.k + dt / FULL[P.weapon] * haste(P)); P.atkCd = Math.max(P.atkCd, 0.02);
      C.sn -= dt; if (C.k < 1 && C.sn <= 0) { C.sn = 0.16; gather(P, C.k); } if (k0 < 1 && C.k >= 1) { C.full = G.t; Sfx.at('ward', P, 1.1); Sfx.at('silver', P, 0.8); buzz(24); ringFx(P.x, P.y, 70, col(P), 0.3, true); shake(2); }
      if (!held) { P.chg = null; if (C.k < MIN) P.spcBuf = 0.4; else fire(P, C); }
    }
  }
  function gather(P, k) { if (!PX.on) return; const B = HFX.PAL[el(P)]; for (let i = 0; i < 3; i++) { const a = rand(TAU), r = rand(50, 95), l = rand(0.2, 0.34); BFX.bit({ k: 'streak', x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r, z: rand(10, 60), vx: -Math.cos(a) * r / l, vy: -Math.sin(a) * r / l, vz: 0, g: 0, dr: 0, s: 1 + R(k), col: pick([B[1], B[2], '#ffffff']), l, p: 1 }); } Sfx.at('hum', P, 0.25 + k * 0.4); }
  function hint() { if (SAVE.seenChg || window.BT) return; SAVE.seenChg = true; saveGame(); notice('腳下的圈縮到底就是蓄滿，閃光時放開更痛', GOLD); }
  const slow = P => P.chg ? 0.6 : P.gd ? P.mods.swift ? 0.72 : 0.5 : 1;
  const ready = (P, cd) => { P.spcCd = cd; P.atkCd = 0.34; P.swingT = 1; P.slowT = 0.2; P.atkAt = P.chgAt = G.t; P.gainT = undefined; P.combo = 0; };

  /* ================= 五招蓄力攻擊 ================= */
  function fire(P, C) {
    const full = C.k >= 1, perf = full && G.t - C.full < 0.3, big = !!P.mods.big, pow = (full ? 1.12 : lerp(0.5, 0.95, (C.k - MIN) / (1 - MIN))) * (perf ? 1.3 : 1) * (big ? 1.4 : 1), a = P.aim, cl = col(P); cutBramble(a, 170); MX.strike(a, 170); if (P.weapon !== 'bow') hitPots(a, 170, 1.4);
    if (perf) { floatText(P.x, P.y - 68, '正是時候！', GOLD); flashScreen('#ffffff', 0.18, 0.2); G.slowT = Math.max(G.slowT, 0.12); } BFX.name({ kind: 'cael', boss: false }, NAME[P.weapon]); Sfx.play('swC'); Sfx.at('greatsword', P, 0.9); kick(a, 10); shake(full ? 9 : 5); buzz(full ? 36 : 18); ready(P, WEAPONS[P.weapon].special.cd * 0.6); DV.special(a);
    MOVE[P.weapon](P, a, pow, full, big, cl);
  }
  const opt = (a, o) => Object.assign({ mv: 'chg', ang: a, kb: 300, final: true, cut: 'tan' }, o);
  const MOVE = {
    sword(P, a, pow, full, big, cl) {                        // 日輪斬
      P.move = 'smash'; P.swingDir = 1; P.swingT = 0.72; P.finAt = G.t; const B = HFX.PAL[el(P)], cs = Math.cos(a), sn = Math.sin(a), L = (full ? 470 : 320) * (big ? 1.25 : 1), H = (full ? 92 : 66) * (big ? 1.4 : 1), V = 1080, seen = new Set(); P.px = cs * 260; P.py = sn * 260; const x0 = P.x - cs * 6, y0 = P.y - sn * 6; let sc = 0;
      after(0.06, () => { if (P.dead) return; Sfx.at('holy', P, 0.7); G.slashes.push({ x: P.x, y: P.y, ang: a, range: 135, arc: 2.5, t: 0, dur: 0.3, color: cl, dir: 1, style: 'smash', hero: PX.on, el: el(P), tier: 2, m: P.mods }); });
      BFX.act({ x: x0, y: y0, dur: L / V + 0.05, delay: 0.06, upd(q, dt) { q.x += cs * V * dt; q.y += sn * V * dt; for (const e of G.enemies) if (!seen.has(e) && !e.dead && hitCircles(e).some(c => { const f = (c.x - q.x) * cs + (c.y - q.y) * sn, s = Math.abs(-(c.x - q.x) * sn + (c.y - q.y) * cs); return f < c.r + 18 && f > -c.r - V * dt - 26 && s < H + c.r; })) { seen.add(e); if (hitEnemy(e, 98 * pow, 'special', opt(a))) { cutMark(e, a, 'tan', '#ffffff', true, el(P)); hitstop(0.05); } } deflect(p => Math.abs((p.x - q.x) * cs + (p.y - q.y) * sn) < 34 && Math.abs(-(p.x - q.x) * sn + (p.y - q.y) * cs) < H); sc += dt; if (sc > 0.07) { sc = 0; if (PX.on && G.scars.length < 8) BFX.scar(q.x, q.y, HFX.GE[el(P)] || HFX.GE.none, { r: 40, dur: 0.9, hot: 0.6 }); } },
        draw(c, k, q) { const n = R(H * K), al = Math.min(1, q.t * 14, (q.dur - q.t) * 8); for (let j = -n; j <= n; j++) { const s = j / K, u = Math.abs(j) / n, bk = s * s * 0.0034, [X, Y] = P2(q.x - sn * s - cs * bk, q.y + cs * s - sn * bk), h = R((1 - u * u) * 25 + 2 + Math.sin(G.t * 40 + j) * 1.6); c.globalAlpha = al * 0.35; px(c, X - cs * 7, Y - h * 0.8 - sn * 7, 2, h * 0.8, B[2]); c.globalAlpha = al; px(c, X - 1, Y - h - 1, 3, h + 2, B[3]); px(c, X - 1, Y - h, 2, h, B[2]); px(c, X, Y - h * 0.85, 2, h * 0.75, B[1]); if (u < 0.85) px(c, X + 1, Y - h * 0.65, 1, h * 0.5, '#ffffff'); } add(c); c.globalAlpha = 0.22 * al; const [X, Y] = P2(q.x, q.y, 24); c.fillStyle = B[2]; c.beginPath(); c.arc(X, Y, n * 0.9, 0, TAU); c.fill(); nor(c); } });
    },
    bow(P, a, pow, full, big, cl) {                          // 碎眼巨石
      P.move = 'spc'; const r = (full ? 21 : 15) * (big ? 1.25 : 1), rb = (full ? 138 : 100) * (big ? 1.35 : 1), B = HFX.PAL[el(P)]; Sfx.at('boulder_lift', P, 0.7); P.px = -Math.cos(a) * 220; P.py = -Math.sin(a) * 220;
      fireP(a, 860, 58 * pow, 'special', { mv: 'chg', r, life: 0.85, color: cl, kind: 'rockshot', z: 30, pop: p => { const x = p.x, y = p.y; for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) < rb + e.r) hitEnemy(e, 84 * pow, 'special', opt(Math.atan2(e.y - y, e.x - x), { kb: 380 })); boomFx(x, y, rb, cl); if (PX.on) HFX.land(x, y, a, 'special', true); BFX.debris(x, y, 14, HFX.GE[el(P)] || HFX.GE.none, 1.1); BFX.dustWave(x, y, rb * 1.1, HFX.GE[el(P)] || HFX.GE.none, 0.4); Sfx.at('rockbreak', { x, y }, 1.2); hitstop(0.07); shake(11); buzz(26); },
        paint(c, p, t) { const [X, Y] = P2(p.x, p.y, 30), [gx, gy] = P2(p.x, p.y), q = R(r * K) + 2; c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(gx, gy, q, q * 0.4, 0, 0, TAU); c.fill(); for (let i = 1; i < 5; i++) { c.globalAlpha = 0.3 * (1 - i / 5); c.fillStyle = B[2]; c.beginPath(); c.arc(X - Math.cos(a) * i * 5, Y - Math.sin(a) * i * 5, q - i * 0.5, 0, TAU); c.fill(); } c.globalAlpha = 1; c.fillStyle = OUT; c.beginPath(); c.arc(X, Y, q + 1, 0, TAU); c.fill(); c.fillStyle = '#8a8276'; c.beginPath(); c.arc(X, Y, q, 0, TAU); c.fill(); c.fillStyle = '#b8b0a0'; c.beginPath(); c.arc(X - 1.5, Y - 2, q * 0.66, 0, TAU); c.fill(); for (let i = 0; i < 5; i++) { const w = t * 13 + i * 1.3; px(c, X + Math.cos(w) * q * 0.55 - 1, Y + Math.sin(w) * q * 0.55 - 1, 2, 2, i % 2 ? B[2] : '#5a5248'); } px(c, X - 3, Y - q * 0.6, 3, 1, '#ffffff'); } });
    },
    spear(P, a, pow, full, big, cl) {                        // 倒鉤綻放
      P.move = 'rush'; P.swingDir = 1; P.finAt = G.t; const L = (full ? 440 : 320) * (P.mods.wide ? 1.2 : 1), cs = Math.cos(a), sn = Math.sin(a), B = HFX.PAL[el(P)], x0 = P.x, y0 = P.y, got = G.enemies.filter(e => !e.dead && (!e.passive || e.dummy) && e.state !== 'spawn' && !(e.inv > 0) && hitCircles(e).some(c => inLine(x0, y0, a, L, 62, c))); P.px = cs * 520; P.py = sn * 520;
      thrust(a, L, 62, 56 * pow, 'special', opt(a, { fx: 'rush', cut: 'ray', stop: 0.08, shake: 9, kick: 11, sfx: 'swC', kb: 90 })); Sfx.at('spear', P, 1.1); if (PX.on) for (let i = 1; i < 7; i++) BFX.dustWave(x0 + cs * L * i / 7, y0 + sn * L * i / 7, 34, { dust: B[1] }, 0.2 + i * 0.03);
      after(0.3, () => { for (const e of got) { if (e.dead && !e.boss) continue; const x = e.x, y = e.y, r = (full ? 112 : 84) * (big ? 1.4 : 1); for (const o of G.enemies) if (!o.dead && Math.hypot(o.x - x, o.y - y) < r + o.r) hitEnemy(o, (o === e ? 52 : 17) * pow, 'special', opt(Math.atan2(o.y - y, o.x - x) || 0, { cut: 'ray', kb: o === e ? 0 : 260 })); Sfx.at('barbs', e, 1.3); Sfx.at('thorn', e, 0.8); shake(8); hitstop(0.05); barbs(x, y, r, B); } });
    },
    fists(P, a, pow, full, big, cl) {                        // 銀臂貫星
      P.move = 'palm'; P.hand = 0; let L = full ? 390 : 270; const cs = Math.cos(a), sn = Math.sin(a); while (L > 60 && (pitAt(P.x + cs * L, P.y + sn * L, 18) || P.x + cs * L < 30 || P.y + sn * L < 30 || P.x + cs * L > G.room.W - 30 || P.y + sn * L > G.room.H - 30)) L -= 20; const T = 0.2, seen = new Set(), B = HFX.PAL[el(P)]; P.inv = Math.max(P.inv, 0.42); P.px = P.py = 0; Sfx.at('rush', P, 1); let gone = 0;
      BFX.act({ x: P.x, y: P.y - 20, dur: T + 0.02, upd(q, dt) { if (P.dead || G.P !== P) return; if (q.t < T) { const v = Math.min(L - gone, L / T * dt); gone += v; P.x += cs * v; P.y += sn * v; collideRoom(P, false); q.x = P.x; q.y = P.y - 20; P.swingT = 0.75; for (let i = 0; i < 3; i++) BFX.bit({ k: 'streak', x: P.x + rand(-26, 26), y: P.y + rand(-20, 20), z: rand(8, 44), vx: -cs * 260, vy: -sn * 260, g: 0, dr: 2, s: 2, col: pick([B[0], B[1], B[2]]), l: 0.3, p: 1 }); for (const e of G.enemies) if (!seen.has(e) && !e.dead && hitCircles(e).some(c => dist(c, P) < c.r + 62)) { seen.add(e); if (hitEnemy(e, 40 * pow, 'special', opt(a, { cut: 'ray', kb: 160 }))) cutMark(e, a, 'ray', '#ffffff', true, el(P)); } } }, draw(c) { const [X, Y] = P2(P.x, P.y, 26); add(c); for (let i = 0; i < 6; i++) { c.globalAlpha = 0.5 - i * 0.07; const w = 12 - i; c.fillStyle = B[i < 2 ? 1 : 2]; c.beginPath(); c.arc(X - cs * i * 7 + cs * 8, Y - sn * i * 7 + sn * 8, w, 0, TAU); c.fill(); } nor(c); } });
      after(T + 0.05, () => { if (P.dead) return; const x = P.x + cs * 58, y = P.y + sn * 58, r = (full ? 132 : 100) * (big ? 1.4 : 1); P.swingT = 0.75; P.move = 'palm'; for (const e of G.enemies) if (!e.dead && hitCircles(e).some(c => Math.hypot(c.x - x, c.y - y) < r + c.r)) hitEnemy(e, 58 * pow, 'special', opt(Math.atan2(e.y - P.y, e.x - P.x), { cut: 'ray', kb: 480 })); boomFx(x, y, r, cl); if (PX.on) { HFX.land(x, y, a, 'special', true); HFX.nova(x, y, r, true); } Sfx.at('fistslam', P, 1.2); Sfx.play('heavy'); hitstop(0.09); shake(13); buzz(34); });
    }
  };
  function barbs(x, y, r, B) {                               // 三十根倒鉤從身體裡往外張開
    if (!PX.on) { ringFx(x, y, r, B[2], 0.3); return; } BFX.act({ x, y: y + 30, dur: 0.42, draw(c, k) { const [X, Y] = P2(x, y, 22), u = k < 0.25 ? easeO(k / 0.25) : 1, al = k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1; c.globalAlpha = al; for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + 0.1, L = r * K * u * (i % 2 ? 0.72 : 1), ca = Math.cos(a), sa = Math.sin(a) * 0.86; for (let d = 3; d < L; d++) { const w = Math.max(1, R(3.4 * (1 - d / L))); px(c, X + ca * d - w / 2, Y + sa * d - w / 2, w, w, d > L * 0.7 ? '#ffffff' : d % 5 < 2 ? B[3] : B[1]); } if (L > 9) for (const s of [-1, 1]) { const d = L * 0.62; for (let j = 0; j < 4; j++) px(c, X + ca * (d - j) - sa * j * s, Y + sa * (d - j) + ca * j * s, 1, 1, B[2]); } } c.globalAlpha = 1; } }); BFX.dustWave(x, y, r, { dust: B[1] }, 0.3);
  }

  /* ================= 歐恆：舉盾 ================= */
  function raise(P) { if (P.gd || P.shOut) { if (P.shOut) P.spcPend = false; return; } if (P.gdB > G.t) { Sfx.play('deny'); return; } P.gd = { t0: G.t, k: 0, blk: 0, full: 0, early: G.t - (P.gdOff === undefined ? -9 : P.gdOff) > 0.28 }; Sfx.at('heft', P, 0.7); aimGuard(P); }
  function aimGuard(P, dt) { if (mouseAim()) return; const e = nearestEnemy(P, 900), pr = G.projs.filter(p => p.from === 'e' && !(p.hold > 0) && dist(p, P) < 190).sort((a, b) => dist(a, P) - dist(b, P))[0], o = pr || (e ? bodyOf(e) ? nearPart(P, e) : e : null); if (!o) { if (P.moving) P.aim = P.moveAng; return; } const d = angDiff(P.aim, angTo(P, o)); P.aim += dt ? clamp(d, -dt * 14, dt * 14) : d; }
  function guardStep(P, dt, held) {
    const g = P.gd; if (!g) { if (!P.shOut) P.gs = Math.min(100, P.gs + dt * (P.gdB > G.t ? 30 : 38)); if (held && P.spcPend && !P.shOut && !(P.gdB > G.t)) raise(P); if (!held && P.spcPend) { P.spcPend = false; P.spcBuf = 0.4; } return; }
    if (P.fallT > 0) { P.gd = null; P.spcPend = false; return; } aimGuard(P, dt); const k0 = g.k; if (g.k < 1) g.k = Math.min(1, g.k + dt / FULL.shield * haste(P)); P.gs = Math.min(100, P.gs + dt * 5); if (k0 < 1 && g.k >= 1) { g.full = G.t; Sfx.at('ward', P, 0.9); buzz(20); }
    if (!held) { P.gd = null; P.gdOff = G.t; P.spcPend = false; if (G.t - g.t0 < TAP && !g.blk) { P.spcBuf = 0.4; return; } if (g.k >= MIN) shout(P, g); }
  }
  /* 有東西打過來：回傳 0＝擋下、-1＝彈開（當作沒打到）、其他＝沒擋住，傷害乘上這個數 */
  function guard(dmg, src) {
    const P = G.P, g = P.gd; if (!src || src.nb || P.eaten || src.x === undefined || P.dashT > 0 || G.t - (P.atkAt || -9) < 0.16) return 1;
    const ow = src.owner && src.owner.x !== undefined ? src.owner : src.by && src.by.x !== undefined ? src.by : null, o = Math.hypot(src.x - P.x, src.y - P.y) < 46 && ow && src.vx === undefined ? ow : src, a = angTo(P, o); if (Math.abs(angDiff(P.aim, a)) > HALF + (P.mods.wide ? 0.5 : 0) && dist(o, P) > 30) return 1;
    let foe = ow || (src.hp !== undefined ? src : null); if (foe && !G.enemies.includes(foe)) foe = null; const sx = P.x + Math.cos(a) * 26, sy = P.y + Math.sin(a) * 26;
    if (G.t - g.t0 < 0.22 && g.early) {                      // 剛舉起來就擋到：彈開
      P.inv = Math.max(P.inv, 0.42); P.ctrT = 1.7; g.k = Math.min(2, g.k + 0.55); g.blk++; g.t0 = G.t - 0.1; hitstop(0.1); G.slowT = Math.max(G.slowT, 0.32); shake(8); buzz([14, 20, 40]); flashScreen('#fff3c8', 0.26, 0.25); floatText(P.x, P.y - 66, '彈開！', GOLD, true); Sfx.at('clang', P, 1.3); Sfx.at('silver', P, 1); sparks(sx, sy, a, 14, '#ffffff', 620); ringFx(P.x, P.y, 95, GOLD, 0.32, true); const n = P._prN = (P._prN || 0) + 1; if (n === 1) notice('剛舉盾就擋到：彈開，下一擊 +50%', GOLD);
      deflect(p => dist(p, P) < 150); if (foe && !foe.dead) { if (foe.boss || foe.mini) CL.poise(foe, foe.maxHp * 0.065, { ctr: true }); else { stagger(foe, 1.2, true); foe.kx += Math.cos(a) * 420; foe.ky += Math.sin(a) * 420; foe.slamT = 0.5; } } return -1;
    }
    const cost = 13 + dmg * 1.5 * (src.heavy ? 1.5 : 1); P.gs -= cost; if (P.gs <= 0) { P.gs = 0; P.gd = null; P.gdOff = G.t; P.spcPend = false; P.gdB = G.t + 2; P.slowT = 0.7; floatText(P.x, P.y - 44, '盾被打開了', '#ff8a5a', true); Sfx.at('shell', P, 1.3); Sfx.at('clubhit', P, 1.1); shake(11); buzz([40, 30, 60]); burst(sx, sy, 16, GOLD, { s1: 320 }); return 0.5; }
    g.blk++; g.k = Math.min(2, g.k + 0.12 + dmg * 0.022); P.inv = Math.max(P.inv, 0.24); P.px -= Math.cos(a) * 330; P.py -= Math.sin(a) * 330; g.hit = G.t; hitstop(0.045); shake(5); buzz(18); floatText(P.x, P.y - 40, '格檔', '#ffe9b0'); Sfx.at('shellhit', P, 1.2); sparks(sx, sy, a, 8, '#ffe8b0', 460); return 0;
  }
  function shout(P, g) {                                     // 放開：盾把擋下的力道喊出去
    const big = !!P.mods.big, full = g.k >= 1, perf = full && g.full && G.t - g.full < 0.3 && !g.blk, k = clamp((g.k - MIN) / (1 - MIN), 0, 2.4), pow = (0.5 + 0.5 * Math.min(1, k) + Math.max(0, g.k - 1) * 0.75) * (perf ? 1.3 : 1) * (big ? 1.4 : 1), r0 = (125 + 75 * Math.min(1, k) + 40 * Math.max(0, g.k - 1)) * (big ? 1.25 : 1), cl = col(P); if (perf) floatText(P.x, P.y - 68, '正是時候！', GOLD); BFX.name({ kind: 'cael' }, g.k > 1.4 ? '歐恆的尖叫！' : NAME.shield); P.move = 'spc'; ready(P, 0.9); P.gdOff = G.t; DV.special(P.aim); Sfx.at('screech', P, 1); Sfx.at('wail', P, 0.6); shake(7 + g.k * 4); buzz(30); hitPots(P.aim, r0 * 0.8, 0);
    const wave = (r, d, w) => { if (P.dead) return; for (const e of G.enemies) if (!e.dead && hitCircles(e).some(c => dist(c, P) < r + c.r)) { const a = angTo(P, e); if (hitEnemy(e, d, 'special', opt(a, { kb: 460 })) && !e.boss && !e.mini) stagger(e, 0.5, true); } deflect(p => dist(p, P) < r); ringFx(P.x, P.y, r, cl, 0.34, true); if (PX.on) { HFX.nova(P.x, P.y, r, w === 0 && full); rings(P.x, P.y, r); } hitstop(0.05); };
    wave(r0, 62 * pow, 0); if (big) [1, 2].forEach(i => after(i * 0.2, () => { Sfx.at('wavecrash', P, 0.7); shake(6); wave(r0 * (1 + i * 0.2), 22 * pow, i); }));   // 三浪齊應：愛爾蘭的三道浪跟著回應
  }
  function rings(x, y, r) { const B = HFX.PAL[el(G.P)]; BFX.act({ x, y: y - 300, dur: 0.42, ground: true, draw(c, k) { const [X, Y] = P2(x, y); for (let i = 0; i < 3; i++) { const u = clamp(easeO(k) - i * 0.14, 0, 1); if (u <= 0) continue; c.globalAlpha = (1 - k) * (0.9 - i * 0.22); HFX.ring(c, X, Y, r * K * u, r * K * u * 0.92, B[i]); HFX.ring(c, X, Y, r * K * u - 1, r * K * u * 0.92 - 1, B[i + 1]); } c.globalAlpha = 1; } }); }
  /* 點一下：把盾擲出去，在敵人之間彈，再飛回手上；盾不在手上時不能格檔 */
  function toss(P, sp, big) {
    const n = sp.bounce + (big ? 2 : 0), d = sp.dmg * (big ? 1.6 : 1), a = P.aim, V = 1050, q = { x: P.x, y: P.y }, seen = new Set(), S = shieldSpr(HFX.look(P)); P.shOut = G.t + 3; P.shRm = G.room; P.move = 'bash'; Sfx.play('swB'); Sfx.at('spinaxe', P, 0.8); let left = n, tg = nearestEnemy(P, 640), back = false, ex = P.x + Math.cos(a) * 380, ey = P.y + Math.sin(a) * 380;
    const next = () => { let b = null, bd = 380; for (const e of G.enemies) { if (e.dead || e.passive && !e.dummy || e.state === 'spawn' || e.inv > 0 || seen.has(e)) continue; const v = Math.hypot(e.x - q.x, e.y - q.y); if (v < bd) { bd = v; b = e; } } return b; };
    BFX.act({ x: q.x, y: q.y, dur: 3, upd(A, dt) {
      if (P.dead || G.P !== P) { A.dur = A.t; return; } const o = back ? P : tg && !tg.dead ? tg : { x: ex, y: ey }, D = Math.hypot(o.x - q.x, o.y - q.y) || 1, v = Math.min(D, V * (back ? 1.15 : 1) * dt); q.x += (o.x - q.x) / D * v; q.y += (o.y - q.y) / D * v; A.x = q.x; A.y = q.y; const an = Math.atan2(o.y - q.y, o.x - q.x); if (Math.random() < 0.6 && PX.on) BFX.bit({ k: 'streak', x: q.x, y: q.y, z: 26, vx: 0, vy: 0, g: 0, dr: 1, s: 2, col: pick(HFX.PAL[el(P)].slice(0, 3)), l: 0.22, p: 1 });
      for (const e of G.enemies) if (!e.dead && !seen.has(e) && hitCircles(e).some(c => Math.hypot(c.x - q.x, c.y - q.y) < c.r + 20)) { if (!hitEnemy(e, d * (back ? 0.6 : 1), 'special', { mv: 'spc', ang: an, kb: 190, final: true, cut: 'ray' })) continue; seen.add(e); Sfx.at('shellhit', e, 1); hitstop(0.045); shake(4); if (!back && e === tg || !back && !tg) { left--; const nx = left > 0 ? next() : null; if (nx) tg = nx; else { back = true; seen.clear(); seen.add(e); after(0.12, () => seen.delete(e)); } } }
      if (!back && (!tg || tg.dead) && Math.hypot(ex - q.x, ey - q.y) < 16) { back = true; seen.clear(); } if (!back && tg && tg.dead) { tg = next(); if (!tg) back = true; } if (!back && A.t > 1.4) back = true; if (back && Math.hypot(P.x - q.x, P.y - q.y) < 30) { A.dur = A.t; P.shOut = 0; Sfx.at('catch', P, 1); P.shIn = G.t; } if (A.t > 2.9) P.shOut = 0;
    }, draw(c, k, A) { const [X, Y] = P2(q.x, q.y, 26), [gx, gy] = P2(q.x, q.y); c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(gx, gy, 8, 3, 0, 0, TAU); c.fill(); for (const [lag, al] of [[0.5, 0.25], [0, 1]]) { c.save(); c.globalAlpha = al; c.translate(X, Y); c.scale(1, 0.62); c.rotate(G.t * 24 - lag); c.drawImage(S, -(S.width >> 1), -(S.height >> 1)); c.restore(); } c.globalAlpha = 1; } });
  }

  /* ================= 盾的樣子：四道金邊；攻擊祝福換盾緣、特技祝福換中央的石頭 ================= */
  const SP = {};
  function shieldSpr(L) {
    const id = L.el + L.t + L.sp + L.md + (L.tp || 0) + (L.aw || 0); if (SP[id]) return SP[id]; const m = L.m, r = m.wide ? 10 : 8, W = r * 2 + 9, c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d'), o = W >> 1, B = L.el === 'none' ? ['#ffffff', '#f2dca0', '#d8a848', '#9a6a24', '#5a3a14'] : HFX.PAL[L.el], S = HFX.PAL[L.sp], D = (col, X, Y, w, h) => { x.fillStyle = col; x.fillRect(X, Y, w || 1, h || 1); };
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d > r + 0.35) continue; const lt = (-i - j) / (r * 1.4); if (d > r - 1.6) D(lt > 0.45 ? B[1] : lt > -0.35 ? B[2] : B[3], o + i, o + j); else if (d > r - 2.6) D('#3a2414', o + i, o + j); else D(lt > 0.4 ? '#a8683a' : lt > -0.3 ? '#8a4e28' : '#6a381c', o + i, o + j); }
    for (const [i, j] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { D('#ffe29a', o + i * (r - 1) - (j ? 1 : 0), o + j * (r - 1) - (i ? 1 : 0), j ? 3 : 1, i ? 3 : 1); D('#c9973a', o + i * (r - 2) - (j ? 1 : 0), o + j * (r - 2) - (i ? 1 : 0), j ? 3 : 1, i ? 3 : 1); D('#fff6d0', o + i * r, o + j * r); if (m.wide) { D('#ffe29a', o + i * (r + 1) - (j ? 1 : 0), o + j * (r + 1) - (i ? 1 : 0), j ? 3 : 1, i ? 3 : 1); } }   // 四道金邊
    for (let k = 0; k < 3; k++) for (let q = 0; q < 6; q++) { const a = k * TAU / 3 + q * 0.42, d = 2 + q * (r - 5) / 6; D(q < 3 ? '#e8b85a' : '#ffe29a', o + R(Math.cos(a) * d), o + R(Math.sin(a) * d)); }   // 三曲旋紋
    D(L.sp === 'none' ? '#d8dfe8' : S[2], o - 1, o - 1, 3, 3); D(L.sp === 'none' ? '#ffffff' : S[0], o - 1, o - 1); D(L.sp === 'none' ? '#8a96a8' : S[3], o + 1, o + 1); for (let i = 0; i < L.t; i++) { const a = -Math.PI / 4 + i * Math.PI / 2; D(B[0], o + R(Math.cos(a) * (r - 1)), o + R(Math.sin(a) * (r - 1))); }
    if (m.leech) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.13; D(i % 2 ? '#ff3a58' : '#c01834', o + R(Math.cos(a) * (r + 1)), o + R(Math.sin(a) * (r + 1))); } if (m.big) for (let k = 0; k < 3; k++) { const y = o - 3 + k * 3; for (let i = -3; i <= 3; i++) D('#bfeaff', o + i, y + R(Math.sin(i * 1.4 + k))); } if (m.swift) for (const s of [-1, 1]) { D('#e8f8ff', o + s * (r + 1), o - 3, 1, 2); D('#e8f8ff', o + s * (r + 2), o - 1, 1, 3); D('#e8f8ff', o + s * (r + 1), o + 3, 1, 2); }
    if (L.tp) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (L.el === 'none' ? d > r + 0.35 || d <= r - 1.6 : d > r - 1.6 || d <= r - 2.6) continue; let q = Math.atan2(i, -j) / TAU; if (q < 0) q++; if (q < L.tp / 5) D((-i - j) / (r * 1.4) > 0.2 ? '#fffbe0' : (-i - j) / (r * 1.4) > -0.5 ? '#ffe070' : '#e8a838', o + i, o + j); }   // 淬鍊：盾緣從上方開始，一級亮起五分之一圈
    if (L.aw) { D('#ffffff', o - 1, o - 1, 3, 3); for (const [i, j] of [[0, -3], [3, 0], [0, 3], [-3, 0]]) D('#fff3a0', o + i, o + j); }                                             // 覺醒：盾心亮起來
    return SP[id] = PX.outline ? PX.outline(c, OUT) : c;
  }
  const pul = (q, a, b) => q < a || q > b ? 0 : Math.sin((q - a) / (b - a) * Math.PI);
  /* 拿盾時的手：短劍在主手、盾在另一手。a＝出手方向、k＝這一招的進度（-1 沒出手）、back＝背對畫面 */
  function hands(c, P, x, y, hx, hy, a, k, mv, flip, t, rot, idleRot) {
    const L = HFX.look(P), S = shieldSpr(L), fx = Math.cos(a), fy = Math.sin(a), g = P.gd, out = P.shOut && !P.pv; const bk = fy < -0.3 ? 3 : 0; let X = x + (flip ? 4 + bk : -4 - bk) + fx * 2, Y = y - 8 + fy * 2, f = 0, up = 0, sq = 0.78, rr = 0, al = 1;
    if (g) { const kick2 = g.hit && G.t - g.hit < 0.16 ? (1 - (G.t - g.hit) / 0.16) * 4 : 0, pop = Math.min(1, (G.t - g.t0) / 0.08); f = 9 * pop - kick2; up = 2; sq = Math.abs(fx) > 0.7 ? 0.7 : 1; }
    else if (k >= 0) { if (mv === 'bash') { f = 3 + 13 * SK.ext(k, 0.2); up = 1; } else if (mv === 'ram') { f = 13; up = 1; } else if (mv === 'edge') { if (k < SK.HIT - 0.05) { up = 14 * easeO(k / (SK.HIT - 0.05)); f = 2; } else { const u = Math.min(1, (k - SK.HIT + 0.05) / 0.06); up = 14 * (1 - u) - 3 * u; f = 13 * u; } sq = 0.55; rr = a; } else if (mv === 'spc') { up = 12 * pul(k, 0, 1.1); sq = 1; } else f = 3; }
    if (g || f) { X = x + fx * f; Y = y - 9 + fy * f * 0.75; }
    const blade = () => HFX.weapon(c, P, hx, hy, rot, 0, 1, false, t), shield = () => { if (out) return; if (k >= 0 && k < 0.8 && f > 6 && !g) for (const lag of [6, 3]) { c.globalAlpha = 0.22; draw(c, S, X - fx * lag, Y - up - fy * lag, sq, 0); } c.globalAlpha = al; draw(c, S, X, Y - up, sq, mv === 'edge' && k >= 0 ? rr : 0); if (g) face(c, P, g, X, Y - up, a, t); };
    if (fy < -0.35 && !(k >= 0 && mv === 'back')) { shield(); blade(); } else { blade(); shield(); } if (P.shIn && G.t - P.shIn < 0.18) { add(c); c.globalAlpha = 1 - (G.t - P.shIn) / 0.18; c.fillStyle = '#fff3c0'; c.beginPath(); c.arc(X, Y - up, 11, 0, TAU); c.fill(); nor(c); }
  }
  function draw(c, S, x, y, sq, r) { c.save(); c.translate(R(x), R(y)); if (r) c.rotate(r); c.scale(sq, 1); c.drawImage(S, -(S.width >> 1), -(S.height >> 1)); c.restore(); }
  /* 舉盾時盾前面那道弧光：越亮代表存的力道越多 */
  function face(c, P, g, X, Y, a, t) { const B = HFX.PAL[el(P)], k = Math.min(1, g.k), fresh = G.t - g.t0 < 0.22 && g.early, h = HALF + (P.mods.wide ? 0.4 : 0), r = 17, n = 22; for (let i = -n; i <= n; i++) { const q = a + i / n * h, u = Math.abs(i) / n; if (i % 2 && !fresh) continue; c.globalAlpha = (fresh ? 0.95 : 0.35 + 0.5 * k) * (1 - u * 0.6); const [x, y] = [P2(P.x, P.y, 24)[0] + Math.cos(q) * r, P2(P.x, P.y, 24)[1] + Math.sin(q) * r * 0.86]; px(c, x - 1, y - 1, 2, 2, fresh ? '#ffffff' : g.k > 1 && Math.floor(t * 14 + i) % 3 === 0 ? '#ffffff' : B[u < 0.4 ? 1 : 2]); } c.globalAlpha = 1; }

  /* ================= 蓄力時的樣子 ================= */
  function over(c, P, t) {
    const C = P.chg, g = P.gd; if (P.pv || P.dead) return; const [X, Y] = P2(P.x, P.y);
    if (C || g) { const k = Math.min(1, (C || g).k), B = HFX.PAL[el(P)], full = k >= 1, fr = full && G.t - (C || g).full < 0.3; if (k > 0.12 || C) { c.globalAlpha = 0.9; HFX.ring(c, X, Y, lerp(30, 11, k), lerp(19, 7, k), full ? (Math.floor(t * 14) & 1 ? '#ffffff' : B[1]) : B[2]); HFX.ring(c, X, Y, 11, 7, full ? '#ffffff' : 'rgba(255,255,255,0.45)'); c.globalAlpha = 1; }
      if (C && P._tip) { const [tx, ty] = P._tip, z = 2 + k * 5 + Math.sin(t * 30) * k; add(c); c.globalAlpha = 0.3 + 0.4 * k; c.fillStyle = B[2]; c.beginPath(); c.arc(tx, ty, z + 2, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(tx, ty, z * 0.45, 0, TAU); c.fill(); nor(c); if (fr) { const L = 9 * (1 - (G.t - C.full) / 0.3) + 3; for (let i = -L; i <= L; i++) { px(c, tx + i, ty, 1, 1, '#ffffff'); px(c, tx, ty + i, 1, 1, '#ffffff'); if (Math.abs(i) < L * 0.5) { px(c, tx + i, ty + i, 1, 1, B[1]); px(c, tx + i, ty - i, 1, 1, B[1]); } } } } }
    if (P.weapon === 'shield' && (g || P.gs < 99)) { const w = 20, x = X - w / 2, y = Y + 5, q = P.gs / 100; px(c, x - 1, y - 1, w + 2, 4, OUT); px(c, x, y, w, 2, '#3a3040'); px(c, x, y, w * q, 2, P.gdB > G.t ? '#8a5a5a' : q < 0.3 ? (Math.floor(t * 10) & 1 ? '#ffffff' : '#ff6a4a') : '#ffcf6a'); }   // 盾的耐力
  }
  /* 蓄力時武器往後拉：回傳武器的角度 */
  const hold = (P, a, flip) => { const u = Math.min(1, P.chg.k * 2.2), s = flip ? -1 : 1, sh = Math.sin(G.t * 46) * 0.05 * P.chg.k; return P.weapon === 'spear' ? [a + Math.PI / 2 + sh, -9 * u] : [a + Math.PI / 2 - s * 2.5 * u + sh, 0]; };
  return { input, slow, guard, toss, over, hold, hands, shieldSpr, barbs, NAME, FULL, MIN, fire };
})();
