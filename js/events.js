'use strict';
/* ===== 隨機事件 =====
 * 戰鬥房有一定機率發生一件事（和艾斯琳的事件互斥）。分兩類：
 *  開打就發生：野獵（幽靈獵犬一排排衝過房間，敵我都撞）、星墜（燃燒的隕石到處落下，敵我都砸）、黃金拉布列康（抱著金罐逃跑，十秒內抓到才有獎）
 *  清場後出現：許願井、仙女環、寶箱（可能是寶箱怪）、奧格姆石碑之謎、血誓祭壇
 * 房間物件放在 room.objs（kind 依事件而定），像素、2.5D、3D 都會畫。 */
const EVENTS = {
  hunt: { when: 'start', w: 1, name: '野獵', sub: '幽靈獵犬正穿過這片土地——小心牠們的路線' },
  meteor: { when: 'start', w: 1, name: '星墜之夜', sub: '燃燒的星星正往下掉，敵人也躲不掉' },
  lepre: { when: 'start', w: 1.2, name: '黃金拉布列康', sub: '抓住他！十秒內不打倒，他就帶著金罐溜了' },
  wishwell: { when: 'post', w: 1.2, name: '許願井' },
  ring: { when: 'post', w: 1, name: '仙女環' },
  chest: { when: 'post', w: 1.2, name: '寶箱' },
  riddle: { when: 'post', w: 1, name: '奧格姆石碑' },
  altar: { when: 'post', w: 0.8, name: '血誓祭壇' }
};
const RIDDLES = [
  ['我有床卻從不睡，有口卻從不說話，一直在跑卻沒有腿。', '河', ['風', '影子']],
  ['我沒有翅膀卻會飛，沒有眼睛卻會哭。', '雲', ['鳥', '箭']],
  ['餵我，我就活；給我喝水，我就死。', '火', ['樹', '狗']],
  ['只要說出我的名字，我就消失了。', '沉默', ['秘密', '影子']],
  ['有頭、有尾，卻沒有身體。', '硬幣', ['蛇', '彗星']],
  ['我越多，你看見的就越少。', '黑暗', ['星星', '樹葉']],
  ['得先把我打破，才能用我。', '蛋', ['承諾', '石頭']],
  ['我一直在你前面，卻永遠追不上。', '明天', ['影子', '地平線']],
  ['你越拿走我，我就變得越大。', '洞', ['債', '月亮']]
];

function eventRoll(d, room) {                               // 進房時擲：開打的事件立刻開始，清場的事件記下來
  const run = G.run; if (window.BT || d.type !== 'combat' || run.roomNo < 2 || room.rangerEv || room.q || Math.random() > 0.42) return;
  const ks = Object.keys(EVENTS).filter(k => k !== run.lastEv), tot = ks.reduce((s, k) => s + EVENTS[k].w, 0); let r = Math.random() * tot, ev = ks[0];
  for (const k of ks) { r -= EVENTS[k].w; if (r <= 0) { ev = k; break; } }
  room.ev = ev; run.lastEv = ev; run.evN = (run.evN || 0) + 1; fateSet('ev_' + ev);
  if (EVENTS[ev].when === 'start') after(1.0, () => { if (G.room === room && G.state === 'play') { banner(EVENTS[ev].name, EVENTS[ev].sub, '#c8f0ff'); EV_START[ev](room); } });
}
function eventClear(room) { if (room.ev && EVENTS[room.ev].when === 'post' && !room.evPlaced) { room.evPlaced = true; after(1.1, () => { if (G.room === room) EV_POST[room.ev](room); }); } }
function eventSpot(room) {                                  // 清場後放道具的位置：離主角不遠（畫面內），但避開獎勵、門和障礙物
  let best = null, bs = -1e9;
  for (let i = 0; i < 60; i++) {
    const p = randSpot(40), dP = Math.hypot(p.x - G.P.x, p.y - G.P.y), pk = room.pickup; let clear = 1e9;
    if (pk) clear = Math.hypot(p.x - pk.x, p.y - pk.y); for (const d of room.doors) clear = Math.min(clear, Math.hypot(p.x - d.ix, p.y - d.iy));
    const s = Math.min(clear, 200) - Math.abs(dP - 220) * 0.8; if (s > bs) { bs = s; best = p; }
  }
  return best || { x: room.W / 2, y: room.H / 2 };
}
function evBonus(room, text, give) { room.evBonus = { text, give }; }   // 開打型事件：清場時再發獎

