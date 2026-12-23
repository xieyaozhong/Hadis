'use strict';
/* ===== 地形與場地 =====
 * 深淵（room.pits）：走路不會掉下去，衝刺可以越過；衝刺停在半空就會摔落（扣一點生命、回到剛才站的地方）。
 *   敵人被擊退、或自己衝過頭，會直接掉下去；菁英、小首領與會飛的不會。
 * 可破壞物（room.pots）：陶罐、木箱、骨堆……打碎、衝刺撞碎都行，偶爾掉環幣。鬼火罐被打中會先發亮再爆炸，敵我不分。
 * 首領場地（ARENAS）：每位首領有自己的場地。
 * 拉布列康的寶庫：岔路房之一，限時內能砸多少算多少。 */

/* ---------- 新場景：每層一種，以深淵為主（接在原本五種後面） ---------- */
SCENES[0].push({ name: '迷霧渡口', pit: 1, hz: { a: 'water', o: 'geyser', col: '#8fd8d0' }, tint: 'rgba(60,110,120,0.32)', acc: '#5a8a8a', deco: ['plank', 'reed', 'puddle', 'plank'], prop: 'lantern', wall: 'roots', pitGlow: '#7fd8c8', pal: { trim: '#c8e0d0', glow: '#9fe8d8', ember: '#e0fff4', moss: '#3a6a5a', void1: '#0a2426', tileA: '#36484a', tileB: '#2e3e40', floor: '#243234' } });
SCENES[1].push({ name: '巨骨深谷', pit: 1, hz: { a: 'spike', o: 'geyser', col: '#ff8a4a' }, tint: 'rgba(150,90,60,0.28)', acc: '#b89a7a', deco: ['bone', 'skull', 'bone', 'ash'], prop: 'ribs', wall: 'cracks', lava: [0, 1], pitGlow: '#ff5a1a', pal: { trim: '#ecdcb0', glow: '#ff8a4a', ember: '#ffd8a0', moss: '#7a6a4a', void1: '#3a0e06', tileA: '#4c4034', tileB: '#40362c', floor: '#322a22' } });
SCENES[2].push({ name: '雲海斷廊', pit: 1, hz: { a: 'ice', o: 'bar', col: '#d8ecff' }, tint: 'rgba(130,170,240,0.26)', acc: '#dcecff', deco: ['frost', 'stars', 'rune'], prop: 'spire', wall: 'icicles', pitGlow: '#a8d0ff', pal: { trim: '#ffe9b0', glow: '#cfe4ff', ember: '#ffffff', moss: '#a8c0e8', void1: '#2a4a80', tileA: '#52688e', tileB: '#475c82', floor: '#3a4c70' } });

