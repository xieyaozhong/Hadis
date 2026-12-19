'use strict';
/* ===== HADIS 冥途 — 遊戲資料 ===== */

const BIOMES = [
  { name: '幽獄', sub: '亡者低語之牢', music: 'b0',
    pal: { void0: '#040a0b', void1: '#0d2420', floor: '#27383a', tileA: '#30464a', tileB: '#2a3d41', grout: '#152124', wall0: '#3d5258', wall1: '#182327', trim: '#6fd3b8', glow: '#58e0b0', ember: '#7dffd0' } },
  { name: '熔原', sub: '烈焰與白骨的荒野', music: 'b1',
    pal: { void0: '#120403', void1: '#481307', floor: '#3a2a25', tileA: '#4b352d', tileB: '#402d27', grout: '#1c100c', wall0: '#5e3e30', wall1: '#24120d', trim: '#ff8a3c', glow: '#ff6a1a', ember: '#ffb066' } },
  { name: '樂土', sub: '英靈長眠的金色原野', music: 'b2',
    pal: { void0: '#060918', void1: '#18265a', floor: '#373e68', tileA: '#464e80', tileB: '#3c4472', grout: '#1a1f40', wall0: '#5a64a0', wall1: '#232952', trim: '#ffd76a', glow: '#9fb4ff', ember: '#ffe9a8' } }
];
const ROOMS_PER_BIOME = 7;

const GODS = {
  zeus: { name: '宙斯', title: '雷霆之主', color: '#ffe066', quote: '讓雷霆為你開路吧，小小的亡魂。' },
  poseidon: { name: '波塞頓', title: '怒濤之主', color: '#4fc3f7', quote: '借你一片海，把他們全部沖走！' },
  ares: { name: '阿瑞斯', title: '戰爭之主', color: '#ff5a5a', quote: '鮮血與榮耀，我都替你備好了。' },
  artemis: { name: '阿提米絲', title: '狩獵女神', color: '#a5e86b', quote: '瞄準要害，一箭就夠。' },
  athena: { name: '雅典娜', title: '智慧女神', color: '#f3dca0', quote: '最好的攻擊，是不被擊中。' },
  demeter: { name: '狄蜜特', title: '寒冬女神', color: '#b8ecff', quote: '讓冬天替你說話。' },
  hermes: { name: '荷米斯', title: '疾行之神', color: '#ffb347', quote: '快點快點，我可沒空等你！' }
};
const MAIN_GODS = ['zeus', 'poseidon', 'ares', 'artemis', 'athena', 'demeter'];
const SLOT_NAME = { attack: '攻擊', special: '特技', dash: '衝刺', cast: '施法', passive: '被動' };
const RARITY = [
  { name: '普通', mult: 1, cls: 'r0' }, { name: '稀有', mult: 1.35, cls: 'r1' }, { name: '史詩', mult: 1.8, cls: 'r2' }
];

