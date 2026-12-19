'use strict';
/* ===== HADIS 彼世歸途 — 像素風圖層 =====
   素材：0x72 的「16x16 DungeonTileset II」v1.7（CC0）。角色、武器、地磚、牆、門、旗幟都取自這張圖；
   圖裡沒有的東西（獵犬、白鹿、褐牛、黑馬、立石、歐甘咒石、克羅姆、水井）由程式逐格畫成同樣尺寸的像素圖。
   視角改成正上方俯視（core.js 的 TOPDOWN），世界畫在低解析度的底層畫布上再放大：一個圖塊 16 像素＝45 個世界單位。 */
const PX = { on: false, ready: false, failed: false, K: 16 / 45, ox: 0, oy: 0 };
(function () {
  const K = PX.K, T = PX_TILES, img = new Image(); let white = null, waiters = [];
  const dying = [], OUT = '#1b1420', mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const mask = src => { const c = mk(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return c; };
  img.onload = () => { white = mask(img); PX.ready = true; build(); done(); };
  img.onerror = () => { PX.failed = true; done(); };
  img.src = 'assets/pixel/dungeon.png';
  function done() { const w = waiters; waiters = []; if (PX.onReady) PX.onReady(); for (const f of w) f(); }
  PX.wait = fn => { if (PX.ready || PX.failed) fn(); else waiters.push(fn); };
  const P2 = (x, y, z) => [PX.ox + Math.round(x * K), PX.oy + Math.round((y - (z || 0)) * K)];

  /* ---------- 程式繪製的像素圖 ---------- */
  function outline(c) {                                   // 沿著不透明像素描一圈深色邊
    const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h), p = d.data, a = (i, j) => i >= 0 && j >= 0 && i < w && j < h && p[(j * w + i) * 4 + 3] > 200, add = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!a(i, j) && (a(i - 1, j) || a(i + 1, j) || a(i, j - 1) || a(i, j + 1))) add.push(i, j);
    x.fillStyle = OUT; for (let k = 0; k < add.length; k += 2) x.fillRect(add[k], add[k + 1], 1, 1); return c;
  }
  /* 四足動物：朝右，四格（0、1 站立呼吸；2、3 奔跑換腳） */
  function quad(o) {
    const out = [];
    for (let f = 0; f < 4; f++) {
      const up = o.up || 0, w = o.L + o.hw + 9, h = o.H + o.leg + o.neck + o.hh + up + 3, c = mk(w, h), x = c.getContext('2d'), R = (col, X, Y, W, H) => { x.fillStyle = col; x.fillRect(X, Y, W, H); };
      const run = f >= 2, ph = f % 2, bob = run ? ph : (f === 1 ? 1 : 0), gy = h - 2, by = gy - o.leg - o.H + (run ? 0 : bob), bx = 4;
      [[bx + 1, 0], [bx + 4, 1], [bx + o.L - 6, 1], [bx + o.L - 3, 0]].forEach(([lx, k]) => { const fw = run && (k ^ ph), dx = run ? (fw ? 2 : -1) : 0, lift = fw ? 1 : 0; R(k ? o.dark : o.col, lx + (dx > 0 ? 1 : 0), by + o.H - 1, 2, 2); R(k ? o.dark : o.col, lx + dx, by + o.H + 1, 2, o.leg - 2 - lift + (run ? 0 : -bob)); R(o.hoof || o.dark, lx + dx, gy - lift, 2, 1); });
      R(o.col, bx, by, o.L, o.H); R(o.light, bx + 1, by, o.L - 3, 1); R(o.dark, bx + 1, by + o.H - 1, o.L - 2, 1);
      R(o.tail || o.dark, bx - 2, by + 1, 2, o.tailLen || 3); if (o.tailLen > 5) R(o.tail, bx - 3, by + 3, 1, o.tailLen - 3);
      const nx = bx + o.L - 4, ny = by - o.neck + 1; R(o.col, nx, ny, 4, o.neck + 1); if (o.mane) R(o.mane, nx - 1, ny - 1, 2, o.neck + 2);
      const hx = nx + 1, hy = ny - o.hh + 2; R(o.col, hx, hy, o.hw, o.hh); R(o.light, hx + 1, hy, o.hw - 2, 1); R(o.snout || o.dark, hx + o.hw - 2, hy + o.hh - 2, 2, 2); R(o.eye, hx + o.hw - 4, hy + 1, 1, 1);
      R(o.ear || o.dark, hx, hy - 2, 1, 2); R(o.ear || o.dark, hx + 2, hy - 2, 1, 2);
      if (o.horn === 'bull') { R(o.hornC, hx + 1, hy - 3, 1, 2); R(o.hornC, hx + o.hw - 2, hy - 3, 1, 3); R(o.hornC, hx + o.hw - 1, hy - 4, 1, 2); }
      if (o.horn === 'antler') for (const sd of [0, 3]) { R(o.hornC, hx + sd, hy - 7, 1, 6); R(o.hornC, hx + sd - 1, hy - 6, 1, 1); R(o.hornC, hx + sd + 1, hy - 4, 1, 1); R(o.hornC, hx + sd - 1, hy - 8, 3, 1); }
      out.push(outline(c));
    }
    return out;
  }
  const Q = {}, QW = {};
  function build() {
    const defs = {
      hound: { L: 13, H: 5, leg: 6, neck: 3, hw: 5, hh: 4, col: '#f1eee6', dark: '#c4beb0', light: '#ffffff', ear: '#d42a24', eye: '#d01810', snout: '#3a2a2a', tailLen: 3 },
      stag: { L: 15, H: 6, leg: 9, neck: 6, hw: 5, hh: 4, up: 7, col: '#efeadf', dark: '#c2baa6', light: '#ffffff', eye: '#20242a', snout: '#6a5a4a', horn: 'antler', hornC: '#d8c89a', tailLen: 2 },
      bull: { L: 18, H: 9, leg: 6, neck: 2, hw: 6, hh: 6, up: 3, col: '#6a4428', dark: '#472b18', light: '#8a5e3a', eye: '#ff3a1a', snout: '#c9a58a', horn: 'bull', hornC: '#ece2bc', tailLen: 6, tail: '#3a2414' },
      steed: { L: 17, H: 7, leg: 9, neck: 6, hw: 6, hh: 5, col: '#2a2138', dark: '#171020', light: '#40325a', eye: '#b8ff7a', snout: '#171020', mane: '#7dff9a', tail: '#7dff9a', tailLen: 8, hoof: '#7dff9a' }
    };
    for (const k in defs) { Q[k] = quad(defs[k]); QW[k] = Q[k].map(mask); }
  }
  /* 立石：上窄下寬的巨石，左亮右暗，頂上長苔，中間刻一圈螺旋 */
  function stone(w, h, pal, biome, seed) {
    const c = mk(w + 2, h + 2), x = c.getContext('2d'), col = pal.stone, hi = shade(col, 0.22), lo = shade(col, -0.35);
    for (let j = 0; j < h; j++) { const t = j / h, hw = Math.round(w * (biome === 2 ? 0.12 + 0.38 * t : 0.3 + 0.2 * Math.min(1, t * 1.6))), lean = Math.round(Math.sin(seed + j * 0.31) * 0.8), cx = 1 + (w >> 1) + lean; x.fillStyle = col; x.fillRect(cx - hw, 1 + j, hw * 2, 1); x.fillStyle = hi; x.fillRect(cx - hw, 1 + j, Math.max(1, hw * 0.5 | 0), 1); x.fillStyle = lo; x.fillRect(cx + (hw * 0.45 | 0), 1 + j, hw - (hw * 0.45 | 0), 1); }
    x.fillStyle = lo; x.fillRect(1, h - 1, w, 2);
    if (biome !== 2) { x.fillStyle = pal.moss; x.fillRect((w >> 1) - 3, 1, 6, 2); x.fillStyle = pal.trim; const sx = (w >> 1) - 2, sy = (h * 0.45) | 0; [[0, 0, 5, 1], [0, 0, 1, 5], [0, 4, 5, 1], [4, 2, 1, 3], [2, 2, 3, 1]].forEach(q => x.fillRect(sx + q[0], sy + q[1], q[2], q[3])); }
    else { x.fillStyle = '#eaf8ff'; x.fillRect((w >> 1), 3, 1, h * 0.5 | 0); }
    return outline(c);
  }

  /* ---------- 角色對照表（b：有待機／奔跑兩套動作；a：只有一套；q：程式繪製的四足） ---------- */
  const S = {
    player: { b: 'knight_m' }, sluagh: { b: 'skelet', w: 'weapon_rusty_sword' }, hunter: { b: 'masked_orc', w: 'weapon_bow', aim: true }, bogman: { a: 'swampy' }, fomor: { b: 'ogre' },
    banshee: { b: 'wizzard_f', alpha: 0.78, float: 5 }, darkman: { a: 'necromancer' }, elf: { b: 'elf_m', w: 'weapon_bow', aim: true }, lepre: { b: 'goblin', coin: true }, raider: { b: 'orc_warrior', w: 'weapon_axe' },
    druid: { b: 'wizzard_m', w: 'weapon_green_magic_staff' }, balor: { b: 'big_demon', s: 2 }, dullahan: { b: 'knight_m', s: 2, headless: true, w: 'weapon_knight_sword' }, puca: { b: 'imp', s: 2 },
    hound: { q: 'hound' }, stag: { q: 'stag' }, bull: { q: 'bull' }
  };
  const fr = (name, i) => T[name + '_f' + i] || T[name + '_f0'] || T[name];
  function rectOf(cfg, moving, t, hurt) {
    if (cfg.a) return fr(cfg.a + '_anim', Math.floor(t * (moving ? 10 : 6)) % 4);
    if (hurt && T[cfg.b + '_hit_anim_f0']) return T[cfg.b + '_hit_anim_f0'];
    return fr(cfg.b + (moving ? '_run' : '_idle') + '_anim', Math.floor(t * (moving ? 11 : 6)) % 4);
  }
  function blit(c, src, r, x, y, s, flip, alpha, clip) {   // (x,y)＝腳底中心；clip<1 時只畫上半截（從地裡升起）
    const h = clip < 1 ? Math.max(1, Math.ceil(r[3] * clip)) : r[3], w = r[2] * s, dx = -Math.round(w / 2);
    c.globalAlpha = alpha; if (flip) { c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(src, r[0], r[1], r[2], h, dx, y - h * s, w, h * s); c.restore(); } else c.drawImage(src, r[0], r[1], r[2], h, x + dx, y - h * s, w, h * s);
    c.globalAlpha = 1;
  }
  function weapon(c, name, x, y, rot, s, push) { const r = T[name]; if (!r) return; c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(img, r[0], r[1], r[2], r[3], -Math.round(r[2] * s / 2), -(r[3] - 4) * s - (push || 0), r[2] * s, r[3] * s); c.restore(); }
  const shadow = (c, x, y, rx) => { c.fillStyle = 'rgba(0,0,0,0.32)'; c.beginPath(); c.ellipse(x, y, rx, Math.max(1.5, rx * 0.42), 0, 0, TAU); c.fill(); };
  const sizeOf = e => { const cfg = S[e.kind], s = cfg && cfg.s || 1; if (e.kind === 'crom') return 34; if (e.kind === 'ogham') return 30; if (cfg && cfg.q) return Q[cfg.q][0].height; const r = cfg ? rectOf(cfg, false, 0, false) : [0, 0, 16, 16]; return (cfg && cfg.headless ? 18 : r[3]) * s; };
  PX.top = e => (sizeOf(e) + (e.mounted ? 34 : 0) + (S[e.kind] && S[e.kind].float || 0)) / K * (e.elite ? 1.25 : 1) + 4;

  /* 畫一個敵人（或死亡殘影）；回傳畫的內容供死亡時重播 */
  function drawEnemy(c, e, t, ghost) {
    const cfg = S[e.kind] || S.sluagh, a = scrAng(e.facing), flip = Math.cos(a) < 0, sp = e.state === 'spawn', wu = e.anim === 'windup', stk = e.anim === 'strike';
    let [x, y] = P2(e.x, e.y); const s = (cfg.s || 1) * (e.elite && !cfg.s ? 1 : 1), k = sp ? clamp(1 - e.st / (e.boss ? 1.5 : 0.75), 0.05, 1) : 1, fl = e.flash > 0 || ghost;
    const al = (ghost ? ghost.a : e.alpha) * (cfg.alpha || 1) * (sp ? Math.min(1, k * 2) : 1); if (wu) x += Math.round(Math.sin(t * 46));
    const lift = cfg.float ? cfg.float + Math.round(Math.sin(t * 2.4 + e.t) * 1.5) : 0, sq = ghost ? ghost.sq : 1;
    if (!sp && !ghost) shadow(c, x, y, Math.max(4, e.r * K * 0.9));
    if (e.kind === 'ogham') { c.globalAlpha = al; const by = y - 2 - Math.round(Math.sin(t * 2 + e.t) * 1.2); c.fillStyle = OUT; c.fillRect(x - 6, by - 25, 12, 26); c.fillStyle = fl ? '#fff' : '#76828a'; c.fillRect(x - 5, by - 24, 10, 24); c.fillStyle = fl ? '#fff' : '#9aa6ae'; c.fillRect(x - 5, by - 24, 3, 24); c.fillStyle = wu ? '#ff5a4a' : '#7df0c0'; for (let i = 0; i < 5; i++) c.fillRect(x - (i % 2 ? 3 : 1), by - 21 + i * 4, i % 3 === 1 ? 5 : 3, 1); c.fillRect(x - 1, by - 31 - (wu ? 1 : 0), 3, 3); c.globalAlpha = 1; return; }
    if (cfg.q) { const fs = (fl ? QW : Q)[cfg.q], f = fs[(e.moving || stk ? 2 : 0) + Math.floor(t * (stk ? 16 : e.moving ? 10 : 2.5)) % 2]; blit(c, f, [0, 0, f.width, Math.round(f.height * sq)], x, y + (wu ? 1 : 0), 1, flip, al, k); return; }
    const src = fl ? white : img, r = rectOf(cfg, e.moving || stk, t + e.t, e.anim === 'hurt');
    if (e.steedT !== undefined) {                          // 杜拉漢的戰馬：先從地裡升起，再載著主人
      const run = e.mounted && (e.moving || e.mode === 'dir'), fs = fl && e.mounted ? QW.steed : Q.steed, f = fs[(run ? 2 : 0) + Math.floor(t * (run ? 12 : 2.5)) % 2], rise = clamp((G.t - (e._s0 || (e._s0 = G.t))) / 1.1, 0.05, 1);
      if (e.mounted) { blit(c, src, [r[0], r[1] + 13, 16, 11], x, y - 22 - (run ? Math.floor(t * 12) % 2 : 0), s, flip, al, 1); c.fillStyle = '#b8ff7a'; c.fillRect(x - 2, y - 48, 4, 3); blit(c, f, [0, 0, f.width, f.height], x, y, 2, flip, al, 1); weapon(c, cfg.w, x + (flip ? -9 : 9), y - 30, (flip ? -1 : 1) * (wu ? -1.3 : stk ? 1.7 : 0.5), 2); return; }
      const [hx, hy] = P2(e.sx, e.sy); shadow(c, hx, hy, 14); blit(c, f, [0, 0, f.width, f.height], hx, hy, 2, flip, 1, rise);
    }
    if (cfg.headless) { blit(c, src, [r[0], r[1] + 13, 16, 15], x, y, s, flip, al, k); if (k >= 1) { c.fillStyle = fl ? '#fff' : '#b8ff7a'; c.fillRect(x - 2, y - 15 * s - 3 - Math.floor(t * 8) % 2, 4, 3); const sk = T.skull; c.drawImage(src, sk[0], sk[1] + 4, 16, 12, x + (flip ? 6 : -22), y - 20, 16, 12); } }
    else blit(c, src, [r[0], r[1], r[2], Math.round(r[3] * sq)], x, y - lift, s, flip, al, k);
    if (cfg.w && k >= 1 && !ghost) weapon(c, cfg.w, x + (flip ? -5 : 5) * s, y - 5 * s - lift, cfg.aim ? a + Math.PI / 2 - (flip ? -0.2 : 0.2) : (flip ? -1 : 1) * (wu ? -1.3 : stk ? 1.7 : 0.5), s);
    if (cfg.coin && !ghost) { const cr = fr('coin_anim', Math.floor(t * 8) % 4); c.drawImage(img, cr[0], cr[1], cr[2], cr[3], x - 3, y - r[3] - 9 - Math.round(Math.sin(t * 5)), cr[2], cr[3]); }
    if (e.kind === 'balor' && !ghost) { c.fillStyle = e.lasers ? '#fff0c0' : e.phase ? '#ff3a0a' : '#ff9a2a'; const z = e.lasers || wu ? 3 : 2; c.fillRect(x - z, y - 52 - z, z * 2, z * 2); }
  }
  function drawCrom(c, e, t) {
    const fl = e.flash > 0, list = e.segs.map((s, i) => ({ s, i })).sort((p, q) => p.s.y - q.s.y);
    for (const { s, i } of list) { const [x, y] = P2(s.x, s.y), r = Math.max(4, Math.round(s.r * K)); shadow(c, x, y, r); c.fillStyle = OUT; c.beginPath(); c.arc(x, y - r, r + 1, 0, TAU); c.fill(); c.fillStyle = fl ? '#fff' : i % 2 ? '#c98a2a' : '#e0a83a'; c.beginPath(); c.arc(x, y - r, r, 0, TAU); c.fill(); c.fillStyle = fl ? '#fff' : '#7a3a1a'; c.fillRect(x - 1, y - r * 2 - 3, 2, 4); c.fillStyle = 'rgba(255,240,180,0.5)'; c.fillRect(x - r + 2, y - r - 2, 2, 2); }
    const [x, y] = P2(e.x, e.y), R = Math.round(e.r * K) + 2, wu = e.anim === 'windup'; shadow(c, x, y, R); c.fillStyle = OUT; c.beginPath(); c.arc(x, y - R, R + 1, 0, TAU); c.fill(); c.fillStyle = fl ? '#fff' : '#f0bc4a'; c.beginPath(); c.arc(x, y - R, R, 0, TAU); c.fill();
    c.fillStyle = fl ? '#fff' : '#7a3a1a'; c.fillRect(x - R - 1, y - R * 2 - 5, 3, 8); c.fillRect(x + R - 2, y - R * 2 - 5, 3, 8); c.fillRect(x - R + 3, y - 4 + (wu ? 2 : 0), R * 2 - 6, 3);
    c.fillStyle = '#ff3a1a'; c.fillRect(x - 5, y - R - 3, 3, 3); c.fillRect(x + 3, y - R - 3, 3, 3);
  }
  function drawPlayer(c, P, t) {
    const [x, y] = P2(P.x, P.y), a = scrAng(P.aim), flip = Math.cos(a) < 0, k = P.swingT > 0 ? 1 - P.swingT : -1, e = k >= 0 ? k * k * (3 - 2 * k) : 0, W = P.weapon, sg = Math.sin(Math.max(0, k) * Math.PI);
    if (P.dead) { c.save(); c.translate(x, y - 4); c.rotate(flip ? -Math.PI / 2 : Math.PI / 2); const r = T.knight_m_hit_anim_f0; c.drawImage(img, r[0], r[1], 16, 28, -8, -24, 16, 28); c.restore(); return; }
    shadow(c, x, y, 6);
    const al = P.inv > 0 && P.dashT <= 0 && Math.sin(t * 40) > 0 ? 0.45 : 1, r = rectOf(S.player, P.moving, t, false), hx = x + (flip ? -5 : 5), hy = y - 7, back = Math.sin(a) < -0.3;
    const wp = () => {
      if (W === 'sword') weapon(c, 'weapon_knight_sword', hx, hy, k >= 0 ? a + Math.PI / 2 + lerp(-1.9, 1.3, e) * (P.swingDir || 1) : flip ? -0.6 : 0.6, 1);
      else if (W === 'spear') weapon(c, 'weapon_spear', hx, hy, k >= 0 ? a + Math.PI / 2 : flip ? -0.35 : 0.35, 1, k >= 0 ? sg * 8 : 0);
      else if (W === 'bow') { const b = T.weapon_bow; c.save(); c.translate(hx, hy - 2); c.rotate(a); c.drawImage(img, b[0], b[1], b[2], b[3], 2 - sg * 3, -13, b[2], b[3]); c.restore(); }
      else { c.fillStyle = OUT; c.fillRect(hx - 2 + Math.round(Math.cos(a) * sg * 7), hy - 3 + Math.round(Math.sin(a) * sg * 7), 5, 5); c.fillStyle = '#eef3fa'; c.fillRect(hx - 1 + Math.round(Math.cos(a) * sg * 7), hy - 2 + Math.round(Math.sin(a) * sg * 7), 3, 3); }
    };
    if (back) wp(); blit(c, img, r, x, y, 1, flip, al, 1); if (!back) wp();
    if (P.huntT > 0) { c.fillStyle = 'rgba(255,179,71,0.35)'; c.fillRect(x - 9, y - 30, 18, 2); }
  }

  /* ---------- 房間底圖 ---------- */
  PX.buildRoom = function (room) {
    const W = room.W, H = room.H, tw = Math.ceil(W / 45), th = Math.ceil(H / 45), mx = 16, my = 48, pw = Math.round(W * K), ph = Math.round(H * K), c = mk(pw + mx * 2, ph + my + 30), x = c.getContext('2d'), b = room.biome;
    const tile = (n, X, Y) => { const r = T[n]; if (r) x.drawImage(img, r[0], r[1], r[2], r[3], X, Y, r[2], r[3]); };
    x.save(); x.beginPath(); x.rect(mx, my, pw, ph); x.clip();
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) tile(Math.random() < 0.86 ? 'floor_1' : 'floor_' + (2 + Math.floor(Math.random() * 7)), mx + i * 16, my + j * 16);
    x.restore();
    // 地表變化：用雜訊在地板上長出一片片苔蘚／餘燼／霜，每個房間都不一樣，也打破圖塊的重複感
    const gs = 13, gw = Math.ceil(pw / gs) + 2, grid = []; for (let i = 0; i < gw * (Math.ceil(ph / gs) + 2); i++) grid.push(Math.random());
    const sm = q => q * q * (3 - 2 * q), nz = (X, Y) => { const fx = X / gs, fy = Y / gs, i = fx | 0, j = fy | 0, u = sm(fx - i), v = sm(fy - j), o = j * gw + i; return lerp(lerp(grid[o], grid[o + 1], u), lerp(grid[o + gw], grid[o + gw + 1], u), v); };
    const acc = [BIOMES[b].pal.moss, '#ff8a3a', '#eaf6ff'][b];
    for (let Y = 0; Y < ph; Y += 2) for (let X = 0; X < pw; X += 2) { const n = nz(X, Y); if (n > 0.66) { x.fillStyle = rgba(acc, Math.min(0.45, (n - 0.66) * 2)); x.fillRect(mx + X, my + Y, 2, 2); } else if (n < 0.3) { x.fillStyle = 'rgba(0,0,0,' + ((0.3 - n) * 0.9).toFixed(2) + ')'; x.fillRect(mx + X, my + Y, 2, 2); } }
    const doorsTop = room.doors.filter(d => d.wall === 'y').map(d => Math.round(d.p * K)), tor = room.torches.filter(q => q.wall === 'y').map(q => Math.round(q.p * K)), ban = ['wall_banner_green', 'wall_banner_red', 'wall_banner_blue'][b];
    for (let i = -1; i <= tw; i++) { const X = mx + i * 16; tile('wall_top_mid', X, 0); tile('wall_mid', X, 16); tile('wall_mid', X, 32); const cx = i * 16 + 8, free = !doorsTop.some(p => Math.abs(p - cx) < 36) && !tor.some(p => Math.abs(p - cx) < 12); if (free && i >= 0 && i < tw) { const q = Math.random(); if (q < 0.16) tile(ban, X, 24); else if (q < 0.22) tile('wall_hole_' + (1 + (i & 1)), X, 32); else if (q < 0.27) tile('wall_goo', X, 32); } }
    x.fillStyle = '#1c1520'; x.fillRect(mx - 7, 6, 7, ph + my); x.fillRect(mx + pw, 6, 7, ph + my); x.fillRect(mx - 7, my + ph, pw + 14, 7);
    x.fillStyle = '#4a4458'; x.fillRect(mx - 2, my, 2, ph); x.fillRect(mx + pw, my, 2, ph); x.fillRect(mx - 2, my + ph, pw + 4, 2);
    const g = x.createLinearGradient(0, my + ph + 7, 0, my + ph + 30); g.addColorStop(0, 'rgba(20,14,26,0.9)'); g.addColorStop(1, 'rgba(20,14,26,0)'); x.fillStyle = g; x.fillRect(mx - 7, my + ph + 7, pw + 14, 23);
    for (const l of room.lava) { x.fillStyle = '#1a0805'; x.beginPath(); x.arc(mx + l.x * K, my + l.y * K, (l.r + 8) * K, 0, TAU); x.fill(); }
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = ['rgba(60,150,110,0.26)', 'rgba(200,90,40,0.3)', 'rgba(70,140,235,0.36)'][b]; x.fillRect(0, 0, c.width, c.height);   // 各區的色調
    const v = x.createRadialGradient(mx + pw / 2, my + ph / 2, Math.min(pw, ph) * 0.3, mx + pw / 2, my + ph / 2, Math.max(pw, ph) * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = v; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-over';
    room.cv = c; room.cvRS = K; room.cvOx = mx / K; room.cvOy = my / K; room.cv3d = false; room.pxMx = mx; room.pxMy = my;
    const pal = BIOMES[b].pal; room.pillars.forEach((p, i) => { p.px = stone(Math.round(p.r * 2 * K), Math.round(p.r * K * 3.4) + (i % 3) * 3, pal, b, i * 1.7); });
    return true;
  };

  /* ---------- 每幀：世界畫在低解析度的底層畫布 ---------- */
  PX.world = function (t) {
    const c = ctxB, room = G.room, P = G.P, d = G.dprB, pal = BIOMES[room.biome].pal;
    PX.ox = Math.round(d * (G.vw / 2 + G.shakeX - G.cam.x * G.Z)); PX.oy = Math.round(d * (G.vh / 2 + G.shakeY - G.cam.y * G.Z));
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(room.cv, PX.ox - room.pxMx, PX.oy - room.pxMy);
    for (const dr of room.doors) {                          // 門：上牆用圖塊，左牆是一道開口
      const col = dr.reward ? rewardColor(dr.reward) : pal.trim, gl = clamp(dr.glow, 0, 1);
      if (dr.wall === 'y') { const [x, y] = P2(dr.p, 0), tl = (n, X, Y) => { const r = T[n]; c.drawImage(img, r[0], r[1], r[2], r[3], X, Y, r[2], r[3]); }; tl('doors_frame_top', x - 16, y - 48); tl('doors_frame_left', x - 32, y - 32); tl('doors_frame_right', x + 16, y - 32); tl(dr.open ? 'doors_leaf_open' : 'doors_leaf_closed', x - 16, y - 32); if (dr.open) { c.fillStyle = rgba(col, 0.25 + gl * (0.35 + Math.sin(t * 3) * 0.08)); c.fillRect(x - 12, y - 28, 24, 28); } }
      else { const [x, y] = P2(0, dr.p); c.fillStyle = '#6a4a2e'; c.fillRect(x - 9, y - 16, 3, 32); c.fillStyle = dr.open ? rgba(col, 0.5 + gl * 0.4) : '#3a2616'; c.fillRect(x - 7, y - 14, 7, 28); c.fillStyle = '#8a6a3a'; c.fillRect(x - 8, y - 16, 9, 2); c.fillRect(x - 8, y + 14, 9, 2); }
    }
    for (const tc of room.torches) {                        // 壁火
      const [x, y] = tc.wall === 'y' ? P2(tc.p, 0, 58) : P2(-6, tc.p, 10), f = Math.floor(t * 9 + tc.p) % 3; c.fillStyle = '#2a2026'; c.fillRect(x - 1, y + 2, 3, 5); c.fillStyle = pal.glow; c.fillRect(x - 2, y - 3 - (f === 1 ? 1 : 0), 5, 5); c.fillStyle = '#fff3c0'; c.fillRect(x - 1, y - 1, 3, 3); c.fillRect(x, y - 4 - (f === 2 ? 1 : 0), 1, 2);
      c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(pal.glow, 0.1 + 0.03 * f); c.beginPath(); c.arc(x, y + 4, 16, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
    }
    drawGround(t);                                          // 預警圈、熔岩、召喚陣沿用向量畫法，畫在低解析度上自然成了像素
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
    const list = [], now = new Set();
    for (const p of room.pillars) {
      const dy = p.y - P.y, hide = !P.dead && dy > 0 && dy < 130 && Math.abs(p.x - P.x) < p.r + 22; p.a = lerp(p.a === undefined ? 1 : p.a, hide ? 0.4 : 1, 0.2);
      list.push({ y: p.y, f: () => { const [x, y] = P2(p.x, p.y), s = p.px; if (!s) return; shadow(c, x, y - 1, s.width * 0.5); c.globalAlpha = p.a; c.drawImage(s, x - (s.width >> 1), y - s.height + 3); c.globalAlpha = 1; } });
    }
    for (const o of room.objs) list.push({ y: o.y, f: () => {
      const [x, y] = P2(o.x, o.y);
      if (o.kind === 'merchant') { shadow(c, x, y, 9); const tl = (n, X, Y) => { const r = T[n]; if (r) c.drawImage(img, r[0], r[1], r[2], r[3], X, Y, r[2], r[3]); }; tl('crate', x - 24, y - 20); tl('chest_full_open_anim_f2', x + 9, y - 12); tl('flask_big_green', x - 22, y - 4); tl('flask_big_red', x + 12, y + 2); blit(c, img, rectOf(S.puca, false, t, false), x, y, 2, false, 1, 1); const cr = fr('coin_anim', Math.floor(t * 8) % 4); c.drawImage(img, cr[0], cr[1], cr[2], cr[3], x + 14, y - 16, cr[2], cr[3]); }
      else { const R = Math.round(o.r * K); c.fillStyle = OUT; c.beginPath(); c.ellipse(x, y - 2, R + 2, R * 0.7 + 2, 0, 0, TAU); c.fill(); c.fillStyle = '#6f7c84'; c.beginPath(); c.ellipse(x, y - 2, R + 1, R * 0.7 + 1, 0, 0, TAU); c.fill(); c.fillStyle = o.used ? '#1c2a30' : '#2fc7b0'; c.beginPath(); c.ellipse(x, y - 3, R - 2, R * 0.7 - 2, 0, 0, TAU); c.fill(); if (!o.used) { c.fillStyle = '#dcfff5'; c.fillRect(x - 3 + Math.round(Math.sin(t * 2) * 3), y - 4, 2, 1); c.fillRect(x + 2, y - 2 - Math.floor(t * 3) % 2, 1, 1); } c.fillStyle = '#5a4028'; c.fillRect(x - R - 2, y - 24, 2, 22); c.fillStyle = '#3f8a4a'; c.fillRect(x - R - 6, y - 30, 10, 7); c.fillRect(x - R - 3, y - 33, 6, 3); }
    } });
    for (const e of G.enemies) {
      now.add(e); e._px = { kind: e.kind, x: e.x, y: e.y, r: e.r, t: e.t, facing: e.facing, elite: e.elite, boss: e.boss, moving: false, state: 'active', alpha: 1, flash: 0 };
      if (e.segs) list.push({ y: e.y + 1, f: () => drawCrom(c, e, t) }); else list.push({ y: e.y, f: () => drawEnemy(c, e, t) });
    }
    if (PX.prev) for (const e of PX.prev) if (!now.has(e) && e._px && !e.segs) dying.push({ e: e._px, t: 0 });   // 剛消失的敵人：留一個白色殘影
    PX.prev = now;
    for (let i = dying.length - 1; i >= 0; i--) { const q = dying[i]; q.t += 1 / 60; if (q.t > 0.32) { dying.splice(i, 1); continue; } const k = q.t / 0.32; list.push({ y: q.e.y, f: () => drawEnemy(c, q.e, t, { a: 1 - k, sq: 1 - k * 0.55 }) }); }
    for (const p of G.projs) if (p.kind !== 'rift') list.push({ y: p.y, f: () => drawProj(p, t) });
    for (const l of G.lobs) list.push({ y: l.y1, f: () => { const k = l.t / l.dur, [x, y] = P2(lerp(l.x0, l.x1, k), lerp(l.y0, l.y1, k), Math.sin(k * Math.PI) * 190 + 20); c.fillStyle = OUT; c.fillRect(x - 3, y - 3, 6, 6); c.fillStyle = l.color; c.fillRect(x - 2, y - 2, 4, 4); } });
    list.push({ y: P.y, f: () => drawPlayer(c, P, t) });
    list.sort((p, q) => p.y - q.y); for (const it of list) { it.f(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  };
  PX.clear = () => { dying.length = 0; PX.prev = null; };
})();
