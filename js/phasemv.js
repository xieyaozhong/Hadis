'use strict';
/* ===== HADIS 彼世歸途 — 轉階段的場地招式 =====
   十三名首領各有一招，只在轉階段那一刻放一次，會動到整個場地；每一招的躲法都不一樣：
   - 杜拉漢　百墳齊開：墳墓一批一批打開；剛開過的那格已經空了，踩進去
   - 烏娜　日落謝幕：荊棘長滿舞台，只有女王踩過的地方不長；跟在她後面走
   - 克羅姆　石偶俯伏：石偶像時針一樣依序往中央倒；等它倒完再鑽過去
   - 三首火龍　寢宮熔毀：地板熔掉，只剩石板；腳下那塊一定會沉，換下一塊
   - 貝武夫　大廳傾塌：屋樑一排一排砸下來；站在樑與樑的縫裡
   - 巴羅爾　七重眼皮：站在玻璃碑的影子裡；一塊碑只擋得了一次
   - 凱思琳　應驗的預言：她先說出順序，再照著一、二、三、四應驗
   - 雙龍　冰火同天：半場冰、半場火，兩邊輪流站，別讓冷或熱積滿
   - 貝希爾　雷走成網：雷會追著你打，打過的點最後連成一張網；自己決定網長在哪
   - 公羊角蛇　銀釜迷宮：樹籬圍成三圈，銀汁漫過來，找缺口往外（或往裡）跑
   - 奧利菲斯特　大河改道：牠每切一刀，就有一邊的地沉下去；往另一邊跑
   - 奎拉納赫　滿湖的卵：整座湖都是卵，會一起爆；先打破一顆，站在那個空位
   - 梅赫　停跳：全場變黑，心跳那一下才看得見蛇要從哪裡過來
   G.pm 是正在進行的那一招（ground 畫在地上、tall 跟角色前後遮擋、over 蓋在最上面、sd 是離危險邊緣還有多遠，負的代表站在危險裡）。 */
