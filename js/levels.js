'use strict';
/* ===== 關卡 =====
 * 房間格局（PLANS）：十四張手工設計的平面圖——柱子怎麼擺、機關放哪裡、房間多長多寬。
 * 機關（room.haz）：每個場景有自己的一套（SCENES 的 hz），同一張平面圖放進不同場景就是不同的打法。敵我都會中招，清場後全部停下來。
 *   spike 地刺：先冒尖、再彈出　bramble 荊棘：走進去變慢，揮武器可以砍掉　water 淺水：變慢
 *   ice 薄冰：會打滑　geyser 噴口：冒泡之後噴發　bar 旋焰石：火球排成一列繞著石柱轉
 * 特殊房型：gauntlet 機關長廊、rift 仙丘裂隙、spring 聖泉。獎勵台（pedestal）三選一。
 * 流程：每層八間（開場 → 兩間戰鬥 → 岔路 → 兩間戰鬥（後一間必有菁英門） → 營火 → 首領）、路線圖、層間過場、中途存檔續玩。 */

/* ---------- 平面圖：座標是 0～1 的比例，w/h 是房間大小（1 格＝90） ----------
 * p：柱子 [x, y, 半徑]　a：區域機關 [x, y, 寬格, 高格, 相位]（1 格＝45）　o：點狀機關 [x, y] */
const PLANS = [
  { id: 'hall', name: '長廊', w: 8, h: 15, p: [[.24, .24, 30], [.76, .24, 30], [.24, .46, 30], [.76, .46, 30], [.24, .68, 30], [.76, .68, 30]], a: [[.5, .35, 4, 2, 0], [.5, .57, 4, 2, .5]], o: [[.5, .8]] },
  { id: 'wide', name: '橫廳', w: 15, h: 9, p: [[.2, .3, 30], [.2, .7, 30], [.5, .24, 30], [.5, .76, 30], [.8, .3, 30]], a: [[.35, .5, 2, 5, 0], [.65, .5, 2, 5, .5]], o: [[.5, .5]] },
  { id: 'cross', name: '十字路', w: 12, h: 12, p: [[.26, .26, 36], [.26, .15, 26], [.15, .26, 26], [.74, .26, 36], [.85, .26, 26], [.74, .15, 26], [.26, .74, 36], [.15, .74, 26], [.26, .85, 26]], a: [[.5, .28, 3, 2, 0], [.28, .5, 2, 3, .33], [.72, .5, 2, 3, .66]], o: [[.5, .5]] },
  { id: 'gate', name: '隘口', w: 11, h: 13, p: [[.06, .5, 34], [.17, .5, 34], [.46, .5, 34], [.56, .5, 34], [.84, .5, 34], [.95, .5, 34]], a: [[.315, .5, 3, 2, 0], [.7, .5, 3, 2, .5]], o: [[.3, .24], [.7, .76]] },
  { id: 'cloister', name: '迴廊', w: 13, h: 13, p: [[.32, .32, 32], [.5, .28, 26], [.68, .32, 32], [.28, .5, 26], [.72, .5, 26], [.32, .68, 32], [.5, .72, 26], [.68, .68, 32]], a: [[.5, .14, 5, 2, 0], [.13, .5, 2, 5, .5]], o: [[.5, .5]] },
  { id: 'isles', name: '群石', w: 13, h: 12, p: [[.24, .3, 36], [.32, .37, 26], [.22, .41, 24], [.7, .24, 36], [.78, .32, 26], [.48, .68, 36], [.57, .74, 26], [.4, .75, 24]], a: [[.5, .42, 3, 3, 0], [.24, .7, 3, 3, .4], [.76, .54, 3, 3, .7]], o: [[.5, .16]] },
  { id: 'zigzag', name: '之字路', w: 10, h: 14, p: [[.07, .33, 32], [.2, .33, 32], [.33, .33, 32], [.93, .6, 32], [.8, .6, 32], [.67, .6, 32]], a: [[.55, .33, 3, 2, 0], [.44, .6, 3, 2, .5]], o: [[.3, .78], [.72, .18]] },
  { id: 'arena', name: '鬥技場', w: 13, h: 13, p: [[.12, .12, 38], [.88, .12, 38], [.12, .88, 38]], a: [[.5, .27, 4, 2, 0], [.5, .73, 4, 2, .5], [.27, .5, 2, 4, .25], [.73, .5, 2, 4, .75]], o: [[.5, .5]] },
  { id: 'shrine', name: '環形祭壇', w: 12, h: 13, p: [[.5, .16, 40], [.32, .2, 28], [.68, .2, 28], [.2, .32, 28], [.8, .32, 28]], a: [[.5, .4, 5, 2, 0], [.25, .62, 2, 3, .5]], o: [[.5, .62]] },
  { id: 'crypt', name: '柱廳', w: 12, h: 12, p: [[.25, .25, 28], [.5, .25, 28], [.75, .25, 28], [.25, .5, 28], [.75, .5, 28], [.25, .75, 28], [.5, .75, 28]], a: [[.375, .38, 2, 2, 0], [.625, .38, 2, 2, .5], [.375, .62, 2, 2, .5], [.625, .62, 2, 2, 0]], o: [[.5, .5]] },
  { id: 'twins', name: '雙子石', w: 13, h: 11, p: [[.5, .2, 34], [.5, .8, 34]], a: [[.5, .5, 2, 4, 0]], o: [[.26, .5], [.74, .46]] },
  { id: 'slalom', name: '斜列石', w: 12, h: 13, p: [[.2, .22, 32], [.36, .36, 32], [.52, .5, 32], [.68, .64, 32]], a: [[.7, .3, 3, 3, 0], [.3, .68, 3, 3, .5]], o: [[.78, .46]] },
  { id: 'checker', name: '棋盤地', w: 12, h: 12, p: [[.14, .14, 30], [.86, .14, 30], [.14, .86, 30]], a: [[.3, .3, 2, 2, 0], [.5, .3, 2, 2, .5], [.7, .3, 2, 2, 0], [.3, .5, 2, 2, .5], [.5, .5, 2, 2, 0], [.7, .5, 2, 2, .5], [.3, .7, 2, 2, 0], [.5, .7, 2, 2, .5]], o: [] },
  { id: 'narrows', name: '窄道', w: 8, h: 13, p: [[.5, .28, 40], [.5, .5, 34], [.5, .7, 40]], a: [[.22, .39, 3, 2, 0], [.78, .39, 3, 2, .5], [.22, .6, 3, 2, .5]], o: [] }
];
const HAZ_TIP = {
  spike: '地刺會先冒尖再彈出——把敵人引過去', bramble: '荊棘會拖慢腳步，揮武器可以砍掉', water: '踩進水裡會變慢，敵人也一樣',
  ice: '薄冰會打滑，提早轉向', geyser: '地面冒泡就快離開，要噴發了', bar: '旋焰石的火球敵我不分，跟著空隙走'
};
const HAZ_SPIKE = { per: 3.4, warn: 1.9, up: 2.6 }, HAZ_GEY = { per: 4.4, warn: 2.8, up: 3.9, r: 64 };

