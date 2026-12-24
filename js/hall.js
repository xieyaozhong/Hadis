'use strict';
/* ===== HADIS 彼世歸途 — 達格達的大廳 =====
   倒下（或逃出去）之後醒來的地方：從大釜裡爬出來，走到想要的東西旁邊升級、換武器、送禮、聊天，準備好了再從大門出發。
   大廳是一間 type 'hub' 的房間：沿用平常的移動、鏡頭、互動鍵，但沒有敵人、不進存檔的中途紀錄、不算出征。
   - 大釜　歐甘石換永久強化（data.js 的 MIRROR）　- 石座　五把神器，走過去就能拿起來
   - 鍛爐　格倫替神器淬鍊與覺醒（下面的 TEMPER、AWK）　- 架子、書、立石、書櫃　信物、預言、誓禁、圖鑑
   - 木人　練招，會算每秒傷害　- 訪客　路上認識的人會來坐坐
   畫面在 pxhall.js。 */

/* ---------- 神器的鍛造：淬鍊五級，到第三級可以覺醒 ---------- */
const TEMPER = { max: 5, per: 4, dark: [15, 30, 50, 75, 105], keys: [0, 1, 1, 1, 1] }, AWAKE = { need: 3, dark: 120, keys: 3 };
const AWK = {
  sword: { name: '晨光', desc: '連段的最後一擊會往前放出一道光刃，貫穿敵人（70% 傷害）。' },
  bow: { name: '彈石', desc: '飛石打中敵人之後，會再彈向附近的另一個敵人（50% 傷害）。' },
  spear: { name: '血棘', desc: '連段的最後一擊會把倒鉤留在敵人體內，過一會兒炸開（35% 傷害，波及旁邊）。' },
  fists: { name: '銀焰', desc: '連擊數每滿 10 下，攻擊傷害 +5%（最多 +25%）；連擊斷掉就重來。' },
  shield: { name: '回聲', desc: '連段的最後一擊會震出一圈聲浪，打中並推開身邊的敵人（35% 傷害）。' }
};
const FORGE = {
  get(w) { return (SAVE.forge && SAVE.forge[w]) || { t: 0, a: 0 }; },
  lv(w) { return window.BT ? 0 : this.get(w).t; },
  awake(w) { return !window.BT && !!this.get(w).a; },
  mult() { const P = G.P; return P ? this.lv(P.weapon) * TEMPER.per / 100 : 0; },
  cost(w) { const l = this.get(w).t; return l >= TEMPER.max ? null : { dark: TEMPER.dark[l], keys: TEMPER.keys[l] }; },
  can(c) { return !!c && SAVE.dark >= c.dark && SAVE.keys >= (c.keys || 0); },
  canTemper(w) { return !!SAVE.weapons[w] && this.can(this.cost(w)); },
  canAwake(w) { const f = this.get(w); return !!SAVE.weapons[w] && !f.a && f.t >= AWAKE.need && this.can(AWAKE); },
  any() { return WEAPON_ORDER.some(w => this.canTemper(w) || this.canAwake(w)); },
  buy(w, kind) {
    const c = kind === 'awake' ? (this.canAwake(w) ? AWAKE : null) : this.canTemper(w) ? this.cost(w) : null; if (!c) return false;
    const F = SAVE.forge || (SAVE.forge = {}), f = F[w] = Object.assign({ t: 0, a: 0 }, F[w]); SAVE.dark -= c.dark; SAVE.keys -= c.keys || 0; if (kind === 'awake') f.a = 1; else f.t++; saveGame(); return true;
  },
  /* 銀焰：連擊越長打得越重 */
  heat(slot) { const P = G.P; return slot === 'attack' && P.weapon === 'fists' && this.awake('fists') && G.cb ? Math.min(5, Math.floor(G.cb.n / 10)) * 0.05 : 0; },

  /* ----- 覺醒的效果：連段最後一擊的時候由 doAttack 呼叫 ----- */
  finish(P, a, dmg, range, arc, delay) {
    const w = P.weapon; if (!this.awake(w)) return; const el = P.slots.attack ? P.slots.attack.def.god : 'none', B = HFX.PAL[el], base = dmg * (1 + this.mult()), cs = Math.cos(a), sn = Math.sin(a);
    if (w === 'sword') after((delay || 0) + 0.07, () => { if (!G.P.dead) this.dawn(G.P.x + cs * 46, G.P.y + sn * 46, a, base * 0.7, B); });
    else if (w === 'spear') after((delay || 0) + 0.02, () => { const got = G.enemies.filter(e => !e.dead && (!e.passive || e.dummy) && e.state !== 'spawn' && inArc(G.P, e, a, range, arc || TAU)); if (got.length) after(0.55, () => { for (const e of got) { if (e.dead) continue; const x = e.x, y = e.y; for (const o of G.enemies) if (!o.dead && (!o.passive || o.dummy) && Math.hypot(o.x - x, o.y - y) < 84 + o.r) hitEnemy(o, base * (o === e ? 0.35 : 0.15), null, { ang: Math.atan2(o.y - y, o.x - x) || a, kb: o === e ? 0 : 200, color: B[2], cut: 'ray' }); Sfx.at('barbs', e, 0.9); shake(4); CHG.barbs(x, y, 78, B); } }); });
    else if (w === 'shield') after((delay || 0) + 0.02, () => {
      const P2 = G.P, R = 165; if (P2.dead) return; Sfx.at('ward', P2, 0.7); Sfx.at('shellhit', P2, 0.8); shake(5); this.echo(P2.x, P2.y, R, B); if (PX.on) BFX.dustWave(P2.x, P2.y, R, { dust: B[1] }, 0.34);
      for (const e of G.enemies) if (!e.dead && (!e.passive || e.dummy) && dist(e, P2) < R + e.r) hitEnemy(e, base * 0.35, null, { ang: angTo(P2, e), kb: 420, color: B[2] }); deflect(p => dist(p, P2) < R * 0.6);
    });
  },
  /* 晨光：一彎往前飛的光 */
  dawn(x, y, a, dmg, B) {
    const cs = Math.cos(a), sn = Math.sin(a), V = 760, L = 400, H = 56, K = PX.K, seen = new Set(), R = Math.round; Sfx.at('holy', { x, y }, 0.5);
    BFX.act({ x, y, dur: L / V, lt: () => [x, y, 20, 130, B[1], 0.5], upd(q, dt) { q.x += cs * V * dt; q.y += sn * V * dt; x = q.x; y = q.y; for (const e of G.enemies) if (!seen.has(e) && !e.dead && (!e.passive || e.dummy) && hitCircles(e).some(c => { const f = (c.x - q.x) * cs + (c.y - q.y) * sn, s = Math.abs(-(c.x - q.x) * sn + (c.y - q.y) * cs); return f < c.r + 14 && f > -c.r - V * dt - 20 && s < H + c.r; })) { seen.add(e); hitEnemy(e, dmg, null, { ang: a, kb: 120, color: B[2], cut: 'tan' }); cutMark(e, a, 'tan', '#ffffff', false, 'none'); } if (PX.on && Math.random() < 0.7) BFX.bit({ k: 'streak', x: q.x + rand(-30, 30) * sn, y: q.y + rand(-30, 30) * cs, z: rand(8, 40), vx: -cs * 120, vy: -sn * 120, g: 0, dr: 2, s: 1, col: B[1], l: 0.26, p: 1 }); },
      /* 一彎往前飛的月牙：前緣白、往後變成金色，後面拖兩道殘影，地上映著光 */
      draw(c, k, q) {
        const n = R(H * K), al = Math.min(1, q.t * 24, (q.dur - q.t) * 8), side = Math.abs(cs) >= Math.abs(sn), C = ['#ffffff', '#fffbe0', B[1], B[2], B[3]], moon = (lag, a, w) => { for (let j = -n; j <= n; j++) { const u = Math.abs(j) / n, s = j / K, bk = 26 * u * u + lag, th = Math.max(1, R((1 - u * u) * w + 1)), X = PX.ox + (q.x - sn * s - cs * bk) * K, Y = PX.oy + (q.y + cs * s - sn * bk) * K - 6; for (let i = 0; i < th; i++) { const f = i / w; c.globalAlpha = a * (f > 0.6 ? 0.6 : 1); c.fillStyle = lag ? C[3] : C[f < 0.18 ? 0 : f < 0.34 ? 1 : f < 0.58 ? 2 : f < 0.82 ? 3 : 4]; if (side) c.fillRect(R(X - i * Math.sign(cs)), R(Y - i * sn), 1, 2); else c.fillRect(R(X - i * cs), R(Y - i * Math.sign(sn)), 2, 1); } } };
        c.globalCompositeOperation = 'lighter'; for (let j = -n; j <= n; j += 2) { const s = j / K; c.globalAlpha = al * 0.22 * (1 - Math.abs(j) / n); c.fillStyle = B[2]; const X = PX.ox + (q.x - sn * s - cs * 16) * K, Y = PX.oy + (q.y + cs * s - sn * 16) * K; c.fillRect(R(X - 7), R(Y), 14, 2); } c.globalCompositeOperation = 'source-over'; moon(62, al * 0.18, 5); moon(32, al * 0.34, 7); moon(0, al, 10); c.globalAlpha = 1;
      } });
  },
  /* 回聲：三圈聲浪一圈追著一圈，外緣白、裡面是祝福的顏色 */
  echo(x, y, R, B) {
    const K = PX.K; BFX.act({ x, y, dur: 0.62, lt: () => [x, y, 10, R * 1.3, B[1], 0.7], draw(c, k) { const [X, Y] = [PX.ox + Math.round(x * K), PX.oy + Math.round(y * K)]; for (let i = 0; i < 3; i++) { const u = (k - i * 0.17) / 0.6; if (u <= 0 || u >= 1) continue; const r = Math.round((0.22 + 0.78 * (1 - (1 - u) * (1 - u))) * R * K), w = Math.max(1, Math.round((1 - u) * 5)); c.globalAlpha = Math.min(1, (1 - u) * 1.7); for (let q = 1; q <= w; q++) HFX.ring(c, X, Y, r - q, r - q, B[q < 2 ? 1 : q < 4 ? 2 : 3]); HFX.ring(c, X, Y, r, r, '#ffffff'); } c.globalAlpha = 1; } });
  },
  /* 彈石：打中之後往最近的另一個敵人再彈一次 */
  skip(e, p) {
    let b = null, bd = 290; for (const o of G.enemies) { if (o === e || o.dead || o.passive && !o.dummy || o.state === 'spawn' || o.inv > 0 || p.hit.has(o)) continue; const d = dist(o, e); if (d < bd) { bd = d; b = o; } } if (!b) return;
    const a = angTo(e, b), sp = 820; G.projs.push({ from: 'p', x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 8, dmg: p.dmg * 0.5 * (1 + this.mult()), slot: null, life: 0.5, pierce: 0, hit: new Set([e]), kind: 'arrow', color: p.color, z: 26, t: 0 }); Sfx.at('shellhit', e, 0.5); sparks(e.x, e.y, a, 5, '#ffffff', 360);
  }
};

