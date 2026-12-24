'use strict';
/* ===== HADIS 彼世歸途 — 遊戲狀態、玩家、戰鬥、房間流程 ===== */
const PLAYER_SPEED = 335, DASH_DIST = 235, DASH_TIME = 0.17;

const G = {
  state: 'menu', paused: false, t: 0, dt: 0, vw: 1, vh: 1, dpr: 1, Z: 1, RS: 1,
  cam: { x: 0, y: 0 }, shakeAmt: 0, shakeX: 0, shakeY: 0, kick: { x: 0, y: 0 }, hitstopT: 0, slowT: 0, hurtFlash: 0,
  fade: { a: 0, dir: 0, fn: null }, banner: null, notices: [], timers: [], btns: [],
  run: null, room: null, P: null,
  enemies: [], projs: [], teles: [], zones: [], parts: [], texts: [], slashes: [], hits: [], cuts: [], arrows: [], hounds: [], meteors: [], bolts: [], lobs: [], rings: [],
  interact: null
};
const sX = (x, y) => (isoX(x, y) - G.cam.x) * G.Z + G.vw / 2 + G.shakeX;
const sY = (x, y, z = 0) => (isoY(x, y) - G.cam.y - z) * G.Z + G.vh / 2 + G.shakeY;
function screenToWorld(px, py) { return unIso((px - G.vw / 2 - G.shakeX) / G.Z + G.cam.x, (py - G.vh / 2 - G.shakeY) / G.Z + G.cam.y); }
const mouseAim = () => !Input.touch && Input.mouseUsed;

/* ===== 小工具／特效 ===== */
function shake(n) { G.shakeAmt = Math.max(G.shakeAmt, n * (SAVE.shake === undefined ? 1 : SAVE.shake)); }
function hitstop(t) { G.hitstopT = Math.max(G.hitstopT, t); }
/* ===== 打擊感：鏡頭頓挫、手機震動、命中火花、受擊位移 ===== */
function kick(ang, n) { const a = scrAng(ang), k = G.kick; k.x += Math.cos(a) * n; k.y += Math.sin(a) * n; const m = Math.hypot(k.x, k.y); if (m > 16) { k.x *= 16 / m; k.y *= 16 / m; } }   // 鏡頭往打擊方向頓一下再彈回
function buzz(p) { if (SAVE.haptic === false || !Input.touch || !navigator.vibrate) return; try { navigator.vibrate(p); } catch (e) { } }                                                // 手機震動（瀏覽器支援時）
function sparks(x, y, ang, n, color, sp = 500) { if (G.parts.length > 420) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const a = ang + rand(-0.6, 0.6), s = rand(sp * 0.35, sp); G.parts.push({ x, y, z: 30, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(-20, 170), g: 380, life: rand(0.12, 0.3), t: 0, size: rand(1.5, 3.5), color, glow: true }); } }
function impact(e, ang, big, color, el, mv) {                   // 打擊點：敵人朝向攻擊者那一側；mv＝哪一招，決定打擊點長什麼樣子
  const x = e.x - Math.cos(ang) * e.r * 0.5, y = e.y - Math.sin(ang) * e.r * 0.5; e.hitT = 0.14; e.hitAng = ang;
  const ty = SK.hitType(mv); G.hits.push({ x, y, ang: ty === 'slash' ? SK.travel(mv, ang) : ang, t: 0, dur: big ? 0.24 : 0.17, big, color, el: el || 'none', ty, rot: rand(-0.16, 0.16) }); if (G.hits.length > 24) G.hits.shift(); if (PX.on) HFX.hitBits(x, y, ang, big, el || 'none', el ? HFX.tierOf(G.P.slots.attack) : 0); else sparks(x, y, ang, big ? 10 : 5, color, big ? 660 : 480);
}
function jumpK(e) { return e.jump ? Math.sin(Math.PI * clamp((e.t - e.jump.t0) / e.jump.dur, 0, 1)) : 0; }   // 躍起時離地的高度比例（0～1）
/* ===== 流浪 NPC ===== */
function placeNpc(id, x, y, hidden) {                     // 放一個和平的 NPC：是敵人清單裡的實體（才能被打到），但不行動、不傷人、不鎖定
  if (id !== 'puca' && !window.BT) { Story.st().met[id] = true; if (LAYER_NPC.some(l => l.includes(id))) after(0.1, () => notice(BIOMES[G.run.biome].name + '的住民', NPCS[id].color)); saveGame(); fateCheck(); }   // 記下見過誰：人物誌與送禮名單用
  const D = NPCS[id], room = G.room, e = spawnEnemy(D.kind, x, y, {}); e.passive = true; e.npc = D; e.mini = D; e.hidden = !!hidden; e.script = null; e.mode = 'still'; e.state = 'active'; e.st = 0; e.contact = 0; e.speed = 0; e.hp = e.maxHp = 1e9; e.armor = e.maxArmor = 0; e.r = D.r; e.facing = Math.PI * 0.75; e.npcHits = 0;
  if (D.offer) room.objs.push({ kind: 'npctalk', npc: e, x, y: y + 30, r: 26, label: D.offer.label, fn: o => {
    if (!o.talked && !window.BT) { o.talked = true; const bd = Bonds.npc(id); if (bd) { Story.play(bd.lines, () => { bd.after(); o.fn(o); }); return; } }   // 每次邂逅第一次搭話：先聽他的故事
    const P = G.P, run = G.run; if (o.used) return; if (run.gold < D.offer.cost) { say(e, '環幣不夠喔。'); Sfx.play('tele'); return; } if (D.offer.ok && !D.offer.ok()) { say(e, D.offer.no); Sfx.play('deny'); return; }
    run.gold -= D.offer.cost; if (D.offer.cost) notice('-' + D.offer.cost + ' 環幣', '#ffd76a'); o.used = true; o.label = '（已經談過了）'; const r = D.offer.fn(); if (typeof r === 'string') say(e, r); else if (r && r.reward) { if (r.say) say(e, r.say); giveReward(r.reward, () => {}); } void P;
  } });
  if (id !== 'ranger') after(0.8, () => { if (!e.dead && e.passive && D.greet) say(e, D.greet); });   // 艾斯琳依事件自己開口
  return e;
}
/* 這一層會遇見誰：沒見過的先，再來是故事還沒說完的，同一輪不重複 */
function layerNpc(b) {
  const run = G.run, L = LAYER_NPC[b], left = L.filter(k => !(run.npcs || []).includes(k)), P0 = left.length ? left : L, st = Story.st(), fresh = P0.filter(k => !st.met[k]); if (fresh.length) return pick(fresh); const open = P0.filter(k => BONDS[k] && !Bonds.done(k)); return pick(open.length && Math.random() < 0.7 ? open : P0);
}
/* 砍頭遊戲的下半場：綠騎士來還你一斧。站著不躲，他只劃破一點皮，還會稱讚你 */
function axeReturn() {
  const run = G.run, room = G.room, P = G.P; if (!run.axe || P.dead || G.state !== 'play' || room.type !== 'combat') return; run.axe = 0; const T = 2.1, x0 = P.x, y0 = P.y, sd = P.x > room.W / 2 ? -1 : 1, gx = P.x + sd * 74, gy = P.y - 6, D = NPCS.greenknight, g = { kind: D.kind, mini: D, def: D, t: 0, facing: sd > 0 ? Math.PI : 0, phase: 0, anim: 'windup', act: 'slam', hp: 1, maxHp: 1, armor: 0, alpha: 1, x: gx, y: gy, r: 20 }; let moved = false, said = false;
  notice('輪到綠騎士了——站著別躲！', '#7ad87a'); Sfx.play('unsheathe'); burst(gx, gy, 18, '#7ad87a', { g: 80, s1: 160 });
  BFX.act({ x: gx, y: gy, dur: T + 1.3, upd(a, dt) { if (room !== G.room) { a.dur = a.t; return; } g.t += dt; if (a.t < T && (P.dashT > 0 || Math.hypot(P.x - x0, P.y - y0) > 46)) moved = true; if (a.t >= T && !said) { said = true; g.anim = 'strike'; Sfx.play('cleave'); shake(12); hitstop(0.1); flashScreen('#7ad87a', 0.35, 0.35);
    if (!moved) { const c = Math.max(1, Math.min(P.hp - 1, Math.round(P.maxHp * 0.04))); if (c > 0) P.hp -= c; floatText(P.x, P.y, '-' + c, '#ff8a7a'); const n = Math.round(35 * goldMul()); run.gold += n; say(g, '你沒有躲。……好膽量。'); notice('只劃破一點皮　+' + n + ' 環幣', '#7ad87a'); fateSet('axe'); }
    else { const c = Math.max(1, Math.min(P.hp - 1, Math.round(P.hp * 0.35))); if (c > 0) P.hp -= c; P.hurtA = angTo(P, g); G.hurtFlash = 1; floatText(P.x, P.y, '-' + c, '#ff5a5a', true); Sfx.play('hurt'); say(g, '說好不躲的！'); } } },
    draw(c, k, a) { const X = PX.ox + Math.round(gx * PX.K), Y = PX.oy + Math.round(gy * PX.K); PB.drawAny(c, g, G.t, X, Y, sd > 0, Math.min(1, a.t * 3, (a.dur - a.t) * 2)); if (a.t < T) { const u = a.t / T, PXx = PX.ox + Math.round(P.x * PX.K), PY = PX.oy + Math.round(P.y * PX.K); c.strokeStyle = moved ? '#ff5a4a' : '#7ad87a'; c.lineWidth = 2; c.beginPath(); c.ellipse(PXx, PY, 14 + (1 - u) * 22, 9 + (1 - u) * 14, 0, 0, TAU); c.stroke(); } } });
}
function npcHit(e, slot, o) {                               // 被主角打：前兩下警告，第三下翻臉
  if (!(slot === 'attack' || slot === 'special' || slot === 'cast') || e.hitCD > G.t) return false;
  if (e.hall) { e.hitCD = G.t + 0.25; e.flash = 0.15; impact(e, o.ang !== undefined ? o.ang : angTo(G.P, e), false, '#ffffff'); Sfx.play('hit'); HALL.bonk(e); return true; }   // 大廳裡的客人不會翻臉
  e.hitCD = G.t + 0.25; e.npcHits++; e.flash = 0.15; impact(e, o.ang !== undefined ? o.ang : angTo(G.P, e), false, '#ffffff'); Sfx.play('hit'); shake(2);
  if (e.npcHits < 3) { say(e, e.npc.hit[e.npcHits - 1]); return true; }
  provokeNpc(e); return true;
}
function provokeNpc(e) {
  const D = e.npc, room = G.room; e.dead = true; e.passive = false; if (!window.BT) room.npcFight = true; room.objs = room.objs.filter(o => o.npc !== e && !(D.merchant && o.kind === 'merchant')); if (D.merchant) { room.shop = null; room.solids = room.solids.filter(o => o.kind !== 'merchant'); }
  const h = spawnEnemy(D.kind, e.x, e.y, { elite: true, mini: D }); h.st = 0.6; if (PX.on) PX.warm({ kind: D.kind, mini: D }); foeRoar(h); shake(10); flashScreen(D.color, 0.35, 0.45); boomFx(e.x, e.y, 160, D.color); burst(e.x, e.y, 24, D.color, { s1: 360 });
}
function npcLoot(e) {
  const D = e.mini, out = D.loot() || {}; if (out.notice) notice(out.notice, D.color); Sfx.play('boon');
  if (!window.BT) gainRune(ownerRune(D.id === 'pucabeast' ? 'puca' : D.id), 1, 1.4);   // NPC 掉的是自己的符號
  G.room.npcFight = false;
  if (out.reward) { const room = G.room; room.pickup = { x: e.x, y: e.y, reward: out.reward, t: 0 }; ringFx(e.x, e.y, 90, rewardColor(out.reward), 0.6); }
}
function boomFx(x, y, r, color) { G.booms = G.booms || []; G.booms.push({ x, y, r, color, t: 0, dur: 0.4 }); if (G.booms.length > 28) G.booms.shift(); }
function flashScreen(color, a = 0.35, dur = 0.35) { G.flash = { color, a, dur, t: 0 }; }
function hitOff(e) { const k = e.hitT > 0 ? Math.min(1, e.hitT / 0.14) : 0; const j = PX.on ? JX.jitter(e) : 0; return k ? [Math.cos(e.hitAng) * 11 * k - Math.sin(e.hitAng) * j, Math.sin(e.hitAng) * 11 * k + Math.cos(e.hitAng) * j] : [0, 0]; }   // 受擊時模型往被打的方向縮一下（只影響畫面）
/* 房裡沒有在打的敵人（還沒翻臉的 NPC 不算）：觸控時攻擊鍵這時兼當「互動」 */
/* ===== 艾斯琳：在戰鬥房裡隨機出現。help＝開打時來幫忙射怪；block＝清場後擋在一扇門前；chat＝清場後過來聊天 ===== */
function rangerArrow(x0, y0, e, dmg, delay) { G.arrows.push({ x0, y0, e, t: -(delay || 0), dur: Math.max(0.1, Math.hypot(e.x - x0, e.y - y0) / 1500), dmg }); }
function updateArrows(dt) {
  for (const a of G.arrows) { a.t += dt; if (a.t >= a.dur && !a.done) { a.done = true; const e = a.e; if (!e.dead && !e.passive) { const ang = Math.atan2(e.y - a.y0, e.x - a.x0); damageEnemy(e, a.dmg, { color: '#b8f0a0' }); impact(e, ang + Math.PI, false, '#d8ffc0'); cutMark(e, ang, 'ray', '#d8ffc0'); Sfx.play('hit'); } } }
  G.arrows = G.arrows.filter(a => a.t < a.dur + 0.15);
}
function rangerRoll(d, room) {                              // 進房時擲一次：每輪最多出現兩次，第一次見面前機會高一點
  const run = G.run; if (window.BT || d.type !== 'combat' || run.roomNo < 2 || room.q || (run.rangerN || 0) >= 2) return;
  if (Math.random() > (Story.st().met.ranger ? 0.14 : 0.3)) return;
  run.rangerN = (run.rangerN || 0) + 1; const r = Math.random(); room.rangerEv = r < 0.4 ? 'help' : r < 0.7 ? 'block' : 'chat';
  if (room.rangerEv === 'help') after(1.1, rangerHelp);
}
function rangerSpot(nearX, nearY, min) {                    // 找一個離指定點不太近、不在障礙物上的位置
  const room = G.room; for (let i = 0; i < 30; i++) { const p = randSpot(30); if (Math.hypot(p.x - nearX, p.y - nearY) > min) return p; } return { x: room.W * 0.2, y: room.H * 0.25 };
}
function rangerArrive(x, y, mode) {
  const e = placeNpc('ranger', x, y); burst(x, y, 16, '#8ad06a', { g: 80, s1: 160 }); Sfx.play('dash'); G.ranger = { e, mode, cd: 0.8 }; return e;
}
function rangerLeave() {
  const R = G.ranger; if (!R) return; const e = R.e; G.ranger = null; if (e.dead || !e.passive) return;
  burst(e.x, e.y, 16, '#8ad06a', { g: 80, s1: 160 }); e.dead = true; G.room.objs = G.room.objs.filter(o => o.npc !== e); for (const d of G.room.doors) if (d.blocker === e) d.blocker = null;
}
function rangerHelp() {
  if (G.room.cleared || G.state !== 'play') return; const p = rangerSpot(G.P.x, G.P.y, 260), e = rangerArrive(p.x, p.y, 'help');
  notice('艾斯琳 來助陣了', '#b8f0a0'); after(0.4, () => { if (!e.dead && e.passive) say(e, pick(RANGER.help)); });
}
function rangerBlock() {
  const room = G.room, ds = room.doors.filter(d => d.open); if (!ds.length || G.state !== 'play') return;
  const d = ds.reduce((b, x) => Math.hypot(x.ix - G.P.x, x.iy - G.P.y) < Math.hypot(b.ix - G.P.x, b.iy - G.P.y) ? x : b);   // 擋在離你最近的那扇門前
  const e = rangerArrive(d.ix, d.iy, 'block'); d.blocker = e; e.facing = angTo(e, G.P); after(0.4, () => { if (!e.dead && e.passive) say(e, RANGER.blockSay); });
  room.objs.push({ kind: 'npctalk', npc: e, x: e.x, y: e.y + 30, r: 26, label: '請艾斯琳讓路', fn: o => {
    o.used = true; const st = Story.st(), i = (st.rangerB = (st.rangerB || 0) + 1) - 1; saveGame();
    Story.play(RANGER.block[i % RANGER.block.length], () => { if (e.dead || !e.passive) return; d.blocker = null; burst(e.x, e.y, 10, '#8ad06a', { g: 80 }); const a = Math.atan2(G.room.H / 2 - e.y, G.room.W / 2 - e.x); e.x += Math.cos(a) * 120; e.y += Math.sin(a) * 120; say(e, '請吧，英雄。'); });
  } });
}
function rangerChat() {
  if (G.state !== 'play') return; const P = G.P, room = G.room, a = rand(TAU), x = clamp(P.x + Math.cos(a) * 110, 70, room.W - 70), y = clamp(P.y + Math.sin(a) * 110, 70, room.H - 70), e = rangerArrive(x, y, 'chat');
  after(0.5, () => { if (!e.dead && e.passive) say(e, NPCS.ranger.greet); });
  room.objs.push({ kind: 'npctalk', npc: e, x: e.x, y: e.y + 30, r: 26, label: '和艾斯琳聊天', fn: o => {
    o.used = true; const st = Story.st(), i = (st.rangerC = (st.rangerC || 0) + 1) - 1; saveGame();
    const bd = Bonds.ranger(i + 1);   // 第 3、6、9 次聊天換成她的心事
    Story.play(bd ? bd.lines : RANGER.chat[i % RANGER.chat.length], () => {
      if (bd) bd.after();
      if (e.dead || !e.passive) return; const r = Math.random();
      if (r < 0.5) { healPlayer(G.P.maxHp * 0.15); say(e, '拿去，仙丘的蘋果。別說是我給的。'); } else if (r < 0.8) { G.run.gold += 15; notice('+15 環幣', '#ffd76a'); say(e, '撿到的，給你。'); } else say(e, '跟你說話還不錯。下次見。');
      after(2.2, rangerLeave);
    });
  } });
}
function updateRanger(dt) {
  const R = G.ranger; if (!R) return; const e = R.e;
  if (e.dead || !e.passive) { G.ranger = null; return; }
  if (R.mode !== 'help') return;
  const foes = G.enemies.filter(x => !x.dead && !x.passive && x.state === 'active');
  if (R.shotT > 0) { R.shotT -= dt; if (R.shotT <= 0) { e.anim = 'strike'; if (R.tg && !R.tg.dead) rangerArrow(e.x, e.y, R.tg, Math.round(26 + 10 * G.run.biome)); Sfx.play('shoot'); after(0.16, () => { if (!e.dead && e.passive) { e.anim = null; e.lookAt = null; } }); } return; }
  R.cd -= dt;
  if (R.cd <= 0 && foes.length) { const tg = foes.reduce((b, x) => dist(e, x) < dist(e, b) ? x : b); e.lookAt = R.tg = tg; e.anim = 'windup'; R.shotT = 0.38; R.cd = rand(0.95, 1.45); }
  if (G.room.cleared && !R.bye) { R.bye = true; after(0.7, () => { if (!e.dead && e.passive) say(e, pick(RANGER.helpEnd)); }); after(3.4, rangerLeave); }
}
/* 衝刺與跳砸的動態（所有畫風共用）：衝刺一路揚塵、留殘影、起步與煞車揚起一團土；跳砸起跳揚塵、空中殘影、落地震波與地裂 */
function motionFx(dt) {
  if (G.P.dashT <= 0) stepFx(G.P, dt, 62, false); for (const q of G.prints) q.t += dt; G.prints = G.prints.filter(q => q.t < 3.2);
  for (const e of G.enemies) {
    if (e.dead || e.passive || e.state !== 'active') { e.trail = null; e._dash = e._air = false; continue; }
    if (!e.def.fly && !e.jump && !e.segs) stepFx(e, dt, e.boss || e.r > 25 ? 78 : 56, e.boss || e.mini || e.r > 25);
    const dash = e.mode === 'dir' && (e.dspeed || 0) >= 420 && !e.jump, air = !!e.jump, big = e.boss ? 2 : e.mini || e.elite ? 1.4 : 1;
    e.dashing = dash;
    if (dash || air) { e.trailT = (e.trailT || 0) - dt; if (e.trailT <= 0) { e.trailT = 0.035; (e.trail = e.trail || []).push({ x: e.x, y: e.y, facing: e.facing, t: G.t, z: jumpK(e) }); if (e.trail.length > 5) e.trail.shift(); } }
    if (e.trail) { e.trail = e.trail.filter(p => G.t - p.t < 0.2); if (!e.trail.length) e.trail = null; }
    const bx = e.x - (e.dx || 0) * e.r, by = e.y - (e.dy || 0) * e.r;
    if (dash && !e._dash) { burst(bx, by, Math.round(8 * big), '#c8b89a', { s1: 160, vz1: 120, g: 300, z: 4, glow: false }); ringFx(e.x, e.y, e.r * 1.7, '#e8dcc0', 0.25); Sfx.play('whoosh'); }   // 起步：腳下炸開一圈
    if (dash) { e.dustT = (e.dustT || 0) - dt; if (e.dustT <= 0) { e.dustT = 0.045; burst(bx + rand(-6, 6), by + rand(-6, 6), Math.round(2 * big), '#b8a888', { s0: 10, s1: 70, vz1: 90, g: 220, z: 3, glow: false }); } }   // 一路揚塵
    if (!dash && e._dash) burst(e.x + (e.dx || 0) * e.r * 0.6, e.y + (e.dy || 0) * e.r * 0.6, Math.round(10 * big), '#c8b89a', { s1: 200, vz1: 140, g: 300, z: 4, glow: false });   // 煞車
    if (air && !e._air) { ringFx(e.x, e.y, e.r * 1.9, '#e8dcc0', 0.3); burst(e.x, e.y, Math.round(10 * big), '#c8b89a', { s1: 180, vz1: 260, g: 420, z: 4, glow: false }); Sfx.play('whoosh'); }   // 起跳
    if (!air && e._air) { e.landT = G.t; landFx(e.x, e.y, e.r * 2.6 * Math.min(1.6, big), big); }   // 落地
    e._dash = dash; e._air = air;
  }
}
/* 腳步：每走一段距離踩一步。水裡濺水花、灰燼與雪地留下腳印、其他地面揚起一點塵；重的敵人踩得更用力 */
const PRINT_SCENE = { '焦村廢墟': '#1a1210', '獻祭熔爐': '#1a1210', '冰封鏡廊': '#6a8ab0', '泥炭沼地': '#1c2008', '礁岸': '#14403c', '沉船墓場': '#12303c', '地下湖畔': '#0e2c38', '迷霧渡口': '#10282c', '雲海斷廊': '#5a78a8' };
function stepFx(o, dt, len, heavy) {
  const sx = o._sx === undefined ? o.x : o._sx, sy = o._sy === undefined ? o.y : o._sy; o._sx = o.x; o._sy = o.y; const d = Math.hypot(o.x - sx, o.y - sy); if (!d || d > 60) return; o._sd = (o._sd || 0) + d; if (o._sd < len) return; o._sd = 0; o._foot = -(o._foot || 1);
  const a = Math.atan2(o.y - sy, o.x - sx), fx = o.x - Math.sin(a) * 6 * o._foot, fy = o.y + Math.cos(a) * 6 * o._foot, wet = G.room.haz.some(h => h.k === 'water' && inEll(h, o));
  if (wet) { ringFx(fx, fy, heavy ? 30 : 20, '#bfeaf4', 0.35); burst(fx, fy, heavy ? 7 : 4, '#bfeaf4', { s0: 20, s1: 90, vz0: 60, vz1: 170, g: 520, z: 3, z0: 2, z1: 3, glow: false }); return; }
  const col = PRINT_SCENE[G.room.scene && G.room.scene.name]; if (col) { G.prints.push({ x: fx, y: fy, a, t: 0, col, big: heavy }); if (G.prints.length > 90) G.prints.shift(); }
  if (heavy || o === G.P) burst(fx, fy, heavy ? 4 : 1, '#a89878', { s0: 8, s1: heavy ? 70 : 34, vz0: 10, vz1: heavy ? 80 : 44, g: 200, z: 2, z0: 2, z1: heavy ? 4 : 3, l1: 0.4, glow: false });
}
function landFx(x, y, r, big) {
  ringFx(x, y, r, '#f0e6d0', 0.4); ringFx(x, y, r * 0.65, '#c8b89a', 0.3, true);
  burst(x, y, Math.round(14 * big), '#c8b89a', { s1: 260, vz1: 300, g: 520, z: 4, glow: false }); burst(x, y, Math.round(6 * big), '#5a4a3a', { s1: 200, vz1: 380, g: 760, z: 4, glow: false });
  G.cracks.push({ x, y, r: r * 0.85, t: 0, dur: 1.5, seed: Math.random() * 1000 }); if (G.cracks.length > 12) G.cracks.shift(); shake(2.5 * big); Sfx.play('thud');
}
function isCalm() { return !G.enemies.some(e => !e.dead && !e.passive); }
function after(t, fn) { G.timers.push({ t, fn }); }
function notice(text, color = '#ffe9b0') { G.notices.push({ text, color, t: 0 }); if (G.notices.length > 4) G.notices.shift(); }
function banner(title, sub = '', color = '#ffd76a', dur = 2.8) { G.banner = { title, sub, color, t: 0, dur }; }
function floatText(x, y, text, color = '#fff', big = false) {
  G.texts.push({ x: x + rand(-12, 12), y: y + rand(-12, 12), z: 50, text: String(text), color, big, t: 0, vx: rand(-20, 20) });
  if (G.texts.length > 60) G.texts.shift();
}
function burst(x, y, n, color, o = {}) {
  if (G.parts.length > 420) n = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) {
    const a = rand(TAU), s = rand(o.s0 || 40, o.s1 || 220);
    G.parts.push({ x, y, z: o.z !== undefined ? o.z : 22, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(o.vz0 || 40, o.vz1 || 240), g: o.g !== undefined ? o.g : 520, life: rand(o.l0 || 0.25, o.l1 || 0.6), t: 0, size: rand(o.z0 || 2, o.z1 || 5), color, glow: o.glow !== false });
  }
}
function ringFx(x, y, r, color, dur = 0.35, fill = false) { G.rings.push({ x, y, r, color, t: 0, dur, fill }); }
function fadeTo(fn) { if (G.fade.dir === 1) return; G.fade.dir = 1; G.fade.fn = fn; }

