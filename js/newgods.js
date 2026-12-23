'use strict';
/* ===== 六位後來才現身的神明，與雙神祝福（資料） =====
 * 每一位帶一種流派：毒釜、獸群、金鍊、月輪、銀盾、迷心。效果與畫面在 divine.js，台詞在 story.js／bonds.js。
 * 神明多了，同一輪只會有其中六位眷顧你（run.gods），流派才湊得起來；已經收過祝福的神更常出現。
 * 雙神祝福（DUOS）：身上同時有兩位神的祝福時，選祝福的畫面有機會出現。 */
const WAYS = { taranis: '雷鏈流', manannan: '浪擊流', morrigan: '厄兆流', lugh: '必中流', brigid: '反彈流', cailleach: '冰封流', epona: '疾行流', cerridwen: '毒釜流', cernunnos: '獸群流', ogma: '金鍊流', arianrhod: '月輪流', nuada: '銀盾流', aengus: '迷心流' };
Object.assign(GODS, {
  cerridwen: { name: '凱麗德溫', title: '大釜女巫', color: '#b478ff', quote: '三滴給你。剩下的，都是毒。' },
  cernunnos: { name: '科爾努諾斯', title: '獸角之主', color: '#c8a06a', quote: '林子裡的，都是你的兄弟。' },
  ogma: { name: '奧格瑪', title: '金舌的勇士', color: '#4fd8b0', quote: '話說得夠好，就不必動手。動手，也行。' },
  arianrhod: { name: '阿麗安蘿德', title: '銀輪女神', color: '#a8b4ff', quote: '抬頭。月亮一直在你這邊。' },
  nuada: { name: '努阿達', title: '銀臂的王', color: '#d4deea', quote: '我丟過一條手臂，沒丟過王位。' },
  aengus: { name: '安格斯', title: '愛與夢之神', color: '#ff9ac8', quote: '別打了嘛。讓他們自己打。' }
});
MAIN_GODS.push('cerridwen', 'cernunnos', 'ogma', 'arianrhod', 'nuada', 'aengus');
const DUO = { name: '雙神祝福', color: '#ffe9b0', title: '兩位神同時伸出手' }, godInfo = id => id === 'duo' ? DUO : GODS[id], duoNames = d => GODS[d.god].name + ' ＋ ' + GODS[d.god2].name;
const NEW_BOONS = [
  // 凱麗德溫（毒）
  { id: 'cw_atk', god: 'cerridwen', slot: 'attack', name: '毒釜打擊', base: 2.6, desc: v => `攻擊施加 1 層毒：每層每秒 <b>${v}</b> 傷害，持續 5 秒，最多 10 層。` },
  { id: 'cw_spc', god: 'cerridwen', slot: 'special', name: '毒釜重擊', base: 24, desc: v => `特技傷害 <b>+${v}%</b>，並施加 3 層毒。` },
  { id: 'cw_dash', god: 'cerridwen', slot: 'dash', name: '灑藥衝刺', base: 6, desc: v => `衝刺沿路灑下毒藥，每次造成 <b>${v}</b> 傷害並施加 1 層毒。` },
  { id: 'cw_cast', god: 'cerridwen', slot: 'cast', name: '打翻大釜', base: 48, desc: v => `施法改為丟出一口毒釜，炸開造成 <b>${v}</b> 範圍傷害、4 層毒，並留下毒池。` },
  { id: 'cw_burst', god: 'cerridwen', slot: 'passive', name: '沸騰', base: 34, desc: v => `中毒的敵人倒下時炸開，對周圍造成 <b>${v}</b> 傷害，並把一半的毒傳過去。` },
  { id: 'cw_brew', god: 'cerridwen', slot: 'passive', name: '三滴靈感', base: 2.5, desc: v => `敵人身上每有一層毒，你對牠的傷害 <b>+${v}%</b>。` },
  // 科爾努諾斯（獸）
  { id: 'cn_atk', god: 'cernunnos', slot: 'attack', name: '獸牙打擊', base: 22, desc: v => `每第 4 次攻擊命中，一頭狼靈撲上去咬，造成 <b>${v}</b> 傷害。` },
  { id: 'cn_spc', god: 'cernunnos', slot: 'special', name: '鹿角重擊', base: 34, desc: v => `特技同時放出一頭鹿靈往前衝撞，造成 <b>${v}</b> 傷害並擊退。` },
  { id: 'cn_dash', god: 'cernunnos', slot: 'dash', name: '獸徑衝刺', base: 18, desc: v => `衝刺後跳出一頭狼靈，咬最近的敵人 <b>${v}</b> 傷害（每 0.8 秒一次）。` },
  { id: 'cn_cast', god: 'cernunnos', slot: 'cast', name: '獸角號', base: 11, desc: v => `施法改為吹響號角：兩頭狼靈陪你打 6 秒，每咬一口 <b>${v}</b> 傷害。` },
  { id: 'cn_pack', god: 'cernunnos', slot: 'passive', name: '群狼之首', base: 30, desc: v => `靈獸的傷害 <b>+${v}%</b>。` },
  { id: 'cn_thorn', god: 'cernunnos', slot: 'passive', name: '荒野報復', base: 24, desc: v => `受傷時兩頭狼靈立刻反咬，各造成 <b>${v}</b> 傷害。` },
  // 奧格瑪（鎖鏈）
  { id: 'og_atk', god: 'ogma', slot: 'attack', name: '金鍊打擊', base: 16, desc: v => `攻擊傷害 <b>+${v}%</b>，命中時把敵人和最近的另一名用金鍊鎖在一起 3 秒。鎖在一起的敵人，一個挨打，其他的也承受 25%；沒有同伴可鎖時，牠自己多受 15%。` },
  { id: 'og_spc', god: 'ogma', slot: 'special', name: '雄辯重擊', base: 30, desc: v => `特技傷害 <b>+${v}%</b>，命中時把附近三名敵人一起鎖上金鍊。` },
  { id: 'og_dash', god: 'ogma', slot: 'dash', name: '牽鍊衝刺', base: 14, desc: v => `衝刺穿過的敵人受到 <b>${v}</b> 傷害，全部鎖在同一條金鍊上。` },
  { id: 'og_cast', god: 'ogma', slot: 'cast', name: '金言', base: 42, desc: v => `施法改為說出一句金言，把遠處的敵人拉成一團，造成 <b>${v}</b> 傷害並鎖住。` },
  { id: 'og_share', god: 'ogma', slot: 'passive', name: '一言九鼎', base: 12, desc: v => `金鍊分擔的傷害再 <b>+${v}%</b>。` },
  { id: 'og_weak', god: 'ogma', slot: 'passive', name: '啞口無言', base: 16, desc: v => `被鎖住的敵人走得慢三成，造成的傷害 <b>-${v}%</b>。` },
  // 阿麗安蘿德（月輪）
  { id: 'ar_atk', god: 'arianrhod', slot: 'attack', name: '銀輪打擊', base: 18, desc: v => `每第 3 次攻擊命中，甩出一枚會飛回來的月輪，造成 <b>${v}</b> 傷害。` },
  { id: 'ar_spc', god: 'arianrhod', slot: 'special', name: '滿月重擊', base: 20, desc: v => `特技往四周放出一圈月輪，每枚 <b>${v}</b> 傷害；身邊有幾枚月輪，就多放幾枚。` },
  { id: 'ar_dash', god: 'arianrhod', slot: 'dash', name: '月影衝刺', base: 11, desc: v => `衝刺後身邊多一枚月輪，繞 4 秒，每次碰到造成 <b>${v}</b> 傷害。` },
  { id: 'ar_cast', god: 'arianrhod', slot: 'cast', name: '召月', base: 11, desc: v => `施法改為召來兩枚月輪，繞 8 秒，每次碰到造成 <b>${v}</b> 傷害。` },
  { id: 'ar_moon', god: 'arianrhod', slot: 'passive', name: '常月', base: 9, desc: v => `身邊永遠多一枚月輪，每次碰到造成 <b>${v}</b> 傷害。` },
  { id: 'ar_tide', god: 'arianrhod', slot: 'passive', name: '潮汐', base: 28, desc: v => `月輪的傷害與轉速 <b>+${v}%</b>。` },
  // 努阿達（銀盾）
  { id: 'nu_atk', god: 'nuada', slot: 'attack', name: '銀臂打擊', base: 24, desc: v => `攻擊命中時長出 1 點銀盾，替你擋傷害（上限 10；被打穿後 6 秒長不回來）。身上有銀盾時，攻擊傷害 <b>+${v}%</b>。` },
  { id: 'nu_spc', god: 'nuada', slot: 'special', name: '銀臂重擊', base: 2, desc: v => `特技傷害 +20%，每命中一名敵人長出 <b>${v}</b> 點銀盾。` },
  { id: 'nu_dash', god: 'nuada', slot: 'dash', name: '盾衝', base: 2, desc: v => `衝刺時長出 <b>${v}</b> 點銀盾（每 2.5 秒一次），並撞開路上的敵人。` },
  { id: 'nu_cast', god: 'nuada', slot: 'cast', name: '王之裁決', base: 58, desc: v => `施法改為劈下一道巨大的銀光，造成 <b>${v}</b> 傷害；每有 1 點銀盾，再加 2。` },
  { id: 'nu_ret', god: 'nuada', slot: 'passive', name: '以牙還牙', base: 55, desc: v => `銀盾被打穿時爆開，對周圍造成 <b>${v}</b> 傷害並擊退。` },
  { id: 'nu_king', god: 'nuada', slot: 'passive', name: '王者之軀', base: 6, desc: v => `銀盾上限 <b>+${v}</b>，每間房開打時先長出一半。` },
  // 安格斯（魅惑）
  { id: 'ao_atk', god: 'aengus', slot: 'attack', name: '戀心打擊', base: 20, desc: v => `攻擊傷害 <b>+${v}%</b>，並讓敵人心軟 2.5 秒（造成的傷害 -25%，首領 -12%）。` },
  { id: 'ao_spc', god: 'aengus', slot: 'special', name: '夢中情人', base: 38, desc: v => `特技有 <b>${v}%</b> 機率迷住敵人 3 秒，讓牠去打同伴；首領與小首領只會心軟。` },
  { id: 'ao_dash', god: 'aengus', slot: 'dash', name: '偷吻衝刺', base: 30, desc: v => `衝刺穿過敵人時偷走一個吻，造成 <b>${v}</b> 傷害並讓牠心軟 4 秒。` },
  { id: 'ao_cast', god: 'aengus', slot: 'cast', name: '吻之鳥', base: 20, desc: v => `施法改為放出四隻小鳥，各自追著敵人，造成 <b>${v}</b> 傷害並讓牠心軟。` },
  { id: 'ao_break', god: 'aengus', slot: 'passive', name: '心碎', base: 40, desc: v => `心軟的敵人倒下、或迷戀結束時心會碎掉，對周圍造成 <b>${v}</b> 傷害。` },
  { id: 'ao_swan', god: 'aengus', slot: 'passive', name: '天鵝之夢', base: 18, desc: v => `你對心軟或被迷住的敵人傷害 <b>+${v}%</b>。` }
];
const DUOS = [
  { id: 'du_storm', god: 'taranis', god2: 'ogma', name: '雷鍊', desc: () => '閃電打中被鎖住的敵人時，會順著金鍊<b>打遍整條鍊子</b>。' },
  { id: 'du_skyspear', god: 'taranis', god2: 'lugh', name: '天光', desc: () => '每次暴擊都會降下一道閃電，造成 <b>20</b> 傷害。' },
  { id: 'du_floe', god: 'manannan', god2: 'cailleach', name: '冰河', desc: () => '帶著寒氣的敵人撞牆時，受到<b>三倍</b>傷害並昏厥。' },
  { id: 'du_ferry', god: 'morrigan', god2: 'cerridwen', name: '渡口的毒', desc: () => '厄兆爆發時，再施加 <b>4</b> 層毒。' },
  { id: 'du_kiss', god: 'morrigan', god2: 'aengus', name: '致命之吻', desc: () => '心軟或被迷住的敵人，受到的厄兆傷害 <b>+60%</b>。' },
  { id: 'du_sunmoon', god: 'lugh', god2: 'arianrhod', name: '日月同輝', desc: () => '月輪也會暴擊，機率 <b>+25%</b>。' },
  { id: 'du_aegis', god: 'brigid', god2: 'nuada', name: '聖盾', desc: () => '每反彈一發彈幕，長出 <b>2</b> 點銀盾；反彈的彈幕傷害 <b>+50%</b>。' },
  { id: 'du_boil', god: 'brigid', god2: 'cerridwen', name: '滾釜', desc: () => '毒的傷害 <b>+60%</b>，而且會燒掉敵人的護甲。' },
  { id: 'du_whitewolf', god: 'cailleach', god2: 'cernunnos', name: '白狼', desc: () => '靈獸每咬一口，都施加 <b>2</b> 層寒氣。' },
  { id: 'du_hunt', god: 'epona', god2: 'cernunnos', name: '狂獵', desc: () => '靈獸跑得更快，而且每次都會<b>多咬一口</b>。' },
  { id: 'du_heartlock', god: 'ogma', god2: 'aengus', name: '同心鎖', desc: () => '迷住一名敵人時，和牠鎖在一起的<b>全部一起被迷住</b>。' },
  { id: 'du_kingmoon', god: 'arianrhod', god2: 'nuada', name: '銀王之月', desc: () => '身上有銀盾時，身邊多 <b>兩</b> 枚月輪。' }
];
/* 沒有來源就用不到的祝福不會出現：例如身上沒有毒，就不會問你要不要讓毒更毒 */
const NEEDS = {
  cw_burst: ['cw_atk', 'cw_spc', 'cw_dash', 'cw_cast'], cw_brew: ['cw_atk', 'cw_spc', 'cw_dash', 'cw_cast'], cn_pack: ['cn_atk', 'cn_spc', 'cn_dash', 'cn_cast', 'cn_thorn'], og_share: ['og_atk', 'og_spc', 'og_dash', 'og_cast'], og_weak: ['og_atk', 'og_spc', 'og_dash', 'og_cast'],
  ar_tide: ['ar_atk', 'ar_spc', 'ar_dash', 'ar_cast', 'ar_moon'], nu_ret: ['nu_atk', 'nu_spc', 'nu_dash', 'nu_king'], ao_break: ['ao_atk', 'ao_spc', 'ao_dash', 'ao_cast'], ao_swan: ['ao_atk', 'ao_spc', 'ao_dash', 'ao_cast'],
  ta_chain: ['ta_atk', 'ta_spc', 'ta_dash', 'ta_static', 'du_skyspear'], mo_doom: ['mo_atk', 'mo_spc'], ca_winter: ['ca_atk', 'ca_spc', 'ca_dash', 'ca_cast', 'du_whitewolf'], ca_shatter: ['ca_atk', 'ca_spc', 'ca_dash', 'ca_cast', 'du_whitewolf'], lu_crit: ['lu_atk', 'lu_spc', 'lu_mark'], du_skyspear: ['lu_atk', 'lu_spc', 'lu_mark', 'lu_cast'], du_aegis: ['br_atk', 'br_spc', 'br_dash', 'br_cast'], du_floe: ['ma_atk', 'ma_spc', 'ma_dash', 'ma_cast'], du_ferry: ['mo_atk', 'mo_spc'], du_kiss: ['mo_atk', 'mo_spc'], du_storm: ['ta_atk', 'ta_spc', 'ta_dash', 'ta_static'], du_heartlock: ['ao_spc'], du_hunt: ['cn_atk', 'cn_spc', 'cn_dash', 'cn_cast', 'cn_thorn'], du_whitewolf: ['cn_atk', 'cn_spc', 'cn_dash', 'cn_cast', 'cn_thorn'], ma_slam: ['ma_atk', 'ma_spc', 'ma_dash', 'ma_cast', 'cn_spc']
};
const boonFits = b => !NEEDS[b.id] || NEEDS[b.id].some(k => G.P.boons[k]);
for (const d of DUOS) Object.assign(d, { slot: 'passive', duo: true, fixed: true, base: 1 });
BOONS.push(...NEW_BOONS, ...DUOS); for (const b of NEW_BOONS.concat(DUOS)) BOON_BY_ID[b.id] = b;