/* ---------- 來大廳作客的人：各有幾段聊天，聊過的不重複，聊完了換短句 ---------- */
const GUEST = {
  smith: { talk: [
    [['smith', 's', '喔，凱爾！達格達說角落這座爐子借我用。他拿來烤麵包的——烤麵包！用匠神的爐子！'], ['cael', 'n', '你不在路上找你師父了？'], ['smith', 'n', '找啊。可是一把好鐵要回火才會硬，人也是。我在這裡歇腳，順便替你的神器回回火。'], ['smith', 's', '淬鍊要歐甘石，也要一點銀枝。打到第三級，那把傢伙自己會醒過來——到時候別被它嚇到。']],
    [['cael', 'n', '這座爐子真的烤過麵包？'], ['smith', 'a', '爐壁上還有麵粉！我刮了三天！'], ['smith', 'n', '……不過火是好火。燒了幾千年沒熄過，比我師父那座還老。'], ['smith', 's', '所以我第一爐先烤了兩條麵包。別跟別人說。']],
    [['smith', 'n', '你知道鐵什麼時候最脆弱嗎？'], ['cael', 'n', '剛燒紅的時候？'], ['smith', 'n', '不對，是淬完火的那一刻。最硬，也最脆，一敲就裂。得再放回火邊，慢慢暖一會兒。'], ['smith', 's', '你每次從釜裡爬出來，也是那個樣子。所以坐一下再走。']]
  ], say: ['把神器放上來，我聽聽它哪裡不舒服。', '這聲音對了——叮，不是噹。', '別碰，燙的。……我說了別碰。', '師父說，敲三下，想一下。'] },
  bard: { talk: [
    [['bard', 's', '這裡的回音真好！歌一唱出去，要繞三圈才回來。'], ['cael', 'n', '達格達不嫌吵？'], ['bard', 's', '他點了三首了。三首都跟粥有關。']],
    [['bard', 'n', '你聽過達格達的豎琴嗎？'], ['cael', 'n', '牆邊那一把？'], ['bard', 'o', '它有名字，叫「烏阿尼」。佛摩爾人偷走過它，掛在他們宴會廳的牆上。達格達走進去喊了它一聲——它自己從牆上飛回來，路上還撞死了九個人。'], ['bard', 's', '我連摸都不敢摸。']],
    [['bard', 'n', '豎琴只彈三種曲子：哭的、笑的、睡的。'], ['cael', 'n', '妳會哪一種？'], ['bard', 's', '我只會喝酒的。那是第四種，後來才有的。']]
  ], say: ['啦——嗯，這個音要再低一點。', '乾杯！敬還沒寫完的歌。', '你等一下要去哪裡？我先想好韻腳。'] },
  pilgrim: { talk: [
    [['pilgrim', 's', '孩子，坐。這裡的火很暖，我的燈可以休息一會兒。'], ['cael', 'n', '你不趕路嗎？'], ['pilgrim', 'n', '走了四十年，才發現有人的地方，路會自己走過來。']],
    [['pilgrim', 'n', '那位大個子給我盛了一碗粥。我說我沒有東西可以付。'], ['cael', 'n', '他怎麼說？'], ['pilgrim', 's', '他說：「那你把空碗還我就好。」……孩子，我這輩子沒聽過這麼好的價錢。']],
    [['pilgrim', 'n', '我把名字刻在燈罩上了。你看。'], ['cael', 's', '「基蘭」。'], ['pilgrim', 's', '嗯。這樣就算我忘了，燈也會記得。']]
  ], say: ['火光照在石頭上，像有人在走路。', '粥……再一碗好了。', '孩子，鞋帶。'] },
  seer: { talk: [
    [['seer', 's', '我來看看我的書有沒有被拿去墊鍋。'], ['cael', 'n', '沒有。達格達還替它蓋了一塊布。'], ['seer', 'n', '那塊是抹布。']],
    [['seer', 'n', '「曉」昨天在樑上看見一個小孩，在這裡學走路。'], ['cael', 'o', '大廳裡？'], ['seer', 'n', '牠只看得見過去，所以那是很久很久以前的事了。安格斯小時候吧。'], ['seer', 's', '跌倒了好幾次。每一次，都有一隻很大的手把他扶起來。']],
    [['cael', 'n', '妳的渡鴉一直盯著我。'], ['seer', 's', '「暮」在看你下一次會怎麼死。'], ['cael', 'a', '……怎麼死？'], ['seer', 's', '牠說這次很遠，看不清楚。恭喜。']]
  ], say: ['別吵，牠們在吵架。', '今天宜出門。大概。', '那一頁我還沒寫，別翻。'] },
  ranger: { talk: [
    [['ranger', 's', '嗨。別那樣看我，我只是路過。'], ['cael', 'n', '這裡是妖精塚的最底下。'], ['ranger', 's', '所以我路過得比較遠。']],
    [['ranger', 'n', '這裡的牛奶是熱的。'], ['cael', 'n', '達格達熱的？'], ['ranger', 's', '他熱焦了三鍋。第四鍋是我自己來的。'], ['ranger', 'n', '……你的那碗我放在桌上了。結皮了別怪我。']],
    [['ranger', 'n', '你每次從釜裡爬出來，頭髮都是濕的。'], ['cael', 'n', '粥。'], ['ranger', 's', '我知道是粥。過來，左邊還有一粒麥子。']]
  ], say: ['我沒有在等你。', '下次早一點回來。', '箭我自己會削，你去忙你的。'] },
  glaistig: { talk: [
    [['glaistig', 'n', '這裡沒有霧。我不習慣。'], ['cael', 'n', '那妳怎麼來了？'], ['glaistig', 'n', '……那個大個子在門口放了一碗牛奶。很大一碗。']],
    [['glaistig', 'a', '別看我的腳。'], ['cael', 'n', '我沒有。'], ['glaistig', 'n', '地板是石頭，走起來喀喀響。'], ['glaistig', 's', '達格達說那是跳舞用的聲音。他喝多了。']],
    [['glaistig', 's', '我的牛站在大門外面。牠們不肯進來，說裡面有烤肉的味道。'], ['cael', 'n', '……'], ['glaistig', 'n', '我跟牠們說，那是豬。']]
  ], say: ['牛奶喝完了。碗在這裡。', '噓，牛在外面睡了。', '走路輕一點。'] },
  scathach: { talk: [
    [['scathach', 'n', '那個木人站得比你穩。'], ['cael', 'n', '它是木頭。'], ['scathach', 'n', '所以它不會怕。學它這一點就好，別的不用學。']],
    [['scathach', 'n', '你剛才打木人，第三下出手太早。'], ['cael', 'n', '妳看見了？'], ['scathach', 's', '我聽見的。三下應該是三個聲音，你打成兩個半。']],
    [['cael', 'n', '老師，妳也會來喝粥？'], ['scathach', 'a', '我是來看學生的。'], ['scathach', 'n', '……粥是順便。加了蜂蜜。']]
  ], say: ['再來。木人又不會痛。', '肩膀。', '出門前先打三輪。這是作業。'] },
  greenknight: { talk: [
    [['greenknight', 's', '小個子！聽說這裡管飯！'], ['cael', 'n', '你的頭放好再吃。'], ['greenknight', 's', '哈哈哈！上次放在桌上，差點被人端走！']],
    [['greenknight', 'n', '大個子跟我比腕力。'], ['cael', 'n', '誰贏了？'], ['greenknight', 's', '桌子輸了。那張新的，是我賠的。']],
    [['greenknight', 'n', '這根柱子是橡木。我認識它。'], ['cael', 'o', '……認識？'], ['greenknight', 's', '它還是橡實的時候，我從牠旁邊走過。長得不錯嘛，老弟。']]
  ], say: ['再來一條腿！烤的那種！', '冬天還早，先喝。', '誰要玩砍頭遊戲？沒有人？'] },
  myrddin: { talk: [
    [['myrddin', 'o', '你剛剛問我的那個問題——'], ['cael', 'n', '我還沒問。'], ['myrddin', 's', '答案是「第三根柱子後面」。'], ['cael', 'n', '……我要問什麼？'], ['myrddin', 'n', '你的湯匙在哪裡。等一下你會掉的。']],
    [['myrddin', 'n', '這裡很安靜。底下的龍，聲音傳不到這麼深。'], ['cael', 'n', '你可以在這裡睡一覺。'], ['myrddin', 's', '我睡過了。明天睡的。睡得很好。']],
    [['myrddin', 'n', '我看見很多很多扇門。每一扇後面都是你，走進去，倒下，走回來。'], ['cael', 'n', '有沒有哪一扇，我沒有走回來？'], ['myrddin', 's', '有一扇，看不見後面。'], ['myrddin', 's', '……門縫底下，有青草的味道。']]
  ], say: ['蘋果。桌上那顆，別吃，牠有話要說。', '你遲到了。或者早到了。', '噓……好了，過去了。'] },
  puca: { talk: [
    [['puca', 's', '哎呀，老主顧！大廳裡不收環幣，那種東西一出門就變成葉子。'], ['cael', 'n', '……我路上付給你的那些呢？'], ['puca', 's', '也是葉子啊。我收集葉子。'], ['puca', 'n', '在這裡，我們換點實在的：歐甘石、銀枝、符石。童叟無欺，妖精價。']],
    [['puca', 'n', '我昨天變成一匹馬，站在門口，看誰敢騎。'], ['cael', 'n', '有人騎嗎？'], ['puca', 's', '綠騎士。我現在背還在痛。']],
    [['cael', 'n', '你到底長什麼樣子？'], ['puca', 'o', '這是商業機密！'], ['puca', 's', '……好吧，偷偷告訴你。你心情好的時候看見的，就是。']]
  ], say: ['看看嘛，又不用錢。看是不用錢。', '今天的價錢跟昨天一樣，明天就不一定了。', '別摸羊角，會掉價。'] }
};
/* 第一次走進大廳：從釜裡醒來，或是從外面走進來 */
const HALL_INTRO = wake => [['dagda', 's', wake ? '醒啦。先把臉擦一擦，粥都流到地上了。' : '進來進來，把門帶上，熱氣都跑掉了。'], ['cael', 'n', '……這裡是？'], ['dagda', 'n', '我的大廳。以前坐滿了神，現在只剩一鍋粥跟一堆灰——所以我把爐子又燒起來了。'], ['dagda', 'n', '歐甘石丟進釜裡，我替你補身子。武器都插在大門兩邊，角落的爐子借給一個小鐵匠了，他會替你打得更利。'], ['dagda', 's', '路上認識的朋友，也可以叫他們來坐。歇夠了就從大門出去。粥管夠。']];