/* 用一張平面圖擺出戰鬥房；回傳 false 表示這間不用平面圖 */
function planPick(run, ok) { const easy = run.depth < 2, all = PLANS.filter(p => (!ok || ok(p)) && !(p.m && !PX.on)), ps = all.filter(p => !(run.plans || []).includes(p.id) && !(easy && (p.v || p.m))),   /* 第一間不放深淵 */
    p = pick(ps.length ? ps : all); run.plans = (run.plans || []).concat(p.id).slice(-20); return p; }
function planApply(room, plan) {
  const W = room.W, H = room.H, far = (x, y, m) => Math.hypot(x - (W - 120), y - (H - 120)) > m;
  room.plan = plan; let fx = Math.random() < 0.5; if (plan.v) { const cnt = f => { const r = { W, H, pits: [], pillars: [] }; for (const [x, y, w, h] of plan.v) pitAdd(r, (f ? 1 - x : x) * W, y * H, w, h); return r.pits.length; }, a = cnt(false), b = cnt(true); if (a !== b) fx = b > a; }   // 有深淵時，選能放下比較多深淵的那一面
          // 左右鏡射：同一張圖有兩種樣子（主角永遠從右下角進來）
  const X = x => (fx ? 1 - x : x) * W;
  for (const [x, y, r] of plan.p) if (far(X(x), y * H, r + 90)) room.pillars.push({ x: X(x), y: y * H, r });
  if (!PX.on) return;                                       // 機關只有像素畫風有畫
  const run = G.run, hz = (room.scene || {}).hz || {}, k = [0.55, 0.75, 0.9, 0.9][run.biome];   // 第一間先不放機關
  if (run.biome === 0 && run.roomNo < 2) return;   // 第一間先不放機關
  const pv = (plan.v || []).map(([x, y, w, h]) => pitAdd(room, X(x), y * H, w, h) ? room.pits[room.pits.length - 1] : null); if (plan.isle) room.isle = [X(plan.isle[0]), plan.isle[1] * H, plan.isle[2] * 22.5, plan.isle[3] * 22.5];
  let n = 0; const top = [2, 3, 4, 4][run.biome], wet = room.scene.hz && (hz.a === 'water' || hz.a === 'ice');
  for (const [x, y, w, h, ph] of shuffle(plan.a.slice())) if (hz.a && n < (plan.id === 'checker' ? 8 : wet ? top + 1 : top) && (Math.random() < k || !n)) { if (hazArea(room, hz.a, X(x), y * H, w, h, ph)) n++; }
  for (const [x, y] of plan.o) if (hz.o && Math.random() < k) hazPoint(room, hz.o, X(x), y * H);
  if (plan.m) mvPlace(room, plan.m, fx, pv); if (room.isle) for (const [x, y] of [[-86, -44], [86, -44], [-86, 48], [86, 48], [0, 84]]) potAdd(room, 'gold', room.isle[0] + x, room.isle[1] + y);   // 湖心島上放著金罐，搭浮石或衝刺過去拿
}
function hazArea(room, k, cx, cy, tw, th, ph) {
  const T = 45; let x = Math.round((cx - tw * T / 2) / T) * T, y = Math.round((cy - th * T / 2) / T) * T; const w = tw * T, h = th * T;
  x = clamp(x, 0, Math.floor((room.W - w) / T) * T); y = clamp(y, 0, Math.floor((room.H - h) / T) * T);
  const mx = x + w / 2, my = y + h / 2; if (Math.hypot(mx - (room.W - 120), my - (room.H - 120)) < 150 + Math.max(w, h) / 2) return false;   // 不放在入口
  if (room.pits.some(p => x < p.x + p.w + 20 && x + w > p.x - 20 && y < p.y + p.h + 20 && y + h > p.y - 20)) return false;
  if (k === 'bramble') { let n = 0; for (let i = 0; i < tw; i++) for (let j = 0; j < th; j++) { const bx = x + (i + .5) * T + rand(-7, 7), by = y + (j + .5) * T + rand(-7, 7); if (room.pillars.some(p => Math.hypot(p.x - bx, p.y - by) < p.r + 12)) continue; room.haz.push({ k, x: bx, y: by, r: 30, s: Math.random() }); n++; } return n > 0; }
  if (k === 'water' || k === 'ice') { room.haz.push({ k, x: mx, y: my, rx: w * (tw >= 10 ? 0.6 : 0.72), ry: h * 0.72, s: Math.random() * 9 }); return true; }
  room.haz.push({ k, x, y, w, h, ph: ph * HAZ_SPIKE.per }); return true;
}
function hazPoint(room, k, x, y, o = {}) {
  if (room.pits.some(p => rectDist(p, x, y) < 60)) return false;
  if (Math.hypot(x - (room.W - 120), y - (room.H - 120)) < 230) return false;
  if (k === 'geyser') room.haz.push({ k, x, y, ph: o.ph !== undefined ? o.ph : rand(HAZ_GEY.per), col: (room.scene.hz || {}).col || '#ff8a3a' });
  else {
    if (room.pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 40)) return false;
    room.pillars.push({ x, y, r: 22, bar: true });
    room.haz.push({ k, x, y, ang: rand(TAU), sp: (o.sp || 1.15) * (Math.random() < 0.5 ? -1 : 1), n: o.n || 4 + (G.run.biome > 1 ? 1 : 0), arms: o.arms || (G.run.biome > 0 ? 2 : 1), len: 0, col: (room.scene.hz || {}).col || '#ff8a3a' });
  }
  return true;
}
/* ---------- 機關：每幀 ---------- */
function spikeState(h) { const c = (G.room.hzT + h.ph) % HAZ_SPIKE.per; return c < HAZ_SPIKE.warn ? 0 : c < HAZ_SPIKE.up ? 1 : 2; }
function geyState(h) { const c = (G.room.hzT + h.ph) % HAZ_GEY.per; return c < HAZ_GEY.warn ? 0 : c < HAZ_GEY.up ? 1 : 2; }
function inEll(h, o) { const dx = Math.abs(o.x - h.x) / h.rx, dy = Math.abs(o.y - h.y) / h.ry; return h.rx > h.ry * 3 ? dx < 0.96 && dy < 0.96 : dx * dx + dy * dy < 0.86; }
function hazSlow(o) { const hs = G.room && G.room.haz, q = G.room && G.room.q; if (q && q.sh && !G.room.cleared && !tideDry(o, q.sh)) return 0.7; if (!hs || !hs.length) return 1; for (const h of hs) { if (h.k === 'water' && inEll(h, o)) return 0.68; if (h.k === 'bramble' && !h.cut && Math.hypot(h.x - o.x, h.y - o.y) < h.r) return 0.5; } return 1; }
function onIce(o) { const hs = G.room && G.room.haz; return !!hs && hs.some(h => h.k === 'ice' && inEll(h, o)); }
function hazHit(o, dmgP, dmgE, col, k, src) {                   // 打到主角或敵人；敵人各自有半秒的間隔，菁英只吃四成
  const run = G.run; if (o === G.P) { if (G.P.dashT <= 0) { G.hurtSrc = k; hurtPlayer(dmgP * run.dmgScale, src, true); } return; }
  if (o.hzT > G.t || o.boss) return; o.hzT = G.t + 0.55; damageEnemy(o, dmgE * run.hpScale * (o.elite ? 0.4 : 1), { color: col, stagger: true });
}
function updateHaz(dt) {
  const room = G.room; if (!room || !room.haz || !room.haz.length) return;
  const live = room.type === 'gauntlet' ? !room.gDone : !room.cleared; room.hzOn = lerp(room.hzOn === undefined ? 1 : room.hzOn, live ? 1 : 0, Math.min(1, dt * 5)); if (!live) return;
  room.hzT = (room.hzT || 0) + dt; const foes = G.enemies.filter(e => !e.dead && !e.passive && e.state === 'active' && !e.def.fly), all = foes.concat(G.P);
  for (const h of room.haz) {
    if (h.k === 'spike') { const st = spikeState(h); if (st === 2) { if (h.last !== 2 && Math.hypot(h.x + h.w / 2 - G.P.x, h.y + h.h / 2 - G.P.y) < 330) Sfx.play('tele'); for (const o of all) if (o.x > h.x - 4 && o.x < h.x + h.w + 4 && o.y > h.y - 2 && o.y < h.y + h.h + 6) hazHit(o, 6, 26, '#d8e0ea', 'spike'); } h.last = st; }
    else if (h.k === 'geyser') { const st = geyState(h); if (st === 2) { if (h.last !== 2) { burst(h.x, h.y, 14, h.col, { s1: 120, vz1: 420 }); if (Math.hypot(h.x - G.P.x, h.y - G.P.y) < 420) Sfx.play('explode'); } for (const o of all) if (Math.hypot(o.x - h.x, o.y - h.y) < HAZ_GEY.r) hazHit(o, 8, 34, h.col, 'geyser', h); } h.last = st; }
    else if (h.k === 'bar') {
      h.ang += h.sp * dt; h.len = Math.min(1, h.len + dt * 0.6);
      for (const o of all) { const d = Math.hypot(o.x - h.x, o.y - h.y); if (d > 60 + h.n * 34) continue; let hit = false; for (let a = 0; a < h.arms && !hit; a++) for (let i = 0; i < h.n; i++) { const q = (54 + i * 34) * h.len, an = h.ang + a * TAU / h.arms; if (Math.hypot(h.x + Math.cos(an) * q - o.x, h.y + Math.sin(an) * q - o.y) < 13 + Math.min(o.r, 20) * 0.6) { hit = true; break; } } if (hit) hazHit(o, 6, 18, h.col, 'bar'); }
    }
  }
}
function cutBramble(ang, range) {                            // 揮武器時砍掉前方的荊棘
  const room = G.room, P = G.P; if (!room.haz) return; let n = 0;
  for (const h of room.haz) if (h.k === 'bramble' && !h.cut) { const d = Math.hypot(h.x - P.x, h.y - P.y); if (d < h.r + 14 || d < range + 10 && Math.abs(angDiff(ang, Math.atan2(h.y - P.y, h.x - P.x))) < 1.1) { h.cut = true; n++; burst(h.x, h.y, 6, '#5a8a3a', { s1: 130, vz1: 160, glow: false }); } }
  if (n) Sfx.play('hit');
}
function hazTips(room) {                                    // 每種機關第一次遇到時提示一次
  if (window.BT || !room.haz || room.q) return; if (room.pits.length && !(Story.st().hz || {}).pit) { (Story.st().hz = Story.st().hz || {}).pit = 1; saveGame(); after(1.9, () => { if (G.room === room) notice('深淵：衝刺可以越過，也可以把敵人打下去', '#c8f0ff'); }); return; }
  const seen = Story.st().hz = Story.st().hz || {};
  for (const h of room.mv.concat(room.haz)) if (!seen[h.k]) { seen[h.k] = 1; saveGame(); after(1.9, () => { if (G.room === room) notice(HAZ_TIP[h.k], '#c8f0ff'); }); return; }
}
/* 尋路：從主角的位置往外擴散，算出整間房每一格離主角多遠；看不見主角的敵人就沿著距離變小的方向走。每 0.2 秒重算一次 */
const NAV = { C: 30, room: null, t: -9, w: 0, h: 0, d: null, wall: null, q: null };
function navUpdate() {
  const room = G.room, P = G.P, C = NAV.C;
  if (NAV.room !== room) {
    NAV.room = room; NAV.w = Math.ceil(room.W / C); NAV.h = Math.ceil(room.H / C); const n = NAV.w * NAV.h; NAV.d = new Int16Array(n); NAV.wall = new Uint8Array(n); NAV.q = new Int32Array(n);
    for (let y = 0; y < NAV.h; y++) for (let x = 0; x < NAV.w; x++) { const cx = (x + .5) * C, cy = (y + .5) * C; if (cx < 18 || cy < 18 || cx > room.W - 18 || cy > room.H - 18 || room.pillars.some(p => Math.hypot(p.x - cx, p.y - cy) < p.r + 26) || room.pits.some(p => rectDist(p, cx, cy) < 10)) NAV.wall[y * NAV.w + x] = 1; }
  } else if (G.t - NAV.t < 0.2 && G.t >= NAV.t) return;
  NAV.t = G.t; const { w, h, d, wall, q } = NAV; d.fill(-1); let a = 0, b = 0; const px = clamp(P.x / C | 0, 0, w - 1), py = clamp(P.y / C | 0, 0, h - 1);
  for (let y = py - 1; y <= py + 1; y++) for (let x = px - 1; x <= px + 1; x++) if (x >= 0 && y >= 0 && x < w && y < h && (x === px && y === py || !wall[y * w + x])) { const k = y * w + x; d[k] = x === px && y === py ? 0 : 1; q[b++] = k; }
  while (a < b) { const k = q[a++], x = k % w, y = k / w | 0, v = d[k] + 1; for (let m = 0; m < 4; m++) { const nx = x + (m === 0) - (m === 1), ny = y + (m === 2) - (m === 3); if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const j = ny * w + nx; if (d[j] < 0 && !wall[j]) { d[j] = v; q[b++] = j; } } }
}
function seesPlayer(e, shoot) {                                    // 和主角之間有沒有柱子擋著（用敵人自己的寬度算）
  const P = G.P, dx = P.x - e.x, dy = P.y - e.y, L = dx * dx + dy * dy || 1, m = Math.min(e.r, 24) * 0.8;
  for (const p of G.room.pillars) { const u = clamp(((p.x - e.x) * dx + (p.y - e.y) * dy) / L, 0, 1); if (Math.hypot(e.x + dx * u - p.x, e.y + dy * u - p.y) < p.r + m) return false; } return shoot || !pitBetween(e);   // 射擊可以越過深淵，走路不行
}
function navAng(e) {                                        // 追擊時該往哪個方向走
  if (e.navT > G.t && e.navT - G.t < 0.3) return e.nav === null ? angTo(e, G.P) : e.nav;
  e.navT = G.t + 0.14; e.nav = null; if (e.def.fly || e.boss || seesPlayer(e)) return angTo(e, G.P);
  navUpdate(); const { w, h, d, wall, C } = NAV; let x = clamp(e.x / C | 0, 0, w - 1), y = clamp(e.y / C | 0, 0, h - 1), best = null, bv = 1e9;
  const from = wall[y * w + x] ? 2 : 1;                     // 貼著柱子時找遠一點的格子
  for (let j = -from; j <= from; j++) for (let i = -from; i <= from; i++) { if (!i && !j) continue; const nx = x + i, ny = y + j; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const k = ny * w + nx; if (wall[k] || d[k] < 0) continue; if (from === 1 && i && j && (wall[y * w + nx] || wall[ny * w + x])) continue; const v = d[k] + Math.hypot(i, j) * (from === 2 ? 1 : 0.1); if (v < bv) { bv = v; best = [nx, ny]; } }
  if (!best) return angTo(e, G.P); e.nav = Math.atan2((best[1] + .5) * C - e.y, (best[0] + .5) * C - e.x); return e.nav;
}

