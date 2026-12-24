'use strict';
/* ===== HADIS 彼世歸途 — 遊戲資料（凱爾特神話） ===== */

const BIOMES = [
  { name: '妖精塚', sub: '螺旋刻石之下，亡者的長廊', music: 'b0',
    pal: { void0: '#04080a', void1: '#0f2a22', floor: '#2a3336', tileA: '#3b474b', tileB: '#333f43', grout: '#161c1f', wall0: '#4b575b', wall1: '#1c2326', trim: '#8fe0a8', glow: '#7df0c0', ember: '#b8ffd8', stone: '#6c7a80', moss: '#4f9a5a' } },
  { name: '俯伏之原', sub: '血偶像與十二立石的焦土', music: 'b1',
    pal: { void0: '#120503', void1: '#4a1808', floor: '#39291f', tileA: '#4b362a', tileB: '#402e24', grout: '#1b100b', wall0: '#5c4032', wall1: '#23130d', trim: '#f2b84a', glow: '#ff7a2a', ember: '#ffb066', stone: '#7a6250', moss: '#a8642a' } },
  { name: '托里島玻璃塔', sub: '邪眼之王俯視的海上孤塔', music: 'b2',
    pal: { void0: '#040a1a', void1: '#12325c', floor: '#2f4668', tileA: '#3f5c86', tileB: '#36527c', grout: '#172842', wall0: '#5b7dac', wall1: '#1d2e54', trim: '#9fe8ff', glow: '#8fd0ff', ember: '#d8f4ff', stone: '#6f8fb8', moss: '#4fb8c8' } },
  { name: '龍眠之淵', sub: '玻璃塔底下，互相撕咬了一千年的古龍', music: 'b3',
    pal: { void0: '#08040c', void1: '#321226', floor: '#3a2e34', tileA: '#554850', tileB: '#4a3e46', grout: '#1c1218', wall0: '#6c5a62', wall1: '#2a1a24', trim: '#ffcf6a', glow: '#ff9a5a', ember: '#ffe0b0', stone: '#8c7c82', moss: '#a84a3a' } }
];
const ROOMS_PER_BIOME = 8, MID_ROOM = 4;                       // 第四章走到第 4 間時，半路上會先遇到一條龍

const GODS = {
  taranis: { name: '塔拉尼斯', title: '雷輪之主', color: '#ffe066', quote: '雷輪滾過之處，萬物都得低頭。' },
  manannan: { name: '馬南南', title: '海之子', color: '#4fc3f7', quote: '霧與浪都聽我的，借你一用。' },
  morrigan: { name: '茉莉甘', title: '戰鴉女王', color: '#ff5a5a', quote: '我已在渡口洗過他們的血衣了。' },
  lugh: { name: '魯格', title: '長臂的光之神', color: '#ffb347', quote: '瞄準，然後別再多想。' },
  brigid: { name: '布麗姬', title: '聖焰女神', color: '#f7e3a6', quote: '火不只會燒，也會守護。' },
  cailleach: { name: '凱莉亞赫', title: '寒冬老嫗', color: '#b8ecff', quote: '我的木杖一敲，大地就結霜。' },
  epona: { name: '艾波娜', title: '馬之女神', color: '#9be86b', quote: '跟上來，別讓我的馬等你。' }
};
const MAIN_GODS = ['taranis', 'manannan', 'morrigan', 'lugh', 'brigid', 'cailleach'];
const SLOT_NAME = { attack: '攻擊', special: '特技', dash: '衝刺', cast: '施法', passive: '被動' };
const RARITY = [
  { name: '普通', mult: 1, cls: 'r0' }, { name: '稀有', mult: 1.35, cls: 'r1' }, { name: '史詩', mult: 1.8, cls: 'r2' }
];

/* base：基礎數值；int：取整數；fixed：不受稀有度／等級影響 */
const BOONS = [
  // 塔拉尼斯（雷）
  { id: 'ta_atk', god: 'taranis', slot: 'attack', name: '雷輪打擊', base: 10, desc: v => `攻擊命中時降下閃電，造成 <b>${v}</b> 傷害。` },
  { id: 'ta_spc', god: 'taranis', slot: 'special', name: '雷鳴重擊', base: 24, desc: v => `特技命中時降下閃電，造成 <b>${v}</b> 傷害。` },
  { id: 'ta_dash', god: 'taranis', slot: 'dash', name: '迅雷衝刺', base: 14, desc: v => `衝刺時電擊周圍敵人，造成 <b>${v}</b> 傷害。` },
  { id: 'ta_cast', god: 'taranis', slot: 'cast', name: '天雷術', base: 60, desc: v => `施法改為召喚落雷，對範圍內敵人造成 <b>${v}</b> 傷害。` },
  { id: 'ta_chain', god: 'taranis', slot: 'passive', name: '滾雷', base: 2, int: true, desc: v => `你的閃電會額外彈跳 <b>${v}</b> 次。` },
  { id: 'ta_static', god: 'taranis', slot: 'passive', name: '靜電反擊', base: 30, desc: v => `受傷時電擊附近敵人，造成 <b>${v}</b> 傷害。` },
  // 馬南南（海）
  { id: 'ma_atk', god: 'manannan', slot: 'attack', name: '怒濤打擊', base: 30, desc: v => `攻擊傷害 <b>+${v}%</b>，並擊退敵人。` },
  { id: 'ma_spc', god: 'manannan', slot: 'special', name: '怒濤重擊', base: 50, desc: v => `特技傷害 <b>+${v}%</b>，並擊退敵人。` },
  { id: 'ma_dash', god: 'manannan', slot: 'dash', name: '浪湧衝刺', base: 25, desc: v => `衝刺撞上敵人時造成 <b>${v}</b> 傷害並擊退。` },
  { id: 'ma_cast', god: 'manannan', slot: 'cast', name: '洪流術', base: 55, desc: v => `施法改為身邊爆發水浪，造成 <b>${v}</b> 傷害並強力擊退。` },
  { id: 'ma_slam', god: 'manannan', slot: 'passive', name: '碎礁', base: 25, desc: v => `被擊退的敵人撞牆時額外受到 <b>${v}</b> 傷害。` },
  { id: 'ma_wealth', god: 'manannan', slot: 'passive', name: '鶴皮囊', base: 30, desc: v => `環幣與歐甘石的獲取量 <b>+${v}%</b>。` },
  // 茉莉甘（厄兆）
  { id: 'mo_atk', god: 'morrigan', slot: 'attack', name: '厄兆打擊', base: 22, desc: v => `攻擊施加厄兆，1 秒後爆發 <b>${v}</b> 傷害。` },
  { id: 'mo_spc', god: 'morrigan', slot: 'special', name: '厄兆重擊', base: 45, desc: v => `特技施加厄兆，1 秒後爆發 <b>${v}</b> 傷害。` },
  { id: 'mo_dash', god: 'morrigan', slot: 'dash', name: '鴉羽衝刺', base: 8, desc: v => `衝刺起點留下鴉羽旋刃，持續切割敵人，每次 <b>${v}</b> 傷害。` },
  { id: 'mo_cast', god: 'morrigan', slot: 'cast', name: '鴉群術', base: 14, desc: v => `施法改為緩慢前進的鴉群，持續造成每次 <b>${v}</b> 傷害。` },
  { id: 'mo_blood', god: 'morrigan', slot: 'passive', name: '戰狂', base: 2, desc: v => `每擊殺一名敵人，本房間傷害 <b>+${v}%</b>（最多 10 層）。` },
  { id: 'mo_doom', god: 'morrigan', slot: 'passive', name: '渡口浣衣', base: 40, desc: v => `厄兆傷害 <b>+${v}%</b>。` },
  // 魯格（必中）
  { id: 'lu_atk', god: 'lugh', slot: 'attack', name: '必中打擊', base: 18, desc: v => `攻擊有 <b>${v}%</b> 機率暴擊（2.5 倍傷害）。` },
  { id: 'lu_spc', god: 'lugh', slot: 'special', name: '必中重擊', base: 22, desc: v => `特技傷害 +20%，並有 <b>${v}%</b> 機率暴擊。` },
  { id: 'lu_dash', god: 'lugh', slot: 'dash', name: '長臂衝刺', base: 80, desc: v => `衝刺後 1.5 秒內，下一次攻擊傷害 <b>+${v}%</b>。` },
  { id: 'lu_cast', god: 'lugh', slot: 'cast', name: '光之槍', base: 65, desc: v => `施法改為自動追蹤的光槍，造成 <b>${v}</b> 傷害。` },
  { id: 'lu_crit', god: 'lugh', slot: 'passive', name: '百藝精通', base: 50, desc: v => `暴擊傷害倍率 <b>+${v}%</b>。` },
  { id: 'lu_mark', god: 'lugh', slot: 'passive', name: '光之眼', base: 5, desc: v => `所有傷害的暴擊率 <b>+${v}%</b>。` },
  // 布麗姬（聖焰）
  { id: 'br_atk', god: 'brigid', slot: 'attack', name: '聖焰打擊', base: 25, desc: v => `攻擊傷害 <b>+${v}%</b>，並能反彈敵方彈幕。` },
  { id: 'br_spc', god: 'brigid', slot: 'special', name: '聖焰重擊', base: 40, desc: v => `特技傷害 <b>+${v}%</b>，並能反彈敵方彈幕。` },
  { id: 'br_dash', god: 'brigid', slot: 'dash', name: '聖焰衝刺', base: 12, desc: v => `衝刺能反彈彈幕，並對路徑上敵人造成 <b>${v}</b> 傷害。` },
  { id: 'br_cast', god: 'brigid', slot: 'cast', name: '聖焰矛', base: 60, desc: v => `施法改為貫穿火矛，造成 <b>${v}</b> 傷害並反彈彈幕。` },
  { id: 'br_guard', god: 'brigid', slot: 'passive', name: '布麗姬的披風', base: 10, desc: v => `受到的傷害 <b>-${v}%</b>。` },
  { id: 'br_defy', god: 'brigid', slot: 'passive', name: '永恆之火', base: 1, fixed: true, desc: () => `立即獲得 <b>1</b> 次大釜重生。` },
  // 凱莉亞赫（寒冬）
  { id: 'ca_atk', god: 'cailleach', slot: 'attack', name: '霜寒打擊', base: 6, desc: v => `攻擊傷害 <b>+${v}</b>，並施加寒氣（每層緩速 5%）。` },
  { id: 'ca_spc', god: 'cailleach', slot: 'special', name: '霜寒重擊', base: 18, desc: v => `特技傷害 <b>+${v}</b>，並施加 2 層寒氣。` },
  { id: 'ca_dash', god: 'cailleach', slot: 'dash', name: '霜凍衝刺', base: 15, desc: v => `衝刺終點爆發冰霜，造成 <b>${v}</b> 傷害與 3 層寒氣。` },
  { id: 'ca_cast', god: 'cailleach', slot: 'cast', name: '冰晶術', base: 50, desc: v => `施法改為冰晶，炸裂造成 <b>${v}</b> 範圍傷害與 5 層寒氣。` },
  { id: 'ca_winter', god: 'cailleach', slot: 'passive', name: '凜冬', base: 15, desc: v => `帶有寒氣的敵人受到的傷害 <b>+${v}%</b>。` },
  { id: 'ca_shatter', god: 'cailleach', slot: 'passive', name: '霜爆', base: 60, desc: v => `寒氣疊滿 10 層時凍結並碎裂，造成 <b>${v}</b> 範圍傷害。` },
  // 艾波娜（疾行）
  { id: 'ep_speed', god: 'epona', slot: 'passive', name: '馳騁', base: 15, desc: v => `移動速度 <b>+${v}%</b>。` },
  { id: 'ep_haste', god: 'epona', slot: 'passive', name: '迅捷之擊', base: 12, desc: v => `攻擊速度 <b>+${v}%</b>。` },
  { id: 'ep_dash', god: 'epona', slot: 'passive', name: '額外衝刺', base: 1, fixed: true, desc: () => `衝刺次數 <b>+1</b>。` },
  { id: 'ep_dodge', god: 'epona', slot: 'passive', name: '幻影', base: 10, desc: v => `有 <b>${v}%</b> 機率閃避任何傷害。` },
  { id: 'ep_cast', god: 'epona', slot: 'passive', name: '快速填裝', base: 40, desc: v => `施法充能速度 <b>+${v}%</b>。` },
  { id: 'ep_gold', god: 'epona', slot: 'passive', name: '豐饒之角', base: 8, desc: v => `每清空一個房間獲得 <b>${v}</b> 環幣。` }
];
const BOON_BY_ID = {}; BOONS.forEach(b => BOON_BY_ID[b.id] = b);

