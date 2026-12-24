'use strict';
/* ===== HADIS 彼世歸途 — 劇情與對話演出 ===== */

/* 角色表：名稱、稱號、代表色、人物誌介紹與代表台詞 */
const CAST = {
  narr: { name: '', color: '#cfe6d8' },
  cael: { name: '凱爾', title: '歸途的戰士', color: '#f2c14a', bio: '倒在戰場上的年輕戰士。名字還沒被無頭騎士喊出口，所以還算半個活人。', line: '我要回去。我的族人還在打仗。' },
  dagda: { name: '達格達', title: '善神．大釜之主', color: '#ffb066', bio: '達努神族的父神。守著一口永不見底的大釜，誰來都先盛一碗粥。', line: '倒下了，就再回我這口大釜來。粥管夠。' },
  taranis: { name: '塔拉尼斯', title: '雷輪之主', color: '#ffe066', bio: '高盧的雷神。他的輪子滾過天空時，佛摩爾人的船不敢靠岸。', line: '抬頭挺胸。我的雷不借給駝背的人。' },
  manannan: { name: '馬南南', title: '海之子', color: '#4fc3f7', bio: '海與霧的主人。每一條通往彼世的路，都得先過他的海。', line: '浪來了，孩子。站穩。' },
  morrigan: { name: '茉莉甘', title: '戰鴉女王', color: '#ff5a5a', bio: '戰爭與命運的女神。她在渡口洗誰的血衣，誰就要死——除了這一次。', line: '別讓我白洗那件衣服。' },
  lugh: { name: '魯格', title: '長臂的光之神', color: '#ffb347', bio: '百藝皆通的光之神，巴羅爾的外孫。曾用一顆石頭打穿過那隻邪眼。', line: '塔頂那個老頭是我外公。家醜。' },
  brigid: { name: '布麗姬', title: '聖焰女神', color: '#f7e3a6', bio: '鍛冶、醫療與詩歌的女神。她的火不只會燒，也會守護。', line: '你身上很冷。過來，靠近火一點。' },
  cailleach: { name: '凱莉亞赫', title: '寒冬老嫗', color: '#b8ecff', bio: '藍面獨眼的冬之老嫗。山是她堆的，湖是她忘了蓋井蓋淹出來的。', line: '我把山堆起來的時候，你們的祖先還沒學會生火！' },
  cerridwen: { name: '凱麗德溫', title: '大釜女巫', color: '#b478ff', bio: '威爾斯的大釜女巫。為了讓長得醜的兒子變聰明，她把靈感熬了一年又一天——最後那三滴，濺到了別人手上。', line: '三滴給你。剩下的，都是毒。' },
  cernunnos: { name: '科爾努諾斯', title: '獸角之主', color: '#c8a06a', bio: '頭上長著鹿角的野獸之主，盤腿坐在林子深處，脖子上掛著金頸環。話很少，狼替他說。', line: '……你聞起來，像迷路的鹿。' },
  ogma: { name: '奧格瑪', title: '金舌的勇士', color: '#4fd8b0', bio: '發明歐甘字的勇士，也是達努一族最會說話的人。高盧人畫他用金鍊從舌尖牽著一群人的耳朵走。', line: '話說得夠好，就不必動手。' },
  arianrhod: { name: '阿麗安蘿德', title: '銀輪女神', color: '#a8b4ff', bio: '威爾斯的銀輪女神，住在北方天空那圈星星圍成的城裡。月亮是她的輪子，潮水是她的呼吸。', line: '抬頭。月亮一直在你這邊。' },
  nuada: { name: '努阿達', title: '銀臂的王', color: '#d4deea', bio: '達努一族的第一位王。丟了一條手臂，換上銀的；丟了王位，又拿回來。最後他死在巴羅爾手上。', line: '我丟過一條手臂，沒丟過王位。' },
  aengus: { name: '安格斯', title: '愛與夢之神', color: '#ff9ac8', bio: '達格達最小的兒子，愛與青春之神。他的吻會變成小鳥，繞著戀人的頭飛。', line: '別打了嘛。讓他們自己打。' },
  epona: { name: '艾波娜', title: '馬之女神', color: '#9be86b', bio: '馬匹與旅人的守護女神。受不了任何用走的人。', line: '嘿！你跑得太慢了！' },
  puca: { name: '普卡', title: '變形的妖精商人', color: '#ffd76a', bio: '有時候是馬，有時候是山羊，今天是做生意的。不二價。', line: '環幣拿來，東西拿去，不二價！' },
  bard: { name: '菲莉', title: '四處流浪的吟遊詩人', color: '#7fd8e8', bio: '揹著魯特琴在彼世各處唱歌的年輕詩人。她說亡者最愛聽的不是輓歌，是酒館裡的舞曲。', line: '旅人，要聽一首歌嗎？不收錢——今天心情好。' },
  smith: { name: '格倫', title: '戈布紐的學徒鐵匠', color: '#ffb347', bio: '匠神戈布紐的學徒，師父失蹤後扛著那把大鎚自己出來找活幹。脾氣跟爐火一樣，一點就著。', line: '這把鎚子是我師父的。給點環幣，我替你的武器加點東西。' },
  pilgrim: { name: '基蘭', title: '提著燈的老朝聖者', color: '#ffe8a0', bio: '在彼世走了四十年、仍在找聖地的老人。燈裡的火從來沒熄過，沒人知道燒的是什麼。', line: '孩子，你走了很遠的路。來，讓這盞燈替你照一照。' },
  ranger: { name: '艾斯琳', title: '仙丘的遊俠', color: '#b8f0a0', bio: '在彼世與仙丘之間來去的精靈遊俠，銀白長髮、綠兜帽，箭從不落空。她說自己只是路過——每一次都是。', line: '別誤會，我只是剛好在附近。' },
  seer: { name: '莫伊拉', title: '養渡鴉的占卜女巫', color: '#c9a8ff', bio: '帶著兩隻渡鴉的女巫，靠替人看未來過活。她說的事大多會成真——只是不一定照你想的方式。', line: '我的渡鴉說你會來。要不要知道接下來的事？要錢的。' },
  glaistig: { name: '格拉斯提格', title: '替人看牛的綠衣女', color: '#9be86b', bio: '金髮綠裙，裙底下藏著一雙羊蹄。只要每天留一碗牛奶，她就替你把牛看得好好的；忘了留，就很難說了。', line: '擠奶的人都會留一碗給我。你呢，你留了什麼？' },
  scathach: { name: '斯卡哈', title: '影之國的女武神', color: '#ff6a7a', bio: '在影之國開道場的女戰士，庫丘林的老師。她教過的英雄很多，活著回來看她的很少。', line: '我的考試只有一題：活下來。' },
  greenknight: { name: '綠騎士', title: '等人還他一斧的巨人', color: '#7ad87a', bio: '全身翠綠的巨人騎士，一手冬青、一手巨斧。他跟每個人玩同一個遊戲：你砍我一斧，下次換我砍你。', line: '來玩個遊戲：你砍我一斧，下一間房，我還你一斧。' },
  myrddin: { name: '米爾丁', title: '看見雙龍的瘋預言者', color: '#7ad8ff', bio: '打完一場仗就瘋了的吟遊詩人，躲在林子裡跟蘋果樹說話。他看得見塔底下的兩條龍，也看得見你還沒走到的那一間房。', line: '噓。底下那個在翻身。' },
  queen: { name: '烏娜', title: '仙丘的精靈女王', color: '#ffc8ec', bio: '仙丘之民的女王。金髮垂到地面，銀紗上的鑽石其實都是露水。凡人吃了她宴席上的東西，就再也回不了家。', line: '留下來跳支舞吧。只要一個晚上——你們的一百年。' },
  beowulf: { name: '貝武夫', title: '耶阿特的屠龍王', color: '#9cc4ff', bio: '海另一邊來的英雄王。年輕時空手扯下怪物葛倫戴爾的手臂，年老時與火龍同歸於盡。霧把載著他的船帶到了彼世。', line: '我在等一頭龍。牠欠我一條命。' },
  dullahan: { name: '杜拉漢', title: '無頭的報死騎士', color: '#b8ff7a', bio: '把自己的頭提在手上的黑騎士。他喊出誰的名字，誰就得死。', line: '還差一個音節。讓我把它說完，你就可以休息了。' },
  crom: { name: '克羅姆．克魯赫', title: '俯伏之原的血偶像', color: '#ff8a2a', bio: '曾經接受頭生子獻祭的黃金偶像。在人間被推倒了，在彼世還倒著活。', line: '頭生子……把頭生子……獻上來……' },
  dragon: { name: '艾連．特雷亨', title: '克魯阿罕的三首火龍', color: '#ff6a2a', bio: '從克魯阿罕洞窟爬出來的火龍，三顆頭各有脾氣，卻共用一個永遠吃不飽的胃。傳說牠一口氣燒光過整個愛爾蘭的麥田。', line: '（三顆頭同時噴出一口煙。牠們好像在笑。）' },
  cethlenn: { name: '凱思琳', title: '曲齒的預言王后', color: '#8fe6d6', bio: '巴羅爾的妻子，佛摩爾人的王后與預言者。她早就看見這座塔倒下的那一天，卻還是守在塔頂；她的標槍曾經射穿過達格達。', line: '我看過你死在這裡。很多次。' },
  beithir: { name: '貝希爾', title: '和雷電同名的蛇', color: '#ffe27a', bio: '蘇格蘭高地的巨蛇，住在山洞與隘谷裡，沒有翅膀也不噴火。被牠螫到的人得立刻往水邊跑——誰先碰到水，誰就活下來。', line: '（空氣裡有一股燒焦的味道。然後才是牠的聲音。）' },
  ramhorn: { name: '公羊角蛇', title: '從銀釜浮雕裡游下來的神獸', color: '#e6c468', bio: '高盧人刻在祭釜與石柱上的神獸，總是盤在鹿角神的腳邊。沒有人記得牠的名字，只記得牠帶來豐收，也帶來戰爭。', line: '（蛇低下頭，羊角在石頭上磨了兩下。）' },
  oilliph: { name: '奧利菲斯特', title: '犁出香農河的巨蟲', color: '#7fd8c8', bio: '聽說聖派翠克要來趕走牠，牠一路逃向大海，身體犁出來的溝就成了香農河。路上順口吞了一個喝醉的風笛手，那人到現在還在裡面吹。', line: '（牠張開嘴。裡面傳出一段輕快的里爾舞曲。）' },
  ddraig: { name: '紅白雙龍', title: '在塔底下互咬了一千年', color: '#ff8a6a', bio: '紅龍與白龍被埋在埃姆里斯山底的湖裡，每天晚上打架，蓋在上面的城堡每天早上都塌掉。後來有個孩子說出了原因，紅龍就成了威爾斯的旗。', line: '（紅的咬住白的，白的咬住紅的。誰都沒看你。）' },
  caoranach: { name: '奎拉納赫', title: '紅湖底下的眾魔之母', color: '#ff7a7a', bio: '有人折斷了一根女巫的大腿骨，裡面掉出一條毛茸茸的小蟲。沒有人當一回事，直到牠吃光了整片牧場的牛。湖水就是那時候被染紅的。', line: '餓……你們每一個，都說只有一點點小……' },
  meiche: { name: '梅赫', title: '茉莉甘的兒子', color: '#ff6a8a', bio: '戰鴉女王的孩子，胸口有三顆心，每顆心裡養著一條蛇。眾神怕蛇長大會吃光愛爾蘭，就先殺了他。燒成的灰倒進河裡，河水滾了三天。剩最後一顆心的時候，蛇會把他吞下去，長成他們最怕的那條龍。', line: '母親說，我生下來的時候，連烏鴉都不敢叫。' },
  balor: { name: '巴羅爾', title: '佛摩爾的邪眼之王', color: '#ff5a1a', bio: '獨眼一睜，大地成灰。眼瞼重得要四個人才抬得動。', line: '看著我的眼睛。' }
};
/* 艾斯琳的隨機事件台詞 */
const RANGER = {
  help: ['這幾隻交給我，你負責別死。', '我數到三——算了，直接射。', '借你一雙眼睛，看好你背後。'],
  helpEnd: ['不客氣。下次換你請我喝蜂蜜酒。', '箭我自己撿，你別碰。', '走吧，英雄。別讓我太快又救你一次。'],
  blockSay: '這條路，我先佔了。',
  block: [
    [['ranger', 's', '這條路我先佔了。風從這裡吹過來，帶著蘋果花的味道——你聞到了嗎？'], ['cael', 'n', '……我只是想過去。'], ['ranger', 's', '好啦好啦，讓你。不過下次記得先誇我的頭髮。']],
    [['ranger', 'n', '通行費：說一句好聽的。'], ['cael', 'n', '你的箭……射得很準？'], ['ranger', 's', '勉強及格。過吧。']],
    [['ranger', 'o', '噓——別動。門後有三隻、不，四隻。'], ['cael', 'n', '所以？'], ['ranger', 's', '所以我先過——開玩笑的。你先，我掩護你。']],
    [['ranger', 'n', '我在等人。'], ['cael', 'n', '等誰？'], ['ranger', 'a', '……不關你的事。讓開的是我，不是你，懂嗎？好了，過吧。']]
  ],
  chat: [
    [['ranger', 's', '你知道仙丘的時間跟外面不一樣嗎？我在這裡射了一百年的烏鴉，外頭只過了一個夏天。'], ['cael', 'n', '那你幾歲？'], ['ranger', 'a', '……問女士的年紀，在仙丘是要決鬥的。']],
    [['ranger', 'n', '茉莉甘的烏鴉老是偷我的箭羽。你下次見到她，替我抱怨一下。'], ['cael', 'n', '你自己去說。'], ['ranger', 's', '我才不要，她會把我的名字刻在渡口上。']],
    [['ranger', 'n', '你為什麼這麼想回人間？那裡的蘋果會爛，人會老。'], ['cael', 'n', '因為那裡有人在等我。'], ['ranger', 'n', '……真好。從來沒有人等過我。'], ['ranger', 's', '別那樣看我！開玩笑的啦。']],
    [['ranger', 'n', '烏娜女王說我太愛管凡人的閒事。'], ['cael', 'n', '你是嗎？'], ['ranger', 's', '當然是。不然誰陪你走這條無聊的路？']],
    [['ranger', 's', '我的弓是仙丘的紫杉做的，弦是月光擰成的。'], ['cael', 'n', '真的？'], ['ranger', 's', '……好啦，是羊腸。月光比較好聽嘛。']],
    [['ranger', 'n', '如果你哪天回到人間，記得在門口放一碗牛奶。我也許會去偷喝。'], ['cael', 'n', '……那不是給妖精的嗎？'], ['ranger', 's', '我就是妖精啊，笨蛋。']]
  ]
};
const CODEX_ORDER = ['cael', 'dagda', 'taranis', 'manannan', 'morrigan', 'lugh', 'brigid', 'cailleach', 'epona', 'cerridwen', 'cernunnos', 'ogma', 'arianrhod', 'nuada', 'aengus', 'puca', 'bard', 'smith', 'pilgrim', 'seer', 'glaistig', 'scathach', 'greenknight', 'myrddin', 'ranger', 'queen', 'dullahan', 'crom', 'dragon', 'beowulf', 'cethlenn', 'balor', 'beithir', 'ramhorn', 'oilliph', 'ddraig', 'caoranach', 'meiche'];