/* ===== 祝福 ===== */
function boonVal(b) {
  const d = b.def; if (d.fixed) return d.base;
  const v = d.base * RARITY[b.rarity].mult * (1 + 0.4 * (b.lv - 1));
  return (d.int || v >= 10) ? Math.round(v) : Math.round(v * 10) / 10;
}
function bv(id) { const b = G.P && G.P.boons[id]; return b ? boonVal(b) : 0; }
function slotGod(s) { const b = G.P.slots[s]; return b ? b.def.god : null; }
function slotVal(s) { const b = G.P.slots[s]; return b ? boonVal(b) : 0; }
function addBoon(id, rarity) {
  const P = G.P, def = BOON_BY_ID[id]; const b = { def, rarity: def.fixed ? 0 : rarity, lv: 1 };
  if (def.slot !== 'passive' && P.slots[def.slot]) delete P.boons[P.slots[def.slot].def.id];   // 換祝福：同一欄位原本那個就沒了
  P.boons[id] = b; if (def.slot !== 'passive') P.slots[def.slot] = b;
  if (id === 'br_defy') P.defy++;
  if (id === 'ep_dash') { P.dashMax++; P.dashes++; }
}
/* 信物：佩戴中的那件回傳它目前等級的數值，其餘回傳 0 */
function ksv(who) { const k = G.run && G.run.ks; return k && k.who === who ? k.v : 0; }
function goldMul() { return 1 + bv('ma_wealth') / 100 + ksv('crom') / 100 + PET.goldK(); }
function gainRune(id, n, delay) {                          // 數量立刻入帳，提示可以晚一點跳（換房間時提示會被清掉，但符石不會）
  const run = G.run; if (typeof run.runes !== 'object') run.runes = {}; run.runes[id] = (run.runes[id] || 0) + n;
  const show = () => { notice('+' + n + ' 盧恩符石．' + RUNES[id].name, runeColor(id)); Sfx.play('dark'); }; if (delay) after(delay, show); else show();
}
/* 隨機掉落的符石：優先掉「見過、還沒送滿、手上也還不夠送」的人的符號 */
function wantedRune() {
  const own = Object.assign({}, SAVE.rune), run = G.state === 'play' && G.run && G.run.runes;
  for (const k in run || {}) own[k] = (own[k] || 0) + run[k];
  const list = KEEPSAKES.filter(k => { let need = 0; for (let r = SAVE.gifts[k.who] || 0; r < 3; r++) need += RUNE_COST[r]; return Story.met(k.who) && need > (own[k.rune] || 0); });
  return pick(list.length ? list : KEEPSAKES).rune;
}
function ownerRune(who) { return KS_BY[who] ? KS_BY[who].rune : wantedRune(); }
/* 舊存檔裡沒分符號的符石：換成各人的符石 */
function fixRunes() { if (!SAVE.rune) SAVE.rune = {}; const n = typeof SAVE.runes === 'number' ? SAVE.runes : 0; if (n > 0) { for (let i = 0; i < n; i++) { const r = wantedRune(); SAVE.rune[r] = (SAVE.rune[r] || 0) + 1; } } if (SAVE.runes) { SAVE.runes = 0; saveGame(); } }   // 數量立刻入帳，提示可以晚一點跳（換房間時提示會被清掉，但符石不會）
function rollRarity(elite, god) {
  const luck = (SAVE.mirror.luck || 0) * 0.06 + (elite ? 0.3 : 0) + (god ? ksv(god) / 100 : 0), r = Math.random();
  if (r < 0.06 + luck * 0.45) return 2; if (r < 0.26 + luck || elite) return 1; return 0;
}
function rollBoons(god, elite) {
  const P = G.P, out = [];
  const fresh = shuffle(BOONS.filter(b => b.god === god && !b.duo && !P.boons[b.id] && boonFits(b) && (b.slot === 'passive' || !P.slots[b.slot])));
  fresh.sort((a, b) => (a.slot === 'passive') - (b.slot === 'passive'));
  // 至少保留一個核心祝福在前，其餘打亂
  const first = fresh.length && fresh[0].slot !== 'passive' ? [fresh.shift()] : [];
  const rest = shuffle(fresh);
  const ks = G.run.ks, boost = ks && ks.first && ks.who === god; if (boost) ks.first = false; const epic = G.run.epic; G.run.epic = 0;   // 神明信物：本輪第一個祝福來自祂，滿級時至少稀有
  for (const d of first.concat(rest).slice(0, 3)) out.push({ kind: 'new', def: d, rarity: d.fixed ? 0 : epic ? 2 : Math.max(boost && ks.rank >= 3 ? 1 : 0, rollRarity(elite, god)) });
  if (out.length < 3) {
    const owned = shuffle(Object.values(P.boons).filter(b => b.def.god === god && !b.def.fixed));
    for (const b of owned) { if (out.length >= 3) break; out.push({ kind: 'up', boon: b }); }
  }
  /* 欄位都被別的神佔滿了：可以換成這位神的，稀有度不會比原本低，等級也留著 */
  const swaps = shuffle(BOONS.filter(b => b.god === god && !b.duo && b.slot !== 'passive' && P.slots[b.slot] && P.slots[b.slot].def.god !== god)).map(d => ({ kind: 'swap', def: d, old: P.slots[d.slot], rarity: Math.max(P.slots[d.slot].rarity, rollRarity(elite, god)), lv: P.slots[d.slot].lv }));
  while (out.length < 3 && swaps.length) out.push(swaps.shift());
  if (swaps.length && out.length === 3 && !out.some(o => o.kind === 'swap' || o.kind === 'new' && o.def.slot !== 'passive') && Math.random() < 0.6) out[2] = swaps.shift();
  const duo = duoFor(god); if (duo && Math.random() < (elite ? 0.9 : 0.6)) out[Math.min(2, out.length)] = { kind: 'new', def: duo, rarity: 0 };   // 雙神祝福
  return shuffle(out);
}
function rollPoms() { return shuffle(Object.values(G.P.boons).filter(b => !b.def.fixed)).slice(0, 3); }
function rollHammers() { const P = G.P; return shuffle(HAMMERS[P.weapon].filter(h => !P.mods[h.id])).slice(0, 3); }