const PMV = (function () {
  const R = Math.round, K = PX.K, OUT = '#15101c', GOLD = '#ffd76a', P2 = (x, y, z) => [PX.ox + R(x * K), PX.oy + R((y - (z || 0)) * K)], px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), Math.max(1, R(w)), Math.max(1, R(h))); };
  const add = c => { c.globalCompositeOperation = 'lighter'; }, nor = c => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }, rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${clamp(a, 0, 1).toFixed(3)})`;
  const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); }, { stack, get, FLAT, small } = PB.kit, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, EF = b => BFX.elOf(b), { dW, dS, opened, dRest } = DR;
  const put = (c, s, X, Y, up, fl) => { const H = Math.max(1, R(s.height * (up === undefined ? 1 : up))); if (fl) { c.save(); c.translate(X, 0); c.scale(-1, 1); c.drawImage(s, 0, 0, s.width, H, -(s.width >> 1), Y - H + 4, s.width, H); c.restore(); } else c.drawImage(s, 0, 0, s.width, H, X - (s.width >> 1), Y - H + 4, s.width, H); };
  /* 畫面看得到的那一塊地板：螢幕座標 [x0, y0, 寬, 高]，夾在房間裡面 */
  const view = c => { const r = G.room, [ax, ay] = P2(0, 0), [bx, by] = P2(r.W, r.H), x0 = Math.max(0, ax), y0 = Math.max(0, ay), x1 = Math.min(c.canvas.width, bx), y1 = Math.min(c.canvas.height, by); return [x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0)]; };
  const wx = X => (X - PX.ox) / K, wy = Y => (Y - PX.oy) / K, segD = (x, y, s) => { const dx = s[2] - s[0], dy = s[3] - s[1], l = dx * dx + dy * dy || 1, u = clamp(((x - s[0]) * dx + (y - s[1]) * dy) / l, 0, 1); return Math.hypot(x - s[0] - dx * u, y - s[1] - dy * u); };
  const step = (b, x, y, k) => { b.x += (x - b.x) * Math.min(1, G.dt * k); b.y += (y - b.y) * Math.min(1, G.dt * k); };

  const INFO = {
    dullahan: ['百墳齊開', '剛開過的墳已經空了，踩進去', '#8dff9a'], queen: ['日落謝幕', '只有女王走過的地方不長荊棘，跟著她', '#d0a0ff'], crom: ['石偶俯伏', '石偶依序往中央倒，等它倒完再鑽過去', '#ffb84a'],
    dragon: ['寢宮熔毀', '腳下的石板會沉，跳到沒有裂的那一塊', '#ff8a3a'], beowulf: ['大廳傾塌', '屋樑一排排砸下來，站在縫裡', '#ffc27a'], balor: ['七重眼皮', '躲進玻璃碑的影子，一塊只擋得了一次', '#ff7a3a'],
    cethlenn: ['應驗的預言', '記住一二三四，照順序站過去', '#8fe6d6'], ddraig: ['冰火同天', '冷了站火邊，熱了站冰上，別讓它積滿', '#ffd8b0'], beithir: ['雷走成網', '雷打過的地方會連成網，跑出一條路來', '#ffe27a'],
    ramhorn: ['銀釜迷宮', '銀汁漫過來了，找樹籬的缺口', '#e6ecf4'], oilliph: ['大河改道', '牠切開哪裡，冒泡的那一邊就會沉', '#7fd8e8'], caoranach: ['滿湖的卵', '卵會一起爆，先打破一顆，站在那裡', '#ff7a6a'], meiche: ['停跳', '心跳那一下才看得見，記住蛇從哪裡過來', '#ff4a6a']
  };

  /* ---------- 開場、收場 ---------- */
  function begin(b, id) {
    const S = { b, id, room: G.room, t0: G.t, t1: 0, n: 0, cd: 0, on: true }; G.pm = S;
    S.act = MX.hz({ owner: b, x: 0, y: 1e6, dur: 90, arm: 1e9, sd: (x, y) => S.on && S.sd ? S.sd(x, y) : 999, upd(a) { if (!S.on || G.pm !== S) a.dur = Math.min(a.dur, a.t); }, draw() { } });   // 讓別的程式問得到「哪裡安全」
    return S;
  }
  const close = S => { if (!S.on) return; S.on = false; S.t1 = G.t; };
  const alive = S => S.on && !S.b.dead && G.room === S.room;
  /* 站在危險裡：受傷，並往安全的方向彈開；連續受傷會一次比一次輕，免得一招就倒 */
  function hit(S, dmg, dir, every) {
    const P = G.P; if (P.dead || P.inv > 0 || G.t < S.cd) return false; S.cd = G.t + (every || 0.6); let dx = 0, dy = 0;
    if (dir) [dx, dy] = dir; else if (S.sd) { dx = S.sd(P.x + 8, P.y) - S.sd(P.x - 8, P.y); dy = S.sd(P.x, P.y + 8) - S.sd(P.x, P.y - 8); } const l = Math.hypot(dx, dy) || 1;
    if (!hurtPlayer(dmg * S.b.dmgMul * Math.max(0.45, 1 - 0.18 * S.n), { x: P.x - dx / l * 30, y: P.y - dy / l * 30 + (dx || dy ? 0 : 1), by: S.b, nb: 1 })) return false; S.n++; return true;
  }
  function* run(b, id) {
    const I = INFO[id]; b.pmd = b.pmd || {}; if (!I || b.pmd[id] || b.pmv === 1 || b.dead || !PX.on) return; b.pmd[id] = 1; b.pmv = 1; cancelTeles(b); G.projs = G.projs.filter(p => p.from !== 'e'); b.link = false; b.contact = 0; b.thru = false; b.mode = 'still'; b.breath = 0; b.jump = null; b.act = null; b.anim = 'roar'; b.inv = Math.max(b.inv || 0, 1);
    const S = begin(b, id), z0 = b.def.fly; banner(I[0], I[1], I[2], 2.5); G.banner.pm = id; BFX.name(b, I[0]); foeRoar(b); const hp0 = G.P.hp; G.slowT = Math.max(G.slowT, 0.35); shake(14); buzz([30, 40, 70]); flashScreen(I[2], 0.32, 0.5); ringFx(b.x, b.y, 420, I[2], 0.7, true); yield 0.7;
    try { yield* MV[id](b, S); } finally { close(S); b.pmh = false; }   // 不管怎麼結束，場地一定會還原
    b.pmv = 2; b.contact = 0; b.thru = false; b.inv = 0; b.mode = 'still'; b.def.fly = z0; if (b.dead) return;
    const clean = !S.n && !G.P.dead && G.P.hp > hp0 - 0.5; if (clean) { floatText(b.x, b.y - 90, '毫髮無傷！', GOLD, true); Sfx.play('clear'); } if (S.quick) { b.anim = null; return; } opened(b, clean ? 3.2 : 1.7); yield* dRest(b, clean ? 3.2 : 1.7);   // 全部躲開，牠會喘得比較久
  }

  const MV = {
    /* ================= 杜拉漢：百墳齊開 ================= */
    *dullahan(b, S) {
      const room = G.room, N = 6, M = 12, CS = (room.W - M * 2) / N, H2 = CS / 2, cells = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) cells.push({ x: M + CS * (i + 0.5), y: M + CS * (j + 0.5), k: (i + j) % 3, o: -9, w: -9, i: i + j * 7 });
      const LEAD = 1.2, near = (k, x, y) => { let m = 1e9; for (const q of cells) if (q.k === k) m = Math.min(m, Math.max(Math.abs(q.x - x), Math.abs(q.y - y)) - H2); return m; }; S.next = -1; S.sd = (x, y) => S.next < 0 ? 999 : near(S.next, x, y);
      PMA.dress.dullahan(S, { cells, CS, H2, LEAD });
      yield 0.5; let T = 0.98; const k0 = (cells.reduce((p, q) => Math.hypot(q.x - G.P.x, q.y - G.P.y) < Math.hypot(p.x - G.P.x, p.y - G.P.y) ? q : p).k), dir = pick([1, 2]), seq = []; for (let i = 0; i < 7; i++) seq.push((k0 + dir * i) % 3); let at = G.t + LEAD + 0.25; const when = seq.map((k, i) => { const v = at; T = Math.max(0.74, T - 0.045); at += T; return v; });
      for (let i = 0; i < seq.length && alive(S); i++) { S.next = seq[i]; dW(b, i % 2 ? 'cast' : 'back', angTo(b, G.P)); if (i === 0) Sfx.at('omen', b, 1.1); while (G.t < when[i] && alive(S)) { for (let j = i; j < Math.min(seq.length, i + 2); j++) for (const q of cells) if (q.k === seq[j] && when[j] - G.t < LEAD && q.w !== when[j]) { q.w = when[j]; q.o = -9; } yield 0; } if (!alive(S)) return;
        dS(b, i % 2 ? 'cast' : 'slam'); Sfx.at('ghostshot', G.P, 0.9); Sfx.at('rockbreak', G.P, 0.55); shake(6); buzz(16); for (const q of cells) if (q.k === seq[i]) { q.o = G.t; q.w = -9; } if (near(seq[i], G.P.x, G.P.y) < -6) hit(S, 12); }
      S.next = -1; yield 0.35;
    },

    /* ================= 烏娜：日落謝幕 ================= */
    *queen(b, S) {
      const room = G.room, P = G.P, cx = room.W / 2, cy = room.H / 2, RD = 92, LIFE = 1.9, tr = []; b.anim = 'vanish'; b.inv = 9; Sfx.at('fairy', b); const a0 = Math.atan2(cy - P.y, cx - P.x), sx = clamp(P.x + Math.cos(a0) * 120, 240, room.W - 240), sy = clamp(P.y + Math.sin(a0) * 120, 240, room.H - 240); BFX.morph('petal', b.x, b.y, sx, sy, 0.45); yield 0.45; blinkTo(b, sx, sy); b.inv = 0; b.anim = 'roar'; Sfx.at('harp', b, 1.2);
      const free = (x, y) => { let m = -1e9; for (const p of tr) { const age = G.t - p.t, r = p.r * clamp((LIFE - age) * 2.2, 0, 1); m = Math.max(m, r - Math.hypot(p.x - x, p.y - y)); } return m; }; S.grow = 0; S.sd = (x, y) => S.grow < 0.05 ? 999 : free(x, y); tr.push({ x: b.x, y: b.y, t: G.t + 1.2, r: 170 });
      PMA.dress.queen(S, { b, tr, free, LIFE });
      for (let g = 0; g < 1.25 && alive(S); g += G.dt) { S.grow = g / 1.25; tr[0].t = G.t; yield 0; } Sfx.at('thorn', P, 1.1); b.act = null; let th = Math.atan2(cy - b.y, cx - b.x) + rand(-0.8, 0.8), tn = pick([-1, 1]), q = 0, n = 0, tw = 0; const D = 7.2;
      for (let g = 0; g < D && alive(S); g += G.dt) {                                   // 一邊走一邊繞出 8 字；太靠邊就往中央轉
        tw -= G.dt; if (tw <= 0) { tw = rand(0.9, 1.5); tn *= -1; } const out = Math.hypot(b.x - cx, b.y - cy), home = Math.atan2(cy - b.y, cx - b.x), sp = 185 + g * 9; th += (out > 340 ? clamp(angDiff(th, home), -1, 1) * 3.4 : tn * 1.35) * G.dt; b.mode = 'dir'; b.anim = null; b.wallStop = false; b.dx = Math.cos(th); b.dy = Math.sin(th); b.dspeed = sp; b.facing = th; q += sp * G.dt; if (q > 20) { q = 0; n++; tr.push({ x: b.x, y: b.y, t: G.t, r: RD, n, s: n % 4 ? 1 : -1 }); while (tr.length && G.t - tr[0].t > LIFE) tr.shift(); if (n % 5 === 0) { Sfx.at('pluck', b, 0.7); BFX.extra(b.x, b.y, 40, 4, EF(b)); } }
        if (free(P.x, P.y) < -8 && P.dashT <= 0) hit(S, 8, null, 0.7); yield 0;
      } b.mode = 'still'; b.dspeed = 0; dW(b, 'cast'); Sfx.at('chord', b, 1.2);
    },

    /* ================= 克羅姆：石偶俯伏 ================= */
    *crom(b, S) {
      const room = G.room, P = G.P, cx = room.W / 2, cy = room.H / 2, RR = room.W * 0.465, m = b.dmgMul, L = RR + 30, ps = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU + 0.26, x = cx + Math.cos(a) * RR, y = cy + Math.sin(a) * RR; return { x, y, a, p: room.pillars.find(p => Math.hypot(p.x - x, p.y - y) < 20), t: -9 }; }), dirt = (x, y, n) => burst(x, y, n, '#8a5a36', { s1: 230, g: 620, vz1: 330, glow: false });
      b.anim = 'vanish'; b.inv = 9; Sfx.at('dunk', b); for (const s of [b].concat(b.segs)) { dirt(s.x, s.y, 4); yield 0.025; } yield 0.3; blinkTo(b, cx, cy); b.segs.forEach((s, i) => { const r = 34 + i * 6, w = i * 0.62; s.x = cx + Math.cos(w) * r; s.y = cy + Math.sin(w) * r; }); b.inv = 0; b.anim = 'roar'; dirt(cx, cy, 26); Sfx.at('serpent', b, 1.2); shake(10); if (dist(b, P) < 230) MX.shove(cx, cy, 900);
      PMA.dress.crom(S, { ps, cx, cy, RR, L, LEAD: 1.06 }); for (const p of room.pillars) p.dim = 1;
      const fall = (q, delay, quiet) => { q.t0 = G.t; q.t = -9; if (dist(q, P) < 700) Sfx.at('creak', q, 0.5); addTele({ type: 'cone', x: cx, y: cy, ang: q.a, half: TAU / 24 + 0.004, r: 900, delay, dmg: 13 * m, owner: b, color: '#ffb84a', act: 0, fx: 'none', quiet, pm: 1, art: 1, onDone() { q.t = G.t; Sfx.at('rockbreak', P, 0.8); shake(8); buzz(20); BFX.dustWave(q.x + Math.cos(q.a) * -110, q.y + Math.sin(q.a) * -110, 120, EF(b), 0.4); for (let k = 1; k < 5; k++) BFX.debris(q.x - Math.cos(q.a) * k * 115, q.y - Math.sin(q.a) * k * 115, 3, EF(b), 0.8); } }); };
      let last = P.hp; const watch = () => { if (P.hp < last - 0.5) S.n++; last = P.hp; }; yield 0.4; const near = Math.round((angTo({ x: cx, y: cy }, P) - 0.26) / TAU * 12), sd = pick([-1, 1]);
      dW(b, 'cast'); for (let i = 0; i < 12 && alive(S); i++) { fall(ps[(((near - sd * 3 + sd * i) % 12) + 12) % 12], 1.05, i % 3 > 0); for (let g = 0; g < 0.42; g += G.dt) { watch(); yield 0; } }   // 第一圈：一根接一根，像時針
      for (let g = 0; g < 0.8 && alive(S); g += G.dt) { watch(); yield 0; } if (!alive(S)) return; dS(b, 'cast'); Sfx.at('horn', b, 1); BFX.name(b, '反著再來'); const n2 = Math.round((angTo({ x: cx, y: cy }, P) - 0.26) / TAU * 12);
      dW(b, 'cast'); for (let i = 0; i < 7 && alive(S); i++) { const k = (((n2 + sd * 2 - sd * i) % 12) + 12) % 12; fall(ps[k], 1.08, i % 2 > 0); fall(ps[(k + 6) % 12], 1.08, true); for (let g = 0; g < 0.52; g += G.dt) { watch(); yield 0; } }   // 第二圈：倒過來，兩根對著倒
      for (let g = 0; g < 1.05 && alive(S); g += G.dt) { watch(); yield 0; }
    },

    /* ================= 三首火龍：寢宮熔毀 ================= */
    *dragon(b, S) {
      const room = G.room, P = G.P, N = 5, SP = 236, RS = 88, sl = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) sl.push({ i, j, x: room.W / 2 + (i - 2) * SP, y: room.H / 2 + (j - 2) * SP, st: 0, t: 0, ok: i > 0 && j > 0 && i < 4 && j < 4 || (i === 4 || j === 4) && i > 0 && j > 0 });
      yield* flyUp(b, 185); const col = '#ff8a3a'; S.melt = 0; const up = s => s.st === 0 ? 1 : s.st === 1 ? 1 : s.st === 2 ? 0 : clamp(s.t / 0.3, 0, 1); S.sd = (x, y) => { if (S.melt < 0.5) return 999; let m = -1e9; for (const s of sl) if (s.st !== 2) { const k = s.st === 1 ? -Math.max(0, 40 - (1.15 - s.t) * 60) : 0; m = Math.max(m, RS + k - Math.hypot((s.x - x), (s.y - y))); } return m; }; const on = (x, y) => sl.some(s => s.st < 2 && Math.hypot(s.x - x, s.y - y) < RS + 6 || s.st === 3 && Math.hypot(s.x - x, s.y - y) < RS);
      PMA.dress.dragon(S, { sl, up, RS });
      let a = 0, off = 0, f = 0; const step1 = dt => { a = -Math.PI / 2 + Math.sin((G.t - S.t0) * 1.5) * 1.2; /* 只在你上方來回盤旋，不擋住腳下 */ const [nx, ny] = inRoom(P.x + Math.cos(a) * 250, P.y + Math.sin(a) * 215, 40); b.facing = Math.atan2(ny - b.y, nx - b.x); step(b, nx, ny, 3.4); b.anim = 'fly'; b.z = 185 + Math.sin(G.t * 4) * 12; f += dt; if (f > 0.46) { f = 0; BFX.flap(b, 0.7); } for (const s of sl) { s.t += dt; if (s.st === 1 && s.t > 1.15) { s.st = 2; s.t = 0; if (Math.hypot(s.x - P.x, s.y - P.y) < 520) { Sfx.at('gurgle', s, 0.5); for (let i = 0; i < 4; i++) BFX.bit({ k: 'fire', x: s.x + rand(-60, 60), y: s.y + rand(-50, 50), z: 4, vz: rand(60, 160), g: 0, dr: 2, s: rand(3, 6), col: '#ffb03a', l: 0.5, p: 1 }); } } else if (s.st === 2 && s.t > 1.35) { s.st = 3; s.t = 0; } else if (s.st === 3 && s.t > 0.3) s.st = 0; } Sfx.hold('pmlv', 'burn_loop', P, 0.7); if (S.melt > 0.9 && P.dashT <= 0 && !on(P.x, P.y)) { off += dt; if (off > 0.16) { off = 0; hit(S, 9, null, 0.65); } } else off = 0; };
      Sfx.at('fire_start', b, 1.3); BFX.name(b, '地板要熔了'); for (let g = 0; g < 1.5 && alive(S); g += G.dt) { S.melt = g / 1.5; step1(G.dt); if (Math.random() < 0.3) DR.spew(b, angTo(b, P) + rand(-1, 1), 300, 0.4, ['#ff7a1a', '#ffd040', '#fff6c8'], 2); yield 0; } S.melt = 1;
      const nb = s => sl.filter(q => q !== s && q.ok && Math.abs(q.i - s.i) + Math.abs(q.j - s.j) === 1), nn = s => { const l = nb(s); if (l.length) return l; return sl.filter(q => q !== s && q.ok).sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y)).slice(0, 1); }; let pv = null;   // 站在邊角時，鄰格都貼牆，就用最近的那一塊
      for (let k = 0; k < 6 && alive(S); k++) {
        const cur = sl.reduce((p, q) => q.st < 2 && Math.hypot(q.x - P.x, q.y - P.y) < Math.hypot(p.x - P.x, p.y - P.y) ? q : p, sl[12]), safe = nn(cur).filter(q => q.st === 0), go = pick(safe.filter(q => q !== pv).concat(safe.length ? [] : nn(cur))) || pick(nn(cur)); if (go.st) { go.st = 3; go.t = 0.28; } const nx = pick(nb(go).filter(q => q !== cur && q.st === 0)) || null; pv = cur;
        const G1 = 1.36 - k * 0.05; for (const s of sl) if (s !== go && s !== nx && s.st === 0 && (s === cur || Math.random() < 0.58)) { s.st = 1; s.t = 0; } b.pulse = G.t; foeShot(b); lob(b, cur.x, cur.y, 0.4, '#ff8a3c', { z0: b.z + 40, h: 20 }); Sfx.at('fireball', b); after(0.4, () => { if (alive(S)) { BFX.debris(cur.x, cur.y, 6, EF(b), 0.8); Sfx.at('rockbreak', cur, 0.6); shake(5); } }); for (let g = 0; g < G1 && alive(S); g += G.dt) { step1(G.dt); yield 0; } }
      for (let g = 0; g < 0.7 && alive(S); g += G.dt) { S.melt = 1 - g / 0.7; for (const s of sl) if (s.st === 1) s.st = 0; step1(G.dt); yield 0; } close(S); if (!b.dead) yield* flyLand(b);
    },

    /* ================= 貝武夫：大廳傾塌 ================= */
    *beowulf(b, S) {
      const room = G.room, P = G.P, m = b.dmgMul, W = room.W, bm = [];
      PMA.dress.beowulf(S, { bm, W, b });
      const drop = (hz, off, gap, T, w, quiet) => { let first = true; for (let v = ((off % gap) + gap) % gap - gap; v < W + 60; v += gap) { if (v < -40) continue; const q = { hz, v, t: G.t + T, T, w }; bm.push(q); addTele({ type: 'line', x: hz ? 0 : v, y: hz ? v : 0, ang: hz ? 0 : Math.PI / 2, len: W, w, delay: T, dmg: 12 * m, owner: b, color: '#ff9a4a', act: 0, fx: 'none', pm: 1, art: 1, quiet: quiet || !first, boom: false }); first = false; } after(T, () => { if (!alive(S)) return; (S.sh = S.sh || []).push({ x: P.x + rand(-230, 230), y: P.y + rand(-260, 200), r: rand(16, 34), t: G.t }); Sfx.at('crash', P, 1.1); Sfx.at('rockbreak', P, 0.8); shake(12); buzz([24, 20, 40]); for (let i = 0; i < 7; i++) { const x = P.x + rand(-260, 260), y = P.y + rand(-420, 420), k = hz ? [x, v0(off, gap, y)] : [v0(off, gap, x), y]; BFX.debris(k[0], k[1], 3, { rock: ['#6e4a2c', '#a87a4a', '#3a2414'] }, 0.9); BFX.puff(k[0], k[1], 4, rand(-60, 60), rand(-30, 30), rand(20, 70), rand(6, 11), '#8a7460', 0.7); } }); }, v0 = (off, gap, v) => off + Math.round((v - off) / gap) * gap; let last = P.hp; const watch = () => { if (P.hp < last - 0.5) S.n++; last = P.hp; }; function* wait(T) { for (let g = 0; g < T && alive(S); g += G.dt) { watch(); yield 0; } }
      const act = i => { dS(b, i % 2 ? 'slam' : 'sweep'); b.kx = b.ky = 0; Sfx.at('fistslam', b); BFX.dustWave(b.x, b.y, 150, EF(b), 0.4); shake(6); };
      dW(b, 'slam'); Sfx.at('creak', b, 1.3); yield* wait(0.45); if (!alive(S)) return; act(0); const oy = P.y, ox = P.x, gp = 212;   // 一拳打斷廳柱，屋頂就撐不住了
      drop(true, oy, gp, 1.25, 112); yield* wait(0.95); if (!alive(S)) return; dW(b, 'sweep'); drop(false, P.x, gp, 1.25, 112); yield* wait(0.5); act(1); yield* wait(0.5); if (!alive(S)) return; dW(b, 'slam'); drop(true, oy + gp / 2, gp, 1.15, 112); yield* wait(0.5); act(2); yield* wait(0.45); if (!alive(S)) return; dW(b, 'sweep'); drop(false, P.x, gp, 1.15, 112); yield* wait(0.5); act(3); yield* wait(0.55); if (!alive(S)) return;
      BFX.name(b, '整片屋頂垮了'); dW(b, 'slam'); Sfx.at('creak', b, 1.4); drop(true, P.y, 264, 1.4, 116); drop(false, P.x, 264, 1.4, 116, true); yield* wait(1.0); act(4); yield* wait(0.65);
    },

    /* ================= 巴羅爾：七重眼皮 ================= */
    *balor(b, S) {
      const room = G.room, P = G.P, cx = room.W / 2, cy = room.H / 2, HW = 46, st = []; b.inv = 9; b.anim = 'vanish'; Sfx.play('glass'); BFX.morph('glass', b.x, b.y, cx, cy, 0.5); yield 0.45; blinkTo(b, cx, cy); b.anim = 'roar'; b.act = null; b.inv = 0; if (dist(b, P) < 170) MX.shove(cx, cy, 800); const r0 = rand(TAU);
      for (let i = 0; i < 5; i++) { const a = r0 + i / 5 * TAU; st.push({ x: cx + Math.cos(a) * 235, y: cy + Math.sin(a) * 235, t: G.t + i * 0.06, st: 0 }); } for (let i = 0; i < 7; i++) { const a = r0 + 0.3 + i / 7 * TAU; st.push({ x: cx + Math.cos(a) * 420, y: cy + Math.sin(a) * 420, t: G.t + 0.3 + i * 0.05, st: 0 }); } for (const p of room.pillars) p.dim = 1;
      const mar = (s, x, y) => { const dx = s.x - b.x, dy = s.y - b.y, d = Math.hypot(dx, dy) || 1, al = ((x - b.x) * dx + (y - b.y) * dy) / d, pp = Math.abs(-(x - b.x) * dy + (y - b.y) * dx) / d; return al > d - 4 ? HW * Math.pow(al / d, 0.7) - pp : -Math.hypot(al - d - 40, pp); }, best = (x, y) => { let m = -1e9, k = null; for (const s of st) if (!s.st) { const v = mar(s, x, y); if (v > m) { m = v; k = s; } } return [m, k]; }; S.sd = (x, y) => S.hot > 0 ? best(x, y)[0] : 999;
      PMA.dress.balor(S, { st, HW, best, b, P });
      yield 0.85; S.hot = 1; const D = [1.75, 1.5, 1.35, 1.25]; for (let i = 0; i < D.length && alive(S); i++) { S.li = i; dW(b, 'cast', angTo(b, P)); Sfx.at('gaze_start', b, 1.2); BFX.name(b, ['第一重眼皮', '第三重', '第五重', '第七重——睜開了'][i]); for (let g = 0; g < D[i] && alive(S); g += G.dt) { S.u = g / D[i]; b.facing = angTo(b, P); Sfx.hold('pmgz', 'gaze_loop', b, 0.4 + S.u); shake(S.u * 1.6); const [, k] = best(P.x, P.y); for (const s of st) s.cr = s === k && S.u > 0.75; yield 0; } if (!alive(S)) break;
        S.u = 0; S.bt = G.t; dS(b, 'cast'); Sfx.at('explode', b, 1.1); flashScreen('#ffb060', 0.32, 0.3); shake(15); buzz([30, 20, 50]); const [mg, k] = best(P.x, P.y); if (mg < -4 && P.dashT <= 0) hit(S, 15, [P.x - b.x, P.y - b.y]); const rest = st.filter(s => !s.st && s !== k), gone = [k]; if (rest.length > 5) gone.push(pick(rest)); for (const s of gone) if (s) { s.st = 1; Sfx.at('glass', s, 1.2); BFX.debris(s.x, s.y, 12, { rock: ['#cfeaff', '#7aa8d8', '#ffffff'] }, 1); } yield 0.4; }
      S.hot = 0; for (const s of st) if (!s.st) { s.st = 1; BFX.debris(s.x, s.y, 5, { rock: ['#cfeaff', '#7aa8d8'] }, 0.8); } for (const p of room.pillars) p.dim = 0;
    },

    /* ================= 凱思琳：應驗的預言 ================= */
    *cethlenn(b, S) {
      const room = G.room, P = G.P, cx = room.W / 2, cy = room.H / 2, Q = [[-1, -1], [1, -1], [-1, 1], [1, 1]], N = 5, seq = []; let l = P.x < cx ? (P.y < cy ? 0 : 2) : P.y < cy ? 1 : 3; for (let i = 0; i < 4; i++) { const v = pick([0, 1, 2, 3].filter(k => k !== l && !seq.includes(k)).concat(seq.length === 3 ? [0, 1, 2, 3].filter(k => !seq.includes(k)) : [])); seq.push(v); l = v; }
      b.inv = 9; b.anim = 'vanish'; BFX.morph('drop', b.x, b.y, cx, cy - 150, 0.5); yield 0.4; blinkTo(b, cx, cy - 150); b.inv = 0; b.anim = 'roar'; Sfx.at('chant', b, 1.2); const T0 = G.t, CH = '一二三四', shown = i => clamp((G.t - T0 - 0.2 - i * 0.45) / 0.3, 0, 1); S.i = -1; S.u = 0; const ins = (k, x, y) => Math.min((x - cx) * Q[k][0], (y - cy) * Q[k][1]); S.sd = (x, y) => S.i < 0 ? 999 : ins(seq[S.i], x, y);
      PMA.dress.cethlenn(S, { Q, seq, shown, ins, cx, cy });
      for (let i = 0; i < 4; i++) { yield 0.45; Sfx.at('fate', b, 0.7 + i * 0.15); dS(b, 'cast'); shake(3); } yield 0.6; if (!alive(S)) return; BFX.name(b, '現在，應驗吧'); const D = [1.35, 1.25, 1.15, 1.1]; for (let i = 0; i < 4 && alive(S); i++) { S.i = i; dW(b, 'cast', angTo(b, P)); for (let g = 0; g < D[i] && alive(S); g += G.dt) { S.u = g / D[i]; Sfx.hold('pmsea', 'tide_loop', P, 0.4 + S.u); yield 0; } if (!alive(S)) break; S.bt = G.t; S.bi = i; dS(b, 'cast'); Sfx.at('wavecrash', P, 1.2); Sfx.at('seaspear', P, 0.8); shake(12); buzz([24, 20, 40]); if (ins(seq[i], P.x, P.y) < -4 && P.dashT <= 0) hit(S, 13); S.u = 0; }
      S.i = -1; yield 0.4;
    },

    /* ================= 雙龍：冰火同天 ================= */
    *ddraig(b, S) {
      const room = G.room, P = G.P, cx = room.W / 2, cy = room.H / 2, m = b.dmgMul, X0 = b.x, Y0 = b.y; b.act = 'flap'; b.anim = 'windup'; BFX.flap(b, 1.2); yield 0.35; b.inv = 20; b.def.fly = true; const fly = () => { b.anim = 'fly' + (Math.floor(G.t * 11) % 4); if (Math.random() < 0.05) Sfx.at('wing', b, 0.6); }; S.flip = P.x < cx ? -1 : 1; S.v = 0; S.g = 0;   // flip：1 時左冰右火
      const side = x => (x < cx ? -1 : 1) * S.flip; S.sd = x => S.live && Math.abs(S.v) > 0.45 ? (S.v > 0 ? -1 : 1) * (x - cx) * S.flip : 999;   // v：正的是熱、負的是冷
      PMA.dress.ddraig(S, { b, P, cx });
      let bt = 1.6; const T = 8.4, tick = dt => { fly(); step(b, cx, cy, 2.4); b.alt = lerp(b.alt || 0, 135, Math.min(1, dt * 3)); b.facing = P.x < b.x ? Math.PI : 0; for (const s of [-1, 1]) if (Math.random() < 0.45) DR.spew(b, (s < 0 ? Math.PI : 0) + rand(-0.8, 0.8), 420, 0.3, (s * S.flip > 0 ? PXD.WEL.red : PXD.WEL.white).fx, 1); }; Sfx.at('fire_start', b, 1.1); Sfx.at('glasswalk', b, 1.1); for (let g = 0; g < 1.0 && alive(S); g += G.dt) { S.g = g; tick(G.dt); yield 0; } S.live = 1; S.g = 1; let sw = 0;
      for (let g = 0; g < T && alive(S); g += G.dt) { tick(G.dt); if (!P.dead) S.v += side(P.x) * G.dt / 1.75; Sfx.hold('pmih', S.v > 0 ? 'burn_loop' : 'wind_loop', P, 0.3 + Math.abs(S.v) * 0.8); if (Math.random() < Math.abs(S.v) * 0.3) BFX.bit(S.v > 0 ? { k: 'fire', x: P.x + rand(-14, 14), y: P.y, z: rand(10, 50), vz: 60, g: 0, dr: 2, s: 3, col: '#ff9a3a', l: 0.35, p: 1 } : { k: 'glass', x: P.x + rand(-14, 14), y: P.y, z: rand(20, 60), vz: -20, g: 100, s: 1, col: '#ffffff', l: 0.5, p: 1 });
        if (Math.abs(S.v) >= 1) { const hot = S.v > 0; Sfx.at(hot ? 'fireburst' : 'glass', P, 1.2); floatText(P.x, P.y - 40, hot ? '燒起來了' : '凍住了', hot ? '#ff8a4a' : '#9ad8ff', true); if (!hot) P.snare = G.t + 0.5; P.inv = P.dashT > 0 ? P.inv : 0; S.cd = 0; hit(S, 12, [P.x < cx ? 1 : -1, 0]); S.v = hot ? 0.25 : -0.25; }
        bt -= G.dt; if (bt <= 0 && g < T - 1) { bt = 1.7; const hot = side(P.x) > 0; addTele({ type: 'circle', x: P.x + P.vx * 0.3, y: P.y + P.vy * 0.3, r: 74, delay: 0.95, dmg: 9 * m, owner: b, color: hot ? '#ffb04a' : '#2a5cff', boom: true, act: 0, snd: hot ? 'fireburst' : 'glass' }); lob({ x: b.x, y: b.y }, P.x + P.vx * 0.3, P.y + P.vy * 0.3, 0.92, hot ? '#ff9a3a' : '#d8f4ff', { z0: 170, h: 40 }); }
        if (!sw && g > 3.4) { sw = 1; S.sw = 1.1; BFX.name(b, '左右對調'); Sfx.at('dragon', b, 1); } if (S.sw > 0) { S.sw -= G.dt; if (S.sw <= 0) { S.flip *= -1; flashScreen('#ffffff', 0.3, 0.3); shake(8); Sfx.at('geyser', b, 1); } } yield 0; }
      S.live = 0; close(S); for (let g = 0; g < 0.4; g += G.dt) { fly(); b.alt = 135 * (1 - g / 0.4); yield 0; } b.alt = 0; b.inv = 0; b.def.fly = false; b.landT = G.t; BFX.dustWave(b.x, b.y, 180, EF(b), 0.5); Sfx.at('dragon_land', b); shake(8);
    },

    /* ================= 貝希爾：雷走成網 ================= */
    *beithir(b, S) {
      const room = G.room, P = G.P, m = b.dmgMul, W = room.W, H = room.H, pts = [], seg = [], used = new Set(), rods = room.pillars.map(p => [p.x, p.y]).concat([[W * 0.5, H - 60], [W - 60, H * 0.5], [60, H * 0.5]]); let last = P.hp; const watch = () => { if (P.hp < last - 0.5) S.n++; last = P.hp; }; b.act = null; Sfx.at('thunder', b, 1.2); b.anim = 'vanish'; b.inv = 20; for (let i = 0; i < 5; i++) BFX.bolt({ x: b.x + rand(-60, 60), y: b.y + rand(-40, 40), delay: i * 0.05 }, '#ffe27a'); yield 0.5;   // 化成雷竄上天
      const cl = (x, y) => [clamp(x, 40, W - 40), clamp(y, 40, H - 40)]; S.k = 0; S.sd = (x, y) => { let d = 999; for (const s of seg) d = Math.min(d, segD(x, y, s) - 26); return S.hot || seg.length > 3 ? d : 999; };
      PMA.dress.beithir(S, { pts, seg, P });
      const N = 9; for (let i = 0; i < N && alive(S); i++) { const [x, y] = cl(P.x + P.vx * 0.12, P.y + P.vy * 0.12), T = 0.85; addTele({ type: 'circle', x, y, r: 70, delay: T, dmg: 8 * m, owner: b, color: '#ffe27a', act: 0, boom: true, quiet: i % 2 > 0, snd: 'zap', onDone() { if (!alive(S)) return; const pv = pts[pts.length - 1]; pts.push({ x, y, t: G.t }); BFX.bolt({ x, y, delay: 0 }, '#fff3a0'); shake(5); if (pv) seg.push([pv.x, pv.y, x, y]); if (i % 2 === 0) { const far = rods.filter(r => { const d = Math.hypot(r[0] - x, r[1] - y); return d > 260 && d < 900 && !used.has(r); }), r = pick(far.length ? far : rods); used.add(r); seg.push([x, y, r[0], r[1]]); } } }); if (i % 3 === 0) Sfx.at('thunder', P, 0.5); for (let g = 0; g < 0.6 && alive(S); g += G.dt) { watch(); yield 0; } }
      for (let g = 0; g < 0.5 && alive(S); g += G.dt) { watch(); yield 0; } if (!alive(S)) return; BFX.name(b, '收網'); S.hot = 1; for (let i = 0; i < rods.length; i++) { const p = rods[i], q = rods[(i + 1) % rods.length]; seg.push([p[0], p[1], q[0], q[1]]); }
      for (let k = 0; k < 3 && alive(S); k++) { const D = k ? 0.62 : 1.25; if (k) { const q = pts[(k * 4) % pts.length], z = pts[(k * 4 + 5) % pts.length]; if (q && z) seg.push([q.x, q.y, z.x, z.y]); } for (let g = 0; g < D && alive(S); g += G.dt) { S.u = g / D; Sfx.hold('pmzp', 'beam', P, 0.2 + S.u * 0.4); watch(); yield 0; } if (!alive(S)) break; S.bt = G.t; S.u = 0; Sfx.at('zap', P, 1.4); Sfx.at('thunder', P, 0.9); flashScreen('#fff3a0', 0.25, 0.25); shake(11); buzz([20, 20, 40]); if (S.sd(P.x, P.y) < 0 && P.dashT <= 0) { S.cd = 0; if (hit(S, 11)) last = P.hp; } }
      S.hot = 0; const e = pts[pts.length - 1] || { x: W / 2, y: H / 2 }, [ex, ey] = inRoom(e.x + rand(-60, 60), e.y - 150, 110); close(S); BFX.bolt({ x: ex, y: ey, delay: 0 }, '#ffffff'); blinkTo(b, ex, ey); b.anim = 'roar'; b.inv = 0; Sfx.at('thunder', b, 1.3); BFX.dustWave(ex, ey, 170, EF(b), 0.5); shake(12);
    },

    /* ================= 公羊角蛇：銀釜迷宮 ================= */
    *ramhorn(b, S) {
      const room = G.room, P = G.P, cx = room.W / 2, cy = room.H / 2, RG = [165, 300, 432], GP = 74, pol = (x, y) => [Math.hypot(x - cx, y - cy), Math.atan2(y - cy, x - cx)], [r0, a0] = pol(P.x, P.y), out = r0 < 300, sg = pick([-1, 1]); let ga = a0 + sg * 0.75; const gap = []; for (const i of out ? [0, 1, 2] : [2, 1, 0]) { gap[i] = ga; ga += sg * rand(1.0, 1.35) * (RG[1] / Math.max(230, RG[i])); } S.fl = out ? 0 : 640; S.on2 = 0;   // out：銀汁從中央的釜漫出來，要往外跑；否則從四周往中央漫，要往裡跑
      const safeR = out ? 470 : 128, inGap = (i, a, m) => Math.abs(angDiff(gap[i], a)) * RG[i] < GP - (m || 0); S.sd = (x, y) => { const [r] = pol(x, y); return S.on2 ? (out ? r - S.fl : S.fl - r) : 999; };
      const hedge = []; RG.forEach((r, i) => { const n = Math.round(TAU * r / 27); for (let k = 0; k < n; k++) { const a = k / n * TAU; if (!inGap(i, a, 6)) hedge.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, i, v: hash(k, i) < 0.12 ? 1 : hash(k, i) < 0.3 ? 2 : 0, d: hash(k, 3) * 0.4 + i * 0.12 }); } });
      PMA.dress.ramhorn(S, { out, RG, gap, GP, hedge, cx, cy, P });
      S.goal = () => { const [r] = pol(P.x, P.y), i = out ? RG.findIndex(q => q > r) : 2 - RG.slice().reverse().findIndex(q => q < r); return i >= 0 && i < 3 && (out ? r < RG[2] : r > RG[0]) ? { x: cx + Math.cos(gap[i]) * RG[i], y: cy + Math.sin(gap[i]) * RG[i], i } : null; };   // 下一個缺口在哪
      b.act = null; b.inv = 20; b.def.fly = true; let pr = r0, th = angTo({ x: cx, y: cy }, b), dt0 = 0; const wall = () => { const [r, a] = pol(P.x, P.y); for (let i = 0; i < 3; i++) { const q = RG[i], sd0 = pr < q ? -1 : 1; if ((r - q) * sd0 < 17 && !inGap(i, a, 4)) { const nr = q + sd0 * 17; P.x = cx + Math.cos(a) * nr; P.y = cy + Math.sin(a) * nr; } } pr = pol(P.x, P.y)[0]; };
      const swim = dt => { const r = clamp(S.on2 ? S.fl : out ? 60 : 560, 60, 560); th += sg * dt * Math.min(2.2, 420 / r); step(b, clamp(cx + Math.cos(th) * r, 70, room.W - 70), clamp(cy + Math.sin(th) * r, 70, room.H - 70), 6); b.facing = th + sg * Math.PI / 2; b.anim = 'strike'; b.act = 'dash'; };
      Sfx.at('leaves', P, 1.3); for (const q of RG) if (Math.abs(pol(P.x, P.y)[0] - q) < 20) { P.x = cx + Math.cos(a0) * (q + (out ? -24 : 24)); P.y = cy + Math.sin(a0) * (q + (out ? -24 : 24)); } pr = pol(P.x, P.y)[0]; for (let g = 0; g < 1.15 && alive(S); g += G.dt) { swim(G.dt); wall(); yield 0; } if (!alive(S)) return; S.on2 = 1; Sfx.at('silver', b, 1.3); Sfx.at('splash', b, 1.2); shake(9); BFX.name(b, out ? '往外跑' : '往裡跑'); let of = 0;
      const V = out ? 76 : 86; if (out) S.fl = clamp(pr - 150, 30, 150); else S.fl = Math.min(720, pr + 190); while (alive(S) && (out ? S.fl < safeR : S.fl > safeR)) { const far = out ? pr - S.fl : S.fl - pr; S.fl += (out ? 1 : -1) * (V + clamp((far - 150) * 0.5, 0, 60)) * G.dt; swim(G.dt); wall(); Sfx.hold('pmsv', 'tide_loop', P, 0.8); if (S.sd(P.x, P.y) < 6 && P.dashT <= 0) { of += G.dt; if (of > 0.14) { of = 0; hit(S, 9, null, 0.7); } } else of = 0; yield 0; }
      yield 0.25; close(S); b.def.fly = false; b.inv = 0; const [bx, by] = inRoom(P.x + (cx - P.x) * 0.5, P.y + (cy - P.y) * 0.5, 110); b.anim = null; for (let g = 0; g < 0.35; g += G.dt) { step(b, bx, by, 9); yield 0; }
    },

    /* ================= 奧利菲斯特：大河改道 ================= */
    *oilliph(b, S) {
      const room = G.room, P = G.P, m = b.dmgMul, W = room.W, H = room.H; let poly = [[0, 0], [W, 0], [W, H], [0, H]]; const cuts = []; S.sd = (x, y) => { let d = 999; for (const q of cuts) d = Math.min(d, (x - q.x) * q.nx + (y - q.y) * q.ny); return d; }; let last = P.hp; const watch = () => { if (P.hp < last - 0.5) S.n++; last = P.hp; };
      const clip = (L, q, s) => { const o = [], f = p => ((p[0] - q.x) * q.nx + (p[1] - q.y) * q.ny) * s; L.forEach((p, i) => { const n = L[(i + 1) % L.length], a = f(p), c = f(n); if (a >= 0) o.push(p); if (a * c < 0) { const u = a / (a - c); o.push([lerp(p[0], n[0], u), lerp(p[1], n[1], u)]); } }); return o; }, path = (c, L) => { L.forEach((p, i) => { const [X, Y] = P2(p[0], p[1]); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); };
      PMA.dress.oilliph(S, { cuts, path, P });
      const cen = L => { let A = 0, x = 0, y = 0; L.forEach((p, i) => { const n = L[(i + 1) % L.length], k = p[0] * n[1] - n[0] * p[1]; A += k; x += (p[0] + n[0]) * k; y += (p[1] + n[1]) * k; }); return [x / (3 * A), y / (3 * A), Math.abs(A / 2)]; };
      b.anim = 'vanish'; b.inv = 20; Sfx.at('dunk', b, 1.2); yield 0.4; const a0 = rand(TAU), TN = [1.5, 1.35, 1.25, 1.15], under = (x, y) => { b.x = x; b.y = y; b.segs.forEach((g, i) => { const k = 62 * (i + 1); g.x = x - Math.cos(b.facing) * k; g.y = y - Math.sin(b.facing) * k; }); };
      for (let i = 0; i < 4 && alive(S); i++) {
        const [gx, gy] = cen(poly), ang = a0 + i * (Math.PI / 2 + 0.2) + rand(-0.15, 0.15), D = i ? 74 : 110; let nx = Math.cos(ang), ny = Math.sin(ang), qx = gx * 0.55 + P.x * 0.45, qy = gy * 0.55 + P.y * 0.45, d = (P.x - qx) * nx + (P.y - qy) * ny; if (d > 0) { nx = -nx; ny = -ny; d = -d; }   // 你站的那一邊會沉；河離你不會太遠，一定跑得過去
        { const s = d - clamp(d, -D, -34); qx += nx * s; qy += ny * s; } if (S.sd(P.x, P.y) < 0) { qx = gx; qy = gy; } const q = { x: qx, y: qy, nx, ny, t0: G.t, t: G.t + 0.5, T: TN[i] - 0.2 }; const keep = clip(poly, q, 1); if (cen(keep)[2] < 60000) break; q.area = clip(poly, q, -1); const E = []; poly.forEach((p, j) => { const n = poly[(j + 1) % poly.length], u0 = (p[0] - qx) * nx + (p[1] - qy) * ny, u1 = (n[0] - qx) * nx + (n[1] - qy) * ny; if (u0 * u1 < 0) { const u = u0 / (u0 - u1); E.push([lerp(p[0], n[0], u), lerp(p[1], n[1], u)]); } }); cuts.push(q); poly = keep; if (E.length < 2) break;
        const [e0, e1] = Math.random() < 0.5 ? E : [E[1], E[0]], an = Math.atan2(e1[1] - e0[1], e1[0] - e0[0]), L = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]); addTele({ type: 'line', x: e0[0], y: e0[1], ang: an, len: L, w: 58, delay: 0.62, dmg: 10 * m, owner: b, color: '#7fd8e8', act: 0, fx: 'none', pm: 1, snd: 'rush' }); for (let g = 0; g < 0.5 && alive(S); g += G.dt) { watch(); yield 0; } if (!alive(S)) return; b.facing = an; under(clamp(e0[0], 50, W - 50), clamp(e0[1], 50, H - 50)); b.act = 'dash'; b.anim = 'strike'; Sfx.at('splash', b, 1.3); Sfx.at('rush', b, 1);
        const T = 0.55; for (let g = 0; g < T && alive(S); g += G.dt) { const u = g / T; under(clamp(lerp(e0[0], e1[0], u), 50, W - 50), clamp(lerp(e0[1], e1[1], u), 50, H - 50)); BFX.bit({ k: 'drop', x: b.x + rand(-30, 30), y: b.y + rand(-20, 20), z: 6, vx: rand(-90, 90), vy: rand(-60, 60), vz: rand(120, 300), g: 640, s: 2, col: '#dff6ff', l: 0.6 }); shake(2); watch(); yield 0; } b.anim = 'vanish'; Sfx.at('dunk', b, 0.8); if (i === 1) Story.bark('narr', '牠肚子裡的笛聲沒停。大地在牠身後一塊一塊沉下去。');
        while (G.t < q.t + q.T && alive(S)) { Sfx.hold('pmrv', 'tide_loop', P, 0.7); watch(); yield 0; } if (!alive(S)) return; Sfx.at('wavecrash', P, 1.2); shake(12); buzz([24, 20, 40]); if (S.sd(P.x, P.y) < -6) { S.cd = 0; if (hit(S, 13, [nx, ny])) last = P.hp; P.px += nx * 900; P.py += ny * 900; } for (let g = 0; g < 0.35 && alive(S); g += G.dt) { watch(); if (S.sd(P.x, P.y) < -10 && P.dashT <= 0 && hit(S, 7, null, 0.8)) last = P.hp; yield 0; } }
      for (let g = 0; g < 0.8 && alive(S); g += G.dt) { watch(); if (S.sd(P.x, P.y) < -10 && P.dashT <= 0 && hit(S, 7, null, 0.8)) last = P.hp; yield 0; } S.back = G.t; S.sd = null; yield 0.5; const [bx, by] = inRoom(P.x + rand(-60, 60), P.y > H * 0.4 ? P.y - 230 : P.y + 230, 110); b.facing = angTo({ x: bx, y: by }, P); under(bx, by); b.anim = 'roar'; b.act = null; b.inv = 0; Sfx.at('splash', b, 1.4); shake(8); yield 0.3;
    },

    /* ================= 奎拉納赫：滿湖的卵 ================= */
    *caoranach(b, S) {
      const room = G.room, P = G.P, m = b.dmgMul, W = room.W, H = room.H, RB = 238, SHELL = ['#e8dcc0', '#c8b898', '#ff8a7a']; for (const o of G.enemies) if (o.kind === 'egg' && !o.dead) { o.dead = o.pm = true; BFX.debris(o.x, o.y, 6, { rock: SHELL }, 0.8); }
      b.anim = 'vanish'; b.inv = 30; Sfx.at('dunk', b, 1.2); BFX.debris(b.x, b.y, 16, DR.ERT, 1); yield 0.35; let eggs = []; S.sd = (x, y) => { if (!S.hot) return 999; let d = 999; for (const e of eggs) if (!e.dead) d = Math.min(d, Math.hypot(e.x - x, e.y - y) - RB); return d; };
      PMA.dress.caoranach(S, { list: () => eggs, RB, b, P });
      for (let rd = 0; rd < 2 && alive(S); rd++) {
        eggs = []; const L = rd ? [0.12, 0.38, 0.62, 0.88].flatMap(u => [0.12, 0.38, 0.62, 0.88].map(v => [u, v])) : [[0.2, 0.2], [0.5, 0.2], [0.8, 0.2], [0.2, 0.5], [0.5, 0.5], [0.8, 0.5], [0.2, 0.8], [0.5, 0.8], [0.8, 0.8]]; for (const [u, v] of L) { let x = u * W, y = v * H; const pl = room.pillars.find(p => Math.hypot(p.x - x, p.y - y) < p.r + 24); if (pl) { const a = Math.atan2(H / 2 - pl.y, W / 2 - pl.x); x = pl.x + Math.cos(a) * (pl.r + 30); y = pl.y + Math.sin(a) * (pl.r + 30); } const e = spawnEnemy('egg', x, y, { fast: true }); e.pm = true; e.hp = e.maxHp = Math.max(40, b.maxHp * 0.0125 * (rd ? 1.15 : 1)); e.def = Object.assign({}, e.def, { gold: 0 }); e.script = idle(); e.r = 19; eggs.push(e); BFX.debris(x, y, 5, DR.ERT, 0.7); }
        BFX.name(b, rd ? '還有一窩' : '滿湖的卵'); Sfx.at('squelch', P, 1.2); shake(8); S.hot = 1; const T = rd ? 4.3 : 4.8; let sn = 1.5; for (let g = 0; g < T && alive(S); g += G.dt) { S.u = g / T; for (const e of eggs) if (!e.dead) { e.mode = 'still'; e.act = S.u > 0.7 ? 'crack' : 'cast'; e.anim = S.u > 0.4 ? 'windup' : null; e.stun = 0; } if (g % 1 < G.dt) Sfx.at('creak', P, 0.4 + S.u * 0.5); sn -= G.dt; if (sn <= 0 && g < T - 1) { sn = 1.7; addTele({ type: 'circle', x: P.x + P.vx * 0.25, y: P.y + P.vy * 0.25, r: 66, delay: 0.85, dmg: 8 * m, owner: b, color: '#c88a6a', act: 0, boom: true, snd: 'chomp' }); } yield 0; } if (!alive(S)) break;
        S.u = 1; const left = eggs.filter(e => !e.dead), d = S.sd(P.x, P.y); S.hot = 0; Sfx.at('explode', P, 1.2); Sfx.at('squelch', P, 1.4); shake(16); buzz([40, 20, 70]); flashScreen('#ff5a4a', 0.35, 0.4); for (const e of left) { e._bt = 1; S.boom.push({ x: e.x, y: e.y, t: G.t }); BFX.debris(e.x, e.y, 8, { rock: SHELL }, 1.2); e.dead = true; } if (left.length && d < -10 && P.dashT <= 0) { S.cd = 0; hit(S, 15 + rd * 2); } else if (!P.dead) floatText(P.x, P.y - 40, eggs.length - left.length > 1 ? '打破 ' + (eggs.length - left.length) + ' 顆' : '躲過了', '#9be86b', true); const broke = eggs.length - left.length; if (broke) damageEnemyPM(b, b.maxHp * Math.min(0.02, broke * 0.005)); eggs = []; yield rd ? 0.5 : 0.9; }
      for (const e of eggs) e.dead = true; const [x, y] = inRoom(P.x, P.y > H * 0.4 ? P.y - 220 : P.y + 220, 100); blinkTo(b, x, y); b.anim = 'roar'; b.inv = 0; Sfx.at('beast', b, 1.2); BFX.debris(x, y, 18, DR.ERT, 1);
    },

    /* ================= 梅赫：停跳 → 化成龍（dragonform.js） ================= */
    *meiche(b, S) { yield* MEI.turn(b, S, { hit, alive, view, segD, put }); }
  };
  const idle = function* () { for (;;) yield 1; };
  const damageEnemyPM = (b, v) => { const i = b.inv; b.inv = 0; damageEnemy(b, v, { color: GOLD }); if (!b.dead) b.inv = i; };

  /* ---------- 畫面 ---------- */
  const fade = S => { if (S.b.dead && !S.t1) { S.on = false; S.t1 = G.t; } return Math.min(1, (G.t - S.t0) * 2.5) * (S.t1 ? Math.max(0, 1 - (G.t - S.t1) / 0.75) : 1); };
  const cur = () => { const S = G.pm; if (!S) return null; if (S.b.dead && !S.t1) { S.on = false; S.t1 = G.t; } if (S.room !== G.room || S.t1 && G.t - S.t1 > 0.78) { if (S.room.pillars) for (const p of S.room.pillars) p.dim = 0; G.pm = null; return null; } return S; };
  /* 每個階段中段的大招：打到這個血量、又剛好在兩招之間，就放一次（規則在 phasemv2.js） */
  const EARLY = { dullahan: b => !b.mounted && hpk(b) < 0.9 && hpk(b) > 0.6 && 'dullahan1', queen: b => mid(b, 0.9) && 'queen1', crom: b => mid(b, 0.88) && 'crom1', dragon: b => mid(b, 0.88) && 'dragon1', beowulf: b => mid(b, 0.9) && 'beowulf1', balor: b => !b.phase && hpk(b) < 0.62 && 'balor1', cethlenn: b => !b.phase && hpk(b) < 0.62 && 'cethlenn1',
    ddraig: b => b.tw && !b.tw.dead && b.tw.state === 'active' && !b.tw.busy && !(b.tw.dn > G.t) && (b.hp + b.tw.hp) / (b.maxHp + b.tw.maxHp) < 0.84 && 'ddraig1', beithir: b => mid(b, 0.86) && 'beithir1', ramhorn: b => mid(b, 0.86) && 'ramhorn1', oilliph: b => hpk(b) < 0.9 && hpk(b) > 0.45 && 'oilliph1', caoranach: b => !b.stage && hpk(b) < 0.88 && hpk(b) > 0.7 && 'caoranach0', meiche: b => b.dragon ? hpk(b) < 0.3 && 'meichex' : b.hearts === 3 && hpk(b) < 0.86 && hpk(b) > 0.67 && 'meiche3' };
  const hpk = b => b.hp / b.maxHp, mid = (b, k) => hpk(b) < k && hpk(b) > 0.5, due = b => { if (b.dead || b.pmv === 1 || !PX.on) return null; const f = EARLY[b.kind], id = f && f(b); return id && INFO[id] && !(b.pmd && b.pmd[id]) ? id : null; };
  function* early(b) { const id = due(b); if (!id) return false; const o = b.tw && !b.tw.dead ? b.tw : null; if (o) { o.pup = G.t + 60; o.busy = b.busy = true; } try { yield* run(b, id); } finally { if (o) { o.pup = 0; o.busy = b.busy = false; if (!o.dead) { o.anim = null; o.contact = 0; o.thru = false; } } } return true; }
  const plug = (m, info) => { Object.assign(MV, m); Object.assign(INFO, info); };   // phasemv2.js 把新招接進來
  const ORDER = { caoranach: ['caoranach0', 'caoranach1', 'caoranach'], meiche: ['meiche3', 'meiche2', 'meiche', 'meichex'] }, order = k => ORDER[k] || [k + '1', k];
  return { run, early, due, order, add: plug, kit: { hit, alive, close }, INFO, ground(c, t) { const B = G.boss; if (B && !B.pmw && B.state === 'active' && PMA.dress[B.kind]) { B.pmw = 1; PMA.warm(B.kind, B); } const S = cur(); if (S && S.ground) PMA.stage(c, S, t, fade(S), () => S.ground(c, t, 1)); }, tall(c, t, list) { const S = cur(); if (S && S.tall) S.tall(c, t, list, fade(S)); }, over(c, t) { const S = cur(); if (S && S.over && !(G.P && G.P.dead)) S.over(c, t, fade(S)); } };
})();