/* ===== 武器（取材自達努神族的寶物與英雄武具） ===== */
const WEAPONS = {
  sword: { name: '光之劍', tag: '努阿達的寶劍．均衡的三連斬', cost: 0, color: '#ffe9a8', icon: 'attack',
    info: '攻擊：三連斬，終結技擊退敵人。特技：環形新星斬。蓄力：日輪斬，一道光往前掃出去。',
    combo: [{ mv: 'diag', dmg: 20, arc: 2.0, range: 108, cd: 0.30, lunge: 150 }, { mv: 'back', dmg: 21, arc: 2.3, range: 112, cd: 0.30, lunge: 130 }, { mv: 'smash', dmg: 36, arc: 2.6, range: 124, cd: 0.52, lunge: 270, kb: 320, final: true }],   // 斜斬 → 反手橫掃 → 躍起下劈
    special: { dmg: 46, radius: 165, cd: 1.1 } },
  bow: { name: '塔斯蘭投石索', tag: '擊穿邪眼的投石．遠距連射', cost: 1, color: '#9be86b', icon: 'sling',
    info: '攻擊：甩出高速飛石。特技：扇形齊射七石。蓄力：碎眼巨石，打中會炸開。',
    combo: [{ dmg: 19, cd: 0.38, speed: 1000 }],
    special: { dmg: 10, count: 7, spread: 0.9, cd: 1.2 } },
  spear: { name: '蓋伯格', tag: '庫胡林的倒鉤魔槍．長距突刺', cost: 3, color: '#9fd8ff', icon: 'lugh',
    info: '攻擊：直線長突刺，終結技大範圍橫掃。特技：投出貫穿敵人的魔槍。蓄力：倒鉤綻放，刺中之後倒鉤在體內張開。',
    combo: [{ mv: 'jab', dmg: 24, line: true, range: 185, width: 52, cd: 0.36, lunge: 120 }, { mv: 'twin', dmg: 14, line: true, range: 190, width: 48, cd: 0.40, lunge: 90 }, { mv: 'sweep', dmg: 36, arc: 2.6, range: 150, cd: 0.52, lunge: 160, kb: 260, final: true }],   // 直刺 → 二連刺（兩段各 14）→ 掄槍橫掃
    special: { dmg: 38, cd: 1.4, speed: 880 } },
  fists: { name: '銀臂', tag: '努阿達的白銀義手．極速連打', cost: 5, color: '#dfe8f5', icon: 'fist',
    info: '攻擊：五連速拳。特技：向前突進的升拳。蓄力：銀臂貫星，衝穿敵人再炸一拳。',
    combo: [{ mv: 'jabL', dmg: 11, arc: 1.5, range: 84, cd: 0.15, lunge: 110 }, { mv: 'jabR', dmg: 11, arc: 1.5, range: 84, cd: 0.15, lunge: 110 }, { mv: 'hook', dmg: 12, arc: 2.1, range: 80, cd: 0.16, lunge: 90 }, { mv: 'upper', dmg: 13, arc: 1.6, range: 82, cd: 0.18, lunge: 100, kb: 60 }, { mv: 'palm', dmg: 24, arc: 2.0, range: 96, cd: 0.34, lunge: 200, kb: 260, final: true }],   // 左直拳 → 右直拳 → 勾拳 → 上勾拳 → 雙掌重擊
    special: { dmg: 44, arc: 2.4, range: 108, cd: 1.0, lunge: 560 } },
  shield: { name: '歐恆', tag: '康納爾王的盾．有難時會尖叫', cost: 4, color: '#ffcf6a', icon: 'shield',
    info: '攻擊：盾擊、短劍反斬、盾緣重砸。特技：點一下擲盾，盾會自己彈回來。按住：舉盾格檔正面攻擊，剛舉起那一瞬間擋到會把攻擊彈開；放開時把擋下的力道喊出去。',
    combo: [{ mv: 'bash', dmg: 19, arc: 1.7, range: 96, cd: 0.30, lunge: 210, kb: 200 }, { mv: 'back', dmg: 20, arc: 2.2, range: 104, cd: 0.28, lunge: 120 }, { mv: 'edge', dmg: 37, arc: 2.4, range: 118, cd: 0.52, lunge: 250, kb: 330, final: true }],   // 盾面直擊 → 短劍反斬 → 盾緣重砸
    special: { dmg: 27, cd: 1.3, bounce: 3 } }
};
/* 衝刺途中或剛衝完時出手：每把武器一招突進攻擊（shots＝投石索一次甩出的石頭數） */
const DASH_ATK = {
  sword: { mv: 'rush', dmg: 25, line: true, range: 168, width: 74, cd: 0.34, lunge: 430, kb: 220 }, bow: { mv: 'slide', dmg: 14, cd: 0.36, speed: 1080, shots: 2 },
  spear: { mv: 'rush', dmg: 29, line: true, range: 214, width: 58, cd: 0.38, lunge: 330, kb: 200 }, fists: { mv: 'knee', dmg: 21, arc: 1.7, range: 96, cd: 0.24, lunge: 470, kb: 260 },
  shield: { mv: 'ram', dmg: 25, line: true, range: 138, width: 92, cd: 0.34, lunge: 480, kb: 340 }
};
const WEAPON_ORDER = ['sword', 'bow', 'spear', 'fists', 'shield'];

const HAMMERS = {
  sword: [
    { id: 'wide', name: '巨弧光刃', desc: '攻擊範圍與角度 +30%，傷害 +15%。' },
    { id: 'swift', name: '疾風連斬', desc: '攻擊速度 +30%。' },
    { id: 'leech', name: '噬魂之刃', desc: '連段終結技命中時回復 2 點生命。' },
    { id: 'big', name: '崩星', desc: '特技範圍 +40%，傷害 +60%。' }],
  bow: [
    { id: 'triple', name: '三連石', desc: '攻擊同時甩出 3 顆飛石（每顆 60% 傷害）。' },
    { id: 'pierce', name: '貫顱石', desc: '飛石穿透敵人，傷害 +20%。' },
    { id: 'swift', name: '速投', desc: '攻擊速度 +35%。' },
    { id: 'big', name: '石雨', desc: '特技飛石數量 +4，傷害 +50%。' }],
  spear: [
    { id: 'wide', name: '長柄', desc: '攻擊範圍 +30%，傷害 +15%。' },
    { id: 'swift', name: '疾刺', desc: '攻擊速度 +30%。' },
    { id: 'big', name: '三十倒鉤', desc: '特技投槍傷害 +80%，體積加倍。' },
    { id: 'leech', name: '汲魂', desc: '連段終結技命中時回復 2 點生命。' }],
  fists: [
    { id: 'heavy', name: '重拳', desc: '攻擊傷害 +35%。' },
    { id: 'swift', name: '殘影連打', desc: '攻擊速度 +25%。' },
    { id: 'big', name: '震地', desc: '特技範圍 +50%，傷害 +50%。' },
    { id: 'leech', name: '吸魂拳', desc: '連段終結技命中時回復 2 點生命。' }],
  shield: [
    { id: 'wide', name: '四道金邊', desc: '攻擊範圍 +30%，傷害 +15%，舉盾時擋得到的角度也變大。' },
    { id: 'swift', name: '輕盾', desc: '攻擊速度 +25%，舉盾時走得更快。' },
    { id: 'big', name: '三浪齊應', desc: '盾吼連響三圈，範圍 +40%；擲盾多彈兩次，傷害 +60%。' },
    { id: 'leech', name: '飲血盾緣', desc: '連段終結技命中時回復 2 點生命。' }]
};

