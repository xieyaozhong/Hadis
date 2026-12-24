'use strict';
/* ===== HADIS 彼世歸途 — 後院：艾明．阿布拉赫 =====
   大廳南邊的門走出去就是蘋果園。跟大廳一樣是一間 hub 房間（room.yard），共用 hall.js 的介面與互動。
   - 夥伴　pets.js 的六隻小獸各有自己的窩；走過去摸摸牠、聽牠的故事、選誰跟著出門
   - 銀蘋果樹　走得夠遠回來就會結一顆；摘一顆，下一輪出發時吃掉（下面的 APPLES）
   - 立石　十三名首領各一塊，打倒過就會亮；摸著石頭可以在回憶裡再打一次（MEMO），中央的火盆是連戰
   畫面在 pxyard.js。 */

/* ---------- 銀蘋果：每顆味道不同，只管一輪 ---------- */
const APPLES = {
  red: { name: '紅頰', color: '#ff7a6a', desc: '生命上限 +20', on: (run, P) => { P.maxHp += 20; P.hp += 20; } },
  gold: { name: '金皮', color: '#ffd24a', desc: '出發時就帶著 80 環幣', on: run => { run.gold += 80; } },
  bloom: { name: '花香', color: '#ffb0d0', desc: '第一次選祝福時，三個都是史詩', on: run => { run.epic = 1; } },
  wind: { name: '風聲', color: '#a8f0d8', desc: '衝刺次數 +1', on: (run, P) => { P.dashMax++; P.dashes++; } },
  frost: { name: '霜皮', color: '#a8dcff', desc: '受到的傷害 −12%', on: () => { } },
  ember: { name: '火核', color: '#ff9a4a', desc: '造成的傷害 +10%', on: () => { } },
  honey: { name: '蜂蜜', color: '#ffc86a', desc: '夥伴的傷害 +40%，默契加倍', on: run => { run.honey = 1; } },
  dew: { name: '露水', color: '#9ae0ff', desc: '每走進新的一層，回復 35% 生命', on: () => { } },
  star: { name: '星光', color: '#d8b8ff', desc: '這一輪帶回的歐甘石 +25%', on: () => { } }
};
const APPLE = {
  st() { const a = SAVE.apple || (SAVE.apple = { n: 1, pick: null, opts: null }); return a; },
  is(k) { return !!(G.run && G.run.apple === k); },
  opts() { const a = this.st(); if (!a.opts || a.opts.some(k => !APPLES[k])) { a.opts = shuffle(Object.keys(APPLES)).slice(0, 3); saveGame(); } return a.opts; },
  take(k) { const a = this.st(); if (a.n < 1 || !APPLES[k]) return false; a.n--; a.pick = k; a.opts = null; saveGame(); return true; },
  start(run, P) { const a = this.st(); if (!a.pick || window.BT) return; const k = a.pick; a.pick = null; run.apple = k; APPLES[k].on(run, P); after(2, () => notice(`咬了一口「${APPLES[k].name}」：${APPLES[k].desc}`, APPLES[k].color)); },
  end(run) { if (window.BT || run.depth < 4) return; const a = this.st(); if (a.n < 3) a.n++; }
};

/* ---------- 立石：順序就是圈子的順序，也是連戰的順序 ---------- */
const STONES = [['dullahan', 0], ['queen', 0], ['crom', 1], ['beowulf', 1], ['dragon', 1], ['balor', 2], ['cethlenn', 2], ['beithir', '3m'], ['ramhorn', '3m'], ['oilliph', '3m'], ['ddraig', 3], ['caoranach', 3], ['meiche', 3]];
const STONE_SAY = {
  dullahan: '石頭裡有馬蹄聲，繞著圈，一直沒有停。', queen: '靠近的時候，聞得到宴席上的花香。', crom: '底下埋著很多很小的鞋子。沒有人敢動。', beowulf: '有人在石頭背後刻了一艘船，船頭朝著北方。', dragon: '石頭是燙的。下雨的時候會冒煙。',
  balor: '不管站在哪裡，上面的眼睛都在看你。', cethlenn: '她大概早就知道，你會來摸這塊石頭。', beithir: '頭髮會豎起來。手要放輕一點。', ramhorn: '摸起來像銀的，聽起來也像。', oilliph: '把耳朵貼上去，裡面有人在吹風笛。',
  ddraig: '一邊燙，一邊冰，中間剛剛好。', caoranach: '石頭腳下永遠是濕的。水是紅的。', meiche: '三個心跳。仔細聽，是同一個節奏。'
};
const MEDAL = ['', '銅', '銀', '金'], MEDAL_HIT = [0, 999, 6, 2], MEDAL_PAY = [null, { dark: 12 }, { dark: 18, keys: 1 }, { dark: 25, rune: 1 }];
const stoneDef = id => BOSSES.concat(...ALT_BOSS, CH4_MID).find(d => d.id === id), stoneLit = id => (Story.st().kills[id] || 0) > 0, stonesLit = () => STONES.filter(s => stoneLit(s[0]));

