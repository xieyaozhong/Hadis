'use strict';
/* ===== HADIS 彼世歸途 — 夥伴 =====
   住在後院的六隻小獸，一次帶一隻出門。牠們會跟著走、自己找敵人出手，敵人打不到牠們。
   - 默契：一起清完房間就會累積，也可以在後院餵食；五級，每一級多一樣本事（PETS[x].lv）
   - 出手走 PET 裡各自的 BRAIN；傷害走 damageEnemy，不觸發祝福、不算主角的連擊
   - 圖在 pxpet.js；後院在 yard.js */

const PET_XP = [0, 15, 40, 75, 120];                         // 累積到多少默契升到第幾級
const PET_MUL = [1, 1.18, 1.3, 1.42, 1.55];
const PETS = {
  bran: { name: '布蘭', title: '芬恩的獵犬', color: '#8fd8b0', trait: '撲咬、拖住敵人',
    info: '傳說裡芬恩最愛的兩隻獵犬之一：黃爪、黑脅、白腹，兩隻紅耳朵。',
    lv: ['撲上去咬住敵人，小怪會被拖住一下', '咬得更痛', '妹妹斯科蘭也來了，兩隻分頭咬', '長嚎：敵人聽見會嚇得停手，接下來 4 秒受到的傷害 +15%', '咬首領時架勢掉得更快；披上綠格子披巾'],
    need: () => true, hint: '' },
  star: { name: '小信', title: '布蘭雯的椋鳥', color: '#b89aff', trait: '打斷出手、標記敵人',
    info: '布蘭雯在揉麵槽邊養大的椋鳥，會說話，會送信。送完那一封之後，牠一直在找下一封。',
    lv: ['專挑正要出手的敵人啄眼睛，小怪會被打斷', '啄過的敵人 3 秒內受到的傷害 +10%', '椋鳥群：一大片椋鳥掃過戰場', '環幣多撿 15%', '椋鳥群多一倍；頭上戴著小金冠'],
    need: () => Object.keys(Story.st().met).filter(k => WANDERERS.includes(k) || k === 'ranger').length >= 3 || SAVE.stats.runs >= 6, hint: '在路上多認識幾個人，就會有信要送' },
  pig: { name: '明天', title: '馬納南吃不完的小豬', color: '#ffb0a8', trait: '滾過去撞飛敵人、挖東西',
    info: '海神馬納南的豬，今晚吃掉，明天早上又活過來。所以牠叫「明天」。',
    lv: ['縮成一團滾過去，把敵人撞飛', '清完房間有四成機會挖出東西：蘑菇、環幣、歐甘石', '會彈跳：一次撞三名敵人', '挖到東西的機會提高到六成半，偶爾挖出符石', '你快倒下的時候，牠會讓你吃一頓（每輪一次，回復 30% 生命；下一間房牠又活過來了）'],
    need: () => Story.st().deaths >= 5, hint: '餓著肚子醒來五次，馬納南會看不下去' },
  cat: { name: '火絨', title: '守著黃金的小貓', color: '#ffb35a', trait: '變成火箭貫穿一排敵人',
    info: '梅爾敦的船停過一座島，屋裡堆滿黃金，只有一隻小貓看守。偷拿的人，被牠變成的火箭穿過去，剩一堆灰。',
    lv: ['變成一支火箭，貫穿一整排敵人', '燒得更旺', '飛過的地方留下一道火', '出手快四分之一', '尾巴分成三條，一次射出三支'],
    need: () => fc('vault') > 0 || fc('rich') > 0 || fc('lepre') > 0, hint: '身上有過很多黃金的人，牠才會跟回來' },
  hind: { name: '薩布', title: '芬恩的白母鹿', color: '#ffc0d4', trait: '花圈纏住敵人、替你擋一下',
    info: '被黑德魯伊變成鹿的女子，詩人奧伊辛的母親。只有布蘭和斯科蘭認得出她。',
    lv: ['在你腳邊開出一圈花：踏進來的敵人會變慢、被刺傷', '花圈更大、刺得更痛', '花瓣繞著你轉，替你擋下一次傷害；30 秒後再聚起來', '站在花圈裡，每秒回復一點生命（每間房最多 4%）', '替你擋下致命的一擊（每輪一次）；額上長出金枝'],
    need: () => !!Story.st().kills.queen && PET.lvOf('bran') >= 2, hint: '打倒精靈女王之後，讓布蘭（二級）帶她回來' },
  dragon: { name: '彤雪', title: '紅白雙龍的孩子', color: '#ff8a8a', trait: '一口火、一口雪',
    info: '兩條龍打了兩千年，原來是在吵誰來孵蛋。左邊鼻孔冒火，右邊鼻孔飄雪。',
    lv: ['輪流吐火與吐雪：火會燒傷，雪會讓敵人變慢', '吐得更久', '長出力氣，會飛了：從空中掃過一整排', '火燒得更久、雪積得更厚', '長成小龍：收翅俯衝，冰火撞在一起炸成蒸汽'],
    need: () => !!Story.st().kills.ddraig, hint: '打倒紅白雙龍的人，會在後院撿到一顆蛋', egg: 3 }
};
const PET_ORDER = ['bran', 'star', 'pig', 'cat', 'hind', 'dragon'];