/* base：基礎數值；int：取整數；fixed：不受稀有度／等級影響 */
const BOONS = [
  // 宙斯
  { id: 'z_atk', god: 'zeus', slot: 'attack', name: '雷霆打擊', base: 10, desc: v => `攻擊命中時降下閃電，造成 <b>${v}</b> 傷害。` },
  { id: 'z_spc', god: 'zeus', slot: 'special', name: '雷鳴重擊', base: 24, desc: v => `特技命中時降下閃電，造成 <b>${v}</b> 傷害。` },
  { id: 'z_dash', god: 'zeus', slot: 'dash', name: '閃電衝刺', base: 14, desc: v => `衝刺時電擊周圍敵人，造成 <b>${v}</b> 傷害。` },
  { id: 'z_cast', god: 'zeus', slot: 'cast', name: '落雷術', base: 60, desc: v => `施法改為召喚落雷，對範圍內敵人造成 <b>${v}</b> 傷害。` },
  { id: 'z_chain', god: 'zeus', slot: 'passive', name: '連鎖閃電', base: 2, int: true, desc: v => `你的閃電會額外彈跳 <b>${v}</b> 次。` },
  { id: 'z_static', god: 'zeus', slot: 'passive', name: '靜電反擊', base: 30, desc: v => `受傷時電擊附近敵人，造成 <b>${v}</b> 傷害。` },
  // 波塞頓
  { id: 'p_atk', god: 'poseidon', slot: 'attack', name: '怒濤打擊', base: 30, desc: v => `攻擊傷害 <b>+${v}%</b>，並擊退敵人。` },
  { id: 'p_spc', god: 'poseidon', slot: 'special', name: '怒濤重擊', base: 50, desc: v => `特技傷害 <b>+${v}%</b>，並擊退敵人。` },
  { id: 'p_dash', god: 'poseidon', slot: 'dash', name: '浪湧衝刺', base: 25, desc: v => `衝刺撞上敵人時造成 <b>${v}</b> 傷害並擊退。` },
  { id: 'p_cast', god: 'poseidon', slot: 'cast', name: '洪流術', base: 55, desc: v => `施法改為身邊爆發水浪，造成 <b>${v}</b> 傷害並強力擊退。` },
  { id: 'p_slam', god: 'poseidon', slot: 'passive', name: '碎岩', base: 25, desc: v => `被擊退的敵人撞牆時額外受到 <b>${v}</b> 傷害。` },
  { id: 'p_wealth', god: 'poseidon', slot: 'passive', name: '海底寶藏', base: 30, desc: v => `金幣與暗晶的獲取量 <b>+${v}%</b>。` },
  // 阿瑞斯
  { id: 'a_atk', god: 'ares', slot: 'attack', name: '厄咒打擊', base: 22, desc: v => `攻擊施加厄咒，1 秒後爆發 <b>${v}</b> 傷害。` },
  { id: 'a_spc', god: 'ares', slot: 'special', name: '厄咒重擊', base: 45, desc: v => `特技施加厄咒，1 秒後爆發 <b>${v}</b> 傷害。` },
  { id: 'a_dash', god: 'ares', slot: 'dash', name: '刀刃衝刺', base: 8, desc: v => `衝刺起點留下刀刃裂隙，持續切割敵人，每次 <b>${v}</b> 傷害。` },
  { id: 'a_cast', god: 'ares', slot: 'cast', name: '刃渦術', base: 14, desc: v => `施法改為緩慢前進的刃渦，持續造成每次 <b>${v}</b> 傷害。` },
  { id: 'a_blood', god: 'ares', slot: 'passive', name: '嗜血', base: 2, desc: v => `每擊殺一名敵人，本房間傷害 <b>+${v}%</b>（最多 10 層）。` },
  { id: 'a_doom', god: 'ares', slot: 'passive', name: '厄咒加深', base: 40, desc: v => `厄咒傷害 <b>+${v}%</b>。` },
  // 阿提米絲
  { id: 'r_atk', god: 'artemis', slot: 'attack', name: '致命打擊', base: 18, desc: v => `攻擊有 <b>${v}%</b> 機率暴擊（2.5 倍傷害）。` },
  { id: 'r_spc', god: 'artemis', slot: 'special', name: '致命重擊', base: 22, desc: v => `特技傷害 +20%，並有 <b>${v}%</b> 機率暴擊。` },
  { id: 'r_dash', god: 'artemis', slot: 'dash', name: '獵手衝刺', base: 80, desc: v => `衝刺後 1.5 秒內，下一次攻擊傷害 <b>+${v}%</b>。` },
  { id: 'r_cast', god: 'artemis', slot: 'cast', name: '追獵箭', base: 65, desc: v => `施法改為自動追蹤的箭矢，造成 <b>${v}</b> 傷害。` },
  { id: 'r_crit', god: 'artemis', slot: 'passive', name: '弱點洞悉', base: 50, desc: v => `暴擊傷害倍率 <b>+${v}%</b>。` },
  { id: 'r_mark', god: 'artemis', slot: 'passive', name: '獵手本能', base: 5, desc: v => `所有傷害的暴擊率 <b>+${v}%</b>。` },
  // 雅典娜
  { id: 't_atk', god: 'athena', slot: 'attack', name: '神聖打擊', base: 25, desc: v => `攻擊傷害 <b>+${v}%</b>，並能反彈敵方彈幕。` },
  { id: 't_spc', god: 'athena', slot: 'special', name: '神聖重擊', base: 40, desc: v => `特技傷害 <b>+${v}%</b>，並能反彈敵方彈幕。` },
  { id: 't_dash', god: 'athena', slot: 'dash', name: '神聖衝刺', base: 12, desc: v => `衝刺能反彈彈幕，並對路徑上敵人造成 <b>${v}</b> 傷害。` },
  { id: 't_cast', god: 'athena', slot: 'cast', name: '聖矛術', base: 60, desc: v => `施法改為貫穿光矛，造成 <b>${v}</b> 傷害並反彈彈幕。` },
  { id: 't_guard', god: 'athena', slot: 'passive', name: '青銅之膚', base: 10, desc: v => `受到的傷害 <b>-${v}%</b>。` },
  { id: 't_defy', god: 'athena', slot: 'passive', name: '不屈', base: 1, fixed: true, desc: () => `立即獲得 <b>1</b> 次死亡抗拒。` },
  // 狄蜜特
  { id: 'd_atk', god: 'demeter', slot: 'attack', name: '霜寒打擊', base: 6, desc: v => `攻擊傷害 <b>+${v}</b>，並施加寒氣（每層緩速 5%）。` },
  { id: 'd_spc', god: 'demeter', slot: 'special', name: '霜寒重擊', base: 18, desc: v => `特技傷害 <b>+${v}</b>，並施加 2 層寒氣。` },
  { id: 'd_dash', god: 'demeter', slot: 'dash', name: '霜凍衝刺', base: 15, desc: v => `衝刺終點爆發冰霜，造成 <b>${v}</b> 傷害與 3 層寒氣。` },
  { id: 'd_cast', god: 'demeter', slot: 'cast', name: '冰晶術', base: 50, desc: v => `施法改為冰晶，炸裂造成 <b>${v}</b> 範圍傷害與 5 層寒氣。` },
  { id: 'd_winter', god: 'demeter', slot: 'passive', name: '凜冬', base: 15, desc: v => `帶有寒氣的敵人受到的傷害 <b>+${v}%</b>。` },
  { id: 'd_shatter', god: 'demeter', slot: 'passive', name: '霜爆', base: 60, desc: v => `寒氣疊滿 10 層時凍結並碎裂，造成 <b>${v}</b> 範圍傷害。` },
  // 荷米斯
  { id: 'h_speed', god: 'hermes', slot: 'passive', name: '疾風步', base: 15, desc: v => `移動速度 <b>+${v}%</b>。` },
  { id: 'h_haste', god: 'hermes', slot: 'passive', name: '迅捷之擊', base: 12, desc: v => `攻擊速度 <b>+${v}%</b>。` },
  { id: 'h_dash', god: 'hermes', slot: 'passive', name: '額外衝刺', base: 1, fixed: true, desc: () => `衝刺次數 <b>+1</b>。` },
  { id: 'h_dodge', god: 'hermes', slot: 'passive', name: '幻影', base: 10, desc: v => `有 <b>${v}%</b> 機率閃避任何傷害。` },
  { id: 'h_cast', god: 'hermes', slot: 'passive', name: '快速填裝', base: 40, desc: v => `施法充能速度 <b>+${v}%</b>。` },
  { id: 'h_gold', god: 'hermes', slot: 'passive', name: '順手牽羊', base: 15, desc: v => `每清空一個房間獲得 <b>${v}</b> 金幣。` }
];
const BOON_BY_ID = {}; BOONS.forEach(b => BOON_BY_ID[b.id] = b);

