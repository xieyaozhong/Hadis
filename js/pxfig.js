'use strict';
/* ===== HADIS 彼世歸途 — 人形的畫筆 =====
   龍以外的首領、菁英、小怪、NPC 也改用 dragonart.js 那一套受光的畫法；這裡是人形常用的材質與零件：
   - arm／leg　兩節的手腳，關節彎向可以指定　- plate 帶斜面的甲片　- hair 一束一束的頭髮　- fire 火舌
   - weapon　以握把為原點的武器圖（轉的時候繞著手） */
const FIG = (function () {
  const { small, ds } = PB.kit, { mat, far, bez, spline, frame, along, sprite, hash } = DGA, R = Math.round, wob = (f, n) => Math.sin((f / 4 + (n || 0)) * TAU);
  const M = {
    iron: mat(['#07060e', '#14111f', '#231f34', '#373150', '#524a72', '#7a719c', '#aaa4c8', '#e2dcf4'], { rim: '#6a5a9a', fc: '#0c0a1a' }), steel: mat(['#0e121c', '#202838', '#384458', '#586880', '#8294aa', '#b0c0d0', '#dfe8f0', '#ffffff'], { rim: '#7088b0' }), bronze: mat(['#1c0c08', '#42200e', '#744018', '#a86a28', '#d49a42', '#f2c874', '#fff0b8'], { rim: '#8a4a28' }),
    gold: mat(['#2a1206', '#5a2c0c', '#965818', '#cc8a26', '#f0b83c', '#ffe07a', '#fff8d0'], { rim: '#a85a1c' }), bone: mat(['#2a221c', '#5a4c3e', '#8c7c66', '#bcac8e', '#ded2b2', '#f6eed4', '#ffffff'], {}), leather: mat(['#120a08', '#2a1810', '#482a1a', '#6c4428', '#92623a', '#b88a58', '#dcb886'], {}), fur: mat(['#0e0a0c', '#221a1a', '#3a2c26', '#574236', '#7a604c', '#a08468', '#c8ac8a'], {}),
    red: mat(['#160208', '#320610', '#580c1a', '#841626', '#b02a34', '#d65248', '#f48a6a'], { rim: '#6a1838' }), green: mat(['#061410', '#0e2a20', '#184632', '#286848', '#409062', '#6abc84', '#a8e4ac'], {}), blue: mat(['#060a1c', '#0e1838', '#1a2c5a', '#2c4884', '#4a70b0', '#7aa2d6', '#b6d6f4'], {}), teal: mat(['#041214', '#0a2a2e', '#12464a', '#1e686a', '#349090', '#62bab4', '#a8e4d8'], {}), violet: mat(['#0c0618', '#1e1034', '#341e54', '#50327a', '#744ea4', '#a07acc', '#d0b0ee'], {}), white: mat(['#3a3c58', '#6a6e8c', '#9ca0b8', '#c6cada', '#e4e8f0', '#f8fafc', '#ffffff'], { line: '#1c1a30' }),
    skin: mat(['#3a1a18', '#6e3a2c', '#a4624a', '#d08e6c', '#eeb894', '#fcdcc0', '#fff2e2'], { line: '#2a1218' }), pale: mat(['#28243a', '#544e68', '#847e96', '#b2aebe', '#d8d4dc', '#f2eef0', '#ffffff'], { line: '#1a1628' }), stone: mat(['#12141a', '#262a32', '#40464e', '#5e666e', '#828a90', '#aab2b6', '#d6dcdc'], {}), wood: mat(['#140a08', '#2e1a10', '#4e2e1a', '#724828', '#9a6a3e', '#c2945e'], {}),
    black: mat(['#040308', '#0c0a14', '#181522', '#282336', '#3c364e', '#585070'], {}), blond: mat(['#4a2408', '#844a12', '#bc7c1e', '#e6ac34', '#fcd45c', '#fff0a4', '#ffffff'], { line: '#3a1c0c' })
  };
  const flameM = (a, b, c, d, e) => mat([a, b, c, d, e], { line: a, dt: 0.5 });
  const F = { green: flameM('#0c4a24', '#1e8a3e', '#4fd86a', '#b0ff9a', '#f6ffe4'), fire: flameM('#6a1408', '#c83a10', '#ff8424', '#ffd05a', '#fffbe0'), blue: flameM('#10306a', '#2464c0', '#4aa8f4', '#a4e4ff', '#f4ffff'), violet: flameM('#34106a', '#6a30b8', '#a868f0', '#dcb4ff', '#fdf4ff'), gold: flameM('#7a4408', '#d08a1c', '#ffc83c', '#ffee9a', '#ffffff') };

  /* 兩節的肢體：a 根部、c 末端；bend 關節往哪一側凸、凸多少；r 三個粗細 */
  const joint = (a, c, bend, k) => { const u = k === undefined ? 0.5 : k, dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1; return [a[0] + dx * u - dy / l * bend, a[1] + dy * u + dx / l * bend]; };
  const seg = (a, b, r0, r1, n) => { const o = [], m = n || 5; for (let i = 0; i <= m; i++) { const u = i / m, k = Math.sin(u * Math.PI) * 0.1; o.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (r0 + (r1 - r0) * u) * (1 + k)]); } return o; };
  /* 一束束的頭髮／鬃毛：P 走向（含粗細），n 條明暗相間 */
  const strand = (n, ph) => (s, v) => { const k = Math.sin(v * n + (ph || 0) + s * 0.05); return k > 0.55 ? 0.17 : k < -0.4 ? -0.16 : 0; };
  /* 毛皮：一撮一撮深淺不同的短毛，給 drape 的 mark 用 */
  const furry = (n, m) => (u, t) => { const a = Math.floor(u * n), k = t * m + hash(a, 3) * 1.7, b = Math.floor(k), q = k - b; return (hash(a, b) - 0.5) * 0.2 + (q > 0.8 ? -0.16 : q < 0.22 ? 0.09 : 0); };
  /* 沿著一段手臂套上去的環（臂環、護腕、綁帶）：a→b 的第 u0…u1 段 */
  const cuff = (g, a, b, u0, u1, r, m, o) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * r, ny = dx / l * r, P = u => [a[0] + dx * u, a[1] + dy * u], p = P(u0), q = P(u1), c = (o && o.c || 0.12) * r, tx = dx / l * c, ty = dy / l * c, sg = nx * 0.44 + ny * 0.72 > 0 ? 1 : -1; g.poly([[p[0] + nx, p[1] + ny], [p[0] - tx, p[1] - ty], [p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + tx, q[1] + ty], [q[0] + nx, q[1] + ny]], m, { l: o && o.l || 0.6, b: r * 0.55, g: [0, 0] }); if (o && o.rp) for (let u = u0 + o.rp / l; u < u1; u += o.rp / l) { const v = P(u); g.l(v[0] + nx * 0.8, v[1] + ny * 0.8, v[0] - nx * 0.8, v[1] - ny * 0.8, m.h[1], 0.7); } void sg; return g; };
  /* 武器：原點在握把，畫在圖的正中央。給 fist（手套或皮膚的材質）就連握著它的拳頭一起畫，手永遠貼著握把轉；回傳 [握著的, 單獨的] */
  function weapon(z, W, H, fn, fist) {
    const one = m => small(z, () => sprite(W, H, part => { const T = frame(0, -(R(H * ds()) / 2 - 5) / ds(), 0, 1); fn(part, T); if (m) part(g => { g.blob(...T(0, 0.2), 3.3, 2.9, 0, m, { gain: 0.9 }); g.l(...T(-2.4, 1), ...T(2.6, 1), m.h[1], 0.8); g.l(...T(-2.2, -0.9), ...T(2.2, -0.9), m.h[m.h.length - 2], 0.8); }); }, true))(); return [one(fist), one(null)];
  }
  /* 一段弧形的甲片（肩甲的每一層、裙甲）：從 a0 到 a1，內外半徑 */
  const lame = (x, y, r0, r1, a0, a1, sq) => { const o = [], n = 9, k = sq || 1; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([x + Math.cos(a) * r1, y + Math.sin(a) * r1 * k]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; o.push([x + Math.cos(a) * r0, y + Math.sin(a) * r0 * k]); } return o; };
  return { M, F, joint, seg, strand, furry, cuff, weapon, lame, wob, small };
})();