/* ===== 玩家 ===== */
function newPlayer(weapon) {
  const m = SAVE.mirror, maxHp = 60 + 5 * (m.hp || 0);
  return {
    x: 0, y: 0, vx: 0, vy: 0, r: 16, hp: maxHp, maxHp, weapon, aim: -2.35, moveAng: -2.35, face: 1, moving: false, animT: 0,
    combo: 0, comboT: 0, atkCd: 0, spcCd: 0, atkBuf: 0, spcBuf: 0, castBuf: 0, swingT: 0, swingDir: 1, slowT: 0,
    dashes: 1 + (m.dash || 0), dashMax: 1 + (m.dash || 0), dashT: 0, dashDx: 0, dashDy: 0, dashRegen: 0, dashHit: null,
    cast: 2 + (m.cast || 0), castMax: 2 + (m.cast || 0), castRegen: 0,
    inv: 0, px: 0, py: 0, defy: m.defy || 0, blood: 0, huntT: 0, dead: false, trail: [],
    boons: {}, slots: {}, mods: {}
  };
}
function healPlayer(n) {
  const P = G.P, before = P.hp; n *= (1 - 0.2 * gv('hunger')) * (1 + ksv('ramhorn') / 100); P.hp = Math.min(P.maxHp, P.hp + Math.round(n));   // 空釜之誓
  if (P.hp > before) { floatText(P.x, P.y, '+' + (P.hp - before), '#7dff9a'); burst(P.x, P.y, 8, '#7dff9a', { g: -200, vz0: 60, vz1: 160 }); }
}
function nearestEnemy(from, range, skip) {
  let best = null, bd = range;
  for (const e of G.enemies) { if (e.dead || e.passive && !e.dummy || e.state === 'spawn' || e.inv > 1 || (skip && skip.has(e))) continue; let d = dist(from, e) - e.r; if (bodyOf(e)) { const c = nearPart(from, e); d = dist(from, c) - c.r; } if (d < bd) { bd = d; best = e; } }
  return best;
}
function autoAim(range) {
  const P = G.P; if (mouseAim()) return;
  const e = nearestEnemy(P, range); if (e) P.aim = angTo(P, bodyOf(e) ? nearPart(P, e) : e); else if (P.moving) P.aim = P.moveAng;
}
/* 龍的身體很長：除了中心，胸、腹、尾根也都打得到（以面向右邊為準的橫向位置與半徑） */
const BODY = { ddraig: [[-100, 24], [-52, 32], [54, 28], [110, 24]], gwen: [[-100, 24], [-52, 32], [54, 28], [110, 24]], ddraigx: [[-115, 27], [-60, 37], [62, 32], [126, 27]], gwenx: [[-115, 27], [-60, 37], [62, 32], [126, 27]], beithir: [[-130, 26], [-70, 34], [62, 30], [112, 24]], ramhorn: [[-128, 22], [-70, 30], [66, 30], [110, 24], [156, 22]], oilliph: [[-48, 30]], caor0: [[-36, 18], [36, 18]], caor1: [[-62, 32], [44, 30], [88, 24]], caor2: [[-100, 38], [-52, 46], [66, 42], [118, 34]], dragon: [[-78, 26], [-40, 34], [54, 32]],
  jasconius: [[-72, 34], [62, 32]], glatisant: [[-46, 24], [42, 24]], twrch: [[-70, 32], [62, 32]], afanc: [[-84, 26], [70, 28]], dobharchu: [[-66, 28], [60, 26]], muirdris: [[-48, 30], [52, 28]] };   // 四腳或貼地的大型菁英也一樣
const bodyOf = e => e.form ? BODY[e.form] : e.mini ? BODY[e.mini.id] : e.boss ? BODY[e.kind] : null;
function hitCircles(e) {
  const B = bodyOf(e); if (!B || e.alt > 60 || e.z > 20) return e.segs ? [e].concat(e.segs) : (e._one || (e._one = [e]));
  const f = Math.cos(e.facing || 0) < 0 ? -1 : 1, L = e._bd && e._bd.length === B.length + 1 ? e._bd : (e._bd = [e].concat(B.map(() => ({ x: 0, y: 0, r: 0 })))); B.forEach((q, i) => { const c = L[i + 1]; c.x = e.x + f * q[0]; c.y = e.y - 6; c.r = q[1]; }); return e.segs ? L.concat(e.segs) : L;
}
const nearPart = (P, e) => hitCircles(e).reduce((a, c) => dist(P, c) - c.r < dist(P, a) - a.r ? c : a, e);   // 離主角最近的那一段身體
function inArc(P, e, ang, range, arc) {
  for (const c of hitCircles(e)) {
    const d = dist(P, c); if (d > range + c.r) continue;
    if (arc >= TAU - 0.01 || d < c.r + 20 || Math.abs(angDiff(ang, angTo(P, c))) < arc / 2 + Math.atan2(c.r, d) * 0.8) return true;
  }
  return false;
}
function inLine(ox, oy, ang, len, w, c) {
  const dx = c.x - ox, dy = c.y - oy, co = Math.cos(ang), si = Math.sin(ang);
  const along = dx * co + dy * si, perp = Math.abs(-dx * si + dy * co);
  return along > -c.r && along < len + c.r && perp < w / 2 + c.r;
}
function deflect(test) {
  let n = 0;
  for (const p of G.projs) {
    if (p.from !== 'e' || !test(p)) continue;
    p.from = 'p'; p.vx *= -1.3; p.vy *= -1.3; p.dmg = (p.dmg * 4 + 10) * (bv('du_aegis') ? 1.5 : 1); p.slot = null; p.color = '#f3dca0'; p.hit = new Set(); p.life = 2; p.pierce = 0; n++;
  }
  if (n) { Sfx.play('crit'); burst(G.P.x, G.P.y, 6, '#f3dca0'); if (bv('du_aegis')) DV.shield(2 * n); }
}
/* 每一招連段的手感：fx＝刀光樣式、dir＝揮的方向、sfx＝揮空的聲音、cut＝敵人身上的斬痕方向（tan 沿刀路、ray 沿出手方向）
 * stop／shake／kick＝命中時的頓幀、震動、鏡頭頓挫；delay＝先蓄一下才判定（下劈、雙掌）；twin＝第二段的間隔 */
const MOVES = {
  diag: { fx: 'crescent', dir: 1, sfx: 'swA', cut: 'tan', stop: 0.045, shake: 3.5, kick: 4.5 },
  back: { fx: 'double', dir: -1, sfx: 'swB', cut: 'tan', stop: 0.055, shake: 4.5, kick: 5.5 },
  smash: { fx: 'smash', dir: 1, sfx: 'swC', cut: 'ray', stop: 0.12, shake: 11, kick: 12, delay: 0.075, boom: 1 },
  jab: { fx: 'jab', sfx: 'thrust', cut: 'ray', stop: 0.045, shake: 3.5, kick: 5 },
  twin: { fx: 'jab', sfx: 'thrust', cut: 'ray', stop: 0.035, shake: 3, kick: 4, twin: 0.1 },
  sweep: { fx: 'double', dir: -1, sfx: 'swC', cut: 'tan', stop: 0.1, shake: 9, kick: 10, boom: 0.7 },
  jabL: { fx: 'punch', hand: -1, sfx: 'jab', cut: 'ray', stop: 0.03, shake: 2.5, kick: 3.5 },
  jabR: { fx: 'punch', hand: 1, sfx: 'jab', cut: 'ray', stop: 0.03, shake: 2.5, kick: 3.5 },
  hook: { fx: 'hook', hand: -1, dir: 1, sfx: 'jab', cut: 'tan', stop: 0.04, shake: 3.5, kick: 4.5 },
  upper: { fx: 'upper', hand: 1, sfx: 'jab', cut: 'up', stop: 0.05, shake: 4.5, kick: 5 },
  rush: { fx: 'rush', dir: 1, sfx: 'swC', cut: 'ray', stop: 0.07, shake: 6, kick: 8 },
  slide: { stop: 0.04 },
  knee: { fx: 'knee', hand: 0, sfx: 'swC', cut: 'ray', stop: 0.07, shake: 6, kick: 8 },
  bash: { fx: 'palm', hand: 0, sfx: 'swB', cut: 'ray', stop: 0.055, shake: 4.5, kick: 6 },
  edge: { fx: 'smash', dir: 1, sfx: 'swC', cut: 'ray', stop: 0.11, shake: 10, kick: 11, delay: 0.07, boom: 1 },
  ram: { fx: 'rush', dir: 1, hand: 0, sfx: 'swC', cut: 'ray', stop: 0.08, shake: 7, kick: 9 },
  palm: { fx: 'palm', hand: 0, sfx: 'swC', cut: 'ray', stop: 0.1, shake: 9, kick: 11, delay: 0.05, boom: 0.8 }
};
function cutMark(e, ang, tan, color, big, el) {                 // 敵人身上一閃而過的斬痕：沿刀路畫一道白光（只有刀刃會；槍、拳頭、盾、石頭有自己的打擊點）
  if (PX.on && SK.hitType(e.kMv) !== 'slash') return;
  G.cuts.push({ x: e.x, y: e.y, z: Math.min(44, e.r * 0.9), ang: tan === 'tan' ? ang + Math.PI / 2 + rand(-0.35, 0.35) : tan === 'up' ? -Math.PI / 2 : ang + rand(-0.12, 0.12), len: Math.min(110, e.r * 2.2 + (big ? 40 : 22)), t: 0, dur: big ? 0.2 : 0.13, color, big, el }); if (G.cuts.length > 20) G.cuts.shift();
}
function swing(ang, range, arc, dmg, slot, o = {}) {
  const P = G.P; let hits = 0;
  for (const e of G.enemies) if (inArc(P, e, ang, range, arc) && hitEnemy(e, dmg, slot, o)) { hits++; if (o.cut) cutMark(e, ang, o.cut, o.cutCol || '#ffffff', o.final, slotGod(slot)); }
  if (slot && slotGod(slot) === 'brigid') deflect(p => { const d = dist(P, p); return d < range + 24 && (arc >= TAU - 0.01 || Math.abs(angDiff(ang, angTo(P, p))) < arc / 2 + 0.2); });
  const sg = slot && slotGod(slot);
  G.slashes.push({ x: P.x, y: P.y, ang, range, arc, t: 0, dur: o.final ? 0.3 : 0.2, color: sg ? GODS[sg].color : WEAPONS[P.weapon].color, dir: P.swingDir, style: o.fx, hero: PX.on, el: sg || 'none', tier: HFX.tierOf(P.slots[slot]), m: P.mods });
  Sfx.play(o.sfx || (o.final ? 'heavy' : 'slash'));
  DUEL.mow(P.x, P.y, ang, range, arc, 0, sg); DUEL.slice(P.x, P.y, ang, range, arc, 0); DUEL.scrape(P.x, P.y, ang, range, arc, hits);
  if (hits) { hitstop(o.stop !== undefined ? o.stop : o.final ? 0.1 : 0.05); shake(o.shake || (o.final ? 8 : 3.5)); kick(ang, o.kick || (o.final ? 10 : 4.5)); buzz(o.final ? 22 : 10); if (o.final) { BFX.zoom(0.024, 0.2); Sfx.at('stomp', P, 0.4); } }
  return hits;
}
function thrust(ang, range, width, dmg, slot, o = {}) {
  const P = G.P; let hits = 0;
  for (const e of G.enemies) { if (hitCircles(e).some(c => inLine(P.x, P.y, ang, range, width, c)) && hitEnemy(e, dmg, slot, o)) { hits++; if (o.cut) cutMark(e, ang, o.cut, o.cutCol || '#ffffff', o.final, slotGod(slot)); } }
  if (slotGod(slot) === 'brigid') deflect(p => inLine(P.x, P.y, ang, range, width + 30, { x: p.x, y: p.y, r: p.r }));
  const sg = slotGod(slot);
  G.slashes.push({ x: P.x, y: P.y, ang, range, line: true, width, t: 0, dur: 0.18, color: sg ? GODS[sg].color : WEAPONS[P.weapon].color, style: o.fx, off: o.off || 0, hero: PX.on, el: sg || 'none', tier: HFX.tierOf(P.slots[slot]), m: P.mods });
  DUEL.mow(P.x, P.y, ang, range, 0, width / 2, sg); DUEL.slice(P.x, P.y, ang, range, 0, width / 2); DUEL.scrape(P.x, P.y, ang, range, 0.3, hits); Sfx.play(o.sfx || 'slash'); if (hits) { hitstop(o.stop !== undefined ? o.stop : o.final ? 0.1 : 0.05); shake(o.shake || (o.final ? 8 : 3.5)); kick(ang, o.kick || (o.final ? 10 : 5)); buzz(o.final ? 22 : 10); }
  return hits;
}
function fireP(a, speed, dmg, slot, o = {}) {
  const P = G.P;
  G.projs.push(Object.assign({ from: 'p', x: P.x + Math.cos(a) * 26, y: P.y + Math.sin(a) * 26, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 9, dmg, slot, life: 0.8, pierce: 0, hit: new Set(), kind: 'arrow', color: '#ffffff', z: 26, t: 0 }, o));
}
function doAttack() {
  if (DUEL.tryExec(G.P)) return;                             // 破勢的首領就在旁邊：處決
  const P = G.P, W = WEAPONS[P.weapon], ds = P.dsT > 0, st = ds ? DASH_ATK[P.weapon] : W.combo[P.combo % W.combo.length], m = P.mods; P.dsT = 0;   // ds：衝刺攻擊
  const haste = 1 + bv('ep_haste') / 100 + (m.swift ? ({ sword: 0.3, bow: 0.35, spear: 0.3, fists: 0.25, shield: 0.25 })[P.weapon] : 0);
  autoAim(st.range ? st.range * 1.7 : 720); cutBramble(P.aim, st.range || 90); MX.strike(P.aim, st.range || 90); if (P.weapon !== 'bow') hitPots(P.aim, st.range, st.line ? 0.5 : st.arc);
  let dmg = st.dmg, range = st.range, arc = st.arc;
  if (m.wide) { range *= 1.3; if (arc) arc = Math.min(TAU, arc * 1.3); dmg *= 1.15; }
  if (m.heavy) dmg *= 1.35;
  const ctr = P.ctrT > 0; P.ctrT = 0; const hunt = (P.huntT > 0 ? bv('lu_dash') / 100 : 0) + (ctr ? 0.5 : 0); if (P.huntT > 0) P.huntT = 0;   // 看破之後的反擊：傷害 +50%
  const mv = MOVES[st.mv] || {}; P.move = st.mv || ''; P.swingDir = (mv.dir || (P.swingDir > 0 ? -1 : 1)) * (Math.cos(P.aim) < 0 ? -1 : 1);   /* 朝左時左右對調：第一刀永遠由上往下 */ P.hand = mv.hand !== undefined ? mv.hand : 1;
  const col = slotGod('attack') ? GODS[slotGod('attack')].color : WEAPONS[P.weapon].color;
  const o = { ang: P.aim, mv: st.mv || P.weapon, ctr, kb: st.kb || 140, bonus: hunt, final: st.final, stop: mv.stop !== undefined ? mv.stop : st.final ? Math.min(0.1, st.cd * 0.25) : Math.min(0.05, st.cd * 0.16),   // 頓幀長度跟著招式走：快拳短、重擊長
    fx: mv.fx, sfx: mv.sfx, cut: mv.cut, cutCol: '#ffffff', shake: mv.shake, kick: mv.kick };
  const land = (a, h) => {                                   // 重招落地：刀尖前方炸開一圈，地面留下焦痕
    if (!mv.boom) return; const r = (st.range || 100) * 0.72, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
    if (PX.on) HFX.land(x, y, a, 'attack', st.mv === 'smash' || st.mv === 'edge'); else boomFx(x, y, 70 + 40 * mv.boom, col); burst(x, y, 14, '#d8c8a8', { s1: 260, vz1: 220 }); if (!h) { shake(4 * mv.boom); Sfx.play('thud'); }
  };
  let hits = 0;
  if (P.weapon === 'bow') {
    const n = m.triple ? 3 : 1, sg = slotGod('attack'), skip = FORGE.awake('bow') ? (e, p) => FORGE.skip(e, p) : null, shot = () => { for (let i = 0; i < n; i++) fireP(P.aim + (i - (n - 1) / 2) * 0.17, st.speed, dmg * (m.pierce ? 1.2 : 1) * (n > 1 ? 0.6 : 1), 'attack', { pierce: m.pierce ? 99 : 0, bonus: hunt, ctr, onHit: skip, color: sg ? GODS[sg].color : '#e8ffd0' }); };
    shot(); if (st.shots) after(0.09, () => { if (!P.dead) { shot(); Sfx.play('shoot'); P.atkAt = G.t; } });   // 滑步連投：緊接著再甩一顆
    Sfx.play('shoot');
  } else if (mv.delay) {                                      // 蓄一下再落：畫面上先舉起、再砸下去
    const a = P.aim; Sfx.play('whoosh');
    after(mv.delay, () => { if (G.P.dead) return; const h = st.line ? thrust(a, range, st.width, dmg, 'attack', o) : swing(a, range, arc, dmg, 'attack', Object.assign(o, { ang: a })); land(a, h); if (h && m.leech) healPlayer(2); });
  } else if (st.line) {
    hits = thrust(P.aim, range, st.width, dmg, 'attack', o);
    if (mv.twin) { const a = P.aim; after(mv.twin, () => { if (!G.P.dead) thrust(a, range, st.width, dmg, 'attack', Object.assign({}, o, { ang: a, off: 7 })); }); }   // 二連刺的第二段
  } else { hits = swing(P.aim, range, arc, dmg, 'attack', o); land(P.aim, hits); }
  if (st.final && hits && m.leech) healPlayer(2);
  if (st.final) FORGE.finish(P, P.aim, dmg, range, arc, mv.delay);
  if (st.lunge) {                                            // 往前踏的距離看目標多遠：差一步就踏大一點，貼著臉就不再往前擠
    let L = st.lunge; const tg = nearestEnemy(P, 260); if (tg && Math.abs(angDiff(P.aim, angTo(P, tg))) < 0.7) { const tp = bodyOf(tg) ? nearPart(P, tg) : tg, gap = dist(P, tp) - tp.r - P.r, want = range * 0.5; L = gap > want ? Math.min(Math.max(L * 2.4, 330), L + (gap - want) * 9) : gap < 14 ? L * 0.35 : L; if (ds) L = Math.max(L, Math.min(st.lunge, gap * 10)); }
    P.px = Math.cos(P.aim) * L; P.py = Math.sin(P.aim) * L;
  }
  P.atkCd = st.cd / haste; P.combo = ds ? 1 % W.combo.length : (P.combo + 1) % W.combo.length; P.comboT = P.atkCd + 0.5; P.swingT = 1; P.slowT = 0.14; P.atkAt = G.t; P.gainT = undefined; if (st.final) P.finAt = G.t; SK.step(P, st.mv, !!st.final || ds);
}
function doSpecial() {
  const P = G.P, sp = WEAPONS[P.weapon].special, big = P.mods.big;
  autoAim(P.weapon === 'bow' || P.weapon === 'spear' ? 720 : 240);
  const sg = slotGod('special'), col = sg ? GODS[sg].color : WEAPONS[P.weapon].color; P.move = 'spc'; if (P.weapon === 'sword' || P.weapon === 'fists') hitPots(P.aim, sp.radius || sp.range + 60, P.weapon === 'sword' ? 0 : sp.arc);
  if (P.weapon === 'sword') {
    const r = sp.radius * (big ? 1.4 : 1);
    swing(P.aim, r, TAU, sp.dmg * (big ? 1.6 : 1), 'special', { mv: 'spc', kb: 260, final: true, fx: 'double', cut: 'tan', shake: 9, kick: 8, sfx: 'swC' }); ringFx(P.x, P.y, r, col, 0.3); if (PX.on) HFX.nova(P.x, P.y, r, big);
  } else if (P.weapon === 'bow') {
    const n = sp.count + (big ? 4 : 0);
    for (let i = 0; i < n; i++) fireP(P.aim + (i / (n - 1) - 0.5) * sp.spread * (big ? 1.25 : 1), 900, sp.dmg * (big ? 1.5 : 1), 'special', { color: col, life: 0.7 });
    Sfx.play('shoot'); Sfx.play('heavy'); if (PX.on) HFX.land(P.x + Math.cos(P.aim) * 40, P.y + Math.sin(P.aim) * 40, P.aim, 'special', false);
  } else if (P.weapon === 'spear') {
    fireP(P.aim, sp.speed, sp.dmg * (big ? 1.8 : 1), 'special', { mv: 'spc', pierce: 99, r: big ? 26 : 14, kind: 'spear', life: 1.1, color: col }); Sfx.play('heavy'); P.thrAt = G.t;
  } else if (P.weapon === 'shield') CHG.toss(P, sp, big);
  else {
    const a = P.aim; P.px = Math.cos(a) * sp.lunge; P.py = Math.sin(a) * sp.lunge; P.inv = Math.max(P.inv, 0.22);
    after(0.12, () => { if (!G.P.dead) { swing(a, sp.range * (big ? 1.5 : 1), sp.arc, sp.dmg * (big ? 1.5 : 1), 'special', { mv: 'spc', ang: a, kb: 380, final: true, fx: 'palm', cut: 'ray', shake: 10, kick: 12, sfx: 'swC' }); if (PX.on) { HFX.land(P.x + Math.cos(a) * 70, P.y + Math.sin(a) * 70, a, 'special', true); if (big) HFX.nova(P.x + Math.cos(a) * 60, P.y + Math.sin(a) * 60, 130, true); } else boomFx(P.x + Math.cos(a) * 70, P.y + Math.sin(a) * 70, 110, col); } });
  }
  DV.special(P.aim); P.spcCd = sp.cd; P.swingT = 1; P.slowT = 0.16; P.atkAt = G.t; P.gainT = undefined; P.finAt = P.weapon === 'fists' || P.weapon === 'bow' || P.weapon === 'shield' ? undefined : G.t;
}
function startDash(dx, dy) {
  const P = G.P; P.dashes--; P.dashN = (P.dashN || 0) + 1; P.atkCd = Math.min(P.atkCd, DASH_TIME * 0.9); /* 衝刺會取消收招 */ P.dashT = DASH_TIME; P.dashDx = dx; P.dashDy = dy; P.inv = Math.max(P.inv, DASH_TIME + 0.09); P.dashHit = new Set();
  P.px = P.py = 0; Sfx.play('dash');
  const g = slotGod('dash'), v = slotVal('dash');
  if (g === 'taranis') { let n = 0; for (const e of G.enemies) { if (n < 4 && !e.dead && e.state !== 'spawn' && dist(e, P) < 190 + e.r) { lightning(e, v); n++; } } ringFx(P.x, P.y, 190, GODS.taranis.color, 0.25); }
  if (g === 'morrigan') G.zones.push({ from: 'p', kind: 'rift', x: P.x, y: P.y, r: 72, dur: 2.2, t: 0, tick: 0.25, acc: 0, dmg: v });
  if (g === 'lugh') P.huntT = 1.5 + DASH_TIME;
  DV.dash(g, v); burst(P.x, P.y, 8, g ? GODS[g].color : '#ff9a7a', { s1: 120, vz1: 100 });
}
function dashContact() {
  const P = G.P, g = slotGod('dash'), v = slotVal('dash'); if (DV.dashMove(g, v)) return;
  if (g !== 'manannan' && g !== 'brigid') return;
  const a = Math.atan2(P.dashDy, P.dashDx);
  for (const e of G.enemies) {
    if (e.dead || P.dashHit.has(e)) continue;
    if (hitCircles(e).some(c => dist(c, P) < P.r + c.r + 16)) { P.dashHit.add(e); hitEnemy(e, v, null, { ang: a, kb: g === 'manannan' ? 620 : 140, color: GODS[g].color }); }
  }
  if (g === 'brigid') deflect(p => dist(p, P) < 64);
}
function endDash() {
  const P = G.P; P.dashRegen = 0; P.dsT = 0.16; DV.dashEnd(slotGod('dash'), slotVal('dash'));
  if (slotGod('dash') === 'cailleach') {
    const v = slotVal('dash');
    for (const e of G.enemies) if (!e.dead && dist(e, P) < 135 + e.r) hitEnemy(e, v, null, { chill: 3, color: GODS.cailleach.color });
    ringFx(P.x, P.y, 135, GODS.cailleach.color, 0.35, true); burst(P.x, P.y, 14, '#dff6ff'); Sfx.play('frost');
  }
}
function doCast() {
  const P = G.P; P.cast--; P.castAt = G.t; const g = slotGod('cast'), v = slotVal('cast');
  autoAim(680); const a = P.aim; Sfx.play('cast'); if (PX.on) HFX.cast(P, a);
  if (DV.cast(g, v, a)) return;
  if (g === 'taranis') {
    const e = nearestEnemy(P, 620); const tx = e ? e.x : P.x + Math.cos(a) * 280, ty = e ? e.y : P.y + Math.sin(a) * 280;
    addTele({ from: 'p', type: 'circle', x: tx, y: ty, r: 135, delay: 0.3, color: GODS.taranis.color, onDone() {
      for (const en of G.enemies) if (!en.dead && Math.hypot(en.x - tx, en.y - ty) < 135 + en.r) hitEnemy(en, v, null, { color: GODS.taranis.color, ang: Math.atan2(en.y - ty, en.x - tx), kb: 120 });
      G.bolts.push({ x: tx, y: ty, t: 0, big: true }); ringFx(tx, ty, 135, GODS.taranis.color, 0.3, true); Sfx.play('thunder'); shake(8);
    } });
  } else if (g === 'manannan') {
    for (const e of G.enemies) if (!e.dead && dist(e, P) < 205 + e.r) hitEnemy(e, v, null, { kb: 760, ang: angTo(P, e), color: GODS.manannan.color });
    ringFx(P.x, P.y, 205, GODS.manannan.color, 0.4, true); if (PX.on) HFX.surge(P.x, P.y, 205, 'manannan'); burst(P.x, P.y, 20, '#9fe4ff', { s1: 320 }); Sfx.play('wave'); shake(6);
  } else if (g === 'morrigan') {
    G.projs.push({ from: 'p', kind: 'rift', x: P.x + Math.cos(a) * 40, y: P.y + Math.sin(a) * 40, vx: Math.cos(a) * 175, vy: Math.sin(a) * 175, r: 60, dmg: v, life: 3.6, tick: 0.25, acc: 0, z: 0, t: 0, color: GODS.morrigan.color, hit: new Set(), pierce: 999 });
  } else if (g === 'lugh') fireP(a, 640, v, null, { kind: 'seek', homing: 7, crit: 0.1, color: GODS.lugh.color, life: 2.6, r: 11 });
  else if (g === 'brigid') fireP(a, 1150, v, null, { kind: 'lance', pierce: 99, r: 24, deflect: true, color: GODS.brigid.color, life: 0.85 });
  else if (g === 'cailleach') fireP(a, 560, v, null, { kind: 'frost', r: 14, color: GODS.cailleach.color, life: 0.75, nova: true });
  else fireP(a, 780, 45, null, { kind: 'blood', r: 12, color: '#ff3355', life: 1.2 });
}
function frostNova(x, y, v) {
  for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) < 145 + e.r) hitEnemy(e, v, null, { chill: 5, color: GODS.cailleach.color, ang: Math.atan2(e.y - y, e.x - x) });
  ringFx(x, y, 145, GODS.cailleach.color, 0.4, true); if (PX.on) HFX.surge(x, y, 145, 'cailleach'); burst(x, y, 18, '#dff6ff'); Sfx.play('frost');
}