const YARD_INTRO = [['dagda', 's', '（從屋裡喊）後門開了就別關，讓風進來！'], ['cael', 'o', '這裡是……'], ['dagda', 'n', '（從屋裡喊）艾明．阿布拉赫，蘋果的平原。以前整個彼世的人，都來這裡偷摘。'], ['narr', 'n', '月光底下，銀色的蘋果輕輕碰在一起，聲音像鈴。園子最深處，十三塊石頭圍成一圈。'], ['dagda', 'n', '（從屋裡喊）那些石頭會記得你打倒過誰。想練手，就去摸亮著的那幾塊。'], ['dagda', 's', '（從屋裡喊）還有，門邊那一隻等你很久了！你自己去看！']];

const YARD = (function () {
  const W = 900, H = 1190, CX = 450, A = HALLART, Y = YARDART, O = { cx: 450, cy: 900, rx: 246, ry: 212 };
  const on = () => HALL.on() && !!G.room.yard;
  let S = {}, face = null, sayT = 6;
  /* 每隻夥伴的窩：位置、在那裡最常做的事 */
  const HOME = { bran: { x: 322, y: 122, r: 40 }, star: { x: 316, y: 590, r: 0, perch: 118 }, pig: { x: 128, y: 700, r: 34 }, cat: { x: 644, y: 150, r: 46 }, hind: { x: 730, y: 556, r: 60 }, dragon: { x: 786, y: 716, r: 0 } }, TREE = [186, 540], POND = [716, 348];

  function build() {
    const room = { type: 'hub', hub: true, yard: true, reward: null, elite: false, biome: 0, haz: [], pits: [], pots: [], mv: [], hzT: 0, pillars: [], solids: [], lava: [], doors: [], objs: [], torches: [], decor: [], lights: [], cleared: true, special: true, waves: [], waveIdx: 0, waveDelay: 1, pickup: null, cv: null, W, H, plain: 1, t0: G.t, amb: '#8094bc' };
    room.scene = { name: '後院' }; room.pal = Object.assign({}, BIOMES[0].pal, { trim: '#c8e0ff', glow: '#ffc060', ember: '#d8f0ff', stone: '#74808e', moss: '#4a7a4a', void1: '#0c1626' }); S = { trees: [], stones: {}, room };
    const solid = (x, y, r) => room.pillars.push({ x, y, r, hide: true }), decor = (x, y, paint, o) => { const q = o || {}; q.x = x; q.y = y; q.paint = paint; room.decor.push(q); return q; }, spot = o => { o.kind = 'hall'; room.objs.push(o); return o; }, light = (x, y, z, r, col, k, glow) => room.lights.push({ x, y, z, r, col, k, glow }), put = (fn, sw) => (c, x, y) => { if (sw) A.sh(c, x, y, sw); A.put(c, fn(), x, y); };

    /* 後門 */
    decor(CX, 10, Y.drawDoor); solid(CX - 62, 2, 30); solid(CX + 62, 2, 30); light(CX, 40, 20, 260, '#ffb060', 0.85, 0.1); for (const x of [146, 754]) light(x, 34, 60, 190, '#ff9a4a', 0.5); for (const x of [150, 450, 750]) light(x, -230, 0, 330, '#a8bcec', 0.62);   // 照在屋頂上的月光
    spot({ x: CX, y: 34, r: 40, icon: 'door', label: '進屋', card: () => ({ t: '達格達的大廳', c: '#ffc86a', s: '粥的味道從門裡飄出來。', ask: '進屋' }), fn: () => out() });
    /* 食盆：夥伴的選單 */
    decor(556, 118, put(Y.bowl, 9)); solid(556, 112, 16); spot({ x: 556, y: 134, r: 16, icon: 'triskele', label: '夥伴', card: () => { const c = PET.cur(); return { t: '夥伴的食盆', c: '#ffd86a', s: c ? `${PETS[c].name}會跟著你出門。在這裡餵食、看牠們的本事、換一隻帶。` : '在這裡餵食、看牠們的本事、選一隻跟你出門。', ask: '看看' }; }, fn: () => open(() => UI.pets()) });
    /* 燈柱 */
    for (const [x, y, f] of [[372, 92, 1], [528, 92, 0], [388, 636, 1], [512, 636, 0]]) { decor(x, y, Y.drawPost, { f }); solid(x, y - 4, 9); light(x + (f ? -28 : 28), y, 84, 230, '#ffc070', 0.72, 0.08); }
    /* 樹：銀蘋果樹在左邊，三棵小的在角落 */
    const tree = (x, y, v) => { S.trees.push(decor(x, y, Y.drawTree, { v, a: 1 })); solid(x, y - 6, v ? 22 : 30); }; tree(TREE[0], TREE[1], 0); tree(848, 226, 1); tree(70, 1130, 2); tree(838, 1150, 1); light(TREE[0], TREE[1], 210, 420, '#c8f4ff', 0.72); light(848, 226, 120, 220, '#ffd8e8', 0.34);
    S.fruit = decor(TREE[0], TREE[1] + 1, fruit); spot({ x: TREE[0] + 10, y: TREE[1] + 32, r: 34, icon: 'sun', alert: () => APPLE.st().n > 0 && !APPLE.st().pick, label: '銀蘋果樹', card: () => { const a = APPLE.st(); return { t: '銀蘋果樹', c: '#d8f4ff', s: a.pick ? `口袋裡已經有一顆「${APPLES[a.pick].name}」：${APPLES[a.pick].desc}。` : a.n ? `枝頭熟了 ${a.n} 顆。摘一顆，下次出發時吃掉。` : '還沒有熟的。走遠一點再回來，就會多結一顆。', ask: a.n ? '摘蘋果' : '看看' }; }, fn: () => open(() => UI.apples()) });
    /* 池子 */
    decor(0, 1, (c, x, y, t) => Y.sky(c, t, W)); decor(POND[0], POND[1] - 70, (c, x, y, t) => Y.drawPond(c, x, y + Math.round(70 * PX.K), t)); for (const [dx, r] of [[0, 56], [-68, 46], [68, 46], [-114, 30], [114, 30]]) solid(POND[0] + dx, POND[1], r); light(POND[0], POND[1] - 10, 0, 300, '#9ac0ff', 0.5);
    /* 窩 */
    decor(HOME.bran.x, HOME.bran.y - 16, put(Y.strawbed)); decor(HOME.cat.x + 26, HOME.cat.y - 32, put(Y.chest, 20)); solid(HOME.cat.x + 26, HOME.cat.y - 38, 24); decor(HOME.star.x - 3, HOME.star.y, Y.drawPost, { f: 0 }); solid(HOME.star.x - 3, HOME.star.y - 4, 9); light(HOME.star.x + 26, HOME.star.y, 84, 200, '#ffc070', 0.6, 0.08);
    decor(HOME.dragon.x, HOME.dragon.y - 14, put(Y.nest)); solid(HOME.dragon.x, HOME.dragon.y - 18, 40); light(HOME.dragon.x, HOME.dragon.y, 10, 150, '#ff9a5a', 0.55);
    /* 籬笆 */
    for (const [x, y, v] of [[60, 812, 0], [850, 826, 1]]) { decor(x, y, put(() => Y.wattle(v))); for (const d of [-30, 0, 30]) solid(x + d, y - 6, 14); }

    /* 石圈：十三塊立石，北邊留一個缺口 */
    STONES.forEach(([id, b], i) => {
      const a = -Math.PI / 2 + (i + 1) / 14 * TAU, x = O.cx + Math.cos(a) * O.rx, y = O.cy + Math.sin(a) * O.ry, d = stoneDef(id), col = CAST[id].color, q = S.stones[id] = decor(x, y, Y.drawStone, { i, id, col, a: 1, lit: stoneLit(id) ? 1 : 0, get medal() { return MEMO.best(id).m || 0; } }); solid(x, y - 4, 18); if (q.lit) light(x, y, 60, 150, col, 0.5);
      const ix = O.cx + Math.cos(a) * (O.rx - 26), iy = O.cy + Math.sin(a) * (O.ry - 20) + 4; spot({ x: ix, y: iy, r: 0, stone: id, icon: 'stone', get label() { return stoneLit(id) ? d.name : '暗著的立石'; }, card: () => { const m = MEMO.best(id); return stoneLit(id) ? { t: d.name + '的立石', c: col, s: STONE_SAY[id] + (m.m ? `　${MEDAL[m.m]}　最快 ${fmtT(m.t)}　最少被打中 ${m.h} 下` : ''), ask: '再打一次' } : { t: Story.seen('boss_' + id) ? d.name + '的立石' : '暗著的立石', c: '#8a98a8', s: Story.seen('boss_' + id) ? '還暗著。打倒過才會亮。' : '上面刻著你沒見過的東西。', ask: '摸一下' }; }, fn: () => { if (stoneLit(id)) { open(() => UI.stone(id)); return; } Sfx.play('deny'); notice('石頭是冷的', '#8a98a8'); } });
    });
    S.fire = decor(O.cx, O.cy, Y.drawBrazier, { get n() { return stonesLit().length; } }); solid(O.cx, O.cy - 4, 30); const nl = stonesLit().length; if (nl) light(O.cx, O.cy, 60, 260 + nl * 12, '#ffa850', 0.8, 0.1);
    spot({ x: O.cx, y: O.cy + 26, r: 20, icon: 'sun', label: '圈子中央的火', card: () => { const n = stonesLit().length, r = MEMO.st().chain || 0; return { t: '圈子中央的火', c: '#ffb050', s: n < 3 ? `亮三塊石頭，火才會旺起來（現在 ${n} 塊）。` : `一個接一個，從最早的石頭開始打。${r ? `最多連過 ${r} 個。` : ''}`, ask: n < 3 ? '烤烤手' : '看看' }; }, fn: () => { if (stonesLit().length < 3) { Sfx.at('crackle', G.P, 0.6); notice('暖暖的', '#ffb050'); return; } open(() => UI.chain()); } });

    guests(room); room.solids = room.pillars.concat(room.objs.filter(o => o.solid)); return room;
  }
  /* 樹上熟了的那幾顆：會發亮，慢慢晃 */
  function fruit(c, x, y, t) { const n = APPLE.st().n; for (let i = 0; i < n; i++) { const [dx, dy] = [[-26, -58], [4, -50], [31, -60]][i], X = x + dx + Math.round(Math.sin(t * 1.4 + i * 2) * 1), Yy = y + dy, C = ['#ffd24a', '#ff8a7a', '#a8dcff'][i]; A.lum(c, X, Yy, '#ffffff', 11, 0.4 + 0.1 * Math.sin(t * 2 + i)); A.px(c, X, Yy - 7, 1, 4, '#5e7084'); A.px(c, X - 3, Yy - 3, 7, 6, '#1a2430'); A.px(c, X - 2, Yy - 4, 5, 8, '#1a2430'); A.px(c, X - 2, Yy - 3, 5, 6, C); A.px(c, X - 3, Yy - 2, 7, 4, C); A.px(c, X - 2, Yy - 2, 2, 2, '#ffffff'); A.px(c, X + 1, Yy + 1, 2, 1, 'rgba(0,0,0,0.3)'); A.px(c, X + 1, Yy - 6, 3, 1, '#7cc08a'); } }

  /* ================= 夥伴在自己的窩裡 ================= */
  function guests(room) {
    S.pets = []; const cur = PET.cur(), D = PET.data().got;
    for (const id of PET_ORDER) {
      const h = HOME[id], egg = PETS[id].egg && D[id] && !D[id].born; if (egg) { S.egg = room.decor.push({ x: h.x, y: h.y - 13, paint: (c, x, y, t) => { const u = t % 5; A.put(c, PETART.egg(3 - PET.eggLeft(), u < 0.5 ? 1 + (Math.floor(u * 9) & 1) : 0), x, y - 3); A.lum(c, x - 4, y - 12, '#ff7a5a', 12, 0.24); A.lum(c, x + 4, y - 12, '#a8dcff', 12, 0.24); } }); room.objs.push({ kind: 'hall', x: h.x, y: h.y + 8, r: 20, icon: 'triskele', egg: 1, talky: true, alert: () => !D[id].told, label: '蛋', card: () => ({ t: '一半紅、一半白的蛋', c: '#ff9a8a', s: D[id].told ? `殼上有 ${['好幾道', '兩道', '一道', '一道細細的'][PET.eggLeft()] || '一道'}裂痕。再出門 ${PET.eggLeft()} 趟，牠就聽夠了。` : '摸起來一邊燙，一邊冰。', ask: D[id].told ? '敲一敲' : '看看' }), fn: () => { if (!D[id].told) { talk(() => Story.play(PET_TALE.egg, () => { D[id].told = 1; D[id].run0 = SAVE.stats.runs; saveGame(); back(); })); return; } Sfx.at('shell', G.P, 0.5); after(0.35, () => Sfx.at('shell', G.P, 0.3)); notice('裡面也敲了兩下', '#ff9a8a'); } }); continue; }
      if (!PET.has(id)) continue; if (id === cur) { room.objs.push(friend(id, () => PET.L[0])); continue; }
      const q = nestle(id, h, room); if (id === 'bran' && PET.lvOf('bran') >= 3) nestle('sceo', { x: h.x - 44, y: h.y + 26, r: 40 }, room, true); void q;
    }
  }
  function nestle(id, h, room, mute) { const lv = PET.lvOf(id === 'sceo' ? 'bran' : id), q = PET.mk(id, lv, { x: h.x, y: h.y, st: 'free', home: h, m: 'rest', mt: rand(2, 6), sit: true, face: h.x > CX ? -1 : 1, z: 0 }); if (h.perch) q.perch = h.perch; if (id === 'dragon') q.perch = 7; S.pets.push(q); if (!mute) room.objs.push(friend(id, () => q)); return q; }
  /* 走近夥伴：有新故事就先聽；不然先摸摸牠，摸過了再問要不要帶牠出門 */
  function friend(id, get) {
    const p = PETS[id], q = () => get() || { x: -999, y: -999 }; let pet = -9;
    return { kind: 'hall', get x() { return q().x; }, get y() { return q().y + (HOME[id].perch ? 14 : 6); }, r: id === PET.cur() ? -999 : HOME[id].perch ? 22 : id === 'dragon' ? 26 : 8, mine: id === PET.cur(), pid: id, top: HOME[id].perch ? 62 : 34, icon: 'triskele', talky: true, alert: () => PET.tale(id) !== null, get label() { return p.name; }, card: () => { const lv = PET.lvOf(id), t = PET.tale(id), cur = PET.cur() === id; return { t: `${p.name}　第 ${lv} 級`, c: p.color, s: t !== null ? '牠好像有事要告訴你。' : cur ? `正跟著你。${p.trait}。` : `${p.title}。${p.trait}。`, ask: t !== null ? '蹲下來' : G.t - pet < 5 ? cur ? '看看牠的本事' : `帶${p.name}出門` : '摸摸牠' }; }, fn: () => {
      const t = PET.tale(id); if (t !== null) { tell(id, t); return; } const g = q(); if (g.x < -900) return; if (G.t - pet < 5) { pet = -9; if (PET.cur() === id) open(() => UI.pets(id)); else call(id); return; } pet = G.t; PET.petting(g); g.nap = false; g.sit = false; if (id === 'bran') { const s = S.pets.find(k => k.id === 'sceo'); if (s) after(0.4, () => { s.nap = s.sit = false; PET.go(s, 'happy', { T: 1.2 }); }); }
    } };
  }
  function tell(id, t) { talk(() => Story.play(PET_TALE[id][t], () => { const g = PET.data().got[id]; g.t = t + 1; saveGame(); back(); if (t === 0 && !PET.cur()) call(id); else if (t === 0) after(0.4, () => notice(`${PETS[id].name}住進了後院`, PETS[id].color)); })); }
  /* 換一隻帶在身邊：原本跟著的那隻走回窩裡 */
  function call(id) { const old = PET.L.slice(), oc = PET.cur(); PET.data().on = id; saveGame(); const from = S.pets.filter(q => q.id === id || id === 'bran' && q.id === 'sceo'); refresh(); from.forEach((q, i) => { const n = PET.L[i]; if (n) { n.x = q.x; n.y = q.y; n.z = q.z; n.idle = 0; } }); if (oc) for (const q of S.pets) { const o = old.find(k => k.id === q.id); if (o) { q.x = o.x; q.y = o.y; q.z = o.z; q.m = 'home'; q.sit = false; } } PET.cry(id); notice(`${PETS[id].name}跟著你`, PETS[id].color); ringFx(G.P.x, G.P.y, 90, PETS[id].color, 0.4, true); }
  function refresh() { const room = G.room; if (!on()) return; PET.enter(); room.objs = room.objs.filter(o => !o.pid && !o.egg); if (S.egg) { room.decor = room.decor.filter((d, i) => i !== S.egg - 1); S.egg = 0; } guests(room); PET.guests = S.pets; }

  /* ================= 進出 ================= */
  function enter(from, id) {
    PX.clear(); if (from !== 'hall' || !G.run || !G.run.hub) { G.run = HALL.run(); G.P = newPlayer(SAVE.weapon); } resetLists(); G.cb = null; G.notices = []; G.banner = null; G.state = 'play'; G.paused = false; UI.hide(); Input.clear(); Story.hideBark(); fateCheck();
    const fresh = PET.check(), room = G.room = build(); room.cv = null; buildRoomCanvas(room); Y.dress(room.cv.getContext('2d'), room, { cx: O.cx, cy: O.cy, rx: O.rx, ry: O.ry, path: [[CX, 60, CX, 660, 15], [420, 470, 290, 540, 3], [480, 440, 640, 500, 4], [420, 600, 220, 680, 5], [480, 600, 690, 690, 5]], glade: [HOME.hind.x, HOME.hind.y], mud: [HOME.pig.x, HOME.pig.y], pond: POND, fall: [[TREE[0], TREE[1], ['#ffffff', '#c8e8f0', '#a8d0dc'], 90, 58], [848, 226, ['#ffd8e4', '#ffb0c8', '#ffffff'], 60, 42], [838, 1150, ['#ffd8e4', '#ffb0c8'], 50, 40]] });
    const P = G.P, st = id && S.stones[id]; P.x = st ? lerp(O.cx, st.x, 0.7) : from === 'fire' ? O.cx : CX; P.y = st ? lerp(O.cy, st.y, 0.7) + 6 : from === 'fire' ? O.cy + 74 : 84; P.aim = P.moveAng = st ? Math.atan2(st.y - P.y, st.x - P.x) : from === 'fire' ? -Math.PI / 2 : Math.PI / 2; P.inv = 0; P.trail = []; P._cape = null; P.icx = P.icy = P.px = P.py = 0; P.exit = null; P.gone = false; P.dashT = 0; P.hp = P.maxHp; HALL.reset();
    PET.enter(); PET.guests = S.pets; G.cam.x = isoX(P.x, P.y); G.cam.y = isoY(P.x, P.y) - 40; G.leanX = G.leanY = 0; G.fade.a = 1; G.fade.dir = -1; Music.set('hub'); face = null; if (from === 'hall') { banner('後院', '艾明．阿布拉赫，蘋果的平原', '#c8e0ff', 1.8); G.banner.em = 'triskele'; }
    after(1.2, () => news(fresh)); if (PX.later) for (const q of S.pets) PET.warm(q.id, q.lv);
  }
  /* 進來之後：第一次的介紹、新亮的石頭、新來的夥伴 */
  function news(fresh) {
    if (!on() || UI.open || Story.active) return; if (!Story.seen('yard')) { for (const [id] of STONES) if (stoneLit(id)) MEMO.st().lit[id] = 1; const dark = !stonesLit().length; talk(() => Story.play(dark ? YARD_INTRO.map(l => l[2].includes('那些石頭會記得') ? [l[0], l[1], '（從屋裡喊）打倒一個首領，就會亮一塊石頭。想再跟誰打一場，摸著石頭就行。'] : l) : YARD_INTRO, () => { Story.mark('yard'); back(); })); return; }
    let i = 0; const L = MEMO.st().lit; for (const [id] of STONES) if (stoneLit(id) && !L[id]) { L[id] = 1; const q = S.stones[id], n = i++; q.lit = 0; after(0.3 + n * 0.5, () => { q.lit = 1; Sfx.at('glass', q, 0.7); Sfx.at('holy', q, 0.6); ringFx(q.x, q.y, 120, q.col, 0.6, true); burst(q.x, q.y, 26, q.col, { g: -120, z: 40, vz1: 160 }); notice(stoneDef(id).name + '的石頭亮了', q.col); }); } if (i) saveGame();
    const nw = fresh.filter(id => !(PETS[id].egg && !PET.data().got[id].born)); if (nw.length) after(0.5 + i * 0.5, () => { notice(nw.includes('dragon') ? '窩裡的蛋殼裂了' : '後院來了新的客人', '#ffe0a0'); Sfx.at('fairy', null, 0.8); });
  }
  function out() { const P = G.P; P.exit = [0, -1]; P.aim = P.moveAng = -Math.PI / 2; Sfx.play('door'); fadeTo(() => HALL.enter('yard')); }
  const open = fn => HALL.open(fn), talk = fn => HALL.talk(fn), back = () => HALL.back();

  /* ================= 每一格 ================= */
  function update(dt) {
    const P = G.P; for (const q of S.trees) { const dy = q.y - P.y, h = q.v ? 300 : 400, w = q.v ? 105 : 150, hide = dy > 0 && dy < h && Math.abs(q.x - P.x) < w; q.a = lerp(q.a, hide ? 0.3 : 1, 0.14); } for (const id in S.stones) { const q = S.stones[id], dy = q.y - P.y, hide = dy > 8 && dy < 130 && Math.abs(q.x - P.x) < 44; q.a = lerp(q.a, hide ? 0.36 : 1, 0.18); }
    for (const q of S.pets) mind(q, dt, P);
    sayT -= dt; if (sayT <= 0) { sayT = rand(6, 11); const q = S.pets.length ? pick(S.pets) : null; if (q && dist(q, P) < 320 && !q.nap && !G.paused) { if (q.id === 'star') PET.chirp(0.5, 3); else if (q.id === 'cat') PET.mew(0.4); else if (q.id === 'pig') Sfx.at('snort', q, 0.4); else if (q.id === 'bran' || q.id === 'sceo') Sfx.at('pant', q, 0.35); } if (Math.random() < 0.4) Sfx.at(pick(['leaves', 'leaves', 'bubble']), { x: POND[0], y: POND[1] }, 0.25); }
  }
  /* 窩裡的日子：坐著、睡著、站起來走兩步；人走近就抬頭看 */
  function mind(q, dt, P) {
    if (q.st !== 'free') { PET.step(q, dt, []); return; } const h = q.home, d = dist(q, P), x0 = q.x, y0 = q.y; q.mt -= dt; if (d < 120 && q.m !== 'walk' && q.m !== 'home') { if (q.nap && d < 80) { q.nap = false; q.mt = 3; } if (!q.nap) { q.sit = q.id === 'star' ? false : d > 74; q.face = P.x >= q.x ? 1 : -1; } }
    if (q.m === 'home') { const a = Math.atan2(h.y - q.y, h.x - q.x), l = Math.hypot(h.x - q.x, h.y - q.y), v = Math.min(260, l * 4 + 40) * dt; if (l < 5) { q.m = 'rest'; q.sit = true; q.mt = rand(3, 7); q.x = h.x; q.y = h.y; } else { q.x += Math.cos(a) * v; q.y += Math.sin(a) * v; q.sit = q.nap = false; } }
    else if (q.m === 'walk') { const a = Math.atan2(q.ty - q.y, q.tx - q.x), l = Math.hypot(q.tx - q.x, q.ty - q.y), v = { pig: 52, hind: 58, cat: 84 }[q.id] || 74; if (l < 5 || q.mt <= 0) { q.m = 'rest'; q.mt = rand(3, 8); q.sit = Math.random() < 0.7; } else { q.x += Math.cos(a) * v * dt; q.y += Math.sin(a) * v * dt; } }
    else if (q.mt <= 0) { const u = Math.random(); if (h.r && u < 0.45 && d > 110) { q.m = 'walk'; q.mt = 3; q.sit = q.nap = false; const a = rand(TAU), r = rand(16, h.r); q.tx = h.x + Math.cos(a) * r; q.ty = h.y + Math.sin(a) * r * 0.6; } else if (u < 0.72 && d > 130 && q.id !== 'star') { q.nap = true; q.mt = rand(8, 16); } else { q.nap = false; q.sit = Math.random() < 0.6; q.mt = rand(3, 7); if (Math.random() < 0.3 && d < 420) PET.go(q, 'happy', { T: 0.9 }); } }
    if (q.id !== 'star') PET.collide(q); PET.step(q, dt, []); if (q.st === 'free') { q.spd = Math.hypot(q.x - x0, q.y - y0) / Math.max(dt, 1e-3); q.ph += q.spd * dt / 11.5; if (q.spd > 14) { q.spd = Math.max(q.spd, 26); if (Math.abs(q.x - x0) > 0.05) q.face = q.x > x0 ? 1 : -1; } }
  }
  function over(c, t) { Y.flies(c, t, W, H); }
  const news1 = () => PET_ORDER.some(k => PET.tale(k) !== null) || APPLE.st().n > 0 && !APPLE.st().pick && Story.seen('yard') || !!PET.data().got.dragon && !PET.data().got.dragon.told;
  /* 還在大廳的時候，趁空檔先把後院的大圖畫好 */
  const warmList = () => [() => Y.tree(0), () => Y.tree(1), () => Y.tree(2), () => Y.door(), () => Y.pond(), () => Y.roof(Math.round(W * PX.K) + 26), () => Y.eave(Math.round(W * PX.K) + 26), () => Y.bay(0), () => Y.bay(1), () => Y.brazier(), () => Y.nest(), () => Y.chest(), () => Y.strawbed()].concat(STONES.map((s, i) => () => Y.stone(i)));
  return { on, enter, update, over, refresh, call, warmList, news: news1, get S() { return S; }, W, H, O, HOME };
})();

