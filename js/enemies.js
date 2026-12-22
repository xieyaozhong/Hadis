'use strict';
/* ===== HADIS 彼世歸途 — 敵人 AI 與首領（以 generator 撰寫行為腳本） ===== */

function baseEnemy(o) {
  return Object.assign({
    x: 0, y: 0, r: 18, hp: 1, maxHp: 1, armor: 0, maxArmor: 0, speed: 100, keep: 300, strafe: Math.random() < 0.5 ? 1 : -1,
    state: 'spawn', st: 0.75, mode: 'still', anim: null, facing: Math.PI * 0.75, script: null, wait: 0,
    kx: 0, ky: 0, stun: 0, poiseT: 0, slamT: 0, chill: 0, chillT: 0, doom: null, flash: 0, hpShow: 0, inv: 0, alpha: 1,
    contact: 0, dx: 0, dy: 0, dspeed: 0, t: rand(10), elite: false, boss: false, dead: false, dmgMul: 1
  }, o);
}
function spawnEnemy(kind, x, y, o = {}) {
  const d = ENEMIES[kind], run = G.run, hs = run.hpScale * (o.elite ? 2.6 : 1);
  const b = run.biome, e = baseEnemy({ kind, def: d, x, y, r: d.r * (o.elite ? 1.3 : 1), hp: d.hp * hs, maxHp: d.hp * hs, speed: d.speed * [1, 1.07, 1.15][b], keep: Math.min(d.keep || 300, Math.max(250, G.vw / G.Z * 0.46)), elite: !!o.elite, dmgMul: run.dmgScale * (o.elite ? 1.25 : 1), cdMul: [1, 0.88, 0.76][b], wuMul: [1, 0.95, 0.9][b], pMul: [1, 1.1, 1.2][b] });
  if (o.elite) e.armor = e.maxArmor = d.hp * run.hpScale * 1.2; else if (d.guard) e.armor = e.maxArmor = d.hp * hs * d.guard;   // 掠襲者自帶一層護甲
  if (o.fast) e.st = 0.45;
  if (o.mini) {                                              // 小首領：有名字、有血條、不會被打斷
    const M = e.mini = o.mini; e.def = Object.assign({}, d, { name: M.name, heavy: true, gold: 30, fly: d.fly || M.id === 'aibell' }); e.hp = e.maxHp = Math.round(MINI_HP * (M.hp || 1) * run.hpScale * [0.87, 0.8, 0.65][b]);   // 後兩層的小首領不要比正首領還耐打
    e.armor = e.maxArmor = Math.round(e.maxHp * 0.2); e.r = M.r || d.r * 1.5; e.st = 1.2;
    e.speed = (M.speed || d.speed) * [1, 1.1, 1.2][b]; e.keep = M.keep || 260; e.D = (M.dmg || 10) * e.dmgMul / [1.25, 1.35, 1.45][b]; e.phase = 0;
    geisEnemy(e, o); e.script = AI.mini(e); G.mini = e; banner(M.name, M.title, M.color, 2.4); foeRoar(e); G.enemies.push(e); after(1.3, () => { if (!e.dead) say(e, M.say[0]); }); return e;
  }
  e.script = AI[d.ai](e); geisEnemy(e, o);
  G.enemies.push(e); return e;
}
function spawnBoss() {
  const run = G.run, room = G.room, d = bossDef(), hs = 1.2 * (1 + 0.15 * gv('boss')) * (1 + 0.08 * gv('hide'));   // 王者之誓
  const b = baseEnemy({ kind: d.id, def: { name: d.name, title: d.title, heavy: true, gold: 60 }, boss: true, x: room.W * 0.4, y: room.H * 0.4, r: d.r, hp: d.hp * hs, maxHp: d.hp * hs, speed: d.speed, st: 1.5, dmgMul: 0.75 * (d.dm || 1) * (1 + 0.1 * gv('boss')) * (1 + 0.1 * gv('fang')), phase: 0, head: Math.PI * 0.25 });
  if (d.id === 'crom') { b.segs = []; for (let i = 0; i < 13; i++) b.segs.push({ x: b.x - i * 6, y: b.y - i * 6, r: Math.max(16, 32 - i * 1.3), gap: 34 - i * 0.7 }); }
  if (d.id === 'balor') b.onZero = balorPhase2;
  if (d.id === 'queen') { b.def.fly = true; b.keep = 235; }
  if (d.id === 'cethlenn') { b.onZero = cethPhase2; b.keep = 250; }   // 精靈女王飄在半空，不會被立石擋住
  b.script = BOSS_AI[d.id](b);
  G.enemies.push(b); G.boss = b;
  banner(d.name, d.title, '#ff5a4a', 3); foeRoar(b); shake(10);
  return b;
}
function stagger(e, t, force) {
  if (e.boss) return; if (!force && e.poiseT > 0) return;
  e.turnT = 0; e.stun = Math.max(e.stun, t); e.poiseT = t + 1.2; cancelTeles(e);
  e.script = e.mini ? AI.mini(e) : AI[e.def.ai](e); e.wait = 0; e.contact = 0; e.mode = 'still'; e.anim = 'hurt'; if (e.inv > 5) e.inv = 0;
}
/* 輪流出手：同一時間只讓幾名敵人進攻（近身與遠程分開算），其他的先繞著主角找位置；
   畫面外的敵人不能起手，會先走進畫面——被看不見的東西打死最冤枉。等過就回傳 true。 */
function onScr(e, m = 24) { const x = sX(e.x, e.y), y = sY(e.x, e.y, 30); return x > -m && x < G.vw + m && y > -m && y < G.vh + m; }
function* myTurn(e, hold, far) {
  if (e.mini || e.boss || !G.run) return false; const b = G.run.biome, cap = (far ? [2, 2, 3] : [2, 3, 3])[b] + (gv('horde') > 1 ? 1 : 0), keep = e.keep; let t = 0;
  for (;;) {
    const on = onScr(e), n = on ? G.enemies.reduce((k, o) => k + (o !== e && !o.dead && o.turnT > G.t && o.turnFar === !!far ? 1 : 0), 0) : 0;
    if (on && (n < cap || t > 4)) break;
    if (e.def.speed) { e.mode = on ? 'keep' : 'chase'; if (on && !far) e.keep = 175; } yield 0.12; t += 0.12;
  }
  e.keep = keep; e.turnT = G.t + hold; e.turnFar = !!far; return t > 0;
}
function leadAng(e, speed, k) { const P = G.P, t = dist(e, P) / speed * k; return Math.atan2(P.y + P.vy * t - e.y, P.x + P.vx * t - e.x); }
function lob(e, tx, ty, dur, color, o) { G.lobs.push(Object.assign({ x0: e.x, y0: e.y, x1: tx, y1: ty, t: 0, dur, color: color || '#ff8a3c' }, o)); }
function summon(kind, b, n, rad = 150) {
  const room = G.room;
  for (let i = 0; i < n; i++) { const a = rand(TAU); spawnEnemy(kind, clamp(b.x + Math.cos(a) * rad, 70, room.W - 70), clamp(b.y + Math.sin(a) * rad, 70, room.H - 70), { fast: true }); }
  Sfx.play('spawn');
}
function blinkTo(e, x, y) {
  const room = G.room; burst(e.x, e.y, 12, '#b48cff');
  e.x = clamp(x, e.r + 10, room.W - e.r - 10); e.y = clamp(y, e.r + 10, room.H - e.r - 10); collideRoom(e, false); burst(e.x, e.y, 12, '#b48cff');
}