/* ---------- 新平面圖。v：深淵 [中心x, 中心y, 寬格, 高格]（1 格＝45） ---------- */
PLANS.push(
  { id: 'bridge', name: '斷橋', w: 11, h: 14, p: [[.24, .22, 30], [.76, .24, 30], [.24, .78, 30]], a: [[.5, .5, 3, 2, 0]], o: [[.5, .24]], v: [[.18, .5, 8, 4], [.82, .5, 8, 4]] },
  { id: 'well', name: '井口', w: 12, h: 12, p: [[.18, .22, 32], [.82, .24, 32], [.18, .8, 32]], a: [[.5, .16, 4, 2, 0], [.18, .5, 2, 3, .5]], o: [[.8, .56]], v: [[.5, .5, 5, 5]] },
  { id: 'chasm', name: '裂谷', w: 12, h: 14, p: [[.75, .3, 32], [.25, .64, 32]], a: [[.6, .46, 3, 2, 0]], o: [[.4, .8]], v: [[.21, .4, 10, 3], [.79, .6, 10, 3]] },
  { id: 'moat', name: '護城河', w: 13, h: 13, p: [[.5, .5, 34]], a: [[.8, .5, 2, 3, 0], [.13, .5, 2, 4, .5]], o: [[.5, .87]], v: [[.5, .33, 10, 3], [.5, .67, 10, 3], [.31, .5, 3, 6]] },
  { id: 'beams', name: '石樑', w: 13, h: 12, p: [[.35, .2, 26], [.65, .2, 26]], a: [[.35, .5, 3, 2, 0], [.65, .5, 3, 2, .5]], o: [], v: [[.2, .5, 4, 11], [.5, .5, 4, 11], [.8, .47, 4, 10]] },
  { id: 'cliff', name: '崖邊', w: 12, h: 13, p: [[.36, .34, 32], [.62, .52, 32], [.36, .72, 32]], a: [[.5, .2, 4, 2, 0]], o: [[.6, .78]], v: [[.08, .72, 4, 11], [.92, .42, 4, 10]] },
  { id: 'wells2', name: '雙井', w: 14, h: 11, p: [[.5, .24, 30], [.5, .78, 30]], a: [[.5, .5, 3, 3, 0]], o: [[.14, .78]], v: [[.29, .47, 4, 5], [.71, .5, 4, 5]] },
  { id: 'terrace', name: '梯田', w: 12, h: 14, p: [[.2, .3, 28], [.8, .44, 28], [.2, .8, 28]], a: [[.6, .36, 3, 2, 0]], o: [[.5, .6]], v: [[.55, .24, 8, 2], [.25, .5, 9, 2], [.66, .7, 7, 2]] },
  { id: 'tee', name: '丁字崖', w: 13, h: 13, p: [[.2, .72, 32], [.8, .62, 32]], a: [[.24, .52, 2, 3, 0]], o: [[.5, .2]], v: [[.5, .4, 13, 3], [.5, .62, 3, 6]] },
  { id: 'isle', name: '孤島', w: 13, h: 13, p: [[.5, .36, 34], [.36, .5, 26]], a: [[.62, .56, 3, 2, 0]], o: [[.5, .16]], v: [[.17, .62, 5, 5], [.83, .36, 5, 5], [.48, .84, 7, 3]] },
  { id: 'grove', name: '石陣', w: 12, h: 13, p: [[.2, .22, 26], [.4, .22, 26], [.62, .22, 26], [.82, .24, 26], [.3, .4, 26], [.52, .4, 26], [.73, .4, 26], [.2, .58, 26], [.42, .58, 26], [.64, .58, 26], [.3, .76, 26], [.52, .76, 26]], a: [[.41, .31, 2, 2, 0], [.62, .5, 2, 2, .5], [.3, .67, 2, 2, .25]], o: [] },
  { id: 'spokes', name: '輪輻', w: 13, h: 13, p: [[.5, .5, 40], [.5, .3, 26], [.5, .22, 26], [.32, .6, 26], [.25, .65, 26], [.68, .6, 26], [.75, .65, 26]], a: [[.35, .36, 3, 3, 0], [.65, .36, 3, 3, .5], [.5, .76, 3, 3, .25]], o: [[.2, .84]] },
  { id: 'lanes', name: '雙巷', w: 12, h: 12, p: [[.36, .24, 28], [.36, .35, 28], [.36, .46, 28], [.64, .5, 28], [.64, .61, 28], [.64, .72, 28]], a: [[.18, .44, 3, 2, 0], [.82, .5, 3, 2, .5], [.5, .48, 2, 3, .25]], o: [[.5, .82]] },
  { id: 'crescent', name: '新月', w: 13, h: 12, p: [[.3, .24, 28], [.22, .36, 30], [.19, .5, 32], [.22, .64, 30], [.3, .76, 28]], a: [[.5, .3, 4, 2, 0], [.5, .7, 4, 2, .5]], o: [[.44, .5], [.78, .4]] }
);