/* 符石：再往後的六個符號——兩個盎格魯．撒克遜符文、一個古英語的「神」，三個中世紀曆法用的金數符文 */
Object.assign(RUNES, {
  cweorth: { name: '奎爾斯', mean: '釜底的火', g: [[[0, 9], [0, -9]], [[0, -9], [-5, -4]], [[0, -9], [5, -4]], [[0, 0], [-5, 5]], [[0, 0], [5, 5]]] },
  stan: { name: '斯坦', mean: '石與獸骨', g: [[[-4, 9], [-4, -9]], [[4, 9], [4, -9]], [[-4, -9], [0, -4], [4, -9]], [[-4, 9], [0, 4], [4, 9]]] },
  os: { name: '歐斯', mean: '嘴與話語', g: [[[-3, -9], [-3, 9]], [[-3, -9], [1, -6], [4, -9]], [[-3, -3], [1, 0], [4, -3]]] },
  belgthor: { name: '貝爾格索爾', mean: '第十九個月', g: [[[0, -9], [0, 9]], [[0, -5], [4, -2], [4, 2], [0, 5], [-4, 2], [-4, -2], [0, -5]]] },
  tvimadr: { name: '特維馬德', mean: '兩個人並肩', g: [[[0, -9], [0, 9]], [[-5, -9], [0, -3], [5, -9]], [[-5, 9], [0, 3], [5, 9]]] },
  arlaug: { name: '阿爾勞格', mean: '年年的運氣', g: [[[-3, -9], [-3, 9]], [[-3, -8], [4, -3], [-3, 1]], [[4, -3], [4, 6]]] }
});
const godKs = (who, name, line) => ({ who, g: 'god', name, v: [10, 20, 30], desc: v => `本輪第一個祝福必定來自${GODS[who].name}；${['nuada', 'cernunnos', 'ogma', 'aengus'].includes(who) ? '他' : '她'}的祝福稀有以上機率 +${v}%${v >= 30 ? '，第一個至少是稀有' : ''}`, line });
const NEW_KS = [
  godKs('cerridwen', '沾過釜的拇指套', ['哦？你送我石頭。上一個送我東西的孩子，後來被我吃掉了。……開玩笑的，一半。', '這個拇指套沾過三滴。別舔，會想起別人的事。', '我煮了一年又一天，就為了讓一個醜孩子變聰明。你不用煮，你自己會變。']),
  godKs('cernunnos', '掉落的鹿角尖', ['（他把石頭放在掌心聞了很久，然後從自己頭上折下一小段角。）', '鹿每年都掉角。掉了才會再長。你也是。', '狼不吃你了。牠們說你聞起來像回家的路。']),
  godKs('ogma', '一截金鍊', ['好石頭。刻得比說得好的人不多，你算一個。這截鍊子借你，它聽得懂道理。', '我發明字的那天，沒有人知道該說什麼。只好先刻一個「謝」。', '我有一句話留到最後才說。你值得聽：回去以後，把這些都寫下來。']),
  godKs('arianrhod', '銀輪的碎片', ['你把它丟進火裡的時候，我的塔亮了一下。這片給你，晚上會發光。', '我不給人取名字，也不給人兵器。你是例外，因為你從來沒跟我要。', '月亮每個月都會死一次。沒有人替她哭，因為大家都知道她會回來。']),
  godKs('nuada', '銀臂的鉚釘', ['這是我那條手臂上的第一顆鉚釘。會冷，但很牢。', '缺了手的人不能當王，那是規矩。我等了七年。你等得比我久嗎？', '盾不是用來躲的，是用來讓後面的人站直的。你後面有人，我看得出來。']),
  godKs('aengus', '會跟著人飛的羽毛', ['哇，送我的？我把一個吻變成鳥送你——牠會一直跟著你喔。', '我夢見一個女孩，找了她三年。她在湖上，是一百五十隻天鵝裡的一隻。', '你看著那條回去的路的樣子，跟我看著那片湖的樣子，一模一樣。'])
];
Object.assign(KS_RUNE, { cerridwen: 'cweorth', cernunnos: 'stan', ogma: 'os', arianrhod: 'belgthor', nuada: 'tvimadr', aengus: 'arlaug' });
for (const k of NEW_KS) { k.rune = KS_RUNE[k.who]; KS_BY[k.who] = k; RUNE_OWNER[k.rune] = k.who; KEEPSAKES.splice(KEEPSAKES.findIndex(q => q.who === 'epona') + 1 + NEW_KS.indexOf(k), 0, k); }

