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
  const b = run.biome, e = baseEnemy({ kind, def: d, x, y, r: d.r * (o.elite ? 1.3 : 1), hp: d.hp * hs, maxHp: d.hp * hs, speed: d.speed * [1, 1.12, 1.25][b], keep: d.keep || 300, elite: !!o.elite, dmgMul: run.dmgScale * (o.elite ? 1.25 : 1), cdMul: [1, 0.8, 0.66][b], wuMul: [1, 0.92, 0.84][b], pMul: [1, 1.15, 1.3][b] });
  if (o.elite) e.armor = e.maxArmor = d.hp * run.hpScale * 1.2; else if (d.guard) e.armor = e.maxArmor = d.hp * hs * d.guard;   // 掠襲者自帶一層護甲
  if (o.fast) e.st = 0.45;
  if (o.mini) {                                              // 小首領：有名字、有血條、不會被打斷
    const M = e.mini = o.mini; e.def = Object.assign({}, d, { name: M.name, heavy: true, gold: 30 }); e.hp = e.maxHp = Math.round(MINI_HP * run.hpScale); e.armor = e.maxArmor = Math.round(e.maxHp * 0.25); e.r = d.r * 1.5; e.st = 1.1;
    e.script = AI.mini(e); G.mini = e; banner(M.name, M.title, '#ffd76a', 2.4); Sfx.play('roar'); G.enemies.push(e); return e;
  }
  e.script = AI[d.ai](e);
  G.enemies.push(e); return e;
}
function spawnBoss() {
  const run = G.run, room = G.room, d = bossDef(), hs = 1 + 0.12 * run.heat;
  const b = baseEnemy({ kind: d.id, def: { name: d.name, title: d.title, heavy: true, gold: 60 }, boss: true, x: room.W * 0.4, y: room.H * 0.4, r: d.r, hp: d.hp * hs, maxHp: d.hp * hs, speed: d.speed, st: 1.5, dmgMul: 1 + 0.1 * run.heat, phase: 0, head: Math.PI * 0.25 });
  if (d.id === 'crom') { b.segs = []; for (let i = 0; i < 13; i++) b.segs.push({ x: b.x - i * 6, y: b.y - i * 6, r: Math.max(16, 32 - i * 1.3), gap: 34 - i * 0.7 }); }
  if (d.id === 'balor') b.onZero = balorPhase2;
  if (d.id === 'queen') { b.def.fly = true; b.keep = 235; }
  if (d.id === 'cethlenn') { b.onZero = cethPhase2; b.keep = 250; }   // 精靈女王飄在半空，不會被立石擋住
  b.script = BOSS_AI[d.id](b);
  G.enemies.push(b); G.boss = b;
  banner(d.name, d.title, '#ff5a4a', 3); Sfx.play('roar'); shake(10);
  return b;
}
function stagger(e, t, force) {
  if (e.boss) return; if (!force && e.poiseT > 0) return;
  e.stun = Math.max(e.stun, t); e.poiseT = t + 1.2; cancelTeles(e);
  e.script = e.mini ? AI.mini(e) : AI[e.def.ai](e); e.wait = 0; e.contact = 0; e.mode = 'still'; e.anim = 'hurt'; if (e.inv > 5) e.inv = 0;
}
function leadAng(e, speed, k) { const P = G.P, t = dist(e, P) / speed * k; return Math.atan2(P.y + P.vy * t - e.y, P.x + P.vx * t - e.x); }
function lob(e, tx, ty, dur, color) { G.lobs.push({ x0: e.x, y0: e.y, x1: tx, y1: ty, t: 0, dur, color: color || '#ff8a3c' }); }
function summon(kind, b, n, rad = 150) {
  const room = G.room;
  for (let i = 0; i < n; i++) { const a = rand(TAU); spawnEnemy(kind, clamp(b.x + Math.cos(a) * rad, 70, room.W - 70), clamp(b.y + Math.sin(a) * rad, 70, room.H - 70), { fast: true }); }
  Sfx.play('spawn');
}
function blinkTo(e, x, y) {
  const room = G.room; burst(e.x, e.y, 12, '#b48cff');
  e.x = clamp(x, e.r + 10, room.W - e.r - 10); e.y = clamp(y, e.r + 10, room.H - e.r - 10); collideRoom(e, false); burst(e.x, e.y, 12, '#b48cff');
}