/* ---------- 牠們的故事：第一次見面、三級、五級 ---------- */
const PET_TALE = {
  bran: [
    [['narr', 'n', '後院的門邊坐著一隻狗。黑色的脅腹，黃色的爪子，兩隻紅得像秋葉的耳朵。', { pet: 'bran' }], ['cael', 'n', '……你是誰家的？'], ['narr', 'n', '牠站起來，把一根舊皮繩放在你腳邊，又坐了回去。', { pet: 'bran' }], ['dagda', 's', '（從屋裡喊）那是芬恩的布蘭！等牠主人等了一千年，今天早上才肯進門！'], ['cael', 's', '……我不是芬恩。'], ['narr', 'n', '布蘭搖了一下尾巴。牠知道。', { pet: 'bran', pose: 'bow' }]],
    [['narr', 'n', '布蘭今天不是自己坐在門邊。牠旁邊多了一隻白底紅斑的狗，坐姿一模一樣。', { pet: 'sceo' }], ['dagda', 's', '（從屋裡喊）斯科蘭！牠妹妹！鼻子比牠靈，脾氣比牠壞！'], ['cael', 's', '可是皮繩只有一根。'], ['narr', 'n', '兩隻狗各咬住一頭。', { pet: 'bran', pose: 'bow' }]],
    [['narr', 'n', '有一次，芬恩放獵犬去追一隻鹿。牠們追上了，卻沒有咬，圍著她跳舞。', { pet: 'bran' }], ['narr', 'n', '那隻鹿後來成了他的妻子。從那天起人們就說，布蘭聞得出誰其實是人。'], ['cael', 'n', '那你在我身上聞到什麼？'], ['narr', 'n', '布蘭把頭擱在你的膝蓋上，閉上眼睛。', { pet: 'bran', pose: 'happy' }]]
  ],
  star: [
    [['narr', 'n', '蘋果樹上停著一隻滿身星點的椋鳥，腳上綁著一封信。', { pet: 'star' }], ['narr', 'n', '「信。」牠說。字正腔圓。', { pet: 'star' }], ['cael', 'o', '你會說話？'], ['narr', 'n', '「布蘭雯教的。」椋鳥說，「三年。在揉麵的木槽邊上。」', { pet: 'star' }], ['cael', 'n', '這封信是給我的嗎？'], ['narr', 'n', '牠歪著頭看了你很久。「還沒寫完。」牠說，「我先跟著你。」', { pet: 'star', pose: 'fly' }]],
    [['narr', 'n', '椋鳥今天帶了朋友來。很多很多朋友。天暗了一下。', { pet: 'star', pose: 'fly' }], ['cael', 'a', '……這些，你全都認識？'], ['narr', 'n', '「同事。」牠說。', { pet: 'star' }]],
    [['narr', 'n', '椋鳥終於把腳上的信解下來，放在你手心。', { pet: 'star' }], ['narr', 'n', '紙上只有一行字，是用麵粉寫的，快要看不見了：「我在這裡。來接我。」'], ['cael', 'n', '……她哥哥來了嗎？'], ['narr', 'n', '「來了。」椋鳥說，「走過海來的。他太高大，沒有船載得動。」', { pet: 'star' }], ['cael', 's', '那就好。'], ['narr', 'n', '「所以送信很重要。」牠把空空的腳伸給你看，「下一封呢？」', { pet: 'star' }]]
  ],
  pig: [
    [['narr', 'n', '泥坑裡躺著一隻粉紅色的小豬，頭上插著兩片橡葉，睡得四腳朝天。', { pet: 'pig', pose: 'sleep' }], ['dagda', 's', '（從屋裡喊）馬納南送的！今晚吃了，明天早上又會活過來！一隻就夠了！'], ['cael', 'n', '……牠聽得見你說話。'], ['narr', 'n', '小豬睜開一隻眼睛，看看你，又看看廚房的方向，然後走到你背後，站好。', { pet: 'pig' }], ['cael', 's', '牠有名字嗎？'], ['dagda', 's', '馬納南叫牠「明天」！']],
    [['narr', 'n', '「明天」在地上拱了半天，挖出一顆橡實，推到你腳邊。', { pet: 'pig', pose: 'eat' }], ['cael', 's', '給我的？'], ['narr', 'n', '牠又挖了一顆，自己吃掉。然後把你的那顆也吃掉。', { pet: 'pig' }]],
    [['dagda', 'n', '（從門口探出頭）我跟馬納南說了，這一隻不吃了。'], ['cael', 'o', '你捨得？'], ['dagda', 's', '牠昨天睡在我鍋子旁邊，打呼。你知道多久沒有人在我廚房裡打呼了嗎？'], ['narr', 'n', '小豬頭上多了一頂金橡葉編的小冠。沒有人承認是誰編的。', { pet: 'pig', pose: 'happy' }]]
  ],
  cat: [
    [['narr', 'n', '一只舊箱子上蹲著一隻白色的小貓，尾巴尖端燒著一點火。箱子一點都沒有焦。', { pet: 'cat', pose: 'sit' }], ['narr', 'n', '有個故事說，梅爾敦的船停在一座島上，屋裡堆滿黃金，只有一隻小貓在柱子間跳來跳去。有人拿了一條金項圈——貓變成一支火箭穿過他，留下一堆灰。', { pet: 'cat', pose: 'arrow' }], ['cael', 'n', '……我沒有拿你的東西。'], ['narr', 'n', '小貓看看你腰間的錢袋，打了個呵欠，跳上你的肩膀，又跳下去。', { pet: 'cat' }], ['cael', 's', '那是借的。']],
    [['narr', 'n', '小貓把一條金項圈拖到你面前。', { pet: 'cat', pose: 'eat' }], ['cael', 'a', '我不拿。'], ['narr', 'n', '牠把頭伸進去，抬起下巴，等你替牠扣上。', { pet: 'cat', pose: 'sit' }]],
    [['narr', 'n', '牠的尾巴今天有三條。你數了兩次。', { pet: 'cat' }], ['cael', 'n', '一條是你的，一條是火的。還有一條呢？'], ['narr', 'n', '小貓看了你一眼，好像你問了一個很笨的問題，然後在箱子上睡著了。那是牠頭一次背對著金子。', { pet: 'cat', pose: 'sleep' }]]
  ],
  hind: [
    [['narr', 'n', '布蘭跟一隻白色的母鹿並肩走進後院。她走過的地方，草裡開出小小的花。', { pet: 'hind' }], ['cael', 'n', '布蘭沒有追她。'], ['narr', 'n', '布蘭圍著她轉了一圈，躺下來，把肚子露出來。牠只對一個人這樣。', { pet: 'bran', pose: 'bow' }], ['dagda', 'n', '（走到門口，聲音變小了）……薩布。'], ['dagda', 'n', '黑德魯伊把她變成了鹿。芬恩找了七年，每一座山都找過。'], ['cael', 'n', '她聽得懂嗎？'], ['narr', 'n', '母鹿走過來，用鼻尖碰了碰你的手。', { pet: 'hind' }]],
    [['narr', 'n', '薩布今天站在池子邊，看著水裡的自己。有那麼一瞬間，水裡映出來的不是鹿。', { pet: 'hind' }], ['cael', 'n', '……我看見了。'], ['narr', 'n', '她低下頭，把一圈花掛在你的劍柄上。', { pet: 'hind', pose: 'happy' }]],
    [['narr', 'n', '她的額頭上長出兩枝細細的金枝，枝上開著粉紅色的花。', { pet: 'hind' }], ['dagda', 's', '她兒子奧伊辛後來成了詩人。那個名字的意思是「小鹿」。'], ['cael', 'n', '芬恩後來找到她了嗎？'], ['dagda', 'n', '沒有。'], ['dagda', 's', '可是他的狗找到你了，她就跟著來了。你想想看這件事。']]
  ],
  dragon: [
    [['narr', 'n', '蛋殼裂了。先伸出來的是一片紅色的翅膀，然後是一片白色的。', { pet: 'dragon' }], ['narr', 'n', '牠打了一個噴嚏——左邊鼻孔冒火，右邊鼻孔飄雪。', { pet: 'dragon', pose: 'breath' }], ['cael', 's', '紅的，白的……彤雪。就叫你彤雪。'], ['narr', 'n', '牠咬住你的手指，不肯放。', { pet: 'dragon', pose: 'happy' }]],
    [['narr', 'n', '彤雪今天從蘋果樹上跳下來。掉下來。再跳。到了第七次，牠沒有掉。', { pet: 'dragon', pose: 'fly' }], ['cael', 's', '翅膀是用來飛的，不是用來滑的。'], ['narr', 'n', '牠在你頭上繞了三圈，然後撞到了門框。', { pet: 'dragon', pose: 'happy' }]],
    [['narr', 'n', '牠已經比你高了，還是想睡在你腳邊。', { pet: 'dragon', pose: 'sleep' }], ['cael', 'n', '你爸媽打了兩千年。'], ['narr', 'n', '彤雪抬起頭，鼻孔裡冒出一縷白煙——火跟雪混在一起，就只是暖暖的霧。', { pet: 'dragon' }], ['cael', 's', '……嗯。這樣就好。']]
  ],
  egg: [['narr', 'n', '石頭堆成的窩裡放著一顆蛋，一半紅，一半白。摸起來一邊燙，一邊冰。', { pet: 'egg' }], ['cael', 'o', '這是……那兩條龍的？'], ['dagda', 's', '（從屋裡喊）打了兩千年！原來是在吵誰來孵蛋！'], ['cael', 'n', '牠什麼時候會出來？'], ['dagda', 's', '你多出去走幾趟，讓牠聽聽外面的聲音。龍只為了熱鬧出生。']]
};

