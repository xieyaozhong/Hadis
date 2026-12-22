'use strict';
/* ===== HADIS 彼世歸途 — 出招的因果 =====
   招式不能只有一圈預警和一道光：石頭要從地上扳起來、標槍要從天上掉下來、馬車要真的輾過去。
   - impact(tele)：預警引爆的瞬間呼叫，依形狀（圓、環、扇、直線）與首領的屬性讓地面裂開、岩刺竄起、碎石飛散、鏡頭受力
   - act({...})：有壽命的「道具」，跟角色一起依 y 排序；頭顱、飛劍、馬車、海浪、幻影都是它
   - update(dt)：蓄力時把光點往武器尖端吸、腳邊碎石浮起；咆哮時一圈圈震波
   全部畫在低解析度的底層，座標用世界單位 */
const BFX = (function () {
  const R = Math.round, OUT = '#15101c', mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const P2 = (x, y, z) => [PX.ox + R(x * PX.K), PX.oy + R((y - (z || 0)) * PX.K)];
  const easeO = k => 1 - (1 - k) * (1 - k), easeI = k => k * k, px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), w, h); };
  /* 每名首領的地面反應：碎塊顏色、裂縫裡透出的光、從地裡竄出來的東西 */
  const EL = {
    dullahan: { rock: ['#4a4a5a', '#2e2e3a', '#6a6a7c'], dust: '#8a92a0', glow: '#4fd46a', core: '#e8ffd8', sp: 'flame', ex: 'ember' },
    queen: { rock: ['#6a5a3e', '#4a6a3a', '#8a7a52'], dust: '#cfe8c8', glow: '#ff9ad8', core: '#ffffff', sp: 'thorn', ex: 'petal' },
    crom: { rock: ['#8a5a36', '#5a3420', '#e0a83a'], dust: '#b8956a', glow: '#ff8a2a', core: '#ffe08a', sp: 'rock', ex: 'gold' },
    dragon: { rock: ['#5a3428', '#33190f', '#7a4a34'], dust: '#a88a72', glow: '#ff6a1a', core: '#ffe08a', sp: 'flame', ex: 'ember' },
    beowulf: { rock: ['#8a8478', '#5a564e', '#b8ae98'], dust: '#c8b89a', glow: '#ffc84a', core: '#fff6d0', sp: 'rock', ex: 'spark' },
    balor: { rock: ['#6a7a9a', '#3a4a6a', '#a8c8e8'], dust: '#a8b4cc', glow: '#ff6a2a', core: '#ffd8a8', sp: 'glass', ex: 'glass' },
    cethlenn: { rock: ['#3a6a72', '#24484f', '#6fb0b8'], dust: '#a8d8dc', glow: '#5fd0e0', core: '#eaffff', sp: 'water', ex: 'drop' }
  };
  const MINI_EL = {}, BASE = { rock: ['#7a7468', '#4e4a42', '#9a9484'], dust: '#b8a888', glow: '#ffb060', core: '#fff0d0', sp: 'rock', ex: 'spark' };
  const elOf = e => !e ? BASE : e.mini ? MINI_EL[e.mini.id] || (MINI_EL[e.mini.id] = Object.assign({}, BASE, { glow: e.mini.color, core: mixHex(e.mini.color, '#ffffff', 0.7) })) : EL[e.kind] || BASE;

  /* ---------- 小碎片 ---------- */
  function bit(o) { const a = G.bits; if (a.length > 340) a.splice(0, 20); o.t = 0; o.l = o.l || 0.8; o.z = o.z || 0; o.vx = o.vx || 0; o.vy = o.vy || 0; o.vz = o.vz || 0; a.push(o); return o; }
  const room4 = n => G.bits.length > 240 ? Math.ceil(n / 3) : n;
  function debris(x, y, n, E, pw, dir, spread) {             // 碎石：拋物線飛出、落地彈一下再停住
    for (let i = 0, m = room4(n); i < m; i++) { const a = dir === undefined ? rand(TAU) : dir + rand(-spread, spread), v = rand(60, 260) * pw, big = i % 4 === 0; bit({ k: 'rock', x: x + Math.cos(a) * 12, y: y + Math.sin(a) * 12, z: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(180, 520) * pw, g: 1300, s: big ? 4 : 2 + (i & 1), col: pick(E.rock), l: rand(0.9, 1.7) }); }
  }
  function extra(x, y, r, n, E) {                            // 屬性碎片：火星、花瓣、水花、玻璃、金屑
    for (let i = 0, m = room4(n); i < m; i++) { const a = rand(TAU), d = r * Math.sqrt(Math.random()), v = rand(30, 170), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d;
      if (E.ex === 'petal') bit({ k: 'petal', x: X, y: Y, z: rand(4, 30), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(120, 340), g: 260, dr: 2.2, s: 2, col: pick(['#ffb8e6', '#ffffff', '#ffd8f0', '#9ff5d0']), l: rand(1.1, 2.2), p: rand(9) });
      else if (E.ex === 'drop') bit({ k: 'drop', x: X, y: Y, z: 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(240, 560), g: 1150, s: 2, col: pick(['#ffffff', '#bfeef4', '#6fd0dc']), l: 1.1 });
      else if (E.ex === 'glass') bit({ k: 'glass', x: X, y: Y, z: 6, vx: Math.cos(a) * v * 1.4, vy: Math.sin(a) * v * 1.4, vz: rand(200, 500), g: 1000, s: 2 + (i % 3 === 0), col: pick(['#dff4ff', '#a8d8f4', '#ffffff']), l: rand(0.8, 1.5), p: rand(9) });
      else if (E.ex === 'gold') bit({ k: 'rock', x: X, y: Y, z: 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(200, 480), g: 1150, s: 2, col: pick(['#ffd77a', '#e0a83a', '#fff3c0']), l: rand(0.8, 1.5) });
      else bit({ k: 'ember', x: X, y: Y, z: 6, vx: Math.cos(a) * v * 0.7, vy: Math.sin(a) * v * 0.7, vz: rand(90, 330), g: E.ex === 'spark' ? 600 : 90, dr: 1.6, s: 1 + (i & 1), col: i % 3 ? E.glow : E.core, l: rand(0.5, 1.3), p: rand(9) }); }
  }
  const puff = (x, y, z, vx, vy, vz, s, col, l) => bit({ k: 'puff', x, y, z, vx, vy, vz, g: 0, dr: 3, s, col, l });

  /* ---------- 地裂：事先畫在小畫布上，之後只要貼圖與淡出 ---------- */
  const scars = {}, B8 = v => Math.max(8, Math.round(v / 8) * 8);
  function scar(x, y, E, o) {                                // 同樣大小的地裂共用兩張圖，圓形的每次轉個角度，看不出重複
    const K = PX.K, len = B8((o.len || o.r) * K), key = [E.glow, o.type || 'o', len, o.type === 'line' ? B8((o.w || 60) * K) : o.type === 'ring' ? Math.round(o.k0 * 10) : o.type === 'arc' ? Math.round(o.half * 5) : 0, Math.random() < 0.5 ? 1 : 0].join('_'), m = scars[key] || (scars[key] = makeScar(E, o, len));
    G.scars.push({ dk: m.dk, gl: m.gl, ox: m.ox, oy: m.oy, x, y, a: o.ang !== undefined ? o.ang : rand(TAU), t: 0, dur: o.dur || 2.4, hot: o.hot || 0.9 }); if (G.scars.length > 16) G.scars.shift();
  }
  function makeScar(E, o, len) {
    const K = PX.K, S = R(len * (o.type === 'line' ? 1 : 2) + 14), H = o.type === 'line' ? R(B8((o.w || 60) * K) * 1.5 + 16) : S, dk = mk(S, H), gl = mk(S, H), d = dk.getContext('2d'), g = gl.getContext('2d'), mxB = o.type === 'line' ? (o.w || 60) * K * 0.42 : 99;   // mxB：分岔的裂縫最長多少
    const path = (x0, y0, a, L, w, br) => { let X = x0, Y = y0, an = a; const n = Math.max(3, R(L / 5)); for (let i = 0; i < n; i++) { an = a + clamp(an - a + rand(-0.5, 0.5), -0.7, 0.7); const X1 = X + Math.cos(an) * L / n, Y1 = Y + Math.sin(an) * L / n, k = i / n, t = Math.max(1, R(w * (1 - k))); for (let q = 0; q <= 5; q++) { const u = q / 5, mx = X + (X1 - X) * u, my = Y + (Y1 - Y) * u; px(d, mx - t / 2, my - t / 2, t + 1, t, '#140c0c'); if (k < 0.72) px(g, mx, my, Math.max(1, t - 1), 1, k < 0.35 ? E.core : E.glow); } if (br && i > 0 && Math.random() < 0.45) path(X1, Y1, an + pick([-1, 1]) * rand(0.6, 1.1), Math.min(L * (1 - k) * 0.45, mxB), Math.max(1, w - 1), false); X = X1; Y = Y1; } };
    let ox = S / 2, oy = H / 2;
    if (o.type === 'line') { ox = 6; let X = 6, Y = oy; for (let i = 0, n = Math.ceil(len / 34); i < n; i++) { const yy = oy + rand(-3, 3), L = len / n; path(X, Y, Math.atan2(yy - Y, L), Math.hypot(L, yy - Y) + 1, i % 3 === 0 ? 4 : 3, i % 2 === 0); X += L; Y = yy; } }
    else if (o.type === 'arc') { const n = R(o.half * 2 * len / 3); for (let i = 0; i < n; i++) { const u = i / n, a = -o.half + u * o.half * 2, w = 1 + Math.sin(u * Math.PI) * 3, rr = len * 0.84 + Math.sin(i * 1.7) * 1.2, X = ox + Math.cos(a) * rr, Y = oy + Math.sin(a) * rr; px(d, X - w / 2, Y - w / 2, R(w), R(w), '#140c0c'); if (w > 1.8) px(g, X, Y, Math.max(1, R(w - 2)), 1, E.glow); } }
    else if (o.type === 'ring') { const n = clamp(R(TAU * len / 17), 10, 34); for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(-0.1, 0.1), r0 = len * o.k0 + (len - len * o.k0) * rand(0.05, 0.4); path(ox + Math.cos(a) * r0, oy + Math.sin(a) * r0, a + rand(-0.5, 0.5), (len - r0) * rand(0.5, 0.95), 2, false); } }
    else { const n = clamp(R(len / 6), 6, 13), a0 = rand(TAU); d.fillStyle = 'rgba(16,9,9,0.5)'; d.beginPath(); d.arc(ox, oy, len * 0.26, 0, TAU); d.fill(); d.fillStyle = 'rgba(16,9,9,0.55)'; d.beginPath(); d.arc(ox, oy, len * 0.15, 0, TAU); d.fill(); for (let i = 0; i < n; i++) path(ox, oy, a0 + i / n * TAU + rand(-0.2, 0.2), len * rand(0.6, 1), len > 40 ? 4 : 3, true); }
    return { dk, gl, ox, oy };
  }

  /* ---------- 從地裡竄出來的東西 ---------- */
  const spikes = {}, H4 = h => clamp(Math.round(h / 5) * 5, 10, 60);
  function spikeSpr(E, h, f, lean) {                         // f：火與水的動畫格（0–3）；其他種類是第幾款
    const key = E.glow + E.sp + h + '_' + f + '_' + lean; if (spikes[key]) return spikes[key]; const w = Math.max(3, h * 0.42), W = R(w + h * 0.5 + 14), c0 = mk(W, h + 6), c = c0.getContext('2d'), X = W >> 1, Y = h + 5, sd = f * 7.7;
    for (let j = 0; j < h; j++) { const u = j / h;
      if (E.sp === 'flame') { const ww = Math.max(1, R(w * Math.pow(1 - u, 0.8) + Math.sin(j * 0.6 + f * 1.6) * 1.2)), xx = X + Math.sin(j * 0.28 + f * 1.6) * u * 3 - ww / 2; px(c, xx, Y - j, ww, 1, u < 0.1 ? E.core : u < 0.55 ? E.glow : mixHex(E.glow, '#200808', u < 0.8 ? 0.3 : 0.55)); }
      else if (E.sp === 'water') { const ww = Math.max(1, R(w * (0.75 + 0.25 * Math.sin(j * 0.5 + f * 1.6)) * (u > 0.8 ? 1.4 : 1))), xx = X - ww / 2 + lean * u * 4; px(c, xx, Y - j, ww, 1, u > 0.8 ? '#ffffff' : j % 3 ? '#4fb4c4' : '#8fe0ea'); px(c, xx, Y - j, 1, 1, '#dffaff'); }
      else if (E.sp === 'thorn') { const xx = X + Math.sin(j * 0.26 + sd) * 2.4 * u + lean * j * 0.35, t = u < 0.5 ? 3 : 2; px(c, xx - 1, Y - j, t + 2, 1, OUT); px(c, xx, Y - j, t, 1, '#3e7a3e'); px(c, xx, Y - j, 1, 1, '#7ac06a'); if (j % 5 === 3) { const s = j % 2 ? 1 : -1; px(c, xx + (s > 0 ? t : -3), Y - j - 1, 3, 1, '#e8f0c0'); px(c, xx + (s > 0 ? t + 2 : -3), Y - j - 2, 1, 1, '#ffffff'); } if (j === h - 1) { px(c, xx - 2, Y - j - 3, 5, 3, '#ff9ad0'); px(c, xx, Y - j - 2, 1, 1, '#fff3a0'); } }
      else { const gls = E.sp === 'glass', A = gls ? '#bfe6fa' : E.rock[2] || E.rock[0], B = gls ? '#6aa4cc' : E.rock[0], D = gls ? '#3a6a94' : E.rock[1], ww = Math.max(1, R(w * (1 - u))), xx = R(X - ww / 2 + lean * j * 0.45), lt = Math.max(1, R(ww * 0.4)); px(c, xx - 1, Y - j, ww + 2, 1, OUT); px(c, xx, Y - j, lt, 1, A); px(c, xx + lt, Y - j, ww - lt, 1, (j + f) % 5 ? B : D); } }
    return spikes[key] = c0;
  }
  function spike(x, y, h, E, delay, dur, lean) {
    if (G.acts.length > 150) return; if (E.sp === 'flame') h *= 1.7; h = H4(h); const an = E.sp === 'flame' || E.sp === 'water', L = an ? 0 : clamp(Math.round((lean || 0) * 3) / 3, -0.67, 0.67), f0 = Math.floor(Math.random() * 4);
    act({ x, y, delay, dur, draw(c, k) { const up = k < 0.16 ? easeO(k / 0.16) : k > 0.62 ? 1 - easeI((k - 0.62) / 0.38) : 1, s = spikeSpr(E, h, an ? (Math.floor(G.t * 16) + f0) % 4 : f0 % 2, L), H = Math.max(1, R(s.height * up)), [X, Y] = P2(x, y); if (E.sp === 'flame') c.globalCompositeOperation = 'lighter'; c.drawImage(s, 0, 0, s.width, H, X - (s.width >> 1), Y - H + 1, s.width, H); c.globalCompositeOperation = 'source-over'; } });
  }
  /* 趁空檔先把這名首領會用到的岩刺與地裂畫好 */
  function warm(kind) { const E = EL[kind]; if (!E) return []; const out = [], an = E.sp === 'flame' || E.sp === 'water'; for (let h = 10; h <= (E.sp === 'flame' ? 50 : 35); h += 5) for (let f = 0; f < (an ? 4 : 2); f++) for (const L of an ? [0] : [-0.67, -1 / 3, 0, 1 / 3, 0.67]) out.push(() => spikeSpr(E, h, f, L)); for (let r = 8; r <= 80; r += 8) for (const v of [0, 1]) out.push(() => { const k = [E.glow, 'o', r, 0, v].join('_'); if (!scars[k]) scars[k] = makeScar(E, { r: r / PX.K }, r); }); return out; }
  /* 塵牆：一圈往外滾的煙塵，後半圈在首領身後、前半圈在身前 */
  function dustWave(x, y, r, E, dur) {
    const n = clamp(R(TAU * r * PX.K / 5), 16, 56), sd = rand(9), lt = mixHex(E.dust, '#ffffff', 0.4), dk = mixHex(E.dust, '#20160e', 0.35);
    for (const front of [0, 1]) act({ x, y: y + (front ? r * 0.45 : -r * 0.45), dur: dur || 0.5, draw(c, k) { const rr = r * (0.4 + 0.7 * easeO(k)); for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.sin(i * 5.1 + sd) * 0.09; if ((Math.sin(a) >= 0 ? 1 : 0) !== front) continue; const j = Math.sin(i * 7.3 + sd), [X, Y] = P2(x + Math.cos(a) * rr * (1 + j * 0.1), y + Math.sin(a) * rr * (1 + j * 0.1)), s = Math.max(1, R((7 + j * 3.4) * (k < 0.25 ? 0.6 + k * 1.6 : 1 - (k - 0.25) * 0.75))), up = R(Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.6) * (6 + j * 5)); c.globalAlpha = 0.5 * (1 - k); const h = R(s / 2), q = Math.max(1, R(s * 0.28)), yy = Y - h - up; px(c, X - h, yy - h + q, h * 2 + 1, Math.max(1, h * 2 - q * 2 + 1), E.dust); px(c, X - h + q, yy - h, Math.max(1, h * 2 - q * 2 + 1), h * 2 + 1, E.dust); px(c, X - h + q, yy - h, Math.max(1, h), Math.max(1, q), lt); px(c, X - h + q, yy + h - q, Math.max(1, h), Math.max(1, q), dk); } } });
  }

  /* ---------- 引爆 ---------- */
  function impact(t) {
    const o = t.owner, b = o || (G.room && G.room.type === 'boss' ? G.boss : G.mini), E = elOf(o || b), pw = !o ? 0.5 : o.boss ? 1 : o.mini ? 0.72 : 0.42, self = o && t.type !== 'line' && (t.self || Math.hypot(t.x - o.x, t.y - o.y) < 34), heavy = self && (o.boss || o.mini);
    if (!b || (!b.boss && !b.mini)) return;                 // 一般小怪維持原本的輕量效果
    const near = G.scars.length < 12;
    if (t.act === 'flap') {                                  // 翅風：捲起一圈沙塵與火星，不會把地面撕開
      dustWave(t.x, t.y, t.r * 1.08, E, 0.55); const r0 = t.r0 || 40; for (let i = 0, n = room4(34); i < n; i++) { const a = rand(TAU), d = lerp(r0, t.r, Math.random()); bit({ k: 'streak', x: t.x + Math.cos(a) * d, y: t.y + Math.sin(a) * d, z: rand(6, 60), vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, vz: 0, g: 0, dr: 3, s: 1, col: pick([E.core, E.glow, '#ffffff']), l: rand(0.2, 0.45) }); } extra(t.x, t.y, t.r, 12, E); shake(7); G.kick.y += 4; return;
    }
    if (t.type === 'circle') {
      if (heavy) { scar(t.x, t.y, E, { r: t.r * 0.95, dur: 3.4, hot: 1.6 }); const n = clamp(R(t.r / 17), 7, 14), a0 = rand(TAU); for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, d = t.r * rand(0.55, 0.86); spike(t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, rand(12, 22) * (pw + 0.15), E, d / 1500, rand(0.7, 1.05), Math.cos(a) * 0.6); }
        dustWave(t.x, t.y, t.r * 1.15, E); debris(t.x, t.y, 22 * pw, E, 1.05); extra(t.x, t.y, t.r * 0.7, 20 * pw, E); slam(o, t.color); }
      else if (!o && t.r < 70) { if (near) scar(t.x, t.y, E, { r: t.r * 0.62, dur: 1.3, hot: 0.6 }); debris(t.x, t.y, 3, E, 0.7); spike(t.x, t.y + 4, E.sp === 'rock' || E.sp === 'glass' ? 15 : 18, E, 0, 0.6, rand(-0.4, 0.4)); shake(3); }   // 一路竄過去的小爆點：輕一點，才看得清楚方向
      else { if (near) scar(t.x, t.y, E, { r: t.r * 0.8, dur: 1.7, hot: 0.7 }); debris(t.x, t.y, 7 * pw + 3, E, 0.75); extra(t.x, t.y, t.r * 0.6, 8 * pw + 3, E); if (E.sp !== 'rock') spike(t.x, t.y + 4, clamp(t.r * PX.K * 0.72, 12, 34), E, 0, 0.75, 0); else for (let i = 0; i < 3; i++) spike(t.x + rand(-0.4, 0.4) * t.r, t.y + rand(-0.4, 0.4) * t.r, rand(9, 16), E, 0, 0.7, rand(-0.5, 0.5)); shake(3 + 2 * pw); }
    } else if (t.type === 'ring') {
      const mid = (t.r + t.r0) / 2, n = clamp(R(TAU * mid * PX.K / 15), 12, 30), a0 = rand(TAU); scar(t.x, t.y, E, { type: 'ring', r: t.r, k0: t.r0 / t.r, dur: 2, hot: 0.8 });
      for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, d = mid + rand(-0.25, 0.25) * (t.r - t.r0); spike(t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, rand(11, 20), E, rand(0, 0.06), rand(0.5, 0.8), Math.cos(a) * 0.4); }
      dustWave(t.x, t.y, t.r * 1.05, E); extra(t.x, t.y, t.r, 14 * pw, E); shake(8 * pw + 2); Sfx.play('rumble');
    } else if (t.type === 'cone') {
      const hw = o && E.sp !== 'flame' ? 1 : 0; if (hw) { scar(t.x, t.y, E, { type: 'arc', r: t.r, half: t.half * 0.92, ang: t.ang, dur: 1.6, hot: 0.5 }); crescent(t, E); }
      for (let i = 0, n = room4(10 * pw + 4); i < n; i++) { const a = t.ang + rand(-t.half, t.half), d = t.r * rand(0.6, 0.95); bit({ k: 'streak', x: t.x + Math.cos(a) * d, y: t.y + Math.sin(a) * d, z: 10, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, vz: rand(20, 120), g: 200, dr: 4, s: 1, col: i % 2 ? E.core : E.glow, l: rand(0.18, 0.36) }); }
      if (hw) debris(t.x + Math.cos(t.ang) * t.r * 0.75, t.y + Math.sin(t.ang) * t.r * 0.75, 8 * pw, E, 0.8, t.ang, t.half); if (o && (o.boss || o.mini)) { kick(t.ang, 7 * pw); zoom(0.012 * pw, 0.2); if (hw) Sfx.play('cleave'); }
    } else if (t.type === 'line') {
      const L = Math.min(t.len, 900), cs = Math.cos(t.ang), sn = Math.sin(t.ang), s0 = t.len > 1200 ? (t.len - L) / 2 : 0; scar(t.x + cs * s0, t.y + sn * s0, E, { type: 'line', len: L, w: t.w, ang: t.ang, dur: 2, hot: t.beam ? 1.4 : 0.8 });
      for (let i = 1, n = R(L / 62); i <= n; i++) { const d = s0 + i * L / n * 0.96, sd = i % 2 ? 1 : -1; if (i % 2 || t.w > 70) spike(t.x + cs * d - sn * sd * t.w * 0.28, t.y + sn * d + cs * sd * t.w * 0.28, rand(9, 16), E, i * 0.012, rand(0.5, 0.75), sd * 0.3 * -sn); if (i % 3 === 0) debris(t.x + cs * d, t.y + sn * d, 2, E, 0.6); }
      if (o && (o.boss || o.mini)) { kick(t.ang, 6 * pw); shake(4 * pw); }
    }
  }
  /* 首領親自砸在地上：短暫定格、鏡頭往下沉、畫面一震 */
  function slam(o, col) {
    const p = o.boss ? 1 : 0.65; hitstop(0.055 * p + 0.01); shake(13 * p); G.kick.y += 9 * p; zoom(0.03 * p, 0.28); flashScreen(col || elOf(o).glow, 0.16 * p, 0.22); Sfx.play('slam'); buzz([Math.round(30 * p)]); o.pulse = G.t;
  }
  function crescent(t, E) {                                  // 揮過去的月牙：三層由亮到暗，跟著武器掃過整個扇形
    const sd = (t.owner && t.owner.swing) || 1; act({ x: t.x, y: t.y + Math.sin(t.ang) * t.r * 0.5, dur: 0.26, draw(c, k) {
      const rr = t.r * PX.K * 0.92, N = clamp(R(t.half * 1.7 * rr / 1.5), 40, 170), head = -t.half + (t.half * 2.3) * easeO(Math.min(1, k * 1.7)), [X, Y] = P2(t.x, t.y, 24); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < N; i++) { const u = i / N, a0 = head - u * t.half * 1.7; if (a0 < -t.half || a0 > t.half) continue; const a = t.ang + a0 * sd, w = (1 - u) * 13 * (1 - k * 0.6); c.globalAlpha = (1 - u) * (1 - k) * 0.85; for (let q = 0; q < w; q += 2) { const d = rr - q; px(c, X + Math.cos(a) * d, Y + Math.sin(a) * d, 2, 2, q < 3 ? '#ffffff' : q < 7 ? E.core : E.glow); } }
      c.globalCompositeOperation = 'source-over'; } });
  }

  /* ---------- 鏡頭推近 ---------- */
  function zoom(a, dur) { const k = SAVE.shake === undefined ? 1 : SAVE.shake; if (!k) return; const z = G.zoomFx; if (z && z.a * (1 - z.t / z.dur) > a * k) return; G.zoomFx = { a: a * k, dur, t: 0 }; }
  let lastZ = '';
  function applyZoom(raw) {
    const z = G.zoomFx; let s = 1; if (z && G.state === 'play') { z.t += raw; if (z.t >= z.dur) G.zoomFx = null; else { const k = z.t / z.dur; s = 1 + z.a * (k < 0.18 ? k / 0.18 : 1 - easeO((k - 0.18) / 0.82)); } }
    const v = s > 1.0008 ? `scale(${s.toFixed(4)})` : ''; if (v !== lastZ) { lastZ = v; cv.style.transform = v; cvb.style.transform = v; }
  }

  /* ---------- 道具 ---------- */
  function act(o) { o.t = 0; o.delay = o.delay || 0; if (G.acts.length > 190) G.acts.shift(); G.acts.push(o); return o; }
  const spr = (c, s, x, y, rot, al, fx) => { c.save(); c.globalAlpha = al === undefined ? 1 : al; c.translate(R(x), R(y)); if (rot) c.rotate(rot); if (fx) c.scale(-1, 1); c.drawImage(s, -(s.width >> 1), -(s.height >> 1)); c.restore(); };
  /* 擲出去、停一下、再飛回手上：杜拉漢的頭、貝武夫的劍 */
  function boomerang(b, o) {
    const x0 = b.x, y0 = b.y, cs = Math.cos(o.ang), sn = Math.sin(o.ang), T = o.out + o.hang + o.back; b.noWep = G.t + (o.delay || 0) + T; let px0 = 0;
    act({ x: x0, y: y0, delay: o.delay, dur: T, upd(a, dt) { const s = a.t; let d; if (s < o.out) d = o.len * easeO(s / o.out); else if (s < o.out + o.hang) d = o.len; else d = o.len * (1 - easeI((s - o.out - o.hang) / o.back)); const hx = b.dead ? x0 : b.x, hy = b.dead ? y0 : b.y, k = d / o.len; a.x = hx + (x0 + cs * o.len - hx) * k; a.y = hy + (y0 + sn * o.len - hy) * k; a.spd = Math.abs(d - px0) / Math.max(dt, 0.001); px0 = d; if (Math.random() < 0.7) o.trail(a.x + rand(-8, 8), a.y + rand(-8, 8)); },
      draw(c, k, a) { const [X, Y] = P2(a.x, a.y, 44), sh = P2(a.x, a.y); c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(sh[0], sh[1], 9, 4, 0, 0, TAU); c.fill(); const sp = G.t * (o.spin || 24); for (const [q, al] of [[0.16, 0.25], [0.08, 0.45]]) spr(c, o.spr, X, Y, sp - q * (o.spin || 24) * 0.35, al); spr(c, o.spr, X, Y, sp, 1); } });
  }
  /* 從天上掉下來的東西，剛好在預警結束時落地；標槍會插在地上 */
  function drop(t, kind, o) {
    o = o || {}; const T = o.T || 0.42, E = o.E, from = o.from; act({ x: t.x, y: t.y, delay: Math.max(0, t.delay - T), dur: T + (kind === 'spear' ? 0.9 : 0), draw(c, k, a) {
      if (t.cancel && !t.done) return; const u = Math.min(1, a.t / T), z = (from ? from.z : 640) * (1 - u * u), sx = from ? (from.x - t.x) * (1 - u) : o.dx ? o.dx * (1 - u) : 0, sy = from ? (from.y - t.y) * (1 - u) : 0, [X, Y] = P2(t.x + sx, t.y + sy, z);
      if (kind === 'spear') { const J = o.big ? PB.wep.JAVELIN : PB.wep.JAVELIN, land = a.t > T; c.globalAlpha = land ? Math.min(1, (a.dur - a.t) * 4) : 1; spr(c, J, X, Y - 30 + (land ? 8 + Math.sin(a.t * 60) * Math.max(0, 1.2 - (a.t - T) * 6) : 0), Math.PI, c.globalAlpha); if (!land) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; px(c, X - 1, Y - 130, 2, 90, o.col || '#8ef0a0'); c.globalCompositeOperation = 'source-over'; } }
      else { const r = o.r || 6; c.globalCompositeOperation = 'lighter'; for (let i = 1; i < 9; i++) { c.globalAlpha = 0.6 * (1 - i / 9); const w = Math.max(1, r * 2 * (1 - i / 10)); px(c, X - w / 2 + Math.sin(G.t * 30 + i) * 1.5 + sx * PX.K * 0.05 * i, Y - i * 6 - w / 2, w, w, i < 3 ? E.core : E.glow); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; rock(c, X, Y, r, E, G.t * 9); }
    } });
  }
  function rock(c, X, Y, r, E, sp) {                          // 一塊石頭：八角形，左上亮、右下暗
    for (let j = -r - 1; j <= r + 1; j++) { const hw = R(Math.sqrt(Math.max(0, (r + 1) * (r + 1) - j * j)) * (0.92 + 0.12 * Math.sin(j * 1.9 + Math.floor(sp || 0)))); if (hw < 1) continue; px(c, X - hw, Y + j, hw * 2 + 1, 1, OUT); if (Math.abs(j) <= r) { px(c, X - hw + 1, Y + j, Math.max(1, hw * 2 - 1), 1, E.rock[0]); px(c, X - hw + 1, Y + j, Math.max(1, R(hw * (j < 0 ? 1.1 : 0.5))), 1, E.rock[2]); if (j > 0) px(c, X + R(hw * 0.2), Y + j, Math.max(1, R(hw * 0.8) - 1), 1, E.rock[1]); } }
  }
  /* 沿著一條直線呼嘯而過的隊伍：在預警引爆那一刻剛好通過中點 */
  function parade(t, o) {
    t.prop = true;                                           // 有實體的東西衝過去，就不用再疊一道白光
    const cs = Math.cos(t.ang), sn = Math.sin(t.ang), mx = t.x + cs * t.len / 2, my = t.y + sn * t.len / 2, V = o.v || 2300, half = 0.46; let last = 0;
    act({ x: mx, y: my, delay: Math.max(0, t.delay - half), dur: half * 2, upd(a, dt) { const d = (a.t - half) * V; a.x = mx + cs * d; a.y = my + sn * d; last += dt; if (last > 0.025) { last = 0; for (let i = 0; i < 2; i++) puff(a.x + rand(-30, 30), a.y + rand(-t.w * 0.3, t.w * 0.3), 4, -cs * 90, -sn * 90, rand(20, 90), rand(3, 7), o.dust || '#8a92a0', 0.5); if (o.trail) o.trail(a.x, a.y); } }, draw(c, k, a) { o.draw(c, a, cs < 0, cs, sn); } });
    after(Math.max(0, t.delay - 0.3), () => { Sfx.play('gallop'); });
  }
  const coachSpr = (() => { let s; return () => s || (s = PB.make(92, 74, q => { q.p([[-30, -20], [26, -20], [30, -48], [22, -56], [-24, -56], [-32, -46]], '#1c1a26').p([[-26, -56], [24, -56], [18, -62], [-20, -62]], '#2c2838').r(-18, -48, 14, 14, '#4fd46a').r(4, -48, 14, 14, '#4fd46a').r(-12, -48, 1, 14, '#1c1a26').r(10, -48, 1, 14, '#1c1a26').l(-30, -24, 28, -24, '#5a4f78').l(-31, -46, 30, -46, '#5a4f78').r(26, -34, 18, 3, '#2c2838').r(-30, -66, 3, 12, '#e8e2d0').r(24, -66, 3, 12, '#e8e2d0').e(-28, -68, 3, 4, '#e8e2d0').e(26, -68, 3, 4, '#e8e2d0'); }, q => { for (const X of [-20, 16]) { q.e(X, -10, 10, 10, '#0e0c14').e(X, -10, 7, 7, '#3a3450').e(X, -10, 5, 5, '#0e0c14').l(X - 7, -10, X + 7, -10, '#9a8ab4').l(X, -17, X, -3, '#9a8ab4').d(X, -10, '#8dff9a'); } })); })();
  const coach = t => parade(t, { v: 2500, dust: '#5a7a62', trail: (x, y) => bit({ k: 'ember', x, y: y + rand(-20, 20), z: 6, vz: rand(40, 160), g: -40, dr: 1, s: 2, col: pick(['#4fd46a', '#8dff9a', '#e8ffd8']), l: rand(0.4, 0.9), p: 1 }), draw(c, a, fl, cs, sn) {
    const f = Math.floor(G.t * 18) % 4, K = PX.K, H = PB.horseSpr(f), C = coachSpr(); c.globalAlpha = 0.92; for (const [d, s, bob] of [[-120, C, f & 1], [70, H, 0], [150, PB.horseSpr((f + 2) % 4), 0]]) { const [X, Y] = P2(a.x + cs * d, a.y + sn * d); c.save(); c.translate(X, Y - bob); if (fl) c.scale(-1, 1); c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(0, 0, 26, 7, 0, 0, TAU); c.fill(); c.drawImage(s, -(s.width >> 1), -s.height + 5); c.restore(); } c.globalAlpha = 1; } });
  const riders = t => parade(t, { v: 2300, dust: '#d8c8f4', trail: (x, y) => bit({ k: 'petal', x: x + rand(-20, 20), y: y + rand(-20, 20), z: rand(10, 60), vz: rand(20, 90), g: 60, dr: 2, s: 2, col: pick(['#c9a8ff', '#ffffff', '#ffd0f0']), l: rand(0.6, 1.2), p: rand(9) }), draw(c, a, fl, cs, sn) {
    for (let i = 0; i < 4; i++) { const f = Math.floor(G.t * 14 + i) % 2, s = PX.sprite('stag', 2 + f) || PX.sprite('stag', 0), d = 110 - i * 78, sd = i % 2 ? 14 : -14, [X, Y] = P2(a.x + cs * d - sn * sd, a.y + sn * d + cs * sd, 8 + Math.abs(Math.sin(G.t * 16 + i)) * 14); c.save(); c.translate(X, Y); c.scale(fl ? -1.6 : 1.6, 1.6); c.globalAlpha = 0.85; c.drawImage(s, -(s.width >> 1), -s.height); c.restore(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25; c.fillStyle = '#c9a8ff'; c.beginPath(); c.arc(X, Y - 14, 17, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; } c.globalAlpha = 1; } });
  /* 海潮：一道橫著推過來的浪牆 */
  function tide(t) {
    t.prop = true;
    const cs = Math.cos(t.ang), sn = Math.sin(t.ang), mx = t.x + cs * t.len / 2, my = t.y + sn * t.len / 2, half = 0.62, V = 1500, n = Math.max(7, R(t.w * PX.K / 5));
    for (let j = 0; j < n; j++) { const off = ((j + 0.5) / n - 0.5) * t.w, ph = Math.random() * 9; act({ x: mx, y: my, delay: Math.max(0, t.delay - half), dur: half * 2, upd(a) { const d = (a.t - half) * V + Math.sin(j * 1.3) * 16; a.x = mx + cs * d - sn * off; a.y = my + sn * d + cs * off; if (Math.random() < 0.16) bit({ k: 'drop', x: a.x, y: a.y, z: 60, vx: cs * 200, vy: sn * 200, vz: rand(60, 260), g: 900, s: 2, col: '#ffffff', l: 0.7 }); },
      draw(c, k, a) { const h = 26 + Math.sin(G.t * 11 + ph) * 4, env = Math.min(1, k * 5, (1 - k) * 5); for (let q = 0; q < 4; q++) { const [X, Y] = P2(a.x - cs * q * 26, a.y - sn * q * 26), H = R(h * env * (1 - q * 0.24)); px(c, X - 4, Y - H, 8, H, ['#5fc4d4', '#3f9cb0', '#2f7a90', '#245c70'][q]); if (q === 0) { px(c, X - 4, Y - H - 2, 8, 4, '#ffffff'); px(c, X - 3 + R(Math.sin(G.t * 20 + ph) * 2), Y - H * 0.6, 2, 2, '#dffaff'); } } } }); }
    after(Math.max(0, t.delay - 0.5), () => Sfx.play('splash'));
  }
  /* 幻影：留在原地的半透明人影（預言看見的未來、仙宮的舞伴） */
  function ghost(kind, x, y, dur, col, o) {
    o = o || {}; act({ x, y, dur, delay: o.delay, draw(c, k, a) { const f = Math.floor(G.t * (o.fps || 6) + (o.i || 0)) % 2, s = PX.sprite(kind, f) || PX.sprite('cael', 0); if (!s) return; const [X, Y] = P2(x, y, 4 + Math.sin(G.t * 4 + (o.i || 0)) * 5), al = Math.min(1, k * 6, (1 - k) * 5) * (0.82 + 0.12 * Math.sin(G.t * 12)), sc = o.s || 1; c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * 0.16; c.fillStyle = col; c.beginPath(); c.ellipse(X, Y - 10 * sc, 9 * sc, 14 * sc, 0, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; c.save(); c.translate(X, Y); c.scale((Math.floor(G.t * 3 + (o.i || 0)) % 2 && o.turn ? -1 : 1) * sc, sc); c.globalAlpha = al; c.drawImage(tint(s, kind + f, col), -(s.width >> 1), -s.height); c.restore(); c.globalAlpha = 1; } });
  }
  const tints = {}; function tint(s, key, col) { const id = key + col; if (tints[id]) return tints[id]; const c = mk(s.width, s.height), x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.42; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return tints[id] = c; }
  /* 蘑菇圈 */
  function shrooms(x, y, r, dur, n) { for (let i = 0; i < n; i++) { const a = i / n * TAU, X0 = x + Math.cos(a) * r, Y0 = y + Math.sin(a) * r, h = 5 + (i % 3) * 2, red = i % 2; act({ x: X0, y: Y0, delay: i * 0.012, dur, draw(c, k) { const up = Math.min(1, k * 8, (1 - k) * 8), H = R(h * up), [X, Y] = P2(X0, Y0); if (H < 1) return; px(c, X - 1, Y - H, 3, H, '#f0e4cc'); px(c, X - 4, Y - H - 3, 9, 4, OUT); px(c, X - 3, Y - H - 3, 7, 3, red ? '#e0586a' : '#b88aff'); px(c, X - 2, Y - H - 4, 5, 1, red ? '#ff9aa8' : '#e0c8ff'); px(c, X - 1, Y - H - 2, 1, 1, '#ffffff'); px(c, X + 2, Y - H - 2, 1, 1, '#ffffff'); } }); } }
  /* 亡者之手：從地裡伸出來往上抓 */
  const handSpr = (() => { let s; return () => s || (s = PB.make(34, 46, q => { q.r(-4, -18, 8, 20, '#7ac08a').p([[-8, -26], [8, -26], [6, -16], [-6, -16]], '#9fe0a8'); for (const [x, y, x1, y1] of [[-7, -25, -11, -34], [-3, -26, -4, -38], [2, -26, 3, -39], [6, -25, 9, -35], [-8, -20, -14, -24]]) q.l(x, y, x1, y1, '#bff5c0', 3).d(x1, y1 - 1, '#ffffff'); q.l(-2, -14, -2, -2, '#4a8a5a').l(2, -14, 2, -2, '#4a8a5a'); })); })();
  function hand(t) { act({ x: t.x, y: t.y + 6, delay: Math.max(0, t.delay - 0.12), dur: 0.8, draw(c, k) { const s = handSpr(), up = k < 0.2 ? easeO(k / 0.2) : k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1, h = Math.max(1, R(s.height * up)); for (const [dx, dy, sc] of [[0, 0, 1], [-34, 12, 0], [36, 8, 0]]) { const [X, Y] = P2(t.x + dx, t.y + dy + 6), hh = sc ? h : R(h * 0.7); c.drawImage(s, 0, 0, s.width, hh, X - 17, Y - hh, s.width, hh); } } }); }
  /* 骨鞭：一節節脊骨從手裡甩出去，掃過整個扇形 */
  function whip(t, sd) { act({ x: t.x, y: t.y + 30, delay: Math.max(0, t.delay - 0.1), dur: 0.34, draw(c, k) { const n = 17, a1 = t.ang - sd * t.half + sd * t.half * 2 * easeO(k), L = t.r * Math.min(1, 0.45 + k * 1.6) * (k > 0.8 ? 1 - (k - 0.8) * 3 : 1); for (let i = 1; i <= n; i++) { const u = i / n, a = a1 - sd * (1 - easeO(k)) * u * u * 1.2, [X, Y] = P2(t.x + Math.cos(a) * L * u, t.y + Math.sin(a) * L * u, 105 * (1 - u) * (1 - u) + 8), w = i % 2 ? 4 : 3; px(c, X - w / 2 - 1, Y - 3, w + 2, 5, OUT); px(c, X - w / 2, Y - 2, w, 3, '#efe8d4'); if (i % 2) px(c, X, Y - 4, 1, 2, '#8dff9a'); if (i === n) { px(c, X - 3, Y - 4, 7, 7, OUT); px(c, X - 2, Y - 3, 5, 5, '#cdd6b8'); px(c, X - 1, Y - 2, 1, 2, '#2f9a46'); px(c, X + 1, Y - 2, 1, 2, '#2f9a46'); } } } }); }
  /* 火龍甩尾：尾巴繞著身體掃一整圈 */
  function tailSweep(b, t, sd) { const T = 0.42; act({ x: b.x, y: b.y, delay: Math.max(0, t.delay - 0.16), dur: T, upd(a) { a.ang = Math.PI * (sd > 0 ? 1 : 0) + sd * easeO(a.t / T) * TAU * 1.05; a.y = b.y + Math.sin(a.ang) * 40; const d = t.r * 0.9; if (Math.random() < 0.8) puff(b.x + Math.cos(a.ang) * d, b.y + Math.sin(a.ang) * d, 4, 0, 0, rand(20, 80), rand(4, 8), '#a88a72', 0.5); }, draw(c, k, a) { const n = 13; for (let i = 2; i <= n; i++) { const u = i / n, an = a.ang - sd * u * u * 1.15, d = t.r * 0.95 * u, [X, Y] = P2(b.x + Math.cos(an) * d, b.y + Math.sin(an) * d, 26 * (1 - u) + 6), r = Math.max(2, R(9 * (1 - u * 0.75))); px(c, X - r - 1, Y - r, r * 2 + 2, r * 2 + 1, OUT); px(c, X - r, Y - r, r * 2, r * 2 - 1, i % 2 ? '#a8281c' : '#8a1e18'); px(c, X - r, Y - r, r * 2, 2, '#e0563a'); if (i % 2 === 0) px(c, X - 1, Y - r - 3, 2, 3, '#e8dcc0'); if (i === n) { px(c, X - 6, Y - 5, 12, 9, OUT); px(c, X - 5, Y - 4, 10, 7, '#e0563a'); } } } }); }
  /* 邪眼的光：從眼睛射出，隨目光一路掃過去 */
  function gazeBeam(b, a0, step, n, dt, wait, col) { act({ x: b.x, y: b.y + 40, delay: wait - 0.06, dur: dt * (n - 1) + 0.22, draw(c, k, a) { if (b.dead) return; const an = a0 + step * clamp((a.t - 0.06) / dt, 0, n - 1), [X0, Y0] = P2(b.x, b.y, 200), L = 900, [X1, Y1] = P2(b.x + Math.cos(an) * L, b.y + Math.sin(an) * L), [Xm, Ym] = P2(b.x + Math.cos(an) * 60, b.y + Math.sin(an) * 60), fl = 1 + Math.sin(G.t * 60) * 0.25; c.globalCompositeOperation = 'lighter'; c.lineCap = 'butt'; for (const [w, cl, al] of [[15, col, 0.4], [8, '#ffb04a', 0.7], [3, '#ffffff', 1]]) { c.globalAlpha = al; c.strokeStyle = cl; c.lineWidth = w * fl; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(Xm, Ym); c.lineTo(X1, Y1); c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 2; i++) { const d = rand(80, L * 0.7); bit({ k: 'ember', x: b.x + Math.cos(an) * d, y: b.y + Math.sin(an) * d, z: 4, vz: rand(80, 260), g: 200, dr: 1, s: 2, col: pick(['#ffb04a', '#ff6a2a', '#ffffff']), l: rand(0.3, 0.8), p: 1 }); } } }); }
  /* 浮在半空、瞄準中間、再一起射進去的標槍 */
  function aimSpear(t) { const cs = Math.cos(t.ang), sn = Math.sin(t.ang), rot = t.ang + Math.PI / 2; act({ x: t.x, y: t.y, dur: t.delay + 0.75, upd(a) { const u = (a.t - t.delay + 0.13) / 0.13; a.d = u <= 0 ? -10 * Math.min(1, a.t * 3) : t.len * Math.min(1, u) * 0.92; a.x = t.x + cs * a.d; a.y = t.y + sn * a.d; }, draw(c, k, a) { if (t.cancel) return; const wait = a.t < t.delay - 0.13, stuck = a.t > t.delay, al = Math.min(1, a.t * 5, (a.dur - a.t) * 5), [X, Y] = P2(a.x, a.y, stuck ? 10 : 30); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * 0.35; c.fillStyle = '#8ef0a0'; c.beginPath(); c.arc(X, Y, wait ? 9 : 6, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; spr(c, PB.wep.JAVELIN, X + (wait ? Math.sin(G.t * 50) * 0.8 : 0), Y, rot, al); } }); }
  const stuckSpear = (x, y, ang, delay, dur) => act({ x, y, delay, dur, draw(c, k) { const [X, Y] = P2(x, y, 14), sh = k > 0.5 ? Math.sin(G.t * 90) * 1.2 : 0; spr(c, PB.wep.JAVELIN, X - Math.cos(ang) * 12 + sh, Y - Math.sin(ang) * 12 - 10, ang + Math.PI / 2 + (Math.cos(ang) >= 0 ? 0.5 : -0.5), 1); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 + k * 0.5; c.fillStyle = '#8ef0a0'; c.beginPath(); c.arc(X, Y, 4 + k * 8, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; } });
  /* 一束標槍拋上天空 */
  function volleyUp(b, n, col) { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 16; act({ x: b.x + o, y: b.y + 8, delay: i * 0.015, dur: 0.42, draw(c, k) { const [X, Y] = P2(b.x + o * (1 + k * 3), b.y, 120 + k * k * 900 + k * 260); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4; px(c, X - 1, Y + 20, 2, 46, col); c.globalCompositeOperation = 'source-over'; spr(c, PB.wep.JAVELIN, X, Y, o * 0.004, 1); } }); } }
  /* 化成一群蝴蝶（或玻璃碎片、海霧）從這裡飛到那裡再聚回來 */
  function morph(kind, x0, y0, x1, y1, dur) {
    for (let i = 0, n = kind === 'mist' ? 14 : 20; i < n; i++) { const a = rand(TAU), r = rand(20, 90), h = rand(20, 190), dl = rand(0, 0.12), cv0 = rand(-120, 120), dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, col = pick(kind === 'fly' ? ['#ffb8e6', '#c9a8ff', '#9ff5d0', '#ffe08a'] : kind === 'glass' ? ['#dff4ff', '#a8d8f4', '#ffb08a'] : ['#8fd8dc', '#c8f0f0', '#5fa8b0']);
      act({ x: x0, y: y0, delay: dl, dur: dur - dl, upd(q) { const k = q.t / q.dur, e = k * k * (3 - 2 * k), w = Math.sin(k * Math.PI); q.x = x0 + dx * e - dy / d * cv0 * w + Math.cos(a + k * 5) * r * w; q.y = y0 + dy * e + dx / d * cv0 * w + Math.sin(a + k * 5) * r * w; q.z = h * (0.5 + 0.5 * Math.abs(1 - 2 * k)) + 20; }, draw(c, k, q) { if (q.z === undefined) return; const [X, Y] = P2(q.x, q.y, q.z); if (kind === 'fly') { const o = Math.floor(G.t * 16 + i) % 2; px(c, X - (o ? 3 : 1), Y - 1, o ? 3 : 1, 3, col); px(c, X + 1, Y - 1, o ? 3 : 1, 3, col); px(c, X, Y - 1, 1, 3, OUT); } else if (kind === 'glass') { const s = 2 + i % 3; px(c, X, Y, s, s + 1, col); if ((Math.floor(G.t * 20) + i) % 4 === 0) px(c, X, Y, 2, 2, '#ffffff'); } else { c.globalAlpha = 0.5; const s = 6 + i % 5; px(c, X - s / 2, Y - s / 2, s, s, col); c.globalAlpha = 1; } } }); }
  }
  /* 從地上扳起來、舉過頭的大石頭（之後由 lob 接手飛出去） */
  function lift(b, dur, r, E) { act({ x: b.x, y: b.y + 2, dur, draw(c, k) { if (b.dead) return; const u = easeO(clamp((k - 0.25) / 0.55, 0, 1)), [X, Y] = P2(b.x + Math.cos(b.facing) * 34 * (1 - u), b.y, 6 + u * 214 + (k < 0.25 ? Math.sin(G.t * 60) * 3 : 0)); rock(c, X, Y, r, E, 3); if (u > 0.05 && u < 0.6 && Math.random() < 0.6) bit({ k: 'rock', x: b.x + rand(-26, 26), y: b.y + 4, z: u * 180, vz: 0, g: 900, s: 2, col: pick(E.rock), l: 0.7 }); } }); }
  const boulderDraw = (E, r) => (c, x, y, k) => rock(c, x, y, r, E, k * 14);

  /* ---------- 撞牆 ---------- */
  function crash(e) {
    const E = elOf(e), a = Math.atan2(e.dy || 0, e.dx || 1), p = e.boss ? 1 : 0.6, x = e.x + Math.cos(a) * e.r, y = e.y + Math.sin(a) * e.r; debris(x, y, 20 * p, { rock: ['#7a7488', '#4a4458', '#9a94a8'] }, 1, a + Math.PI, 1.2); for (let i = 0; i < 9; i++) puff(x, y, rand(4, 60), rand(-120, 120), rand(-120, 120), rand(10, 90), rand(5, 10), '#b8b0c0', rand(0.4, 0.8)); extra(x, y, 40, 8 * p, E); hitstop(0.05 * p); shake(14 * p); kick(a, 11 * p); zoom(0.022 * p, 0.25); Sfx.play('crash'); e.pulse = G.t;
  }
  /* ---------- 起飛、拍翅、俯衝時地上的風 ---------- */
  function flap(b, p) { const E = elOf(b), z = b.z || 0, k = clamp(1 - z / 320, 0, 1) * (p || 1); Sfx.play('flap'); if (k < 0.4) return; dustWave(b.x, b.y, 170 * k + 60, { dust: '#c8b8a0' }, 0.45); for (let i = 0; i < 8 * k; i++) { const a = rand(TAU); bit({ k: 'ember', x: b.x + Math.cos(a) * 60, y: b.y + Math.sin(a) * 60, z: 6, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, vz: rand(20, 120), g: 60, dr: 2, s: 1, col: E.glow, l: 0.7, p: 1 }); } }
  function fireTrail(b) { for (let i = 0; i < 3; i++) bit({ k: 'fire', x: b.x + rand(-24, 24), y: b.y + rand(-14, 14), z: Math.max(4, (b.z || 0) + rand(10, 90)), vx: rand(-30, 30), vy: rand(-30, 30), vz: rand(-10, 60), g: -60, dr: 1, s: rand(4, 9), col: '', l: rand(0.3, 0.6) }); }

  /* ---------- 招式名稱：出現在血條下方 ---------- */
  function name(b, txt) { if (!txt) return; G.mvName = { txt, t: 0, dur: 1.5, col: b.mini ? b.mini.color : elOf(b).glow }; }
  function drawName(c, x, y, u) { const m = G.mvName; if (!m || m.t > m.dur) return; const k = Math.min(1, m.t * 7), a = Math.min(1, m.t * 8, (m.dur - m.t) * 4), w = 74 * u * easeO(k); c.save(); c.globalAlpha = a; c.fillStyle = m.col; c.fillRect(x - w, y + 11 * u, w * 2, 1.5 * u); c.globalAlpha = a * 0.35; c.fillRect(x - w * 0.6, y + 13.5 * u, w * 1.2, 1 * u); c.globalAlpha = a; text(c, m.txt, x + (1 - easeO(k)) * 26 * u, y, 15 * u, '#fff4dc', 'center', 900); c.restore(); }

  /* ---------- 每格更新：蓄力、咆哮、碎片 ---------- */
  function update(dt) {
    if (G.mvName) G.mvName.t += dt;
    for (const e of G.enemies) {
      if (e.dead || e.state !== 'active' || !(e.boss || e.mini) || e.passive) continue; const E = elOf(e), an = e.anim || '', p = e.boss ? 1 : 0.6;
      if (an !== e._fan) { e._fan = an; e._fat = 0; if (an === 'roar') { for (let i = 0; i < 3; i++) act({ x: e.x, y: e.y - 500, delay: i * 0.13, dur: 0.6, draw(c, k) { const r = (50 + 420 * easeO(k)) * PX.K * p, [X, Y] = P2(e.x, e.y, (e.z || 0) + 90 * p), n = 60; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7 * (1 - k); for (let j = 0; j < n; j++) { const a = j / n * TAU, q = r + Math.sin(j * 3 + G.t * 40) * 2; px(c, X + Math.cos(a) * q, Y + Math.sin(a) * q * 0.8, 2, 2, j % 3 ? E.glow : E.core); } c.globalCompositeOperation = 'source-over'; } }); dustWave(e.x, e.y, 210 * p, E, 0.6); zoom(0.02 * p, 0.5); G.shakeAmt = Math.max(G.shakeAmt, 5 * p * (SAVE.shake === undefined ? 1 : SAVE.shake)); } }
      e._fat += dt;
      if (an === 'windup' && !(e.z > 20)) {                   // 蓄力：光點往武器尖端吸、腳邊碎石慢慢浮起、地面微微顫動
        e._fq = (e._fq || 0) + dt * (e.act === 'dash' ? 10 : 34) * p; while (e._fq > 1) { e._fq--; if (e.act !== 'dash' && e._tip) bit({ k: 'mote', e, a: rand(TAU), R: rand(26, 58) * p, l: rand(0.28, 0.45), col: Math.random() < 0.4 ? E.core : E.glow, s: 1 + (Math.random() < 0.4) }); if (e.act === 'slam' && Math.random() < 0.55) { const a = rand(TAU), d = e.r * rand(0.8, 3); bit({ k: 'lift', e, x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, z: 0, vz: rand(26, 74), g: 0, s: 2 + (Math.random() < 0.3), col: pick(E.rock), l: 1.4 }); } }
        if (e.act === 'slam' && e.boss) G.shakeAmt = Math.max(G.shakeAmt, Math.min(1.6, e._fat * 2.4) * (SAVE.shake === undefined ? 1 : SAVE.shake));
      }
      if (e._pu !== e.pulse && e.pulse) { e._pu = e.pulse; for (const q of G.bits) if (q.k === 'lift' && q.e === e) { const a = Math.atan2(q.y - e.y, q.x - e.x); q.k = 'rock'; q.vx = Math.cos(a) * rand(160, 420); q.vy = Math.sin(a) * rand(160, 420); q.vz = rand(140, 380); q.g = 1300; q.t = 0; q.l = rand(0.7, 1.3); } }
      if (an === 'tired' && Math.random() < dt * 5) puff(e.x + Math.cos(e.facing) * 26, e.y, 130 * p, Math.cos(e.facing) * 60, 0, 40, rand(3, 6), '#e8e4f0', 0.8);   // 喘氣
    }
    for (const b of G.bits) { b.t += dt; if (b.k === 'mote') continue; if (b.dr) { const f = Math.exp(-b.dr * dt); b.vx *= f; b.vy *= f; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= (b.g || 0) * dt; if (b.z < 0) { b.z = 0; if (b.k === 'rock' || b.k === 'glass') { b.vz = b.vz < -160 ? -b.vz * 0.32 : 0; b.vx *= 0.45; b.vy *= 0.45; } else if (b.k === 'drop') b.t = 99; else { b.vz = 0; b.vx *= 0.3; b.vy *= 0.3; } } }
    G.bits = G.bits.filter(b => b.t < b.l);
    for (const a of G.acts) { if (a.delay > 0) { a.delay -= dt; if (a.delay > 0) continue; a.t = -a.delay; a.delay = 0; } else a.t += dt; if (a.upd) a.upd(a, dt); } G.acts = G.acts.filter(a => a.t < a.dur);
    for (const s of G.scars) s.t += dt; G.scars = G.scars.filter(s => s.t < s.dur);
  }

  /* ---------- 繪製 ---------- */
  function ground(c) {
    for (const s of G.scars) { const [X, Y] = P2(s.x, s.y), fade = Math.min(1, (s.dur - s.t) / (s.dur * 0.45)), hot = Math.max(0, 1 - s.t / s.hot); c.save(); c.translate(X, Y); if (s.a) c.rotate(s.a); const grow = Math.min(1, s.t / 0.07 + 0.3); if (grow < 1) c.scale(grow, grow); c.globalAlpha = 0.85 * fade; c.drawImage(s.dk, -s.ox, -s.oy); if (hot > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = hot * (0.8 + 0.2 * Math.sin(G.t * 24)); c.drawImage(s.gl, -s.ox, -s.oy); if (hot > 0.7) c.drawImage(s.gl, -s.ox, -s.oy - 1); } c.restore(); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  function tall(c, list) {
    for (const a of G.acts) if (!(a.delay > 0)) list.push({ y: a.y + (a.yo || 0), f: () => a.draw(c, clamp(a.t / a.dur, 0, 1), a) });
    if (G.bits.length) { for (const b of G.bits) list.push({ y: b.k === 'mote' ? b.e.y + 600 : b.y + (b.z > 90 ? 60 : 0), f: () => drawBit(c, b) }); }
  }
  function drawBit(c, b) {
    const k = b.t / b.l;
    if (b.k === 'mote') { const tp = b.e._tip; if (!tp || b.e.dead) return; const r = b.R * Math.pow(1 - k, 1.5), a = b.a + k * 1.4, X = PX.ox + tp[0] + Math.cos(a) * r, Y = PX.oy + tp[1] + Math.sin(a) * r; c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, k * 3); px(c, X, Y, b.s, b.s, b.col); c.globalAlpha *= 0.4; px(c, X + Math.cos(a) * 3, Y + Math.sin(a) * 3, b.s, b.s, b.col); return; }
    const [X, Y] = P2(b.x, b.y, b.z);
    if (b.k === 'rock' || b.k === 'lift') { if (k > 0.75 && Math.floor(G.t * 24) % 2) return; if (b.z > 6) { c.fillStyle = 'rgba(0,0,0,0.25)'; const s = P2(b.x, b.y); c.fillRect(s[0] - 1, s[1], b.s, 1); } px(c, X - 1, Y - 1, b.s + 1, b.s + 1, OUT); px(c, X, Y - 1, b.s, b.s, b.col); px(c, X, Y - 1, Math.max(1, b.s - 1), 1, mixHex(b.col, '#ffffff', 0.35)); }
    else if (b.k === 'puff') { const s = R(b.s * (0.6 + k * 0.8)); c.globalAlpha = 0.6 * (1 - k); px(c, X - s / 2, Y - s / 2 - 1, s, s, b.col); px(c, X - s / 2 + 1, Y - s / 2 - 2, Math.max(1, s - 2), 1, b.col); }
    else if (b.k === 'petal') { c.globalAlpha = Math.min(1, (1 - k) * 3); const f = Math.floor(b.t * 8 + b.p) % 2; px(c, X + Math.sin(b.t * 4 + b.p) * 3, Y, f ? 3 : 2, f ? 1 : 2, b.col); }
    else if (b.k === 'fire') { const s = R(b.s * (1 - k * 0.6)); px(c, X - s / 2, Y - s / 2, s, s, k < 0.2 ? '#fff6c8' : k < 0.45 ? '#ffd040' : k < 0.75 ? '#ff7a1a' : '#a8281c'); }
    else if (b.k === 'streak') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - k; const v = Math.hypot(b.vx, b.vy) || 1; for (let i = 0; i < 5; i++) px(c, X - b.vx / v * i * 1.6, Y - b.vy / v * i * 1.6, 1, 1, b.col); }
    else if (b.k === 'glass') { c.globalAlpha = Math.min(1, (1 - k) * 3); px(c, X, Y, b.s, b.s + (Math.floor(b.t * 14 + b.p) % 2), Math.floor(b.t * 18 + b.p) % 5 === 0 ? '#ffffff' : b.col); }
    else if (b.k === 'drop') px(c, X, Y, 1 + (b.s > 1 && b.vz < 0 ? 0 : 1), b.s, b.col);
    else { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, (1 - k) * 2.5); px(c, X + (b.g < 100 ? Math.sin(b.t * 6 + b.p) * 1.5 : 0), Y, b.s, b.s, b.col); }
  }
  const reset = () => { G.acts = []; G.bits = []; G.scars = []; G.mvName = null; G.zoomFx = null; };
  return { impact, slam, act, bit, debris, extra, puff, scar, spike, dustWave, zoom, applyZoom, boomerang, drop, coach, riders, tide, ghost, shrooms, hand, whip, tailSweep, gazeBeam, aimSpear, stuckSpear, volleyUp, morph, lift, boulderDraw, crash, flap, fireTrail, name, drawName, update, ground, tall, reset, elOf, EL, warm };
})();