/* 小首領的專屬招式：每一招都是一段可以插進原本打法裡的動作 */
const MINI_MOVES = {
  *nova(e) { const d = e.def.dmg * e.dmgMul * 0.8; e.mode = 'still'; e.anim = 'windup'; yield 0.5; for (let v = 0; v < 2; v++) { const off = rand(TAU); e.anim = 'strike'; for (let i = 0; i < 12; i++) shoot(e, off + i / 12 * TAU, 250, d, { color: e.mini.color }); Sfx.play('shoot'); yield 0.45; } },
  *volley(e) { const d = e.def.dmg * e.dmgMul * 0.8; e.mode = 'still'; e.anim = 'windup'; yield 0.45; for (let v = 0; v < 3; v++) { const a = leadAng(e, 340, 0.5); e.facing = a; e.anim = 'strike'; for (let k = -2; k <= 2; k++) shoot(e, a + k * 0.16, 340, d, { color: e.mini.color }); Sfx.play('shoot'); yield 0.3; } },
  *summon(e) { e.mode = 'still'; e.anim = 'windup'; Sfx.play('roar'); yield 0.6; const ad = e.mini.adds || ['hound', 3]; if (G.enemies.filter(o => !o.dead && o !== e).length < 6) summon(ad[0], e, ad[1], 170); yield 0.5; },
  *wisps(e) { e.mode = 'still'; e.anim = 'windup'; yield 0.6; if (G.enemies.filter(o => !o.dead && o.kind === 'wisp').length < 4) summon('wisp', e, 3, 160); yield 0.4; },
  *shock(e) { const d = e.def.dmg * e.dmgMul; e.mode = 'still'; e.anim = 'windup'; addTele({ type: 'circle', x: e.x, y: e.y, r: 175, delay: 0.65, dmg: d * 1.2, owner: e, color: e.mini.color, boom: true }); yield 0.65; e.anim = 'strike'; shake(7); addTele({ type: 'ring', x: e.x, y: e.y, r: 330, r0: 160, delay: 0.45, dmg: d, owner: e, color: e.mini.color, boom: true }); yield 0.6; },
  *rain(e) { const d = e.def.dmg * e.dmgMul, room = G.room; e.mode = 'still'; e.anim = 'windup'; yield 0.4; for (let i = 0; i < 6; i++) { const P = G.P, tx = clamp(P.x + (i ? rand(-210, 210) : 0), 50, room.W - 50), ty = clamp(P.y + (i ? rand(-210, 210) : 0), 50, room.H - 50); lob(e, tx, ty, 0.85, e.mini.color); addTele({ type: 'circle', x: tx, y: ty, r: 84, delay: 0.85, dmg: d, color: e.mini.color, boom: true, quiet: i > 0 }); yield 0.14; } yield 0.5; },
  *rushes(e) { const d = e.def.dmg * e.dmgMul; for (let i = 0; i < 3; i++) { e.mode = 'still'; e.facing = angTo(e, G.P); e.anim = 'windup'; addTele({ type: 'line', x: e.x, y: e.y, ang: e.facing, len: 420, w: 64, delay: 0.45, owner: e, visual: true }); yield 0.45; e.anim = 'strike'; e.mode = 'dir'; e.dx = Math.cos(e.facing); e.dy = Math.sin(e.facing); e.dspeed = 1200; e.contact = d; e.wallStop = true; yield 0.35; e.contact = 0; e.mode = 'still'; yield 0.15; } },
  *beams(e) { const d = e.def.dmg * e.dmgMul; e.mode = 'still'; e.anim = 'windup'; for (let i = 0; i < 4; i++) { const P = G.P, an = rand(TAU), L = 1300; addTele({ type: 'line', x: P.x - Math.cos(an) * L / 2, y: P.y - Math.sin(an) * L / 2, ang: an, len: L, w: 56, delay: 0.8, dmg: d, owner: e, beam: true, color: e.mini.color, quiet: i > 0 }); yield 0.3; } yield 0.7; },
  *leap(e) { const d = e.def.dmg * e.dmgMul, room = G.room, P = G.P, tx = clamp(P.x, 60, room.W - 60), ty = clamp(P.y, 60, room.H - 60), dd = Math.hypot(tx - e.x, ty - e.y) || 1, dur = 0.5; e.mode = 'still'; e.facing = Math.atan2(ty - e.y, tx - e.x); e.anim = 'windup'; addTele({ type: 'circle', x: tx, y: ty, r: 130, delay: 0.4 + dur, dmg: d * 1.3, color: e.mini.color, boom: true }); yield 0.4; e.jump = { t0: e.t, dur }; e.anim = 'strike'; e.mode = 'dir'; e.dx = (tx - e.x) / dd; e.dy = (ty - e.y) / dd; e.dspeed = dd / dur; e.wallStop = false; yield dur; e.mode = 'still'; e.jump = null; shake(8); yield 0.3; },
  *lava(e) { const d = e.def.dmg * e.dmgMul, P = G.P, room = G.room; e.mode = 'still'; e.anim = 'windup'; yield 0.5; e.anim = 'strike'; for (let i = 0; i < 4; i++) { const k = (i + 1) / 4, x = clamp(e.x + (P.x - e.x) * k, 50, room.W - 50), y = clamp(e.y + (P.y - e.y) * k, 50, room.H - 50); addTele({ type: 'circle', x, y, r: 70, delay: 0.55 + i * 0.12, dmg: d, color: '#ff7a2a', boom: true, quiet: i > 0, onDone() { G.zones.push({ from: 'e', kind: 'lava', x, y, r: 62, dur: 4, t: 0, tick: 0.5, acc: 0 }); } }); } yield 1.2; }
};
const AI = {
  /* 小首領：照原本那種怪物的打法行動，每隔幾秒在空檔插進一招專屬招式 */
  *mini(e) {
    const M = e.mini, base = AI[e.def.ai](e); let next = e.t + rand(1.5, 3);
    for (;;) {
      if (e.t >= next && !e.anim && e.mode !== 'dir') { const mode = e.mode; let mv = pick(M.moves); if (mv === e.lastMove && M.moves.length > 1) mv = pick(M.moves); e.lastMove = mv; yield* MINI_MOVES[mv](e); e.anim = null; e.mode = mode; e.contact = 0; next = e.t + rand(3.2, 5); }
      const r = base.next(); if (r.done) return; yield r.value;
    }
  },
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
      if (dd > 460) continue;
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
      if (list.length) { for (const o of list) { o.armor = o.maxArmor = Math.round(o.maxHp * 0.45); ringFx(o.x, o.y, o.r * 2.4, '#8fe6d6', 0.4, true); burst(o.x, o.y, 6, '#8fe6d6'); } Sfx.play('cast'); }
      else { const a = angTo(e, G.P); for (let k = -1; k <= 1; k++) shoot(e, a + k * 0.22, 300 * e.pMul, d.dmg * e.dmgMul, { color: '#8fe6d6' }); Sfx.play('shoot'); }
      e.anim = null; yield 0.4;
    }
  },
  *melee(e) {
    const d = e.def; e.mode = 'chase'; yield rand(0.15, 0.5);
    for (;;) {
      e.mode = 'chase'; while (dist(e, G.P) > d.range * 0.8 + e.r) yield 0;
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
      e.mode = 'still'; e.facing = angTo(e, G.P); e.anim = 'windup'; const wu = d.windup * e.wuMul;
      addTele({ type: 'line', x: e.x, y: e.y, ang: e.facing, len: 560, w: 12, delay: wu, owner: e, visual: true, track: 0.7, quiet: true });
      yield wu * 0.7; const a = leadAng(e, d.projSpeed * e.pMul, e.pMul > 1 ? 0.6 : 0); e.facing = a; yield wu * 0.3;
      const n = d.volley || (e.elite ? 3 : e.pMul > 1.2 ? 2 : 1); for (let i = 0; i < n; i++) shoot(e, a + (i - (n - 1) / 2) * 0.2, d.projSpeed * e.pMul, d.dmg * e.dmgMul, { kind: 'bolt', color: '#e8e2c8' });
      Sfx.play('shoot'); e.anim = null; yield 0.3;
    }
  },
  *lobber(e) {
    const d = e.def; e.mode = 'keep'; yield rand(0.6, 1.8);
    for (;;) {
      e.mode = 'keep'; yield rand(d.cd[0], d.cd[1]) * e.cdMul;
      e.mode = 'still'; e.anim = 'windup'; e.facing = angTo(e, G.P); yield 0.35;
      const room = G.room, n = e.elite ? 3 : e.pMul > 1 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const lead = i ? 0 : 0.5 * (e.pMul - 1) * 3, tx = clamp(G.P.x + G.P.vx * lead + (i ? rand(-170, 170) : rand(-25, 25)), 40, room.W - 40), ty = clamp(G.P.y + G.P.vy * lead + (i ? rand(-170, 170) : rand(-25, 25)), 40, room.H - 40);
        addTele({ type: 'circle', x: tx, y: ty, r: d.blast, delay: 1.0, dmg: d.dmg * e.dmgMul, color: '#ff8a3c', boom: true, quiet: i > 0 }); lob(e, tx, ty, 1.0);
      }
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
      else { const a = angTo(e, G.P); for (let k = -1; k <= 1; k++) shoot(e, a + k * 0.35, 240, d.dmg * e.dmgMul, { color: '#9be86b' }); Sfx.play('shoot'); }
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
      e.mode = 'still'; e.anim = 'windup'; e.facing = angTo(e, G.P); yield d.windup * e.wuMul;
      if (k++ % 2 === 0) { const n = e.elite ? 16 : 12, off = rand(TAU); for (let i = 0; i < n; i++) shoot(e, off + i / n * TAU, 200 * e.pMul, d.dmg * e.dmgMul, { color: '#c77dff' }); Sfx.play('shoot'); }
      else for (let j = 0; j < 3; j++) { const a = leadAng(e, 300 * e.pMul, 0.5); for (const s of [-0.25, 0, 0.25]) shoot(e, a + s, 300 * e.pMul, d.dmg * e.dmgMul, { color: '#c77dff' }); Sfx.play('shoot'); yield 0.24; }
      e.anim = null; yield 0.5;
      if (Math.random() < 0.4) { const s = randSpot(300); blinkTo(e, s.x, s.y); yield 0.3; }
    }
  },
  *blink(e) {
    const d = e.def; e.mode = 'keep'; yield rand(0.6, 1.6);
    for (;;) {
      e.mode = 'keep'; yield rand(d.cd[0], d.cd[1]) * e.cdMul;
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
      yield rand(d.cd[0], d.cd[1]) * e.cdMul; e.facing = angTo(e, G.P); e.anim = 'windup';
      const arms = e.elite ? [0, Math.PI] : [0];
      for (const off of arms) addTele({ type: 'line', x: e.x, y: e.y, ang: e.facing + off, len: 900, w: 28, delay: d.windup, dmg: d.dmg * e.dmgMul, owner: e, beam: true, track: off ? 0 : 0.7, color: '#9fb4ff' });
      yield d.windup; e.anim = null; yield 0.3;
    }
  }
};