function say(e, text) { if (!text) return; G.says = (G.says || []).filter(s => s.e !== e); G.says.push({ e, x: e.x, y: e.y, text, t: 0, dur: 1.6 + text.length * 0.09 }); }   // 頭上的台詞泡泡
const fan = (e, n, gap, sp, dmg, col, a0, o) => { const a = a0 === undefined ? angTo(e, G.P) : a0; for (let k = 0; k < n; k++) shoot(e, a + (k - (n - 1) / 2) * gap, sp, dmg, Object.assign({ color: col }, o)); };   // o.g＝彈幕的樣子（note 音符、raven 渡鴉、feather 羽毛…）
const nova = (e, n, sp, dmg, col, off, o) => { for (let i = 0; i < n; i++) shoot(e, (off || 0) + i / n * TAU, sp, dmg, Object.assign({ color: col, hold: 0.25 }, o)); };   // hold：先在原地凝聚一下，貼身的玩家也來得及閃
const alive = k => G.enemies.filter(o => !o.dead && (!k || o.kind === k)).length;
const AI = {
  /* 菁英小首領與翻臉的 NPC：招式都在 minis.js */
  *mini(e) { yield* miniLoop(e); },
  /* 鬼火：飄向主角，貼近後停下膨脹、自爆（炸完就沒了）；膨脹時被打掉就不會炸 */
  *wisp(e) {
    const d = e.def; e.mode = 'chase'; yield rand(0.2, 0.8);
    for (;;) {
      e.mode = 'chase'; while (dist(e, G.P) > 95) yield 0;
      const w = 0.75 * e.wuMul; e.mode = 'still'; e.anim = 'windup'; addTele({ type: 'circle', x: e.x, y: e.y, r: d.blast, delay: w, dmg: d.dmg * e.dmgMul, owner: e, color: '#9ff5ff', boom: true });
      yield w + 0.05; e.fled = true; killEnemy(e); return;
    }
  },
  /* 貓妖：繞著主角打轉，看準了就撲到主角正要去的位置，落地一爪 */
  *pounce(e) {
    const d = e.def; e.mode = 'keep'; yield rand(0.5, 1.4);
    for (;;) {
      e.mode = 'keep'; yield rand(d.cd[0], d.cd[1]) * e.cdMul;
      const P = G.P, room = G.room, tx = clamp(P.x + P.vx * 0.25, 40, room.W - 40), ty = clamp(P.y + P.vy * 0.25, 40, room.H - 40), dd = Math.hypot(tx - e.x, ty - e.y) || 1, dur = 0.42, w = 0.4 * e.wuMul;
      if (dd > 460 || (yield* myTurn(e, w + dur))) continue;
      e.mode = 'still'; e.facing = Math.atan2(ty - e.y, tx - e.x); e.anim = 'windup'; addTele({ type: 'circle', x: tx, y: ty, r: 62, delay: w + dur, dmg: d.dmg * e.dmgMul, owner: e, color: '#b8ff5a' }); yield w;
      e.jump = { t0: e.t, dur }; e.anim = 'strike'; e.mode = 'dir'; e.dx = (tx - e.x) / dd; e.dy = (ty - e.y) / dd; e.dspeed = dd / dur; e.wallStop = false; yield dur;
      e.mode = 'still'; e.jump = null; e.anim = null; yield d.recover * rand(0.8, 1.2);
    }
  },
  /* 薩滿：躲在後排，定時替身邊沒有護甲的同伴罩上一層護甲；沒人可護時自己丟三顆咒彈 */
  *warder(e) {
    const d = e.def; e.mode = 'keep'; yield rand(1.2, 2.4);
    for (;;) {
      e.mode = 'keep'; yield rand(d.cd[0], d.cd[1]) * e.cdMul;
      e.mode = 'still'; e.anim = 'windup'; e.facing = angTo(e, G.P); yield d.windup * e.wuMul;
      const list = G.enemies.filter(o => o !== e && !o.dead && o.state !== 'spawn' && !o.boss && o.kind !== 'shaman' && o.kind !== 'wisp' && o.armor <= 0 && dist(o, e) < 520).sort((a, b) => dist(a, e) - dist(b, e)).slice(0, 3);
      if (list.length) { for (const o of list) { o.armor = o.maxArmor = Math.round(o.maxHp * 0.45); ringFx(o.x, o.y, o.r * 2.4, '#8fe6d6', 0.4, true); burst(o.x, o.y, 6, '#8fe6d6'); } Sfx.at('ward', e); }
      else { const a = angTo(e, G.P); for (let k = -1; k <= 1; k++) shoot(e, a + k * 0.22, 300 * e.pMul, d.dmg * e.dmgMul, { color: '#8fe6d6' }); foeShot(e); }
      e.anim = null; yield 0.4;
    }
  },
  *melee(e) {
    const d = e.def; e.mode = 'chase'; yield rand(0.15, 0.5);
    for (;;) {
      e.mode = 'chase'; while (dist(e, G.P) > d.range * 0.8 + e.r) yield 0;
      if ((yield* myTurn(e, d.windup * e.wuMul + 0.35)) && dist(e, G.P) > d.range * 0.9 + e.r) { e.mode = 'chase'; for (let w = 0; w < 1.1 && dist(e, G.P) > d.range * 0.8 + e.r; w += G.dt) { e.turnT = G.t + 0.9; yield 0; } if (dist(e, G.P) > d.range + e.r) continue; }
      e.mode = 'still'; e.facing = angTo(e, G.P); e.anim = 'windup';
      addTele({ type: 'cone', x: e.x, y: e.y, ang: e.facing, half: 0.8, r: d.range + e.r + 8, delay: d.windup * e.wuMul, dmg: d.dmg * e.dmgMul, owner: e });
      yield d.windup * e.wuMul; e.anim = 'strike'; e.kx += Math.cos(e.facing) * 200; e.ky += Math.sin(e.facing) * 200;
      if (e.elite) { yield 0.3; e.facing = angTo(e, G.P); e.anim = 'windup'; addTele({ type: 'cone', x: e.x, y: e.y, ang: e.facing, half: 1.0, r: d.range + e.r + 30, delay: 0.4, dmg: d.dmg * e.dmgMul, owner: e }); yield 0.4; e.anim = 'strike'; }
      yield 0.25; e.anim = null; yield d.recover * rand(0.8, 1.3) * e.cdMul;
    }
  },
  *swarm(e) {
    const d = e.def; e.mode = 'chase'; yield rand(0.1, 0.9);
    for (;;) {
      e.mode = 'chase'; while (dist(e, G.P) > 270) yield 0;
      yield* myTurn(e, 0.95); if (G.room.pits.length && pitBetween(e) && Math.random() < 0.7) { e.mode = 'chase'; yield 0.5; continue; }
      e.mode = 'still'; e.facing = angTo(e, G.P); e.anim = 'windup';
      addTele({ type: 'line', x: e.x, y: e.y, ang: e.facing, len: 330, w: e.r * 2.2, delay: 0.45, owner: e, visual: true, quiet: true });
      yield 0.45; e.anim = 'strike'; e.mode = 'dir'; e.dx = Math.cos(e.facing); e.dy = Math.sin(e.facing); e.dspeed = 640; e.contact = d.dmg * e.dmgMul;
      yield 0.5; e.contact = 0; e.anim = null; e.mode = 'still'; yield d.recover * rand(0.8, 1.4) * e.cdMul;
    }
  },
  *ranged(e) {
    const d = e.def; e.mode = 'keep'; yield rand(0.6, 1.6);
    for (;;) {
      e.mode = 'keep'; yield rand(d.cd[0], d.cd[1]) * e.cdMul;
      yield* myTurn(e, d.windup * e.wuMul + 0.3, true);
      e.mode = 'still'; e.facing = angTo(e, G.P); e.anim = 'windup'; const wu = d.windup * e.wuMul; e.drawT0 = G.t; e.drawDur = wu;   // 拉弓：弦隨著蓄力慢慢拉滿
      addTele({ type: 'line', x: e.x, y: e.y, ang: e.facing, len: 560, w: 12, delay: wu, owner: e, visual: true, track: 0.7, quiet: true });
      yield wu * 0.7; const a = leadAng(e, d.projSpeed * e.pMul, e.pMul > 1 ? 0.6 : 0); e.facing = a; yield wu * 0.3;
      const n = d.volley || (e.elite ? 3 : e.pMul > 1.2 ? 2 : 1); for (let i = 0; i < n; i++) shoot(e, a + (i - (n - 1) / 2) * 0.2, d.projSpeed * e.pMul, d.dmg * e.dmgMul, { kind: 'bolt', color: '#e8e2c8' });
      foeShot(e); e.anim = 'strike'; e.relT = G.t; yield 0.16; e.anim = null; yield 0.14;   // 放箭：弦彈回去、弓往後一震
    }
  },
  *lobber(e) {
    const d = e.def; e.mode = 'keep'; yield rand(0.6, 1.8);
    for (;;) {
      e.mode = 'keep'; yield rand(d.cd[0], d.cd[1]) * e.cdMul;
      yield* myTurn(e, 1.2, true);
      e.mode = 'still'; e.anim = 'windup'; e.facing = angTo(e, G.P); yield 0.35;
      const room = G.room, n = e.elite ? 3 : e.pMul > 1 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const lead = i ? 0 : 0.5 * (e.pMul - 1) * 3, tx = clamp(G.P.x + G.P.vx * lead + (i ? rand(-170, 170) : rand(-25, 25)), 40, room.W - 40), ty = clamp(G.P.y + G.P.vy * lead + (i ? rand(-170, 170) : rand(-25, 25)), 40, room.H - 40);
        addTele({ type: 'circle', x: tx, y: ty, r: d.blast, delay: 1.0, dmg: d.dmg * e.dmgMul, color: '#ff8a3c', boom: true, quiet: i > 0, by: e }); lob(e, tx, ty, 1.0);
      }
      Sfx.at(foeOf(e).s, e, 0.8);
      e.anim = null; yield 0.4;
    }
  },
  /* 墮落德魯伊：保持距離，喚出獵犬；獵犬夠多時改放三發慢速魔彈 */
  *summoner(e) {
    const d = e.def; e.mode = 'keep'; yield rand(1, 2);
    for (;;) {
      e.mode = 'keep'; yield rand(d.cd[0], d.cd[1]) * e.cdMul;
      e.mode = 'still'; e.facing = angTo(e, G.P); e.anim = 'windup'; yield d.windup * e.wuMul;
      if (G.enemies.filter(q => q.kind === 'hound').length < 3) summon('hound', e, 2, 90);
      else { const a = angTo(e, G.P); for (let k = -1; k <= 1; k++) shoot(e, a + k * 0.35, 240, d.dmg * e.dmgMul, { color: '#9be86b' }); foeShot(e); }
      e.anim = null; yield 0.4;
    }
  },
  /* 拉布列康：不攻擊，抱著金子逃；十秒內沒打倒就溜走，什麼都不留 */
  *flee(e) {
    const room = G.room; let t = 10; e.mode = 'dir'; e.dspeed = e.speed; e.wallStop = false;
    while (t > 0) {
      const P = G.P, away = Math.atan2(e.y - P.y, e.x - P.x), mid = Math.atan2(room.H / 2 - e.y, room.W / 2 - e.x), edge = Math.min(e.x, e.y, room.W - e.x, room.H - e.y) < 130, near = dist(e, P) < 330;
      const a = edge ? mid + (e.strafe > 0 ? 0.9 : -0.9) : near ? away + e.strafe * 0.5 : e.facing + rand(-0.6, 0.6);
      e.facing = a; e.dx = Math.cos(a); e.dy = Math.sin(a); e.dspeed = e.speed * (near ? 1 : 0.45); e.mode = 'dir';
      yield 0.28; t -= 0.28;
    }
    e.fled = true; notice('拉布列康帶著金子溜走了', '#9be86b'); killEnemy(e);
  },
  *charger(e) {
    const d = e.def; e.mode = 'chase'; yield rand(0.3, 1.0);
    for (;;) {
      e.mode = 'chase'; let t = rand(0.8, 1.8); while (t > 0 && dist(e, G.P) > 150) { t -= G.dt; yield 0; }
      yield* myTurn(e, d.windup * e.wuMul + d.chargeLen / d.chargeSpeed); if (G.room.pits.length && pitBetween(e) && Math.random() < 0.5) { e.mode = 'chase'; yield 0.4; continue; }   // 隔著深淵時，一半的機會會忍住不衝
      e.mode = 'still'; e.facing = angTo(e, G.P); e.anim = 'windup';
      addTele({ type: 'line', x: e.x, y: e.y, ang: e.facing, len: d.chargeLen, w: e.r * 2.3, delay: d.windup * e.wuMul, owner: e, visual: true, track: 0.45 });
      yield d.windup * e.wuMul * 0.45; e.facing = angTo(e, G.P); yield d.windup * e.wuMul * 0.55; e.anim = 'strike'; e.mode = 'dir'; e.dx = Math.cos(e.facing); e.dy = Math.sin(e.facing); e.dspeed = d.chargeSpeed; e.contact = d.dmg * e.dmgMul; e.wallStop = true;
      yield d.chargeLen / d.chargeSpeed; e.contact = 0; e.mode = 'still'; e.anim = null; yield d.recover * e.cdMul;
    }
  },
  *caster(e) {
    const d = e.def; e.mode = 'keep'; yield rand(0.8, 1.8); let k = randi(0, 1);
    for (;;) {
      e.mode = 'keep'; yield rand(d.cd[0], d.cd[1]) * e.cdMul;
      yield* myTurn(e, d.windup * e.wuMul + 0.9, true);
      e.mode = 'still'; e.anim = 'windup'; e.facing = angTo(e, G.P); yield d.windup * e.wuMul;
      if (k++ % 2 === 0) { const n = e.elite ? 16 : 12, off = rand(TAU); for (let i = 0; i < n; i++) shoot(e, off + i / n * TAU, 200 * e.pMul, d.dmg * e.dmgMul, { color: '#c77dff' }); foeShot(e); }
      else for (let j = 0; j < 3; j++) { const a = leadAng(e, 300 * e.pMul, 0.5); for (const s of [-0.25, 0, 0.25]) shoot(e, a + s, 300 * e.pMul, d.dmg * e.dmgMul, { color: '#c77dff' }); foeShot(e); yield 0.24; }
      e.anim = null; yield 0.5;
      if (Math.random() < 0.4) { const s = randSpot(300); blinkTo(e, s.x, s.y); yield 0.3; }
    }
  },
  *blink(e) {
    const d = e.def; e.mode = 'keep'; yield rand(0.6, 1.6);
    for (;;) {
      e.mode = 'keep'; yield rand(d.cd[0], d.cd[1]) * e.cdMul;
      yield* myTurn(e, 1.1);
      e.mode = 'still'; e.anim = 'vanish'; e.inv = 9; yield 0.4;
      const P = G.P, a = P.aim + Math.PI + rand(-0.7, 0.7); blinkTo(e, P.x + P.vx * 0.3 + Math.cos(a) * 88, P.y + P.vy * 0.3 + Math.sin(a) * 88);
      e.inv = 0; e.facing = angTo(e, P); e.anim = 'windup';
      addTele({ type: 'cone', x: e.x, y: e.y, ang: e.facing, half: 1.1, r: 112 + e.r, delay: 0.42, dmg: d.dmg * e.dmgMul, owner: e });
      yield 0.42; e.anim = 'strike'; e.kx += Math.cos(e.facing) * 260; e.ky += Math.sin(e.facing) * 260; yield 0.22; e.anim = null; yield d.recover;
    }
  },
  *beam(e) {
    const d = e.def; e.mode = 'still'; yield rand(0.6, 2.2);
    for (;;) {
      yield rand(d.cd[0], d.cd[1]) * e.cdMul; yield* myTurn(e, d.windup, true); e.facing = angTo(e, G.P); e.anim = 'windup';
      const arms = e.elite ? [0, Math.PI] : [0];
      for (const off of arms) addTele({ type: 'line', x: e.x, y: e.y, ang: e.facing + off, len: 900, w: 28, delay: d.windup, dmg: d.dmg * e.dmgMul, owner: e, beam: true, track: off ? 0 : 0.7, color: '#9fb4ff' });
      yield d.windup; e.anim = null; yield 0.3;
    }
  }
};