const PET = (function () {
  const K = PX.K, R = Math.round, FL = Math.floor, P2 = (x, y, z) => [PX.ox + R(x * K), PX.oy + R(y * K) - R((z || 0) * K)], easeO = u => 1 - (1 - u) * (1 - u);
  let L = [], guests = [], swarm = null, ward = null, spare = 0, roomHeal = 0, dug = false, eaten = false;   // L：現在場上的夥伴（布蘭三級以後有兩隻）
  const hub = () => !!(G.room && G.room.hub);

  /* ================= 存檔與等級 ================= */
  const data = () => { const s = SAVE.pets || (SAVE.pets = {}); s.got = s.got || {}; if (s.on === undefined) s.on = null; return s; };
  const has = id => !!data().got[id] && !(PETS[id].egg && !data().got[id].born);
  const xpOf = id => (data().got[id] || {}).xp || 0, lvFrom = x => { let l = 1; while (l < 5 && x >= PET_XP[l]) l++; return l; };
  const lvOf = id => window.BT ? (window.BT.opt.petLv || 5) : has(id) ? lvFrom(xpOf(id)) : 0;
  const cur = () => window.BT ? window.BT.opt.pet || null : data().on && has(data().on) ? data().on : null;
  const prog = id => { const x = xpOf(id), l = lvFrom(x); return l >= 5 ? 1 : (x - PET_XP[l - 1]) / (PET_XP[l] - PET_XP[l - 1]); };
  /* 有沒有新的夥伴來：每次走進大廳或後院檢查一次。蛋要陪著出門幾趟才會孵出來 */
  function check() {
    if (window.BT) return []; const d = data(), out = []; for (const id of PET_ORDER) { if (d.got[id]) continue; let ok = false; try { ok = PETS[id].need(); } catch (e) { ok = false; } if (ok) { d.got[id] = { xp: 0, t: 0 }; if (PETS[id].egg) d.got[id].run0 = SAVE.stats.runs; out.push(id); } }
    const e = d.got.dragon; if (e && !e.born && e.told && SAVE.stats.runs - e.run0 >= PETS.dragon.egg) { e.born = true; out.push('dragon'); } if (out.length) saveGame(); return out;
  }
  /* 還沒打過招呼的新夥伴（後院會跳一次提示） */
  const fresh = () => PET_ORDER.filter(id => has(id) && !data().got[id].t && !data().got[id].nt);
  const eggLeft = () => { const e = data().got.dragon; return e && !e.born ? Math.max(0, PETS.dragon.egg - (SAVE.stats.runs - e.run0)) : 0; };
  /* 還有沒有想說的話：第一次見面、三級、五級 */
  const tale = id => { const g = data().got[id]; if (!g || !has(id)) return null; const t = g.t || 0, l = lvOf(id); return t === 0 ? 0 : t === 1 && l >= 3 ? 1 : t === 2 && l >= 5 ? 2 : null; };
  function gain(n, quiet) {
    const id = cur(), run = G.run; if (!id || window.BT) return; if (run && run.honey) n *= 2; if (run && !run.memo) run.petXp = (run.petXp || 0) + n; feedXp(id, n, quiet);
  }
  function feedXp(id, n, quiet) {
    const g = data().got[id]; if (!g) return 0; const a = lvFrom(g.xp); g.xp = Math.min(PET_XP[4], g.xp + n); const b = lvFrom(g.xp); if (b > a) { if (!quiet) { notice(`${PETS[id].name} 升到第 ${b} 級：${PETS[id].lv[b - 1].split(/[：，；（]/)[0]}`, PETS[id].color); Sfx.play('boon'); } if (hub() && G.room.yard) YARD.refresh(); for (const q of L.concat(guests)) if (q.id === id || id === 'bran' && q.id === 'sceo') { q.up = 1.4; q.lv = b; } if (id === 'bran' && b >= 3 && cur() === 'bran' && L.length && !L.some(q => q.id === 'sceo')) sister(); } return b - a;
  }
  const feedCost = 10, feedGain = 5;
  function feed(id) { if (!has(id) || SAVE.dark < feedCost || xpOf(id) >= PET_XP[4]) return false; SAVE.dark -= feedCost; feedXp(id, feedGain, true); saveGame(); return true; }
  function choose(id) { data().on = id || ''; saveGame(); if (hub()) { if (G.room.yard) YARD.refresh(); else enter(); } }
  function cry(id) { if (id === 'bran') Sfx.at('pant', null, 1); else if (id === 'cat') mew(1); else if (id === 'star') chirp(1, 4); else if (id === 'pig') Sfx.at('snort', null, 1); else if (id === 'hind') Sfx.at('fairy', null, 0.8); else Sfx.at('growl', null, 0.5); }

  /* ================= 上場 ================= */
  function mk(id, lv, o) { const P = G.P; return Object.assign({ id, lv, x: P.x - 40, y: P.y + 30, z: 0, vx: 0, vy: 0, face: 1, st: 'follow', t: 0, ph: rand(6), cd: rand(0.7, 1.4), sk: rand(4, 6), idle: 0, up: 0, side: 1, a: 1, spd: 0 }, o); }
  const flies = q => q.id === 'star' || q.id === 'dragon' && q.lv >= 3;
  function sister() { const b = L.find(q => q.id === 'bran'); if (b) L.push(mk('sceo', b.lv, { x: b.x - 30, y: b.y + 20, side: -1, cd: 1.6, k: 0.5 })); }
  /* 換房間、進大廳、換夥伴的時候重新擺 */
  function enter(id) {
    L = []; guests = []; swarm = null; ward = null; roomHeal = 0; dug = false; if (!PX.on || !G.P || !G.room) return; const c = id === undefined ? cur() : id; if (!c) return; if (G.run && G.run.pigDay === c + G.run.depth) { eaten = true; return; } eaten = false;
    const a = G.P.moveAng || 0, x = G.P.x - Math.cos(a) * 46 + Math.sin(a) * 26, y = G.P.y - Math.sin(a) * 46 - Math.cos(a) * 26; L.push(mk(c, lvOf(c), { x, y })); if (c === 'bran' && lvOf(c) >= 3) sister(); for (const q of L) { collide(q); if (flies(q)) q.z = 60; q.face = Math.cos(a) >= 0 ? 1 : -1; }
    if (c === 'hind' && lvOf(c) >= 3 && !hub() && G.run && !(G.run.wardCd > 0)) ward = { t: 0 }; warm(c, lvOf(c));
  }
  function warm(id, lv) { if (!PX.later) return; for (const k of id === 'bran' && lv >= 3 ? ['bran', 'sceo'] : [id]) for (const p of ['idle', 'run', 'sit', 'leap', 'bite', 'sleep', 'happy'].concat(id === 'cat' ? ['arrow', 'wind'] : id === 'pig' ? ['roll', 'eat', 'wind'] : id === 'dragon' ? ['breath', 'breathF', 'fly'] : id === 'star' ? ['fly', 'dive', 'perch'] : id === 'bran' ? ['howl', 'bow'] : [])) for (let f = 0; f < PETART.N[p]; f++) PX.later(() => { PETART.get(k, lv, p, f); }); }
  const collide = q => { q.r = 11; if (!G.room) return; const o = { x: q.x, y: q.y, r: 11 }, room = G.room; o.x = clamp(o.x, 16, room.W - 16); o.y = clamp(o.y, 16, room.H - 16); if (!flies(q)) for (const s of room.solids) { const dx = o.x - s.x, dy = o.y - s.y, d = Math.hypot(dx, dy), m = s.r + 11; if (d < m) { if (d < 0.01) o.x += m; else { o.x = s.x + dx / d * m; o.y = s.y + dy / d * m; } } } q.x = o.x; q.y = o.y; };

  /* ================= 找敵人與出手 ================= */
  const okay = e => !e.dead && (!e.passive || e.dummy && HALL.drill()) && e.state !== 'spawn' && !(e.inv > 0) && !e.hidden && !(e.alt > 70) && e.anim !== 'vanish';
  const foes = (r, from) => { const P = from || G.P; return G.enemies.filter(e => okay(e) && dist(e, P) < r + e.r && onScr(e, 10)); };
  const near = (list, q) => { let b = null, bd = 1e9; for (const e of list) { const d = dist(e, q); if (d < bd) { bd = d; b = e; } } return b; };
  /* 大型首領：找離自己最近的那一塊身體 */
  const body = (e, q) => { let b = null, bd = 1e9; for (const c of hitCircles(e)) { const d = Math.hypot(c.x - q.x, c.y - q.y) - c.r; if (d < bd) { bd = d; b = c; } } b = b || e; const a = Math.atan2(q.y - b.y, q.x - b.x), r = (b.r || e.r) + 12; return { x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r, a: a + Math.PI, cx: b.x, cy: b.y }; };
  const pw = () => { const r = G.run; return hub() || !r ? 1 : Math.pow([1, 1.5, 2.1, 2.5][r.biome] || 1, 0.92); };
  const power = q => PET_MUL[q.lv - 1] * pw() * (q.k || 1) * (G.run && G.run.honey ? 1.4 : 1);
  function strike(q, e, base, ang, o) {
    if (!okay(e)) return false; o = o || {}; const col = o.col || PETS[q.id] && PETS[q.id].color || PETS.bran.color, dmg = Math.max(1, base * power(q) * bonus(e)); if (!o.dot || !(e.pIm > G.t)) { impact(e, ang, !!o.big, col); e.pIm = G.t + 0.35; } damageEnemy(e, dmg, { color: col, ang, kb: o.kb || 0, slam: (o.kb || 0) > 300, dot: o.dot }); if (o.stun && !e.dead) stagger(e, o.stun); if (o.po && (e.boss || e.mini) && !e.dead) CL.poise(e, dmg * o.po, {}); if (o.chill && !e.dead) { e.chill = Math.min(10, (e.chill || 0) + o.chill); e.chillT = 5; } return true;
  }
  /* 被椋鳥啄過、被長嚎嚇到的敵人受到的傷害比較多（主角的攻擊也算，見 game.js 的 hitEnemy） */
  const bonus = e => 1 + (e.pMark > G.t ? 0.1 : 0) + (e.pFear > G.t ? 0.15 : 0);
  const chirp = (v, n) => { for (let i = 0; i < (n || 2); i++) { const f = 2100 + Math.random() * 900; Sfx.tone(f, 0.05, 'sine', 0.05 * v, (i & 1 ? -1 : 1) * 700, i * 0.07); } }, mew = v => { Sfx.tone(620, 0.12, 'triangle', 0.07 * v, 320); Sfx.tone(900, 0.16, 'triangle', 0.06 * v, -380, 0.11); };
  const go = (q, st, o) => { q.st = st; q.t = 0; Object.assign(q, o || {}); };
  /* 跳過去：T 秒、最高 h；落地時呼叫 fn */
  const leap = (q, x, y, T, h, fn, pose) => go(q, 'leap', { j: { x0: q.x, y0: q.y, z0: q.z, x1: x, y1: y, z1: 0, T, h, fn, pose }, face: x >= q.x ? 1 : -1 });

  /* 牙印：上下兩排白牙合起來 */
  const fangs = (x, y, z, col) => BFX.act({ x, y: y + 6, dur: 0.24, draw(c, k) { const [X, Y] = P2(x, y, z), g = R((1 - Math.min(1, k * 2.4)) * 8) + 1; c.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1; for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { const h = i === -2 || i === 2 ? 4 : 2 + (i & 1); c.fillStyle = '#ffffff'; for (let j = 0; j < h; j++) c.fillRect(X + i * 3 - (h - j > 2 ? 1 : 0), Y + s * (g + h - j), h - j > 2 ? 2 : 1, 1); } c.fillStyle = col; c.fillRect(X - 7, Y, 15, 1); c.globalAlpha = 1; } });
  const poof = (x, y, col, n) => { for (let i = 0; i < (n || 6); i++) { const a = rand(TAU); BFX.bit({ k: 'puff', x, y, z: rand(4, 26), vx: Math.cos(a) * rand(30, 90), vy: Math.sin(a) * rand(30, 90), vz: rand(10, 60), dr: 3, s: 5 + (i & 1) * 2, col, l: rand(0.3, 0.5) }); } };

  const BRAIN = {
    /* ---------- 布蘭與斯科蘭 ---------- */
    bran(q, F, dt) {
      if (q.id === 'bran' && q.lv >= 4 && q.sk <= 0 && F.length >= (F.some(e => e.boss || e.mini) ? 1 : 2)) { q.sk = 15; go(q, 'howl'); Sfx.at('howl', q, 0.85); return; }
      if (q.cd > 0 || !F.length) return; const o = L.find(p => p !== q && p.tg && !p.tg.dead), pool = o && F.length > 1 ? F.filter(e => e !== o.tg) : F, e = near(pool.filter(e => dist(e, q) < 470), G.P); if (!e) return;
      const b = body(e, q), d = Math.hypot(b.x - q.x, b.y - q.y); q.tg = e; q.cd = 1.7 + rand(-0.15, 0.2); Sfx.at('paw', q, 0.4); leap(q, b.x, b.y, clamp(d / 900, 0.16, 0.4), 22, () => { q.face = Math.cos(b.a) >= 0 ? 1 : -1; if (strike(q, e, 10, b.a, { stun: e.anim === 'windup' ? 0 : 0.42, po: q.lv >= 5 ? 2.6 : 0, col: q.id === 'sceo' ? '#ffc890' : undefined })) { Sfx.at('bite', q, 0.8); fangs(b.cx + (b.x - b.cx) * 0.7, b.cy + (b.y - b.cy) * 0.7, 26, q.id === 'sceo' ? '#ffb070' : '#8fd8b0'); } go(q, 'bite', { T: 0.3, bx: b.x, by: b.y }); });
    },
    /* ---------- 椋鳥 ---------- */
    star(q, F) {
      if (q.lv >= 3 && q.sk <= 0 && F.length) { q.sk = 14; murmur(q, F); }
      if (q.cd > 0 || !F.length) return; const W = F.filter(e => e.anim === 'windup' && !e.boss), e = near(W.length ? W : F, W.length ? G.P : q); if (!e) return; const b = body(e, q); q.cd = W.length ? 2.1 : 1.5; q.tg = e; q.face = b.x >= q.x ? 1 : -1; Sfx.at('feather', q, 0.35);
      go(q, 'dive', { j: { x0: q.x, y0: q.y, z0: q.z, x1: b.x, y1: b.y, z1: 34, T: clamp(Math.hypot(b.x - q.x, b.y - q.y) / 1100, 0.14, 0.34), h: 0, fn: () => { if (strike(q, e, 7, b.a, { stun: e.anim === 'windup' ? 0.45 : 0 })) { chirp(0.7, 1); if (q.lv >= 2) e.pMark = G.t + 3; for (let i = 0; i < 4; i++) BFX.bit({ k: 'petal', x: b.x, y: b.y, z: rand(20, 40), vx: rand(-90, 90), vy: rand(-60, 60), vz: rand(20, 90), g: 160, dr: 2, s: 1, col: pick(['#b89aff', '#7ac8a0', '#24305a']), l: rand(0.4, 0.7), p: rand(9) }); } go(q, 'follow'); } } });
    },
    /* ---------- 小豬 ---------- */
    pig(q, F) {
      if (q.cd > 0 || !F.length) return; const e = near(F.filter(e => dist(e, q) < 520), G.P); if (!e) return; q.cd = 2.5; q.tg = e; q.face = e.x >= q.x ? 1 : -1; go(q, 'wind', { T: 0.3, fn: () => { q.hit = new Set(); q.left = q.lv >= 3 ? 3 : 1; q.ra = angTo(q, q.tg && okay(q.tg) ? body(q.tg, q) : e); q.rd = 0; go(q, 'roll'); Sfx.at('roll', q, 0.6); } }); Sfx.at('snort', q, 0.7);
    },
    /* ---------- 小貓 ---------- */
    cat(q, F) {
      if (q.cd > 0 || !F.length) return; const e = near(F.filter(e => dist(e, q) < 460), G.P); if (!e) return; q.cd = q.lv >= 4 ? 2 : 2.6; q.tg = e; const b = body(e, q); q.face = b.x >= q.x ? 1 : -1;
      go(q, 'wind', { T: 0.26, fn: () => { const e2 = okay(e) ? e : near(foes(460), q); if (!e2) { go(q, 'follow'); return; } const c = body(e2, q), a = Math.atan2(c.cy - q.y, c.cx - q.x), n = q.lv >= 5 ? 3 : 1; q.fa = a; q.fd = 0; q.fl = Math.min(420, Math.hypot(c.cx - q.x, c.cy - q.y) + 120); q.hit = new Set(); q.sib = []; for (let i = 1; i < n; i++) q.sib.push({ off: i === 1 ? 0.3 : -0.3, hit: q.hit }); go(q, 'arrow', { x0: q.x, y0: q.y }); q.tr = 0; Sfx.at('fireball', q, 0.55); Sfx.at('hissbig', q, 0.3); } });
    },
    /* ---------- 白母鹿 ---------- */
    hind(q, F) { if (q.sk > 0 || !F.length || !foes(330).length) return; q.sk = 10; go(q, 'dance', { T: 0.5, fn: () => bloom(q) }); Sfx.at('fairy', q, 0.6); },
    /* ---------- 紅白雙龍的孩子 ---------- */
    dragon(q, F) {
      if (q.lv >= 5 && q.sk <= 0 && F.length) { const e = near(F, G.P), b = body(e, q); q.sk = 13; q.tg = e; Sfx.at('dragon', q, 0.7); go(q, 'soar', { T: 0.55, dx: b.cx, dy: b.cy }); return; }
      if (q.cd > 0 || !F.length) return; const e = near(F.filter(e => dist(e, q) < 480), G.P); if (!e) return; const b = body(e, q), d = Math.hypot(b.cx - q.x, b.cy - q.y), air = flies(q), want = air ? 150 : 100; q.tg = e; q.ice = !q.ice; q.cd = 2.5;
      const st = () => { q.face = (okay(e) ? e.x : b.cx) >= q.x ? 1 : -1; go(q, 'breath', { T: (q.lv >= 2 ? 0.72 : 0.54), tk: 0, ba: angTo(q, okay(e) ? body(e, q) : { x: b.cx, y: b.cy }) }); Sfx.at(q.ice ? 'glass' : 'flame', q, 0.45); Sfx.at('breath', q, 0.5); };
      if (d > want + 40) { const u = (d - want) / d, x = lerp(q.x, b.cx, u), y = lerp(q.y, b.cy, u); if (air) go(q, 'glide', { j: { x0: q.x, y0: q.y, z0: q.z, x1: x, y1: y, z1: 62, T: clamp(d / 1000, 0.14, 0.4), h: 0, fn: st } }); else leap(q, x, y, clamp(d / 900, 0.16, 0.36), 20, st); q.face = b.cx >= q.x ? 1 : -1; } else st();
    }
  };
  BRAIN.sceo = BRAIN.bran;

  /* 椋鳥群：一大片黑點從畫面外流過來，在敵人身上打一個轉再流走 */
  function murmur(q, F) {
    const e = near(F, G.P), b = body(e, G.P), a = Math.random() < 0.5 ? 0 : Math.PI, n = q.lv >= 5 ? 130 : 78, w = G.vw / G.Z * 0.5 + 120; swarm = { t: 0, T: q.lv >= 5 ? 2.6 : 2, x0: G.P.x - Math.cos(a) * w, y0: b.cy - 90, x1: G.P.x + Math.cos(a) * w, y1: b.cy - 60, cx: b.cx, cy: b.cy, e, tk: 0, q, R: q.lv >= 5 ? 96 : 76, dir: a ? 1 : -1, B: Array.from({ length: n }, (_, i) => { const s = (i + Math.random()) / n, w = 7 + 15 * Math.sin(s * Math.PI), a = rand(TAU), r = Math.sqrt(Math.random()) * w; return { s, x: Math.cos(a) * r * 1.3, y: Math.sin(a) * r * 0.7, z: rand(-12, 12), f: rand(4) }; }) }; Sfx.at('flutter', q, 0.9); chirp(1, 4); Sfx.at('gust', q, 0.4);
  }
  function swarmAt(S, u) { const k = clamp(u, 0, 1), i = k < 0.36 ? easeO(k / 0.36) : k < 0.68 ? 1 : 1, o = k > 0.68 ? (k - 0.68) / 0.32 : 0; return o ? [lerp(S.cx, S.x1, o * o), lerp(S.cy, S.y1, o)] : [lerp(S.x0, S.cx, i), lerp(S.y0, S.cy, i)]; }
  function swarmStep(dt) {
    const S = swarm; if (!S) return; S.t += dt; if (S.t > S.T + 0.3) { swarm = null; return; } if (okay(S.e)) { const b = body(S.e, G.P); S.cx = lerp(S.cx, b.cx, 1 - Math.exp(-6 * dt)); S.cy = lerp(S.cy, b.cy, 1 - Math.exp(-6 * dt)); }
    S.tk -= dt; const [x, y] = swarmAt(S, S.t / S.T); if (S.tk <= 0) { S.tk = 0.17; for (const e of G.enemies) if (okay(e) && hitCircles(e).some(c => Math.hypot(c.x - x, c.y - y) < 92 + c.r)) { strike(S.q, e, 5, rand(TAU), { dot: true }); if (S.q.lv >= 2) e.pMark = G.t + 3; } if (Math.random() < 0.5) Sfx.at('feather', { x, y }, 0.25); }
  }
  /* 花圈：腳下長出一圈花 */
  function bloom(q) {
    const P = G.P, r = q.lv >= 2 ? 132 : 112, x = P.x, y = P.y, T = 5; let tk = 0.3; Sfx.at('leaves', P, 0.7); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; BFX.bit({ k: 'petal', x: x + Math.cos(a) * r * 0.6, y: y + Math.sin(a) * r * 0.6, z: 4, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, vz: rand(60, 150), g: 200, dr: 1, s: 2, col: pick(['#ffc0d4', '#ffffff', '#ffe08a', '#a8e8b0']), l: rand(0.6, 1.2), p: rand(9) }); }
    BFX.act({ x, y, dur: T, ground: true, lt: () => [x, y, 8, r * 1.2, '#ffd8e4', 0.35], upd(a, dt) { tk -= dt; const t = tk <= 0; if (t) tk = 0.5; for (const e of G.enemies) { if (!okay(e) || Math.hypot(e.x - x, e.y - y) > r + e.r * 0.5) continue; if (!e.boss) { e.chill = Math.max(e.chill || 0, 4); e.chillT = Math.max(e.chillT || 0, 0.4); } if (t) strike(q, e, q.lv >= 2 ? 6 : 4.5, rand(TAU), { dot: true }); } if (t && q.lv >= 4 && !G.P.dead && G.P.hp < G.P.maxHp && roomHeal < 0.04 && Math.hypot(G.P.x - x, G.P.y - y) < r) { const n = Math.max(1, R(G.P.maxHp * 0.005)); roomHeal += n / G.P.maxHp; healPlayer(n); } }, draw(c, k, a) { bed(c, x, y, r, Math.min(1, a.t * 3, (T - a.t) * 1.6), a.t); } });
  }
  /* 花圈的底圖：畫一次就好，長出來的過程用遮罩一圈一圈放大 */
  const FLW = [['#ffc0d4', '#ff8ab0'], ['#ffffff', '#d8d0f0'], ['#ffd0e0', '#ff9ac0'], ['#c8a8ff', '#9a70e0'], ['#ffe8f0', '#ffb0c8']], beds = {};
  function bedArt(rr) {
    if (beds[rr]) return beds[rr]; const w = rr * 2 + 14, h = rr * 2 + 16, m = document.createElement('canvas'); m.width = w; m.height = h; const c = m.getContext('2d'), X = w >> 1, Y = (h >> 1) + 3; let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let j = -rr; j <= rr; j++) { const e = Math.sqrt(Math.max(0, rr * rr - j * j)); for (let i = -R(e); i <= e; i++) { const d = Math.hypot(i, j) / rr, n = (Math.sin(i * 0.7 + j * 0.3) + Math.sin(j * 0.9 - i * 0.4)) * 0.12; if (d + n > 0.96 || (d > 0.8 && (i + j) & 1)) continue; c.fillStyle = (i * 7 + j * 13) % 5 === 0 ? 'rgba(92,160,84,0.8)' : (i + j * 2) % 3 === 0 ? 'rgba(46,106,58,0.78)' : 'rgba(34,80,50,0.7)'; c.fillRect(X + i, Y + j, 1, 1); } }
    const P = []; for (let i = 0; i < rr * rr * 0.075; i++) { const a = i * 2.39996, d = Math.sqrt((i + 0.6) / (rr * rr * 0.075)) * (rr - 2); P.push([X + Math.cos(a) * d + rnd() * 3 - 1.5, Y + Math.sin(a) * d + rnd() * 3 - 1.5, i]); } P.sort((a, b) => a[1] - b[1]);
    for (const [px, py, i] of P) { const x = R(px), y = R(py), k = rnd(); if (k < 0.42) { c.fillStyle = '#2e6a3a'; c.fillRect(x - 1, y - 2, 1, 3); c.fillRect(x + 1, y - 3, 1, 4); c.fillStyle = '#7cc068'; c.fillRect(x, y - 4, 1, 5); } else { const [a, b] = FLW[i % 5], up = 2 + (i % 3); c.fillStyle = '#3f8a4a'; c.fillRect(x, y - up, 1, up); c.fillStyle = '#143020'; c.fillRect(x - 2, y - up - 2, 5, 3); c.fillRect(x - 1, y - up - 3, 3, 5); c.fillStyle = a; c.fillRect(x - 1, y - up - 2, 3, 3); c.fillRect(x - 2, y - up - 1, 5, 1); c.fillRect(x, y - up - 3, 1, 5); c.fillStyle = b; c.fillRect(x + 1, y - up, 1, 1); c.fillRect(x - 1, y - up, 1, 1); c.fillRect(x, y - up + 1, 1, 1); c.fillStyle = '#ffd24a'; c.fillRect(x, y - up - 1, 1, 1); } }
    return beds[rr] = m;
  }
  const bedAt = (c, X, Y, rr) => { const m = bedArt(rr); c.drawImage(m, R(X) - (m.width >> 1), R(Y) - (m.height >> 1) - 3); };
  function bed(c, x, y, r, g, t) {
    if (g <= 0) return; const [X, Y] = P2(x, y), rr = R(r * K), m = bedArt(rr), k = clamp(g, 0, 1); c.save(); if (k < 1) { c.beginPath(); c.arc(X, Y, rr * k + 2, 0, TAU); c.clip(); } c.drawImage(m, X - (m.width >> 1), Y - (m.height >> 1) - 3); c.restore();
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + t * 0.3, q = rr * k + 1, fx = R(X + Math.cos(a) * q), fy = R(Y + Math.sin(a) * q); c.globalAlpha = 0.85 * k; c.fillStyle = i % 2 ? '#ffd8e4' : '#c8f0c0'; c.fillRect(fx, fy, 2, 1); } c.globalAlpha = 1;
    for (let i = 0; i < 6; i++) { const u = (t * 0.4 + i / 6) % 1, a = i * 2.4; c.globalAlpha = (1 - u) * k; c.fillStyle = i & 1 ? '#ffffff' : '#ffc0d4'; c.fillRect(R(X + Math.cos(a) * rr * 0.6 + Math.sin(u * 5 + i) * 3), R(Y + Math.sin(a) * rr * 0.6 - u * 16), 1, 1); } c.globalAlpha = 1;
  }
  /* 一道火：小貓飛過的地方 */
  function trail(q, x, y, T) { let tk = 0; const s = rand(9); BFX.act({ x, y, dur: T, lt: () => [x, y, 6, 70, '#ff9a3a', 0.4], upd(a, dt) { tk -= dt; if (tk <= 0) { tk = 0.1; for (const e of G.enemies) if (okay(e) && !(e.pTr > G.t) && Math.hypot(e.x - x, e.y - y) < 34 + e.r) { e.pTr = G.t + 0.4; strike(q, e, 3, rand(TAU), { dot: true, col: '#ff9a3a' }); } } }, draw(c, k, a) { const [X, Y] = P2(x, y), g = Math.min(1, a.t * 8, (T - a.t) * 3); for (let i = 0; i < 2; i++) { const m = SHOT.fire(5 + i, FL(a.t * 9 + i * 2 + s) % 3, FL(a.t * 12 + i + s) % 3); c.globalAlpha = g; c.drawImage(m, X + (i ? 3 : -4) - (m.width >> 1), Y - m.height + 2 + (i ? 0 : -1)); } c.globalAlpha = 1; } }); }

  /* ================= 每一格 ================= */
  function update(dt) {
    if (!L.length && !eaten || !PX.on || G.state !== 'play') return; swarmStep(dt); const P = G.P, busy = P.dead, F = busy || HALL.on() && !HALL.drill() ? [] : foes(520); for (const q of L.slice()) step(q, dt, F); if (ward) ward.t += dt; else if (G.run && G.run.wardCd > 0 && !hub() && !G.room.cleared && !busy) { G.run.wardCd -= dt; const q = L.find(p => p.id === 'hind'); if (G.run.wardCd <= 0 && q) { ward = { t: 0 }; Sfx.at('fairy', q, 0.5); ringFx(P.x, P.y, 70, '#ffc0d4', 0.35, true); } }
    if (eaten && G.run && !hub()) return;
  }
  function step(q, dt, F) {
    const P = G.P; q.t += dt; q.cd -= dt; q.sk -= dt; if (q.up > 0) q.up -= dt; const x0 = q.x, y0 = q.y, fly = flies(q);
    switch (q.st) {
      case 'leap': case 'dive': case 'glide': { const j = q.j, u = clamp(q.t / j.T, 0, 1), k = q.st === 'dive' ? u * u : u; q.x = lerp(j.x0, j.x1, k); q.y = lerp(j.y0, j.y1, k); q.z = lerp(j.z0, j.z1, k) + Math.sin(u * Math.PI) * j.h; if (u >= 1) { const f = j.fn; q.j = null; go(q, 'follow'); if (f) f(); } break; }
      case 'bite': q.x = q.bx; q.y = q.by; if (q.t > q.T) { q.tg = null; go(q, 'follow'); } break;
      case 'howl': if (q.t > 0.35 && !q.hw) { q.hw = 1; let n = 0; for (const e of G.enemies) if (okay(e) && dist(e, q) < 330 + e.r) { e.pFear = G.t + 4; stagger(e, 0.7); n++; if (e.kind !== 'dummy') floatText(e.x, e.y - 20, '膽怯', '#8fd8b0'); } shake(3); BFX.act({ x: q.x, y: q.y + 200, dur: 0.7, draw(c, k) { const [X, Y] = P2(q.x, q.y, 34); for (let i = 0; i < 4; i++) { const u = k * 1.3 - i * 0.12; if (u <= 0 || u >= 1) continue; const r = R(u * 330 * K); c.globalAlpha = (1 - u) * 0.8; HFX.ring(c, X, Y, r, r, i & 1 ? '#dffff0' : '#8fd8b0'); HFX.ring(c, X, Y, r - 1, r - 1, '#8fd8b0'); } c.globalAlpha = 1; } }); } if (q.t > 1) { q.hw = 0; go(q, 'follow'); } break;
      case 'wind': case 'dance': if (q.t > q.T) { const f = q.fn; q.fn = null; go(q, 'follow'); if (f) f(); } break;
      case 'roll': rollStep(q, dt); break;
      case 'arrow': arrowStep(q, dt); break;
      case 'breath': breathStep(q, dt, F); break;
      case 'soar': q.z += (210 - q.z) * (1 - Math.exp(-7 * dt)); q.x = lerp(q.x, q.dx - q.face * 60, 1 - Math.exp(-4 * dt)); q.y = lerp(q.y, q.dy, 1 - Math.exp(-4 * dt)); if (q.t > q.T) { const e = q.tg, b = e && okay(e) ? body(e, q) : { cx: q.dx, cy: q.dy }; go(q, 'dive', { j: { x0: q.x, y0: q.y, z0: q.z, x1: b.cx, y1: b.cy + 4, z1: 4, T: 0.22, h: 0, fn: () => crash(q) } }); Sfx.at('wing', q, 0.8); } break;
      case 'dig': if (q.t > 0.25 && !q.dg) { q.dg = 1; Sfx.at('skitter', q, 0.5); } if (Math.random() < 0.5) BFX.bit({ k: 'rock', x: q.x + q.face * 18, y: q.y, z: 3, vx: -q.face * rand(20, 120), vy: rand(-50, 50), vz: rand(90, 210), g: 800, s: 1, col: pick(['#5a4030', '#7a5a40', '#3a281c']), l: 0.6 }); if (q.t > 0.95) { q.dg = 0; go(q, 'happy', { T: 0.8 }); loot(q); } break;
      case 'happy': case 'dizzy': if (q.t > (q.T || 1.2)) go(q, q.home ? 'free' : 'follow'); break;
      case 'free': break;                                      // 後院裡自己待著的（yard.js 帶著走）
      default: follow(q, dt, F);
    }
    q.spd = Math.hypot(q.x - x0, q.y - y0) / Math.max(dt, 1e-3); if (q.st === 'follow' || q.st === 'free') { q.ph += q.spd * dt / (q.id === 'pig' ? 9 : q.id === 'hind' ? 15 : 11.5); if (q.spd > 24) q.face = q.x > x0 + 0.05 ? 1 : q.x < x0 - 0.05 ? -1 : q.face; }
    if (q.perch !== undefined && q.home && q.m === 'rest') q.z += (q.perch - q.z) * (1 - Math.exp(-6 * dt)); else if (fly && !['dive', 'soar', 'glide', 'leap'].includes(q.st)) { const w = q.id === 'dragon' ? 58 : 62, sit = q.idle > 2.4 && q.st === 'follow'; q.z += ((sit ? 0 : w + Math.sin(G.t * 2.6 + q.side) * 5) - q.z) * (1 - Math.exp(-(sit ? 4 : 6) * dt)); }
  }
  /* 跟在後面：站著不動一會兒就坐下，再久一點就睡著 */
  function follow(q, dt, F) {
    const P = G.P, a = P.moveAng, d0 = dist(q, P), fight = F.length > 0, sd = 30 * q.side; let gx = P.x - Math.cos(a) * 58 + Math.sin(a) * sd, gy = P.y - Math.sin(a) * 58 - Math.cos(a) * sd + 6; if (q.id === 'hind') { gx -= Math.cos(a) * 14; gy -= Math.sin(a) * 14; }
    if (d0 > 560 || !flies(q) && G.room.pits.length && pitAt(q.x, q.y, -6)) { leap(q, clamp(gx, 20, G.room.W - 20), clamp(gy, 20, G.room.H - 20), 0.42, 70, () => { collide(q); if (!flies(q) && G.room.pits.length && pitAt(q.x, q.y, -6)) { q.x = P.x; q.y = P.y + 4; } }); return; }
    const dx = gx - q.x, dy = gy - q.y, d = Math.hypot(dx, dy), hurry = d > 120, still = Math.hypot(P.vx || 0, P.vy || 0) < 30 && !P.moving && P.dashT <= 0; if (still && !fight && d0 < 120) q.idle += dt; else if (!still || d0 > 150 || fight) q.idle = 0;
    if (d > (q.idle > 0.3 ? 46 : 12)) { const v = Math.min(hurry ? 520 : 390, d * 6), k = 1 - Math.exp(-10 * dt); q.vx = lerp(q.vx, dx / d * v, k); q.vy = lerp(q.vy, dy / d * v, k); } else { const k = Math.exp(-14 * dt); q.vx *= k; q.vy *= k; }
    q.x += q.vx * dt; q.y += q.vy * dt; collide(q); if (!fight && Math.hypot(q.vx, q.vy) < 20 && q.idle < 0.6) q.face = P.x >= q.x ? 1 : -1;
    /* 前面是深淵：自己跳過去 */
    if (!flies(q) && G.room.pits.length && !pitAt(P.x, P.y, -4)) { const l = Math.hypot(q.vx, q.vy) || 1; if (pitAt(q.x + q.vx / l * 26, q.y + q.vy / l * 26, 0)) { leap(q, P.x - Math.cos(a) * 26, P.y - Math.sin(a) * 26, 0.4, 60, () => collide(q)); return; } }
    if (!G.paused && !P.dead) BRAIN[q.id](q, F, dt);
  }
  function rollStep(q, dt) {
    const sp = 660, room = G.room; q.x += Math.cos(q.ra) * sp * dt; q.y += Math.sin(q.ra) * sp * dt; q.rd += sp * dt; q.ph += dt * 15; if (Math.random() < 0.6) BFX.bit({ k: 'puff', x: q.x - Math.cos(q.ra) * 14, y: q.y, z: 3, vx: rand(-20, 20), vy: rand(-20, 20), vz: 20, dr: 3, s: 5, col: '#8a7a68', l: 0.34 }); let end = q.rd > 560 || q.t > 1.4; if (q.x < 24 || q.x > room.W - 24) { q.ra = Math.PI - q.ra; q.x = clamp(q.x, 24, room.W - 24); } if (q.y < 24 || q.y > room.H - 24) { q.ra = -q.ra; q.y = clamp(q.y, 24, room.H - 24); }
    for (const e of G.enemies) { if (q.hit.has(e) || !okay(e)) continue; const c = hitCircles(e).find(c => Math.hypot(c.x - q.x, c.y - q.y) < c.r + 22); if (!c) continue; q.hit.add(e); q.left--; strike(q, e, 18, q.ra, { kb: 460, stun: 0.6, big: true }); Sfx.at('heft', q, 0.8); shake(2); poof(q.x, q.y, '#ffd8c8', 5); const n = q.left > 0 ? near(foes(520).filter(o => !q.hit.has(o)), q) : null; if (n) { q.ra = angTo(q, body(n, q)); q.rd = 60; } else end = true; break; }
    if (end) { const a = q.ra + Math.PI; q.vx = q.vy = 0; leap(q, clamp(q.x + Math.cos(a) * 40, 30, room.W - 30), clamp(q.y + Math.sin(a) * 40, 30, room.H - 30), 0.28, 34, () => { collide(q); q.st2 = 0; go(q, 'dizzy', { T: 0.5 }); }); q.st2 = 1; }
  }
  function arrowStep(q, dt) {
    const sp = 1350, a = q.fa; q.fd += sp * dt; q.x = q.x0 + Math.cos(a) * q.fd; q.y = q.y0 + Math.sin(a) * q.fd; q.z = 26; const pts = [[q.x, q.y]].concat(q.sib.map(s => [q.x0 + Math.cos(a + s.off) * q.fd, q.y0 + Math.sin(a + s.off) * q.fd]));
    for (const e of G.enemies) { if (!okay(e)) continue; for (let i = 0; i < pts.length; i++) { const H = i ? (q.sib[i - 1].h2 || (q.sib[i - 1].h2 = new Set())) : q.hit; if (H.has(e) || !hitCircles(e).some(c => Math.hypot(c.x - pts[i][0], c.y - pts[i][1]) < c.r + 30)) continue; H.add(e); const again = i ? q.hit.has(e) || q.sib.some((s, j) => j !== i - 1 && s.h2 && s.h2.has(e)) : false; strike(q, e, again ? 5 : 15, a, { col: '#ff9a3a', big: !i, stun: again || e.anim === 'windup' ? 0 : 0.35 }); } }
    q.tr -= sp * dt; if (q.lv >= 3 && q.tr <= 0) { q.tr = 58; for (const p of pts) if (p[0] > 10 && p[1] > 10 && p[0] < G.room.W - 10 && p[1] < G.room.H - 10) trail(q, p[0], p[1], 2.2); }
    if (PX.on && Math.random() < 0.9) for (const p of pts) BFX.bit({ k: 'fire', x: p[0] - Math.cos(a) * 20, y: p[1] - Math.sin(a) * 20, z: rand(14, 36), vx: -Math.cos(a) * 60, vy: rand(-30, 30), vz: rand(10, 50), dr: 2, s: rand(5, 8), l: rand(0.22, 0.36) });
    if (q.fd >= q.fl || q.x < 12 || q.y < 12 || q.x > G.room.W - 12 || q.y > G.room.H - 12) { q.x = clamp(q.x, 20, G.room.W - 20); q.y = clamp(q.y, 20, G.room.H - 20); q.sib = []; q.vx = q.vy = 0; poof(q.x, q.y, '#ffb05a', 7); leap(q, q.x + Math.cos(a) * 24, q.y + Math.sin(a) * 24, 0.2, 20, () => collide(q)); }
  }
  function breathStep(q, dt, F) {
    const e = q.tg, air = flies(q), T = q.T, k = q.t / T; if (e && okay(e)) { const b = body(e, q); q.ba += clamp(angDiff(q.ba, Math.atan2(b.cy - q.y, b.cx - q.x)), -dt * 3, dt * 3); if (Math.abs(Math.cos(q.ba)) > 0.1) q.face = Math.cos(q.ba) >= 0 ? 1 : -1; }
    if (air) { const s = q.ice ? 1 : -1; q.x += Math.cos(q.ba + Math.PI / 2 * s) * 120 * dt; q.y += Math.sin(q.ba + Math.PI / 2 * s) * 120 * dt; q.x = clamp(q.x, 30, G.room.W - 30); q.y = clamp(q.y, 30, G.room.H - 30); } if (q.t > T) { go(q, 'follow'); return; }
    const mx = q.x + q.face * (air ? 22 : 15) * [1, 1, 1.3][PETART.stage(q.lv)], my = q.y, mz = air ? q.z + 22 : 30, far = q.lv >= 3 ? 210 : 160; for (let i = 0; i < 3; i++) { const a = q.ba + rand(-0.26, 0.26), v = rand(320, 460), l = far / 420 * rand(0.7, 1); if (q.ice) BFX.bit(Math.random() < 0.5 ? { k: 'glass', x: mx, y: my, z: mz, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: -mz / l * 0.8, dr: 0.8, s: 1 + (i & 1), col: pick(['#ffffff', '#bfe6ff', '#8ac8ff']), l, p: rand(9) } : { k: 'puff', x: mx, y: my, z: mz, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: -mz / l * 0.8, dr: 0.8, s: 7, col: '#cfe8ff', l }); else BFX.bit({ k: 'fire', x: mx, y: my, z: mz, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: -mz / l * 0.8, dr: 0.8, s: rand(6, 10), l }); }
    q.tk -= dt; if (q.tk <= 0) { q.tk = 0.18; for (const o of G.enemies) if (okay(o) && hitCircles(o).some(c => { const d = Math.hypot(c.x - q.x, c.y - q.y); return d < far + c.r && (d < c.r + 20 || Math.abs(angDiff(q.ba, Math.atan2(c.y - q.y, c.x - q.x))) < 0.42 + Math.asin(Math.min(1, c.r / Math.max(d, 1)))); })) { strike(q, o, 5.4, q.ba, { dot: q.tk2 = !q.tk2, col: q.ice ? '#a8dcff' : '#ff9a4a', chill: q.ice ? (q.lv >= 4 ? 2 : 1) : 0 }); if (!q.ice && !o.dead) burn(q, o); } }
  }
  /* 燒傷：每半秒跳一下 */
  function burn(q, e) { const n = q.lv >= 4 ? 5 : 3; if (e.pBurn > G.t + 0.4) { e.pBurn = G.t + n * 0.5; return; } e.pBurn = G.t + n * 0.5; const tick = () => { if (e.dead || !okay(e) || e.pBurn < G.t) return; strike(q, e, 2, rand(TAU), { dot: true, col: '#ff8a3a' }); if (PX.on) BFX.bit({ k: 'fire', x: e.x + rand(-12, 12), y: e.y, z: rand(16, 50), vx: 0, vy: 0, vz: 60, dr: 1, s: 6, l: 0.4 }); after(0.5, tick); }; after(0.5, tick); }
  /* 俯衝落地：冰火撞在一起，炸成蒸汽 */
  function crash(q) {
    const x = q.x, y = q.y, r = 165; Sfx.at('slam', q, 0.9); Sfx.at('zap', q, 0.4); Sfx.at('fireburst', q, 0.6); shake(9); hitstop(0.05); BFX.dustWave(x, y, r, { dust: '#e8f0ff' }, 0.4); ringFx(x, y, r, '#ffd8d8', 0.4); for (const e of G.enemies) if (okay(e) && hitCircles(e).some(c => Math.hypot(c.x - x, c.y - y) < r + c.r)) { strike(q, e, 52, Math.atan2(e.y - y, e.x - x), { big: true, kb: 380, stun: 0.8, chill: 3 }); burn(q, e); }
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, v = rand(90, 330), hot = i & 1; BFX.bit(hot ? { k: 'fire', x, y, z: rand(4, 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(40, 190), g: 300, dr: 1.6, s: rand(7, 12), l: rand(0.4, 0.7) } : { k: 'glass', x, y, z: rand(4, 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(90, 300), g: 620, dr: 1, s: 2, col: pick(['#ffffff', '#bfe6ff', '#8ac8ff']), l: rand(0.5, 0.9), p: rand(9) }); } for (let i = 0; i < 14; i++) { const a = rand(TAU), d = rand(20, r); BFX.bit({ k: 'puff', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, z: rand(6, 40), vx: 0, vy: 0, vz: rand(40, 110), dr: 1, s: rand(9, 16), col: '#eef4ff', l: rand(0.6, 1.1) }); } go(q, 'bite', { T: 0.35, bx: x, by: y });
  }

  /* ================= 清完房間、挨打、快倒下 ================= */
  function clear(room) {
    if (!L.length && !eaten) return; gain(room.type === 'boss' ? 4 : room.elite ? 2 : 1); after(0.25, () => { for (const p of L) if (p.st === 'follow') go(p, 'happy', { T: 0.8 }); });   // 清完了：跳一下 const q = L.find(p => p.id === 'pig'); if (q && q.lv >= 2 && !dug && Math.random() < (q.lv >= 4 ? 0.65 : 0.4)) { dug = true; after(1.1, () => { if (!L.includes(q)) return; q.idle = 0; Sfx.at('snort', q, 0.8); go(q, 'dig'); q.vx = q.vy = 0; }); }
  }
  function loot(q) {
    const P = G.P, run = G.run, u = Math.random(); if (!run || hub()) return; const x = q.x + q.face * 22, y = q.y; Sfx.play('pick');
    if (q.lv >= 4 && u < 0.08) { gainRune(wantedRune(), 1); say2(q, '符石'); } else if (u < 0.42 || P.hp < P.maxHp * 0.35) { const n = R(P.maxHp * 0.08); healPlayer(n); say2(q, '蘑菇'); burst(x, y, 10, '#8ae08a', { g: -80, z: 14 }); } else if (u < 0.78) { const n = R(rand(8, 14) * (1 + 0.25 * run.biome) * goldMul()); run.gold += n; notice(`「明天」挖到 ${n} 環幣`, '#ffd76a'); coinFly(x, y, 6); } else { const n = randi(1, 2) + (run.biome > 1 ? 1 : 0); run.dark += n; notice(`「明天」挖到 ${n} 歐甘石`, '#c08bff'); burst(x, y, 10, '#c08bff', { g: -80, z: 14 }); }
  }
  const say2 = (q, s) => floatText(q.x, q.y - 34, s, PETS[q.id].color, true);
  const goldK = () => cur() === 'star' && L.length && L[0].lv >= 4 ? 0.15 : 0;
  /* 薩布三級：花瓣替你擋下一次傷害，戰鬥中過 30 秒再聚起來。回傳 true＝擋掉了 */
  function guard(src) { const q = L.find(p => p.id === 'hind'); if (!q || !ward || G.P.inv > 0) return false; ward = null; if (G.run) G.run.wardCd = 30; const P = G.P; P.inv = 0.8; Sfx.at('ward', P, 0.9); Sfx.at('leaves', P, 0.8); floatText(P.x, P.y - 34, '花瓣擋下了', '#ffc0d4', true); ringFx(P.x, P.y, 110, '#ffc0d4', 0.4, true); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; BFX.bit({ k: 'petal', x: P.x + Math.cos(a) * 22, y: P.y + Math.sin(a) * 22, z: rand(10, 50), vx: Math.cos(a) * rand(80, 220), vy: Math.sin(a) * rand(80, 220), vz: rand(20, 160), g: 260, dr: 2, s: 2, col: pick(['#ffc0d4', '#ffffff', '#ff9ab8']), l: rand(0.6, 1.1), p: rand(9) }); } void src; return true; }
  /* 快倒下的時候。回傳 true＝救回來了 */
  function save() {
    const run = G.run, P = G.P, q = L.find(p => p.lv >= 5 && (p.id === 'hind' || p.id === 'pig')); if (!q || !run || run.petSaved || hub()) return false; run.petSaved = true;
    if (q.id === 'hind') { P.hp = Math.max(1, R(P.maxHp * 0.25)); P.inv = 2.4; G.slowT = 0.9; Sfx.play('defy'); banner('薩布擋在你前面', '她在光裡回頭看了你一眼', '#ffc0d4', 2); q.x = P.x + 26 * q.face; q.y = P.y + 6; go(q, 'dance', { T: 1 }); ringFx(P.x, P.y, 240, '#ffc0d4', 0.6, true); for (let i = 0; i < 40; i++) { const a = rand(TAU), v = rand(60, 340); BFX.bit({ k: 'petal', x: P.x, y: P.y, z: rand(10, 60), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(40, 240), g: 220, dr: 1.4, s: 2, col: pick(['#ffc0d4', '#ffffff', '#ffe08a']), l: rand(0.8, 1.6), p: rand(9) }); } G.projs = G.projs.filter(p => p.from !== 'e'); for (const e of G.enemies) if (!e.boss && !e.dead && !e.passive) { const a = angTo(P, e); e.kx += Math.cos(a) * 520; e.ky += Math.sin(a) * 520; } return true; }
    P.hp = 1; healPlayer(P.maxHp * 0.3); P.inv = 2.2; G.slowT = 0.8; Sfx.play('heal'); banner('「明天」讓你飽餐一頓', '別擔心，明天牠又活過來了', '#ffb0a8', 2.2); poof(q.x, q.y, '#ffd8c8', 14); burst(q.x, q.y, 20, '#ffd0c4', { g: -80 }); L = []; eaten = true; run.pigDay = 'pig' + run.depth; return true;
  }

  /* ================= 撫摸 ================= */
  function petting(q) {
    const P = G.P; q = q || L[0]; if (!q) return false; go(q, 'happy', { T: 1.5 }); q.idle = 0; q.face = P.x >= q.x ? 1 : -1; P.aim = P.moveAng = angTo(P, q); P.petT = G.t + 0.9; for (let i = 0; i < 5; i++) after(0.12 + i * 0.16, () => hearts(q)); const id = q.id === 'sceo' ? 'bran' : q.id;
    if (id === 'bran') { Sfx.at('pant', q, 0.8); } else if (id === 'cat') mew(1); else if (id === 'star') chirp(1, 4); else if (id === 'pig') Sfx.at('snort', q, 0.9); else if (id === 'hind') Sfx.at('fairy', q, 0.7); else Sfx.at('growl', q, 0.4); buzz(14);
    if (!window.BT) { const g = data().got[id]; if (g && g.pr !== SAVE.stats.runs) { g.pr = SAVE.stats.runs; const up = feedXp(id, 2); notice(`${PETS[id].name}　默契 +2`, PETS[id].color); if (up) saveGame(); else saveGame(); } } return true;
  }
  function hearts(q) { const x = q.x + rand(-16, 16), y = q.y; BFX.act({ x, y: y + 30, dur: 0.9, draw(c, k) { const [X, Y] = P2(x + Math.sin(k * 7) * 5, y, (q.id === 'hind' ? 74 : 44) + k * 44); c.globalAlpha = Math.min(1, (1 - k) * 2.4); const col = k < 0.15 ? '#ffffff' : '#ff7a9a'; c.fillStyle = col; c.fillRect(X - 3, Y - 2, 3, 3); c.fillRect(X + 1, Y - 2, 3, 3); c.fillRect(X - 3, Y, 7, 2); c.fillRect(X - 2, Y + 2, 5, 1); c.fillRect(X - 1, Y + 3, 3, 1); c.fillRect(X, Y + 4, 1, 1); c.fillStyle = '#ffd0dc'; c.fillRect(X - 2, Y - 1, 1, 1); c.globalAlpha = 1; } }); }

  /* ================= 畫 ================= */
  /* 現在是哪一張圖 */
  function frameOf(q, t) {
    const id = q.id, lv = q.lv, G1 = (p, f) => PETART.get(id, lv, p, f), mv = q.spd > 24, air = flies(q) && q.z > 14 && !(q.home && q.m === 'rest' && q.st === 'free');
    if (id === 'star') { if (q.st === 'dive') return G1('dive', 0); return air || mv ? G1('fly', FL(t * 13 + q.ph)) : G1('perch', FL(t * 1.6) & 1); }
    switch (q.st) {
      case 'leap': { if (id === 'pig' && q.st2) return G1('roll', FL(q.t * 20)); const u = q.j ? q.t / q.j.T : 1; return G1('leap', u < 0.36 ? 0 : u < 0.7 ? 1 : 2); }
      case 'bite': return id === 'dragon' ? G1(air ? 'fly' : 'idle', 0) : G1('bite', q.t < 0.14 ? 0 : 1); case 'howl': return G1('howl', FL(q.t * 7) & 1); case 'wind': return G1('wind', 0); case 'dance': return G1('happy', FL(q.t * 8) & 1); case 'roll': return G1('roll', FL(q.ph)); case 'arrow': return G1('arrow', FL(t * 18)); case 'breath': return air ? G1('breathF', FL(t * 10)) : G1('breath', FL(t * 8) & 1); case 'soar': return G1('fly', FL(t * 14)); case 'dig': return G1('eat', FL(q.t * 9) & 1); case 'happy': return id === 'bran' || id === 'sceo' ? G1('bow', FL(q.t * 7) & 1) : G1('happy', FL(q.t * 6) & 1); case 'dizzy': return G1('hurt', 0);
    }
    if (id === 'dragon' && q.st === 'dive') return G1('fly', 2); if (air) return G1('fly', FL(t * (mv ? 11 : 8) + q.ph * 0.2)); if (mv) return G1('run', FL(q.ph));
    if (q.nap || q.idle > 9) return G1('sleep', FL(t * 1.1) & 1); if (q.sit || q.idle > 1.6) return G1('sit', FL(t * (id === 'bran' || id === 'sceo' ? 5 : 1.8)) & 1); return (t * 0.31 + q.side * 0.3) % 1 < 0.04 ? G1('blink', 0) : G1('idle', FL(t * (id === 'bran' || id === 'sceo' ? 4.4 : 2)) & 1);
  }
  function drawOne(c, q, t) {
    const s = frameOf(q, t), [x, y] = P2(q.x, q.y), z = R(q.z * K), big = q.id === 'dragon' ? [6, 9, 13][PETART.stage(q.lv)] : q.id === 'star' ? 3 : q.id === 'hind' ? 7 : q.id === 'cat' ? 5 : 7; if (q.st !== 'arrow') { c.fillStyle = 'rgba(0,0,0,0.3)'; const w = R(big * (1 - Math.min(0.5, z / 90))); for (let j = -1; j <= 1; j++) c.fillRect(x - w + (j ? 2 : 0), y + j, w * 2 - (j ? 4 : 0), 1); }
    c.save(); if (q.a < 1) c.globalAlpha = q.a; if (q.st === 'arrow') { for (const o of [0].concat(q.sib.map(v => v.off))) { const [ax, ay] = o ? P2(q.x0 + Math.cos(q.fa + o) * q.fd, q.y0 + Math.sin(q.fa + o) * q.fd) : [x, y]; c.save(); c.translate(ax, ay - z); c.rotate(q.fa + o); if (Math.cos(q.fa + o) < 0) c.scale(1, -1); c.drawImage(s, -(s.width >> 1), -s.height + 5 + 9); c.restore(); } }
    else { c.translate(x, 0); if (q.face < 0) c.scale(-1, 1); if (q.st === 'dive' && q.id === 'dragon') { c.translate(0, y - z); c.rotate(0.9); c.drawImage(s, -(s.width >> 1), -s.height + 5 + 13); } else c.drawImage(s, -(s.width >> 1), y - z - s.height + 5); } c.restore();
    if (q.st === 'dizzy') for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; c.fillStyle = i ? '#ffe07a' : '#ffffff'; c.fillRect(R(x + Math.cos(a) * 9), R(y - 20 + Math.sin(a) * 3), 2, 2); } if (q.nap || q.idle > 9 && q.spd < 20 && q.z < 6) { const u = (t * 0.5) % 1; c.globalAlpha = 1 - u; c.fillStyle = '#d8e8ff'; const X = x + q.face * 8 + R(u * 6), Y = y - 14 - R(u * 12); c.fillRect(X, Y, 3, 1); c.fillRect(X + 1, Y + 1, 1, 1); c.fillRect(X, Y + 2, 3, 1); c.globalAlpha = 1; }
    if (q.up > 0) { const u = q.up / 1.4; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3 * u; c.fillStyle = PETS[q.id === 'sceo' ? 'bran' : q.id].color; c.fillRect(x - 8, y - 60, 16, 60); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; for (let i = 0; i < 6; i++) { const v = ((1 - u) * 1.5 + i / 6) % 1; c.globalAlpha = u; c.fillStyle = '#ffffff'; c.fillRect(R(x + Math.sin(i * 2.4) * 9), R(y - v * 46), 1, 3); } c.globalAlpha = 1; }
  }
  function list(c, t, out) {
    if (!PX.on) return; for (const q of L.concat(guests)) out.push({ y: q.y + (q.z > 90 ? 600 : 0), f: () => drawOne(c, q, t) }); if (swarm) out.push({ y: 1e5, f: () => drawSwarm(c, t) });
    if (ward && L.length && !G.P.dead) { const P = G.P; for (const h of [0, 1]) out.push({ y: P.y + (h ? 3 : -3), f: () => { const [X, Y] = P2(P.x, P.y, 24), g = Math.min(1, ward.t * 2); for (let i = 0; i < 7; i++) { const a = t * 1.7 + i / 7 * TAU, s = Math.sin(a); if ((s > 0) !== !!h) continue; c.globalAlpha = 0.9 * g; c.fillStyle = i % 3 ? '#ffc0d4' : '#ffffff'; const px = R(X + Math.cos(a) * 13), py = R(Y + s * 5 + Math.sin(t * 3 + i) * 2); c.fillRect(px, py, 2, 1); c.fillRect(px + (i & 1), py + 1, 1, 1); } c.globalAlpha = 1; } }); }
  }
  /* 椋鳥群：每隻是一個小小的「V」，拍翅兩格；紫、青、星白交錯，地上有一大片流動的影子 */
  const BIRD = ['#7a62c8', '#4a9a9a', '#9a82e8', '#3a4a8a', '#c8b8ff', '#5ab8a8'];
  function drawSwarm(c, t) {
    const S = swarm; if (!S) return; /* 一條流動的帶子：先成一串飛進來，在敵人身上繞成一圈，再一串飛走 */
    const pos = b => { const u = S.t / S.T - b.s * 0.34; if (u < 0.01 || u > 1) return null; const [cx, cy] = swarmAt(S, u), w = clamp(Math.min((u - 0.14) * 5, (0.84 - u) * 5), 0, 1), a = S.dir * (S.t * 6.2 - b.s * 6.6), ca = Math.cos(a), sa = Math.sin(a); return [cx + ca * S.R * w + b.x, cy + sa * S.R * 0.58 * w + b.y, 44 + Math.sin(a * 0.5 + S.t * 2) * 26 * w + b.z, w > 0.3 ? -sa * S.dir : S.x1 - S.x0]; };
    c.fillStyle = 'rgba(6,4,20,0.3)'; for (const b of S.B) { const q = pos(b); if (!q) continue; const [X, Y] = P2(q[0], q[1], 0); c.fillRect(X - 2, Y, 5, 1); }
    for (let i = 0; i < S.B.length; i++) { const b = S.B[i], q = pos(b); if (!q) continue; const [X, Y] = P2(q[0], q[1], q[2]), f = FL(t * 15 + b.f * 2) & 1, d = q[3] > 0 ? 1 : -1, big = i % 3 === 0; c.fillStyle = '#0c0a1e'; if (f) c.fillRect(X - 3, Y - 2, 7, 4); else c.fillRect(X - 3, Y - 1, 7, 4); c.fillStyle = BIRD[i % 6]; if (f) { c.fillRect(X - 3, Y - 2, 2, 1); c.fillRect(X - 1, Y - 1, 3, 1); c.fillRect(X + 2, Y - 2, 2, 1); } else { c.fillRect(X - 3, Y + 1, 2, 1); c.fillRect(X - 1, Y, 3, 1); c.fillRect(X + 2, Y + 1, 2, 1); } c.fillRect(X - d, Y, 3, 1); if (big) { c.fillStyle = '#ffffff'; c.fillRect(X, Y, 1, 1); } c.fillStyle = '#ffd24a'; c.fillRect(X + d * 2, Y, 1, 1); }
  }
  /* 夥伴發的光（SK.light 用）：小貓的尾巴、龍的口 */
  function lights(add) { for (const q of L.concat(guests)) { if (q.id === 'cat') add(q.x - q.face * 12, q.y, q.z + 30, q.st === 'arrow' ? 150 : 74, '#ff9a4a', q.st === 'arrow' ? 0.9 : 0.46); else if (q.st === 'breath') add(q.x + q.face * 50, q.y, 20, 150, q.ice ? '#a8dcff' : '#ff9a4a', 0.7); else if (q.id === 'hind' && q.lv >= 5) add(q.x, q.y, 50, 80, '#ffd8e4', 0.4); } }

  /* 選單與劇情裡畫多大：寬度（美術像素），讓每一隻看起來都差不多大 */
  const size = (id, lv) => ({ star: 48, cat: 60, pig: 60, egg: 44, hind: 80, bran: 64, sceo: 64 })[id] || [60, 92, 112][PETART.stage(lv)];
  /* 給選單用的動畫：一塊小畫布 */
  function show(cv, id, lv, poses) { const x = cv.getContext('2d'), P = poses || [['idle', 6], ['run', 12], ['sit', 6]]; let i = 0, n = 0; const run = () => { if (!cv.isConnected) return; x.imageSmoothingEnabled = false; x.clearRect(0, 0, cv.width, cv.height); const [p, len] = P[i % P.length], sp = p === 'run' || p === 'fly' || p === 'roll' || p === 'arrow' || p === 'breathF' ? 1 : p === 'sleep' ? 8 : 4, s = id === 'egg' ? PETART.egg(lv, n % 14 < 2 ? 1 + (n & 1) : 0) : PETART.get(id, lv, p, FL(n / sp)); x.drawImage(s, (cv.width >> 1) - (s.width >> 1), cv.height - s.height + 5 - 5); if (++n >= len * sp) { n = 0; i++; } setTimeout(run, 84); }; run(); }

  return { data, has, xpOf, lvOf, lvFrom, cur, prog, check, fresh, eggLeft, tale, cry, gain, feedXp, feed, feedCost, feedGain, choose, enter, update, step, list, clear, guard, save, goldK, bonus, petting, lights, show, size, bed: bedAt, mk, collide, drawOne, frameOf, warm, chirp, mew, flies, hearts, go, get L() { return L; }, set L(v) { L = v; }, get guests() { return guests; }, set guests(v) { guests = v; }, get swarm() { return swarm; } };
})();
