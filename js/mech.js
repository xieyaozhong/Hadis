'use strict';
/* ===== HADIS 彼世歸途 — 特殊機制 =====
   預警圈以外的打法都在這裡：會移動、會彈、會留在場上的危險物，還有推人、拉人、可以打破的東西。
   每一種只給一兩名敵人用，讓每位首領、菁英與 NPC 的應對方式都不一樣。
   共同規則：
   - hz({ owner, x, y, dur, arm, dmg, sd(x, y), upd, draw })：sd 回傳「離危險邊緣還有多遠」，小於零就是碰到；arm 秒內只顯示、不傷人
   - 主人倒下後，牠留下的東西在四分之一秒內消失
   - cut(a)：玩家的武器揮到時呼叫（荊棘、泡泡、分身） */
const MX = (function () {
  const R = Math.round, OUT = '#15101c', K = PX.K;
  const P2 = (x, y, z) => [PX.ox + R(x * K), PX.oy + R((y - (z || 0)) * K)];
  const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), w, h); };
  const add = c => { c.globalCompositeOperation = 'lighter'; }, nor = c => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
  const shade2 = (c, x, y, rx, a) => { rx = Math.max(0.6, rx); c.fillStyle = `rgba(0,0,0,${a || 0.32})`; c.beginPath(); c.ellipse(x, y, rx, Math.max(1.5, rx * 0.42), 0, 0, TAU); c.fill(); };
  const easeO = k => 1 - (1 - k) * (1 - k), smooth = k => k * k * (3 - 2 * k);
  const room = () => G.room;

  function hz(o) {
    const own = o.owner, u0 = o.upd, out = o.out === undefined ? 0.15 : o.out; o.hz = true;
    o.upd = (a, dt) => {
      if (own && own.dead && !a.dying) { a.dying = true; a.dur = Math.min(a.dur, a.t + 0.25); }
      if (u0) u0(a, dt);
      a.live = !a.dying && a.t >= (o.arm || 0) && a.t < a.dur - out; if (!a.live || !o.sd) return;
      const P = G.P; if (!P.dead && P.inv <= 0 && a.sd(P.x, P.y) < P.r * 0.5 && hurtPlayer(o.dmg, { x: a.x, y: a.y, by: own })) { if (o.onHit) o.onHit(a); }
    };
    return BFX.act(o);
  }
  /* 持續推或拉（每一格呼叫）：vx、vy 是每秒的位移；衝刺中不受影響 */
  const drift = (vx, vy) => { const P = G.P; if (P.dashT > 0 || P.dead) return; P.px += vx * 11 * G.dt; P.py += vy * 11 * G.dt; };
  const pull = (x, y, v) => { const P = G.P, d = Math.hypot(x - P.x, y - P.y) || 1; if (d > 20) drift((x - P.x) / d * v, (y - P.y) / d * v); };
  const shove = (x, y, v) => { const P = G.P, d = Math.hypot(P.x - x, P.y - y) || 1; P.px += (P.x - x) / d * v; P.py += (P.y - y) / d * v; };
  /* 揮武器時：打破看得到的泡泡、分身、圖騰（game.js 的 doAttack 會叫） */
  function strike(ang, range) { const P = G.P; let n = 0; for (const a of G.acts) if (a.cut && !(a.delay > 0) && a.t > (a.arm || 0) * 0.4) { const d = Math.hypot(a.x - P.x, a.y - P.y) - (a.cr || 20); if (d < 16 || d < range && Math.abs(angDiff(ang, Math.atan2(a.y - P.y, a.x - P.x))) < 1.05) { a.cut(a); n++; } } if (n) { Sfx.play('hit'); hitstop(0.03); shake(3); } }

  /* ---------- 一道往前推進的劍氣（無頭騎士） ---------- */
  function crescent(b, o) {
    const cs = Math.cos(o.ang), sn = Math.sin(o.ang), H = o.half || 84, sp = o.speed || 470, dur = o.len / sp, A = o.col || ['#eaffd8', '#8dff9a', '#3fae5a', '#1c5a38'];
    return hz({ owner: b, x: o.x + cs * 40, y: o.y + sn * 40, dur, dmg: o.dmg, arm: 0.05, sd(x, y) { const f = (x - this.x) * cs + (y - this.y) * sn, s = -(x - this.x) * sn + (y - this.y) * cs, c = f + s * s * 0.0032; return Math.max(Math.abs(c) - 20, Math.abs(s) - H); },
      upd(a, dt) { a.x += cs * sp * dt; a.y += sn * sp * dt; if (Math.random() < 0.8) { const s = rand(-H, H); BFX.bit({ k: 'ember', x: a.x - sn * s - cs * 20, y: a.y + cs * s - sn * 20, z: rand(4, 40), vx: -cs * 60, vy: -sn * 60, vz: rand(20, 90), g: -30, dr: 1, s: 2, col: pick(A.slice(0, 3)), l: rand(0.25, 0.5), p: 1 }); } a.sc = (a.sc || 0) + dt; if (a.sc > 0.11) { a.sc = 0; BFX.scar(a.x, a.y, BFX.elOf(b), { r: 44, dur: 1.1, hot: 0.4 }); } },
      draw(c, k, a) { const n = R(H * K), al = Math.min(1, a.t * 12, (a.dur - a.t) * 6); for (let j = -n; j <= n; j++) { const s = j / K, u = Math.abs(j) / n, bk = s * s * 0.0032, [X, Y] = P2(a.x - sn * s - cs * bk, a.y + cs * s - sn * bk), h = R((1 - u * u) * 19 + 2 + Math.sin(G.t * 40 + j) * 1.6); c.globalAlpha = al; px(c, X - 1, Y - h - 1, 3, h + 2, A[3]); px(c, X - 1, Y - h, 2, h, A[2]); px(c, X, Y - h * 0.8, 2, R(h * 0.7), A[1]); if (u < 0.8) px(c, X + 1, Y - h * 0.62, 1, R(h * 0.45), A[0]); } add(c); c.globalAlpha = 0.2 * al; const [X, Y] = P2(a.x, a.y, 20); c.fillStyle = A[1]; c.beginPath(); c.arc(X, Y, n * 0.8, 0, TAU); c.fill(); nor(c); } });
  }

  /* ---------- 懸在半空、自己轉著照的頭顱 ---------- */
  function lamp(b, o) {
    const x0 = b.x, y0 = b.y, L = o.len || 430, W = o.half || 0.17, T = o.T || 5, up = 0.38, back = 0.45; let ang = angTo(o, G.P) + Math.PI; const sd = Math.random() < 0.5 ? 1 : -1;
    return hz({ owner: b, x: x0, y: y0, dur: up + T + back, dmg: o.dmg, arm: up + 0.75, out: back, sd(x, y) { const d = Math.hypot(x - this.x, y - this.y), q = Math.abs(angDiff(ang, Math.atan2(y - this.y, x - this.x))); if (d > L) return d - L; return q < W ? -10 : Math.max(0.1, (q - W) * d); },
      upd(a, dt) { const t = a.t; if (t < up) { const k = easeO(t / up); a.x = lerp(x0, o.x, k); a.y = lerp(y0, o.y, k); } else if (t < up + T) { a.x = o.x; a.y = o.y; ang += sd * dt * (o.spin || 1) * Math.min(1, Math.max(0, (t - up - 0.45) / 0.6)); Sfx.hold('lamp', 'gaze_loop', a, 0.55, 1.4); if (Math.random() < 0.5) { const q = rand(-W, W), d = rand(60, L); BFX.bit({ k: 'ember', x: a.x + Math.cos(ang + q) * d, y: a.y + Math.sin(ang + q) * d, z: 4, vz: rand(30, 110), g: -20, dr: 1, s: 1, col: pick(['#8dff9a', '#e8ffd8']), l: 0.5, p: 1 }); } } else { const k = smooth(clamp((t - up - T) / back, 0, 1)); a.x = lerp(o.x, b.x, k); a.y = lerp(o.y, b.y, k); } },
      draw(c, k, a) { const [X, Y] = P2(a.x, a.y, 74 + Math.sin(G.t * 3) * 6), g = P2(a.x, a.y), on = a.t > up && a.t < up + T; if (on) { const al = Math.min(1, (a.t - up) / 0.7), warm = a.t < up + 0.75, n = R(L * K); add(c); for (const [m, q] of [[1, 0.2], [0.62, 0.22], [0.25, 0.3]]) { c.globalAlpha = q * al * (warm ? 0.45 + Math.sin(G.t * 40) * 0.15 : 1); c.fillStyle = m < 0.5 ? '#e8ffd8' : '#5ade78'; c.beginPath(); c.moveTo(X, Y + 2); for (let i = -4; i <= 4; i++) { const an = ang + W * m * i / 4; c.lineTo(g[0] + Math.cos(an) * n, g[1] + Math.sin(an) * n); } c.closePath(); c.fill(); } nor(c); }
        shade2(c, g[0], g[1], 7); const s = PB.headSpr(), fl = Math.cos(ang) < 0; c.save(); c.translate(X, Y); if (!on) c.rotate(G.t * 20); if (fl) c.scale(-1, 1); c.drawImage(s, -(s.width >> 1), -(s.height >> 1)); c.restore(); add(c); c.globalAlpha = 0.4; c.fillStyle = '#5ade78'; c.beginPath(); c.arc(X, Y, 11 + Math.sin(G.t * 14) * 1.5, 0, TAU); c.fill(); nor(c); } });
  }
  /* 喊名字：字在你頭上一個一個亮起來，一條線牽著他；打斷就碎掉 */
  function naming(b, T, str) {
    return BFX.act({ x: b.x, y: b.y + 900, dur: T + 0.35, st: 0, draw(c, k, a) { const P = G.P, [X, Y] = P2(P.x, P.y, 128), [bx, by] = P2(b.x, b.y, 110), n = str.length; if (!a.st && !b.dead) { const [x1, y1] = P2(P.x, P.y, 34); add(c); for (let i = 0; i < 26; i++) { const u = i / 26, w = Math.sin(u * 14 - G.t * 12) * 4 * Math.sin(u * Math.PI); c.globalAlpha = 0.2 + 0.5 * Math.min(1, a.t / T); px(c, bx + (x1 - bx) * u + w, by + (y1 - by) * u + w, 2, 2, i % 3 ? '#5ade78' : '#e8ffd8'); } nor(c); }
      for (let i = 0; i < n; i++) { const on = a.t > T * (i + 0.6) / n, br = a.st ? (a.t - a.st) * 3 : 0; c.save(); c.translate(X + (i - (n - 1) / 2) * 23 + br * (i - (n - 1) / 2) * 26, Y + br * br * 14 + Math.sin(G.t * 6 + i) * 1.5); if (br) c.rotate((i - 1) * br); c.globalAlpha = a.st ? Math.max(0, 1 - br) : on ? 1 : 0.32; const w = BFX.word(str[i], on ? '#c8ff9a' : '#5a7a62', 20); c.drawImage(w, -(w.width >> 1), -(w.height >> 1)); c.restore(); } c.globalAlpha = 1; } });
  }

  /* ---------- 圍著你轉、越收越緊的舞伴（精靈女王） ---------- */
  function waltz(b, o) {
    const n = o.n || 9, skip = o.skip || [0, 1], sd = Math.random() < 0.5 ? 1 : -1; let a0 = rand(TAU); const rad = a => lerp(o.r0, o.r1, smooth(clamp((a.t - 0.5) / (a.dur - 0.7), 0, 1))), at = (a, i) => { const q = a0 + i / n * TAU, r = rad(a); return [a.x + Math.cos(q) * r, a.y + Math.sin(q) * r]; };
    return hz({ owner: b, x: o.x, y: o.y, dur: o.dur, dmg: o.dmg, arm: 0.5, sd(x, y) { let m = 999; for (let i = 0; i < n; i++) if (!skip.includes(i)) { const q = at(this, i), d = Math.hypot(q[0] - x, q[1] - y) - 24; if (d < m) m = d; } return m; },
      upd(a, dt) { a0 += sd * dt * (o.spin || 1.25) * Math.min(1, a.t / 0.6); if (Math.random() < 0.5) { const q = at(a, randi(0, n - 1)); BFX.bit({ k: 'petal', x: q[0], y: q[1], z: rand(10, 60), vz: 20, g: 50, dr: 2, s: 2, col: pick(['#ffb8e6', '#ffffff', '#9ff5d0']), l: rand(0.6, 1), p: rand(9) }); } },
      draw(c, k, a) { const al = Math.min(1, a.t * 3, (a.dur - a.t) * 6); for (const i of [...Array(n).keys()].filter(i => !skip.includes(i)).sort((p, q) => at(a, p)[1] - at(a, q)[1])) { const q = at(a, i), kd = i % 2 ? 'elf' : 'selkie', f = [2, 4, 5, 3, 6, 7][Math.floor(G.t * 11 + i) % 6], s = PX.sprite(kd, f), [X, Y] = P2(q[0], q[1], Math.abs(Math.sin(G.t * 9 + i)) * 9), g = P2(q[0], q[1]); if (!s) continue; c.globalAlpha = al; shade2(c, g[0], g[1], 6); c.save(); c.translate(X, Y); const vx = -Math.sin(a0 + i / n * TAU) * sd; c.scale(vx < 0 ? -1.15 : 1.15, 1.15); c.globalAlpha = al * (a.t < 0.5 ? 0.5 : 0.95); c.drawImage(BFX.tint(s, kd + f, i % 2 ? '#ffb8e6' : '#9ff5d0'), -(s.width >> 1), -s.height); c.restore(); add(c); c.globalAlpha = 0.16 * al; c.fillStyle = '#ffb8e6'; c.beginPath(); c.arc(X, Y - 12, 14, 0, TAU); c.fill(); nor(c); } } });
  }
  /* 分身：跟本尊一模一樣，揮到就散成花瓣 */
  function double(b, x, y, dur, o) {
    o = o || {}; const g = Object.assign(Object.create(b), { x, y, anim: 'windup', act: 'cast', _pq: null, trail: null, flash: 0, alpha: 1, noWep: 0, moving: false, stun: 0 });
    return BFX.act({ x, y, dur, g, cr: 34, gone: false, cut: o.solid ? null : a => { if (a.gone) return; a.gone = true; a.dur = a.t + 0.02; BFX.morph(o.morph || 'fly', x, y, x + rand(-90, 90), y - 90, 0.5); BFX.extra(x, y, 60, 16, BFX.elOf(b)); Sfx.at(o.snd || 'poof', a, 1.2); },
      upd(a) { g.facing = angTo(g, G.P); if (b.dead) a.dur = Math.min(a.dur, a.t + 0.1); }, draw(c, k, a) { const [X, Y] = P2(x, y), al = Math.min(1, a.t * 5, (a.dur - a.t) * 6); g.t = b.t + 1.7; shade2(c, X, Y, 9); PB.drawAny(c, g, G.t, X, Y, Math.cos(g.facing) < 0, al * (o.al || 0.92)); if (o.eye) o.eye(c, X, Y, a); } });
  }

  /* ---------- 血偶像：從地裡升起的十二座石偶（克羅姆） ---------- */
  function idols(b, n, rad, dur) {
    const r = room(), cx = r.W / 2, cy = r.H / 2, L = []; for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2, x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad, q = { x, y, lit: -9 }; L.push(q);
      BFX.act({ x, y, delay: i * 0.03, dur: dur - i * 0.03, upd(z) { if (b.dead) z.dur = Math.min(z.dur, z.t + 0.2); if (!z.b && z.t > 0) { z.b = 1; BFX.debris(x, y, 5, BFX.elOf(b), 0.7); Sfx.at('rumble', z, 0.5); } }, draw(c, k, z) { const [X, Y] = P2(x, y), up = Math.min(1, z.t * 4, (z.dur - z.t) * 4), h = R(34 * easeO(clamp(up, 0, 1))), on = G.t - q.lit < 0.9; shade2(c, X, Y, 8); if (h < 3) return; SHOT.grow(c, SHOT.idol(on), X, Y + 2, h / 34); if (on) SHOT.glow(c, X, Y - h, '#ffd76a', 18 + Math.sin(G.t * 30) * 2); } }); }
    return L;
  }

  /* ---------- 整面推過來、留一個缺口的牆（巴羅爾的海潮） ---------- */
  function wall(b, o) {
    const cs = Math.cos(o.ang), sn = Math.sin(o.ang), H = o.half, sp = o.speed, gaps = o.gaps, dur = o.len / sp, step = 5, n = R(H * 2 * K / step), ph = Array.from({ length: n }, () => rand(9)); const open = s => gaps.some(g => Math.abs(s - g[0]) < g[1]);
    return hz({ owner: b, x: o.x, y: o.y, dur, dmg: o.dmg, arm: 0.1, out: 0.05, sd(x, y) { const f = (x - this.x) * cs + (y - this.y) * sn, s = -(x - this.x) * sn + (y - this.y) * cs; let q = Math.max(Math.abs(f) - (o.th || 24), Math.abs(s) - H); for (const g of gaps) q = Math.max(q, g[1] - Math.abs(s - g[0])); return q; }, onHit: () => { G.P.px += cs * 420; G.P.py += sn * 420; },
      upd(a, dt) { a.x += cs * sp * dt; a.y += sn * sp * dt; const s = clamp(-(G.P.x - a.x) * sn + (G.P.y - a.y) * cs, -H, H); Sfx.hold('mxw' + (o.id || 0), 'tide_loop', { x: a.x - sn * s, y: a.y + cs * s }, 1.2); for (let i = 0; i < 2; i++) { const q = rand(-H, H); if (!open(q)) BFX.bit({ k: 'drop', x: a.x - sn * q, y: a.y + cs * q, z: rand(20, 60), vx: cs * 180, vy: sn * 180, vz: rand(40, 240), g: 900, s: 2, col: pick(o.bits || ['#ffffff', '#bfefff']), l: 0.7 }); } },
      draw(c, k, a) { const r = room(), C = o.col || ['#5fc4d4', '#3f9cb0', '#2f7a90', '#245c70'], env = Math.min(1, a.t * 5, (a.dur - a.t) * 5); const L = []; for (let i = 0; i < n; i++) { const j = cs < 0 ? n - 1 - i : i, s = ((j + 0.5) / n - 0.5) * H * 2; if (open(s)) continue; const edge = gaps.some(g => Math.abs(Math.abs(s - g[0]) - g[1]) < 16); if (j & 1 && !edge) continue; const wx = a.x - sn * s, wy = a.y + cs * s; if (wx < -20 || wy < -20 || wx > r.W + 20 || wy > r.H + 20) continue; L.push([j, wx, wy, edge]); } for (let z = 0; z < 3; z++) { const q = sn < -0.3 ? z : 2 - z; for (const [j, wx, wy, edge] of L) { const [X, Y] = P2(wx - cs * q * 22, wy - sn * q * 22), h = R((25 + Math.sin(G.t * 10 + ph[j]) * 4) * env * (1 - q * 0.26)); if (h > 2) { SHOT.grow(c, SHOT.surf(q, (Math.floor(G.t * 12) + j) & 3, o.col ? C[0] : ''), X, Y, h / 27); if (!q && edge) { px(c, X - 3, Y - h - 5, 6, 3, '#fff3a0'); px(c, X - 1, Y - h - 9, 2, 13, '#ffffff'); } } } } } });
  }
  /* 灼地之瞳：邪眼盯著的那一點，慢慢追著你燒過去 */
  function burnspot(b, o) {
    let vx = 0, vy = 0, lv = 0; return hz({ owner: b, x: o.x, y: o.y, yo: 300, dur: o.T + 0.4, dmg: o.dmg, arm: 0.6, sd(x, y) { return Math.hypot(x - this.x, y - this.y) - 50; },
      upd(a, dt) { const P = G.P, d = Math.hypot(P.x - a.x, P.y - a.y) || 1, sp = o.speed * Math.min(1, a.t / 0.9), q = Math.min(1, dt * 3.4); vx += ((P.x - a.x) / d * sp - vx) * q; vy += ((P.y - a.y) / d * sp - vy) * q; a.x += vx * dt; a.y += vy * dt; b.facing = angTo(b, a); Sfx.hold('burnspot', 'gaze_loop', a, 1.1, 0.8); lv += Math.hypot(vx, vy) * dt; if (lv > 46 && a.t > 0.6) { lv = 0; G.zones.push({ from: 'e', kind: 'lava', x: a.x, y: a.y, r: 40, dur: 2.4, t: 0, tick: 0.5, acc: 0 }); } for (let i = 0; i < 2; i++) BFX.bit({ k: 'ember', x: a.x + rand(-30, 30), y: a.y + rand(-20, 20), z: 4, vx: rand(-90, 90), vy: rand(-90, 90), vz: rand(80, 300), g: 300, dr: 1, s: 2, col: pick(['#ffb04a', '#ff6a2a', '#ffffff']), l: rand(0.3, 0.7), p: 1 }); shake(1.2); },
      draw(c, k, a) { if (b.dead) return; const [X0, Y0] = P2(b.x, b.y, 200), [X, Y] = P2(a.x, a.y), warm = a.t < 0.6, fl = 1 + Math.sin(G.t * 60) * 0.25; add(c); for (const [w, col, al] of [[13, '#ff5a1a', 0.4], [7, '#ffb04a', 0.7], [2, '#ffffff', 1]]) { c.globalAlpha = al * (warm ? 0.3 : 1) * Math.min(1, (a.dur - a.t) * 5); c.strokeStyle = col; c.lineWidth = Math.max(1, w * fl * (warm ? 0.3 : 1)); c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X, Y); c.stroke(); } c.fillStyle = '#ff8a3a'; c.globalAlpha = warm ? 0.3 : 0.6; c.beginPath(); c.ellipse(X, Y, 18 * fl, 12 * fl, 0, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(X, Y, 8 * fl, 5 * fl, 0, 0, TAU); c.fill(); nor(c); } });
  }
  /* 立在半空的鏡片 */
  function mirror(x, y, dur, ang) { BFX.act({ x, y, dur, draw(c, k, a) { const [X, Y] = P2(x, y, 40 + Math.sin(G.t * 3 + x) * 5), g = P2(x, y), al = Math.min(1, a.t * 5, (a.dur - a.t) * 6), w = R(Math.abs(Math.cos(ang)) * 3); shade2(c, g[0], g[1], 7, 0.25 * al); SHOT.glow(c, X, Y, '#8ad0ff', 20, 0.5 * al); c.globalAlpha = al; SHOT.foot(c, SHOT.glass(w), X, Y + 16); c.globalAlpha = 1; } }); }
  /* 崩塌的地磚：一格一格碎開往下掉 */
  function tileFall(x, y, s, delay) { BFX.act({ x, y: y - 400, ground: true, delay: Math.max(0, delay - 0.02), dur: 1.5, draw(c, k, a) { const [X, Y] = P2(x, y), h = R(s * K / 2) - 1, f = Math.min(1, a.t * 6), al = Math.min(1, (a.dur - a.t) * 2); c.globalAlpha = al; c.drawImage(SHOT.hole(h), X - h, Y - h); if (f < 1) for (let i = 0; i < 9; i++) { const u = i % 3 - 1, v = Math.floor(i / 3) - 1, q = 1 - f * 0.72, m = SHOT.shard(i % 5), w = Math.max(2, R(m.width * q)); c.globalAlpha = al * (1 - f * f); c.drawImage(m, X + R(u * h * 0.62 * (1 - f * 0.3)) - (w >> 1), Y + R(v * h * 0.62 * (1 - f * 0.3) + f * 7) - (w >> 1), w, w); } c.globalAlpha = 1; } }); }

  /* ---------- 往外擴的聲浪圈，留著缺口（艾連的安眠曲） ---------- */
  function ringWave(b, o) {
    const gaps = o.gaps, W = o.gw || 0.5; return hz({ owner: b, x: o.x, y: o.y, dur: o.len / o.speed, dmg: o.dmg, arm: 0.12, ground: true, sd(x, y) { const d = Math.hypot(x - this.x, y - this.y), q = Math.atan2(y - this.y, x - this.x), r = 30 + o.speed * this.t; let m = Math.abs(d - r) - 15; for (const g of gaps) m = Math.max(m, (W - Math.abs(angDiff(g + (o.spin || 0) * this.t, q))) * d); return m; },
      draw(c, k, a) { const [X, Y] = P2(a.x, a.y), r = (30 + o.speed * a.t) * K, n = clamp(R(r * 1.9), 40, 220), al = Math.min(1, (1 - k) * 4), L = []; for (let i = 0; i < n; i++) { const q = i / n * TAU; let e = 9; for (const g of gaps) e = Math.min(e, Math.abs(angDiff(g + (o.spin || 0) * a.t, q)) - W); if (e < 0) continue; const w = Math.sin(q * 16 + G.t * 20) * 1.6, x = X + Math.cos(q) * (r + w), y = Y + Math.sin(q) * (r + w); c.globalAlpha = al; if (i % 2) SHOT.put(c, SHOT.disc(e < 0.07 ? '#fff3a0' : o.col, 2), x, y); else L.push([x, y, i]); } L.sort((p, q) => p[1] - q[1]); for (const [x, y, i] of L) SHOT.foot(c, SHOT.lick(o.col, (Math.floor(G.t * 14) + i) & 3), x, y + 1); c.globalAlpha = 1; } });   // 一整圈的火苗，缺口就是可以鑽的地方
  }
  /* 一顆大圓石：受光面固定在左上，裂縫與坑洞跟著滾動轉 */
  function boulder(c, X, Y, r, E, rot) {
    SHOT.rock(c, X, Y, r, E, rot);
  }
  /* ---------- 滿場彈跳的滾石（圖魯赫） ---------- */
  function roller(b, o) {
    const E = BFX.elOf(b), r = o.r || 40; let vx = Math.cos(o.ang) * o.speed, vy = Math.sin(o.ang) * o.speed, q = 0; return hz({ owner: b, x: o.x, y: o.y, dur: o.dur, dmg: o.dmg, arm: 0.15, sd(x, y) { return Math.hypot(x - this.x, y - this.y) - r; }, onHit: a => { G.P.px += vx * 0.6; G.P.py += vy * 0.6; },
      upd(a, dt) { a.x += vx * dt; a.y += vy * dt; const rm = room(); let hit = false; if (a.x < r && vx < 0 || a.x > rm.W - r && vx > 0) { vx *= -1; hit = true; } if (a.y < r && vy < 0 || a.y > rm.H - r && vy > 0) { vy *= -1; hit = true; } for (const s of rm.pillars) { const d = Math.hypot(a.x - s.x, a.y - s.y); if (d < s.r + r * 0.8) { const nx = (a.x - s.x) / d, ny = (a.y - s.y) / d, v = vx * nx + vy * ny; if (v < 0) { vx -= 2 * v * nx; vy -= 2 * v * ny; hit = true; } } } if (hit) { Sfx.at('rockbreak', a, 0.8); BFX.debris(a.x, a.y, 6, E, 0.8); shake(4); a.n = (a.n || 0) + 1; const P = G.P, sp = Math.hypot(vx, vy), an = Math.atan2(vy, vx), to = Math.atan2(P.y - a.y, P.x - a.x), na = an + clamp(angDiff(an, to), -0.5, 0.5); vx = Math.cos(na) * sp; vy = Math.sin(na) * sp; }   // 每彈一次，稍微往你這邊偏
        Sfx.hold('roller' + (o.id || 0), 'roll_loop', a, 0.9); q += dt; if (q > 0.05) { q = 0; BFX.puff(a.x - vx * 0.05, a.y - vy * 0.05, 4, rand(-40, 40), rand(-40, 40), rand(20, 80), rand(3, 6), E.dust, 0.5); } },
      draw(c, k, a) { const [X, Y] = P2(a.x, a.y), R0 = R(r * K), fade = a.dur - a.t < 0.5 && Math.floor(G.t * 16) % 2; if (fade) return; shade2(c, X, Y + 2, R0); boulder(c, X, Y - R0 + 3, R0, E, a.t * o.speed / r * (vx < 0 ? -1 : 1)); } });
  }
  /* ---------- 四處遊走的旋風（芬坦） ---------- */
  function tornado(b, o) {
    let q = rand(TAU), sw = rand(9); return hz({ owner: b, x: o.x, y: o.y, dur: o.dur, dmg: o.dmg, arm: 0.6, sd(x, y) { return Math.hypot(x - this.x, y - this.y) - 34; }, onHit: a => shove(a.x, a.y, 520),
      upd(a, dt) { sw += dt; const P = G.P, d = dist(a, P), to = Math.atan2(P.y - a.y, P.x - a.x); q += angDiff(q, to + Math.sin(sw * 1.7) * 1.1) * Math.min(1, dt * 1.6); const sp = o.speed * Math.min(1, a.t); a.x = clamp(a.x + Math.cos(q) * sp * dt, 40, room().W - 40); a.y = clamp(a.y + Math.sin(q) * sp * dt, 40, room().H - 40); if (d < 230 && a.t > 0.6) pull(a.x, a.y, 95 * (1 - d / 260)); Sfx.hold('tor' + (o.id || 0), 'wind_loop', a, 0.9, 1.3); if (Math.random() < 0.5) BFX.bit({ k: 'petal', x: a.x + rand(-40, 40), y: a.y + rand(-20, 20), z: rand(10, 120), vx: Math.cos(sw * 9) * 160, vy: 0, vz: rand(40, 120), g: 0, dr: 1, s: 2, col: pick(['#c8a070', '#fff3c0', '#ffffff']), l: 0.7, p: rand(9) }); },
      draw(c, k, a) { const [X, Y] = P2(a.x, a.y), al = Math.min(1, a.t * 2, (a.dur - a.t) * 3); shade2(c, X, Y, 11, 0.3 * al); for (let j = 0; j < 46; j += 2) { const u = j / 46, w = 4 + u * u * 15 + Math.sin(G.t * 14 + j * 0.7) * 1.6, ox = Math.sin(G.t * 7 + j * 0.16) * (1 + u * 4), sh = (Math.sin(G.t * 26 + j * 0.9) + 1) / 2; c.globalAlpha = al * (0.42 + 0.3 * (1 - u)); px(c, X + ox - w, Y - j, R(w * 2), 2, '#8a9aa8'); px(c, X + ox - w + sh * w * 1.4, Y - j, R(w * 0.6), 2, '#eef6ff'); if (j % 6 === 0) px(c, X + ox - w - 2, Y - j, 2, 1, '#ffffff'); } c.globalAlpha = 1; } });
  }
  /* ---------- 可以打破的泡泡（穆德利斯） ---------- */
  function bubble(b, o) {
    let vx = Math.cos(o.ang) * o.speed, vy = Math.sin(o.ang) * o.speed; const r = o.r || 30, ph = rand(9);
    return hz({ owner: b, x: o.x, y: o.y, dur: o.dur, dmg: o.dmg, arm: 0.25, out: 0, cr: r, sd(x, y) { return Math.hypot(x - this.x, y - this.y) - r * 0.85; }, onHit: a => { a.dur = a.t; G.P.snare = G.t + 0.9; BFX.extra(a.x, a.y, 40, 10, BFX.elOf(b)); Sfx.at('bubble', a, 1.3); },
      cut(a) { a.dur = a.t; a.popped = 1; BFX.extra(a.x, a.y, 40, 12, BFX.elOf(b)); ringFx(a.x, a.y, 50, '#dffaff', 0.25); Sfx.at('bubble', a, 1.4); },
      upd(a, dt) { const P = G.P, to = Math.atan2(P.y - a.y, P.x - a.x); vx += (Math.cos(to) * 62 - vx) * dt * 0.9; vy += (Math.sin(to) * 62 - vy) * dt * 0.9; a.x = clamp(a.x + vx * dt, r, room().W - r); a.y = clamp(a.y + vy * dt, r, room().H - r); if (a.dur - a.t < dt * 1.5 && !a.popped && !a.dying && a.t > 0.5) { a.popped = 1; addTele({ type: 'circle', x: a.x, y: a.y, r: 78, delay: 0.32, dmg: o.dmg, owner: b, color: b.mini ? b.mini.color : '#bfefff', boom: true, quiet: true, act: 0, snd: 'geyser' }); } },
      draw(c, k, a) { const z = 26 + Math.sin(G.t * 3 + ph) * 6, [X, Y] = P2(a.x, a.y, z), g = P2(a.x, a.y), late = a.dur - a.t < 0.6, q = Math.max(1.5, r * K * Math.min(1, a.t * 4) + (late ? Math.sin(G.t * 40) * 1.2 : Math.sin(G.t * 4 + ph) * 0.8)); shade2(c, g[0], g[1], q * 0.7, 0.22); c.globalAlpha = 0.28; c.fillStyle = late ? '#ff9a8a' : '#8fe0ea'; c.beginPath(); c.arc(X, Y, q, 0, TAU); c.fill(); c.globalAlpha = 1; const n = R(q * 6); for (let i = 0; i < n; i++) { const t = i / n * TAU; px(c, X + Math.cos(t) * q, Y + Math.sin(t) * q, 1, 1, i % 7 < 2 ? '#ffffff' : late ? '#ffb0a0' : '#bff4ff'); } px(c, X - q * 0.5, Y - q * 0.55, 3, 2, '#ffffff'); px(c, X - q * 0.6, Y - q * 0.3, 1, 2, '#ffffff'); } });
  }
  /* ---------- 會爬的枯萎（卡曼）：一格長一格，往你這邊蔓延 ---------- */
  function creep(b, o) {
    const S = 74, seen = new Set(), key = (i, j) => i + ',' + j, C = b.mini.color; let front = [[0, 0]]; seen.add('0,0'); const spawn = (i, j) => { const x = o.x + i * S + (j & 1 ? S / 2 : 0), y = o.y + j * S * 0.86; if (x < 30 || y < 30 || x > room().W - 30 || y > room().H - 30) return false; addTele({ type: 'circle', x, y, r: 44, delay: 0.62, dmg: o.dmg, owner: b, color: C, quiet: true, act: 0, fx: 'none', snd: '', onDone: () => { if (b.dead) return; Sfx.at('squelch', { x, y }, 0.5); thicket(b, x, y, o.life || 3.2, o.dmg); } }); return true; };
    spawn(0, 0); let n = 0; const go = () => { if (b.dead || n++ > o.n) return; const P = G.P, C2 = []; for (const [i, j] of front) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const a = i + di, q = j + dj; if (seen.has(key(a, q))) continue; const x = o.x + a * S + (q & 1 ? S / 2 : 0), y = o.y + q * S * 0.86; C2.push([Math.hypot(x - P.x, y - P.y) + rand(0, 60), a, q]); } C2.sort((p, q) => p[0] - q[0]); let m = 0; const nf = []; for (const [, i, j] of C2) { if (m >= (o.wide || 2)) break; if (seen.has(key(i, j))) continue; seen.add(key(i, j)); if (spawn(i, j)) { m++; nf.push([i, j]); } } front = nf.concat(front).slice(0, 5); after(o.gap || 0.24, go); }; after(o.gap || 0.24, go);
  }
  /* 枯死的荊叢：站上去會受傷，過一會兒自己化成灰 */
  function thicket(b, x, y, dur, dmg) { const s = rand(9); return hz({ owner: b, x, y, dur, dmg, arm: 0.1, out: 0.3, sd(u, v) { return Math.hypot(u - x, v - y) - 32; }, draw(c, k, a) { const [X, Y] = P2(x, y), g = Math.min(1, a.t * 6, (a.dur - a.t) * 3); c.globalAlpha = 0.5 * g; c.fillStyle = '#2a1f34'; c.beginPath(); c.ellipse(X, Y, 15, 9, 0, 0, TAU); c.fill(); c.globalAlpha = 1; SHOT.grow(c, SHOT.bramble(R(s) & 1), X, Y + 3, g); } }); }

  /* ---------- 圍住場地、越縮越小的火圈（羅斯．福拉克） ---------- */
  function arena(b, o) {
    return hz({ owner: b, x: o.x, y: o.y, dur: o.dur, dmg: o.dmg, arm: 0.9, ground: true, out: 0.3, sd(x, y) { return this.r - Math.hypot(x - this.x, y - this.y); }, onHit: a => { const P = G.P, d = dist(a, P) || 1; P.px += (a.x - P.x) / d * 420; P.py += (a.y - P.y) / d * 420; }, r: o.r0,
      upd(a) { a.r = lerp(o.r0, o.r1, smooth(clamp((a.t - 1) / (a.dur - 1.6), 0, 1))); const q = Math.atan2(G.P.y - a.y, G.P.x - a.x); Sfx.hold('arena', 'burn_loop', { x: a.x + Math.cos(q) * a.r, y: a.y + Math.sin(q) * a.r }, 0.9); },
      draw(c, k, a) { const [X, Y] = P2(a.x, a.y), r = a.r * K, n = clamp(R(r * 1.5), 60, 260), al = Math.min(1, a.t * 2, (a.dur - a.t) * 3), warm = a.t < 0.9; c.globalAlpha = 0.18 * al; c.fillStyle = '#ff5a1a'; c.beginPath(); c.arc(X, Y, r + 60, 0, TAU); c.arc(X, Y, r, 0, TAU, true); c.fill(); for (let i = 0; i < n; i++) { const q = i / n * TAU, h = (warm ? 4 : 9) + Math.sin(i * 2.7 + G.t * 17) * 4, x = X + Math.cos(q) * r, y = Y + Math.sin(q) * r; c.globalAlpha = al; px(c, x - 2, y - h, 4, h + 2, '#a8281c'); px(c, x - 1, y - h * 0.8, 3, h * 0.8 + 1, '#ff7a1a'); px(c, x - 1, y - h * 0.45, 2, h * 0.45 + 1, '#ffd040'); } c.globalAlpha = 1; } });
  }
  /* ---------- 一格一格跟著你跑的鴉群（先知化身） ---------- */
  function swarm(b, o) {
    const L = Array.from({ length: 15 }, (_, i) => ({ a: rand(TAU), r: rand(8, 46), s: rand(3, 7) * (i % 2 ? 1 : -1), z: rand(20, 80) })); let vx = 0, vy = 0;
    return hz({ owner: b, x: o.x, y: o.y, dur: o.dur, dmg: o.dmg, arm: 0.35, sd(x, y) { return Math.hypot(x - this.x, y - this.y) - 40; },
      upd(a, dt) { const P = G.P, d = Math.hypot(P.x - a.x, P.y - a.y) || 1, q = Math.min(1, dt * 2.3), sp = o.speed * Math.min(1, a.t * 1.6); vx += ((P.x - a.x) / d * sp - vx) * q; vy += ((P.y - a.y) / d * sp - vy) * q; a.x += vx * dt; a.y += vy * dt; b.x = clamp(a.x, 50, room().W - 50); b.y = clamp(a.y, 50, room().H - 50); for (const l of L) l.a += l.s * dt; if (Math.random() < 0.12) Sfx.at('ravenfly', a, 0.7); if (Math.random() < 0.3) BFX.bit({ k: 'petal', x: a.x + rand(-40, 40), y: a.y + rand(-20, 20), z: rand(20, 70), vz: 10, g: 60, dr: 2, s: 2, col: pick(['#1a1424', '#3a2e4a']), l: 0.8, p: rand(9) }); },
      draw(c, k, a) { const [X, Y] = P2(a.x, a.y); shade2(c, X, Y, 18, 0.4); add(c); c.globalAlpha = 0.2; c.fillStyle = '#c9a8ff'; c.beginPath(); c.arc(X, Y - 14, 22, 0, TAU); c.fill(); nor(c); L.forEach((l, i) => { const q = P2(a.x + Math.cos(l.a) * l.r, a.y + Math.sin(l.a) * l.r * 0.6, l.z + Math.sin(G.t * 6 + i) * 8); BFX.ravenPx(c, q[0], q[1], Math.sin(l.a) * l.s < 0, i, 1); }); } });
  }
  function fish(c) {                                         // 鮭魚：青灰的背、橘紅的身側、白肚子、分岔的尾巴
    const row = (x, h, y) => { px(c, x, y - h - 1, 1, h * 2 + 3, OUT); px(c, x, y - h, 1, h * 2 + 1, '#e88a6a'); px(c, x, y - h, 1, Math.ceil(h * 0.8), '#4f7282'); if (h > 1) { px(c, x, y + h - 1, 1, 2, '#ffe6da'); px(c, x, y - h + 1, 1, 1, '#7fa0ae'); } };
    for (let i = 0; i <= 23; i++) { const u = i / 23, h = R(5.2 * Math.pow(Math.sin(Math.min(1, u * 0.86 + 0.09) * Math.PI), 0.75) * (u > 0.8 ? 1 - (u - 0.8) * 1.5 : 1)); row(i - 11, h, 0); }
    for (let i = 0; i < 6; i++) { px(c, -17 + i, -7 + i, 2, 4, OUT); px(c, -17 + i, 4 - i, 2, 4, OUT); px(c, -16 + i, -6 + i, 1, 2, '#c8604a'); px(c, -16 + i, 5 - i, 1, 2, '#c8604a'); }
    px(c, -2, -8, 6, 3, OUT); px(c, -1, -7, 4, 2, '#3f5c6a'); px(c, 1, 4, 5, 3, OUT); px(c, 2, 4, 3, 2, '#c8604a'); px(c, 8, -2, 2, 2, '#ffffff'); px(c, 9, -2, 1, 2, OUT); px(c, 6, -2, 1, 5, '#b8604a'); for (const x of [-6, -2, 2]) px(c, x, -1 + (x & 1), 1, 1, '#ffd0c0');
  }
  /* 芬坦的前兩世：從水裡躍起的鮭魚、直直衝過去的雄鹿 */
  function salmon(t) { const T = 0.62; BFX.act({ x: t.x, y: t.y + 10, delay: Math.max(0, t.delay - T), dur: T + 0.1, draw(c, k, a) { const u = Math.min(1, a.t / T), dx = (u - 1) * 170, z = Math.sin(Math.min(1, u * 0.94 + 0.06) * Math.PI) * 150, [X, Y] = P2(t.x + dx, t.y, z), g = P2(t.x + dx, t.y), an = Math.atan2(-Math.cos(u * Math.PI) * 150 * Math.PI, 170); shade2(c, g[0], g[1], 9); c.save(); c.translate(X, Y); c.rotate(an); c.scale(1.35, 1.35); fish(c); c.restore(); if (Math.random() < 0.7) BFX.bit({ k: 'drop', x: t.x + dx, y: t.y, z: z, vx: rand(-60, 60), vy: rand(-40, 40), vz: rand(0, 120), g: 900, s: 2, col: '#dffaff', l: 0.6 }); } }); after(Math.max(0, t.delay - T), () => Sfx.at('splash', t, 0.8)); }
  const stagRun = t => BFX.parade(t, { v: 2300, sfx: 'gallop', dust: '#d8ccb0', trail: (x, y) => BFX.bit({ k: 'rock', x, y, z: 4, vx: rand(-90, 90), vy: rand(-90, 90), vz: rand(60, 200), g: 900, s: 2, col: '#8a7a5a', l: 0.7 }), draw(c, a, fl, cs, sn) { for (const [d, s, al] of [[-90, 1.7, 0.3], [-40, 1.9, 0.5], [20, 2.1, 0.96]]) { const q = PX.sprite('stag', [2, 4, 5, 3, 6, 7][Math.floor(G.t * 18) % 6]), [X, Y] = P2(a.x + cs * d, a.y + sn * d, 4); c.save(); c.translate(X, Y); c.scale(fl ? -s : s, s); c.globalAlpha = al; c.drawImage(q, -(q.width >> 1), -q.height); c.restore(); } c.globalAlpha = 1; } });
  /* ---------- 三盞地上的燈：站進光裡才安全（朝聖者） ---------- */
  function lights(L, dur, r, col) { for (const l of L) BFX.act({ x: l.x, y: l.y - 600, ground: true, dur, draw(c, k, a) { const [X, Y] = P2(l.x, l.y), al = Math.min(1, a.t * 4, (a.dur - a.t) * 5), q = r * K; add(c); c.globalAlpha = 0.34 * al; c.fillStyle = col; c.beginPath(); c.ellipse(X, Y, q, q, 0, 0, TAU); c.fill(); c.globalAlpha = 0.16 * al; c.beginPath(); c.moveTo(X - 5, Y - 150); c.lineTo(X + 5, Y - 150); c.lineTo(X + q, Y); c.lineTo(X - q, Y); c.fill(); nor(c); const n = R(q * 5); c.globalAlpha = al; for (let i = 0; i < n; i++) if ((i + Math.floor(G.t * 14)) % 6 < 4) { const t = i / n * TAU; px(c, X + Math.cos(t) * q, Y + Math.sin(t) * q, 2, 1, '#fffbe0'); } c.globalAlpha = 1; } }); }
  /* 石化凝視：頭上的眼睛記號——面向牠就亮紅、背對牠就閉起來 */
  function stare(b, T, lim) { return BFX.act({ x: G.P.x, y: G.P.y + 300, dur: T, draw(c) { const P = G.P, bad = looking(b, lim), [X, Y] = P2(P.x, P.y, 104), o = bad ? 3 + Math.sin(G.t * 20) : 0; px(c, X - 7, Y - 4, 15, 9, OUT); px(c, X - 6, Y - 3, 13, 7, bad ? '#ffffff' : '#5a5464'); if (o > 1) { px(c, X - 2, Y - 3, 5, 7, '#e02020'); px(c, X, Y - 1, 1, 3, OUT); } else px(c, X - 6, Y, 13, 1, OUT); } }); }
  const looking = (b, lim) => { const P = G.P; return dist(P, b) < (lim || 640) && Math.abs(angDiff(P.moving ? P.moveAng : P.aim, angTo(P, b))) < 1.45; };
  /* 沿著一串點飛回去的標槍（凱思琳的收槍） */
  function flyBack(b, x, y, delay, T, spr) { BFX.act({ x, y, dur: delay + T, draw(c, k, a) { const u = clamp((a.t - delay) / T, 0, 1), e = u * u, X1 = b.dead ? x : b.x, Y1 = b.dead ? y : b.y, an = Math.atan2(Y1 - y, X1 - x), wx = lerp(x, X1, e), wy = lerp(y, Y1, e), sh = u > 0 ? 0 : Math.sin(G.t * 80) * Math.min(1.6, a.t * 2), [X, Y] = P2(wx, wy, 20 + u * 24), s = spr || PB.wep.JAVELIN; c.save(); c.translate(X + sh, Y); c.rotate(u > 0 ? an + Math.PI / 2 : Math.PI + 0.12 + Math.sin(x) * 0.2); c.drawImage(s, -(s.width >> 1), -(s.height >> 1) - (u > 0 ? 0 : 6)); c.restore(); if (u > 0) { add(c); c.globalAlpha = 0.5; for (let i = 1; i < 7; i++) px(c, X - Math.cos(an) * i * 7, Y - Math.sin(an) * i * 7, 3, 2, '#8ef0a0'); nor(c); } } }); }
  /* 場上會自己放招的圖騰：可以打掉 */
  function totem(b, o) {
    let next = o.first || 0.8, hp = o.hp || 2, fl = 0; return BFX.act({ x: o.x, y: o.y, dur: o.dur, cr: 18, arm: 0.2, cut(a) { fl = 0.12; if (--hp > 0) { Sfx.at('bone', a); return; } a.dur = a.t; BFX.debris(o.x, o.y, 10, BFX.EL_FOE.shaman || BFX.elOf(b), 0.9); Sfx.at('crash', a); },
      upd(a, dt) { fl -= dt; if (b.dead) { a.dur = Math.min(a.dur, a.t + 0.2); return; } next -= dt; if (next < 0.3 && !a.wu) { a.wu = 1; Sfx.at('ward', a, 0.6); } if (next <= 0) { next = o.gap; a.wu = 0; o.fire(a); } },
      draw(c, k, a) { const [X, Y] = P2(o.x, o.y), h = R(26 * Math.min(1, a.t * 5)), g = a.wu ? 1 : 0; shade2(c, X, Y, 7); SHOT.grow(c, SHOT.totem(g, fl > 0), X, Y, h / 26); if (g) SHOT.glow(c, X, Y - h, '#8fe6d6', 18); } });
  }
  return { hz, drift, pull, shove, strike, crescent, lamp, naming, waltz, double, idols, wall, burnspot, mirror, tileFall, ringWave, roller, tornado, bubble, creep, thicket, arena, swarm, lights, salmon, stagRun, stare, looking, flyBack, totem };
})();