function updatePlayer(dt) {
  const P = G.P; if (P.dead) return; if (DR.eaten(dt)) return; if (pitFalling(dt)) return; if (DUEL.step(dt)) return;   // 處決中：動作由 duel.js 接管
  P.inv -= dt; P.atkCd -= dt; P.spcCd -= dt; P.comboT -= dt; P.huntT -= dt; P.slowT -= dt; P.atkBuf -= dt; P.spcBuf -= dt; P.castBuf -= dt; P.dashBuf -= dt; P.dsT -= dt; P.ctrT -= dt;
  P.swingT = Math.max(0, P.swingT - dt * 5); P.animT += dt;
  if (P.comboT <= 0) P.combo = 0;
  if (P.dashes < P.dashMax && P.dashT <= 0) { P.dashRegen += dt; if (P.dashRegen >= 0.5) { P.dashRegen = 0; P.dashes++; } }
  if (P.cast < P.castMax) { P.castRegen += dt * (1 + bv('ep_cast') / 100); if (P.castRegen >= 3.2) { P.castRegen = 0; P.cast++; } }

  const ox = P.x, oy = P.y;
  const mv = Input.moveVec(); let wx = TOPDOWN ? mv.x : mv.x / ISO_A + mv.y / ISO_B, wy = TOPDOWN ? mv.y : mv.y / ISO_B - mv.x / ISO_A;
  const wl = Math.hypot(wx, wy), mag = Math.min(1, Math.hypot(mv.x, mv.y));
  if (wl > 0) { wx /= wl; wy /= wl; }
  P.moving = mag > 0.1 && P.dashT <= 0;
  if (mag > 0.1) P.moveAng = Math.atan2(wy, wx);
  if (mouseAim()) { const w = screenToWorld(Input.mouse.x, Input.mouse.y); if (P.atkCd <= 0.08) P.aim = Math.atan2(w.y - P.y, w.x - P.x); }
  else if (mag > 0.1 && P.atkCd <= -0.12) P.aim = P.moveAng;

  if (Input.take('dash')) P.dashBuf = 0.16;                  // 還沒充好或上一次還沒衝完就先按，也接得上
  if (P.dashBuf > 0 && P.dashes > 0 && P.dashT <= 0) { P.dashBuf = 0; const a = mag > 0.1 ? P.moveAng : P.aim; startDash(Math.cos(a), Math.sin(a)); }
  if (P.dashT > 0) {
    const sp = DASH_DIST / DASH_TIME; P.x += P.dashDx * sp * dt; P.y += P.dashDy * sp * dt; P.dashT -= dt;
    P.trail.push({ x: P.x, y: P.y, t: 0 }); dashContact();
    if (P.dashT <= 0) endDash();
  } else {
    const bog = P.dashT <= 0 && G.zones.some(z => z.kind === 'bog' && Math.hypot(P.x - z.x, P.y - z.y) < z.r - 6);   // 沼王的泥沼：走起來變慢
    const sp = PLAYER_SPEED * (1 + bv('ep_speed') / 100 + ksv('oilliph') / 100 + (window.BT ? 0 : 0.03 * (SAVE.mirror.pace || 0))) * (P.slowT > 0 ? 0.3 : 1) * (bog || P.snare > G.t ? 0.55 : 1) * CHG.slow(P);
    const sl = hazSlow(P), tx = wx * sp * mag * sl, ty = wy * sp * mag * sl, gk = onIce(P) ? Math.min(1, dt * 2.6) : 1;   // 薄冰：速度慢慢才跟上
    P.icx = lerp(P.icx || 0, tx, gk); P.icy = lerp(P.icy || 0, ty, gk); P.x += P.icx * dt; P.y += P.icy * dt;
  }
  P.x += P.px * dt; P.y += P.py * dt; const f = Math.exp(-11 * dt); P.px *= f; P.py *= f;
  collideRoom(P, false); pitPlayer(dt); if (P.fallT > 0) return;
  if (dt > 0) { const k = Math.min(1, dt * 12); P.vx = lerp(P.vx, P.dashT > 0 ? 0 : (P.x - ox) / dt, k); P.vy = lerp(P.vy, P.dashT > 0 ? 0 : (P.y - oy) / dt, k); }
  for (let i = P.trail.length - 1; i >= 0; i--) { P.trail[i].t += dt; if (P.trail[i].t > 0.25) P.trail.splice(i, 1); }

  const calm = isCalm();
  if (Input.take('interact') && G.interact) { G.interact.fn(); return; }
  if (Input.take('attack')) {
    if (G.interact && calm) { Input.btn.attack = false; G.interact.fn(); return; }
    P.atkBuf = 0.2;
  }
  const canAct = P.dashT <= 0;
  if (canAct && (Input.btn.attack || Input.keys.KeyJ || P.atkBuf > 0) && P.atkCd <= 0) { doAttack(); P.atkBuf = 0; }
  CHG.input(dt);                                             // 特技：點一下就放；按住會蓄力（盾則是舉盾格檔）
  if (canAct && P.spcBuf > 0 && P.spcCd <= 0 && P.atkCd <= 0.2) { doSpecial(); P.spcBuf = 0; }
  if (Input.take('cast')) { if (P.cast > 0) P.castBuf = 0.4; else Sfx.play('deny'); }
  if (canAct && P.castBuf > 0 && P.cast > 0) { doCast(); P.castBuf = 0; }

  // 熔岩
  if (P.dashT <= 0) {
    const room = G.room; let hot = room.lava.some(l => Math.hypot(P.x - l.x, P.y - l.y) < l.r - 6);
    if (!hot) hot = G.zones.some(z => z.from === 'e' && z.kind !== 'bog' && Math.hypot(P.x - z.x, P.y - z.y) < z.r - 6);
    if (hot) { G.hurtSrc = 'lava'; hurtPlayer(4 * G.run.dmgScale, null, true); }
  }
  P.face = Math.cos(scrAng(P.aim)) >= 0 ? 1 : -1;
}
function hurtPlayer(dmg, src, quiet) {
  const P = G.P; if (P.inv > 0 && !quiet && src && !P.dead && G.state === 'play' && (P.dashT > 0 || P.dsT > 0.08)) JX.dodge(src); if (P.inv > 0 || P.dead || G.state !== 'play') return false;
  if (!quiet && Math.random() < bv('ep_dodge') / 100) { floatText(P.x, P.y, '閃避', '#ffb347'); P.inv = 0.3; return false; }
  if (P.gd) { const q = CHG.guard(dmg, src); if (q === 0) return true; if (q < 0) return false; dmg *= q; }   // 舉盾：擋下、彈開，或架勢被打垮
  if (!quiet && PET.guard(src)) return true;                 // 薩布的花瓣擋下了
  dmg *= 1 - ksv('dragon') / 100; if (SAVE.mirror.guard && !window.BT) dmg *= 1 - 0.04 * SAVE.mirror.guard; if (P.hp <= P.maxHp * 0.5) dmg *= 1 - ksv('ddraig') / 100; if (P.hp <= P.maxHp * 0.3) dmg *= 1 - ksv('greenknight') / 100; if (SAVE.aid) dmg *= 1 - aidPct() / 100; if (APPLE.is('frost')) dmg *= 0.88;   // 綠絲腰帶、達努的庇佑
  if (G.run) G.run.hurtBy = hurtName(src); G.hurtWas = G.hurtSrc; G.hurtSrc = null;
  const fl = ksv('queen'); if (fl && G.room && !G.room.ksHit) { G.room.ksHit = true; dmg *= 1 - fl / 100; floatText(P.x, P.y - 34, '花冠', '#ffc8ec'); burst(P.x, P.y, 12, '#ffc8ec', { g: -120 }); }   // 每間房第一下由花冠擋掉大半
  dmg = Math.max(1, Math.round(DV.weaken(dmg, src) * (1 - bv('br_guard') / 100))); if (!quiet || dmg > 1) { dmg = DV.block(dmg, src, quiet); if (!dmg) return true; }   // 心軟、鎖鍊讓牠變弱；銀盾先擋
  P.hp -= dmg; if (G.run.memo && !quiet) G.run.memo.hits++; if (!quiet) DUEL.drop(); if (G.room) G.room.gHit = true; if (G.room && G.room.trial && G.room.trial.state === 'run') trialHurt(); P.inv = 0.5; G.hurtFlash = 1; shake(11); hitstop(0.09); Sfx.play('hurt'); buzz(45);
  floatText(P.x, P.y, '-' + dmg, '#ff5a5a', true); burst(P.x, P.y, 10, '#ff4a4a');
  P.hurtA = src ? angTo(P, src) : null; if (src) { const a = angTo(src, P); P.px += Math.cos(a) * 240; P.py += Math.sin(a) * 240; kick(a, 12); sparks(P.x, P.y, a, 8, '#ff7a6a', 520); }
  CL.heroHit(src, dmg, quiet); if (!quiet) CL.cheer();
  DV.hurt(src); const st = bv('ta_static');
  if (st) { let n = 0; for (const e of G.enemies) if (n < 4 && !e.dead && e.state !== 'spawn' && dist(e, P) < 280) { lightning(e, st); n++; } }
  const veil = ksv('cethlenn');
  if (veil && P.hp > 0 && P.hp / P.maxHp < 0.3 && G.run.ksVeil !== G.run.biome) {   // 預言之紗：每層一次
    G.run.ksVeil = G.run.biome; P.inv = 2; healPlayer(P.maxHp * veil / 100); notice('預言之紗', '#8fe6d6'); ringFx(P.x, P.y, 160, '#8fe6d6', 0.5, true); flashScreen('#8fe6d6', 0.25, 0.4);
  }
  if (P.hp <= 0) {
    if (PET.save()) return true;                             // 五級的薩布或「明天」：每輪一次
    const hrt = ksv('meiche'); if (hrt && !G.run.ksHeart) { G.run.ksHeart = true; P.hp = Math.max(1, Math.round(P.maxHp * hrt / 100)); P.inv = 2; G.slowT = 0.8; Sfx.play('defy'); banner('不再跳的心', '它又跳了一下', '#ff4a6a', 1.8); ringFx(P.x, P.y, 220, '#ff4a6a', 0.5, true); burst(P.x, P.y, 26, '#ff4a6a', { s1: 340 }); G.projs = G.projs.filter(p => p.from !== 'e'); return true; }   // 每輪一次
    if (P.defy > 0) {
      P.defy--; P.hp = Math.round(P.maxHp * 0.5); P.inv = 2.2; G.slowT = 0.9; Sfx.play('defy'); banner('大釜重生', '達格達的釜火還沒熄', '#ff5a6e', 1.8);
      ringFx(P.x, P.y, 260, '#ff5a6e', 0.5, true); burst(P.x, P.y, 30, '#ff5a6e', { s1: 360 });
      for (const e of G.enemies) if (!e.boss && !e.dead) { const a = angTo(P, e); e.kx += Math.cos(a) * 600; e.ky += Math.sin(a) * 600; }
      G.projs = G.projs.filter(p => p.from !== 'e');
    } else playerDie();
  } else if (P.hp / P.maxHp < 0.3) Story.lowHp();
  return true;
}
/* 達努的庇佑（輔助模式）：先減傷 20%，每倒下一次再加 2%，最多 60% */
function aidPct() { return Math.min(60, 20 + 2 * (SAVE.aidN || 0)); }
/* 這一下是誰打的：記下名字與類型，倒下時顯示在結算畫面 */
const HURT_HAZ = { spike: '地刺', geyser: '噴口', bar: '旋焰石', lava: '熔岩', pit: '深淵', jar: '鬼火罐', roll: '滾石', tide: '漫上來的潮', cattle: '牛群' };
const HURT_TIP = {
  charger: '看到長條預警時，往旁邊衝刺，別往後退。', melee: '扇形預警亮起後才會揮下去，繞到牠背後最安全。', swarm: '獵犬會先壓低身子，等牠撲過來再側閃。', ranged: '弓手的瞄準線會跟著你，最後一刻再橫向移動。',
  lobber: '地上的圓圈是落點，走出來就好，不必浪費衝刺。', caster: '彈幕之間有空隙，貼近施法者反而比較好躲。', blink: '暗人消失之後會出現在你背後，看牠不見就先衝刺。', beam: '立石的光束打一條直線，躲到柱子後面也有用。',
  wisp: '鬼火膨脹時打掉牠，就不會爆。', pounce: '貓妖會撲向你正要去的地方，臨時換方向就能躲開。', summoner: '先解決會召喚的，後排不倒，前排不會少。', warder: '薩滿會替同伴上護甲，優先處理牠。',
  pit: '衝刺才能越過深淵，距離不夠時先走近邊緣再衝；連續兩次衝刺可以接在一起。', jar: '發綠光的罐子被打中後會先閃爍再爆炸，離遠一點，或引敵人過去。',
  haz: '機關照固定節奏動作，看它停下來再走；也可以把敵人引進去。', lava: '衝刺可以越過熔岩，但別停在上面。', boss: '首領半血之後會換招，留一次衝刺應付新招式。', mini: '小首領出大招前會停下來，那就是拉開距離的時候。'
};
function hurtName(src) {
  const o = src && (src.owner || src.by || (src.def ? src : null)), nm = e => ({ name: e.mini ? e.mini.name : e.def.name, tip: e.boss ? 'boss' : e.mini ? 'mini' : e.def.ai });
  if (o && o.def) return nm(o); if (G.hurtSrc) return { name: HURT_HAZ[G.hurtSrc], tip: ['lava', 'pit', 'jar'].includes(G.hurtSrc) ? G.hurtSrc : 'haz' };
  if (G.boss && !G.boss.dead) return nm(G.boss); if (G.mini && !G.mini.dead) return nm(G.mini); return { name: '彼世的詛咒' };
}
function playerDie() {
  if (SAVE.aid && !G.run.memo) SAVE.aidN = (SAVE.aidN || 0) + 1; G.run.fell = true;
  const P = G.P; P.dead = true; P.hp = 0; P.chg = P.gd = null; P.spcPend = false; G.slowT = 1.4; Sfx.play('death'); shake(16);
  burst(P.x, P.y, 40, '#ff4a4a', { s1: 320, l1: 1.1 }); ringFx(P.x, P.y, 200, '#ff4a4a', 0.6);
  if (G.run.memo) { after(1.3, () => MEMO.lost()); return; }
  after(0.9, () => fadeTo(() => endRun(false)));
}

