'use strict';
/* ===== HADIS 彼世歸途 — 六條龍壓箱底的大招 =====
   一場只出一次，血量見底前才會用。每一招都先說清楚怎麼破：破得了就換來一段很長的破綻，破不了也只是痛一下。
   - 貝希爾　引雷星陣：插下五根背刺，沿著星形來回竄；打斷任何一根，牠就摔出來
   - 公羊角蛇　頂釜對決：把銀釜當球頂過來，揮武器打回去，一來一往越來越快
   - 奧利菲斯特　香農奔流：整片場地變成急流，把你沖向牠的嘴；逆著跑、閃浮木
   - 紅白雙龍　雙龍升天：纏繞著升空盤旋，輪流俯衝，最後一起砸下來撞在一起
   - 奎拉納赫　環身絞殺：用身體把你圈住越勒越緊；打穿發亮的那一節
   - 梅赫　別動，蛇在聽：心跳那一拍還在走動的人會被咬 */
(function () {
  const R = Math.round, K = PX.K, OUT = '#15101c', P2 = (x, y, z) => [PX.ox + R(x * K), PX.oy + R((y - (z || 0)) * K)], px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), Math.max(1, R(w)), Math.max(1, R(h))); };
  const add = c => { c.globalCompositeOperation = 'lighter'; }, nor = c => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
  const { dW, dS, dRest, opened, tele, fireAt, frostAt, fxOf, ERT, MV } = DR, EF = b => BFX.elOf(b);
  const YEL = '#ffe27a', GOLD = '#ffd76a', AQ = '#7fd8e8', RED = '#ff5a6a', HRT = '#ff4a6a', SC3 = ['#7ad86a', '#ff5a72', '#a89aff'];
  /* 開場：牠先吼一聲，大字寫清楚怎麼破 */
  function* intro(b, name, hint, col) { b.link = false; b.mode = 'still'; b.contact = 0; b.thru = false; b.act = null; b.anim = 'roar'; b.inv = Math.max(b.inv || 0, 1.1); banner(name, hint, col, 2.6); foeRoar(b); G.slowT = Math.max(G.slowT, 0.5); shake(13); buzz([30, 40, 60]); flashScreen(col, 0.3, 0.5); ringFx(b.x, b.y, 280, col, 0.6, true); yield 1.0; }
  const beat = (b, txt, k, s) => { hitstop(0.14); shake(17); buzz([40, 30, 90]); flashScreen('#ffffff', 0.4, 0.35); floatText(b.x, b.y - 100, txt, GOLD, true); damageEnemy(b, b.maxHp * k, { color: GOLD }); if (!b.dead) opened(b, s); };   // 破招成功

  /* ================= 貝希爾：引雷星陣 ================= */
  const spine = () => PB.kit.get('ultspine', () => PB.kit.stack(26, 44, part => { part(q => { q.p([[-5, 2], [-4, -18], [0, -36], [4, -18], [5, 2]], '#f2c83a').p([[-5, 2], [-4, -18], [0, -36], [-1, -16], [-1, 2]], '#fff0a0').p([[2, 2], [2, -16], [0, -34], [4, -18], [5, 2]], '#b8841e'); for (let i = 0; i < 4; i++) q.l(-4 + i * 0.4, -3 - i * 7, 4 - i * 0.4, -5 - i * 7, '#8a5a14'); }); }));
  MV.beithir.star = function* (b) {
    const P = G.P, m = b.dmgMul, room = G.room, S = []; yield* intro(b, '引雷星陣', '打斷一根背刺，牠就會摔出來', YEL);
    const [cx, cy] = inRoom(P.x, P.y - 20, 270); dW(b, 'cast', angTo(b, P)); Sfx.at('rattle', b, 1.3); yield 0.35; dS(b, 'cast'); Sfx.at('feather', b, 1.2);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i / 5 * TAU, [x, y] = inRoom(cx + Math.cos(a) * 205, cy + Math.sin(a) * 235, 46), s = S[i] = { x, y, hp: 3, up: false, fl: 0, hot: 0 };
      lob(b, x, y, 0.6, YEL, { z0: 70, h: 220, draw: (c, X, Y, k) => { c.save(); c.translate(X, Y); c.rotate(k * 14); c.drawImage(spine(), -13, -22); c.restore(); } });
      after(0.6, () => {
        if (b.dead || G.room !== room) return; s.up = true; Sfx.at('thunder', s, 0.35); BFX.debris(x, y, 7, EF(b), 0.8); BFX.dustWave(x, y, 60, EF(b), 0.3);
        BFX.act({ x, y, dur: 14, cr: 32, arm: 0.1, shot: 1, cut(a) { if (s.hp <= 0) return; s.hp--; s.fl = 0.12; Sfx.at('clang', s); shake(3); BFX.debris(x, y, 4, { rock: ['#fff0a0', '#f2c83a', '#b8841e'] }, 0.8); if (!s.hp) { s.up = false; a.dur = a.t; Sfx.at('rockbreak', s, 1.2); BFX.debris(x, y, 14, { rock: ['#fff0a0', '#f2c83a', '#b8841e'] }, 1.1); } },
          upd(a, dt) { s.fl -= dt; if (b.dead || s.end) a.dur = Math.min(a.dur, a.t + 0.25); },
          draw(c, k, a) { const [X, Y] = P2(x, y), g = Math.min(1, (a.dur - a.t) * 4), hot = s.hot > G.t, sp = s.fl > 0 ? PB.kit.white(spine()) : spine(), j = s.fl > 0 ? R(Math.sin(G.t * 80) * 2) : 0; c.globalAlpha = g; c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(X, Y, 9, 4, 0, 0, TAU); c.fill(); c.drawImage(sp, X - 13 + j, Y - 39); add(c); c.globalAlpha = g * (hot ? 0.55 : 0.2) * (0.8 + 0.2 * Math.sin(G.t * 40)); c.fillStyle = YEL; c.beginPath(); c.arc(X, Y - 34, hot ? 9 : 5, 0, TAU); c.fill(); nor(c); if (s.hp < 3) for (let i = 0; i < s.hp; i++) { px(c, X - 6 + i * 6, Y - 50, 4, 4, OUT); px(c, X - 5 + i * 6, Y - 49, 2, 2, GOLD); } } });
      });
    }
    yield 0.95; let cur = 0; for (let i = 1; i < 5; i++) if (dist(S[i], b) < dist(S[cur], b)) cur = i;
    b.anim = 'vanish'; b.inv = 9; BFX.bolt({ x: b.x, y: b.y, delay: 0 }, YEL); Sfx.at('thunder', b, 1.1); yield 0.3; b.x = S[cur].x; b.y = S[cur].y; let broke = null, k = 0, orb = true;
    BFX.act({ x: b.x, y: b.y, dur: 14, upd(a) { a.x = b.x; a.y = b.y; if (!orb || b.dead) a.dur = a.t; }, draw(c) { const [X, Y] = P2(b.x, b.y, 60), r = 9 + Math.sin(G.t * 50) * 2; add(c); c.globalAlpha = 0.35; c.fillStyle = YEL; c.beginPath(); c.arc(X, Y, r * 2, 0, TAU); c.fill(); c.globalAlpha = 1; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X, Y, r * 0.8, 0, TAU); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { const a = rand(TAU); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * r * 1.4 + rand(-3, 3), Y + Math.sin(a) * r * 1.4); c.lineTo(X + Math.cos(a) * r * 2.4, Y + Math.sin(a) * r * 2.4); c.stroke(); } nor(c); } });
    for (; k < 12 && !broke; k++) {
      const A = S[cur], n = (cur + 2) % 5, B = S[n], T = Math.max(0.46, 0.85 - k * 0.04), a = Math.atan2(B.y - A.y, B.x - A.x), L = Math.hypot(B.x - A.x, B.y - A.y); b.inv = 3; B.hot = G.t + T + 0.1;
      BFX.arcLine(tele(b, { type: 'line', x: A.x, y: A.y, ang: a, len: L, w: 58, delay: T, dmg: 11 * m, color: YEL, beam: true, quiet: k > 0, act: 'dash', fx: 'none' }), YEL);
      for (let g = 0; g < T; g += G.dt) { if (S.some(s => s.up === false && s.hp <= 0)) { broke = B.hp <= 0 ? B : S.find(s => s.hp <= 0); break; } yield 0; } if (broke) break;
      Sfx.at('zap', b, 1.1); shake(4); for (let g = 0; g < 0.08; g += G.dt) { const u = Math.min(1, g / 0.08); b.x = lerp(A.x, B.x, u); b.y = lerp(A.y, B.y, u); for (let i = 0; i < 3; i++) BFX.bit({ k: 'streak', x: b.x, y: b.y, z: rand(20, 80), vx: rand(-260, 260), vy: rand(-260, 260), g: 0, dr: 2, s: 1, col: pick([YEL, '#ffffff']), l: 0.3 }); yield 0; } b.x = B.x; b.y = B.y; cur = n; if (k % 2) BFX.bolt(tele(b, { type: 'circle', x: P.x, y: P.y, r: 68, delay: 0.72, dmg: 9 * m, color: YEL, boom: true, quiet: true, act: 0, snd: 'zap' }), YEL);   /* 星形正中間也不能一直站著 */ yield 0.06;
    }
    orb = false; cancelTeles(b); for (const s of S) s.end = true; b.anim = null; b.inv = 0; if (b.dead) return;
    if (broke) { const [x, y] = inRoom((b.x + P.x) / 2, (b.y + P.y) / 2, 60); BFX.bolt({ x, y, delay: 0 }, YEL); b.x = x; b.y = y; b.landT = G.t; Sfx.at('thunder', b, 1.3); BFX.dustWave(x, y, 190, EF(b), 0.5); beat(b, '電路斷了！', 0.05, 3); if (!b.dead) yield* dRest(b, 3); }
    else { BFX.bolt({ x: b.x, y: b.y, delay: 0 }, YEL); Sfx.at('thunder', b); opened(b, 1.3); yield* dRest(b, 1.3); }
  };

  /* ================= 公羊角蛇：頂釜對決 ================= */
  const potSpr = w => PB.kit.get('ultpot' + (w ? 1 : 0), () => { const s = PB.kit.stack(48, 40, part => { part(q => { q.p([[-15, -26], [15, -26], [17, -16], [11, -4], [5, 0], [-5, 0], [-11, -4], [-17, -16]], '#aebccc').p([[-15, -26], [-8, -26], [-9, -14], [-7, -3], [-11, -4], [-17, -16]], '#f0f6ff').p([[9, -26], [15, -26], [17, -16], [11, -4], [8, -4]], '#76869c').r(-17, -30, 34, 5, '#e6c468').r(-17, -30, 34, 1, '#fff0b0').r(-13, -28, 26, 2, '#4a3a18'); for (const u of [-9, 0, 9]) q.r(u - 3, -19, 6, 8, '#66768c').r(u - 1, -17, 2, 2, '#ffe060').r(u - 2, -14, 4, 1, '#c6d2e0'); q.r(-12, -8, 24, 1, '#e6c468'); }); }); return w ? PB.kit.white(s) : s; });
  MV.ramhorn.volley = function* (b) {
    const P = G.P, m = b.dmgMul, room = G.room, NEED = 4; yield* intro(b, '頂釜對決', '銀釜飛過來時揮武器，把它打回去', GOLD);
    b.anim = 'vanish'; b.inv = 9; yield 0.3; const up = P.y - 320 > 70 ? -1 : 1, [bx, by] = inRoom(P.x, P.y + up * 320, 80); blinkTo(b, bx, by); b.inv = 0.4; b.facing = angTo(b, P);
    const pot = { x: b.x, y: b.y + (up < 0 ? 46 : -46), vx: 0, vy: 0, rot: 0, who: '', fl: 0, n: 0, hit: false, end: false }; let res = 0, miss = 0;
    BFX.act({ x: pot.x, y: pot.y, dur: 40, cr: 46, shot: 1,
      cut(a) { if (pot.who !== 'e' || pot.n > NEED) return; pot.who = 'p'; pot.n++; const q = Math.atan2(b.y - pot.y, b.x - pot.x), v = 640 + pot.n * 90; pot.vx = Math.cos(q) * v; pot.vy = Math.sin(q) * v; pot.fl = 0.12; P.inv = Math.max(P.inv, 0.35); Sfx.at('clang', pot, 1.5); Sfx.at('rockbreak', pot, 0.7); hitstop(0.08); shake(8); buzz(24); ringFx(pot.x, pot.y, 90, '#ffffff', 0.25); sparks(pot.x, pot.y, q, 14, '#ffe9b0', 620); floatText(pot.x, pot.y - 60, pot.n >= NEED ? '最後一球！' : '打回去！', GOLD, pot.n >= NEED); },
      upd(a, dt) { if (b.dead || pot.end || G.room !== room) { a.dur = Math.min(a.dur, a.t + 0.02); return; } pot.fl -= dt; pot.x += pot.vx * dt; pot.y += pot.vy * dt; const sp = Math.hypot(pot.vx, pot.vy); pot.rot += sp * dt * 0.022 * (pot.vx < 0 ? -1 : 1); a.x = pot.x; a.y = pot.y; if (sp > 200) { BFX.bit({ k: 'ember', x: pot.x + rand(-14, 14), y: pot.y + rand(-10, 10), z: rand(4, 40), vx: -pot.vx * 0.15, vy: -pot.vy * 0.15, vz: rand(20, 90), g: 200, dr: 1, s: 2, col: pick(['#ffffff', GOLD, '#aebccc']), l: 0.4, p: 1 }); if (Math.random() < 0.4) BFX.puff(pot.x, pot.y, 2, 0, 0, rand(20, 60), rand(3, 6), '#c8c0a8', 0.4); } },
      draw(c) { const [X, Y] = P2(pot.x, pot.y); if (pot.who === 'e') { const [PX_, PY_] = P2(pot.x + pot.vx * 0.5, pot.y + pot.vy * 0.5); c.strokeStyle = 'rgba(255,215,106,0.55)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.lineDashOffset = -G.t * 60; c.beginPath(); c.moveTo(X, Y); c.lineTo(PX_, PY_); c.stroke(); c.setLineDash([]); } c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(X, Y + 1, 16, 6, 0, 0, TAU); c.fill(); c.save(); c.translate(X, Y - 15); c.rotate(pot.rot); c.drawImage(potSpr(pot.fl > 0), -24, -22); c.restore(); } });
    const butt = () => { dS(b, 'dash'); const q = angTo(pot, P), v = 400 + pot.n * 70; pot.vx = Math.cos(q) * v; pot.vy = Math.sin(q) * v; pot.who = 'e'; pot.hit = false; pot.fl = 0.1; b.kx += Math.cos(q) * 260; b.ky += Math.sin(q) * 260; Sfx.at('clang', b, 1.2); Sfx.at('stomp', b); shake(7); BFX.debris(pot.x, pot.y, 5, EF(b), 0.7); };
    dW(b, 'dash', angTo(b, P)); Sfx.at('growl', b); yield 0.75; butt(); let back = 0.3;
    for (let g = 0; g < 16 && !b.dead; g += G.dt) {
      if (b.anim === 'strike' && (back -= G.dt) <= 0) { b.anim = null; back = 0.3; } if (pot.who) b.facing = angTo(b, pot);
      if (pot.who === 'e') {
        if (!pot.hit && P.inv <= 0 && P.dashT <= 0 && Math.hypot(pot.x - P.x, pot.y - P.y) < 42) { pot.hit = true; hurtPlayer(12 * m, { x: pot.x, y: pot.y, by: b }); MX.shove(pot.x, pot.y, 420); Sfx.at('clang', pot); }
        if (pot.x < 24 || pot.y < 24 || pot.x > room.W - 24 || pot.y > room.H - 24) { pot.x = clamp(pot.x, 26, room.W - 26); pot.y = clamp(pot.y, 26, room.H - 26); Sfx.at('rockbreak', pot); shake(7); BFX.debris(pot.x, pot.y, 9, EF(b), 0.9); if (++miss >= 3) { res = -1; break; } pot.who = 'b'; }
      } else if (pot.who === 'b') { const d = dist(pot, b) || 1; pot.vx = (b.x - pot.x) / d * 560; pot.vy = (b.y - pot.y) / d * 560; if (d < 66) { pot.who = ''; pot.vx = pot.vy = 0; dW(b, 'dash', angTo(b, P)); yield 0.42; butt(); back = 0.3; } }
      else if (pot.who === 'p' && dist(pot, b) < 78) { if (pot.n >= NEED) { res = 1; break; } hitstop(0.05); damageEnemy(b, b.maxHp * 0.01, { color: GOLD }); if (b.dead) break; butt(); back = 0.3; }
      yield 0;
    }
    pot.end = true; b.anim = null; if (b.dead) return;
    if (res > 0) { BFX.debris(b.x, b.y, 26, { rock: ['#f0f6ff', '#aebccc', '#e6c468'] }, 1.2); Sfx.at('glass', b, 1.3); Sfx.at('clang', b, 1.4); beat(b, '釜砸在牠頭上！', 0.07, 3.2); if (!b.dead) yield* dRest(b, 3.2); } else { b.anim = 'roar'; foeRoar(b); yield 0.5; yield* dRest(b, 0.9); }
  };

  /* ================= 奧利菲斯特：香農奔流 ================= */
  MV.oilliph.torrent = function* (b) {
    const P = G.P, m = b.dmgMul, room = G.room, T = 7.4; yield* intro(b, '香農奔流', '逆著水流跑，別被沖進牠嘴裡', AQ);
    b.anim = 'vanish'; b.inv = 9; Sfx.at('dunk', b); yield 0.45; const dir = P.y > room.H * 0.42 ? -1 : 1, [bx, by] = inRoom(P.x, dir < 0 ? Math.min(P.y - 370, room.H - 820) : Math.max(P.y + 370, 820), 90); for (const [i, g] of b.segs.entries()) { g.x = bx + (i % 2 ? 60 : -60); g.y = by + dir * (30 + i * 30); } blinkTo(b, bx, by); b.inv = 0; Sfx.at('splash', b, 1.4); shake(10); b.facing = angTo(b, P); let on = 1, v = 0;
    BFX.act({ x: bx, y: by - 3000, ground: true, dur: T + 1, upd(a) { if (b.dead || !on) a.dur = Math.min(a.dur, a.t + 0.5); }, draw(c, k, a) {   // 整片淹成河：一條條水紋往牠那邊流
      const g = Math.min(1, a.t * 1.6) * Math.min(1, (a.dur - a.t) * 2), [X0, Y0] = P2(Math.max(0, P.x - 460), Math.max(0, P.y - 1050)), [X1, Y1] = P2(Math.min(room.W, P.x + 460), Math.min(room.H, P.y + 1050)), w = X1 - X0, h = Y1 - Y0; c.fillStyle = `rgba(28,96,118,${(0.5 * g).toFixed(2)})`; c.fillRect(X0, Y0, w, h); c.save(); c.beginPath(); c.rect(X0, Y0, w, h); c.clip();
      for (let i = 0; i < 70; i++) { const sp = 60 + (i * 37 % 50), x = X0 + (i * 73 % 100) / 100 * w, y = Y0 + (((i * 131 % 997) / 997 * h + dir * a.t * sp * (0.7 + v / 260)) % h + h) % h, l = 5 + i % 7; px(c, x, y, 1 + (i % 5 === 0), l * g, i % 4 ? 'rgba(170,232,244,0.6)' : 'rgba(255,255,255,0.85)'); } c.restore(); } });
    b.mode = 'still'; b.act = 'sick'; b.anim = 'windup'; b.flow = dir; let cd = 0.6, q = 0.5, n = 0, bite = 0;
    for (let g = 0; g < T && !b.dead; g += G.dt) {
      v = lerp(90, 205, Math.min(1, g / 3.2)); MX.drift(clamp((b.x - P.x) * 0.4, -70, 70), dir * (v + clamp((dist(b, P) - 370) * 1.6, 0, 420)));   /* 離得越遠水越急，躲不到場邊去 */ Sfx.hold('tor', 'tide_loop', b, 1.1); cd -= G.dt; q -= G.dt; bite -= G.dt; if (bite <= 0 && b.anim === 'strike') { b.act = 'sick'; b.anim = 'windup'; } b.facing = angTo(b, P);
      if (Math.random() < 0.3) BFX.bit({ k: 'drop', x: P.x + rand(-14, 14), y: P.y + rand(-8, 8), z: 2, vz: rand(60, 170), g: 600, s: 1, col: '#ffffff', l: 0.4 });
      if (dist(b, P) < 112 && cd <= 0) { cd = 1.5; bite = 0.4; dS(b, 'slam'); Sfx.at('chomp', b, 1.4); shake(12); P.inv = P.dashT > 0 ? P.inv : 0; hurtPlayer(14 * m, { x: b.x, y: b.y, by: b }); MX.shove(b.x, b.y, 1500); }
      if (q <= 0 && g < T - 1 && (dir < 0 ? room.H - P.y : P.y) > 170) { q = Math.max(0.42, 0.78 - g * 0.05); const lane = n++ % 3 === 0 ? 0 : rand(-190, 190), lx = clamp(P.x + lane, 50, room.W - 50), sp = 300 + g * 14, rk = rand(1) < 0.3;   // 浮木順著水漂下來：從你背後（上游）來
        MX.hz({ owner: b, x: lx, y: clamp(P.y - dir * 520, 10, room.H - 10), dur: 1100 / sp, arm: 0.2, dmg: 9 * m, sd(x, y) { return Math.max(Math.abs(x - this.x) - 50, Math.abs(y - this.y) - 13); }, onHit() { MX.drift(0, dir * 1400); Sfx.at('thud', P); },
          upd(a, dt) { a.y += dir * sp * dt; if (a.y < 0 || a.y > room.H) a.dur = Math.min(a.dur, a.t + 0.05); if (Math.random() < 0.25) BFX.bit({ k: 'drop', x: a.x + rand(-50, 50), y: a.y, z: 4, vz: rand(40, 120), g: 500, s: 1, col: '#dff6ff', l: 0.35 }); },
          draw(c, k, a) { const [X, Y] = P2(a.x, a.y), s = R(Math.sin(a.t * 5 + lx) * 1.5), al = Math.min(1, a.t * 5); c.globalAlpha = al; px(c, X - 19, Y - 3 + s, 38, 8, 'rgba(255,255,255,0.35)'); px(c, X - 18, Y - 9 + s, 36, 11, OUT); px(c, X - 17, Y - 8 + s, 34, 9, rk ? '#6a4a30' : '#7a5636'); px(c, X - 17, Y - 8 + s, 34, 2, '#a8804e'); px(c, X - 17, Y - 1 + s, 34, 2, '#3e2a1a'); px(c, X + 13, Y - 8 + s, 4, 9, '#d8b078'); px(c, X + 14, Y - 6 + s, 2, 4, '#8a5a34'); px(c, X - 9, Y - 12 + s, 3, 4, '#5a3c26'); for (const u of [-12, -3, 5]) px(c, X + u, Y - 5 + s, 5, 1, '#4e3420'); c.globalAlpha = 1; } }); }
      yield 0;
    }
    on = 0; b.flow = 0; if (b.dead) return; const o = [b.x, b.y - dir * 420]; lob({ x: o[0], y: o[1] }, b.x, b.y - dir * 20, 0.6, '#7a5636', { z0: 10, h: 90, draw: (c, X, Y, k) => { c.save(); c.translate(X, Y); c.rotate(k * 7); px(c, -22, -7, 44, 14, OUT); px(c, -21, -6, 42, 12, '#7a5636'); px(c, -21, -6, 42, 3, '#a8804e'); px(c, 17, -6, 4, 12, '#d8b078'); c.restore(); } }); yield 0.6; dS(b, 'sick'); Sfx.at('gurgle', b, 1.4); BFX.debris(b.x, b.y, 14, { rock: ['#7a5636', '#a8804e', '#3e2a1a'] }, 1); beat(b, '浮木卡住了！', 0.04, 3); if (!b.dead) yield* dRest(b, 3);
  };

  /* ================= 紅白雙龍：雙龍升天 ================= */
  MV.ddraig.helix = function* (b, o) {
    const P = G.P, m = b.dmgMul, E = [b, o]; yield* intro(b, '雙龍升天', '看準路線閃開——火碰到冰會炸', '#ffd8b0'); if (o.dead) return;
    const H = 215, fly = (e, i) => { e.anim = 'fly' + (Math.floor(G.t * 11 + i * 2) % 4); if (Math.random() < 0.05) Sfx.at('wing', e, 0.6); }, trail = (e, i, n) => { for (let k = 0; k < n; k++) BFX.bit(i ? { k: 'glass', x: e.x + rand(-30, 30), y: e.y + rand(-20, 20), z: e.alt + rand(-10, 50), vz: rand(-60, 20), g: 120, s: 2, col: pick(['#d8f4ff', '#ffffff']), l: 0.6, p: 1 } : { k: 'fire', x: e.x + rand(-30, 30), y: e.y + rand(-20, 20), z: e.alt + rand(-10, 50), vz: rand(10, 70), g: 0, dr: 2, s: rand(3, 6), col: pick(fxOf(b)), l: 0.45, p: 1 }); };
    for (const e of E) { e.mode = 'still'; e.contact = 0; e.thru = true; e.act = 'flap'; e.anim = 'windup'; BFX.flap(e, 1.2); } yield 0.4; for (const e of E) { e.inv = 14; e.def.fly = true; e.alt = 0; }
    let th = angTo(P, b), cx = (b.x + o.x) / 2, cy = (b.y + o.y) / 2; const hover = (e, i, r, alt, dt) => { const q = th + i * Math.PI, [x, y] = inRoom(cx + Math.cos(q) * r, cy + Math.sin(q) * r * 0.62, 40), k = Math.min(1, dt * 7); e.x += (x - e.x) * k; e.y += (y - e.y) * k; e.alt += (alt - e.alt) * Math.min(1, dt * 5); e.facing = q + Math.PI / 2; fly(e, i); }, drift = dt => { const k = Math.min(1, dt * 1.8); cx += (P.x - cx) * k; cy += (P.y - 60 - cy) * k; };
    for (let g = 0; g < 1.8; g += G.dt) { th += G.dt * (3.2 + g * 2.4); drift(G.dt); for (const [i, e] of E.entries()) { hover(e, i, 165 - g * 45, Math.min(H, g / 1.3 * H), G.dt); trail(e, i, 1); } yield 0; }   // 先纏在一起往上繞
    const A0 = rand(TAU), DN = 5; for (let k = 0; k < DN; k++) {                                       // 輪流俯衝：一條在上面盤旋，另一條看準你撲下來
      const i = k % 2, e = E[i], f = E[1 - i], a = A0 + (i ? 1 : -1) * 0.75 + (k > 1 ? Math.PI : 0) * (k % 4 > 1 ? 1 : 0), px0 = P.x + P.vx * 0.25, py0 = P.y + P.vy * 0.25, [x0, y0] = inRoom(px0 - Math.cos(a) * 350, py0 - Math.sin(a) * 350, 40), [x1, y1] = inRoom(px0 + Math.cos(a) * 350, py0 + Math.sin(a) * 350, 40), q = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), T = k ? 0.66 : 0.9;
      addTele({ type: 'line', x: x0, y: y0, ang: q, len: L, w: 104, delay: T, visual: true, owner: e, act: 0, color: i ? '#8fd4ff' : '#ff7a2a', quiet: k > 0 }); Sfx.at(i ? 'glasswalk' : 'growl', e, 0.8);
      for (let g = 0; g < T; g += G.dt) { th += G.dt * 3; drift(G.dt); hover(f, 1 - i, 120, H, G.dt); const u = Math.min(1, G.dt * 6); e.x += (x0 - e.x) * u; e.y += (y0 - e.y) * u; e.alt += (H + 30 - e.alt) * u; e.facing = q; fly(e, i); yield 0; }
      Sfx.at('rush', e, 1.2); let pt = 0; const D = L / 1050; for (let g = 0; g < D; g += G.dt) { const u = Math.min(1, g / D), z = Math.abs(1 - 2 * u); th += G.dt * 3; hover(f, 1 - i, 120, H, G.dt); e.x = lerp(x0, x1, u); e.y = lerp(y0, y1, u); e.alt = H * Math.pow(z, 1.6); e.facing = q; e.anim = 'strike'; e.act = 'dash'; e.contact = e.alt < 85 ? 13 * m : 0; trail(e, i, 2); pt += G.dt; if (pt > 0.075 && e.alt < 150) { pt = 0; (i ? frostAt : fireAt)(e.x, e.y, i ? 46 : 38, 3.2, b); BFX.debris(e.x, e.y, 3, EF(e), 0.7); } yield 0; } e.contact = 0; shake(6); yield 0.1;
    }
    const X = P.x, Y = P.y; for (const [i, e] of E.entries()) e.act = 'flap'; addTele({ type: 'circle', x: X, y: Y, r: 172, delay: 1.15, dmg: 17 * m, owner: b, color: '#ffe9c0', boom: true, act: 0, heavy: 1, snd: 'dragon_land' }); for (let g = 0; g < 0.8; g += G.dt) { th += G.dt * 5; cx += (X - cx) * 0.1; cy += (Y - cy) * 0.1; for (const [i, e] of E.entries()) { hover(e, i, 190, H + 40, G.dt); trail(e, i, 1); } yield 0; }
    const S0 = E.map(e => [e.x, e.y, e.alt]); for (let g = 0; g < 0.35; g += G.dt) { const u = Math.min(1, g / 0.35), v = u * u; for (const [i, e] of E.entries()) { e.x = lerp(S0[i][0], X + (i ? 46 : -46), v); e.y = lerp(S0[i][1], Y, v); e.alt = S0[i][2] * (1 - v); e.facing = angTo(e, { x: X, y: Y }); e.anim = 'strike'; e.act = 'dash'; trail(e, i, 3); } yield 0; }
    for (const e of E) { e.alt = 0; e.inv = 0; e.thru = false; e.def.fly = false; e.contact = 0; e.landT = G.t; e.anim = 'tired'; } BFX.dustWave(X, Y, 330, EF(b), 0.7); BFX.debris(X, Y, 30, EF(b), 1.3); boomFx(X, Y, 230, '#ffe9c0'); Sfx.at('rockbreak', b, 1.4); damageEnemy(o, o.maxHp * 0.06, { color: GOLD }); if (!o.dead) opened(o, 2.8); beat(b, '一起砸進地裡！', 0.06, 2.8);
    yield 2.8; for (const e of E) if (!e.dead) e.anim = null;
  };

  /* ================= 奎拉納赫：環身絞殺 ================= */
  const coil = (hot, wh) => PB.kit.get('ultcoil' + (hot ? 1 : 0) + (wh ? 1 : 0), () => { const s = PB.kit.stack(62, 56, part => { const a = hot ? '#e89a8a' : '#a8705f', d = hot ? '#a83a4a' : '#6a4038', l = hot ? '#ffe0b0' : '#cf9a86'; part(q => { q.p([[-27, 4], [-28, -14], [-22, -29], [-10, -35], [10, -35], [22, -29], [28, -14], [27, 4]], a).p([[-24, -24], [-10, -35], [10, -35], [24, -24], [14, -28], [-14, -28]], l).p([[-27, 4], [-28, -7], [28, -7], [27, 4]], d); for (const x of [-19, -10, 0, 10, 19]) q.l(x, -34 + Math.abs(x) * 0.35, x * 1.25, 3, d, 1).l(x + 1, -33 + Math.abs(x) * 0.35, x * 1.25 + 1, -8, l, 1); for (const [x, y] of [[-14, -18], [5, -22], [15, -13], [-4, -12]]) q.r(x, y, 3, 2, l); if (hot) q.p([[-8, -26], [0, -32], [8, -26], [6, -10], [0, -5], [-6, -10]], '#ffd76a').p([[-4, -23], [0, -27], [4, -23], [2, -13], [-2, -13]], '#ffffff'); }); part(q => { for (const [x, y, k] of [[-17, -31, -5], [-6, -35, -2], [6, -35, 2], [17, -31, 5]]) q.l(x, y, x + k, y - 10, '#3a2024', 2); }, PB.kit.FLAT); }); return wh ? PB.kit.white(s) : s; });
  function chomp(x, y, delay) {                              // 她的嘴從地裡合上來：一圈牙往中間收
    BFX.act({ x, y: y - 40, ground: true, delay: Math.max(0, delay - 0.22), dur: 0.55, draw(c, k) { const [X, Y] = P2(x, y), u = k < 0.4 ? k / 0.4 : 1, al = k > 0.7 ? (1 - k) / 0.3 : 1, r = 27; c.globalAlpha = al; c.fillStyle = '#2a0610'; c.beginPath(); c.ellipse(X, Y, r, r * 0.72, 0, 0, TAU); c.fill(); c.strokeStyle = '#b86a5a'; c.lineWidth = 3; c.stroke(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r0 = r - 1, r1 = r * (1 - 0.72 * u), w = 0.13; c.fillStyle = '#fff0d8'; c.beginPath(); c.moveTo(X + Math.cos(a - w) * r0, Y + Math.sin(a - w) * r0 * 0.72); c.lineTo(X + Math.cos(a) * r1, Y + Math.sin(a) * r1 * 0.72); c.lineTo(X + Math.cos(a + w) * r0, Y + Math.sin(a + w) * r0 * 0.72); c.fill(); } c.globalAlpha = 1; } });
  }
  MV.caoranach.constrict = function* (b) {
    const P = G.P, m = b.dmgMul, room = G.room, N = 18, R0 = 238, R1 = 108, T = 6.2; yield* intro(b, '環身絞殺', '打穿發亮的那一節，從縫裡衝出去', RED);
    b.anim = 'vanish'; b.inv = 14; Sfx.at('dunk', b); BFX.debris(b.x, b.y, 16, ERT, 1); yield 0.35; const [cx, cy] = inRoom(P.x, P.y, 150), C = { r: R0, rot: rand(TAU), hp: 5, fl: 0, open: false, end: false, wk: 0 }; let near = 9; for (let i = 0; i < N; i++) { const q = Math.abs(angDiff(i / N * TAU + C.rot, pick([0, Math.PI, Math.PI / 2]))); if (q < near) { near = q; C.wk = i; } }
    addTele({ type: 'ring', x: cx, y: cy, r: R0 + 46, r0: R0 - 40, delay: 0.8, visual: true, owner: b, act: 0, color: RED }); for (let g = 0; g < 0.8; g += G.dt) { const a = rand(TAU); BFX.debris(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0, 1, ERT, 0.6); Sfx.hold('cst', 'burrow_loop', b, 1.2); shake(1.5); yield 0; }
    const at = i => { const a = i / N * TAU + C.rot; return [cx + Math.cos(a) * C.r, cy + Math.sin(a) * C.r]; }; Sfx.at('beast', b, 1.2); shake(13); BFX.dustWave(cx, cy, R0 + 60, EF(b), 0.5);
    for (let i = 0; i < N; i++) { const w = i === C.wk, [x, y] = at(i); BFX.act({ x, y, dur: T + 2, cr: w ? 46 : 0, shot: w ? 1 : 0, cut: w ? () => { if (C.hp <= 0) return; C.hp--; C.fl = 0.12; Sfx.at('squelch', P, 1.2); hitstop(0.03); shake(5); burst(...at(C.wk), 8, '#ffd76a', { s1: 260 }); if (!C.hp) C.open = true; } : null,
      upd(a) { [a.x, a.y] = at(i); if (C.end || b.dead) a.dur = Math.min(a.dur, a.t + 0.35); }, draw(c, k, a) { const [X, Y] = P2(a.x, a.y), g = Math.min(1, a.t * 5) * Math.min(1, (a.dur - a.t) * 3), bob = 0.9 + 0.1 * Math.sin(G.t * 5 - i * 0.7), s = coil(w, w && C.fl > 0), H = R(s.height * g * bob); if (H < 2) return; c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(X, Y, 23, 9, 0, 0, TAU); c.fill(); c.drawImage(s, 0, 0, s.width, H, X - 31, Y - H + 6, s.width, H); if (w) { add(c); c.globalAlpha = 0.3 + 0.15 * Math.sin(G.t * 12); c.fillStyle = GOLD; c.beginPath(); c.arc(X, Y - 20 * bob, 17, 0, TAU); c.fill(); nor(c); for (let j = 0; j < C.hp; j++) { px(c, X - 13 + j * 6, Y - 60, 4, 4, OUT); px(c, X - 12 + j * 6, Y - 59, 2, 2, GOLD); } } } }); }
    let q = 0.9; for (let g = 0; g < T && !C.open && !P.dead && !b.dead; g += G.dt) {
      C.r = lerp(R0, R1, Math.pow(g / T, 1.15)); C.rot += G.dt * 0.1; C.fl -= G.dt; b.x = cx; b.y = cy - C.r - 60; b.inv = 2; const d = Math.hypot(P.x - cx, P.y - cy), lim = C.r - 36; if (d > lim) { P.x = cx + (P.x - cx) / d * lim; P.y = cy + (P.y - cy) / d * lim; }   // 身體太厚，衝刺也衝不出去
      Sfx.hold('cst', 'slither_loop', { x: cx, y: cy }, 1); if (Math.random() < 0.2) { const a = rand(TAU); BFX.puff(cx + Math.cos(a) * C.r, cy + Math.sin(a) * C.r, 2, 0, 0, rand(20, 50), rand(3, 5), '#8a7a5a', 0.4); }
      q -= G.dt; if (q <= 0) { q = Math.max(1.0, 1.5 - g * 0.08); addTele({ type: 'circle', x: P.x, y: P.y, r: 70, delay: 0.72, dmg: 9 * m, owner: b, color: RED, act: 0, fx: 'none', snd: 'chomp' }); chomp(P.x, P.y, 0.72); } yield 0;
    }
    C.end = true; cancelTeles(b); if (b.dead) return; const [wx, wy] = at(C.wk);
    if (C.open) { P.inv = Math.max(P.inv, 1); Sfx.at('squelch', b, 1.5); Sfx.at('beast', b, 1.3); for (let i = 0; i < N; i++) { const [x, y] = at(i); BFX.debris(x, y, 3, ERT, 0.9); } const a = Math.atan2(wy - cy, wx - cx), [x, y] = inRoom(cx + Math.cos(a) * (C.r + 40), cy + Math.sin(a) * (C.r + 40), 70); blinkTo(b, x, y); b.anim = 'tired'; b.inv = 0; beat(b, '從縫裡殺出來了！', 0.06, 3); if (!b.dead) yield* dRest(b, 3); }
    else { if (!P.dead) { P.inv = 0; hurtPlayer(18 * m, { x: cx, y: cy - 10, by: b }); shake(18); Sfx.at('rockbreak', P, 1.3); BFX.dustWave(cx, cy, 200, EF(b), 0.5); } const [x, y] = inRoom(cx, cy - 210, 70); blinkTo(b, x, y); b.inv = 0; yield* dRest(b, 1.0); }
  };

  /* ================= 梅赫：別動，蛇在聽 ================= */
  MV.meiche.hush = function* (b) {
    const P = G.P, m = b.dmgMul, D = [1.7, 1.35, 1.1, 1.45, 0.95, 1.2]; yield* intro(b, '別動，蛇在聽', '心跳那一拍別走動，拍子之間再躲', HRT); b.mode = 'still'; dW(b, 'cast'); let on = 1, tb = G.t + D[0], T0 = D[0], bad = 0, lit = 0; b.hush = () => tb;
    BFX.act({ x: 0, y: 1e6, dur: 60, upd(a) { if (!on || b.dead) a.dur = Math.min(a.dur, a.t + 0.4); lit = Math.max(0, lit - 0.05); }, draw(c, k, a) {   // 四周暗下來，只剩你身邊一圈光；圈收到腳邊就是那一拍
      const g = Math.min(1, a.t * 2) * Math.min(1, (a.dur - a.t) * 2.5), [X, Y] = P2(P.x, P.y, 20), q = c.createRadialGradient(X, Y, 34, X, Y, 170); q.addColorStop(0, 'rgba(14,4,12,0)'); q.addColorStop(1, `rgba(14,4,12,${(0.72 * g).toFixed(2)})`); c.fillStyle = q; c.fillRect(X - 420, Y - 620, 840, 1240); const u = clamp((tb - G.t) / T0, 0, 1), stop = tb - G.t < 0.42, col = stop ? '#ff5a6a' : '#9be86b'; c.strokeStyle = col; c.lineWidth = stop ? 3 : 2; c.globalAlpha = g; const [FX, FY] = P2(P.x, P.y); c.beginPath(); c.ellipse(FX, FY, 13 + u * 46, 8 + u * 28, 0, 0, TAU); c.stroke(); c.globalAlpha = g * 0.6; c.beginPath(); c.ellipse(FX, FY, 13, 8, 0, 0, TAU); c.stroke(); c.globalAlpha = g; if (stop) { const y = FY - 48; for (const s of [-1, 1]) { px(c, FX + s * 6 - 3, y, 6, 12, OUT); px(c, FX + s * 6 - 2, y + 1, 4, 10, '#ff5a6a'); } } c.globalAlpha = 1; } });
    for (let i = 0; i < D.length && !b.dead; i++) {
      T0 = D[i]; tb = G.t + T0; if (i) { const s = SC3[i % 3], x = P.x, y = P.y; addTele({ type: 'circle', x, y, r: 84, delay: Math.max(0.5, T0 - 0.55), dmg: 9 * m, owner: b, color: s, boom: true, act: 0, quiet: true, snd: 'bite' }); DR.snakeRise(x, y, i % 3, Math.max(0.42, T0 - 0.63), 0.6); }   // 拍子之間：蛇從你腳下鑽出來，逼你換位置
      while (G.t < tb) { if (tb - G.t < 0.42 && lit < 1) { lit = 9; Sfx.at('rattle', P, 0.7); } yield 0; } lit = 0; dS(b, 'cast'); Sfx.at('stomp', P, 1.3); shake(6); buzz(18); ringFx(b.x, b.y, 520, HRT, 0.4, true); ringFx(P.x, P.y, 70, HRT, 0.3);
      let mvd = false; for (let g = 0; g < 0.14; g += G.dt) { if (P.moving || P.dashT > 0) mvd = true; yield 0; }
      if (mvd && !P.dead) { bad++; const a = angTo(b, P), t = { x: b.x, y: b.y, ang: a, len: dist(b, P), delay: 0.07 }; DR.strike(b, t, i % 3); Sfx.at('bite', P, 1.3); if (P.dashT > 0) P.inv = 0; hurtPlayer(12 * m, { x: b.x, y: b.y, by: b }); floatText(P.x, P.y - 40, '牠聽見了！', '#ff8a9a', true); } else if (!P.dead) floatText(P.x, P.y - 40, '……', '#c8ffb0'); yield 0.1; dW(b, 'cast');
    }
    on = 0; b.hush = null; if (b.dead) return; if (bad <= 1) { notice('蛇找不到你，回頭咬了他自己', '#9be86b'); Sfx.at('bite', b, 1.4); beat(b, '蛇咬了他自己！', 0.05, 3); if (!b.dead) yield* dRest(b, 3); } else yield* dRest(b, 1.0);
  };
})();