/* ===== 敵人 ===== */
const ENEMIES = {
  sluagh: { name: '斯魯亞亡魂', ai: 'melee', hp: 62, speed: 150, r: 19, dmg: 7, range: 78, windup: 0.5, recover: 0.7, cost: 1, gold: 3 },
  hound: { name: '安溫獵犬', ai: 'swarm', hp: 30, speed: 200, r: 15, dmg: 5, recover: 0.9, cost: 0.6, gold: 2 },
  hunter: { name: '鹿角獵手', ai: 'ranged', hp: 50, speed: 120, r: 17, dmg: 6, keep: 380, windup: 0.6, projSpeed: 440, cd: [1.2, 2.2], cost: 1.5, gold: 4 },
  bogman: { name: '沼屍', ai: 'lobber', hp: 70, speed: 105, r: 21, dmg: 10, keep: 330, blast: 92, cd: [1.6, 2.6], cost: 1.5, gold: 4 },
  fomor: { name: '佛摩爾巨漢', ai: 'charger', hp: 170, speed: 95, r: 27, dmg: 12, windup: 0.75, recover: 1.0, chargeLen: 480, chargeSpeed: 760, cost: 2.5, gold: 7, heavy: true },
  banshee: { name: '報喪女妖', ai: 'caster', hp: 85, speed: 110, r: 18, dmg: 6, keep: 400, windup: 0.7, cd: [1.6, 2.6], cost: 2.5, gold: 6, fly: true },
  darkman: { name: '暗人', ai: 'blink', hp: 80, speed: 170, r: 17, dmg: 11, keep: 300, recover: 0.8, cd: [1.4, 2.4], cost: 2.5, gold: 6 },
  stag: { name: '彼世白鹿', ai: 'charger', hp: 90, speed: 180, r: 20, dmg: 9, windup: 0.5, recover: 0.7, chargeLen: 330, chargeSpeed: 900, cost: 2, gold: 5 },
  elf: { name: '仙丘弓手', ai: 'ranged', hp: 58, speed: 150, r: 16, dmg: 6, keep: 420, windup: 0.55, projSpeed: 500, cd: [1.5, 2.4], cost: 2, gold: 5, volley: 3 },
  lepre: { name: '拉布列康', ai: 'flee', hp: 55, speed: 235, r: 14, dmg: 0, cost: 1, gold: 45 },
  raider: { name: '佛摩爾掠襲者', ai: 'melee', hp: 115, speed: 135, r: 21, dmg: 10, range: 86, windup: 0.55, recover: 0.8, cost: 2.5, gold: 6, guard: 0.6 },
  bull: { name: '庫利褐牛', ai: 'charger', hp: 250, speed: 90, r: 30, dmg: 15, windup: 0.9, recover: 1.2, chargeLen: 620, chargeSpeed: 820, cost: 3.5, gold: 10, heavy: true },
  druid: { name: '墮落德魯伊', ai: 'summoner', hp: 105, speed: 100, r: 18, dmg: 7, keep: 430, windup: 0.9, cd: [2.6, 3.8], cost: 3, gold: 8 },
  ogham: { name: '歐甘咒石', ai: 'beam', hp: 95, speed: 0, r: 20, dmg: 12, windup: 1.1, cd: [1.4, 2.4], cost: 2, gold: 6, heavy: true, fly: true },
  redcap: { name: '紅帽妖', ai: 'melee', hp: 46, speed: 215, r: 15, dmg: 8, range: 66, windup: 0.34, recover: 0.55, cost: 1.2, gold: 3 },                       // 又小又快，出手幾乎不給反應時間
  wisp: { name: '鬼火', ai: 'wisp', hp: 24, speed: 170, r: 13, dmg: 11, blast: 105, cost: 0.8, gold: 2, fly: true },                                      // 飄過來自爆；在它膨脹時打掉就不會炸
  catsith: { name: '貓妖', ai: 'pounce', hp: 52, speed: 215, r: 15, dmg: 9, keep: 250, recover: 0.7, cd: [1.1, 2.0], cost: 1.6, gold: 4 },                // 繞著人打轉，看準了就撲
  kelpie: { name: '凱爾派水馬', ai: 'charger', hp: 140, speed: 150, r: 24, dmg: 12, windup: 0.6, recover: 0.8, chargeLen: 560, chargeSpeed: 980, cost: 3, gold: 8 },
  ember: { name: '餘燼屍', ai: 'melee', hp: 125, speed: 96, r: 21, dmg: 11, range: 82, windup: 0.6, recover: 0.9, cost: 2, gold: 5, deathLava: 66 },      // 倒下的地方會留下一灘熔岩
  selkie: { name: '海豹女', ai: 'lobber', hp: 80, speed: 140, r: 17, dmg: 10, keep: 360, blast: 84, cd: [1.3, 2.1], cost: 2.2, gold: 6 },
  wyrm: { name: '幼龍', ai: 'melee', form: 'wyrm', color: '#ff8a3a', hp: 58, speed: 175, r: 15, dmg: 8, cost: 1.4, gold: 4 },                                       // 剛破殼，火還噴不遠
  gwiber: { name: '維伯飛蛇', ai: 'melee', form: 'gwiber', color: '#ff9ab0', hp: 72, speed: 165, r: 16, dmg: 9, keep: 300, cost: 2, gold: 5, fly: true },            // 威爾斯的飛蛇：俯衝掠過，再吐毒
  egg: { name: '龍蛋', ai: 'egg', form: 'egg', color: '#ffb03a', hp: 60, speed: 0, r: 17, dmg: 0, cost: 1.2, gold: 6, heavy: true },                                 // 放著不管就會孵出幼龍
  slayer: { name: '石化屠龍者', ai: 'melee', form: 'slayer', color: '#e8d8a0', hp: 150, speed: 112, r: 21, dmg: 12, cost: 3, gold: 8, heavy: true, guard: 0.35 },    // 沒打贏龍、站著變成石頭的人
  heartsnake: { name: '掙脫的蛇', ai: 'heart', form: 'heart00', color: '#ff4a6a', hp: 120, speed: 150, r: 15, dmg: 8, cost: 9, gold: 6 },                            // 梅赫的心碎掉時跑出來的，越放越大
  shaman: { name: '佛摩爾薩滿', ai: 'warder', hp: 95, speed: 110, r: 18, dmg: 7, keep: 430, windup: 0.8, cd: [3.0, 4.4], cost: 3, gold: 8 }               // 替同伴罩上護甲，要優先處理
};
/* 各區的場景：同一區的房間在這幾種之間變化——色調、地表、擺設、柱子的樣子與排法、熔岩多寡都不同 */
const SCENES = [
  [{ name: '巨石長廊', hz: { a: 'spike', o: 'bar', col: '#7df0c0' } },
    { name: '荊棘迷徑', hz: { a: 'bramble', o: 'geyser', col: '#a8e86a' }, tint: 'rgba(60,120,50,0.3)', acc: '#7ac85a', deco: ['grass', 'grass', 'thorn', 'reed'], prop: 'thorn', wall: 'vines', pal: { trim: '#b8e86a', glow: '#a8e86a', ember: '#d8ffa8', moss: '#4a8a2a', void1: '#142a0c', tileA: '#3a4636', tileB: '#323e2e', floor: '#283224' } },
    { name: '沉睡王墓', hz: { a: 'spike', o: 'bar', col: '#ffd76a' }, tint: 'rgba(120,100,50,0.26)', acc: '#c8a84a', plain: 0.78, deco: ['coin', 'bone', 'skull', 'coin'], prop: 'coffin', wall: 'roots', pal: { trim: '#f2c14a', glow: '#ffd76a', ember: '#ffe9a8', moss: '#8a7a3a', void1: '#2a2208', tileA: '#4a4636', tileB: '#403c2e', floor: '#322e22' } },
    { name: '蘑菇圈', hz: { a: 'bramble', o: 'geyser', col: '#c9a8ff' }, tint: 'rgba(110,90,190,0.26)', acc: '#c9a8ff', deco: ['shroom', 'shroom', 'grass'], ring: true, prop: 'shroom', wall: 'vines', lay: ['ring', 'ring', 'none', 'two'], pal: { trim: '#c9a8ff', glow: '#d0a8ff', ember: '#e0c8ff', moss: '#7a6ad0', void1: '#1c1640', tileA: '#3f3f58', tileB: '#36364c', floor: '#2c2c40' } },
    { name: '地下湖畔', hz: { a: 'water', o: 'geyser', col: '#7fd8e8' }, tint: 'rgba(50,130,160,0.3)', acc: '#7fd8e8', deco: ['puddle', 'puddle', 'reed', 'bone'], prop: 'tree', wall: 'roots', lay: ['two', 'diag', 'none', 'four'], pal: { trim: '#8fe0e8', glow: '#7fd8e8', ember: '#bff7ff', moss: '#3f8a9a', void1: '#0c2a36', tileA: '#34494f', tileB: '#2c4046', floor: '#24363c' } }],
  [{ name: '獻祭熔爐', hz: { a: 'spike', o: 'bar', col: '#ff8a3a' }, tint: 'rgba(190,60,20,0.3)', acc: '#ff6a2a', plain: 0.75, deco: ['ash', 'crack', 'skull', 'ash'], prop: 'brazier', wall: 'cracks', lava: [0, 2], pal: { trim: '#ff9a4a', glow: '#ff7a2a', ember: '#ffc08a', void1: '#4a0e04', tileA: '#46302a', tileB: '#3a2822', floor: '#2e1e1a' } },
    { name: '焦村廢墟', hz: { a: 'spike', o: 'geyser', col: '#ff9a4a' }, tint: 'rgba(120,80,60,0.3)', acc: '#8a6a5a', deco: ['ash', 'plank', 'bone', 'ash'], prop: 'ruin', wall: 'roots', lava: [0, 2], pal: { trim: '#e8b07a', glow: '#ff9a4a', ember: '#ffd0a0', moss: '#5a4a3a', void1: '#2a1810', tileA: '#4a4038', tileB: '#3e362e', floor: '#302822' } },
    { name: '焦土立石', hz: { a: 'spike', o: 'geyser', col: '#ff8a3a' }, lava: [2, 4] },
    { name: '泥炭沼地', hz: { a: 'water', o: 'geyser', col: '#c8d84a' }, tint: 'rgba(120,130,40,0.28)', acc: '#9aa83a', deco: ['puddle', 'reed', 'reed', 'bone', 'skull'], prop: 'tree', wall: 'roots', lava: [0, 1], lay: ['diag', 'two', 'four', 'none'], pal: { trim: '#c8d84a', glow: '#c8d84a', ember: '#e0ec8a', moss: '#7a8a2a', void1: '#2a3008', stone: '#5a5a40', tileA: '#44422a', tileB: '#3a3824', floor: '#32301e' } },
    { name: '龍窟', hz: { o: 'geyser', col: '#ffb03a' }, tint: 'rgba(170,40,20,0.34)', acc: '#ffb03a', plain: 0.7, deco: ['crack', 'crack', 'bone', 'skull', 'coin'], prop: 'stalag', wall: 'cracks', lava: [3, 5], lay: ['ring', 'four', 'diag'], pal: { glow: '#ffb03a', trim: '#ffb03a', void1: '#5a1204', stone: '#5a3a30', tileA: '#4a2a22', tileB: '#3e221c', floor: '#341c16' } }],
  [{ name: '玻璃長廊', hz: { a: 'spike', o: 'bar', col: '#8fd0ff' } },
    { name: '沉船墓場', hz: { a: 'water', o: 'geyser', col: '#8fd8e8' }, tint: 'rgba(40,90,110,0.34)', acc: '#5a9aa8', deco: ['plank', 'shell', 'plank', 'puddle', 'coin'], prop: 'mast', wall: 'roots', pal: { trim: '#a8d8e0', glow: '#8fd8e8', ember: '#d0f4ff', moss: '#3a6a70', void1: '#0a2030', tileA: '#38505a', tileB: '#30464e', floor: '#263840' } },
    { name: '冰封鏡廊', hz: { a: 'ice', o: 'bar', col: '#a8d8ff' }, tint: 'rgba(150,200,255,0.28)', acc: '#eaf6ff', deco: ['frost', 'frost', 'stars'], prop: 'crystal', wall: 'icicles', pal: { trim: '#d8f0ff', glow: '#a8d8ff', ember: '#ffffff', moss: '#a8d0e8', void1: '#1a3a64', tileA: '#4a6a90', tileB: '#406086', floor: '#345070' } },
    { name: '礁岸', hz: { a: 'water', o: 'geyser', col: '#7fe0c8' }, tint: 'rgba(40,150,140,0.32)', acc: '#7fe0c8', deco: ['puddle', 'shell', 'shell', 'star', 'reed'], prop: 'coral', wall: 'vines', lay: ['diag', 'ring', 'two', 'none'], pal: { trim: '#8fe6d6', glow: '#7fe0c8', ember: '#bff7ec', moss: '#2f8a80', void1: '#0a2e30', tileA: '#2f4f52', tileB: '#284548', floor: '#203a3c' } },
    { name: '觀星頂', hz: { a: 'ice', o: 'bar', col: '#c9a8ff' }, tint: 'rgba(110,80,220,0.3)', acc: '#c9a8ff', deco: ['stars', 'stars', 'rune'], prop: 'crystal', wall: 'icicles', lay: ['none', 'two', 'ring', 'four'], pal: { trim: '#d8c0ff', glow: '#c9a8ff', ember: '#e8dcff', void1: '#241a4a', tileA: '#3a3660', tileB: '#322e54', floor: '#2a2648' } }],
  [{ name: '雙龍池', hz: { a: 'water', o: 'geyser', col: '#ffb08a' }, tint: 'rgba(180,70,70,0.22)', acc: '#e8a090', deco: ['puddle', 'puddle', 'bone', 'coin', 'reed'], prop: 'fang', wall: 'roots', lay: ['two', 'diag', 'four', 'none'], pal: { trim: '#ffb08a', glow: '#ff9a7a', ember: '#ffe0d8', moss: '#a84a44', void1: '#34121c', tileA: '#584a50', tileB: '#4c4046', floor: '#3a3036' } },
    { name: '黃金龍巢', hz: { a: 'spike', o: 'bar', col: '#ffd76a' }, tint: 'rgba(190,140,40,0.24)', acc: '#ffcf4a', plain: 0.72, deco: ['coin', 'coin', 'coin', 'skull', 'bone'], prop: 'hoard', wall: 'cracks', lava: [0, 1], pal: { trim: '#ffd76a', glow: '#ffc84a', ember: '#fff0b0', moss: '#a87a2a', void1: '#3a2408', tileA: '#5a4c36', tileB: '#4e4230', floor: '#3e3424' } },
    { name: '雷鳴隘谷', hz: { a: 'spike', o: 'bar', col: '#ffe27a' }, tint: 'rgba(70,90,160,0.3)', acc: '#ffe27a', deco: ['reed', 'grass', 'puddle', 'bone'], prop: 'stormrod', wall: 'roots', lay: ['two', 'ring', 'diag', 'none'], pal: { trim: '#ffe27a', glow: '#a8c0ff', ember: '#e8f0ff', moss: '#4a6a7a', void1: '#101a3a', tileA: '#434c62', tileB: '#3a4256', floor: '#2e3546', stone: '#6a7894' } },
    { name: '紅湖之濱', hz: { a: 'water', o: 'geyser', col: '#ff6a6a' }, tint: 'rgba(170,20,40,0.3)', acc: '#e0485a', deco: ['skull', 'bone', 'puddle', 'bone'], prop: 'redspire', wall: 'cracks', pal: { trim: '#ff8a7a', glow: '#ff5a5a', ember: '#ffc0b0', moss: '#8a2a34', void1: '#3e0814', tileA: '#4e3438', tileB: '#422a2e', floor: '#341f24', stone: '#7a3a40' } },
    { name: '香農故道', hz: { a: 'water', o: 'geyser', col: '#7fd8c8' }, tint: 'rgba(50,120,100,0.3)', acc: '#7fd8b0', deco: ['reed', 'puddle', 'plank', 'shell', 'reed'], prop: 'tree', wall: 'vines', lay: ['diag', 'two', 'none', 'ring'], pal: { trim: '#a8e8b8', glow: '#7fd8c8', ember: '#d8fff0', moss: '#4a8a5a', void1: '#0c2c2a', tileA: '#4a4e40', tileB: '#404438', floor: '#33372c' } },
    { name: '巴羅灰岸', hz: { a: 'spike', o: 'geyser', col: '#e0a8c0' }, tint: 'rgba(150,130,150,0.26)', acc: '#c8a8b8', deco: ['ash', 'ash', 'bone', 'ash'], prop: 'cairn', wall: 'roots', lay: ['ring', 'four', 'none', 'two'], pal: { trim: '#e8b8c8', glow: '#ff7a9a', ember: '#ffd8e4', moss: '#7a5a6a', void1: '#24141f', tileA: '#565058', tileB: '#4a454c', floor: '#3a353c', stone: '#8a828a' } },
    { name: '銀釜聖所', hz: { a: 'bramble', o: 'bar', col: '#e6ecf4' }, tint: 'rgba(90,130,90,0.24)', acc: '#e6c468', deco: ['grass', 'coin', 'grass', 'thorn'], prop: 'silverpost', wall: 'vines', lay: ['ring', 'ring', 'two', 'four'], pal: { trim: '#e6c468', glow: '#c8f0a8', ember: '#ffffff', moss: '#5a8a4a', void1: '#142414', tileA: '#4c545a', tileB: '#42494e', floor: '#343a3e', stone: '#a8b4c0' } },
    { name: '龍骨深溝', pit: 1, hz: { a: 'spike', o: 'geyser', col: '#ffcf8a' }, tint: 'rgba(170,140,110,0.24)', acc: '#e8d8b0', deco: ['bone', 'bone', 'skull', 'coin'], prop: 'dragonskull', wall: 'cracks', pitGlow: '#ff8a4a', pal: { trim: '#f0e0b8', glow: '#ffb06a', ember: '#fff0d8', moss: '#a88a5a', void1: '#3a1c0c', tileA: '#5a5048', tileB: '#4e453e', floor: '#3e3630', stone: '#d8ccb0' } }]
];
/* 菁英房的小首領：每層四名，同一輪不重複。各有專屬造型（pxboss.js）、專屬招式與半血後的二階段（minis.js 的 MINI_SET）。
   kind＝3D 畫風與舊版備援沿用哪種怪物的模型；hp＝血量倍數；dmg＝每招基礎傷害；say＝登場／二階段／倒下的台詞 */
