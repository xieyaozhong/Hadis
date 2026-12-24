'use strict';
/* ===== 誓禁（蓋許）與預言之書 =====
 * 誓禁：第一次逃脫後解鎖。每條禁制有幾級，所有等級加起來就是「禁制值」：
 *   禁制值越高，歐甘石掉得越多（每點 +15%），逃脫時另外加賞。
 * 預言之書：莫伊拉寫下的二十多件事。做到了就會應驗，回主選單翻書領賞。 */

const GEASA = [
  { id: 'hide', name: '鐵膚之誓', max: 3, desc: l => `敵人生命 +${15 * l}%` },
  { id: 'fang', name: '利牙之誓', max: 3, desc: l => `敵人傷害 +${15 * l}%` },
  { id: 'horde', name: '群狼之誓', max: 3, desc: l => `每一波多來約 ${l} 名敵人` },
  { id: 'swift', name: '疾風之誓', max: 2, desc: l => `敵人移動速度 +${10 * l}%` },
  { id: 'elite', name: '勇者之誓', max: 2, desc: l => `菁英與小首領生命 +${30 * l}%，菁英房更常出現` },
  { id: 'boss', name: '王者之誓', max: 3, desc: l => `首領生命 +${15 * l}%、傷害 +${10 * l}%` },
  { id: 'hunger', name: '空釜之誓', max: 3, desc: l => `所有回復 −${20 * l}%` },
  { id: 'miser', name: '普卡之誓', max: 2, desc: l => `普卡的商品貴 ${30 * l}%` },
  { id: 'frail', name: '薄命之誓', max: 2, desc: l => `生命上限 −${10 * l}%` },
  { id: 'stingy', name: '吝神之誓', max: 1, desc: () => '神族的祝福只給兩個選項' }
];
const GEIS_BY = {}; for (const g of GEASA) GEIS_BY[g.id] = g;
function geisTotal(o) { let n = 0; for (const k in o || {}) n += o[k] || 0; return n; }
function gv(id) { const r = G.run; return r && r.geis ? r.geis[id] || 0 : 0; }
function fixGeasa() {                                        // 舊存檔只有一個禁制數字：平均拆成鐵膚與利牙
  if (SAVE.geis) return; SAVE.geis = {}; let h = SAVE.heat || 0;
  for (const id of ['hide', 'fang', 'horde', 'boss', 'hide', 'fang', 'horde', 'boss', 'hide', 'fang']) { if (h <= 0) break; if ((SAVE.geis[id] || 0) < GEIS_BY[id].max) { SAVE.geis[id] = (SAVE.geis[id] || 0) + 1; h--; } }
  SAVE.heat = geisTotal(SAVE.geis); saveGame();
}
/* 敵人生成時套用：速度、菁英血量 */
function geisEnemy(e, o) {
  const sw = gv('swift'); if (sw) e.speed *= 1 + 0.1 * sw;
  const el = gv('elite'); if (el && (o.elite || o.mini)) { const k = 1 + 0.3 * el; e.hp *= k; e.maxHp *= k; if (e.armor) { e.armor *= k; e.maxArmor *= k; } }
}

