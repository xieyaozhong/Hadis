'use strict';
/* ===== HADIS 彼世歸途 — 每個階段的場地大招（二） =====
   phasemv.js 的十三招放在轉階段那一刻；這裡補上其他階段的，讓每名首領的每個階段都有一招，一場各放一次。
   每一招要玩家做的事都不一樣：
   - 杜拉漢　喪鐘與黃金：他怕金子，鐘響前撿到一枚就叫不到你
   - 烏娜　　換生靈：另一個你會照你走過的路追上來，別走回頭路
   - 克羅姆　金色麥浪：看不到他，看麥子往哪邊倒
   - 三首火龍　翼掀火海：火浪沒有縫，迎著衝刺穿過去
   - 貝武夫　深湖之底：憋不住氣，踩進冒上來的氣泡
   - 巴羅爾　別看他：眼睛睜開那一下，背對著它
   - 凱思琳　命運紡錘：跑遠一點，把線一條一條扯斷
   - 雙龍　　紅白交疊：只有冰跟火疊在一起的地方安全
   - 貝希爾　腳下生雷：停下來就會被雷打中
   - 公羊角蛇　順日繞石：順著太陽的方向，繞石頭跑一圈把它封住
   - 奧利菲斯特　腹中笛聲：音符掉下來要去接
   - 奎拉納赫　鑽洞／寄生：看土堆往哪個洞去、搶先打；把身上的蟲帶到巢邊再爆
   - 梅赫　萬蛇窟／別動，蛇在聽／三心輪轉：揮武器砍退蛇群；心跳那一拍別動；染上同色才穿得過牆
   S.want() 回傳現在最該做的事（去哪裡、朝哪邊、要不要打或衝），測試用的機器人靠它來玩。 */