const MINIS = [
  [{ id: 'fachan', kind: 'fomor', name: '法漢', title: '一眼、一臂、一腿的山中巨人', color: '#7fb8ff', hp: 1.05, dmg: 10, speed: 150, r: 23,
      say: ['（獨腳一蹬，整座山谷都在晃。）', '（牠的獨眼燒得發白。）', '（巨人單膝……單腿跪了下去。）'] },
    { id: 'feargortach', kind: 'fomor', name: '費爾戈塔', title: '長在荒年墳上的飢餓之草', color: '#c8d05a', hp: 1, dmg: 9, speed: 120, r: 26,
      say: ['（草叢底下，有很多很多的牙齒。）', '（整片草一起彎向你。）', '（草枯了。底下是一只空空的碗。）'] },
    { id: 'afanc', kind: 'kelpie', name: '阿凡克', title: '湖底的巨獸', color: '#7fd8c8', hp: 1.1, dmg: 10, speed: 160, r: 32, keep: 300,
      say: ['（湖面鼓起一個大包，有什麼東西爬了出來。）', '（阿凡克甩尾，整片湖水跟著翻起來。）', '（巨獸沉回了湖底。）'] },
    { id: 'aillen', kind: 'banshee', name: '艾倫', title: '吹火的豎琴手', color: '#ffb05a', hp: 0.95, dmg: 9, speed: 150, r: 18, keep: 320,
      say: ['聽一曲吧。聽完，你就睡著了。', '醒著的人，就用火燒。', '弦……斷了……'] }],
  [{ id: 'twrch', kind: 'bull', name: '特爾赫．特魯伊斯', title: '耳間藏著梳與剪的野豬王', color: '#ff8a5a', hp: 1.15, dmg: 12, speed: 165, r: 34,
      say: ['（野豬王的鬃毛豎了起來，耳間的銀梳閃著光。）', '（牠的獠牙燒得通紅，地被犁開了。）', '（巨大的野豬倒下，銀梳滾到你腳邊。）'] },
    { id: 'carman', kind: 'druid', name: '卡爾曼', title: '讓麥田枯死的女巫', color: '#c9a8ff', hp: 1, dmg: 10, speed: 120, r: 19, keep: 340,
      say: ['你們的麥子，我一穗一穗都記得怎麼弄死。', '黑暗、邪惡、暴力——我的兒子們，來！', '……我的……兒子們……'] },
    { id: 'liafail', kind: 'fomor', name: '利亞．法爾', title: '等著真王踏上來的命運之石', color: '#9adcff', hp: 1.15, dmg: 10.5, speed: 125, r: 27,
      say: ['上一個踏上來的人，我沒有出聲。', '踏上來。讓我看看你是誰。', '……這一次……我聽見了……'] },
    { id: 'roth', kind: 'wisp', name: '羅斯．拉瑪赫', title: '盲眼德魯伊的雷火飛輪', color: '#ffe066', hp: 1, dmg: 9.5, speed: 210, r: 30,
      say: ['（飛輪的輻條間劈啪作響，火花四濺。）', '（輪子燒成了一圈白光。）', '（飛輪倒在地上，慢慢停止了轉動。）'] }],
  [{ id: 'muirdris', kind: 'raider', name: '穆爾德里斯', title: '把弗格斯嚇破膽的海獸', color: '#7fe0e8', hp: 1.15, dmg: 12, speed: 130, r: 34,
      say: ['（礁石動了。那是一副殼。）', '（殼縫裡噴出了海水。）', '（海獸縮回殼裡，再也不動了。）'] },
    { id: 'jasconius', kind: 'kelpie', name: '賈斯科尼烏斯', title: '被水手當成島的鯨魚', color: '#7ac0e8', hp: 1.15, dmg: 11, speed: 150, r: 34, keep: 270,
      say: ['（玻璃地板底下，一座小島慢慢浮上來。島上有人生過火。）', '（牠又想起背上那堆火有多燙。）', '（小島沉下去了。最後熄的是營火。）'] },
    { id: 'fintan', kind: 'wisp', name: '芬坦', title: '活了五千年、化成巨鷹的人', color: '#ffd76a', hp: 0.95, dmg: 11, speed: 210, r: 28, keep: 300,
      say: ['我看過洪水，也看過你這樣的人來了又走。', '五千年的眼睛，看得見你下一步。', '……又……要換一個身體了……'] },
    { id: 'bricriu', kind: 'darkman', name: '布里克留', title: '毒舌者', color: '#e07aff', hp: 1, dmg: 11, speed: 175, r: 18, keep: 280,
      say: ['哎呀，這不是那個迷路的小戰士嗎？', '你知道別人背後都怎麼說你嗎？', '……說句好話……很難嗎……'] }],
  [{ id: 'abhartach', kind: 'sluagh', name: '阿瓦爾塔赫', title: '殺了兩次都爬回來的矮王', color: '#ff5a6a', hp: 1.05, dmg: 11, speed: 185, r: 20,
      say: ['從你手腕上割一碗給我。國王要的，不是請求。', '你們埋了我兩次。兩次都忘了把我倒過來。', '……頭……朝下了……'] },
    { id: 'glatisant', kind: 'kelpie', name: '葛拉提桑', title: '肚子裡有三十隻狗在叫的尋水獸', color: '#7ad8b0', hp: 1.05, dmg: 11, speed: 215, r: 28,
      say: ['（還沒看見牠，就先聽見狗叫——三十隻，全在同一個肚子裡。）', '（牠停不下來。從來沒有人追上過牠。）', '（狗叫聲一隻一隻停了。牠終於可以睡了。）'] },
    { id: 'orna', kind: 'wisp', name: '奧爾娜', title: '會說話的無主之劍', color: '#9fdcff', hp: 0.95, dmg: 11.5, speed: 200, r: 24, fly: true,
      say: ['拔我出鞘的人，得聽我把戰績講完。', '接下來這件，是關於你的。', '……這一段……要怎麼講……'] },
    { id: 'dobharchu', kind: 'kelpie', name: '多瓦庫', title: '黑湖的水獺之王', color: '#8fe6d6', hp: 1.05, dmg: 11, speed: 215, r: 30,
      say: ['（水面破開，一隻比獵犬還大的白色水獺走上岸。）', '（牠吹了一聲長長的口哨。黑湖那頭，有什麼回應了。）', '（牠最後一次吹響口哨。這次沒有回應。）'] }]
];
const MINI_HP = 700;                                       // 小首領的基礎血量（再乘上該層的血量倍率與各自的倍數）
/* ===== 流浪 NPC：在「邂逅」房間（普卡則在營火旁）提供服務；連打三下就會翻臉，打贏有專屬戰利品 =====
   kind＝3D 與舊版畫風借用的模型；offer＝互動選項（cost 環幣，fn 執行）；hit＝被打第一、二下的台詞；say＝翻臉／二階段／倒下的台詞；loot＝打贏後的戰利品 */