/* ===== 武器 ===== */
const WEAPONS = {
  sword: { name: '斷夜長劍', tag: '均衡的三連斬', cost: 0, color: '#ffd9a0',
    info: '攻擊：三連斬，終結技擊退敵人。特技：環形新星斬。',
    combo: [{ dmg: 20, arc: 2.0, range: 108, cd: 0.30, lunge: 150 }, { dmg: 20, arc: 2.0, range: 108, cd: 0.30, lunge: 150 }, { dmg: 34, arc: 2.6, range: 122, cd: 0.50, lunge: 260, kb: 320, final: true }],
    special: { dmg: 46, radius: 165, cd: 1.1 } },
  bow: { name: '逐星弓', tag: '遠距離連射', cost: 1, color: '#a5e86b',
    info: '攻擊：射出高速箭矢。特技：扇形齊射七箭。',
    combo: [{ dmg: 17, cd: 0.38, speed: 1000 }],
    special: { dmg: 10, count: 7, spread: 0.9, cd: 1.2 } },
  spear: { name: '貫魂槍', tag: '長距離突刺', cost: 3, color: '#9fd8ff',
    info: '攻擊：直線長突刺，終結技大範圍橫掃。特技：投出貫穿敵人的魂槍。',
    combo: [{ dmg: 24, line: true, range: 185, width: 52, cd: 0.36, lunge: 120 }, { dmg: 24, line: true, range: 185, width: 52, cd: 0.36, lunge: 120 }, { dmg: 36, arc: 2.4, range: 150, cd: 0.52, lunge: 160, kb: 260, final: true }],
    special: { dmg: 38, cd: 1.4, speed: 880 } },
  fists: { name: '碎岩拳套', tag: '極速近身連打', cost: 5, color: '#ffb347',
    info: '攻擊：五連速拳。特技：向前突進的升龍拳。',
    combo: [{ dmg: 11, arc: 1.7, range: 82, cd: 0.15, lunge: 110 }, { dmg: 11, arc: 1.7, range: 82, cd: 0.15, lunge: 110 }, { dmg: 11, arc: 1.7, range: 82, cd: 0.15, lunge: 110 }, { dmg: 11, arc: 1.7, range: 82, cd: 0.15, lunge: 110 }, { dmg: 22, arc: 2.0, range: 92, cd: 0.34, lunge: 200, kb: 240, final: true }],
    special: { dmg: 44, arc: 2.4, range: 108, cd: 1.0, lunge: 560 } }
};
const WEAPON_ORDER = ['sword', 'bow', 'spear', 'fists'];