/* ===== 首領 ===== */
/* ---------- 火龍的飛行：z 是離地高度，飛在天上時無敵、不受牆阻擋，影子留在地上 ---------- */
function* flyUp(b, z1) {                                     // 伏低、張翅、蹬地升空
  b.mode = 'still'; b.breath = 0; b.act = 'crouch'; b.anim = 'windup'; yield 0.42;
  b.inv = 9; b.def.fly = true; b.anim = 'fly'; b.flapR = 12; b.pulse = G.t; foeRoar(b); shake(8); G.kick.y += 6; BFX.flap(b, 1.7); let f = 0;
  for (let g = 0; g < 0.66; g += G.dt) { const k = g / 0.66; b.z = z1 * k * k * (3 - 2 * k); f += G.dt; if (f > 0.17) { f = 0; BFX.flap(b, 1.25); } yield 0; } b.z = z1; b.flapR = 7;
}
function flyBomb(b, dmg, r) {                                // 從飛行的高度往下投一顆火球，落在正下方偏前
  const room = G.room, x = clamp(b.x + Math.cos(b.facing) * 60, 50, room.W - 50), y = clamp(b.y + Math.sin(b.facing) * 60, 50, room.H - 50); b.pulse = G.t; foeShot(b);
  BFX.drop(addTele({ type: 'circle', x, y, r, delay: 0.62, dmg, owner: b, color: '#ff7a2a', boom: true, quiet: true, act: 0, onDone() { G.zones.push({ from: 'e', kind: 'lava', x, y, r: r * 0.7, dur: 2.8, t: 0, tick: 0.5, acc: 0 }); } }), 'fire', { from: { x: b.x, y: b.y, z: b.z + 60 }, E: BFX.elOf(b), T: 0.56, r: 5 });
}
function* flyCircle(b, T, R, ph) {                           // 在天上繞著你盤旋，影子在地上轉；過半血後一邊繞一邊投彈
  const P = G.P, sd = Math.random() < 0.5 ? 1 : -1, r0 = Math.hypot(b.x - P.x, b.y - P.y); let a = Math.atan2(b.y - P.y, b.x - P.x), cx = P.x, cy = P.y, f = 0, dp = 0.7; b.anim = 'fly';
  for (let g = 0; g < T; g += G.dt) { const dt = G.dt, q = Math.min(1, dt * 2.6); cx += (P.x - cx) * q; cy += (P.y - cy) * q; a += sd * dt * lerp(1.7, 3.1, Math.min(1, g / 0.8)); const r = lerp(r0, R, Math.min(1, g / 0.6)), nx = cx + Math.cos(a) * r, ny = cy + Math.sin(a) * r * 0.82; b.facing = Math.atan2(ny - b.y, nx - b.x); b.x = nx; b.y = ny; b.z = 185 + Math.sin(g * 4) * 14; f += dt; if (f > 0.46) { f = 0; BFX.flap(b, 0.8); } dp -= dt; if (ph && dp <= 0 && g < T - 0.35) { dp = 0.42; flyBomb(b, 9 * b.dmgMul, 74); } yield 0; }
}
function* flyDive(b, ph) {                                   // 停在半空鎖定 → 收翅俯衝、一路拖著火 → 砸進地面
  const m = b.dmgMul, room = G.room, P = G.P, cl = () => [clamp(P.x, 90, room.W - 90), clamp(P.y, 90, room.H - 90)], z0 = b.z; let [tx, ty] = cl(); b.anim = 'hover'; b.flapR = 9; Sfx.play('screech');
  const t = addTele({ type: 'circle', x: tx, y: ty, r: 165, delay: 1.25, dmg: 18 * m, owner: b, color: '#ff5a2a', boom: true, act: 0, self: true }), H = 0.5, S = 0.85;
  while (t.t < H) { [tx, ty] = cl(); t.x += (tx - t.x) * Math.min(1, G.dt * 9); t.y += (ty - t.y) * Math.min(1, G.dt * 9); b.facing = angTo(b, t); b.z = lerp(z0, 215, Math.min(1, t.t / H)); yield 0; }   // 紅圈還跟著你
  tx = t.x; ty = t.y; b.facing = angTo(b, t); while (t.t < S) { b.z = 215 + Math.sin(G.t * 34) * 3; yield 0; }                                                                                              // 定住了：這時候要跑
  const x0 = b.x, y0 = b.y; b.anim = 'dive';
  while (!t.done && !t.cancel) { const k = clamp((t.t - S) / (t.delay - S), 0, 1), e = k * k; b.x = lerp(x0, tx, e); b.y = lerp(y0, ty, e); b.z = 215 * (1 - e); BFX.fireTrail(b); yield 0; }
  b.x = tx; b.y = ty; b.z = 0; b.anim = 'land'; b.pulse = G.t; b.def.fly = false; nova(b, 10 + ph * 4, 250, 8 * m, '#ff8a3c', rand(TAU)); b.inv = 0; yield 0.4; b.anim = 'tired'; yield 0.8;   // 爪子陷在地裡：這是反擊的空檔
}
function* flyLand(b) {                                       // 平穩降落：拍翅減速，翅風掃過腳下
  const room = G.room, tx = clamp(b.x, 120, room.W - 120), ty = clamp(b.y, 120, room.H - 120), x0 = b.x, y0 = b.y, z0 = b.z; b.anim = 'fly'; b.flapR = 12; const t = addTele({ type: 'circle', x: tx, y: ty, r: 175, delay: 0.9, dmg: 11 * b.dmgMul, owner: b, color: '#ffb03a', boom: true, act: 0, self: true }); let f = 0;
  while (!t.done && !t.cancel) { const k = clamp(t.t / t.delay, 0, 1); b.x = lerp(x0, tx, k); b.y = lerp(y0, ty, k); b.z = z0 * (1 - k * k * (3 - 2 * k)); f += G.dt; if (f > 0.2) { f = 0; BFX.flap(b, 1.2); } yield 0; }
  b.x = tx; b.y = ty; b.z = 0; b.anim = 'land'; b.def.fly = false; b.inv = 0; yield 0.3; b.anim = 'tired'; yield 0.7;
}
const BOSS_AI = {
  *dullahan(b) {
    const m = b.dmgMul; yield 1.3; let sum = 0;
    for (;;) {
      const P = G.P, ph = b.hp < b.maxHp * 0.5 ? 1 : 0;
      if (!b.mounted && b.hp < b.maxHp * 0.6) {
        b.mode = 'still'; b.anim = 'roar'; b.inv = 1.6; foeRoar(b); Sfx.play('spawn'); Story.bark('dullahan', '來吧，我的黑馬——把他踏進土裡！', 'a');
        b.sx = clamp(b.x + 70, 90, G.room.W - 90); b.sy = clamp(b.y - 40, 90, G.room.H - 90); b.steedT = 0; G.rings.push({ x: b.sx, y: b.sy, r: 150, t: 0, dur: 1.2, color: '#b8ff7a', fill: true });
        yield 1.35; flashScreen('#b8ff7a', 0.35, 0.45); boomFx(b.x, b.y, 220, '#b8ff7a'); b.mounted = true; b.speed *= 1.3; b.r = 42; burst(b.x, b.y, 16, '#b8ff7a'); shake(8);
      }
      const mt = b.mounted ? 1 : 0;
      if (sum < 2 && b.hp < b.maxHp * (sum ? 0.35 : 0.7)) { sum++; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); summon(sum > 1 ? 'hound' : 'sluagh', b, 3 + ph); if (sum === 2) Story.bark('dullahan', SCRIPT.boss.dullahan.mid, 'a'); yield 1; }
      b.mode = 'chase'; b.anim = null; yield rand(0.5, 1.0) * (ph ? 0.7 : 1);
      const r = Math.random(), d = dist(b, P);
      if (d < 190 && r < 0.55) {
        b.mode = 'still'; b.anim = 'windup';
        addTele({ type: 'circle', x: b.x, y: b.y, r: 215, delay: 0.75, dmg: 11 * m, owner: b, boom: true });
        yield 0.75; b.anim = 'strike'; yield 0.34;
        if (ph) { b.anim = 'windup'; addTele({ type: 'ring', x: b.x, y: b.y, r: 420, r0: 190, delay: 0.6, dmg: 12 * m, owner: b, boom: true }); yield 0.6; b.anim = 'strike'; yield 0.3; }
        b.anim = 'tired'; yield 0.4;                             // 劍還卡在地裡
      } else if (r < (mt ? 0.82 : 0.62)) {   // 騎上戰馬後更常衝鋒，次數也更多
        if (mt) BFX.name(b, '夜騎衝鋒');
        for (let i = 0; i < 2 + ph + mt; i++) {
          b.mode = 'still'; b.facing = angTo(b, G.P); b.anim = 'windup';
          addTele({ type: 'line', x: b.x, y: b.y, ang: b.facing, len: 540, w: 76, delay: 0.55, owner: b, visual: true });
          yield 0.55; b.anim = 'strike'; b.mode = 'dir'; b.dx = Math.cos(b.facing); b.dy = Math.sin(b.facing); b.dspeed = mt ? 1500 : 1350; b.contact = (mt ? 14 : 12) * m; b.wallStop = true;
          yield 0.4; b.contact = 0; b.mode = 'still'; yield 0.18;
        }
      } else {
        b.mode = 'still'; b.anim = 'windup'; yield 0.5;          // 每一道鬼火都是揮劍甩出來的
        for (let v = 0; v < 3 + ph; v++) { const a0 = angTo(b, G.P); b.facing = a0; b.act = v % 2 ? 'back' : 'cast'; b.anim = 'strike'; b.pulse = G.t; for (let k = -3; k <= 3; k++) shoot(b, a0 + k * 0.2, 320, 7 * m, { color: '#b8ff7a' }); Sfx.play('cleave'); yield 0.2; if (v < 2 + ph) { b.act = v % 2 ? 'cast' : 'back'; b.anim = 'windup'; } yield 0.25; }
        if (ph) { b.anim = 'whirl'; for (let i = 0; i < 26; i++) { shoot(b, i * 0.52, 250, 8 * m, { color: '#e0ffb0' }); if (i % 2) yield 0.06; } b.anim = 'tired'; yield 0.3; }
      }
      b.anim = null; b.mode = 'chase'; yield 0.45;
    }
  },
  /* 凱思琳：巴羅爾的妻子，佛摩爾的預言王后。保持中距離擲標槍——她「看得見」你下一步會站在哪裡，所以瞄的是你要去的位置。
     標槍落地後毒爆；預言印記跟著主角走、最後半秒才定住；標槍雨一排排壓過來，每排只留一個缺口；貼太近會被槍桿掃開。
     血量歸零後揭下眼罩進入第二階段：標槍一次三支、印記定住後再炸外圈，並多一招繞著主角瞬移連擲的「命運之線」 */
  *cethlenn(b) {
    const m = b.dmgMul, room = G.room, VEN = '#8ef0a0', SEA = '#7fd8e8', FATE = '#c9a8ff'; yield b.phase ? 0.2 : 1.6; let sum = 0;
    const lead = t => { const P = G.P; return { x: clamp(P.x + P.vx * t, 50, room.W - 50), y: clamp(P.y + P.vy * t, 50, room.H - 50) }; };
    function* javelins(n, wind, ph) {
      for (let i = 0; i < n; i++) {
        const tg = lead(0.45), a = Math.atan2(tg.y - b.y, tg.x - b.x), offs = ph && i % 2 === 0 ? [-0.21, 0, 0.21] : [0], d = clamp(Math.hypot(tg.x - b.x, tg.y - b.y) + 50, 220, 720);
        b.mode = 'still'; b.facing = a; b.anim = 'windup';
        for (const o of offs) addTele({ type: 'line', x: b.x, y: b.y, ang: a + o, len: d, w: 26, delay: wind, owner: b, visual: true, color: VEN, quiet: o !== 0, act: 'throw' });
        yield wind; b.anim = 'strike'; b.pulse = G.t; Sfx.play('cleave');
        for (const o of offs) { shoot(b, a + o, 980, 13 * m, { kind: 'javelin', color: VEN, r: 10, life: d / 980 });
          const ex = clamp(b.x + Math.cos(a + o) * (d + b.r), 40, room.W - 40), ey = clamp(b.y + Math.sin(a + o) * (d + b.r), 40, room.H - 40); addTele({ type: 'circle', x: ex, y: ey, r: 76, delay: d / 980 + 0.4, dmg: 10 * m, color: VEN, boom: true, quiet: true }); BFX.stuckSpear(ex, ey, a + o, d / 980, 0.4); }   // 標槍插在地上，抖一下才毒爆
        yield 0.24;
      }
    }
    function* mark(ph) {                                          // 預言印記：跟著主角一秒，定住半秒後引爆
      b.mode = 'still'; b.anim = 'windup'; const t = addTele({ type: 'circle', x: G.P.x, y: G.P.y, r: 120, delay: 1.5, dmg: 15 * m, owner: b, color: FATE, boom: true, act: 'slam' }); BFX.drop(t, 'spear', { col: FATE });
      for (let i = 0; i < 20; i++) { t.x = G.P.x; t.y = G.P.y; yield 0.05; }
      yield 0.5; b.anim = 'strike';
      if (ph) { addTele({ type: 'ring', x: t.x, y: t.y, r: 300, r0: 115, delay: 0.5, dmg: 13 * m, owner: b, color: FATE, boom: true }); yield 0.5; }
      yield 0.25;
    }
    function* rain(ph) {                                          // 標槍雨：一排排往主角的方向壓過去，每排留一個缺口
      BFX.name(b, '標槍暴雨'); b.mode = 'still'; b.act = 'throw'; b.anim = 'windup'; const a = b.facing = angTo(b, G.P), px = -Math.sin(a), py = Math.cos(a); yield 0.32; b.anim = 'strike'; b.pulse = G.t; Sfx.play('cleave'); BFX.volleyUp(b, 6, SEA); yield 0.22; b.anim = 'roar'; foeRoar(b);   // 先把一整束標槍拋上天，再一排排落下來
      for (let r = 0; r < 3 + ph; r++) { const gap = randi(0, 4), cx = b.x + Math.cos(a) * (170 + r * 165), cy = b.y + Math.sin(a) * (170 + r * 165);
        for (let i = -2; i <= 2; i++) { if (i + 2 === gap) continue; const x = cx + px * i * 135, y = cy + py * i * 135; if (x < 30 || y < 30 || x > room.W - 30 || y > room.H - 30) continue; BFX.drop(addTele({ type: 'circle', x, y, r: 70, delay: 0.85, dmg: 12 * m, owner: b, color: SEA, boom: true, quiet: i !== -2 }), 'spear', { col: SEA, dx: -Math.cos(a) * 190 }); }
        yield 0.3; }
      yield 0.75;
    }
    for (;;) {
      const ph = b.phase;
      if (!ph && sum < 1 && b.hp < b.maxHp * 0.5) { sum++; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); summon('raider', b, 2, 240); Story.bark('cethlenn', SCRIPT.boss.cethlenn.mid, 'n'); yield 1; }
      b.mode = 'keep'; b.anim = null; yield rand(0.5, 1.0) * (ph ? 0.6 : 1);
      const opts = ph ? ['jav', 'mark', 'rain', 'fate'] : ['jav', 'mark', 'rain'];
      let a = dist(b, G.P) < 170 && b.last !== 'sweep' ? 'sweep' : pick(opts); if (a === b.last) a = pick(opts); b.last = a;
      if (a === 'sweep') {                                          // 槍桿橫掃，掃完往後跳開
        b.mode = 'still'; b.facing = angTo(b, G.P); b.anim = 'windup'; addTele({ type: 'cone', x: b.x, y: b.y, ang: b.facing, half: 1.4, r: 215, delay: 0.5, dmg: 14 * m, owner: b, color: SEA });
        yield 0.5; b.anim = 'strike'; Sfx.play('heavy'); b.kx -= Math.cos(b.facing) * 620; b.ky -= Math.sin(b.facing) * 620; yield 0.35;
      } else if (a === 'jav') yield* javelins(3 + ph, ph ? 0.42 : 0.55, ph);
      else if (a === 'mark') yield* mark(ph);
      else if (a === 'rain') yield* rain(ph);
      else {                                                        // 命運之線：繞著主角瞬移三次，每次現身就擲一支
        BFX.name(b, '命運之線'); for (let i = 0; i < 3; i++) { b.mode = 'still'; b.anim = 'vanish'; b.inv = 9; const an = rand(TAU), nx = clamp(G.P.x + Math.cos(an) * 290, 60, room.W - 60), ny = clamp(G.P.y + Math.sin(an) * 290, 60, room.H - 60); BFX.morph('mist', b.x, b.y, nx, ny, 0.5); yield 0.32; blinkTo(b, nx, ny); b.inv = 0; yield* javelins(1, 0.4, 0); }
      }
    }
  },
  /* 貝武夫：貼身纏鬥、不召喚幫手的老王。持劍時：步步進逼的三連斬、盾衝、躍起重劈；
     血量過半時劍身折斷，改為空手——擒抱三連撲、捶地的三圈震波、擲石，移動與出手都更快 */
  *beowulf(b) {
    const m = b.dmgMul, room = G.room, STEEL = '#bcd6ff', GOLD = '#ffd76a'; yield 1.4; let broke = false;
    function* rush(n, wind, speed, dmg, len) {                    // 直線衝撞：持劍時是盾衝，空手時是擒抱
      for (let i = 0; i < n; i++) {
        b.mode = 'still'; b.facing = angTo(b, G.P); b.anim = 'windup'; addTele({ type: 'line', x: b.x, y: b.y, ang: b.facing, len, w: 84, delay: wind, owner: b, visual: true });
        yield wind; b.anim = 'strike'; b.mode = 'dir'; b.dx = Math.cos(b.facing); b.dy = Math.sin(b.facing); b.dspeed = speed; b.contact = dmg * m; b.wallStop = true;
        yield len / speed; b.contact = 0; b.mode = 'still'; yield 0.16;
      }
    }
    function* leap(ph) {                                          // 躍起（空中無敵、越過立石），落在主角剛才的位置；空手時落地再震出一圈
      const P = G.P, tx = clamp(P.x, 80, room.W - 80), ty = clamp(P.y, 80, room.H - 80), dd = Math.hypot(tx - b.x, ty - b.y) || 1, dur = 0.6;
      b.mode = 'still'; b.facing = Math.atan2(ty - b.y, tx - b.x); b.anim = 'windup';
      addTele({ type: 'circle', x: tx, y: ty, r: 175, delay: 0.45 + dur, dmg: 17 * m, owner: b, color: STEEL, boom: true, act: 'dash', self: true }); BFX.name(b, ph ? '崩山跳砸' : '躍空重劈'); yield 0.45;
      b.jump = { t0: b.t, dur }; b.inv = dur; b.def.fly = true; b.anim = 'strike'; b.mode = 'dir'; b.dx = (tx - b.x) / dd; b.dy = (ty - b.y) / dd; b.dspeed = dd / dur; b.wallStop = false; b.contact = 0; yield dur;
      b.mode = 'still'; b.def.fly = false; b.jump = null; b.act = 'slam';
      if (ph) { addTele({ type: 'ring', x: b.x, y: b.y, r: 350, r0: 165, delay: 0.42, dmg: 13 * m, owner: b, color: GOLD, boom: true, act: 0 }); yield 0.42; }
      yield 0.3; b.anim = 'tired'; yield 0.35;                 // 單膝撐著，喘一口氣
    }
    for (;;) {
      const ph = b.hp < b.maxHp * 0.5 ? 1 : 0;
      if (ph && !broke) {                                         // 劍斷了：碎片四散，從此空手
        broke = true; b.phase = 1; flashScreen('#bcd6ff', 0.45, 0.5); boomFx(b.x, b.y, 240, '#bcd6ff'); b.mode = 'still'; b.anim = 'roar'; b.inv = 1.4; b.speed *= 1.2; foeRoar(b); Sfx.at('barbs', b, 1.3); shake(14); Story.bark('beowulf', SCRIPT.boss.beowulf.phase, 'a');
        for (let i = 0; i < 10; i++) shoot(b, i / 10 * TAU + 0.2, 300, 8 * m, { color: STEEL, r: 7 }); burst(b.x, b.y, 26, STEEL, { s1: 420 }); ringFx(b.x, b.y, 260, STEEL, 0.5, true); yield 1.4;
      }
      b.mode = 'chase'; b.anim = null; yield rand(0.45, 0.9) * (ph ? 0.65 : 1);
      const d = dist(b, G.P), r = Math.random();
      if (!ph) {
        if (d < 230 && r < 0.5) {                                   // 三連斬：每一刀都往前踏一步，第三刀範圍最大
          for (let i = 0; i < 3; i++) { const last = i === 2, dl = i ? 0.4 : 0.55; b.mode = 'still'; b.facing = angTo(b, G.P); b.anim = 'windup';
            addTele({ type: 'cone', x: b.x, y: b.y, ang: b.facing, half: last ? 1.3 : 0.9, r: last ? 255 : 215, delay: dl, dmg: (last ? 16 : 12) * m, owner: b, color: STEEL, act: last ? 'slam' : i ? 'back' : 'sweep' });   // 正手、反手上挑、最後躍起重劈
            yield dl; b.anim = 'strike'; b.kx += Math.cos(b.facing) * 380; b.ky += Math.sin(b.facing) * 380; if (last) { const E = BFX.elOf(b), fx = b.x + Math.cos(b.facing) * 90, fy = b.y + Math.sin(b.facing) * 90; BFX.slam(b); BFX.scar(fx, fy, E, { r: 130, dur: 3, hot: 1 }); BFX.debris(fx, fy, 16, E, 1, b.facing, 1.1); BFX.dustWave(fx, fy, 150, E); yield 0.3; b.anim = 'tired'; yield 0.3; } else yield 0.27; }
        } else if (r < 0.74) yield* rush(1, 0.6, 1250, 14, 480);      // 盾衝
        else yield* leap(0);                                          // 躍起重劈
      } else if (r < 0.42) yield* rush(3, 0.4, 1450, 15, 400);        // 擒抱三連撲
      else if (r < 0.7) {                                             // 捶地：身邊一圈，再往外擴兩圈震波
        b.mode = 'still';                                              // 每捶一下，震出一圈
        for (const [ro, ri, dl] of [[185, 0, 0.6], [335, 170, 0.42], [490, 320, 0.42]]) { b.anim = 'windup'; addTele(ri ? { type: 'ring', x: b.x, y: b.y, r: ro, r0: ri, delay: dl, dmg: 13 * m, owner: b, color: GOLD, boom: true } : { type: 'circle', x: b.x, y: b.y, r: ro, delay: dl, dmg: 15 * m, owner: b, color: GOLD, boom: true }); yield dl; b.anim = 'strike'; b.pulse = G.t; if (ri) { hitstop(0.03); G.kick.y += 6; } yield 0.13; }
        b.anim = 'tired'; yield 0.45;
      } else if (r < 0.86) {                                          // 擲石：彎腰從地上扳起巨石、舉過頭、砸過來；落地碎成四塊再炸一次
        const E = BFX.elOf(b); BFX.name(b, '拔石投擲'); b.mode = 'still'; b.facing = angTo(b, G.P); b.act = 'heave'; b.anim = 'windup'; BFX.lift(b, 0.98, 11, E); Sfx.at('boulder_lift', b); shake(4); yield 0.32; BFX.scar(b.x, b.y + 6, E, { r: 70, dur: 2.4 }); b.anim = 'strike'; Sfx.play('charge'); yield 0.48;
        b.act = 'throw'; b.anim = 'windup'; b.facing = angTo(b, G.P); yield 0.18; b.anim = 'strike'; b.pulse = G.t; Sfx.play('cleave');
        const P = G.P, tx = clamp(P.x + P.vx * 0.3, 70, room.W - 70), ty = clamp(P.y + P.vy * 0.3, 70, room.H - 70); lob(b, tx, ty, 0.72, '#b8a890', { z0: 214, h: 90, draw: BFX.boulderDraw(E, 11) });
        addTele({ type: 'circle', x: tx, y: ty, r: 128, delay: 0.72, dmg: 14 * m, owner: b, color: '#d8c8a8', boom: true, act: 0, onDone() {
          hitstop(0.04); G.kick.y += 7; Sfx.play('slam'); const a0 = rand(TAU); for (let i = 0; i < 4; i++) { const a = a0 + i / 4 * TAU, x = clamp(tx + Math.cos(a) * 185, 50, room.W - 50), y = clamp(ty + Math.sin(a) * 185, 50, room.H - 50); lob({ x: tx, y: ty }, x, y, 0.55, '#b8a890', { h: 130, draw: BFX.boulderDraw(E, 5) }); addTele({ type: 'circle', x, y, r: 74, delay: 0.55, dmg: 9 * m, color: '#d8c8a8', boom: true, quiet: true }); } } });
        yield 0.55; b.anim = 'tired'; yield 0.5;
      } else yield* leap(1);
      b.anim = null;
    }
  },
  /* 精靈女王烏娜：不近身，繞著主角飄。花瓣箭、沿地面竄來的荊棘、妖精環（先待在圈內、再衝出去）、蝶影瞬移後的螺旋彈幕；
     七成與三成血時召來弓手與白鹿；半血後翅膀轉為暮色，招式更密，並多一招橫掃全場的仙靈騎行 */
  *queen(b) {
    const m = b.dmgMul, room = G.room, PINK = '#ffb8e6', MINT = '#9ff5d0', GOLD = '#ffe08a', DUSK = '#c9a8ff'; yield 1.4; let sum = 0, woke = false;
    for (;;) {
      const ph = b.hp < b.maxHp * 0.5 ? 1 : 0; b.phase = ph;
      if (ph && !woke) { woke = true; b.mode = 'still'; b.anim = 'roar'; b.inv = 1.3; foeRoar(b); shake(8); flashScreen('#c9a8ff', 0.4, 0.5); boomFx(b.x, b.y, 240, '#c9a8ff'); Story.bark('queen', SCRIPT.boss.queen.phase, 'a'); ringFx(b.x, b.y, 320, DUSK, 0.7, true); burst(b.x, b.y, 30, DUSK, { s1: 380 }); yield 1.3; }
      if (sum < 2 && b.hp < b.maxHp * (sum ? 0.3 : 0.72)) { sum++; b.mode = 'still'; b.anim = 'roar'; summon(sum > 1 ? 'stag' : 'elf', b, 2, 230); if (sum === 1) Story.bark('queen', SCRIPT.boss.queen.mid, 'n'); yield 1; }
      b.mode = 'keep'; b.anim = null; yield rand(0.7, 1.3) * (ph ? 0.65 : 1);
      const opts = ph ? ['petals', 'thorns', 'ring', 'blink', 'rade'] : ['petals', 'thorns', 'ring', 'blink'];
      let a = pick(opts); if (a === b.last) a = pick(opts); b.last = a;
      if (a === 'petals') {                                           // 花瓣箭：預判走位的扇形連射
        b.mode = 'still'; b.anim = 'windup'; yield 0.4;
        for (let v = 0; v < 3 + ph; v++) { const a0 = leadAng(b, 330, 0.5), n = 2 + ph; b.facing = a0; b.anim = 'strike'; b.pulse = G.t; for (let k = -n; k <= n; k++) shoot(b, a0 + k * 0.17, 330 - Math.abs(k) * 14, 7 * m, { color: k % 2 ? PINK : MINT, r: 8 }); foeShot(b); yield 0.2; b.anim = 'windup'; yield 0.26; }
      } else if (a === 'thorns') {                                    // 荊棘：一路從她腳下竄向主角；暮色時分成三路
        b.mode = 'still'; b.act = 'slam'; b.anim = 'windup'; const a0 = b.facing = angTo(b, G.P), arms = ph ? [-0.42, 0, 0.42] : [0];   // 舉杖、往地上一頓，荊棘才從杖底竄出去
        for (let i = 1; i <= 8; i++) { for (const off of arms) { const tx = b.x + Math.cos(a0 + off) * i * 76, ty = b.y + Math.sin(a0 + off) * i * 76; if (tx < 40 || ty < 40 || tx > room.W - 40 || ty > room.H - 40) continue; addTele({ type: 'circle', x: tx, y: ty, r: 54, delay: 0.62, dmg: 10 * m, owner: b, color: '#7be08a', quiet: i > 1 || off !== 0, onDone() { burst(tx, ty, 5, '#8ef0a0', { s1: 220 }); } }); } yield 0.07; }
        b.anim = 'strike'; b.pulse = G.t; shake(6); G.kick.y += 4; Sfx.play('rumble'); BFX.dustWave(b.x, b.y, 110, BFX.elOf(b)); BFX.extra(b.x, b.y, 50, 14, BFX.elOf(b)); yield 0.95;
      } else if (a === 'ring') {                                      // 妖精環：先炸外圈（待在圈內才安全），再炸圈心（要衝出去）
        b.mode = 'still'; b.act = 'slam'; b.anim = 'windup'; const cx = G.P.x, cy = G.P.y; BFX.shrooms(cx, cy, 290, ph ? 2.3 : 1.7, 26); BFX.shrooms(cx, cy, 128, ph ? 2.3 : 1.7, 13);   // 地上先長出兩圈蘑菇
        addTele({ type: 'ring', x: cx, y: cy, r: 290, r0: 120, delay: 0.95, dmg: 11 * m, owner: b, color: GOLD, boom: true }); yield 0.95; b.anim = 'strike'; b.pulse = G.t;
        addTele({ type: 'circle', x: cx, y: cy, r: 135, delay: 0.62, dmg: 11 * m, owner: b, color: GOLD, boom: true }); yield 0.62;
        if (ph) { b.anim = 'windup'; addTele({ type: 'ring', x: cx, y: cy, r: 330, r0: 150, delay: 0.6, dmg: 11 * m, owner: b, color: DUSK, boom: true }); yield 0.6; b.anim = 'strike'; }
        yield 0.3;
      } else if (a === 'blink') {                                     // 蝶影：消失後出現在另一側，灑出螺旋彈幕
        const an = rand(TAU), nx = clamp(G.P.x + Math.cos(an) * 300, 70, room.W - 70), ny = clamp(G.P.y + Math.sin(an) * 300, 70, room.H - 70); b.mode = 'still'; b.anim = 'vanish'; b.inv = 9; BFX.morph('fly', b.x, b.y, nx, ny, 0.75); yield 0.5;   // 散成一群蝴蝶，飛過去再聚回來
        blinkTo(b, nx, ny); b.inv = 0; b.facing = angTo(b, G.P); b.anim = 'windup'; yield 0.4;
        const arms = 2 + ph, off = rand(TAU), sd = Math.random() < 0.5 ? 1 : -1; b.anim = 'strike';
        for (let i = 0; i < 14; i++) { for (let k = 0; k < arms; k++) shoot(b, off + sd * i * 0.3 + k * TAU / arms, 240, 7 * m, { color: i % 2 ? PINK : DUSK, r: 8 }); if (i % 3 === 0) foeShot(b); yield 0.07; }
      } else {                                                        // 仙靈騎行：女王退到場中央，一道道光從場外橫掃過主角所在的位置
        BFX.name(b, '仙靈騎行'); b.mode = 'still'; b.anim = 'vanish'; b.inv = 9; BFX.morph('fly', b.x, b.y, room.W / 2, room.H / 2, 0.75); yield 0.5; blinkTo(b, room.W / 2, room.H / 2); b.inv = 0; b.anim = 'roar'; foeRoar(b);
        for (let i = 0; i < 5; i++) { const P = G.P, an = rand(TAU), L = 1700; BFX.riders(addTele({ type: 'line', x: P.x - Math.cos(an) * L / 2, y: P.y - Math.sin(an) * L / 2, ang: an, len: L, w: 66, delay: 0.8, dmg: 12 * m, owner: b, beam: true, color: DUSK, quiet: i > 0 })); yield 0.36; }
        yield 0.8;
      }
    }
  },
  /* 三首火龍艾連．特雷亨：甩尾、追著人掃的火息、火球齊射、升空盤旋後俯衝；半血後三顆頭都醒來，招式更密 */
  *dragon(b) {
    const m = b.dmgMul, room = G.room, turn = (a, c, k) => { let d = (c - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + clamp(d, -k, k); }; yield 1.5; let woke = false;
    for (;;) {
      const ph = b.hp < b.maxHp * 0.5 ? 1 : 0; b.phase = ph;
      if (ph && !woke) { woke = true; b.mode = 'still'; b.anim = 'roar'; b.inv = 1.2; foeRoar(b); shake(12); flashScreen('#ff7a2a', 0.4, 0.5); boomFx(b.x, b.y, 260, '#ff7a2a'); Story.bark('cael', '另外兩顆頭也醒了——', 'a'); for (let i = 0; i < 12; i++) shoot(b, i / 12 * TAU, 230, 8 * m, { color: '#ff8a3c' }); yield 1.2; }
      b.mode = 'chase'; b.anim = null; b.breath = 0; yield rand(1.0, 1.8) * (ph ? 0.7 : 1);
      const r = Math.random(), d = dist(b, G.P);
      if (d < 230 && r < 0.3) {                                       // 甩尾：身邊一整圈
        b.mode = 'still'; b.facing = angTo(b, G.P); b.anim = 'windup'; const sd = Math.random() < 0.5 ? 1 : -1; BFX.tailSweep(b, addTele({ type: 'circle', x: b.x, y: b.y, r: 215, delay: 0.7, dmg: 14 * m, owner: b, color: '#ff7a2a' }), sd); yield 0.56;
        b.anim = 'strike'; const f0 = b.facing; b.facing = f0 + Math.PI; yield 0.18; b.facing = f0; yield 0.3; b.anim = 'tired'; yield 0.35;   // 身體跟著尾巴轉一圈
      } else if (r < 0.56) {                                          // 火息：先預警，再連噴數段，角度慢慢追著主角
        for (let k = 0; k < 1 + ph; k++) {
          b.mode = 'still'; b.facing = b.head = angTo(b, G.P); b.anim = 'windup';
          addTele({ type: 'cone', x: b.x, y: b.y, ang: b.facing, half: 0.42, r: 470, delay: 0.85, dmg: 12 * m, owner: b, color: '#ff7a2a' }); yield 0.85;
          b.anim = 'strike'; b.breath = 1; shake(6);
          for (let i = 0; i < 3 + ph; i++) { b.facing = b.head = turn(b.facing, angTo(b, G.P), 0.4); addTele({ type: 'cone', x: b.x, y: b.y, ang: b.facing, half: 0.36, r: 470, delay: 0.34, dmg: 9 * m, owner: b, color: '#ffb03a', quiet: true }); yield 0.34; }
          b.breath = 0; b.anim = 'tired'; yield 0.45;
        }
      } else if (r < 0.8) {                                           // 火球齊射：落地後留下熔岩
        b.mode = 'still'; b.anim = 'windup'; b.act = 'cast'; yield 0.45; b.anim = 'strike';
        for (let i = 0, n = 6 + ph * 3; i < n; i++) { b.pulse = G.t; b.facing = angTo(b, G.P);   // 每吐一顆，頭往後一頓
          const P = G.P, tx = clamp(P.x + (i ? rand(-260, 260) : 0), 60, room.W - 60), ty = clamp(P.y + (i ? rand(-260, 260) : 0), 60, room.H - 60);
          lob(b, tx, ty, 0.95); addTele({ type: 'circle', x: tx, y: ty, r: 84, delay: 0.95, dmg: 10 * m, color: '#ff7a2a', boom: true, quiet: true, onDone() { G.zones.push({ from: 'e', kind: 'lava', x: tx, y: ty, r: 72, dur: 4, t: 0, tick: 0.5, acc: 0 }); } });
          foeShot(b); yield 0.12;
        }
        b.anim = null; yield 0.5;
      } else {                                                        // 飛起俯衝：落點有紅圈，落地時向四周噴火星
        BFX.name(b, '盤旋俯衝'); yield* flyUp(b, 185); yield* flyCircle(b, ph ? 2.5 : 2.0, 235, ph); yield* flyDive(b, ph);
      }
    }
  },
  *crom(b) {
    const m = b.dmgMul, room = G.room; yield 1.5; let sum = 0;
    for (;;) {
      const ph = b.hp < b.maxHp * 0.5 ? 1 : 0;
      if (sum < 1 && ph) { sum++; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); shake(10); summon('hound', b, 4, 200); Story.bark('crom', SCRIPT.boss.crom.mid, 'a'); yield 1.2; }
      b.mode = 'serpent'; b.anim = null; b.orb = angDiff(b.head, angTo(b, G.P)) > 0 ? -1 : 1; b.sspeed = b.speed * (ph ? 1.4 : 1.1); yield rand(1.6, 2.6) * (ph ? 0.7 : 1);
      const r = Math.random();
      if (r < 0.36) {
        b.mode = 'still'; b.anim = 'windup'; yield 0.5;
        for (let i = 0, n = 5 + ph * 3; i < n; i++) {
          const P = G.P, tx = clamp(P.x + (i ? rand(-240, 240) : 0), 60, room.W - 60), ty = clamp(P.y + (i ? rand(-240, 240) : 0), 60, room.H - 60);
          lob(b, tx, ty, 1.0); b.pulse = G.t;
          addTele({ type: 'circle', x: tx, y: ty, r: 88, delay: 1.0, dmg: 10 * m, color: '#ff7a2a', boom: true, quiet: true, onDone() { G.zones.push({ from: 'e', kind: 'lava', x: tx, y: ty, r: 78, dur: 5, t: 0, tick: 0.5, acc: 0 }); } });
          foeShot(b); yield 0.13;
        }
        yield 0.5;
      } else if (r < 0.7) {
        for (let k = 0; k < 1 + ph; k++) {
          b.mode = 'still'; b.head = b.facing = angTo(b, G.P); b.anim = 'windup';
          addTele({ type: 'line', x: b.x, y: b.y, ang: b.facing, len: 800, w: 92, delay: 0.7, owner: b, visual: true });
          yield 0.7; b.anim = 'strike'; b.mode = 'dir'; b.dx = Math.cos(b.facing); b.dy = Math.sin(b.facing); b.dspeed = 1180; b.contact = 13 * m; b.wallStop = true; foeRoar(b);
          yield 0.68; b.contact = 0; b.mode = 'still'; yield 0.25;
        }
      } else {
        b.mode = 'still'; b.anim = 'windup'; yield 0.5;
        for (let v = 0; v < 4 + ph; v++) { const n = 14, off = v * 0.2; for (let i = 0; i < n; i++) shoot(b, off + i / n * TAU, 250 + v * 24, 7 * m, { color: '#ff9a3c', hold: 0.35, gap: 34 }); const la = leadAng(b, 430, 0.7); for (let k = -1; k <= 1; k++) shoot(b, la + k * 0.15, 430, 9 * m, { color: '#ffd76a' }); foeShot(b); yield 0.45; }
      }
    }
  },
  *balor(b) {
    const m = b.dmgMul, room = G.room; yield 1.7; let sum = 0;
    for (;;) {
      const ph = b.phase, P = G.P;
      if (!ph && sum < 1 && b.hp < b.maxHp * 0.55) { sum++; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); summon('sluagh', b, 2); summon('banshee', b, 1, 260); Story.bark('balor', SCRIPT.boss.balor.mid, 'a'); yield 1; }
      b.mode = 'chase'; b.anim = null; yield rand(0.35, 0.75) * (ph ? 0.6 : 1);
      const opts = ph ? ['thrust', 'spin', 'orbs', 'vanish', 'beams', 'rain'] : ['thrust', 'spin', 'orbs', 'vanish'];
      let a = pick(opts); if (a === b.last) a = pick(opts); if (a === 'spin' && dist(b, P) > 280) a = 'thrust'; b.last = a;
      if (a === 'thrust') {
        for (let i = 0; i < 2 + ph; i++) {
          b.mode = 'still'; b.facing = angTo(b, G.P); b.anim = 'windup'; const dl = ph ? 0.44 : 0.55;
          addTele({ type: 'line', x: b.x, y: b.y, ang: b.facing, len: 430, w: 86, delay: dl, dmg: 14 * m, owner: b, beam: true, color: '#ff7a3a' });
          yield dl; b.anim = 'strike'; b.kx += Math.cos(b.facing) * 620; b.ky += Math.sin(b.facing) * 620; yield 0.3;
        }
      } else if (a === 'spin') {
        b.mode = 'still'; b.anim = 'windup';
        addTele({ type: 'circle', x: b.x, y: b.y, r: 245, delay: 0.75, dmg: 15 * m, owner: b, boom: true, color: '#ff7a3a' });
        yield 0.75; b.anim = 'strike'; yield 0.25;
        if (ph) { b.anim = 'windup'; addTele({ type: 'ring', x: b.x, y: b.y, r: 470, r0: 215, delay: 0.6, dmg: 15 * m, owner: b, boom: true, color: '#ff7a3a' }); yield 0.6; b.anim = 'strike'; hitstop(0.04); G.kick.y += 8; yield 0.25; }
        b.anim = 'tired'; yield 0.45;
      } else if (a === 'orbs') {
        b.mode = 'still'; b.act = 'cast'; b.anim = 'windup'; Sfx.play('charge'); yield 0.45; const o0 = rand(TAU);
        for (let v = 0; v < 3 + ph; v++) { const n = 11 + ph * 2, off = o0 + (v % 2) * Math.PI / n; for (let i = 0; i < n; i++) shoot(b, off + i / n * TAU, 250, 6.5 * m, { color: '#ff7a3a', hold: 0.42, gap: 42 }); b.anim = 'strike'; b.pulse = G.t; foeShot(b); yield 0.24; b.anim = 'windup'; yield 0.26; }   // 相鄰兩圈固定錯開半格，看得出縫在哪
        b.anim = 'strike'; b.pulse = G.t; const la = leadAng(b, 420, 0.8); for (let k = -1 - ph; k <= 1 + ph; k++) shoot(b, la + k * 0.18, 410, 6.5 * m, { color: '#ffd76a' });
      } else if (a === 'vanish') {
        b.mode = 'still'; b.anim = 'vanish'; b.inv = 9; Sfx.play('glass'); const an = G.P.aim + Math.PI + rand(-0.5, 0.5), nx = clamp(G.P.x + Math.cos(an) * 120, 60, room.W - 60), ny = clamp(G.P.y + Math.sin(an) * 120, 60, room.H - 60); BFX.extra(b.x, b.y, 70, 16, BFX.elOf(b)); BFX.morph('glass', b.x, b.y, nx, ny, 0.62); yield 0.45;   // 碎成一地玻璃，從另一面鏡子裡走出來
        blinkTo(b, nx, ny); Sfx.play('glass');
        b.inv = 0; b.facing = angTo(b, G.P); b.anim = 'windup';
        addTele({ type: 'cone', x: b.x, y: b.y, ang: b.facing, half: 1.15, r: 170, delay: 0.6, dmg: 14 * m, owner: b, color: '#ff7a3a' });
        yield 0.6; b.anim = 'strike'; yield 0.3;
      } else if (a === 'beams') {
        BFX.name(b, '邪眼開闔'); b.mode = 'still'; b.anim = 'vanish'; b.inv = 9; Sfx.play('glass'); BFX.morph('glass', b.x, b.y, room.W / 2, room.H / 2, 0.6); yield 0.4; blinkTo(b, room.W / 2, room.H / 2); b.inv = 0; b.anim = 'roar'; foeRoar(b);
        b.lasers = { ang: rand(TAU), n: 4, warm: 1.1, t: 5.6, spin: (Math.random() < 0.5 ? 1 : -1) * 0.48, len: 900, w: 28, dmg: 8 * m };
        while (b.lasers && b.lasers.t > 0) { if (b.lasers.warm <= 0) { const off = rand(TAU); for (let i = 0; i < 5; i++) shoot(b, off + i / 5 * TAU, 165, 6.5 * m, { color: '#ff7a3a', hold: 0.35, gap: 36 }); } yield 1; }
        b.lasers = null;
      } else {
        BFX.name(b, '天火墜落'); b.mode = 'chase'; b.anim = 'roar'; foeRoar(b);
        for (let i = 0; i < 10; i++) {
          const tx = clamp(G.P.x + (i % 3 ? rand(-260, 260) : 0), 50, room.W - 50), ty = clamp(G.P.y + (i % 3 ? rand(-260, 260) : 0), 50, room.H - 50);
          BFX.drop(addTele({ type: 'circle', x: tx, y: ty, r: 96, delay: 0.85, dmg: 12 * m, color: '#ff7a3a', boom: true, quiet: i % 2 > 0 }), 'rock', { E: BFX.EL.dragon, dx: 160, r: 7 }); yield 0.16;
        }
        yield 0.5;
      }
    }
  }
};
const quakeAt = (b, r) => { const E = BFX.elOf(b); BFX.slam(b); BFX.scar(b.x, b.y, E, { r, dur: 3, hot: 1.4 }); BFX.debris(b.x, b.y, 16, E, 1); BFX.dustWave(b.x, b.y, r * 1.3, E); };   // 親手砸在自己腳下的那一擊
/* ===== 首領的額外招式：在原本的招式之間穿插（不連續同一招；標了 ph 的要血量過半或進入二階段後才會出） ===== */
const lineOfCircles = (x0, y0, ang, n, step, r, delay, gap, dmg, color, onDone) => { const room = G.room; for (let i = 1; i <= n; i++) { const x = x0 + Math.cos(ang) * i * step, y = y0 + Math.sin(ang) * i * step; if (x < 30 || y < 30 || x > room.W - 30 || y > room.H - 30) break; addTele({ type: 'circle', x, y, r, delay: delay + i * gap, dmg, color, boom: true, quiet: i > 1, onDone: onDone ? () => onDone(x, y) : null }); } };
const sweepAcross = (P, an, w, delay, dmg, color, owner, quiet) => { const L = 1800; return addTele({ type: 'line', x: P.x - Math.cos(an) * L / 2, y: P.y - Math.sin(an) * L / 2, ang: an, len: L, w, delay, dmg, owner, beam: true, color, quiet }); };
const BOSS_EXTRA = {
  dullahan: [
    { id: 'head', fn: function* (b, ph) { const m = b.dmgMul; for (let i = 0; i < 1 + ph; i++) { b.mode = 'still'; b.anim = 'windup'; const a = b.facing = angTo(b, G.P), L = 620; addTele({ type: 'line', x: b.x, y: b.y, ang: a, len: L, w: 60, delay: 0.55, dmg: 11 * m, owner: b, color: '#b8ff7a', act: 'throw' }); yield 0.45; b.anim = 'strike'; Sfx.play('cleave'); BFX.boomerang(b, { spr: PB.headSpr(), ang: a, len: L, out: 0.2, hang: 0.14, back: 0.36, spin: 22, trail: (x, y) => BFX.bit({ k: 'ember', x, y, z: 44, vz: rand(-20, 60), g: -30, dr: 1, s: 2, col: pick(['#4fd46a', '#8dff9a', '#e8ffd8']), l: 0.5, p: 1 }) }); yield 0.1; addTele({ type: 'line', x: b.x + Math.cos(a) * L, y: b.y + Math.sin(a) * L, ang: a + Math.PI, len: L, w: 60, delay: 0.5, dmg: 11 * m, owner: b, color: '#b8ff7a', quiet: true }); yield 0.6; } } },   // 擲出自己的頭顱，飛出去再飛回來
    { id: 'whip', fn: function* (b, ph) { const m = b.dmgMul; for (let i = 0; i < 2 + ph; i++) { b.mode = 'still'; const a = b.facing = angTo(b, G.P) + (i % 2 ? 0.35 : -0.35); b.anim = 'windup'; b.noSword = G.t + 1.2; BFX.whip(addTele({ type: 'cone', x: b.x, y: b.y, ang: a, half: 1.0, r: 330, delay: i ? 0.38 : 0.55, dmg: 12 * m, owner: b, color: '#d8ffb0' }), i % 2 ? -1 : 1); yield i ? 0.38 : 0.55; b.anim = 'strike'; Sfx.play('slash'); yield 0.2; } b.noSword = 0; } },   // 脊骨長鞭左右甩
    { id: 'names', fn: function* (b, ph) { const m = b.dmgMul; b.mode = 'still'; b.anim = 'roar'; notice('杜拉漢喊出了你的名字', '#b8ff7a'); for (let i = 0; i < 3 + ph; i++) { const t = addTele({ type: 'circle', x: G.P.x, y: G.P.y, r: 105, delay: 0.95, dmg: 12 * m, owner: b, color: '#b8ff7a', boom: true, quiet: i > 0 }); BFX.hand(t); for (let k = 0; k < 10; k++) { t.x = G.P.x; t.y = G.P.y; yield 0.05; } yield 0.25; } yield 0.4; } },   // 喊名字：圈跟著你，最後半秒定住
    { id: 'coach', ph: 1, fn: function* (b) { const m = b.dmgMul; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); for (let i = 0; i < 4; i++) { BFX.coach(sweepAcross(G.P, rand(-0.5, 0.5) + (i % 2 ? Math.PI : 0), 120, 1.0, 13 * m, '#5aa06a', b, i > 0)); yield 0.45; } yield 0.6; } }   // 無聲的死亡馬車從四面八方輾過
  ],
  queen: [
    { id: 'court', fn: function* (b, ph) { const m = b.dmgMul, P = G.P, n = 8 + ph * 4; b.mode = 'still'; b.anim = 'windup'; for (let i = 0; i < n; i++) { const a = i / n * TAU; addTele({ type: 'circle', x: P.x + Math.cos(a) * 230, y: P.y + Math.sin(a) * 230, r: 70, delay: 0.7 + i * 0.05, dmg: 10 * m, owner: b, color: '#ffb8e6', boom: true, quiet: i > 0 }); BFX.ghost('elf', P.x + Math.cos(a) * 230, P.y + Math.sin(a) * 230, 0.72 + i * 0.05, '#ffb8e6', { i, turn: 1, fps: 8, s: 1.2 }); } yield 0.9; b.anim = 'strike'; b.pulse = G.t; addTele({ type: 'circle', x: P.x, y: P.y, r: 150, delay: 0.55, dmg: 12 * m, owner: b, color: '#ffe08a', boom: true }); yield 0.7; } },   // 仙丘宮廷的圓舞：先炸一圈舞伴，再炸中心
    { id: 'glamour', fn: function* (b, ph) { const m = b.dmgMul; b.mode = 'still'; b.act = 'sweep'; b.anim = 'windup'; yield 0.35; for (let w = 0; w < 3 + ph; w++) { const a0 = b.facing = angTo(b, G.P); b.anim = 'strike'; b.act = w % 2 ? 'cast' : 'sweep'; b.pulse = G.t; for (let k = -4; k <= 4; k++) shoot(b, a0 + k * 0.22 + (w % 2) * 0.11, 170 + w * 30, 7 * m, { color: w % 2 ? '#9ff5d0' : '#ffb8e6', r: 9 }); foeShot(b); yield 0.18; b.anim = 'windup'; yield 0.14; } } },   // 幻術：一層層加快的扇形花雨
    { id: 'rings', ph: 1, fn: function* (b) { const m = b.dmgMul, room = G.room; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); for (let i = 0; i < 6; i++) { const x = clamp(G.P.x + rand(-260, 260), 80, room.W - 80), y = clamp(G.P.y + rand(-260, 260), 80, room.H - 80); addTele({ type: 'ring', x, y, r: 130, r0: 45, delay: 0.8, dmg: 11 * m, owner: b, color: '#c9a8ff', boom: true, quiet: i > 0 }); BFX.shrooms(x, y, 128, 0.95, 13); yield 0.22; } yield 0.6; } }   // 仲夏夜：滿地長出的蘑菇圈
  ],
  crom: [
    { id: 'tail', fn: function* (b, ph) { const m = b.dmgMul; b.mode = 'still'; b.anim = 'windup'; foeRoar(b); const pts = b.segs.slice().reverse(); pts.forEach((s, i) => addTele({ type: 'circle', x: s.x, y: s.y, r: s.r + 40, delay: 0.55 + i * 0.06, dmg: 11 * m, owner: b, color: '#ffd76a', boom: true, quiet: i > 0 })); yield 0.6 + pts.length * 0.06; b.anim = 'strike'; if (ph) nova(b, 18, 240, 8 * b.dmgMul, '#ffd76a'); yield 0.4; } },   // 從尾巴到頭一節節炸開
    { id: 'gold', fn: function* (b, ph) { const m = b.dmgMul, room = G.room; b.mode = 'still'; b.anim = 'roar'; for (let i = 0; i < 10 + ph * 4; i++) { const tx = rand(90, room.W - 90), ty = rand(90, room.H - 90); lob(b, tx, ty, 1.0, '#ffd76a'); addTele({ type: 'circle', x: tx, y: ty, r: 80, delay: 1.0, dmg: 10 * m, color: '#ffd76a', boom: true, quiet: i > 0 }); yield 0.08; } yield 0.6; } },   // 黃金祭品從天而降，撒滿全場
    { id: 'coil', fn: function* (b, ph) { const m = b.dmgMul, P = G.P; b.mode = 'still'; b.anim = 'windup'; const cx = P.x, cy = P.y, x0 = b.x, y0 = b.y, a0 = Math.atan2(y0 - cy, x0 - cx), sd = b.orb || 1, room = G.room; addTele({ type: 'ring', x: cx, y: cy, r: 300, r0: 150, delay: 1.0, dmg: 12 * m, owner: b, color: '#ff9a3c', boom: true });
      for (let g = 0; g < 1; g += G.dt) { const a = a0 + sd * g * g * 4.4, k = Math.min(1, g / 0.3), R = lerp(Math.hypot(x0 - cx, y0 - cy), 225, k * k * (3 - 2 * k)); b.x = clamp(cx + Math.cos(a) * R, 40, room.W - 40); b.y = clamp(cy + Math.sin(a) * R, 40, room.H - 40); b.head = a + sd * Math.PI / 2; yield 0; }   // 身體沿著預警圈盤過去（盤身時碰到不會受傷，傷害只算圈圈）
      b.anim = 'strike'; addTele({ type: 'circle', x: cx, y: cy, r: 160, delay: 0.5, dmg: 13 * m, owner: b, color: '#ff9a3c', boom: true }); if (ph) { yield 0.5; addTele({ type: 'ring', x: cx, y: cy, r: 430, r0: 280, delay: 0.5, dmg: 12 * m, owner: b, color: '#ff9a3c', boom: true, quiet: true }); } yield 0.7; } },   // 盤身絞殺：外圈→中心（→更外圈）
    { id: 'burrow', ph: 1, fn: function* (b) { const m = b.dmgMul, dirt = (x, y, n) => burst(x, y, n, '#8a5a36', { s1: 230, g: 620, vz1: 330, glow: false }); for (let i = 0; i < 3; i++) { b.mode = 'still'; b.anim = 'vanish'; b.inv = 9; Sfx.play('heavy'); for (const s of [b].concat(b.segs)) { dirt(s.x, s.y, 5); yield 0.03; } const P = G.P; addTele({ type: 'circle', x: P.x, y: P.y, r: 140, delay: 0.85, dmg: 14 * m, owner: b, color: '#ff7a2a', boom: true }); yield 0.85; blinkTo(b, P.x, P.y); const w0 = rand(TAU); b.segs.forEach((s, i) => { const R = 32 + i * 5.5, w = w0 + i * 0.62; s.x = clamp(b.x + Math.cos(w) * R, 30, G.room.W - 30); s.y = clamp(b.y + Math.sin(w) * R, 30, G.room.H - 30); });   /* 盤著身子竄出來 */ b.inv = 0; b.anim = 'strike'; dirt(b.x, b.y, 26); shake(10); nova(b, 12, 250, 8 * m, '#ff9a3c', rand(TAU)); yield 0.45; } } }   // 鑽進地底，從腳下竄出三次
  ],
  dragon: [
    { id: 'gust', fn: function* (b, ph) { const m = b.dmgMul; b.mode = 'still'; for (const [ro, ri] of [[210, 0], [380, 200], [550, 370]].slice(0, 2 + ph)) { b.anim = 'windup'; addTele(ri ? { type: 'ring', x: b.x, y: b.y, r: ro, r0: ri, delay: 0.52, dmg: 11 * m, owner: b, color: '#ffb03a', boom: true, act: 'flap' } : { type: 'circle', x: b.x, y: b.y, r: ro, delay: 0.52, dmg: 12 * m, owner: b, color: '#ffb03a', boom: true, act: 'flap' }); yield 0.52; b.anim = 'strike'; b.pulse = G.t; BFX.flap(b, 1.6); yield 0.15; } yield 0.3; } },   // 每振一次翅，就颳出一圈熱風
    { id: 'firewall', fn: function* (b, ph) { const m = b.dmgMul, P = G.P, room = G.room, cx = P.x, cy = P.y, a = angTo(b, P) + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2, at = k => ({ x: cx + Math.cos(a) * k * 85, y: cy + Math.sin(a) * k * 85 }); b.mode = 'still'; b.act = 'cast'; b.anim = 'windup'; b.facing = b.head = angTo(b, at(-7));
      for (let i = -7; i <= 7; i++) { const q = at(i); if (q.x < 30 || q.y < 30 || q.x > room.W - 30 || q.y > room.H - 30) continue; addTele({ type: 'circle', x: q.x, y: q.y, r: 62, delay: 0.95 + (i + 7) * 0.05, dmg: 11 * m, owner: b, color: '#ff7a2a', boom: true, quiet: i > -7, act: 0, snd: (i + 7) % 4 ? '' : 'flame', onDone: () => G.zones.push({ from: 'e', kind: 'lava', x: q.x, y: q.y, r: 52, dur: 3.5, t: 0, tick: 0.5, acc: 0 }) }); }
      yield 0.85; b.anim = 'strike'; b.breath = 1; shake(6); for (let g = 0; g < 0.8; g += G.dt) { b.facing = b.head = angTo(b, at(-7 + g / 0.8 * 14)); yield 0; } b.breath = 0; b.anim = 'tired'; yield 0.45; } },   // 吸一口氣，頭從一邊掃到另一邊，火牆跟著燒過去
    { id: 'triple', ph: 1, fn: function* (b) { const m = b.dmgMul; b.mode = 'still'; b.anim = 'windup'; const a0 = b.facing = angTo(b, G.P); for (const o of [-0.75, 0, 0.75]) addTele({ type: 'cone', x: b.x, y: b.y, ang: a0 + o, half: 0.3, r: 520, delay: 0.85, dmg: 13 * m, owner: b, color: '#ff7a2a', quiet: o !== 0 }); yield 0.85; b.anim = 'strike'; b.breath = 3; shake(8); yield 0.35; b.breath = 0; b.anim = 'windup'; for (const o of [-0.37, 0.37]) addTele({ type: 'cone', x: b.x, y: b.y, ang: a0 + o, half: 0.3, r: 520, delay: 0.5, dmg: 12 * m, owner: b, color: '#ffb03a', quiet: true }); yield 0.5; b.anim = 'strike'; b.breath = 2; yield 0.4; b.breath = 0; b.anim = 'tired'; yield 0.4; } },   // 三顆頭同時往三個方向噴火，再補兩道縫
    { id: 'meteor', ph: 1, fn: function* (b) { const m = b.dmgMul, room = G.room; yield* flyUp(b, 190); let an = rand(-0.4, 0.4) + (b.x > G.P.x ? Math.PI : 0);
      for (let n = 0; n < 2; n++) { const P = G.P, sx = P.x - Math.cos(an) * 470, sy = P.y - Math.sin(an) * 470, x0 = b.x, y0 = b.y; b.anim = 'fly'; for (let g = 0; g < 0.7; g += G.dt) { const k = g / 0.7, e = k * k * (3 - 2 * k), nx = lerp(x0, sx, e), ny = lerp(y0, sy, e) - Math.sin(k * Math.PI) * 90; b.facing = Math.atan2(ny - b.y, nx - b.x); b.x = nx; b.y = ny; yield 0; }   // 先繞到遠處
        Sfx.play('screech'); let dp = 0; b.flapR = 4; for (let g = 0; g < 1.25; g += G.dt) { b.facing = an; b.x += Math.cos(an) * 760 * G.dt; b.y += Math.sin(an) * 760 * G.dt; dp -= G.dt; if (dp <= 0) { dp = 0.13; if (b.x > 0 && b.y > 0 && b.x < room.W && b.y < room.H) flyBomb(b, 12 * m, 88); } yield 0; } b.flapR = 8; an += Math.PI + rand(-0.7, 0.7); }   // 再直直飛過你頭頂，一路投彈
      const x0 = b.x, y0 = b.y, tx = clamp(G.P.x + rand(-160, 160), 140, room.W - 140), ty = clamp(G.P.y - 200, 140, room.H - 140); for (let g = 0; g < 0.6; g += G.dt) { const k = g / 0.6, e = k * k * (3 - 2 * k), nx = lerp(x0, tx, e), ny = lerp(y0, ty, e); b.facing = Math.atan2(ny - b.y, nx - b.x); b.x = nx; b.y = ny; yield 0; } yield* flyLand(b); } }   // 低空轟炸：來回兩趟
  ],
  beowulf: [
    { id: 'grendel', fn: function* (b, ph) { const m = b.dmgMul; for (let i = 0; i < 1 + ph; i++) { const P = G.P, tx = P.x, ty = P.y; b.mode = 'still'; b.facing = angTo(b, P); b.anim = 'windup'; addTele({ type: 'circle', x: tx, y: ty, r: 95, delay: 0.62, dmg: 15 * m, owner: b, color: '#ffd76a', boom: true, act: b.phase ? 'grab' : 'dash' }); yield 0.36; const gx = tx - Math.cos(b.facing) * 62, gy = ty - Math.sin(b.facing) * 62, d = Math.hypot(gx - b.x, gy - b.y) || 1, T = 0.26; b.jump = { t0: b.t, dur: T }; b.def.fly = true; b.anim = 'strike'; b.mode = 'dir'; b.dx = (gx - b.x) / d; b.dy = (gy - b.y) / d; b.dspeed = d / T; b.wallStop = false; b.contact = 0; Sfx.play('whoosh'); yield T; b.mode = 'still'; b.def.fly = false; b.jump = null; b.pulse = G.t; hitstop(0.045); G.kick.y += 6; Sfx.play('slam'); yield 0.3; b.anim = 'tired'; yield 0.25; } } },   // 整個人撲上來一把抓住——扯下葛倫戴爾手臂的那一抓
    { id: 'hrunting', ok: b => !b.phase, fn: function* (b, ph) { const m = b.dmgMul; b.mode = 'still'; b.anim = 'windup'; const a = b.facing = angTo(b, G.P), L = 640; addTele({ type: 'line', x: b.x, y: b.y, ang: a, len: L, w: 66, delay: 0.6, dmg: 13 * m, owner: b, color: '#bcd6ff', act: 'throw' }); yield 0.5; b.anim = 'strike'; Sfx.play('cleave'); BFX.boomerang(b, { spr: PB.wep.GSWORD, ang: a, len: L, out: 0.2, hang: 0.14, back: 0.4, spin: 30, trail: (x, y) => BFX.bit({ k: 'ember', x, y, z: 44, vz: 0, g: 0, dr: 1, s: 1, col: pick(['#bcd6ff', '#ffffff', '#ffd76a']), l: 0.4, p: 1 }) }); yield 0.1; addTele({ type: 'line', x: b.x + Math.cos(a) * L, y: b.y + Math.sin(a) * L, ang: a + Math.PI, len: L, w: 66, delay: 0.5, dmg: 13 * m, owner: b, color: '#bcd6ff', quiet: true }); yield 0.7; } },   // 擲出名劍赫倫汀，飛出去再轉回手上
    { id: 'warcry', fn: function* (b, ph) { const m = b.dmgMul; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); shake(8); for (const [ro, ri] of [[200, 0], [360, 190]]) { addTele(ri ? { type: 'ring', x: b.x, y: b.y, r: ro, r0: ri, delay: 0.5, dmg: 11 * m, owner: b, color: '#ffd76a', boom: true } : { type: 'circle', x: b.x, y: b.y, r: ro, delay: 0.5, dmg: 12 * m, owner: b, color: '#ffd76a', boom: true }); yield 0.33; } b.speed *= 1.25; after(4, () => { b.speed /= 1.25; }); yield 0.4; } },   // 戰吼：震開身邊，之後幾秒跑得更快
    { id: 'fissure', ph: 1, fn: function* (b) { const m = b.dmgMul; b.mode = 'still'; b.act = 'slam'; b.anim = 'windup'; Sfx.play('charge'); yield 0.5; b.anim = 'strike'; yield 0.07; quakeAt(b, 120); const a0 = angTo(b, G.P); for (const o of [-0.5, 0, 0.5]) lineOfCircles(b.x, b.y, a0 + o, 8, 80, 56, 0.35, 0.06, 12 * m, '#ffd76a'); yield 0.5; b.anim = 'tired'; yield 0.6; } }   // 一拳捶裂大地，三道裂縫往你竄過來
  ],
  balor: [
    { id: 'gaze', fn: function* (b, ph) { const m = b.dmgMul; b.mode = 'still'; b.anim = 'windup'; const a0 = angTo(b, G.P), sd = Math.random() < 0.5 ? 1 : -1, n = 5 + ph * 2; for (let i = 0; i < n; i++) { addTele({ type: 'line', x: b.x, y: b.y, ang: a0 + sd * (i - (n - 1) / 2) * 0.22, len: 900, w: 46, delay: 0.75, dmg: 12 * m, owner: b, beam: true, color: '#ff5a1a', quiet: i > 0, act: 'cast', prop: true }); if (!i) BFX.gazeBeam(b, a0 - sd * (n - 1) / 2 * 0.22, sd * 0.22, n, 0.12, 0.75, '#ff5a1a'); yield 0.12; } yield Math.max(0.01, 0.75 - n * 0.12); b.anim = 'strike'; yield n * 0.12 + 0.2; } },   // 邪眼的目光一路掃過去
    { id: 'shards', fn: function* (b, ph) { const m = b.dmgMul; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); const g0 = angTo(b, G.P) + pick([-0.7, 0.7]); for (let w = 0; w < 2 + ph; w++) { for (let i = 0; i < 20; i++) { const a = g0 + w * 0.45 + i / 20 * TAU; if (i < 2 || i > 18) continue; shoot(b, a, 110 + w * 70, 7 * m, { color: '#bfe8ff', r: 8, hold: 0.5, gap: 48 }); } yield 0.5; } yield 0.4; } },   // 玻璃塔的碎片一層層飛散，慢的在前、快的在後
    { id: 'quake', fn: function* (b, ph) { const m = b.dmgMul; b.mode = 'still'; b.act = 'slam'; b.anim = 'windup'; Sfx.play('charge'); yield 0.52; b.anim = 'strike'; yield 0.08; quakeAt(b, 150); const a0 = angTo(b, G.P), k = 3 + ph * 2; for (let i = 0; i < k; i++) lineOfCircles(b.x, b.y, a0 + i / k * TAU, 7, 85, 60, 0.3, 0.07, 12 * m, '#ff7a3a'); yield 0.6; b.anim = 'tired'; yield 0.55; } },   // 巨足一踏，裂縫往四面竄
    { id: 'tide', ph: 1, fn: function* (b) { const m = b.dmgMul; b.mode = 'still'; b.anim = 'roar'; foeRoar(b); const a = rand(TAU); for (let i = 0; i < 3; i++) { BFX.tide(sweepAcross(G.P, a + i * Math.PI / 3, 170, 1.0, 13 * m, '#7fd8e8', b, i > 0)); yield 0.5; } yield 0.7; } }   // 海潮從三個方向沖上塔頂
  ],
  cethlenn: [
    { id: 'prophecy', fn: function* (b, ph) { const m = b.dmgMul, P = G.P, room = G.room; b.mode = 'still'; b.anim = 'roar'; notice('她已經看見你要去哪裡了', '#8fe6d6'); for (let i = 1; i <= 3 + ph; i++) { const x = clamp(P.x + P.vx * 0.45 * i, 50, room.W - 50), y = clamp(P.y + P.vy * 0.45 * i, 50, room.H - 50); BFX.drop(addTele({ type: 'circle', x, y, r: 105, delay: 0.7 + i * 0.25, dmg: 13 * m, owner: b, color: '#c9a8ff', boom: true, quiet: i > 1 }), 'spear', { col: '#c9a8ff' }); BFX.ghost('cael', x, y, 0.7 + i * 0.25, '#c9a8ff', { i }); }   /* 她看見的那個「接下來的你」就站在那裡 */ yield 1.4 + ph * 0.25; } },   // 預言：炸在你接下來會走到的每一個位置
    { id: 'spearring', fn: function* (b, ph) { const m = b.dmgMul, P = G.P, n = 8 + ph * 4; b.mode = 'still'; b.anim = 'windup'; for (let i = 0; i < n; i++) { const a = i / n * TAU, sx = P.x + Math.cos(a) * 420, sy = P.y + Math.sin(a) * 420; addTele({ type: 'line', x: sx, y: sy, ang: a + Math.PI, len: 400, w: 26, delay: 0.85 + (i % 2) * 0.3, dmg: 11 * m, owner: b, color: '#8ef0a0', quiet: i > 0 }); BFX.aimSpear(G.teles[G.teles.length - 1]); } yield 0.9; b.anim = 'strike'; foeShot(b); yield 0.6; } },   // 標槍從四面八方朝你插下，一半先、一半後
    { id: 'venom', fn: function* (b, ph) { const m = b.dmgMul, room = G.room; b.mode = 'still'; b.anim = 'windup'; b.act = 'cast'; yield 0.35; b.anim = 'strike'; for (let i = 0; i < 4 + ph * 2; i++) { b.pulse = G.t; const tx = clamp(G.P.x + rand(-220, 220), 60, room.W - 60), ty = clamp(G.P.y + rand(-220, 220), 60, room.H - 60); lob(b, tx, ty, 0.85, '#8ef0a0'); addTele({ type: 'circle', x: tx, y: ty, r: 85, delay: 0.85, dmg: 9 * m, color: '#8ef0a0', boom: true, quiet: i > 0, onDone() { G.zones.push({ from: 'e', kind: 'bog', x: tx, y: ty, r: 90, dur: 6, t: 0, tick: 1, acc: 0, color: '#8ef0a0' }); } }); yield 0.15; } yield 0.5; } }   // 毒囊：落地留下讓人變慢的毒沼
  ]
};
/* 每招專屬的起手聲（沒寫的用一般起手聲） */
const MOVE_SND = { names: 'namecall', coach: 'coach', court: 'fairy', rings: 'mushroom', gold: 'goldrain', coil: 'serpent', grendel: 'grunt', warcry: 'mancry', shards: 'glasswalk', prophecy: 'fate', spearring: 'chant', venom: 'gurgle', head: 'ghostlaugh', quake: 'giant', tide: 'chant', firewall: 'inhale', triple: 'inhale' };
const MOVE_NAME = { head: '斷首飛擲', whip: '脊骨長鞭', names: '喚名之咒', coach: '死亡馬車', court: '仙丘圓舞', glamour: '幻花亂舞', rings: '仲夏夜環', tail: '蛇尾連爆', gold: '黃金祭品', coil: '盤身絞殺', burrow: '地底突襲', gust: '熾翼熱風', firewall: '橫焰火牆', triple: '三首齊焚', meteor: '低空轟炸', grendel: '葛倫戴爾之握', hrunting: '赫倫汀飛擲', warcry: '耶阿特戰吼', fissure: '裂地重拳', gaze: '邪眼掃視', shards: '玻璃碎雨', quake: '巨人踏地', tide: '托里海潮', prophecy: '預見之死', spearring: '千槍圍獵', venom: '毒囊齊放' };
function* withExtras(b, base) {                             // 原本的招式照常進行；每隔幾秒、在兩招之間的空檔插進一招額外招式
  let next = b.t + rand(3, 4.5);
  for (;;) {
    const X = BOSS_EXTRA[b.kind];
    if (X && b.t >= next && !b.anim && !b.lasers && !b.jump && !b.breath && (b.mode === 'chase' || b.mode === 'keep' || b.mode === 'serpent') && b.state === 'active' && !b.dead) {
      const ph = b.phase || b.hp < b.maxHp * 0.5 ? 1 : 0, list = X.filter(x => (!x.ph || ph) && (!x.ok || x.ok(b)) && x.id !== b.lastX);
      if (list.length) { const mv = pick(list), mode = b.mode; b.lastX = mv.id; BFX.name(b, MOVE_NAME[mv.id]); if (MOVE_SND[mv.id]) Sfx.at(MOVE_SND[mv.id], b, 1.1); yield* mv.fn(b, ph); b.anim = null; b.contact = 0; b.breath = 0; if (!b.dead) b.mode = mode; }
      next = b.t + rand(3, 4.5) * (ph ? 0.75 : 1);
    }
    const r = base.next(); if (r.done) return; yield r.value;
  }
}
const BOSS_BASE = Object.assign({}, BOSS_AI);
for (const k in BOSS_BASE) BOSS_AI[k] = function* (b) { yield* withExtras(b, BOSS_BASE[k](b)); };
function cethPhase2(b) {                                    // 凱思琳血量歸零：揭下眼罩，補滿八成血，進入第二階段
  if (b.phase) return false;
  b.phase = 1; b.maxHp = Math.round(b.maxHp * 0.8); b.hp = b.maxHp; b.inv = 2.3; b.contact = 0; b.mode = 'still'; b.anim = 'roar'; b.keep = 215;
  cancelTeles(b); G.projs = G.projs.filter(p => p.from !== 'e');
  for (const o of G.enemies) if (o !== b && !o.dead) { o.dead = true; burst(o.x, o.y, 10, '#c9a8ff'); }
  b.script = BOSS_AI.cethlenn(b); b.wait = 0.9; b.speed *= 1.15;
  banner('揭下眼罩', '凱思琳．第二階段', '#c9a8ff', 2.6); Story.bark('cethlenn', SCRIPT.boss.cethlenn.phase, 'a'); foeRoar(b); shake(16); G.slowT = 0.8;
  ringFx(b.x, b.y, 400, '#c9a8ff', 0.7, true); burst(b.x, b.y, 44, '#c9a8ff', { s1: 440, l1: 1.1 }); flashScreen('#c9a8ff', 0.45, 0.5); boomFx(b.x, b.y, 260, '#c9a8ff');
  return true;
}
function balorPhase2(b) {
  if (b.phase) return false;
  b.phase = 1; b.maxHp = Math.round(b.maxHp * 0.85); b.hp = b.maxHp; b.inv = 2.4; b.lasers = null; b.contact = 0; b.mode = 'still'; b.anim = 'roar';
  cancelTeles(b); G.projs = G.projs.filter(p => p.from !== 'e');
  for (const o of G.enemies) if (o !== b && !o.dead) { o.dead = true; burst(o.x, o.y, 10, '#ff7a3a'); }
  b.script = BOSS_AI.balor(b); b.wait = 0.8; b.speed *= 1.15;
  banner('邪眼睜開', '巴羅爾．第二階段', '#ff5a1a', 2.6); Story.bark('balor', SCRIPT.boss.balor.phase, 'o'); foeRoar(b); shake(18); G.slowT = 0.8;
  ringFx(b.x, b.y, 420, '#ff7a3a', 0.7, true); burst(b.x, b.y, 50, '#ff7a3a', { s1: 460, l1: 1.1 }); flashScreen('#ff7a3a', 0.45, 0.5); boomFx(b.x, b.y, 280, '#ff7a3a');
  return true;
}