/* 劇本：每句為 [角色, 表情, 台詞]，信物旁白另附 { reward: 贈禮者代號 } */
const SCRIPT = {
  intro: [
    ['narr', 'n', '戰鼓停了。'],
    ['narr', 'n', '你記得矛尖穿過盾牌的聲音，記得倒下的時候，草地還是溫的。'],
    ['narr', 'n', '然後是黑暗。很長、很安靜的黑暗——直到有人往你臉上潑了一瓢熱湯。'],
    ['dagda', 's', '醒了？很好。我這鍋粥還沒煮壞過誰。'],
    ['cael', 'n', '……這是哪裡？我記得我已經——'],
    ['dagda', 'n', '死了？差一點。這裡是妖精塚的最深處，人間與彼世之間的門檻。'],
    ['dagda', 'n', '你的名字還沒被那個無頭的傢伙喊出口。在他喊出來之前，你還算半個活人。'],
    ['cael', 'a', '那我要回去。我的族人還在打仗。'],
    ['dagda', 's', '年輕人就是性急。往上三層，層層有人看門：無頭騎士、黃金偶像，最頂上是巴羅爾那隻老眼睛。'],
    ['dagda', 'n', '我們神族立過誓，不再踏進他的塔。但借點力氣給凡人——誓言可沒說不行。'],
    ['dagda', 's', '去吧。倒下了，就再回我這口大釜來。粥管夠。']
  ],
  god: {
    taranis: [['taranis', 'n', '凡人。抬頭。'], ['cael', 'n', '……雷聲在說話？'], ['taranis', 'a', '我的輪子滾過天空的時候，佛摩爾人的船就不敢靠岸。拿著，別讓它生鏽。']],
    manannan: [['manannan', 's', '別緊張，孩子，只是一點霧。'], ['manannan', 'n', '我是馬南南。你腳下每一條通往彼世的路，都得先過我的海。'], ['cael', 'n', '那你能直接送我回去嗎？'], ['manannan', 's', '能啊。但你會忘了自己是誰。還是用走的吧，帶上我的浪。']],
    morrigan: [['morrigan', 'n', '……'], ['cael', 'a', '你是誰？為什麼一直盯著我？'], ['morrigan', 's', '我在數，你還能死幾次。'], ['morrigan', 'n', '去吧，小戰士。讓他們看看厄兆長什麼樣子。']],
    lugh: [['lugh', 's', '喔？達格達這次撿回來的人，眼神不錯。'], ['cael', 'n', '你是……長臂魯格？'], ['lugh', 'n', '塔頂那個老頭是我外公。家醜。'], ['lugh', 's', '我打穿過他的眼睛一次。這次換你，別打偏了。']],
    brigid: [['brigid', 's', '你身上很冷。過來，靠近火一點。'], ['cael', 'n', '……謝謝。'], ['brigid', 'n', '我的火是用來打鐵、治病和寫詩的。不過要拿來擋幾支箭，也不是不行。']],
    cailleach: [['cailleach', 'n', '哼。又一個不肯乖乖躺下的。'], ['cael', 'n', '老婆婆，我趕時間——'], ['cailleach', 'a', '我把山堆起來的時候，你們的祖先還沒學會生火！'], ['cailleach', 'n', '……拿去。冬天站在你這邊。別弄丟了。']],
    cerridwen: [['cerridwen', 'n', '別動。你踩到我的藥草了。'], ['cael', 'n', '……抱歉。'], ['cerridwen', 's', '哦，會道歉。那可以活久一點。我這口釜熬了一年又一天，只有三滴是好東西，其他全是毒。'], ['cerridwen', 's', '好的那三滴，我只給一個人喝過——還是他偷的。毒嘛，我可以大方一點。']],
    cernunnos: [['narr', 'n', '林子忽然安靜下來。一個長著鹿角的男人坐在樹根上，腳邊趴著兩頭狼。'], ['cael', 'n', '你是……'], ['cernunnos', 'n', '……你聞起來，像迷路的鹿。'], ['cernunnos', 'n', '（狼站起來，走到你身邊坐下。）'], ['cernunnos', 's', '牠們說，跟你走。']],
    ogma: [['ogma', 's', '等一下！在你開口之前，讓我猜：「你是誰」、「我沒空」，然後是「好吧」。'], ['cael', 'n', '……你是誰？'], ['ogma', 's', '你看！我是奧格瑪。石頭上那些刻痕，每一道都是我想出來的。'], ['ogma', 'n', '我最好的武器是舌頭。第二好的，是連著舌頭的這條金鍊。借你第二好的。']],
    arianrhod: [['arianrhod', 'n', '你走的路，沒有天空。'], ['cael', 'n', '這裡是地底。'], ['arianrhod', 'n', '月亮不在乎。它照得到海底，就照得到你。'], ['arianrhod', 's', '拿著，這是我的輪子掉下來的一片。它會繞著你轉——在我的城裡，它們也是這樣繞著我。']],
    nuada: [['nuada', 'n', '站直。王在跟你說話。'], ['cael', 'n', '……哪一位王？'], ['nuada', 's', '第一位。也是頭被巴羅爾砍掉的那一位。'], ['nuada', 'n', '我這條銀臂擋過一支軍隊，就是沒擋住他的眼睛。你去替我擋。盾借你。']],
    aengus: [['aengus', 's', '嘿——你身上有思念的味道！好濃喔！'], ['cael', 'n', '……我只是想回家。'], ['aengus', 's', '那就是思念啊！我是安格斯，達格達的兒子。對，煮粥那個。別跟他說我又偷跑出來。'], ['aengus', 's', '來，這幾隻小鳥借你。牠們其實是吻。被親到的人，暫時就不想打架了。']],
    epona: [['epona', 's', '嘿！你跑得太慢了！'], ['cael', 'n', '我是用走的。'], ['epona', 's', '所以才說慢嘛！來，跟著我的馬蹄聲。巴羅爾的走廊很長，用走的會老死在裡面。']]
  },
  godLines: {
    taranis: ['雷輪又轉了一圈。伸手。', '佛摩爾人最怕打雷。讓他們多怕一點。', '抬頭挺胸。我的雷不借給駝背的人。'],
    manannan: ['浪來了，孩子。站穩。', '霧會替你藏住腳步聲。', '我的海今天心情不錯，多拿一點。'],
    morrigan: ['你還活著。真叫我意外。', '我的烏鴉說，下一個房間很熱鬧。', '別讓我白洗那件衣服。'],
    lugh: ['手別抖。瞄準了再放。', '替我向外公問好。用力一點問。', '我會的，你也學得會。來。'],
    brigid: ['來，先暖暖手。', '傷口讓我看看……好了，去吧。', '火會記得誰對它好。'],
    cailleach: ['又是你。冬天都快被你借光了。', '站直！這點風就發抖？', '……拿去。別凍著自己。'],
    cerridwen: ['又來討毒了？你的胃真好。', '火別太大，毒會老。', '別舔手指。上一個舔手指的，變成了詩人。'],
    cernunnos: ['……（他點了點頭，狼也點了點頭。）', '牠們餓了。你要去的地方，有得吃。', '樹根說，你走對路了。'],
    ogma: ['我想了一句很好的話要送你——啊，忘了。先拿鍊子。', '把他們綁在一起，他們就會聽彼此喊痛。這叫修辭。', '你今天話比較少。很好，留給我說。'],
    arianrhod: ['潮水剛轉。你來得正好。', '別追月亮，讓它繞著你。', '今晚是滿月。每一晚都是，只看你站在哪裡。'],
    nuada: ['肩膀放鬆，盾才擋得住。', '王不後退。你可以往旁邊閃，那不算。', '銀會黑，擦一擦就亮。人也是。'],
    aengus: ['你又想家了對不對！看得出來喔！', '小鳥們說牠們喜歡你。牠們平常只喜歡我。', '心碎的聲音其實很好聽。……不要跟別人說我講過。'],
    epona: ['快快快！馬都等得打呵欠了！', '你今天跑得比昨天快一點點喔！', '抓好韁繩——啊，你沒有馬。那抓好自己！']
  },
  puca: [['puca', 's', '嘿嘿嘿，稀客！半死不活的客人最好了，付錢爽快。'], ['cael', 'n', '你是……妖精？'], ['puca', 'n', '普卡！有時候是馬，有時候是山羊，今天是做生意的。環幣拿來，東西拿去，不二價！']],
  pucaLines: ['嘿嘿，又是你！錢帶夠了沒？', '今天的粥是昨天的，但價錢是今天的！', '不買也行，看一眼算你半個環幣——開玩笑的啦！'],
  boss: {
    beithir: {
      first: [['narr', 'n', '谷裡沒有風，你的頭髮卻一根根站了起來。'], ['narr', 'n', '岩縫裡滑出一段藍黑色的身體，一圈、兩圈、三圈。最後抬起來的不是頭，是一根帶著光的尾刺。'], ['cael', 'a', '老人家說過……被牠螫到，就往水邊跑。跑得比牠快就好。'], ['narr', 'n', '蛇吐了一下舌頭。遠處打了一聲雷，像是在替牠回答。']],
      again: [['narr', 'n', '空氣又開始刺刺的。藍黑色的身體在岩石間繞了一圈，尾刺對準了你。']],
      won: [['narr', 'n', '貝希爾認得你。牠這次先游到了泉水邊，把整池水圍了起來。'], ['cael', 's', '學得挺快。']],
      dead: '雷停了。……頭髮終於肯躺下來了。', deadWho: 'cael'
    },
    ramhorn: {
      first: [['narr', 'n', '石室正中央放著一口銀釜，釜身上刻滿了神、鹿、狗，還有一條長著羊角的蛇。'], ['narr', 'n', '你走近一步。浮雕上，蛇的位置是空的。'], ['cael', 'o', '……牠去哪了？'], ['narr', 'n', '身後有什麼東西，用角敲了兩下石頭。']],
      again: [['narr', 'n', '銀釜上，蛇的位置又空了。角敲石頭的聲音從背後傳來。']],
      won: [['narr', 'n', '蛇從釜身上抬起頭，不太情願地滑了下來。'], ['cael', 's', '我這次只是路過。……好啦，我知道你不信。']],
      dead: '（銀色的蛇游回釜上，慢慢變回了浮雕。）', deadWho: 'narr'
    },
    oilliph: {
      first: [['narr', 'n', '乾掉的河床盡頭有音樂。是風笛，吹得很快、很高興，還有點走音。'], ['cael', 'n', '……這種地方，誰在吹風笛？'], ['narr', 'n', '河床鼓了起來，一條巨大的長頸從泥裡抬高、再抬高。音樂聲是從牠肚子裡傳出來的。'], ['narr', 'n', '巨蟲看著你，表情非常疲倦。']],
      again: [['narr', 'n', '還是那首里爾舞曲。巨蟲把頭埋進泥裡，好像在求它停一下。']],
      won: [['narr', 'n', '肚子裡的風笛停了一拍。「喂！是上次那個小子嗎？替我跟外面的人說聲好！」'], ['cael', 's', '他說他很好。'], ['narr', 'n', '巨蟲看起來不太好。']],
      dead: '（泥水裡，有人把曲子吹完了最後一段。）', deadWho: 'narr'
    },
    ddraig: {
      first: [['narr', 'n', '湖水往兩邊分開。一紅一白兩條龍纏在一起，誰的牙都沒有鬆開。'], ['cael', 'a', '塔就是因為你們才一直塌的……上面的人蓋了又蓋，從來不知道底下有什麼。'], ['narr', 'n', '紅龍先看見了你，接著是白龍。一千年來第一次，牠們同時鬆了口。'], ['cael', 'a', '……不用這麼有默契。']],
      again: [['narr', 'n', '兩條龍又咬在一起了。聽見你的腳步，牠們同時轉過頭來。']],
      won: [['narr', 'n', '紅龍的鱗上還有你上次留下的痕跡。白龍低頭看了一眼那道傷，哼了一聲，像是在笑牠。'], ['cael', 's', '你也有一道，在尾巴上。']],
      dead: '塔……不會再塌了。', deadWho: 'cael'
    },
    caoranach: {
      first: [['narr', 'n', '湖水是紅的。岸邊堆著牛骨，一直堆到看不見的地方。'], ['narr', 'n', '骨堆頂上趴著一條毛茸茸的小蟲，只有你的手臂那麼長。'], ['cael', 'n', '就……這個？'], ['caoranach', 's', '好小，對不對？'], ['caoranach', 'n', '每一個人都這樣說。然後我就吃飽一點。然後，他們就不說了。']],
      again: [['caoranach', 's', '又縮回這麼小了。來嘛，靠近一點看。']],
      won: [['caoranach', 'n', '你上次從裡面把我割開。那個味道，我到現在還記得。'], ['cael', 'a', '那就別吞我。']],
      mid: '長大一點點了……再吃一口就好……', phase: '孩子們！媽媽餓了！', dead: '……又……變回……這麼小……'
    },
    meiche: {
      first: [['narr', 'n', '灰色的平原上坐著一個年輕人，披著鴉羽，胸口透出三團紅光，一下、一下地跳。'], ['meiche', 'n', '你身上有我母親的味道。她洗過你的衣服？'], ['cael', 'n', '……茉莉甘是你母親？'], ['meiche', 'n', '她沒提過我吧。沒有人提。眾神怕我心裡的蛇長大，就先把我殺了。'], ['meiche', 's', '他們說得對。蛇真的會長大。你要不要看看？']],
      again: [['meiche', 'n', '它們又長回來了。心也是。這就是最糟的地方。']],
      won: [['meiche', 's', '你又來殺我了。你至少每次都先打招呼。'], ['cael', 'n', '……我可以不打。'], ['meiche', 'n', '不行。它們快長大了。拔劍吧，趁我還認得你。']],
      mid: '第一顆……別管我，先殺掉那條蛇！', phase: '剩最後一顆了。它跳得好快……', dead: '……好安靜。……謝謝你。告訴她……我不冷。'
    },
    cethlenn: {
      first: [['narr', 'n', '塔頂沒有牆，只有海風。那個山一樣的身影背對著你坐著，一動也不動。擋在你面前的是一個蒙著眼的女人，手裡一支標槍。'], ['cethlenn', 'n', '小聲點。他睡著的時候，海才是平的。'], ['cael', 'a', '妳是誰？把門打開。'], ['cethlenn', 's', '凱思琳。那隻眼睛的妻子。我看過你走到這裡——也看過你倒在這裡，很多次。'], ['cethlenn', 'n', '回去問你們的達格達，我的標槍準不準。']],
      again: [['cethlenn', 'n', '又來了。這一次你會先往左躲。我看過。']],
      won: [['cethlenn', 'n', '上一次，不在我看見的裡面。我不喜歡這樣。'], ['cael', 's', '那就再讓妳看一次沒看過的。']],
      mid: '佛摩爾的子民，替王后開路。', phase: '夠了。我把眼罩拿下來——接下來的每一步，我都看過。', dead: '……這一段……我沒看過……別吵醒他……'
    },
    beowulf: {
      first: [['narr', 'n', '熔岩邊坐著一個披熊皮的老人，膝上橫著一把比他還長的劍。他的盔上立著一頭野豬——不是這片土地的樣式。'], ['beowulf', 'n', '我在等一頭龍。五十年前，牠欠我一條命。'], ['cael', 'n', '我只是路過。讓開，我要上塔。'], ['beowulf', 's', '路過的怪物，我空手折斷過不少。來——讓我看看你們這邊的戰士有幾斤重。']],
      again: [['beowulf', 'n', '又是你。龍還沒來，先拿你暖暖手。']],
      won: [['beowulf', 's', '上次那一下不錯。葛倫戴爾的母親也沒讓我這麼痛。'], ['cael', 's', '這次會更痛。']],
      phase: '劍斷了。無所謂——葛倫戴爾的手臂，我也是空手扯下來的。', dead: '哈……好……把我的火葬堆……搭在看得見海的地方……'
    },
    queen: {
      first: [['narr', 'n', '長廊盡頭沒有馬蹄聲。只有一圈蘑菇，和飄在圈子中央的一個人——金髮垂到地面，銀紗上全是露水。'], ['queen', 's', '我的騎士今晚去別處喊名字了。這一關，由我親自看。'], ['queen', 'n', '留下來吧，戰士。跳一支舞，只要一個晚上。'], ['cael', 'a', '妳們的一個晚上，是外面的一百年。我的族人等不了那麼久。'], ['queen', 'a', '那就別怪我的舞伴粗魯。']],
      again: [['queen', 's', '又回來了？上次那支舞，你只跳了一半。']],
      won: [['queen', 'a', '你踩壞了我的蘑菇圈。它長了三百年。'], ['cael', 's', '再給它三百年就是了。妳們不是最不缺時間嗎。']],
      mid: '弓手，替客人伴奏。', phase: '天黑了。仙丘的門，要關了。', dead: '……舞跳得不錯……下次……別踩我的裙子……'
    },
    dragon: {
      first: [['narr', 'n', '地面在震。熔岩的光裡，一顆、兩顆、三顆頭顱接連抬了起來。'], ['cael', 'a', '克魯阿罕的火龍……達格達說過，牠燒光過整個愛爾蘭的麥田。'], ['narr', 'n', '中間那顆頭盯著你，另外兩顆還半閉著眼。牠開始吸氣。']],
      again: [['narr', 'n', '三首火龍艾連．特雷亨又盤在洞口，鼻孔裡冒著煙。'], ['cael', 'n', '還是你。這次我記得往哪邊躲了。']],
      won: [['narr', 'n', '火龍認得你身上的焦味。牠的三條頸子同時繃直。'], ['cael', 's', '上次砍下的鱗片，我還留著一片。']],
      dead: '三顆頭……總算都安靜了。', deadWho: 'cael'
    },
    dullahan: {
      first: [['narr', 'n', '馬蹄聲停在你面前。騎士沒有頭——他把它提在手上，像提一盞燈。'], ['dullahan', 'n', '凱——爾——'], ['cael', 'a', '閉嘴。'], ['dullahan', 's', '還差一個音節。讓我把它說完，你就可以休息了。']],
      again: [['dullahan', 'n', '又是你。你的名字在我舌頭上都放涼了。']],
      won: [['dullahan', 'a', '上次你讓我很沒面子，小子。我的頭滾了三圈。'], ['cael', 's', '這次讓它滾遠一點。']],
      mid: '我的馬餓了。', dead: '……我還……記得……你的名字……'
    },
    crom: {
      first: [['narr', 'n', '十二塊立石圍成一圈。圓心的地面裂開，黃金在裂縫裡蠕動。'], ['crom', 'n', '頭生子……把頭生子……獻上來……'], ['cael', 'a', '這裡已經沒有人會向你下跪了。'], ['crom', 'a', '那就……用你的血……來澆我的田……']],
      again: [['crom', 'n', '你又來了……你聞起來……像祭品……']],
      won: [['crom', 'a', '我記得你的味道……上次……沒吃完……']],
      mid: '獵犬……把祭品……趕過來……', dead: '田……會荒……的……'
    },
    balor: {
      first: [['narr', 'n', '塔頂沒有牆，只有海風。一個山一樣的身影背對著你坐著。'], ['balor', 'n', '是誰讓凡人上來的。達格達？還是我那個不肖的外孫？'], ['cael', 'a', '我自己走上來的。把門打開，我要回家。'], ['balor', 'n', '門。你知道我這隻眼睛一睜開，你說的那個「家」會變成什麼樣子嗎？'], ['balor', 'a', '平常要四個人才抬得動我的眼瞼。今天我自己來。']],
      again: [['balor', 'n', '又是你。我的眼睛才剛闔上。']],
      won: [['balor', 'a', '你每打穿它一次，它就長回來一次。你撐得過我嗎，凡人？'], ['cael', 's', '撐不過也沒關係。下面有人替我熱著粥。']],
      mid: '佛摩爾的子民，上來！', phase: '看著我的眼睛。'
    }
  },
  /* 第一次打下塔頂：門開了，塔也塌了。king／queen 看最後一戰是誰，後半共用 */
  towerFall: {
    king: [['narr', 'n', '巨人向後倒下，像一座塔倒進海裡。那隻眼睛終於闔上。']],
    queen: [['narr', 'n', '王后跪了下去，標槍從她手裡滑落。她身後那個山一樣的身影動了一下——沒有醒。']],
    rest: [
      ['narr', 'n', '塔頂的門無聲地開了。霧散了一半，你聞到了草的味道。'], ['cael', 's', '……人間。'],
      ['narr', 'n', '你向前踏出一步。腳下的玻璃，裂了。'], ['cael', 'o', '塔在搖——'],
      ['morrigan', 'a', '抓緊！塔底下的東西醒了！'],
      ['narr', 'n', '整座塔往下沉。門、霧、草的味道，全都離你越來越遠。底下很深的地方，有兩個聲音在互相咆哮。']
    ]
  },
  towerRing: [
    ['narr', 'n', '巨人倒下。眼瞼上的金環碎成了三截——這一次，它沒有再長回來。'],
    ['lugh', 's', '打得好。比我當年還準。'],
    ['narr', 'n', '塔又開始往下沉。但這一次，你沒有回頭找門。'],
    ['cael', 'n', '我知道路。把底下的龍也叫起來，一次說完。']
  ],
  ending: [
    ['narr', 'n', '最後一聲龍吼在石壁間轉了很久，才慢慢沉下去。水面平了。水底有光——不是磷火，是早晨。'],
    ['narr', 'n', '你游向那道光。霧散了。你看見了岸，看見了草，看見遠處的營火。'],
    ['cael', 's', '……我回來了。'],
    ['narr', 'n', '你向前踏出一步。然後，霧又輕輕地合了起來。'],
    ['morrigan', 's', '別露出那種表情。門開了一瞬間——夠了。你的族人會以為那是一陣好風。'],
    ['morrigan', 'n', '回釜裡去吧，小戰士。下個季節，那隻眼睛會再睜開，底下的龍也會再翻身。']
  ],
  trueEnding: [
    ['narr', 'n', '龍閉上了眼睛。塔頂那三截金環還躺在原地，沒有一截長回來。'],
    ['narr', 'n', '這是一千年來的第一次：上面不晃了，底下也不吵了。'],
    ['morrigan', 's', '我把那件衣服燒了。以後不洗你的了。'],
    ['dagda', 's', '門會一直開著了。小子，你想回哪裡？'],
    ['cael', 'n', '……先回去看看他們。然後——'],
    ['cael', 's', '然後我會回來喝粥。'],
    ['narr', 'n', '你走進晨霧。這一次，霧沒有合上。'],
    ['narr', 'n', '【真結局】彼世歸途']
  ],
  /* 大釜旁與達格達的對話：依進度逐段解鎖，每段只播一次 */
  hub: [
    { id: 'h1', if: s => s.deaths >= 1, lines: [['dagda', 's', '回來啦。別擺那張臉，我年輕時也死過幾次。'], ['cael', 'n', '……你們神也會死？'], ['dagda', 'n', '會痛、會餓、會被自己的兒子氣死。喝粥，然後再上去。']] },
    { id: 'hr', if: () => runeTotal(SAVE.rune) > 0 || (SAVE.runes || 0) > 0 || Object.keys(SAVE.gifts || {}).length > 0, lines: [['dagda', 'n', '你撿到盧恩符石了？北方人的東西——那個叫貝武夫的老國王，腰上也掛了一袋。'], ['cael', 'n', '上面的刻痕……是字嗎？'], ['dagda', 's', '是名字的骨頭。每塊石頭只刻一個符號，每個符號只認一個人——雷暴是塔拉尼斯的，白晝是我的，紫杉是那個無頭鬼的。把石頭丟進我的釜火，它會自己找到它的主人。'], ['cael', 'n', '送錯人呢？'], ['dagda', 's', '送不錯。石頭不肯去。'], ['dagda', 'n', '收了禮，他們多半會回你一件隨身的小東西。出門前挑一件帶上——右手邊那座架子上。'], ['cael', 'n', '連巴羅爾也收？'], ['dagda', 's', '尤其是巴羅爾。沒人送過他東西。']] },
    { id: 'h2', if: s => s.deaths >= 2, lines: [['dagda', 'n', '你撿回來的歐甘石，丟進釜裡。每一塊都刻著某個亡者沒說完的話。'], ['cael', 'n', '這樣……不會冒犯他們嗎？'], ['dagda', 's', '他們比你更想看到那座塔倒下。']] },
    { id: 'h3', if: s => s.met.morrigan, lines: [['cael', 'n', '那位烏鴉女王……她看我的眼神，像在看一件洗不乾淨的衣服。'], ['dagda', 's', '哈！她在渡口洗誰的血衣，誰就要死。你那件她洗了三天——'], ['dagda', 'n', '——然後擰乾，收起來了。我活這麼久，沒見過她這樣。']] },
    { id: 'hy', if: () => SAVE.stats.runs >= 1 && !!(SAVE.story.seen || {}).hall && !(SAVE.story.seen || {}).yard, lines: [['dagda', 'n', '後門那邊有隻狗，從昨天坐到今天。叫牠進來，牠不肯。'], ['cael', 'n', '誰的狗？'], ['dagda', 'n', '芬恩的。牠在等人——我看，等的是你。'], ['dagda', 's', '門在南邊。去看看吧，順便替我瞧瞧蘋果熟了沒有。']] },
    { id: 'h4', if: s => s.kills.dullahan >= 1, lines: [['dagda', 's', '你把那無頭鬼打下馬了？好！'], ['cael', 'n', '可是他倒下前還在笑。他說我的名字，他「還記得」。'], ['dagda', 'a', '他是記名字的。只要巴羅爾的塔還在，他就能從霧裡再騎出來。要讓他永遠閉嘴，得去塔頂。']] },
    { id: 'hq', if: s => s.kills.queen >= 1, lines: [['dagda', 's', '你跟烏娜跳過舞了？還能自己走回來，了不起。'], ['cael', 'n', '她說只要一個晚上。'], ['dagda', 'n', '仙丘的一個晚上，夠人間的麥子收一百次。她宴席上的東西，一口都別碰。'], ['cael', 's', '所以我才回來喝你的粥。']] },
    { id: 'h5', if: () => SAVE.stats.best >= 9, lines: [['dagda', 'n', '俯伏之原……以前人們把頭生的孩子獻給那尊金偶像，換牛奶和穀子。'], ['cael', 'a', '為什麼沒有人阻止？'], ['dagda', 'n', '有。後來有個拿曲柄杖的外鄉人把它推倒了。但在彼世，被推倒的東西會一直倒著活下去。']] },
    { id: 'h6', if: s => s.kills.crom >= 1, lines: [['cael', 'n', '那條蛇的身體裡……全是孩子的哭聲。'], ['dagda', 'n', '現在安靜一點了，對吧。'], ['cael', 'n', '……嗯。'], ['dagda', 's', '那就值得。再來一碗？']] },
    { id: 'hd', if: s => s.kills.dragon >= 1, lines: [['cael', 'n', '克魯阿罕的那頭火龍，有三顆頭。'], ['dagda', 's', '三張嘴，一個胃。我年輕時跟牠比過誰吃得多。'], ['cael', 'n', '……誰贏了？'], ['dagda', 'n', '牠把我的湯匙也吞了。喝粥。']] },
    { id: 'hb', if: s => s.kills.beowulf >= 1, lines: [['cael', 'n', '俯伏之原有個外鄉的老國王。他說他在等一頭龍。'], ['dagda', 'n', '貝武夫。他跟那頭龍同歸於盡，船漂錯了方向，沒去成他們自己的殿堂。'], ['cael', 'n', '他倒下的時候在笑。'], ['dagda', 's', '他那種人，輸給像樣的對手比贏還高興。下次他會更用力，你等著。']] },
    { id: 'h7', if: () => SAVE.stats.best >= 17, lines: [['dagda', 'n', '看見那座玻璃塔了吧。巴羅爾把自己的女兒關在裡面，就為了躲一個預言。'], ['dagda', 'n', '預言說他會死在外孫手上。結果呢？魯格還是出生了，還是用一顆石頭把他的眼睛打穿了。'], ['cael', 'n', '那他為什麼還在？'], ['dagda', 'a', '在人間他死了。但恨意這種東西，在彼世會留下形狀。']] },
    { id: 'h8', if: s => s.deaths >= 6, lines: [['cael', 'n', '達格達。我每次從釜裡爬出來，都覺得……少了點什麼。'], ['dagda', 'a', '……你發現了。'], ['dagda', 'n', '重生不是白給的。釜會拿走一點你在人間的「被記得」。倒下太多次，上面就不再有人記得你的名字。'], ['cael', 'a', '那我就在被忘光之前打上去。'], ['dagda', 's', '這才像話。']] },
    { id: 'hc', if: s => s.kills.cethlenn >= 1, lines: [['dagda', 'a', '凱思琳！那女人的標槍在我身上開過一個洞，到現在下雨還會痛。'], ['cael', 'n', '她說她早就看過結局。'], ['dagda', 'n', '她看得見，所以她知道那座塔遲早要倒。知道了，還是守在那裡。'], ['dagda', 's', '這一點我倒是佩服。來，粥。']] },
    { id: 'hx1', if: () => SAVE.stats.best >= 25, lines: [['cael', 'n', '塔塌了。塔底下……是空的。有龍。'], ['dagda', 'n', '啊。牠們又醒了。'], ['cael', 'a', '你知道？你叫我爬塔的時候怎麼不說？'], ['dagda', 's', '我說了，你還會往上爬嗎？'], ['dagda', 'n', '紅的跟白的，在底下打了一千年。巴羅爾的塔就蓋在牠們背上，所以他才睡不好。人間的門，也在龍脈的另一頭。']] },
    { id: 'hx2', if: s => s.kills.oilliph >= 1, lines: [['dagda', 's', '你見到奧魯爾克了？那個風笛手！'], ['cael', 'n', '他在蟲的肚子裡。他說裡面音響很好。'], ['dagda', 's', '哈哈哈！他欠我三桶酒！三百年了，躲得真徹底！']] },
    { id: 'hx3', if: s => s.kills.meiche >= 1, lines: [['cael', 'n', '達格達。你認識一個叫梅赫的人嗎？'], ['dagda', 'n', '……'], ['dagda', 'n', '那件事，是我們做的。大家都說為了愛爾蘭。茉莉甘從那天起就沒再跟醫神說過一句話。'], ['cael', 'n', '他叫我轉告她，他不冷。'], ['dagda', 'n', '……這碗粥，你替我端去渡口。放著就好，別說話。']] },
    { id: 'hx4', if: s => s.kills.caoranach >= 1, lines: [['cael', 'n', '紅湖那條蟲，一開始只有這麼長。'], ['dagda', 's', '所有的大麻煩一開始都只有這麼長。'], ['dagda', 'n', '看見小麻煩要趁早踩。這是我活這麼久唯一學會的道理。第二個是：粥不能煮太稠。']] },
    { id: 'h9', if: () => SAVE.stats.wins >= 1, lines: [['dagda', 's', '聽說龍脈那頭的門開過了。整個彼世都在說你的名字，小子。'], ['cael', 'n', '我走到岸邊了。我聞到了草的味道。然後霧又合起來……我在這裡醒來。'], ['dagda', 'n', '巴羅爾的眼睛只閉一個季節。但門開的那一瞬間，夠讓人間的風吹進來，夠讓你的族人多撐一個冬天。'], ['dagda', 'n', '你可以不再上去。沒人會怪你。'], ['cael', 's', '……粥還有嗎？'], ['dagda', 's', '哈哈哈！管夠！']] },
    { id: 'h10', if: () => SAVE.stats.wins >= 2, lines: [['dagda', 'n', '魯格那孩子從不輕易把力量借給人。你知道他為什麼選你？'], ['cael', 'n', '因為我石頭丟得準？'], ['dagda', 's', '因為他當年也是這樣，一個人、一層一層打上去的。只是那時候，沒有人在下面替他熱粥。']] },
    { id: 'h11', if: s => SAVE.stats.wins >= 2 && s.kills.balor >= 1, lines: [['dagda', 'n', '巴羅爾眼瞼上的那個金環，已經被你敲出裂痕了。'], ['dagda', 'n', '再一次。再打穿它一次，它就再也睜不開。到那時，門會一直開著。'], ['cael', 'a', '到那時，我就能回去了。'], ['dagda', 's', '到那時，你想回哪裡就回哪裡。……不過我這裡，隨時歡迎你來喝粥。']] }
  ],
  hubIdle: ['粥在釜裡，路在上面。兩樣都別客氣。', '我的棍子一頭能打死九個人，另一頭能把他們救活。可惜今天輪不到我出手。', '豎琴？等你回來再彈給你聽。先上去。', '巴羅爾那老傢伙，年輕時其實是個不錯的酒伴。別說是我講的。'],
  deathLines: ['回來啦。粥還熱著。', '倒下不丟人。躺著不起來才丟人。', '我數過了，你這次比上次多走了幾步。', '先喝一碗，再罵巴羅爾。順序不能錯。'],
  winLines: ['哈哈哈！整座深淵都在抖，我的粥灑了半鍋！', '最底下那個也讓你打倒了？來，今天粥裡加肉！', '從塔頂摔到淵底，還能自己走回來。坐下，先吃。'],
  winTag: { ddraig: '兩條龍終於都不動了，湖面第一次這麼平。', caoranach: '紅湖慢慢退成清水，湖底再也沒有東西在動。', meiche: '三顆心都停了，渡鴉一隻接一隻飛走。' },
  lowHp: ['還沒完……', '只是擦傷。', '達格達的粥……我還不想喝。']
};

