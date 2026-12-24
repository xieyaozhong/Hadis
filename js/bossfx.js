'use strict';
/* ===== HADIS 彼世歸途 — 出招的因果 =====
   招式不能只有一圈預警和一道光：石頭要從地上扳起來、標槍要從天上掉下來、馬車要真的輾過去。
   - impact(tele)：預警引爆的瞬間呼叫，依形狀（圓、環、扇、直線）與首領的屬性讓地面裂開、岩刺竄起、碎石飛散、鏡頭受力
   - act({...})：有壽命的「道具」，跟角色一起依 y 排序；頭顱、飛劍、馬車、海浪、幻影都是它
   - update(dt)：蓄力時把光點往武器尖端吸、腳邊碎石浮起；咆哮時一圈圈震波
   全部畫在低解析度的底層，座標用世界單位 */
const BFX = (function () {
  const R = Math.round, FL = Math.floor, OUT = '#15101c', mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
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
  const LEAF = ['#7ac06a', '#3e8a3e', '#c8e88a'], MEL = {
    fachan: { rock: ['#6a7488', '#454e60', '#98a4b8'], dust: '#a8b0bc' }, glaistig: { sp: 'thorn', ex: 'petal', exc: LEAF, dust: '#b8d0a0' }, afanc: { rock: ['#3a5a5a', '#243c3c', '#6a9a94'], sp: 'water', ex: 'drop', dust: '#a8d8d0' }, aillen: { rock: ['#5a3428', '#33190f', '#7a4a34'], sp: 'flame', ex: 'ember' },
    twrch: { rock: ['#5a4236', '#3a2820', '#8a6a54'], dust: '#b89a7a', ex: 'ember' }, carman: { rock: ['#4a4052', '#2e2636', '#7a6e86'], dust: '#a89ab0', sp: 'thorn', ex: 'ember', th: ['#5a4a5e', '#8a7a90', '#d8cce0', '#c08aff'] }, scathach: { rock: ['#5a4a50', '#3a2c32', '#8a7478'], ex: 'spark' }, roth: { sp: 'flame', ex: 'spark', rock: ['#5a4a3a', '#3a2e24', '#c9973a'] },
    muirdris: { rock: ['#3a6a72', '#24484f', '#6fb0b8'], sp: 'water', ex: 'drop', dust: '#a8d8dc' }, greenknight: { sp: 'thorn', ex: 'petal', exc: ['#3a8a3a', '#7ad07a', '#c03a3a'], dust: '#a8c8a0', th: ['#2a6a2a', '#5aa84a', '#d8f0c0', '#ff4a4a'] }, fintan: { rock: ['#8a7a5a', '#5e5038', '#c8b48a'], ex: 'petal', exc: ['#c8a070', '#6a4a2a', '#f0e0c0'], dust: '#d8ccb0' }, bricriu: { rock: ['#5a3a6a', '#38224a', '#8a62a0'], sp: 'flame', ex: 'petal', exc: ['#c0304a', '#e8b030', '#7a3ab0', '#2a8a7a'] },
    mimic: { ex: 'gold' }, bard: { ex: 'spark' }, smith: { rock: ['#5a5a66', '#3a3a44', '#8a8a98'], ex: 'ember', glow: '#ff8a2a', core: '#ffe08a' }, pilgrim: { sp: 'flame', ex: 'ember', core: '#ffffff' }, seer: { sp: 'flame', ex: 'petal', exc: ['#1a1424', '#3a2e4a', '#c9a8ff'] }, ranger: { sp: 'thorn', ex: 'petal', exc: LEAF }, pucabeast: { rock: ['#4a4252', '#2c2634', '#d8a83a'], ex: 'gold' }
  };
  /* 一般小怪的地面反應：比首領輕很多，但每一種的碎屑不同 */
  const EL_FOE = {
    sluagh: { rock: ['#3d6f66', '#24443f', '#8fb8a8'], dust: '#9cc4b4', glow: '#5fe0c0', core: '#dffff4', sp: 'flame', ex: 'ember' }, hound: { ex: 'petal', exc: ['#ffffff', '#d8d2c4', '#d42a24'], dust: '#d8d0c0' }, hunter: { ex: 'petal', exc: ['#8a6a3a', '#d8c89a', '#35543c'] },
    bogman: { rock: ['#5a3f28', '#3a2818', '#7a5a3a'], dust: '#6a5a3a', glow: '#8ab04a', core: '#d8e8a0', ex: 'petal', exc: ['#5a3f28', '#3f5a2a', '#7a8a3a'] }, fomor: { rock: ['#6a7a80', '#46545a', '#98a8ae'], dust: '#a8b8b8' }, banshee: { glow: '#c77dff', core: '#f4e4ff', sp: 'flame', ex: 'ember', dust: '#c8c0d8' }, darkman: { glow: '#8a5ad8', core: '#e0d0ff', sp: 'flame', ex: 'petal', exc: ['#1c1628', '#3a2a5a', '#6a4aa0'], dust: '#6a5a8a' },
    stag: { sp: 'thorn', ex: 'petal', exc: ['#ffffff', '#ffd0e0', '#8fd07a'], dust: '#e8e4d8', glow: '#bfffd0' }, elf: { sp: 'thorn', ex: 'petal', exc: LEAF, dust: '#cfe8c8', glow: '#9ff5d0' }, lepre: { ex: 'gold', glow: '#ffd76a' }, raider: { rock: ['#7a6a58', '#4e4438', '#a89880'], ex: 'spark' }, bull: { rock: ['#7a5a40', '#4e3828', '#a8845e'], dust: '#c8a888' },
    druid: { sp: 'thorn', ex: 'petal', exc: LEAF, dust: '#b8c8a0', glow: '#9be86b' }, ogham: { rock: ['#76828a', '#4a545c', '#a8b4bc'], glow: '#9fb4ff', core: '#eef2ff' }, redcap: { ex: 'petal', exc: ['#b81c1c', '#7a1010', '#e04040'], dust: '#a89878' }, wisp: { glow: '#9ff5ff', core: '#ffffff', sp: 'flame', ex: 'ember' }, catsith: { glow: '#b8ff5a', core: '#f4ffd8', ex: 'petal', exc: ['#1c1a24', '#34303f', '#b8ff5a'] },
    kelpie: { sp: 'water', ex: 'drop', rock: ['#2f5a5e', '#1c383c', '#7fe0c8'], dust: '#a8d8d0', glow: '#7fe0c8' }, ember: { sp: 'flame', ex: 'ember', rock: ['#4a2014', '#2a100a', '#7a3a24'], dust: '#8a6a5a', glow: '#ff7a1a', core: '#ffe08a' }, selkie: { sp: 'water', ex: 'drop', dust: '#c8dce0', glow: '#9fd8e8', core: '#ffffff', rock: ['#5a6e7c', '#3e505c', '#8aa0ac'] }, shaman: { glow: '#8fe6d6', core: '#eafff8', ex: 'petal', exc: ['#e8e0c8', '#8fe6d6', '#4a3a6a'], rock: ['#7a6a58', '#4e4438', '#e8e0c8'], dust: '#a8a0b8' }
  };
  const MINI_EL = {}, BASE = { rock: ['#7a7468', '#4e4a42', '#9a9484'], dust: '#b8a888', glow: '#ffb060', core: '#fff0d0', sp: 'rock', ex: 'spark' };
  for (const k in EL_FOE) EL_FOE[k] = Object.assign({}, BASE, EL_FOE[k]);
  const elOf = e => !e ? BASE : e.mini ? MINI_EL[e.mini.id] || (MINI_EL[e.mini.id] = Object.assign({}, BASE, { glow: e.mini.color, core: mixHex(e.mini.color, '#ffffff', 0.7) }, MEL[e.mini.id])) : EL[e.kind] || EL_FOE[e.kind] || BASE;

  /* ---------- 小碎片 ---------- */
  function bit(o) { const a = G.bits; if (a.length > 340) a.splice(0, 20); o.t = 0; o.l = o.l || 0.8; o.z = o.z || 0; o.vx = o.vx || 0; o.vy = o.vy || 0; o.vz = o.vz || 0; a.push(o); return o; }
  const room4 = n => G.bits.length > 240 ? Math.ceil(n / 3) : n;
  function debris(x, y, n, E, pw, dir, spread) {             // 碎石：拋物線飛出、落地彈一下再停住
    for (let i = 0, m = room4(n); i < m; i++) { const a = dir === undefined ? rand(TAU) : dir + rand(-spread, spread), v = rand(60, 260) * pw, big = i % 4 === 0; bit({ k: 'rock', x: x + Math.cos(a) * 12, y: y + Math.sin(a) * 12, z: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(180, 520) * pw, g: 1300, s: big ? 4 : 2 + (i & 1), col: pick(E.rock), l: rand(0.9, 1.7) }); }
  }
  function extra(x, y, r, n, E) {                            // 屬性碎片：火星、花瓣、水花、玻璃、金屑
    for (let i = 0, m = room4(n); i < m; i++) { const a = rand(TAU), d = r * Math.sqrt(Math.random()), v = rand(30, 170), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d;
      if (E.ex === 'petal') bit({ k: 'petal', x: X, y: Y, z: rand(4, 30), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(120, 340), g: 260, dr: 2.2, s: 2, col: pick(E.exc || ['#ffb8e6', '#ffffff', '#ffd8f0', '#9ff5d0']), l: rand(1.1, 2.2), p: rand(9) });
      else if (E.ex === 'drop') bit({ k: 'drop', x: X, y: Y, z: 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(240, 560), g: 1150, s: 2, col: pick(E.exc || ['#ffffff', '#bfeef4', '#6fd0dc']), l: 1.1 });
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
      else if (E.sp === 'water') { const ww = Math.max(1, R(w * (0.75 + 0.25 * Math.sin(j * 0.5 + f * 1.6)) * (u > 0.8 ? 1.4 : 1))), xx = X - ww / 2 + lean * u * 4; const W0 = E.wt || ['#ffffff', '#4fb4c4', '#8fe0ea', '#dffaff']; px(c, xx, Y - j, ww, 1, u > 0.8 ? W0[0] : j % 3 ? W0[1] : W0[2]); px(c, xx, Y - j, 1, 1, W0[3]); }
      else if (E.sp === 'thorn') { const xx = X + Math.sin(j * 0.26 + sd) * 2.4 * u + lean * j * 0.35, t = u < 0.5 ? 3 : 2; const T = E.th || ['#3e7a3e', '#7ac06a', '#e8f0c0', '#ff9ad0']; px(c, xx - 1, Y - j, t + 2, 1, OUT); px(c, xx, Y - j, t, 1, T[0]); px(c, xx, Y - j, 1, 1, T[1]); if (j % 5 === 3) { const s = j % 2 ? 1 : -1; px(c, xx + (s > 0 ? t : -3), Y - j - 1, 3, 1, T[2]); px(c, xx + (s > 0 ? t + 2 : -3), Y - j - 2, 1, 1, '#ffffff'); } if (j === h - 1) { px(c, xx - 2, Y - j - 3, 5, 3, T[3]); px(c, xx, Y - j - 2, 1, 1, '#fff3a0'); } }
      else { const gls = E.sp === 'glass', A = gls ? '#bfe6fa' : E.rock[2] || E.rock[0], B = gls ? '#6aa4cc' : E.rock[0], D = gls ? '#3a6a94' : E.rock[1], ww = Math.max(1, R(w * (1 - u))), xx = R(X - ww / 2 + lean * j * 0.45), lt = Math.max(1, R(ww * 0.4)); px(c, xx - 1, Y - j, ww + 2, 1, OUT); px(c, xx, Y - j, lt, 1, A); px(c, xx + lt, Y - j, ww - lt, 1, (j + f) % 5 ? B : D); } }
    return spikes[key] = c0;
  }
  function spike(x, y, h, E, delay, dur, lean) {
    if (G.acts.length > 150) return; if (E.sp === 'flame') h *= 1.7; h = H4(h); const an = E.sp === 'flame' || E.sp === 'water', L = an ? 0 : clamp(Math.round((lean || 0) * 3) / 3, -0.67, 0.67), f0 = Math.floor(Math.random() * 4);
    act({ x, y, delay, dur, draw(c, k) { const up = k < 0.16 ? easeO(k / 0.16) : k > 0.62 ? 1 - easeI((k - 0.62) / 0.38) : 1, s = spikeSpr(E, h, an ? (Math.floor(G.t * 16) + f0) % 4 : f0 % 2, L), H = Math.max(1, R(s.height * up)), [X, Y] = P2(x, y); if (E.sp === 'flame') c.globalCompositeOperation = 'lighter'; c.drawImage(s, 0, 0, s.width, H, X - (s.width >> 1), Y - H + 1, s.width, H); c.globalCompositeOperation = 'source-over'; } });
  }
  /* 趁空檔先把這名首領會用到的岩刺與地裂畫好 */
  function warm(kind) { const E = EL[kind]; if (!E) return []; const out = [], an = E.sp === 'flame' || E.sp === 'water'; for (let h = 10; h <= (E.sp === 'flame' ? 50 : 35); h += 5) for (let f = 0; f < (an ? 4 : 2); f++) for (const L of an ? [0] : [-0.67, -1 / 3, 0, 1 / 3, 0.67]) out.push(() => spikeSpr(E, h, f, L)); for (let r = 8; r <= 80; r += 8) for (const v of [0, 1]) out.push(() => { const k = [E.glow, 'o', r, 0, v].join('_'); if (!scars[k]) scars[k] = makeScar(E, { r: r / PX.K }, r); }); return out; }
  function cloud(s, a, lt, dk) { return SHOT.cloud(s, a, lt, dk, s >> 2 & 1); }
  /* 塵牆：一圈往外滾的煙塵，後半圈在首領身後、前半圈在身前 */
  function dustWave(x, y, r, E, dur) {
    const n = clamp(R(TAU * r * PX.K / 5), 16, 56), sd = rand(9), lt = mixHex(E.dust, '#ffffff', 0.4), dk = mixHex(E.dust, '#20160e', 0.35);
    for (const front of [0, 1]) act({ x, y: y + (front ? r * 0.45 : -r * 0.45), dur: dur || 0.5, draw(c, k) { const rr = r * (0.4 + 0.7 * easeO(k)); for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.sin(i * 5.1 + sd) * 0.09; if ((Math.sin(a) >= 0 ? 1 : 0) !== front) continue; const j = Math.sin(i * 7.3 + sd), [X, Y] = P2(x + Math.cos(a) * rr * (1 + j * 0.1), y + Math.sin(a) * rr * (1 + j * 0.1)), s = Math.max(1, R((7 + j * 3.4) * (k < 0.25 ? 0.6 + k * 1.6 : 1 - (k - 0.25) * 0.75))), up = R(Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.6) * (6 + j * 5)); c.globalAlpha = 0.5 * (1 - k); const h = R(s / 2), m = cloud(s, E.dust, lt, dk); c.drawImage(m, X - h, Y - h - up - h); } } });
  }

  /* ---------- 引爆 ---------- */
  function impact(t) {
    const o = t.owner, b = o || t.by || (G.room && G.room.type === 'boss' ? G.boss : G.mini), E = elOf(o || b), pw = !o ? 0.5 : o.boss ? 1 : o.mini ? 0.72 : 0.42, self = o && t.type !== 'line' && (t.self === undefined ? Math.hypot(t.x - o.x, t.y - o.y) < 34 : t.self), heavy = self && (o.boss || o.mini);
    if (!b || (!b.boss && !b.mini)) { if (o || t.by) foeImpact(t, o || t.by, near0()); return; }   // 一般小怪：同樣有因果，但輕得多
    const near = G.scars.length < 12;
    if (t.fx === 'none') { shake(2 * pw + 1); return; }
    if (t.fx === 'snd') {                                    // 音波：地面不裂，一圈起伏的聲浪推出去，音符飄起來
      const r0 = t.r0 || 20; act({ x: t.x, y: t.y - 400, dur: 0.42, draw(c, k) { const [X, Y] = P2(t.x, t.y); c.globalCompositeOperation = 'lighter'; for (let w = 0; w < 3; w++) { const r = lerp(r0, t.r, clamp(easeO(k) - w * 0.13, 0, 1)) * PX.K, n = clamp(R(r * 2.4), 24, 170); c.globalAlpha = (1 - k) * (0.85 - w * 0.25); for (let i = 0; i < n; i++) { const a = i / n * TAU, q = r + Math.sin(a * 14 + G.t * 22) * 2.4; px(c, X + Math.cos(a) * q, Y + Math.sin(a) * q, 2, 2, w ? E.glow : E.core); } } c.globalCompositeOperation = 'source-over'; } });
      for (let i = 0, n = Math.min(16, 5 + R(t.r / 40)); i < n; i++) { const a = rand(TAU), d = lerp(r0, Math.min(t.r, 460), Math.random()); bit({ k: 'note', x: t.x + Math.cos(a) * d, y: t.y + Math.sin(a) * d, z: 10, vx: rand(-20, 20), vy: 0, vz: rand(70, 150), g: 0, dr: 1, s: 1, col: pick([E.glow, E.core, '#ffe08a']), l: rand(0.7, 1.3), p: rand(9) }); } shake(3 * pw + 1); Sfx.play('chord'); return;
    }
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
  /* 小怪的一擊：一小塊裂痕、幾粒碎屑、一根小尖刺。場上人多時自動減量 */
  const near0 = () => G.scars.length < 9;
  function foeImpact(t, o, near) {
    if (t.fx === 'none') return; const E = elOf(o), busy = G.bits.length > 200, n = busy ? 2 : 5;
    if (t.type === 'circle') { if (near && !t.air) scar(t.x, t.y, E, { r: t.r * 0.62, dur: 1.2, hot: 0.5 }); debris(t.x, t.y, busy ? 2 : 4, E, 0.6); extra(t.x, t.y, t.r * 0.5, n, E); if (E.sp && E.sp !== 'rock') spike(t.x, t.y + 3, clamp(t.r * PX.K * 0.62, 9, 24), E, 0, 0.6, rand(-0.3, 0.3)); shake(2.5); }
    else if (t.type === 'ring') { const m = (t.r + t.r0) / 2, k = busy ? 5 : 9, a0 = rand(TAU); for (let i = 0; i < k; i++) { const a = a0 + i / k * TAU; spike(t.x + Math.cos(a) * m, t.y + Math.sin(a) * m, rand(8, 13), E, 0, 0.5, Math.cos(a) * 0.4); } dustWave(t.x, t.y, t.r, E, 0.4); shake(3.5); }
    else if (t.type === 'cone') { for (let i = 0; i < n + 1; i++) { const a = t.ang + rand(-t.half, t.half), d = t.r * rand(0.6, 0.9); bit({ k: 'streak', x: t.x + Math.cos(a) * d, y: t.y + Math.sin(a) * d, z: 10, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, vz: rand(20, 90), g: 200, dr: 4, s: 1, col: i % 2 ? E.core || '#fff' : E.glow || '#ffb060', l: rand(0.14, 0.28) }); } if (t.heavy) debris(t.x + Math.cos(t.ang) * t.r * 0.7, t.y + Math.sin(t.ang) * t.r * 0.7, 4, E, 0.6, t.ang, t.half); }
    else if (t.type === 'line' && !t.visual) { const L = Math.min(t.len, 420), k = Math.max(2, R(L / 90)); for (let i = 1; i <= k; i++) { const d = i * L / k * 0.95; if (i % 2) debris(t.x + Math.cos(t.ang) * d, t.y + Math.sin(t.ang) * d, 2, E, 0.5); if (t.spikes) spike(t.x + Math.cos(t.ang) * d, t.y + Math.sin(t.ang) * d, rand(8, 13), E, i * 0.015, 0.5, 0); } shake(2); }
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
    act({ x: x0, y: y0, delay: o.delay, dur: T, upd(a, dt) { if (!o.chain) Sfx.hold('boom', 'spin_loop', a, 1.1, 1.15); const s = a.t; let d; if (s < o.out) d = o.len * easeO(s / o.out); else if (s < o.out + o.hang) d = o.len; else d = o.len * (1 - easeI((s - o.out - o.hang) / o.back)); const hx = b.dead ? x0 : b.x, hy = b.dead ? y0 : b.y, k = d / o.len; a.x = hx + (x0 + cs * o.len - hx) * k; a.y = hy + (y0 + sn * o.len - hy) * k; a.spd = Math.abs(d - px0) / Math.max(dt, 0.001); px0 = d; if (Math.random() < 0.7) o.trail(a.x + rand(-8, 8), a.y + rand(-8, 8)); },
      draw(c, k, a) { const [X, Y] = P2(a.x, a.y, 44), sh = P2(a.x, a.y); if (o.chain && !b.dead) { const [X0, Y0] = P2(b.x, b.y, 50), n = Math.max(2, R(Math.hypot(X - X0, Y - Y0) / 6)); for (let i = 0; i < n; i++) { const u = i / n, xx = X0 + (X - X0) * u, yy = Y0 + (Y - Y0) * u + Math.sin(u * Math.PI) * 5; px(c, xx - 2, yy - 2, 5, 4, OUT); px(c, xx - 1, yy - 1, 3, 2, i % 2 ? o.chain : '#ffffff'); } spr(c, o.spr, X, Y, o.ang + Math.PI / 2, 1); return; } c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(sh[0], sh[1], 9, 4, 0, 0, TAU); c.fill(); const sp = G.t * (o.spin || 24); for (const [q, al] of [[0.16, 0.25], [0.08, 0.45]]) spr(c, o.spr, X, Y, sp - q * (o.spin || 24) * 0.35, al); spr(c, o.spr, X, Y, sp, 1); } });
  }
  /* 從天上掉下來的東西，剛好在預警結束時落地；標槍會插在地上 */
  function drop(t, kind, o) {
    o = o || {}; const T = o.T || 0.42, E = o.E, from = o.from; act({ x: t.x, y: t.y, delay: Math.max(0, t.delay - T), dur: T + (kind === 'spear' ? 0.9 : kind === 'arrow' ? 0.7 : 0), draw(c, k, a) {
      if (t.cancel && !t.done) return; const u = Math.min(1, a.t / T), z = (from ? from.z : 640) * (1 - u * u), sx = from ? (from.x - t.x) * (1 - u) : o.dx ? o.dx * (1 - u) : 0, sy = from ? (from.y - t.y) * (1 - u) : 0, [X, Y] = P2(t.x + sx, t.y + sy, z);
      if (kind === 'arrow') { const land = a.t > T; c.globalAlpha = land ? Math.min(1, (a.dur - a.t) * 4) : 1; arrowPx(c, X, Y, Math.PI + 0.12, land); if (!land) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.45; px(c, X, Y - 46, 1, 32, o.col || '#d8f0b0'); c.globalCompositeOperation = 'source-over'; } return; }
      if (kind === 'spear') { const J = o.big ? PB.wep.JAVELIN : PB.wep.JAVELIN, land = a.t > T; c.globalAlpha = land ? Math.min(1, (a.dur - a.t) * 4) : 1; spr(c, J, X, Y - 30 + (land ? 8 + Math.sin(a.t * 60) * Math.max(0, 1.2 - (a.t - T) * 6) : 0), Math.PI, c.globalAlpha); if (!land) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; px(c, X - 1, Y - 130, 2, 90, o.col || '#8ef0a0'); c.globalCompositeOperation = 'source-over'; } }
      else { const r = o.r || 6; c.globalCompositeOperation = 'lighter'; for (let i = 8; i > 0; i--) { c.globalAlpha = 0.62 * (1 - i / 9); SHOT.put(c, SHOT.disc(i < 3 ? E.core : E.glow, r * (1 - i / 10)), X + Math.sin(G.t * 30 + i) * 1.5 + sx * PX.K * 0.05 * i, Y - i * 6); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; rock(c, X, Y, r, E, G.t * 9); }
    } });
  }
  function rock(c, X, Y, r, E, sp) {                          // 一塊石頭：八角形，左上亮、右下暗
    SHOT.rock(c, X, Y, r, E, sp);
  }
  /* 沿著一條直線呼嘯而過的隊伍：在預警引爆那一刻剛好通過中點 */
  function parade(t, o) {
    t.prop = true;                                           // 有實體的東西衝過去，就不用再疊一道白光
    const cs = Math.cos(t.ang), sn = Math.sin(t.ang), mx = t.x + cs * t.len / 2, my = t.y + sn * t.len / 2, V = o.v || 2300, half = 0.46; let last = 0;
    act({ x: mx, y: my, delay: Math.max(0, t.delay - half), dur: half * 2, upd(a, dt) { const d = (a.t - half) * V; a.x = mx + cs * d; a.y = my + sn * d; last += dt; if (last > 0.025) { last = 0; for (let i = 0; i < 2; i++) puff(a.x + rand(-30, 30), a.y + rand(-t.w * 0.3, t.w * 0.3), 4, -cs * 90, -sn * 90, rand(20, 90), rand(3, 7), o.dust || '#8a92a0', 0.5); if (o.trail) o.trail(a.x, a.y); } }, draw(c, k, a) { o.draw(c, a, cs < 0, cs, sn); } });
    if (!o.mute) after(Math.max(0, t.delay - 0.42), () => { if (!t.cancel) Sfx.at(o.sfx || 'gallop', { x: mx, y: my }, 1.1); });
  }
  const coachSpr = f => SHOT.coach(f || 0);
  const coach = t => parade(t, { v: 2500, sfx: 'coach', dust: '#5a7a62', trail: (x, y) => bit({ k: 'ember', x, y: y + rand(-20, 20), z: 6, vz: rand(40, 160), g: -40, dr: 1, s: 2, col: pick(['#4fd46a', '#8dff9a', '#e8ffd8']), l: rand(0.4, 0.9), p: 1 }), draw(c, a, fl, cs, sn) {
    const f = Math.floor(G.t * 18) % 4, K = PX.K, H = PB.horseSpr(f), C = coachSpr(f); c.globalAlpha = 0.95; for (const [d, s, bob] of [[-120, C, f & 1], [70, H, 0], [150, PB.horseSpr((f + 2) % 4), 0]]) { const [X, Y] = P2(a.x + cs * d, a.y + sn * d); c.save(); c.translate(X, Y - bob); if (fl) c.scale(-1, 1); c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(0, 0, 26, 7, 0, 0, TAU); c.fill(); c.drawImage(s, -(s.width >> 1), -s.height + 5); c.restore(); } c.globalAlpha = 1; } });
  const riders = t => parade(t, { v: 2300, sfx: 'rade', dust: '#d8c8f4', trail: (x, y) => bit({ k: 'petal', x: x + rand(-20, 20), y: y + rand(-20, 20), z: rand(10, 60), vz: rand(20, 90), g: 60, dr: 2, s: 2, col: pick(['#c9a8ff', '#ffffff', '#ffd0f0']), l: rand(0.6, 1.2), p: rand(9) }), draw(c, a, fl, cs, sn) {
    for (let i = 0; i < 4; i++) { const f = Math.floor(G.t * 14 + i) % 2, s = PX.sprite('stag', 2 + f) || PX.sprite('stag', 0), d = 110 - i * 78, sd = i % 2 ? 14 : -14, [X, Y] = P2(a.x + cs * d - sn * sd, a.y + sn * d + cs * sd, 8 + Math.abs(Math.sin(G.t * 16 + i)) * 14); c.save(); c.translate(X, Y); c.scale(fl ? -1.6 : 1.6, 1.6); c.globalAlpha = 0.85; c.drawImage(s, -(s.width >> 1), -s.height); c.restore(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25; c.fillStyle = '#c9a8ff'; c.beginPath(); c.arc(X, Y - 14, 17, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; } c.globalAlpha = 1; } });
  /* 海潮：一道橫著推過來的浪牆 */
  function tide(t) {
    t.prop = true;
    const cs = Math.cos(t.ang), sn = Math.sin(t.ang), mx = t.x + cs * t.len / 2, my = t.y + sn * t.len / 2, half = 0.62, V = 1500, n = Math.max(7, R(t.w * PX.K / 5));
    for (let j = 0; j < n; j++) { const off = ((j + 0.5) / n - 0.5) * t.w, ph = Math.random() * 9; act({ x: mx, y: my, delay: Math.max(0, t.delay - half), dur: half * 2, upd(a) { if (!j) Sfx.hold('tide', 'tide_loop', a, 1.3); const d = (a.t - half) * V + Math.sin(j * 1.3) * 16; a.x = mx + cs * d - sn * off; a.y = my + sn * d + cs * off; if (Math.random() < 0.16) bit({ k: 'drop', x: a.x, y: a.y, z: 60, vx: cs * 200, vy: sn * 200, vz: rand(60, 260), g: 900, s: 2, col: '#ffffff', l: 0.7 }); },
      draw(c, k, a) { const h = 26 + Math.sin(G.t * 11 + ph) * 4, env = Math.min(1, k * 5, (1 - k) * 5); for (let z = 0; z < 4; z++) { const q = sn < -0.3 ? z : 3 - z, [X, Y] = P2(a.x - cs * q * 26, a.y - sn * q * 26), H = h * env * (1 - q * 0.24) / 28; if (H > 0.08) SHOT.grow(c, SHOT.surf(q, FL(G.t * 12 + ph) & 3), X, Y, H); } } }); }
    after(Math.max(0, t.delay - 0.12), () => { if (!t.cancel) Sfx.at('wavecrash', { x: mx, y: my }, 1.1); });
  }
  /* 幻影：留在原地的半透明人影（預言看見的未來、仙宮的舞伴） */
  function ghost(kind, x, y, dur, col, o) {
    o = o || {}; act({ x, y, dur, delay: o.delay, draw(c, k, a) { const f = Math.floor(G.t * (o.fps || 6) + (o.i || 0)) % 2, s = PX.sprite(kind, f) || PX.sprite('cael', 0); if (!s) return; const [X, Y] = P2(x, y, 4 + Math.sin(G.t * 4 + (o.i || 0)) * 5), al = Math.min(1, k * 6, (1 - k) * 5) * (0.82 + 0.12 * Math.sin(G.t * 12)), sc = o.s || 1; c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * 0.16; c.fillStyle = col; c.beginPath(); c.ellipse(X, Y - 10 * sc, 9 * sc, 14 * sc, 0, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; c.save(); c.translate(X, Y); c.scale((Math.floor(G.t * 3 + (o.i || 0)) % 2 && o.turn ? -1 : 1) * sc, sc); c.globalAlpha = al; c.drawImage(tint(s, kind + f, col), -(s.width >> 1), -s.height); c.restore(); c.globalAlpha = 1; } });
  }
  const tints = {}; function tint(s, key, col) { const id = key + col; if (tints[id]) return tints[id]; const c = mk(s.width, s.height), x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.42; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return tints[id] = c; }
  /* 蘑菇圈 */
  function shrooms(x, y, r, dur, n) { Sfx.at('mushroom', { x, y }); for (let i = 0; i < n; i++) { const a = i / n * TAU, X0 = x + Math.cos(a) * r, Y0 = y + Math.sin(a) * r, h = 6 + (i % 3) * 2, red = i % 2; act({ x: X0, y: Y0, delay: i * 0.012, dur, draw(c, k) { const up = Math.min(1, k * 8, (1 - k) * 8), [X, Y] = P2(X0, Y0); if (up > 0.06) SHOT.grow(c, SHOT.toad(red, h), X, Y, up); } }); } }
  /* 亡者之手：從地裡伸出來往上抓 */
  const handSpr = v => SHOT.hand(v ? 1 : 0);
  function hand(t, v, small) { act({ x: t.x, y: t.y + 6, delay: Math.max(0, t.delay - 0.12), dur: 0.8, draw(c, k) { const s = handSpr(v), up = k < 0.2 ? easeO(k / 0.2) : k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1, h = Math.max(1, R(s.height * up)); for (const [dx, dy, sc] of [[0, 0, 1], [-34, 12, 0], [36, 8, 0]]) { if ((v || small) && !sc) continue; const [X, Y] = P2(t.x + dx, t.y + dy + 6), hh = sc ? h : R(h * 0.7), z = small ? 0.55 : 1; c.drawImage(s, 0, 0, s.width, hh, R(X - s.width / 2 * z), R(Y - hh * z), R(s.width * z), R(hh * z)); } } }); }
  /* 骨鞭：一節節脊骨從手裡甩出去，掃過整個扇形 */
  function whip(t, sd) { after(Math.max(0, t.delay - 0.15), () => { if (!t.cancel) Sfx.at('whipcrack', t); }); act({ x: t.x, y: t.y + 30, delay: Math.max(0, t.delay - 0.1), dur: 0.34, draw(c, k) { let lx, ly; const n = 21, a1 = t.ang - sd * t.half + sd * t.half * 2 * easeO(k), L = t.r * Math.min(1, 0.45 + k * 1.6) * (k > 0.8 ? 1 - (k - 0.8) * 3 : 1); for (let i = 1; i <= n; i++) { const u = i / n, a = a1 - sd * (1 - easeO(k)) * u * u * 1.2, [X, Y] = P2(t.x + Math.cos(a) * L * u, t.y + Math.sin(a) * L * u, 105 * (1 - u) * (1 - u) + 8), aa = lx === undefined ? a : Math.atan2(Y - ly, X - lx); lx = X; ly = Y; if (i % 5 === 0) SHOT.glow(c, X, Y, '#8dff9a', 7, 0.5); SHOT.put(c, i === n ? SHOT.whipHead(aa) : SHOT.vert(aa), X, Y); } } }); }
  /* 火龍甩尾：尾巴繞著身體掃一整圈 */
  function tailSweep(b, t, sd) { const T = 0.42; after(Math.max(0, t.delay - 0.31), () => { if (!t.cancel) Sfx.at('tail_whip', b, 1.2); }); act({ x: b.x, y: b.y, delay: Math.max(0, t.delay - 0.16), dur: T, upd(a) { a.ang = Math.PI * (sd > 0 ? 1 : 0) + sd * easeO(a.t / T) * TAU * 1.05; a.y = b.y + Math.sin(a.ang) * 40; const d = t.r * 0.9; if (Math.random() < 0.8) puff(b.x + Math.cos(a.ang) * d, b.y + Math.sin(a.ang) * d, 4, 0, 0, rand(20, 80), rand(4, 8), '#a88a72', 0.5); }, draw(c, k, a) { const n = 15, Q = []; for (let i = 2; i <= n; i++) { const u = i / n, an = a.ang - sd * u * u * 1.15, d = t.r * 0.95 * u, [X, Y] = P2(b.x + Math.cos(an) * d, b.y + Math.sin(an) * d, 26 * (1 - u) + 6); Q.push([X, Y, Math.max(2.2, 10.5 * (1 - u * 0.78))]); } SHOT.dragonTail(c, Q); } }); }
  /* 邪眼的光：從眼睛射出，隨目光一路掃過去 */
  function gazeBeam(b, a0, step, n, dt, wait, col, o) { o = o || {}; after(Math.max(0, wait - 0.06), () => { if (!b.dead) Sfx.at('gaze_start', b, 1.1); }); act({ x: b.x, y: b.y + 40, delay: wait - 0.06, dur: dt * (n - 1) + 0.22, upd() { if (!b.dead) Sfx.hold('gaze', 'gaze_loop', b, 1.1, b.boss ? 0.9 : 1.15); }, draw(c, k, a) { if (b.dead) return; const an = a0 + step * clamp((a.t - 0.06) / dt, 0, n - 1), [X0, Y0] = P2(b.x, b.y, o.h || 200), L = o.L || 900, ws = o.w || 1, [X1, Y1] = P2(b.x + Math.cos(an) * L, b.y + Math.sin(an) * L), [Xm, Ym] = P2(b.x + Math.cos(an) * 60, b.y + Math.sin(an) * 60), fl = 1 + Math.sin(G.t * 60) * 0.25; c.globalCompositeOperation = 'lighter'; c.lineCap = 'butt'; for (const [w, cl, al] of [[15, col, 0.4], [8, '#ffb04a', 0.7], [3, '#ffffff', 1]]) { c.globalAlpha = al; c.strokeStyle = cl; c.lineWidth = w * fl * ws; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(Xm, Ym); c.lineTo(X1, Y1); c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 2; i++) { const d = rand(80, L * 0.7); bit({ k: 'ember', x: b.x + Math.cos(an) * d, y: b.y + Math.sin(an) * d, z: 4, vz: rand(80, 260), g: 200, dr: 1, s: 2, col: pick(['#ffb04a', '#ff6a2a', '#ffffff']), l: rand(0.3, 0.8), p: 1 }); } } }); }
  /* 浮在半空、瞄準中間、再一起射進去的標槍 */
  function aimSpear(t) { const cs = Math.cos(t.ang), sn = Math.sin(t.ang), rot = t.ang + Math.PI / 2; act({ x: t.x, y: t.y, dur: t.delay + 0.75, upd(a) { const u = (a.t - t.delay + 0.13) / 0.13; a.d = u <= 0 ? -10 * Math.min(1, a.t * 3) : t.len * Math.min(1, u) * 0.92; a.x = t.x + cs * a.d; a.y = t.y + sn * a.d; }, draw(c, k, a) { if (t.cancel) return; const wait = a.t < t.delay - 0.13, stuck = a.t > t.delay, al = Math.min(1, a.t * 5, (a.dur - a.t) * 5), [X, Y] = P2(a.x, a.y, stuck ? 10 : 30); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * 0.35; c.fillStyle = '#8ef0a0'; c.beginPath(); c.arc(X, Y, wait ? 9 : 6, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; spr(c, PB.wep.JAVELIN, X + (wait ? Math.sin(G.t * 50) * 0.8 : 0), Y, rot, al); } }); }
  const stuckSpear = (x, y, ang, delay, dur, w, gl) => act({ x, y, delay, dur, draw(c, k) { const [X, Y] = P2(x, y, 14), sh = k > 0.5 ? Math.sin(G.t * 90) * 1.2 : 0; spr(c, w || PB.wep.JAVELIN, X - Math.cos(ang) * 12 + sh, Y - Math.sin(ang) * 12 - 10, ang + Math.PI / 2 + (Math.cos(ang) >= 0 ? 0.5 : -0.5), 1); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 + k * 0.5; c.fillStyle = gl || '#8ef0a0'; c.beginPath(); c.arc(X, Y, 4 + k * 8, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; } });
  /* 一束標槍拋上天空 */
  function volleyUp(b, n, col, arrow) { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 16; act({ x: b.x + o, y: b.y + 8, delay: i * 0.015, dur: 0.42, draw(c, k) { const [X, Y] = P2(b.x + o * (1 + k * 3), b.y, 120 + k * k * 900 + k * 260); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4; px(c, X - 1, Y + 20, 2, 46, col); c.globalCompositeOperation = 'source-over'; if (arrow) arrowPx(c, X, Y, o * 0.004); else spr(c, PB.wep.JAVELIN, X, Y, o * 0.004, 1); } }); } }
  /* 化成一群蝴蝶（或玻璃碎片、海霧）從這裡飛到那裡再聚回來 */
  function morph(kind, x0, y0, x1, y1, dur) {
    for (let i = 0, n = kind === 'mist' ? 14 : kind === 'confetti' ? 34 : 20; i < n; i++) { const a = rand(TAU), r = rand(20, 90), h = rand(20, 190), dl = rand(0, 0.12), cv0 = rand(-120, 120), dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, col = pick(kind === 'raven' ? ['#16121e'] : kind === 'confetti' ? ['#c0304a', '#e8b030', '#7a3ab0', '#2a8a7a', '#ffffff'] : kind === 'fly' ? ['#ffb8e6', '#c9a8ff', '#9ff5d0', '#ffe08a'] : kind === 'glass' ? ['#dff4ff', '#a8d8f4', '#ffb08a'] : ['#8fd8dc', '#c8f0f0', '#5fa8b0']);
      act({ x: x0, y: y0, delay: dl, dur: dur - dl, upd(q) { const k = q.t / q.dur, e = k * k * (3 - 2 * k), w = Math.sin(k * Math.PI); q.x = x0 + dx * e - dy / d * cv0 * w + Math.cos(a + k * 5) * r * w; q.y = y0 + dy * e + dx / d * cv0 * w + Math.sin(a + k * 5) * r * w; q.z = h * (0.5 + 0.5 * Math.abs(1 - 2 * k)) + 20; }, draw(c, k, q) { if (q.z === undefined) return; const [X, Y] = P2(q.x, q.y, q.z); if (kind === 'fly') { const o = Math.floor(G.t * 16 + i) % 2; px(c, X - (o ? 3 : 1), Y - 1, o ? 3 : 1, 3, col); px(c, X + 1, Y - 1, o ? 3 : 1, 3, col); px(c, X, Y - 1, 1, 3, OUT); } else if (kind === 'raven') ravenPx(c, X, Y, x1 >= x0, i); else if (kind === 'confetti') { const f = Math.floor(G.t * 14 + i) % 2; px(c, X - 1, Y - 1, f ? 6 : 4, f ? 4 : 6, OUT); px(c, X, Y, f ? 4 : 2, f ? 2 : 4, col); } else if (kind === 'glass') { const s = 2 + i % 3; px(c, X, Y, s, s + 1, col); if ((Math.floor(G.t * 20) + i) % 4 === 0) px(c, X, Y, 2, 2, '#ffffff'); } else { c.globalAlpha = 0.5; const s = 6 + i % 5; px(c, X - s / 2, Y - s / 2, s, s, col); c.globalAlpha = 1; } } }); }
  }
  /* 小零件：箭、渡鴉 */
  function arrowPx(c, X, Y, rot, stuck) { SHOT.arrow(c, X, Y, rot, stuck); }
  function ravenPx(c, X, Y, right, i) { SHOT.ravenPx(c, X, Y, right, i); }
  /* 雷擊：從天上劈下來的一道折線 */
  function bolt(t, col) { act({ x: t.x, y: t.y + 4, delay: Math.max(0, t.delay - 0.03), dur: 0.24, draw(c, k) { if (t.cancel) return; const [X, Y] = P2(t.x, t.y); jag(c, X + 26, Y - 250, X, Y, col || '#fff3a0', 1 - k, 11); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 * (1 - k); c.fillStyle = col || '#fff3a0'; c.beginPath(); c.ellipse(X, Y, 20 * (0.6 + k), 9 * (0.6 + k), 0, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; } }); after(Math.max(0, t.delay - 0.03), () => Sfx.play('thunder')); }
  function jag(c, x0, y0, x1, y1, col, al, n) { const nx = -(y1 - y0), ny = x1 - x0, L = Math.hypot(nx, ny) || 1; c.globalCompositeOperation = 'lighter'; for (const [w, cl, a] of [[6, col, 0.35], [2, '#ffffff', 1]]) { c.globalAlpha = a * al; c.strokeStyle = cl; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); for (let i = 1; i < n; i++) { const u = i / n, j = Math.sin(i * 12.9 + Math.floor(G.t * 28) * 7.7) * 9 * Math.sin(u * Math.PI); c.lineTo(x0 + (x1 - x0) * u + nx / L * j, y0 + (y1 - y0) * u + ny / L * j); } c.lineTo(x1, y1); c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  function arcLine(t, col) { t.prop = true; const L = Math.min(t.len, 1500), s0 = (t.len - L) / 2, cs = Math.cos(t.ang), sn = Math.sin(t.ang); act({ x: t.x + cs * t.len / 2, y: t.y + sn * t.len / 2 + 300, delay: Math.max(0, t.delay - 0.03), dur: 0.26, draw(c, k) { if (t.cancel) return; const a = P2(t.x + cs * s0, t.y + sn * s0, 14), b = P2(t.x + cs * (s0 + L), t.y + sn * (s0 + L), 14); jag(c, a[0], a[1], b[0], b[1], col, 1 - k, 30); jag(c, b[0], b[1] + 3, a[0], a[1] + 3, col, (1 - k) * 0.6, 22); } }); }
  /* 從燈籠（或手）射出去的光：打到地面後一路照過去 */
  function rays(e, t, h, col) { t.prop = true; act({ x: e.x, y: e.y + 60, delay: Math.max(0, t.delay - 0.04), dur: 0.36, draw(c, k) { if (t.cancel || e.dead) return; const [X0, Y0] = P2(e.x, e.y, h), g = Math.min(1, k * 5), cs = Math.cos(t.ang), sn = Math.sin(t.ang), [X1, Y1] = P2(t.x + cs * t.len * g, t.y + sn * t.len * g), [Xm, Ym] = t.mid ? P2(t.x, t.y) : P2(t.x + cs * 40, t.y + sn * 40); c.globalCompositeOperation = 'lighter'; for (const [w, cl, a] of [[t.w * PX.K, col, 0.35], [t.w * PX.K * 0.5, col, 0.55], [2.5, '#ffffff', 1]]) { c.globalAlpha = a * (1 - k); c.strokeStyle = cl; c.lineWidth = w * (1 - k * 0.5); c.beginPath(); if (!t.mid) { c.moveTo(X0, Y0); c.lineTo(Xm, Ym); } else c.moveTo(Xm, Ym); c.lineTo(X1, Y1); c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } }); }
  /* 光柱：從天上照下來 */
  function pillar(t, col) { act({ x: t.x, y: t.y + 6, delay: Math.max(0, t.delay - 0.16), dur: 0.6, draw(c, k) { if (t.cancel) return; const [X, Y] = P2(t.x, t.y), w = t.r * PX.K * (k < 0.27 ? 0.25 + k * 2.6 : 0.95 - (k - 0.27) * 0.9), a = k < 0.27 ? 0.35 : 0.85 * (1 - (k - 0.27) / 0.73); c.globalCompositeOperation = 'lighter'; for (const [m, al, cl] of [[1, 0.24, col], [0.6, 0.3, col], [0.2, 0.62, '#ffffff']]) { c.globalAlpha = a * al; c.fillStyle = cl; c.fillRect(R(X - w * m), Y - 300, R(w * m * 2), 300); c.beginPath(); c.ellipse(X, Y, w * m, w * m * 0.42, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; if (Math.random() < 0.6) bit({ k: 'ember', x: t.x + rand(-t.r, t.r) * 0.6, y: t.y + rand(-10, 10), z: 4, vz: rand(120, 300), g: 0, dr: 1, s: 1, col: '#fffbe0', l: 0.7, p: 1 }); } }); }
  /* 鴉群：先繞著印記打轉、越收越緊，最後一起撲下去 */
  function ravens(t, n) { for (let i = 0; i < n; i++) { const a0 = i / n * TAU; act({ x: t.x, y: t.y, dur: t.delay + 0.3, upd(a) { const k = Math.min(1, a.t / t.delay), an = a0 + a.t * 5.2, r = t.r * (1.25 - 0.95 * k * k); if (a.t < t.delay) { a.x = t.x + Math.cos(an) * r; a.y = t.y + Math.sin(an) * r * 0.8; a.h = 110 * (1 - k * k) + 14; a.rt = -Math.sin(an) > 0; } else { a.x += Math.cos(an) * 5; a.h += 9; } }, draw(c, k, a) { if (t.cancel || a.h === undefined) return; const [X, Y] = P2(a.x, a.y, a.h), s = P2(a.x, a.y); c.globalAlpha = Math.min(1, a.t * 5, (a.dur - a.t) * 5) * 0.3; px(c, s[0] - 3, s[1], 6, 2, '#000000'); c.globalAlpha = Math.min(1, a.t * 5, (a.dur - a.t) * 5); ravenPx(c, X, Y, a.rt, i); } }); } }
  /* 漩渦：地上轉著往裡收的水 */
  function vortex(x, y, r, dur, col) { act({ x, y, dur, ground: true, upd() { Sfx.hold('vortex', 'vortex_loop', { x, y }, 1.2); }, draw(c, k) { const [X, Y] = P2(x, y), al = Math.min(1, k * 6, (1 - k) * 6), RR = r * PX.K; c.globalAlpha = 0.42 * al; c.fillStyle = '#0e3a44'; c.beginPath(); c.arc(X, Y, RR * 0.98, 0, TAU); c.fill(); for (let arm = 0; arm < 5; arm++) for (let i = 0; i < 34; i++) { const u = i / 34, a = arm / 5 * TAU + u * 4.6 + G.t * 5.5, q = RR * (1 - u * 0.96); c.globalAlpha = al * (0.35 + u * 0.6); px(c, X + Math.cos(a) * q, Y + Math.sin(a) * q, u > 0.7 ? 2 : 3, 2, i % 3 ? col : '#ffffff'); } c.globalAlpha = al * 0.9; c.fillStyle = '#04161c'; c.beginPath(); c.arc(X, Y, RR * 0.09 + Math.sin(G.t * 9), 0, TAU); c.fill(); c.globalAlpha = 1; } }); }
  /* 水面下的行跡：一路冒泡的漣漪游向目標 */
  function wake(x0, y0, x1, y1, dur, water) { let last = 0; act({ x: x0, y: y0, dur, ground: true, upd(a, dt) { const k = a.t / dur, e = k * k * (3 - 2 * k); a.x = lerp(x0, x1, e); a.y = lerp(y0, y1, e); last += dt; if (last > 0.05) { last = 0; ringFx(a.x, a.y, 34, water || '#9fe8e0', 0.45); bit({ k: 'drop', x: a.x + rand(-14, 14), y: a.y, z: 4, vz: rand(140, 280), vx: rand(-60, 60), g: 900, s: 2, col: '#ffffff', l: 0.6 }); } }, draw(c, k, a) { const [X, Y] = P2(a.x, a.y); c.globalAlpha = 0.5; c.fillStyle = '#0a2a30'; c.beginPath(); c.ellipse(X, Y, 17, 7, 0, 0, TAU); c.fill(); c.globalAlpha = 1; } }); }
  /* 惡言惡語：整串字沿著直線飛過去；pop 則是在圈裡跳出一個字 */
  const glyphs = {}; function word(ch, col, sz) { const id = ch + col + sz; if (glyphs[id]) return glyphs[id]; const c = mk(sz + 8, sz + 8), x = c.getContext('2d'); x.font = `900 ${sz}px 'Noto Serif TC', serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = OUT; x.strokeText(ch, c.width / 2, c.height / 2 + 1); x.fillStyle = col; x.fillText(ch, c.width / 2, c.height / 2 + 1); return glyphs[id] = c; }
  function words(t, str, col) { t.prop = true; const cs = Math.cos(t.ang), sn = Math.sin(t.ang), mx = t.x + cs * t.len / 2, my = t.y + sn * t.len / 2, half = 0.34, V = 2300, fl = cs < 0; act({ x: mx, y: my + 200, delay: Math.max(0, t.delay - half), dur: half * 2, draw(c, k, a) { if (t.cancel) return; const d = (a.t - half) * V; [...str].forEach((ch, i) => { const q = d - ((fl ? str.length - 1 - i : i) - (str.length - 1) / 2) * -62 * (fl ? 1 : 1), [X, Y] = P2(mx + cs * q, my + sn * q, 24 + Math.sin(G.t * 30 + i) * 6); spr(c, word(ch, i % 2 ? '#ffffff' : col, 22), X, Y, Math.sin(G.t * 26 + i * 2) * 0.12, 1); }); } }); after(Math.max(0, t.delay - 0.2), () => Sfx.play('cleave')); }
  function pop(t, ch, col) { act({ x: t.x, y: t.y + 40, delay: Math.max(0, t.delay - 0.04), dur: 0.55, draw(c, k) { if (t.cancel) return; const [X, Y] = P2(t.x, t.y, 30 + easeO(k) * 60), g = word(ch, col, 20), sc = k < 0.2 ? 0.4 + k * 4 : 1.2; c.save(); c.translate(X, Y); c.rotate(Math.sin(G.t * 34) * 0.14); c.scale(sc, sc); c.globalAlpha = Math.min(1, (1 - k) * 3); c.drawImage(g, -(g.width >> 1), -(g.height >> 1)); c.restore(); } }); }
  /* 毒舌：從嘴裡甩出去、兩頭都能捲到的長舌頭 */
  function tongue(e, t, col) { t.prop = true; const cs = Math.cos(t.ang), sn = Math.sin(t.ang); act({ x: e.x, y: e.y + 80, delay: Math.max(0, t.delay - 0.08), dur: 0.42, draw(c, k) { if (t.cancel || e.dead) return; const g = k < 0.24 ? easeO(k / 0.24) : k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1, L = Math.min(t.len / 2, 620) * g, n = clamp(R(L * PX.K / 9), 4, 26); for (const sd of [1, -1]) { const Q = []; for (let i = 0; i <= n; i++) { const u = i / n, wv = Math.sin(u * 9 - G.t * 30) * 10 * u, [X, Y] = P2(e.x + cs * L * u * sd - sn * wv, e.y + sn * L * u * sd + cs * wv, 100 * Math.pow(1 - Math.min(1, u * 5), 2) + 10); Q.push([X, Y, 5 - u * 1.8]); } SHOT.tongue(c, Q, col); } } }); }
  /* 卡爾曼的三個兒子、芬坦的前世：巨大的半透明身影呼嘯而過 */
  function sons(t, i, col) { parade(t, { v: 2100, mute: 1, dust: '#4a3a5a', trail: (x, y) => bit({ k: 'ember', x: x + rand(-20, 20), y: y + rand(-20, 20), z: rand(6, 90), vz: rand(20, 90), g: 0, dr: 2, s: 2, col, l: rand(0.4, 0.8), p: 1 }), draw(c, a, fl, cs, sn) { const f = [2, 4, 5, 3, 6, 7][Math.floor(G.t * 16) % 6], s = PX.sprite(['darkman', 'hunter', 'fomor'][i % 3], f) || PX.sprite('cael', f), [X, Y] = P2(a.x, a.y); for (const [d, al] of [[-70, 0.25], [-34, 0.45], [0, 0.95]]) { c.save(); c.translate(X + R(cs * d * PX.K), Y + R(sn * d * PX.K)); c.scale(fl ? -2.6 : 2.6, 2.6); c.globalAlpha = al; c.drawImage(tint(s, 'son' + i + f, col), -(s.width >> 1), -s.height + 2); c.restore(); } } }); }
  function eagles(t, col) { parade(t, { v: 2200, mute: 1, dust: '#e8dcc0', trail: (x, y) => bit({ k: 'petal', x: x + rand(-40, 40), y: y + rand(-20, 20), z: rand(20, 90), vz: rand(10, 60), g: 60, dr: 2, s: 2, col: pick(['#ffe8b0', '#ffffff', '#c8a070']), l: rand(0.6, 1.2), p: rand(9) }), draw(c, a, fl, cs, sn) { const f = Math.floor(G.t * 12) % 4, s = PB.miniFrame('fintan', f, 'idle'), [X, Y] = P2(a.x, a.y, 40); for (const [d, al] of [[-60, 0.2], [-28, 0.4], [0, 0.85]]) { c.save(); c.translate(X + R(cs * d * PX.K), Y + R(sn * d * PX.K)); c.scale(fl ? -1 : 1, 1); c.globalAlpha = al; c.drawImage(tint(s, 'eag' + f, col), -(s.width >> 1), -s.height + 30); c.restore(); } } }); }
  /* 銀梳的齒：一根一根貼著地耙過去，翻起兩排土 */
  function tooth(t) { parade(t, { v: 2400, dust: '#b89a7a', mute: 1, trail: (x, y) => bit({ k: 'rock', x: x + rand(-16, 16), y: y + rand(-16, 16), z: 4, vx: rand(-90, 90), vy: rand(-90, 90), vz: rand(120, 300), g: 900, s: 2, col: pick(['#6a5244', '#9a7c62']), l: 0.6 }), draw(c, a, fl, cs, sn) { const [X, Y] = P2(a.x, a.y); for (let i = 3; i >= 0; i--) { c.globalAlpha = 1 - i * 0.26; SHOT.foot(c, SHOT.tine(), X - R(cs * i * 9), Y - R(sn * i * 9)); } c.globalAlpha = 1; } }); }
  /* 光箭：一支貫穿全場的箭 */
  function pierce(t, col) { t.prop = true; const cs = Math.cos(t.ang), sn = Math.sin(t.ang); act({ x: t.x, y: t.y + 100, delay: Math.max(0, t.delay - 0.05), dur: 0.42, draw(c, k) { if (t.cancel) return; const g = Math.min(1, k * 4.2), a = P2(t.x, t.y, 34), b = P2(t.x + cs * t.len * g, t.y + sn * t.len * g, 34); c.globalCompositeOperation = 'lighter'; for (const [w, cl, al] of [[12, col, 0.3], [5, col, 0.6], [2, '#ffffff', 1]]) { c.globalAlpha = al * (1 - k); c.strokeStyle = cl; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; if (g < 1) arrowPx(c, b[0], b[1], t.ang + Math.PI / 2); } }); }
  /* 綠騎士的頭掉在地上、彈兩下 */
  function headFall(e, s, dur) { const x0 = e.x, y0 = e.y; act({ x: x0, y: y0 + 20, dur, draw(c, k, a) { const u = Math.min(1, a.t / 0.75), z = u < 0.5 ? 210 * (1 - (u * 2) ** 2) : 46 * Math.abs(Math.sin((u - 0.5) * Math.PI * 4)) * (1 - u), [X, Y] = P2(x0 + u * 46, y0 + 18, z + 14), sh = P2(x0 + u * 46, y0 + 18); c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(sh[0], sh[1], 9, 4, 0, 0, TAU); c.fill(); spr(c, s, X, Y, u * TAU * 1.0, 1); } }); after(0.38, () => { Sfx.play('thud'); shake(4); }); }
  /* 鐵砧、金幣：丟出去的東西本來的樣子 */
  const anvilDraw = (c, x, y, k) => SHOT.anvil(c, x, y, k);
  const coinDraw = (c, x, y, k) => SHOT.bigCoin(c, x, y, k);
  /* 從地上扳起來、舉過頭的大石頭（之後由 lob 接手飛出去） */
  function lift(b, dur, r, E) { act({ x: b.x, y: b.y + 2, dur, draw(c, k) { if (b.dead) return; const u = easeO(clamp((k - 0.25) / 0.55, 0, 1)), [X, Y] = P2(b.x + Math.cos(b.facing) * 34 * (1 - u), b.y, 6 + u * 214 + (k < 0.25 ? Math.sin(G.t * 60) * 3 : 0)); rock(c, X, Y, r, E, 3); if (u > 0.05 && u < 0.6 && Math.random() < 0.6) bit({ k: 'rock', x: b.x + rand(-26, 26), y: b.y + 4, z: u * 180, vz: 0, g: 900, s: 2, col: pick(E.rock), l: 0.7 }); } }); }
  const boulderDraw = (E, r) => (c, x, y, k) => rock(c, x, y, r, E, k * 14);

  /* ---------- 撞牆 ---------- */
  function crash(e) {
    const E = elOf(e), a = Math.atan2(e.dy || 0, e.dx || 1), p = e.boss ? 1 : 0.6, x = e.x + Math.cos(a) * e.r, y = e.y + Math.sin(a) * e.r; debris(x, y, 20 * p, { rock: ['#7a7488', '#4a4458', '#9a94a8'] }, 1, a + Math.PI, 1.2); for (let i = 0; i < 9; i++) puff(x, y, rand(4, 60), rand(-120, 120), rand(-120, 120), rand(10, 90), rand(5, 10), '#b8b0c0', rand(0.4, 0.8)); extra(x, y, 40, 8 * p, E); hitstop(0.05 * p); shake(14 * p); kick(a, 11 * p); zoom(0.022 * p, 0.25); Sfx.play('crash'); e.pulse = G.t;
  }
  /* ---------- 起飛、拍翅、俯衝時地上的風 ---------- */
  function flap(b, p) { const E = elOf(b), z = b.z || 0, k = clamp(1 - z / 320, 0, 1) * (p || 1); Sfx.at(b.boss ? 'wing' : 'flap', b); if (k < 0.4) return; dustWave(b.x, b.y, 170 * k + 60, { dust: '#c8b8a0' }, 0.45); for (let i = 0; i < 8 * k; i++) { const a = rand(TAU); bit({ k: 'ember', x: b.x + Math.cos(a) * 60, y: b.y + Math.sin(a) * 60, z: 6, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, vz: rand(20, 120), g: 60, dr: 2, s: 1, col: E.glow, l: 0.7, p: 1 }); } }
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
    for (const a of G.acts) if (a.ground && !(a.delay > 0)) { a.draw(c, clamp(a.t / a.dur, 0, 1), a); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    for (const s of G.scars) { const [X, Y] = P2(s.x, s.y), fade = Math.min(1, (s.dur - s.t) / (s.dur * 0.45)), hot = Math.max(0, 1 - s.t / s.hot); c.save(); c.translate(X, Y); if (s.a) c.rotate(s.a); const grow = Math.min(1, s.t / 0.07 + 0.3); if (grow < 1) c.scale(grow, grow); c.globalAlpha = 0.85 * fade; c.drawImage(s.dk, -s.ox, -s.oy); if (hot > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = hot * (0.8 + 0.2 * Math.sin(G.t * 24)); c.drawImage(s.gl, -s.ox, -s.oy); if (hot > 0.7) c.drawImage(s.gl, -s.ox, -s.oy - 1); } c.restore(); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  function tall(c, list) {
    for (const a of G.acts) if (!(a.delay > 0) && !a.ground) list.push({ y: a.y + (a.yo || 0), f: () => a.draw(c, clamp(a.t / a.dur, 0, 1), a) });
    if (G.bits.length) { for (const b of G.bits) list.push({ y: b.k === 'mote' ? b.e.y + 600 : b.y + (b.z > 90 ? 60 : 0), f: () => drawBit(c, b) }); }
  }
  function drawBit(c, b) {
    const k = b.t / b.l;
    if (b.k === 'mote') { const tp = b.e._tip; if (!tp || b.e.dead) return; const r = b.R * Math.pow(1 - k, 1.5), a = b.a + k * 1.4, X = PX.ox + tp[0] + Math.cos(a) * r, Y = PX.oy + tp[1] + Math.sin(a) * r; c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, k * 3); px(c, X, Y, b.s, b.s, b.col); c.globalAlpha *= 0.4; px(c, X + Math.cos(a) * 3, Y + Math.sin(a) * 3, b.s, b.s, b.col); return; }
    const [X, Y] = P2(b.x, b.y, b.z);
    if (b.k === 'rock' || b.k === 'lift') { if (k > 0.75 && Math.floor(G.t * 24) % 2) return; if (b.z > 6) { c.fillStyle = 'rgba(0,0,0,0.25)'; const s = P2(b.x, b.y); c.fillRect(s[0] - 1, s[1], b.s, 1); } if (b.s > 2) { const m = SHOT.chip(b.s, b.col, FL(b.t * 14 + b.x)); c.drawImage(m, R(X) - (m.width >> 1), R(Y) - (m.height >> 1)); } else { px(c, X - 1, Y - 1, b.s + 1, b.s + 1, OUT); px(c, X, Y - 1, b.s, b.s, b.col); px(c, X, Y - 1, Math.max(1, b.s - 1), 1, mixHex(b.col, '#ffffff', 0.35)); } }
    else if (b.k === 'puff') { const s = R(b.s * (0.6 + k * 0.8)); if (s < 2) return; c.globalAlpha = 0.72 * (1 - k); const m = SHOT.cloud(s + 2, b.col, null, null, R(b.vx || 0) & 1); c.drawImage(m, R(X) - (m.width >> 1), R(Y) - (m.height >> 1) - 1); }
    else if (b.k === 'petal') { c.globalAlpha = Math.min(1, (1 - k) * 3); const f = Math.floor(b.t * 8 + b.p) % 2; px(c, X + Math.sin(b.t * 4 + b.p) * 3, Y, f ? 3 : 2, f ? 1 : 2, b.col); }
    else if (b.k === 'note') { c.globalAlpha = Math.min(1, (1 - k) * 3); const xx = X + Math.sin(b.t * 5 + b.p) * 3; px(c, xx + 2, Y - 6, 1, 6, b.col); px(c, xx, Y - 1, 3, 2, b.col); px(c, xx + 3, Y - 6, 2, 1, b.col); px(c, xx + 4, Y - 5, 1, 2, b.col); }
    else if (b.k === 'fire') { const m = SHOT.fire(b.s * (1.1 - k * 0.6), k < 0.2 ? 0 : k < 0.45 ? 1 : k < 0.75 ? 2 : 3, (R(b.vx || 0) + FL(G.t * 12) & 0xffff) % 3); c.drawImage(m, R(X) - (m.width >> 1), R(Y) - (m.height >> 1) - 1); }
    else if (b.k === 'streak') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - k; const v = Math.hypot(b.vx, b.vy) || 1; for (let i = 0; i < 5; i++) px(c, X - b.vx / v * i * 1.6, Y - b.vy / v * i * 1.6, 1, 1, b.col); }
    else if (b.k === 'glass') { c.globalAlpha = Math.min(1, (1 - k) * 3); px(c, X, Y, b.s, b.s + (Math.floor(b.t * 14 + b.p) % 2), Math.floor(b.t * 18 + b.p) % 5 === 0 ? '#ffffff' : b.col); }
    else if (b.k === 'drop') px(c, X, Y, 1 + (b.s > 1 && b.vz < 0 ? 0 : 1), b.s, b.col);
    else { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, (1 - k) * 2.5); px(c, X + (b.g < 100 ? Math.sin(b.t * 6 + b.p) * 1.5 : 0), Y, b.s, b.s, b.col); }
  }
  const reset = () => { G.acts = []; G.bits = []; G.scars = []; G.mvName = null; G.zoomFx = null; };
  const addEl = (a, b, c) => { for (const k in a) EL[k] = Object.assign({}, BASE, a[k]); for (const k in b) EL_FOE[k] = Object.assign({}, BASE, b[k]); Object.assign(MEL, c); };   // 第四章的角色從 ch4.js 登記
  return { addEl, impact, slam, act, bit, debris, extra, puff, scar, spike, dustWave, zoom, applyZoom, boomerang, drop, coach, riders, tide, ghost, shrooms, hand, whip, tailSweep, gazeBeam, aimSpear, stuckSpear, volleyUp, bolt, arcLine, rays, pillar, ravens, vortex, wake, words, pop, tongue, sons, eagles, pierce, tooth, headFall, anvilDraw, coinDraw, ravenPx, morph, lift, boulderDraw, crash, flap, fireTrail, name, drawName, update, ground, tall, reset, elOf, EL, EL_FOE, parade, warm, word, tint, rock, spr, jag };
})();