/* ===== 對敵傷害 ===== */
function hitEnemy(e, base, slot, o = {}) {
  if (e.passive && !e.dummy) return npcHit(e, slot, o);
  if (e.dead || e.state === 'spawn' || e.inv > 0) return false;
  const P = G.P; let mult = 1 + (o.bonus || 0), flat = 0, crit = bv('lu_mark') / 100 + ksv('balor') / 100 + (o.crit || 0), kb = o.kb || 0, chill = o.chill || 0;
  if (e.boss || e.mini) mult += ksv('beowulf') / 100; if (G.run.apple === 'ember') mult += 0.1;
  const tws = ksv('ddraig'); if (tws && P.hp > P.maxHp * 0.5) mult += tws / 100;   // 紅白雙鱗：紅的那一面
  if (slot === 'attack' || slot === 'special') mult += (ksv('smith') + (G.run.teach || 0)) / 100 + FORGE.mult() + FORGE.heat(slot); if (SAVE.mirror.first && slot && !window.BT && e.hp >= e.maxHp && !(e.armor < e.maxArmor)) mult += 0.12 * SAVE.mirror.first;   // 斯卡哈教的那一招
  if (o.final) mult += ksv('scathach') / 100; if (G.room && G.room.type !== 'rest' && !G.room.cleared && G.t - G.room.t0 < 6.6) mult += ksv('myrddin') / 100; if (e.boss && G.run.omen && (e.bid || e.kind) === G.run.omen) mult += 0.15;   // 影之國的繩結、瘋子的蘋果、米爾丁說過的結局
  const fl = ksv('ranger'); if (fl && slot === 'attack' && !e.passive && Math.random() < fl / 100) { const a = rand(TAU); rangerArrow(e.x + Math.cos(a) * 520, e.y + Math.sin(a) * 520, e, Math.round(16 + 6 * G.run.biome), 0.05); }   // 遊俠的箭羽：暗處補射一箭
  const sb = slot ? P.slots[slot] : null, sv = sb ? boonVal(sb) : 0, god = sb ? sb.def.god : null;
  if (god === 'manannan') { mult += sv / 100; kb += 520; }
  else if (god === 'brigid') mult += sv / 100;
  else if (god === 'lugh') { crit += sv / 100; if (slot === 'special') mult += 0.2; }
  else if (god === 'cailleach') { flat += sv; chill += slot === 'special' ? 2 : 1; }
  { const q = DV.pre(e, slot, god, sv, o); mult += q[0]; crit += q[1]; kb += q[2]; }
  mult += Math.min(10, P.blood) * bv('mo_blood') / 100;
  if (e.chill > 0) mult += bv('ca_winter') / 100;
  const back = SAVE.mirror.back || 0;
  if (back && slot && !e.boss && Math.abs(angDiff(e.facing, angTo(e, P))) > 2.2) mult += 0.12 * back;
  let dmg = (base + flat) * mult * PET.bonus(e), isCrit = false;
  if (crit > 0 && Math.random() < crit) { dmg *= 2.5 + bv('lu_crit') / 100; isCrit = true; }
  damageEnemy(e, dmg, { crit: isCrit, ang: o.ang !== undefined ? o.ang : angTo(P, e), kb, color: o.color || (god ? GODS[god].color : null), stagger: true, slam: kb > 300, final: o.final, hit: !o.soft, mv: o.mv, ctr: o.ctr, cutA: o.cut === 'tan' ? (o.ang || 0) + Math.PI / 2 - 0.5 * (P.swingDir || 1) : o.mv === 'smash' || o.cut === 'up' ? -Math.PI / 2 + 0.12 : (o.ang || 0) + 0.1 });
  DUEL.tick(slot); DV.post(e, slot, god, sv, isCrit, o); if (e.dead) return true;
  const bz = ksv('beithir'); if (bz && slot === 'attack' && !e.passive && Math.random() < bz / 100) after(0.05, () => { if (!e.dead) lightning(e, 18); });   // 雷蛇的毒牙
  const nm = ksv('dullahan');
  if (nm && !e.boss && !e.mini && e.hp / e.maxHp < nm / 100) { floatText(e.x, e.y - 26, '喚名', '#b8ff7a', true); burst(e.x, e.y, 14, '#b8ff7a'); damageEnemy(e, e.hp + (e.armor || 0) + 1, { color: '#b8ff7a' }); if (e.dead) return true; }   // 報死者的韁繩：殘血直接倒下
  if (god === 'taranis') lightning(e, sv); else if (god === 'morrigan') applyDoom(e, sv);
  if (chill) addChill(e, chill);
  return true;
}
/* 架盾與架劍：正面砍在盾上幾乎沒用（繞到背後就行）；架劍時被砍到會觸發反擊；露出脖子時傷害加倍 */
function foeGuard(e, dmg) {
  const P = G.P; if (e.exT > G.t) return dmg * 1.6; if (e.parryT > G.t) { if (!e.parried) { e.parried = true; Sfx.at('clang', e, 1.2); hitstop(0.07); shake(6); flashScreen('#ffffff', 0.18, 0.18); floatText(e.x, e.y - 40, '架開！', '#bcd6ff', true); sparks(e.x + Math.cos(e.facing) * 30, e.y + Math.sin(e.facing) * 30, angTo(e, P), 10, '#ffffff', 520); } return dmg * 0.15; }
  if (Math.abs(angDiff(e.facing, angTo(e, P))) > 1.35) return dmg;
  if (!(e.gdT > G.t)) { e.gdT = G.t + 0.22; Sfx.at('shellhit', e, 0.9); floatText(e.x, e.y - 34, '格擋', '#d8c8a8'); sparks(e.x + Math.cos(e.facing) * (e.r + 8), e.y + Math.sin(e.facing) * (e.r + 8), angTo(e, P), 6, '#ffe8b0', 420); } return dmg * 0.18;
}
function damageEnemy(e, dmg, o = {}) {
  if (e.dead || e.state === 'spawn' || e.inv > 0) return;
  if (e.guardT > G.t || e.parryT > G.t || e.exT > G.t) dmg = foeGuard(e, dmg); else if (o.hit && CL.open(e)) dmg = CL.openHit(e, dmg);
  dmg = Math.max(1, Math.round(DV.damage(e, dmg, o)));
  if (e.armor > 0) {
    e.armor -= dmg;
    if (e.armor <= 0) { e.hp += e.armor; e.armor = 0; floatText(e.x, e.y, '破甲', '#ffd76a', true); burst(e.x, e.y, 16, '#ffd76a'); stagger(e, 0.9, true); Sfx.play('explode'); if (PX.on) JX.armorBreak(e); }
  } else e.hp -= dmg; if (e.dummy) HALL.struck(e, dmg, o);
  if (o.hit && (e.boss || e.mini)) CL.poise(e, dmg, o);
  const el = HFX.elOfCol(o.color); e.kEl = el; e.kMv = o.mv || ''; e.kCut = o.cutA; JX.mark(e, el); e.hpG = Math.max(e.hpG || 0, e.hp + (e.armor > 0 ? 0 : dmg));   // 最後一擊是什麼，決定怎麼倒下
  if (G.t - (e.flT || -9) > (e.boss ? 0.2 : 0.13)) { e.flT = G.t; e.flash = e.boss ? 0.045 : o.crit || o.final ? 0.1 : 0.065; }   // 連打時不要整隻一直白著，才看得到牠在做什麼
  e.hpShow = 3; if (o.dot) e.flash = Math.min(e.flash, 0); if (o.color) e.hitCol = o.color; if (o.ang !== undefined) e.hitAng = o.ang;
  if (o.hit && PX.on) { JX.mat(e, o.ang, o.crit || o.final, el); JX.react(e, o.mv, o.ang); if (o.ctr) JX.counterHit(e, el); }
  if (o.hit) { impact(e, o.ang, o.crit || o.final, o.crit ? '#ffe066' : (o.color || '#fff4d6'), HFX.elOfCol(o.color), o.mv); if (o.crit) { hitstop(0.09); shake(7); kick(o.ang, 8); } }
  if (SAVE.nums !== false) JX.num(e, dmg, o);
  if (!o.dot) Sfx.play(o.crit ? 'crit' : o.final ? 'hitHeavy' : 'hit'); if (!o.dot || Math.random() < 0.3) burst(e.x, e.y, o.crit ? 7 : 3, o.color || '#ffd9a0', { s1: 180 });
  const heavy = e.boss || e.def.heavy || e.elite || e.armor > 0;
  if (o.kb && !e.boss && !(e.armor > 0)) { const k = o.kb * (heavy ? 0.35 : 1); e.kx += Math.cos(o.ang) * k; e.ky += Math.sin(o.ang) * k; if (o.slam) e.slamT = 0.6; }
  if (o.stagger && !heavy) stagger(e, 0.22);
  if (e.hp <= 0) { if (e.onZero && e.onZero(e)) { e.dn = e.po = 0; e.brk = false; return; } killEnemy(e); }
}
function killEnemy(e) {
  if (e.dead) return; e.dead = true; cancelTeles(e);
  const run = G.run; run.kills++; SAVE.stats.kills++; G.P.blood++;
  const col = e.boss ? '#ffd76a' : '#9fffd8';
  burst(e.x, e.y, e.boss ? 70 : 16, col, { s1: e.boss ? 480 : 240, l1: e.boss ? 1.4 : 0.7, g: e.boss ? 200 : 300 });
  burst(e.x, e.y, 6, '#1a1a22', { glow: false, z1: 8 }); ringFx(e.x, e.y, e.r * 3, col, 0.3);
  Sfx.play('kill'); foeDie(e); DV.kill(e); DUEL.scare(e);
  if (e.tw && !e.tw.dead) { DR.twinDown(e); return; }         // 紅白雙龍：還有一條站著，戰鬥繼續
  if (e.mini && e.mini.loot) { after(1.2, () => npcLoot(e)); fateAdd('provoke'); } else if (e.mini && !e.fled) { if (e.mini.id === 'mimic') fateSet('mimic'); else fateMini(e.mini.id); }
  if (e.mini) { say(e, e.mini.say[2]); flashScreen(e.mini.color, 0.3, 0.45); G.slowT = Math.max(G.slowT, 0.8); shake(14); buzz([30, 40, 90]); notice(e.mini.name + ' 倒下了', '#ffd76a'); burst(e.x, e.y, 36, e.mini.color, { s1: 420, l1: 1 }); if (G.mini === e) G.mini = null; }
  if (e.def.deathLava && !e.fled && !e.fell) G.zones.push({ from: 'e', kind: 'lava', x: e.x, y: e.y, r: e.def.deathLava, dur: 4.5, t: 0, tick: 0.5, acc: 0 });   // 餘燼屍倒下的地方留一灘熔岩
  if (!e.boss && !e.fled) { hitstop(e.elite ? 0.11 : 0.07); shake(e.elite ? 9 : 6); buzz(e.elite ? 26 : 16); if (e.hitT > 0) sparks(e.x, e.y, e.hitAng, 12, col, 720); }   // 擊殺的那一下再頓一次
  if (PX.on && !e.boss && !e.fled && !e.fell && G.room && !G.room.cleared && G.room.waveIdx >= G.room.waves.length && !G.enemies.some(o => !o.dead && !o.passive)) { G.room.lk = true; G.slowT = Math.max(G.slowT, 0.45); JX.lastKill(e); }
  const gf = e.fled ? 0 : (e.def.gold || 2) * (e.boss ? 0.6 : e.elite ? 0.8 : 0.2) * goldMul() + (run.gf || 0), gold = Math.floor(gf); if (!e.fled) run.gf = gf - gold; if (run.memo) run.gf = 0; else { run.gold += gold; if (gold) coinFly(e.x, e.y, Math.min(8, gold)); }   // 小怪只掉一點點，零頭累積到滿一枚才掉
  if (e.mini && !e.mini.loot && !window.BT) gainRune(wantedRune(), 1, 1.6);
  if (e.golden) goldenLoot(e);
  if (e.elite || e.boss) { const d = e.boss ? 0 : 3; if (d) { run.dark += d; notice('+' + d + ' 歐甘石', '#c08bff'); } }
  if (e.boss) {
    if (!window.BT && !run.memo) { const id = e.bid || e.kind, first = !Story.st().kills[id]; gainRune(ownerRune(id), first ? 3 : 1, 2.2); }   // 首領掉自己的符號：第一次打倒給 3 塊，之後 1 塊
    Music.set('calm');                                       // 首領倒下：配樂淡出
    Story.bossKill(e.bid || e.kind); fateCheck(); G.slowT = 1.6; shake(22); flashScreen('#ffffff', 0.4, 0.45); if (PX.on) { SK.focus(1.5, 0.6); DUEL.gust(e.x, e.y, 900, 90); } Sfx.play('explode'); hitstop(0.2); buzz([40, 60, 140]);
    for (const o of G.enemies) if (o !== e && !o.dead) { o.dead = true; burst(o.x, o.y, 10, '#9fffd8'); }
    G.projs = G.projs.filter(p => p.from !== 'e'); G.teles = G.teles.filter(t => t.from === 'p'); G.zones = G.zones.filter(z => z.from === 'p');
  }
}
function lightning(e, dmg) {
  const chain = bv('ta_chain'), seen = new Set(); let cur = e, prev = null, d = dmg;
  for (let i = 0; i <= chain && cur; i++) {
    seen.add(cur); G.bolts.push({ x: cur.x, y: cur.y, t: 0, fx: prev ? prev.x : null, fy: prev ? prev.y : null });
    damageEnemy(cur, d, { color: GODS.taranis.color }); if (bv('du_storm')) DV.storm(cur, d); prev = cur; d *= 0.75; cur = nearestEnemy(prev, 300, seen);
  }
  Sfx.play('thunder');
}
function applyDoom(e, dmg) { dmg *= 1 + bv('mo_doom') / 100; if (!e.doom) e.doom = { t: 1, dmg }; else e.doom.dmg = Math.max(e.doom.dmg, dmg); }
function addChill(e, n) {
  e.chill = Math.min(10, e.chill + n); e.chillT = 7;
  const v = bv('ca_shatter');
  if (e.chill >= 10 && v) {
    e.chill = 0; ringFx(e.x, e.y, 150, GODS.cailleach.color, 0.4, true); burst(e.x, e.y, 20, '#dff6ff'); Sfx.play('frost');
    for (const o of G.enemies.slice()) if (!o.dead && dist(o, e) < 150 + o.r) { if (o !== e) { o.chill = Math.min(9, o.chill + 3); o.chillT = 7; } damageEnemy(o, v, { color: GODS.cailleach.color }); }
    if (!e.dead) stagger(e, 1.2, true);
  }
}

