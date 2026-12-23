'use strict';
/* ===== HADIS 彼世歸途 — 第四章的像素造型 =====
   四名小首領與小怪用 pxboss.js 的畫筆逐格繪製：每個部位各畫一層、各自受光與描邊，再疊成一格。
   龍類（六種龍首領、維伯、幼龍、蛇）在這裡只登記尺寸與姿勢表，造型畫在 pxwyrm.js；梅赫的人形與龍形在 dragonform.js。
   座標原點在腳底中央、y 向上為負、一律面向右邊。姿勢表的寫法同 pxboss.js（W＝起手、S＝出手）。 */
const PXD = (function () {
  const { stack, sst, mp, arm2, wpn, bez, quadLeg, MA, SC, PS, FLAT, INK, FORMS } = PB.kit;
  const hx = (a, b, k) => mixHex(a, b, k);

  /* ================= 紅白雙龍（迪納斯．埃姆里斯） =================
     威爾斯紋章的樣子：細腰長腿、舉起一隻前爪、翅膀直直豎起、尾巴打一個圈、末端是箭頭。白龍換成冰色的皮膜與鹿一樣的叉角 */
  const WEL = {
    red: { a: '#c4302a', d: '#861a1c', l: '#ee6040', b: '#f2c14a', b2: '#c0822a', w: '#8e1c20', w2: '#d8483a', h: '#f6ead0', e: '#ffe060', t: '#3a0a0a', s: '#f0a040', fx: ['#ff7a1a', '#ffd040', '#fff6c8'] },
    white: { a: '#dde6f0', d: '#93a4bc', l: '#ffffff', b: '#a4d0ea', b2: '#6494bc', w: '#a2b8d2', w2: '#f2faff', h: '#56688a', e: '#38c8ff', t: '#16284a', s: '#8ad0f4', fx: ['#8fd4ff', '#d8f4ff', '#ffffff'] },
    /* 吞下對方之後：紅龍長出冰翅、冰刺、冰角；白龍的翅膀與叉角燒了起來 */
    redx: { a: '#b8282c', d: '#741420', l: '#ff7a5a', b: '#bfe8ff', b2: '#5a9ac8', w: '#3a6ea8', w2: '#bfeaff', h: '#e8faff', e: '#9ff4ff', t: '#2a0814', s: '#8fdcff', fx: ['#ff7a1a', '#8fd4ff', '#fff6c8', '#d8f4ff'] },
    whitex: { a: '#eee6e4', d: '#a08a96', l: '#ffffff', b: '#ffc85a', b2: '#d8742a', w: '#a02a1c', w2: '#ff9a3a', h: '#ffb03a', e: '#ff5a1a', t: '#3a1408', s: '#ff7a2a', fx: ['#8fd4ff', '#ff7a1a', '#ffffff', '#ffd040'] }
  };
  MA.ddraig = { phs: [0] }; MA.gwen = { phs: [0] }; MA.ddraigx = { phs: [1] }; MA.gwenx = { phs: [1] };   // phs：這個外形只會出現在哪幾個階段（預先畫圖用）

  /* ================= 貝希爾：盤成一團、昂首豎尾的雷蛇 ================= */
  MA.beithir = { top: 84, over(c, e, t, x, Y, dir, s, p, glow) { if (e.anim === 'windup') glow(c, x + dir * s.meta.hand[0], Y + s.meta.hand[1], 9 + Math.sin(t * 30) * 2, 'rgba(255,230,110,0.45)'); if (s.meta.sting && p.sg[0] > -20) e._tip = [x + dir * s.meta.sting[0] - PX.ox, Y + s.meta.sting[1] - PX.oy]; } };
  PS.m_beithir = { _: { hd: [30, -64], nk: [6, -58], sg: [-40, -66], op: 1, co: 1, sl: 0, el: 0, dn: 0, st: 0 }, idle: {}, tired: { hd: [40, -28], nk: [26, -46], sg: [-56, -48], op: 3, dn: 3, co: 1.12 },
    thrustW: { hd: [18, -56], nk: [2, -54], sg: [-20, -90], op: 1, dn: 2 }, thrustS: { hd: [22, -44], nk: [12, -48], sg: [26, -74], op: 2, dn: 3, co: 1.05 }, castW: { hd: [16, -78], nk: [-6, -62], sg: [-32, -80], op: 2, el: 1, co: 0.9, dn: -2 }, castS: { hd: [40, -58], nk: [22, -66], sg: [-46, -62], op: 7, el: 1 },
    slamW: { hd: [12, -48], nk: [-4, -50], sg: [-46, -52], op: 1, co: 0.82, el: 1 }, slamS: { hd: [30, -74], nk: [10, -62], sg: [-48, -84], op: 7, co: 1.18, el: 1 }, sweepW: { hd: [8, -62], nk: [-10, -52], op: 2 }, sweepS: { hd: [48, -48], nk: [30, -62], op: 7 }, dashW: { hd: [18, -34], nk: [8, -44], sg: [-58, -40], op: 1, co: 0.9, el: 1 }, dashS: { hd: [44, -20], op: 5, sl: 1, el: 1 }, roar: { hd: [24, -86], nk: [0, -70], sg: [-44, -88], op: 8, co: 0.95, el: 1, dn: -2 } };

  /* ================= 奎拉納赫：從一條小毛蟲長成吞牛的巨口 ================= */
  MA.caor0 = { top: 44, phs: [0] }; MA.caor1 = { top: 72, phs: [0] }; MA.caor2 = { top: 108, phs: [1] }; FORMS.caoranach = ['caor0', 'caor1', 'caor2'];
  PS.m_caor1 = { _: { hd: [22, -56], nk: [-14, -54], op: 1, fat: 0, br: 0, low: 0, dn: 0, st: 0 }, idle: {}, tired: { hd: [40, -20], nk: [18, -58], op: 4, dn: 3 }, slamW: { hd: [4, -84], nk: [-22, -50], op: 3, br: 3, fat: 2, dn: -3 }, slamS: { hd: [46, -14], nk: [18, -66], op: 7, fat: 1, dn: 4 }, castW: { hd: [8, -70], nk: [-20, -48], op: 1, fat: 5, br: 5 }, castS: { hd: [34, -56], nk: [8, -68], op: 9, fat: 0, br: 1 }, sweepW: { hd: [0, -60], nk: [-26, -48], op: 3, br: 2 }, sweepS: { hd: [46, -38], nk: [24, -66], op: 8 }, dashW: { hd: [10, -34], nk: [-10, -40], op: 2, dn: 4 }, dashS: { low: 1, op: 7 }, biteW: { hd: [2, -72], nk: [-24, -46], op: 5, fat: 3 }, biteS: { hd: [38, -30], nk: [18, -66], op: 10, fat: 4 }, roar: { hd: [14, -84], nk: [-16, -60], op: 10, br: 6, fat: 3, dn: -3 } };
  PS.m_caor0 = PS.m_caor1; PS.m_caor2 = PS.m_caor1;

  /* ================= 奧利菲斯特：河裡伸出來的長頸，身體是一個個拱起的背 ================= */
  MA.oilliph = { top: 96, sink: 1 };
  PS.m_oilliph = { _: { k1: [-34, -28], k2: [-12, -52], k3: [6, -76], hd: [26, -76], op: 1, dn: 0, st: 0, gulp: 0, lump: -1 }, idle: {}, tired: { k1: [-26, -22], k2: [6, -34], k3: [30, -46], hd: [46, -22], op: 4, dn: 2 }, sweepW: { k1: [-38, -30], k2: [-26, -58], k3: [-20, -86], hd: [2, -84], op: 2 }, sweepS: { k1: [-14, -30], k2: [16, -34], k3: [36, -44], hd: [56, -30], op: 6 }, backW: { k1: [-20, -28], k2: [4, -42], k3: [22, -60], hd: [38, -54], op: 2 }, backS: { k1: [-34, -28], k2: [-10, -62], k3: [10, -92], hd: [32, -88], op: 6 },
    castW: { k1: [-36, -26], k2: [-24, -56], k3: [-14, -88], hd: [8, -92], op: 1, gulp: 3 }, castS: { k1: [-30, -26], k2: [-4, -52], k3: [16, -70], hd: [40, -62], op: 9 }, slamW: { k1: [-36, -30], k2: [-18, -64], k3: [-6, -98], hd: [16, -98], op: 3 }, slamS: { k1: [-12, -30], k2: [18, -44], k3: [42, -44], hd: [54, -12], op: 7, dn: 3 }, dashW: { k1: [-28, -20], k2: [-14, -36], k3: [2, -50], hd: [22, -44], op: 1 }, dashS: { k1: [-18, -14], k2: [6, -24], k3: [26, -30], hd: [48, -26], op: 5 }, roar: { k1: [-36, -28], k2: [-16, -62], k3: [0, -98], hd: [26, -96], op: 10, dn: -2 }, sickW: { k1: [-36, -24], k2: [-22, -44], k3: [-4, -72], hd: [22, -64], op: 1, lump: 0.45, gulp: 4 }, sickS: { k1: [-26, -26], k2: [2, -48], k3: [26, -58], hd: [48, -44], op: 11, lump: -1 } };

  /* ================= 梅赫：茉莉甘的兒子，三顆心、三條蛇 ================= */
  const SNK = [{ a: '#4f9a4a', d: '#285a2a', l: '#9ad87a', b: '#e0e8a0', e: '#ffe060' }, { a: '#a83248', d: '#5e1628', l: '#e8707a', b: '#f0c0a8', e: '#ffe9a0' }, { a: '#4a4668', d: '#262238', l: '#8a84b4', b: '#c8c0dc', e: '#ff5a5a' }];
  MA.meiche3 = { top: 59, phs: [0] }; MA.meiche2 = { top: 59, phs: [0] }; MA.meiche1 = { top: 59, phs: [1] }; FORMS.meiche = ['meiche3', 'meiche2', 'meiche1'];
  const hOver = (c, e, t, x, Y, dir, s, p, glow) => { const q = (t * 1.1) % 1, b = Math.max(0, 1 - Math.abs(q - 0.1) * 9, 1 - Math.abs(q - 0.32) * 9); if (s.meta.heart) glow(c, x + dir * s.meta.heart[0], Y + s.meta.heart[1], 9 + b * 9, `rgba(255,60,90,${(0.16 + b * 0.3).toFixed(2)})`); };   // 咚咚的心跳
  for (const k of FORMS.meiche) MA[k].over = hOver;
  FORMS.ddraig = ['ddraig', 'gwen', 'ddraigx', 'gwenx']; for (const k of ['beithir', 'ramhorn', 'oilliph']) FORMS[k] = [k];   // 登記起來，進房前先把牠們的姿勢畫好
  PS.m_meiche3 = { _: { hb: [-15, -36], hf: [15, -38], s1: [-34, -86], s2: [6, -108], s3: [40, -76], sx: 0, g: 1, op: 1, ht: 0, cp: 0, dn: 0, st: 0 }, idle: {}, tired: { hb: [-10, -30], hf: [14, -30], s1: [-40, -46], s2: [22, -78], s3: [40, -40], dn: 5, op: 3 }, thrustW: { hb: [-20, -50], hf: [4, -52], s1: [-30, -98], s2: [-6, -112], s3: [18, -90], sx: -10, dn: 1, st: -3 }, thrustS: { hb: [-18, -42], hf: [26, -52], s1: [34, -96], s2: [52, -80], s3: [60, -56], sx: 14, op: 5, dn: 2, st: 5, cp: 4 }, castW: { hb: [-20, -66], hf: [18, -68], s1: [-40, -100], s2: [2, -116], s3: [38, -96], ht: 1, dn: -1 }, castS: { hb: [-22, -46], hf: [24, -48], s1: [-44, -76], s2: [18, -112], s3: [54, -72], op: 5, ht: 1, dn: 1, cp: 4 },
    slamW: { hb: [-12, -76], hf: [12, -78], s1: [-28, -106], s2: [4, -120], s3: [32, -104], g: 1.06, dn: -2 }, slamS: { hb: [-14, -20], hf: [18, -20], s1: [-46, -34], s2: [30, -52], s3: [54, -28], op: 4, dn: 6, st: 4, cp: 5 }, sweepW: { hb: [-22, -52], hf: [-2, -56], s1: [-48, -84], s2: [-22, -108], s3: [8, -92], sx: -16, st: -4 }, sweepS: { hb: [-10, -48], hf: [26, -44], s1: [18, -92], s2: [46, -92], s3: [62, -62], sx: 18, op: 6, st: 5, cp: 6 }, growW: { hb: [-24, -58], hf: [24, -60], s1: [-50, -98], s2: [2, -120], s3: [52, -96], g: 1.22, ht: 2, op: 3, dn: -1 }, growS: { hb: [-22, -44], hf: [28, -46], s1: [40, -100], s2: [58, -78], s3: [62, -48], g: 1.3, op: 8, sx: 14, ht: 2, st: 5, cp: 6 }, roar: { hb: [-24, -72], hf: [24, -74], s1: [-48, -102], s2: [4, -122], s3: [50, -100], op: 8, ht: 2, dn: -2, cp: 5 } };
  PS.m_meiche2 = PS.m_meiche3; PS.m_meiche1 = PS.m_meiche3;

  /* ================= 公羊角蛇：銀釜浮雕上的蛇，整條身體是一道波浪 ================= */
  MA.ramhorn = { top: 66 };
  PS.m_ramhorn = { _: { x0: -78, x1: 26, am: 15, hd: [46, -52], nk: [44, -32], op: 1, dn: 0, st: 0 }, idle: {}, tired: { hd: [56, -16], nk: [40, -16], am: 7, op: 3 }, dashW: { x0: -66, x1: 10, hd: [16, -56], nk: [26, -52], am: 24 }, dashS: { x0: -88, x1: 36, hd: [58, -24], nk: [46, -20], am: 8 }, slamW: { x0: -60, x1: 6, hd: [22, -76], nk: [16, -48], am: 22, dn: -2 }, slamS: { x0: -82, x1: 32, hd: [58, -14], nk: [50, -36], am: 10, dn: 2 }, castW: { x0: -66, x1: 14, hd: [26, -72], nk: [22, -44], am: 20, op: 2 }, castS: { x0: -76, x1: 26, hd: [50, -52], nk: [44, -38], am: 15, op: 8 }, sweepW: { x0: -62, x1: 6, hd: [14, -50], nk: [20, -46], am: 24 }, sweepS: { x0: -80, x1: 34, hd: [62, -40], nk: [52, -30], am: 12, op: 6 }, roar: { x0: -60, x1: 8, hd: [28, -80], nk: [16, -54], am: 22, op: 9, dn: -2 } };

  /* ================= 菁英小首領 =================
     阿瓦爾塔赫（吸血的矮王）、米爾丁（發瘋的預言者）、奧爾娜（會說話的劍）、多瓦庫（水獺之王） */
  Object.assign(SC, { abhartach: 1.2, myrddin: 1.3, orna: 1, dobharchu: 1.15 });
  MA.abhartach = { top: Math.round(50 * 1.2), frame: (f, pose, ph, p) => sst(1.2, 96, 74, (part, meta) => {   // 裹屍布、生鏽的鐵冠、長指甲，背上壓著一塊封墓的石板
    const { mv, B, st, sw } = mp(f, pose, p), SK = '#9aa89a', SK2 = '#6e7c72', SH = '#c8bfa8', SH2 = '#948a74', hd = [4 + p.ln, -34 + B];
    part(q => { q.p([[-22 + p.ln * 0.5, -46 + B], [-6 + p.ln * 0.5, -50 + B], [-2, -14 + B], [-20, -9 + B]], '#6a7078').l(-18, -40 + B, -8, -42 + B, '#464c54').l(-17, -32 + B, -8, -34 + B, '#464c54').l(-16, -24 + B, -7, -26 + B, '#464c54').e(-13, -46 + B, 2, 2, '#4a7a4a').l(-20, -30 + B, -14, -18 + B, '#464c54'); });
    part(q => { q.l(-5, -14 + B, -7 - st, -4, SK2, 5).r(-11 - st, -4, 8, 4, SK2).l(4, -14 + B, 6 + st, -4, SK, 5).r(3 + st, -4, 8, 4, SK); for (const x of [-10 - st, 4 + st]) q.d(x + 7, -1, '#e8e2d0').d(x + 5, -1, '#e8e2d0'); });
    const hb = [p.hb[0], p.hb[1] + B], hf = [p.hf[0], p.hf[1] + B], claw = (q, h, d) => { for (const k of [-1, 0, 1]) q.l(h[0], h[1], h[0] + d * 7, h[1] + k * 3 + 1, '#e8e2d0'); };
    part(q => { claw(q, hb, -1); arm2(q, -7, -26 + B, hb, SK2, 4); });
    part(q => { q.p([[-9, -30 + B], [8, -30 + B], [11, -16 + B], [9, -8 + sw], [4, -12], [0, -6 - sw], [-5, -11], [-10, -7 + sw], [-11, -18 + B]], SH).l(-9, -24 + B, 9, -20 + B, SH2).l(-10, -17 + B, 10, -14 + B, SH2).l(-8, -29 + B, 6, -26 + B, SH2).r(-3, -22 + B, 4, 6, '#8a1a24').r(-1, -16 + B, 2, 5, '#8a1a24'); });
    part(q => { const [x, y] = hd; q.e(x, y, 9, 8, SK).p([[x - 7, y + 2], [x + 8, y + 2], [x + 5, y + 10], [x - 3, y + 10]], SK).p([[x - 8, y - 2], [x - 17, y - 8], [x - 8, y + 3]], SK2).p([[x + 3, y - 1], [x + 13, y + 2], [x + 5, y + 4]], SK2); q.p([[x - 9, y - 4], [x - 11, y - 14], [x - 6, y - 9], [x - 3, y - 17], [x + 1, y - 10], [x + 5, y - 16], [x + 7, y - 9], [x + 11, y - 12], [x + 9, y - 3]], '#7a5a44').l(x - 9, y - 5, x + 9, y - 4, '#4e382a', 2).e(x + 1, y - 8, 1.6, 1.6, '#c0202a'); });
    part(q => { const [x, y] = hd; q.r(x - 1, y - 1, 3, 2, ph ? '#ffd0d0' : '#ff2a3a').r(x + 5, y - 1, 2, 2, ph ? '#ffd0d0' : '#ff2a3a').l(x - 3, y - 3, x + 2, y - 2, '#3e4a42').l(x + 4, y - 2, x + 8, y - 3, '#3e4a42'); const o = Math.round(p.op); q.r(x, y + 5, 7, 1 + o, '#2a0a10').d(x + 1, y + 6, '#ffffff').d(x + 1, y + 7, '#ffffff').d(x + 5, y + 6, '#ffffff').d(x + 5, y + 7, '#ffffff'); if (o > 1) q.r(x + 2, y + 9, 1, 3, '#c0202a'); }, FLAT);
    part(q => { arm2(q, 8, -26 + B, hf, SK, 4); claw(q, hf, 1); if (p.cup > 0.5) q.p([[hf[0] - 3, hf[1] - 9], [hf[0] + 5, hf[1] - 9], [hf[0] + 3, hf[1] - 3], [hf[0] - 1, hf[1] - 3]], '#c9a24a').r(hf[0] - 2, hf[1] - 9, 6, 2, '#c0202a').r(hf[0], hf[1] - 3, 2, 4, '#8a6a2a'); });
    meta.hand = hf;
  }) };
  PS.m_abhartach = { _: { hb: [-13, -18], hf: [14, -18], ln: 0, op: 0, cup: 0, dn: 0, st: 0 }, idle: {}, tired: { hb: [-10, -12], hf: [13, -11], dn: 4, ln: 3, op: 2 }, sweepW: { hb: [-10, -30], hf: [-4, -40], ln: -2, st: -3, dn: 1 }, sweepS: { hb: [-14, -26], hf: [22, -24], ln: 4, st: 5, op: 2 }, backW: { hb: [-16, -34], hf: [4, -18], ln: 1, dn: 2 }, backS: { hb: [16, -30], hf: [18, -36], ln: 4, st: 4, op: 2 }, castW: { hb: [-14, -34], hf: [12, -40], cup: 1, op: 1, dn: -1 }, castS: { hb: [-15, -26], hf: [22, -34], cup: 1, op: 3, ln: 2, st: 3 }, slamW: { hb: [-8, -50], hf: [10, -52], dn: -2 }, slamS: { hb: [-12, -8], hf: [16, -8], dn: 6, ln: 3, op: 3 }, dashW: { hb: [-15, -22], hf: [6, -20], dn: 5, ln: 1, st: -4 }, dashS: { hb: [10, -28], hf: [21, -28], ln: 7, op: 3 }, leap: { hb: [-16, -40], hf: [16, -42], op: 3, dn: -2 }, plunge: { hb: [14, -24], hf: [20, -22], ln: 6, op: 3 }, roar: { hb: [-18, -42], hf: [19, -44], op: 4, dn: -2 } };

  const BOUGH = wpn(26, 104, q => { q.l(0, 50, 1, 20, '#5a4028', 3).l(1, 20, -1, -14, '#5a4028', 3).l(-1, -14, 1, -40, '#6e5034', 3).l(0, -20, 9, -32, '#5a4028', 2).l(0, -8, -8, -22, '#5a4028', 2).l(1, -40, -5, -48, '#5a4028', 2).l(1, -38, 8, -47, '#5a4028', 2); for (const v of [[9, -34], [-9, -24], [-6, -49], [8, -49], [2, -44], [5, -26]]) q.e(v[0], v[1], 3.4, 2.6, '#5a9a3a').d(v[0] - 1, v[1] - 1, '#a8d86a'); for (const v of [[8, -29], [-8, -19], [3, -39]]) q.e(v[0], v[1], 2.2, 2.2, '#e0483a').d(v[0] - 1, v[1] - 1, '#ffd0a0'); });   // 結著蘋果的枝條
  MA.myrddin = { top: Math.round(64 * 1.3), wep: BOUGH, frame: (f, pose, ph, p) => sst(1.3, 92, 90, (part, meta) => {   // 狼皮、枯葉般的長鬚、頭上纏著樹枝；眼睛看的不是現在
    const { mv, B, st, sw } = mp(f, pose, p), SK = '#e0b898', SK2 = '#b08a6c', WF = '#8a8890', WF2 = '#5e5c66', RB = '#6a5a3e', RB2 = '#463a28', BD = '#d8d0b8', BD2 = '#a89c80';
    part(q => { q.p([[-11, -48 + B], [6, -48 + B], [12, -20], [10 + sw, -4], [3, -9], [-4, -3], [-10, -8], [-17 - sw, -4], [-15, -26]], WF2); for (let i = 0; i < 9; i++) q.l(-14 + i * 3, -22 + (i * 7) % 12, -15 + i * 3, -14 + (i * 7) % 12, WF); });
    part(q => { q.l(-4, -20 + B, -5 - st, -5, SK2, 5).r(-9 - st, -4, 9, 4, SK2).l(4, -20 + B, 5 + st, -5, SK, 5).r(2 + st, -4, 9, 4, SK); });
    const hb = [p.hb[0], p.hb[1] + B], hf = [p.hf[0], p.hf[1] + B];
    part(q => { arm2(q, -8, -42 + B, hb, SK2, 4); q.e(hb[0], hb[1], 2.4, 2.4, SK2); });
    part(q => { q.p([[-9, -47 + B], [8, -47 + B], [10, -26 + B], [9, -13 + sw], [4, -17], [-1, -11 - sw], [-6, -16], [-11, -13 + sw], [-11, -28 + B]], RB).l(-9, -30 + B, 9, -28 + B, RB2, 2).l(-6, -44 + B, -8, -18, RB2).l(5, -42 + B, 7, -18, RB2); for (const v of [[-6, -24], [4, -36], [6, -22], [-3, -38]]) q.r(v[0], v[1] + B, 2, 2, '#7aa84a'); });
    part(q => { q.p([[-13, -50 + B], [-2, -53 + B], [11, -49 + B], [13, -42 + B], [4, -45 + B], [-6, -44 + B], [-14, -40 + B]], WF).p([[8, -48 + B], [15, -45 + B], [18, -40 + B], [12, -41 + B]], WF).d(14, -44 + B, INK).d(17, -41 + B, INK); });   // 狼頭垂在肩上
    part(q => { const x = 2, y = -57 + B; q.p([[x - 8, y - 2], [x - 9, y - 9], [x, y - 13], [x + 8, y - 8], [x + 7, y], [x - 5, y + 6], [x - 10, y + 12], [x - 12, y + 6]], BD2).e(x + 1, y, 6, 7, SK).p([[x - 5, y + 2], [x + 8, y + 2], [x + 9, y + 10], [x + 5, y + 20 + sw], [x + 1, y + 16], [x - 3, y + 21 - sw], [x - 6, y + 11]], BD).l(x + 1, y + 6, x + 1, y + 15, BD2).l(x + 5, y + 6, x + 5, y + 14, BD2).p([[x + 6, y - 1], [x + 9, y + 2], [x + 5, y + 3]], SK2); q.l(x - 7, y - 7, x + 8, y - 6, '#5a4028', 2).l(x - 5, y - 8, x - 9, y - 18, '#5a4028', 2).l(x - 8, y - 14, x - 13, y - 16, '#5a4028').l(x + 5, y - 7, x + 9, y - 17, '#5a4028', 2).l(x + 8, y - 13, x + 13, y - 15, '#5a4028'); for (const v of [[-9, -19], [9, -18], [-13, -16], [13, -15], [0, -10]]) q.e(x + v[0], y + v[1], 1.6, 1.6, '#7aa84a'); });
    part(q => { const x = 2, y = -57 + B, c = ph ? (f & 1 ? '#ff5a4a' : '#ffffff') : p.eye > 0.5 ? '#ffffff' : '#7ad8ff'; q.r(x, y - 2, 3, 2, c).r(x + 5, y - 2, 2, 2, c).l(x - 1, y - 4, x + 3, y - 3, BD).l(x + 5, y - 3, x + 8, y - 4, BD); if (p.op > 1) q.r(x + 2, y + 5, 4, 3, '#3a1418'); }, FLAT);
    part(q => { arm2(q, 8, -42 + B, hf, SK, 4); q.e(hf[0], hf[1], 2.6, 2.6, SK); });
    meta.hand = hf;
  }), over(c, e, t, x, Y, dir, s, p, glow) { if (e.anim === 'windup' || e.anim === 'roar') glow(c, x + dir * 5, Y - 78, 10 + Math.sin(t * 18) * 2, 'rgba(120,216,255,0.35)'); } };
  PS.m_myrddin = { _: { hb: [-11, -30], hf: [13, -32], op: 0, eye: 0, rot: 0.12, bk: 0, nw: 0, dn: 0, st: 0 }, idle: {}, tired: { hb: [-8, -24], hf: [14, -26], dn: 4, rot: 0.3, op: 2 }, castW: { hb: [-14, -52], hf: [12, -46], rot: -0.25, eye: 1, dn: -1, op: 2 }, castS: { hb: [16, -44], hf: [12, -34], rot: 0.4, eye: 1, st: 3, op: 3 }, slamW: { hb: [6, -58], hf: [9, -62], rot: 0, eye: 1, dn: -2 }, slamS: { hb: [10, -24], hf: [14, -26], rot: 0.06, dn: 4, op: 3 }, sweepW: { hb: [2, -42], hf: [-8, -44], rot: -1.9, bk: 1, st: -4 }, sweepS: { hb: [8, -34], hf: [20, -36], rot: 1.95, st: 5 }, backW: { hb: [2, -28], hf: [10, -24], rot: 2.7, dn: 2 }, backS: { hb: [-10, -38], hf: [17, -52], rot: -0.4, st: 4 }, throwW: { hb: [12, -44], hf: [-8, -52], rot: -1.1, st: -4, bk: 1 }, throwS: { hb: [-10, -36], hf: [20, -46], rot: 1.3, st: 5 }, roar: { hb: [-17, -56], hf: [16, -58], rot: 0.1, op: 4, eye: 1, dn: -2 } };

  const ORNA = wpn(30, 128, q => { q.p([[0, -62], [4, -54], [5, 14], [-5, 14], [-4, -54]], '#c8d4e4').l(0, -58, 0, 12, '#8494b0', 2).l(-3, -50, -4, 12, '#f8fcff').p([[-14, 14], [14, 14], [11, 20], [-11, 20]], '#c9973a').e(-13, 16, 3, 3, '#e8c468').e(13, 16, 3, 3, '#e8c468').r(-2, 20, 4, 24, '#4a2a3a').l(-2, 24, 2, 28, '#c9973a').l(-2, 30, 2, 34, '#c9973a').l(-2, 36, 2, 40, '#c9973a').e(0, 47, 4, 4, '#c9973a').d(0, 46, '#ff5a6a'); for (let i = 0; i < 5; i++) q.r(-1, -44 + i * 11, 3, 1, '#5ae0ff').d(i & 1 ? 2 : -2, -42 + i * 11, '#5ae0ff'); q.e(0, 17, 4.6, 3, '#f8f0d0').e(0, 17, 1.8, 2.4, '#c0203a').d(0, 16, '#ffffff'); });   // 護手中央睜著一隻眼睛
  PB.kit.shrink('abhartach', 0.72); PB.kit.shrink('myrddin', 0.45);
  MA.orna = { top: 82, float: 12, wep: ORNA, frame: (f, pose, ph, p) => stack(96, 96, (part, meta) => {   // 沒有主人的劍：只剩一截鬼手和飄著的劍穗
    const { B } = mp(f, pose, p), h = [p.hf[0], p.hf[1] + B], w = [0, 2, 0, -2][f], G1 = ph ? '#ff9ab0' : '#8ad8ff', G2 = ph ? '#c03a5a' : '#3a7ac0';
    part(q => { q.l(h[0] - 3, h[1] + 2, h[0] - 14, h[1] + 12 + w, G2, 5).l(h[0] - 14, h[1] + 12 + w, h[0] - 22, h[1] + 24 - w, G2, 4).l(h[0] - 22, h[1] + 24 - w, h[0] - 26 + w, h[1] + 34, G2, 2); }, { alpha: 0.55 });
    part(q => { q.l(h[0] - 1, h[1] + 5, h[0] - 8 - w, h[1] + 18, '#c03a4a', 2).l(h[0] - 8 - w, h[1] + 18, h[0] - 6 + w, h[1] + 28, '#c03a4a', 2).r(h[0] - 8 + w, h[1] + 27, 4, 5, '#e8c468'); });
    part(q => { q.e(h[0], h[1], 5, 4.4, G1).l(h[0] - 4, h[1] - 2, h[0] + 4, h[1] - 3, '#ffffff').l(h[0] - 4, h[1] + 1, h[0] + 4, h[1] + 1, G2).l(h[0] - 3, h[1] + 3, h[0] + 3, h[1] + 3, G2); }, { alpha: 0.85 });
    meta.hand = h;
  }), over(c, e, t, x, Y, dir, s, p, glow) { glow(c, x + dir * s.meta.hand[0], Y + s.meta.hand[1], 15 + Math.sin(t * 5) * 2, e.phase ? 'rgba(255,90,120,0.24)' : 'rgba(110,200,255,0.22)'); } };
  PS.m_orna = { _: { hf: [0, -34], rot: 0.08, bk: 0, nw: 0, dn: 0, st: 0 }, idle: {}, tired: { hf: [4, -16], rot: 2.5 }, slamW: { hf: [-6, -62], rot: -0.8 }, slamS: { hf: [16, -26], rot: 2.4 }, sweepW: { hf: [-14, -42], rot: -2.0 }, sweepS: { hf: [16, -36], rot: 2.1 }, backW: { hf: [-6, -26], rot: 2.9 }, backS: { hf: [14, -50], rot: -0.6 }, thrustW: { hf: [-18, -38], rot: 1.57 }, thrustS: { hf: [20, -36], rot: 1.57 }, dashW: { hf: [-14, -36], rot: 1.4 }, dashS: { hf: [14, -34], rot: 1.57 }, castW: { hf: [0, -58], rot: 0 }, castS: { hf: [6, -44], rot: 0.5 }, plantS: { hf: [0, -52], rot: 3.14 }, plantW: { hf: [0, -72], rot: 3.14 }, roar: { hf: [0, -62], rot: 0.02 } };

  MA.dobharchu = { top: Math.round(52 * 1.15), quad: true, frame: (f, pose, ph, p) => sst(1.15, 124, 78, (part, meta) => {   // 多瓦庫：水獺的身體、獵犬的頭，雪白的毛、棕色的耳尖，背上一道黑十字
    const { mv, B, st } = mp(f, pose, p), W = '#eae4d4', W2 = '#b8ae98', BR = '#7a4a2e', lo = Math.round(p.low), g = mv ? [[-5, 4], [2, -3], [5, -4], [-2, 3]][f] : [st, -st], up = p.up;
    const Y = x => -22 + B + (x > 0 ? lo - up * (x / 26) : 0);
    part(q => { const T = bez([-28, Y(-28)], [-48, -20 + B - p.tl], [-58, -10 - p.tl * 1.5], 10); for (let i = 0; i <= 10; i++) q.e(T[i][0], T[i][1], 7 - i * 0.35, 5.4 - i * 0.28, W2); q.e(T[10][0] - 2, T[10][1], 5, 3.4, BR); });
    part(q => { quadLeg(q, -20, -20 + B, 20 - B, g[1], W2, '#4a3a2c', 6); quadLeg(q, 18, Y(18) + 2, -Y(18) - 2 - up * 0.1, g[0] + p.pr, W2, '#4a3a2c', 6); });
    part(q => { for (let i = -30; i <= 26; i += 2) q.e(i, Y(i) + Math.sin((i + 30) / 56 * Math.PI) * -3, 5, 9 - Math.abs(i) * 0.05, W); q.e(-22, Y(-22), 9, 10, W).e(20, Y(20) - 1, 9, 10, W); for (let i = 0; i < 12; i++) q.l(-26 + i * 4, Y(-26 + i * 4) + 6, -28 + i * 4, Y(-26 + i * 4) + 10, W2); q.l(-24, Y(-24) - 10, 20, Y(20) - 11, '#3a2c28', 3).l(-2, Y(0) - 14, 2, Y(0) + 2, '#3a2c28', 3); });
    const hd = [36 + p.hx, Y(30) - 13 + p.hy], op = Math.round(p.op);
    part(q => { const N = bez([22, Y(22) - 3], [28, Y(26) - 10], hd, 7); for (const v of N) q.e(v[0], v[1], 7.5, 7, W); const [x, y] = hd; q.p([[x - 2, y + 4], [x + 13, y + 4 + op], [x + 11, y + 7 + op], [x - 2, y + 8]], W2).e(x, y, 8, 7, W).p([[x + 2, y - 5], [x + 14, y - 2], [x + 16, y + 2], [x + 13, y + 4], [x + 1, y + 5]], W).p([[x - 6, y - 4], [x - 10, y - 13], [x - 1, y - 8]], BR).p([[x - 1, y - 6], [x - 2, y - 14], [x + 4, y - 6]], BR); });
    part(q => { const [x, y] = hd; q.r(x + 4, y - 2, 3, 2, ph ? '#ff3a2a' : '#ffb02a').d(x + 5, y - 2, INK).r(x + 14, y - 1, 3, 2, INK).l(x + 9, y + 2, x + 16, y + 6, '#fffbe8').l(x + 9, y + 1, x + 17, y + 3, '#fffbe8'); if (op > 1) { q.p([[x + 1, y + 4], [x + 13, y + 4], [x + 11, y + 3 + op]], '#4a1420'); for (let i = 3; i <= 11; i += 2) q.d(x + i, y + 4, '#ffffff'); q.d(x + 11, y + 5, '#ffffff'); } else q.l(x + 3, y + 4, x + 13, y + 4, W2); }, FLAT);
    part(q => { quadLeg(q, -25, -20 + B, 20 - B, g[0], W, '#4a3a2c', 7); quadLeg(q, 23, Y(23) + 2, -Y(23) - 2 - up * 0.1, g[1] + p.pr, W, '#4a3a2c', 7); });
    meta.hand = [hd[0] + 14, hd[1] + 3]; meta.mouth = meta.hand;
  }) };
  PS.m_dobharchu = { _: { hx: 0, hy: 0, op: 1, low: 0, up: 0, tl: 0, pr: 0, dn: 0, st: 0 }, idle: {}, tired: { hy: 9, op: 4, low: 3, dn: 3 }, dashW: { hx: -4, hy: 6, low: 6, dn: 3, st: -4 }, dashS: { hx: 5, hy: 3, op: 5, st: 6 }, biteW: { hx: -8, hy: -4, op: 5, st: -3 }, biteS: { hx: 8, hy: 4, op: 1, st: 4 }, slamW: { up: 26, hy: -4, op: 3, pr: -4, dn: -1 }, slamS: { low: 5, hy: 7, op: 4, pr: 5, dn: 3, tl: 8 }, castW: { hx: -4, hy: -10, op: 2, up: 4 }, castS: { hx: 4, hy: -4, op: 6 }, roar: { hx: -3, hy: -14, op: 7, up: 8, tl: 8 }, leap: { up: 14, hy: -4, op: 5, pr: 7, tl: 8 }, plunge: { up: -6, hy: 5, op: 6, pr: 5 }, tailW: { tl: 18, hy: 2, low: 3 }, tailS: { tl: -8, hx: -4, st: 3 } };

  /* ================= 新小怪 ================= */
  MA.wyrm = { top: 26 };                                   // 剛破殼的幼龍
  PS.m_wyrm = { _: { hd: [8, -18], op: 0, fl: 0, dn: 0, st: 0 }, idle: {}, tired: { hd: [10, -12], op: 3, dn: 2 }, castW: { hd: [4, -22], op: 1, fl: 6 }, castS: { hd: [11, -17], op: 5, fl: -4 }, dashW: { hd: [5, -15], dn: 2, fl: 6, st: -3 }, dashS: { hd: [12, -18], op: 3, fl: -5, st: 3 }, leap: { hd: [9, -20], op: 3, fl: 9, dn: -2 }, plunge: { hd: [11, -14], op: 4, fl: 4 }, roar: { hd: [6, -23], op: 5, fl: 8 } };

  MA.gwiber = { top: 36, float: 13, wings: true };         // 維伯：喝了女人的奶就長出翅膀的飛蛇
  PS.m_gwiber = { _: { hd: [20, -26], op: 0, fl: 0, co: 0, dn: 0, st: 0 }, idle: {}, tired: { hd: [21, -15], op: 3, fl: -8 }, castW: { hd: [15, -33], op: 1, fl: 6 }, castS: { hd: [24, -25], op: 5, fl: -4 }, dashW: { hd: [12, -30], co: 1.4, fl: 10 }, dashS: { hd: [27, -18], op: 4, co: -0.4, fl: -8 }, leap: { hd: [18, -32], fl: 12 }, plunge: { hd: [24, -14], op: 5, fl: 10 }, roar: { hd: [16, -36], op: 5, fl: 8 } };

  MA.egg = { top: 30, frame: (f, pose, ph, p) => stack(48, 44, (part, meta) => {   // 龍蛋：放著不管就會孵出來，裂得越開越快了
    const k = Math.round(p.ck), w = pose === 'crackS' || pose === 'crackW' ? [0, 1, 0, -1][f] : 0;
    part(q => { for (let i = -3; i <= 3; i++) q.p([[i * 6 - 5, 0], [i * 6, -6 - (i & 1) * 3], [i * 6 + 5, 0]], i & 1 ? '#8a6a3a' : '#6a4e2a'); q.r(-16, -2, 33, 3, '#5a4222'); });
    part(q => { q.e(w, -14, 11, 13, '#e8dcc0').p([[-9 + w, -18], [w, -30], [9 + w, -18]], '#e8dcc0').e(-4 + w, -20, 3, 4, '#fffbe8'); for (const v of [[-6, -10], [3, -20], [6, -9], [-2, -5], [-7, -17], [2, -13]]) q.e(v[0] + w, v[1], 1.6, 1.3, '#c8703a'); });
    part(q => { if (k > 0) q.l(-1 + w, -26, 2 + w, -21, '#3a1a10').l(2 + w, -21, -2 + w, -17, '#3a1a10').l(-2 + w, -17, 3 + w, -13, '#3a1a10'); if (k > 1) q.l(3 + w, -13, 8 + w, -15, '#3a1a10').l(-2 + w, -17, -8 + w, -13, '#3a1a10').l(3 + w, -13, w, -8, '#3a1a10').r(w, -18, 2, 2, '#ffb03a').r(2 + w, -14, 2, 2, '#ffd76a'); if (k > 2) q.e(1 + w, -17, 5, 4, '#ffb03a').e(1 + w, -17, 3, 2, '#fff3c0').r(w - 1, -18, 2, 2, INK).r(w + 3, -18, 2, 2, INK); }, FLAT);
    meta.hand = [0, -16];
  }) };
  PS.m_egg = { _: { ck: 0, dn: 0, st: 0 }, idle: {}, tired: {}, crackW: { ck: 2 }, crackS: { ck: 3 }, castW: { ck: 1 }, castS: { ck: 1 }, roar: { ck: 3 } };

  const LANCE = wpn(20, 134, q => { q.r(-1, -40, 3, 66, '#8a8478').l(0, -38, 0, 24, '#b4ae9e').p([[0, -65], [4, -52], [2, -40], [-2, -40], [-4, -52]], '#d0ccc0').l(0, -62, 0, -42, '#f4f0e4').r(-4, -41, 9, 3, '#6a645a').p([[2, -36], [9, -32], [2, -26]], '#a83a3a'); });
  MA.slayer = { top: 52, wep: LANCE, frame: (f, pose, ph, p) => stack(72, 74, (part, meta) => {   // 石化的屠龍者：半身已經變成石頭，還舉著矛站在崗位上
    const { mv, B, st } = mp(f, pose, p), ST = '#9a968a', ST2 = '#686459', ST3 = '#cbc7b8', RD = '#a83a3a', hb = [p.hb[0], p.hb[1] + B], hf = [p.hf[0], p.hf[1] + B];
    part(q => q.p([[-8, -42 + B], [2, -42 + B], [2, -14], [-6, -8], [-14 - (mv ? f & 1 : 0), -12], [-12, -28]], '#7a2a2e').l(-9, -36 + B, -11, -14, '#5a1a20'));
    part(q => { q.l(-4, -20 + B, -6 - st, -5, ST2, 7).r(-11 - st, -5, 10, 5, ST2).l(5, -20 + B, 6 + st, -5, ST, 7).r(2 + st, -5, 11, 5, ST).r(3 + st, -14, 7, 2, ST3); });
    part(q => { q.p([[-10, -43 + B], [9, -43 + B], [11, -30 + B], [7, -18 + B], [-7, -18 + B], [-11, -30 + B]], ST).l(-8, -36 + B, 8, -36 + B, ST2).l(-7, -29 + B, 8, -29 + B, ST2).l(1, -42 + B, 0, -20 + B, ST2).r(-8, -21 + B, 16, 3, '#6a4a32').e(-10, -40 + B, 5, 4, ST2); q.l(4, -41 + B, 7, -34 + B, '#4a463e').l(7, -34 + B, 3, -30 + B, '#4a463e'); for (const v of [[-7, -25], [6, -39], [-3, -40]]) q.r(v[0], v[1] + B, 3, 2, '#6a9a5a'); });
    part(q => { const y = -50 + B; q.e(1, y, 7, 7.5, ST).p([[-7, y - 1], [-6, y - 9], [1, y - 12], [8, y - 8], [9, y - 1]], ST3).r(-1, y - 2, 10, 3, INK).p([[0, y - 11], [-7, y - 18], [-11, y - 10], [-5, y - 8]], RD); });
    part(q => { const y = -50 + B; q.r(3, y - 2, 2, 2, '#ff9a3a').r(7, y - 2, 1, 2, '#ff9a3a'); }, FLAT);
    part(q => { arm2(q, 9, -40 + B, hf, ST, 5); q.e(hf[0], hf[1], 3, 3, ST3); });
    part(q => { const [x, y] = hb; q.e(x, y, 9, 11, ST2).e(x, y, 7, 9, '#8a3434').l(x, y - 7, x, y + 7, '#e8d8a0', 2).l(x - 5, y - 1, x + 5, y - 1, '#e8d8a0', 2).l(x - 4, y - 7, x - 1, y - 1, '#3a1a1a'); });
    meta.hand = hf;
  }) };
  PS.m_slayer = { _: { hb: [-6, -28], hf: [13, -28], rot: 0.15, bk: 0, nw: 0, dn: 0, st: 0 }, idle: {}, tired: { hb: [-9, -20], hf: [14, -22], rot: 0.5, dn: 4 }, thrustW: { hb: [6, -32], hf: [-6, -30], rot: 1.5, bk: 1, st: -4, dn: 2 }, thrustS: { hb: [-6, -30], hf: [22, -31], rot: 1.57, st: 6, dn: 2 }, dashW: { hb: [12, -30], hf: [-4, -28], rot: 1.4, dn: 4, st: -4 }, dashS: { hb: [11, -31], hf: [14, -28], rot: 1.57, dn: 2 }, shieldW: { hb: [13, -30], hf: [4, -30], rot: 0.2, dn: 4, st: 3 }, shieldS: { hb: [18, -32], hf: [4, -28], rot: 0.3, dn: 2, st: 5 }, slamW: { hb: [-8, -34], hf: [8, -54], rot: -0.5 }, slamS: { hb: [-8, -26], hf: [16, -24], rot: 2.5, dn: 5, st: 4 }, castW: { hb: [-8, -34], hf: [12, -48], rot: 0 }, castS: { hb: [-8, -26], hf: [14, -30], rot: 0.02, dn: 4 }, roar: { hb: [-12, -36], hf: [13, -50], rot: 0.02 } };

  /* 從梅赫胸口掙脫的蛇：放著不管會越長越大（三種體型） */
  for (let i = 0; i < 3; i++) { [0.72, 1.05, 1.5].forEach((k, j) => { MA['heart' + i + j] = { top: Math.round(34 * k) }; PS['m_heart' + i + j] = { _: { hd: [22, -26], nk: -10, am: 8, op: 0, dn: 0, st: 0 }, idle: {}, tired: { hd: [26, -9], nk: -6, am: 4, op: 3 }, dashW: { hd: [8, -28], nk: -26, am: 12, op: 2 }, dashS: { hd: [32, -13], nk: -8, am: 4, op: 6 }, castW: { hd: [12, -34], nk: -24, am: 10, op: 1 }, castS: { hd: [26, -24], nk: -16, op: 6 }, roar: { hd: [16, -36], nk: -22, op: 7, am: 12 } }; }); }

  return { WEL, SNK };
})();