/* ---------- 開打型 ---------- */
const EV_START = {
  hunt(room) { room.evT = 1.2; room.evOn = 'hunt'; evBonus(room, '野獵留下了獵物', () => { G.run.keys++; G.run.gold += 25; notice('+1 銀枝　+25 環幣', '#9fd8ff'); }); },
  meteor(room) { room.evT = 0.8; room.evOn = 'meteor'; evBonus(room, '一顆星星落在你腳邊', () => gainRune(wantedRune(), 1)); },
  lepre(room) {
    const p = eventSpot(room), e = spawnEnemy('lepre', p.x, p.y, {}); e.golden = true; e.state = 'active'; e.hp = e.maxHp = Math.round(e.maxHp * 0.8); e.escape = 10; room.evOn = 'lepre';
    burst(e.x, e.y, 18, '#ffd76a', { s1: 200, vz1: 200 }); say(e, pick(['嘿嘿，抓不到！', '金子是我的！', '你跑得過拉布列康？']));
  }
};
/* ---------- 清場型 ---------- */
const EV_POST = {
  wishwell(room) {
    const p = eventSpot(room); room.objs.push({ kind: 'wishwell', x: p.x, y: p.y, r: 30, get label() { return G.run.gold >= 30 ? '丟 30 環幣許願' : '許願井（需要 30 環幣）'; }, fn: o => {
      if (G.run.gold < 30) { Sfx.play('deny'); notice('環幣不夠', '#ff9a8a'); return; }
      G.run.gold -= 30; o.used = true; Sfx.play('coin'); const r = Math.random(), P = G.P; ringFx(o.x, o.y, 90, '#8fe0ff', 0.5); burst(o.x, o.y, 16, '#8fe0ff', { s1: 140, vz1: 260 });
      if (r < 0.35) { healPlayer(P.maxHp * 0.35); notice('井水湧了上來，傷口不痛了', '#8fe0ff'); }
      else if (r < 0.6) { const id = wantedRune(); gainRune(id, 1); notice('井底浮出一塊符石', runeColor(id)); }
      else if (r < 0.8) { room.pickup = { x: o.x, y: o.y + 70, reward: { type: 'pom' }, t: 0 }; notice('有位神明聽見了你的願望', '#ffe08a'); }
      else if (r < 0.95) { G.run.gold += 60; notice('井裡的人把錢加倍還你：+60 環幣', '#ffd76a'); }
      else { hurtPlayer(10, null, true); notice('一隻冰冷的手抓住了你……', '#9fb8ff'); }
    } });
  },
  ring(room) {
    const p = eventSpot(room); room.objs.push({ kind: 'ring', x: p.x, y: p.y, r: 46, label: '踏進仙女環', fn: o => {
      o.used = true; ringFx(o.x, o.y, 130, '#f0b8ff', 0.6); burst(o.x, o.y, 24, '#f0b8ff', { s1: 160, vz1: 240 }); Sfx.play('boon');
      if (Math.random() < 0.5) { room.pickup = { x: o.x, y: o.y, reward: { type: 'boon', god: runGod(), elite: true }, t: 0 }; notice('仙子們祝福了你', '#f0b8ff'); }
      else {
        notice('仙子們在惡作劇！', '#f0b8ff'); const n = 4 + G.run.biome;
        for (let i = 0; i < n; i++) { const a = i / n * TAU, e = spawnEnemy('wisp', o.x + Math.cos(a) * 160, o.y + Math.sin(a) * 160, {}); e.state = 'active'; }
        room.evFight = () => { G.run.gold += 40; notice('仙子們玩夠了，丟下一袋環幣：+40', '#ffd76a'); };
      }
    } });
  },
  chest(room) {
    const p = eventSpot(room); room.objs.push({ kind: 'chest', x: p.x, y: p.y, r: 22, label: '打開寶箱', fn: o => {
      o.used = true; o.open = G.t;
      if (Math.random() < 0.68) { const g = Math.round((32 + Math.random() * 26) * (1 + 0.3 * G.run.biome)); G.run.gold += g; G.run.keys++; notice(`寶箱裡有 ${g} 環幣和 1 根銀枝`, '#ffd76a'); burst(o.x, o.y, 20, '#ffd76a', { s1: 160, vz1: 320 }); Sfx.play('coin'); if (Math.random() < 0.35) gainRune(wantedRune(), 1); }
      else {                                               // 寶箱怪：箱子張嘴跳起來
        o.mimic = true; for (let i = 0; i < 4; i++) PX.later(() => { PROPS.mimic(i); }); room.objs = room.objs.filter(x => x !== o); const M = MIMIC, e = spawnEnemy(M.kind, o.x, o.y, { elite: true, mini: M }); e.state = 'active'; e.mimicT = 0;
        shake(8); Sfx.play('roar'); notice('是寶箱怪！', '#ff8a6a'); room.evFight = () => { const g = Math.round(75 * (1 + 0.3 * G.run.biome)); G.run.gold += g; G.run.keys += 2; notice(`寶箱怪吐出 ${g} 環幣和 2 根銀枝`, '#ffd76a'); gainRune(wantedRune(), 1); };
      }
    } });
  },
  riddle(room) {
    const p = eventSpot(room), q = pick(RIDDLES); room.objs.push({ kind: 'riddle', x: p.x, y: p.y, r: 22, label: '閱讀奧格姆石碑', fn: o => { o.used = true; UI.riddle(q, ok => {
      if (ok) { fateAdd('riddle'); room.pickup = { x: o.x, y: o.y + 70, reward: Math.random() < 0.5 ? { type: 'boon', god: runGod(), elite: true } : { type: 'pom' }, t: 0 }; gainRune(wantedRune(), 1); ringFx(o.x, o.y, 110, '#8ad0ff', 0.5); notice('石碑的刻痕亮了起來', '#8ad0ff'); }
      else { o.cracked = true; hurtPlayer(Math.round(G.P.maxHp * 0.1), null, true); shake(6); notice('石碑裂開了，碎石打在你身上', '#ff9a8a'); }
    }); } });
  },
  altar(room) {
    const p = eventSpot(room); room.objs.push({ kind: 'altar', x: p.x, y: p.y, r: 26, label: '在祭壇立下血誓', fn: o => { o.used = true; G.paused = true; UI.altar(yes => {
      G.paused = false; if (!yes) { o.used = false; return; }
      G.run.curse = 3; G.run.gold += 60; for (let i = 0; i < 2; i++) gainRune(wantedRune(), 1); o.lit = true; flashScreen('#ff3a3a', 0.3, 0.5); ringFx(o.x, o.y, 140, '#ff4a4a', 0.6); Sfx.play('roar'); notice('+60 環幣——接下來三間房，敵人更強', '#ff6a6a');
    }); } });
  }
};
/* 寶箱怪：一隻小首領等級的菁英，不在小首領輪替裡 */
const MIMIC = { id: 'mimic', name: '寶箱怪', title: '張嘴的寶箱', kind: 'hound', hp: 0.5, dmg: 12, speed: 260, r: 20, color: '#ffd76a', keep: 0, say: ['嘎！', '……', '嘎嘎嘎！'] };