const HAMMERS = {
  sword: [
    { id: 'wide', name: '巨弧刀鋒', desc: '攻擊範圍與角度 +30%，傷害 +15%。' },
    { id: 'swift', name: '疾風連斬', desc: '攻擊速度 +30%。' },
    { id: 'leech', name: '噬魂之刃', desc: '連段終結技命中時回復 2 點生命。' },
    { id: 'big', name: '崩星', desc: '特技範圍 +40%，傷害 +60%。' }],
  bow: [
    { id: 'triple', name: '三叉箭', desc: '攻擊同時射出 3 支箭（每支 60% 傷害）。' },
    { id: 'pierce', name: '貫穿箭', desc: '箭矢穿透敵人，傷害 +20%。' },
    { id: 'swift', name: '速射', desc: '攻擊速度 +35%。' },
    { id: 'big', name: '爆裂齊射', desc: '特技箭矢數量 +4，傷害 +50%。' }],
  spear: [
    { id: 'wide', name: '長柄', desc: '攻擊範圍 +30%，傷害 +15%。' },
    { id: 'swift', name: '疾刺', desc: '攻擊速度 +30%。' },
    { id: 'big', name: '巨魂槍', desc: '特技投槍傷害 +80%，體積加倍。' },
    { id: 'leech', name: '汲魂', desc: '連段終結技命中時回復 2 點生命。' }],
  fists: [
    { id: 'heavy', name: '重拳', desc: '攻擊傷害 +35%。' },
    { id: 'swift', name: '殘影連打', desc: '攻擊速度 +25%。' },
    { id: 'big', name: '震地', desc: '特技範圍 +50%，傷害 +50%。' },
    { id: 'leech', name: '吸魂拳', desc: '連段終結技命中時回復 2 點生命。' }]
};

/* ===== 敵人 ===== */
const ENEMIES = {
  wretch: { name: '幽魂卒', ai: 'melee', hp: 62, speed: 150, r: 19, dmg: 7, range: 78, windup: 0.5, recover: 0.7, cost: 1, gold: 3 },
  skull: { name: '焰骷髏', ai: 'swarm', hp: 30, speed: 190, r: 14, dmg: 5, recover: 0.9, cost: 0.6, gold: 2, fly: true },
  archer: { name: '骨弓手', ai: 'ranged', hp: 50, speed: 120, r: 17, dmg: 6, keep: 380, windup: 0.6, projSpeed: 440, cd: [1.2, 2.2], cost: 1.5, gold: 4 },
  bomber: { name: '爆彈鬼', ai: 'lobber', hp: 70, speed: 105, r: 21, dmg: 10, keep: 330, blast: 92, cd: [1.6, 2.6], cost: 1.5, gold: 4 },
  brute: { name: '重甲獄卒', ai: 'charger', hp: 170, speed: 95, r: 27, dmg: 12, windup: 0.75, recover: 1.0, chargeLen: 480, chargeSpeed: 760, cost: 2.5, gold: 7, heavy: true },
  witch: { name: '咒魂師', ai: 'caster', hp: 85, speed: 110, r: 18, dmg: 6, keep: 400, windup: 0.7, cd: [1.6, 2.6], cost: 2.5, gold: 6, fly: true },
  assassin: { name: '影刃', ai: 'blink', hp: 80, speed: 170, r: 17, dmg: 11, keep: 300, recover: 0.8, cd: [1.4, 2.4], cost: 2.5, gold: 6 },
  crystal: { name: '魂晶', ai: 'beam', hp: 95, speed: 0, r: 20, dmg: 12, windup: 1.1, cd: [1.4, 2.4], cost: 2, gold: 6, heavy: true, fly: true }
};
const BIOME_POOL = [
  ['wretch', 'wretch', 'skull', 'archer', 'bomber', 'brute'],
  ['wretch', 'skull', 'bomber', 'witch', 'brute', 'archer', 'bomber'],
  ['assassin', 'witch', 'archer', 'brute', 'crystal', 'wretch', 'skull']
];
const BOSSES = [
  { id: 'alastor', name: '阿拉斯托', title: '幽獄的刑鞭者', hp: 1600, r: 34, speed: 150 },
  { id: 'python', name: '皮同', title: '盤踞熔原的骸蛇', hp: 3200, r: 38, speed: 190 },
  { id: 'erebus', name: '厄瑞玻斯', title: '冥途盡頭的永暗', hp: 3600, r: 36, speed: 175 }
];