/* ---------- 深淵 ---------- */
function pitAt(x, y, m = 0) { const ps = G.room && G.room.pits; if (!ps) return null; for (const p of ps) if (x > p.x + m && x < p.x + p.w - m && y > p.y + m && y < p.y + p.h - m) return p; return null; }
function pitDepth(p, x, y) { return Math.min(x - p.x, p.x + p.w - x, y - p.y, p.y + p.h - y); }
const rectDist = (p, x, y) => Math.hypot(Math.max(p.x - x, 0, x - p.x - p.w), Math.max(p.y - y, 0, y - p.y - p.h));
function pitAdd(room, cx, cy, tw, th) {
  const T = 45, w = tw * T, h = th * T, p = { x: clamp(Math.round((cx - w / 2) / T) * T, 0, Math.floor((room.W - w) / T) * T), y: clamp(Math.round((cy - h / 2) / T) * T, 0, Math.floor((room.H - h) / T) * T), w, h };
  if (rectDist(p, room.W - 120, room.H - 120) < 120) return false;   // 入口與三扇門前面不能是空的
  for (const [x, y] of [[room.W * 0.3, 46], [46, room.H * 0.3], [room.W * 0.72, 46]]) if (rectDist(p, x, y) < 78) return false;
  room.pits.push(p); room.pillars = room.pillars.filter(q => rectDist(p, q.x, q.y) > q.r + 8); return true;
}
function pushOut(o, p, m) { const l = o.x - p.x, r = p.x + p.w - o.x, t = o.y - p.y, b = p.y + p.h - o.y, k = Math.min(l, r, t, b), W = G.room.W, H = G.room.H; const c = [[l, () => { o.x = p.x - m; }, p.x - m > o.r], [r, () => { o.x = p.x + p.w + m; }, p.x + p.w + m < W - o.r], [t, () => { o.y = p.y - m; }, p.y - m > o.r], [b, () => { o.y = p.y + p.h + m; }, p.y + p.h + m < H - o.r]].filter(q => q[2]).sort((a, z) => a[0] - z[0])[0]; if (c) c[1](); }
/* collideRoom 呼叫：把站在深淵邊的人推回地面；被打飛或衝過頭的敵人就讓牠掉下去 */
function pitResolve(o) {
  const m = o === G.P ? 7 : 8, p = pitAt(o.x, o.y, -m); if (!p) { o.inPit = false; return false; }
  if (o === G.P) { if (o.dashT > 0 || o.hangT > 0 || o.fallT > 0) return false; if (G.room.mv.length && ferryHold(o)) return false; }
  else {
    if (o.jump || o.boss) return false; const v = Math.hypot(o.kx || 0, o.ky || 0), dash = o.mode === 'dir' && (o.dspeed || 0) > 420;
    if (!o.mini && !o.elite && !o.passive && (o.inPit || v > 150 || dash)) { if (!pitAt(o.x, o.y)) return false; o.inPit = true; if (pitAt(o.x, o.y, 18) || (v < 70 && !dash)) enemyFall(o); return false; }
  }
  pushOut(o, p, m); const q = pitAt(o.x, o.y, -m + 1); if (q && q !== p) pushOut(o, q, m); return true;
}
function enemyFall(e) {
  if (e.dead) return; e.fell = true; if (e.hitAng === undefined) e.hitAng = Math.atan2(e.ky || e.dy || 0, e.kx || e.dx || 1); floatText(e.x, e.y - 20, '墜落', '#c8e8ff', true); Sfx.play('whoosh'); killEnemy(e); fateAdd('pitfall');
}
function pitPlayer(dt) {
  const P = G.P; if (!G.room.pits.length) { P.hangT = 0; return; } if (P.dashT > 0) { P.hangT = 0.1; return; }
  const p = pitAt(P.x, P.y); if (p && G.room.mv.length && ferryAt(P.x, P.y, 12)) { P.hangT = 0; return; } if (!p) { P.hangT = 0; if (!pitAt(P.x, P.y, -26) && !crumbAt(P.x, P.y)) P.safe = { x: P.x, y: P.y }; return; }   // 浮石和碎石地不算安全的落腳點
  if (!(P.hangT > 0)) return; if (pitDepth(p, P.x, P.y) < 32) { P.hangT = 0; pushOut(P, p, 9); burst(P.x, P.y, 6, '#c8b89a', { s1: 120, z: 3, glow: false }); return; }   // 差一點點就到：攀上來
  P.hangT -= dt; if (P.hangT > 0) return; P.hangT = 0; P.fallT = 0.5; P.inv = 0; G.hurtSrc = 'pit'; hurtPlayer(7 * G.run.dmgScale, null, true); if (!P.dead) { Sfx.play('whoosh'); P.px = P.py = 0; }
}
function pitFalling(dt) {                                   // 正在往下掉：回傳 true 表示這一幀不做別的事
  const P = G.P; if (!(P.fallT > 0)) return false; P.fallT -= dt; P.inv = Math.max(P.inv, 0.4); P.trail = [];
  if (P.fallT <= 0) { P.fallT = 0; const s = P.safe || { x: G.room.W - 120, y: G.room.H - 120 }; P.x = s.x; P.y = s.y; P.inv = 1.1; P._cape = null; ringFx(P.x, P.y, 60, '#c8e8ff', 0.4); burst(P.x, P.y, 14, '#c8e8ff', { s1: 160 }); Sfx.play('thud'); }
  return true;
}
function pitBetween(e, m = 10) {                            // 和主角之間隔著深淵嗎（線段與矩形相交）
  const ps = G.room.pits; if (!ps.length) return false; const P = G.P, dx = P.x - e.x, dy = P.y - e.y;
  for (const p of ps) { let a = 0, b = 1, ok = true; for (const [d, o, lo, hi] of [[dx, e.x, p.x - m, p.x + p.w + m], [dy, e.y, p.y - m, p.y + p.h + m]]) { if (Math.abs(d) < 0.01) { if (o < lo || o > hi) { ok = false; break; } } else { const u = (lo - o) / d, v = (hi - o) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); if (a > b) { ok = false; break; } } } if (ok) return true; }
  return false;
}