const NPCS = {
  bard: { id: 'bard', name: '菲莉', title: '四處流浪的吟遊詩人', color: '#7fd8e8', kind: 'elf', hp: 0.9, dmg: 9, speed: 170, r: 17, keep: 300,
    greet: '旅人，要聽一首歌嗎？不收錢——今天心情好。', offer: { label: '聽菲莉彈一曲（回復 30% 生命）', cost: 0, fn: () => { healPlayer(G.P.maxHp * 0.3); Sfx.play('heal'); return '願歌聲替你縫好傷口。'; } },
    hit: ['哎！弦差點斷了！', '再碰我的琴一下，我就讓你聽聽什麼叫輓歌。'], say: ['好啊——那就聽我唱完這首戰歌！', '副歌來了！', '……這首……就唱到這裡……'],
    loot: () => ({ notice: '菲莉留下了她的歌', reward: { type: 'boon', god: runGod(), elite: true } }) },
  smith: { id: 'smith', name: '格倫', title: '戈布紐的學徒鐵匠', color: '#ffb347', kind: 'raider', hp: 1.2, dmg: 12, speed: 125, r: 19,
    greet: '這把鎚子是我師父的。給點環幣，我替你的武器加點東西。', offer: { label: '請格倫鍛打武器（90 環幣：戈布紐之鎚）', cost: 90, fn: () => ({ reward: { type: 'hammer' } }) },
    hit: ['喂！看清楚，這裡是鍛爐，不是靶場！', '你再敲一下，我就拿你當鐵打。'], say: ['好，正好缺塊料。', '爐火，再熱一點！', '……鎚子……替我還給師父……'],
    loot: () => { const n = Math.round(40 * (1 + 0.3 * G.run.biome)); G.run.gold += n; return { notice: '+' + n + ' 環幣', reward: { type: 'hammer', elite: true } }; } },
  pilgrim: { id: 'pilgrim', name: '基蘭', title: '提著燈的老朝聖者', color: '#ffe8a0', kind: 'druid', hp: 1, dmg: 10, speed: 120, r: 17, keep: 320,
    greet: '孩子，你走了很遠的路。來，讓這盞燈替你照一照。', offer: { label: '接受基蘭的祝福（生命上限 +15）', cost: 0, fn: () => { G.P.maxHp += 15; healPlayer(15); Sfx.play('heal'); return '燈還亮著，路就還在。'; } },
    hit: ['……孩子，你迷路得比我想的還深。', '我不想對你舉起這盞燈。別逼我。'], say: ['那就讓燈火審判你吧。', '燈芯燒到底了。', '……燈……熄了……'],
    loot: () => { const P = G.P; P.maxHp += 30; healPlayer(P.maxHp); Sfx.play('heal'); return { notice: '生命上限 +30，生命全滿' }; } },
  seer: { id: 'seer', name: '莫伊拉', title: '養渡鴉的占卜女巫', color: '#c9a8ff', kind: 'banshee', hp: 0.9, dmg: 10, speed: 160, r: 17, keep: 300,
    greet: '我的渡鴉說你會來。要不要知道接下來的事？要錢的。', offer: { label: '請莫伊拉占卜（25 環幣：10 歐甘石＋1 銀枝）', cost: 25, fn: () => { G.run.dark += 10; G.run.keys += 1; Sfx.play('dark'); return '你會活下來。大概。'; } },
    hit: ['渡鴉都看見了。你確定？', '最後一次警告——牠們餓了。'], say: ['吃吧，孩子們。', '天黑了，渡鴉要回巢了。', '……我沒有……占卜到這個……'],
    loot: () => { const r = G.run, n = Math.round(30 * (1 + 0.3 * r.biome)); r.dark += n; r.keys += 2; Sfx.play('dark'); return { notice: '+' + n + ' 歐甘石　+2 銀枝', reward: { type: 'pom' } }; } },
  ranger: { id: 'ranger', name: '艾斯琳', title: '仙丘的遊俠', color: '#b8f0a0', kind: 'elf', hp: 1, dmg: 10, speed: 210, r: 17, keep: 340,   // 不走邂逅門：在戰鬥房裡隨機出現（幫忙打、擋路、聊天）
    greet: '嘿，凱爾。別緊張，我不是來打你的——今天不是。',
    hit: ['喂！我是站在你這邊的！', '再碰我一下，我就把箭頭轉過來。'], say: ['好吧，讓你見識仙丘的箭。', '你比我想的還能打嘛。', '……我認輸。這次。'],
    loot: () => ({ notice: '艾斯琳丟下一個箭袋就跑了', reward: { type: 'boon', god: runGod(), elite: true } }) },
  /* 以前是菁英，現在各自守在一層：打三下還是會翻臉，用的還是原本那套招式 */
  glaistig: { id: 'glaistig', name: '格拉斯提格', title: '替人看牛的綠衣女', color: '#9be86b', kind: 'selkie', hp: 1, dmg: 9, speed: 215, r: 17, keep: 240,
    greet: '擠奶的人都會留一碗給我。你呢，你留了什麼？', offer: { label: '倒一碗牛奶給格拉斯提格（20 環幣：這一層每清一間房回復 8% 生命）', cost: 20, fn: () => { G.run.milk = G.run.biome; Sfx.play('heal'); return '……碗底舔乾淨了。這一層的路，我替你看著。'; } },
    hit: ['別碰我的裙子。……你看見我的腳了，對不對？', '看牛的人也會踢人喔。羊蹄，很痛的。'], say: ['看見我的腳的人，都別想走。', '牛群聽我的，水也聽我的！', '……牛奶……灑了……'],
    loot: () => { healPlayer(G.P.maxHp); Sfx.play('heal'); return { notice: '生命全滿', reward: { type: 'heart' } }; } },
  scathach: { id: 'scathach', name: '斯卡哈', title: '影之國的女武神', color: '#ff6a7a', kind: 'raider', hp: 1.1, dmg: 11, speed: 185, r: 17,
    greet: '庫丘林在我這裡學了一年。你只有一場的時間，過來。', offer: { label: '請斯卡哈指點一招（付出 15% 生命：這一輪攻擊與特技傷害 +12%）', cost: 0, ok: () => G.P.hp > G.P.maxHp * 0.15 + 1, no: '血都快流乾了還想學？先活下來再來。', fn: () => { const P = G.P, c = Math.round(P.maxHp * 0.15); P.hp -= c; floatText(P.x, P.y, '-' + c, '#ff6a7a', true); G.run.teach = (G.run.teach || 0) + 12; shake(6); Sfx.play('swC'); return '手腕再低一點。……對。痛的地方，就是你剛才的破綻。'; } },
    hit: ['出手前肩膀先動了。再來。', '好，你想要的不是上課，是考試。'], say: ['我的考試，只有一題：活下來。', '鮭魚躍、雷霆擊——還有，迦耶伯格。', '……好。你可以出師了。'],
    loot: () => ({ notice: '斯卡哈把矛橫過來，讓你過去', reward: { type: 'hammer', elite: true } }) },
  greenknight: { id: 'greenknight', name: '綠騎士', title: '等人還他一斧的巨人', color: '#7ad87a', kind: 'fomor', hp: 1.15, dmg: 12, speed: 145, r: 20,
    greet: '來玩個遊戲：你砍我一斧，下一間房，我還你一斧。', offer: { label: '砍綠騎士一斧（立刻得到菁英祝福；下一間房換他砍你）', cost: 0, fn: () => { G.run.axe = 1; Sfx.play('cleave'); shake(8); flashScreen('#7ad87a', 0.35, 0.4); return { reward: { type: 'boon', god: runGod(), elite: true }, say: '（頭滾到地上，還在笑。）「好斧法！下一間房，別躲。」' }; } },
    hit: ['哈！這一下不算，要用斧頭。', '第三下，就輪到我了。'], say: ['規矩是你先壞的！', '（頭掉了。他彎腰撿起頭，頭還在笑。）', '……明年……這一天……'],
    loot: () => { const n = Math.round(45 * (1 + 0.3 * G.run.biome)); G.run.gold += n; G.run.axe = 0; return { notice: '+' + n + ' 環幣', reward: { type: 'boon', god: runGod(), elite: true } }; } },
  myrddin: { id: 'myrddin', name: '米爾丁', title: '看見雙龍的瘋預言者', color: '#7ad8ff', kind: 'druid', hp: 1.05, dmg: 11, speed: 140, r: 17, keep: 290,
    greet: '噓。底下那個在翻身。……你要不要先聽結局？', offer: { label: '聽米爾丁說結局（知道最深處是哪條龍，對牠的傷害 +15%）', cost: 0, fn: () => { const d = bossDef(); G.run.omen = d.id; Sfx.play('dark'); notice('最深處等著你的是：' + d.name, '#7ad8ff'); return pick(['我看見了，是' + d.name + '。記住牠喘氣的時候——每一條龍都要喘氣。', d.name + '！哈哈，牠也看見你了。沒關係，牠看見的是輸掉的那一次。']); } },
    hit: ['你還沒打我，我已經痛了三天了！', '這一下我記得！下一下我也記得！'], say: ['紅的、白的、紅的……牠們要開始了！', '我看見你倒下，還看見你站起來——好吵！', '……結局我早就說過了……你都沒在聽……'],
    loot: () => { const r = G.run; r.keys += 2; r.omen = bossDef().id; Sfx.play('dark'); return { notice: '+2 銀枝　你聽見了結局', reward: { type: 'pom', elite: true } }; } },
  puca: { id: 'pucabeast', name: '普卡．真身', title: '翻臉的妖精商人', color: '#ffd76a', kind: 'kelpie', hp: 1.15, dmg: 11, speed: 190, r: 24, keep: 260, merchant: true,
    hit: ['喂喂喂！打商人是要加價的！', '再一下……我就不做生意了，我做別的。'], say: ['嘿嘿嘿……做不成生意，就換個身體跟你算帳！', '黑馬、山羊、還是老鷹——你選一個怎麼死！', '……好啦好啦……錢袋給你……下次照價算……'],
    loot: () => { const r = G.run, n = Math.round(80 * (1 + 0.3 * r.biome)); r.gold += n; r.keys += 1; G.room.shop = null; return { notice: '普卡的錢袋：+' + n + ' 環幣　+1 銀枝', reward: { type: 'boon', god: runGod(), elite: true } }; } }
};
/* 每一層的住民：妖精塚、俯伏之原、玻璃塔、龍眠之淵各兩位，只會在自己那一層遇見 */
const LAYER_NPC = [['bard', 'glaistig'], ['smith', 'scathach'], ['seer', 'greenknight'], ['pilgrim', 'myrddin']];
const WANDERERS = LAYER_NPC.flat();
/* ===== 盧恩符石與信物 =====
 * 在符石刻上某人的名字、丟進達格達的釜火，石頭會自己找到那個人；收到禮的人會回一件隨身信物。
 * 每人可送三次（花 1／2／3 塊），送一次信物升一級。出發前挑一件佩戴，整輪生效。
 * v＝三個等級的數值；line＝三次收禮時的回話（第一格是說話的人，火龍沒有台詞，用旁白）。 */