/* ===== 暗鏡（永久強化） ===== */
const MIRROR = [
  { id: 'hp', name: '堅韌之軀', max: 10, cost: l => 10 + l * 6, desc: l => `生命上限 +${5 * l}`, per: '每級 +5 生命上限' },
  { id: 'defy', name: '不死之志', max: 3, cost: l => [30, 110, 280][l], desc: l => `死亡抗拒 ${l} 次`, per: '倒下時以 50% 生命復活' },
  { id: 'dash', name: '疾影', max: 1, cost: () => 80, desc: l => `衝刺次數 +${l}`, per: '可連續衝刺兩次' },
  { id: 'back', name: '暗襲', max: 5, cost: l => 15 + l * 12, desc: l => `背刺傷害 +${12 * l}%`, per: '從背後攻擊每級 +12% 傷害' },
  { id: 'regen', name: '冥河之惠', max: 3, cost: l => [20, 55, 110][l], desc: l => `每清一房回復 ${2 * l} 生命`, per: '每級 +2 回復' },
  { id: 'gold', name: '亡者遺產', max: 3, cost: l => 20 + l * 20, desc: l => `開局金幣 +${40 * l}`, per: '每級 +40 開局金幣' },
  { id: 'luck', name: '神眷', max: 5, cost: l => 25 + l * 20, desc: l => `稀有祝福機率 +${6 * l}%`, per: '每級 +6% 稀有／史詩機率' },
  { id: 'cast', name: '魂泉', max: 1, cost: () => 60, desc: l => `施法充能上限 +${l}`, per: '施法充能 2 → 3' }
];

const REWARD_INFO = {
  boon: { name: '神祇祝福' }, pom: { name: '強化石榴', color: '#ff7aa8', icon: 'pom' }, hammer: { name: '匠神之鎚', color: '#ffb347', icon: 'hammer' },
  gold: { name: '冥幣', color: '#ffd76a', icon: 'gold' }, dark: { name: '暗晶', color: '#c08bff', icon: 'dark' }, heart: { name: '生命之心', color: '#ff5a6e', icon: 'heart' },
  key: { name: '冥鑰', color: '#9fd8ff', icon: 'key' }, shop: { name: '擺渡人的商舖', color: '#ffd76a', icon: 'shop' }, boss: { name: '首領', color: '#ff4a4a', icon: 'skull' },
  bossloot: { name: '首領的遺寶', color: '#c08bff', icon: 'dark' }, exit: { name: '通往下一層', color: '#ffffff', icon: 'door' }
};
function rewardColor(r) { return r.type === 'boon' ? GODS[r.god].color : REWARD_INFO[r.type].color; }
function rewardIcon(r) { return r.type === 'boon' ? r.god : REWARD_INFO[r.type].icon; }
function rewardName(r) { return (r.type === 'boon' ? GODS[r.god].name + '的祝福' : REWARD_INFO[r.type].name) + (r.elite ? '（菁英）' : ''); }

const TIPS = [
  '衝刺期間完全無敵，穿過攻擊比逃離攻擊更安全。',
  '紅色區域是敵人即將攻擊的範圍，看見就離開。',
  '同一位神的祝福彼此相乘，專精往往比雜學更強。',
  '菁英房間更危險，但祝福必定是稀有以上。',
  '暗晶在死後也會保留，拿去暗鏡換取永久強化吧。',
  '雅典娜的祝福可以把彈幕反彈回去。',
  '把敵人擊退到牆上會造成額外傷害。',
  '施法充能會隨時間恢復，別捨不得用。'
];