(function () {
  const { hit, alive } = PMV.kit, { dW, dS } = DR, EF = b => BFX.elOf(b), GOLD = '#ffd76a', HRT = '#ff4a6a', hyp = Math.hypot, SC3 = ['#7ad86a', '#ff5a72', '#a89aff'];
  function* go(S, T, fn) { for (let g = 0; g < T && alive(S); g += G.dt) { if (fn) fn(g / T, g); yield 0; } }
  function* warp(b, kind, x, y) { b.act = null; b.anim = 'vanish'; b.inv = 60; BFX.morph(kind, b.x, b.y, x, y, 0.45); yield 0.4; blinkTo(b, x, y); b.anim = 'roar'; b.inv = 60; }
  /* 放東西的位置：在房間裡、不壓到立石 */
  const spot = (x, y, m) => { [x, y] = inRoom(x, y, m || 70); for (let k = 0; k < 3; k++) for (const p of G.room.pillars) { const d = hyp(x - p.x, y - p.y), r = p.r + 34; if (d < r) { const a = d ? Math.atan2(y - p.y, x - p.x) : 0; x = p.x + Math.cos(a) * r; y = p.y + Math.sin(a) * r; [x, y] = inRoom(x, y, m || 70); } } return [x, y]; };
  const say = (t, c, big) => floatText(G.P.x, G.P.y - 44, t, c, !!big), near = (L, x, y) => { let d = 1e9, q = null; for (const o of L) { const v = hyp(o.x - x, o.y - y); if (v < d) { d = v; q = o; } } return [d, q]; };
  const bomb = (b, S, r, T, dmg, col, snd) => { const P = G.P, [x, y] = inRoom(P.x + P.vx * 0.2, P.y + P.vy * 0.2, 40); addTele({ type: 'circle', x, y, r, delay: T, dmg: dmg * b.dmgMul, owner: b, color: col, boom: true, act: 0, snd }); };

  /* ================= 杜拉漢：喪鐘與黃金 ================= */
  const M = {
    *dullahan1(b, S) {
      const P = G.P; b.inv = 60; b.act = 'cast'; b.anim = 'windup'; Object.assign(S, { head: 0, coins: [], got: 0, k: -1, u: 0 }); S.sd = (x, y) => S.got || !S.coins.length ? 999 : 34 - near(S.coins, x, y)[0]; PMA.dress.dullahan1(S, { b, P });
      Sfx.at('horn', b, 1.1); Sfx.at('ghostlaugh', b, 1); yield* go(S, 0.75, u => { S.head = u; }); const D = [1.95, 1.7, 1.5, 1.35];
      for (let k = 0; k < D.length && alive(S); k++) {
        S.k = k; S.got = 0; const a0 = rand(TAU); S.coins = [0, 1, 2].map(i => { const a = a0 + i / 3 * TAU + rand(-0.35, 0.35), r = rand(235, 310) - k * 8, [x, y] = spot(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r); return { x, y, t: G.t }; }); Sfx.at('coin', P, 0.6); Sfx.at('namecall', b, 0.9); S.cl = 0;
        yield* go(S, D[k], u => { S.u = u; if (u > 0.5 && !S.cl) { S.cl = 1; Sfx.at('creak', P, 0.6); } if (!S.got) for (const c of S.coins) if (hyp(P.x - c.x, P.y - c.y) < 42) { S.got = 1; c.got = G.t; Sfx.at('coins', P, 1); burst(c.x, c.y, 12, GOLD, { s1: 220 }); say('撿到金子', GOLD); } }); if (!alive(S)) return;
        S.bt = G.t; S.bok = S.got; S.u = 0; Sfx.at('clang', P, 1.4); Sfx.at('omen', P, 1); shake(9); buzz([30, 30, 60]); if (S.got) { ringFx(P.x, P.y, 90, GOLD, 0.4, true); say('叫不到你', '#ffe9b0'); } else if (hit(S, 14)) { say('叫到你了', '#8dff9a', true); Sfx.at('soul', P, 1.2); } S.coins = S.coins.filter(c => c.got); yield* go(S, 0.5); S.coins = [];
      } S.k = -1; b.anim = null;
    },

    /* ================= 烏娜：換生靈 ================= */
    *queen1(b, S) {
      const P = G.P, [cx, cy] = inRoom(P.x, P.y, 340); Object.assign(S, { cx, cy, r: 430, path: [], ec: [] }); PMA.dress.queen1(S, { b, P }); yield* warp(b, 'petal', cx, Math.max(70, cy - 300)); Sfx.at('harp', b, 1.2); b.act = 'cast';
      const T0 = G.t, at = q => { const L = S.path; if (!L.length) return P; let t = q.ts + (G.t - q.s) * 1.09 - q.back; q.lag = G.t - t; if (q.lag < 0.2) { t = G.t - 0.2; } let i = q.i || 0; while (i < L.length - 1 && L[i + 1].t < t) i++; q.i = i; return L[i]; }, BORN = [1.0, 2.5, 4.0, 5.6], ROSE = [2.0, 3.6, 5.1, 6.6]; let n = 0, m = 0;
      S.sd = (x, y) => { let d = S.r - 26 - hyp(x - cx, y - cy); for (const q of S.ec) { d = Math.min(d, hyp(x - q.x, y - q.y) - 52); const L = S.path; for (let k = q.i || 0; k < Math.min(L.length, (q.i || 0) + 24); k += 6) d = Math.min(d, hyp(x - L[k].x, y - L[k].y) - 42); } return d; };
      yield* go(S, 8.6, (u, g) => {
        S.r = lerp(430, 318, Math.min(1, g / 5)); const pl = S.path[S.path.length - 1]; S.path.push({ t: G.t, x: P.x, y: P.y, mv: P.moving || P.dashT > 0, f: Math.cos(P.moveAng || 0) < 0 }); if (S.path.length > 1400) S.path.shift();
        if (n < BORN.length && g > BORN[n]) { const q = { s: G.t, ts: S.path[0].t, back: 0, x: S.path[0].x, y: S.path[0].y, i: 0, n, b: G.t }; S.ec.push(q); n++; Sfx.at('giggle', q, 1.1); BFX.extra(q.x, q.y, 40, 10, EF(b)); }
        for (const q of S.ec) { const p = at(q); q.mv = p.mv; q.f = p.f; q.x = p.x; q.y = p.y; if (hyp(P.x - q.x, P.y - q.y) < 30 && G.t - q.b > 0.4 && P.dashT <= 0 && hit(S, 9, null, 0.8)) { q.back += 0.9; q.i = 0; q.hit = G.t; Sfx.at('giggle', P, 1.3); say('追上你了', '#ffb0e0'); } }
        if (m < ROSE.length && g > ROSE[m]) { m++; bomb(b, S, 74, 0.95, 7, '#ff8ac8', 'thorn'); }
        if (hyp(P.x - cx, P.y - cy) > S.r - 8) { const a = Math.atan2(P.y - cy, P.x - cx); hit(S, 7, [-Math.cos(a), -Math.sin(a)], 0.8); P.x = cx + Math.cos(a) * (S.r - 10); P.y = cy + Math.sin(a) * (S.r - 10); }
      }); Sfx.at('chord', b, 1.1); S.pop = G.t; for (const q of S.ec) BFX.extra(q.x, q.y, 40, 12, EF(b)); S.sd = null;
    },

    /* ================= 克羅姆：金色麥浪 ================= */
    *crom1(b, S) {
      const P = G.P; b.anim = 'vanish'; b.inv = 60; Sfx.at('dunk', b); for (const s of [b].concat(b.segs)) { burst(s.x, s.y, 4, '#d8a03a', { s1: 200, g: 600, vz1: 300, glow: false }); yield 0.02; } b.segs.forEach(s => { s.x = b.x; s.y = -400; }); S.run = []; S.grow = 0; const V0 = 430, TV = 0.88, V1 = 1180, dd = t => t < TV ? V0 * t : V0 * TV + V1 * (t - TV), BL = 250, WD = 50; S.dd = dd; S.BL = BL; S.TV = TV;
      S.sd = (x, y) => { let m = 999; for (const q of S.run) { const t = G.t - q.t; if (t < 0.12 || q.end) continue; const d = dd(t), al = (x - q.x) * q.cs + (y - q.y) * q.sn, pp = Math.abs(-(x - q.x) * q.sn + (y - q.y) * q.cs) - WD - 14; if (al > d - BL && al < d + 460) m = Math.min(m, pp); } return m; };
      PMA.dress.crom1(S, { b, P }); Sfx.at('leaves', P, 1.3); yield* go(S, 0.95, u => { S.grow = u; }); S.grow = 1; let la = rand(TAU); const lunge = (a, lead) => { const tx = P.x + P.vx * lead, ty = P.y + P.vy * lead, cs = Math.cos(a), sn = Math.sin(a), q = { x: tx - cs * 560, y: ty - sn * 560, a, cs, sn, t: G.t, k: S.run.length }; S.run.push(q); Sfx.at('serpent', { x: tx - cs * 300, y: ty - sn * 300 }, 0.7); la = a; };
      const GP = [1.45, 1.35, 1.2, 1.1, 0.42, 1.35, 0.4, 0.4, 0.1]; let i = 0, nx = 0.15; yield* go(S, GP.reduce((a, c) => a + c, 0) + 1.75, (u, g) => {
        if (i < GP.length && g > nx) { lunge(la + pick([-1, 1]) * rand(0.9, 2.2), i ? 0.3 : 0); nx += GP[i]; i++; }
        for (const q of S.run) { const t = G.t - q.t, d = dd(t); if (q.end || t < 0) continue; if (d > 1420) { q.end = G.t; continue; } if (t > TV && !q.leap) { q.leap = G.t; Sfx.at('rush', { x: q.x + q.cs * d, y: q.y + q.sn * d }, 1.1); shake(4); } const al = (P.x - q.x) * q.cs + (P.y - q.y) * q.sn, pp = -(P.x - q.x) * q.sn + (P.y - q.y) * q.cs; if (al > d - BL && al < d + 18 && Math.abs(pp) < WD && P.dashT <= 0) { const s = pp > 0 ? 1 : -1; if (hit(S, 11, [-q.sn * s, q.cs * s], 0.9)) { Sfx.at('chomp', P, 1.1); P.px += -q.sn * s * 520; P.py += q.cs * s * 520; } } }
      }); if (!alive(S)) return; S.grow2 = G.t; const [x, y] = inRoom(P.x, P.y - 230, 120); blinkTo(b, x, y); b.segs.forEach((s, i) => { s.x = x; s.y = y + 20 + i * 5; }); b.anim = 'roar'; Sfx.at('serpent', b, 1.2); BFX.debris(x, y, 20, { rock: ['#d8a03a', '#ffe08a', '#7a4a1a'] }, 1); shake(9);
    },

    /* ================= 三首火龍：翼掀火海 ================= */
    *dragon1(b, S) {
      const P = G.P; S.w = []; PMA.dress.dragon1(S, { b, P }); yield* flyUp(b, 200); b.inv = 60; const wave = (a, dist0, v) => { const cs = Math.cos(a), sn = Math.sin(a), w = { cs, sn, a, v, t: G.t, p: P.x * cs + P.y * sn - dist0, x: P.x, y: P.y, n: S.w.length }; S.w.push(w); return w; }, pos = w => w.p + w.v * (G.t - w.t); S.pos = pos;
      S.want = () => { let g = 1e9, q = null; for (const w of S.w) { if (w.end || w.hit) continue; const d = P.x * w.cs + P.y * w.sn - pos(w); if (d > -10 && d < g) { g = d; q = w; } } return q && g < 74 ? { dash: q.a + Math.PI } : null; };
      const down = Math.PI / 2, SEQ = [[0.1, down, 0], [1.55, -down + 0.25, 0], [2.95, down + 0.7, 0], [4.25, 0, 0], [5.55, down, 1], [6.95, -down - 0.5, 0], [7.8, -down - 0.5, 0], [9.1, down - 0.6, 1]]; let i = 0, f = 0, flip = Math.random() < 0.5 ? 1 : -1; const want = { x: P.x, y: P.y - 260 };
      yield* go(S, 10.9, (u, g) => {
        while (i < SEQ.length && g > SEQ[i][0]) { const [, a0, two] = SEQ[i++], a = flip > 0 ? a0 : Math.PI - a0, v = 370 + i * 6; wave(a, 500, v); if (two) wave(a + Math.PI, 690, v); S.src = a; BFX.flap(b, 1.6); Sfx.at('wing', b, 1.4); Sfx.at('gust', P, 0.9); after(0.25, () => { if (alive(S)) Sfx.at('fire_start', P, 1); }); foeShot(b); b.pulse = G.t; shake(5); }
        const s = S.src === undefined ? down : S.src, [x, y] = inRoom(P.x - Math.cos(s) * 130, P.y > 350 ? P.y - 285 : P.y + 270, 40); b.x += (x - b.x) * Math.min(1, G.dt * 3); b.y += (y - b.y) * Math.min(1, G.dt * 3); b.facing = s; b.anim = 'fly'; b.z = 205 + Math.sin(G.t * 4) * 10; f += G.dt; if (f > 0.5) { f = 0; BFX.flap(b, 0.6); }
        let on = 0; for (const w of S.w) { if (w.end) continue; const p = pos(w), d = P.x * w.cs + P.y * w.sn - p; if (d < -640) { w.end = G.t; continue; } if (Math.abs(d) < 320) on = 1; if (Math.abs(d) < 24 && !w.hit) { if (P.dashT > 0 || P.inv > 0) { if (!w.thru) { w.thru = 1; say('穿過去了', '#ffe9b0'); Sfx.at('whoosh', P, 0.9); } } else if (hit(S, 11, [w.cs, w.sn], 0.4)) { w.hit = 1; P.px += w.cs * 420; P.py += w.sn * 420; Sfx.at('fireburst', P, 1); } } } if (on) Sfx.hold('pmwv', 'burn_loop', P, 0.8);
      }); S.want = null; if (!alive(S)) return; PMV.kit.close(S); yield* flyLand(b);
    },

    /* ================= 貝武夫：深湖之底 ================= */
    *beowulf1(b, S) {
      const P = G.P; Object.assign(S, { air: 1, v: [], fish: [], lv: 0 }); PMA.dress.beowulf1(S, { b, P }); yield* warp(b, 'drop', ...inRoom(P.x, P.y - 280, 110)); Sfx.at('dunk', P, 1.2); Sfx.at('tide_loop', P, 1); let last = P.hp, vt = 0.05, ft = 1.5, dr = 0, n = 0; const live = q => G.t > q.t + 0.75 && G.t < q.t + q.L;
      S.live = live; S.sd = (x, y) => { if (S.air > 0.62) return 999; let m = -1e9; for (const q of S.v) if (G.t < q.t + q.L - 0.35) m = Math.max(m, 56 - hyp(q.x - x, q.y - y)); return m < -1e8 ? 999 : m; };
      yield* go(S, 0.8, u => { S.lv = u; }); yield* go(S, 9.6, (u, g) => {
        S.lv = 1; Sfx.hold('pmlk', 'vortex_loop', P, 0.35); vt -= G.dt; ft -= G.dt; if (vt <= 0 && g < 8.4) { vt = 1.85; const a = rand(TAU), r = rand(200, 300), [x, y] = spot(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, 90); S.v.push({ x, y, t: G.t, L: 3.1, n: n++ }); Sfx.at('bubble', { x, y }, 1.1); }
        S.v = S.v.filter(q => G.t < q.t + q.L + 0.4); let inB = null; for (const q of S.v) if (live(q) && hyp(P.x - q.x, P.y - q.y) < 66) inB = q; if (inB) { if (S.air < 0.5 && !inB.used) { inB.used = 1; Sfx.at('bubble', P, 1.3); say('換氣', '#bff4ff'); } S.air = Math.min(1, S.air + G.dt * 3.4); } else S.air = Math.max(0, S.air - G.dt / 3.3); S.inB = inB;
        dr -= G.dt; if (S.air <= 0 && dr <= 0) { dr = 0.8; S.cd = 0; if (hit(S, 8, [0, 0])) { say('嗆到了', '#9ad8ff'); Sfx.at('gurgle', P, 1); last = P.hp; } }
        if (ft <= 0 && g < 8.2) { ft = 2.05; const a = pick([0, Math.PI]) + rand(-0.35, 0.35), L = 1500, x = P.x + P.vx * 0.3 - Math.cos(a) * L / 2, y = P.y + P.vy * 0.3 - Math.sin(a) * L / 2; addTele({ type: 'line', x, y, ang: a, len: L, w: 78, delay: 1.05, dmg: 8 * b.dmgMul, owner: b, color: '#7fd8e8', act: 0, fx: 'none', pm: 1, art: 1, snd: 'splash' }); S.fish.push({ x, y, a, L, t: G.t, T: 1.05, k: S.fish.length }); Sfx.at('moan', P, 0.8); }
        if (P.hp < last - 0.5) S.n++; last = P.hp;
      }); S.sd = null; Sfx.at('wavecrash', P, 1); yield* go(S, 0.5, u => { S.lv = 1 - u; });
    },

    /* ================= 巴羅爾：別看他 ================= */
    *balor1(b, S) {
      const P = G.P; Object.assign(S, { eyes: [], u: 0, on: true, k: -1 }); PMA.dress.balor1(S, { b, P }); yield* warp(b, 'glass', ...inRoom(P.x, P.y - 250, 120)); Sfx.at('giant', b, 1); const N = [1, 1, 2, 2, 3, 3], D = [1.95, 1.6, 1.65, 1.4, 1.5, 1.3]; let last = 0;
      const dirs = () => S.eyes.map(e => angTo(P, e)), safe = () => { let x = 0, y = 0; for (const a of dirs()) { x += Math.cos(a); y += Math.sin(a); } return Math.atan2(-y, -x); }; S.want = () => S.eyes.length && S.k >= 0 ? { face: safe() } : null; S.safe = safe; S.bad = () => S.eyes.length > 0 && dirs().some(a => Math.abs(angDiff(P.aim, a)) < 1.2);
      yield* go(S, 0.5); for (let k = 0; k < N.length && alive(S); k++) {
        S.k = k; S.u = 0; let a0 = last + rand(1.6, 4.6); last = a0; const n = N[k]; S.eyes = Array.from({ length: n }, (_, i) => { const a = a0 + (i - (n - 1) / 2) * 0.82; return { x: P.x + Math.cos(a) * 255, y: P.y + Math.sin(a) * 255, t: G.t + i * 0.07 }; }); if (!k) { S.eyes[0].x = b.x; S.eyes[0].y = b.y - 30; S.eyes[0].self = 1; } Sfx.at('gaze_start', P, 0.9); dW(b, 'cast', angTo(b, P));
        yield* go(S, D[k], u => { S.u = u; Sfx.hold('pmey', 'gaze_loop', P, 0.2 + u * 0.7); }); if (!alive(S)) return; S.bt = G.t; S.fe = S.eyes; dS(b, 'cast'); Sfx.at('explode', P, 0.8); flashScreen('#ff9a4a', 0.28, 0.25); shake(9); buzz([24, 20, 50]); if (S.bad()) { S.cd = 0; if (hit(S, 13, [Math.cos(safe()), Math.sin(safe())])) { P.snare = G.t + 0.45; say('對上眼了', '#ffb06a', true); S.st = G.t; } } else say('沒看見', '#c8d8ff'); S.eyes = []; S.u = 0; yield* go(S, 0.34);
      } S.k = -1; S.want = null;
    },

    /* ================= 凱思琳：命運紡錘 ================= */
    *cethlenn1(b, S) {
      const P = G.P, room = G.room, SNAP = 405; Object.assign(S, { sp: [], SNAP, u: 0 }); PMA.dress.cethlenn1(S, { b, P }); yield* warp(b, 'drop', ...inRoom(P.x, P.y - 270, 110)); Sfx.at('chant', b, 1); let last = P.hp;
      S.want = () => { const L = S.sp.filter(q => !q.cut); if (!L.length) return null; let best = null, bd = 1e9; for (const q of L) for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, x = q.x + Math.cos(a) * (SNAP + 14), y = q.y + Math.sin(a) * (SNAP + 14); if (x < 40 || y < 40 || x > room.W - 40 || y > room.H - 40) continue; const d = hyp(x - P.x, y - P.y); if (d < bd) { bd = d; best = { x, y }; } } return best; };
      for (const [n, T] of [[2, 4.3], [3, 6.4]]) {
        const a0 = rand(TAU); S.sp = Array.from({ length: n }, (_, i) => { const a = a0 + i / n * TAU, [x, y] = spot(P.x + Math.cos(a) * 215, P.y + Math.sin(a) * 215, 80); return { x, y, t: G.t + i * 0.12, cut: 0, k: i }; }); S.t9 = G.t; S.T = T; Sfx.at('spin_loop', P, 0.8); Sfx.at('fate', b, 1.2); dS(b, 'cast'); let jt = 1.1;
        yield* go(S, T, u => { S.u = u; Sfx.hold('pmsp', 'spin_loop', P, 0.3 + u * 0.4); let px2 = 0, py2 = 0; for (const q of S.sp) { if (q.cut || G.t < q.t + 0.25) continue; const d = hyp(P.x - q.x, P.y - q.y); q.ts = clamp((d - 200) / (SNAP - 200), 0, 1); if (d > SNAP) { q.cut = G.t; q.px = P.x; q.py = P.y; Sfx.at('whipcrack', P, 1.2); Sfx.at('pluck', q, 1); hitstop(0.05); shake(5); buzz(20); say('扯斷一條', '#ffe9b0'); BFX.debris((P.x + q.x) / 2, (P.y + q.y) / 2, 6, { rock: ['#ffdf86', '#ffffff'] }, 0.7); continue; } if (d > 230) { const f = Math.min(95, (d - 230) * 0.6); px2 += (q.x - P.x) / d * f; py2 += (q.y - P.y) / d * f; } } if (P.dashT <= 0) { P.x += px2 * G.dt; P.y += py2 * G.dt; } jt -= G.dt; if (jt <= 0 && u < 0.8) { jt = 1.45; bomb(b, S, 66, 0.9, 7, '#8ef0a0', 'spear'); } if (P.hp < last - 0.5) S.n++; last = P.hp; if (S.sp.every(q => q.cut)) S.done = 1; }); if (!alive(S)) return;
        const L = S.sp.filter(q => !q.cut); S.sn = G.t; if (L.length) { Sfx.at('unsheathe', P, 1.3); Sfx.at('slash', P, 1.2); for (const q of L) { S.cd = 0; P.inv = Math.min(P.inv, 0); hit(S, 9, [q.x - P.x, q.y - P.y]); q.cut = G.t; q.px = P.x; q.py = P.y; } last = P.hp; say('線被剪斷了', '#ff8a8a', true); } else say('全部扯斷', GOLD); yield* go(S, 0.6);
      } S.want = null;
    },

    /* ================= 雙龍：紅白交疊 ================= */
    *ddraig1(b, S) {
      const P = G.P, o = b.tw, E = [b, o]; for (const e of E) { e.mode = 'still'; e.contact = 0; e.thru = true; e.act = 'flap'; e.anim = 'windup'; e.inv = 60; BFX.flap(e, 1.2); } S.z = null; S.u = 0; PMA.dress.ddraig1(S, { b, o, P }); yield 0.35; const F0 = E.map(e => e.def.fly); for (const e of E) { e.def.fly = true; }
      const hov = () => E.forEach((e, i) => { const [x, y] = inRoom(P.x + (i ? 165 : -165), P.y - 330, 30); e.x += (x - e.x) * Math.min(1, G.dt * 4); e.y += (y - e.y) * Math.min(1, G.dt * 4); e.alt = lerp(e.alt || 0, 120, Math.min(1, G.dt * 4)); e.facing = i ? Math.PI : 0; if (!(e.sp > G.t)) e.anim = 'fly' + (Math.floor(G.t * 11 + i * 2) % 4); if (Math.random() < 0.05) Sfx.at('wing', e, 0.5); });
      const mar = (z, x, y) => { if (z.ring) { const r = hyp(x - z.x, y - z.y); return Math.min(r - z.r1, z.r2 - r); } return z.w / 2 - Math.abs((x - z.x) * z.nx + (y - z.y) * z.ny); }; S.mar = mar; S.sd = (x, y) => S.z ? mar(S.z, x, y) - 10 : 999; try {
        yield* go(S, 0.6, hov); const D = [1.95, 1.75, 1.65, 1.5, 1.4], KD = ['bar', 'ring', 'bar', 'ring', 'bar']; for (let k = 0; k < D.length && alive(S); k++) {
          const a = rand(TAU), nx = Math.cos(a), ny = Math.sin(a), s = pick([-1, 1]), of = rand(190, 250); S.u = 0; if (KD[k] === 'bar') { let [x, y] = inRoom(P.x + nx * s * of, P.y + ny * s * of, 110); S.z = { nx, ny, x, y, w: 140 - k * 5, t: G.t }; } else { const [x, y] = inRoom(P.x + nx * 60, P.y + ny * 60, 260), r = 190 + (k > 1 ? 20 : 0); S.z = { ring: 1, x, y, r1: r, r2: r + 128 - k * 5, t: G.t }; } Sfx.at('fuse', P, 0.9); Sfx.at('inhale', b, 0.7);
          yield* go(S, D[k], u => { S.u = u; hov(); Sfx.hold('pmrw', 'burn_loop', P, 0.2 + u * 0.5); }); if (!alive(S)) return; S.bt = G.t; S.bz = S.z; for (const e of E) { e.act = 'cast'; e.anim = 'strike'; e.sp = G.t + 0.4; e.pulse = G.t; } Sfx.at('fireburst', P, 1.1); Sfx.at('glass', P, 1.1); Sfx.at('geyser', P, 0.8); shake(11); buzz([24, 20, 40]); const m = mar(S.z, P.x, P.y); if (m < -5 && P.dashT <= 0) { const z = S.z, inR = z.ring ? hyp(P.x - z.x, P.y - z.y) < z.r1 : (P.x - z.x) * z.nx + (P.y - z.y) * z.ny < 0; if (hit(S, 13)) say(inR ? '燒傷' : '凍傷', inR ? '#ff9a4a' : '#9ad8ff', true); } S.z = null; yield* go(S, 0.42, hov); }
      } finally { E.forEach((e, i) => { e.def.fly = F0[i]; if (e.dead) return; e.alt = 0; e.inv = 0; e.thru = false; e.anim = null; e.act = null; e.landT = G.t; BFX.dustWave(e.x, e.y, 150, EF(e), 0.4); }); } Sfx.at('dragon_land', b); shake(7); opened(o, S.n ? 1.2 : 2.4);
    },

    /* ================= 貝希爾：腳下生雷 ================= */
    *beithir1(b, S) {
      const P = G.P, [cx, cy] = inRoom(P.x, P.y, 330); Object.assign(S, { q: 0, orb: [], cx, cy }); PMA.dress.beithir1(S, { b, P }); b.anim = 'vanish'; b.inv = 60; for (let i = 0; i < 4; i++) BFX.bolt({ x: b.x + rand(-60, 60), y: b.y + rand(-40, 40), delay: i * 0.05 }, '#ffe27a'); Sfx.at('thunder', b, 1.2); yield* go(S, 0.5);
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rand(-0.3, 0.3), v = a + rand(1, 2.4); S.orb.push({ x: cx + Math.cos(a) * 270, y: cy + Math.sin(a) * 290, vx: Math.cos(v) * 185, vy: Math.sin(v) * 185, t: G.t + i * 0.1, k: i }); }
      S.sd = (x, y) => { let d = 999; for (const o of S.orb) d = Math.min(d, hyp(x - o.x - o.vx * 0.15, y - o.y - o.vy * 0.15) - 46); return d; }; let wa = 0; S.want = () => { let best = wa, bv = -1e9; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = P.x + Math.cos(a) * 95, y = P.y + Math.sin(a) * 95; if (x < 40 || y < 40 || x > G.room.W - 40 || y > G.room.H - 40) continue; const v = Math.min(70, S.sd(x, y)) + Math.min(70, S.sd(P.x + Math.cos(a) * 45, P.y + Math.sin(a) * 45)) + Math.cos(angDiff(wa, a)) * 26 - Math.max(0, hyp(x - cx, y - cy) - 250) * 0.3; if (v > bv) { bv = v; best = a; } } wa = best; return { x: P.x + Math.cos(best) * 120, y: P.y + Math.sin(best) * 120 }; };
      yield* go(S, 8.4, (u, g) => {
        const sp = hyp(P.vx, P.vy), still = sp < 95 && P.dashT <= 0; S.q = clamp(S.q + (still ? G.dt / 0.8 : -G.dt / 0.75), 0, 1.01); S.still = still; if (S.q > 0.35) Sfx.hold('pmst', 'beam', P, S.q * 0.6); if (S.q >= 1) { S.q = 0; S.zt = G.t; BFX.bolt({ x: P.x, y: P.y, delay: 0 }, '#fff3a0'); Sfx.at('zap', P, 1.4); Sfx.at('thunder', P, 0.8); shake(8); S.cd = 0; if (hit(S, 10, [Math.cos(P.moveAng || 0), Math.sin(P.moveAng || 0)])) say('別停下來', '#ffe27a', true); }
        const k = 1 + g * 0.045; for (const o of S.orb) { if (G.t < o.t) continue; o.x += o.vx * k * G.dt; o.y += o.vy * k * G.dt; if (Math.abs(o.x - cx) > 300 && (o.x - cx) * o.vx > 0) { o.vx *= -1; o.b = G.t; } if (Math.abs(o.y - cy) > 370 && (o.y - cy) * o.vy > 0) { o.vy *= -1; o.b = G.t; } if (hyp(P.x - o.x, P.y - o.y) < 34 && P.dashT <= 0 && hit(S, 8, [P.x - o.x, P.y - o.y], 0.7)) { Sfx.at('zap', P, 1.1); P.px += (P.x - o.x) * 9; P.py += (P.y - o.y) * 9; } }
        if (Math.random() < 0.012) Sfx.at('thunder', P, 0.35);
      }); S.sd = S.want = null; if (!alive(S)) return; const [x, y] = inRoom(P.x, P.y - 220, 110); BFX.bolt({ x, y, delay: 0 }, '#ffffff'); blinkTo(b, x, y); b.anim = 'roar'; Sfx.at('thunder', b, 1.2); shake(10);
    },

    /* ================= 公羊角蛇：順日繞石 ================= */
    *ramhorn1(b, S) {
      const P = G.P, [cx, cy] = inRoom(P.x, P.y, 330), a0 = rand(TAU), T = 10.4; S.st = [0, 1, 2].map(i => { const a = a0 + i / 3 * TAU, [x, y] = spot(cx + Math.cos(a) * 225, cy + Math.sin(a) * 235, 130); return { x, y, q: 0, a: null, done: 0, k: i }; }); S.T = T; S.u = 0; PMA.dress.ramhorn1(S, { b, P, cx, cy }); b.inv = 60; b.act = null; Sfx.at('horn', P, 1); let last = P.hp, dt0 = 1.9, dash = null; b.def.fly = true;
      S.want = () => { const L = S.st.filter(q => !q.done); if (!L.length) return null; const q = L.reduce((p, c) => c.q - hyp(c.x - P.x, c.y - P.y) / 120 > p.q - hyp(p.x - P.x, p.y - P.y) / 120 ? c : p), a = Math.atan2(P.y - q.y, P.x - q.x) + 0.75; return { x: q.x + Math.cos(a) * 78, y: q.y + Math.sin(a) * 78 }; };
      yield* go(S, 0.6); yield* go(S, T, (u, g) => {
        S.u = u; for (const q of S.st) { if (q.done) continue; const d = hyp(P.x - q.x, P.y - q.y); if (d < 46) { const a = Math.atan2(P.y - q.y, P.x - q.x); P.x = q.x + Math.cos(a) * 46; P.y = q.y + Math.sin(a) * 46; } if (d < 165) { const a = Math.atan2(P.y - q.y, P.x - q.x); if (q.a !== null) { const v = angDiff(q.a, a); q.q = clamp(q.q + (v > 0 ? v : v * 1.4), 0, TAU); if (Math.floor(q.q / (TAU / 6)) > (q.n || 0)) { q.n = Math.floor(q.q / (TAU / 6)); Sfx.at('pluck', P, 0.6 + q.n * 0.08); } } q.a = a; if (q.q > TAU * 0.965) { q.done = G.t; Sfx.at('chime' in Sfx ? 'chime' : 'holy', q, 1); Sfx.at('rockbreak', q, 0.6); shake(5); buzz(20); say('封住了', GOLD); BFX.debris(q.x, q.y, 10, { rock: ['#ffe08a', '#c8d8a0'] }, 0.8); } } else { q.a = null; q.q = Math.max(0, q.q - G.dt * 0.5); q.n = Math.floor(q.q / (TAU / 6)); } }
        dt0 -= G.dt; if (dt0 <= 0 && u < 0.86) { dt0 = 2.35; const a = angTo(b, P), L = 1300, x = P.x - Math.cos(a) * 520, y = P.y - Math.sin(a) * 520; addTele({ type: 'line', x, y, ang: a, len: L, w: 76, delay: 1.0, dmg: 8 * b.dmgMul, owner: b, color: '#ffd76a', act: 0, fx: 'none', pm: 1, snd: 'rush' }); dash = { x, y, a, t: G.t + 0.9, L }; Sfx.at('snort', P, 0.9); }
        if (dash && G.t > dash.t) { const k = (G.t - dash.t) / 0.5; if (k > 1) dash = null; else { b.x = dash.x + Math.cos(dash.a) * dash.L * k; b.y = dash.y + Math.sin(dash.a) * dash.L * k; b.facing = dash.a; b.act = 'dash'; b.anim = 'strike'; } } if (!dash || G.t < dash.t) { const w = dash ? [dash.x, dash.y] : [cx + Math.cos(G.t * 0.9) * 470, cy + Math.sin(G.t * 0.9) * 520], d = hyp(w[0] - b.x, w[1] - b.y) || 1; b.x += (w[0] - b.x) * Math.min(1, G.dt * 3.2); b.y += (w[1] - b.y) * Math.min(1, G.dt * 3.2); if (d > 8) b.facing = Math.atan2(w[1] - b.y, w[0] - b.x); b.anim = null; b.act = null; }
        if (P.hp < last - 0.5) S.n++; last = P.hp; if (S.st.every(q => q.done) && !S.all) { S.all = G.t; }
      }); S.want = null; if (!alive(S)) return; const L = S.st.filter(q => !q.done); S.end = G.t; if (L.length) { Sfx.at('explode', P, 1); shake(12); flashScreen('#ffd76a', 0.3, 0.3); for (const q of L) { S.cd = 0; P.inv = Math.min(P.inv, 0); hit(S, 8, [P.x - q.x, P.y - q.y]); } } b.def.fly = false; const [x, y] = inRoom(cx, cy, 120); b.x = x; b.y = y; yield 0.2;
    },

    /* ================= 奧利菲斯特：腹中笛聲 ================= */
    *oilliph1(b, S) {
      const P = G.P; Object.assign(S, { nt: [], got: 0, miss: 0 }); b.anim = 'strike'; Sfx.at('inhale', b, 1.4); yield* go(S, 0.35); b.anim = 'vanish'; b.pmh = true; b.inv = 60; PMA.dress.oilliph1(S, { b, P }); Sfx.at('chomp', P, 1.4); flashScreen('#2a0a14', 0.9, 0.5); shake(14); Story.bark('narr', '四周一黑。肚子裡，有人還在吹笛。');
      S.sd = (x, y) => { const L = S.nt.filter(q => !q.res).sort((p, q) => p.t - q.t); return L.length ? 50 - hyp(L[0].x - x, L[0].y - y) : 999; }; yield* go(S, 0.9); const N = 10; let px0 = P.x, py0 = P.y, i = 0, nx = 0, la = rand(TAU); const land = q => { q.res = G.t; if (hyp(P.x - q.x, P.y - q.y) < 60) { q.ok = 1; S.got++; Sfx.at(['pluck', 'harp', 'chord'][q.k % 3], P, 1.1); BFX.extra(q.x, q.y, 36, 8, EF(b)); say(S.got === N ? '全接住了' : '♪', '#ffe9b0'); } else { S.miss++; Sfx.at('gurgle', q, 1.1); Sfx.at('splash', q, 1); shake(6); S.cd = 0; if (hit(S, 7, [P.x - q.x, P.y - q.y])) say('漏掉了', '#ff9a8a'); } };
      yield* go(S, N * 1.02 + 1.7, (u, g) => { if (i < N && g > nx) { nx += i < 5 ? 1.05 : 0.95; la += rand(1.2, 3.4); const r = i ? rand(165, 240) : 130, [x, y] = spot(px0 + Math.cos(la) * r, py0 + Math.sin(la) * r, 90); S.nt.push({ x, y, t: G.t + 1.55, T: 1.55, k: i }); px0 = x; py0 = y; i++; Sfx.at('sing', { x, y }, 0.5); } for (const q of S.nt) if (!q.res && G.t >= q.t) land(q); Sfx.hold('pmbl', 'burrow_loop', P, 0.3); }); S.sd = null; if (!alive(S)) return;
      Sfx.at('gurgle', P, 1.4); Sfx.at('spit', P, 1.4); shake(14); flashScreen('#bff4ff', 0.5, 0.4); const [x, y] = inRoom(P.x, P.y - 220, 110); b.facing = Math.PI / 2; b.pmh = false; blinkTo(b, x, y); b.segs.forEach((s, k) => { s.x = x; s.y = y - 40 * (k + 1); }); b.anim = 'roar';
    },

    /* ================= 奎拉納赫（小）：鑽洞 ================= */
    *caoranach0(b, S) {
      const P = G.P, [cx, cy] = inRoom(P.x, P.y, 290), H = [spot(cx, cy)].concat(Array.from({ length: 6 }, (_, i) => spot(cx + Math.cos(i / 6 * TAU + 0.5) * 190, cy + Math.sin(i / 6 * TAU + 0.5) * 205))).map(([x, y], i) => ({ x, y, k: i })); Object.assign(S, { H, cur: -1, tn: null, up: 0, okN: 0 }); PMA.dress.caoranach0(S, { b, P }); b.anim = 'vanish'; b.inv = 60; BFX.debris(b.x, b.y, 14, DR.ERT, 1); Sfx.at('dunk', b, 1); let from = { x: b.x, y: b.y }, last = P.hp;
      S.sd = (x, y) => S.up && S.w > 0.62 ? hyp(x - H[S.cur].x, y - H[S.cur].y) - 175 : 999; S.want = () => S.cur >= 0 ? S.up && S.w > 0.74 ? null : { x: H[S.cur].x + (P.x > H[S.cur].x ? 44 : -44), y: H[S.cur].y + 6, hit: S.up } : null; yield* go(S, 0.7);
      const W = [1.35, 1.25, 1.15, 1.1, 1.0, 0.95]; for (let i = 0; i < W.length && alive(S); i++) {
        let c; do c = Math.floor(rand(7)); while (c === S.cur || hyp(H[c].x - P.x, H[c].y - P.y) > 330); const h = H[c]; S.tn = { x0: from.x, y0: from.y, x1: h.x, y1: h.y, t: G.t, T: 0.62 }; S.cur = c; Sfx.at('burrow_loop', P, 0.9); yield* go(S, 0.62, () => { Sfx.hold('pmdg', 'burrow_loop', P, 0.8); }); S.tn = null; h.sh = G.t; Sfx.at('creak', h, 0.8); yield* go(S, 0.2); if (!alive(S)) return;
        blinkTo(b, h.x, h.y); b.x = h.x; b.y = h.y; b.inv = 0; b.anim = 'roar'; b.act = null; b.facing = angTo(b, P); S.up = 1; Sfx.at('hiss', b, 1.1); BFX.debris(h.x, h.y, 10, DR.ERT, 0.9); const hp0 = b.hp; let ok = 0; for (let g = 0; g < W[i] && alive(S); g += G.dt) { S.w = g / W[i]; b.mode = 'still'; if (b.hp < hp0 - 0.5) { ok = 1; break; } if (S.w > 0.62) b.anim = 'windup'; yield 0; } S.up = 0; if (!alive(S)) return;
        if (ok) { S.okN++; h.ok = G.t; Sfx.at('squelch', b, 1.2); hitstop(0.05); shake(5); floatText(h.x, h.y - 60, '打中了', GOLD, true); yield* go(S, 0.18); } else { S.bt = G.t; S.bh = h; dS(b, 'cast'); Sfx.at('barbs', b, 1.2); shake(9); boomFx(h.x, h.y, 185, '#c88a6a'); if (hyp(P.x - h.x, P.y - h.y) < 180) hit(S, 10, [P.x - h.x, P.y - h.y]); for (let k = 0; k < 12; k++) shoot(b, k / 12 * TAU, 270, 6 * b.dmgMul, { color: '#c88a6a', r: 6, g: 'bristle' }); yield* go(S, 0.3); }
        b.anim = 'vanish'; b.inv = 60; BFX.debris(h.x, h.y, 6, DR.ERT, 0.8); from = h; if (P.hp < last - 0.5) S.n++; last = P.hp;
      } S.want = S.sd = null; if (!alive(S)) return; const [x, y] = inRoom(cx, cy - 60, 100); blinkTo(b, x, y); if (S.okN > 3) { b.anim = 'tired'; notice('牠被你敲得頭昏眼花', '#9be86b'); }
    },

    /* ================= 奎拉納赫（中）：寄生 ================= */
    *caoranach1(b, S) {
      const P = G.P, [cx, cy] = inRoom(P.x, P.y, 330), a0 = rand(TAU); S.ns = Array.from({ length: 4 }, (_, i) => { const a = a0 + i / 4 * TAU, [x, y] = spot(cx + Math.cos(a) * 255, cy + Math.sin(a) * 275, 90); return { x, y, k: i, dead: 0 }; }); S.bug = null; PMA.dress.caoranach1(S, { b, P }); yield* warp(b, 'drop', ...inRoom(cx, cy - 20, 120)); if (dist(b, P) < 170) MX.shove(b.x, b.y, 700); Sfx.at('squelch', b, 1.3); let last = P.hp; const D = [2.35, 2.05, 1.85, 1.7], live = () => S.ns.filter(q => !q.dead); S.sd = (x, y) => S.bug && live().length ? 112 - near(live(), x, y)[0] : 999;
      yield* go(S, 0.6); for (let i = 0; i < D.length && live().length && alive(S); i++) {
        S.bug = { t: G.t, T: D[i], k: i }; dS(b, 'cast'); Sfx.at('spit', b, 1.3); Sfx.at('squelch', P, 1); say(i ? '又一隻！' : '蟲爬到身上了', '#ff9a8a', !i); let bm = 0.75; yield* go(S, D[i], (u, g) => { S.bu = u; const bp = Math.floor(g / Math.max(0.12, 0.42 - u * 0.3)); if (bp !== S.bp) { S.bp = bp; Sfx.at('tele', P, 0.35 + u * 0.4); } bm -= G.dt; if (bm <= 0 && u < 0.55) { bm = 9; bomb(b, S, 64, 0.8, 6, '#c88a6a', 'chomp'); } b.facing = angTo(b, P); }); if (!alive(S)) return;
        const L = live(), [d, q] = near(L, P.x, P.y); S.bug = null; S.bt = G.t; S.bx = P.x; S.by = P.y; Sfx.at('explode', P, 1.1); Sfx.at('squelch', P, 1.3); shake(11); buzz([30, 20, 50]); if (q && d < 128) { q.dead = G.t; Sfx.at('poof', q, 1.2); BFX.debris(q.x, q.y, 14, { rock: ['#e8dcc0', '#ff8a7a', '#6e3436'] }, 1.1); say('炸掉一個巢', '#9be86b', true); damageEnemy(b, b.maxHp * 0.008, { color: GOLD }); b.inv = 60; } else { S.cd = 0; if (hit(S, 12, [0, 0])) say('在你身上炸開', '#ff8a7a', true); } if (P.hp < last - 0.5 && !(q && d < 128)) S.n = Math.max(S.n, 1); last = P.hp; yield* go(S, 0.55);
      } S.sd = null; if (!alive(S)) return; const L = live(); if (L.length) { Sfx.at('hissbig', P, 1); for (const q of L) { q.dead = G.t; q.bad = 1; for (let k = 0; k < 10; k++) shoot({ x: q.x, y: q.y, r: 6, def: b.def, kind: b.kind, facing: 0 }, k / 10 * TAU, 230, 6 * b.dmgMul, { color: '#c88a6a', r: 6 }); } } else notice('巢全被你炸光了', '#9be86b'); yield* go(S, 0.4);
    },

    /* ================= 梅赫（三顆心）：萬蛇窟 ================= */
    *meiche3(b, S) {
      const P = G.P, N = 48, [cx, cy] = inRoom(P.x, P.y, 300), R = new Array(N).fill(520), idx = a => ((Math.round(a / TAU * N) % N) + N) % N; Object.assign(S, { cx, cy, R, N, cutT: -9 }); S.rad = a => { const f = ((a / TAU * N) % N + N) % N, i = Math.floor(f); return lerp(R[i], R[(i + 1) % N], f - i); }; PMA.dress.meiche3(S, { b, P }); yield* warp(b, 'fly', ...inRoom(cx, cy - 380, 60)); Sfx.at('hissbig', P, 1.2);
      S.sd = (x, y) => S.rad(Math.atan2(y - cy, x - cx)) - hyp(x - cx, y - cy) - 26; const edge = () => { let d = 1e9, a = 0; for (let i = 0; i < N; i += 1) { const t = i / N * TAU, x = cx + Math.cos(t) * R[i], y = cy + Math.sin(t) * R[i], v = hyp(x - P.x, y - P.y); if (v < d) { d = v; a = Math.atan2(y - P.y, x - P.x); } } return [a, d]; }; S.want = () => { const [a, d] = edge(); return { x: cx, y: cy, face: a, hit: d < 235 }; };
      let la = P.atkAt, lc = P.castAt; yield* go(S, 9.2, (u, g) => {
        const v = (g < 0.6 ? 260 : 92 + g * 5); for (let i = 0; i < N; i++) R[i] = Math.max(6, R[i] - v * G.dt * (0.86 + 0.28 * Math.sin(i * 1.7 + g * 1.3))); Sfx.hold('pmsn', 'slither_loop', P, 0.7); const [ea, ed] = edge(); if (!mouseAim() && !P.moving && P.atkCd <= 0.02) P.aim = ea;   // 站定時自動對準最近的蛇群
        const push = (w, amt, far) => { let n = 0; for (let i = 0; i < N; i++) { const t = i / N * TAU, x = cx + Math.cos(t) * R[i], y = cy + Math.sin(t) * R[i], d = hyp(x - P.x, y - P.y), q = Math.abs(angDiff(P.aim, Math.atan2(y - P.y, x - P.x))); if (q < w && d < far) { R[i] = Math.min(500, R[i] + amt * (1 - q / w * 0.45)); n++; if (Math.random() < 0.4) BFX.bit({ k: 'petal', x, y, z: 10, vx: Math.cos(P.aim) * rand(80, 260), vy: Math.sin(P.aim) * rand(80, 260), vz: rand(60, 220), g: 500, s: 2, col: pick(SC3), l: 0.6, p: 1 }); } } if (n) { S.cutT = G.t; S.cutA = P.aim; Sfx.at('squelch', P, 0.7); } };
        if (P.atkAt !== la) { la = P.atkAt; const c = P.chgAt === P.atkAt; push(c ? 1.25 : 0.8, (c ? 230 : 84) * (P.weapon === 'fists' ? 0.6 : P.weapon === 'bow' ? 0.85 : 1), P.weapon === 'bow' ? 420 : 270); } if (P.castAt !== lc) { lc = P.castAt; push(3.2, 70, 420); }
        const a = Math.atan2(P.y - cy, P.x - cx), d = hyp(P.x - cx, P.y - cy); if (d > S.rad(a) - 12) { const c = Math.cos(a), s = Math.sin(a), h = d < 40 ? [0, 0] : [-c, -s]; if (P.dashT <= 0 && hit(S, 8, h, 0.8)) { say('被咬了', '#ff8a9a'); Sfx.at('bite', P, 1.1); const k = idx(a), jw = d < 70 ? 23 : 6; for (let j = -jw; j <= jw; j++) R[(k + j + N) % N] = Math.min(480, R[(k + j + N) % N] + 95); } P.x -= c * Math.min(8, d) * G.dt * 20; P.y -= s * Math.min(8, d) * G.dt * 20; }
      }); S.sd = S.want = null; S.fl = G.t; Sfx.at('hiss', P, 1); yield* go(S, 0.4, u => { for (let i = 0; i < N; i++) R[i] += 900 * G.dt; }); const [x, y] = inRoom(P.x, P.y - 210, 100); if (alive(S)) blinkTo(b, x, y);
    },

    /* ================= 梅赫（兩顆心）：別動，蛇在聽 ================= */
    *meiche2(b, S) {
      const P = G.P, m = b.dmgMul, D = [1.7, 1.35, 1.1, 1.45, 0.95, 1.2]; b.mode = 'still'; b.inv = 60; dW(b, 'cast'); let bad = 0, lit = 0; Object.assign(S, { tb: G.t + D[0], T0: D[0], quick: 1, bt: -9 }); b.hush = () => S.tb; PMA.dress.meiche2(S, { b, P });
      for (let i = 0; i < D.length && alive(S); i++) {
        S.T0 = D[i]; S.tb = G.t + D[i]; S.k = i; if (i) { const s = SC3[i % 3], x = P.x, y = P.y; addTele({ type: 'circle', x, y, r: 84, delay: Math.max(0.5, S.T0 - 0.55), dmg: 9 * m, owner: b, color: s, boom: true, act: 0, quiet: true, snd: 'bite' }); DR.snakeRise(x, y, i % 3, Math.max(0.42, S.T0 - 0.63), 0.6); }   // 拍子之間：蛇從你腳下鑽出來，逼你換位置
        while (G.t < S.tb && alive(S)) { if (S.tb - G.t < 0.42 && lit < 1) { lit = 1; Sfx.at('rattle', P, 0.7); } yield 0; } if (!alive(S)) break; lit = 0; dS(b, 'cast'); S.bt = G.t; Sfx.at('stomp', P, 1.3); shake(6); buzz(18);
        let mvd = false; for (let g = 0; g < 0.14; g += G.dt) { if (P.moving || P.dashT > 0) mvd = true; yield 0; } S.mvd = mvd; S.jt = G.t; if (mvd && !P.dead) { bad++; S.n++; const a = angTo(b, P), t = { x: b.x, y: b.y, ang: a, len: dist(b, P), delay: 0.07 }; DR.strike(b, t, i % 3); Sfx.at('bite', P, 1.3); if (P.dashT > 0) P.inv = 0; hurtPlayer(12 * m, { x: b.x, y: b.y, by: b }); say('牠聽見了！', '#ff8a9a', true); } else if (!P.dead) say('……', '#c8ffb0'); yield 0.1; dW(b, 'cast');
      } b.hush = null; if (b.dead) return; b.hushBad = bad;
    },

    /* ================= 梅赫（龍形）：三心輪轉 ================= */
    *meichex(b, S) {
      const P = G.P, [cx, cy] = inRoom(P.x, P.y, 290), TH = 175; S.pl = [0, 1, 2].map(i => { const a = -Math.PI / 2 + i / 3 * TAU, [x, y] = spot(cx + Math.cos(a) * 190, cy + Math.sin(a) * 200, 80); return { x, y, k: i }; }); Object.assign(S, { col: -1, w: [], TH, cx, cy }); PMA.dress.meichex(S, { b, P }); b.inv = 60; const pos = w => w.p + w.v * (G.t - w.t); S.pos = pos; Sfx.at('dragon_big', b, 1); S.nx = () => S.w.find(w => !w.end && P.x * w.cs + P.y * w.sn > pos(w) - TH); S.sd = (x, y) => { const w = S.nx(); return !w || S.col === w.k ? 999 : 44 - hyp(S.pl[w.k].x - x, S.pl[w.k].y - y); };
      const fx = b.x, fy = b.y; yield* go(S, 0.6, u => { const [x, y] = inRoom(cx, cy - 330, 60); b.x = lerp(fx, x, easeK(u)); b.y = lerp(fy, y, easeK(u)); b.anim = 'fly' + (Math.floor(G.t * 11) % 4); }); b.def.fly = true; const GP = [2.3, 2.05, 1.85, 1.7, 1.6, 1.45]; let i = 0, nx = 0, lk = -1, la = rand(TAU); S.ann = null;
      yield* go(S, GP.reduce((a, c) => a + c, 0) + 1.6, (u, g) => {
        if (i < GP.length && g > nx) { let k; do k = Math.floor(rand(3)); while (k === lk); lk = k; la += rand(1.1, 2.6); const cs = Math.cos(la), sn = Math.sin(la), v = 400 + i * 8; S.w.push({ cs, sn, a: la, k, v, t: G.t, p: P.x * cs + P.y * sn - 640 + Math.max(0, i - 3) * 20, n: i }); S.ann = { k, t: G.t }; nx += GP[i]; i++; Sfx.at('hissbig', P, 1); Sfx.at('wing', b, 1.2); dS(b, 'cast'); b.pulse = G.t; }
        b.alt = lerp(b.alt || 0, 60, Math.min(1, G.dt * 3)); if (!(b.pulse > G.t - 0.35)) b.anim = 'fly' + (Math.floor(G.t * 11) % 4); b.facing = angTo(b, P); for (const q of S.pl) if (hyp(P.x - q.x, P.y - q.y) < 50 && S.col !== q.k) { S.col = q.k; S.ct = G.t; Sfx.at('splash', P, 0.9); Sfx.at('soul', P, 0.7); burst(P.x, P.y, 12, SC3[q.k], { s1: 220 }); say(['染成綠色', '染成紅色', '染成紫色'][q.k], SC3[q.k]); }
        for (const w of S.w) { if (w.end) continue; const p = pos(w), d = P.x * w.cs + P.y * w.sn; if (p - TH - 700 > d) { w.end = G.t; continue; } if (d < p && d > p - TH) { Sfx.hold('pmcv', 'slither_loop', P, 1); if (!w.dn) { if (S.col === w.k) { w.dn = 1; say('穿過去了', SC3[w.k]); Sfx.at('wave', P, 1); } else if (P.dashT <= 0) { S.cd = 0; if (hit(S, 12, [w.cs, w.sn])) { w.dn = 1; P.px += w.cs * 500; P.py += w.sn * 500; Sfx.at('bite', P, 1.2); } } } } }
      }); S.sd = null; b.def.fly = false; b.alt = 0; b.landT = G.t; Sfx.at('dragon_land', b, 1); shake(9); BFX.dustWave(b.x, b.y, 200, EF(b), 0.5);
    }
  };
  const easeK = k => k * k * (3 - 2 * k), opened = DR.opened;
  PMV.add(M, {
    dullahan1: ['喪鐘與黃金', '他怕金子，鐘響前撿到一枚', '#9fe8b0', 'dullahan'], queen1: ['換生靈', '另一個你會照你走過的路追上來', '#ffb0e0', 'queen'], crom1: ['金色麥浪', '看麥子往哪邊倒，他就從哪裡來', '#ffd76a', 'crom'], dragon1: ['翼掀火海', '火浪沒有縫，迎著衝刺穿過去', '#ff9a4a', 'dragon'],
    beowulf1: ['深湖之底', '憋不住氣，踩進冒上來的氣泡', '#8fe0f0', 'beowulf'], balor1: ['別看他', '眼睛睜開那一下，背對著它', '#ff8a4a', 'balor'], cethlenn1: ['命運紡錘', '跑遠一點，把線一條一條扯斷', '#ffdf86', 'cethlenn'], ddraig1: ['紅白交疊', '只有冰跟火疊在一起的地方安全', '#f0d8ff', 'ddraig'],
    beithir1: ['腳下生雷', '別停下來，停住就會被雷打中', '#ffe27a', 'beithir'], ramhorn1: ['順日繞石', '順著箭頭繞石頭跑一圈，把它封住', '#ffe08a', 'ramhorn'], oilliph1: ['腹中笛聲', '音符掉下來要去接，漏掉會痛', '#ff9ab0', 'oilliph'],
    caoranach0: ['鑽洞', '看土堆往哪個洞去，搶先打下去', '#d8a878', 'caoranach'], caoranach1: ['寄生', '把身上的蟲帶到巢邊再爆', '#ff9a7a', 'caoranach'], meiche3: ['萬蛇窟', '揮武器把蛇群砍退，別讓牠們合攏', '#a89aff', 'meiche'], meiche2: ['別動，蛇在聽', '心跳那一拍別走動，拍子之間再躲', '#ff4a6a', 'meiche'], meichex: ['三心輪轉', '染上同一種顏色，才穿得過那道牆', '#ff7a90', 'meiche']
  });
})();