/* ---------- 每幀 ---------- */
function updateEvents(dt) {
  const room = G.room; if (!room || G.state !== 'play') return;
  if (room.evOn === 'hunt' && !room.cleared) {
    room.evT -= dt; if (room.evT <= 0) {
      room.evT = rand(2.6, 3.4); const foes = G.enemies.filter(e => !e.dead && !e.passive && e.state === 'active'), r0 = Math.random(), aim = r0 < 0.5 ? G.P : r0 < 0.85 && foes.length ? pick(foes) : null;   // 路線多半穿過你或某個敵人
      const vert = Math.random() < 0.5, pos = aim ? clamp((vert ? aim.x : aim.y) + rand(-30, 30), 80, (vert ? room.W : room.H) - 80) : vert ? rand(120, room.W - 120) : rand(120, room.H - 120), fromA = Math.random() < 0.5;   // 一條橫越整個房間的獵犬路線
      const x0 = vert ? pos : fromA ? -40 : room.W + 40, y0 = vert ? (fromA ? -40 : room.H + 40) : pos, ang = vert ? (fromA ? Math.PI / 2 : -Math.PI / 2) : (fromA ? 0 : Math.PI), L = vert ? room.H + 80 : room.W + 80, dmg = Math.round(14 * G.run.dmgScale);
      addTele({ type: 'line', x: x0, y: y0, ang, len: L, w: 96, delay: 1.0, dmg, color: '#9fd8ff', onDone() {
        for (const e of G.enemies) if (!e.dead && !e.passive && e.state === 'active' && inLine(x0, y0, ang, L, 96, e)) damageEnemy(e, Math.round(40 * G.run.hpScale), { color: '#9fd8ff' });
        G.hounds.push({ x0, y0, ang, L, t: 0, dur: 0.55 }); shake(4); Sfx.play('roar');
      } });
    }
  }
  if (room.evOn === 'meteor' && !room.cleared) {
    room.evT -= dt; if (room.evT <= 0) {
      room.evT = rand(0.7, 1.1); const near = Math.random() < 0.45, x = near ? clamp(G.P.x + rand(-140, 140), 60, room.W - 60) : rand(80, room.W - 80), y = near ? clamp(G.P.y + rand(-140, 140), 60, room.H - 60) : rand(80, room.H - 80);
      G.meteors.push({ x, y, t: 0, dur: 1.0 });
      addTele({ type: 'circle', x, y, r: 74, delay: 1.0, dmg: Math.round(12 * G.run.dmgScale), color: '#ff8a3a', quiet: true, onDone() {
        boomFx(x, y, 100, '#ff8a3a'); Sfx.play('explode'); shake(5); for (const e of G.enemies) if (!e.dead && !e.passive && e.state === 'active' && Math.hypot(e.x - x, e.y - y) < 74 + e.r) damageEnemy(e, Math.round(30 * G.run.hpScale), { color: '#ff8a3a' });
        G.zones.push({ from: 'e', kind: 'lava', x, y, r: 46, dur: 2.2, t: 0, tick: 0.5, acc: 0 });
      } });
    }
  }
  for (const e of G.enemies) if (e.golden && !e.dead) {     // 黃金拉布列康：十秒後溜走
    e.escape -= dt; if (Math.random() < dt * 14) burst(e.x, e.y, 1, '#ffd76a', { s1: 30, vz1: 60, z: 10 });
    if (e.escape <= 0) { burst(e.x, e.y, 20, '#ffd76a', { s1: 200, vz1: 200 }); e.dead = true; notice('拉布列康帶著金罐溜了！', '#c8a040'); Sfx.play('dash'); }
  }
  if (room.evFight && isCalm()) { const f = room.evFight; room.evFight = null; f(); }
  if (room.cleared && room.evBonus) { const b = room.evBonus; room.evBonus = null; after(0.8, () => { notice(b.text, '#c8f0ff'); b.give(); }); }
  for (const h of G.hounds) h.t += dt; G.hounds = G.hounds.filter(h => h.t < h.dur);
  for (const m of G.meteors) m.t += dt; G.meteors = G.meteors.filter(m => m.t < m.dur);
}
function goldenLoot(e) {                                    // 抓到黃金拉布列康
  const g = Math.round(60 * (1 + 0.3 * G.run.biome)); G.run.gold += g; notice(`抓到了！金罐裡有 ${g} 環幣`, '#ffd76a'); burst(e.x, e.y, 30, '#ffd76a', { s1: 260, vz1: 360 }); Sfx.play('coin');
  if (Math.random() < 0.45) gainRune(wantedRune(), 1, 0.6);
  fateAdd('lepre');
}