/* ===== 預警區／持續區／彈幕 ===== */
/* 首領的身體該擺哪一種招式：由預警的形狀推出來（也可以用 act 指定）。圓在自己腳下＝重劈、扇形＝橫掃（連續兩次就換反手）、衝撞路線＝衝撞、其他直線＝突刺 */
function teleAct(o, t) {
  const self = Math.hypot(t.x - o.x, t.y - o.y) < 34;
  if (t.act) o.act = t.act; else if (o.anim === 'roar' || t.act === 0) return; else if (t.type === 'cone') o.act = o.kind === 'dragon' ? 'cast' : o.act === 'sweep' ? 'back' : 'sweep';
  else if (t.type === 'line') { if (t.visual) o.act = 'dash'; else if (self) o.act = 'thrust'; else o.act = o.act || 'cast'; } else if (self) o.act = 'slam'; else o.act = o.act || 'cast';
  if (t.type === 'cone') o.swing = o.act === 'back' ? -1 : 1;
}
function addTele(t) { t.t = 0; t.from = t.from || 'e'; if (t.from === 'e' && t.owner && (t.owner.boss || t.owner.mini)) teleAct(t.owner, t); G.teles.push(t); if (t.from === 'e' && !t.quiet) Sfx.play('tele'); return t; }
function cancelTeles(e) { for (const t of G.teles) if (t.owner === e) t.cancel = true; }
function playerInTele(t) {
  const P = G.P, d = Math.hypot(P.x - t.x, P.y - t.y), pr = P.r * 0.6;
  if (t.type === 'circle') return d < t.r + pr;
  if (t.type === 'ring') return d < t.r + pr && d > t.r0 - pr;
  if (t.type === 'cone') return d < t.r + pr && (d < 26 || Math.abs(angDiff(t.ang, Math.atan2(P.y - t.y, P.x - t.x))) < t.half);
  if (t.type === 'line') return inLine(t.x, t.y, t.ang, t.len, t.w, { x: P.x, y: P.y, r: pr });
  return false;
}
function updateTeles(dt) {
  for (const t of G.teles) {
    t.t += dt;
    if (t.track && t.owner && t.t < t.delay * t.track) t.ang = angTo(t.owner, G.P);
    if (t.t >= t.delay && !t.done) {
      t.done = true; if (t.cancel || (t.owner && t.owner.dead)) continue;
      if (t.from === 'e' && t.dmg && !t.visual) {
        if (playerInTele(t) && !DUEL.clash(t)) hurtPlayer(t.dmg, t.type === 'line' ? t.owner : t); DUEL.mowTele(t);
        if (t.type === 'circle' || t.type === 'ring') { ringFx(t.x, t.y, t.r, t.color || '#ff5a4a', 0.3, true); if (t.boom) { Sfx.at(teleSnd(t), t, t.quiet && (G.booms || []).length > 5 ? 0.5 : 1);   /* 一口氣炸很多個時，後面的小聲一點 */ burst(t.x, t.y, 14, t.color || '#ff8a4a', { s1: 300 }); shake(5); boomFx(t.x, t.y, t.type === 'ring' ? t.r * 0.8 : t.r, t.color || '#ff8a4a'); } else Sfx.at(teleSnd(t), t, 0.6); }
        if (t.type === 'line' && !t.beam && t.owner && (t.owner.boss || t.owner.mini)) Sfx.at(teleSnd(t), t.owner, 0.6);
        BFX.impact(t);                                      // 地裂、岩刺、碎石與鏡頭的反應（bossfx.js）
        if (t.type === 'cone' && !(t.owner && (t.owner.boss || t.owner.mini))) G.slashes.push({ x: t.x, y: t.y, ang: t.ang, range: t.r, arc: t.half * 2, t: 0, dur: 0.24, color: t.color || '#ff5a4a', dir: 1, by: t.owner });   // 扇形打下去時的一道弧光
        if (t.beam && !t.prop) { G.slashes.push({ x: t.x, y: t.y, ang: t.ang, range: t.len, line: true, width: t.w, t: 0, dur: 0.3, color: t.color || '#c9a0ff', beam: true }); Sfx.at('beam', t.owner || t); }
      }
      if (t.onDone) t.onDone(t);
    }
  }
  G.teles = G.teles.filter(t => !t.done && !t.cancel);
}
function updateZones(dt) {
  for (const z of G.zones) {
    z.t += dt; z.acc += dt;
    if (z.from === 'p' && z.acc >= z.tick) { z.acc = 0; for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) { if (z.hit) z.hit(e, z); else hitEnemy(e, z.dmg, null, { color: GODS.morrigan.color, ang: rand(TAU) }); } }
  }
  G.zones = G.zones.filter(z => z.t < z.dur);
}
function shoot(e, a, speed, dmg, o = {}) {
  const R = e.r + (o.gap || 0);                               // gap：離身體多遠的地方生出來
  G.projs.push(Object.assign({ from: 'e', x: e.x + Math.cos(a) * R, y: e.y + Math.sin(a) * R, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 9, dmg, life: 6, kind: 'orb', color: '#ff5a4a', z: 24, t: 0, by: e }, o));
  const p = G.projs[G.projs.length - 1]; if (p.hold) p.hold0 = p.hold; else CL.muzzle(e, a, p.color, R);
}
function updateProjs(dt) {
  const room = G.room, P = G.P;
  for (const p of G.projs) {
    if (p.hold > 0) { p.hold -= dt; if (p.hold <= 0) p.t = 0; continue; }   // 還在凝聚的光球：不動、碰到也不會受傷，看清楚再閃
    p.t += dt; p.life -= dt;
    if (p.homing) { const e = nearestEnemy(p, 520, p.hit); if (e) { const sp = Math.hypot(p.vx, p.vy), a = Math.atan2(p.vy, p.vx), na = a + clamp(angDiff(a, angTo(p, e)), -p.homing * dt, p.homing * dt); p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp; } }
    if (p.from === 'e' && (p.seek || p.curve)) { const sp = Math.hypot(p.vx, p.vy), a = Math.atan2(p.vy, p.vx), na = p.seek && p.t < (p.seekT || 9) ? a + clamp(angDiff(a, angTo(p, P)), -p.seek * dt, p.seek * dt) : a + (p.curve || 0) * dt; p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp; if (p.curve && p.curl) p.curve *= Math.exp(-p.curl * dt); }   // 會追人的鬼火、走弧線的箭與音符
    if (p.upd) p.upd(p, dt); p.x += p.vx * dt; p.y += p.vy * dt;
    let wall = p.x < 0 || p.y < 0 || p.x > room.W || p.y > room.H; if (p.thru) wall = false;
    if (!wall && p.kind !== 'rift' && !p.thru) for (const s of room.pillars) if (Math.hypot(p.x - s.x, p.y - s.y) < s.r + p.r * 0.5) { wall = true; break; }
    if (wall) { p.life = Math.min(p.life, 0); p.wall = true; }
    if (p.from === 'p') {
      if (p.kind === 'rift') {
        p.acc += dt; if (p.acc >= p.tick) { p.acc = 0; for (const e of G.enemies) if (!e.dead && hitCircles(e).some(c => dist(c, p) < p.r + c.r)) hitEnemy(e, p.dmg, null, { color: p.color, ang: rand(TAU), soft: true }); }
        continue;
      }
      if (p.deflect) deflect(q => dist(q, p) < 46);
      for (const a of G.acts) if (a.shot && a.cut && !(a.delay > 0) && a.t > (a.arm || 0) && !p.hit.has(a) && Math.hypot(a.x - p.x, a.y - p.y) < (a.cr || 20) + p.r) { p.hit.add(a); a.cut(a); if (p.pierce-- <= 0) { p.life = 0; break; } } if (p.life <= 0) continue;   // 投石與施法也打得到銀釜、背刺、發亮的那一節
      for (const e of G.enemies) {
        if (e.dead || e.state === 'spawn' || e.inv > 0 || p.hit.has(e)) continue;
        if (!hitCircles(e).some(c => dist(c, p) < p.r + c.r)) continue;
        p.hit.add(e);
        if (p.nova || p.pop) { p.life = 0; break; }
        if (p.slot || p.kind !== 'orb') { if (hitEnemy(e, p.dmg, p.slot, { ang: Math.atan2(p.vy, p.vx), mv: p.mv || (p.slot ? 'shot' : ''), ctr: p.ctr, crit: p.crit, kb: 90, bonus: p.bonus, color: p.color, soft: p.soft })) { if (p.onHit) p.onHit(e, p); if (!p.soft) hitstop(0.03); kick(Math.atan2(p.vy, p.vx), 3); buzz(8); } }
        else damageEnemy(e, p.dmg, { color: p.color, ang: Math.atan2(p.vy, p.vx), kb: 80 });
        if (p.pierce-- <= 0) { p.life = 0; break; }
      }
      if (p.life <= 0 && p.nova) frostNova(p.x, p.y, p.dmg); if (p.life <= 0 && p.pop) p.pop(p);
    } else if (!P.dead && dist(p, P) < p.r + P.r * 0.7) {
      if (hurtPlayer(p.dmg, p)) { p.life = 0; p.struck = true; }
    } else if (!p.nm) { const d = dist(p, P); if (p.nd !== undefined && d > p.nd) { if (p.nd < 52) CL.graze(p); p.nm = p.nd < 200; } p.nd = d; }
    if (p.life <= 0 && p.from === 'e' && PX.on) CL.projEnd(p, p.struck); else if (p.life <= 0 && (p.wall || p.from === 'e' || p.kind !== 'arrow')) burst(p.x, p.y, 4, p.color, { s1: 120, z: p.z, l1: 0.35 });
  }
  G.projs = G.projs.filter(p => p.life > 0);
  if (G.projs.length > 260) G.projs.splice(0, G.projs.length - 260);
}

/* ===== 碰撞 ===== */
function collideRoom(o, fly) {
  const room = G.room; let hit = false; const r = o.r; if (room.gates && gateBlock(o)) hit = true;   // 長征的關：會飛的也過不去
  if (o.x < r) { o.x = r; hit = true; } else if (o.x > room.W - r) { o.x = room.W - r; hit = true; }
  if (o.y < r) { o.y = r; hit = true; } else if (o.y > room.H - r) { o.y = room.H - r; hit = true; }
  if (!fly) for (const s of room.solids) {
    const dx = o.x - s.x, dy = o.y - s.y, d = Math.hypot(dx, dy), m = s.r + r;
    if (d < m) { if (d < 0.01) { o.x += m; } else { o.x = s.x + dx / d * m; o.y = s.y + dy / d * m; } hit = true; }
  }
  if (!fly && room.pits.length && pitResolve(o)) hit = true;
  return hit;
}
function randSpot(minP = 250, mar = 80) {
  const room = G.room, P = G.P;
  for (let i = 0; i < 50; i++) {
    const x = rand(mar, room.W - mar), y = room.sec ? rand(room.sec[0], room.sec[1] - 40) : rand(mar, room.H - mar); if (room.isle && Math.abs(x - room.isle[0]) < room.isle[2] && Math.abs(y - room.isle[1]) < room.isle[3]) continue;   // 長征只在這一段出怪；湖心島不出怪
    if (P && Math.hypot(x - P.x, y - P.y) < minP) continue;
    if (room.solids.some(s => Math.hypot(x - s.x, y - s.y) < s.r + 44) || room.pits.some(p => rectDist(p, x, y) < 38) || room.mv.length && mvBlocks(room, x, y, 20) && i < 40) continue;
    return { x, y };
  }
  return { x: room.W / 2, y: room.sec ? (room.sec[0] + room.sec[1]) / 2 : room.H / 2 };
}