/* ---------- 特殊房型 ---------- */
function roomSize(type, room, plan) {
  if (type === 'gauntlet') { room.W = 8 * 90; room.H = 19 * 90; } else if (type === 'vault') { room.W = 990; room.H = 990; } else if (type === 'rift' || type === 'spring') room.W = room.H = 760; else if (plan) { room.W = plan.w * 90; room.H = plan.h * 90; }
}
function pedestals(room, rewards, y) {
  rewards.forEach((r, i) => room.objs.push({ kind: 'pedestal', reward: r, x: room.W * (0.26 + 0.24 * i), y, r: 20, get label() { return '選擇　' + rewardName(r); }, fn: o => {
    for (const q of room.objs) if (q.kind === 'pedestal') { q.used = true; if (q !== o) burst(q.x, q.y, 10, '#8a9098', { glow: false }); } o.taken = true; Sfx.play('boon'); ringFx(o.x, o.y, 100, rewardColor(r), 0.5); room.gDone = true;
    if (room.type === 'gauntlet' && !room.gHit) { gainRune(wantedRune(), 1, 0.9); after(0.5, () => notice('毫髮無傷！', '#ffe08a')); fateSet('gauntlet'); }
    giveReward(r, () => { if (!G.room.doors.some(d => d.open)) openDoors(); });
  } }));
}
function trio(list) { return shuffle(list).slice(0, 3); }
function buildSpecial(room) {
  const run = G.run, W = room.W, H = room.H; room.cleared = true; room.special = true;
  if (room.type === 'spring') {
    room.objs.push({ kind: 'fountain', x: W / 2, y: H * 0.42, r: 44, label: '飲用聖泉（回復 40% 生命' + (run.curse > 0 ? '、洗去血誓' : '') + '）', fn: o => { o.used = true; healPlayer(G.P.maxHp * 0.4); if (run.curse > 0) { run.curse = 0; notice('血誓被泉水洗去了', '#8fe0ff'); } Sfx.play('heal'); } });
    room.pillars.push({ x: W * .2, y: H * .22, r: 28 }, { x: W * .8, y: H * .22, r: 28 }, { x: W * .2, y: H * .72, r: 28 }); return;
  }
  const g1 = pick(MAIN_GODS), g2 = pick(MAIN_GODS.filter(g => g !== g1)), up = Object.keys(G.P.boons).length > 0;
  if (room.type === 'rift') {
    room.pillars.push({ x: W * .12, y: H * .5, r: 30 }, { x: W * .88, y: H * .5, r: 30 }, { x: W * .2, y: H * .84, r: 26 });
    pedestals(room, [{ type: 'boon', god: g1, elite: true }].concat(trio([{ type: 'boon', god: g2, elite: true }, { type: 'heart' }, { type: 'rune', rune: wantedRune(), elite: true }].concat(up ? [{ type: 'pom' }] : [], run.hammers < 2 ? [{ type: 'hammer' }] : [])).slice(0, 2)), H * 0.36); return;
  }
  // 機關長廊：由下往上五道關，每道從四種裡抽一種（不連續重複）
  const hz = room.scene.hz || {}, liq = hz.a === 'ice' ? 'ice' : 'water', bands = ['spikes', 'bars', 'geysers', 'mix']; let last = '';
  if (PX.on) for (let i = 0; i < 5; i++) {
    const y = H * (0.76 - i * 0.125); let b = pick(bands.filter(q => q !== last)); last = b;
    if (b === 'spikes') { for (let j = 0; j < 4; j++) hazArea(room, 'spike', W * (0.125 + 0.25 * j), y, 4, 3, j % 2 ? 0.5 : 0); }
    else if (b === 'bars') { hazPoint(room, 'bar', W * 0.27, y, { sp: 1.35, n: 4, arms: 2 }); hazPoint(room, 'bar', W * 0.75, y, { sp: 1.35, n: 4, arms: 2 }); }
    else if (b === 'geysers') for (let j = 0; j < 5; j++) hazPoint(room, 'geyser', W * (0.1 + 0.2 * j), y + (j % 2 ? 26 : -26), { ph: j * 0.88 });
    else { hazArea(room, liq, W * 0.5, y, 12, 2, 0); hazArea(room, 'spike', W * 0.28, y, 4, 2, 0); hazArea(room, 'spike', W * 0.72, y, 4, 2, 0.5); }
  }
  pedestals(room, [{ type: 'boon', god: g1 }].concat(trio([{ type: 'boon', god: g2 }, { type: 'heart' }, { type: 'gold', elite: true }, { type: 'dark', elite: true }].concat(up ? [{ type: 'pom' }] : [], run.hammers < 2 ? [{ type: 'hammer' }] : [])).slice(0, 2)), 170);
}
/* 仙丘裂隙：領完獎勵後，偶爾在牆邊裂開一道光；付出生命進去，不佔房間數 */
function riftRoll(room) {
  const run = G.run; if (window.BT || room.type !== 'combat' || run.roomNo < 2 || room.ev || (run.riftB || {})[run.biome] || Math.random() > 0.3) return;
  (run.riftB = run.riftB || {})[run.biome] = true; const p = eventSpot(room);
  room.objs.push({ kind: 'riftgate', x: p.x, y: p.y, r: 24, get cost() { return Math.max(1, Math.round(G.P.maxHp * 0.2)); }, get label() { return G.P.hp > this.cost ? `踏進仙丘裂隙（付出 ${this.cost} 生命）` : `仙丘裂隙（需要高於 ${this.cost} 生命）`; }, fn: o => {
    const P = G.P; if (P.hp <= o.cost) { Sfx.play('deny'); return; } if (G.fade.dir === 1) return; P.hp -= o.cost; o.used = true; floatText(P.x, P.y, '-' + o.cost, '#d0a8ff', true); flashScreen('#c9a8ff', 0.4, 0.5); Sfx.play('door'); fateSet('rift'); fadeTo(() => enterRoom({ type: 'rift', side: true, reward: { type: 'rift' } }));
  } });
  Sfx.play('tele'); ringFx(p.x, p.y, 120, '#c9a8ff', 0.6); notice('地面裂開了一道光', '#c9a8ff');
}
const SPECIAL_SAY = {
  gauntlet: ['機關長廊', '穿過五道機關，獎勵在另一頭等你', '#ffb35a'], rift: ['仙丘裂隙', '付過代價的人，可以挑一樣帶走', '#c9a8ff'], spring: ['聖泉', '喝一口，歇一會兒', '#8fe0ff'], vault: ['拉布列康的寶庫', '沙漏一翻，砸得到的都是你的', '#ffd76a']
};