/* ---------- 可破壞物 ---------- */
const POT_KIND = {
  '巨石長廊': ['urn'], '荊棘迷徑': ['urn', 'shroom'], '沉睡王墓': ['urn', 'bones', 'gold'], '蘑菇圈': ['shroom'], '地下湖畔': ['urn', 'clam'], '迷霧渡口': ['crate', 'barrel'],
  '獻祭熔爐': ['bones', 'urn'], '焦村廢墟': ['barrel', 'crate'], '焦土立石': ['bones', 'urn'], '泥炭沼地': ['bones', 'barrel'], '龍窟': ['bones', 'gold'], '巨骨深谷': ['bones'],
  '玻璃長廊': ['crystal', 'urn'], '沉船墓場': ['barrel', 'crate'], '冰封鏡廊': ['crystal'], '礁岸': ['clam'], '觀星頂': ['crystal', 'urn'], '雲海斷廊': ['crystal', 'urn']
};
const POT_COL = { urn: ['#c87a4a', '#8a4a2a'], gold: ['#f2c14a', '#fff0b0'], bones: ['#e8e2d0', '#a89e86'], shroom: ['#b48cff', '#e8e0d0'], crate: ['#8a6640', '#5a4028'], barrel: ['#7a5232', '#a8a8b0'], crystal: ['#cfe4ff', '#8fb0ff'], clam: ['#f0c8c8', '#fff4ec'], mead: ['#a8703a', '#ffe08a'], jar: ['#7dff9a', '#d8ffe0'] };
function potFree(room, x, y, r = 16) {
  if (x < 26 || y < 30 || x > room.W - 26 || y > room.H - 26 || Math.hypot(x - room.W + 120, y - room.H + 120) < 170) return false;
  for (const d of [[room.W * 0.3, 46], [46, room.H * 0.3], [room.W * 0.72, 46], [room.W / 2, room.H / 2]]) if (Math.hypot(x - d[0], y - d[1]) < 88) return false;
  if (room.pits.some(p => rectDist(p, x, y) < 20) || room.pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + r) || room.lava.some(l => Math.hypot(l.x - x, l.y - y) < l.r + r) || room.pots.some(q => Math.hypot(q.x - x, q.y - y) < 27) || mvBlocks(room, x, y, 18)) return false;
  return !room.haz.some(h => h.k === 'bramble' ? Math.hypot(h.x - x, h.y - y) < 40 : h.w ? rectDist(h, x, y) < 14 : Math.hypot(h.x - x, h.y - y) < (h.rx || 60) * 0.9);
}
function potAdd(room, k, x, y) { room.pots.push({ k, x, y, r: 13, v: Math.random(), wob: 0 }); }
function potsPlace(room, clusters, jars, kinds) {
  if (!PX.on) return; const ks = kinds || POT_KIND[room.scene && room.scene.name] || ['urn'];
  for (let c = 0, g = 0; c < clusters && g < 60; g++) {       // 靠牆或靠柱子，三三兩兩地放
    const side = Math.random(), pl = room.pillars.length && side < 0.4 ? pick(room.pillars) : null, a = rand(TAU), bx = pl ? pl.x + Math.cos(a) * (pl.r + 24) : side < 0.7 ? rand(60, room.W - 60) : Math.random() < 0.5 ? 36 : room.W - 36, by = pl ? pl.y + Math.sin(a) * (pl.r + 24) : side < 0.7 ? (Math.random() < 0.6 ? 38 : room.H - 36) : rand(80, room.H - 80);
    if (!potFree(room, bx, by)) continue; potAdd(room, pick(ks), bx, by); c++; for (let i = 0, n = randi(1, 3); i < n; i++) { const b = rand(TAU), x = bx + Math.cos(b) * 30, y = by + Math.sin(b) * 26; if (potFree(room, x, y)) potAdd(room, pick(ks), x, y); }
  }
  for (let c = 0, g = 0; c < jars && g < 60; g++) { const x = rand(120, room.W - 120), y = rand(120, room.H - 120); if (potFree(room, x, y, 26)) { potAdd(room, 'jar', x, y); c++; } }
}
function coinFly(x, y, n) { if (!PX.on) return; for (let i = 0; i < n && G.coins.length < 60; i++) { const a = rand(TAU), s = rand(40, 150); G.coins.push({ x, y, z: 14, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(140, 260), t: -rand(0, 0.12) }); } }
function updateCoins(dt) {                                  // 環幣先彈開，再飛向主角（數目早就加好了，這只是畫面）
  const P = G.P; for (const c of G.coins) { c.t += dt; if (c.t < 0.38) { c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.vz -= 900 * dt; if (c.z < 0) { c.z = 0; c.vz *= -0.4; c.vx *= 0.6; c.vy *= 0.6; } } else { const d = Math.hypot(P.x - c.x, P.y - c.y) || 1, v = Math.min(1500, 260 + (c.t - 0.38) * 2600); c.x += (P.x - c.x) / d * v * dt; c.y += (P.y - c.y) / d * v * dt; c.z += (24 - c.z) * dt * 8; if (d < 26) { c.done = true; if (!(G.coinT > G.t)) { G.coinT = G.t + 0.07; Sfx.play('pick'); } } } }
  if (G.coins.length) G.coins = G.coins.filter(c => !c.done && c.t < 3);
}
function breakPot(p, ang, who) {
  if (p.dead) return; if (p.k === 'jar') { if (!p.fuse) { p.fuse = 0.5; Sfx.play('tele'); } return; }
  p.dead = true; const C = POT_COL[p.k], room = G.room, run = G.run; Sfx.play('pot');
  for (const [i, col] of C.entries()) for (let k = 0; k < 6 - i * 2; k++) { const a = (ang === undefined ? rand(TAU) : ang) + rand(-1.1, 1.1), s = rand(50, 240); G.parts.push({ x: p.x, y: p.y, z: rand(4, 20), vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(70, 230), g: 700, life: rand(0.6, 1.3), t: 0, size: rand(4, 8), color: col, glow: false }); }
  if (who !== 'p') return; room.broke = (room.broke || 0) + 1; if (!window.BT) fs().c.pots = (fs().c.pots || 0) + 1;
  const vault = room.type === 'vault', gold = p.k === 'gold' ? randi(9, 13) : vault ? randi(2, 4) : Math.random() < 0.3 ? randi(2, 5) : 0, n = Math.round(gold * (1 + 0.25 * run.biome) * goldMul());
  if (n) { run.gold += n; room.loot = (room.loot || 0) + n; coinFly(p.x, p.y, Math.min(6, Math.ceil(n / 3))); if (p.k === 'gold') floatText(p.x, p.y, '+' + n, '#ffd76a'); }
  else if (!vault && Math.random() < 0.05 && G.P.hp < G.P.maxHp) { healPlayer(Math.max(3, G.P.maxHp * 0.05)); }
}
function jarBoom(p) {
  p.dead = true; const run = G.run, P = G.P, R = 125; Sfx.play('explode'); shake(7); boomFx(p.x, p.y, R, '#7dff9a'); ringFx(p.x, p.y, R, '#b8ffc8', 0.35, true); burst(p.x, p.y, 22, '#9dffb0', { s1: 340 });
  for (const e of G.enemies) if (!e.dead && !e.passive && e.state !== 'spawn' && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r * 0.6) damageEnemy(e, (e.boss ? 60 : 48 * run.hpScale) * (e.mini ? 0.7 : 1), { ang: Math.atan2(e.y - p.y, e.x - p.x), kb: 430, slam: true, color: '#9dffb0', stagger: true, hit: true });
  if (P.dashT <= 0 && !(P.fallT > 0) && Math.hypot(P.x - p.x, P.y - p.y) < R - 18) { G.hurtSrc = 'jar'; hurtPlayer(8 * run.dmgScale, { x: p.x, y: p.y }, true); }
  for (const q of G.room.pots) if (!q.dead && q !== p && Math.hypot(q.x - p.x, q.y - p.y) < R) q.k === 'jar' ? (q.fuse = q.fuse || 0.18) : breakPot(q, Math.atan2(q.y - p.y, q.x - p.x), 'p');
}
/* 揮武器時打碎前方的東西（arc 省略＝整圈） */
function hitPots(ang, range, arc) { const P = G.P, ps = G.room.pots; stageHit(ang, range, arc); if (!ps.length) return; for (const p of ps) if (!p.dead) { const d = Math.hypot(p.x - P.x, p.y - P.y), a = Math.atan2(p.y - P.y, p.x - P.x); if (d < 34 || d < range + p.r && (!arc || Math.abs(angDiff(ang, a)) < arc / 2 + 0.25)) breakPot(p, a, 'p'); } }
function updateTerrain(dt) {
  const room = G.room, P = G.P; if (!room) return; updateCoins(dt); if (room.lamps) updateLamps(room, dt); if (room.vault) updateVault(room, dt); if (!room.pots.length) return;
  for (const p of room.pots) {
    if (p.dead) continue; if (p.wob > 0) p.wob -= dt; if (p.fuse) { p.fuse -= dt; if (p.fuse <= 0) { jarBoom(p); continue; } }
    const dx = p.x - P.x, dy = p.y - P.y, d = Math.hypot(dx, dy) || 1;
    if (!P.dead && !(P.fallT > 0)) { if (P.dashT > 0) { if (d < 32) { breakPot(p, Math.atan2(P.dashDy, P.dashDx), 'p'); continue; } } else if (d < P.r + 9) { const k = P.r + 9 - d; P.x -= dx / d * k; P.y -= dy / d * k; if (p.wob <= 0) p.wob = 0.3; } }
    for (const q of G.projs) if (q.from === 'p' && Math.hypot(q.x - p.x, q.y - p.y) < q.r + p.r + 4) { breakPot(p, Math.atan2(q.vy, q.vx), 'p'); break; }
    if (p.dead) continue; for (const e of G.enemies) if (!e.dead && !e.passive && e.state === 'active' && !e.def.fly && !e.jump && Math.hypot(e.x - p.x, e.y - p.y) < e.r + 8 && (e.moving || e.mode === 'dir') && (p.k !== 'jar' || e.mode === 'dir' && e.dspeed > 420)) { breakPot(p, e.facing, 'e'); break; }
  }
  if (room.pots.length && !(room.potGC > G.t)) { room.potGC = G.t + 1; room.pots = room.pots.filter(p => !p.dead); }
}