/* ---------- 這一輪有哪幾位神 ---------- */
function rollGods(...first) {                               // 先挑兩組能湊雙神祝福的，再補滿六位
  const S = new Set(first.filter(g => MAIN_GODS.includes(g)).slice(0, 5)); for (const d of shuffle(DUOS.filter(d => MAIN_GODS.includes(d.god) && MAIN_GODS.includes(d.god2))).sort((a, b) => (S.has(b.god) || S.has(b.god2)) - (S.has(a.god) || S.has(a.god2))).slice(0, 2)) if (S.size < 5) { S.add(d.god); S.add(d.god2); }
  for (const g of shuffle(MAIN_GODS.slice())) if (S.size < 6) S.add(g); return [...S].slice(0, 6);
}
function runGod(skip) {                                      // 收過祝福的神比較常來
  const run = G.run; if (!run) return pick(MAIN_GODS); if (!run.gods) run.gods = rollGods(...new Set(Object.values(G.P ? G.P.boons : {}).map(b => b.def.god))); const own = {}; for (const b of Object.values(G.P ? G.P.boons : {})) own[b.def.god] = (own[b.def.god] || 0) + 1;
  const L = run.gods.filter(g => g !== skip), w = g => 1 + Math.min(3, own[g] || 0) * 0.55; let r = rand(L.reduce((s, g) => s + w(g), 0)); for (const g of L) { r -= w(g); if (r < 0) return g; } return L[0];
}
function duoFor(god) {                                       // 能出現的雙神祝福：兩位神的都要有，而且還沒拿過
  const P = G.P, has = g => Object.values(P.boons).some(b => b.def.god === g && !b.def.duo) || Object.values(P.boons).some(b => !b.def.duo && b.def.god2 === g); return shuffle(DUOS.filter(d => (d.god === god || d.god2 === god) && !P.boons[d.id] && boonFits(d) && has(d.god) && has(d.god2)))[0] || null;
}
function runWays() { const n = {}; for (const b of Object.values(G.P.boons)) for (const g of b.def.duo ? [b.def.god, b.def.god2] : [b.def.god]) n[g] = (n[g] || 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1]); }
