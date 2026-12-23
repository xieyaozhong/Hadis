'use strict';
/* ===== 英雄試煉 =====
 * 每一層第四間的岔路上，可能有一扇「英雄試煉」的門。房間中央立著一塊英雄之石，碰了才開始：
 *   堅守之石：撐過 30 秒，敵人不斷湧出
 *   疾戰之石：時限內打倒指定數量的敵人
 *   無瑕之石：打完兩波敵人，過程中一下都不能被打中
 *   引魂之石：站在四盞魂燈旁邊，把燈一盞一盞點亮
 * 成功：菁英級的神族祝福＋環幣＋一塊符石；失敗：只給一袋環幣。 */

const TRIALS = {
  survive: { name: '堅守之石', color: '#ff9a5a', sub: () => '撐過 30 秒——敵人會不斷湧出', dur: 30 },
  blitz: { name: '疾戰之石', color: '#ffe066', sub: r => `40 秒內打倒 ${r.trial.goal} 名敵人`, dur: 40 },
  flawless: { name: '無瑕之石', color: '#8fe8ff', sub: () => '打倒兩波敵人，過程中不能被擊中' },
  lamps: { name: '引魂之石', color: '#9dffe0', sub: () => '55 秒內站在燈旁，點亮四盞魂燈', dur: 55 }
};
function trialSetup(room) {
  const run = G.run, kind = pick(Object.keys(TRIALS)); (run.trialB = run.trialB || {})[run.biome] = true;
  room.waves = []; room.cleared = true;                     // 房間本身算「清空」：才能和石頭互動；門要等試煉結束才開
  room.trial = { kind, state: 'idle', t: 0, spawnT: 0, kills: 0, goal: 14 + 2 * run.biome, wave: 0, hit: false };
  room.objs.push({ kind: 'trialstone', trial: kind, x: room.W / 2, y: room.H / 2, r: 24, get label() { const T = TRIALS[room.trial.kind]; return '觸碰' + T.name + '：' + T.sub(room); }, fn: o => { o.used = true; trialStart(room); } });
}
function trialPick(budget) {                                 // 依本層的敵人池湊一組
  const b = G.run.biome, pool = BIOME_POOL[b], list = [];
  for (let g = 0; budget > 0.5 && list.length < 7 && g < 50; g++) { const k = pick(pool), c = ENEMIES[k].cost; if (c > budget + 0.4 || (k === 'ogham' && list.some(x => x.kind === 'ogham'))) continue; list.push({ kind: k }); budget -= c; }
  return list;
}
function trialStart(room) {
  const tr = room.trial, T = TRIALS[tr.kind]; tr.state = 'run'; tr.t = 0; tr.spawnT = 0.6; tr.k0 = G.run.kills;
  banner(T.name, T.sub(room), T.color, 2.4); Sfx.play('roar'); shake(8); flashScreen(T.color, 0.25, 0.4); ringFx(room.W / 2, room.H / 2, 220, T.color, 0.6);
  if (tr.kind === 'lamps') lampsSetup(room);
  if (tr.kind === 'flawless') { tr.waves = makeWaves(false).slice(0, 2); tr.spawnT = 1.0; }
}
function trialAlive() { return G.enemies.filter(e => !e.dead && !e.passive).length; }
function updateTrials(dt) {
  const room = G.room, tr = room && room.trial; if (!tr || tr.state !== 'run' || G.state !== 'play' || G.P.dead) return;
  tr.t += dt; tr.kills = G.run.kills - tr.k0; tr.spawnT -= dt; const b = G.run.biome;
  if (tr.kind === 'survive') {
    if (tr.spawnT <= 0) { tr.spawnT = 2.4; if (trialAlive() < 7) spawnWave(trialPick(3.4 + 2.4 * b + tr.t / 10)); }
    if (tr.t >= TRIALS.survive.dur) trialEnd(room, true);
  } else if (tr.kind === 'lamps') {
    if (tr.spawnT <= 0) { tr.spawnT = 2.6; if (trialAlive() < 5) spawnWave(trialPick(2.6 + 1.6 * b)); }
    if (room.lamps.every(l => l.lit)) trialEnd(room, true); else if (tr.t >= TRIALS.lamps.dur) trialEnd(room, false);
  } else if (tr.kind === 'blitz') {
    if (tr.spawnT <= 0) { tr.spawnT = 1.5; if (trialAlive() < 6) spawnWave(trialPick(3 + 2 * b)); }
    if (tr.kills >= tr.goal) trialEnd(room, true); else if (tr.t >= TRIALS.blitz.dur) trialEnd(room, false);
  } else {
    if (isCalm()) { tr.spawnT = Math.min(tr.spawnT, 0.9); if (tr.spawnT <= 0) { if (tr.wave < tr.waves.length) { spawnWave(tr.waves[tr.wave++]); tr.spawnT = 0.9; } else trialEnd(room, !tr.hit); } }
  }
}
function trialHurt() {                                       // hurtPlayer 呼叫：無瑕之石被打中就算失敗（但還是得打完）
  const tr = G.room.trial; if (tr.kind !== 'flawless' || tr.hit) return; tr.hit = true;
  notice('被擊中了——無瑕之石的光暗了下來', '#8fe8ff'); Sfx.play('deny');
}
function trialEnd(room, ok) {
  const tr = room.trial, T = TRIALS[tr.kind], run = G.run; tr.state = 'done'; tr.ok = ok;
  for (const e of G.enemies) if (!e.dead && !e.passive) { e.dead = true; e.fled = true; burst(e.x, e.y, 12, T.color, { s1: 200 }); }   // 剩下的敵人化成光散去
  G.projs = G.projs.filter(p => p.from !== 'e'); G.teles = G.teles.filter(t => t.from === 'p'); G.zones = G.zones.filter(z => z.from === 'p');
  const x = room.W / 2, y = room.H / 2 + 80;
  if (ok) {
    banner('試煉完成', T.name + '替你作證', T.color, 2.2); Sfx.play('clear'); G.slowT = Math.max(G.slowT, 0.6); flashScreen(T.color, 0.3, 0.5); ringFx(room.W / 2, room.H / 2, 260, T.color, 0.7, true);
    const g = Math.round(35 * (1 + 0.3 * run.biome) * goldMul()); run.gold += g; after(0.6, () => notice('+' + g + ' 環幣', '#ffd76a')); gainRune(wantedRune(), 1, 1.2);
    room.pickup = { x, y, reward: { type: 'boon', god: pick(MAIN_GODS), elite: true }, t: 0 };
    if (!window.BT) { const s = Story.st(); s.trials = (s.trials || 0) + 1; fateSet('trial_' + tr.kind); }
  } else {
    banner('試煉失敗', '石頭沉默了。不過它還是留了點東西', '#9aa0a8', 2.2); Sfx.play('door');
    room.pickup = { x, y, reward: { type: 'gold' }, t: 0 };
  }
  ringFx(x, y, 90, rewardColor(room.pickup.reward), 0.6);
}
/* HUD：畫面上方顯示試煉進度 */
function trialHudText(room) {
  const sh = stageHud(room); if (sh) return sh;
  if (room.vault && room.vault.state === 'run') return ['沙漏　' + Math.max(0, Math.ceil(room.vault.t)) + ' 秒　·　' + (room.broke || 0) + ' / ' + room.vaultN, '#ffd76a'];
  const tr = room.trial; if (!tr || tr.state !== 'run') return null; const T = TRIALS[tr.kind];
  if (tr.kind === 'lamps') return [T.name + '　' + room.lamps.filter(l => l.lit).length + ' / 4 盞　還剩 ' + Math.max(0, Math.ceil(T.dur - tr.t)) + ' 秒', T.color];
  if (tr.kind === 'survive') return [T.name + '　還剩 ' + Math.max(0, Math.ceil(T.dur - tr.t)) + ' 秒', T.color];
  if (tr.kind === 'blitz') return [T.name + '　' + Math.min(tr.kills, tr.goal) + ' / ' + tr.goal + '　還剩 ' + Math.max(0, Math.ceil(T.dur - tr.t)) + ' 秒', T.color];
  return [T.name + (tr.hit ? '　已被擊中' : '　尚未被擊中') + '　第 ' + Math.max(1, tr.wave) + ' / 2 波', tr.hit ? '#9aa0a8' : T.color];
}
