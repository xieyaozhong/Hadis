'use strict';
/* ===== HADIS 冥途 — 介面（DOM 疊層） ===== */
const UI = {
  el: document.getElementById('ui'), open: false, on: {}, screen: '',
  show(name, html, handlers = {}) {
    this.el.innerHTML = `<div class="screen s-${name}"><div class="panel">${html}</div></div>`;
    this.el.classList.add('on'); this.open = true; this.on = handlers; this.screen = name; Input.clear();
    this.el.firstChild.scrollTop = 0;
  },
  hide() { this.el.classList.remove('on'); this.el.innerHTML = ''; this.open = false; this.on = {}; this.screen = ''; Input.clear(); },
  img(type, col, cls = 'ic') { return `<img class="${cls}" alt="" src="${iconURL(type, col)}">`; },

  /* ----- 主選單 ----- */
  menu() {
    const s = SAVE, w = WEAPONS[s.weapon], wins = s.stats.wins;
    const heat = wins > 0 ? `<div class="heat"><span>懲戒等級</span><button class="mini" data-act="heat" data-d="-1">−</button><b>${s.heat || 0}</b><button class="mini" data-act="heat" data-d="1">＋</button><small>敵人更強，暗晶更多（上限 ${Math.min(10, wins)}）</small></div>` : '';
    this.show('menu', `
      <div class="logo"><div class="crest">${this.img('skull', '#ffd76a', 'crest-ic')}</div><h1>HADIS</h1><h2>冥　途</h2><p class="tag">自冥府最深處，殺出一條通往地面的路</p></div>
      <div class="res"><span>${this.img('dark', '#c08bff')}<b>${s.dark}</b> 暗晶</span><span>${this.img('key', '#9fd8ff')}<b>${s.keys}</b> 冥鑰</span></div>
      <button class="btn primary" data-act="start">踏上冥途<small>${w.name}</small></button>
      <div class="row"><button class="btn" data-act="weapons">${this.img('attack', '#ffe9b0')}武器庫</button><button class="btn" data-act="mirror">${this.img('mirror', '#c08bff')}暗鏡</button></div>
      <div class="row"><button class="btn ghost" data-act="help">操作說明</button><button class="btn ghost" data-act="sfx">音效：${s.sfx ? '開' : '關'}</button><button class="btn ghost" data-act="music">音樂：${s.music ? '開' : '關'}</button></div>
      ${heat}
      <p class="stats">出征 ${s.stats.runs} 次　·　逃脫 ${wins} 次　·　最深抵達第 ${s.stats.best} 間　·　擊殺 ${s.stats.kills}</p>
      <p class="tip">${pick(TIPS)}</p>`, {
      start: () => { Sfx.init(); Sfx.play('boon'); if (!SAVE.seenHelp) { SAVE.seenHelp = true; saveGame(); this.help(true); } else startRun(); },
      weapons: () => this.weapons(), mirror: () => this.mirror(), help: () => this.help(false),
      sfx: () => { SAVE.sfx = !SAVE.sfx; saveGame(); Sfx.init(); this.menu(); },
      music: () => { SAVE.music = !SAVE.music; saveGame(); Sfx.init(); Music.setOn(SAVE.music); this.menu(); },
      heat: d => { SAVE.heat = clamp((SAVE.heat || 0) + (+d.d), 0, Math.min(10, SAVE.stats.wins)); saveGame(); this.menu(); }
    });
  },
  help(thenStart) {
    this.show('help', `
      <h3>操作說明</h3>
      <div class="help-grid">
        <div><h4>觸控</h4><ul><li><b>左半畫面拖曳</b>　移動</li><li><b>劍</b>　攻擊（按住連段，自動瞄準）</li><li><b>星</b>　特技</li><li><b>雙箭頭</b>　衝刺（期間無敵）</li><li><b>晶石</b>　施法（消耗充能）</li><li>房間淨空後，攻擊鍵會變成<b>互動鍵</b></li></ul></div>
        <div><h4>鍵盤與滑鼠</h4><ul><li><b>WASD</b>　移動　／　<b>滑鼠</b>　瞄準</li><li><b>左鍵／J</b>　攻擊</li><li><b>右鍵／K</b>　特技</li><li><b>空白鍵／Shift</b>　衝刺</li><li><b>Q／L</b>　施法</li><li><b>E／F</b>　互動　　<b>Esc</b>　暫停</li></ul></div>
      </div>
      <h4>流程</h4>
      <p class="para">清空房間裡的敵人 → 領取獎勵 → 從門上的圖示挑選下一間的獎勵。每一層有 ${ROOMS_PER_BIOME} 個房間，最後一間是首領。倒下後會回到這裡，但<b>暗晶</b>與<b>冥鑰</b>會保留，可用來永久強化自己、解鎖新武器。</p>
      <button class="btn primary" data-act="ok">${thenStart ? '出發' : '返回'}</button>`, { ok: () => thenStart ? startRun() : this.menu() });
  },
  weapons() {
    const cards = WEAPON_ORDER.map(id => {
      const w = WEAPONS[id], own = SAVE.weapons[id], cur = SAVE.weapon === id;
      const act = cur ? `<span class="pill on">已裝備</span>` : own ? `<button class="btn small" data-act="equip" data-id="${id}">裝備</button>` : `<button class="btn small ${SAVE.keys >= w.cost ? '' : 'dis'}" data-act="unlock" data-id="${id}">${this.img('key', '#9fd8ff')}${w.cost} 解鎖</button>`;
      return `<div class="item ${cur ? 'cur' : ''} ${own ? '' : 'locked'}"><div class="swatch" style="--c:${w.color}">${this.img(id === 'bow' ? 'artemis' : id === 'fists' ? 'special' : id === 'spear' ? 'poseidon' : 'attack', w.color)}</div><div class="info"><b>${w.name}</b><span class="sub">${w.tag}</span><p>${w.info}</p></div><div class="act">${act}</div></div>`;
    }).join('');
    this.show('list', `<h3>武器庫</h3><div class="res"><span>${this.img('key', '#9fd8ff')}<b>${SAVE.keys}</b> 冥鑰</span></div><div class="items">${cards}</div><button class="btn" data-act="back">返回</button>`, {
      back: () => this.menu(),
      equip: d => { SAVE.weapon = d.id; saveGame(); Sfx.play('select'); this.weapons(); },
      unlock: d => { const w = WEAPONS[d.id]; if (SAVE.keys < w.cost) { Sfx.play('deny'); return; } SAVE.keys -= w.cost; SAVE.weapons[d.id] = true; SAVE.weapon = d.id; saveGame(); Sfx.play('boon'); this.weapons(); }
    });
  },
  mirror() {
    const rows = MIRROR.map(m => {
      const l = SAVE.mirror[m.id] || 0, max = l >= m.max, cost = max ? 0 : m.cost(l);
      const pips = Array.from({ length: m.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
      return `<div class="item"><div class="info"><b>${m.name}</b><span class="sub">${m.per}</span><p>${l ? '目前：' + m.desc(l) : '尚未強化'}</p><div class="pips">${pips}</div></div><div class="act">${max ? '<span class="pill on">已滿</span>' : `<button class="btn small ${SAVE.dark >= cost ? '' : 'dis'}" data-act="buy" data-id="${m.id}">${this.img('dark', '#c08bff')}${cost}</button>`}</div></div>`;
    }).join('');
    this.show('list', `<h3>暗鏡</h3><p class="para c">以暗晶換取永久的力量。</p><div class="res"><span>${this.img('dark', '#c08bff')}<b>${SAVE.dark}</b> 暗晶</span></div><div class="items">${rows}</div><button class="btn" data-act="back">返回</button>`, {
      back: () => this.menu(),
      buy: d => { const m = MIRROR.find(x => x.id === d.id), l = SAVE.mirror[m.id] || 0; if (l >= m.max || SAVE.dark < m.cost(l)) { Sfx.play('deny'); return; } SAVE.dark -= m.cost(l); SAVE.mirror[m.id] = l + 1; saveGame(); Sfx.play('dark'); const sc = this.el.firstChild.scrollTop; this.mirror(); this.el.firstChild.scrollTop = sc; }
    });
  },

  /* ----- 局內選擇 ----- */
  choice(head, cards, done, extra = '') {
    G.paused = true;
    const html = cards.map((cd, i) => `<button class="card ${cd.cls || ''}" data-act="pick" data-i="${i}" style="--c:${cd.color}"><div class="cic">${this.img(cd.icon, cd.color)}</div><div class="ctx"><b>${cd.name}</b><span class="tagline">${cd.tag}</span><p>${cd.desc}</p></div></button>`).join('');
    this.show('choice', `${head}<div class="cards">${html}</div>${extra}`, {
      pick: d => { const cd = cards[+d.i]; Sfx.play('select'); this.hide(); G.paused = false; cd.pick(); done(); }
    });
  },
  boonChoice(god, opts, done) {
    const g = GODS[god];
    const cards = opts.map(o => {
      if (o.kind === 'up') { const b = o.boon, nv = boonVal({ def: b.def, rarity: b.rarity, lv: b.lv + 1 }); return { icon: god, color: g.color, cls: RARITY[b.rarity].cls, name: b.def.name, tag: `升級　Lv.${b.lv} → Lv.${b.lv + 1}`, desc: b.def.desc(nv), pick: () => { b.lv++; } }; }
      const d = o.def, v = boonVal({ def: d, rarity: o.rarity, lv: 1 });
      return { icon: god, color: g.color, cls: RARITY[o.rarity].cls, name: d.name, tag: `${d.fixed ? '特殊' : RARITY[o.rarity].name}　·　${SLOT_NAME[d.slot]}`, desc: d.desc(v), pick: () => addBoon(d.id, o.rarity) };
    });
    Sfx.play('boon');
    this.choice(`<div class="god" style="--c:${g.color}">${this.img(god, g.color, 'god-ic')}<h3>${g.name}的祝福</h3><span class="sub">${g.title}</span><p class="quote">「${g.quote}」</p></div>`, cards, done);
  },
  pomChoice(opts, done) {
    const cards = opts.map(b => { const g = GODS[b.def.god], nv = boonVal({ def: b.def, rarity: b.rarity, lv: b.lv + 1 }); return { icon: b.def.god, color: g.color, cls: RARITY[b.rarity].cls, name: b.def.name, tag: `Lv.${b.lv} → Lv.${b.lv + 1}`, desc: b.def.desc(nv), pick: () => { b.lv++; } }; });
    this.choice(`<div class="god" style="--c:#ff7aa8">${this.img('pom', '#ff7aa8', 'god-ic')}<h3>強化石榴</h3><p class="quote">選擇一個祝福提升等級。</p></div>`, cards, done);
  },
  hammerChoice(opts, done) {
    const cards = opts.map(h => ({ icon: 'hammer', color: '#ffb347', cls: 'r1', name: h.name, tag: WEAPONS[G.P.weapon].name, desc: h.desc, pick: () => { G.P.mods[h.id] = true; G.run.hammers++; } }));
    this.choice(`<div class="god" style="--c:#ffb347">${this.img('hammer', '#ffb347', 'god-ic')}<h3>匠神之鎚</h3><p class="quote">重新鍛造你的武器。</p></div>`, cards, done);
  },
  shop() {
    G.paused = true; const run = G.run, items = G.room.shop;
    const html = items.map((it, i) => `<button class="card shopc ${it.sold ? 'sold' : run.gold < it.price ? 'poor' : ''}" data-act="buy" data-i="${i}" style="--c:${it.color}"><div class="cic">${this.img(it.icon, it.color)}</div><div class="ctx"><b>${it.name}</b><p>${it.desc}</p></div><div class="price">${it.sold ? '已售出' : this.img('gold', '#ffd76a') + it.price}</div></button>`).join('');
    this.show('choice', `<div class="god" style="--c:#ffd76a">${this.img('shop', '#ffd76a', 'god-ic')}<h3>擺渡人的商舖</h3><p class="quote">「……（他伸出枯瘦的手，掌心向上）」</p><div class="res"><span>${this.img('gold', '#ffd76a')}<b>${run.gold}</b> 冥幣</span></div></div><div class="cards">${html}</div><button class="btn" data-act="leave">離開</button>`, {
      leave: () => { this.hide(); G.paused = false; },
      buy: d => { const it = items[+d.i]; this.hide(); G.paused = false; if (!buyItem(it, () => this.shop())) this.shop(); }
    });
  },
  pause() {
    G.paused = true; const P = G.P, run = G.run;
    const boons = Object.values(P.boons).map(b => { const g = GODS[b.def.god]; return `<div class="item ${RARITY[b.rarity].cls}" style="--c:${g.color}"><div class="swatch">${this.img(b.def.god, g.color)}</div><div class="info"><b>${b.def.name}${b.lv > 1 ? ' <em>Lv.' + b.lv + '</em>' : ''}</b><span class="sub">${g.name}　·　${SLOT_NAME[b.def.slot]}</span><p>${b.def.desc(boonVal(b))}</p></div></div>`; }).join('');
    const mods = HAMMERS[P.weapon].filter(h => P.mods[h.id]).map(h => `<div class="item r1" style="--c:#ffb347"><div class="swatch">${this.img('hammer', '#ffb347')}</div><div class="info"><b>${h.name}</b><p>${h.desc}</p></div></div>`).join('');
    this.show('list', `<h3>暫停</h3><p class="para c">${BIOMES[run.biome].name}　第 ${run.roomNo} 間　·　${WEAPONS[P.weapon].name}</p>
      <button class="btn primary" data-act="resume">繼續</button>
      <div class="row"><button class="btn ghost" data-act="sfx">音效：${SAVE.sfx ? '開' : '關'}</button><button class="btn ghost" data-act="music">音樂：${SAVE.music ? '開' : '關'}</button><button class="btn ghost danger" data-act="quit">放棄</button></div>
      <h4>持有的祝福</h4><div class="items">${boons || mods ? mods + boons : '<p class="para c">尚未獲得任何祝福。</p>'}</div>`, {
      resume: () => { this.hide(); G.paused = false; },
      sfx: () => { SAVE.sfx = !SAVE.sfx; saveGame(); this.pause(); },
      music: () => { SAVE.music = !SAVE.music; saveGame(); Music.setOn(SAVE.music); this.pause(); },
      quit: d => { if (d.sure) { this.hide(); G.paused = false; endRun(false); } else { const b = this.el.querySelector('[data-act=quit]'); b.dataset.sure = '1'; b.textContent = '確定放棄？'; } }
    });
  },
  end(win, run) {
    const m = Math.floor(run.time / 60), s = Math.floor(run.time % 60);
    this.show('end', `
      <div class="logo ${win ? 'win' : 'lose'}"><div class="crest">${this.img(win ? 'boonq' : 'skull', win ? '#ffd76a' : '#ff5a4a', 'crest-ic')}</div><h2>${win ? '重見天日' : '魂歸冥府'}</h2>
      <p class="tag">${win ? '你擊敗了厄瑞玻斯，踏出了冥途的盡頭。但冥府總會把你喚回來——下一次，它會更加凶險。' : '黑暗再次將你吞沒。但每一次倒下，你都帶回了更多力量。'}</p></div>
      <div class="sum"><div><span>抵達</span><b>${BIOMES[Math.min(2, run.biome)].name}　第 ${run.roomNo} 間</b></div><div><span>擊殺</span><b>${run.kills}</b></div><div><span>時間</span><b>${m}:${String(s).padStart(2, '0')}</b></div>
      <div><span>帶回暗晶</span><b class="dk">+${run.dark}${win ? '（含逃脫獎勵 100）' : ''}</b></div><div><span>帶回冥鑰</span><b class="ky">+${run.keys}</b></div></div>
      ${win ? '<p class="para c">已解鎖更高的<b>懲戒等級</b>，可在主選單調整。</p>' : ''}
      <button class="btn primary" data-act="ok">返回冥府</button>`, { ok: () => this.menu() });
  }
};
UI.el.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || !UI.el.contains(t)) return;
  const fn = UI.on[t.dataset.act]; if (fn) { if (t.classList.contains('dis')) { Sfx.play('deny'); return; } if (UI.screen !== 'choice') Sfx.play('select'); fn(t.dataset); }
});
