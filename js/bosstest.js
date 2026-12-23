/* 首領測試頁（boss-test.html）：從清單直接挑任一名首領或菁英小首領開打。
   用獨立存檔（hadis_bosstest_v1），不影響正式遊戲。可開無敵、調傷害倍率、先給隨機祝福、跳過對話；
   戰鬥中左上角可「下一階段」「秒殺」「重來」「回清單」，結束後顯示用時與受擊統計。 */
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
    let html = `<div class="bt"><h1>首領測試</h1><p class="s">點任一名直接開打。這一頁用獨立存檔，不影響正式進度。<a href="./">回到遊戲</a></p>
      <h3>設定</h3><div class="opts">
        <button class="b ${o.god ? 'on' : ''}" data-act="god"><b>無敵：${o.god ? '開' : '關'}</b><small>開著仍會計算受擊次數與傷害</small></button>
        <button class="b" data-act="dmg"><b>傷害倍率：×${o.dmg}</b><small>點一下切換 ×1／×3／×10</small></button>
        <button class="b" data-act="boons"><b>開場祝福：${o.boons} 個</b><small>隨機給，點一下切換 0／4／8</small></button>
        <button class="b ${o.skip ? 'on' : ''}" data-act="skip"><b>跳過對話：${o.skip ? '開' : '關'}</b><small>關掉可看登場與擊敗台詞</small></button>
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
    UI.show('menu', html + '</div>', {
      god: () => { o.god = !o.god; keep(); UI.menu(); },
      dmg: () => { o.dmg = o.dmg === 1 ? 3 : o.dmg === 3 ? 10 : 1; keep(); UI.menu(); },
      boons: () => { o.boons = o.boons === 0 ? 4 : o.boons === 4 ? 8 : 0; keep(); UI.menu(); },
      skip: () => { o.skip = !o.skip; keep(); UI.menu(); },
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
    if (cur.mini) {
      run.minis = []; enterRoom({ type: 'combat', reward: null, elite: true });
      G.room.waves = [[{ kind: cur.mini.kind, elite: true, mini: cur.mini }]]; G.room.waveIdx = 0; G.room.waveDelay = 0.8;
    } else { run.alt = { [cur.b === 4 ? '3m' : cur.b]: cur.id }; enterRoom({ type: 'boss', reward: null }); }
    if (PX.on) PX.warm(cur.mini ? { kind: cur.mini.kind, mini: cur.mini } : { kind: cur.id, boss: true });   // 趁登場前把招式圖先畫好
    G.fade.a = 1; G.fade.dir = -1;
    T.stat = { t0: G.t, hits: 0, dmg: 0, name: cur.mini ? cur.mini.name : bossesOf(cur.b).find(d => d.id === cur.id).name };
    hud.innerHTML = '<span class="t" id="bt-t">0:00</span><button data-a="phase">下一階段</button><button data-a="kill">秒殺</button><button data-a="again">重來</button><button data-a="list">回清單</button>';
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
    if (e.onZero && !e.phase) damageEnemy(e, e.hp + 10, {});      // 巴羅爾、凱思琳：直接進第二階段
    else { e.hp = Math.min(e.hp, Math.round(e.maxHp * 0.49)); notice('血量降到一半以下', '#ffd76a'); }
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
  clearRoom = function () {
    if (!(G.run && G.run.test)) return _clear();
    G.room.cleared = true; G.projs = G.projs.filter(p => p.from !== 'e'); Sfx.play('clear');
    after(2.4, () => result(true));
  };
  endRun = function (win) { if (!(G.run && G.run.test)) return _end(win); result(win); };
  function result(win) {
    const s = T.stat, time = fmt(G.t - s.t0), P = G.P; G.state = 'menu'; G.paused = false; resetLists(); Story.hideBark(); hud.classList.remove('on'); Music.set('hub');
    UI.show('menu', `<div class="bt"><h1>${win ? '擊敗' : '倒下'}：${esc(s.name)}</h1>
      <div class="res">用時 <b>${time}</b><br>受擊 <b>${s.hits}</b> 次，共 <b>${Math.round(s.dmg)}</b> 傷害${T.opt.god ? '（無敵中，未扣血）' : `<br>剩餘生命 <b>${Math.max(0, Math.round(P.hp))}</b> / ${P.maxHp}`}<br>
      武器 ${esc(WEAPONS[T.opt.weapon].name)}．傷害 ×${T.opt.dmg}．開場祝福 ${T.opt.boons} 個</div>
      <div class="row2"><button class="b" data-act="again"><b>再打一次</b></button><button class="b" data-act="list"><b>回清單</b></button></div></div>`,
      { again: () => T.start(T.cur), list: () => UI.menu() });
  }
  UI.menu();
})();
