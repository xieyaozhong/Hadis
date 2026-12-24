'use strict';
/* ===== HADIS 彼世歸途 — 介面（DOM 疊層） ===== */
/* 有沒有買得起的禮可送（主選單「信物」上的小紅點） */
function ksCanGift() { return KEEPSAKES.some(k => { const r = SAVE.gifts[k.who] || 0; return r < 3 && (SAVE.rune[k.rune] || 0) >= RUNE_COST[r] && Story.met(k.who); }); }
/* 神器以武器代號、信物以贈禮者代號對應透明圖檔。 */
function itemArt(id, mode = '') {
  const w = WEAPONS[id], name = (w || KS_BY[id]).name, color = (w || CAST[id]).color;
  const art = `<img class="relic-img" data-item="${id}" src="assets/items/${id}.webp" alt="${name}" draggable="false">`;
  if (mode === 'large') return `<div class="relic-large" style="--c:${color}"><canvas width="800" height="800" aria-hidden="true"></canvas>${art}</div>`;
  if (mode === 'small') return `<span class="relic-small" style="--c:${color}">${art}</span>`;
  return `<button class="relic-thumb" style="--c:${color}" data-act="inspect" data-id="${id}" aria-label="放大查看${name}">${art}</button>`;
}
function codexTabs(active, inRun = false) {
  const tabs = [['characters', '人物誌'], ['boons', '祝福'], ['hammers', '武器強化']];
  return `<nav class="pc-nav" aria-label="遊戲圖鑑分類">${tabs.slice(inRun ? 1 : 0).map(([id, label]) =>
    `<button data-act="shelf" data-section="${id}" aria-pressed="${active === id}">${label}</button>`).join('')}</nav>`;
}
function powerArt(id, name, icon, color, mode) {
  const img = `<img class="relic-img" src="assets/powers/${id}.webp" data-power="${id}" data-icon="${icon}" data-color="${color}" alt="${name}" draggable="false">`;
  if (mode === 'large') return `<div class="relic-large" style="--c:${color}"><canvas width="800" height="800" aria-hidden="true"></canvas>${img}</div>`;
  if (mode === 'index') return `<button data-act="inspect" data-id="${id}" aria-label="${name}">${img}<span>${name}</span></button>`;
  return `<button class="relic-thumb power-thumb" style="--c:${color}" data-act="inspect" data-id="${id}" aria-label="放大查看${name}">${img}</button>`;
}
// 同名強化的圖案依使用的武器區分。選擇、升級與暫停共用這份資料。
function powerEntry(cd) {
  const { boon, hammer } = cd.look;
  const id = boon || G.P.weapon + '-' + hammer;
  const bd = boon && BOON_BY_ID[boon], source = bd ? (bd.duo ? duoNames(bd) : `${GODS[bd.god].name}　·　${WAYS[bd.god]}`) : '戈布紐之鎚';
  const art = mode => powerArt(id, cd.name, cd.icon, cd.color, mode);
  const details = `<div class="relic-source">${source}　·　${cd.tag}</div><p>${cd.desc}</p>`;
  return { id, art, name: cd.name, color: cd.color, details };
}
function itemHalo(container, color) {
  const c = container.querySelector('.relic-large canvas').getContext('2d');
  c.scale(2, 2); c.translate(0, 4); c.globalCompositeOperation = 'destination-over';
  ptKnotHalo(c, color);
}
// 離線素材尚未下載時顯示原武器圖示或信物所屬符石。
document.addEventListener('error', e => {
  const img = e.target;
  if (!img.matches?.('img.relic-img') || img.src.startsWith('data:')) return;
  if (img.dataset.power) {
    img.src = iconURL(img.dataset.icon, img.dataset.color, 256);
    return;
  }
  if (!img.dataset.item) return;
  const id = img.dataset.item, w = WEAPONS[id];
  img.src = iconURL(w ? w.icon : 'rune:' + KS_BY[id].rune, (w || CAST[id]).color, 256);
}, true);