/* ===== 對話演出 ===== */
const Story = {
  active: false, auto: false, lines: null, i: 0, done: null, typing: false, full: '', shown: 0, timer: 0, wasPaused: false, barkT: 0, lastLow: -99,
  st() { const s = SAVE.story || (SAVE.story = {}); s.seen = s.seen || {}; s.met = s.met || {}; s.kills = s.kills || {}; s.deaths = s.deaths || 0; return s; },
  seen(id) { return !!this.st().seen[id]; },
  mark(id) { this.st().seen[id] = true; saveGame(); },
  init() {
    const d = this.el = document.createElement('div'); d.id = 'dlg';
    d.innerHTML = '<button class="dlg-skip" type="button">略過</button><div class="dlg-pt"><canvas width="800" height="1040"></canvas></div><div class="dlg-reward"></div><div class="dlg-box"><div class="dlg-name"></div><div class="dlg-text"></div><div class="dlg-hint">輕觸繼續</div></div>';
    document.body.appendChild(d);
    this.rewardEl = d.querySelector('.dlg-reward');
    this.cv = d.querySelector('canvas'); this.nameEl = d.querySelector('.dlg-name'); this.textEl = d.querySelector('.dlg-text'); this.ptEl = d.querySelector('.dlg-pt');
    d.addEventListener('click', e => { if (e.target.closest('.dlg-skip')) this.skip(); else this.tap(); });
    const b = this.barkEl = document.createElement('div'); b.id = 'bark'; document.body.appendChild(b);
  },
  play(lines, done) {
    if (this.auto || !lines || !lines.length) { if (done) done(); return; }
    if (this.active) { const prev = this.done; this.done = () => { if (prev) prev(); this.play(lines, done); }; return; }
    this.active = true; this.lines = lines; this.i = -1; this.done = done; this.wasPaused = G.paused; G.paused = true; Input.clear();
    // 旁白播放時先載入接下來的說話者，切表情共用同一張圖。
    for (const id of new Set(lines.map(ln => ln[0]))) portraitSheet(id);
    this.hideBark(); this.el.classList.add('on');
    this.next();
  },
  show(ln) {
    const who = ln[0], cs = CAST[who] || CAST.narr, narr = who === 'narr';
    this.el.classList.toggle('narr', narr); this.el.classList.toggle('right', who === 'cael'); this.el.style.setProperty('--c', cs.color);
    this.nameEl.innerHTML = narr ? '' : `<b>${cs.name}</b>${cs.title ? `<span>${cs.title}</span>` : ''}`;
    if (!narr) {
      showPortrait(this.cv, who, ln[1] || 'n', () => this.active && this.lines[this.i] === ln);
      this.ptEl.classList.remove('in'); void this.ptEl.offsetWidth; this.ptEl.classList.add('in');
    }
    const reward = ln[3]?.reward, pet = ln[3]?.pet;
    this.rewardEl.innerHTML = reward ? itemArt(reward, 'large') : pet ? `<div class="dlg-pet" style="--c:${(PETS[pet === 'sceo' ? 'bran' : pet === 'egg' ? 'dragon' : pet]).color}"><canvas width="${PET.size(pet, Math.max(1, PET.lvOf(pet === 'sceo' ? 'bran' : pet))) + 4}" height="${Math.round(PET.size(pet, Math.max(1, PET.lvOf(pet === 'sceo' ? 'bran' : pet))) * 0.92)}"></canvas></div>` : '';
    if (reward) itemHalo(this.rewardEl, CAST[reward].color); if (pet) PET.show(this.rewardEl.querySelector('canvas'), pet, ln[3].lv || (pet === 'egg' ? 2 : Math.max(1, PET.lvOf(pet === 'sceo' ? 'bran' : pet))), [[ln[3].pose || 'idle', 8]]);   // 夥伴的故事：旁白的時候把牠畫在上面
    this.full = ln[2]; this.shown = 0; this.typing = true; this.textEl.textContent = ''; this.who = who;
    clearInterval(this.timer); this.timer = setInterval(() => {
      this.shown++; this.textEl.textContent = this.full.slice(0, this.shown);
      if (this.shown >= this.full.length) { this.typing = false; clearInterval(this.timer); }
    }, 34);
  },
  next() { this.i++; if (this.i >= this.lines.length) return this.end(); this.show(this.lines[this.i]); },
  tap() { if (!this.active) return; if (this.typing) { this.typing = false; clearInterval(this.timer); this.textEl.textContent = this.full; } else { Sfx.play('select'); this.next(); } },
  skip() { if (this.active) this.end(); },
  end() {
    clearInterval(this.timer); this.active = false; this.el.classList.remove('on'); G.paused = this.wasPaused; Input.clear();
    const d = this.done; this.done = null; this.lines = null; if (d) d();
  },
  /* 不中斷遊戲的短句（戰鬥中的喊話） */
  bark(who, text, ex = 'n') {
    if (this.auto || this.active || !text) return; const cs = CAST[who] || CAST.narr, b = this.barkEl;
    b.style.setProperty('--c', cs.color); b.innerHTML = `${portraitAvatar(who, ex, '')}<div><b>${cs.name}</b><span></span></div>`; b.querySelector('span').textContent = text;
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(this.barkT); this.barkT = setTimeout(() => this.hideBark(), 2600 + text.length * 110);
  },
  hideBark() { clearTimeout(this.barkT); if (this.barkEl) this.barkEl.classList.remove('on'); },
  /* 下一段可播的大釜對話 */
  hubNext() { const s = this.st(); return SCRIPT.hub.find(h => !s.seen[h.id] && h.if(s)) || null; },
  talkDagda(done) { const h = this.hubNext(); if (h) this.play(h.lines, () => { this.mark(h.id); done(); }); else this.play([['dagda', 's', pick(SCRIPT.hubIdle)]], done); },
  bossIntro(done) {
    if (G.run && G.run.memo) { done(); return; }             // 立石裡的回憶：直接開打
    const id = bossDef().id, s = this.st(), b = SCRIPT.boss[id], key = 'boss_' + id;
    const deep = s.seen[key] && (s.kills[id] || 0) >= 3 && BOSS_DEEP[id] && !s.seen['deep_' + id] && !window.BT;   // 打倒三次以後：一段真心話
    const lines = !s.seen[key] ? b.first : deep ? BOSS_DEEP[id] : s.kills[id] ? b.won : b.again; this.play(lines, () => { this.mark(key); if (deep) { this.mark('deep_' + id); fateCheck(); } done(); });
  },
  bossKill(id) { if (G.run && G.run.memo) { const q = SCRIPT.boss[id]; if (q && q.dead) setTimeout(() => this.bark(q.deadWho || id, q.dead, q.deadWho ? 'n' : 'a'), 500); return; } const s = this.st(); s.kills[id] = (s.kills[id] || 0) + 1; saveGame(); const b = SCRIPT.boss[id]; if (b && b.dead) setTimeout(() => this.bark(b.deadWho || id, b.dead, b.deadWho ? 'n' : 'a'), 500); },
  lowHp() { if (G.t - this.lastLow < 25) return; this.lastLow = G.t; this.bark('cael', pick(SCRIPT.lowHp), 'a'); },
  met(id) { return id === 'cael' || (id === 'dagda' ? this.seen('intro') : id === 'puca' ? this.seen('puca') : (GODS[id] || NPCS[id]) ? !!this.st().met[id] : this.seen('boss_' + id)); }
};