const HALL = (function () {
  const W = 780, H = 1000, CX = 390, CY = 500, A = HALLART;
  const on = () => G.state === 'play' && !!(G.room && G.room.hub);
  let wake = null, going = 0, fx = 0, snap = '', hitN = 0, hitS = 0, hit0 = -9, hit1 = -9, hitM = 0, sayT = 0, calmN = 0, smithT = 0, mute = 0, potT = 2;
  const S = {};                                              // 這次進大廳的東西：大釜、達格達、木人、鐵匠……
  const dgOf = () => CAST.dagda.color;

  /* ================= 蓋房間 ================= */
  function build() {
    const room = { type: 'hub', hub: true, reward: null, elite: false, biome: 0, haz: [], pits: [], pots: [], mv: [], hzT: 0, pillars: [], solids: [], lava: [], doors: [], objs: [], torches: [], decor: [], lights: [], cleared: true, special: true, waves: [], waveIdx: 0, waveDelay: 1, pickup: null, cv: null, W, H, plain: 1, t0: G.t };
    room.scene = { name: '達格達的大廳' }; room.pal = Object.assign({}, BIOMES[0].pal, { trim: '#ffc86a', glow: '#ff9a4a', ember: '#ffd8a0', stone: '#8a7a68', moss: '#5a7a3a', void1: '#241812' });
    const solid = (x, y, r) => room.pillars.push({ x, y, r, hide: true }), decor = (x, y, paint, o) => { const q = o || {}; q.x = x; q.y = y; q.paint = paint; room.decor.push(q); return q; }, spot = o => { o.kind = 'hall'; room.objs.push(o); return o; }, light = (x, y, z, r, col, k, glow) => room.lights.push({ x, y, z, r, col, k, glow });
    const wins = SAVE.stats.wins, kl = Story.st().kills, flags = [(kl.dullahan || 0) + (kl.queen || 0) > 0, (kl.crom || 0) + (kl.dragon || 0) + (kl.beowulf || 0) > 0, (kl.balor || 0) + (kl.cethlenn || 0) > 0, wins > 0]; room.flags = flags;

    /* 大門 */
    S.gate = decor(CX, 16, A.drawGate, { open: 1, col: '#5ae0a0' }); solid(CX - 96, 6, 34); solid(CX + 96, 6, 34); light(CX, 30, 20, 270, '#8affc8', 0.7, 0.1);
    spot({ x: CX, y: 34, r: 30, icon: 'door', get label() { return cpInfo() ? '大門' : '踏上歸途'; }, card: () => { const c = cpInfo(), ks = ksNow(), gt = geisTotal(SAVE.geis); const pn = PET.cur(), ap = APPLE.st().pick; return c ? { t: '大門', c: '#8affc8', s: `上次走到 ${c.text}。可以接著走，也可以重新出發。` } : { t: '踏上歸途', c: '#8affc8', s: `帶著${[WEAPONS[SAVE.weapon].name, ks ? '信物「' + ks.name + '」' : '', pn ? PETS[pn].name : '', ap ? APPLES[ap].name + '蘋果' : ''].filter(Boolean).join('、')}出發${gt ? `，背著 ${gt} 點禁制` : ''}。` }; }, fn: () => gate() });

    /* 五把神器與誓禁石 */
    S.stands = {}; [['sword', 66], ['bow', 142], ['spear', 218], ['fists', 562], ['shield', 638]].forEach(([id, x]) => {
      const w = WEAPONS[id], y = 128; S.stands[id] = decor(x, y, A.drawStand, { wid: id, col: w.color, get own() { return !!SAVE.weapons[id]; }, get cur() { return SAVE.weapon === id; }, get can() { return SAVE.keys >= w.cost; } }); solid(x, y - 6, 22);
      spot({ x, y: y + 14, r: 12, icon: w.icon, wid: id, alert: () => !SAVE.weapons[id] && SAVE.keys >= w.cost, get label() { return SAVE.weapon === id ? '細看' : SAVE.weapons[id] ? '拿起來' : '喚醒'; }, card: () => { const f = FORGE.get(id), own = SAVE.weapons[id], cur = SAVE.weapon === id; return { t: w.name + (f.t ? ` ＋${f.t}` : ''), c: w.color, s: (cur ? '正拿在手上。' : '') + w.info + (f.a ? `　覺醒．${AWK[id].name}：${AWK[id].desc}` : ''), p: own ? null : [['key', w.cost, SAVE.keys]], ask: S.ask === id && G.t < S.askT ? '再按一次，喚醒它' : own ? cur ? '細看' : '拿起來' : '喚醒' }; }, fn: () => take(id) });
    });
    S.geis = decor(714, 134, A.drawGeis, { get on() { return SAVE.stats.wins > 0; }, get heat() { return geisTotal(SAVE.geis); } }); solid(714, 128, 32);
    spot({ x: 712, y: 150, r: 14, icon: 'stone', alert: () => SAVE.stats.wins > 0 && !SAVE.hallGeis, label: '誓禁石', card: () => SAVE.stats.wins > 0 ? { t: '誓禁石', c: '#ff9a6a', s: `立下禁制，路更難走，歐甘石也更多。目前 ${geisTotal(SAVE.geis)} 點。`, ask: '立誓' } : { t: '沉默的立石', c: '#a8a0a8', s: '上面綁著紅繩，字看不懂。也許要先走出去一次。', ask: '摸一下' }, fn: () => { if (!SAVE.stats.wins) { Sfx.play('deny'); notice('石頭沒有反應', '#a8a0a8'); return; } SAVE.hallGeis = true; saveGame(); open(() => UI.geasa()); } });

    /* 鍛爐與格倫 */
    decor(80, 384, A.drawForge, {}); S.anvil = decor(116, 486, A.drawAnvil, { hit: 0 }); decor(30, 474, (c, x, y) => { A.sh(c, x, y, 9); A.put(c, A.barrel(2), x, y); });
    solid(44, 360, 46); solid(106, 360, 46); solid(116, 480, 30); solid(30, 468, 24); light(80, 390, 16, 290, '#ff9a4a', 0.95, 0.14); light(116, 480, 60, 110, '#ffb050', 0.4);
    S.smith = folk('smith', 192, 470, room);
    spot({ x: 116, y: 508, r: 26, icon: 'anvil', alert: () => FORGE.any(), label: '鍛造神器', card: () => { const w = SAVE.weapon, f = FORGE.get(w), c = FORGE.cost(w); return { t: '戈布紐的爐子', c: '#ffb347', s: `格倫替神器淬鍊：攻擊與特技更痛，到第三級會覺醒。手上的${WEAPONS[w].name}${f.t ? '是 ＋' + f.t : '還沒淬鍊過'}。`, p: c ? [['dark', c.dark, SAVE.dark]].concat(c.keys ? [['key', c.keys, SAVE.keys]] : []) : null, ask: '鍛造' }; }, fn: () => meet('smith', () => open(() => UI.forge())) });

    /* 大釜與達格達 */
    S.dg = decor(276, 452, drawDagda, { p: 0, f: 0 }); S.pot = decor(CX, CY, drawPot, { flare: 0, get fire() { let n = 0; for (const k in SAVE.mirror) n += SAVE.mirror[k] || 0; return Math.min(4, Math.floor(n / 7)); } }); for (const dx of [-78, 0, 78]) solid(CX + dx, CY - 6, dx ? 40 : 46); solid(276, 446, 24);
    light(CX, CY, 30, 400, '#ffb060', 1, 0.1); light(CX, CY + 20, 0, 230, '#ff8a3a', 0.7, 0.1);
    spot({ x: CX, y: CY + 42, r: 44, icon: 'cauldron', alert: () => potCan(), label: '達格達的大釜', card: () => ({ t: '達格達的大釜', c: '#c08bff', s: '把歐甘石投進釜裡，換取永久的強化。', ask: '投入歐甘石' }), fn: () => open(() => UI.mirror()) });
    S.dgo = spot({ x: 262, y: 470, r: 14, who: 'dagda', icon: 'talk', alert: () => !!Story.hubNext(), label: '達格達', card: () => ({ t: '達格達', c: dgOf(), s: Story.hubNext() ? '他好像有話想跟你說。' : '善神，大釜之主。正忙著攪粥。', ask: '說話' }), fn: () => { S.dgT = G.t + 1.4; talk(() => Story.talkDagda(() => { S.dgL = G.t + 2; back(); })); } });

    /* 信物架、預言之書、圖鑑 */
    S.shelf = decor(676, 372, A.drawShelf, { got: [] }); solid(640, 358, 34); solid(712, 358, 34); light(676, 380, 60, 170, '#ffd8a0', 0.6); shelfFill();
    spot({ x: 676, y: 392, r: 34, icon: 'rune', alert: () => ksCanGift(), label: '信物架', card: () => { const k = ksNow(); return { t: '信物架', c: '#8fe0c8', s: `把符石送給見過的人，換一件隨身信物。${k ? `現在佩戴「${k.name}」。` : '現在沒有佩戴信物。'}`, ask: '看看' }; }, fn: () => open(() => UI.keepsakes()) });
    decor(664, 590, A.drawLectern, { get alert() { return fateUnclaimed() > 0; } }); solid(664, 582, 26); light(664, 590, 60, 150, '#c9a8ff', 0.55, 0.06);
    spot({ x: 664, y: 606, r: 18, icon: 'book', alert: () => fateUnclaimed() > 0, label: '預言之書', card: () => { const n = fateUnclaimed(); return { t: '預言之書', c: '#c9a8ff', s: n ? `有 ${n} 條預言應驗了，翻開來領賞。` : '莫伊拉寫的書。做到上面的事，就能領賞。', ask: '翻開' }; }, fn: () => open(() => UI.fates()) });
    decor(716, 800, A.drawBooks, {}); solid(690, 786, 30); solid(742, 786, 30);
    spot({ x: 712, y: 822, r: 30, icon: 'book', label: '圖鑑', card: () => ({ t: '遊戲圖鑑', c: '#a8e8c0', s: '見過的人、神族的祝福、神器的強化，都記在這裡。', ask: '翻閱' }), fn: () => open(() => UI.codex()) });

    /* 木人 */
    S.dummy = baseEnemy({ kind: 'dummy', def: { name: '木人', heavy: true, fly: true }, x: 118, y: 706, r: 22, hp: 1e9, maxHp: 1e9, state: 'active', passive: true, dummy: true, hidden: true, facing: 0, rk: 0, rv: 0 }); decor(118, 706, (c, x, y, t) => A.drawDummy(c, x, y, t, S.dummy)); solid(118, 704, 20);
    /* 柱子、長桌、豎琴、木桶 */
    for (const [x, y, v] of [[290, 296, 0], [490, 296, 1], [256, 808, 1], [524, 808, 0]]) { decor(x, y, A.drawColumn, { v, a: 1, col: true }); solid(x, y - 4, 24); light(x, y + 8, 60, 220, '#ffa050', 0.62, 0.08); }
    for (const [x, y, v] of [[212, 900, 0], [568, 900, 1]]) { decor(x, y, A.drawTable, { v }); decor(x, y + 40, A.drawBench, {}); for (const dx of [-116, -58, 0, 58, 116]) solid(x + dx, y - 34, 30); for (const dx of [-110, -37, 37, 110]) solid(x + dx, y + 30, 14); light(x, y - 40, 60, 210, '#ffc070', 0.6); }
    decor(530, 428, (c, x, y) => { A.sh(c, x, y, 12); A.put(c, A.harp(), x, y); }); solid(530, 422, 22); decor(38, 852, (c, x, y) => { A.sh(c, x, y, 9); A.put(c, A.barrel(0), x, y); }); decor(64, 880, (c, x, y) => { A.sh(c, x, y, 9); A.put(c, A.barrel(1), x, y); }); solid(38, 846, 24); solid(66, 874, 24); decor(742, 868, (c, x, y) => { A.sh(c, x, y, 9); A.put(c, A.barrel(1), x, y); }); solid(742, 862, 24);
    /* 南邊的後門：通往蘋果園 */
    for (const s of [-1, 1]) { decor(CX + s * 62, H - 2, (c, x, y) => A.put(c, YARDART.jamb(), x, y)); solid(CX + s * 66, H - 6, 16); } light(CX, H - 20, 0, 190, '#a8c8ff', 0.55);
    spot({ x: CX, y: H - 26, r: 14, icon: 'door', talky: true, alert: () => !Story.seen('yard') || YARD.news(), label: '後院', card: () => ({ t: '後院', c: '#c8e0ff', s: Story.seen('yard') ? '蘋果園、夥伴們的窩，還有那一圈立石。' : '門縫裡吹進來的風，有蘋果的味道。', ask: '出去' }), fn: () => { const P = G.P; P.exit = [0, 1]; P.aim = P.moveAng = Math.PI / 2; Sfx.play('door'); fadeTo(() => YARD.enter('hall')); } });
    guests(room); G.enemies.push(S.dummy); room.solids = room.pillars.concat(room.objs.filter(o => o.solid)); return room;
  }
  const ksNow = () => SAVE.keepsake && SAVE.gifts[SAVE.keepsake] ? KS_BY[SAVE.keepsake] : null;
  function shelfFill() { S.shelf.got = KEEPSAKES.filter(k => SAVE.gifts[k.who]).slice(-18).map(k => ({ c: CAST[k.who].color, on: SAVE.keepsake === k.who })); }

  /* ================= 大廳裡的人 ================= */
  function folk(id, x, y, room) {
    const D = NPCS[id], e = spawnEnemy(D.kind, x, y, {}); Object.assign(e, { passive: true, npc: D, mini: D, script: null, mode: 'still', state: 'active', st: 0, contact: 0, speed: 0, hp: 1e9, maxHp: 1e9, armor: 0, maxArmor: 0, r: D.r, form: null, npcHits: 0, hall: true }); room.pillars.push({ x, y: y - 4, r: D.r - 2, hide: true }); return e;
  }
  const SEAT = [[302, 676], [478, 676], [168, 806], [612, 806], [228, 606]], MINE = { seer: [594, 610], scathach: [210, 712], bard: [582, 468], pilgrim: [488, 640], puca: [600, 716] };
  /* 今天誰在：見過的人裡挑三個左右；普卡認識之後就常駐，順便擺攤 */
  function guests(room) {
    const st = Story.st(), known = Object.keys(GUEST).filter(k => k !== 'smith' && k !== 'puca' && NPCS[k] && st.met[k]), n = Math.min(known.length, 2 + (Math.random() < 0.5 ? 1 : 0)), used = new Set(), pickOne = shuffle(known).sort((a, b) => fresh(b) - fresh(a)).slice(0, n); S.guests = [];
    if (Story.seen('puca')) pickOne.push('puca');
    for (const id of pickOne) {
      let p = MINE[id]; if (!p) { p = pick(SEAT.filter((q, i) => !used.has(i))); used.add(SEAT.indexOf(p)); }
      const o = id === 'puca' ? stall(room, p) : folk(id, p[0], p[1], room); S.guests.push({ id, e: o });
      room.objs.push({ kind: 'hall', x: p[0], y: p[1] + 26, r: 12, who: id, icon: id, label: CAST[id].name, alert: () => fresh(id) > 0, talky: true, card: () => ({ t: CAST[id].name, c: CAST[id].color, s: CAST[id].title + (id === 'puca' ? '。願意拿歐甘石、銀枝跟你換東西。' : '。來大廳坐坐。'), ask: id === 'puca' && !fresh(id) ? '交易' : '說話' }), fn: () => chat(id, o) });
    }
  }
  function stall(room, p) { const e = { x: p[0], y: p[1], mini: { id: 'puca', color: CAST.puca.color }, passive: true, dead: false, kind: 'puca', def: {}, t: 0 }; room.decor.push({ x: p[0], y: p[1], paint: (c, x, y, t) => { const s = PX.sprite('puca', Math.floor(t * 2.5) % 2), fl = G.P.x > e.x; A.sh(c, x, y, 9); c.save(); c.translate(x, 0); if (!fl) c.scale(-1, 1); c.drawImage(s, -(s.width >> 1), y - s.height); c.restore(); } }); room.pillars.push({ x: p[0], y: p[1] - 4, r: 15, hide: true }); return e; }
  const heard = id => (Story.st().hall || (Story.st().hall = {}))[id] || 0, fresh = id => Math.max(0, GUEST[id].talk.length - heard(id));
  function chat(id, e) {
    const k = heard(id), T = GUEST[id].talk[k];
    if (T) return talk(() => Story.play(T, () => { Story.st().hall[id] = k + 1; if (id !== 'puca') Story.st().met[id] = true; saveGame(); back(); }));
    if (id === 'puca') return open(() => UI.trade()); say(e, pick(GUEST[id].say)); Sfx.play('select');
  }
  /* 第一次找他：先聽他說話，再打開他的東西 */
  function meet(id, then) { if (!heard(id)) return talk(() => Story.play(GUEST[id].talk[0], () => { Story.st().hall[id] = 1; Story.st().met[id] = true; saveGame(); G.paused = false; then(); })); then(); }

  /* ================= 進出 ================= */
  const hubRun = () => ({ hub: true, weapon: SAVE.weapon, biome: 0, roomNo: 0, depth: 0, gold: 0, dark: 0, keys: 0, runes: {}, kills: 0, hammers: 0, heat: 0, geis: {}, time: 0, hpScale: 1, dmgScale: 1, ks: null, gods: [] });
  const reset = () => { wake = null; going = 0; fx = 0; mute = 0; hitN = 0; hit1 = -9; snap = shot(); }, yd = () => !!(G.room && G.room.yard);   // yd：現在在後院
  function enter(from) {
    if (!PX.ready && !PX.failed) { UI.show('load', '<h2>達格達的大廳</h2><p class="tip">正在載入像素素材……</p>'); PX.wait(() => enter(from)); return; }
    if (!PX.on) applyStyle(); if (!PX.on) { UI.menu(); return; }   // 像素素材載入失敗：沒有大廳，退回選單
    PX.clear(); Sfx.init(); fixRunes(); fixGeasa(); fateCheck(); if (!SAVE.weapons[SAVE.weapon]) SAVE.weapon = 'sword';
    G.run = hubRun(); PET.check();
    resetLists(); G.cb = null; G.notices = []; G.banner = null; G.P = newPlayer(SAVE.weapon); G.state = 'play'; G.paused = false; UI.hide(); Input.clear(); Story.hideBark();
    const room = G.room = build(); buildRoomCanvas(room); A.dress(room.cv.getContext('2d'), room, room.flags); YARDART.hallDoor(room.cv.getContext('2d'), room);
    const P = G.P, up = from === 'wake'; P.x = CX; P.y = up ? CY + 98 : H - 70; P.aim = P.moveAng = -Math.PI / 2; P.inv = 0; P.trail = []; P._cape = null; P.icx = P.icy = P.px = P.py = 0; P.exit = null; wake = up ? { t: 0 } : null; P.gone = up; going = 0; fx = 0; mute = 0; hitN = 0; hit1 = -9; S.ask = null; S.dgT = 0; S.dgL = 0; snap = shot();
    G.cam.x = isoX(P.x, P.y); G.cam.y = isoY(P.x, P.y) - 60; G.leanX = G.leanY = 0; G.fade.a = 1; G.fade.dir = -1; Music.set('hub'); PET.enter(); if (!up && from !== 'yard') { banner('達格達的大廳', '粥還熱著', '#ffc86a', 1.8); G.banner.em = 'triskele'; }
    if (Story.seen('yard') && PET.fresh().length) after(up ? 5 : 3.4, () => { if (on() && !yd()) { notice('後門外面有新的動靜', '#ffe0a0'); Sfx.at('fairy', null, 0.5); } });
    if (up) { Sfx.play('defy'); after(2.35, () => hello(true)); } else if (from !== 'yard') after(1.9, () => hello(false));
    for (const f of warmList().concat(YARD.warmList())) PX.later(f);
  }
  /* 醒來之後：第一次由達格達介紹大廳；之後有新的話就先招呼你過去 */
  function hello(up) {
    if (!on() || UI.open || going) return; if (!Story.seen('hall')) { talk(() => Story.play(HALL_INTRO(up), () => { Story.mark('hall'); back(); })); return; }
    const h = Story.hubNext(); if (h && h.id === 'h1') { talk(() => Story.play(h.lines, () => { Story.mark(h.id); back(); })); return; } say(S.dgE = S.dgE || dgEnt(), h ? pick(['小子，過來一下。', '來，有件事跟你說。', '擦擦臉，過來坐。']) : pick(SCRIPT.deathLines));
  }
  const dgEnt = () => ({ x: 276, y: 452, mini: { id: 'dagda', color: dgOf() }, passive: true, dead: false, kind: 'dagda', def: {}, t: 0, top: 128 });
  function leave() { G.state = 'menu'; Story.hideBark(); resetLists(); G.paused = false; wake = null; UI.menu(); }
  function gate() { if (cpInfo()) { open(() => UI.gate()); return; } go(); }
  /* 從大門出發：走進光裡 */
  function go(resume) {
    if (going) return; going = 1; const P = G.P; G.paused = false; UI.hide(); P.exit = [0, -1]; P.aim = P.moveAng = -Math.PI / 2; P.inv = 9; Sfx.play('door'); Sfx.at('holy', P, 0.7); if (!yd()) { ringFx(CX, 30, 150, '#8affc8', 0.5, true); burst(CX, 40, 26, '#a8ffd8', { g: -120, vz0: 40, vz1: 200 }); } flashScreen('#a8ffd8', 0.22, 0.6);
    fadeTo(() => { going = 0; if (resume && cpResume()) return; G.state = 'menu'; resetLists(); if (!SAVE.seenHelp) { SAVE.seenHelp = true; saveGame(); G.fade.a = 0; G.fade.dir = 0; UI.help(true); return; } startRun(); });
  }

  /* ================= 選單的開關 ================= */
  function open(fn) { snap = shot(); Story.hideBark(); G.paused = true; fn(); }
  function talk(fn) { Input.clear(); fn(); }
  const shot = () => JSON.stringify([SAVE.mirror, SAVE.weapon, SAVE.weapons, SAVE.keepsake, SAVE.gifts, SAVE.forge || {}]);
  /* 關掉選單回到大廳：看看買了什麼，把強化演出來 */
  function back() {
    UI.hide(); G.paused = false; Input.clear(); mute = G.t + 0.35; const now = shot(); if (now === snap) return; const a = JSON.parse(snap), b = JSON.parse(now); snap = now; const up = []; let col = '#c08bff', pot = false, forge = null;
    for (const m of MIRROR) { const d = (b[0][m.id] || 0) - (a[0][m.id] || 0); if (d > 0) { up.push(m.desc(b[0][m.id])); pot = true; } }
    for (const w of WEAPON_ORDER) { const p = a[5][w] || { t: 0, a: 0 }, q = b[5][w] || { t: 0, a: 0 }; if (q.t > p.t) { up.push(`${WEAPONS[w].name} ＋${q.t}`); forge = w; col = '#ffb347'; } if (q.a && !p.a) { up.push(`${WEAPONS[w].name}　覺醒．${AWK[w].name}`); forge = w; col = '#ffe066'; } }
    if (!yd() && (b[3] !== a[3] || JSON.stringify(a[4]) !== JSON.stringify(b[4]))) shelfFill(); if (b[1] !== a[1]) swap(b[1], true); else if (pot) swap(b[1]); if (!up.length) return;
    const P = G.P; P.gainT = P.holdAt = G.t; P.gainG = null; fx = 1.2; ringFx(P.x, P.y, 130, col, 0.5, true); burst(P.x, P.y, 26, col, { g: -160, vz0: 80, vz1: 280, s1: 90 }); flashScreen(col, 0.16, 0.5); Sfx.play('boon'); buzz(30); shake(3);
    if (pot && !yd()) { S.pot.flare = 1; burst(CX, CY - 20, 34, '#ffd76a', { g: 260, vz0: 160, vz1: 380, s1: 160, z: 110 }); Sfx.at('silver', { x: CX, y: CY }, 0.8); } if (forge && !yd()) { S.anvil.hit = 1; Sfx.at('clang', S.anvil, 1); after(1.7, () => { if (on()) say(S.smith, pick(['好了，試試看重量。', '聽，這聲音才叫鐵。', '別拿去切麵包。'])); }); }
    up.slice(0, 4).forEach((s, i) => after(0.1 + i * 0.18, () => notice(s, col))); S.dgT = G.t + 1.6;
  }
  /* 換上另一把神器（或吃了強化）：重新算一次身體，人站在原地 */
  function swap(id, show) { const o = G.P, P = newPlayer(id); for (const k of ['x', 'y', 'aim', 'moveAng', 'face', '_cape', '_st']) P[k] = o[k]; P.trail = []; G.P = P; G.run.weapon = id; if (show) { P.gainT = P.holdAt = G.t; P.gainG = null; const w = WEAPONS[id]; ringFx(P.x, P.y, 100, w.color, 0.4, true); burst(P.x, P.y, 16, w.color, { g: -120 }); Sfx.at('unsheathe', P, 1); } if (PX.on) HFX.warm(); }
  function take(id) {
    const w = WEAPONS[id]; if (SAVE.weapon === id) { open(() => UI.inspectItem(id, () => back())); return; }
    if (!SAVE.weapons[id]) {
      if (SAVE.keys < w.cost) { Sfx.play('deny'); notice(`還差 ${w.cost - SAVE.keys} 枝銀枝`, '#cfe6ff'); return; } if (!(S.ask === id && G.t < S.askT)) { S.ask = id; S.askT = G.t + 3.5; Sfx.play('select'); return; }
      SAVE.keys -= w.cost; SAVE.weapons[id] = true; S.ask = null; Sfx.play('boon'); flashScreen(w.color, 0.25, 0.5); const q = S.stands[id]; burst(q.x, q.y - 10, 40, '#cfe6ff', { s1: 260, vz1: 300 }); ringFx(q.x, q.y, 140, w.color, 0.5, true); shake(6); notice(w.name + ' 醒了', w.color);
    }
    SAVE.weapon = id; saveGame(); snap = shot(); swap(id, true); Sfx.play('select');
  }
  /* 大廳的暫停：不用走路也能直接打開每一樣 */
  function pause() {
    G.paused = true; snap = shot(); const w = WEAPONS[SAVE.weapon], ks = ksNow(), im = (t, c) => UI.img(t, c), dot = v => v ? '<em class="dot"></em>' : '', gt = geisTotal(SAVE.geis), dest = [['mirror', '大釜', im('cauldron', '#c08bff'), potCan()], ['weapons', '神器庫', im('attack', '#ffe9b0'), WEAPON_ORDER.some(i => !SAVE.weapons[i] && SAVE.keys >= WEAPONS[i].cost)], ['forge', '鍛爐', im('anvil', '#ffb347'), FORGE.any()], ['keepsakes', '信物', im('rune', '#8fe0c8'), ksCanGift()], ['fates', '預言之書', im('book', '#c9a8ff'), fateUnclaimed()], SAVE.stats.wins ? ['geasa', '誓禁' + (gt ? ' ' + gt : ''), im('stone', '#ff9a6a'), 0] : null, ['pets', '夥伴', im('paw', '#ffc0a0'), PET_ORDER.some(k => PET.tale(k) !== null)], ['codex', '圖鑑', im('triskele', '#a8e8c0'), 0]].filter(Boolean), here = yd() ? '後院' : '達格達的大廳', pn = PET.cur(), ap = APPLE.st().pick;
    UI.show('list', `<h3>${here}</h3><p class="para c">${itemArt(SAVE.weapon, 'small')}${w.name}${FORGE.get(SAVE.weapon).t ? ' ＋' + FORGE.get(SAVE.weapon).t : ''}${ks ? '　·　' + ks.name : ''}${pn ? '　·　' + PETS[pn].name : ''}${ap ? '　·　' + APPLES[ap].name + '蘋果' : ''}</p>
      <div class="res"><span>${im('dark', '#c08bff')}<b>${SAVE.dark}</b> 歐甘石</span><span>${im('key', '#cfe6ff')}<b>${SAVE.keys}</b> 銀枝</span><span>${im('rune', '#8fe0c8')}<b>${runeTotal(SAVE.rune)}</b> 盧恩</span></div>
      <button class="btn primary" data-act="resume">回到${yd() ? '後院' : '大廳'}</button><button class="btn" data-act="go">${yd() ? '直接出發' : '從大門出發'}<small>${cpInfo() ? '上次走到 ' + cpInfo().text : w.name + (ks ? '　·　' + ks.name : '')}</small></button>
      <h4>不走過去，直接打開</h4><div class="hallgrid">${dest.map(d => `<button class="btn" data-act="to" data-id="${d[0]}">${d[2]}${d[1]}${dot(d[3])}</button>`).join('')}</div>
      <div class="row"><button class="btn ghost" data-act="settings">設定</button><button class="btn ghost" data-act="help">操作說明</button><button class="btn ghost" data-act="title">回標題</button></div>`, {
      resume: () => back(), settings: () => UI.settings(() => pause()), help: () => UI.help(false), title: () => leave(), go: () => { UI.hide(); G.paused = false; if (cpInfo()) open(() => UI.gate()); else { if (!yd()) { G.P.x = CX; G.P.y = 74; } go(); } }, to: d => { const f = { keepsakes: () => UI.keepsakes(), forge: () => meet('smith', () => { G.paused = true; UI.forge(); }) }[d.id] || (() => UI[d.id]()); if (d.id === 'forge') UI.hide(); f(); }
    });
  }

  /* ================= 每一格 ================= */
  function update(dt) {
    if (!on()) return; if (yd()) { const P = G.P; if (fx > 0) fx -= dt; if (P.hp < P.maxHp) P.hp = P.maxHp; if (P.cast < P.castMax && G.t - (P._ct || 0) > 1) { P.cast++; P._ct = G.t; } YARD.update(dt); return; } const P = G.P, dm = S.dummy; if (fx > 0) fx -= dt; if (S.pot.flare > 0) S.pot.flare = Math.max(0, S.pot.flare - dt * 0.9); if (S.anvil.hit > 0) S.anvil.hit = Math.max(0, S.anvil.hit - dt * 2.6);
    if (P.hp < P.maxHp) P.hp = P.maxHp; if (P.cast < P.castMax && G.t - (P._ct || 0) > 1) { P.cast++; P._ct = G.t; }
    /* 醒來：先冒泡、頭探出來、撐著釜緣跳出來 */
    if (wake) { const t0 = wake.t; wake.t += dt; const at = k => t0 < k && wake.t >= k; if (at(0.05)) { S.pot.flare = 0.8; Sfx.at('bubble', { x: CX, y: CY }, 1); } if (at(0.55)) { burst(CX, CY - 8, 22, '#ffd766', { g: 420, vz0: 120, vz1: 300, s1: 150, z: 112 }); Sfx.at('splash', { x: CX, y: CY }, 0.8); shake(3); } if (at(1.2)) { S.pot.flare = 1; burst(CX, CY - 4, 40, '#ffe98a', { g: 460, vz0: 180, vz1: 420, s1: 210, z: 112 }); Sfx.at('splash', { x: CX, y: CY }, 1.1); Sfx.play('dash'); shake(5); buzz(26); } if (at(1.72)) { P.gone = false; P.aim = P.moveAng = Math.PI / 2; ringFx(P.x, P.y, 90, '#ffe98a', 0.36); burst(P.x, P.y, 18, '#ffd766', { g: 300, s1: 170 }); if (PX.on) BFX.dustWave(P.x, P.y, 60, { dust: '#e8d0a0' }, 0.3); Sfx.play('thud'); shake(6); buzz(20); } if (wake.t > 1.9) wake = null; }
    /* 達格達：你走近了就停下手看你 */
    const dg = S.dg, near = Math.hypot(P.x - dg.x, P.y - dg.y) < 128 && P.y < CY + 10 || G.t < S.dgL; dg.p = G.t < S.dgT ? 2 : near ? 1 : 0; dg.flip = dg.p > 0 && P.x < dg.x;
    /* 格倫：敲三下，想一下；有人走近就抬頭 */
    const sm = S.smith; smithT += dt; const c3 = smithT % 4.4; const beat = c3 < 3 ? c3 % 1 : -1; sm.act = 'slam'; sm.anim = beat < 0 ? null : beat < 0.62 ? 'windup' : beat < 0.82 ? 'strike' : null; if (beat >= 0.62 && !sm._hm) { sm._hm = 1; S.anvil.hit = 1; const v = clamp(1.1 - dist(P, sm) / 460, 0, 0.7); if (v > 0.05) Sfx.at('clang', sm, v * 0.5); } else if (beat < 0.5) sm._hm = 0; sm.lookAt = beat < 0 && dist(P, sm) < 170 ? null : { x: 100, y: sm.y };
    /* 木人：被打歪之後彈回來 */
    dm.rv += (-dm.rk * 190 - dm.rv * 9) * dt; dm.rk += dm.rv * dt; dm.flash -= dt; if (hitN && G.t - hit1 > 3) { hitN = 0; }
    /* 訪客偶爾自言自語 */
    sayT -= dt; if (sayT <= 0) { sayT = rand(5, 9); const L = S.guests.map(g => [g.id, g.e]).concat([['smith', sm]]).filter(([, e]) => { const d = Math.hypot(e.x - P.x, e.y - P.y); return d < 330 && !(G.says || []).some(s => s.e === e); }); if (L.length && !G.paused) { const [id, e] = pick(L); say(e, pick(GUEST[id].say)); } }
    /* 大釜咕嘟咕嘟、爐火劈啪：走近才聽得見 */
    potT -= dt; if (potT <= 0) { potT = rand(1.4, 3); const near = o => clamp(1.1 - Math.hypot(P.x - o.x, P.y - o.y) / 380, 0, 1), a = near(S.pot), b = near(S.anvil); if (Math.max(a, b) > 0.1) Sfx.at(a >= b ? 'bubble' : 'crackle', a >= b ? S.pot : S.anvil, 0.22 * Math.max(a, b)); }
    /* 柱子擋到人的時候變淡 */
    for (const q of G.room.decor) if (q.col) { const dy = q.y - P.y, hide = dy > 0 && dy < 206 && Math.abs(q.x - P.x) < 50; q.a = lerp(q.a, hide ? 0.34 : 1, 0.18); }
  }
  const busy = () => !!wake || going > 0;
  /* 剛關掉對話或選單的一瞬間不接互動，免得同一下按鍵又打開旁邊的東西；在木人旁邊練招時，攻擊鍵就是攻擊鍵 */
  const still = () => busy() || G.t < mute, drill = () => { const d = S.dummy; if (!d || !on() || yd()) return false; const r = Math.hypot(G.P.x - d.x, G.P.y - d.y); return r < 94 || (r < 170 && hitN > 0 && G.t - hit1 < 1.5); };
  /* 大廳裡有沒有事可以做（標題畫面的小紅點） */
  const potCan = () => MIRROR.some(m => { const l = SAVE.mirror[m.id] || 0; return l < m.max && SAVE.dark >= m.cost(l); }), news = () => potCan() || FORGE.any() || ksCanGift() || fateUnclaimed() > 0 || !!Story.hubNext() || WEAPON_ORDER.some(i => !SAVE.weapons[i] && SAVE.keys >= WEAPONS[i].cost) || Story.seen('yard') && YARD.news();
  /* 木人挨打 */
  function struck(e, dmg, o) { const n = G.t; if (n - hit1 > 3) { hitN = 0; hitS = 0; hitM = 0; hit0 = n; } hitN++; hitS += dmg; hitM = Math.max(hitM, dmg); hit1 = n; e.hp = e.maxHp; const a = o.ang === undefined ? 0 : o.ang; e.rv += Math.cos(a) * (o.crit || o.final ? 5.4 : 2.8) * (Math.abs(Math.cos(a)) < 0.3 ? 2 : 1); if (PX.on) for (let i = 0; i < (o.final ? 7 : 3); i++) BFX.bit({ k: 'streak', x: e.x, y: e.y, z: rand(30, 90), vx: Math.cos(a) * rand(60, 220) + rand(-50, 50), vy: Math.sin(a) * rand(60, 200), vz: rand(20, 120), g: 420, dr: 1, s: 1, col: pick(['#f0cc70', '#d0a244', '#fff0b0']), l: rand(0.3, 0.6), p: 1 }); }
  /* 在大廳裡打人：不會翻臉，只會被唸 */
  function bonk(e) { calmN++; const D = e.npc; if (calmN % 4 === 0) { say(S.dgE = S.dgE || dgEnt(), pick(['大廳裡不准動手！想打，打木人去。', '再敲客人，今天沒有粥。', '小子，把傢伙放下。'])); S.dgL = G.t + 1.4; } else say(e, D.hit[(calmN - 1) % D.hit.length]); }

  /* ================= 畫 ================= */
  function drawDagda(c, x, y, t, o) { const s = A.dagda(o.p, o.p ? Math.floor(t * (o.p === 2 ? 7 : 1.8)) & 1 : Math.floor(t * 6) % 8); A.sh(c, x, y, 16); c.save(); c.translate(x, 0); if (o.flip) c.scale(-1, 1); c.drawImage(s, -(s.width >> 1), y - s.height + 5); c.restore(); }
  function drawPot(c, x, y, t, o) {
    A.drawCauldron(c, x, y, t, o); if (S.dg && S.dg.p === 0) { const s = A.ladle(Math.floor(t * 6) % 8), [X, Y] = [PX.ox + Math.round(S.dg.x * PX.K), PX.oy + Math.round(S.dg.y * PX.K)]; c.drawImage(s, X - (s.width >> 1), Y - s.height + 5); } if (!wake) return;
    /* 從粥裡探出頭來 */
    const u = wake.t, ly = y + A.CY + 5; if (u > 0.5 && u < 1.2) { const k = clamp((u - 0.5) / 0.5, 0, 1), im = PX.heroSpr(k < 0.6 ? 14 : 0), h = Math.round(3 + 17 * (1 - (1 - k) * (1 - k)) + Math.sin(u * 20) * 0.8); c.drawImage(im, 0, 0, im.width, Math.min(h, im.height), x - (im.width >> 1), ly - h, im.width, Math.min(h, im.height)); c.fillStyle = '#fff4b8'; c.fillRect(x - 9, ly - 1, 18, 1); c.fillStyle = '#ffc63c'; c.fillRect(x - 11, ly, 22, 2); for (let i = 0; i < 5; i++) { const q = (u * 1.7 + i * 0.2) % 1; c.fillStyle = i & 1 ? '#ffe98a' : '#ffc63c'; c.fillRect(Math.round(x - 6 + i * 3), Math.round(ly - h + 4 + q * h), 1, 2); } }
    else if (u >= 1.2 && u < 1.72) { const k = (u - 1.2) / 0.52, P = G.P, tx = PX.ox + Math.round(P.x * PX.K), ty = PX.oy + Math.round(P.y * PX.K), X = Math.round(x + (tx - x) * k), Y = Math.round(ly - 4 + (ty - ly + 4) * k - Math.sin(k * Math.PI) * 30), im = PX.heroSpr(k < 0.75 ? 14 : 11); A.sh(c, X, Math.round(y + (ty - y) * k), 5); for (let i = 1; i < 4; i++) { const q = Math.max(0, k - i * 0.09); c.globalAlpha = 0.5 - i * 0.12; c.fillStyle = '#ffd766'; c.fillRect(Math.round(x + (tx - x) * q) - 2, Math.round(ly - 14 + (ty - ly + 4) * q - Math.sin(q * Math.PI) * 30), 4, 6); } c.globalAlpha = 1; c.drawImage(im, X - (im.width >> 1), Y - im.height); }
  }
  /* 頭上的記號：金色驚嘆號＝可以升級或領賞、白色＝有話說 */
  const MARK = talky => A.S('mark' + (talky ? 1 : 0), 22, 26, part => { const c1 = talky ? '#f4efe0' : '#ffc83c', c2 = talky ? '#a89a84' : '#a8641a', hi = '#ffffff'; part(g => { g.e(0, -9.5, 7.4, 7.4, c2); g.e(0, -9.5, 6.4, 6.4, talky ? '#2a2430' : '#3a1a0c'); g.poly([[-2.4, -3], [2.4, -3], [0, 0.6]], FIG.M.gold, { flat: true, noLine: true }); }, { flat: true, line: '#120808' }); part(g => { if (talky) { for (const x of [-3, 0, 3]) g.r(x - 0.9, -10.4, 1.8, 1.8, c1); } else { g.r(-1.4, -14.4, 3, 6, c1); g.r(-0.9, -8.6, 2, 1, c1); g.r(-1.4, -6.4, 3, 2, c1); g.r(-1.4, -14.4, 1, 6, hi); } }, { flat: true, noLine: true }); });
  const TOPS = { cauldron: 62, anvil: 44, rune: 78, book: 62, stone: 74 };
  function over(c, t) {
    if (!on()) return; const P = G.P; if (fx > 0) { const [X, Y] = [PX.ox + Math.round(P.x * PX.K), PX.oy + Math.round(P.y * PX.K)], u = fx / 1.2; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { c.globalAlpha = 0.16 * u; c.fillStyle = '#ffe0a0'; const w = 22 - i * 5; c.fillRect(X - (w >> 1), Y - 90, w, 92); } c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 12; i++) { const q = ((1 - u) * 1.6 + i / 12) % 1; c.globalAlpha = u * (1 - q); c.fillStyle = i & 1 ? '#ffffff' : '#ffd76a'; c.fillRect(Math.round(X + Math.sin(i * 2.4) * 10), Math.round(Y - q * 60), 1, 3); } c.globalAlpha = 1; }
    if (yd()) YARD.over(c, t); if (wake || Story.active) return; for (const o of G.room.objs) { if (!o.alert || !o.alert()) continue; if (G.interact && G.interact.o === o) continue; const talky = o.talky || o.who === 'dagda', s = MARK(talky), top = o.top ? o.top : o.wid ? 58 : o.who === 'dagda' ? 66 : o.who ? 44 : TOPS[o.icon] || 50, bob = Math.round(Math.abs(Math.sin(t * 2.6 + o.x)) * -3); A.put(c, s, PX.ox + Math.round(o.x * PX.K), PX.oy + Math.round(o.y * PX.K) - top + bob); }
  }

  /* ================= 介面 ================= */
  /* 換行：句尾的標點最多凸出一格，兩個以上就帶著前一個字一起到下一行；上引號不留在行尾 */
  const CLOSE = /[，。、：；！？）」』％%]/, OPEN = /[「『（]$/;
  const wrap = (c, s, w) => { const L = [''], one = c.measureText('。').width * 1.02; for (const ch of s) { const i = L.length - 1, n = c.measureText(L[i] + ch).width; if (n <= w || (CLOSE.test(ch) && n <= w + one)) { L[i] += ch; continue; } let k = L[i].length; if (CLOSE.test(ch)) { k--; while (k > 1 && CLOSE.test(L[i][k])) k--; } else if (OPEN.test(L[i])) k--; L.push(L[i].slice(k) + ch); L[i] = L[i].slice(0, k); } return L; };
  function hud(c, t, u, top, L) {
    const vw = G.vw, vh = G.vh, w = WEAPONS[SAVE.weapon], f = FORGE.get(SAVE.weapon), ks = ksNow(), ic = (ty, X, Y, s, col) => HUD.put(c, HUD.icon(ty, s / HUD.px(), col), X, Y);
    /* 左上：手上的神器與信物 */
    HUD.badge(c, L + 13 * u, top + 12 * u, 14 * u, w.icon, w.color, { rim: HUD.BRZ, w: 3, rope: 9, a: 0.92, is: 1.2 }); text(c, w.name + (f.t ? ' ＋' + f.t : ''), L + 33 * u, top + (f.a ? 5 : 12) * u, 15 * u, '#ffe9b0'); if (f.a) text(c, '覺醒．' + AWK[SAVE.weapon].name, L + 33 * u, top + 22 * u, 11 * u, '#ffd76a', 'left', 500);
    HUD.badge(c, L + 13 * u, top + 46 * u, 12 * u, ks ? 'rune:' + ks.rune : 'rune', ks ? CAST[ks.who].color : '#6a5a48', { rim: HUD.BRZ, w: 2, a: 0.86, is: 1.2, ia: ks ? 1 : 0.5 }); text(c, ks ? ks.name : '沒有佩戴信物', L + 33 * u, top + 46 * u, 13 * u, ks ? '#c8fff0' : 'rgba(255,255,255,0.5)', 'left', ks ? 700 : 500);
    { const id = PET.cur(), a = APPLE.st().pick, s = (id ? PETS[id].name : '') + (a ? (id ? '　' : '') + APPLES[a].name + '蘋果' : ''); if (s) { HUD.badge(c, L + 13 * u, top + 76 * u, 10 * u, id ? 'paw' : 'apple', id ? PETS[id].color : APPLES[a].color, { rim: HUD.BRZ, w: 2, a: 0.86, is: 1.1 }); text(c, s, L + 33 * u, top + 76 * u, 12 * u, id ? PETS[id].color : APPLES[a].color, 'left', 600); } }
    /* 右上：帶回來的東西 */
    const R = vw - 62 * u - G.safeRight; [['dark', '#c08bff', SAVE.dark, '#e0c8ff'], ['key', '#9fd8ff', SAVE.keys, '#cfeaff'], ['rune', '#8fe0c8', runeTotal(SAVE.rune), '#c8fff0']].forEach(([ty, col, n, tc], i) => { ic(ty, R - 4 * u, top + (8 + i * 22) * u, 18 * u, col); text(c, String(n), R - 17 * u, top + (8 + i * 22) * u, 15 * u, tc, 'right'); });
    if (!(G.interact && G.interact.o && G.interact.o.card && vw > vh)) text(c, yd() ? '後院' : '達格達的大廳', vw / 2, vh - 14 * u - G.safeBottom, 12 * u, 'rgba(255,255,255,0.55)', 'center', 500);
    if (hitN > 1 && G.t - hit1 < 3) { const d = Math.max(0.6, hit1 - hit0 + 0.3), X = sX(S.dummy.x, S.dummy.y), Y = Math.max(top + 78 * u, sY(S.dummy.x, S.dummy.y, 196)); c.globalAlpha = clamp((3 - (G.t - hit1)) * 2, 0, 1); HUD.panel(c, X - 66 * u, Y - 25 * u, 132 * u, 50 * u, '#d8a94a'); text(c, `每秒 ${Math.round(hitS / d)}`, X, Y - 9 * u, 17 * u, '#ffe066', 'center', 900); text(c, `${hitN} 下　最重 ${Math.round(hitM)}`, X, Y + 11 * u, 12 * u, '#e8d8b8', 'center', 500); c.globalAlpha = 1; }
    /* 畫面外還有可以升級的東西：邊上放一個小圖示指過去 */
    let nb = 0; if (!G.paused && !wake && !G.banner) for (const o of G.room.objs) { if (nb > 3 || !o.alert || o.talky || o.wid || !o.alert()) continue; const X = sX(o.x, o.y), Y = sY(o.x, o.y, 60), m = 20 * u; if (X > 6 && X < vw - 6 && Y > 40 * u && Y < vh - 20 * u) continue; nb++; const px = clamp(X, m, vw - m), py = clamp(Y, top + 82 * u, vh * 0.5), a = Math.atan2(Y - py, X - px), k = 0.86 + 0.14 * Math.sin(t * 4); c.globalAlpha = k; HUD.badge(c, px, py, 13 * u, o.icon, o.who ? '#f4f0e4' : '#ffc83c', { rim: '#ffc83c', w: 2, a: 0.92, is: 1.2 }); c.save(); c.translate(px, py); c.rotate(a); c.fillStyle = '#ffc83c'; c.beginPath(); c.moveTo(19 * u, 0); c.lineTo(14 * u, -4.5 * u); c.lineTo(14 * u, 4.5 * u); c.fill(); c.restore(); c.globalAlpha = 1; }
  }
  /* 走近東西時的說明卡 */
  function card(c, u, t) {
    const it = G.interact, o = it && it.o; if (!o || !o.card) return false; const vw = G.vw, vh = G.vh, q = o.card(), w = Math.min(vw - 20 * u, 380 * u), pad = 13 * u, fs = 12.5 * u; c.font = `500 ${fs}px ${FONT}`; const L = wrap(c, q.s, w - pad * 2), pr = q.p, h = pad * 1.5 + 20 * u + L.length * fs * 1.42 + 27 * u, cb = Input.touch ? G.btns.find(b => b.n === 'cast') : null, wide = vw > vh, bot = cb && !wide ? cb.y - cb.r - 12 * u : vh * (wide ? 0.95 : 0.86) - G.safeBottom, y = bot - h, x = vw / 2 - w / 2; HUD.panel(c, x, y, w, h, q.c); let Y = y + pad + 8 * u;
    text(c, q.t, x + pad, Y, 17 * u, q.c, 'left', 900); if (pr) { let X = x + w - pad; for (const [ty, n, have] of pr.slice().reverse()) { const s = String(n); text(c, s, X, Y, 15 * u, have >= n ? '#ffffff' : '#ff8a7a', 'right'); c.font = `700 ${15 * u}px ${FONT}`; X -= c.measureText(s).width + 11 * u; HUD.put(c, HUD.icon(ty, 17 * u / HUD.px(), ty === 'dark' ? '#c08bff' : '#cfe6ff'), X, Y); X -= 15 * u; } }
    Y += 19 * u; for (const l of L) { text(c, l, x + pad, Y, fs, '#e4d8c4', 'left', 500); Y += fs * 1.42; } Y += 7 * u; const ask = (Input.touch ? '' : '［E］') + (q.ask || o.label), hot = S.ask && o.wid === S.ask && G.t < S.askT; if (Input.touch) HUD.put(c, HUD.icon('hand', 18 * u / HUD.px(), hot ? '#ffffff' : '#ffd76a'), x + pad + 8 * u, Y); text(c, ask, x + pad + (Input.touch ? 22 * u : 0), Y, 14.5 * u, hot ? (Math.floor(t * 6) & 1 ? '#ffffff' : '#ffd76a') : '#ffd76a', 'left', 900); return true;
  }

  /* 趁空檔先把大廳的東西畫好 */
  function warmList() { const J = []; for (let i = 0; i < 8; i++) J.push(() => A.cauldron(i), () => A.dagda(0, i), () => A.ladle(i), () => A.mistF('#5ae0a0', i)); for (let i = 0; i < 6; i++) J.push(() => A.furnace(i)); for (const z of [0, 1, 2, 3, 4]) for (let i = 0; i < 6; i++) J.push(() => A.pyre(z, i)); for (const f of [0, 1]) J.push(() => A.dagda(1, f), () => A.dagda(2, f), () => A.column(f), () => A.table(f), () => A.plinth(f)); for (const w of WEAPON_ORDER) J.push(() => A.relic(w), () => A.dimmed(w)); J.push(() => A.gateSpr(), () => A.anvil(), () => A.harp(), () => A.dummy(), () => A.hilt(), () => A.chains()); return J; }
  function warm() { if (SAVE.stats.runs > 0 && PX.later) for (const f of warmList()) PX.later(f); }
  return { run: hubRun, reset, on, news, enter, leave, back, go, pause, open, talk, update, busy, still, drill, struck, bonk, over, hud, card, warm, S, build };
})();