/* ================= 立石裡的回憶：再打一次首領；連戰 ================= */
const fmtT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const MEMO = (function () {
  const st = () => { const m = SAVE.memo || (SAVE.memo = {}); m.best = m.best || {}; m.lit = m.lit || {}; return m; }, best = id => st().best[id] || {}, bi = k => k === '3m' ? 3 : k, N = [5, 10, 15, 19], HAM = [1, 1, 2, 2], HEART = [0, 25, 50, 50];
  const cur = () => G.run && G.run.memo;
  /* 見過的神裡挑三位；見過的不到三位就從全部裡挑 */
  const gods = () => { const met = MAIN_GODS.filter(g => Story.st().met[g]); return shuffle((met.length >= 3 ? met : MAIN_GODS).slice()).slice(0, 3); };
  /* 進去之前先給一套差不多走到那一層該有的祝福：主神包辦攻擊與特技，其他神補齊 */
  function kit(b, god) {
    const P = G.P, run = G.run; if (god) run.gods = rollGods(god); const gs = run.gods, g0 = god || gs[0], rar = () => Math.random() < 0.12 + b * 0.09 ? 2 : Math.random() < 0.42 + b * 0.1 ? 1 : 0, all = BOONS.filter(d => !d.fixed && !d.duo && gs.includes(d.god)), count = () => Object.values(P.boons).reduce((n, q) => n + q.lv, 0), add = d => { if (d && !P.boons[d.id] && boonFits(d)) addBoon(d.id, rar()); };
    for (const [slot, g] of [['attack', g0], ['special', g0], ['dash', gs[1]], ['cast', gs[2] || gs[1]]]) if (!P.slots[slot]) add(all.find(d => d.god === g && d.slot === slot)); for (const d of all.filter(d => d.god === g0 && d.slot === 'passive')) if (count() < N[b]) add(d);
    for (const d of shuffle(all.filter(d => d.slot === 'passive'))) if (count() < N[b] - b * 2) add(d); if (b >= 2) { const q = duoFor(g0); if (q) addBoon(q.id, 0); } let g = 0; while (count() < N[b] && g++ < 60) { const L = Object.values(P.boons).filter(q => !q.def.fixed && !q.def.duo && q.lv < 3); if (!L.length) break; pick(L).lv++; }
    for (const h of rollHammers()) if (run.hammers < HAM[b]) { P.mods[h.id] = true; run.hammers++; } const hp = HEART[b] - (run.hearts || 0); if (hp > 0) { P.maxHp += hp; P.hp += hp; run.hearts = HEART[b]; } P.dashes = P.dashMax; P.cast = P.castMax;
  }
  function begin(list, god, chain) {
    G.paused = false; UI.hide(); G.P.inv = 9; Sfx.play('defy'); Sfx.at('holy', G.P, 0.7); flashScreen(CAST[list[0][0]].color, 0.24, 0.6); fadeTo(() => {
      const kw = SAVE.keepsake, kr = (kw && SAVE.gifts[kw]) || 0, kd = kr ? KS_BY[kw] : null; G.run = { weapon: SAVE.weapon, biome: bi(list[0][1]), roomNo: 0, depth: 0, gold: 0, dark: 0, keys: 0, runes: {}, kills: 0, hammers: 0, heat: 0, geis: {}, time: 0, hpScale: 1, dmgScale: 1, ks: kd && kd.g !== 'god' ? { who: kw, rank: kr, v: kd.v[kr - 1], first: false } : null, memo: { q: list, i: 0, god, chain: !!chain, hits: 0, all: 0, t: 0 } };
      G.P = newPlayer(SAVE.weapon); const lad = ksv('dagda'); if (lad) { G.P.maxHp += lad; G.P.hp += lad; } kit(bi(list[0][1]), god); fight();
    });
  }
  function fight() { const run = G.run, m = run.memo, [id, k] = m.q[m.i]; run.biome = bi(k); run.roomNo = k === '3m' ? 2 : 6; run.alt = { [k]: id }; m.id = id; m.hits = 0; m.t0 = 0; m.end = false; G.state = 'play'; G.paused = false; UI.hide(); Input.clear(); enterRoom({ type: 'boss', reward: null }); PX.warm({ kind: id, boss: true }); G.fade.a = 1; G.fade.dir = -1; banner(m.chain ? `連戰　第 ${m.i + 1} 個` : '石頭裡的回憶', stoneDef(id).name, CAST[id].color, 1.6); }
  const time = m => m.t0 ? (m.end || G.t) - m.t0 : 0;
  /* 打贏了 */
  function won() {
    const run = G.run, m = run.memo, id = m.id; if (m.end) return; m.end = G.t; const t = time(m), h = m.hits, med = h <= MEDAL_HIT[3] ? 3 : h <= MEDAL_HIT[2] ? 2 : 1, old = best(id), got = { dark: 0, keys: 0, rune: null }; m.all += h; m.t += t;
    for (let i = (old.m || 0) + 1; i <= med; i++) { const p = MEDAL_PAY[i], b = bi(STONES.find(s => s[0] === id)[1]); got.dark += Math.round(p.dark * (1 + 0.4 * b)); got.keys += p.keys || 0; if (p.rune) got.rune = ownerRune(id); }
    const rec = !old.t || t < old.t; st().best[id] = { m: Math.max(old.m || 0, med), t: rec ? t : old.t, h: old.h === undefined ? h : Math.min(old.h, h) }; SAVE.dark += got.dark; SAVE.keys += got.keys; if (got.rune) SAVE.rune[got.rune] = (SAVE.rune[got.rune] || 0) + 1; fateMax('memoGold', Object.values(st().best).filter(q => q.m === 3).length); if (got.dark) PET.gain(2, true); saveGame(); m.res = { t, h, med, rec, got, first: !old.m };
    after(2.3, () => { if (!cur() || G.P.dead) return; if (m.chain && m.i + 1 < m.q.length) return next(); G.paused = true; if (m.chain) { chainEnd(m.q.length); UI.memo(true, m.q.length); } else UI.memo(true); });
  }
  /* 連戰：回一點血、挑一個祝福，下一個 */
  function next() { const run = G.run, m = run.memo; chainEnd(m.i + 1, true); healPlayer(G.P.maxHp * 0.35); notice('火光暖了一下：回復 35% 生命', '#ffb050'); after(0.7, () => { if (!cur()) return; const god = runGod(), go = () => { G.paused = false; fadeTo(() => { m.i++; const b = bi(m.q[m.i][1]); kit(b); fight(); }); }, o = rollBoons(god, false); if (o.length) UI.boonChoice(god, o, go); else go(); }); }
  function chainEnd(n, mid) { const s = st(), old = s.chain || 0; if (n > old) { const d = 6 * (n - old); s.chain = n; SAVE.dark += d; G.run.memo.pay = (G.run.memo.pay || 0) + d; if (!mid) notice(`+${d} 歐甘石`, '#c08bff'); fateMax('memoChain', n); saveGame(); } }
  function lost() { const m = cur(); G.paused = true; G.fade.a = 0; G.fade.dir = 0; if (m.chain) UI.memo(false, m.i); else UI.memo(false); }
  function leave() { const m = cur(), id = m && !m.chain ? m.id : null; G.paused = false; UI.hide(); G.fade.dir = 0; fadeTo(() => YARD.enter(id ? 'stone' : 'fire', id)); }
  function again() { const m = cur(), q = m.q, g = m.god, c = m.chain; begin(q, g, c); }
  /* 戰鬥中畫面右上角：時間與被打中的次數 */
  function hud(c, u, R, top) { const m = cur(); if (!m) return; const med = m.hits <= MEDAL_HIT[3] ? 3 : m.hits <= MEDAL_HIT[2] ? 2 : 1; text(c, fmtT(time(m)), R, top + 8 * u, 16 * u, '#ffe9b0', 'right'); text(c, `被打中 ${m.hits}`, R, top + 30 * u, 13 * u, YARDART.RIMC[med], 'right'); if (m.chain) text(c, `${m.i + 1} / ${m.q.length}`, R, top + 50 * u, 13 * u, '#ffc890', 'right'); }
  return { st, best, gods, begin, won, lost, leave, again, hud, cur, kit, fight, time };
})();