const UI = {
  el: document.getElementById('ui'), open: false, on: {}, screen: '',
  show(name, html, handlers = {}) {
    this.el.innerHTML = `<div class="screen s-${name}"><div class="panel">${html}</div></div>`;
    this.el.classList.add('on'); this.open = true; this.on = handlers; this.screen = name; Input.clear();
    this.el.firstChild.scrollTop = 0; if (typeof SCENE !== 'undefined') SCENE.mount(this.el);
  },
  hide() { this.el.classList.remove('on'); this.el.innerHTML = ''; this.open = false; this.on = {}; this.screen = ''; Input.clear(); },
  img(type, col, cls = 'ic') { return `<img class="${cls}" alt="" src="${iconURL(type, col)}">`; },

  /* 各個畫面的「返回」：人在大廳就回大廳，否則回標題 */
  home() { if (HALL.on()) HALL.back(); else this.menu(); },
  homeName: () => HALL.on() ? G.room.yard ? '後院' : '大廳' : '主選單',

  /* ----- 主選單 ----- */
  menu() {
    fixRunes(); const s = SAVE, w = WEAPONS[s.weapon], wins = s.stats.wins, ks = s.keepsake && s.gifts[s.keepsake] ? KS_BY[s.keepsake] : null;
    const cp = cpInfo(); fixGeasa(); fateCheck(); const fu = fateUnclaimed(), gt = geisTotal(s.geis);
    const talked = Story.seen('intro'), hall = talked && s.stats.runs > 0 && !PX.failed, book = `<button class="btn" data-act="fates">${this.img('triskele', '#c9a8ff')}預言之書${fu ? '<em class="dot"></em>' : ''}</button>`;
    this.show('menu', `
      <div class="logo"><div class="crest">${this.img('triskele', '#f2c14a', 'crest-ic')}</div><h1>HADIS</h1><h2>彼世歸途</h2></div><div class="art"></div><p class="tag">倒在戰場上的你，在妖精塚深處醒來。<br>穿過迷霧與佛摩爾的黑塔，殺回人間。</p><div class="knot"></div>
      <div class="res"><span>${this.img('dark', '#c08bff')}<b>${s.dark}</b> 歐甘石</span><span>${this.img('key', '#cfe6ff')}<b>${s.keys}</b> 銀枝</span><span>${this.img('rune', '#8fe0c8')}<b>${runeTotal(s.rune)}</b> 盧恩</span></div>
      ${hall ? `${cp ? `<button class="btn primary" data-act="resume">繼續歸途<small>${cp.text}　·　${cp.weapon}</small></button>` : ''}<button class="btn ${cp ? '' : 'primary'}" data-act="hall">走進大廳${HALL.news() ? '<em class="dot"></em>' : ''}<small>升級、換武器、找人聊聊，再從大門出發</small></button><button class="btn" data-act="start">直接出發<small>${w.name}${ks ? '　·　' + ks.name : ''}</small></button>
      <div class="row tight"><button class="btn ghost" data-act="codex">圖鑑</button><button class="btn ghost" data-act="settings">設定</button><button class="btn ghost" data-act="help">操作說明</button></div>` : `${cp ? `<button class="btn primary" data-act="resume">繼續歸途<small>${cp.text}　·　${cp.weapon}</small></button><button class="btn" data-act="start">重新出發<small>${w.name}${ks ? '　·　' + ks.name : ''}</small></button>` : `<button class="btn primary" data-act="start">踏上歸途<small>${w.name}${ks ? '　·　' + ks.name : ''}</small></button>`}
      <div class="row tight"><button class="btn" data-act="weapons">${this.img('attack', '#ffe9b0')}神器庫</button><button class="btn" data-act="mirror">${this.img('cauldron', '#c08bff')}大釜</button>${Story.seen('intro') ? `<button class="btn" data-act="ks">${this.img('rune', '#8fe0c8')}信物${ksCanGift() ? '<em class="dot"></em>' : ''}</button>` : ''}</div>
      <div class="row tight">${talked ? `<button class="btn" data-act="talk">${portraitAvatar('dagda', 's')}達格達${Story.hubNext() ? '<em class="dot"></em>' : ''}</button>` : ''}<button class="btn" data-act="codex">${this.img('triskele', '#a8e8c0')}遊戲圖鑑</button>${talked ? book : ''}</div>
      <div class="row">${wins > 0 ? `<button class="btn ghost" data-act="geasa">誓禁${gt ? '　' + gt : ''}</button>` : ''}<button class="btn ghost" data-act="settings">設定</button><button class="btn ghost" data-act="help">操作說明</button></div>`}
      <p class="stats">出征 ${s.stats.runs} 次　·　逃脫 ${wins} 次　·　最深抵達第 ${s.stats.best} 間　·　擊殺 ${s.stats.kills}</p>
      <p class="tip">${pick(TIPS)}</p>`, {
      resume: () => { const go = () => { Sfx.init(); Sfx.play('boon'); if (!cpResume()) this.menu(); }; if (PX.ready || PX.failed) go(); else { this.show('load', '<h2>彼世歸途</h2><p class="tip">正在載入像素素材……</p>'); PX.wait(go); } },
      start: d => {
        if (cp && !d.sure) { const b = this.el.querySelector('[data-act=start]'); b.dataset.sure = '1'; b.innerHTML = '確定放棄上一輪？<small>已撿到的歐甘石、銀枝與符石會帶回來</small>'; return; }
        Sfx.init(); Sfx.play('boon');
        const go = () => { if (!SAVE.seenHelp) { SAVE.seenHelp = true; saveGame(); this.help(true); } else startRun(); };
        if (!Story.seen('intro')) { this.hide(); Story.play(SCRIPT.intro, () => { Story.mark('intro'); go(); }); } else go();
      },
      hall: () => { Sfx.init(); Sfx.play('door'); HALL.enter('walk'); },
      talk: () => { Sfx.init(); this.hide(); Story.talkDagda(() => this.menu()); },
      codex: () => this.codex(), ks: () => this.keepsakes(),
      settings: () => this.settings(() => this.menu()),
      weapons: () => this.weapons(), mirror: () => this.mirror(), help: () => this.help(false),
      geasa: () => this.geasa(), fates: () => this.fates()
    });
  },
  help(thenStart) {
    this.show('help', `
      <h3>操作說明</h3>
      <div class="help-grid">
        <div><h4>觸控</h4><ul><li><b>左半畫面拖曳</b>　移動</li><li><b>劍</b>　攻擊（按住連段，自動瞄準）</li><li><b>星</b>　特技；<b>按住蓄力</b>，放開出招</li><li><b>雙箭頭</b>　衝刺（期間無敵）</li><li><b>旋紋石</b>　施法（消耗充能）</li><li>房間淨空後，攻擊鍵會變成<b>互動鍵</b></li></ul></div>
        <div><h4>鍵盤與滑鼠</h4><ul><li><b>WASD</b>　移動　／　<b>滑鼠</b>　瞄準</li><li><b>左鍵／J</b>　攻擊</li><li><b>右鍵／K</b>　特技（按住蓄力）</li><li><b>空白鍵／Shift</b>　衝刺</li><li><b>Q／L</b>　施法</li><li><b>E／F</b>　互動　　<b>Esc</b>　暫停</li></ul></div>
      </div>
      <h4>戰鬥技巧</h4>
      <ul class="tips"><li><b>蓄力攻擊</b>　按住特技，腳下的圈縮到底就是蓄滿；閃光的那一瞬間放開，傷害再 +30%</li><li><b>格檔</b>　拿盾時按住特技舉盾，擋得住正面的攻擊（地上的火與陷阱擋不住）；剛舉起就擋到，會把攻擊彈開</li><li><b>突進攻擊</b>　衝刺途中或剛衝完時按攻擊，每把武器都有一招</li><li><b>看破</b>　衝刺剛好穿過敵人的攻擊，時間會變慢，下一擊傷害 +50%</li><li><b>取消收招</b>　攻擊後不必等動作做完，隨時可以衝刺</li><li><b>撞牆與撞人</b>　把敵人打飛到牆上或別的敵人身上，會再受傷並暈住</li><li><b>打斷</b>　敵人起手時打中就能中斷牠；身體亮橘邊的招式打不斷，要閃</li><li><b>破綻</b>　敵人出完招喘氣時，受到的傷害 +25%</li><li><b>破勢與處決</b>　首領血條下的金色細條打滿，牠會跪倒；這時靠近按攻擊，發動處決</li><li><b>拼刀</b>　敵人揮下來的瞬間出手，兩把武器會互相彈開，不會受傷</li><li><b>斬落</b>　近身武器揮到飛來的箭與飛刀，會把它斬成兩截</li></ul>
      <h4>流程</h4>
      <p class="para">清空房間裡的敵人 → 領取獎勵 → 從門上的圖示挑選下一間的獎勵。每一層有 ${ROOMS_PER_BIOME} 個房間：第 4 間是岔路（試煉、機關長廊、聖泉、邂逅），倒數第二間是營火，最後一間是首領。倒下後會在達格達的大廳醒來，<b>歐甘石</b>與<b>銀枝</b>都會保留。</p>
      <h4>達格達的大廳</h4>
      <ul class="tips"><li><b>大釜</b>　用歐甘石換永久強化</li><li><b>石座</b>　走過去就能換神器，沒喚醒的要用銀枝</li><li><b>爐子</b>　替神器淬鍊，每一級武器都會多長一截金邊；到第三級可以覺醒</li><li><b>信物架、預言之書、誓禁石</b>　送禮、領賞、加難度</li><li><b>木人</b>　試招，會算每秒傷害</li><li>頭上有<b>金色驚嘆號</b>的可以升級或領賞，<b>三個點</b>的有話想說；從<b>大門</b>出發</li></ul>
      <h4>後院</h4>
      <ul class="tips"><li>大廳南邊的<b>後門</b>走出去就是</li><li><b>夥伴</b>　一次帶一隻出門，牠會自己找敵人出手，敵人打不到牠。一起清完房間會累積默契，每升一級多一樣本事</li><li><b>銀蘋果樹</b>　一輪走超過三間房就會多結一顆，摘下來下一輪出發時吃掉</li><li><b>立石</b>　打倒過的首領會亮，摸著就能再打一次；被打中越少，拿到的獎牌越好。中央的火是連戰</li></ul>
      <p class="tip">像素素材：0x72「DungeonTileset II」（CC0）</p>
      <button class="btn primary" data-act="ok">${thenStart ? '出發' : '返回'}</button>`, { ok: () => thenStart ? startRun() : this.home() });
  },
  /* 圖鑑只讀取遊戲資料。試算與瀏覽位置都留在這次開啟的畫面中。 */
  powerCodex(section, { characters, god, origin = UI.homeName(), restore, startId } = {}) {
    const player = restore ? G.P : null;
    const top = this.el.firstChild.scrollTop;
    const back = () => {
      if (!restore) return this.home();
      restore();
      this.el.firstChild.scrollTop = top;
      this.el.querySelector('[data-act=library]')?.focus({ preventScroll: true });
    };
    const books = {
      boons: BOONS.map(def => ({ def, group: def.duo ? 'duo' : def.god, id: def.id })).sort((a, b) => (a.group === 'duo') - (b.group === 'duo')),
      hammers: WEAPON_ORDER.flatMap(group => HAMMERS[group].map(def => ({ def, group, id: group + '-' + def.id })))
    };
    const defaults = { boons: god, hammers: player?.weapon || SAVE.weapon };
    const current = { [section]: startId };
    let list, groups, active, rarity, lv;
    const move = step => select(list[(list.indexOf(active) + step + list.length) % list.length]);
    const group = id => select(list.find(item => item.group === id));
    const shelf = key => {
      if (key === 'characters') return characters();
      section = key;
      list = books[section];
      groups = [...new Set(list.map(item => item.group))];
      const boons = section === 'boons';
      screen.querySelector('.pc-total').textContent = list.length + (boons ? ' 項祝福' : ' 項強化');
      for (const b of screen.querySelectorAll('[data-act=shelf]')) b.setAttribute('aria-pressed', b.dataset.section === section);
      screen.querySelector('.pc-groups').innerHTML = groups.map(id => {
        const src = boons ? godInfo(id) : WEAPONS[id];
        return `<button data-act="group" data-id="${id}" style="--c:${src.color}">${boons ? this.img(id, src.color) : itemArt(id, 'small')}${src.name}</button>`;
      }).join('');
      active = null;
      select(list.find(item => item.id === current[section]) || list.find(item => item.group === defaults[section]) || list[0]);
    };
    this.show('archive', `
      <div class="cx-bar"><button data-act="back">‹ ${origin}</button><h3>遊戲圖鑑</h3><span class="pc-total"></span></div>
      ${codexTabs(section, !!player)}
      <div class="pc-groups" role="group" aria-label="選擇神明或神器"></div>
      <div class="pc-stage">
        <div class="pc-art"></div>
        <div class="pc-info">
          <div class="cx-step">
            <span></span>
            <button data-act="prev" aria-label="上一項">‹</button>
            <button data-act="next" aria-label="下一項">›</button>
          </div>
          <div class="pc-copy" aria-live="polite"><h2></h2><div class="pc-meta"></div><p></p></div>
          <div class="pc-trial">
            <div class="pc-rarity" role="group" aria-label="試算稀有度">${RARITY.map((r, i) => `<button data-act="rarity" data-i="${i}">${r.name}</button>`).join('')}</div>
            <div class="pc-level" role="group" aria-label="試算等級">
              <button data-act="lower" aria-label="降低等級">−</button><span></span><button data-act="raise" aria-label="提升等級">＋</button>
            </div>
            <small>${player ? '試算效果不會改變本輪能力' : '切換稀有度與等級，預覽祝福效果'}</small>
          </div>
        </div>
      </div>
      <div class="pc-tiles" role="group" aria-label="切換立繪"></div>`, {
      back, resume: back,
      shelf: d => { if (d.section !== section) shelf(d.section); },
      group: d => group(d.id),
      inspect: d => select(list.find(item => item.id === d.id)),
      prev: () => move(-1), next: () => move(1),
      rarity: d => { rarity = +d.i; effect(); },
      lower: () => { if (lv > 1) { lv--; effect(); } },
      raise: () => { lv++; effect(); },
      key: code => {
        if (code === 'ArrowLeft' || code === 'ArrowRight') move(code === 'ArrowLeft' ? -1 : 1);
        else if (code === 'ArrowUp' || code === 'ArrowDown') group(groups[(groups.indexOf(active.group) + (code === 'ArrowUp' ? -1 : 1) + groups.length) % groups.length]);
        else return false;
        return true;
      }
    });
    const screen = this.el.firstChild;
    function effect() {
      const { def } = active;
      screen.querySelector('.pc-copy p').innerHTML = def.god ? def.desc(boonVal({ def, rarity, lv })) : def.desc;
      screen.querySelector('.pc-trial').hidden = !def.god || !!def.fixed;
      if (!def.god || def.fixed) return;
      screen.querySelector('.pc-level span').textContent = 'Lv.' + lv;
      screen.querySelector('[data-act=lower]').disabled = lv === 1;
      for (const b of screen.querySelectorAll('[data-act=rarity]')) b.setAttribute('aria-pressed', +b.dataset.i === rarity);
    }
    function select(item) {
      const { def, id, group } = item, src = def.god ? godInfo(group) : WEAPONS[group];
      const art = (entry, mode) => powerArt(entry.id, entry.def.name, def.god ? group : 'hammer', src.color, mode);
      if (active?.group !== group) {
        screen.style.setProperty('--c', src.color);
        for (const b of screen.querySelectorAll('[data-act=group]')) b.setAttribute('aria-pressed', b.dataset.id === group);
        screen.querySelector('.pc-tiles').innerHTML = list.filter(entry => entry.group === group).map(entry => art(entry, 'index')).join('');
      }
      active = item;
      current[section] = id;
      const owned = def.god ? player?.boons[id] : player?.weapon === group && player.mods[def.id];
      rarity = owned?.rarity ?? 0;
      lv = owned?.lv ?? 1;
      screen.querySelector('.pc-art').innerHTML = art(item, 'large');
      itemHalo(screen, src.color);
      screen.querySelector('.cx-step span').textContent = `${String(list.indexOf(item) + 1).padStart(2, '0')} / ${list.length}`;
      screen.querySelector('.pc-copy h2').textContent = def.name;
      const tag = def.duo ? '兩位神的祝福都有時才會出現' : def.god ? WAYS[group] + '　·　' + SLOT_NAME[def.slot] + (def.fixed ? '　·　固定效果' : '') : '武器強化';
      const held = owned ? '本輪持有' + (def.god && !def.fixed ? `　${RARITY[rarity].name} Lv.${lv}` : '') : '';
      screen.querySelector('.pc-meta').innerHTML = `${def.duo ? duoNames(def) : src.name}　·　${tag}${held ? `<span>${held}</span>` : ''}`;
      for (const b of screen.querySelectorAll('.pc-tiles button')) b.setAttribute('aria-pressed', b.dataset.id === id);
      effect();
      screen.scrollTop = 0;
    }
    shelf(section);
  },
  /* 人物誌：圖鑑與文字列表共用相遇條件，瀏覽不推進羈絆劇情。 */
  codex(start = 'cael', expression = 'n', listTop = null) {
    const known = CODEX_ORDER.filter(id => Story.met(id));
    const labels = { n: '平常', s: '微笑', a: '嚴厲', o: '張口' };
    let id = known.includes(start) ? start : known[0], ex = expression;
    const roster = CODEX_ORDER.map(who => known.includes(who)
      ? `<button data-act="see" data-id="${who}" aria-label="${CAST[who].name}" title="${CAST[who].name}">${portraitAvatar(who, 'n')}</button>`
      : '<span class="cx-lock" role="img" aria-label="尚未相遇" title="尚未相遇"></span>').join('');
    const faces = [...PT_FRAMES].map(key => `<button data-act="face" data-ex="${key}"><span></span>${labels[key]}</button>`).join('');
    const toList = () => this.codexList(id, ex, listTop || 0);
    const back = listTop === null ? () => this.home() : toList;
    const step = amount => select(known[(known.indexOf(id) + amount + known.length) % known.length]);
    const single = known.length === 1 ? 'disabled' : '';
    this.show('codex', `
      <div class="cx-bar">
        <button data-act="back">‹ ${listTop === null ? UI.homeName() : '人物列表'}</button>
        <h3>遊戲圖鑑</h3>
        <button data-act="switch">${listTop === null ? '人物列表' : UI.homeName()}</button>
      </div>
      ${codexTabs('characters')}
      <div class="cx-stage">
        <canvas width="800" height="1040" role="img"></canvas>
        <div class="cx-details">
          <div class="cx-step">
            <span>已相遇　${known.length} / ${CODEX_ORDER.length}</span>
            <button data-act="prev" aria-label="上一位角色" ${single}>‹</button>
            <button data-act="next" aria-label="下一位角色" ${single}>›</button>
          </div>
          <div class="cx-text" aria-live="polite"></div>
          <button class="cx-quote" data-act="replay"><span></span><b>▶　重播台詞</b></button>
          <div class="cx-faces" role="group" aria-label="切換表情">${faces}</div>
        </div>
      </div>
      <div class="cx-roster" role="group" aria-label="切換角色">${roster}</div>`, {
      back, resume: back, switch: listTop === null ? toList : () => this.home(),
      shelf: d => {
        if (d.section !== 'characters') this.powerCodex(d.section, { god: id, characters: () => this.codex(id, ex, listTop) });
      },
      see: d => select(d.id), prev: () => step(-1), next: () => step(1),
      face: d => changeFace(d.ex),
      replay: () => {
        Sfx.init();
        this.el.classList.remove('on');
        Story.play([[id, ex, CAST[id].line]], () => {
          this.el.classList.add('on');
          quote.focus({ preventScroll: true });
        });
      },
      key: code => {
        if (code === 'ArrowLeft' || code === 'ArrowRight') step(code === 'ArrowLeft' ? -1 : 1);
        else if (code === 'ArrowUp' || code === 'ArrowDown') changeFace(PT_FRAMES[(ptFrame(ex) + (code === 'ArrowUp' ? 3 : 1)) % 4]);
        else if (/^Digit[1-4]$/.test(code)) changeFace(PT_FRAMES[Number(code.slice(-1)) - 1]);
        else return false;
        return true;
      }
    });
    const screen = this.el.firstChild, stage = screen.querySelector('.cx-stage');
    const canvas = stage.querySelector('canvas'), quote = stage.querySelector('.cx-quote');
    const buttons = stage.querySelectorAll('[data-act="face"]');
    function changeFace(key) {
      ex = key;
      screen.scrollTop = 0;
      for (const b of buttons) b.setAttribute('aria-pressed', b.dataset.ex === key);
      canvas.setAttribute('aria-label', `${CAST[id].name}，${labels[key]}`);
      const who = id;
      showPortrait(canvas, who, key, () => canvas.isConnected && id === who && ex === key);
    }
    function select(who) {
      if (!known.includes(who)) return;
      id = who;
      const cs = CAST[id], bp = Bonds.progress(id);
      const progress = bp ? `<span>故事 ${bp[0]} / ${bp[1]}${bp[0] >= bp[1] ? ' 完' : ''}</span>` : '';
      screen.style.setProperty('--c', cs.color);
      stage.querySelector('.cx-text').innerHTML = `<h2>${cs.name}</h2><div>${cs.title}${progress}</div><p>${cs.bio}</p>`;
      quote.firstChild.textContent = '「' + cs.line + '」';
      for (const b of buttons) b.firstChild.innerHTML = portraitAvatar(id, b.dataset.ex);
      for (const b of screen.querySelectorAll('[data-act="see"]')) b.setAttribute('aria-pressed', b.dataset.id === id);
      changeFace(ex);
    }
    select(id);
  },
  codexList(id, ex, scrollTop) {
    const rows = CODEX_ORDER.map(who => {
      if (!Story.met(who)) return '<div class="item cx unk"><i class="av big"></i><div class="info"><b>？？？</b><span class="sub">尚未相遇</span></div></div>';
      const cs = CAST[who], bp = Bonds.progress(who);
      const progress = bp ? `　·　故事 ${bp[0]} / ${bp[1]}${bp[0] >= bp[1] ? ' 完' : ''}` : '';
      return `<button class="item cx" data-act="see" data-id="${who}" style="--c:${cs.color}">${portraitAvatar(who, 'n', 'av big')}<div class="info"><b>${cs.name}</b><span class="sub">${cs.title}${progress}</span><p>${cs.bio}</p></div></button>`;
    }).join('');
    const back = () => this.codex(id, ex);
    this.show('list', `<div class="cx-bar"><button data-act="back">‹ 立繪圖鑑</button><h3>人物誌</h3><button data-act="menu">${UI.homeName()}</button></div>
      ${codexTabs('characters')}
      <p class="para c">點選已相遇的角色，查看立繪、切換表情或重播台詞。</p>
      <div class="items">${rows}</div><button class="btn" data-act="back">返回立繪圖鑑</button>`, {
      back, resume: back, menu: () => this.home(),
      shelf: d => {
        if (d.section === 'characters') return back();
        const top = this.el.firstChild.scrollTop;
        this.powerCodex(d.section, { god: id, characters: () => this.codexList(id, ex, top) });
      },
      see: d => this.codex(d.id, ex, this.el.firstChild.scrollTop)
    });
    this.el.firstChild.scrollTop = scrollTop;
  },
  /* 奧格姆石碑之謎：三選一 */
  riddle(q, done) {
    G.paused = true; const opts = [q[1]].concat(q[2]).sort(() => Math.random() - 0.5);
    this.show('choice', `<div class="god" style="--c:#8ad0ff">${SCENE.art('riddle')}<h3>奧格姆石碑</h3><p class="quote">石上的刻痕慢慢浮出字來：</p><p class="para c" style="font-size:17px;line-height:1.7">「${q[0]}」</p></div>
      <div class="cards">${opts.map((o, i) => `<button class="card" data-act="ans" data-i="${i}" style="--c:#8ad0ff"><div class="cinfo"><b>${o}</b></div></button>`).join('')}</div>`, {
      ans: d => { const ok = opts[+d.i] === q[1]; this.hide(); G.paused = false; Sfx.play(ok ? 'boon' : 'deny'); done(ok); }
    });
  },
  /* 血誓祭壇：立誓換獎勵 */
  altar(done) {
    this.show('choice', `<div class="god" style="--c:#ff5a5a">${SCENE.art('altar')}<h3>血誓祭壇</h3><p class="quote">「以血立誓者，得金與石。」</p>
      <p class="para c">立下血誓：立刻得到 <b>60 環幣</b>與 <b>2 塊盧恩符石</b>；代價是<b>接下來三間房</b>，敵人生命 +35%、傷害 +25%。</p></div>
      <div class="cards"><button class="card" data-act="yes" style="--c:#ff5a5a"><div class="cinfo"><b>立下血誓</b><span>拿走獎勵，承擔代價</span></div></button>
      <button class="card" data-act="no" style="--c:#8a8a8a"><div class="cinfo"><b>離開</b><span>什麼也不做（之後還能回來）</span></div></button></div>`, {
      yes: () => { this.hide(); done(true); }, no: () => { this.hide(); done(false); }
    });
  },
  /* 從列表點開立繪，左右切換只瀏覽、不變更裝備或消耗符石。 */
  inspectItem(start, leave) {
    const weapon = !!WEAPONS[start], top = this.el.firstChild ? this.el.firstChild.scrollTop : 0;
    const order = weapon ? WEAPON_ORDER : KEEPSAKES.filter(k => Story.met(k.who)).map(k => k.who);
    if (!order.includes(start)) return;
    const back = () => {
      if (leave) return leave(); if (weapon) this.weapons(); else this.keepsakes();
      this.el.firstChild.scrollTop = top;
      this.el.querySelector(`.relic-thumb[data-id="${start}"]`)?.focus({ preventScroll: true });
    };
    const entries = order.map(id => {
      const w = WEAPONS[id], k = KS_BY[id], cs = w || CAST[id];
      let info;
      if (w) {
        const state = SAVE.weapon === id ? '已裝備' : SAVE.weapons[id] ? '已喚醒' : `喚醒需 ${w.cost} 銀枝`;
        const f = FORGE.get(id); info = `<div class="relic-source">${w.tag}</div><p>${w.info}</p>${f.t || f.a ? `<p>淬鍊 ＋${f.t}：攻擊與特技傷害 +${f.t * TEMPER.per}%${f.a ? `<br>覺醒．${AWK[id].name}：${AWK[id].desc}` : ''}</p>` : ''}<small>${state}</small>`;
      } else {
        const level = SAVE.gifts[id] || 0, rn = RUNES[k.rune];
        const ranks = k.v.map((v, i) => `<li class="${level === i + 1 ? 'current' : ''}"><b>第 ${i + 1} 級</b>${k.desc(v)}</li>`).join('');
        info = `<div class="relic-source">${portraitAvatar(id, 's')}${cs.name}的回禮</div>
          <ol>${ranks}</ol><small>${this.img('rune:' + k.rune, cs.color)}${rn.name}（${rn.mean}） · ${level ? (SAVE.keepsake === id ? '佩戴中' : '已獲得') + ' · 第 ' + level + ' 級' : '尚未獲得'}</small>`;
      }
      return { id, name: (w || k).name, color: cs.color, art: mode => itemArt(id, mode), details: info };
    });
    this.artGallery(weapon ? '神器庫' : '盧恩信物', entries, start, back);
  },
  // 共用大圖檢視，返回時重建原選項與動畫，保留捲動位置。
  inspectPowers(start, powers, restore) {
    const top = this.el.firstChild.scrollTop;
    this.artGallery('祝福與強化', powers, start, () => {
      restore();
      this.el.firstChild.scrollTop = top;
      this.el.querySelector(`.power-thumb[data-id="${start}"]`)?.focus({ preventScroll: true });
    });
  },
  artGallery(title, entries, start, back) {
    let index = entries.findIndex(e => e.id === start);
    if (index === -1) return;
    const move = d => { index = (index + d + entries.length) % entries.length; render(); };
    const disabled = entries.length === 1 ? 'disabled' : '';
    this.show('relic', `
      <div class="cx-bar"><button data-act="back">‹ 返回</button><h3>${title}</h3><span></span></div>
      <div class="relic-view">
        <div class="relic-stage"></div>
        <div class="relic-info">
          <div class="cx-step"><span></span>
            <button class="mini" data-act="prev" aria-label="上一件" ${disabled}>‹</button>
            <button class="mini" data-act="next" aria-label="下一件" ${disabled}>›</button>
          </div>
          <div class="relic-copy" aria-live="polite"></div>
        </div>
      </div>
      <div class="relic-strip" role="group" aria-label="切換立繪">${entries.map(e => e.art()).join('')}</div>`, {
      back, resume: back, prev: () => move(-1), next: () => move(1),
      inspect: d => { index = entries.findIndex(e => e.id === d.id); render(); },
      key: code => {
        if (code !== 'ArrowLeft' && code !== 'ArrowRight') return false;
        move(code === 'ArrowLeft' ? -1 : 1); return true;
      }
    });
    const screen = this.el.firstChild;
    const render = () => {
      const { id, color, name, art, details } = entries[index];
      screen.style.setProperty('--c', color);
      screen.querySelector('.relic-stage').innerHTML = art('large');
      itemHalo(screen, color);
      screen.querySelector('.cx-step span').textContent = `${String(index + 1).padStart(2, '0')} / ${entries.length}`;
      screen.querySelector('.relic-copy').innerHTML = `<h2>${name}</h2>${details}`;
      for (const b of screen.querySelectorAll('.relic-thumb')) b.setAttribute('aria-pressed', b.dataset.id === id);
      screen.scrollTop = 0;
    };
    render();
  },
  /* 盧恩信物：把符石送給見過的人，換一件開局佩戴的信物 */
  keepsakes() {
    fixRunes(); const s = SAVE, img = this.img.bind(this), bag = s.rune;
    const groups = KS_GROUPS.map(([g, title]) => {
      const list = KEEPSAKES.filter(k => k.g === g).map(k => {
        const cs = CAST[k.who];
        if (!Story.met(k.who)) return `<div class="item cx unk"><i class="av big"></i><div class="info"><b>？？？</b><span class="sub">尚未相遇</span></div></div>`;
        const r = s.gifts[k.who] || 0, cur = r && s.keepsake === k.who, cost = r < 3 ? RUNE_COST[r] : 0, have = bag[k.rune] || 0, rn = RUNES[k.rune], ri = img('rune:' + k.rune, cs.color, 'ic rn');
        const pips = [0, 1, 2].map(i => `<i class="${i < r ? 'on' : ''}"></i>`).join('');
        const gift = r < 3 ? `<button class="btn small ${have >= cost ? '' : 'dis'}" data-act="gift" data-id="${k.who}">${ri}${cost} 贈送</button>` : '<span class="pill on">已滿</span>';
        const wear = !r ? '' : cur ? '<span class="pill on">佩戴中</span>' : `<button class="btn small" data-act="wear" data-id="${k.who}">佩戴</button>`;
        const txt = (r ? '' : '贈送一塊符石即可獲得。') + k.desc(k.v[Math.max(0, r - 1)]);
        const next = r && r < 3 ? `<small class="nx">再送 ${cost} 塊升級：${k.desc(k.v[r])}</small>` : '';
        return `<div class="item ks relic-row ${cur ? 'cur' : ''}" style="--c:${cs.color}">${itemArt(k.who)}<div class="info"><b>${k.name}</b><span class="sub">${portraitAvatar(k.who, 's')}${cs.name} · ${cs.title}</span><span class="need">${ri}收「${rn.name}」符石（${rn.mean}）　持有 <b>${have}</b></span><p>${txt}</p>${next}<div class="pips">${pips}</div></div><div class="act">${gift}${wear}</div></div>`;
      }).join('');
      return `<h4>${title}</h4><div class="items">${list}</div>`;
    }).join('');
    const back = () => { const sc = this.el.firstChild.scrollTop; this.keepsakes(); this.el.firstChild.scrollTop = sc; };
    const chips = KEEPSAKES.filter(k => bag[k.rune]).map(k => `<span style="--c:${CAST[k.who].color}">${img('rune:' + k.rune, CAST[k.who].color)}<b>${bag[k.rune]}</b> ${RUNES[k.rune].name}</span>`).join('');
    this.show('keepsakes', `<h3>盧恩信物</h3><p class="para c">贈送符石換取信物，出發前可佩戴一件。<br>點選插畫可放大查看各級效果。</p>
      <div class="res bag">${chips || '<span>手上還沒有符石</span>'}</div>${groups}<button class="btn" data-act="back">返回</button>`, {
      back: () => this.home(),
      inspect: d => this.inspectItem(d.id), resume: () => this.home(),
      wear: d => { SAVE.keepsake = d.id; saveGame(); Sfx.play('select'); back(); },
      gift: d => {
        const k = KS_BY[d.id], r = SAVE.gifts[d.id] || 0, cost = RUNE_COST[r]; if (r >= 3 || (SAVE.rune[k.rune] || 0) < cost) { Sfx.play('deny'); return; }
        SAVE.rune[k.rune] -= cost; if (!SAVE.rune[k.rune]) delete SAVE.rune[k.rune]; SAVE.gifts[d.id] = r + 1; if (!SAVE.keepsake || !SAVE.gifts[SAVE.keepsake]) SAVE.keepsake = d.id; saveGame(); fateCheck(); Sfx.play('boon');
        const sc = this.el.firstChild.scrollTop, nm = CAST[k.who].name, v = k.voice || k.who; this.hide();
        const rn = RUNES[k.rune], many = cost > 1 ? ` ${cost} 塊` : '';
        Story.play([['narr', 'n', r ? `你把${many}刻著「${rn.mean}」的${rn.name}符石丟進釜火。石頭認得路，自己往${nm}那裡去了。` : `你把刻著「${rn.mean}」的${rn.name}符石丟進達格達的釜火。火苗竄起來，石頭朝著${nm}的方向飛走了——那是${nm}的符號。`], [v, v === 'narr' ? 'n' : 's', k.line[r]],
          ['narr', 'n', r ? `「${k.name}」升到第 ${r + 1} 級。` : `釜火裡浮出一件東西——你得到了信物「${k.name}」。`, { reward: k.who }]], () => { this.keepsakes(); this.el.firstChild.scrollTop = sc; });
      }
    });
  },
  weapons() {
    const cards = WEAPON_ORDER.map(id => {
      const w = WEAPONS[id], own = SAVE.weapons[id], cur = SAVE.weapon === id;
      const act = cur ? `<span class="pill on">已裝備</span>` : own ? `<button class="btn small" data-act="equip" data-id="${id}">裝備</button>` : `<button class="btn small ${SAVE.keys >= w.cost ? '' : 'dis'}" data-act="unlock" data-id="${id}">${this.img('key', '#cfe6ff')}${w.cost} 喚醒</button>`;
      return `<div class="item weapon-card ${cur ? 'cur' : ''} ${own ? '' : 'locked'}" style="--c:${w.color}">${itemArt(id)}<div class="info"><b>${w.name}</b><span class="sub">${w.tag}</span><p>${w.info}</p></div><div class="act">${act}</div></div>`;
    }).join('');
    this.show('armory', `<h3>神器庫</h3><p class="para c">以銀枝喚醒武具，點選插畫放大查看。</p><div class="res"><span>${this.img('key', '#cfe6ff')}<b>${SAVE.keys}</b> 銀枝</span></div><div class="items">${cards}</div><button class="btn" data-act="back">返回</button>`, {
      back: () => this.home(),
      inspect: d => this.inspectItem(d.id), resume: () => this.home(),
      equip: d => { SAVE.weapon = d.id; saveGame(); Sfx.play('select'); this.weapons(); },
      unlock: d => { const w = WEAPONS[d.id]; if (SAVE.keys < w.cost) { Sfx.play('deny'); return; } SAVE.keys -= w.cost; SAVE.weapons[d.id] = true; SAVE.weapon = d.id; saveGame(); Sfx.play('boon'); this.weapons(); }
    });
  },
  /* 設定：主選單與暫停畫面共用，back＝返回時要去的畫面 */
  settings(back) {
    const s = SAVE, sh = s.shake === undefined ? 1 : s.shake, bz = s.btnSize === undefined ? 1 : s.btnSize, sw = v => v ? '開' : '關';
    const row = (id, name, sub, val, on) => `<button class="item set ${on ? 'cur' : ''}" data-act="${id}" style="--c:#a8e8c0"><div class="info"><b>${name}</b><p>${sub}</p></div><span class="pill ${on ? 'on' : ''}">${val}</span></button>`;
    this.show('list', `<h3>設定</h3><div class="items">
      ${row('aid', '達努的庇佑', `輔助模式：受到的傷害減少 ${aidPct()}%，每倒下一次再減 2%（最多 60%）。隨時可開關，不影響劇情與獎勵。`, sw(s.aid), s.aid)}
      ${row('sfx', '音效', '揮擊、受擊與介面聲', sw(s.sfx), s.sfx)}
      ${row('music', '音樂', '各層與首領的配樂', sw(s.music), s.music)}
      ${row('haptic', '震動', '命中與受傷時震動（手機需支援）', sw(s.haptic !== false), s.haptic !== false)}
      ${row('shake', '畫面晃動', '重擊與爆炸時的鏡頭晃動', sh >= 1 ? '強' : sh > 0 ? '弱' : '關', sh > 0)}
      ${row('nums', '傷害數字', '打中敵人時跳出的數字', sw(s.nums !== false), s.nums !== false)}
      ${row('light', '光影', '火把、招式與爆炸會照亮周圍；手機發燙或變慢時可以關掉', sw(s.light !== false), s.light !== false)}
      ${row('btn', '觸控按鍵大小', '右下角攻擊、衝刺等按鍵', ['小', '中', '大'][bz], true)}
      </div><button class="btn primary" data-act="back">返回</button>`, Object.assign({ back, resume: back }, ...[
      ['aid', () => { s.aid = !s.aid; }], ['sfx', () => { s.sfx = !s.sfx; }], ['music', () => { s.music = !s.music; Music.setOn(s.music); if (s.music && G.state !== 'play') Music.set('hub'); }],
      ['haptic', () => { s.haptic = s.haptic === false; buzz(20); }], ['shake', () => { s.shake = sh >= 1 ? 0.45 : sh > 0 ? 0 : 1; }], ['nums', () => { s.nums = s.nums === false; }], ['light', () => { s.light = s.light === false; }], ['btn', () => { s.btnSize = (bz + 1) % 3; refit(); }]
    ].map(([k, f]) => ({ [k]: () => { f(); saveGame(); const y = this.el.firstChild.scrollTop; this.settings(back); this.el.firstChild.scrollTop = y; } }))));
  },
  /* 誓禁：逐條加減禁制 */
  geasa() {
    fixGeasa(); const gs = SAVE.geis, tot = geisTotal(gs);
    const rows = GEASA.map(g => {
      const l = gs[g.id] || 0, pips = Array.from({ length: g.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
      return `<div class="item geis ${l ? 'cur' : ''}" style="--c:#ff9a6a"><div class="info"><b>${g.name}</b><p>${l ? g.desc(l) : '<span class="off">未立誓</span>　' + g.desc(1)}${l && l < g.max ? `<br><small class="nx">再加一級：${g.desc(l + 1)}</small>` : ''}</p><div class="pips">${pips}</div></div><div class="act"><button class="btn small ${l ? '' : 'dis'}" data-act="dn" data-id="${g.id}">−</button><button class="btn small ${l < g.max ? '' : 'dis'}" data-act="up" data-id="${g.id}">＋</button></div></div>`;
    }).join('');
    const set = (id, d) => { const g = GEIS_BY[id], l = SAVE.geis[id] || 0, n = clamp(l + d, 0, g.max); if (n === l) { Sfx.play('deny'); return; } if (n) SAVE.geis[id] = n; else delete SAVE.geis[id]; SAVE.heat = geisTotal(SAVE.geis); saveGame(); Sfx.play('select'); const sc = this.el.firstChild.scrollTop; this.geasa(); this.el.firstChild.scrollTop = sc; };
    this.show('list', `<h3>誓禁（蓋許）</h3><p class="para c">凱爾特的英雄都背著禁制。立下的禁制越重，路越難走——但神族也更看得起你。</p>
      <div class="heat"><span>禁制值</span><b>${tot}</b><small>歐甘石 +${15 * tot}%　·　逃脫時另得 ${100 + 20 * tot} 歐甘石${fc('geisWin') ? `　·　最高紀錄：背著 ${fc('geisWin')} 點逃脫` : ''}</small></div>
      <div class="items">${rows}</div><div class="row"><button class="btn ghost" data-act="clear">全部解除</button><button class="btn" data-act="back">返回</button></div>`, {
      back: () => this.home(), up: d => set(d.id, 1), dn: d => set(d.id, -1),
      clear: () => { SAVE.geis = {}; SAVE.heat = 0; saveGame(); Sfx.play('select'); this.geasa(); }
    });
  },
  /* 預言之書：應驗了就能領賞 */
  fates(msg) {
    fateCheck(); const f = fs(), n = FATES.filter(p => f.done[p.id]).length;
    const rows = FATES.map(p => {
      const [a, b] = p.need(), done = f.done[p.id], got = f.got[p.id], rt = fateRewardText(p.reward);
      const act = got ? '<span class="pill on">已領取</span>' : done ? `<button class="btn small" data-act="claim" data-id="${p.id}">領賞</button>` : `<span class="pill">${Math.min(a, b)} / ${b}</span>`;
      return `<div class="item fate ${done && !got ? 'cur' : ''} ${done ? '' : 'locked'}" style="--c:${done ? '#c9a8ff' : '#5a5068'}"><div class="info"><b>${p.name}</b><p class="fq">${p.text}</p><span class="sub">賞：${rt}</span></div><div class="act">${act}</div></div>`;
    }).join('');
    this.show('list', `<h3>預言之書</h3><p class="para c">莫伊拉留在大釜邊的書。她說，裡面寫的都是你會做的事。做到了，渡鴉就會把賞金叼來。</p>
      <div class="res"><span>${this.img('triskele', '#c9a8ff')}<b>${n}</b> / ${FATES.length} 應驗</span><span>${this.img('dark', '#c08bff')}<b>${SAVE.dark}</b></span><span>${this.img('key', '#cfe6ff')}<b>${SAVE.keys}</b></span></div>
      ${msg ? `<p class="para c got">${msg}</p>` : ''}<div class="items">${rows}</div><button class="btn" data-act="back">返回</button>`, {
      back: () => this.home(),
      claim: d => { const r = fateClaim(d.id); if (!r) { Sfx.play('deny'); return; } Sfx.play('boon'); const p = FATES.find(x => x.id === d.id), sc = this.el.firstChild.scrollTop;
        this.fates(`渡鴉叼來了「${p.name}」的賞金：${fateRewardText(p.reward)}${r.length ? '（' + r.map(k => RUNES[k].name).join('、') + '）' : ''}`); this.el.firstChild.scrollTop = sc; }
    });
  },
  mirror() {
    const mv = SAVE.mirror, row = m => {
      const l = mv[m.id] || 0, max = l >= m.max, cost = max ? 0 : m.cost(l);
      const pips = Array.from({ length: m.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
      return `<div class="item ${!max && SAVE.dark >= cost ? 'can' : ''}"><div class="info"><b>${m.name}</b><span class="sub">${m.per}</span><p>${l ? '目前：' + m.desc(l) : '尚未強化'}</p><div class="pips">${pips}</div></div><div class="act">${max ? '<span class="pill on">已滿</span>' : `<button class="btn small ${SAVE.dark >= cost ? '' : 'dis'}" data-act="buy" data-id="${m.id}">${this.img('dark', '#c08bff')}${cost}</button>`}</div></div>`;
    }, groups = Object.keys(MIRROR_G).map(g => `<h4>${MIRROR_G[g]}</h4><div class="items">${MIRROR.filter(m => m.g === g).map(row).join('')}</div>`).join('');
    const v = id => mv[id] || 0, live = PX.on && G.P, stat = [['生命上限', 60 + 5 * v('hp')], ['大釜重生', v('defy') + ' 次'], ['衝刺', 1 + v('dash') + ' 段'], ['施法', 2 + v('cast') + ' 發'], ['承受傷害', v('guard') ? `${100 - 4 * v('guard')}%` : '100%'], ['移動速度', `${100 + 3 * v('pace')}%`]];
    this.show('list', `<h3>達格達的大釜</h3><p class="para c">「沒有人會空著肚子離開我的大釜。」<br>投入歐甘石，換取永久的力量。</p>
      <div class="herocard">${live ? '<div class="lkb big"><canvas class="lk" width="56" height="54"></canvas></div>' : ''}<div class="hs"><b>凱爾</b>${stat.map(([k, x]) => `<span>${k}<i>${x}</i></span>`).join('')}</div></div>
      <div class="res stick"><span>${this.img('dark', '#c08bff')}<b>${SAVE.dark}</b> 歐甘石</span></div>${groups}<button class="btn" data-act="back">返回</button>`, {
      back: () => this.home(), resume: () => this.home(),
      buy: d => { const m = MIRROR.find(x => x.id === d.id), l = mv[m.id] || 0; if (l >= m.max || SAVE.dark < m.cost(l)) { Sfx.play('deny'); return; } SAVE.dark -= m.cost(l); mv[m.id] = l + 1; saveGame(); Sfx.play('dark'); this.keep(() => this.mirror(), d.id); }
    }); if (live) HFX.live([...this.el.querySelectorAll('canvas.lk')].map(cv => ({ cv, lk: null })));
  },
  /* 重畫同一個畫面：捲動的位置不變，剛買的那一格閃一下 */
  keep(fn, id) { const y = this.el.firstChild.scrollTop; fn(); this.el.firstChild.scrollTop = y; const b = id && this.el.querySelector(`[data-id="${id}"]`), it = b ? b.closest('.item') : id && this.el.querySelector(`.item[data-w="${id}"]`); if (it) it.classList.add('flash'); },
  /* 鍛爐：淬鍊與覺醒 */
  forge() {
    const price = c => `${this.img('dark', '#c08bff')}${c.dark}${c.keys ? '　' + this.img('key', '#cfe6ff') + c.keys : ''}`;
    const rows = WEAPON_ORDER.map(id => {
      const w = WEAPONS[id], own = SAVE.weapons[id], f = FORGE.get(id), c = FORGE.cost(id), cur = SAVE.weapon === id, pips = Array.from({ length: TEMPER.max }, (_, i) => `<i class="${i < f.t ? 'on' : ''}"></i>`).join('');
      if (!own) return `<div class="item weapon-card forge locked" style="--c:${w.color}">${itemArt(id)}<div class="info"><b>${w.name}</b><span class="sub">還沒喚醒。先到大門旁的石座用銀枝喚醒它。</span></div></div>`;
      return `<div class="item weapon-card forge ${cur ? 'cur' : ''}" data-w="${id}" style="--c:${w.color}">${itemArt(id)}<div class="info"><b>${w.name}${f.t ? ` <em>＋${f.t}</em>` : ''}</b>${cur ? '<span class="pill on">拿在手上</span>' : ''}<span class="sub">攻擊與特技傷害 ${f.t ? `<b>+${f.t * TEMPER.per}%</b>` : '尚未淬鍊'}${c ? `　→　+${(f.t + 1) * TEMPER.per}%` : ''}</span><div class="pips">${pips}</div>
        <p class="awk ${f.a ? 'on' : ''}"><b>覺醒．${AWK[id].name}</b>${AWK[id].desc}</p></div>
        <div class="act">${c ? `<button class="btn small ${FORGE.canTemper(id) ? '' : 'dis'}" data-act="temper" data-id="${id}">淬鍊<small>${price(c)}</small></button>` : '<span class="pill on">淬鍊已滿</span>'}${f.a ? '<span class="pill on">已覺醒</span>' : f.t >= AWAKE.need ? `<button class="btn small awake ${FORGE.canAwake(id) ? '' : 'dis'}" data-act="awake" data-id="${id}">覺醒<small>${price(AWAKE)}</small></button>` : `<span class="pill">＋${AWAKE.need} 可覺醒</span>`}</div></div>`;
    }).join('');
    this.show('armory', `<h3>戈布紐的爐子</h3><div class="say" style="--c:${CAST.smith.color}">${portraitAvatar('smith', 's', 'av big')}<div><b>格倫</b><p>「${this._forgeSay || pick(GUEST.smith.say)}」</p></div></div>
      <div class="res stick"><span>${this.img('dark', '#c08bff')}<b>${SAVE.dark}</b> 歐甘石</span><span>${this.img('key', '#cfe6ff')}<b>${SAVE.keys}</b> 銀枝</span></div><div class="items">${rows}</div><button class="btn" data-act="back">返回</button>`, {
      back: () => { this._forgeSay = null; this.home(); }, resume: () => { this._forgeSay = null; this.home(); }, inspect: d => this.inspectItem(d.id, () => this.forge()),
      temper: d => { if (!FORGE.buy(d.id, 'temper')) { Sfx.play('deny'); return; } Sfx.at('clang', null, 1); setTimeout(() => Sfx.at('clang', null, 0.7), 150); buzz(24); this._forgeSay = pick(['叮——好，這一下對了。', '再利一點，風都會怕它。', '回火，等一下……可以了。']); this.keep(() => this.forge(), d.id); },
      awake: d => { if (!FORGE.buy(d.id, 'awake')) { Sfx.play('deny'); return; } Sfx.play('boon'); Sfx.at('clang', null, 1); buzz(40); this._forgeSay = '它醒了。……你聽見了嗎？它剛剛嘆了一口氣。'; this.keep(() => this.forge(), d.id); }
    });
  },
  /* 夥伴：看本事、餵食、選誰跟著出門 */
  pets(sel) {
    const D = PET.data(), cur = PET.cur(), id = this._pet = sel || this._pet || cur || PET_ORDER.find(k => PET.has(k)) || 'bran', p = PETS[id], g = D.got[id], own = PET.has(id), egg = !!p.egg && !!g && !g.born, lv = own ? PET.lvOf(id) : 0, max = lv >= 5, need = max ? 0 : PET_XP[lv] - PET.xpOf(id);
    const head = `<div class="petcard ${own || egg ? '' : 'unk'}" style="--c:${p.color}"><div class="petpic"><canvas width="${PET.size(egg ? 'egg' : id, lv || 1)}" height="${PET.size(egg ? 'egg' : id, lv || 1) * 0.75}"></canvas></div><div class="petinfo"><b>${own ? p.name : egg ? '一半紅、一半白的蛋' : '還沒有來的夥伴'}</b><span>${own ? p.title : egg ? `再帶著牠的聲音出門 ${PET.eggLeft()} 趟，就會孵出來` : p.hint}</span>${own ? `<div class="pips">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}<em>第 ${lv} 級</em></div><div class="petbar"><i style="width:${Math.round(PET.prog(id) * 100)}%"></i></div><small>${max ? '默契已經滿了' : `還差 ${need} 點默契升級`}</small>` : ''}</div></div>`;
    const list = own ? `<ol class="petlv" style="--c:${p.color}">${p.lv.map((s, i) => `<li class="${i < lv ? 'on' : ''}"><b>${i + 1}</b><span>${s}</span></li>`).join('')}</ol><p class="para c">${p.info}</p>` : '';
    const thumbs = PET_ORDER.map(k => { const has = PET.has(k), eg = !has && PETS[k].egg && D.got[k]; return `<button class="petth ${k === id ? 'sel' : ''} ${has || eg ? '' : 'unk'}" data-act="sel" data-id="${k}" style="--c:${PETS[k].color}"><canvas width="52" height="44" data-pet="${has || eg ? k : ''}"></canvas><span>${has ? PETS[k].name : eg ? '蛋' : '？'}</span>${k === cur ? '<em>跟著你</em>' : PET.tale(k) !== null ? '<em class="dot"></em>' : ''}</button>`; }).join('');
    this.show('list', `<h3>後院的夥伴</h3><div class="petths">${thumbs}</div>${head}${own ? `<div class="row petact">${cur === id ? '<button class="btn" data-act="stay">讓牠留在後院</button>' : `<button class="btn primary" data-act="take">帶${p.name}一起出門</button>`}<button class="btn ${!max && SAVE.dark >= PET.feedCost ? '' : 'dis'}" data-act="feed">${max ? '吃飽了' : `餵點心<small>${this.img('dark', '#c08bff')}${PET.feedCost}　默契 +${PET.feedGain}</small>`}</button></div>` : ''}${list}<div class="res"><span>${this.img('dark', '#c08bff')}<b>${SAVE.dark}</b> 歐甘石</span></div><p class="tip">一次帶一隻。一起清完房間，默契就會增加；敵人打不到牠們。</p><button class="btn" data-act="back">返回</button>`, {
      back: () => { this._pet = null; this.home(); }, resume: () => { this._pet = null; this.home(); }, sel: d => { if (d.id !== id) { Sfx.play('select'); this.keep(() => this.pets(d.id)); } },
      take: () => { PET.choose(id); PET.cry(id); this.keep(() => this.pets(id)); }, stay: () => { PET.choose(''); Sfx.play('select'); this.keep(() => this.pets(id)); },
      feed: () => { const a = PET.lvOf(id); if (!PET.feed(id)) { Sfx.play('deny'); return; } PET.cry(id); if (PET.lvOf(id) > a) Sfx.play('boon'); this._petEat = 1; this.keep(() => this.pets(id)); }
    });
    const cv = this.el.querySelector('.petpic canvas'), eat = this._petEat; this._petEat = 0; if (own) PET.show(cv, id, lv, eat ? [['eat', 4], ['happy', 4], ['idle', 6]] : id === 'star' ? [['perch', 6], ['fly', 14]] : [['idle', 6], ['run', 12], [id === 'dragon' ? 'breath' : 'happy', 4], ['sit', 6]]); else if (egg) PET.show(cv, 'egg', 3 - PET.eggLeft()); else { PET.show(cv, id, 1, [[id === 'star' ? 'perch' : 'idle', 6]]); }
    for (const c of this.el.querySelectorAll('.petth canvas')) { const k = c.dataset.pet, x = c.getContext('2d'); if (!k) continue; const s = PET.has(k) ? PETART.get(k, PET.lvOf(k), k === 'star' ? 'perch' : 'idle', 0) : PETART.egg(3 - PET.eggLeft(), 0); x.imageSmoothingEnabled = false; const z = Math.min(1, 50 / s.width, 46 / s.height); x.drawImage(s, 26 - s.width * z / 2, 44 - s.height * z + 3, s.width * z, s.height * z); }
  },
  /* 立石：選一位神的祝福，再打一次這名首領 */
  stone(id) {
    const d = stoneDef(id), c = CAST[id], m = MEMO.best(id), G3 = MEMO.gods(), b = STONES.find(s => s[0] === id)[1], lay = b === '3m' ? 3 : b, medal = i => { const on = (m.m || 0) >= i, p = MEDAL_PAY[i]; return `<li class="${on ? 'on' : ''}" style="--c:${YARDART.RIMC[i]}"><b>${MEDAL[i]}</b><span>${i === 1 ? '打贏' : `被打中 ${MEDAL_HIT[i]} 下以內`}</span><small>${on ? '拿過了' : `${this.img('dark', '#c08bff')}${Math.round(p.dark * (1 + 0.4 * lay))}${p.keys ? this.img('key', '#cfe6ff') + p.keys : ''}${p.rune ? this.img('rune:' + ownerRune(id), runeColor(ownerRune(id))) + 1 : ''}`}</small></li>`; };
    this.show('list', `<h3 style="color:${c.color}">${d.name}</h3><div class="say" style="--c:${c.color}">${portraitAvatar(id, 'n', 'av big')}<div><b>${d.title}</b><p>${STONE_SAY[id]}</p></div></div>
      <ol class="medals">${[1, 2, 3].map(medal).join('')}</ol>${m.t ? `<p class="para c">最快 <b>${fmtT(m.t)}</b>　·　最少被打中 <b>${m.h}</b> 下</p>` : ''}
      <h4>選一位神陪你打</h4><div class="stgods">${G3.map(g => `<button class="btn" data-act="go" data-id="${g}" style="--c:${GODS[g].color}">${this.img(g, GODS[g].color, 'ic big')}<b>${GODS[g].name}</b><small>${WAYS[g]}</small></button>`).join('')}</div><button class="btn ghost" data-act="roll">換三位</button>
      <p class="tip">用現在手上的神器與夥伴，祝福會先給到差不多走到那一層的份量。輸了也不會少掉什麼。</p><button class="btn" data-act="back">返回</button>`, { back: () => this.home(), resume: () => this.home(), roll: () => { Sfx.play('select'); this.keep(() => this.stone(id)); }, go: d2 => MEMO.begin([STONES.find(s => s[0] === id)], d2.id) });
  },
  /* 圈子中央的火：把亮著的石頭從頭打到尾 */
  chain() {
    const L = stonesLit(), n = MEMO.st().chain || 0, G3 = MEMO.gods();
    this.show('list', `<h3>圈子中央的火</h3><p class="para c">從最早的石頭開始，一個接一個打下去。<br>每打倒一個回復 35% 生命，再挑一個祝福。</p><div class="sigs">${STONES.map(([id]) => `<i class="${stoneLit(id) ? 'on' : ''}" style="--c:${CAST[id].color}"><canvas width="15" height="15" data-sig="${id}"></canvas></i>`).join('')}</div><p class="para c">現在會遇到 <b>${L.length}</b> 個${n ? `　·　最多連過 <b>${n}</b> 個` : ''}</p>
      <h4>選一位神陪你打</h4><div class="stgods">${G3.map(g => `<button class="btn" data-act="go" data-id="${g}" style="--c:${GODS[g].color}">${this.img(g, GODS[g].color, 'ic big')}<b>${GODS[g].name}</b><small>${WAYS[g]}</small></button>`).join('')}</div><button class="btn ghost" data-act="roll">換三位</button><p class="tip">每多連過一個，就多 6 歐甘石（只算破紀錄的部分）。中途離開也算到那裡為止。</p><button class="btn" data-act="back">返回</button>`, { back: () => this.home(), resume: () => this.home(), roll: () => { Sfx.play('select'); this.keep(() => this.chain()); }, go: d => MEMO.begin(L, d.id, true) });
    for (const c of this.el.querySelectorAll('[data-sig]')) { const id = c.dataset.sig, on = stoneLit(id); c.getContext('2d').drawImage(on ? YARDART.sig(id, CAST[id].color, '#ffffff', '#0a0c14', '#f4f4ff') : YARDART.sig(id, '#3a444e', '#4a545e', 0, '#3a444e'), 0, 0); }
  },
  /* 回憶的結算 */
  memo(win, n) {
    const m = MEMO.cur(), id = m.id, d = stoneDef(id), r = m.res, c = CAST[id].color, got = r && win && !m.chain ? [r.got.dark ? `${this.img('dark', '#c08bff')}+${r.got.dark}` : '', r.got.keys ? `${this.img('key', '#cfe6ff')}+${r.got.keys}` : '', r.got.rune ? `${this.img('rune:' + r.got.rune, runeColor(r.got.rune))}+1` : ''].filter(Boolean).join('　') : '';
    const body = m.chain ? `<h3>${win ? '圈子走完了' : '火光暗了下來'}</h3><p class="para c">${win ? '十三塊石頭安靜地亮著，像是在等你坐下。' : `你停在${d.name}面前。`}</p><div class="sum"><div><span>連過</span><b>${n} 個</b></div><div><span>總共被打中</span><b>${m.all + (win ? 0 : m.hits)} 下</b></div><div><span>時間</span><b>${fmtT(m.t + (win ? 0 : MEMO.time(m)))}</b></div>${m.pay ? `<div><span>破紀錄</span><b class="dk">+${m.pay} 歐甘石</b></div>` : ''}</div>`
      : win ? `<h3 style="color:${c}">${d.name}</h3><div class="medalbig" style="--c:${YARDART.RIMC[r.med]}"><canvas width="15" height="15" data-sig="${id}"></canvas><b>${MEDAL[r.med]}</b></div><div class="sum"><div><span>時間</span><b>${fmtT(r.t)}${r.rec ? '　最快' : ''}</b></div><div><span>被打中</span><b>${r.h} 下</b></div>${got ? `<div><span>獎賞</span><b>${got}</b></div>` : ''}</div>${r.med < 3 ? `<p class="para c">${r.med === 1 ? `被打中 ${MEDAL_HIT[2]} 下以內是銀，` : ''}${MEDAL_HIT[3]} 下以內是金。</p>` : ''}`
        : `<h3>回憶散了</h3><p class="para c">${d.name}的影子慢慢淡進石頭裡。你還站著，只是有點喘。</p>${G.run.hurtBy && HURT_TIP[G.run.hurtBy.tip] ? `<div class="fell"><p>${HURT_TIP[G.run.hurtBy.tip]}</p></div>` : ''}`;
    this.show('list', `${body}<button class="btn primary" data-act="again">再來一次</button><button class="btn" data-act="yard">回後院</button>`, { again: () => MEMO.again(), yard: () => MEMO.leave(), resume: () => { } });
    const cv = this.el.querySelector('.medalbig canvas'); if (cv) cv.getContext('2d').drawImage(YARDART.sig(id, c, '#ffffff', '#0a0c14', '#f4f4ff'), 0, 0); if (win) Sfx.play('win');
  },
  /* 銀蘋果樹：摘一顆，下一輪出發時吃掉 */
  apples() {
    const a = APPLE.st(), pk = a.pick && APPLES[a.pick], ap = k => `<svg class="apl" viewBox="0 0 24 24" style="--c:${APPLES[k].color}"><path d="M12 7c-3-3-9-1.6-9 5 0 5 4 9.4 6.6 9.4 1 0 1.6-.6 2.4-.6s1.4.6 2.4.6C17 21.4 21 17 21 12c0-6.6-6-8-9-5z"/><path class="l" d="M12 7c0-2.4 1-4 3-5" /><ellipse cx="8" cy="11" rx="1.8" ry="2.6"/></svg>`;
    const rows = a.n ? APPLE.opts().map(k => `<button class="item cx" data-act="take" data-id="${k}" style="--c:${APPLES[k].color}">${ap(k)}<div class="info"><b>${APPLES[k].name}</b><p>${APPLES[k].desc}</p></div></button>`).join('') : '';
    this.show('list', `<h3>銀蘋果樹</h3><p class="para c">聽說吃過一口，就會忘記時間。<br>每一顆的味道都不一樣，只管一輪。</p>${pk ? `<div class="item cur" style="--c:${pk.color}">${ap(a.pick)}<div class="info"><b>口袋裡：${pk.name}</b><p>${pk.desc}</p></div></div>` : ''}${a.n ? `<h4>${pk ? '換一顆（原本那顆會還給樹下的泥土）' : `枝頭熟了 ${a.n} 顆，摘一顆`}</h4><div class="items">${rows}</div>` : '<p class="para c">枝頭還是青的。一輪走超過三間房再回來，就會多結一顆（最多三顆）。</p>'}<button class="btn" data-act="back">返回</button>`, { back: () => this.home(), resume: () => this.home(), take: d => { if (!APPLE.take(d.id)) { Sfx.play('deny'); return; } Sfx.play('pick'); Sfx.play('boon'); buzz(16); this.home(); if (HALL.on()) { notice(`摘下一顆「${APPLES[d.id].name}」：${APPLES[d.id].desc}`, APPLES[d.id].color); ringFx(G.P.x, G.P.y, 90, APPLES[d.id].color, 0.4, true); } } });
  },
  /* 普卡的攤子：歐甘石、銀枝、符石互換 */
  trade(msg) {
    const T = [{ id: 'k', name: '一枝銀枝', sub: '從某位德魯伊的頭髮上撿來的', give: ['dark', 45], icon: ['key', '#cfe6ff'], fn: () => { SAVE.keys++; return '一枝銀枝'; } }, { id: 'd', name: '三十塊歐甘石', sub: '有幾塊還在唸字，別介意', give: ['key', 1], icon: ['dark', '#c08bff'], fn: () => { SAVE.dark += 30; return '三十塊歐甘石'; } }, { id: 'r', name: '一塊盧恩符石', sub: '會是你還缺的那種，妖精不騙人（這次）', give: ['key', 1], icon: ['rune', '#8fe0c8'], fn: () => { const r = wantedRune(); SAVE.rune[r] = (SAVE.rune[r] || 0) + 1; return `「${RUNES[r].name}」符石`; } }];
    const have = k => k === 'dark' ? SAVE.dark : SAVE.keys, rows = T.map(q => `<div class="item" style="--c:${q.icon[1]}">${this.img(q.icon[0], q.icon[1], 'ic big')}<div class="info"><b>${q.name}</b><p>${q.sub}</p></div><div class="act"><button class="btn small ${have(q.give[0]) >= q.give[1] ? '' : 'dis'}" data-act="swap" data-id="${q.id}">${this.img(q.give[0], q.give[0] === 'dark' ? '#c08bff' : '#cfe6ff')}${q.give[1]}</button></div></div>`).join('');
    this.show('list', `<h3>普卡的攤子</h3><div class="say" style="--c:${CAST.puca.color}">${portraitAvatar('puca', 's', 'av big')}<div><b>普卡</b><p>「${msg || pick(GUEST.puca.say)}」</p></div></div><div class="res"><span>${this.img('dark', '#c08bff')}<b>${SAVE.dark}</b> 歐甘石</span><span>${this.img('key', '#cfe6ff')}<b>${SAVE.keys}</b> 銀枝</span><span>${this.img('rune', '#8fe0c8')}<b>${runeTotal(SAVE.rune)}</b> 盧恩</span></div><div class="items">${rows}</div><button class="btn" data-act="back">返回</button>`, {
      back: () => this.home(), resume: () => this.home(),
      swap: d => { const q = T.find(x => x.id === d.id); if (have(q.give[0]) < q.give[1]) { Sfx.play('deny'); return; } if (q.give[0] === 'dark') SAVE.dark -= q.give[1]; else SAVE.keys -= q.give[1]; const got = q.fn(); saveGame(); Sfx.play('coin'); this.keep(() => this.trade(`成交！${got}，拿好。`), d.id); }
    });
  },
  /* 大門：還有一輪沒走完的時候，問要接著走還是重新出發 */
  gate() {
    const cp = cpInfo(), w = WEAPONS[SAVE.weapon], ks = SAVE.keepsake && SAVE.gifts[SAVE.keepsake] ? KS_BY[SAVE.keepsake] : null;
    this.show('list', `<h3>大門</h3><p class="para c">霧裡還留著你上次的腳印。</p><button class="btn primary" data-act="cont">繼續歸途<small>${cp.text}　·　${cp.weapon}</small></button><button class="btn" data-act="anew">重新出發<small>${w.name}${ks ? '　·　' + ks.name : ''}</small></button><button class="btn ghost" data-act="back">再坐一下</button>`, {
      back: () => this.home(), resume: () => this.home(), cont: () => HALL.go(true),
      anew: d => { if (d.sure) { HALL.go(); return; } const b = this.el.querySelector('[data-act=anew]'); b.dataset.sure = '1'; b.innerHTML = '確定放棄上一輪？<small>已撿到的歐甘石、銀枝與符石會帶回來</small>'; }
    });
  },

  /* ----- 局內選擇 ----- */
  choice(head, cards, done, extra = '') {
    G.paused = true;
    const powers = cards.map(powerEntry);
    const html = cards.map((cd, i) => {
      const small = HFX.small(cd.look);
      const demo = PX.on ? `<div class="lkb"><canvas class="lk" width="${small ? 40 : 56}" height="${small ? 40 : 54}" data-i="${i}"></canvas></div>` : '';
      const effect = PX.on ? `<small class="see">${HFX.gainText({ ...cd.look, up: cd.look.lv > 1 })}</small>` : '';
      return `<div class="power-choice" style="--c:${cd.color}">
        <button class="card ${cd.cls}" data-act="pick" data-i="${i}"><div class="ctx"><b>${cd.name}</b><span class="tagline">${cd.tag}</span><p>${cd.desc}</p>${effect}</div></button>
        <div class="power-preview">${powers[i].art()}${demo}</div>
      </div>`;
    }).join('');
    const showLooks = () => HFX.live([...this.el.querySelectorAll('canvas.lk')].map(cv => ({ cv, lk: cards[+cv.dataset.i].look })));
    this.show('choice', `${head}<div class="cards">${html}</div><div class="power-hint">點立繪放大　·　點卡片文字選取<button class="pc-link" data-act="library">查圖鑑 ›</button></div>${extra}`, {
      library: () => this.powerCodex(cards[0]?.look.hammer ? 'hammers' : 'boons', {
        origin: '返回選擇', startId: powers[0]?.id, restore: () => this.choice(head, cards, done, extra)
      }),
      inspect: d => this.inspectPowers(d.id, powers, () => this.choice(head, cards, done, extra)),
      pick: d => { const cd = cards[+d.i]; Sfx.play('select'); this.hide(); G.paused = false; cd.pick(); done(); }
    }); showLooks();
  },
  boonChoice(god, opts, done) {
    const st = Story.st();
    if (!st.met[god] && !(G.run && G.run.memo)) { st.met[god] = true; saveGame(); G.paused = true; this._metNow = god; Story.play(SCRIPT.god[god], () => this.boonChoice(god, opts, done)); return; }
    if (this._bondFor !== god && !(G.run && G.run.memo)) { this._bondFor = god; const bd = Bonds.god(god); if (bd) { G.paused = true; Story.play(bd.lines, () => { bd.after(); this.boonChoice(god, opts, done); }); return; } }
    this._bondFor = null;
    const g = GODS[god], first = this._metNow === god, line = first ? g.quote : pick(SCRIPT.godLines[god]); this._metNow = null;
    const cards = opts.map(o => {
      if (o.kind === 'up') { const b = o.boon, nv = boonVal({ def: b.def, rarity: b.rarity, lv: b.lv + 1 }); return { icon: god, color: g.color, cls: RARITY[b.rarity].cls, name: b.def.name, tag: `升級　Lv.${b.lv} → Lv.${b.lv + 1}`, desc: b.def.desc(nv), look: { boon: b.def.id, rarity: b.rarity, lv: b.lv + 1 }, pick: () => { b.lv++; HFX.gain({ boon: b.def.id, up: 1 }); } }; }
      const d = o.def, v = boonVal({ def: d, rarity: o.rarity, lv: o.lv || 1 });
      if (d.duo) return { icon: 'duo', color: DUO.color, cls: 'r3', name: d.name, tag: `雙神祝福　·　${duoNames(d)}`, desc: d.desc(v), look: { boon: d.id, rarity: 0, lv: 1 }, pick: () => { addBoon(d.id, 0); fateSet('duo_' + d.id); HFX.gain({ boon: d.id }); } };
      if (o.kind === 'swap') return { icon: god, color: g.color, cls: RARITY[o.rarity].cls, name: d.name, tag: `替換　·　${RARITY[o.rarity].name}　·　${SLOT_NAME[d.slot]}`, desc: d.desc(v) + `<br><i class="swap">換掉${GODS[o.old.def.god].name}的「${o.old.def.name}」${o.lv > 1 ? '，等級保留 Lv.' + o.lv : ''}</i>`, look: { boon: d.id, rarity: o.rarity, lv: 1 }, pick: () => { addBoon(d.id, o.rarity); G.P.boons[d.id].lv = o.lv; HFX.gain({ boon: d.id }); } };
      return { icon: god, color: g.color, cls: RARITY[o.rarity].cls, name: d.name, tag: `${d.fixed ? '特殊' : RARITY[o.rarity].name}　·　${SLOT_NAME[d.slot]}`, desc: d.desc(v), look: { boon: d.id, rarity: d.fixed ? 0 : o.rarity, lv: 1 }, pick: () => { addBoon(d.id, o.rarity); HFX.gain({ boon: d.id }); } };
    });
    Sfx.play('boon');
    this.choice(`<div class="god" style="--c:${g.color}">${portraitAvatar(god, 's', 'av god-av')}<h3>${g.name}的祝福</h3><span class="sub">${g.title}　·　<b class="way">${WAYS[god]}</b></span><p class="quote">「${line}」</p></div>`, cards, done);
  },
  pomChoice(opts, done) {
    const cards = opts.map(b => { const g = GODS[b.def.god], nv = boonVal({ def: b.def, rarity: b.rarity, lv: b.lv + 1 }); return { icon: b.def.god, color: g.color, cls: RARITY[b.rarity].cls, name: b.def.name, tag: `Lv.${b.lv} → Lv.${b.lv + 1}`, desc: b.def.desc(nv), look: { boon: b.def.id, rarity: b.rarity, lv: b.lv + 1 }, pick: () => { b.lv++; HFX.gain({ boon: b.def.id, up: 1 }); } }; });
    this.choice(`<div class="god" style="--c:#e0a060">${SCENE.art('pom')}${this.img('pom', '#e0a060', 'god-ic')}<h3>智慧榛果</h3><p class="quote">落入智慧之井的榛果。選擇一個祝福提升等級。</p></div>`, cards, done);
  },
  hammerChoice(opts, done) {
    const cards = opts.map(h => ({ icon: 'hammer', color: '#ffb347', cls: 'r1', name: h.name, tag: WEAPONS[G.P.weapon].name, desc: h.desc, look: { hammer: h.id }, pick: () => { G.P.mods[h.id] = true; G.run.hammers++; HFX.gain({ hammer: h.id }); } }));
    this.choice(`<div class="god" style="--c:#ffb347">${SCENE.art('hammer')}${this.img('hammer', '#ffb347', 'god-ic')}<h3>戈布紐之鎚</h3><p class="quote">匠神三鎚成器。重新鍛造你的武器。</p></div>`, cards, done);
  },
  shop() {
    if (!Story.seen('puca')) { Story.mark('puca'); G.paused = true; Story.play(SCRIPT.puca, () => this.shop()); return; }
    G.paused = true; const run = G.run, items = G.room.shop, line = this._shopLine || (this._shopLine = pick(SCRIPT.pucaLines));
    const html = items.map((it, i) => `<button class="card shopc ${it.sold ? 'sold' : run.gold < it.price ? 'poor' : ''}" data-act="buy" data-i="${i}" style="--c:${it.color}"><div class="cic">${this.img(it.icon, it.color)}</div><div class="ctx"><b>${it.name}</b><p>${it.desc}</p></div><div class="price">${it.sold ? '已售出' : this.img('gold', '#ffd76a') + it.price}</div></button>`).join('');
    this.show('choice', `<div class="god" style="--c:#ffd76a">${portraitAvatar('puca', 's', 'av god-av')}<h3>普卡的營火</h3><p class="quote">「${line}」</p><div class="res"><span>${this.img('gold', '#ffd76a')}<b>${run.gold}</b> 環幣</span></div></div><div class="cards">${html}</div><button class="btn" data-act="leave">離開</button>`, {
      leave: () => { this._shopLine = null; this.hide(); G.paused = false; },
      buy: d => { const it = items[+d.i]; this.hide(); G.paused = false; if (!buyItem(it, () => this.shop())) this.shop(); }
    });
  },
  pause() {
    if (HALL.on()) return HALL.pause();
    G.paused = true; const P = G.P, run = G.run;
    const powers = [];
    const mods = HAMMERS[P.weapon].filter(h => P.mods[h.id]).map(h => {
      const entry = powerEntry({ ...h, tag: WEAPONS[P.weapon].name, icon: 'hammer', color: '#ffb347', look: { hammer: h.id } });
      powers.push(entry);
      return `<div class="item r1" style="--c:${entry.color}">${entry.art()}<div class="info"><b>${h.name}</b><p>${h.desc}</p>${PX.on ? `<small class="see">${HFX.gainText({ hammer: h.id })}</small>` : ''}</div></div>`;
    }).join('');
    const boons = Object.values(P.boons).map(b => {
      const duo = b.def.duo, g = duo ? { name: duoNames(b.def), color: DUO.color } : GODS[b.def.god], slot = duo ? '雙神祝福' : SLOT_NAME[b.def.slot], desc = b.def.desc(boonVal(b));
      const entry = powerEntry({ name: b.def.name, tag: `${slot}　·　${b.def.fixed ? '特殊' : RARITY[b.rarity].name + ' Lv.' + b.lv}`, desc, icon: duo ? 'duo' : b.def.god, color: g.color, look: { boon: b.def.id } });
      powers.push(entry);
      return `<div class="item ${RARITY[b.rarity].cls}" style="--c:${g.color}">${entry.art()}<div class="info"><b>${b.def.name}${b.lv > 1 ? ' <em>Lv.' + b.lv + '</em>' : ''}</b><span class="sub">${g.name}　·　${slot}</span><p>${desc}</p>${PX.on ? `<small class="see">${HFX.gainText({ boon: b.def.id })}</small>` : ''}</div></div>`;
    }).join('');
    const ways = Object.fromEntries(runWays()), seen = run.gods || [], gods = seen.concat(Object.keys(ways).filter(w => !seen.includes(w))).map(id => `<span class="wg ${ways[id] ? 'on' : ''}" style="--c:${GODS[id].color}">${this.img(id, GODS[id].color)}${WAYS[id]}${ways[id] ? '<b>' + ways[id] + '</b>' : ''}</span>`).join('');   // 這一輪眷顧你的神，與你拿了幾個
    const k = run.ks, kd = k && KS_BY[k.who], ksRow = kd ? `<div class="item ks" style="--c:${CAST[k.who].color}">${itemArt(k.who, 'small')}<div class="info"><b class="ksn">${kd.name}</b><span class="sub">信物．${CAST[k.who].name}的回禮．第 ${k.rank} 級</span><p>${kd.desc(k.v)}</p></div></div>` : '';
    const pid = PET.cur(), pr = pid && `<div class="item petrow" style="--c:${PETS[pid].color}"><canvas width="64" height="54"></canvas><div class="info"><b>${PETS[pid].name}</b><span class="sub">夥伴　·　第 ${PET.lvOf(pid)} 級</span><p>${PETS[pid].lv.slice(0, PET.lvOf(pid)).map(s => s.split(/[：；（]/)[0]).join('、')}</p></div></div>`;
    this.show('list', `<h3>暫停</h3><p class="para c">${run.memo ? '回憶裡的' + stoneDef(run.memo.id).name : `${BIOMES[run.biome].name}　第 ${run.roomNo} 間`}　·　${itemArt(P.weapon, 'small')}${WEAPONS[P.weapon].name}</p>${PX.on ? '<div class="lkb big"><canvas class="lk" width="56" height="54"></canvas></div>' : ''}
      ${run.route && !run.memo ? `<div class="route">${routeNodes().map(n => `<span class="${n.cur ? 'cur' : ''} ${n.done ? 'done' : ''} ${n.elite ? 'el' : ''}" style="--c:${n.col}">${n.icon ? this.img(n.icon, n.col) : ''}</span>`).join('')}</div>` : ''}
      <button class="btn primary" data-act="resume">繼續</button>
      ${window.BT ? '' : run.memo ? '<button class="btn" data-act="wake">離開回憶<small>回到後院的石圈，什麼都不會少</small></button>' : '<button class="btn" data-act="leave">離開，下次再繼續<small>會從這間房的門口重新開始</small></button>'}
      <div class="row"><button class="btn ghost" data-act="settings">設定</button>${run.memo ? '' : '<button class="btn ghost danger" data-act="quit">放棄</button>'}</div>
      <h4 class="pc-owned">祝福與武器強化<button class="pc-link" data-act="library">完整圖鑑 ›</button></h4>${gods ? `<p class="para c wl">這一輪眷顧你的神</p><div class="ways">${gods}</div>` : ''}<div class="items">${pr || ''}${ksRow}${boons || mods ? mods + boons : '<p class="para c">尚未獲得祝福或強化。</p>'}</div>`, {
      library: () => this.powerCodex('boons', {
        origin: '返回暫停', startId: Object.keys(P.boons)[0], restore: () => this.pause()
      }),
      inspect: d => this.inspectPowers(d.id, powers, () => this.pause()),
      resume: () => { this.hide(); G.paused = false; },
      wake: () => MEMO.leave(), leave: () => leaveRun(), settings: () => this.settings(() => this.pause()),
      quit: d => { if (d.sure) { this.hide(); G.paused = false; endRun(false); } else { const b = this.el.querySelector('[data-act=quit]'); b.dataset.sure = '1'; b.textContent = '確定放棄？'; } }
    }); HFX.live([...this.el.querySelectorAll('canvas.lk')].map(cv => ({ cv, lk: null }))); if (pid) PET.show(this.el.querySelector('.petrow canvas'), pid, PET.lvOf(pid), [[pid === 'star' ? 'perch' : 'sit', 8], ['happy', 3]]);
  },
  end(win, run) {
    const m = Math.floor(run.time / 60), s = Math.floor(run.time % 60), dl = pick(win ? SCRIPT.winLines : SCRIPT.deathLines);
    this.show('end', `
      ${SCENE.art(win ? 'win' : 'lose')}<div class="logo ${win ? 'win' : 'lose'}"><div class="crest">${this.img(win ? 'triskele' : 'skull', win ? '#ffd76a' : '#ff5a4a', 'crest-ic')}</div><h2>${win ? '重返人間' : '魂歸彼世'}</h2>
      <p class="tag">${win ? (SCRIPT.winTag[run.endBoss] || SCRIPT.winTag.ddraig) + '迷霧散開，你聞到了人間青草的氣味。但彼世不會忘記你——下一次，立下禁制再來。' : '迷霧再次合攏。但你每倒下一次，達格達的大釜就多添一把柴。'}</p></div>
      <div class="sum"><div><span>抵達</span><b>${BIOMES[Math.min(BIOMES.length - 1, run.biome)].name}　第 ${run.roomNo} 間</b></div><div><span>擊殺</span><b>${run.kills}</b></div>${run.cbMax > 3 ? `<div><span>最高連擊</span><b>${run.cbMax}</b></div>` : ''}${run.exN ? `<div><span>處決</span><b>${run.exN} 次</b></div>` : ''}<div><span>時間</span><b>${m}:${String(s).padStart(2, '0')}</b></div>
      <div><span>帶回歐甘石</span><b class="dk">+${run.dark}${win ? '（含逃脫獎勵 ' + run.winBonus + '）' : ''}${run.seerBonus ? '（渡鴉的頭骨 +' + run.seerBonus + '）' : ''}</b></div><div><span>帶回銀枝</span><b class="ky">+${run.keys}</b></div>${run.petXp && PET.cur() ? `<div><span>${PETS[PET.cur()].name}的默契</span><b>+${run.petXp}（第 ${PET.lvOf(PET.cur())} 級）</b></div>` : ''}${runeTotal(run.runes) ? `<div><span>帶回盧恩符石</span><b class="rn">${Object.keys(run.runes).map(k => this.img('rune:' + k, runeColor(k), 'ic rn') + RUNES[k].name + ' ×' + run.runes[k]).join('　')}</b></div>` : ''}</div>
      ${win ? '<p class="para c">大廳裡的<b>誓禁石</b>亮了，可以去立下更重的禁制。</p>' : ''}
      ${!win && run.fell && run.hurtBy ? `<div class="fell"><span>倒在　<b>${run.hurtBy.name}</b>　手下</span>${HURT_TIP[run.hurtBy.tip] ? `<p>${HURT_TIP[run.hurtBy.tip]}</p>` : ''}</div>` : ''}
      ${!win && run.fell && !SAVE.aid && !SAVE.stats.wins && Story.st().deaths >= 4 ? '<p class="para c">一直倒在路上嗎？<b>設定</b>裡可以打開<b>達努的庇佑</b>，減少受到的傷害。</p>' : ''}
      <div class="say" style="--c:${CAST.dagda.color}">${portraitAvatar('dagda', 's', 'av big')}<div><b>達格達</b><p>「${dl}」</p></div></div>
      <button class="btn primary" data-act="ok">回到大廳</button>`, { ok: () => { if (!PX.failed) return HALL.enter('wake'); const h = Story.hubNext(); if (h) { this.hide(); Story.play(h.lines, () => { Story.mark(h.id); this.menu(); }); } else this.menu(); } });
  }
};
UI.el.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || !UI.el.contains(t)) return;
  const fn = UI.on[t.dataset.act]; if (fn) { if (t.classList.contains('dis')) { Sfx.play('deny'); return; } if (UI.screen !== 'choice') Sfx.play('select'); fn(t.dataset); }
});
