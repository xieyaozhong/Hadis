'use strict';
/* ===== HADIS 彼世歸途 — 敵人這一邊的戰鬥細節 =====
   - 登場：每種小怪從不同的地方冒出來（鑽出土、從天而降、霧裡凝成、影子裡走出、衝進場……）（CL.enter／spawnStep／arrive）
   - 打斷：起手時被打退，預警圈會碎掉；打不斷的招式（重型、菁英、有護甲）起手時身體亮橘邊（CL.broken／solid）
   - 破綻：喘氣時被打比較痛；首領與小首領有架勢條，滿了會在兩招之間跪倒（CL.poise／down）
   - 碰撞：被打飛的敵人會撞倒別的敵人，衝鋒的會把擋路的同伴撞開（CL.bump）
   - 打中主角：刀、鈍器、箭、火、冰、泥、水、咬、幽靈各有痕跡、聲音與踉蹌（CL.heroHit）
   - 彈體：出手有火光、打空會插在地上或濺開、擦身而過有風聲（CL.muzzle／projEnd／graze） */
const CL = (function () {
  const R = Math.round, K = PX.K, OUT = '#15101c';
  const P2 = (x, y, z) => [PX.ox + R(x * K), PX.oy + R((y - (z || 0)) * K)], px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), w, h); };
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, easeO = k => 1 - (1 - k) * (1 - k);
  const OPEN = 1.25;                                         // 破綻：喘氣或跪倒時多受的傷害

  /* ================= 登場 ================= */
  const EN = { sluagh: 'earth', ogham: 'earth', bull: 'earth', bogman: 'mud', kelpie: 'water', selkie: 'water', ember: 'fire', wisp: 'mist', raider: 'sky', fomor: 'sky', redcap: 'sky', hunter: 'sky', puca: 'shadow', banshee: 'mist', shaman: 'mist', druid: 'mist', elf: 'mist', stag: 'mist', darkman: 'shadow', catsith: 'shadow', hound: 'run', lepre: 'gold' };
  const SND = { earth: ['rockbreak', 0.4], mud: ['bubble', 0.8], water: ['splash', 0.6], fire: ['flame', 0.6], mist: ['flutter', 0.6], shadow: ['whisper', 0.6], run: ['growl', 0.5], gold: ['coins', 0.7] };
  const modeOf = e => e.boss || e.mini ? null : EN[e.kind] || 'earth', total = 0.75;
  function enter(e, k) {                                     // 回傳：橫移、離地、露出多少、透明度、還是影子的程度
    const m = modeOf(e); if (!m) return null; const s = e._ed || (e._ed = Math.cos(angTo(e, G.P)) > 0 ? -1 : 1);
    if (m === 'sky') { const q = clamp((k - 0.5) / 0.5, 0, 1); return { dx: 0, z: (1 - q * q) * 96, clip: 1, al: q > 0 ? 1 : 0, sil: 0 }; }
    if (m === 'mist') return { dx: Math.sin(G.t * 9 + e.t) * 2 * (1 - k), z: (1 - k) * 5, clip: 1, al: k * k, sil: (1 - k) * 0.6, col: BFX.elOf(e).glow };
    if (m === 'shadow') return { dx: 0, z: 0, clip: clamp(k * 1.7, 0.05, 1), al: 1, sil: clamp((1 - k) * 2.2, 0, 1), col: '#0c0814' };
    if (m === 'run') return { dx: s * (1 - easeO(k)) * 58, z: Math.abs(Math.sin(k * 9)) * 4 * (1 - k), clip: 1, al: Math.min(1, k * 2.4), sil: clamp(1 - k * 1.6, 0, 1), col: '#0c0814' };
    if (m === 'gold') return { dx: 0, z: Math.sin(k * Math.PI) * 16, clip: 1, al: Math.min(1, k * 3), sil: (1 - k) * 0.9, col: '#ffd76a' };
    return { dx: 0, z: 0, clip: clamp(k * 1.15, 0.05, 1), al: 1, sil: 0 };
  }
  /* 地上的樣子：細圈標出位置，圈裡是土堆、水窪、影子…… */
  function spawnGround(c, e, t) {
    const m = modeOf(e); if (!m) return false; const k = clamp(1 - e.st / total, 0, 1), E = BFX.elOf(e), [x, y] = P2(e.x, e.y), r = Math.max(6, e.r * K), col = e.elite ? '#ffd76a' : E.glow || '#58e0b0', al = 0.5 + 0.4 * Math.sin(t * 16);
    c.globalAlpha = al; HFX.ring(c, x, y, r * 1.7, r * 0.85, col); c.globalAlpha = 0.9; const pool = (cl, a) => { c.globalAlpha = a; c.fillStyle = cl; c.beginPath(); c.ellipse(x, y, r * 1.35 * Math.min(1, k * 2.5), r * 0.6 * Math.min(1, k * 2.5), 0, 0, TAU); c.fill(); };
    if (m === 'sky') { c.globalAlpha = 0.15 + k * 0.4; c.fillStyle = '#000000'; c.beginPath(); c.ellipse(x, y, r * (0.4 + k * 0.8), r * (0.18 + k * 0.34), 0, 0, TAU); c.fill(); }   // 影子越來越大：有東西要掉下來了
    else if (m === 'shadow') { pool('#0c0814', 0.8); if (e.kind === 'catsith' && k < 0.6) { c.globalAlpha = 1; const b = Math.floor(t * 8) % 7 ? 2 : 1; px(c, x - 4, y - 9, 2, b, '#b8ff5a'); px(c, x + 2, y - 9, 2, b, '#b8ff5a'); } }   // 貓妖：先看到眼睛
    else if (m === 'water') { pool('#2f7a8a', 0.7); c.globalAlpha = 0.8; HFX.ring(c, x, y, r * (0.5 + (t * 2 % 1)), r * (0.25 + (t * 2 % 1) * 0.5), '#dffaff'); } else if (m === 'mud') pool('#3a3018', 0.85); else if (m === 'fire') { pool('#ff7a1a', 0.55); pool('#ffd08a', 0.3); }
    else if (m === 'earth') { const n = 7, C = E.rock || ['#6a5a48', '#463a2e', '#8a7a64']; c.globalAlpha = 1; for (let i = 0; i < n; i++) { const a = i / n * TAU + e.t, h = 2 + R(hash(i + 3) * 3 * Math.min(1, k * 2)); px(c, x + Math.cos(a) * r * 1.1 - 2, y + Math.sin(a) * r * 0.5 - h, 4, h + 1, C[1]); px(c, x + Math.cos(a) * r * 1.1 - 2, y + Math.sin(a) * r * 0.5 - h, 3, 1, C[2]); } }
    c.globalAlpha = 1; return true;
  }
  function spawnStep(e, dt) {                                // 冒出來的時候一路掉的碎屑
    const m = modeOf(e); if (!m) return; if (!e._es) { e._es = 1; const s = SND[m]; if (s) Sfx.at(s[0], e, s[1]); } e._eq = (e._eq || 0) + dt; if (e._eq < 0.05 || G.bits.length > 200) return; e._eq = 0; const E = BFX.elOf(e), k = clamp(1 - e.st / total, 0, 1), x = e.x + rand(-e.r, e.r), y = e.y + rand(-6, 6);
    if (m === 'earth') BFX.bit({ k: 'rock', x, y, z: 4, vx: rand(-90, 90), vy: rand(-60, 60), vz: rand(110, 260), g: 900, s: rand(2, 4), col: pick(E.rock || ['#6a5a48', '#463a2e', '#8a7a64']), l: 0.7 });
    else if (m === 'mud') BFX.bit({ k: 'drop', x, y, z: 4, vx: rand(-70, 70), vy: rand(-50, 50), vz: rand(90, 200), g: 800, s: 2, col: pick(['#5a4a2a', '#7a8a3a', '#3a3018']), l: 0.6 });
    else if (m === 'water') for (let i = 0; i < 2; i++) BFX.bit({ k: 'drop', x, y, z: 4, vx: rand(-110, 110), vy: rand(-80, 80), vz: rand(180, 360), g: 1000, s: 2, col: pick(['#ffffff', '#bfeef4', '#6fd0dc']), l: 0.7 });
    else if (m === 'fire') BFX.bit({ k: 'fire', x, y, z: 3, vx: rand(-20, 20), vy: 0, vz: rand(60, 160), g: -60, dr: 1, s: rand(3, 6), col: '', l: rand(0.3, 0.6) });
    else if (m === 'mist') { const a = rand(TAU), d = rand(40, 80); BFX.bit({ k: E.ex === 'petal' ? 'petal' : 'ember', x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d * 0.7, z: rand(10, 50), vx: -Math.cos(a) * d * 2.4, vy: -Math.sin(a) * d * 1.7, vz: 0, g: 0, dr: 0.4, s: 2, col: pick(E.exc || [E.glow || '#dff4ff', E.core || '#ffffff']), l: 0.4, p: 1 }); }
    else if (m === 'shadow') BFX.puff(x, y, rand(2, 30), rand(-30, 30), 0, rand(20, 70), rand(3, 6), '#1c1628', 0.45); else if (m === 'run') BFX.puff(e.x + (e._ed || 1) * (1 - easeO(k)) * 58 / K, e.y, 3, (e._ed || 1) * rand(30, 90), 0, rand(20, 60), rand(3, 5), E.dust || '#c8b898', 0.4);
    else if (m === 'gold') BFX.bit({ k: 'rock', x, y, z: 10, vx: rand(-120, 120), vy: rand(-80, 80), vz: rand(160, 320), g: 900, s: 2, col: pick(['#ffd77a', '#fff3c0', '#e0a83a']), l: 0.7 });
  }
  function arrive(e) {                                       // 站穩的那一下
    const m = modeOf(e); if (!m) return false; const E = BFX.elOf(e); if (m === 'sky') { BFX.dustWave(e.x, e.y, e.r * 3.4, E, 0.34); BFX.debris(e.x, e.y, e.def.heavy ? 7 : 3, E, 0.7); Sfx.at(e.def.heavy ? 'slam' : 'land', e, e.def.heavy ? 0.7 : 0.6); if (e.def.heavy) shake(4); e.landT = G.t; } else if (m === 'earth' || m === 'mud') BFX.debris(e.x, e.y, 5, E, 0.7); else BFX.extra(e.x, e.y, e.r, 7, E); return true;
  }

  /* ================= 打斷與霸體 ================= */
  const solid = e => e.anim === 'windup' && !e.boss && !e.mini && (e.def.heavy || e.elite || e.armor > 0);   // 這一招打不斷
  function broken(e, L) {
    if (e.brkT > G.t) return; e.brkT = G.t + 0.7; floatText(e.x, e.y - 30, '打斷', '#fff3c0'); Sfx.at('silver', e, 0.5); const n = Math.min(3, L.length);
    for (let q = 0; q < n; q++) { const t = L[q], col = t.color || '#ff6a5a', pts = []; if (t.type === 'line') { const L0 = Math.min(t.len, 420); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) pts.push([t.x + Math.cos(t.ang) * L0 * i / 12 - Math.sin(t.ang) * t.w / 2 * s, t.y + Math.sin(t.ang) * L0 * i / 12 + Math.cos(t.ang) * t.w / 2 * s]); } else { const a0 = t.type === 'cone' ? t.ang - t.half : 0, a1 = t.type === 'cone' ? t.ang + t.half : TAU; for (let i = 0; i < 18; i++) { const a = lerp(a0, a1, i / 17); pts.push([t.x + Math.cos(a) * t.r, t.y + Math.sin(a) * t.r]); } }
      BFX.act({ x: t.x, y: t.y - 400, ground: true, dur: 0.4, draw(c, k) { c.globalAlpha = 1 - k; pts.forEach(([X, Y], i) => { const [x, y] = P2(X, Y), a = hash(i + q * 7) * TAU, d = easeO(k) * (6 + hash(i) * 9); px(c, x + Math.cos(a) * d, y + Math.sin(a) * d + k * k * 5, i % 3 ? 3 : 2, 1, i & 1 ? '#ffffff' : col); }); c.globalAlpha = 1; } }); }
  }

  /* ================= 破綻與架勢 ================= */
  const open = e => e.dn > G.t || e.anim === 'tired';
  function openHit(e, dmg) {                                 // 喘氣時打中：傷害加重，第一下跳出提示
    if (!(e.opT > G.t)) { floatText(e.x, e.y - 34, '破綻', '#ffd76a'); Sfx.at('stab', e, 0.6); } e.opT = G.t + 0.9; return dmg * OPEN;
  }
  const need = e => (e.boss ? 34 : 38) * (1 + (e.dnN || 0) * 0.15);
  function poise(e, dmg, o) {                                // 架勢：打掉的血量越多漲越快，終結技、反擊漲得更多
    if (e.dn > G.t || e.brk || e.hp <= 0 || e.pmv === 1) return; e.po = (e.po || 0) + dmg / e.maxHp * 100 * (o.ctr ? 2.2 : o.mv === 'chg' ? 1.9 : o.final || o.mv === 'spc' ? 1.4 : 1); e.poT = G.t + 3; if (e.po >= need(e)) { e.po = need(e); e.brk = true; Sfx.at('shellhit', e, 1); BFX.act({ x: e.x, y: e.y + 90, dur: 0.4, draw(c, k) { const [X, Y] = P2(e.x, e.y, 30), r = 8 + easeO(k) * (e.r * K + 16); c.globalAlpha = 1 - k; HFX.ring(c, X, Y, r, r, '#ffd76a'); HFX.ring(c, X, Y, r * 0.7, r * 0.7, '#ffffff'); c.globalAlpha = 1; } }); }
  }
  /* 跪倒：由首領的腳本在兩招之間呼叫，不會打斷飛在半空的動作 */
  function* down(e) {
    const T = e.boss ? 1.9 : 1.7, mode = e.mode; e.brk = false; e.po = 0; e.dnN = (e.dnN || 0) + 1; e.exd = e.exN = 0; cancelTeles(e); e.mode = 'still'; e.contact = 0; e.act = null; e.anim = 'tired'; e.dn = e.kn = G.t + T; e.dn0 = G.t;                    // kn：真的跪倒（可以處決）；dn 也用在龍出招後的喘息
   
    banner2(e); hitstop(0.1); shake(9); G.slowT = Math.max(G.slowT, 0.25); BFX.zoom(0.045, 0.5); BFX.dustWave(e.x, e.y, e.r * 4.5, BFX.elOf(e), 0.45); BFX.debris(e.x, e.y, 8, BFX.elOf(e), 0.8); Sfx.at('shell', e, 1.2); Sfx.at('clubhit', e, 1); e.pulse = G.t; yield T; e.dn = e.kn = 0; e.anim = null; e.mode = mode;
  }
  function banner2(e) { floatText(e.x, e.y - Math.min(170, PX.top(e) * 0.95), '破勢！', '#ffd76a', true); buzz([20, 30, 40]); }
  const safe = e => !e.dead && !(e.z > 10) && !e.lasers && !e.jump && !e.breath && !e.anim && e.state === 'active' && (e.mode === 'chase' || e.mode === 'keep' || e.mode === 'serpent' || e.mode === 'dir' && G.t - (e.rmT || -9) < 0.05 && !(e.alt > 12));

  /* ================= 站位與碰撞 ================= */
  function flank(e) {                                        // 等著出手的人往空的那一側繞，把主角圍起來，不要擠成一團
    if (e._fk > G.t) return; e._fk = G.t + rand(0.25, 0.45); const P = G.P, me = Math.atan2(e.y - P.y, e.x - P.x); let b = 0.75, s = 0; for (const o of G.enemies) { if (o === e || o.dead || o.passive || o.state === 'spawn' || dist(o, P) > 520) continue; const d = angDiff(me, Math.atan2(o.y - P.y, o.x - P.x)); if (Math.abs(d) < b) { b = Math.abs(d); s = d >= 0 ? 1 : -1; } } if (s) e.strafe = s;
  }
  function bump(a, b) {                                      // 兩個敵人碰在一起：a 是飛過來的那個
    const v = Math.hypot(a.kx, a.ky);
    if (a.slamT > 0 && v > 230 && !b.passive && !a.boss) { const ang = Math.atan2(b.y - a.y, b.x - a.x); if (Math.abs(angDiff(Math.atan2(a.ky, a.kx), ang)) > 1.3) return; const heavy = b.boss || b.def.heavy, d = 8 + bv('ma_slam') * 0.5; a.slamT = 0; const kx = a.kx, ky = a.ky; a.kx *= -0.15; a.ky *= -0.15; if (!heavy) { b.kx += kx * 0.65; b.ky += ky * 0.65; b.slamT = 0.4; } BFX.dustWave((a.x + b.x) / 2, (a.y + b.y) / 2, 54, { dust: '#e8dcc0' }, 0.26); Sfx.at('clubhit', a, 0.8); shake(4); hitstop(0.035); if (PX.on) { JX.react(a, 'jab', ang + Math.PI); JX.react(b, 'push', ang); } damageEnemy(b, d, { ang, color: '#ffe9b0' }); damageEnemy(a, d, { ang: ang + Math.PI, color: '#ffe9b0' }); if (!a.dead) stagger(a, 0.3); if (!b.dead && !heavy) stagger(b, 0.35); return; }
    if (a.mode === 'dir' && a.dspeed > 480 && a.contact > 0 && !b.boss && !b.def.heavy && !b.passive && !(b._bt > G.t)) { b._bt = G.t + 0.6; const s = Math.sin(Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(a.dy, a.dx)) >= 0 ? 1 : -1; b.kx += -a.dy * 300 * s; b.ky += a.dx * 300 * s; if (PX.on) JX.react(b, 'up', Math.atan2(a.dy, a.dx)); Sfx.at('batted', b, 0.5); }   // 衝鋒的把擋路的同伴撞開
  }

  /* ================= 主角被打中 ================= */
  const HT = { sluagh: 'slash', hound: 'bite', hunter: 'pierce', bogman: 'mud', fomor: 'blunt', banshee: 'spirit', darkman: 'slash', elf: 'pierce', lepre: 'blunt', raider: 'slash', bull: 'blunt', druid: 'leaf', ogham: 'spirit', redcap: 'pierce', wisp: 'spirit', catsith: 'bite', kelpie: 'blunt', ember: 'fire', selkie: 'water', shaman: 'spirit', stag: 'blunt', puca: 'blunt', dullahan: 'slash', queen: 'leaf', crom: 'bite', dragon: 'fire', beowulf: 'slash', balor: 'fire', cethlenn: 'spirit' };
  const HM = { fachan: 'blunt', glaistig: 'leaf', afanc: 'water', aillen: 'fire', twrch: 'blunt', carman: 'spirit', scathach: 'pierce', roth: 'fire', muirdris: 'water', greenknight: 'slash', fintan: 'pierce', bricriu: 'slash', mimic: 'bite', bard: 'spirit', smith: 'blunt', pilgrim: 'spirit', seer: 'spirit', ranger: 'pierce', pucabeast: 'blunt' };
  const HG = { note: 'spirit', spit: 'mud', leaf: 'leaf', coin: 'blunt', knife: 'slash', feather: 'pierce', raven: 'bite', skull: 'spirit', bubble: 'water', scale: 'pierce', bristle: 'pierce' };
  const HV = { slash: { col: null, snd: ['cleave', 0.7] }, blunt: { col: null, snd: ['clubhit', 1] }, pierce: { col: null, snd: ['stab', 0.9] }, bite: { col: null, snd: ['bite', 0.9] }, fire: { col: '#ff7a1a', snd: ['flame', 0.9] }, ice: { col: '#8fd4ff', snd: ['glass', 0.7] }, spirit: { col: '#b48cff', snd: ['whisper', 0.9] }, mud: { col: '#7a8a3a', snd: ['squelch', 0.9] }, water: { col: '#56a8e8', snd: ['splash', 0.8] }, leaf: { col: '#8fd07a', snd: ['thorn', 0.7] } };
  function kindOf(src) {
    const tr = { lava: 'fire', fire: 'fire', flame: 'fire', spike: 'pierce', saw: 'slash', blade: 'slash', jar: 'mud', pit: 'blunt' }[G.hurtWas]; if (tr) return tr; if (!src) return 'blunt'; if (src.g && HG[src.g]) return HG[src.g]; if (src.kind === 'bolt' || src.kind === 'javelin') return 'pierce'; const cl = src.color || ''; if (/^#ff[5-9a][0-9a-f][0-3][0-9a-f]$/i.test(cl) && cl !== '#ff5a4a') return 'fire'; const o = src.by && src.by.kind ? src.by : src.owner && src.owner.kind ? src.owner : src; return o.mini ? HM[o.mini.id] || 'blunt' : HT[o.kind] || 'blunt';
  }
  function heroHit(src, dmg, quiet) {
    const P = G.P, ty = kindOf(src), V = HV[ty], a = src && src.x !== undefined ? Math.atan2(P.y - src.y, P.x - src.x) : rand(TAU), heavy = !quiet && dmg >= P.maxHp * 0.13; P.hv = { ty, t: G.t, a, heavy }; Sfx.at(V.snd[0], P, V.snd[1]); if (quiet) return; if (heavy) { P.px *= 1.7; P.py *= 1.7; after(0.36, () => { if (!P.dead) { BFX.dustWave(P.x, P.y, 60, { dust: '#d8c8a8' }, 0.28); Sfx.at('land', P, 0.7); } }); }
    if (!PX.on) return; const bits = (n, f) => { for (let i = 0; i < n; i++) { const q = a + rand(-0.9, 0.9), v = rand(80, 320); BFX.bit(Object.assign({ x: P.x, y: P.y, z: rand(14, 44), vx: Math.cos(q) * v, vy: Math.sin(q) * v, vz: rand(60, 240), g: 800, s: 2, l: rand(0.3, 0.7), p: rand(9) }, f(i))); } };
    if (ty === 'slash' || ty === 'bite') BFX.act({ x: P.x, y: P.y + 60, dur: 0.26, draw(c, k) { const [X, Y] = P2(P.x, P.y, 28 + (heavy ? Math.sin(Math.min(1, k * 0.6) * Math.PI) * 30 : 0)), al = 1 - k; c.globalAlpha = al; if (ty === 'slash') { const L = 15, q = -0.9; for (let i = -L; i <= L * Math.min(1, k * 5) * 2 - L; i++) { const w = R(3 * (1 - Math.abs(i) / L) * al) + 1; px(c, X + Math.cos(q) * i, Y - Math.sin(q) * i * -1, w, w, Math.abs(i) < L * 0.6 ? '#ffffff' : '#ff4a4a'); } } else { const g = R((1 - Math.min(1, k * 4)) * 7); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) for (let j = 0; j < 4; j++) px(c, X + i * 5 - (3 - j) / 2, Y + s * (g + 4 - j) + (s < 0 ? -1 : 0), 4 - j, 1, j > 2 ? '#ff4a4a' : '#ffffff'); } c.globalAlpha = 1; } });
    if (ty === 'blunt') { bits(5, () => ({ k: 'rock', col: pick(['#ffe9b0', '#ffffff', '#d8c8a8']) })); BFX.act({ x: P.x, y: P.y + 60, dur: 0.22, draw(c, k) { const [X, Y] = P2(P.x, P.y, 26); c.globalAlpha = 1 - k; for (let i = 0; i < 8; i++) { const q = i / 8 * TAU, r0 = 4 + k * 10, r1 = r0 + 6 * (1 - k); for (let r = r0; r < r1; r++) px(c, X + Math.cos(q) * r, Y + Math.sin(q) * r, 2, 2, i & 1 ? '#ffffff' : '#ffd76a'); } c.globalAlpha = 1; } }); }
    else if (ty === 'pierce') bits(6, () => ({ k: 'streak', s: 1, dr: 3, col: pick(['#ffffff', '#ff6a5a']) })); else if (ty === 'fire') bits(8, () => ({ k: 'fire', g: -40, dr: 3, s: rand(2, 5), col: '' })); else if (ty === 'spirit') bits(9, () => ({ k: 'ember', g: -30, dr: 3, col: pick(['#b48cff', '#e4d0ff', '#ffffff']) })); else if (ty === 'mud') bits(8, () => ({ k: 'drop', col: pick(['#5a4a2a', '#7a8a3a', '#3a3018']) })); else if (ty === 'water') bits(9, () => ({ k: 'drop', col: pick(['#ffffff', '#bfeef4', '#56a8e8']) })); else if (ty === 'leaf') bits(8, () => ({ k: 'petal', g: 200, dr: 2, col: pick(['#7ac06a', '#3e8a3e', '#c8e88a']) })); else if (ty === 'ice') bits(8, () => ({ k: 'glass', col: pick(['#ffffff', '#bfe8ff']) }));
  }
  /* 踉蹌：整個人往後仰，重擊會被打離地面 */
  function heroPose(P, t) { const h = P.hv; if (!h || P.dead) return null; const T = h.heavy ? 0.42 : 0.26, u = (t - h.t) / T; if (u < 0 || u >= 1 || P.dashT > 0) return null; const d = Math.cos(h.a) >= 0 ? 1 : -1; return h.heavy ? { z: Math.sin(u * Math.PI) * 13, ln: d * 0.62 * Math.sin(Math.min(1, u * 1.4) * Math.PI) } : { z: 0, ln: d * 0.34 * (1 - u) }; }
  function heroTint(P, t) { const h = P.hv; if (!h) return null; const V = HV[h.ty], u = (t - h.t) / 0.7; return V.col && u >= 0 && u < 1 ? [V.col, 0.6 * (1 - u)] : null; }
  function heroOver(c, P, t) {                               // 身上還在燒、還在滴水、還沾著泥
    const h = P.hv; if (!h) return; const u = (t - h.t) / 0.9; if (u < 0 || u >= 1) return; const [x, y] = P2(P.x, P.y), f = Math.floor(t * 18), a = 1 - u;
    if (h.ty === 'fire') for (let i = 0; i < 5; i++) { const H = R((3 + ((f + i * 3) % 4) * 1.6) * a) + 1, X = x - 6 + i * 3, Y = y - 5 - hash(i + 4) * 15; px(c, X - 1, Y - H, 3, H, '#dc441c'); px(c, X, Y - H + 1, 2, Math.max(1, H - 1), '#ff9a34'); px(c, X, Y - H + 2, 1, Math.max(1, H - 2), '#fff3c0'); }
    else if (h.ty === 'water' || h.ty === 'mud') for (let i = 0; i < 5; i++) { const q = (t * 2.2 + i * 0.21) % 1; c.globalAlpha = a; px(c, x - 6 + i * 3, y - 18 + q * q * 18, 1, 2, h.ty === 'mud' ? '#6a7a34' : i & 1 ? '#ffffff' : '#8fd8f4'); } else if (h.ty === 'ice') for (let i = 0; i < 4; i++) { c.globalAlpha = a; px(c, x - 6 + i * 4, y - 4 - hash(i) * 16, 2, 2, '#e8faff'); }
    else if (h.ty === 'spirit') for (let i = 0; i < 4; i++) { const q = (t * 1.4 + i * 0.27) % 1; c.globalAlpha = a * (1 - q); px(c, x + Math.sin(i * 2.4 + t * 5) * 8, y - q * 26, 2, 2, i & 1 ? '#e4d0ff' : '#b48cff'); } c.globalAlpha = 1;
  }

  /* ================= 彈體 ================= */
  function muzzle(e, a, col, r) { if (!PX.on || e._mz > G.t) return; e._mz = G.t + 0.07; const x = e.x + Math.cos(a) * (r + 6), y = e.y + Math.sin(a) * (r + 6); BFX.act({ x, y: y + 30, dur: 0.13, draw(c, k) { const [X, Y] = P2(x, y, 24), n = R((1 - k) * 6) + 1; c.globalAlpha = 1 - k * 0.5; for (let i = -n; i <= n; i++) { const w = Math.max(1, 3 - Math.abs(i) * 0.6); px(c, X + Math.cos(a) * i, Y + Math.sin(a) * i, w, w, i ? col : '#ffffff'); px(c, X - Math.sin(a) * i * 0.8, Y + Math.cos(a) * i * 0.8, 1, 1, '#ffffff'); } c.globalAlpha = 1; } }); }
  function projEnd(p, struck) {                              // struck：打在主角身上
    const x = p.x, y = p.y, a = Math.atan2(p.vy, p.vx), at = { x, y }, B = (n, f) => { for (let i = 0; i < n; i++) BFX.bit(Object.assign({ x, y, z: p.z, vx: rand(-130, 130), vy: rand(-110, 110), vz: rand(40, 200), g: 700, s: 2, l: rand(0.3, 0.6), p: rand(9), col: p.color }, f(i))); };
    if (p.kind === 'bolt' || p.kind === 'javelin' || p.g === 'knife') { if (struck || !p.wall && pitAt(x, y, 0)) return; const L = p.kind === 'javelin' ? 15 : p.g === 'knife' ? 5 : 9, wall = p.wall, col = p.kind === 'bolt' ? '#c8b088' : p.color; Sfx.at('arrowhit', at, 0.4); B(3, () => ({ k: 'rock', col: pick(['#a87a4a', '#d8b888']), s: 1 }));
      BFX.act({ x, y, dur: 1.5, draw(c, k) { const [X, Y] = P2(x, y, wall ? 16 : 0), w = Math.sin(Math.min(1, k * 7) * 30) * 0.16 * Math.max(0, 1 - k * 7), q = (wall ? a : Math.cos(a) >= 0 ? 0.95 : Math.PI - 0.95) + w, cs = Math.cos(q), sn = Math.sin(q); c.globalAlpha = Math.min(1, (1 - k) * 4); for (let i = -1; i <= L; i++) px(c, X - cs * i - 1, Y - sn * i - 1, 3, 3, OUT); for (let i = 0; i < L; i++) px(c, X - cs * i, Y - sn * i, 1, 1, i > L - 4 && p.kind === 'bolt' ? (i & 1 ? '#ffffff' : '#ff6a5a') : i < 2 ? '#ffffff' : col); c.globalAlpha = 1; } }); return; }   // 箭與飛刀：插在牆上或地上，抖一抖再消失
    if (p.g === 'spit') { if (pitAt(x, y, 0)) return; B(5, () => ({ k: 'drop' })); Sfx.at('squelch', at, 0.35); BFX.act({ x, y: y - 500, ground: true, dur: 1.3, draw(c, k) { const [X, Y] = P2(x, y); c.globalAlpha = 0.7 * Math.min(1, (1 - k) * 2); for (let i = 0; i < 6; i++) { const q = i * 1.05 + x, d = i ? 4 : 0, s = i ? 2 + (i & 1) : 5; px(c, X + Math.cos(q) * d - s / 2, Y + Math.sin(q) * d * 0.6 - s / 4, s, Math.max(1, s >> 1), i & 1 ? '#7a8a3a' : '#5a6a2a'); } c.globalAlpha = 1; } }); return; }
    if (p.g === 'coin') { B(3, () => ({ k: 'rock', col: pick(['#ffd77a', '#fff3c0']), vz: rand(120, 260), l: 0.8 })); return; } if (p.g === 'leaf' || p.g === 'feather' || p.g === 'raven') { B(5, () => ({ k: 'petal', g: 90, dr: 2, l: rand(0.5, 0.9) })); return; } if (p.g === 'bubble') B(6, () => ({ k: 'drop', col: pick(['#ffffff', '#bfeef4']) }));
    const r = p.r * K; BFX.act({ x, y: y + 20, dur: 0.24, draw(c, k) { const [X, Y] = P2(x, y, p.z), q = r * (0.8 + easeO(k) * 2.2); c.globalAlpha = 1 - k; HFX.ring(c, X, Y, q, q, p.color); if (k < 0.4) px(c, X - 2, Y - 2, 4, 4, '#ffffff'); c.globalAlpha = 1; } }); B(4, () => ({ k: 'ember', g: 60, dr: 3 }));   // 光球：啪一聲散開
  }
  let gz = null, gzT = 0; function graze(p) { if (gz === G.room && G.t < gzT) return; gz = G.room; gzT = G.t + 0.14; Sfx.at('whoosh', G.P, 0.22); const a = Math.atan2(p.vy, p.vx); for (let i = 0; i < 2; i++) BFX.bit({ k: 'streak', x: p.x + rand(-6, 6), y: p.y + rand(-6, 6), z: p.z, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, vz: 0, g: 0, dr: 3, s: 1, col: '#ffffff', l: 0.18 }); }

  /* 喘氣時的汗珠與白氣、跪倒時頭上的星星 */
  function over(c, e, t) {
    if (e.state === 'spawn' || e.alpha < 0.4 || !open(e)) return; const [x, y] = P2(e.x, e.y, e.z || 0), top = Math.min(90, PX.top(e) * K), r = Math.max(5, e.r * K);
    for (let i = 0; i < 3; i++) { const u = (t * 1.5 + i * 0.34) % 1, s = i & 1 ? 1 : -1; c.globalAlpha = 1 - u; px(c, x + s * (r * 0.5 + u * 6), y - top * 0.92 + u * u * 9 - 2, 1, 2, '#bfe6ff'); } c.globalAlpha = 1;
    if (e.dn > G.t) for (let i = 0; i < 4; i++) { const a = t * 5 + i * TAU / 4, X = x + Math.cos(a) * (r * 0.8 + 3), Y = y - top * 0.86 - 4 + Math.sin(a) * 3; px(c, X - 1, Y, 3, 1, '#ffe066'); px(c, X, Y - 1, 1, 3, '#ffe066'); }
  }
  /* 首領血條下的架勢條 */
  function bar2(c, x, y, w, h, e) { const k = clamp((e.po || 0) / need(e), 0, 1), dn = e.dn > G.t; c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(x - 1, y - 1, w + 2, h + 2); const q = dn ? clamp((e.dn - G.t) / (e.dn - e.dn0), 0, 1) : k, ww = w * q; c.fillStyle = dn || e.brk ? (Math.floor(G.t * 12) & 1 ? '#ffffff' : '#ffd76a') : k > 0.7 ? '#ffb347' : '#d8a040'; c.fillRect(x + (w - ww) / 2, y, ww, h); }
  function update(dt) { for (const e of G.enemies) { if (e.dead) continue; if (e.state === 'spawn') spawnStep(e, dt); else if (e.po > 0 && !e.brk && !(e.poT > G.t)) e.po = Math.max(0, e.po - dt * 5); } }
  /* 主角中招時，等著出手的小怪會樂得跳兩下 */
  function cheer() { let n = 0; for (const e of G.enemies) if (n < 3 && !e.dead && !e.boss && !e.mini && !e.passive && e.state === 'active' && !e.anim && !e.stun && !e.def.heavy && dist(e, G.P) < 330 && dist(e, G.P) > 90) { e.re = { k: 'cheer', t: G.t + n * 0.06, a: 0, s: 1, w: 1 }; n++; } }

  const addHit = (a, b) => { Object.assign(HT, a); Object.assign(HM, b); }, addEnter = a => Object.assign(EN, a);
  return { addHit, addEnter, enter, spawnGround, spawnStep, arrive, solid, broken, open, openHit, poise, down, safe, flank, bump, heroHit, heroPose, heroTint, heroOver, muzzle, projEnd, graze, over, bar2, update, cheer };
})();