/* ===== 流程：開局／房間／獎勵 ===== */
function startRun() {
  if (SAVE.style !== '3d' && !PX.ready && !PX.failed) { UI.show('load', '<h2>彼世歸途</h2><p class="tip">正在載入像素素材……</p>'); PX.wait(() => { UI.hide(); startRun(); }); return; }
  PX.clear();
  if (!PX.on && GFX.state === 'loading') { UI.show('load', '<h2>彼世歸途</h2><p class="tip">正在載入 3D 模型……</p>'); GFX.wait(() => { UI.hide(); startRun(); }); return; }   // 模型還沒到齊就先等
  Sfx.init(); if (SAVE.cp) cpDrop(); fixRunes(); fixGeasa(); const geis = SAVE.stats.wins ? Object.assign({}, SAVE.geis) : {}, heat = geisTotal(geis);
  const kw = SAVE.keepsake, kr = (kw && SAVE.gifts[kw]) || 0, kd = kr ? KS_BY[kw] : null;
  G.run = { weapon: SAVE.weapon, biome: 0, roomNo: 0, depth: 0, gold: 30 * (SAVE.mirror.gold || 0), dark: 0, keys: 0, runes: {}, kills: 0, hammers: 0, heat, geis, time: 0, hpScale: 1, dmgScale: 1,
    ks: kd ? { who: kw, rank: kr, v: kd.v[kr - 1], first: true } : null };
  G.P = newPlayer(SAVE.weapon); SAVE.stats.runs++; saveGame();
  const fr = gv('frail'); if (fr) { G.P.maxHp = Math.round(G.P.maxHp * (1 - 0.1 * fr)); G.P.hp = G.P.maxHp; }   // 薄命之誓
  const lad = ksv('dagda'); if (lad) { G.P.maxHp += lad; G.P.hp += lad; }
  G.run.gods = rollGods(kd && kd.g === 'god' ? kw : null);   // 這一輪眷顧你的六位神
  APPLE.start(G.run, G.P);                                   // 口袋裡的銀蘋果
  G.state = 'play'; G.paused = false; UI.hide(); Input.clear();
  G.fade.a = 1; G.fade.dir = -1;
  enterRoom({ type: 'combat', reward: { type: 'boon', god: kd && kd.g === 'god' ? kw : runGod() } });
  if (kd) after(1.2, () => notice('佩戴信物：' + kd.name, '#8fe0c8'));
}
function resetLists() { BFX.reset(); G.enemies = []; G.projs = []; G.teles = []; G.zones = []; G.parts = []; G.texts = []; G.slashes = []; G.hits = []; G.cuts = []; G.arrows = []; G.cracks = []; G.prints = []; G.coins = []; G.hounds = []; G.meteors = []; G.ranger = null; G.says = []; G.booms = []; G.bolts = []; G.lobs = []; G.rings = []; G.timers = []; G.interact = null; G.boss = G.mini = null; }
function enterRoom(d) {
  cpSave(d); const run = G.run, P = G.P;
  if (d.nextBiome) { run.biome++; run.roomNo = 0; if (run.apple === 'dew') after(1.4, () => { healPlayer(P.maxHp * 0.35); notice('露水蘋果', '#9ae0ff'); }); }
  if (!d.side) { run.roomNo++; run.depth++; routeAdd(d); }   // 仙丘裂隙是岔出去的，不佔房間數
  run.hpScale = [1, 1.5, 2.1, 2.5][run.biome] * (1 + 0.04 * (run.roomNo - 1)) * (1 + 0.15 * gv('hide'));
  run.dmgScale = [1, 1.2, 1.45, 1.58][run.biome] * (1 + 0.15 * gv('fang'));
  if (run.curse > 0 && (d.type === 'combat' || d.type === 'boss')) { run.hpScale *= 1.35; run.dmgScale *= 1.25; run.curse--; after(1.2, () => notice('血誓：敵人更強（還剩 ' + run.curse + ' 間）', '#ff6a6a')); }   // 血誓祭壇的代價
  resetLists();
  const room = G.room = buildRoom(d.type, d.reward, d.elite); room.mid = d.type === 'boss' && midBoss(); P.venom = P.eaten = null;
  PX.clear(); P.fallT = P.hangT = 0; P.safe = null; room.t0 = G.t; P.exit = null; P._cape = null; P.icx = P.icy = 0; P.x = room.W - 120; P.y = room.H - 120; P.aim = P.moveAng = -2.356; P.px = P.py = 0; P.dashT = 0; P.blood = 0; P.trail = []; P.inv = 0.6;
  G.cam.x = isoX(P.x, P.y); G.cam.y = isoY(P.x, P.y) - 60;
  const b = BIOMES[run.biome];
  Music.set(d.type === 'boss' ? 'boss:' + bossDef().id : b.music);   // 每位首領各有專屬曲
  const wick = ksv('pilgrim'); if (wick && d.type === 'boss') after(0.6, () => { healPlayer(P.maxHp * wick / 100); notice('旅人的燈芯', '#ffe8a0'); });
  if (run.roomNo === 1) { banner(b.name, b.sub, b.pal.trim); G.banner.em = ['triskele', 'crom', 'balor', 'ddraig'][run.biome]; }
  else if (d.type === 'rest') notice('普卡的營火');
  else if (d.elite) notice('菁英房間', '#ff8a5a');
  else if (room.arena) notice(room.arena.name, '#e8d8b0');
  else if (SPECIAL_SAY[d.type]) banner(...SPECIAL_SAY[d.type]);
  else if (d.type === 'trial') notice('英雄試煉　碰觸中央的立石開始', '#7fe0ff');
  if (run.gold >= 300) fateSet('rich');
  hazTips(room); if (d.nextBiome) interlude(run.biome); if (d.type === 'spring') openDoors();
  if (d.type === 'rest') { openDoors(); placeNpc('puca', room.W * 0.64, room.H * 0.3, true); }
  if (PX.on && !window.BT) { const wm = (room.waves || []).flat().find(w => w.mini); if (d.type === 'rest') { const bd = bossDef(); PX.warm({ kind: bd.id, boss: true }); } else if (run.biome === 3 && run.roomNo === 2) PX.warm({ kind: bossDef().id, boss: true }); else if (wm) PX.warm({ kind: wm.kind, mini: wm.mini }); }   // 先把等一下要出場的首領畫好，出招才不會頓
  if (PX.on) { PX.heroPoses(); HFX.warm(); for (const w of (room.waves || []).flat()) if (w && !w.mini) PX.warmFoe(w.kind); }   // 主角與這一間會出場的小怪也先畫好
  rangerRoll(d, room); eventRoll(d, room); PET.enter();
  if (run.axe && d.type === 'combat') after(1.0, axeReturn); if (d.type === 'rest' && ksv('glaistig')) after(0.6, () => { healPlayer(P.maxHp * ksv('glaistig') / 100); notice('缺了口的牛奶碗', '#9be86b'); });
  if (d.type === 'npc') { const id = d.reward && d.reward.who || layerNpc(run.biome); (run.npcs = run.npcs || []).push(id); placeNpc(id, room.W / 2, room.H * 0.36); notice('邂逅　' + NPCS[id].name, NPCS[id].color); openDoors(); }
  if (!run.memo) SAVE.stats.best = Math.max(SAVE.stats.best, run.depth);
}
function buildRoom(type, reward, elite) {
  const run = G.run;
  const qk = questPick(type, elite), plan = qk === 'march' ? pick(MARCHES) : type === 'combat' && (!window.BT || run.tq) ? planPick(run, questPlanOk[qk]) : null;   // 戰鬥房用手工設計的平面圖（levels.js）
  const room = { type, reward, elite: !!elite, biome: run.biome, haz: [], pits: [], pots: [], mv: [], hzT: 0, pillars: [], solids: [], lava: [], doors: [], objs: [], torches: [], cleared: false, waves: [], waveIdx: 0, waveDelay: 1.0, pickup: null, cv: null };
  if (type === 'boss') room.W = room.H = 1260; else if (type === 'rest' || type === 'npc') room.W = room.H = 760; else { room.W = randi(10, 13) * 90; room.H = randi(10, 13) * 90; }
  roomSize(type, room, plan); if (isStage(type)) stageSize(type, room);
  const W = room.W, H = room.H, cx = W / 2, cy = H / 2, add = (x, y, r = 34) => room.pillars.push({ x, y, r });
  const scs = SCENES[run.biome]; let si = run.biome === 1 ? 2 : 0;                    // 這個房間的場景：戰鬥房在該區幾種場景間輪換（不連續重複），首領房看是誰
  if (type === 'boss') si = ARENAS[bossDef().id].si; else if (type === 'vault') si = [2, 4, 1, 1][run.biome]; else if (isStage(type)) si = STAGE_SI[type]; else if (type === 'combat' || type === 'trial' || type === 'gauntlet') { si = randi(0, scs.length - 1); if (si === run.lastScene) si = (si + 1) % scs.length; run.lastScene = si; }
  if (plan && plan.v && PX.on && Math.random() < 0.55) run.lastScene = si = scs.length - 1;   // 有深淵的平面圖多半配上該層的深淵場景
  room.scene = type === 'rift' ? SCENES[0][3] : scs[si]; room.pal = Object.assign({}, BIOMES[run.biome].pal, room.scene.pal);
  if (type === 'combat' || type === 'trial') {
    if (plan) planApply(room, plan);
    const lay = plan ? 'plan' : pick(room.scene.lay || ['none', 'four', 'two', 'diag', 'ring', 'four']);
    if (lay === 'four') { add(cx - W * 0.25, cy - H * 0.25); add(cx + W * 0.25, cy - H * 0.25); add(cx - W * 0.25, cy + H * 0.25); add(cx + W * 0.25, cy + H * 0.25); }
    else if (lay === 'two') { add(cx - W * 0.22, cy + H * 0.02); add(cx + W * 0.22, cy - H * 0.02); }
    else if (lay === 'diag') { add(cx - W * 0.2, cy - H * 0.2); add(cx + W * 0.2, cy + H * 0.2); add(cx + W * 0.26, cy - H * 0.26, 28); }
    else if (lay === 'ring') { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.4; add(cx + Math.cos(a) * W * 0.3, cy + Math.sin(a) * H * 0.3, 28); } }
    const lv = room.scene.lava;
    if (lv && lv[1] > 0 && !(plan && plan.m) && qk !== 'march') {
      for (let i = 0, n = randi(lv[0], lv[1]), g = 0; i < n && g < 60; g++) {
        const x = rand(150, W - 150), y = rand(150, H - 150), r = rand(58, 92);
        if (Math.hypot(x - cx, y - cy) < r + 120 || Math.hypot(x - (W - 120), y - (H - 120)) < r + 200) continue;
        if (x < r + 130 || y < r + 130) continue;
        if (room.pits.some(p => rectDist(p, x, y) < r + 24)) continue;
        if (room.haz.some(h => Math.hypot(x - h.x - (h.w || 0) / 2, y - h.y - (h.h || 0) / 2) < r + 90)) continue;
        if (room.pillars.some(p => Math.hypot(x - p.x, y - p.y) < r + p.r + 30) || room.lava.some(l => Math.hypot(x - l.x, y - l.y) < r + l.r + 40)) continue;
        room.lava.push({ x, y, r }); i++;
      }
    }
    if (type === 'combat' && !window.BT) potsPlace(room, randi(3, 5), run.depth >= 2 ? randi(0, 2) : 0);
    room.waves = makeWaves(elite); if (qk) questBuild(room, qk);
    if (type === 'trial') trialSetup(room);
  } else if (type === 'boss') {
    arenaBuild(room, bossDef().id);
    room.waves = [[{ kind: 'boss' }]]; room.waveDelay = 1.3;
  } else if (type === 'vault') { room.cleared = true; room.special = true; buildVault(room);
  } else if (isStage(type)) { buildStage(room);
  } else if (type === 'gauntlet' || type === 'rift' || type === 'spring') { buildSpecial(room);
  } else if (type === 'npc') {
    room.cleared = true;
  } else {
    room.cleared = true;
    room.objs.push({ kind: 'merchant', x: W * 0.64, y: H * 0.3, r: 30, label: '與普卡交易', fn: () => UI.shop() });
    room.objs.push({ kind: 'fountain', x: W * 0.3, y: H * 0.64, r: 38, label: '飲用智慧之井（回復 30% 生命）', fn: o => { o.used = true; healPlayer(G.P.maxHp * 0.3); Sfx.play('heal'); } });
    room.shop = makeShop();
  }
  room.solids = room.pillars.concat(room.objs);
  const slots = [{ wall: 'y', p: Math.round(W * 0.3) }, { wall: 'x', p: Math.round(H * 0.3) }, { wall: 'y', p: Math.round(W * 0.72) }];
  room.doors = slots.map(s => ({ wall: s.wall, p: s.p, ix: s.wall === 'y' ? s.p : 46, iy: s.wall === 'y' ? 46 : s.p, open: false, reward: null, glow: 0 }));
  room.torches = [{ wall: 'y', p: W * 0.51 }, { wall: 'y', p: W * 0.92 }, { wall: 'x', p: H * 0.55 }, { wall: 'x', p: H * 0.88 }, { wall: 'y', p: W * 0.08 }, { wall: 'x', p: H * 0.08 }];
  buildRoomCanvas(room); GFX.enterRoom(room);
  return room;
}
function makeWaves(elite) {
  const run = G.run, b = run.biome, n = run.roomNo, pool = BIOME_POOL[b], waves = [];
  const nW = n <= 1 ? 2 : (n >= 4 ? 3 : randi(2, 3));
  for (let w = 0; w < nW; w++) {
    let budget = [3.3, 4.7, 6, 6.4][b] + n * 0.6 + w * 0.5 + gv('horde') * 1.3; if (elite && w === nW - 1) budget *= [0.7, 0.55, 0.45, 0.42][b]; const list = [];   // 小首領那一波少帶一些隨從，讓戰鬥專注在他身上
    for (let g = 0; budget > 0.5 && list.length < 9 && g < 60; g++) {
      const k = pick(pool), c = ENEMIES[k].cost; if (c > budget + 0.4) continue;
      if (b === 0 && n < 3 && k === 'fomor') continue;
      if ((k === 'ogham' || k === 'egg') && list.filter(x => x.kind === k).length >= 2) continue;
      list.push({ kind: k }); budget -= c;
    }
    waves.push(list);
  }
  if (elite) {                                               // 菁英房：最後一波由一名小首領帶隊，同一輪不重複
    const used = run.minis || (run.minis = []), avail = MINIS[b].filter(m => !used.includes(m.id)), M = pick(avail.length ? avail : MINIS[b]); used.push(M.id);
    waves[waves.length - 1].unshift({ kind: M.kind, elite: true, mini: M });
  }
  return waves;
}
function spawnWave(list) {
  for (const it of list) {
    if (it.kind === 'boss') { Story.bossIntro(() => spawnBoss()); continue; }
    const s = randSpot(); spawnEnemy(it.kind, s.x, s.y, { elite: it.elite, mini: it.mini });
  }
  Sfx.play('spawn');
}
function clearRoom() {
  const room = G.room, P = G.P, run = G.run; room.cleared = true; Sfx.play('clear'); if (run.kills && !room.lk) G.slowT = Math.max(G.slowT, 0.4);   // 清場的最後一擊：短暫慢動作
  G.projs = G.projs.filter(p => p.from !== 'e');
  if (run.memo) { MEMO.won(); return; }                      // 立石裡的回憶：打完就結算
  const coc = ksv('caoranach'); if (coc && !room.cocoon) { room.cocoon = true; P.maxHp += coc; P.hp += coc; floatText(P.x, P.y - 30, '生命上限 +' + coc, '#ffb0a0'); }
  const rg = 2 * (SAVE.mirror.regen || 0) + ksv('bard'); if (rg && P.hp < P.maxHp) healPlayer(rg);
  const hg = bv('ep_gold') * goldMul() / (1 + bv('ma_wealth') / 100); if (hg) { run.gold += Math.round(hg); notice('+' + Math.round(hg) + ' 環幣', '#ffd76a'); }
  P.blood = 0; if (run.milk === run.biome && P.hp < P.maxHp) { healPlayer(P.maxHp * 0.08); floatText(P.x, P.y - 40, '牛奶', '#f4f0d8'); }   // 格拉斯提格替你看著這一層
  if (room.rangerEv === 'chat' && !room.rangerDone) { room.rangerDone = true; after(1.3, rangerChat); }
  eventClear(room); PET.clear(room);
  if (room.type === 'boss' && run.biome === 2) {
    const queen = bossDef().id === 'cethlenn'; run.ring = !queen && SAVE.stats.wins >= 2 && !Story.seen('trueEnd');   // 打穿巴羅爾的邪眼：金環碎了，這一輪走到底就是真結局
    const lines = !Story.seen('towerFall') ? SCRIPT.towerFall[queen ? 'queen' : 'king'].concat(SCRIPT.towerFall.rest) : run.ring ? SCRIPT.towerRing : [['narr', 'n', queen ? '王后再一次跪下。塔底傳來一聲悶響，玻璃從腳邊裂了開來。' : '巨人再一次倒下。塔底傳來一聲悶響，玻璃從腳邊裂了開來。']];
    after(2.4, () => Story.play(lines, () => Story.mark('towerFall')));
  }
  if (room.type === 'boss' && run.biome === 3 && !room.mid) {
    const w = SAVE.stats.wins, tr = !!run.ring && !Story.seen('trueEnd'), lines = tr ? SCRIPT.trueEnding : w === 0 ? SCRIPT.ending : [['narr', 'n', '龍吼在石壁間轉了很久才沉下去。霧散開了一瞬——人間的風吹了進來。']];
    after(2.4, () => Story.play(lines, () => { if (tr) Story.mark('trueEnd'); fadeTo(() => endRun(true)); })); return;
  }
  const s = room.pickAt ? room.pickAt : room.solids.some(q => Math.hypot(room.W / 2 - q.x, room.H / 2 - q.y) < q.r + 50) || room.pits.some(p => rectDist(p, room.W / 2, room.H / 2) < 50) ? randSpot(0) : { x: room.W / 2, y: room.H / 2 };
  room.pickup = { x: s.x, y: s.y, reward: room.type === 'boss' ? { type: 'bossloot' } : room.reward, t: 0 };
  ringFx(s.x, s.y, 90, rewardColor(room.pickup.reward), 0.6);
}
function weightedReward(exclude) {
  const run = G.run, tbl = [['boon', 46], ['pom', Object.keys(G.P.boons).length ? 12 : 0], ['gold', 13], ['dark', 12], ['heart', 8], ['key', 4], ['hammer', run.hammers < 2 && run.depth >= 2 ? 7 : 0], ['rune', run.depth >= 1 ? 5 : 0]];
  for (let g = 0; g < 30; g++) {
    let tot = 0; for (const t of tbl) tot += t[1]; let r = rand(tot), type = 'boon';
    for (const t of tbl) { r -= t[1]; if (r < 0) { type = t[0]; break; } }
    const rw = { type }; if (type === 'boon') rw.god = Math.random() < 0.1 ? 'epona' : runGod(); if (type === 'rune') rw.rune = wantedRune();
    const key = type + (rw.god || ''); if (exclude.has(key)) continue; exclude.add(key); return rw;
  }
  return { type: 'gold' };
}
function openDoors() {
  if (G.room.rangerEv === 'block' && !G.room.rangerDone) { G.room.rangerDone = true; after(0.5, rangerBlock); }
  const room = G.room, opts = stageDoors(G.run.roomNo + 1);   // 每層的節奏在 levels.js
  const order = opts.length === 1 ? [0] : shuffle([0, 1, 2]).slice(0, opts.length).sort();
  opts.forEach((o, i) => { const d = room.doors[order[i]]; Object.assign(d, o, { open: true }); });
  Sfx.play('door'); room.doorT = G.t; riftRoll(room);
}
function takePickup() {
  const room = G.room, r = room.pickup.reward; room.pickup = null; Sfx.play('boon'); G.P.holdAt = G.t; burst(G.P.x, G.P.y, 12, rewardColor(r), { z: 60, g: -60, s1: 90 });   // 舉起獎勵
  giveReward(r, () => { if (!G.room.doors.some(d => d.open)) openDoors(); });
}
function giveReward(r, done) {
  const run = G.run, P = G.P, wealth = goldMul(), em = r.elite ? 1.8 : 1;
  const gold = () => { const n = Math.round(rand(48, 66) * (1 + 0.25 * run.biome) * em * wealth); run.gold += n; notice('+' + n + ' 環幣', '#ffd76a'); Sfx.play('coin'); };
  switch (r.type) {
    case 'boon': { let opts = rollBoons(r.god, r.elite); if (gv('stingy')) opts = opts.slice(0, 2); if (opts.length) { UI.boonChoice(r.god, opts, done); return; } gold(); break; }
    case 'pom': { const opts = rollPoms(); if (opts.length) { UI.pomChoice(opts, done); return; } gold(); break; }
    case 'hammer': { const opts = rollHammers(); if (opts.length) { UI.hammerChoice(opts, done); return; } gold(); break; }
    case 'gold': gold(); break;
    case 'dark': { const n = Math.round(rand(12, 18) * (1 + 0.3 * run.biome) * (1 + 0.15 * run.heat) * em * wealth); run.dark += n; notice('+' + n + ' 歐甘石', '#c08bff'); Sfx.play('dark'); break; }
    case 'heart': P.maxHp += 25; healPlayer(25); notice('生命上限 +25', '#ff5a6e'); Sfx.play('heal'); break;
    case 'rune': gainRune(r.rune || wantedRune(), r.elite ? 2 : 1); break;
    case 'key': { const n = r.elite ? 2 : 1; run.keys += n; notice('+' + n + ' 銀枝', '#cfe6ff'); Sfx.play('coin'); break; }
    case 'bossloot': { const n = Math.round(40 * (run.biome + 1) * (1 + 0.15 * run.heat) * wealth); run.dark += n; run.keys += 1; healPlayer(P.maxHp * 0.4); notice('+' + n + ' 歐甘石　+1 銀枝', '#c08bff'); Sfx.play('heal'); break; }
  }
  done();
}
function makeShop() {
  const run = G.run, m = (1 + 0.25 * run.biome) * (1 - ksv('puca') / 100) * (1 + 0.3 * gv('miser')), items = [];
  items.push({ id: 'food', name: '大釜肉粥', desc: '回復 40% 生命。', icon: 'heal', color: '#7dff9a', price: Math.round(45 * m) });
  const pool = [
    { id: 'boon', name: '德魯伊的低語', desc: '隨機一位神祇的祝福。', icon: 'boonq', color: '#ffe066', price: Math.round(95 * m) },
    { id: 'pom', name: '智慧榛果', desc: '提升一個現有祝福的等級。', icon: 'pom', color: '#e0a060', price: Math.round(80 * m) },
    { id: 'heart', name: '生命之心', desc: '生命上限 +25。', icon: 'heart', color: '#ff5a6e', price: Math.round(110 * m) },
    { id: 'defy', name: '重生之釜', desc: '獲得 1 次大釜重生。', icon: 'cauldron', color: '#ff8a5a', price: Math.round(150 * m) },
    (rr => ({ id: 'rune', rune: rr, name: '盧恩符石．' + RUNES[rr].name, desc: `刻著「${RUNES[rr].mean}」的符石——${CAST[RUNE_OWNER[rr]].name}的符號。`, icon: 'rune:' + rr, color: runeColor(rr), price: Math.round(130 * m) }))(wantedRune())
  ];
  if (run.hammers < 2) pool.push({ id: 'hammer', name: '戈布紐之鎚', desc: '強化你的武器。', icon: 'hammer', color: '#ffb347', price: Math.round(160 * m) });
  return items.concat(shuffle(pool).slice(0, 3));
}
function buyItem(it, done) {
  const run = G.run, P = G.P; if (it.sold || run.gold < it.price) { Sfx.play('deny'); return false; }
  if (it.id === 'pom' && !rollPoms().length) { Sfx.play('deny'); notice('尚無可強化的祝福'); return false; }
  run.gold -= it.price; it.sold = true; Sfx.play('coin');
  switch (it.id) {
    case 'food': healPlayer(P.maxHp * 0.4); Sfx.play('heal'); break;
    case 'heart': P.maxHp += 25; healPlayer(25); break;
    case 'defy': P.defy++; notice('大釜重生 +1', '#ff8a5a'); break;
    case 'rune': gainRune(it.rune || wantedRune(), 1); break;
    case 'boon': giveReward({ type: 'boon', god: Math.random() < 0.14 ? 'epona' : runGod() }, done); return true;
    case 'pom': giveReward({ type: 'pom' }, done); return true;
    case 'hammer': giveReward({ type: 'hammer' }, done); return true;
  }
  done(); return true;
}
function useDoor(d) {
  if (G.fade.dir === 1) return; Sfx.play('door'); G.P.inv = 2; G.P.exit = d.wall === 'y' ? [0, -1] : [-1, 0]; G.P.aim = G.P.moveAng = d.wall === 'y' ? -Math.PI / 2 : Math.PI;   // 走進門裡
  fadeTo(() => enterRoom(d));
}
function endRun(win) {
  const run = G.run; SAVE.cp = null; APPLE.end(run); const bonus = run.winBonus = win ? 100 + 20 * run.heat : 0;   // 禁制越重，逃脫加賞越多
  run.dark += bonus; run.seerBonus = Math.round(run.dark * ksv('seer') / 100); run.dark += run.seerBonus; if (run.apple === 'star') run.dark = Math.round(run.dark * 1.25);
  SAVE.dark += run.dark; SAVE.keys += run.keys; for (const k in run.runes || {}) SAVE.rune[k] = (SAVE.rune[k] || 0) + run.runes[k];
  if (!win) Story.st().deaths++;
  Story.hideBark();
  if (win) { SAVE.stats.wins++; Sfx.play('win'); if (!window.BT) { fs().c['win_' + run.weapon] = 1; fateMax('geisWin', run.heat); } }
  fateCheck();
  saveGame(); G.state = 'menu'; Music.set('hub'); resetLists();
  if (win) run.endBoss = bossDef().id;                       // 結算頁的文字跟著這一輪最後打倒的龍走
  UI.end(win, run);
}
function findInteract() {
  const P = G.P, room = G.room; let best = null, bd = 1e9;
  const test = (x, y, r, label, fn, o) => { const d = Math.hypot(P.x - x, P.y - y); if (d < r && d < bd) { bd = d; best = { x, y, label, fn, o }; } };
  if (room.pickup) test(room.pickup.x, room.pickup.y, 78, '領取　' + rewardName(room.pickup.reward), takePickup);
  const fighting = room.npcFight || G.enemies.some(e => !e.dead && !e.passive);   // 戰利品掉出來之前，門也先不開   // NPC 翻臉打起來的時候，門暫時打不開
  for (const d of room.doors) if (d.open && !fighting && !(d.blocker && !d.blocker.dead && d.blocker.passive)) test(d.ix, d.iy, 92, d.nextBiome ? '前往下一層' : '進入　' + rewardName(d.reward), () => useDoor(d));
  const drill = room.hub && HALL.drill(); for (const o of room.objs) if (!o.used && !(drill && o.who)) test(o.x, o.y, o.r + 62, o.label, () => o.fn(o), o);
  if (room.hub && !best && !drill && PET.L[0] && !P.moving && G.t - (P.stopT || 0) > 1.2) { const q = PET.L[0], o = room.objs.find(o => o.mine); if (o) test(q.x, q.y, 84, o.label, () => o.fn(o), o); else test(q.x, q.y, 84, '摸摸' + PETS[q.id].name, () => PET.petting(q)); } if (P.moving) P.stopT = G.t;   // 大廳與後院：站著不動、旁邊又沒有別的事，就可以摸摸跟著你的夥伴
  G.interact = best;
}
function updateRoom(dt) {
  const room = G.room;
  if (!room.cleared && !(room.q && questTick(room, dt))) {
    const left = G.enemies.reduce((n, e) => n + (!e.dead && !e.passive ? 1 : 0), 0), more = room.waveIdx > 0 && room.waveIdx < room.waves.length;
    if (!left || more && left === 1 && !room.elite) {   // 只剩一隻就放下一波，不用滿場追最後一隻
      room.waveDelay -= dt;
      if (room.waveDelay <= 0) { if (room.waveIdx < room.waves.length) { spawnWave(room.waves[room.waveIdx++]); room.waveDelay = 0.7; } else clearRoom(); }
    }
  }
  if (room.pickup) room.pickup.t += dt;
  for (const d of room.doors) d.glow = lerp(d.glow, d.open ? 1 : 0, Math.min(1, dt * 4));
  if (room.cleared && !G.P.dead && !HALL.still()) findInteract(); else G.interact = null;
}