const RUNE_COST = [1, 2, 3];
const KS_GROUPS = [['god', '神明'], ['boss', '首領'], ['npc', '人物']];
const KEEPSAKES = [
  { who: 'taranis', g: 'god', name: '雷輪的輻條', v: [10, 20, 30], desc: v => `本輪第一個祝福必定來自塔拉尼斯；他的祝福稀有以上機率 +${v}%${v >= 30 ? '，第一個至少是稀有' : ''}`,
    line: ['一塊會說話的石頭？哈！雷輪多一根輻條也不錯——這根給你，打雷的時候握緊。', '又一塊。你很懂禮數，凡人。我的雷會先找你想打的人。', '夠了夠了，再送我就得叫你一聲兄弟。這根輻條，現在比我的還亮。'] },
  { who: 'manannan', g: 'god', name: '海霧螺貝', v: [10, 20, 30], desc: v => `本輪第一個祝福必定來自馬南南；他的祝福稀有以上機率 +${v}%${v >= 30 ? '，第一個至少是稀有' : ''}`,
    line: ['北方人的盧恩？海會把它帶到每個岸邊。拿著這枚螺貝，貼著耳朵就聽得到我。', '你又往海裡丟石頭了。好吧，螺貝裡的浪，我替你加深一點。', '霧裡再也沒有人找得到你了，除了我。這是誇獎。'] },
  { who: 'morrigan', g: 'god', name: '渡口的鴉羽', v: [10, 20, 30], desc: v => `本輪第一個祝福必定來自茉莉甘；她的祝福稀有以上機率 +${v}%${v >= 30 ? '，第一個至少是稀有' : ''}`,
    line: ['……你在討好我？我在渡口洗過你的衣服三次了。羽毛拿去，別弄髒。', '石頭上的名字刻得很工整。我喜歡工整的人，他們連死法都工整。', '我不洗你的衣服了。這是我能給的最大的恩惠。'] },
  { who: 'lugh', g: 'god', name: '長臂的石子', v: [10, 20, 30], desc: v => `本輪第一個祝福必定來自魯格；他的祝福稀有以上機率 +${v}%${v >= 30 ? '，第一個至少是稀有' : ''}`,
    line: ['刻得不錯，手很穩。這顆石子是我從巴羅爾眼前撿回來的，借你。', '你又練了。線條比上次直，我看得出來。', '百藝之神沒什麼可教你的了。下一次，換你教我怎麼活著回去。'] },
  { who: 'brigid', g: 'god', name: '聖井之水', v: [10, 20, 30], desc: v => `本輪第一個祝福必定來自布麗姬；她的祝福稀有以上機率 +${v}%${v >= 30 ? '，第一個至少是稀有' : ''}`,
    line: ['謝謝你，孩子。這瓶水來自基爾代爾的聖井，渴的時候別急著喝光。', '石頭還帶著你手心的溫度。我的火也記得你了。', '我的火會守著你，像守著每一個在冬天出生的孩子。'] },
  { who: 'cailleach', g: 'god', name: '冰杖的碎片', v: [10, 20, 30], desc: v => `本輪第一個祝福必定來自凱莉亞赫；她的祝福稀有以上機率 +${v}%${v >= 30 ? '，第一個至少是稀有' : ''}`,
    line: ['石頭冰涼，跟我一樣。好。這片冰杖拿去，別讓它化了。', '年輕人總以為冬天就是死。冬天只是睡著。你懂了，對吧？', '等你老了，回來找我。我會讓你的冬天短一點。'] },
  { who: 'epona', g: 'god', name: '銀馬蹄鐵', v: [10, 20, 30], desc: v => `本輪第一個祝福必定來自艾波娜；她的祝福稀有以上機率 +${v}%${v >= 30 ? '，第一個至少是稀有' : ''}`,
    line: ['咦？送我的？這只馬蹄鐵釘在你鞋底剛好。', '我的白馬把你的石頭咬在嘴裡不肯放。牠喜歡你。', '從今以後，你跑起來就跟我的馬一樣——不回頭。'] },
  { who: 'dullahan', g: 'boss', name: '報死者的韁繩', v: [12, 18, 25], desc: v => `一般敵人與菁英被打到生命低於 ${v}% 時，直接被喊出名字而倒下（小首領與首領除外）`,
    line: ['送我石頭？我沒有手可以收……喔，有，用提頭的這隻。韁繩給你，喊名字的時候拉緊。', '上面刻著的不是你的名字，是我的。好久沒人這樣叫我了。', '凱……爾。我終於喊完了。可惜這一次，是為了把它送給你。'] },
  { who: 'queen', g: 'boss', name: '仙丘花冠', v: [40, 60, 80], desc: v => `每間房第一次受到的傷害 -${v}%`,
    line: ['凡人的禮物，總是又重又笨。……但我收下了。戴上這頂花冠，第一下會被花擋掉。', '又來討我歡心？仙丘的規矩是，收了三樣禮物就得還一支舞。', '這頂花冠會一直開著，直到人間的麥子再黃三百次。'] },
  { who: 'crom', g: 'boss', name: '黃金祭品', v: [20, 35, 50], desc: v => `獲得的環幣 +${v}%`,
    line: ['這不是……頭生子……但……它是金色的嗎？……不是。……我還是……收下。', '你……給了……卻沒有……要求……奇怪的……凡人……', '拿去……我的金子……它們……終於……不用再……吃誰了……'] },
  { who: 'dragon', g: 'boss', name: '發燙的龍鱗', v: [6, 10, 15], desc: v => `受到的傷害 -${v}%`, voice: 'narr',
    line: ['符石滾進龍窟。三顆頭搶著嗅了嗅，最後中間那顆把它吞下去——吐出一片還在發燙的鱗片。', '這一次是左邊那顆頭先搶到。火龍噴出一口滿足的煙，又剝下一片鱗給你。', '三顆頭第一次沒有吵架。牠們一起低下頸子，把最大的那片鱗推到你面前。'] },
  { who: 'beowulf', g: 'boss', name: '赫倫汀的劍柄', v: [10, 18, 25], desc: v => `對首領與小首領造成的傷害 +${v}%`,
    line: ['北方的盧恩！我年輕時在鹿廳見過這種石頭。來，這是赫倫汀斷掉後留下的劍柄——它打怪物從不手軟。', '你刻的不是「勇氣」，是「歸途」。好字。', '我等的那頭龍不會來了。但我的劍，總算等到下一個拿它的人。'] },
  { who: 'balor', g: 'boss', name: '邪眼的碎片', v: [4, 7, 10], desc: v => `爆擊機率 +${v}%`,
    line: ['……一塊石頭。你以為我會被石頭打動？拿走，這是從我眼瞼上剝下來的碎片。別盯著它看太久。', '你刻下我的名字，卻不怕。……有趣。', '我看了一輩子的死。從你身上，我第一次看見了別的東西。'] },
  { who: 'cethlenn', g: 'boss', name: '預言之紗', v: [10, 15, 20], desc: v => `每層一次：生命跌破 30% 時，紗會替你擋下接下來 2 秒的傷害，並回復 ${v}% 生命`,
    line: ['我早就看見你會送這塊石頭來。……但看見，和收到，還是不一樣。這面紗給你，它會替你看一次死。', '我看見的結局裡，你總是倒在剩三成生命的地方。這次，紗會先替你擋。', '我收回我的預言。你會回到人間的——我只是還沒看見，是哪一次。'] },
  { who: 'beithir', g: 'boss', name: '雷蛇的毒牙', v: [8, 12, 16], desc: v => `攻擊命中時有 ${v}% 機率引來一道落雷`, voice: 'narr',
    line: ['貝希爾用尾尖撥了撥那塊石頭，一道小小的電光在上面跳了兩下。牠低頭，吐出一顆還在冒煙的牙。', '這一次牠把石頭吞了下去。肚子裡悶悶地響了一聲雷，然後又是一顆牙。', '牠沒有再用刺對著你。牠游到泉水邊，讓出一半的位置，等你先喝。'] },
  { who: 'ramhorn', g: 'boss', name: '銀釜的碎片', v: [15, 25, 35], desc: v => `所有回復效果 +${v}%`, voice: 'narr',
    line: ['蛇用羊角把石頭頂起來，轉了三圈，放進釜裡。釜底浮上來一塊碎銀，照得出你昨天的臉。', '銀片上的傷口比你身上的少一道。蛇看著你，好像在說：你看，已經好了。', '牠把整條身體繞在釜邊，像浮雕上那樣。那是牠讓人看見的最安心的樣子。'] },
  { who: 'oilliph', g: 'boss', name: '風笛手的簧管', v: [5, 8, 12], desc: v => `移動速度 +${v}%`, voice: 'narr',
    line: ['奧利菲斯特把石頭吞了。過一會兒，牠肚子裡傳來一聲：「喂！別往裡面丟東西！」接著吐出一根簧管。', '「又是你？」肚子裡的聲音說，「再來一首快的！」巨蟲痛苦地閉上了眼睛。', '這次牠自己哼了起來。走音得很嚴重，但拍子是對的。風笛手在裡面替牠打拍子。'] },
  { who: 'ddraig', g: 'boss', name: '紅白雙鱗', v: [6, 10, 14], desc: v => `生命高於一半時傷害 +${v}%；低於一半時受到的傷害 -${v}%`, voice: 'narr',
    line: ['兩條龍同時咬住了石頭，誰也不肯放。最後石頭裂成兩半，牠們各吐出一片鱗，一紅一白，剛好拼得起來。', '紅龍把石頭推給白龍。白龍愣了很久，又推回去。你趁機撿走了地上的兩片鱗。', '牠們躺在一起睡著了，尾巴還纏著。這一千年來，塔第一次沒有搖晃。'] },
  { who: 'caoranach', g: 'boss', name: '乾掉的繭', v: [1, 2, 3], desc: v => `每清空一間房，生命上限 +${v}`,
    line: ['給我的？……我生了那麼多孩子，沒有一個帶東西回來過。這是我小時候睡的繭，它會慢慢把你養大。', '你又來了。你比我的孩子還常回來。……吃飽了沒？', '他們叫我眾魔之母，叫了那麼久，忘了「母」是什麼意思。你沒忘。'] },
  { who: 'meiche', g: 'boss', name: '不再跳的心', v: [15, 25, 35], desc: v => `每輪一次：倒下時，它會再跳一下，讓你以 ${v}% 生命站起來`,
    line: ['石頭上刻的是「人」。……沒有人這樣叫過我。這顆心已經不跳了，但它欠我一下，現在欠你。', '我母親有沒有說過，她後悔？……算了。別告訴我。再拿一塊去。', '你把我殺了這麼多次，每次都記得先問我的名字。梅赫。謝謝你記得。'] },
  { who: 'dagda', g: 'npc', name: '大釜的長勺', v: [10, 20, 30], desc: v => `生命上限 +${v}`,
    line: ['給我的？哈哈！好久沒人送我東西了。這柄勺子拿去，喝粥的時候多舀一點。', '又一塊？你該不會是想讓我少罵你兩句吧。……有用。', '這勺子我用了三千年。現在它是你的了——別拿來打人，用另一頭。'] },
  { who: 'puca', g: 'npc', name: '普卡的幸運金幣', v: [10, 20, 30], desc: v => `普卡的營火裡所有東西便宜 ${v}%`,
    line: ['送禮？送我？嘿嘿……你一定有所求。這枚幸運金幣拿去，在我攤子前亮一下，就算你便宜。', '你知道嗎，你是第一個不殺價就先送東西的客人。', '好啦好啦！老主顧！以後在我營火旁邊，你就是自己人。'] },
  { who: 'bard', g: 'npc', name: '斷掉的琴弦', v: [3, 5, 8], desc: v => `每清空一間房回復 ${v} 生命`,
    line: ['一塊會唱歌的石頭？我要把它鑲在琴頭上。這根斷掉的弦送你——綁在手腕上，打完一場就聽得到歌。', '我把你的事編成歌了。副歌還缺一句，你活著回來，我就補上。', '這首歌唱完了。結尾是你推開了人間的門——你得讓它成真。'] },
  { who: 'smith', g: 'npc', name: '鍛爐的火鉗', v: [5, 10, 15], desc: v => `攻擊與特技傷害 +${v}%`,
    line: ['盧恩！好東西，刻在鎚頭上能讓鐵記住形狀。火鉗你拿去，夾住了就別鬆手。', '師父說，收了好禮要回好禮。這把火鉗我重新淬過一次火。', '你現在出手的樣子，有點像戈布紐了。……只有一點。'] },
  { who: 'pilgrim', g: 'npc', name: '旅人的燈芯', v: [15, 25, 35], desc: v => `走進首領房前回復 ${v}% 生命`,
    line: ['孩子，這塊石頭很沉，你背著它走了很遠吧。這截燈芯給你，在最黑的那扇門前點起來。', '我走了四十年，沒找到我要找的聖地。也許聖地就是一直在走的人。', '燈芯燒不完的。只要還有人在路上，它就會亮。'] },
  { who: 'ranger', g: 'npc', name: '遊俠的箭羽', v: [8, 12, 16], desc: v => `攻擊命中時有 ${v}% 機率，艾斯琳從暗處補射一箭`,
    line: ['給我的？北方的石頭……還挺漂亮的。這根箭羽拿去——打架的時候，我也許會在附近。', '你是不是……有點太常送我東西了？我可沒說不喜歡。', '好啦，我承認。你每次遇到危險，我都在附近。'] },
  { who: 'seer', g: 'npc', name: '渡鴉的頭骨', v: [15, 25, 35], desc: v => `帶回的歐甘石 +${v}%`,
    line: ['我的渡鴉早就告訴我你會送石頭來。牠們還說，你會用剩下的歐甘石換更多東西。頭骨拿去。', '渡鴉在你的影子裡築了巢。別緊張，這是好事——大概。', '我看見你的命線還很長。長得連我的渡鴉都數不完。'] },
  { who: 'glaistig', g: 'npc', name: '缺了口的牛奶碗', v: [20, 30, 40], desc: v => `走進營火房時回復 ${v}% 生命`,
    line: ['石頭刻得像一只杯子。……你知道我喜歡碗。這只缺了口，裝什麼都會漏一點，可是永遠裝得滿。', '以前每一戶人家門口都有一碗。後來他們忘了，牛就開始生病。你沒忘。', '我的牛都認得你了。牠們說，你走路的聲音不像死人。'] },
  { who: 'scathach', g: 'npc', name: '影之國的繩結', v: [15, 25, 35], desc: v => `終結技傷害 +${v}%`,
    line: ['禮物？我只收學費。……石頭不錯。這個繩結綁在手腕上，手腕會記得最後一下要往哪裡走。', '進步了。你現在知道，最後那一刀不是用手砍的。', '我教過最好的學生，殺了自己的兒子。你比他好。別讓我收回這句話。'] },
  { who: 'greenknight', g: 'npc', name: '綠絲腰帶', v: [15, 25, 35], desc: v => `生命低於 30% 時受到的傷害 −${v}%`,
    line: ['你也送我東西？上一個騎士偷偷留了一條腰帶，沒告訴我。你比他老實，拿去。', '腰帶不丟臉。怕死也不丟臉。說謊才丟臉。', '好斧法、好石頭、好客人。明年這一天，換我請你喝酒。'] },
  { who: 'myrddin', g: 'npc', name: '瘋子的蘋果', v: [15, 25, 35], desc: v => `每間房開打後的前 6 秒，傷害 +${v}%`,
    line: ['我昨天就收到這塊石頭了，謝謝。這顆蘋果是你明天要吃的，先給你。', '蘋果樹躲在林子裡，躲了五十年，跟我一樣。它說，你可以多摘一顆。', '他們說我瘋了，是因為我把後面的事說在前面。你沒有笑我。'] }
];
const KS_BY = {}; for (const k of KEEPSAKES) KS_BY[k.who] = k;
/* 古弗薩克符文（第四章的六個有幾個是盎格魯．撒克遜人後來加的），各自只屬於一個人；g＝筆畫（x 約 ±5、y 約 ±9 的線段，繪製時刻在石頭上） */
const RUNES = {
  fehu: { name: '菲胡', mean: '財富', g: [[[-3, -9], [-3, 9]], [[-3, -3], [4, -8]], [[-3, 2], [4, -3]]] },
  uruz: { name: '烏魯茲', mean: '野牛之力', g: [[[-4, 9], [-4, -9], [4, -4], [4, 9]]] },
  thurisaz: { name: '瑟里薩茲', mean: '巨獸', g: [[[-3, -9], [-3, 9]], [[-3, -5], [3, 0], [-3, 5]]] },
  ansuz: { name: '安蘇茲', mean: '歌與神諭', g: [[[-3, -9], [-3, 9]], [[-3, -9], [4, -4]], [[-3, -3], [4, 2]]] },
  raidho: { name: '萊多', mean: '旅途', g: [[[-3, 9], [-3, -9], [3, -5], [-3, -1], [4, 9]]] },
  kaunan: { name: '考南', mean: '火炬', g: [[[3, -8], [-3, -1], [3, 6]]] },
  gebo: { name: '給勃', mean: '禮尚往來', g: [[[-5, -8], [5, 8]], [[5, -8], [-5, 8]]] },
  wunjo: { name: '溫佑', mean: '歡宴', g: [[[-3, 9], [-3, -9], [3, -5], [-3, -1]]] },
  hagalaz: { name: '哈格拉茲', mean: '冰雹與雷暴', g: [[[-4, -9], [-4, 9]], [[4, -9], [4, 9]], [[-4, -3], [4, 3]]] },
  naudiz: { name: '瑙提茲', mean: '困厄', g: [[[0, -9], [0, 9]], [[-4, -3], [4, 3]]] },
  isaz: { name: '伊薩', mean: '冰', g: [[[0, -9], [0, 9]]] },
  jera: { name: '耶拉', mean: '收成', g: [[[0, -8], [-5, -3], [0, 2]], [[1, -2], [6, 3], [1, 8]]] },
  eihwaz: { name: '艾瓦茲', mean: '紫杉與死亡', g: [[[0, -9], [0, 9]], [[0, -9], [4, -5]], [[0, 9], [-4, 5]]] },
  perthro: { name: '佩斯洛', mean: '命運的籤', g: [[[-3, -9], [-3, 9]], [[-3, -9], [3, -4], [4, -9]], [[-3, 9], [3, 4], [4, 9]]] },
  algiz: { name: '阿爾吉茲', mean: '守護', g: [[[0, -9], [0, 9]], [[0, -1], [-5, -8]], [[0, -1], [5, -8]]] },
  sowilo: { name: '索維洛', mean: '太陽', g: [[[3, -9], [-3, -3], [3, 3], [-3, 9]]] },
  tiwaz: { name: '提瓦茲', mean: '戰爭', g: [[[0, -9], [0, 9]], [[-5, -4], [0, -9], [5, -4]]] },
  ehwaz: { name: '埃瓦茲', mean: '駿馬', g: [[[-4, 9], [-4, -9], [0, -3], [4, -9], [4, 9]]] },
  laguz: { name: '拉古茲', mean: '湖海', g: [[[-2, 9], [-2, -9], [4, -4]]] },
  dagaz: { name: '達格茲', mean: '白晝', g: [[[-5, -8], [-5, 8], [5, -8], [5, 8], [-5, -8]]] },
  othala: { name: '歐瑟拉', mean: '祖先的土地', g: [[[-5, 9], [4, -3], [0, -9], [-4, -3], [5, 9]]] },
  gar: { name: '蓋爾', mean: '長矛與雷電', g: [[[-5, -8], [5, 8]], [[5, -8], [-5, 8]], [[0, -4], [4, 0], [0, 4], [-4, 0], [0, -4]]] },
  ingwaz: { name: '殷瓦茲', mean: '種子與豐饒', g: [[[0, -7], [6, 0], [0, 7], [-6, 0], [0, -7]]] },
  ior: { name: '伊奧爾', mean: '河裡的巨蛇', g: [[[0, -9], [0, 9]], [[-5, -6], [5, 6]], [[5, -6], [-5, 6]]] },
  ear: { name: '埃爾', mean: '墳土', g: [[[0, 9], [0, -9]], [[-6, 1], [-6, -4], [0, -9], [6, -4], [6, 1]]] },
  mannaz: { name: '曼納茲', mean: '人', g: [[[-4, 9], [-4, -9], [4, -2]], [[4, 9], [4, -9], [-4, -2]]] },
  calc: { name: '卡爾克', mean: '杯與碗', g: [[[0, 9], [0, -1], [-5, -9]], [[0, -1], [5, -9]], [[-3, 5], [3, 5]]] },
  yr: { name: '伊爾', mean: '弓與武藝', g: [[[-4, 9], [-4, -9], [4, -4], [4, 9]], [[0, -1], [0, 6]]] },
  ac: { name: '阿克', mean: '橡樹', g: [[[-3, -9], [-3, 9]], [[-3, -9], [2, -5], [5, -8]], [[-3, -3], [4, 2]]] },
  aesc: { name: '埃斯克', mean: '梣樹與預兆', g: [[[-3, -9], [-3, 9]], [[-3, -9], [1, -5], [5, -9]], [[-3, -2], [1, 2], [5, -2]]] },
  berkanan: { name: '貝卡納', mean: '樺樹', g: [[[-3, -9], [-3, 9]], [[-3, -9], [3, -4.5], [-3, 0], [3, 4.5], [-3, 9]]] }
};
const KS_RUNE = { taranis: 'hagalaz', manannan: 'laguz', morrigan: 'tiwaz', lugh: 'sowilo', brigid: 'kaunan', cailleach: 'isaz', epona: 'ehwaz',
  dullahan: 'eihwaz', queen: 'wunjo', crom: 'jera', dragon: 'thurisaz', beowulf: 'uruz', balor: 'naudiz', cethlenn: 'algiz', beithir: 'gar', ramhorn: 'ingwaz', oilliph: 'ior', ddraig: 'othala', caoranach: 'ear', meiche: 'mannaz',
  dagda: 'dagaz', puca: 'fehu', bard: 'ansuz', smith: 'gebo', pilgrim: 'raidho', seer: 'perthro', ranger: 'berkanan', glaistig: 'calc', scathach: 'yr', greenknight: 'ac', myrddin: 'aesc' };
