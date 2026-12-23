'use strict';
/* ===== HADIS 彼世歸途 — 首領各自的看家本領 =====
   七位首領不共用打法：
   - 杜拉漢　劍氣、夜騎來回輾過、會追人的鬼火、把頭留在半空照你、喊名字（要衝上去打斷）、馬車走固定車道
   - 精靈女王　花瓣與螺旋彈幕、真假分身、圍著你收緊的圓舞、荊棘夾道、妖精環
   - 克羅姆　吸你進嘴裡、S 形蛇行、每一節身體抖出鱗片、十二石偶連線、盤身、鑽地
   - 火龍　飛行、火息、熔岩、把你往火裡吹的逆風
   - 貝武夫　劍術、架盾逼近（繞到背後打）、架劍迎擊（先別砍）、空手後的地震與裂縫
   - 巴羅爾　邪眼光束、鏡面折射、灼地之瞳、地磚一格格崩塌、整面浪牆、半場重錘
   - 凱思琳　預判標槍、預言印記、標槍插地後全部收回 */
const cl = (v, m, M) => clamp(v, m, M), inRoom = (x, y, m = 50) => [clamp(x, m, G.room.W - m), clamp(y, m, G.room.H - m)];
const ghostFire = (x, y, r, dur) => G.zones.push({ from: 'e', kind: 'lava', ghost: 1, x, y, r, dur, t: 0, tick: 0.5, acc: 0 });
const BMV = {
  /* ---------- 杜拉漢 ---------- */
  *crescents(b, ph) {                                        // 揮一劍，一道月牙形的劍氣貼著地面推出去；二階段正手、反手各一道再加一道
    const m = b.dmgMul, n = 2 + ph;
    for (let i = 0; i < n; i++) { const act = ['sweep', 'back', 'slam'][i], T = i ? 0.42 : 0.62; b.mode = 'still'; b.act = act; b.anim = 'windup'; b.facing = leadAng(b, 470, 0.35);
      addTele({ type: 'line', x: b.x, y: b.y, ang: b.facing, len: 660, w: i === 2 ? 210 : 168, delay: T, owner: b, visual: true, color: '#8dff9a', act, quiet: i > 0 }); yield T; b.anim = 'strike'; b.pulse = G.t; b.kx += Math.cos(b.facing) * 160; b.ky += Math.sin(b.facing) * 160;
      MX.crescent(b, { x: b.x, y: b.y, ang: b.facing, len: 720, speed: 480 + ph * 50, half: i === 2 ? 105 : 84, dmg: 12 * m }); Sfx.at('ghostshot', b); shake(5); yield 0.26; }
    b.anim = 'tired'; yield 0.45;
  },
  *ride(b, ph) {                                             // 夜騎：不停下來，從你身上輾過去、在另一頭勒馬回身，再輾回來；馬蹄過處留下鬼火
    const m = b.dmgMul, room = G.room, n = 3 + ph; BFX.name(b, '夜騎橫越');
    for (let i = 0; i < n; i++) {
      const P = G.P, T = i ? 0.42 : 0.62; b.mode = 'still'; const fit = (a, L) => { for (; L > 100; L -= 20) { const x = b.x + Math.cos(a) * L, y = b.y + Math.sin(a) * L; if (x > 70 && y > 70 && x < room.W - 70 && y < room.H - 70) break; } return L; }; let a = angTo(b, P), L = fit(a, dist(b, P) + 330); if (L < 340) { a = angTo(b, { x: room.W / 2, y: room.H / 2 }) + rand(-0.6, 0.6); L = fit(a, 640); } b.facing = a;   // 被逼到牆角就先跑開，拉出距離再衝
      b.anim = 'windup'; b.act = 'dash'; addTele({ type: 'line', x: b.x, y: b.y, ang: a, len: L, w: 80, delay: T, owner: b, visual: true, color: '#8dff9a', quiet: i > 0 }); yield T;
      b.anim = 'strike'; b.mode = 'dir'; b.dx = Math.cos(a); b.dy = Math.sin(a); b.dspeed = 1420; b.contact = 14 * m; b.wallStop = false; b.thru = true; let q = 0; for (let g = 0; g < L / 1420; g += G.dt) { q += 1420 * G.dt; if (q > 74) { q = 0; if (i % 2 || ph) ghostFire(b.x - b.dx * 40, b.y - b.dy * 40, 34, 1.9 + ph * 0.5); BFX.debris(b.x, b.y, 2, BFX.elOf(b), 0.6); } yield 0; }
      b.thru = false; b.contact = 0; b.mode = 'still'; b.anim = 'windup'; b.act = 'back'; Sfx.at('hoof', b, 1.2); BFX.dustWave(b.x, b.y, 90, BFX.elOf(b), 0.4); yield 0.14;   // 勒馬，揚起一陣灰
    }
    b.anim = 'tired'; yield 0.55;
  },
  *skulls(b, ph) {                                           // 引魂鬼火：甩出一顆顆會慢慢拐彎追人的骷髏火；繞個大彎就甩得掉
    const m = b.dmgMul, n = 4 + ph * 2; b.mode = 'still'; b.act = 'cast'; b.anim = 'windup'; yield 0.45;
    for (let i = 0; i < n; i++) { const a = b.facing = angTo(b, G.P); b.act = i % 2 ? 'back' : 'cast'; b.anim = 'strike'; b.pulse = G.t; shoot(b, a + (i % 2 ? 0.95 : -0.95), 225 + ph * 25, 8 * m, { color: '#8dff9a', g: 'skull', r: 10, seek: 1.75, seekT: 2.4, life: 3.8, z: 34 }); foeShot(b); yield 0.16; b.anim = 'windup'; yield 0.16; }
    b.anim = null; yield 0.35;
  },
  *head(b, ph) {                                             // 把頭拋到半空：眼裡的光像燈塔一樣繞著照，照到就受傷；身體照樣打你
    const m = b.dmgMul, P = G.P, T = 4.6 + ph; b.mode = 'still'; b.act = 'throw'; b.anim = 'windup'; b.facing = angTo(b, P); yield 0.5; b.anim = 'strike'; b.pulse = G.t; b.noWep = G.t + 0.38 + T + 0.45; const a = angTo(b, P) + rand(-0.6, 0.6), [x, y] = inRoom(P.x + Math.cos(a) * 130, P.y + Math.sin(a) * 130, 150);
    MX.lamp(b, { x, y, T, len: 430, half: 0.17 + ph * 0.02, spin: 0.92 + ph * 0.18, dmg: 9 * m }); yield 0.45;
  },
  *names(b, ph) {                                            // 喚名：三個字喊完就中咒。衝上去砍他幾下，咒就斷了
    const m = b.dmgMul, T = 2.9 - ph * 0.3, need = b.maxHp * 0.011, h0 = b.hp + b.armor; b.mode = 'still'; b.act = 'point'; b.anim = 'windup'; notice('杜拉漢在喊你的名字——打斷他！', '#b8ff7a'); const q = MX.naming(b, T, '凱爾亡'); let s = 0;
    for (let g = 0; g < T; g += G.dt) { b.facing = angTo(b, G.P); if (g > T * (s + 0.6) / 3 && s < 3) { s++; Sfx.at('namecall', b, 0.7 + s * 0.15); ringFx(G.P.x, G.P.y, 90 - s * 18, '#8dff9a', 0.4); }
      if (h0 - b.hp - b.armor > need && g > 0.25) { q.st = q.t || 0.01; q.dur = q.t + 0.4; b.anim = 'tired'; Sfx.at('glass', b, 1.2); hitstop(0.07); shake(8); floatText(b.x, b.y - 90, '打斷！', '#ffe066', true); burst(b.x, b.y, 18, '#b8ff7a', { s1: 320 }); yield 1.35; return; } yield 0; }
    b.anim = 'strike'; b.pulse = G.t; const P = G.P; BFX.pillar({ x: P.x, y: P.y, r: 70, delay: 0 }, '#8dff9a'); Sfx.at('fate', P, 1.2); flashScreen('#4fd46a', 0.3, 0.3); hurtPlayer(17 * m, { x: b.x, y: b.y, by: b }); yield 0.5;
  },
  *coach(b) {                                                // 死亡馬車：五條車道、只有一條沒有車，一波一波換
    const m = b.dmgMul, room = G.room, W = 108; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); let last = 0;
    for (let w = 0; w < 3; w++) { const cy = clamp(G.P.y, 2.5 * W, room.H - 2.5 * W), gap = pick([-1, 1, last > 0 ? -1 : 1]), dir = w % 2 ? Math.PI : 0; last = gap; for (let i = -2; i <= 2; i++) if (i !== gap) BFX.coach(addTele({ type: 'line', x: dir ? room.W + 260 : -260, y: cy + i * W, ang: dir, len: room.W + 520, w: W - 8, delay: 1.05, dmg: 13 * m, owner: b, beam: true, color: '#5aa06a', fx: 'none', quiet: i > -2 || w > 0 })); yield 0.98; }
    yield 0.5;
  },

  /* ---------- 精靈女王 ---------- */
  *waltz(b, ph) {                                            // 圓舞：舞伴手拉手圍著你越轉越緊，只留一個缺口；從缺口鑽出去，中央隨即炸開
    const m = b.dmgMul, [x, y] = inRoom(G.P.x, G.P.y, 130), T = 2.7 - ph * 0.3; b.mode = 'still'; b.act = 'sweep'; b.anim = 'windup'; Sfx.at('horn', b, 0.6); MX.waltz(b, { x, y, r0: 235, r1: 92, dur: T, dmg: 11 * m, n: 10, skip: ph ? [0, 1] : [0, 1, 2], spin: 1.15 + ph * 0.25 });
    yield T - 0.62; b.anim = 'strike'; b.pulse = G.t; addTele({ type: 'circle', x, y, r: 150, delay: 0.62, dmg: 12 * m, owner: b, color: '#ffe08a', boom: true, act: 0 }); yield 0.75;
  },
  *decoys(b, ph) {                                           // 真假女王：化成三個一模一樣的身影輪流放花箭。砍到假的會散成花瓣，牠的那一輪就沒了
    const m = b.dmgMul, room = G.room, a0 = rand(TAU), C = ['#ffb8e6', '#9ff5d0', '#ffe08a'], n = 3, real = randi(0, n - 1); b.mode = 'still'; b.anim = 'vanish'; b.inv = 9; const pos = Array.from({ length: n }, (_, i) => inRoom(G.P.x + Math.cos(a0 + i / n * TAU) * 265, G.P.y + Math.sin(a0 + i / n * TAU) * 265, 70)); for (const p of pos) BFX.morph('fly', b.x, b.y, p[0], p[1], 0.6); yield 0.5;
    blinkTo(b, pos[real][0], pos[real][1]); b.inv = 0; b.anim = 'windup'; b.act = 'cast'; const D = pos.map((p, i) => i === real ? null : MX.double(b, p[0], p[1], 3.6)); yield 0.45;
    for (let v = 0; v < 2 + ph; v++) for (let i = 0; i < n; i++) { const d = D[i], o = d ? d : b; if (d && d.gone) continue; const q = Math.atan2(G.P.y - o.y, G.P.x - o.x); if (d) { d.g.anim = 'strike'; d.g.act = 'cast'; after(0.2, () => { d.g.anim = 'windup'; }); } else { b.facing = q; b.anim = 'strike'; b.pulse = G.t; } for (let k = -2; k <= 2; k++) shoot({ x: o.x, y: o.y, r: 24, def: b.def, kind: b.kind, boss: true, by: b }, q + k * 0.2, 300 - Math.abs(k) * 12, 7 * m, { color: C[i], r: 8, by: b }); foeShot(b); yield 0.24; if (!d) b.anim = 'windup'; yield 0.1; }
    for (const d of D) if (d && !d.gone) d.dur = Math.min(d.dur, d.t + 0.2); b.anim = null; yield 0.25;
  },
  *hedge(b, ph) {                                            // 荊棘夾道：兩排荊棘從她腳邊一路長過你身旁（可以砍掉），再往中間灑花箭
    const m = b.dmgMul, room = G.room, P = G.P; b.mode = 'still'; b.act = 'slam'; b.anim = 'windup'; const a = b.facing = angTo(b, P), cs = Math.cos(a), sn = Math.sin(a), D = dist(b, P), L = []; yield 0.4; b.anim = 'strike'; b.pulse = G.t; Sfx.play('rumble'); shake(5);
    for (let i = 0; i < 9; i++) { for (const s of [-1, 1]) { const x = b.x + cs * (60 + i * 58) - sn * s * 96, y = b.y + sn * (60 + i * 58) + cs * s * 96; if (x < 40 || y < 40 || x > room.W - 40 || y > room.H - 40) continue; addTele({ type: 'circle', x, y, r: 38, delay: 0.5, dmg: 9 * m, owner: b, color: '#7be08a', quiet: i > 0 || s > 0, act: 0, fx: 'none', snd: i % 3 ? '' : 'thorn', onDone() { const h = { k: 'bramble', x, y, r: 30, s: Math.random() }; room.haz = room.haz || []; room.haz.push(h); L.push(h); BFX.spike(x, y + 4, 16, BFX.elOf(b), 0, 0.5, s * 0.3); } }); } yield 0.045; }
    yield 0.35; for (let v = 0; v < 4 + ph * 2; v++) { b.act = 'cast'; b.anim = 'strike'; b.pulse = G.t; const s = v % 2 ? 0.055 : -0.055; for (let k = -1; k <= 1; k++) shoot(b, a + s + k * 0.11, 380, 7 * m, { color: v % 2 ? '#ffb8e6' : '#9ff5d0', r: 8 }); foeShot(b); yield 0.13; b.anim = 'windup'; yield 0.17; }
    after(2.6, () => { for (const h of L) if (!h.cut) { h.cut = true; if (G.room === room) burst(h.x, h.y, 3, '#5a8a3a', { s1: 90, glow: false }); } }); b.anim = null; yield 0.3;
  },

  /* ---------- 克羅姆．庫魯赫 ---------- */
  *devour(b, ph) {                                           // 吞噬：張口猛吸，把你往嘴裡拖；衝刺離開，不然最後一口咬下去
    const m = b.dmgMul; b.mode = 'still'; b.anim = 'windup'; b.facing = b.head = angTo(b, G.P); BFX.name(b, '吞噬之口'); yield 0.45;
    for (let k = 0; k < 1 + ph; k++) { const T = k ? 1.15 : 1.7, a = b.head = b.facing = angTo(b, G.P), mx = b.x + Math.cos(a) * 62, my = b.y + Math.sin(a) * 62; b.anim = 'windup'; addTele({ type: 'circle', x: mx, y: my, r: 128, delay: T, dmg: 16 * m, owner: b, color: '#ff8a2a', boom: true, act: 0, snd: 'chomp' });
      for (let g = 0; g < T; g += G.dt) { const P = G.P, d = Math.hypot(P.x - mx, P.y - my), q = Math.abs(angDiff(a, Math.atan2(P.y - b.y, P.x - b.x))); Sfx.hold('devour', 'vortex_loop', b, 1.2); if (d < 640 && q < 1.0) MX.pull(mx, my, (175 + ph * 25) * Math.min(1, g * 3) * (d < 80 ? 0.4 : 1)); for (let i = 0; i < 3; i++) { const u = a + rand(-0.75, 0.75), r = rand(180, 560), x = b.x + Math.cos(u) * r, y = b.y + Math.sin(u) * r, v = r / 0.42; BFX.bit({ k: i ? 'streak' : 'rock', x, y, z: rand(4, 30), vx: (mx - x) / 0.42, vy: (my - y) / 0.42, vz: 20, g: 0, s: i ? 1 : 2, col: i ? pick(['#ffe08a', '#ffffff']) : '#8a5a36', l: 0.4 }); } yield 0; }
      b.anim = 'strike'; b.pulse = G.t; hitstop(0.05); shake(10); yield 0.35; } b.anim = 'tired'; yield 0.6;
  },
  *slither(b, ph) {                                          // 蛇行突進：不走直線，扭成一個大 S 掃過來，路線先畫在地上
    const m = b.dmgMul, room = G.room; for (let k = 0; k < 1 + ph; k++) { b.mode = 'still'; b.anim = 'windup'; const P = G.P, a = angTo(b, P), L = Math.min(900, dist(b, P) + 360), sd = k % 2 ? -1 : 1, A = 135, x0 = b.x, y0 = b.y, cs = Math.cos(a), sn = Math.sin(a), at = u => { const s = Math.sin(u * Math.PI * 2.5) * A * sd * Math.min(1, u * 4), d = u * L; return inRoom(x0 + cs * d - sn * s, y0 + sn * d + cs * s, 46); }; const T = k ? 0.55 : 0.8; b.head = b.facing = a;
      for (let i = 1; i <= 13; i++) { const [x, y] = at(i / 13); addTele({ type: 'circle', x, y, r: 44, delay: T + i / 13 * 0.95, owner: b, visual: true, color: '#ff9a3c', quiet: i > 1 }); } yield T; b.anim = 'strike'; foeRoar(b); b.contact = 13 * m; let q = 0;
      for (let g = 0; g < 1.05; g += G.dt) { const [x, y] = at(Math.min(1, g / 1.05)), [x2, y2] = at(Math.min(1.02, g / 1.05 + 0.02)); b.x = x; b.y = y; b.head = Math.atan2(y2 - y, x2 - x); Sfx.hold('sl', 'burrow_loop', b, 1); q += G.dt; if (q > 0.05) { q = 0; for (let i = 0; i < 3; i++) BFX.puff(x + rand(-24, 24), y + rand(-14, 14), 4, rand(-90, 90), rand(-90, 90), rand(40, 160), rand(3, 7), '#b8956a', 0.5); } yield 0; }
      b.contact = 0; yield 0.22; } b.anim = 'tired'; yield 0.45;
  },
  *scales(b, ph) {                                           // 抖鱗：一節一節地抖，金鱗從身體兩側飛出去——站在牠的頭或尾巴那頭最安全
    const m = b.dmgMul; b.mode = 'serpent'; b.sspeed = b.speed * 0.55; Sfx.at('rattle', b, 1.2); BFX.name(b, '黃金蛇鱗'); yield 0.5;
    for (let k = 0; k < 2 + ph; k++) { const S = b.segs; for (let i = 0; i < S.length; i++) { const s = S[i], p = i ? S[i - 1] : b, a = Math.atan2(p.y - s.y, p.x - s.x) + Math.PI / 2; for (const d of [0, Math.PI]) shoot({ x: s.x, y: s.y, r: s.r, by: b, def: b.def, kind: b.kind }, a + d + (k % 2 ? 0.16 : -0.16), 255 + k * 25, 7 * m, { color: '#ffc83a', g: 'scale', r: 8, hold: 0.16, by: b }); if (i % 2 === 0) Sfx.at('feather', s, 0.9); BFX.extra(s.x, s.y, 20, 2, BFX.elOf(b)); yield 0.05; } yield 0.4; } yield 0.2;
  },
  *idols(b, ph) {                                            // 十二石偶：場邊升起十二座金頭石偶，兩兩連成一道光；看哪幾座的眼睛亮了
    const m = b.dmgMul, n = 12, R0 = Math.min(G.room.W, G.room.H) * 0.4, W = 4 + ph; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); const L = MX.idols(b, n, R0, 1 + W * 0.66 + 1.1); yield 0.85;
    for (let w = 0; w < W; w++) { const k = [5, 4, 6, 5, 4][w % 5], o = randi(0, 2); for (let j = 0; j < 4; j++) { const p = L[(o + j * 3) % n], q = L[(o + j * 3 + k) % n]; p.lit = q.lit = G.t; BFX.arcLine(addTele({ type: 'line', x: p.x, y: p.y, ang: Math.atan2(q.y - p.y, q.x - p.x), len: Math.hypot(q.x - p.x, q.y - p.y), w: 52, delay: 0.92, dmg: 12 * m, owner: b, beam: true, color: '#ffc83a', quiet: j > 0, act: 0, fx: 'none', onDone: j ? undefined : () => Sfx.at('zap', G.P) }), '#ffd76a'); } yield 0.66; } yield 0.7;
  },

  /* ---------- 火龍 ---------- */
  *gale(b, ph) {                                             // 逆風：先在你背後吐一道火牆，再張翅猛搧，把你往火裡吹；頂著風走，閃開風裡的火羽
    const m = b.dmgMul, room = G.room, P = G.P, a = b.facing = b.head = angTo(b, P), cs = Math.cos(a), sn = Math.sin(a), bx = P.x + cs * 235, by = P.y + sn * 235; b.mode = 'still'; b.act = 'cast'; b.anim = 'windup'; yield 0.4; b.anim = 'strike'; b.pulse = G.t; foeShot(b);
    for (let i = -4; i <= 4; i++) { const x = bx - sn * i * 76 + cs * Math.abs(i) * -14, y = by + cs * i * 76 + sn * Math.abs(i) * -14; if (x < 30 || y < 30 || x > room.W - 30 || y > room.H - 30) continue; lob(b, x, y, 0.6, '#ff8a3c', { z0: 150 }); addTele({ type: 'circle', x, y, r: 54, delay: 0.62, dmg: 9 * m, owner: b, color: '#ff7a2a', boom: true, quiet: i > -4, act: 0, snd: i % 3 ? '' : 'flame', onDone: () => G.zones.push({ from: 'e', kind: 'lava', x, y, r: 50, dur: 3.6, t: 0, tick: 0.5, acc: 0 }) }); } yield 0.35;
    const T = 2.5; let f = 0, q = 0.45, w = 0; for (let g = 0; g < T; g += G.dt) { const d = angTo(b, P); b.facing = b.head = d; f -= G.dt; if (f <= 0) { f = 0.42; b.act = 'flap'; b.anim = 'windup'; after(0.2, () => { if (!b.dead && b.act === 'flap') b.anim = 'strike'; }); b.pulse = G.t; BFX.flap(b, 1.5); Sfx.at('gust', b, 1.1); } MX.drift(Math.cos(d) * (165 + ph * 25) * Math.min(1, g * 3), Math.sin(d) * (165 + ph * 25) * Math.min(1, g * 3)); Sfx.hold('gale', 'wind_loop', P, 1.2, 1.1);
      for (let i = 0; i < 3; i++) { const u = d + rand(-0.8, 0.8), r = rand(60, 420); BFX.bit({ k: 'streak', x: b.x + Math.cos(u) * r, y: b.y + Math.sin(u) * r, z: rand(6, 70), vx: Math.cos(d) * 720, vy: Math.sin(d) * 720, vz: 0, g: 0, dr: 1, s: 1, col: pick(['#ffffff', '#ffe0b0', '#ff9a4a']), l: rand(0.2, 0.4) }); }
      q -= G.dt; if (q <= 0) { q = 0.46 - ph * 0.08; const gp = randi(-1, 1); for (let k = -3; k <= 3; k++) if (k !== gp && k !== gp + 1) shoot(b, d + k * 0.2, 330, 7 * m, { color: '#ff8a3c', g: 'feather', r: 8, z: 40 }); w++; } yield 0; } b.act = null; b.anim = 'tired'; yield 0.55;
  },

  /* ---------- 貝武夫 ---------- */
  *shieldwalk(b) {                                           // 盾牆進逼：舉著盾一步步壓過來，正面砍不動；繞到側面或背後。走近了就一盾撞出去
    const m = b.dmgMul; b.act = 'guard'; b.anim = 'windup'; b.mode = 'still'; b.facing = angTo(b, G.P); Sfx.at('unsheathe', b); BFX.name(b, '盾牆進逼'); yield 0.3; const sp = b.speed; b.speed = sp * 0.85; let q = 0, k = 0;
    for (let g = 0; g < 2.1; g += G.dt) { const d = dist(b, G.P); if (d < 120 && g > 0.5) break; const to = angTo(b, G.P), f = b.facing + clamp(angDiff(b.facing, to), -1.9 * G.dt, 1.9 * G.dt); b.guardT = G.t + 0.1; b.mode = 'dir'; b.wallStop = false; b.dx = Math.cos(f); b.dy = Math.sin(f); b.dspeed = b.speed; b.facing = f; q += G.dt; if (q > 0.26) { q = 0; k ^= 1; b.anim = k ? 'strike' : 'windup'; b._sa0 = b.anim; Sfx.at('stomp', b, 0.5); BFX.dustWave(b.x, b.y, 40, BFX.elOf(b), 0.3); } yield 0; }   // 轉得慢，繞得過去
    b.speed = sp; b.mode = 'still'; b.guardT = 0; b.act = 'guard'; b.anim = 'windup'; const a = b.facing; addTele({ type: 'line', x: b.x, y: b.y, ang: a, len: 330, w: 92, delay: 0.34, owner: b, visual: true, act: 'dash', color: '#bcd6ff' }); yield 0.34;
    b.anim = 'strike'; b.mode = 'dir'; b.dx = Math.cos(a); b.dy = Math.sin(a); b.dspeed = 1250; b.contact = 14 * m; b.wallStop = true; yield 330 / 1250; b.contact = 0; b.mode = 'still'; b.anim = 'tired'; yield 0.6;
  },
  *stance(b, ph) {                                           // 架劍迎擊：擺好架式等你出手。這時砍他，立刻吃一記反擊；忍住不砍，他會露出破綻
    const m = b.dmgMul; b.mode = 'still'; b.act = 'stance'; b.anim = 'windup'; b.facing = angTo(b, G.P); b.parried = false; notice('他在等你先出手', '#bcd6ff'); Sfx.at('unsheathe', b, 1.2); yield 0.3; let g = 0;
    for (; g < 1.35 && !b.parried; g += G.dt) { b.parryT = G.t + 0.08; b.facing = angTo(b, G.P); if (Math.random() < 0.2) BFX.bit({ k: 'mote', e: b, a: rand(TAU), R: rand(20, 40), l: 0.3, col: '#ffffff', s: 1 }); yield 0; } b.parryT = 0;
    if (b.parried) { b.act = 'back'; b.anim = 'windup'; b.facing = angTo(b, G.P); addTele({ type: 'cone', x: b.x, y: b.y, ang: b.facing, half: 1.0, r: 235, delay: 0.3, dmg: 15 * m, owner: b, color: '#ffffff', act: 'back' }); yield 0.3; b.anim = 'strike'; b.pulse = G.t; b.kx += Math.cos(b.facing) * 460; b.ky += Math.sin(b.facing) * 460; yield 0.26; b.act = 'slam'; b.anim = 'windup'; b.facing = angTo(b, G.P); addTele({ type: 'line', x: b.x, y: b.y, ang: b.facing, len: 340, w: 84, delay: 0.42, dmg: 16 * m, owner: b, color: '#bcd6ff', act: 'slam' }); yield 0.42; b.anim = 'strike'; b.pulse = G.t; yield 0.3; }
    b.anim = 'tired'; yield b.parried ? 0.4 : 1.15;
  },
  *warcry(b, ph) {                                           // 戰吼：把你震退，然後紅著眼追上來連砍四刀，一刀比一刀快
    const m = b.dmgMul; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); shake(9); BFX.dustWave(b.x, b.y, 260, BFX.elOf(b), 0.5); yield 0.18; if (dist(b, G.P) < 420) MX.shove(b.x, b.y, 780); yield 0.42; b.speed *= 1.5; b.anim = null; b.mode = 'chase'; for (let g = 1.3; g > 0 && dist(b, G.P) > 175; g -= G.dt) yield 0; b.speed /= 1.5;
    for (let i = 0; i < 4; i++) { const T = [0.42, 0.34, 0.28, 0.36][i], act = i === 3 ? 'slam' : i % 2 ? 'back' : 'sweep', a = angTo(b, G.P); b.mode = 'still'; b.facing = a; b.act = act; b.anim = 'windup'; addTele({ type: 'line', x: b.x, y: b.y, ang: a, len: i === 3 ? 260 : 200, w: i === 3 ? 110 : 90, delay: T, dmg: 11 * m, owner: b, color: '#ffd76a', act, quiet: i > 0 }); yield T; b.anim = 'strike'; b.pulse = G.t; b.kx += Math.cos(a) * 330; b.ky += Math.sin(a) * 330; yield 0.12; } b.anim = 'tired'; yield 0.65;
  },

  /* ---------- 巴羅爾 ---------- */
  *smash(b, ph) {                                            // 半場重錘：一錘砸爛身前整個半場——唯一安全的地方是他背後；緊接著反手掃背後，再鑽回前面
    const m = b.dmgMul; BFX.name(b, '半場重錘'); b.mode = 'still'; let a = b.facing = angTo(b, G.P); for (let i = 0; i < 2 + ph; i++) { const T = i ? 0.9 : 1.15, act = i % 2 ? 'back' : 'slam'; b.act = act; b.anim = 'windup'; b.facing = a; addTele({ type: 'cone', x: b.x, y: b.y, ang: a, half: Math.PI / 2 - 0.05, r: 430, delay: T, dmg: 14 * m, owner: b, color: '#ff7a3a', act, heavy: 1 }); yield T; b.anim = 'strike'; b.pulse = G.t; BFX.slam(b); BFX.dustWave(b.x + Math.cos(a) * 120, b.y + Math.sin(a) * 120, 330, BFX.elOf(b)); BFX.debris(b.x + Math.cos(a) * 110, b.y + Math.sin(a) * 110, 18, BFX.elOf(b), 1.1, a, 1.4); yield 0.2; a += Math.PI; }
    b.anim = 'tired'; yield 0.6;
  },
  *burnspot(b, ph) {                                         // 灼地之瞳：目光釘在地上燒，慢慢追著你走，走過的地方留下火
    const m = b.dmgMul; BFX.name(b, '灼地之瞳'); b.mode = 'still'; b.act = 'cast'; b.anim = 'windup'; Sfx.at('gaze_start', b, 1.2); const a = b.facing = angTo(b, G.P), T = 3.6; MX.burnspot(b, { x: b.x + Math.cos(a) * 120, y: b.y + Math.sin(a) * 120, T, speed: 218, dmg: 11 * m }); yield 0.6; b.anim = 'strike'; b._sa0 = 'strike'; yield T - 0.6; b.anim = 'tired'; yield 0.6;
  },
  *checker(b, ph) {                                          // 塔頂崩塌：地磚像棋盤一樣，先掉黑格、再掉白格；站對顏色、再換一格
    const m = b.dmgMul, S = 128, P = G.P, n = 3, cx = clamp(P.x, S * 2.5, G.room.W - S * 2.5), cy = clamp(P.y, S * 2.5, G.room.H - S * 2.5); b.mode = 'still'; b.act = 'slam'; b.anim = 'windup'; Sfx.play('charge'); yield 0.45; b.anim = 'strike'; b.pulse = G.t; quakeAt(b, 120); Sfx.at('glasswalk', b, 1.2);
    for (let w = 0; w < 2 + ph; w++) { for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (((i + j) & 1) === (w & 1)) { const x = cx + i * S, y = cy + j * S; if (x < 30 || y < 30 || x > G.room.W - 30 || y > G.room.H - 30) continue; addTele({ type: 'line', x: x - S / 2 + 3, y, ang: 0, len: S - 6, w: S - 6, delay: 1.0, dmg: 11 * m, owner: b, color: '#9fd8ff', quiet: i > -n || j > -n + 1, act: 0, fx: 'none' }); MX.tileFall(x, y, S - 4, 1.0); } after(0.98, () => { if (!b.dead) { Sfx.play('glass'); Sfx.at('rockbreak', G.P); shake(7); } }); yield w < 1 + ph ? 0.86 : 1.0; } b.anim = 'tired'; yield 0.35;
  },
  *wall(b, ph) {                                             // 托里海潮：整面浪牆從一側推過整座塔，只有一個缺口；看準缺口站過去，或衝刺穿過去
    const m = b.dmgMul, room = G.room; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); const a0 = pick([0, 1, 2, 3]) * Math.PI / 2; for (let i = 0; i < 2 + ph; i++) { const a = a0 + i * Math.PI / 2, H = room.W / 2, cx = room.W / 2 - Math.cos(a) * (H + 40), cy = room.H / 2 - Math.sin(a) * (H + 40), s = -(G.P.x - cx) * Math.sin(a) + (G.P.y - cy) * Math.cos(a), g = clamp(s + pick([-1, 1]) * rand(130, 230), -H + 120, H - 120); MX.wall(b, { id: i, x: cx, y: cy, ang: a, half: H, speed: 400, len: room.W + 60, gaps: [[g, 92]], dmg: 11 * m }); yield 1.55; } yield 0.9;
  },
  *mirror(b, ph) {                                           // 鏡中邪光：四周立起鏡子，目光在鏡面之間折來折去，織成一個星芒——星芒正中央反而安全
    const m = b.dmgMul, P = G.P, a0 = rand(TAU), n = 5, R0 = 250, [cx, cy] = inRoom(P.x, P.y, 200), M = Array.from({ length: n }, (_, i) => inRoom(cx + Math.cos(a0 + i * TAU / n) * R0, cy + Math.sin(a0 + i * TAU / n) * R0, 30)), W = 1 + ph; b.mode = 'still'; b.act = 'cast'; b.anim = 'windup'; Sfx.at('glasswalk', b, 1.2); M.forEach((q, i) => MX.mirror(q[0], q[1], 1.9 + W * 0.9, a0 + i * TAU / n)); b.facing = angTo(b, { x: M[0][0], y: M[0][1] }); yield 0.35;
    for (let w = 0; w < W; w++) { const pts = [[b.x, b.y]]; for (let i = 0; i <= n; i++) pts.push(M[(i * (w ? 1 : 2)) % n]); for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0); if (L < 5) continue; addTele({ type: 'line', x: x0, y: y0, ang: Math.atan2(y1 - y0, x1 - x0), len: L, w: 40, delay: 0.95 + i * 0.07, dmg: 12 * m, owner: b, beam: true, color: '#ff8a3a', quiet: i > 0, act: 0, fx: 'none', onDone: () => { BFX.extra(x1, y1, 24, 5, BFX.elOf(b)); if (i % 2) Sfx.at('glass', { x: x1, y: y1 }, 0.8); } }); } yield 0.95; b.anim = 'strike'; b.pulse = G.t; yield 0.45; b.anim = 'windup'; } b.anim = null; yield 0.35;   // 第二輪改走外圈的五邊形：這次要離開中央以外的邊
  },

  /* ---------- 凱思琳 ---------- */
  *recall(b, ph) {                                           // 萬槍歸手：標槍一支支插在你四周，停一拍，再全部飛回她手上——別站在槍與她之間
    const m = b.dmgMul, room = G.room, n = 6 + ph * 3, L = []; b.mode = 'still'; b.act = 'throw'; b.anim = 'windup'; const a0 = angTo(G.P, b); yield 0.35; for (let i = 0; i < n; i++) { const P = G.P, a = a0 + Math.PI + (i / (n - 1) - 0.5) * 3.6, r = 150 + (i % 3) * 60, [x, y] = inRoom(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, 46); b.facing = angTo(b, { x, y }); b.anim = i % 2 ? 'windup' : 'strike'; b.pulse = G.t; const t = addTele({ type: 'circle', x, y, r: 52, delay: 0.55, dmg: 9 * m, owner: b, color: '#8ef0a0', boom: true, quiet: i > 0, act: 0, snd: 'spearstick' }); BFX.drop(t, 'spear', { col: '#8ef0a0' }); L.push([x, y]); yield 0.09; }
    b.anim = null; yield 0.5; b.act = 'cast'; b.anim = 'windup'; b.facing = angTo(b, G.P); Sfx.at('chant', b); const T = 0.85, x0 = b.x, y0 = b.y; for (const [x, y] of L) { MX.flyBack(b, x, y, T - 0.05, 0.22); addTele({ type: 'line', x, y, ang: Math.atan2(y0 - y, x0 - x), len: Math.hypot(x0 - x, y0 - y), w: 34, delay: T + 0.06, dmg: 12 * m, owner: b, color: '#8ef0a0', quiet: L[0][0] !== x, act: 0, fx: 'none' }); } yield T; b.anim = 'strike'; b.pulse = G.t; Sfx.at('seaspear', b, 1.2); yield 0.22; Sfx.at('catch', b, 1.2); shake(6); yield 0.4;
  }
};
{ const X = BOSS_EXTRA, put = (k, id, o) => { const L = X[k], i = L.findIndex(q => q.id === id); if (i < 0) L.push(o); else L[i] = o; };
  put('dullahan', 'head', { id: 'head', ok: b => !(b.noWep > G.t), fn: BMV.head }); put('dullahan', 'names', { id: 'names', fn: BMV.names }); put('dullahan', 'coach', { id: 'coach', ph: 1, fn: BMV.coach });
  put('queen', 'court', { id: 'court', fn: BMV.waltz }); put('queen', 'glamour', { id: 'glamour', fn: BMV.decoys });
  put('crom', 'gold', { id: 'gold', fn: BMV.idols }); put('dragon', 'gust', { id: 'gust', fn: BMV.gale });
  put('beowulf', 'warcry', { id: 'warcry', fn: BMV.warcry }); put('beowulf', 'stance', { id: 'stance', ok: b => !b.phase, fn: BMV.stance });
  put('balor', 'quake', { id: 'quake', fn: BMV.checker }); put('balor', 'tide', { id: 'tide', ph: 1, fn: BMV.wall }); put('balor', 'mirror', { id: 'mirror', fn: BMV.mirror });
  put('cethlenn', 'venom', { id: 'venom', fn: BMV.recall });
  Object.assign(MOVE_NAME, { head: '懸首凝望', names: '喚名之咒', coach: '死亡馬車', court: '仙丘圓舞', glamour: '真假女王', gold: '十二石偶', gust: '熾翼逆風', warcry: '戰吼追擊', stance: '架劍迎擊', quake: '塔頂崩塌', tide: '托里海潮', mirror: '鏡中邪光', venom: '萬槍歸手' });
  Object.assign(MOVE_SND, { names: null, court: 'fairy', glamour: 'laugh', gold: 'rumble', gust: 'inhale', stance: null, quake: 'giant', mirror: 'glasswalk', venom: 'chant', warcry: null }); }