/* ---------- 流程：每層的門怎麼開 ---------- */
function stageDoors(n) {                                    // n＝下一間是本層第幾間
  const run = G.run, room = G.room;
  if (room.type === 'boss' && !room.mid) return [{ type: 'combat', reward: { type: 'boon', god: pick(MAIN_GODS) }, nextBiome: true }];
  if (n === ROOMS_PER_BIOME) return [{ type: 'boss', reward: { type: 'boss' } }];
  if (n === ROOMS_PER_BIOME - 1) return [{ type: 'rest', reward: { type: 'shop' } }];
  if (run.biome === 3 && n === MID_ROOM) return [{ type: 'boss', reward: { type: 'boss' } }];   // 第四章的半路上還有一條龍
  if (n === (run.biome === 3 ? 5 : 4)) {                    // 岔路：三扇門通往三種不同的特殊房
    const ks = ['trial', 'gauntlet', 'spring']; if (PX.on) ks.push('vault'); if (run.sideK) ks.splice(ks.indexOf(run.sideK), ks.includes(run.sideK) ? 1 : 0);
    const out = PX.on ? ['npc', STAGE_ROOM[run.biome], pick(ks)] : ['npc'].concat(shuffle(ks).slice(0, 2)); if (G.P.hp / G.P.maxHp < 0.35 && !out.includes('spring')) out[2] = 'spring';   // 每一層的岔路：這一層的住民、這一層限定的關卡、再加一種通用的；傷得重的時候一定看得到聖泉
    return shuffle(out).map(k => ({ type: k, reward: k === 'npc' ? { type: k, who: layerNpc(run.biome) } : { type: k } }));
  }
  const ex = new Set(), k = Math.random() < 0.35 ? 3 : 2, opts = []; for (let i = 0; i < k; i++) opts.push({ type: 'combat', reward: weightedReward(ex) });
  if (((run.biome === 0 && n === 3 && run.hammers < 1) || (run.biome === 1 && n === 2 && run.hammers < 2)) && !opts.some(o => o.reward.type === 'hammer')) opts[0].reward = { type: 'hammer' };   // 每輪前半一定有機會拿到武器強化
  const last = n === ROOMS_PER_BIOME - 2; if (last || n >= 3 && Math.random() < 0.4 + 0.15 * gv('elite')) { const c = opts.filter(o => o.reward.type !== 'hammer'); if (c.length) { const o = pick(c); o.elite = true; o.reward.elite = true; } }   // 營火前的最後一間必有菁英門
  if (PX.on && !last && n > 2 && Math.random() < 0.34) { const k = pick(['trial', 'gauntlet', 'vault']); run.sideK = k; const i = opts.length > 2 ? opts.findIndex(o => !o.elite && o.reward.type !== 'hammer') : opts.length; if (i >= 0) opts[i] = { type: k, reward: { type: k } }; }   // 偶爾在平常的門裡混進一間特殊房
  return opts;
}
/* 路線圖：這一層走過的與還沒走的 */
function routeNodes() {
  const run = G.run, r = run.route || []; return Array.from({ length: ROOMS_PER_BIOME }, (_, i) => {
    const n = i + 1, v = r[i], cur = n === run.roomNo; if (v) return { icon: v.icon, col: v.col, elite: v.elite, cur, done: !cur };
    return n === ROOMS_PER_BIOME ? { icon: 'skull', col: '#ff5a4a' } : n === ROOMS_PER_BIOME - 1 ? { icon: 'shop', col: '#ffd76a' } : run.biome === 3 && n === MID_ROOM ? { icon: 'skull', col: '#ffb03a' } : n === (run.biome === 3 ? 5 : 4) ? { icon: 'triskele', col: '#7fe0ff' } : { icon: '', col: '#8a94a0' };
  });
}
function routeAdd(d) { const run = G.run; if (d.nextBiome || !run.route) run.route = []; const r = d.reward || { type: 'boss' }; run.route.push({ icon: rewardIcon(r), col: rewardColor(r), elite: !!d.elite }); }

