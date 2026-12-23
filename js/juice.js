'use strict';
/* ===== HADIS 彼世歸途 — 擊中之後發生的事 =====
   - 反應：上鉤拳把人打飛、下劈把人砸扁、掌擊與橫掃把人推斜（JX.pose）
   - 材質：打在骨頭、石頭、盔甲、皮毛、鬼魂上，掉的碎屑與聲音都不同（JX.mat）
   - 狀態：寒霜從腳邊結冰、厄兆有倒數圈與渡鴉、被雷打到全身竄電、著火、滴水（JX.under／over／tint）
   - 死法：看最後一擊是什麼——冰碎、燒成灰、電焦、化成水、散成鴉群、化光、被劍切成兩半、被拳頭打飛（JX.death*）
   - 極限閃避：衝刺剛好穿過攻擊時時間變慢，下一擊加重（JX.dodge）
   - 清楚：刀光正蓋住敵人的預警時，把預警的邊框描在最上面（JX.warn） */
const JX = (function () {
  const R = Math.round, K = PX.K, OUT = '#15101c', PAL = HFX.PAL;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  const P2 = (x, y, z) => [PX.ox + R(x * K), PX.oy + R((y - (z || 0)) * K)], px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), w, h); };
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, easeO = k => 1 - (1 - k) * (1 - k);
  const add = c => { c.globalCompositeOperation = 'lighter'; }, nor = c => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };

  /* ================= 材質 ================= */
  const MT = {
    bone: { col: ['#f0ead8', '#c8c0a8', '#8a8470'], k: 'rock', snd: 'bone', v: 0.5 }, hide: { col: ['#8a6a4a', '#5a4230', '#c8a880'], k: 'petal', snd: 'batted', v: 0.4 }, wood: { col: ['#a87a4a', '#6a4a2a', '#d8b888'], k: 'rock', snd: 'staff', v: 0.45 },
    mud: { col: ['#5a4a2a', '#3a3018', '#7a8a3a'], k: 'drop', snd: 'squelch', v: 0.4 }, spirit: { col: ['#dff4ff', '#a8c8e8', '#ffffff'], k: 'ember', snd: 'flutter', v: 0.4 }, leaf: { col: ['#7ac06a', '#3e8a3e', '#c8e88a'], k: 'petal', snd: 'leaves', v: 0.5 },
    metal: { col: ['#fff3c0', '#ffd76a', '#ffffff'], k: 'streak', snd: 'clang', v: 0.42 }, stone: { col: ['#9aa6ae', '#5e6a72', '#d0d8dc'], k: 'rock', snd: 'rockbreak', v: 0.4 }, cloth: { col: ['#b84040', '#6a3a4a', '#e0c8a0'], k: 'petal', snd: 'batted', v: 0.35 },
    water: { col: ['#ffffff', '#bfeef4', '#6fd0dc'], k: 'drop', snd: 'splash', v: 0.4 }, coal: { col: ['#ffd08a', '#ff7a1a', '#3a1c10'], k: 'ember', snd: 'crackle', v: 0.45 }, gold: { col: ['#ffd77a', '#e0a83a', '#fff3c0'], k: 'rock', snd: 'coins', v: 0.4 }, scale: { col: ['#c84a3a', '#7a2018', '#ffb07a'], k: 'rock', snd: 'shellhit', v: 0.45 }
  };
  const KIND = { sluagh: 'bone', hound: 'hide', hunter: 'wood', bogman: 'mud', fomor: 'hide', banshee: 'spirit', darkman: 'spirit', elf: 'leaf', lepre: 'gold', raider: 'metal', bull: 'hide', druid: 'cloth', ogham: 'stone', redcap: 'cloth', wisp: 'spirit', catsith: 'hide', kelpie: 'water', ember: 'coal', selkie: 'hide', shaman: 'cloth', stag: 'wood', puca: 'hide', dullahan: 'metal', queen: 'leaf', crom: 'stone', dragon: 'scale', beowulf: 'metal', balor: 'metal', cethlenn: 'water' };
  const MINI = { fachan: 'hide', glaistig: 'leaf', afanc: 'water', aillen: 'coal', twrch: 'hide', carman: 'spirit', scathach: 'metal', roth: 'metal', muirdris: 'water', greenknight: 'metal', fintan: 'hide', bricriu: 'cloth', mimic: 'wood', bard: 'cloth', smith: 'metal', pilgrim: 'cloth', seer: 'cloth', ranger: 'leaf', pucabeast: 'hide' };
  const matOf = e => MT[e.mini ? MINI[e.mini.id] : KIND[e.kind]] || MT.hide;
  /* 武器與元素各有自己的命中聲；重招大聲、連打小聲 */
  const WSND = { sword: ['cleave', 0.3], spear: ['stab', 0.45], bow: ['clubhit', 0.35], fists: ['batted', 0.5], shield: ['shellhit', 0.5] }, ESND = { taranis: 'zap', manannan: 'splash', morrigan: 'ravenhit', lugh: 'holy', brigid: 'flame', cailleach: 'glass', cerridwen: 'bubble', cernunnos: 'claw', ogma: 'chain', arianrhod: 'silver', nuada: 'ward', aengus: 'feather' };
  const snd = (n, o, v) => { const c = Sfx.ctx; if (c && Sfx.busy.reduce((k, t) => k + (c.currentTime - t < 0.13 ? 1 : 0), 0) > 5) return; Sfx.at(n, o, v); };   // 命中的層次聲先讓給敵人的起手聲
  function mat(e, ang, big, el) {
    const M = matOf(e), arm = e.armor > 0, A = arm ? MT.metal : M, room = G.bits.length < 220, n = !room ? 1 : big ? 6 : 3;
    const [A0, SP] = SK.spray(e.kMv, ang); if (!e.boss) SK.stain(e, e.kMv, ang, big, A); for (let i = 0; i < n; i++) { const a = A0 + rand(-SP, SP), v = rand(90, big ? 420 : 280), b = { x: e.x + Math.cos(ang) * e.r * 0.3, y: e.y + Math.sin(ang) * e.r * 0.3, z: rand(16, 40), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(60, 280), g: 900, s: A.k === 'rock' ? (i % 3 ? 2 : 3) : 2, col: pick(A.col), l: rand(0.4, 0.9), p: rand(9) }; if (A.k === 'petal') Object.assign(b, { k: 'petal', g: 300, dr: 2 }); else if (A.k === 'ember') Object.assign(b, { k: 'ember', g: -30, dr: 3 }); else if (A.k === 'streak') Object.assign(b, { k: 'streak', dr: 4, s: 1, l: rand(0.15, 0.3) }); else b.k = A.k; BFX.bit(b); }
    snd(arm ? 'shellhit' : M.snd, e, M.v * (big ? 1.5 : 0.8)); const W = WSND[G.P.weapon]; if (W) snd(W[0], e, W[1] * (big ? 1.7 : 0.8)); if (ESND[el]) snd(ESND[el], e, big ? 0.7 : 0.32);
    if (arm && room) BFX.act({ x: e.x, y: e.y + 60, dur: 0.16, draw(c, k) { const [X, Y] = P2(e.x, e.y, 26), r = e.r * K * 1.15 * (1 + k * 0.15); c.globalAlpha = 0.8 * (1 - k); for (let i = -4; i <= 4; i++) { const q = ang + Math.PI + i * 0.2; px(c, X + Math.cos(q) * r, Y + Math.sin(q) * r, 2, 2, i & 1 ? '#ffd76a' : '#ffffff'); } c.globalAlpha = 1; } });   // 打在護甲上：正面彈開一道弧光
  }
  function armorBreak(e) { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + rand(-0.2, 0.2), v = rand(160, 420); BFX.bit({ k: 'rock', x: e.x, y: e.y, z: rand(20, 50), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(160, 420), g: 1100, s: i % 3 ? 3 : 5, col: pick(['#ffd76a', '#c89a3a', '#fff3c0', '#8a6a2a']), l: rand(0.8, 1.5) }); } BFX.dustWave(e.x, e.y, e.r * 3.4, { dust: '#ffe9b0' }, 0.35); Sfx.at('shell', e, 1.1); Sfx.at('clang', e, 0.9); BFX.zoom(0.025, 0.25); }

  /* ================= 擊中反應 ================= */
  function react(e, mv, ang) { if (e.boss && (e.segs || e.re && G.t - e.re.t < 0.22)) return; const k = e.boss ? 'jab' : mv === 'upper' ? 'up' : mv === 'smash' || mv === 'edge' ? 'flat' : /^(palm|sweep|rush|spc|chg|bash|ram)$/.test(mv) ? 'push' : 'jab'; if (e.re && G.t - e.re.t < 0.2 && e.re.k !== 'jab' && k === 'jab') return; e.re = { k, t: G.t, a: ang, s: ((e.reN = (e.reN || 0) + 1) & 1) ? 1 : -1, w: e.boss ? (bodyOf(e) ? 0.06 : 0.16) : e.def.heavy || e.elite || e.armor > 0 ? 0.5 : 1 }; }
  function pose(e, t) {                                      // 回傳：離地幾格、壓扁比例、傾斜
    const r = e.re; if (!r) return null; const u = (t - r.t) / ({ up: 0.46, flat: 0.42, push: 0.44, jab: 0.32, cheer: 0.6 })[r.k]; if (u >= 1 || u < 0) return null; const d = Math.cos(r.a) >= 0 ? 1 : -1, w = r.w;
    if (r.k === 'cheer') return { z: Math.abs(Math.sin(u * TAU)) * 5, sq: 1, ln: 0 }; if (r.k === 'up') return { z: Math.sin(u * Math.PI) * 14 * w, sq: 1 + 0.16 * Math.sin(u * Math.PI) * w, ln: d * 0.5 * Math.sin(u * Math.PI) * w };
    if (r.k === 'flat') return { z: u > 0.45 ? Math.sin((u - 0.45) / 0.55 * Math.PI) * 5 * w : 0, sq: u < 0.45 ? 1 - 0.42 * Math.sin(Math.min(1, u / 0.3) * Math.PI / 2) * w : 1 + 0.1 * Math.sin((u - 0.45) / 0.55 * Math.PI), ln: 0 };
    const q = Math.exp(-u * 3.4) * Math.cos(u * 8.2) * (1 - u * u);   // 像彈簧一樣被打彎、彈回來、再晃一下
    if (r.k === 'push') return { z: Math.sin(u * Math.PI) * 4 * w, sq: 1 - 0.12 * q * w, ln: d * 0.72 * q * w }; return { z: 0, sq: 1 - 0.13 * q * w, ln: d * 0.46 * q * w * (r.s > 0 ? 1 : 0.7) };
  }
  /* 頓幀時，被打中的那一個在原地抖 */
  const jitter = e => G.hitstopT > 0 && e.hitT > 0 ? (Math.floor(G.t * 60) & 1 ? 3.2 : -3.2) : 0;

  /* ================= 異常狀態 ================= */
  const MC = {}, masks = col => MC[col] || (MC[col] = new WeakMap());
  function mask(src, col) { const M = masks(col); let m = M.get(src); if (m) return m; m = mk(src.width, src.height); const z = m.getContext('2d'); z.drawImage(src, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = col; z.fillRect(0, 0, m.width, m.height); M.set(src, m); return m; }
  const mark = (e, el) => { if (el !== 'none') (e.elT = e.elT || {})[el] = G.t; }, since = (e, el, t) => e.elT && e.elT[el] !== undefined ? t - e.elT[el] : 9;
  function tint(e, t) {                                      // 身體染上的顏色 [色, 透明度]
    const dv = DV.tint(e, t); if (dv) return dv; const z = since(e, 'taranis', t); if (z < 0.3) return [Math.floor(t * 30) & 1 ? '#fff6b0' : '#1a1420', 0.75 * (1 - z / 0.3)]; const b = since(e, 'brigid', t); if (b < 0.55) return ['#ff7a1a', 0.5 * (1 - b / 0.55)];
    if (e.chill > 0) return ['#8fd4ff', 0.12 + e.chill * 0.05]; const m = since(e, 'manannan', t); if (m < 0.5) return ['#56a8e8', 0.4 * (1 - m / 0.5)]; if (e.doom) return ['#2a0614', 0.35 + 0.2 * Math.sin(t * 14)]; return null;
  }
  const FR = {}; function frost(a, b) { const id = a + '|' + b; let m = FR[id]; if (!m) { m = FR[id] = mk(a * 2, b * 2); const c = m.getContext('2d'); c.fillStyle = '#d4f0ff'; c.beginPath(); c.ellipse(a, b, a, b, 0, 0, TAU); c.fill(); } return m; }
  function under(c, e, t) {
    if (e.state === 'spawn' || e.alpha < 0.4) return; const [x, y] = P2(e.x, e.y), r = Math.max(5, e.r * K);
    if (e.chill > 0) { const n = e.chill / 10; c.globalAlpha = 0.25 + n * 0.35; const fx = R(r * (1 + n * 0.5)), fy = R(r * (0.42 + n * 0.2)), m = frost(fx, fy); c.drawImage(m, x - fx, y - fy); c.globalAlpha = 1; crystals(c, e, x, y, r, true); }   // 腳下結一片霜
    if (e.doom) { const k = clamp(e.doom.t, 0, 1); HFX.ring(c, x, y, r * (0.7 + k * 1.1), r * (0.32 + k * 0.5), '#ff5a68'); HFX.ring(c, x, y, r * 0.7, r * 0.32, '#7a1028'); }   // 厄兆：圈縮到腳邊就爆開
  }
  const CR = {}; function crystal(h, l) { const id = h + '|' + l; let m = CR[id]; if (m) return m; m = CR[id] = mk(19, 15); const c = m.getContext('2d'); for (let j = 0; j <= h + 1; j++) { const w = j > h - 1 ? 1 : j > h * 0.55 ? 3 : 5, X = 9 + R(j * l * 0.25) - (w >> 1); px(c, X, 14 - j, w, 1, OUT); if (w > 1 && j) { px(c, X + 1, 14 - j, 1, 1, '#ffffff'); if (w > 3) { px(c, X + 2, 14 - j, 1, 1, '#a0e0ff'); px(c, X + 3, 14 - j, 1, 1, '#5a9ad4'); } } } return m; }
  function crystals(c, e, x, y, r, back) {                   // 寒霜疊越多層，冰柱越多越高
    const n = Math.min(6, Math.ceil(e.chill / 1.6)), s0 = (e.x0 || (e.x0 = Math.floor(rand(1, 90)))); for (let i = 0; i < n; i++) { const a = i / 6 * TAU + s0, dy = Math.sin(a); if (dy < 0 !== back) continue; const X = R(x + Math.cos(a) * r * 0.95), Y = R(y + dy * r * 0.42), h = R(3 + e.chill * (0.3 + hash(i * 3 + s0) * 0.5)), m = crystal(h, R(Math.cos(a) * 2)); c.drawImage(m, X - 9, Y - 14); }
  }
  function over(c, e, t) {
    if (e.state === 'spawn' || e.alpha < 0.4) return; const [x, y] = P2(e.x, e.y, e.z || 0), r = Math.max(5, e.r * K), top = Math.min(90, PX.top(e) * K), f = Math.floor(t * 20);
    if (e.chill > 0) { const [, y0] = P2(e.x, e.y); crystals(c, e, x, y0, r, false); if (e.chill >= 6) for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i * 0.33) % 1; c.globalAlpha = 0.8 * (1 - u); px(c, x + Math.sin(i * 2.4 + t) * r, y - top * 0.9 + u * top, 2, 2, '#e8faff'); } c.globalAlpha = 1; }
    if (e.doom) for (let i = 0; i < 3; i++) { const a = t * 5.5 + i * TAU / 3; HFX.raven(c, x + Math.cos(a) * (r + 4), y - top - 2 + Math.sin(a) * 3, Math.sin(a) < 0, i); }
    const z = since(e, 'taranis', t); if (z < 0.42) for (let q = 0; q < 2; q++) { let X = x + (hash(f + q * 9) - 0.5) * r * 1.6, Y = y - top * hash(f * 3 + q); for (let i = 0; i < 6; i++) { X += (hash(f + i * 7 + q * 31) - 0.5) * 7; Y += (hash(f + i * 5 + q * 17) - 0.4) * 6; px(c, X, Y, 2, 1, i & 1 ? '#ffffff' : '#ffe04a'); } }
    const b = since(e, 'brigid', t); if (b < 0.6) { const n = 5; for (let i = 0; i < n; i++) { const h = R((3 + ((f + i * 3) % 4) * 1.6) * (1 - b / 0.6)) + 1, X = x - r * 0.8 + i * r * 1.6 / (n - 1), Y = y - top * (0.25 + hash(i + 2) * 0.5); px(c, X - 1, Y - h, 3, h, '#dc441c'); px(c, X - 1, Y - h + 1, 2, h - 1, '#ff9a34'); px(c, X, Y - h + 2, 1, Math.max(1, h - 2), '#fff3c0'); } }
    const m = since(e, 'manannan', t); if (m < 0.7) for (let i = 0; i < 4; i++) { const u = (t * 2.4 + i * 0.27) % 1; c.globalAlpha = 1 - m / 0.7; px(c, x - r * 0.7 + i * r * 0.46, y - top * 0.7 + u * u * top * 0.7, 1, 2, i & 1 ? '#ffffff' : '#8fd8f4'); } c.globalAlpha = 1; DV.over(c, e, t);
  }
  function doomPop(e) { const n = 5; for (let i = 0; i < n; i++) flyRaven(e.x, e.y, 30, i / n * TAU + rand(-0.3, 0.3), rand(260, 420)); BFX.extra(e.x, e.y, e.r, 10, HFX.GE.morrigan); G.hits.push({ x: e.x, y: e.y, ang: rand(TAU), t: 0, dur: 0.24, big: true, color: '#ff5a68', el: 'morrigan', rot: 0 }); HFX.stamp(e.x, e.y, 'morrigan', 1.1); Sfx.at('caw', e, 0.9); Sfx.at('ravenhit', e, 0.9); }
  function flyRaven(x, y, z, a, v) { const o = { x, y, dur: rand(0.6, 0.95), z, upd(q, dt) { q.x += Math.cos(a) * v * dt; q.y += Math.sin(a) * v * 0.7 * dt; q.z += 150 * dt; }, draw(c, k) { const [X, Y] = P2(this.x, this.y, this.z); c.globalAlpha = Math.min(1, (1 - k) * 3); HFX.raven(c, X, Y, Math.cos(a) > 0, R(a * 3) + 9); c.globalAlpha = 1; } }; BFX.act(o); return o; }

  /* ================= 死法 ================= */
  const STY = { cailleach: 'ice', brigid: 'ash', taranis: 'zap', manannan: 'water', morrigan: 'raven', lugh: 'light', cerridwen: 'water', cernunnos: 'raven', ogma: 'light', arianrhod: 'light', nuada: 'light', aengus: 'light' };
  const SCOL = { cerridwen: ['#7ac83a', '#5a3a9a', '#c8f07a'], ogma: ['#d8fff0', '#e0a83a', '#ffe29a'], arianrhod: ['#eef0ff', '#a8b4ff', '#ffffff'], nuada: ['#ffffff', '#c2ccda', '#f4f8fc'], aengus: ['#ffe0f0', '#ff9ac8', '#ffffff'] };   // 新的神借用同一種倒法、換自己的顏色
  function deathInit(q, e, big) {                            // q：pixel.js 的倒下紀錄（cv 是最後一格的樣子）
    if (big) return; const el = e.kEl || 'none', mv = e.kMv || '', W = G.P.weapon; let s = STY[el]; if (!s) s = W === 'sword' && mv ? 'split' : W === 'fists' && mv || mv === 'upper' ? 'ko' : W === 'spear' && mv ? 'pierce' : ''; if (!s) return;
    let x0 = q.w, x1 = 0, y0 = q.h, y1 = 0; const d = q.im.data; for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) if (d[(j * q.w + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; } if (x1 <= x0) return; q.bb = [x0, y0, x1, y1];
    if (s === 'ko') { q.ko = mv === 'upper' ? 1.5 : 1; q.sp = mv === 'palm' || mv === 'spc' || mv === 'rush' ? 95 : 62; q.T = 1.1; q.hold = 0.62; return; }
    if (s === 'pierce') { q.sp = 60; return; }
    q.sty = s; q.el = el; q.sc = SCOL[el]; q.T = { ice: 0.95, ash: 1.15, zap: 0.95, water: 0.85, raven: 0.5, light: 0.85, split: 0.95 }[s]; if (s !== 'split' && s !== 'raven') q.sp *= 0.25; if (s === 'ice' || s === 'zap') q.sp = 0;
    if (s === 'split') {                                     // 沿著刀路把身體分成兩半
      const a = e.kCut === undefined ? -0.6 : e.kCut, nx = -Math.sin(a), ny = Math.cos(a), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; q.half = [mk(q.w, q.h), mk(q.w, q.h)]; q.na = [nx, ny]; q.ca = a; q.cc = [cx - (q.w >> 1), cy - (q.h - 8)]; q.half.forEach((h, k) => { const im = new ImageData(new Uint8ClampedArray(q.im.data), q.w, q.h), p = im.data; for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) if ((((i - cx) * nx + (j - cy) * ny) > 0 ? 1 : 0) !== k) p[(j * q.w + i) * 4 + 3] = 0; h.getContext('2d').putImageData(im, 0, 0); });
    }
    if (s === 'ice') { q.ice = mask(q.cv, '#bfe8ff'); q.sh = []; for (let j = y0; j <= y1; j += 6) for (let i = x0; i <= x1; i += 6) q.sh.push({ i, j, w: Math.min(6, x1 - i + 1), h: Math.min(6, y1 - j + 1), x: i - (q.w >> 1), z: q.h - 8 - j, vx: rand(-60, 60) + Math.cos(q.ang) * 34, vz: rand(30, 130), r: rand(-6, 6) }); }
    if (s === 'zap') { q.a1 = mask(q.cv, '#fff9b8'); q.a2 = mask(q.cv, '#120c18'); } if (s === 'ash') { q.a1 = mask(q.cv, '#1c120e'); q.a2 = mask(q.cv, '#ffb040'); } if (s === 'water') q.a1 = mask(q.cv, q.sc ? q.sc[0] : '#56b8f0'); if (s === 'raven') q.a1 = mask(q.cv, el === 'cernunnos' ? '#3a4a1c' : '#140610'); if (s === 'light') q.a1 = mask(q.cv, q.sc ? q.sc[0] : '#fff4c4');
    const at = { x: q.x / K, y: q.y / K }; Sfx.at({ ice: 'glasswalk', ash: 'fireblow_start', zap: 'zap', water: 'gurgle', raven: el === 'cernunnos' ? 'leaves' : 'caw', light: el === 'aengus' ? 'sing' : el === 'arianrhod' ? 'silver' : 'holy', split: 'cleave' }[s], at, 0.8);
  }
  function deathStep(q, dt) {
    q.t += dt; q.sp *= Math.exp(-7 * dt); q.x += Math.cos(q.ang) * q.sp * dt; q.y += Math.sin(q.ang) * q.sp * dt * 0.8; const X = q.x / K, Y = q.y / K, u = q.t / q.T;
    if (q.sty === 'ice') { if (q.t > 0.26) { if (!q.brk) { q.brk = 1; BFX.extra(X, Y, 16, 10, HFX.GE.cailleach); BFX.dustWave(X, Y, 46, HFX.GE.cailleach, 0.28); Sfx.at('glass', { x: X, y: Y }, 1); shake(2.5); } for (const s of q.sh) { s.x += s.vx * dt; s.z += s.vz * dt; s.vz -= 520 * dt; if (s.z < 0) { s.z = 0; s.vz *= -0.35; s.vx *= 0.6; } } } }
    else if (q.sty === 'ash') { q.em = (q.em || 0) + dt; if (q.em > 0.022 && u < 0.85) { q.em = 0; const [x0, y0, x1, y1] = q.bb, L = y0 + (y1 - y0) * clamp((u - 0.08) / 0.72, 0, 1); BFX.bit({ k: 'fire', x: X + (rand(x0, x1) - q.w / 2) / K, y: Y, z: (q.h - 8 - L) / K, vx: rand(-20, 20), vy: 0, vz: rand(40, 130), g: -60, dr: 1, s: rand(2, 4), col: '', l: rand(0.3, 0.6) }); if (Math.random() < 0.5) BFX.bit({ k: 'petal', x: X + rand(-14, 14), y: Y, z: (q.h - 8 - L) / K, vx: rand(-30, 30), vz: rand(20, 70), g: -10, dr: 1, s: 2, col: pick(['#4a3a34', '#8a7a70', '#2a1c18']), l: rand(0.6, 1.1), p: rand(9) }); } }
    else if (q.sty === 'water') { if (!q.brk && u > 0.3) { q.brk = 1; for (let i = 0; i < 12; i++) { const a = rand(TAU), v = rand(60, 220); BFX.bit({ k: 'drop', x: X, y: Y, z: 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(140, 380), g: 1000, s: 2, col: pick(q.sc || ['#ffffff', '#bfeef4', '#56c0f0']), l: 0.9 }); } Sfx.at('splash', { x: X, y: Y }, 0.8); } }
    else if (q.sty === 'raven') { if (!q.brk && q.t > 0.1) { q.brk = 1; if (q.el === 'cernunnos') BFX.extra(X, Y, 20, 22, HFX.GE.cernunnos); else for (let i = 0; i < 6; i++) flyRaven(X, Y, rand(10, 46), q.ang + rand(-1.3, 1.3), rand(180, 420)); if (q.el !== 'cernunnos') BFX.extra(X, Y, 14, 9, HFX.GE.morrigan); } }
    else if (q.sty === 'light') { q.em = (q.em || 0) + dt; if (q.em > 0.03 && u < 0.7) { q.em = 0; BFX.bit({ k: 'ember', x: X + rand(-14, 14), y: Y, z: rand(4, 50), vx: 0, vz: rand(90, 220), g: -80, dr: 0.5, s: 2, col: pick(q.sc || ['#ffffff', '#fff4c4', '#ffb840']), l: rand(0.4, 0.8), p: 1 }); } }
    else if (q.sty === 'zap') { if (!q.brk && q.t > 0.34) { q.brk = 1; for (let i = 0; i < 12; i++) BFX.bit({ k: 'petal', x: X + rand(-12, 12), y: Y, z: rand(2, 44), vx: rand(-40, 40), vz: rand(-10, 40), g: 60, dr: 1, s: 2, col: pick(['#1c1420', '#3a3040', '#ffe04a']), l: rand(0.5, 1.1), p: rand(9) }); } }
  }
  function deathDraw(c, q, x, y, shadow) {
    const u = clamp(q.t / q.T, 0, 1), ox = q.w >> 1, oy = q.h - 8, flat = (im, al, dx) => { c.globalAlpha = al; c.drawImage(im, x - ox + (dx || 0), y - oy); c.globalAlpha = 1; }; if (q.sty !== 'light') shadow(c, x, y, Math.max(3, q.r * K * 0.9) * (1 - u));
    if (q.sty === 'ice') { if (q.t <= 0.26) { flat(q.cv, 1); flat(q.ice, 0.72); const [x0, y0, x1, y1] = q.bb; if (q.t > 0.12) for (let i = 0; i < 9; i++) { const X = x - ox + (x0 + x1) / 2 + (hash(i * 3.1) - 0.5) * (x1 - x0), Y = y - oy + lerp(y0, y1, hash(i * 7.7)); px(c, X, Y, 1 + (i % 3), 1, '#ffffff'); px(c, X + 1, Y + 1, 1, 2, '#3a7ab0'); } px(c, x - ox + x0 + 1, y - oy + y0 + 2, 1, (y1 - y0) >> 1, '#ffffff'); return; } const al = clamp((q.T - q.t) * 5, 0, 1); for (const s of q.sh) { c.globalAlpha = al; const X = R(x + s.x), Y = R(y - s.z); c.drawImage(q.cv, s.i, s.j, s.w, s.h, X, Y, s.w, s.h); c.globalAlpha = al * 0.7; c.drawImage(q.ice, s.i, s.j, s.w, s.h, X, Y, s.w, s.h); px(c, X, Y, 1, 1, '#ffffff'); } c.globalAlpha = 1; return; }
    if (q.sty === 'ash') { const [x0, y0, x1, y1] = q.bb, k = clamp((u - 0.08) / 0.72, 0, 1); for (let i = x0; i <= x1; i += 3) { const L = Math.max(y0, R(y0 - 2 + (y1 - y0 + 5) * k + Math.sin(i * 1.3 + q.t * 9) * 2.4)), h = y1 + 1 - L; if (h <= 0) continue; c.drawImage(q.cv, i, L, 3, h, x - ox + i, y - oy + L, 3, h); c.globalAlpha = Math.min(0.85, 0.25 + k * 1.4); c.drawImage(q.a1, i, L, 3, h, x - ox + i, y - oy + L, 3, h); c.globalAlpha = 1; if (k > 0) { const g = Math.min(3, h); c.drawImage(q.a2, i, L, 3, g, x - ox + i, y - oy + L, 3, g); } } return; }
    if (q.sty === 'zap') { const f = Math.floor(q.t * 30), j = (f & 1) * 2 - 1; if (q.t < 0.34) { flat(f % 3 === 0 ? q.cv : f % 3 === 1 ? q.a1 : q.a2, 1, j); const [x0, y0, x1, y1] = q.bb; for (let s = 0; s < 2; s++) { let X = x - ox + lerp(x0, x1, hash(f + s)), Y = y - oy + y0; for (let i = 0; i < 9; i++) { X += (hash(f * 2 + i + s * 40) - 0.5) * 8; Y += (y1 - y0) / 9; px(c, X, Y, 2, 2, i & 1 ? '#ffffff' : '#ffe04a'); } } return; } const v = (q.t - 0.34) / (q.T - 0.34), h = Math.max(1, R(q.h * (1 - easeO(v) * 0.85))); c.globalAlpha = 1 - v * v; c.drawImage(q.a2, 0, 0, q.w, q.h, x - ox, y + 8 - h, q.w, h); c.globalAlpha = 1; return; }
    if (q.sty === 'water') { const v = easeO(clamp(u / 0.6, 0, 1)), h = q.h * (1 - v * 0.92), w = q.w * (1 + v * 0.55), wob = Math.sin(q.t * 34) * 2 * (1 - v); c.globalAlpha = 1 - clamp((u - 0.6) / 0.4, 0, 1); if (v < 0.8) { c.drawImage(q.cv, x - w / 2 + wob, y + 8 - h - 8 * v, w, h); c.globalAlpha *= 0.3 + v * 0.7; c.drawImage(q.a1, x - w / 2 + wob, y + 8 - h - 8 * v, w, h); } c.globalAlpha = (1 - clamp((u - 0.55) / 0.45, 0, 1)) * v; c.fillStyle = q.sc ? q.sc[1] : '#3a90c8'; c.beginPath(); c.ellipse(x, y, 5 + v * 9, 2 + v * 3.4, 0, 0, TAU); c.fill(); c.fillStyle = q.sc ? q.sc[2] : '#bfeef4'; c.fillRect(x - 5, y - 2, 6, 1); HFX.ring(c, x, y, 6 + u * 18, 3 + u * 8, q.sc ? q.sc[2] : '#dff6ff'); c.globalAlpha = 1; return; }
    if (q.sty === 'raven') { flat(q.t < 0.05 ? q.cv : q.a1, q.t < 0.1 ? 1 : Math.max(0, 1 - (q.t - 0.1) / 0.18)); return; }
    if (q.sty === 'light') { const v = easeO(u), w = Math.max(1, q.w * (1 - v * 0.9)), h = q.h * (1 + v * 0.8); add(c); c.globalAlpha = 0.28 * (1 - u); c.fillStyle = q.sc ? q.sc[1] : '#ffb840'; const b = R(9 * (1 - u)) + 1; c.fillRect(x - b, y - 90, b * 2, 92); nor(c); if (u < 0.25) flat(q.cv, 1); c.globalAlpha = Math.min(1, u * 5) * (1 - u * u); c.drawImage(q.a1, x - w / 2, y + 8 - h, w, h); c.globalAlpha = 1; return; }
    if (q.sty === 'split') { const k = easeO(clamp((q.t - 0.05) / 0.3, 0, 1)), al = 1 - clamp((q.t - 0.5) / 0.42, 0, 1), dr = clamp((q.t - 0.12) / 0.45, 0, 1), [nx, ny] = q.na, [cx, cy] = q.cc; q.half.forEach((h, i) => { const s = i ? 1 : -1, up = ny * s < 0; c.save(); c.globalAlpha = al; c.translate(x + cx + nx * s * k * 5 + Math.cos(q.ca) * s * k * 4, y + cy + ny * s * k * 2 + (up ? dr * dr * 9 : dr * 2)); c.rotate(s * (nx >= 0 ? 1 : -1) * k * (up ? 0.75 : 0.22)); c.drawImage(h, -ox - cx, -oy - cy); c.restore(); }); if (q.t < 0.16) { const L = 26 * (1 - q.t / 0.16) + 6; for (let i = -L; i <= L; i++) px(c, x + cx + Math.cos(q.ca) * i, y + cy + Math.sin(q.ca) * i, Math.abs(i) < L * 0.5 ? 2 : 1, Math.abs(i) < L * 0.5 ? 2 : 1, '#ffffff'); } c.globalAlpha = 1; }
  }

  /* ================= 極限閃避與反擊 ================= */
  function dodge(src) {
    const P = G.P; if (P.pdN === P.dashN || G.t - (P.pdT || -9) < 0.9) return; P.pdN = P.dashN; P.pdT = G.t; P.ctrT = 1.2; P.atkCd = Math.min(P.atkCd, 0); G.slowT = Math.max(G.slowT, 0.3); G.run.pd = (G.run.pd || 0) + 1;
    floatText(P.x, P.y - 62, '看破！', '#bfe6ff', true); if ((SAVE.pdN || 0) < 3) { SAVE.pdN = (SAVE.pdN || 0) + 1; notice('衝刺穿過攻擊：下一擊傷害 +50%', '#bfe6ff'); } Sfx.play('ward'); Sfx.at('unsheathe', P, 0.9); buzz(18); flashScreen('#8fc8ff', 0.16, 0.3); BFX.zoom(0.03, 0.4); SK.focus(0.42, 0.42);
    if (PX.on) { const el = P.slots.attack ? P.slots.attack.def.god : 'none', gx = P.x, gy = P.y, f = PX.dashPose, fl = P.dashDx < 0; BFX.act({ x: gx, y: gy, dur: 0.45, draw(c, k) { const [X, Y] = P2(gx, gy), s = PX.heroMask(f, '#cfeaff'); c.save(); c.globalAlpha = 0.75 * (1 - k); c.translate(X, Y); if (fl) c.scale(-1, 1); const z = 1 + k * 0.35; c.scale(z, z); c.drawImage(s, -(s.width >> 1), -s.height); c.restore(); HFX.ring(c, X, Y - 10, 8 + easeO(k) * 26, 8 + easeO(k) * 26, k < 0.4 ? '#ffffff' : PAL[el][1]); } }); }
  }
  /* 反擊打中：多一道十字光 */
  function counterHit(e, el) { G.hits.push({ x: e.x, y: e.y, ang: 0.78, t: 0, dur: 0.3, big: true, color: '#bfe6ff', el: el || 'none', rot: 0 }, { x: e.x, y: e.y, ang: -0.78, t: 0, dur: 0.3, big: true, color: '#ffffff', el: 'none', rot: 0 }); Sfx.at('greatsword', e, 0.8); }

  /* ================= 預警描邊 ================= */
  let cover = false;
  function scan() {                                          // 主角的刀光現在有沒有蓋到敵人的預警；自己站在快要落下的預警裡，刀光就淡一點
    cover = false; let danger = false; if (!G.slashes.some(s => s.hero)) return 1; for (const t of G.teles) { if (t.from !== 'e' || t.done || t.cancel || t.visual) continue; cover = true; if (t.t / t.delay > 0.3 && playerInTele(t)) danger = true; } return danger ? 0.5 : 1;
  }
  function warn(c, t) {
    if (!cover) return; for (const q of G.teles) {
      if (q.from !== 'e' || q.done || q.cancel || q.visual) continue; const k = clamp(q.t / q.delay, 0, 1), col = k > 0.75 && Math.floor(t * 22) & 1 ? '#ffffff' : q.color || '#ff4a3a', [X, Y] = P2(q.x, q.y), dash = Math.floor(t * 20); c.fillStyle = col; c.globalAlpha = 0.55 + k * 0.4;
      const arc = (r, a0, a1) => { const n = Math.min(200, Math.max(10, R(r * Math.abs(a1 - a0) / 1.6))); for (let i = 0; i <= n; i++) { if ((i + dash) % 6 > 3) continue; const a = lerp(a0, a1, i / n); c.fillRect(R(X + Math.cos(a) * r), R(Y + Math.sin(a) * r), 2, 1); } }, seg = (x0, y0, x1, y1) => { const n = Math.min(260, R(Math.hypot(x1 - x0, y1 - y0) / 1.6)); for (let i = 0; i <= n; i++) { if ((i + dash) % 6 > 3) continue; c.fillRect(R(lerp(x0, x1, i / n)), R(lerp(y0, y1, i / n)), 2, 1); } };
      if (q.type === 'circle') arc(q.r * K, 0, TAU); else if (q.type === 'ring') { arc(q.r * K, 0, TAU); arc(Math.max(2, q.r0 * K), 0, TAU); } else if (q.type === 'cone') { const r = q.r * K; arc(r, q.ang - q.half, q.ang + q.half); for (const s of [-1, 1]) seg(X, Y, X + Math.cos(q.ang + q.half * s) * r, Y + Math.sin(q.ang + q.half * s) * r); }
      else if (q.type === 'line') { const cs = Math.cos(q.ang), sn = Math.sin(q.ang), w = q.w / 2 * K, L = Math.min(q.len, 900) * K; for (const s of [-1, 1]) seg(X - sn * w * s, Y + cs * w * s, X - sn * w * s + cs * L, Y + cs * w * s + sn * L); }
    } c.globalAlpha = 1;
  }

  /* ================= 數字 ================= */
  /* 同一個敵人連續跳出來的數字往上疊，新的在最下面、不互相蓋住；極短時間內的同色小數字直接加總 */
  function num(e, dmg, o) {
    if (G.texts.length > 46 && !o.crit) return; const col = o.crit ? '#ffe066' : o.color || '#ffffff', L = (e._tx || (e._tx = [])).filter(q => q.t < 0.5), last = L[L.length - 1], now = G.t;
    if (last && last.color === col && last.crit === !!o.crit && now - last.at < 0.09) { last.n += dmg; last.text = last.n + (o.crit ? '!' : ''); last.size = size(last.n, o.crit); last.t = Math.min(last.t, 0.04); return; }
    const sz = size(dmg, o.crit), a = o.ang; let pz = 44 + (e.z || 0) + Math.min(34, e.r * 0.7), ps = sz; for (let i = L.length - 1; i >= 0; i--) { const q = L[i], need = pz + (ps + q.size) * 0.6; if (q.z < need) q.z = need; pz = q.z; ps = q.size; q.vx *= 0.3; if (L.length > 3) q.t += 0.12; }
    const T = { x: e.x + (L.length & 1 ? 7 : -5) + (a !== undefined ? Math.cos(a) * (e.r * 0.4 + 10) : 0), y: e.y, z: 50 + (e.z || 0) + Math.min(34, e.r * 0.7), text: dmg + (o.crit ? '!' : ''), n: dmg, at: now, color: col, crit: !!o.crit, big: !!o.crit, size: sz, t: 0, vx: (a !== undefined ? Math.cos(a) * 26 : 0) + rand(-6, 6) }; L.push(T); e._tx = L; G.texts.push(T); if (G.texts.length > 60) G.texts.shift();
  }
  const size = (d, crit) => Math.min(crit ? 36 : 27, (crit ? 23 : 15) + Math.sqrt(d) * 0.85);

  /* 撞牆：碎石、揚塵、整個人壓扁一下 */
  function wallHit(e, vx, vy) { const a = Math.atan2(vy, vx), x = e.x + Math.cos(a) * e.r, y = e.y + Math.sin(a) * e.r; BFX.debris(x, y, 8, { rock: ['#8a8478', '#5a544a', '#b8b0a0'] }, 0.8, a + Math.PI, 1.1); for (let i = 0; i < 5; i++) BFX.puff(x, y, rand(4, 46), rand(-90, 90), rand(-90, 90), rand(10, 60), rand(4, 8), '#c8c0b0', rand(0.3, 0.6)); BFX.scar(x, y, { glow: '#8a8478', core: '#c8c0b0' }, { r: 34, dur: 1, hot: 0.1 }); e.re = { k: 'flat', t: G.t, a, s: 1, w: 0.8 }; Sfx.at('fistslam', e, 0.9); hitstop(0.04); kick(a, 7); }
  /* 房裡最後一個敵人倒下 */
  function lastKill(e) { BFX.zoom(0.085, 0.75); SK.focus(0.6, 0.5); DUEL.gust(e.x, e.y, 620, 60); ringFx(e.x, e.y, 170, '#fff3c8', 0.5); BFX.dustWave(e.x, e.y, 120, { dust: '#fff0d0' }, 0.5); G.P.finAt = G.t - 0.1; Sfx.at('stomp', e, 1); Sfx.at('silver', e, 0.7); }

  const addMat = (a, b) => { Object.assign(KIND, a); Object.assign(MINI, b); };
  return { addMat, mat, armorBreak, react, pose, jitter, mask, mark, tint, under, over, doomPop, deathInit, deathStep, deathDraw, dodge, counterHit, scan, warn, num, wallHit, lastKill, MT, matOf };
})();