/* ===== 首領 ===== */
const BOSS_AI = {
  *dullahan(b) {
    const m = b.dmgMul; yield 1.3; let sum = 0;
    for (;;) {
      const P = G.P, ph = b.hp < b.maxHp * 0.5 ? 1 : 0;
      if (!b.mounted && b.hp < b.maxHp * 0.6) {
        b.mode = 'still'; b.anim = 'roar'; b.inv = 1.6; Sfx.play('roar'); Sfx.play('spawn'); Story.bark('dullahan', '來吧，我的黑馬——把他踏進土裡！', 'a');
        b.sx = clamp(b.x + 70, 90, G.room.W - 90); b.sy = clamp(b.y - 40, 90, G.room.H - 90); b.steedT = 0; G.rings.push({ x: b.sx, y: b.sy, r: 150, t: 0, dur: 1.2, color: '#b8ff7a', fill: true });
        yield 1.35; b.mounted = true; b.speed *= 1.3; b.r = 42; burst(b.x, b.y, 16, '#b8ff7a'); shake(8);
      }
      const mt = b.mounted ? 1 : 0;
      if (sum < 2 && b.hp < b.maxHp * (sum ? 0.35 : 0.7)) { sum++; b.mode = 'still'; b.anim = 'roar'; Sfx.play('roar'); summon(sum > 1 ? 'hound' : 'sluagh', b, 3 + ph); if (sum === 2) Story.bark('dullahan', SCRIPT.boss.dullahan.mid, 'a'); yield 1; }
      b.mode = 'chase'; b.anim = null; yield rand(0.5, 1.0) * (ph ? 0.7 : 1);
      const r = Math.random(), d = dist(b, P);
      if (d < 190 && r < 0.55) {
        b.mode = 'still'; b.anim = 'windup';
        addTele({ type: 'circle', x: b.x, y: b.y, r: 215, delay: 0.75, dmg: 11 * m, owner: b, boom: true });
        yield 0.7; b.anim = 'strike'; yield 0.3;
        if (ph) { b.anim = 'windup'; addTele({ type: 'ring', x: b.x, y: b.y, r: 420, r0: 190, delay: 0.6, dmg: 12 * m, owner: b, boom: true }); yield 0.6; b.anim = 'strike'; yield 0.3; }
      } else if (r < (mt ? 0.82 : 0.62)) {   // 騎上戰馬後更常衝鋒，次數也更多
        for (let i = 0; i < 2 + ph + mt; i++) {
          b.mode = 'still'; b.facing = angTo(b, G.P); b.anim = 'windup';
          addTele({ type: 'line', x: b.x, y: b.y, ang: b.facing, len: 540, w: 76, delay: 0.55, owner: b, visual: true });
          yield 0.55; b.anim = 'strike'; b.mode = 'dir'; b.dx = Math.cos(b.facing); b.dy = Math.sin(b.facing); b.dspeed = mt ? 1500 : 1350; b.contact = (mt ? 14 : 12) * m; b.wallStop = true;
          yield 0.4; b.contact = 0; b.mode = 'still'; yield 0.18;
        }
      } else {
        b.mode = 'still'; b.anim = 'windup'; yield 0.5;
        for (let v = 0; v < 3 + ph; v++) { const a0 = angTo(b, G.P); b.facing = a0; for (let k = -3; k <= 3; k++) shoot(b, a0 + k * 0.2, 320, 7 * m, { color: '#b8ff7a' }); Sfx.play('shoot'); yield 0.45; }
        if (ph) for (let i = 0; i < 26; i++) { shoot(b, i * 0.52, 250, 8 * m, { color: '#e0ffb0' }); if (i % 2) yield 0.06; }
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
        for (const o of offs) addTele({ type: 'line', x: b.x, y: b.y, ang: a + o, len: d, w: 26, delay: wind, owner: b, visual: true, color: VEN, quiet: o !== 0 });
        yield wind; b.anim = 'strike'; Sfx.play('shoot');
        for (const o of offs) { shoot(b, a + o, 980, 13 * m, { kind: 'javelin', color: VEN, r: 10, life: d / 980 });
          const ex = clamp(b.x + Math.cos(a + o) * (d + b.r), 40, room.W - 40), ey = clamp(b.y + Math.sin(a + o) * (d + b.r), 40, room.H - 40); addTele({ type: 'circle', x: ex, y: ey, r: 76, delay: d / 980 + 0.4, dmg: 10 * m, color: VEN, boom: true, quiet: true }); }   // 落點毒爆
        yield 0.24;
      }
    }
    function* mark(ph) {                                          // 預言印記：跟著主角一秒，定住半秒後引爆
      b.mode = 'still'; b.anim = 'windup'; const t = addTele({ type: 'circle', x: G.P.x, y: G.P.y, r: 120, delay: 1.5, dmg: 15 * m, owner: b, color: FATE, boom: true });
      for (let i = 0; i < 20; i++) { t.x = G.P.x; t.y = G.P.y; yield 0.05; }
      yield 0.5; b.anim = 'strike';
      if (ph) { addTele({ type: 'ring', x: t.x, y: t.y, r: 300, r0: 115, delay: 0.5, dmg: 13 * m, owner: b, color: FATE, boom: true }); yield 0.5; }
      yield 0.25;
    }
    function* rain(ph) {                                          // 標槍雨：一排排往主角的方向壓過去，每排留一個缺口
      b.mode = 'still'; b.anim = 'roar'; Sfx.play('roar'); const a = b.facing = angTo(b, G.P), px = -Math.sin(a), py = Math.cos(a);
      for (let r = 0; r < 3 + ph; r++) { const gap = randi(0, 4), cx = b.x + Math.cos(a) * (170 + r * 165), cy = b.y + Math.sin(a) * (170 + r * 165);
        for (let i = -2; i <= 2; i++) { if (i + 2 === gap) continue; const x = cx + px * i * 135, y = cy + py * i * 135; if (x < 30 || y < 30 || x > room.W - 30 || y > room.H - 30) continue; addTele({ type: 'circle', x, y, r: 70, delay: 0.85, dmg: 12 * m, owner: b, color: SEA, boom: true, quiet: i !== -2 }); }
        yield 0.3; }
      yield 0.75;
    }
    for (;;) {
      const ph = b.phase;
      if (!ph && sum < 1 && b.hp < b.maxHp * 0.5) { sum++; b.mode = 'still'; b.anim = 'roar'; Sfx.play('roar'); summon('raider', b, 2, 240); Story.bark('cethlenn', SCRIPT.boss.cethlenn.mid, 'n'); yield 1; }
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
        for (let i = 0; i < 3; i++) { b.mode = 'still'; b.anim = 'vanish'; b.inv = 9; yield 0.28; const an = rand(TAU); blinkTo(b, G.P.x + Math.cos(an) * 290, G.P.y + Math.sin(an) * 290); b.inv = 0; yield* javelins(1, 0.4, 0); }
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
      addTele({ type: 'circle', x: tx, y: ty, r: 175, delay: 0.45 + dur, dmg: 17 * m, color: STEEL, boom: true }); yield 0.45;
      b.jump = { t0: b.t, dur }; b.inv = dur; b.def.fly = true; b.anim = 'strike'; b.mode = 'dir'; b.dx = (tx - b.x) / dd; b.dy = (ty - b.y) / dd; b.dspeed = dd / dur; b.wallStop = false; b.contact = 0; yield dur;
      b.mode = 'still'; b.def.fly = false; b.jump = null; shake(12);
      if (ph) { addTele({ type: 'ring', x: b.x, y: b.y, r: 350, r0: 165, delay: 0.42, dmg: 13 * m, owner: b, color: GOLD, boom: true }); yield 0.42; }
      yield 0.35;
    }
    for (;;) {
      const ph = b.hp < b.maxHp * 0.5 ? 1 : 0;
      if (ph && !broke) {                                         // 劍斷了：碎片四散，從此空手
        broke = true; b.phase = 1; b.mode = 'still'; b.anim = 'roar'; b.inv = 1.4; b.speed *= 1.2; Sfx.play('roar'); Sfx.play('explode'); shake(14); Story.bark('beowulf', SCRIPT.boss.beowulf.phase, 'a');
        for (let i = 0; i < 10; i++) shoot(b, i / 10 * TAU + 0.2, 300, 8 * m, { color: STEEL, r: 7 }); burst(b.x, b.y, 26, STEEL, { s1: 420 }); ringFx(b.x, b.y, 260, STEEL, 0.5, true); yield 1.4;
      }
      b.mode = 'chase'; b.anim = null; yield rand(0.45, 0.9) * (ph ? 0.65 : 1);
      const d = dist(b, G.P), r = Math.random();
      if (!ph) {
        if (d < 230 && r < 0.5) {                                   // 三連斬：每一刀都往前踏一步，第三刀範圍最大
          for (let i = 0; i < 3; i++) { const last = i === 2, dl = i ? 0.4 : 0.55; b.mode = 'still'; b.facing = angTo(b, G.P); b.anim = 'windup';
            addTele({ type: 'cone', x: b.x, y: b.y, ang: b.facing, half: last ? 1.3 : 0.9, r: last ? 255 : 215, delay: dl, dmg: (last ? 16 : 12) * m, owner: b, color: STEEL });
            yield dl; b.anim = 'strike'; b.kx += Math.cos(b.facing) * 380; b.ky += Math.sin(b.facing) * 380; Sfx.play('heavy'); if (last) shake(8); yield 0.27; }
        } else if (r < 0.74) yield* rush(1, 0.6, 1250, 14, 480);      // 盾衝
        else yield* leap(0);                                          // 躍起重劈
      } else if (r < 0.42) yield* rush(3, 0.4, 1450, 15, 400);        // 擒抱三連撲
      else if (r < 0.7) {                                             // 捶地：身邊一圈，再往外擴兩圈震波
        b.mode = 'still'; b.anim = 'windup'; addTele({ type: 'circle', x: b.x, y: b.y, r: 185, delay: 0.6, dmg: 15 * m, owner: b, color: GOLD, boom: true }); yield 0.6; b.anim = 'strike'; shake(10);
        addTele({ type: 'ring', x: b.x, y: b.y, r: 335, r0: 170, delay: 0.42, dmg: 13 * m, owner: b, color: GOLD, boom: true }); yield 0.42;
        addTele({ type: 'ring', x: b.x, y: b.y, r: 490, r0: 320, delay: 0.42, dmg: 13 * m, owner: b, color: GOLD, boom: true }); yield 0.5;
      } else if (r < 0.86) {                                          // 擲石：從地上扳起石塊丟過來
        b.mode = 'still'; b.anim = 'windup'; yield 0.4;
        for (let i = 0; i < 5; i++) { const P = G.P, tx = clamp(P.x + (i ? rand(-200, 200) : 0), 60, room.W - 60), ty = clamp(P.y + (i ? rand(-200, 200) : 0), 60, room.H - 60); b.anim = 'strike'; lob(b, tx, ty, 0.8, '#b8a890'); addTele({ type: 'circle', x: tx, y: ty, r: 88, delay: 0.8, dmg: 11 * m, color: '#d8c8a8', boom: true, quiet: i > 0 }); Sfx.play('shoot'); yield 0.2; }
        yield 0.5;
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
      if (ph && !woke) { woke = true; b.mode = 'still'; b.anim = 'roar'; b.inv = 1.3; Sfx.play('roar'); shake(8); Story.bark('queen', SCRIPT.boss.queen.phase, 'a'); ringFx(b.x, b.y, 320, DUSK, 0.7, true); burst(b.x, b.y, 30, DUSK, { s1: 380 }); yield 1.3; }
      if (sum < 2 && b.hp < b.maxHp * (sum ? 0.3 : 0.72)) { sum++; b.mode = 'still'; b.anim = 'roar'; summon(sum > 1 ? 'stag' : 'elf', b, 2, 230); if (sum === 1) Story.bark('queen', SCRIPT.boss.queen.mid, 'n'); yield 1; }
      b.mode = 'keep'; b.anim = null; yield rand(0.7, 1.3) * (ph ? 0.65 : 1);
      const opts = ph ? ['petals', 'thorns', 'ring', 'blink', 'rade'] : ['petals', 'thorns', 'ring', 'blink'];
      let a = pick(opts); if (a === b.last) a = pick(opts); b.last = a;
      if (a === 'petals') {                                           // 花瓣箭：預判走位的扇形連射
        b.mode = 'still'; b.anim = 'windup'; yield 0.4;
        for (let v = 0; v < 3 + ph; v++) { const a0 = leadAng(b, 330, 0.5), n = 2 + ph; b.facing = a0; b.anim = 'strike'; for (let k = -n; k <= n; k++) shoot(b, a0 + k * 0.17, 330 - Math.abs(k) * 14, 7 * m, { color: k % 2 ? PINK : MINT, r: 8 }); Sfx.play('shoot'); yield 0.2; b.anim = 'windup'; yield 0.26; }
      } else if (a === 'thorns') {                                    // 荊棘：一路從她腳下竄向主角；暮色時分成三路
        b.mode = 'still'; b.anim = 'windup'; const a0 = b.facing = angTo(b, G.P), arms = ph ? [-0.42, 0, 0.42] : [0];
        for (let i = 1; i <= 8; i++) { for (const off of arms) { const tx = b.x + Math.cos(a0 + off) * i * 76, ty = b.y + Math.sin(a0 + off) * i * 76; if (tx < 40 || ty < 40 || tx > room.W - 40 || ty > room.H - 40) continue; addTele({ type: 'circle', x: tx, y: ty, r: 54, delay: 0.62, dmg: 10 * m, owner: b, color: '#7be08a', quiet: i > 1 || off !== 0, onDone() { burst(tx, ty, 5, '#8ef0a0', { s1: 220 }); } }); } yield 0.07; }
        yield 0.6; b.anim = 'strike'; Sfx.play('explode'); shake(4); yield 0.35;
      } else if (a === 'ring') {                                      // 妖精環：先炸外圈（待在圈內才安全），再炸圈心（要衝出去）
        b.mode = 'still'; b.anim = 'windup'; const cx = G.P.x, cy = G.P.y;
        addTele({ type: 'ring', x: cx, y: cy, r: 290, r0: 120, delay: 0.95, dmg: 11 * m, owner: b, color: GOLD, boom: true }); yield 0.95; b.anim = 'strike';
        addTele({ type: 'circle', x: cx, y: cy, r: 135, delay: 0.62, dmg: 11 * m, owner: b, color: GOLD, boom: true }); yield 0.62;
        if (ph) { b.anim = 'windup'; addTele({ type: 'ring', x: cx, y: cy, r: 330, r0: 150, delay: 0.6, dmg: 11 * m, owner: b, color: DUSK, boom: true }); yield 0.6; b.anim = 'strike'; }
        yield 0.3;
      } else if (a === 'blink') {                                     // 蝶影：消失後出現在另一側，灑出螺旋彈幕
        b.mode = 'still'; b.anim = 'vanish'; b.inv = 9; yield 0.4;
        const an = rand(TAU); blinkTo(b, G.P.x + Math.cos(an) * 300, G.P.y + Math.sin(an) * 300); b.inv = 0; b.facing = angTo(b, G.P); b.anim = 'windup'; yield 0.4;
        const arms = 2 + ph, off = rand(TAU), sd = Math.random() < 0.5 ? 1 : -1; b.anim = 'strike';
        for (let i = 0; i < 14; i++) { for (let k = 0; k < arms; k++) shoot(b, off + sd * i * 0.3 + k * TAU / arms, 240, 7 * m, { color: i % 2 ? PINK : DUSK, r: 8 }); if (i % 3 === 0) Sfx.play('shoot'); yield 0.07; }
      } else {                                                        // 仙靈騎行：女王退到場中央，一道道光從場外橫掃過主角所在的位置
        b.mode = 'still'; b.anim = 'vanish'; b.inv = 9; yield 0.4; blinkTo(b, room.W / 2, room.H / 2); b.inv = 0; b.anim = 'roar'; Sfx.play('roar');
        for (let i = 0; i < 5; i++) { const P = G.P, an = rand(TAU), L = 1700; addTele({ type: 'line', x: P.x - Math.cos(an) * L / 2, y: P.y - Math.sin(an) * L / 2, ang: an, len: L, w: 66, delay: 0.8, dmg: 12 * m, owner: b, beam: true, color: DUSK, quiet: i > 0 }); yield 0.36; }
        yield 0.8;
      }
    }
  },
  /* 三首火龍艾連．特雷亨：甩尾、追著人掃的火息、火球齊射、飛起俯衝；半血後三顆頭都醒來，招式更密 */
  *dragon(b) {
    const m = b.dmgMul, room = G.room, turn = (a, c, k) => { let d = (c - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + clamp(d, -k, k); }; yield 1.5; let woke = false;
    for (;;) {
      const ph = b.hp < b.maxHp * 0.5 ? 1 : 0; b.phase = ph;
      if (ph && !woke) { woke = true; b.mode = 'still'; b.anim = 'roar'; b.inv = 1.2; Sfx.play('roar'); shake(12); Story.bark('cael', '另外兩顆頭也醒了——', 'a'); for (let i = 0; i < 12; i++) shoot(b, i / 12 * TAU, 230, 8 * m, { color: '#ff8a3c' }); yield 1.2; }
      b.mode = 'chase'; b.anim = null; b.breath = 0; yield rand(1.0, 1.8) * (ph ? 0.7 : 1);
      const r = Math.random(), d = dist(b, G.P);
      if (d < 230 && r < 0.3) {                                       // 甩尾：身邊一整圈
        b.mode = 'still'; b.anim = 'windup'; addTele({ type: 'circle', x: b.x, y: b.y, r: 215, delay: 0.65, dmg: 14 * m, owner: b, color: '#ff7a2a' }); yield 0.65; b.anim = 'strike'; shake(8); yield 0.45;
      } else if (r < 0.56) {                                          // 火息：先預警，再連噴數段，角度慢慢追著主角
        for (let k = 0; k < 1 + ph; k++) {
          b.mode = 'still'; b.facing = b.head = angTo(b, G.P); b.anim = 'windup';
          addTele({ type: 'cone', x: b.x, y: b.y, ang: b.facing, half: 0.42, r: 470, delay: 0.85, dmg: 12 * m, owner: b, color: '#ff7a2a' }); yield 0.85;
          b.anim = 'strike'; b.breath = 1; Sfx.play('roar'); shake(6);
          for (let i = 0; i < 3 + ph; i++) { b.facing = b.head = turn(b.facing, angTo(b, G.P), 0.4); addTele({ type: 'cone', x: b.x, y: b.y, ang: b.facing, half: 0.36, r: 470, delay: 0.34, dmg: 9 * m, owner: b, color: '#ffb03a', quiet: true }); yield 0.34; }
          b.breath = 0; b.anim = null; yield 0.4;
        }
      } else if (r < 0.8) {                                           // 火球齊射：落地後留下熔岩
        b.mode = 'still'; b.anim = 'windup'; yield 0.45;
        for (let i = 0, n = 6 + ph * 3; i < n; i++) {
          const P = G.P, tx = clamp(P.x + (i ? rand(-260, 260) : 0), 60, room.W - 60), ty = clamp(P.y + (i ? rand(-260, 260) : 0), 60, room.H - 60);
          lob(b, tx, ty, 0.95); addTele({ type: 'circle', x: tx, y: ty, r: 84, delay: 0.95, dmg: 10 * m, color: '#ff7a2a', boom: true, quiet: true, onDone() { G.zones.push({ from: 'e', kind: 'lava', x: tx, y: ty, r: 72, dur: 4, t: 0, tick: 0.5, acc: 0 }); } });
          Sfx.play('shoot'); yield 0.12;
        }
        b.anim = null; yield 0.5;
      } else {                                                        // 飛起俯衝：落點有紅圈，落地時向四周噴火星
        b.mode = 'still'; b.anim = 'vanish'; b.inv = 1.7; Sfx.play('roar'); yield 0.55;
        const P = G.P, tx = clamp(P.x, 90, room.W - 90), ty = clamp(P.y, 90, room.H - 90);
        addTele({ type: 'circle', x: tx, y: ty, r: 165, delay: 0.95, dmg: 18 * m, color: '#ff5a2a', boom: true }); yield 0.8;
        b.x = tx; b.y = ty; yield 0.15; b.anim = 'strike'; shake(14); const n = 12 + ph * 6; for (let i = 0; i < n; i++) shoot(b, i / n * TAU, 260, 8 * m, { color: '#ff8a3c' }); yield 0.6;
      }
    }
  },
  *crom(b) {
    const m = b.dmgMul, room = G.room; yield 1.5; let sum = 0;
    for (;;) {
      const ph = b.hp < b.maxHp * 0.5 ? 1 : 0;
      if (sum < 1 && ph) { sum++; b.mode = 'still'; b.anim = 'roar'; Sfx.play('roar'); shake(10); summon('hound', b, 4, 200); Story.bark('crom', SCRIPT.boss.crom.mid, 'a'); yield 1.2; }
      b.mode = 'serpent'; b.anim = null; b.sspeed = b.speed * (ph ? 1.4 : 1.1); yield rand(1.6, 2.6) * (ph ? 0.7 : 1);
      const r = Math.random();
      if (r < 0.36) {
        b.mode = 'still'; b.anim = 'windup'; yield 0.5;
        for (let i = 0, n = 5 + ph * 3; i < n; i++) {
          const P = G.P, tx = clamp(P.x + (i ? rand(-240, 240) : 0), 60, room.W - 60), ty = clamp(P.y + (i ? rand(-240, 240) : 0), 60, room.H - 60);
          lob(b, tx, ty, 1.0);
          addTele({ type: 'circle', x: tx, y: ty, r: 88, delay: 1.0, dmg: 10 * m, color: '#ff7a2a', boom: true, quiet: true, onDone() { G.zones.push({ from: 'e', kind: 'lava', x: tx, y: ty, r: 78, dur: 5, t: 0, tick: 0.5, acc: 0 }); } });
          Sfx.play('shoot'); yield 0.13;
        }
        yield 0.5;
      } else if (r < 0.7) {
        for (let k = 0; k < 1 + ph; k++) {
          b.mode = 'still'; b.head = b.facing = angTo(b, G.P); b.anim = 'windup';
          addTele({ type: 'line', x: b.x, y: b.y, ang: b.facing, len: 800, w: 92, delay: 0.7, owner: b, visual: true });
          yield 0.7; b.anim = 'strike'; b.mode = 'dir'; b.dx = Math.cos(b.facing); b.dy = Math.sin(b.facing); b.dspeed = 1180; b.contact = 15 * m; b.wallStop = true; Sfx.play('roar');
          yield 0.68; b.contact = 0; b.mode = 'still'; yield 0.25;
        }
      } else {
        b.mode = 'still'; b.anim = 'windup'; yield 0.5;
        for (let v = 0; v < 4 + ph; v++) { const n = 16, off = v * 0.2; for (let i = 0; i < n; i++) shoot(b, off + i / n * TAU, 250 + v * 24, 9 * m, { color: '#ff9a3c' }); const la = leadAng(b, 430, 0.7); for (let k = -1; k <= 1; k++) shoot(b, la + k * 0.15, 430, 9 * m, { color: '#ffd76a' }); Sfx.play('shoot'); yield 0.45; }
      }
    }
  },
  *balor(b) {
    const m = b.dmgMul, room = G.room; yield 1.7; let sum = 0;
    for (;;) {
      const ph = b.phase, P = G.P;
      if (!ph && sum < 1 && b.hp < b.maxHp * 0.55) { sum++; b.mode = 'still'; b.anim = 'roar'; Sfx.play('roar'); summon('sluagh', b, 2); summon('banshee', b, 1, 260); Story.bark('balor', SCRIPT.boss.balor.mid, 'a'); yield 1; }
      b.mode = 'chase'; b.anim = null; yield rand(0.35, 0.75) * (ph ? 0.6 : 1);
      const opts = ph ? ['thrust', 'spin', 'orbs', 'vanish', 'beams', 'rain'] : ['thrust', 'spin', 'orbs', 'vanish'];
      let a = pick(opts); if (a === b.last) a = pick(opts); if (a === 'spin' && dist(b, P) > 280) a = 'thrust'; b.last = a;
      if (a === 'thrust') {
        for (let i = 0; i < 2 + ph; i++) {
          b.mode = 'still'; b.facing = angTo(b, G.P); b.anim = 'windup'; const dl = ph ? 0.4 : 0.5;
          addTele({ type: 'line', x: b.x, y: b.y, ang: b.facing, len: 430, w: 86, delay: dl, dmg: 14 * m, owner: b, beam: true, color: '#ff7a3a' });
          yield dl; b.anim = 'strike'; b.kx += Math.cos(b.facing) * 620; b.ky += Math.sin(b.facing) * 620; yield 0.3;
        }
      } else if (a === 'spin') {
        b.mode = 'still'; b.anim = 'windup';
        addTele({ type: 'circle', x: b.x, y: b.y, r: 245, delay: 0.75, dmg: 15 * m, owner: b, boom: true, color: '#ff7a3a' });
        yield 0.75; b.anim = 'strike'; yield 0.25;
        if (ph) { b.anim = 'windup'; addTele({ type: 'ring', x: b.x, y: b.y, r: 470, r0: 215, delay: 0.6, dmg: 15 * m, owner: b, boom: true, color: '#ff7a3a' }); yield 0.6; b.anim = 'strike'; yield 0.25; }
      } else if (a === 'orbs') {
        b.mode = 'still'; b.anim = 'windup'; yield 0.45;
        for (let v = 0; v < 3 + ph; v++) { const n = 14 + ph * 4, off = rand(TAU); for (let i = 0; i < n; i++) shoot(b, off + i / n * TAU, 270, 9 * m, { color: '#ff7a3a' }); Sfx.play('shoot'); yield 0.45; }
        const la = leadAng(b, 420, 0.8); for (let k = -2; k <= 2; k++) shoot(b, la + k * 0.16, 420, 9 * m, { color: '#ffd76a' });
      } else if (a === 'vanish') {
        b.mode = 'still'; b.anim = 'vanish'; b.inv = 9; yield 0.45;
        const an = G.P.aim + Math.PI + rand(-0.5, 0.5); blinkTo(b, G.P.x + Math.cos(an) * 120, G.P.y + Math.sin(an) * 120);
        b.inv = 0; b.facing = angTo(b, G.P); b.anim = 'windup';
        addTele({ type: 'cone', x: b.x, y: b.y, ang: b.facing, half: 1.15, r: 170, delay: 0.5, dmg: 15 * m, owner: b, color: '#ff7a3a' });
        yield 0.5; b.anim = 'strike'; yield 0.3;
      } else if (a === 'beams') {
        b.mode = 'still'; b.anim = 'vanish'; b.inv = 9; yield 0.4; blinkTo(b, room.W / 2, room.H / 2); b.inv = 0; b.anim = 'roar'; Sfx.play('roar');
        b.lasers = { ang: rand(TAU), n: 4, warm: 1.1, t: 5.6, spin: (Math.random() < 0.5 ? 1 : -1) * 0.55, len: 900, w: 30, dmg: 11 * m };
        while (b.lasers && b.lasers.t > 0) { if (b.lasers.warm <= 0) { const off = rand(TAU); for (let i = 0; i < 6; i++) shoot(b, off + i / 6 * TAU, 170, 7 * m, { color: '#ff7a3a' }); } yield 0.8; }
        b.lasers = null;
      } else {
        b.mode = 'chase'; b.anim = 'roar';
        for (let i = 0; i < 10; i++) {
          const tx = clamp(G.P.x + (i % 3 ? rand(-260, 260) : 0), 50, room.W - 50), ty = clamp(G.P.y + (i % 3 ? rand(-260, 260) : 0), 50, room.H - 50);
          addTele({ type: 'circle', x: tx, y: ty, r: 96, delay: 0.85, dmg: 12 * m, color: '#ff7a3a', boom: true, quiet: i % 2 > 0 }); yield 0.16;
        }
        yield 0.5;
      }
    }
  }
};
function cethPhase2(b) {                                    // 凱思琳血量歸零：揭下眼罩，補滿八成血，進入第二階段
  if (b.phase) return false;
  b.phase = 1; b.maxHp = Math.round(b.maxHp * 0.8); b.hp = b.maxHp; b.inv = 2.3; b.contact = 0; b.mode = 'still'; b.anim = 'roar'; b.keep = 215;
  cancelTeles(b); G.projs = G.projs.filter(p => p.from !== 'e');
  for (const o of G.enemies) if (o !== b && !o.dead) { o.dead = true; burst(o.x, o.y, 10, '#c9a8ff'); }
  b.script = BOSS_AI.cethlenn(b); b.wait = 0.9; b.speed *= 1.15;
  banner('揭下眼罩', '凱思琳．第二階段', '#c9a8ff', 2.6); Story.bark('cethlenn', SCRIPT.boss.cethlenn.phase, 'a'); Sfx.play('roar'); shake(16); G.slowT = 0.8;
  ringFx(b.x, b.y, 400, '#c9a8ff', 0.7, true); burst(b.x, b.y, 44, '#c9a8ff', { s1: 440, l1: 1.1 });
  return true;
}
function balorPhase2(b) {
  if (b.phase) return false;
  b.phase = 1; b.maxHp = Math.round(b.maxHp * 0.85); b.hp = b.maxHp; b.inv = 2.4; b.lasers = null; b.contact = 0; b.mode = 'still'; b.anim = 'roar';
  cancelTeles(b); G.projs = G.projs.filter(p => p.from !== 'e');
  for (const o of G.enemies) if (o !== b && !o.dead) { o.dead = true; burst(o.x, o.y, 10, '#ff7a3a'); }
  b.script = BOSS_AI.balor(b); b.wait = 0.8; b.speed *= 1.15;
  banner('邪眼睜開', '巴羅爾．第二階段', '#ff5a1a', 2.6); Story.bark('balor', SCRIPT.boss.balor.phase, 'o'); Sfx.play('roar'); shake(18); G.slowT = 0.8;
  ringFx(b.x, b.y, 420, '#ff7a3a', 0.7, true); burst(b.x, b.y, 50, '#ff7a3a', { s1: 460, l1: 1.1 });
  return true;
}

/* ===== 敵人更新 ===== */
function updateEnemies(dt) {
  const P = G.P, room = G.room;
  for (const e of G.enemies) {
    if (e.dead) continue;
    e.t += dt; e.flash -= dt; e.hpShow -= dt; e.poiseT -= dt; e.slamT -= dt; if (e.hitT > 0) e.hitT -= dt;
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
      const sp = e.speed * slow;
      if (e.mode === 'chase') { const a = angTo(e, P); e.facing = a; if (dist(e, P) > e.r + P.r + 4) { vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; } }
      else if (e.mode === 'keep') {
        const dd = dist(e, P), a = angTo(e, P), f = dd < e.keep - 60 ? -1 : dd > e.keep + 60 ? 1 : 0, sa = a + Math.PI / 2 * e.strafe;
        vx = Math.cos(a) * sp * f + Math.cos(sa) * sp * 0.55; vy = Math.sin(a) * sp * f + Math.sin(sa) * sp * 0.55; e.facing = a;
        if (Math.random() < dt * 0.35) e.strafe *= -1;
      } else if (e.mode === 'dir') { vx = e.dx * e.dspeed; vy = e.dy * e.dspeed; if (e.segs) e.head = Math.atan2(e.dy, e.dx); }
      else if (e.mode === 'serpent') {
        const want = angTo(e, P) + Math.sin(e.t * 3) * 0.7; e.head += clamp(angDiff(e.head, want), -2.2 * dt, 2.2 * dt);
        vx = Math.cos(e.head) * e.sspeed; vy = Math.sin(e.head) * e.sspeed; e.facing = e.head;
      }
    }
    e.moving = !!(vx || vy);
    e.x += (vx + e.kx) * dt; e.y += (vy + e.ky) * dt; const fr = Math.exp(-7 * dt); e.kx *= fr; e.ky *= fr;
    const wall = collideRoom(e, e.def.fly || e.boss && e.segs);
    if (wall) {
      if (e.slamT > 0 && Math.hypot(e.kx, e.ky) > 150) { e.slamT = 0; e.kx = e.ky = 0; damageEnemy(e, 10 + bv('ma_slam'), { color: GODS.manannan.color }); burst(e.x, e.y, 8, '#9fe4ff'); shake(4); if (e.dead) continue; stagger(e, 0.35, true); }
      if (e.mode === 'dir' && e.wallStop) { e.mode = 'still'; e.contact = 0; shake(e.boss ? 8 : 3); burst(e.x, e.y, 8, '#cfcfcf', { glow: false }); }
      else if (e.mode === 'keep') e.strafe *= -1;
    }
    // 接觸傷害
    if (e.contact > 0 && dist(e, P) < e.r + P.r) { if (hurtPlayer(e.contact, e)) { if (!e.boss) e.contact = 0; } }
    if (e.segs) {
      let px = e.x, py = e.y;
      for (const s of e.segs) {
        const d = Math.hypot(s.x - px, s.y - py) || 1; if (d > s.gap) { s.x = px + (s.x - px) / d * s.gap; s.y = py + (s.y - py) / d * s.gap; } px = s.x; py = s.y;
        if (Math.hypot(s.x - P.x, s.y - P.y) < s.r * 0.8 + P.r && P.dashT <= 0) hurtPlayer(8 * e.dmgMul, s);
      }
      if (e.mode === 'serpent' && dist(e, P) < e.r + P.r) hurtPlayer(10 * e.dmgMul, e);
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