/* ---------- 層間過場：每次換層播一段沒看過的 ---------- */
const INTERLUDE = {
  1: [
    [['narr', 'n', '螺旋階梯往上，越走越熱。最後一階踩下去的時候，腳底是燙的。'], ['cael', 'n', '……這裡以前是麥田。'], ['narr', 'n', '焦黑的平原上，十二塊立石圍著什麼東西跪成一圈。跪著的，連石頭也是。']],
    [['narr', 'n', '塚門在身後關上。風從平原另一頭吹來，帶著灰，也帶著很輕的歌聲。'], ['cael', 'a', '是搖籃曲。'], ['narr', 'n', '你加快了腳步。唱歌的人，沒有一個還在。']],
    [['narr', 'n', '你在平原邊緣看見一排小小的鞋子，整整齊齊，鞋尖朝著立石。'], ['cael', 'n', '……'], ['narr', 'n', '你把它們一雙一雙轉過來，朝著回家的方向。然後繼續走。']]
  ],
  2: [
    [['narr', 'n', '平原的盡頭是海。一艘沒有槳的小船等在那裡，船底乾得像從來沒碰過水。'], ['manannan', 's', '上來吧。這一段我載你，不收錢。'], ['narr', 'n', '浪頭上，一座玻璃塔把月光折成了碎片。']],
    [['narr', 'n', '海面結了一層薄冰。每走一步，腳下就亮一下，像有人在水底提著燈。'], ['cael', 'n', '下面的人……是在替我照路嗎？'], ['narr', 'n', '沒有人回答。但燈一直亮到塔門口。']],
    [['narr', 'n', '塔的影子比塔先到。你走進影子裡，聽見高處有個女人在哼歌。'], ['cael', 'n', '魯格說過，他母親被關在這裡。'], ['narr', 'n', '歌聲停了一下，像是聽見了誰的名字。然後又繼續唱。']]
  ],
  3: [
    [['narr', 'n', '你掉了很久。久到開始懷疑「底」是不是真的存在。'], ['narr', 'n', '然後是水聲。一座大得看不見對岸的地底湖，水底下有兩個影子，一紅一白，纏在一起。'], ['cael', 'a', '所以塔一直在晃……是因為牠們。'], ['morrigan', 'n', '塔、城、王座，都蓋在牠們背上。往前走，小戰士。人間在這條龍脈的另一頭。']],
    [['narr', 'n', '石壁上刻著一排又一排的字，越往下越舊。最底下那一行，連字都還沒發明，只有一道爪痕。'], ['cael', 'n', '……是牠們自己刻的？'], ['narr', 'n', '爪痕還是溫的。']],
    [['narr', 'n', '一個披狼皮的老人坐在路邊，對著空氣說話。'], ['cael', 'n', '你在跟誰說話？'], ['narr', 'n', '「跟你啊。」他說，「你上禮拜才回答我。」他看了你一眼，又補一句：「啊，還沒到上禮拜。」']]
  ]
};
function interlude(b) { if (window.BT || !INTERLUDE[b]) return; const s = Story.st(), k = s['inter' + b] || 0, L = INTERLUDE[b][k]; if (!L) return; after(0.45, () => Story.play(L, () => { s['inter' + b] = k + 1; saveGame(); })); }