/* ===== 敵人更新 ===== */
function updateEnemies(dt) {
  const P = G.P, room = G.room;
  for (const e of G.enemies) {
    if (e.dead) continue;
    e.t += dt; e.flash -= dt; e.hpShow -= dt; e.poiseT -= dt; e.slamT -= dt; if (e.hitT > 0) e.hitT -= dt;
    if (e.passive) { e.facing = angTo(e, e.lookAt && !e.lookAt.dead ? e.lookAt : P); e.alpha = 1; continue; }   // 和平的 NPC：不行動，只看著主角
    if (e.state === 'spawn') { e.st -= dt; if (e.st <= 0) { e.state = 'active'; burst(e.x, e.y, 10, e.boss ? '#ff5a4a' : '#9fffd8'); } continue; }
    if (e.inv > 0 && e.inv < 5) e.inv -= dt;
    e.alpha = lerp(e.alpha, e.anim === 'vanish' ? 0 : 1, Math.min(1, dt * 9));
    if (e.chillT > 0) { e.chillT -= dt; if (e.chillT <= 0) e.chill = 0; }
    if (e.doom) { e.doom.t -= dt; if (e.doom.t <= 0) { const d = e.doom.dmg; e.doom = null; G.slashes.push({ x: e.x, y: e.y, ang: rand(TAU), range: 60, arc: TAU, t: 0, dur: 0.25, color: GODS.morrigan.color, dir: 1 }); damageEnemy(e, d, { color: GODS.morrigan.color }); if (e.dead) continue; } }
    const slow = 1 - e.chill * 0.05 * (e.boss ? 0.5 : 1);
    let vx = 0, vy = 0;
    if (e.stun > 0) { e.stun -= dt; if (e.stun <= 0 && e.anim === 'hurt') e.anim = null; }
    else {
      e.wait -= dt * (e.boss ? 1 : slow);
      for (let g = 0; e.wait <= 0 && e.script && g < 12; g++) {
        const r = e.script.next(); if (r.done) { e.script = null; break; }
        if (!(r.value > 0)) { e.wait = 0.0001; break; } e.wait += r.value;
      }
      if (e.dead) continue;
      const sp = e.speed * slow * (e.def.fly || e.boss ? 1 : hazSlow(e));
      if (e.mode === 'chase') { const a = navAng(e); e.facing = angTo(e, P); if (dist(e, P) > e.r + P.r + 4) { vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; } }
      else if (e.mode === 'keep') {
        if (!e.def.fly && !e.boss && dist(e, P) > 120 && !seesPlayer(e, true)) { const a = navAng(e); e.facing = angTo(e, P); vx = Math.cos(a) * sp * 0.8; vy = Math.sin(a) * sp * 0.8; }   // 被柱子擋住視線就先繞出來
        else {
        const dd = dist(e, P), a = angTo(e, P), f = dd < e.keep - 60 ? -1 : dd > e.keep + 60 ? 1 : 0, sa = a + Math.PI / 2 * e.strafe;
        vx = Math.cos(a) * sp * f + Math.cos(sa) * sp * 0.55; vy = Math.sin(a) * sp * f + Math.sin(sa) * sp * 0.55; e.facing = a;
        if (Math.random() < dt * 0.35) e.strafe *= -1; }
      } else if (e.mode === 'dir') { vx = e.dx * e.dspeed; vy = e.dy * e.dspeed; if (e.segs) e.head = Math.atan2(e.dy, e.dx); }
      else if (e.mode === 'serpent') {
        const dp = dist(e, P), want = angTo(e, P) + Math.sin(e.t * 3) * 0.7 + (dp < 290 ? (e.orb || 1) * 1.35 * Math.min(1, (290 - dp) / 90) : 0);   /* 靠近了就繞著玩家游，不直直輾過去 */ e.head += clamp(angDiff(e.head, want), -2.2 * dt, 2.2 * dt);
        vx = Math.cos(e.head) * e.sspeed; vy = Math.sin(e.head) * e.sspeed; e.facing = e.head;
      }
    }
    e.moving = !!(vx || vy); foeSounds(e);
    e.x += (vx + e.kx) * dt; e.y += (vy + e.ky) * dt; const fr = Math.exp(-7 * dt); e.kx *= fr; e.ky *= fr;
    const wall = (e.z || 0) > 20 ? false : collideRoom(e, e.def.fly || e.boss && e.segs);   /* 飛在天上不受牆與立石影響 */ if (e.dead) continue;   // 掉進深淵
    if (wall) {
      if (e.slamT > 0 && Math.hypot(e.kx, e.ky) > 150) { e.slamT = 0; e.kx = e.ky = 0; damageEnemy(e, 10 + bv('ma_slam'), { color: GODS.manannan.color }); burst(e.x, e.y, 8, '#9fe4ff'); shake(4); if (e.dead) continue; stagger(e, 0.35, true); }
      if (e.mode === 'dir' && e.wallStop) { e.mode = 'still'; e.contact = 0; if ((e.boss || e.mini) && e.dspeed > 500) BFX.crash(e); else { shake(3); burst(e.x, e.y, 8, '#cfcfcf', { glow: false }); } }
      else if (e.mode === 'keep') e.strafe *= -1;
    }
    // 接觸傷害
    if (e.contact > 0 && dist(e, P) < e.r + P.r) { if (hurtPlayer(e.contact, e)) { if (!e.boss) e.contact = 0; } }
    if (e.segs) {
      let px = e.x, py = e.y;
      for (const s of e.segs) {
        const d = Math.hypot(s.x - px, s.y - py) || 1; if (d > s.gap) { s.x = px + (s.x - px) / d * s.gap; s.y = py + (s.y - py) / d * s.gap; } px = s.x; py = s.y;
        if (Math.hypot(s.x - P.x, s.y - P.y) < s.r * 0.8 + P.r && P.dashT <= 0 && e.mode !== 'still') { s.by = e;   /* 停下來出招時身體不燙：這是近身輸出的空檔 */  hurtPlayer(5 * e.dmgMul, s); }
      }
      if (e.mode === 'serpent' && dist(e, P) < e.r * 0.8 + P.r) hurtPlayer(7 * e.dmgMul, e);
    }
    if (e.lasers) {
      const L = e.lasers; L.t -= dt; L.warm -= dt; L.ang += L.spin * dt * (L.warm > 0 ? 0.3 : 1);
      if (L.warm <= 0) for (let k = 0; k < L.n; k++) if (inLine(e.x, e.y, L.ang + k * TAU / L.n, L.len, L.w, { x: P.x, y: P.y, r: P.r * 0.5 }) && dist(e, P) > e.r) { hurtPlayer(L.dmg, null); break; }
    }
  }
  // 互相推擠
  const es = G.enemies;
  for (let i = 0; i < es.length; i++) {
    const a = es[i]; if (a.dead || a.state === 'spawn') continue;
    for (let j = i + 1; j < es.length; j++) {
      const b = es[j]; if (b.dead || b.state === 'spawn') continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, m = a.r + b.r;
      if (d < m) { const push = (m - d) / 2, ux = dx / d, uy = dy / d, wa = a.boss ? 0 : 1, wb = b.boss ? 0 : 1; a.x -= ux * push * wa; a.y -= uy * push * wa; b.x += ux * push * wb; b.y += uy * push * wb; }
    }
    // 與玩家
    if (P.dashT <= 0 && !P.dead && a.inv <= 0) {
      const dx = P.x - a.x, dy = P.y - a.y, d = Math.hypot(dx, dy) || 0.01, m = a.r + P.r - 4;
      if (d < m) { const heavy = a.boss || a.def.heavy, ux = dx / d, uy = dy / d; if (heavy) { P.x += ux * (m - d); P.y += uy * (m - d); } else { a.x -= ux * (m - d); a.y -= uy * (m - d); } }
    }
  }
}