/* ---------- 首領場地：座標是 0～1 的比例（場地 1260 見方） ---------- */
const ARENAS = {
  dullahan: { name: '無名墓園', si: 2, p: [[.2, .24, 30], [.2, .5, 30], [.2, .76, 30], [.8, .24, 30], [.8, .5, 30], [.5, .13, 30]], pots: ['bones', 'urn'], n: 5, jar: [[.5, .3], [.36, .84]] },
  queen: { name: '妖精舞台', si: 3, ring: [8, .42, 26], hz: [['bramble', .12, .5, 2, 4], ['bramble', .5, .1, 5, 2]], pots: ['shroom'], n: 5 },
  crom: { name: '俯伏環石', si: 2, ring: [12, .465, 24], pots: ['bones'], n: 4, jar: [[.22, .24], [.78, .22], [.22, .78]] },
  dragon: { name: '龍的寢宮', si: 4, p: [[.16, .16, 38], [.84, .16, 38], [.16, .84, 38]], pt: [['geyser', .5, .14], ['geyser', .14, .5]], pots: ['gold', 'bones', 'bones'], n: 7 },
  beowulf: { name: '燼中蜜酒廳', si: 1, p: [[.18, .2, 34], [.18, .5, 34], [.18, .8, 34], [.82, .2, 34], [.82, .5, 34]], pots: ['mead', 'barrel', 'crate'], n: 8, jar: [[.5, .16], [.4, .86]] },
  balor: { name: '玻璃塔頂', si: 4, p: [[.16, .16, 36], [.84, .16, 36], [.16, .84, 36]], hz: [['ice', .27, .5, 5, 4], ['ice', .7, .36, 5, 4]], pots: ['crystal'], n: 5, jar: [[.5, .14], [.14, .5]] },
  ddraig: { name: '埃姆里斯地底湖', si: 0, p: [[.14, .14, 36], [.86, .14, 36], [.14, .86, 36]], hz: [['water', .5, .5, 6, 5]], pots: ['bones', 'gold'], n: 5 },
  beithir: { name: '蛇雷谷', si: 2, p: [[.2, .28, 30], [.8, .28, 30], [.2, .74, 30], [.5, .12, 30]], pots: ['bones', 'urn'], n: 4 },
  ramhorn: { name: '銀釜之前', si: 6, ring: [6, .4, 28], pots: ['urn', 'gold'], n: 5 },
  oilliph: { name: '改道的河床', si: 4, p: [[.16, .18, 32], [.84, .18, 32]], pots: ['clam', 'barrel'], n: 5 },
  caoranach: { name: '德格紅湖', si: 3, p: [[.15, .15, 36], [.85, .15, 36], [.15, .85, 36]], hz: [['water', .5, .16, 6, 3], ['water', .16, .5, 3, 6]], pots: ['bones'], n: 7 },
  meiche: { name: '梅赫之原', si: 5, ring: [9, .455, 26], pots: ['urn', 'bones'], n: 5, jar: [[.3, .3], [.7, .3], [.3, .7]] },
  cethlenn: { name: '退潮的王座', si: 3, p: [[.2, .2, 32], [.8, .2, 32], [.2, .8, 32], [.5, .1, 26]], hz: [['water', .32, .4, 5, 4], ['water', .7, .58, 5, 4]], pots: ['clam'], n: 6 }
};
function arenaBuild(room, id) {
  const A = ARENAS[id], W = room.W, H = room.H; room.arena = A;
  for (const [x, y, r] of A.p || []) room.pillars.push({ x: x * W, y: y * H, r });
  if (A.ring) for (let i = 0; i < A.ring[0]; i++) { const a = i / A.ring[0] * TAU + 0.26, x = W / 2 + Math.cos(a) * W * A.ring[1], y = H / 2 + Math.sin(a) * H * A.ring[1]; if (Math.hypot(x - W + 120, y - H + 120) > 110) room.pillars.push({ x, y, r: A.ring[2] }); }
  if (!PX.on) return; for (const [k, x, y, w, h] of A.hz || []) hazArea(room, k, x * W, y * H, w, h, 0); for (const [k, x, y] of A.pt || []) hazPoint(room, k, x * W, y * H);
  for (const [x, y] of A.jar || []) potAdd(room, 'jar', x * W, y * H); potsPlace(room, A.n || 0, 0, A.pots);
}