/* ===== 主更新 ===== */
function update(rawDt) {
  G.t += rawDt; G.rawDt = rawDt;
  const f = G.fade;
  if (f.dir) { f.a += f.dir * rawDt * 3.2; if (f.a >= 1) { f.a = 1; f.dir = -1; const fn = f.fn; f.fn = null; if (fn) fn(); } else if (f.a <= 0) { f.a = 0; f.dir = 0; } }
  if (G.banner) { G.banner.t += rawDt; if (G.banner.t > G.banner.dur) G.banner = null; }
  for (const n of G.notices) n.t += rawDt; G.notices = G.notices.filter(n => n.t < 2.6);
  G.hurtFlash = Math.max(0, G.hurtFlash - rawDt * 2.5);
  G.shakeAmt = Math.max(0, G.shakeAmt - rawDt * 40);
  const kd = Math.exp(-rawDt * 15); G.kick.x *= kd; G.kick.y *= kd;
  G.shakeX = rand(-1, 1) * G.shakeAmt + G.kick.x; G.shakeY = rand(-1, 1) * G.shakeAmt + G.kick.y;
  if (G.state !== 'play' || G.paused) { G.dt = 0; return; }
  if (Input.take('pause') && !G.P.dead && G.fade.dir !== 1) { UI.pause(); return; }
  if (G.flash) G.flash.t += rawDt;                           // 閃光照真實時間退掉，不跟著頓幀停在最亮的地方
  if (G.hitstopT > 0) { G.hitstopT -= rawDt; G.dt = 0; return; }
  let dt = rawDt; if (G.slowT > 0) { G.slowT -= rawDt; dt *= 0.3; }
  G.dt = dt; G.run.time += dt;
  for (const t of G.timers) { t.t -= dt; if (t.t <= 0) { t.done = true; t.fn(); } }
  G.timers = G.timers.filter(t => !t.done);
  if (HALL.busy()) { G.P.moving = false; Input.pressed = {}; } else updatePlayer(dt);
  if (G.state !== 'play') return;
  if (DUEL.on()) DUEL.hold(dt); else { updateEnemies(dt); foeLoops(); updateProjs(dt); updateTeles(dt); updateZones(dt); updateHaz(dt); updateTerrain(dt); stageUpdate(dt); }   // 處決的時候全場靜止
  G.enemies = G.enemies.filter(e => !e.dead);
  updateRoom(dt);
  // 特效
  for (const p of G.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.g * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.4; p.vx *= 0.6; p.vy *= 0.6; } }
  G.parts = G.parts.filter(p => p.t < p.life);
  for (const t of G.texts) { t.t += dt; t.z += 70 * dt; t.x += t.vx * dt; } G.texts = G.texts.filter(t => t.t < 0.8);
  for (const s of G.slashes) s.t += dt; G.slashes = G.slashes.filter(s => s.t < s.dur);
  for (const s of G.cuts) s.t += dt; G.cuts = G.cuts.filter(s => s.t < s.dur);
  updateArrows(dt); updateRanger(dt); PET.update(dt); DV.update(dt); motionFx(dt); BFX.update(dt); HFX.update(dt); CL.update(dt); DUEL.update(dt); updateEvents(dt); updateTrials(dt); HALL.update(dt);
  for (const k of G.cracks || []) k.t += dt; if (G.cracks) G.cracks = G.cracks.filter(k => k.t < k.dur);
  for (const h of G.hits) h.t += dt; G.hits = G.hits.filter(h => h.t < h.dur);
  if (G.booms) { for (const b of G.booms) b.t += dt; G.booms = G.booms.filter(b => b.t < 1.4); }
  if (G.says) { for (const s of G.says) s.t += dt; G.says = G.says.filter(s => s.t < s.dur); }
  for (const b of G.bolts) b.t += dt; G.bolts = G.bolts.filter(b => b.t < 0.22);
  for (const l of G.lobs) l.t += dt; G.lobs = G.lobs.filter(l => l.t < l.dur);
  for (const r of G.rings) r.t += dt; G.rings = G.rings.filter(r => r.t < r.dur);
  // 鏡頭
  const P = G.P, la = mouseAim() ? 0 : 40;
  const tx = isoX(P.x + Math.cos(P.moveAng) * la, P.y + Math.sin(P.moveAng) * la), sky = G.boss && !G.boss.dead && G.boss.z > 20 ? Math.min(G.boss.z, 200) * 0.7 : 0, ty = isoY(P.x, P.y) - 40 + (G.vh > G.vw ? G.vh * 0.07 / G.Z : 0) - sky;   // 首領飛上天時，鏡頭往上帶，才看得到牠在哪
  let lx = 0, ly = 0; if (G.boss && !G.boss.dead && G.boss.state === 'active' && TOPDOWN && BODY[G.boss.form || G.boss.kind] && G.boss.anim !== 'vanish' && !P.dead) { const B = G.boss, o = B.tw && !B.tw.dead ? B.tw : B, bx = (B.x + o.x) / 2 - P.x, by = (B.y - (B.alt || 0) + o.y - (o.alt || 0)) / 2 - P.y; lx = clamp(bx * 0.32, -96, 96); ly = clamp((by + 40) * 0.3, -130, 90); }   // 打龍的時候鏡頭往龍那邊靠，整條身體才看得完整
  G.leanX = lerp(G.leanX || 0, lx, 1 - Math.exp(-3 * rawDt)); G.leanY = lerp(G.leanY || 0, ly, 1 - Math.exp(-3 * rawDt));
  const k = 1 - Math.exp(-7 * rawDt); G.cam.x = lerp(G.cam.x, tx + G.leanX, k); G.cam.y = lerp(G.cam.y, ty + G.leanY, k);
}