const RUNE_OWNER = {}; for (const k of KEEPSAKES) { k.rune = KS_RUNE[k.who]; RUNE_OWNER[k.rune] = k.who; }
function isNpc(e) { return !!(e.npc || (e.mini && e.mini.loot)); }   // 和平的或翻臉的 NPC（照一般人的大小畫）
function runeColor(id) { const w = RUNE_OWNER[id]; return typeof CAST !== 'undefined' && CAST[w] ? CAST[w].color : '#8fe0c8'; }   // 符石的顏色跟著它的主人
function runeTotal(o) { let n = 0; for (const k in o || {}) n += o[k]; return n; }

const BOSS_SCENE = { queen: 3, crom: 2, beowulf: 2, dragon: 4, cethlenn: 4, balor: 4 };                 // 首領房的場景：女王在蘑菇圈、火龍在龍窟、塔頂兩位在觀星頂
function roomPal(room) { return room && room.pal || BIOMES[room ? room.biome : 0].pal; }
const BIOME_POOL = [
  ['sluagh', 'sluagh', 'hound', 'hunter', 'bogman', 'fomor', 'stag', 'elf', 'lepre', 'redcap', 'redcap', 'wisp', 'catsith'],
  ['sluagh', 'hound', 'bogman', 'banshee', 'fomor', 'hunter', 'bull', 'raider', 'druid', 'lepre', 'ember', 'ember', 'kelpie', 'wisp', 'redcap'],
  ['darkman', 'banshee', 'elf', 'fomor', 'ogham', 'raider', 'hound', 'druid', 'bull', 'stag', 'selkie', 'selkie', 'shaman', 'catsith', 'kelpie'],
  ['wyrm', 'wyrm', 'wyrm', 'gwiber', 'gwiber', 'gwiber', 'egg', 'egg', 'slayer', 'slayer', 'slayer', 'ember', 'ogham', 'shaman', 'kelpie', 'lepre', 'redcap']
];
const DRAGON = { id: 'dragon', name: '艾連．特雷亨', title: '爬出克魯阿罕洞窟的三首火龍', hp: 3000, r: 52, speed: 150 };
const QUEEN = { id: 'queen', name: '烏娜', title: '仙丘的精靈女王', hp: 1500, r: 26, speed: 165 };
const BEOWULF = { id: 'beowulf', name: '貝武夫', title: '耶阿特的屠龍王', hp: 3100, r: 29, speed: 185 };
const CETHLENN = { id: 'cethlenn', name: '凱思琳', title: '曲齒的預言王后', hp: 3300, r: 27, speed: 175 };
/* 第四章的龍：半路上一條（MID_ROOM）、最深處一條，各自輪替 */
const CH4_MID = [
  { id: 'beithir', name: '貝希爾', title: '和雷電同名的蛇', hp: 4000, r: 34, speed: 175 },
  { id: 'ramhorn', name: '公羊角蛇', title: '從銀釜浮雕裡游下來的神獸', hp: 3800, r: 34, speed: 185, dm: 0.85 },
  { id: 'oilliph', name: '奧利菲斯特', title: '犁出香農河的巨蟲', hp: 4600, r: 36, speed: 150, dm: 0.78 }];
