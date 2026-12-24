/* 首領測試頁（boss-test.html）：從清單直接挑任一名首領或菁英小首領開打。
   用獨立存檔（hadis_bosstest_v1），不影響正式遊戲。可開無敵、調傷害倍率、先給隨機祝福、跳過對話；
   戰鬥中左上角可「下一個大招」「秒殺」「重來」「回清單」，結束後顯示用時與受擊統計。 */
(() => {
  const T = window.BT = { opt: Object.assign({ god: true, dmg: 1, boons: 0, skip: true, weapon: 'sword' }, SAVE.bossTest || {}), cur: null, stat: null };
  const hud = document.getElementById('bt-hud'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const LAYER = ['第一層．妖精塚', '第二層．俯伏之原', '第三層．托里島玻璃塔', '第四層．龍眠之淵（半路上的龍）', '第四層．龍眠之淵（最深處的龍）'];
  for (const k in WEAPONS) SAVE.weapons[k] = true;           // 測試頁開放所有武器
  SAVE.seenHelp = true; Story.mark('intro'); saveGame();
  const keep = () => { SAVE.bossTest = T.opt; saveGame(); };
  const bossesOf = b => b === 4 ? CH4_MID : [BOSSES[b]].concat(ALT_BOSS[b] || []);   // 4＝第四層半路上的那一條
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  /* ---------- 清單 ---------- */
  UI.menu = function () {
    hud.classList.remove('on'); Music.set('hub');
    const o = T.opt, wk = Object.keys(WEAPONS);
    let html = `<div class="bt"><h1>首領與關卡測試</h1><p class="s">點任一項直接開打；關卡在清單最下面。這一頁用獨立存檔，不影響正式進度。<a href="./">回到遊戲</a></p>
      <h3>設定</h3><div class="opts">
        <button class="b ${o.god ? 'on' : ''}" data-act="god"><b>無敵：${o.god ? '開' : '關'}</b><small>開著仍會計算受擊次數與傷害</small></button>
        <button class="b" data-act="dmg"><b>傷害倍率：×${o.dmg}</b><small>點一下切換 ×1／×3／×10</small></button>
        <button class="b" data-act="boons"><b>開場祝福：${o.boons} 個</b><small>隨機給，點一下切換 0／4／8</small></button>
        <button class="b ${o.skip ? 'on' : ''}" data-act="skip"><b>跳過對話：${o.skip ? '開' : '關'}</b><small>關掉可看登場與擊敗台詞</small></button>
        <button class="b" data-act="pet"><b>夥伴：${o.pet ? esc(PETS[o.pet].name) : '不帶'}</b><small>點一下換下一隻（六隻）</small></button>
        <button class="b" data-act="petlv"><b>夥伴等級：${o.petLv || 5}</b><small>點一下切換 1～5</small></button>
        <button class="b" data-act="weapon"><b>武器：${esc(WEAPONS[o.weapon].name)}</b><small>點一下換下一把（共 ${wk.length} 把）</small></button>
      </div>`;
    for (const b of [0, 1, 2, 4, 3]) {
      html += `<h3>${LAYER[b === 4 ? 3 : b === 3 ? 4 : b]}</h3><div class="grid">`;
      for (const d of bossesOf(b)) html += `<button class="b boss" data-act="boss" data-b="${b}" data-id="${d.id}"><b>${esc(d.name)}</b><small>首領．${esc(d.title || '')}</small></button>`;
      (MINIS[b] || []).forEach((m, i) => { html += `<button class="b" data-act="mini" data-b="${b}" data-i="${i}"><b>${esc(m.name)}</b><small>小首領．${esc(m.title)}</small></button>`; });
      html += '</div>';
    }
    html += `<h3>翻臉的 NPC（在第一層打）</h3><div class="grid">`;
    for (const k in NPCS) html += `<button class="b" data-act="npc" data-k="${k}"><b>${esc(NPCS[k].name)}</b><small>NPC．${esc(NPCS[k].title)}</small></button>`;
    html += '</div>';
    if (PX.on || SAVE.style !== '3d') {                      // 關卡：不必等隨機抽到，直接走進去看
      html += '<h3>每層限定的關卡</h3><div class="grid">'; STAGE_ROOM.forEach((k, i) => { html += `<button class="b" data-act="stage" data-b="${i}" data-k="${k}"><b>${esc(REWARD_INFO[k].name)}</b><small>${LAYER[i].split('．')[1].split('（')[0]}</small></button>`; });
      html += `</div><h3>戰況（在第 <button class="b lv" data-act="lv">${(o.lv || 0) + 1}</button> 層打，點數字換層）</h3><div class="grid">`; for (const k in QUESTS) html += `<button class="b" data-act="quest" data-k="${k}"><b>${esc(qName(k, o.lv || 0))}</b><small>${esc(QUESTS[k].sub)}</small></button>`;
      html += '</div><h3>會動的地形</h3><div class="grid">'; for (const p of PLANS) if (p.m) html += `<button class="b" data-act="plan" data-k="${p.id}"><b>${esc(p.name)}</b><small>${[...new Set(p.m.map(m => ({ ferry: '浮石', crumb: '碎石地', portal: '傳送石門', wind: '風道', roll: '滾石' })[m[0]]))].join('、')}</small></button>`;
      html += '</div>';
    }
    UI.show('menu', html + '</div>', {
      stage: d => T.start({ b: +d.b, room: d.k, name: REWARD_INFO[d.k].name }), quest: d => T.start({ b: o.lv || 0, q: d.k, name: qName(d.k, o.lv || 0) }), plan: d => T.start({ b: o.lv || 0, plan: d.k, name: PLANS.find(p => p.id === d.k).name }), lv: () => { o.lv = ((o.lv || 0) + 1) % 4; keep(); UI.menu(); },
      god: () => { o.god = !o.god; keep(); UI.menu(); },
      dmg: () => { o.dmg = o.dmg === 1 ? 3 : o.dmg === 3 ? 10 : 1; keep(); UI.menu(); },
      boons: () => { o.boons = o.boons === 0 ? 4 : o.boons === 4 ? 8 : 0; keep(); UI.menu(); },
      skip: () => { o.skip = !o.skip; keep(); UI.menu(); },
      pet: () => { const L = [''].concat(PET_ORDER); o.pet = L[(L.indexOf(o.pet || '') + 1) % L.length]; keep(); UI.menu(); }, petlv: () => { o.petLv = (o.petLv || 5) % 5 + 1; keep(); UI.menu(); },
      weapon: () => { o.weapon = wk[(wk.indexOf(o.weapon) + 1) % wk.length]; keep(); UI.menu(); },
      boss: d => T.start({ b: +d.b, id: d.id }),
      mini: d => T.start({ b: +d.b, mini: MINIS[+d.b][+d.i] }),
      npc: d => T.start({ b: 0, mini: NPCS[d.k] })
    });
  };

  /* ---------- 開打 ---------- */
  T.start = function (cur) {
    T.cur = cur; SAVE.weapon = T.opt.weapon; Story.auto = T.opt.skip; G.state = 'menu';
    startRun();                                                   // 可能要先等素材載入，所以輪詢到進入遊戲再佈置
    const wait = () => { if (G.state === 'play' && G.room && G.run) setup(); else setTimeout(wait, 60); }; wait();
  };
  function giveBoons(n) {
    const pool = BOONS.filter(d => !d.fixed && MAIN_GODS.includes(d.god)).sort(() => Math.random() - 0.5), used = {};
    for (const d of pool) { if (n <= 0) break; if (d.slot !== 'passive' && used[d.slot]) continue; used[d.slot] = 1; addBoon(d.id, randi(0, 2)); n--; }
  }
  function setup() {
    G.boss = null; G.mini = null;                                // 清掉上一場留下的首領，免得按鈕作用到已經倒下的那個
    const cur = T.cur, run = G.run; run.test = true; run.biome = Math.min(3, cur.b); run.roomNo = cur.mini ? 4 : cur.b === 4 ? 2 : 6; Story.auto = T.opt.skip;
    if (T.opt.boons) giveBoons(T.opt.boons);
    run.fq = cur.q || null; run.tq = cur.q || cur.plan || null; if (cur.name) {             // 關卡測試
      const pp = planPick; if (cur.plan) planPick = () => PLANS.find(p => p.id === cur.plan); run.roomNo = 3; enterRoom({ type: cur.room || 'combat', reward: { type: cur.room || 'gold' } }); planPick = pp;
    } else if (cur.mini) {
      run.minis = []; enterRoom({ type: 'combat', reward: null, elite: true });
      G.room.waves = [[{ kind: cur.mini.kind, elite: true, mini: cur.mini }]]; G.room.waveIdx = 0; G.room.waveDelay = 0.8;
    } else { run.alt = { [cur.b === 4 ? '3m' : cur.b]: cur.id }; enterRoom({ type: 'boss', reward: null }); }
    if (PX.on && !cur.name) PX.warm(cur.mini ? { kind: cur.mini.kind, mini: cur.mini } : { kind: cur.id, boss: true });   // 趁登場前把招式圖先畫好
    G.fade.a = 1; G.fade.dir = -1;
    T.stat = { t0: G.t, hits: 0, dmg: 0, name: cur.name || (cur.mini ? cur.mini.name : bossesOf(cur.b).find(d => d.id === cur.id).name) };
    hud.innerHTML = '<span class="t" id="bt-t">0:00</span>' + (cur.name ? '' : `<button data-a="phase">${cur.mini ? '下一階段' : '下一個大招'}</button><button data-a="kill">秒殺</button>`) + '<button data-a="again">重來</button><button data-a="list">回清單</button>';
    hud.classList.add('on');
  }
  const target = () => G.run && G.run.test ? (T.cur.mini ? G.mini : G.boss) : null;
  hud.addEventListener('click', ev => {
    const a = ev.target.dataset && ev.target.dataset.a; if (!a) return; ev.stopPropagation();
    const e = target();
    if (a === 'list') { G.state = 'menu'; resetLists(); Story.hideBark(); UI.menu(); return; }
    if (a === 'again') { T.start(T.cur); return; }
    if (!e || e.dead || e.state === 'spawn') { notice('首領還沒出場', '#ffb03a'); return; }
    e.inv = 0; e.armor = 0;
    if (a === 'kill') { G.P.eaten = G.P.venom = null; for (const o of [e.tw, e]) if (o && !o.dead) { o.inv = 0; o.onZero = null; damageEnemy(o, o.hp + 10, {}); } return; }   // 秒殺連第二階段都跳過
    if (T.cur.mini) { e.hp = Math.min(e.hp, Math.round(e.maxHp * 0.49)); notice('等牠收完這一招就會轉階段', '#ffd76a'); return; }
    /* 照階段順序叫出下一個還沒看過的場地大招：把血量調到剛好會放的地方 */
    const id = PMV.order(e.kind).find(k => !(e.pmd && e.pmd[k])), hp = k => { for (const o of [e, e.tw]) if (o && !o.dead) { o.inv = 0; o.hp = Math.min(o.hp, Math.round(o.maxHp * k)); } }; if (e.pmv === 1) { notice('這一招還沒放完', '#ffb03a'); return; }
    if (!id) { notice('這名首領的場地大招都看過了，按「重來」再看一次', '#ffd76a'); return; }
    if (id === 'ddraig') { const v = !e.tw || e.tw.dead ? null : Math.random() < 0.5 ? e : e.tw; if (v) { v.inv = 0; v.def.fly = false; damageEnemy(v, v.hp + 10, {}); } }   // 讓其中一條先倒，看另一條吞下牠
    else if ((id === 'balor' || id === 'cethlenn') && e.onZero && !e.phase) damageEnemy(e, e.hp + 10, {});   // 第二條血
    else hp({ dullahan: 0.59, balor1: 0.55, cethlenn1: 0.55, oilliph: 0.44, caoranach1: 0.69, caoranach: 0.35, caoranach0: 0.86, meiche3: 0.82, meiche2: 0.49, meiche: 0.33, meichex: 0.28 }[id] || (id === e.kind ? 0.49 : 0.8));
    notice(`下一個：${PMV.INFO[id][0]}（等牠收完這一招）`, PMV.INFO[id][2]);
  });
  setInterval(() => { const el = document.getElementById('bt-t'); if (el && T.stat && G.run && G.run.test && G.state === 'play') el.textContent = fmt(G.t - T.stat.t0) + (T.stat.hits ? `　受擊 ${T.stat.hits}` : ''); }, 250);

  /* ---------- 改寫幾個遊戲函式：無敵、傷害倍率、結束畫面 ---------- */
  const _hurt = hurtPlayer, _hit = hitEnemy, _clear = clearRoom, _end = endRun;
  const _kill = killEnemy;
  killEnemy = function (e) {                                       // 測試時小首領一倒，牠叫來的幫手也一起倒，馬上出結果
    _kill(e);
    if (G.run && G.run.test && e.mini) { for (const o of G.enemies) if (o !== e && !o.dead) { o.dead = true; burst(o.x, o.y, 10, '#9fffd8'); } G.projs = G.projs.filter(p => p.from !== 'e'); G.teles = G.teles.filter(t => t.from === 'p'); }
  };
  hurtPlayer = function (dmg, src, quiet) {
    const P = G.P, hp0 = P && P.hp, r = _hurt(dmg, src, quiet);
    if (G.run && G.run.test && P && P.hp < hp0) { T.stat.hits++; T.stat.dmg += hp0 - P.hp; if (T.opt.god) P.hp = hp0; }
    return r;
  };
  hitEnemy = function (e, base, slot, o) { return _hit(e, G.run && G.run.test ? base * T.opt.dmg : base, slot, o); };
  const _open = openDoors; openDoors = function () { if (!(G.run && G.run.test && T.cur.name)) return _open(); if (G.room.type === 'hoard' && !T.stat.op) { T.stat.op = 1; const d = G.room.doors[1]; Object.assign(d, { open: true, type: 'test', reward: { type: 'gold' } }); return; } if (!T.stat.fin) { T.stat.fin = 1; after(1.6, () => result(true)); } };   // 關卡測試：走完就出結果，不接下一間
  const _use = useDoor; useDoor = function (d) { if (G.run && G.run.test) { result(true); return; } _use(d); };
  clearRoom = function () {
    if (!(G.run && G.run.test)) return _clear();
    G.room.cleared = true; G.projs = G.projs.filter(p => p.from !== 'e'); Sfx.play('clear');
    after(2.4, () => result(true));
  };
  endRun = function (win) { if (!(G.run && G.run.test)) return _end(win); result(win); };
  function result(win) {
    const s = T.stat, time = fmt(G.t - s.t0), P = G.P; G.state = 'menu'; G.paused = false; resetLists(); Story.hideBark(); hud.classList.remove('on'); Music.set('hub');
    UI.show('menu', `<div class="bt"><h1>${win ? T.cur.name ? '完成' : '擊敗' : '倒下'}：${esc(s.name)}</h1>
      <div class="res">用時 <b>${time}</b><br>受擊 <b>${s.hits}</b> 次，共 <b>${Math.round(s.dmg)}</b> 傷害${T.opt.god ? '（無敵中，未扣血）' : `<br>剩餘生命 <b>${Math.max(0, Math.round(P.hp))}</b> / ${P.maxHp}`}<br>
      武器 ${esc(WEAPONS[T.opt.weapon].name)}．傷害 ×${T.opt.dmg}．開場祝福 ${T.opt.boons} 個</div>
      <div class="row2"><button class="b" data-act="again"><b>再打一次</b></button><button class="b" data-act="list"><b>回清單</b></button></div></div>`,
      { again: () => T.start(T.cur), list: () => UI.menu() });
  }
  UI.menu();
})();