/* ---------- 拉布列康的寶庫 ---------- */
function buildVault(room) {
  const W = room.W, H = room.H; room.vaultN = 0; for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { const x = W * 0.12 + i * W * 0.126 + rand(-10, 10), y = H * 0.15 + j * H * 0.15 + rand(-10, 10); if (Math.hypot(x - W / 2, y - H * 0.5) < 60 || Math.hypot(x - W + 120, y - H + 120) < 190 || Math.hypot(x - W * 0.3, y - 46) < 80 || Math.hypot(x - W * 0.72, y - 46) < 80 || Math.hypot(x - 46, y - H * 0.3) < 80) continue; potAdd(room, Math.random() < 0.22 ? 'gold' : pick(['urn', 'crate', 'barrel']), x, y); }
  room.vaultN = room.pots.length; room.vault = { t: 12, state: 'idle' };
  room.objs.push({ kind: 'hourglass', x: W - 200, y: H - 190, r: 20, label: '翻轉沙漏：12 秒內砸得到的都歸你', fn: o => { o.used = true; room.vault.state = 'run'; Sfx.play('roar'); banner('開砸！', '十二秒', '#ffd76a', 1.2); } });
}
function updateVault(room, dt) {
  const v = room.vault; if (v.state === 'idle') { if ((room.broke || 0) > 0) { v.state = 'run'; for (const o of room.objs) if (o.kind === 'hourglass') o.used = true; } return; }   // 忍不住先砸也算開始
  if (v.state !== 'run') return; v.t -= dt; const left = room.pots.filter(p => !p.dead).length; if (v.t > 0 && left) return; v.state = 'done'; const all = !left;
  for (const p of room.pots) if (!p.dead) { p.dead = true; burst(p.x, p.y, 8, '#ffd76a', { g: -80 }); } Sfx.play(all ? 'boon' : 'clear'); banner(all ? '一個不剩' : '時間到', `砸碎 ${room.broke || 0} / ${room.vaultN}　·　共得 ${room.loot || 0} 環幣`, '#ffd76a', 2.4); if (all) { gainRune(wantedRune(), 1, 0.9); fateSet('vault'); } after(0.8, () => { if (G.room === room) openDoors(); });
}