const CH4_END = [
  { id: 'ddraig', name: '紅白雙龍', title: '在塔底下互咬了一千年', hp: 2800, r: 36, speed: 165, dm: 0.78 },
  { id: 'caoranach', name: '奎拉納赫', title: '紅湖底下的眾魔之母', hp: 5900, r: 24, speed: 215, dm: 0.9 },
  { id: 'meiche', name: '梅赫', title: '茉莉甘的兒子', hp: 5200, r: 23, speed: 150, dm: 0.8 }];
function midBoss() { const r = G.run; return r.biome === 3 && r.roomNo <= MID_ROOM; }
const ALT_BOSS = [[QUEEN], [BEOWULF, DRAGON], [CETHLENN], CH4_END.slice(1)];   // 各區與原首領輪替的其他首領（新加入的排前面）
/* 這一輪該區的首領：還沒見過的輪替首領必定先出現（有好幾名時，新加入的先），都見過之後平均輪替；同一輪內不會變 */
function bossDef() {
  const run = G.run, mid = midBoss(), bi = mid ? '3m' : run.biome, all = mid ? CH4_MID : [BOSSES[bi]].concat(ALT_BOSS[bi] || []), chosen = run.alt || (run.alt = {});
  if (chosen[bi] === undefined) {
    const fresh = (run.biome === 3 ? all : all.slice(1)).find(d => !Story.seen('boss_' + d.id)), forTrueEnd = bi === 2 && !fresh && SAVE.stats.wins >= 2 && !Story.seen('trueEnd');   // 真結局要打穿巴羅爾的邪眼，輪到那一場時不抽籤
    chosen[bi] = (forTrueEnd ? all[0] : fresh || all[Math.floor(Math.random() * all.length)]).id;
  }
  return all.find(d => d.id === chosen[bi]) || all[0];
}
const BOSSES = [
  { id: 'dullahan', name: '杜拉漢', title: '提著自己頭顱的無頭騎士', hp: 1600, r: 30, speed: 165, dm: 0.85 },
  { id: 'crom', name: '克羅姆．克魯赫', title: '俯伏之原的黃金血偶像', hp: 3200, r: 38, speed: 190 },
  { id: 'balor', name: '巴羅爾', title: '佛摩爾的邪眼之王', hp: 3600, r: 34, speed: 165 },
  CH4_END[0]
];

/* ===== 達格達的大釜（永久強化） ===== */
/* 大釜的永久強化。g：body 身體、arms 武藝、road 路途 */
const MIRROR_G = { body: '身體', arms: '武藝', road: '路途' };
const MIRROR = [
  { id: 'hp', g: 'body', name: '堅韌之軀', max: 10, cost: l => 10 + l * 6, desc: l => `生命上限 +${5 * l}`, per: '每級 +5 生命上限' },
  { id: 'guard', g: 'body', name: '青銅之膚', max: 3, cost: l => [40, 90, 160][l], desc: l => `受到的傷害 −${4 * l}%`, per: '每級受到的傷害 −4%' },
  { id: 'defy', g: 'body', name: '重生之釜', max: 3, cost: l => [30, 110, 280][l], desc: l => `大釜重生 ${l} 次`, per: '倒下時以 50% 生命自大釜重生' },
  { id: 'dash', g: 'road', name: '疾影', max: 1, cost: () => 80, desc: l => `衝刺次數 +${l}`, per: '可連續衝刺兩次' },
  { id: 'pace', g: 'road', name: '白馬之足', max: 3, cost: l => 20 + l * 25, desc: l => `移動速度 +${3 * l}%`, per: '每級 +3% 移動速度' },
  { id: 'back', g: 'arms', name: '暗襲', max: 5, cost: l => 15 + l * 12, desc: l => `背刺傷害 +${12 * l}%`, per: '從背後攻擊每級 +12% 傷害' },
  { id: 'first', g: 'arms', name: '先聲奪人', max: 3, cost: l => 30 + l * 30, desc: l => `對毫髮無傷的敵人傷害 +${12 * l}%`, per: '每級 +12%，只算敵人還沒受傷的那一下' },
  { id: 'focus', g: 'arms', name: '滿弦', max: 3, cost: l => 25 + l * 25, desc: l => `蓄力快 ${10 * l}%`, per: '每級蓄力（與舉盾蓄勢）快 10%' },
  { id: 'regen', g: 'body', name: '不竭之粥', max: 3, cost: l => [20, 55, 110][l], desc: l => `每清一房回復 ${2 * l} 生命`, per: '每級 +2 回復' },
  { id: 'gold', g: 'road', name: '先祖遺產', max: 3, cost: l => 20 + l * 20, desc: l => `開局環幣 +${30 * l}`, per: '每級 +30 開局環幣' },
  { id: 'luck', g: 'road', name: '神族眷顧', max: 5, cost: l => 25 + l * 20, desc: l => `稀有祝福機率 +${6 * l}%`, per: '每級 +6% 稀有／史詩機率' },
  { id: 'cast', g: 'arms', name: '魂泉', max: 1, cost: () => 60, desc: l => `施法充能上限 +${l}`, per: '施法充能 2 → 3' }
];

const REWARD_INFO = {
  boon: { name: '神族祝福' }, pom: { name: '智慧榛果', color: '#e0a060', icon: 'pom' }, hammer: { name: '戈布紐之鎚', color: '#ffb347', icon: 'hammer' },
  gold: { name: '環幣', color: '#ffd76a', icon: 'gold' }, dark: { name: '歐甘石', color: '#c08bff', icon: 'dark' }, heart: { name: '生命之心', color: '#ff5a6e', icon: 'heart' },
  key: { name: '銀枝', color: '#cfe6ff', icon: 'key' }, shop: { name: '普卡的營火', color: '#ffd76a', icon: 'shop' }, boss: { name: '首領', color: '#ff4a4a', icon: 'skull' },
  bossloot: { name: '首領的遺寶', color: '#c08bff', icon: 'dark' }, rune: { name: '盧恩符石', color: '#8fe0c8', icon: 'rune' }, trial: { name: '英雄試煉', color: '#7fe0ff', icon: 'triskele' }, gauntlet: { name: '機關長廊', color: '#ffb35a', icon: 'dash' }, vault: { name: '拉布列康的寶庫', color: '#ffd76a', icon: 'gold' }, spring: { name: '聖泉', color: '#8fe0ff', icon: 'heal' }, rift: { name: '仙丘裂隙', color: '#c9a8ff', icon: 'triskele' }, npc: { name: '邂逅', color: '#9fffd8', icon: 'hand' }
};
function rewardColor(r) { return r.type === 'npc' && r.who ? NPCS[r.who].color : r.type === 'boon' ? GODS[r.god].color : r.type === 'rune' && r.rune ? runeColor(r.rune) : REWARD_INFO[r.type].color; }
function rewardIcon(r) { return r.type === 'boon' ? r.god : r.type === 'rune' && r.rune ? 'rune:' + r.rune : REWARD_INFO[r.type].icon; }
function rewardName(r) { return (r.type === 'npc' && r.who ? '拜訪' + NPCS[r.who].name : r.type === 'boon' ? GODS[r.god].name + '的祝福' : r.type === 'rune' && r.rune ? '盧恩符石．' + RUNES[r.rune].name : REWARD_INFO[r.type].name) + (r.elite ? '（菁英）' : ''); }

const TIPS = [
  '衝刺期間完全無敵，穿過攻擊比逃離攻擊更安全。',
  '紅色區域是敵人即將攻擊的範圍，看見就離開。',
  '同一位神的祝福彼此相乘，專精往往比雜學更強。',
  '菁英房間更危險，但祝福必定是稀有以上。',
  '歐甘石在倒下後也會保留，回大廳丟進達格達的大釜，換取永久強化。',
  '大廳左邊的爐子可以替神器淬鍊，打到第三級還會覺醒。',
  '大廳裡有一尊木人，換了武器或升級之後，去打幾下看看差多少。',
  '路上認識的人會到大廳作客，頭上有驚嘆號的還有話沒說完。',
  '大廳南邊有一扇後門，外面是蘋果園。布蘭在門邊等你。',
  '夥伴會自己找敵人出手。帶牠清完越多房間，牠會的事就越多。',
  '想練某個首領，去後院摸牠的立石，輸了不會少掉什麼。',
  '布麗姬的聖焰可以把彈幕反彈回去。',
  '把敵人擊退到牆上會造成額外傷害。',
  '白毛紅耳的獵犬會先壓低身子再撲過來，看準時機側閃。',
  '銀枝是通往彼世的信物，也能喚醒沉睡的神器。',
  '巴羅爾的眼瞼一旦完全睜開，就別站在他的視線上。',
  '地刺、噴口與旋焰石敵我不分，把敵人引進去最省力。',
  '每一層的第四間是岔路：三扇門，三種不同的房間。',
  '每一層都住著兩個人。岔路上一定有一扇門通往其中一位。',
  '岔路上也一定有這一層限定的關卡：圓舞、奪牛、光的迴廊、龍的寢巢。',
  '守聖火的時候，先攔提水桶的。',
  '燈滅了就去打火盆，亮起來的時候旁邊的敵人會愣住。',
  '看見掛旗的，先打他。旗子一倒，其他的就散了。',
  '龍打呼的時候，聲響只算四分之一。',
  '把敵人引到裂開的石板上，等它塌。',
  '綠騎士還你那一斧的時候，站著別躲。',
  '受傷太重時，岔路上一定會有一扇通往聖泉的門。',
  '帶擊退的招式可以把敵人打進深淵，再厚的血也沒用。',
  '公牛和巨漢衝過頭會自己掉進深淵，站在對面等牠。',
  '發綠光的罐子會爆炸，敵人圍上來時先打它。',
  '中途離開沒關係，下次可以從同一間房的門口繼續。'
];