/* ---------- 中途存檔：每進一間房記一次，關掉遊戲也能從那間房的門口繼續 ---------- */
const CP_KEYS = ['hp', 'maxHp', 'dashMax', 'castMax', 'defy', 'mods', 'weapon'];
function cpSave(d) {
  if (window.BT) return; const P = G.P, p = {}; for (const k of CP_KEYS) p[k] = P[k];
  p.boons = Object.values(P.boons).map(b => [b.def.id, b.rarity, b.lv]);
  SAVE.cp = { v: 1, d: { type: d.type, reward: d.reward, elite: d.elite, nextBiome: d.nextBiome, side: d.side }, run: JSON.parse(JSON.stringify(G.run)), P: p }; saveGame();
}
function cpInfo() { const c = SAVE.cp; if (!c || c.v !== 1 || !c.run || !c.P) return null; const nb = c.d.nextBiome, b = Math.min(BIOMES.length - 1, c.run.biome + (nb ? 1 : 0)); return { text: `${BIOMES[b].name}　第 ${nb ? 1 : c.run.roomNo + (c.d.side ? 0 : 1)} 間`, weapon: WEAPONS[c.run.weapon].name }; }
function cpResume() {
  const c = SAVE.cp; if (!cpInfo()) { SAVE.cp = null; return false; }
  PX.clear(); Sfx.init(); G.run = JSON.parse(JSON.stringify(c.run)); const P = G.P = newPlayer(c.run.weapon); for (const k of CP_KEYS) if (c.P[k] !== undefined) P[k] = c.P[k];
  P.mods = Object.assign({}, c.P.mods); for (const [id, rarity, lv] of c.P.boons) { const def = BOON_BY_ID[id]; if (!def) continue; const b = P.boons[id] = { def, rarity, lv }; if (def.slot !== 'passive') P.slots[def.slot] = b; }
  P.dashes = P.dashMax; P.cast = P.castMax; G.state = 'play'; G.paused = false; UI.hide(); Input.clear(); G.fade.a = 1; G.fade.dir = -1; enterRoom(Object.assign({}, c.d)); return true;
}
function bankRun(run) { SAVE.dark += run.dark || 0; SAVE.keys += run.keys || 0; for (const k in run.runes || {}) SAVE.rune[k] = (SAVE.rune[k] || 0) + run.runes[k]; }
function cpDrop() { const c = SAVE.cp; if (c && c.run) bankRun(c.run); SAVE.cp = null; saveGame(); }   // 放棄舊的一輪：撿到的東西照樣帶回
function leaveRun() { UI.hide(); G.paused = false; G.state = 'menu'; Music.set('hub'); Story.hideBark(); resetLists(); UI.menu(); }