/* ===== 預言之書 ===== */
const FATES = [
  { id: 'first', name: '第一次逃脫', text: '「霧會為你散開一次。」', need: () => [SAVE.stats.wins, 1], reward: { keys: 2 } },
  { id: 'deaths', name: '十碗粥', text: '「你會在大釜旁醒來十次，而且不會習慣。」', need: () => [Story.st().deaths, 10], reward: { dark: 40 } },
  { id: 'kills', name: '千名亡魂', text: '「你的劍會讓一千個影子回到土裡。」', need: () => [SAVE.stats.kills, 1000], reward: { dark: 60 } },
  { id: 'gate1', name: '第一道門的守衛', text: '「無頭騎士與仙丘的女王，都會倒在你面前。」', need: () => fk(['dullahan', 'queen']), reward: { dark: 40 } },
  { id: 'gate2', name: '俯伏之原的三個影子', text: '「偶像、火龍與外鄉的老王，都會記得你的名字。」', need: () => fk(['crom', 'dragon', 'beowulf']), reward: { rune: 2 } },
  { id: 'gate3', name: '塔頂的兩個人', text: '「邪眼的王與預言的王后，都會為你闔眼。」', need: () => fk(['balor', 'cethlenn']), reward: { keys: 2 } },
  { id: 'gate4', name: '龍眠之淵的六條龍', text: '「紅的白的、帶角的、打雷的、吞牛的，還有那個孩子——牠們都會記得你。」', need: () => fk(['beithir', 'ramhorn', 'oilliph', 'ddraig', 'caoranach', 'meiche']), reward: { rune: 3 } },
  { id: 'weapons', name: '五種武器', text: '「劍、弓、矛、拳、盾——每一種都會帶你回到岸邊。」', need: () => [WEAPON_ORDER.filter(w => fc('win_' + w)).length, 5], reward: { keys: 3 } },
  { id: 'minis', name: '十六名小首領', text: '「菁英房裡的十六個名字，你會一個一個劃掉。」', need: () => [Object.keys(fs().minis).filter(k => MINIS.some(l => l.some(m => m.id === k))).length, 16], reward: { dark: 80 } },
  { id: 'events', name: '彼世的奇事', text: '「野獵、星墜、仙女環……八件怪事，你都會遇上。」', need: () => [Object.keys(EVENTS).filter(k => fc('ev_' + k)).length, 8], reward: { dark: 50 } },
  { id: 'mimic', name: '咬人的寶箱', text: '「有一只寶箱會對你張嘴。你會讓它閉上。」', need: () => [fc('mimic'), 1], reward: { rune: 1 } },
  { id: 'lepre', name: '三罐黃金', text: '「你會抓到三次那個抱著金罐的小矮人。」', need: () => [fc('lepre'), 3], reward: { dark: 40 } },
  { id: 'riddle', name: '石碑的五個謎', text: '「奧格姆石碑會問你五次。你會答對五次。」', need: () => [fc('riddle'), 5], reward: { keys: 1 } },
  { id: 'trials', name: '英雄之石', text: '「堅守、疾戰、無瑕——三塊立石都會替你作證。」', need: () => [['survive', 'blitz', 'flawless'].filter(k => fc('trial_' + k)).length, 3], reward: { rune: 2 } },
  { id: 'gauntlet', name: '毫髮無傷', text: '「你會走過整條機關長廊，連衣角都沒有燒到。」', need: () => [fc('gauntlet'), 1], reward: { rune: 1 } },
  { id: 'rift', name: '光的裂縫', text: '「地上會裂開一道光。你會付出血，走進去。」', need: () => [fc('rift'), 1], reward: { dark: 30 } },
  { id: 'pitfall', name: '深不見底', text: '「有十個影子會從崖邊掉下去。推他們的人是你。」', need: () => [fc('pitfall'), 10], reward: { dark: 40 } },
  { id: 'vault', name: '一個不剩', text: '「拉布列康會站在空空的寶庫裡，罵你罵上一整夜。」', need: () => [fc('vault'), 1], reward: { rune: 1 } },
  { id: 'lamps', name: '四盞魂燈', text: '「你會替迷路的人點亮四盞燈。」', need: () => [fc('trial_lamps'), 1], reward: { dark: 30 } },
  { id: 'pots', name: '賠不起的陶罐', text: '「兩百個陶罐會碎在你腳邊。別問我為什麼數得這麼清楚。」', need: () => [fc('pots'), 200], reward: { keys: 1 } },
  { id: 'quests', name: '六種打法', text: '「巢穴、聖火、潮水、黑暗、旗子、長路——六種仗，你都會打贏。」', need: () => [Object.keys(QUESTS).filter(k => fc('q_' + k)).length, 6], reward: { rune: 2 } },
  { id: 'dance', name: '一步都沒錯', text: '「你會跟妖精跳完三支舞，一塊石頭都沒踩錯。」', need: () => [fc('dance'), 1], reward: { dark: 40 } },
  { id: 'cattle', name: '三隻小牛', text: '「庫林當年沒帶回來的那三隻，你會替他帶回來。」', need: () => [fc('cattle'), 1], reward: { keys: 1 } },
  { id: 'mirrors', name: '一氣呵成', text: '「光會轉四次彎。你一次都不會多轉。」', need: () => [fc('mirrors'), 1], reward: { dark: 40 } },
  { id: 'hoard', name: '一枚都不留', text: '「龍醒來的時候，會發現肚子底下是涼的。」', need: () => [fc('hoard'), 1], reward: { rune: 2 } },
  { id: 'axe', name: '一斧還一斧', text: '「綠色的巨人會來要回他的那一斧。你不會躲。」', need: () => [fc('axe'), 1], reward: { rune: 1 } },
  { id: 'provoke', name: '翻臉的旅伴', text: '「你會對三個不該動手的人拔劍。我也在裡面。」', need: () => [fc('provoke'), 3], reward: { keys: 1 } },
  { id: 'wanderers', name: '路上的人', text: '「每一層都住著兩個人，再加上那個遊俠——你都會遇見。我也算一個。」', need: () => [WANDERERS.concat('ranger').filter(k => Story.st().met[k]).length, 9], reward: { dark: 30 } },
  { id: 'bond1', name: '神的心事', text: '「會有一位神，把祂最重的事說給你聽。」', need: () => [Object.keys(GODS).filter(k => BONDS[k] && Bonds.done(k)).length, 1], reward: { keys: 1 } },
  { id: 'bond7', name: '七位神的心事', text: '「十三位神裡，會有七位在你面前放下架子。」', need: () => [Object.keys(GODS).filter(k => BONDS[k] && Bonds.done(k)).length, 7], reward: { dark: 120 } },
  { id: 'gods13', name: '十三位神', text: '「天上地下的十三位神，你會一位一位見過。」', need: () => [Object.keys(GODS).filter(k => Story.st().met[k]).length, 13], reward: { keys: 2 } },
  { id: 'duo', name: '四隻手', text: '「會有兩位神，同時把手放在你肩上。」', need: () => [DUOS.some(d => fc('duo_' + d.id)) ? 1 : 0, 1], reward: { rune: 1 } },
  { id: 'duo6', name: '六雙手', text: '「十二種牽手的方式，你會學會六種。」', need: () => [DUOS.filter(d => fc('duo_' + d.id)).length, 6], reward: { dark: 80 } },
  { id: 'tales', name: '八段旅程', text: '「住在霧裡的八個人，都會把故事講完。」', need: () => [WANDERERS.filter(k => Bonds.done(k)).length, 8], reward: { rune: 3 } },
  { id: 'milk', name: '兩碗牛奶', text: '「你會知道那個遊俠在等誰。」', need: () => [Bonds.done('ranger') ? 1 : 0, 1], reward: { rune: 2 } },
  { id: 'gifts', name: '五份禮物', text: '「你會把五塊符石丟進釜火，送給五個人。」', need: () => [runeTotal(SAVE.gifts), 5], reward: { dark: 50 } },
  { id: 'deep', name: '敵人的真心話', text: '「打倒同一個敵人三次，他會對你說真話。」', need: () => [Object.keys(BOSS_DEEP).filter(k => Story.seen('deep_' + k)).length, 1], reward: { rune: 1 } },
  { id: 'rich', name: '普卡的大客戶', text: '「有一輪，你的錢袋會重到裝不下三百枚環幣。」', need: () => [fc('rich'), 1], reward: { rune: 1 } },
  { id: 'geis5', name: '五條禁制', text: '「你會背著五條禁制走出霧。」', need: () => [fc('geisWin'), 5], reward: { keys: 2 } },
  { id: 'geis12', name: '十二條禁制', text: '「你會背著十二條禁制走出霧。連我都沒想到。」', need: () => [fc('geisWin'), 12], reward: { dark: 150 } },
  { id: 'pets3', name: '後院熱鬧起來', text: '「三隻小獸會把你的後院當成家。」', need: () => [PET_ORDER.filter(k => PET.has(k)).length, 3], reward: { dark: 40 } },
  { id: 'pet5', name: '同一個步子', text: '「有一隻小獸，會走到跟你一樣的步子。」', need: () => [Math.max(...PET_ORDER.map(k => PET.has(k) ? PET.lvFrom(PET.xpOf(k)) : 0)), 5], reward: { rune: 2 } },
  { id: 'pets6', name: '六個窩都有人', text: '「連龍都會在你的院子裡打瞌睡。」', need: () => [PET_ORDER.filter(k => PET.has(k)).length, 6], reward: { keys: 3 } },
  { id: 'stone7', name: '亮了一半的圈子', text: '「十三塊石頭，會有七塊記得你。」', need: () => [stonesLit().length, 7], reward: { dark: 60 } },
  { id: 'stone13', name: '十三塊石頭', text: '「整個圈子都會亮起來，像有人點了一圈蠟燭。」', need: () => [stonesLit().length, 13], reward: { keys: 4 } },
  { id: 'gold5', name: '鑲金邊的回憶', text: '「有五段回憶，你會重來一次，而且幾乎毫髮無傷。」', need: () => [fc('memoGold'), 5], reward: { rune: 2 } },
  { id: 'chain5', name: '一個接一個', text: '「你會在火旁邊，連贏五個老朋友。」', need: () => [fc('memoChain'), 5], reward: { dark: 80 } },
  { id: 'chain13', name: '整圈的火', text: '「從第一塊石頭打到最後一塊。火不會熄，你也不會。」', need: () => [fc('memoChain'), 13], reward: { keys: 5 } },
  { id: 'true', name: '不再合上的霧', text: '「金環會碎。這一次，霧不會再合上。」', need: () => [Story.seen('trueEnd') ? 1 : 0, 1], reward: { keys: 3 } }
];
function fs() { const f = SAVE.fate || (SAVE.fate = {}); f.c = f.c || {}; f.done = f.done || {}; f.got = f.got || {}; f.minis = f.minis || {}; return f; }
function fc(k) { return fs().c[k] || 0; }
function fk(ids) { const k = Story.st().kills; return [ids.filter(i => k[i]).length, ids.length]; }
function fateAdd(k, n = 1) { if (window.BT) return; fs().c[k] = (fs().c[k] || 0) + n; fateCheck(); }
function fateMax(k, v) { if (window.BT) return; const f = fs(); if (v > (f.c[k] || 0)) { f.c[k] = v; fateCheck(); } }
function fateSet(k) { if (window.BT || fs().c[k]) return; fs().c[k] = 1; fateCheck(); }
function fateMini(id) { if (window.BT) return; const f = fs(); if (!f.minis[id]) { f.minis[id] = 1; fateCheck(); } }
/* 檢查有沒有新應驗的預言：遊戲中跳提示，主選單亮小點 */
function fateCheck() {
  if (window.BT) return; const f = fs(); let any = false;
  for (const p of FATES) { if (f.done[p.id]) continue; const [a, b] = p.need(); if (a >= b) { f.done[p.id] = true; any = true; if (G.state === 'play') after(0.6, () => { notice('預言應驗：' + p.name, '#c9a8ff'); Sfx.play('boon'); }); } }
  saveGame(); return any;
}
function fateUnclaimed() { const f = fs(); return FATES.filter(p => f.done[p.id] && !f.got[p.id]).length; }
function fateRewardText(r) { return [r.dark ? r.dark + ' 歐甘石' : '', r.keys ? r.keys + ' 銀枝' : '', r.rune ? r.rune + ' 塊盧恩符石' : ''].filter(Boolean).join('＋'); }
function fateClaim(id) {
  const f = fs(), p = FATES.find(x => x.id === id); if (!p || !f.done[id] || f.got[id]) return null;
  f.got[id] = true; const r = p.reward, runes = [];
  if (r.dark) SAVE.dark += r.dark; if (r.keys) SAVE.keys += r.keys;
  for (let i = 0; i < (r.rune || 0); i++) { const k = wantedRune(); SAVE.rune[k] = (SAVE.rune[k] || 0) + 1; runes.push(k); }
  saveGame(); return runes;
}