/* ---------- 引魂之石：點亮四盞魂燈 ---------- */
function lampsSetup(room) {
  room.lamps = [[.5, .17], [.16, .52], [.82, .46], [.48, .84]].map(([x, y]) => ({ x: x * room.W, y: y * room.H, k: 0, lit: false }));
  const near = (o, r) => room.lamps.some(l => Math.hypot(l.x - o.x, l.y - o.y) < r + 60); room.pillars = room.pillars.filter(p => !near(p, p.r)); room.lava = room.lava.filter(l => !near(l, l.r)); room.solids = room.pillars.concat(room.objs); NAV.room = null;
}
function updateLamps(room, dt) {
  const tr = room.trial; if (!tr || tr.state !== 'run') return; const P = G.P;
  for (const l of room.lamps) if (!l.lit) { const on = !P.dead && Math.hypot(P.x - l.x, P.y - l.y) < 100; l.on = on; l.k = clamp(l.k + (on ? dt / 1.6 : -dt * 0.12), 0, 1); if (l.k >= 1) { l.lit = true; Sfx.play('boon'); ringFx(l.x, l.y, 130, '#9dffe0', 0.5, true); burst(l.x, l.y, 18, '#9dffe0', { z: 50, g: -60 }); for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - l.x, e.y - l.y) < 170) damageEnemy(e, 20 * G.run.hpScale, { ang: Math.atan2(e.y - l.y, e.x - l.x), kb: 380, color: '#9dffe0', stagger: true }); } }
}
