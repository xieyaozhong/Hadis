'use strict';
/* ===== HADIS 彼世歸途 — 像素風圖層 =====
   素材：0x72 的「16x16 DungeonTileset II」v1.7（CC0）。角色、武器、地磚、牆、門、旗幟都取自這張圖；
   圖裡沒有的東西（獵犬、白鹿、褐牛、黑馬、立石、歐甘咒石、克羅姆、水井）由程式逐格畫成同樣尺寸的像素圖。
   視角改成正上方俯視（core.js 的 TOPDOWN），世界畫在低解析度的底層畫布上再放大：一個圖塊 16 像素＝45 個世界單位。 */
const PX = { on: false, ready: false, failed: false, K: 16 / 45, ox: 0, oy: 0 };
(function () {
  const K = PX.K, T = PX_TILES, img = new Image(); let white = null, waiters = [];
  const dying = [], OUT = '#1b1420', INKC = '#1b1420', mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const mask = src => { const c = mk(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return c; };
  img.onload = () => { white = mask(img); PX.ready = true; build(); done(); };
  let tries = 0; img.onerror = () => { if (++tries < 4) setTimeout(() => { img.src = 'assets/pixel/dungeon.png?r=' + tries; }, 500 * tries); else { PX.failed = true; done(); } };   // 網路不穩時先重試三次
  img.src = 'assets/pixel/dungeon.png';
  function done() { const w = waiters; waiters = []; if (PX.onReady) PX.onReady(); for (const f of w) f(); }
  PX.wait = fn => { if (PX.ready || PX.failed) fn(); else waiters.push(fn); };
  const P2 = (x, y, z) => [PX.ox + Math.round(x * K), PX.oy + Math.round((y - (z || 0)) * K)];

  /* ---------- 程式繪製的像素圖 ---------- */
  function outline(c, col) {                                   // 沿著不透明像素描一圈深色邊
    const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h), p = d.data, a = (i, j) => i >= 0 && j >= 0 && i < w && j < h && p[(j * w + i) * 4 + 3] > 200, add = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!a(i, j) && (a(i - 1, j) || a(i + 1, j) || a(i, j - 1) || a(i, j + 1))) add.push(i, j);
    x.fillStyle = col || OUT; for (let k = 0; k < add.length; k += 2) x.fillRect(add[k], add[k + 1], 1, 1); return c;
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
      if (o.ex) o.ex({ x, R, f, run, ph, bob, bx, by, nx, ny, hx, hy, w, h, gy, o });   // 各角色獨有的細節
      if (o.horn === 'antler') for (const sd of [0, 3]) { R(o.hornC, hx + sd, hy - 7, 1, 6); R(o.hornC, hx + sd - 1, hy - 6, 1, 1); R(o.hornC, hx + sd + 1, hy - 4, 1, 1); R(o.hornC, hx + sd - 1, hy - 8, 3, 1); }
      out.push(outline(c));
    }
    return out;
  }
  /* 人形角色：朝右，四格（0、1 站立呼吸；2、3 跑步換腳）。o.c 是配色，o.hair 是髮型／頭飾，o.back／o.ex 畫各角色獨有的細節 */
  function human(o) {
    const out = [], H = o.H || 24, bw = o.bw || 8, hw = o.hw || 8, hh = o.noHead ? 0 : o.hh || 7, leg = o.robe || o.ghost ? 0 : o.leg || 5, up = o.up || 4, cw = Math.max(bw, hw) + 16, ch = H + up + 3, C = o.c, meta = { leg, hand: [(bw >> 1) + 1, leg + 4] };
    for (let f = 0; f < 4; f++) {
      const c = mk(cw, ch), x = c.getContext('2d'), R = (col, X, Y, W, Hh) => { if (!col || W <= 0 || Hh <= 0) return; x.fillStyle = col; x.fillRect(X, Y, W, Hh); };
      const run = f >= 2, ph = f % 2, bob = (run ? ph : f === 1) ? 1 : 0, gy = ch - 2, cx = cw >> 1, bodyH = H - leg - hh - (leg ? 0 : bob), bt = gy - leg - bodyH + 1, bl = cx - (bw >> 1), hx = cx - (hw >> 1) + 1, ht = bt - hh + (leg ? bob : 0), sw = run ? (ph ? 1 : -1) : 0, ax = bl + bw - 2 + sw;
      const bT = bt + (leg ? bob : 0), g = { x, R, f, run, ph, bob, gy, cx, bt: bT, bl, bw, bodyH: bodyH - (leg ? bob : 0), hx, ht, hw, hh, leg, C, ax, sw, cw, ch, meta };
      if (o.back) o.back(g);
      if (C.cloak) { R(C.cloak, bl - 2, bT + 1, 3, g.bodyH + (leg ? 2 : -1)); if (run) R(C.cloak, bl - 3, bT + 3 + ph, 1, g.bodyH - 2); }
      if (leg) for (const [lx, k] of [[cx - 3, 0], [cx + 1, 1]]) { const fw = run && k === ph, dx = run ? (fw ? 1 : -1) : 0, lift = fw ? 1 : 0; R(C.bot, lx + dx, gy - leg + 1 + bob, 2, leg - bob - lift); R(C.shoe || C.bot, lx + dx, gy - lift, 3, 1); }
      if (o.ghost) for (let j = 0; j < g.bodyH; j++) { const q = j / g.bodyH, w = Math.max(1, Math.round(bw * (1 - q * q * 0.8))), sway = q > 0.45 ? Math.round(Math.sin(j * 0.9 + f * 1.6) * 1.3) : 0; R(j % 4 === 3 ? C.top2 : C.top, cx - (w >> 1) + sway, bT + j, w, 1); }
      else { R(C.top, bl, bT, bw, g.bodyH); R(C.top2, bl + bw - 1, bT + 1, 1, g.bodyH - 1); R(C.top2, bl, bT + g.bodyH - 1, bw, 1); if (C.trim && o.belt !== 0) R(C.trim, bl, bT + (o.belt || (leg ? g.bodyH - 3 : Math.round(g.bodyH * 0.42))), bw, 1); }
      if (!o.noArm) { R(C.arm || C.skin, ax, bT + 2, 2, o.armLen || 5); R(C.skin, ax, bT + 1 + (o.armLen || 5), 2, 1); }
      if (hh) {
        R(C.skin, hx, ht, hw, hh); R(C.skin2, hx, ht + hh - 1, hw, 1);
        if (o.oneEye) { R('#f4f4e8', hx + hw - 6, ht + 2, 5, 3); R(C.eye, hx + hw - 4, ht + 3, 2, 2); } else if (C.eye) { R(C.eye, hx + hw - 2, ht + (hh >> 1) - 1, 1, 2); R(C.eye, hx + hw - 5, ht + (hh >> 1) - 1, 1, 2); }
        const hc = C.hair, st = o.hair;
        if (st === 'spiky') { R(hc, hx - 1, ht - 1, hw + 1, 2); R(hc, hx - 1, ht, 2, hh - 2); R(hc, hx - 2, ht + 1, 1, 2); for (let i = 0; i < hw; i += 2) R(hc, hx + i, ht - 2 - (i % 4 ? 1 : 0), 1, 2); }
        else if (st === 'long') { R(hc, hx - 1, ht - 1, hw + 1, 2); R(hc, hx - 2, ht, 3, hh + (o.hairLen || 5)); R(hc, hx + hw - 1, ht, 1, 2); }
        else if (st === 'hood') { R(hc, hx, ht - 2, hw - 2, 1); R(hc, hx - 1, ht - 1, hw + 1, 3); R(hc, hx - 2, ht, 3, hh + 1); R(hc, hx + hw - 1, ht + 1, 1, 1); }
        else if (st === 'helm') { R(hc, hx, ht - 2, hw - 1, 1); R(hc, hx - 1, ht - 1, hw + 2, 3); R(C.trim, hx - 1, ht + 2, hw + 2, 1); R(hc, hx + hw - 3, ht + 3, 1, 2); }
        else if (st === 'point') { R(hc, hx - 2, ht - 1, hw + 4, 2); for (let j = 1; j < 9; j++) R(hc, hx + (j >> 1), ht - 1 - j, Math.max(1, hw - j), 1); R(C.trim, hx, ht - 2, hw, 1); }
        else if (st === 'tophat') { R(hc, hx - 2, ht, hw + 4, 1); R(hc, hx, ht - 6, hw, 6); R('#1b1420', hx, ht - 2, hw, 1); R(C.trim, hx + hw - 5, ht - 3, 2, 2); }
        if (C.beard) R(C.beard, hx + hw - 6, ht + hh - 2, 6, 2 + (o.beardLen || 2));
      }
      if (o.ex) o.ex(g);
      out.push(o.noOutline ? c : outline(c, o.outlineCol));
    }
    out.meta = meta; return out;
  }
  const Q = {}, QW = {};
  function build() {
    const defs = {
      hound: { L: 13, H: 5, leg: 6, neck: 3, hw: 5, hh: 4, col: '#f1eee6', dark: '#c4beb0', light: '#ffffff', ear: '#d42a24', eye: '#d01810', snout: '#3a2a2a', tailLen: 3 },
      stag: { L: 15, H: 6, leg: 9, neck: 6, hw: 5, hh: 4, up: 7, col: '#efeadf', dark: '#c2baa6', light: '#ffffff', eye: '#20242a', snout: '#6a5a4a', horn: 'antler', hornC: '#d8c89a', tailLen: 2 },
      bull: { L: 18, H: 9, leg: 6, neck: 2, hw: 6, hh: 6, up: 3, col: '#6a4428', dark: '#472b18', light: '#8a5e3a', eye: '#ff3a1a', snout: '#c9a58a', horn: 'bull', hornC: '#ece2bc', tailLen: 6, tail: '#3a2414' },
      kelpie: { L: 17, H: 7, leg: 9, neck: 6, hw: 6, hh: 5, col: '#2f5a5e', dark: '#1c383c', light: '#4f8a8a', eye: '#bff7ff', snout: '#1c383c', mane: '#7fe0c8', tail: '#7fe0c8', tailLen: 8, hoof: '#16282c' },   // 凱爾派：深青色的水馬，鬃毛像水草
      catsith: { L: 11, H: 4, leg: 4, neck: 2, hw: 5, hh: 4, col: '#1c1a24', dark: '#0e0c14', light: '#34303f', eye: '#b8ff5a', snout: '#e8e8f0', ear: '#1c1a24', tailLen: 6, tail: '#1c1a24' },   // 貓妖：黑貓，胸口一點白
      steed: { L: 17, H: 7, leg: 9, neck: 6, hw: 6, hh: 5, col: '#2a2138', dark: '#171020', light: '#40325a', eye: '#b8ff7a', snout: '#171020', mane: '#7dff9a', tail: '#7dff9a', tailLen: 8, hoof: '#7dff9a' }
    };
    for (const k in defs) { Q[k] = quad(defs[k]); QW[k] = Q[k].map(mask); }
    const GOLD = '#f2c14a', INK = '#1b1420', WOAD = '#4aa0e0', BONE = '#e8e2d0', FIRE = '#b8ff7a';
    const people = {
      // 凱爾：石灰染的豎髮、紅披風、金頸環、藍色戰紋
      cael: { H: 24, leg: 6, hair: 'spiky', c: { skin: '#f2c9a0', skin2: '#d9a57c', hair: '#eef58a', top: '#3f8a52', top2: '#2c6a3c', bot: '#6a5238', shoe: '#3a2c20', cloak: '#b5332d', trim: GOLD, eye: '#1b2a3a' },
        ex(g) { g.R(GOLD, g.bl + 1, g.bt, g.bw - 2, 1); g.R(g.C.top2, g.bl + 2, g.bt + 2, 1, g.bodyH - 5); g.R(g.C.top2, g.bl + 5, g.bt + 2, 1, g.bodyH - 5); g.R(WOAD, g.hx + g.hw - 4, g.ht + g.hh - 2, 2, 1); g.R(WOAD, g.ax, g.bt + 4, 2, 1); } },
      // 鹿角獵手：兜帽下是骷髏臉，頭頂一對鹿角
      hunter: { H: 25, leg: 6, hair: 'hood', up: 10, c: { skin: BONE, skin2: '#bdb59c', hair: '#2f4a36', top: '#35543c', top2: '#24382a', bot: '#3a3026', shoe: '#241c16', cloak: '#24382a', trim: '#8a6a3a', arm: '#35543c' },
        ex(g) { const a = '#d8c89a'; for (const sx of [g.hx + 1, g.hx + g.hw - 3]) { g.R(a, sx, g.ht - 8, 1, 7); g.R(a, sx - 1, g.ht - 7, 1, 1); g.R(a, sx + 1, g.ht - 5, 1, 1); g.R(a, sx - 1, g.ht - 9, 3, 1); } g.R(INK, g.hx + g.hw - 6, g.ht + 2, 2, 3); g.R(INK, g.hx + g.hw - 3, g.ht + 2, 2, 3); g.R('#ffd76a', g.hx + g.hw - 5, g.ht + 3, 1, 1); g.R('#ffd76a', g.hx + g.hw - 2, g.ht + 3, 1, 1); g.R(INK, g.hx + g.hw - 5, g.ht + g.hh - 1, 1, 1); g.R(INK, g.hx + g.hw - 3, g.ht + g.hh - 1, 1, 1); } },
      // 沼屍：泥炭鞣過的深褐皮膚，脖子上還掛著獻祭的繩索
      bogman: { H: 21, bw: 9, hw: 7, hh: 6, leg: 5, belt: 0, c: { skin: '#6a4a30', skin2: '#4a3220', top: '#5a3f28', top2: '#3a2818', bot: '#3a2818', arm: '#6a4a30', eye: '#e8d8a0' },
        ex(g) { g.R('#c8b070', g.bl + 1, g.bt, g.bw - 2, 1); g.R('#c8b070', g.bl + 2, g.bt + 1, 1, 4); g.R('#3f5a2a', g.bl, g.bt + 3, 2, 1); g.R('#3f5a2a', g.bl + 5, g.bt + 6, 2, 1); g.R('#3f5a2a', g.hx, g.ht, 3, 1); g.R(INK, g.hx + g.hw - 4, g.ht + g.hh - 2, 3, 1); } },
      // 佛摩爾巨漢：海綠色的獨眼巨人，獠牙、海草頭髮
      fomor: { H: 31, bw: 14, hw: 10, hh: 9, leg: 7, oneEye: true, armLen: 8, belt: 0, c: { skin: '#6fb8a8', skin2: '#4f9486', top: '#6fb8a8', top2: '#4f9486', bot: '#3a3046', shoe: '#2a2234', eye: '#ff5a2a' },
        ex(g) { g.R('#5a4630', g.bl, g.bt + g.bodyH - 4, g.bw, 4); g.R(GOLD, g.cx - 1, g.bt + g.bodyH - 4, 3, 2); g.R('#2f6a4a', g.hx - 1, g.ht - 1, g.hw - 2, 2); g.R('#2f6a4a', g.hx - 2, g.ht, 2, 7); g.R('#fff', g.hx + g.hw - 6, g.ht + g.hh - 2, 1, 2); g.R('#fff', g.hx + g.hw - 2, g.ht + g.hh - 2, 1, 2); g.R('#4f9486', g.bl + 3, g.bt + 3, 4, 1); g.R('#4f9486', g.bl + 2, g.bt + 7, 3, 1); g.R(g.C.skin, g.ax + 2, g.bt + 2, 1, 8); } },
      // 報喪女妖：沒有腳的灰白幽影，長髮垂到腰下，張口哭號
      banshee: { H: 27, bw: 9, ghost: true, hair: 'long', hairLen: 10, outlineCol: '#5a6e7c', c: { skin: '#e4ecf0', skin2: '#bccad0', hair: '#ffffff', top: '#a4b6be', top2: '#8296a0', arm: '#a4b6be', eye: '#ff3a4a' },
        ex(g) { g.R(INK, g.hx + g.hw - 5, g.ht + g.hh - 2, 3, 2); g.R(g.C.top, g.ax + 2, g.bt + 2, 2, 2); g.R(g.C.skin, g.ax + 4, g.bt + 2, 1, 2); } },
      // 暗人：又高又瘦的黑影，只有一雙白眼
      darkman: { H: 29, bw: 7, hw: 7, leg: 9, hair: 'hood', outlineCol: '#5a468a', armLen: 7, belt: 0, c: { skin: '#0e0a14', skin2: '#0e0a14', hair: '#1c1628', top: '#18121f', top2: '#0c0812', bot: '#0c0812', cloak: '#1c1628', arm: '#18121f', eye: '#ffffff' },
        ex(g) { g.R('#0e0a14', g.ax, g.bt + 9, 1, 3); g.R('#0e0a14', g.ax + 2, g.bt + 9, 1, 2); g.R('#3a2a5a', g.bl - 3, g.bt + g.bodyH + 1 + g.ph, 1, 2); g.R('#3a2a5a', g.bl - 1, g.bt + g.bodyH + 3, 1, 2); } },
      // 仙丘弓手：銀髮尖耳的妖精，額上金環
      elf: { H: 25, bw: 7, hw: 7, leg: 7, hair: 'long', hairLen: 4, c: { skin: '#f4e0c8', skin2: '#d8bfa0', hair: '#e8ecf4', top: '#3f9a8a', top2: '#2c7468', bot: '#e8e4d0', shoe: '#6a5a3a', cloak: '#2c6a5a', trim: '#e8d080', arm: '#3f9a8a', eye: '#2a5a4a' },
        ex(g) { g.R(g.C.skin, g.hx, g.ht + 2, 1, 2); g.R(g.C.skin, g.hx - 1, g.ht + 1, 1, 1); g.R(GOLD, g.hx, g.ht, g.hw, 1); g.R('#8fe0a8', g.bl + 2, g.bt + 1, 2, 2); } },
      // 拉布列康：小個子、綠外套、高帽上有金扣、橘紅鬍子
      redcap: { H: 16, bw: 8, hw: 7, hh: 6, leg: 4, hair: 'point', c: { skin: '#9aa870', skin2: '#6e7c4a', hair: '#b81c1c', top: '#5a4630', top2: '#3e3020', bot: '#3a3024', shoe: '#2a2a2a', arm: '#9aa870', eye: '#ffe066' } },   // 紅帽妖：綠皮矮妖，帽子是用血染紅的
      ember: { H: 22, bw: 10, hw: 7, hh: 6, leg: 5, belt: 0, c: { skin: '#3a1c14', skin2: '#241008', top: '#4a2014', top2: '#2a100a', bot: '#2a100a', arm: '#3a1c14', eye: '#ffb03a' },
        ex(g) { g.R('#ff7a1a', g.bl + 2, g.bt + 2, 1, 3); g.R('#ffd040', g.bl + g.bw - 3, g.bt + 4, 1, 3); g.R('#ff7a1a', g.bl + 4, g.bt + g.bodyH - 4, 2, 1); g.R('#ff7a1a', g.hx + 1, g.ht + g.hh - 2, 2, 1); } },   // 餘燼屍：燒焦的屍身，裂縫裡透著火光
      selkie: { H: 23, bw: 8, robe: true, hair: 'long', hairLen: 8, c: { skin: '#cfe0e0', skin2: '#a4bcc0', hair: '#3a4a5a', top: '#5a6e7c', top2: '#3e505c', arm: '#cfe0e0', eye: '#20303a' } },   // 海豹女：披著灰色海豹皮
      shaman: { H: 25, bw: 10, robe: true, hair: 'hood', c: { skin: '#a8c4b0', skin2: '#84a08c', hair: '#3a2a4a', top: '#4a3a6a', top2: '#32264a', trim: '#8fe6d6', arm: '#4a3a6a', eye: '#8fe6d6' } },   // 佛摩爾薩滿：紫袍兜帽
      lepre: { H: 15, bw: 7, hw: 7, hh: 6, leg: 3, hair: 'tophat', up: 9, armLen: 3, c: { skin: '#f0c8a0', skin2: '#d0a070', hair: '#2f8a3a', top: '#2f8a3a', top2: '#1f6a2a', bot: '#e8e0c8', shoe: '#2a2a2a', trim: GOLD, beard: '#e8782a', arm: '#2f8a3a', eye: INK } },
      // 佛摩爾掠襲者：角盔、皮甲、圓盾
      raider: { H: 25, bw: 10, leg: 6, hair: 'helm', up: 6, c: { skin: '#8fc4b0', skin2: '#6a9a88', hair: '#8a8f98', top: '#5a4a3a', top2: '#3f3226', bot: '#3a4a5a', shoe: '#2a2a30', trim: '#c9a24a', beard: '#2f5a4a', eye: '#ffe07a' },
        back(g) { g.R('#e8e0c0', g.hx - 2, g.ht - 4, 1, 4); g.R('#e8e0c0', g.hx + g.hw, g.ht - 4, 1, 4); },
        ex(g) { g.R('#7a3a2a', g.bl - 3, g.bt + 1, 5, 7); g.R('#5a2a1e', g.bl - 3, g.bt + 7, 5, 1); g.R('#c9a24a', g.bl - 2, g.bt + 3, 3, 3); g.R('#e8e0c0', g.bl - 1, g.bt + 4, 1, 1); } },
      // 墮落德魯伊：白袍兜帽、長白鬚，腰間掛著金鐮
      druid: { H: 26, bw: 9, robe: true, hair: 'hood', beardLen: 5, c: { skin: '#f0d0b0', skin2: '#d0a888', hair: '#eeeadc', top: '#eeeadc', top2: '#c8c2ae', trim: '#6a9a3a', beard: '#d8d8d8', arm: '#eeeadc', eye: '#3a2a1a' },
        ex(g) { g.R(GOLD, g.bl + 1, g.bt + 12, 2, 1); g.R(GOLD, g.bl, g.bt + 13, 1, 2); g.R('#6a9a3a', g.bl, g.gy - 1, g.bw, 1); g.R('#b33a3a', g.bl + g.bw - 3, g.bt + 1, 1, 1); } },
      // 普卡：黑色的小妖，長耳朵、金眼睛，咧著嘴笑
      puca: { H: 19, bw: 8, hw: 8, leg: 4, up: 10, outlineCol: '#6a5a8a', armLen: 4, c: { skin: '#2a2236', skin2: '#1a1424', top: '#6a4a2e', top2: '#4a321e', bot: '#2a2236', shoe: '#1a1424', trim: GOLD, arm: '#2a2236', eye: '#ffd76a' },
        ex(g) { g.R(g.C.skin, g.hx + 1, g.ht - 7, 2, 7); g.R(g.C.skin, g.hx + 5, g.ht - 6, 2, 6); g.R('#6a4a6a', g.hx + 1, g.ht - 6, 1, 4); g.R('#6a4a6a', g.hx + 5, g.ht - 5, 1, 3); g.R('#ffd76a', g.hx + g.hw - 5, g.ht + g.hh - 2, 4, 1); } },
      // 無頭騎士杜拉漢：黑甲、血紅披風、頸口冒著鬼火，手裡提著自己的頭
      dullahan: { H: 19, bw: 11, noHead: true, leg: 7, up: 8, c: { skin: BONE, top: '#2e2840', top2: '#17131f', bot: '#17131f', shoe: '#0c0a12', cloak: '#6a1a2a', trim: '#8a7a9a', arm: '#2e2840' },
        ex(g) { const k = g.f % 2; g.R('#17131f', g.bl + 2, g.bt - 2, g.bw - 4, 2); g.R(FIRE, g.cx - 1, g.bt - 5 - k, 3, 3 + k); g.R('#eaffc8', g.cx, g.bt - 4, 1, 2); g.R('#8a7a9a', g.bl - 1, g.bt, 3, 2); g.R('#8a7a9a', g.bl + g.bw - 2, g.bt, 3, 2); g.R('#6a5a7a', g.cx - 1, g.bt + 3, 3, 3);
          g.R(BONE, g.ax + 2, g.bt + 6, 5, 5); g.R('#bdb59c', g.ax + 2, g.bt + 10, 5, 1); g.R(FIRE, g.ax + 3, g.bt + 8, 1, 1); g.R(FIRE, g.ax + 5, g.bt + 8, 1, 1); g.R(INK, g.ax + 3, g.bt + 10, 3, 1); } },
      // 邪眼巴羅爾：灰紫色的巨人，金冠，臉上一隻平時閉著的巨眼
      balor: { H: 36, bw: 20, hw: 14, hh: 12, leg: 8, up: 7, armLen: 11, belt: 0, c: { skin: '#7a5a6a', skin2: '#5a3f4e', top: '#7a5a6a', top2: '#5a3f4e', bot: '#2a1a22', shoe: '#1a0e14', arm: '#7a5a6a' },
        back(g) { g.R('#5a3f4e', g.bl - 3, g.bt + 1, 3, 12); g.R('#5a3f4e', g.bl - 3, g.bt - 1, 4, 3); },
        ex(g) { g.R(GOLD, g.hx, g.ht - 2, g.hw, 2); for (let i = 1; i < g.hw; i += 4) g.R(GOLD, g.hx + i, g.ht - 5, 1, 3); g.R('#3a2430', g.hx + 2, g.ht + 3, g.hw - 4, 5); g.R(INK, g.hx + 2, g.ht + 5, g.hw - 4, 1); g.R(INK, g.hx + 3, g.ht + g.hh - 3, g.hw - 6, 2); for (let i = 4; i < g.hw - 4; i += 2) g.R(BONE, g.hx + i, g.ht + g.hh - 3, 1, 1);
          g.R('#3a2a1a', g.bl, g.bt + g.bodyH - 5, g.bw, 5); g.R(GOLD, g.cx - 2, g.bt + g.bodyH - 5, 4, 3); g.R('#5a3f4e', g.bl + 4, g.bt + 4, 5, 1); g.R('#5a3f4e', g.bl + 11, g.bt + 4, 5, 1); g.R('#5a3f4e', g.bl + 6, g.bt + 9, 8, 1); g.R(g.C.skin, g.ax + 2, g.bt + 1, 2, 12); g.R(BONE, g.bl + g.bw - 1, g.bt - 2, 2, 2); g.R(BONE, g.bl - 2, g.bt - 3, 2, 2);
          g.meta.eye = [g.hx + (g.hw >> 1) - (g.cw >> 1), g.ch - (g.ht + 5) - 1]; } }
    };
    for (const k in people) { Q[k] = human(people[k]); QW[k] = Q[k].map(mask); QW[k].meta = Q[k].meta; }
  }
  /* 場景擺設：畫在地板上的小東西（不擋路）。r＝0～1 的亂數，用來變化大小與顏色 */
  const DECO = {
    shroom(x, X, Y, r) { x.fillStyle = '#e8e0d0'; x.fillRect(X + 1, Y + 1, 1, 2); x.fillStyle = r < 0.5 ? '#c9a8ff' : r < 0.8 ? '#f0a8e0' : '#9ff5d0'; x.fillRect(X, Y, 3, 1); x.fillRect(X + 1, Y - 1, 1, 1); },
    grass(x, X, Y, r) { x.fillStyle = r < 0.5 ? '#5aa86a' : '#7ac88a'; x.fillRect(X, Y, 1, 3); x.fillRect(X + 2, Y + 1, 1, 2); x.fillRect(X + 4, Y, 1, 3); },
    reed(x, X, Y) { x.fillStyle = '#6a8a4a'; x.fillRect(X, Y - 2, 1, 5); x.fillRect(X + 2, Y, 1, 3); x.fillStyle = '#4a3a22'; x.fillRect(X, Y - 3, 1, 2); },
    puddle(x, X, Y, r) { const w = 8 + (r * 10 | 0), h = 3 + (r * 3 | 0); x.fillStyle = 'rgba(8,26,44,0.8)'; for (let j = 0; j < h; j++) { const hw = Math.round(w / 2 * Math.sin((j + 0.5) / h * Math.PI)); x.fillRect(X - hw, Y + j, hw * 2, 1); } x.fillStyle = 'rgba(190,235,255,0.55)'; x.fillRect(X - (w >> 2), Y + 1, w >> 1, 1); },
    bone(x, X, Y) { x.fillStyle = '#e8e2d0'; x.fillRect(X, Y, 5, 1); x.fillRect(X - 1, Y - 1, 1, 1); x.fillRect(X - 1, Y + 1, 1, 1); x.fillRect(X + 5, Y - 1, 1, 1); x.fillRect(X + 5, Y + 1, 1, 1); },
    skull(x, X, Y) { x.fillStyle = '#e8e2d0'; x.fillRect(X, Y, 5, 4); x.fillRect(X + 1, Y + 4, 3, 1); x.fillStyle = '#1b1420'; x.fillRect(X + 1, Y + 1, 1, 2); x.fillRect(X + 3, Y + 1, 1, 2); },
    coin(x, X, Y, r) { x.fillStyle = '#f2c14a'; for (let i = 0; i < 4; i++) x.fillRect(X + ((i * 5 + r * 7) % 7 | 0), Y + (i * 3) % 4, 2, 1); x.fillStyle = '#fff3c0'; x.fillRect(X + 1, Y, 1, 1); },
    crack(x, X, Y, r) { x.fillStyle = '#ff8a2a'; let cx = X, cy = Y; for (let i = 0; i < 10; i++) { x.fillRect(cx, cy, 1, 1); cx += 1; cy += ((r * 97 + i * 13) % 3 | 0) - 1; } x.fillStyle = '#ffd040'; x.fillRect(X + 4, Y, 1, 1); },
    shell(x, X, Y, r) { x.fillStyle = r < 0.5 ? '#f0d8c8' : '#e8b8c8'; x.fillRect(X, Y + 1, 4, 2); x.fillRect(X + 1, Y, 2, 1); x.fillStyle = '#a88a7a'; x.fillRect(X + 1, Y + 1, 1, 2); x.fillRect(X + 3, Y + 1, 1, 1); },
    star(x, X, Y) { x.fillStyle = '#ff9a4a'; x.fillRect(X + 1, Y, 1, 3); x.fillRect(X, Y + 1, 3, 1); x.fillRect(X - 1, Y + 2, 1, 1); x.fillRect(X + 3, Y + 2, 1, 1); },
    stars(x, X, Y, r) { const pts = [[0, 0], [7 + (r * 6 | 0), -4], [13, 5 - (r * 6 | 0)], [20 + (r * 4 | 0), 1]]; x.strokeStyle = 'rgba(200,180,255,0.3)'; x.lineWidth = 1; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X + p[0] + 0.5, Y + p[1] + 0.5) : x.moveTo(X + 0.5, Y + 0.5)); x.stroke(); for (const p of pts) { x.fillStyle = 'rgba(210,190,255,0.6)'; x.fillRect(X + p[0] - 1, Y + p[1], 3, 1); x.fillRect(X + p[0], Y + p[1] - 1, 1, 3); x.fillStyle = '#ffffff'; x.fillRect(X + p[0], Y + p[1], 1, 1); } },
    thorn(x, X, Y, r) { x.fillStyle = '#3a5a2a'; for (let i = 0; i < 8; i++) x.fillRect(X + i, Y + Math.round(Math.sin(i * 0.9 + r * 6) * 1.5), 1, 1); x.fillStyle = r < 0.4 ? '#d84a6a' : '#7ab04a'; x.fillRect(X + 2, Y - 2, 1, 1); x.fillRect(X + 6, Y + 2, 1, 1); },
    ash(x, X, Y, r) { x.fillStyle = 'rgba(20,14,12,0.5)'; x.fillRect(X, Y + 1, 7, 2); x.fillRect(X + 1, Y, 5, 4); x.fillStyle = 'rgba(190,180,170,0.45)'; x.fillRect(X + 2, Y + 1, 2, 1); if (r < 0.35) { x.fillStyle = '#ff8a3a'; x.fillRect(X + 4, Y + 2, 1, 1); } },
    plank(x, X, Y, r) { const L = 9 + (r * 8 | 0); x.fillStyle = '#2a1c12'; x.fillRect(X, Y, L, 4); x.fillStyle = '#6a4a2e'; x.fillRect(X, Y, L, 3); x.fillStyle = '#8a6640'; x.fillRect(X, Y, L - 3, 1); x.fillStyle = '#2a1c12'; x.fillRect(X + 1, Y + 1, 1, 1); x.fillRect(X + L - 2, Y + 1, 1, 1); },
    frost(x, X, Y, r) { x.fillStyle = 'rgba(230,246,255,0.6)'; const L = 3 + (r * 2 | 0); x.fillRect(X - L, Y, L * 2 + 1, 1); x.fillRect(X, Y - L, 1, L * 2 + 1); for (let i = 1; i < L; i++) { x.fillRect(X - i, Y - i, 1, 1); x.fillRect(X + i, Y - i, 1, 1); x.fillRect(X - i, Y + i, 1, 1); x.fillRect(X + i, Y + i, 1, 1); } },
    rune(x, X, Y, r) { x.fillStyle = 'rgba(216,192,255,0.6)'; x.fillRect(X, Y, 1, 8); for (let i = 0; i < 4; i++) x.fillRect(X - 2 + ((r * 10 + i) % 2 | 0) * 2, Y + 1 + i * 2, 3, 1); }
  };
  /* 場景裡擋路的大件：巨菇、枯樹、珊瑚、水晶、石筍（不指定時用立石） */
  function prop(kind, w, h, pal, seed) {
    if (!kind || kind === 'stone') return null;
    const c = mk(w + 12, h + 6), x = c.getContext('2d'), R = (col, X, Y, W, H) => { x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), Math.max(1, Math.round(W)), Math.max(1, Math.round(H))); }, cx = c.width >> 1, by = c.height - 2, rn = i => { const v = Math.sin(seed * 12.9 + i * 78.2) * 43758.5; return v - Math.floor(v); };
    if (kind === 'shroom') { const sw = Math.max(4, w * 0.3 | 0), ch = Math.max(6, h * 0.42 | 0), cw = w + 8; R('#e8e0d0', cx - sw / 2, by - h + ch - 2, sw, h - ch + 2); R('#c8bea8', cx + sw / 2 - 2, by - h + ch, 2, h - ch); for (let j = 0; j < ch; j++) { const hw = cw / 2 * Math.sin((j + 1) / ch * Math.PI * 0.5); R(j < ch * 0.4 ? '#b48cff' : '#8a6ae0', cx - hw, by - h + j, hw * 2, 1); } for (let i = 0; i < 5; i++) R('#f4e8ff', cx - cw * 0.3 + rn(i) * cw * 0.6, by - h + 3 + rn(i + 9) * (ch - 6), 2, 2); R('#5a3ab0', cx - cw / 2 + 1, by - h + ch - 1, cw - 2, 1); }
    else if (kind === 'tree') { const tw = Math.max(4, w * 0.36 | 0); for (let j = 0; j < h; j++) { const t = j / h, ww = tw * (0.6 + 0.5 * t) + (t > 0.85 ? (t - 0.85) * 30 : 0), lean = Math.sin(seed + j * 0.2) * 1.5; R('#4a3a2a', cx - ww / 2 + lean, by - h + j, ww, 1); R('#6a543c', cx - ww / 2 + lean, by - h + j, ww * 0.3, 1); } for (let i = 0; i < 4; i++) { const y0 = by - h + 3 + i * (h * 0.14), sd = i % 2 ? 1 : -1, L = w * 0.4 + rn(i) * w * 0.3; for (let k = 0; k < L; k++) R('#4a3a2a', cx + sd * k, y0 - k * 0.6, 1, 2); R('#3a2c20', cx + sd * L, y0 - L * 0.6 - 3, 1, 3); } }
    else if (kind === 'coral') { for (let i = -2; i <= 2; i++) { const bh = h * (0.5 + rn(i + 3) * 0.5), bx = cx + i * (w * 0.2), col = i % 2 ? '#e86a7a' : '#f09aa0'; for (let j = 0; j < bh; j++) R(col, bx + Math.sin(seed + i + j * 0.25) * 1.6 - 1, by - j, j > bh * 0.8 ? 2 : 3, 1); R('#ffd0d0', bx - 1, by - bh, 2, 2); } R('#b84a5a', cx - w * 0.45, by - 2, w * 0.9, 3); }
    else if (kind === 'thorn') {                              // 盤成一團的巨大荊棘，開著暗紅的花
      for (let k = 0; k < 4; k++) { const bh = h * (0.7 + rn(k) * 0.3); for (let j = 0; j < bh; j++) { const q = j / bh, X = cx + Math.sin(j * 0.17 + k * 1.7 + seed) * w * 0.42 * (1 - q * 0.35), ww = 4 - q * 2; R(k % 2 ? '#2f4a22' : '#3f6230', X - ww / 2, by - j, ww, 1); if (j % 6 === k) { R('#c8d8a0', X + (k % 2 ? 2 : -3), by - j, 2, 1); } } }
      for (let i = 0; i < 6; i++) { const X = cx + (rn(i + 9) - 0.5) * w, Y = by - h * (0.25 + rn(i + 20) * 0.7); R('#a82a4a', X - 1, Y, 3, 3); R('#f07a90', X, Y, 1, 1); R('#5a8a3a', X - 3, Y + 2, 2, 1); } }
    else if (kind === 'coffin') {                             // 立著的石棺：刻著雙手交疊的王
      const cw = Math.max(14, w * 0.8 | 0), x0 = cx - cw / 2, t0 = by - h; R('#4a4636', x0 - 1, by - 4, cw + 2, 5); R('#8a8468', x0, t0 + 3, cw, h - 5); R('#a8a284', x0, t0 + 3, 3, h - 5); R('#5e5a46', x0 + cw - 3, t0 + 3, 3, h - 5); R('#8a8468', x0 + 2, t0, cw - 4, 3); R('#a8a284', x0 + 2, t0, cw - 4, 1);
      const fy = t0 + 7; R('#c8c0a0', cx - 3, fy, 6, 7); R('#f2c14a', cx - 4, fy - 2, 8, 2); R('#f2c14a', cx - 4, fy - 4, 1, 2); R('#f2c14a', cx - 1, fy - 4, 2, 2); R('#f2c14a', cx + 3, fy - 4, 1, 2); R('#3a3628', cx - 2, fy + 3, 1, 1); R('#3a3628', cx + 1, fy + 3, 1, 1); R('#c8c0a0', cx - 5, fy + 9, 10, h * 0.42); R('#5e5a46', cx - 4, fy + 12, 8, 1); R('#5e5a46', cx - 3, fy + 14, 6, 1); R('#d8e0ea', cx - 0.5, fy + 14, 1, h * 0.3); R('#f2c14a', cx - 2, fy + 15, 4, 1); }
    else if (kind === 'ruin') {                               // 燒剩的屋角：焦黑的柱子、半堵土牆
      const bw = w * 0.9; for (let i = 0; i < bw; i++) { const bh = h * (0.3 + 0.12 * Math.sin(i * 0.5 + seed)) + (rn(i) * 2); R(i % 7 < 1 ? '#3a2e26' : '#6a5a4c', cx - bw / 2 + i, by - bh, 1, bh); R('#8a7866', cx - bw / 2 + i, by - bh, 1, 1); }
      for (const [dx, k] of [[-0.36, 1], [0.05, 0.72], [0.36, 0.88]]) { const X = cx + dx * w, bh = h * k; R('#1e1612', X - 2, by - bh, 5, bh); R('#3e2e24', X - 2, by - bh, 2, bh); R('#ff8a3a', X - 1, by - bh, 1, 2); R('#ffd06a', X + 1, by - bh + 1, 1, 1); } R('#2a1e18', cx - w * 0.42, by - h * 0.8, w * 0.8, 3); R('#4a382c', cx - w * 0.42, by - h * 0.8, w * 0.8, 1); }
    else if (kind === 'brazier') {                            // 鐵火盆：三腳架上燒著炭火
      const bh = h * 0.62; for (const s of [-1, 0, 1]) for (let j = 0; j < bh; j++) R('#2a2428', cx + s * (w * 0.14 + j * 0.0 + (1 - j / bh) * w * 0.2) - 1, by - j, 3, 1); for (let j = 0; j < 9; j++) { const hw = w * 0.48 * Math.cos(j / 9 * 1.1); R(j < 2 ? '#8a7a70' : '#4a4048', cx - hw, by - bh - 8 + j, hw * 2, 1); }
      for (let i = 0; i < w * 0.8; i++) { const fh = 3 + rn(i) * 5 + Math.sin(i / (w * 0.8) * Math.PI) * h * 0.24, X = cx - w * 0.4 + i; R('#d8401a', X, by - bh - 7 - fh, 1, fh); R('#ff8a2a', X, by - bh - 7 - fh * 0.7, 1, fh * 0.7); R('#ffe07a', X, by - bh - 7 - fh * 0.35, 1, fh * 0.35); } }
    else if (kind === 'mast') {                               // 沉船殘骸：斷桅、破帆與船肋
      for (const s of [-1, 1]) for (let j = 0; j < h * 0.55; j++) { const q = j / (h * 0.55), X = cx + s * w * (0.46 - 0.2 * q * q); R('#4a3422', X - 2, by - j, 4, 1); R('#6e5034', X - 2, by - j, 1, 1); }
      R('#3a281a', cx - 2, by - h, 5, h); R('#7a5a3a', cx - 2, by - h, 2, h); R('#5a4028', cx - w * 0.45, by - h * 0.82, w * 0.9, 2); for (let i = 0; i < w * 0.7; i++) { const L = h * (0.22 + 0.12 * Math.sin(i * 0.9 + seed)); R(i % 5 ? '#b8b4a0' : '#98947e', cx - w * 0.35 + i, by - h * 0.82 + 2, 1, L); } for (let j = 0; j < 4; j++) R('#5a9aa8', cx - 3, by - 3 - j * 5, 6, 1); }
    else { const cr = kind === 'crystal', col = cr ? '#b48cff' : pal.stone, hi = cr ? '#f0e0ff' : shade(pal.stone, 0.25), lo = cr ? '#6a4ad0' : shade(pal.stone, -0.35); for (let i = -1; i <= 1; i++) { const sh = h * (i ? 0.55 + rn(i + 2) * 0.2 : 1), sw = w * (i ? 0.3 : 0.46), bx = cx + i * w * 0.3; for (let j = 0; j < sh; j++) { const hw = Math.max(0.5, sw / 2 * (j / sh)); R(col, bx - hw, by - sh + j, hw * 2, 1); R(hi, bx - hw, by - sh + j, hw * 0.5, 1); R(lo, bx + hw * 0.6, by - sh + j, hw * 0.4, 1); } } }
    return outline(c);
  }
  /* 立石：上窄下寬的巨石，左亮右暗，頂上長苔，中間刻一圈螺旋 */
  function glowPx(c, x, y, r, col) { c.globalCompositeOperation = 'lighter'; glow(c, x, y, r, col, 0.5); c.globalCompositeOperation = 'source-over'; }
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
    player: { q: 'cael' }, sluagh: { b: 'skelet', w: 'weapon_rusty_sword' }, hunter: { q: 'hunter', w: 'weapon_bow', aim: true }, bogman: { q: 'bogman' }, fomor: { q: 'fomor', w: 'weapon_mace' },
    banshee: { q: 'banshee', alpha: 0.82, float: 4 }, darkman: { q: 'darkman', w: 'weapon_knife' }, elf: { q: 'elf', w: 'weapon_bow', aim: true }, lepre: { q: 'lepre', coin: true }, raider: { q: 'raider', w: 'weapon_axe' },
    druid: { q: 'druid', w: 'weapon_green_magic_staff' }, balor: { q: 'balor', s: 2, w: 'weapon_big_hammer' }, dullahan: { q: 'dullahan', s: 2, w: 'weapon_knight_sword' }, puca: { q: 'puca' },
    hound: { q: 'hound' }, stag: { q: 'stag' }, bull: { q: 'bull' },
    redcap: { q: 'redcap', w: 'weapon_spear' }, catsith: { q: 'catsith' }, kelpie: { q: 'kelpie' }, ember: { q: 'ember' }, selkie: { q: 'selkie' }, shaman: { q: 'shaman', w: 'weapon_red_magic_staff' }, wisp: { q: 'catsith' }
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
  const sizeOf = e => { const cfg = S[e.kind], s = cfg && cfg.s || 1; if (PB.hasMini(e)) return PB.miniTop(e); if (PB.kinds[e.kind]) return PB.top(e) - (e.mounted ? 34 : 0); if (e.kind === 'crom') return 46; if (e.kind === 'ogham') return 30; if (e.kind === 'wisp') return 16; if (cfg && cfg.q) return (Q[cfg.q][0].height - 4) * s; const r = cfg ? rectOf(cfg, false, 0, false) : [0, 0, 16, 16]; return r[3] * s; };
  PX.top = e => (sizeOf(e) + (e.mounted ? 34 : 0) + (S[e.kind] && S[e.kind].float || 0)) / K * (e.mini && !PB.hasMini(e) ? 2 : e.elite && !e.mini ? 1.25 : 1) + 4;

  /* 畫一個敵人（或死亡殘影）；回傳畫的內容供死亡時重播 */
  function drawEnemy(c, e, t, ghost) {
    const cfg = S[e.kind] || S.sluagh, a = scrAng(e.facing), flip = Math.cos(a) < 0, sp = e.state === 'spawn', wu = e.anim === 'windup', stk = e.anim === 'strike';
    const ho = ghost ? [0, 0] : hitOff(e); let [x, y] = P2(e.x + ho[0], e.y + ho[1]); const s = (cfg.s || 1) * (e.mini ? 2 : 1), k = sp ? clamp(1 - e.st / (e.boss ? 1.5 : 0.75), 0.05, 1) : 1, fl = e.flash > 0 || ghost;
    const al = (ghost ? ghost.a : e.alpha) * (cfg.alpha || 1) * (sp ? Math.min(1, k * 2) : 1); if (wu) x += Math.round(Math.sin(t * 46));
    const lift = (cfg.float ? cfg.float + Math.round(Math.sin(t * 2.4 + e.t) * 1.5) : 0) + Math.round((ghost ? ghost.z || 0 : jumpK(e)) * 14), sq = ghost ? ghost.sq : 1;
    if (!ghost && e.trail) e.trail.forEach((p, i) => drawEnemy(c, Object.assign(Object.create(e), { x: p.x, y: p.y, facing: p.facing, trail: null }), t, { a: 0.1 + i * 0.05, sq: 1, z: p.z }));   // 衝刺／跳躍的殘影
    if (!sp && !ghost) shadow(c, x, y, Math.max(3, e.r * K * (PB.kinds[e.kind] || PB.hasMini(e) ? 1.25 : 0.9) * (1 - jumpK(e) * 0.45)));
    let squash = 1; if (!ghost && e.jump) { const q = (e.t - e.jump.t0) / e.jump.dur; squash = q < 0.3 ? 1.16 : q > 0.78 ? 1.06 : 1; } else if (!ghost && e.landT && G.t - e.landT < 0.14) squash = 0.8;   // 起跳拉長、落地壓扁
    const lean = !ghost && e.dashing ? (flip ? -0.22 : 0.22) : 0, warp = (squash !== 1 || lean) && e.kind !== 'wisp' && e.kind !== 'ogham' && e.steedT === undefined;   // 衝刺時身體往前傾
    if (warp) { c.save(); c.transform(1 / Math.sqrt(squash), 0, -lean, squash, x - x / Math.sqrt(squash) + lean * y, y - squash * y); }
    if (e.mini && e.mini.id === 'mimic') {                   // 寶箱怪：放大的寶箱怪貼圖，跳起來時嘴巴張開
      const f = e.anim || e.moving || e.jump ? Math.floor(t * 10) % 3 : 0, r = T['chest_mimic_open_anim_f' + f]; if (r) { c.globalAlpha = al; c.save(); c.translate(x, y - lift); if (flip) c.scale(-1, 1); c.drawImage(img, r[0], r[1], r[2], r[3], -16, -30, 32, 32); if (fl) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7 * al; c.drawImage(img, r[0], r[1], r[2], r[3], -16, -30, 32, 32); } c.restore(); c.globalAlpha = 1; }
      if (warp) c.restore(); return;
    }
    if (e.golden && !ghost) glowPx(c, x, y - 8, 14, '#ffd76a');   // 黃金拉布列康發著金光
    if (PB.hasMini(e)) { PB.drawMini(c, e, t, x, y, flip, fl, al, k, ghost); if (warp) c.restore(); return; }   // 菁英小首領：專屬造型
    if (PB.kinds[e.kind]) { PB.draw(c, e, t, x, y, flip, fl, al, k, ghost); if (warp) c.restore(); return; }   // 首領：原尺寸逐格繪製（pxboss.js）
    if (e.kind === 'wisp') {                               // 鬼火：一團飄著的冷光，膨脹要炸時轉紅
      const by = y - 9 - Math.round(Math.sin(t * 3 + (e.t || 0)) * 2), r = 3 + (wu ? 1 + (Math.floor(t * 14) & 1) : 0), col = fl ? '#ffffff' : wu ? '#ff8a6a' : '#9ff5ff'; c.globalAlpha = al;
      c.fillStyle = OUT; c.fillRect(x - r - 1, by - r + 1, r * 2 + 3, r * 2 - 1); c.fillRect(x - r + 1, by - r - 1, r * 2 - 1, r * 2 + 3); c.fillStyle = col; c.fillRect(x - r, by - r + 1, r * 2 + 1, r * 2 - 1); c.fillRect(x - r + 1, by - r, r * 2 - 1, r * 2 + 1);
      c.fillStyle = '#ffffff'; c.fillRect(x - 1, by - 1, 3, 3); c.fillStyle = col; c.fillRect(x - 1 + (Math.floor(t * 9) % 3), by - r - 3, 1, 2); c.fillStyle = OUT; c.fillRect(x - 2, by, 1, 1); c.fillRect(x + 2, by, 1, 1); c.globalAlpha = 1; return;
    }
    if (e.kind === 'ogham') { c.globalAlpha = al; const by = y - 2 - Math.round(Math.sin(t * 2 + e.t) * 1.2); c.fillStyle = OUT; c.fillRect(x - 6, by - 25, 12, 26); c.fillStyle = fl ? '#fff' : '#76828a'; c.fillRect(x - 5, by - 24, 10, 24); c.fillStyle = fl ? '#fff' : '#9aa6ae'; c.fillRect(x - 5, by - 24, 3, 24); c.fillStyle = wu ? '#ff5a4a' : '#7df0c0'; for (let i = 0; i < 5; i++) c.fillRect(x - (i % 2 ? 3 : 1), by - 21 + i * 4, i % 3 === 1 ? 5 : 3, 1); c.fillRect(x - 1, by - 31 - (wu ? 1 : 0), 3, 3); c.globalAlpha = 1; return; }
    const isQ = !!cfg.q, fi = (e.moving || (stk && !cfg.aim) ? 2 : 0) + Math.floor((t + (e.t || 0)) * (stk ? 14 : e.moving ? 9 : 2.5)) % 2, src = isQ ? (fl ? QW : Q)[cfg.q][fi] : fl ? white : img;
    const r = isQ ? [0, 0, src.width, src.height] : rectOf(cfg, e.moving || stk, t + e.t, e.anim === 'hurt'), meta = isQ && Q[cfg.q].meta || { leg: 5, hand: [5, 5] }, dir = flip ? -1 : 1, wrot = cfg.aim ? a + Math.PI / 2 - dir * 0.2 : dir * (wu ? -1.3 : stk ? 1.7 : 0.5);
    if (e.steedT !== undefined) {                          // 杜拉漢的戰馬：先從地裡升起，再載著主人
      const run = e.mounted && (e.moving || e.mode === 'dir'), fs = fl && e.mounted ? QW.steed : Q.steed, f = fs[(run ? 2 : 0) + Math.floor(t * (run ? 12 : 2.5)) % 2], rise = clamp((G.t - (e._s0 || (e._s0 = G.t))) / 1.1, 0.05, 1);
      if (e.mounted) { const ry = y - 26 - (run ? Math.floor(t * 12) % 2 : 0); blit(c, src, [r[0], r[1], r[2], r[3] - meta.leg - 1], x, ry, s, flip, al, 1); blit(c, f, [0, 0, f.width, f.height], x, y, 2, flip, al, 1); if (cfg.w) weapon(c, cfg.w, x + dir * meta.hand[0] * s, ry + (meta.leg - meta.hand[1]) * s, wrot, s); return; }
      const [hx, hy] = P2(e.sx, e.sy); shadow(c, hx, hy, 14); blit(c, f, [0, 0, f.width, f.height], hx, hy, 2, flip, 1, rise);
    }
    blit(c, src, [r[0], r[1], r[2], Math.round(r[3] * sq)], x, y - lift + (wu && isQ ? 1 : 0), s, flip, al, k);
    const archer = cfg.w === 'weapon_bow';
    if (archer && k >= 1 && !ghost) { const pull = wu && e.drawDur ? clamp((G.t - e.drawT0) / (e.drawDur * 0.85), 0, 1) : 0, rel = e.relT !== undefined ? G.t - e.relT : 9; bowPx(c, x + dir * (meta.hand[0] + 2) * s, y - meta.hand[1] * s - lift - 1 + (rel < 0.1 ? 0 : 0), a + (rel < 0.12 ? -dir * 0.08 : 0), pull, rel, fl); }
    else if (cfg.w && k >= 1 && !ghost) weapon(c, cfg.w, x + dir * meta.hand[0] * s, y - meta.hand[1] * s - lift, wrot, s);
    if (warp) c.restore();
    if (cfg.coin && !ghost) { const cr = fr('coin_anim', Math.floor(t * 8) % 4); c.drawImage(img, cr[0], cr[1], cr[2], cr[3], x - 3, y - r[3] - 6 - Math.round(Math.sin(t * 5)), cr[2], cr[3]); }
    if (meta.eye && !ghost && k >= 1 && (wu || e.lasers || e.phase)) {   // 巴羅爾的邪眼睜開
      const z = s * 2, ex = x + dir * meta.eye[0] * s, ey = y - meta.eye[1] * s; c.fillStyle = INKC; c.fillRect(ex - z * 2.5 - 1, ey - z - 1, z * 5 + 2, z * 2 + 2); c.fillStyle = e.lasers ? '#fff8d8' : '#ffd0a0'; c.fillRect(ex - z * 2.5, ey - z, z * 5, z * 2); c.fillStyle = e.lasers ? '#ffffff' : '#ff3a0a'; c.fillRect(ex - z, ey - z, z * 2, z * 2); c.fillStyle = INKC; c.fillRect(ex - z / 2, ey - z / 2, z, z);
    }
  }
  function drawCrom(c, e, t) { PB.crom(c, e, t, P2, shadow); }
  /* 隨機事件的道具（像素）：許願井、仙女環、寶箱、奧格姆石碑、血誓祭壇 */
  /* ---------- 機關 ---------- */
  function ellPatch(h) {                                     // 淺水與薄冰：先畫好一片，之後只補反光
    const w = Math.round(h.rx * 2 * K), hh = Math.round(h.ry * 2 * K), cv = mk(w + 4, hh + 4), x = cv.getContext('2d'), ice = h.k === 'ice', cols = ice ? ['#d8f0ff', '#9cc8ec', '#b8dcf6'] : G.room.scene.name === '泥炭沼地' ? ['#6a7230', '#3a401a', '#4a5222'] : ['#5aa8b8', '#1c4a5e', '#2a667a'];
    for (let Y = 0; Y < hh + 4; Y++) for (let X = 0; X < w + 4; X++) { const dx = (X - w / 2 - 2) / (w / 2), dy = (Y - hh / 2 - 2) / (hh / 2), an = Math.atan2(dy, dx), d = (h.rx > h.ry * 3 ? Math.pow(Math.pow(Math.abs(dx), 6) + Math.pow(Math.abs(dy), 6), 1 / 6) + Math.sin(X * 0.35 + h.s) * 0.04 : Math.hypot(dx, dy)) + Math.sin(an * 3 + h.s) * 0.05 + Math.sin(an * 7 + h.s * 2) * 0.03; if (d > 1) continue; x.globalAlpha = ice ? 0.62 : 0.72; x.fillStyle = d > 0.92 ? cols[0] : d > 0.8 ? cols[1] : cols[2]; x.fillRect(X, Y, 1, 1); }
    if (ice) { x.globalAlpha = 0.7; x.fillStyle = '#ffffff'; for (let i = 0; i < w * hh / 160; i++) { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * 0.72, X = w / 2 + Math.cos(a) * q * w / 2, Y = hh / 2 + Math.sin(a) * q * hh / 2, L = 3 + Math.random() * 5; for (let j = 0; j < L; j++) x.fillRect(X + j | 0, Y - j * 0.6 | 0, 1, 1); } }
    return cv;
  }
  function hazGround(c, t) {
    const room = G.room; if (!room.haz) return; const on = room.hzOn === undefined ? 1 : room.hzOn;
    for (const h of room.haz) {
      if (h.k === 'water' || h.k === 'ice') { if (!h.cv) h.cv = ellPatch(h); const [x, y] = P2(h.x, h.y); c.drawImage(h.cv, x - (h.cv.width >> 1), y - (h.cv.height >> 1)); if (h.k === 'water') { c.fillStyle = 'rgba(230,250,255,0.55)'; for (let i = 0; i < 7; i++) { const k = Math.sin(t * 1.3 + i * 2.1 + h.s), a = i * 2.4; if (k > 0) c.fillRect(Math.round(x + Math.cos(a) * h.rx * K * 0.6), Math.round(y + Math.sin(a) * h.ry * K * 0.6), 2 + Math.round(k * 4), 1); } } }
      else if (h.k === 'spike') { const st = room.cleared && !room.special || on < 0.5 ? 0 : spikeState(h), cy = ((room.hzT || 0) + h.ph) % HAZ_SPIKE.per, f = st === 0 ? 0 : st === 1 ? (Math.sin(t * 26) > 0 ? 1 : 0) : cy - HAZ_SPIKE.up < 0.06 ? 2 : HAZ_SPIKE.per - cy < 0.1 ? 1 : 3, r = T['floor_spikes_anim_f' + f];
        for (let X = h.x; X < h.x + h.w - 1; X += 45) for (let Y = h.y; Y < h.y + h.h - 1; Y += 45) { const [x, y] = P2(X, Y); c.drawImage(img, r[0], r[1], r[2], r[3], x, y, 16, 16); if (st === 1) { c.fillStyle = 'rgba(255,90,70,0.22)'; c.fillRect(x, y, 16, 16); } }
        if (st === 1) { const [x, y] = P2(h.x, h.y); c.strokeStyle = 'rgba(255,110,90,0.8)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, h.w / 45 * 16 - 1, h.h / 45 * 16 - 1); } }
      else if (h.k === 'geyser') { const [x, y] = P2(h.x, h.y), st = on < 0.5 ? 0 : geyState(h), cy = ((room.hzT || 0) + h.ph) % HAZ_GEY.per;
        c.fillStyle = OUT; c.beginPath(); c.ellipse(x, y, 9, 6, 0, 0, TAU); c.fill(); c.fillStyle = '#5a5a62'; c.beginPath(); c.ellipse(x, y, 8, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#14100e'; c.beginPath(); c.ellipse(x, y, 5, 3, 0, 0, TAU); c.fill(); c.fillStyle = h.col; c.fillRect(x - 2, y, 4, 1);
        if (st === 1) { const k = (cy - HAZ_GEY.warn) / (HAZ_GEY.up - HAZ_GEY.warn), R0 = HAZ_GEY.r * K; c.fillStyle = 'rgba(255,90,60,' + (0.1 + 0.2 * k) + ')'; c.beginPath(); c.arc(x, y, R0 * k, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,120,90,0.9)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, R0, 0, TAU); c.stroke(); c.fillStyle = h.col; for (let i = 0; i < 5; i++) { const q = (t * 2.4 + i * 0.2) % 1; c.fillRect(Math.round(x + Math.sin(i * 2.2) * 5), Math.round(y - q * 9), 2, 2); } } }
    }
  }
  function hazTall(c, t, list) {                             // 會和角色前後遮擋的部分：荊棘、噴柱、旋轉的火球
    const room = G.room; if (!room.haz) return; const on = room.hzOn === undefined ? 1 : room.hzOn;
    for (const h of room.haz) {
      if (h.k === 'bramble' && !h.cut) list.push({ y: h.y - 6, f: () => { const [x, y] = P2(h.x, h.y), R = (col, X, Y, w, q) => { c.fillStyle = col; c.fillRect(Math.round(X), Math.round(Y), w, q); }; for (let k = 0; k < 3; k++) for (let i = -7; i <= 7; i++) { const X = x + i, Y = y - 3 - k * 3 + Math.sin(i * 0.8 + k * 2 + h.s * 9) * 2.4 + i * i * 0.05; R(OUT, X, Y + 1, 1, 2); R(k === 1 ? '#6a9a44' : '#456e30', X, Y, 1, 2); if ((i + k * 2 + 9) % 5 === 0) R('#d8e8b0', X, Y - 2, 1, 2); } R(h.s < 0.5 ? '#d83a5a' : '#b87ae0', x - 3 + h.s * 6, y - 10, 2, 2); } });
      else if (h.k === 'geyser' && on > 0.5 && geyState(h) === 2) list.push({ y: h.y + 4, f: () => { const [x, y] = P2(h.x, h.y), q = (((room.hzT || 0) + h.ph) % HAZ_GEY.per - HAZ_GEY.up) / (HAZ_GEY.per - HAZ_GEY.up), H = Math.sin(Math.min(1, q * 1.6) * Math.PI * 0.62) * 44; glowPx(c, x, y - 12, 26, h.col); for (let j = 0; j < H; j++) { const w = 6 + (j > H - 9 ? (j - H + 9) * 1.1 : 0) + Math.sin(j * 0.7 - t * 30) * 1.6; c.fillStyle = h.col; c.fillRect(Math.round(x - w), y - j, Math.round(w * 2), 1); c.fillStyle = '#fff6dc'; c.fillRect(Math.round(x - w * 0.4), y - j, Math.max(1, Math.round(w * 0.8)), 1); } } });
      else if (h.k === 'bar' && on > 0.05) for (let a = 0; a < h.arms; a++) for (let i = 0; i < h.n; i++) { const q = (54 + i * 34) * h.len * on, an = h.ang + a * TAU / h.arms, X = h.x + Math.cos(an) * q, Y = h.y + Math.sin(an) * q; if (h.len < 0.15) continue; list.push({ y: Y, f: () => { const [x, y] = P2(X, Y, 14), r = 4 + (Math.sin(t * 14 + i * 1.7) > 0 ? 1 : 0); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x - 3, y + 5, 6, 2); glowPx(c, x, y, 10, h.col); c.fillStyle = OUT; c.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2); c.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2); c.fillStyle = h.col; c.fillRect(x - r + 1, y - r + 1, r * 2 - 2, r * 2 - 2); c.fillStyle = '#fff6dc'; c.fillRect(x - 1, y - 1, 3, 2); } }); }
    }
  }
  function propPx(c, o, x, y, t) {
    const R = (col, X, Y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(X), Math.round(Y), w, h); }, tl = (n, X, Y) => { const r = T[n]; if (r) c.drawImage(img, r[0], r[1], r[2], r[3], Math.round(X), Math.round(Y), r[2], r[3]); };
    if (o.kind === 'wishwell') {
      shadow(c, x, y, 13);
      R(OUT, x - 12, y - 10, 24, 11); R('#7a8088', x - 11, y - 9, 22, 9); for (let i = 0; i < 5; i++) R(i % 2 ? '#5a6068' : '#9aa0a8', x - 11 + i * 4 + 1, y - 9 + (i % 2), 3, 1); R('#5a6068', x - 11, y - 2, 22, 1);   // 石砌井身
      R(OUT, x - 10, y - 13, 20, 4); R(o.used ? '#1c3a48' : '#2fa8c8', x - 9, y - 12, 18, 2); if (!o.used) R('#bff4ff', x - 4 + Math.round(Math.sin(t * 3) * 3), y - 12, 2, 1);   // 水面
      R(OUT, x - 12, y - 30, 3, 20); R(OUT, x + 9, y - 30, 3, 20); R('#6a4428', x - 11, y - 29, 1, 18); R('#6a4428', x + 10, y - 29, 1, 18);   // 木柱
      R(OUT, x - 15, y - 34, 30, 5); R('#8a3a2a', x - 14, y - 33, 28, 3); R('#b85a3a', x - 14, y - 33, 28, 1);   // 屋頂
      R('#c8a878', x, y - 29, 1, 9); R(OUT, x - 2, y - 21, 5, 4); R('#7a5232', x - 1, y - 20, 3, 2);   // 繩子與水桶
      if (!o.used) glowPx(c, x, y - 12, 10, '#8fe0ff');
    } else if (o.kind === 'ring') {
      const n = 10, rx = Math.round(o.r * K * 1.1), ry = Math.round(o.r * K * 0.7);
      if (!o.used) { glowPx(c, x, y - 2, rx, '#f0b8ff'); for (let i = 0; i < 4; i++) { const a = t * 1.3 + i * 1.6; R('#ffe8ff', x + Math.cos(a) * rx * 0.6, y - 4 + Math.sin(a * 1.3) * ry * 0.5 - (Math.sin(t * 3 + i) + 1) * 3, 1, 1); } }
      for (let i = 0; i < n; i++) { const a = i / n * TAU, mx = x + Math.cos(a) * rx, my = y + Math.sin(a) * ry; R(OUT, mx - 2, my - 5, 5, 6); R('#e8e0d0', mx - 1, my - 2, 2, 3); R(i % 3 ? '#c83a3a' : '#e8a040', mx - 2, my - 5, 5, 3); R('#ffffff', mx - 1, my - 4, 1, 1); }   // 一圈蘑菇
    } else if (o.kind === 'chest') {
      shadow(c, x, y, 9); const k = o.open ? Math.min(2, Math.floor((G.t - o.open) * 10)) : 0;
      tl(o.open ? (k < 2 ? 'chest_full_open_anim_f' + k : 'chest_empty_open_anim_f2') : 'chest_full_open_anim_f0', x - 8, y - 15);
      if (!o.used) { glowPx(c, x, y - 8, 9, '#ffd76a'); if (Math.sin(t * 4) > 0.6) R('#ffffff', x + 5, y - 15, 1, 1); }
    } else if (o.kind === 'riddle') {
      shadow(c, x, y, 7); R(OUT, x - 6, y - 28, 12, 29); R('#8a9098', x - 5, y - 27, 10, 27); R('#a8b0b8', x - 5, y - 27, 3, 27); R('#6a7078', x + 3, y - 27, 2, 27); R('#8a9098', x - 4, y - 29, 8, 2);
      const lit = !o.used ? '#8ad0ff' : '#4a6a8a'; for (let i = 0; i < 6; i++) R(lit, x + (i % 2 ? 1 : -3), y - 24 + i * 4, i % 3 === 2 ? 4 : 2, 1); R(lit, x - 1, y - 26, 1, 24);   // 奧格姆刻痕
      if (o.cracked) { R(OUT, x - 2, y - 20, 1, 6); R(OUT, x - 1, y - 14, 1, 5); R(OUT, x, y - 9, 1, 4); }
      if (!o.used) glowPx(c, x, y - 14, 10, '#8ad0ff');
    } else if (o.kind === 'altar') {
      shadow(c, x, y, 13); R(OUT, x - 13, y - 13, 26, 14); R('#5a5258', x - 12, y - 12, 24, 12); R('#7a7078', x - 12, y - 12, 24, 2); R(OUT, x - 9, y - 4, 4, 5); R(OUT, x + 5, y - 4, 4, 5);   // 石桌
      for (let i = 0; i < 4; i++) R(o.lit ? '#ff4a4a' : '#8a2a2a', x - 9 + i * 6, y - 9, 3, 1);
      R(OUT, x - 4, y - 16, 8, 4); R('#6a1a1a', x - 3, y - 15, 6, 2); R(o.lit ? '#ff2a2a' : '#a01818', x - 2, y - 15, 4, 1);   // 血碗
      for (const sx of [-11, 10]) { R('#e8e0c8', x + sx, y - 17, 2, 4); R('#ffd76a', x + sx, y - 19 - (Math.sin(t * 9 + sx) > 0 ? 1 : 0), 2, 2); }   // 蠟燭
      if (!o.used || o.lit) glowPx(c, x, y - 12, 12, '#ff4a4a');
    } else if (o.kind === 'pedestal') {                       // 獎勵台：石座上浮著獎勵的圖示
      const col = rewardColor(o.reward), on = !o.used; shadow(c, x, y, 11); R(OUT, x - 10, y - 12, 20, 13); R('#6a7078', x - 9, y - 11, 18, 11); R('#9aa0a8', x - 9, y - 11, 18, 3); R('#4a5058', x + 6, y - 8, 3, 8); R(on ? col : '#4a5058', x - 5, y - 6, 10, 1); R(on ? col : '#4a5058', x - 1, y - 7, 2, 4);
      if (on) { const f = Math.round(Math.sin(t * 2.4 + o.x) * 2); glowPx(c, x, y - 24 + f, 15, col); c.fillStyle = 'rgba(8,5,14,0.8)'; c.beginPath(); c.arc(x, y - 24 + f, 9, 0, TAU); c.fill(); }
    } else if (o.kind === 'riftgate') {                       // 仙丘裂隙：地面裂開的一道光
      const w = 5 + Math.round(Math.sin(t * 3) * 1), hh = 30; shadow(c, x, y, 12); glowPx(c, x, y - 14, 24, '#c9a8ff'); for (let j = 0; j < hh; j++) { const q = j / hh, hw = Math.max(1, w * Math.sin(Math.PI * (0.12 + q * 0.88)) + Math.sin(j * 0.8 + t * 6) * 0.8); R('#5a3aa0', x - hw - 1, y - j, hw * 2 + 2, 1); R('#c9a8ff', x - hw, y - j, hw * 2, 1); R('#ffffff', x - hw * 0.4, y - j, Math.max(1, hw * 0.8), 1); }
      for (let i = 0; i < 6; i++) { const k = (t * 0.5 + i * 0.17) % 1; R(i % 2 ? '#f0d8ff' : '#9ff5d0', x + Math.sin(i * 2.3 + t) * 12, y - k * 34, 1, 1); }
    } else if (o.kind === 'trialstone') {                     // 英雄之石：高大的立石，刻著三曲旋紋；試煉中脈動，結束後黯淡
      const tr = G.room && G.room.trial, T = TRIALS[tr ? tr.kind : o.trial], st = tr ? tr.state : 'idle', on = st !== 'done', pulse = st === 'run' ? 0.5 + 0.5 * Math.sin(t * 8) : 0.5 + 0.5 * Math.sin(t * 2.2);
      const col = st === 'done' && !tr.ok ? '#6a7078' : T.color;
      shadow(c, x, y, 14); R(OUT, x - 10, y - 3, 20, 5); R('#4a4e56', x - 9, y - 2, 18, 3);   // 底座
      R(OUT, x - 8, y - 46, 16, 45); R(OUT, x - 6, y - 49, 12, 4); R('#7a8088', x - 7, y - 45, 14, 43); R('#7a8088', x - 5, y - 48, 10, 4);   // 石身（上窄下寬）
      R('#9aa0a8', x - 7, y - 45, 4, 43); R('#5a6068', x + 4, y - 45, 3, 43); R('#5a6068', x - 2, y - 12, 1, 6); R('#5a6068', x + 1, y - 30, 1, 5);
      R('#4e7a4a', x - 7, y - 6, 5, 4); R('#4e7a4a', x + 3, y - 4, 4, 2);   // 青苔
      const g = on ? col : '#4a5058', sp = [[0, -32], [-3, -30], [-3, -27], [0, -25], [3, -27], [3, -30], [0, -36], [-4, -36], [-6, -33], [4, -22], [6, -19], [2, -18], [-4, -22], [-6, -19], [-2, -18]];   // 三曲旋紋
      for (const [dx, dy] of sp) R(g, x + dx, y + dy, 2, 2);
      for (let i = 0; i < 4; i++) R(g, x - 1, y - 14 + i * 2, 2, 1);   // 奧格姆刻痕
      if (on) { c.globalAlpha = 0.55 + 0.45 * pulse; glowPx(c, x, y - 28, 14 + pulse * (st === 'run' ? 10 : 4), col); c.globalAlpha = 1; }
      if (st === 'run') for (let i = 0; i < 3; i++) { const a = t * 2.4 + i * 2.1, rr = 16 + 3 * Math.sin(t * 5 + i); R(col, x + Math.cos(a) * rr, y - 28 + Math.sin(a) * rr * 0.6, 2, 2); }
      if (st === 'idle' && Math.sin(t * 3) > 0.7) R('#ffffff', x + 4, y - 40, 1, 1);
    }
  }
  /* 弓：逐格點出來（不旋轉貼圖，保持像素銳利）。pull＝拉弓程度 0→1，rel＝放箭後經過的秒數（弦會抖） */
  function bowPx(c, x, y, ang, pull, rel, fl) {
    const cs = Math.cos(ang), sn = Math.sin(ang), pts = [], put = (lx, ly, col) => pts.push([Math.round(x + lx * cs - ly * sn), Math.round(y + lx * sn + ly * cs), col]);
    const L = 7.5 - pull, tip = -3 - pull * 3.4, back = rel < 0.18 ? Math.sin(rel * 70) * (1 - rel / 0.18) * 1.6 : 0, nock = pull > 0.02 ? 1.5 + pull * 9 : 0;
    const W1 = fl ? '#ffffff' : '#7a4a22', W2 = fl ? '#ffffff' : '#c08a4a', ST = fl ? '#ffffff' : '#ece4cc';
    for (let i = -L; i <= L; i += 0.5) { const q = i / L; put(tip * q * q + 1, i, Math.abs(i) < 2 ? '#3a2414' : Math.abs(i) > L - 1.5 ? W2 : W1); }   // 弓臂：拉得越滿，兩端彎得越回來
    const mid = (pull > 0.02 ? -nock : tip + 1) + back;   // 弦的中點：沒拉時是直的，拉開時被拉到後面
    for (const sd of [-1, 1]) for (let s = 0; s <= 1; s += 0.08) { const sx = tip + 1 + (mid - tip - 1) * s, sy = sd * L * (1 - s); put(sx, sy, ST); }   // 弦：從兩端拉到拉弦點
    if (pull > 0.02) { for (let s = -nock; s <= 7; s += 0.5) put(s, 0, s > 5.5 ? '#d8e0e8' : s < -nock + 2 ? '#c84a3a' : '#c8a878'); put(7, -1, '#d8e0e8'); put(7, 1, '#d8e0e8'); put(-nock + 0.5, -1, '#c84a3a'); put(-nock + 0.5, 1, '#c84a3a'); put(-nock - 1, 0, '#f2c9a0'); }   // 搭在弦上的箭、拉弦的手
    c.fillStyle = OUT; for (const [px, py] of pts) c.fillRect(px - 1, py - 1, 3, 3);
    for (const [px, py, col] of pts) { c.fillStyle = col; c.fillRect(px, py, 1, 1); }
  }
  /* 主角：每一招連段各有自己的動作。k＝這一下的進度（0→1），e＝緩動後的進度 */
  const ease = q => q * q * (3 - 2 * q), out = q => 1 - (1 - q) * (1 - q), pulse = (q, a, b) => q < a || q > b ? 0 : Math.sin((q - a) / (b - a) * Math.PI);
  const angLerp = (a0, a1, q) => a0 + Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) * q;
  function swordRot(mv, a, k, e, flip, dir) {               // 劍的角度（0＝劍尖朝上；a + π/2＝劍尖朝出手方向）
    const f = a + Math.PI / 2;
    if (mv === 'smash') return k < 0.36 ? angLerp(flip ? -0.6 : 0.6, flip ? 0.5 : -0.5, out(k / 0.36)) : angLerp(flip ? 0.5 : -0.5, f + (flip ? -0.5 : 0.5), ease(Math.min(1, (k - 0.36) / 0.22)));   // 先舉過頭，再一口氣劈下來
    if (mv === 'spc') return f + k * TAU * (dir || 1);                                                         // 特技：轉一整圈
    if (mv === 'back') return f + lerp(1.8, -1.9, out(k));                                                     // 反手：從另一邊掃回來
    return f + lerp(-2.0, 1.4, out(k)) * (dir || 1);                                                          // 斜斬
  }
  function drawPlayer(c, P, t) {
    const [x0, y0] = P2(P.x, P.y), a = scrAng(P.aim), flip = Math.cos(a) < 0, k = P.swingT > 0 ? 1 - P.swingT : -1, e = k >= 0 ? ease(k) : 0, W = P.weapon, sg = Math.sin(Math.max(0, k) * Math.PI), mv = k >= 0 ? P.move : '';
    const fs = Q.cael, spr = fs[(P.moving ? 2 : 0) + Math.floor(t * (P.moving ? 10 : 2.5)) % 2];
    if (P.dead) { c.save(); c.translate(x0, y0 - 4); c.rotate(flip ? -Math.PI / 2 : Math.PI / 2); c.drawImage(fs[0], -(fs[0].width >> 1), -fs[0].height + 6); c.restore(); return; }
    shadow(c, x0, y0, 6);
    // 身體：出手時往前壓、重招先跳起再落地
    const fx = Math.cos(a), fy = Math.sin(a); let lean = k >= 0 ? sg * (mv === 'smash' || mv === 'palm' ? 3 : 2) : 0, hop = 0;
    if (mv === 'smash') hop = k < 0.36 ? out(k / 0.36) * 6 : Math.max(0, 6 * (1 - (k - 0.36) / 0.12));
    if (mv === 'upper') hop = pulse(k, 0.1, 0.7) * 3;
    const x = Math.round(x0 + fx * lean), y = Math.round(y0 + fy * lean * 0.5 - hop);
    const al = P.inv > 0 && P.dashT <= 0 && Math.sin(t * 40) > 0 ? 0.45 : 1, r = [0, 0, spr.width, spr.height], hx = x + (flip ? -5 : 5), hy = y - 9, back = Math.sin(a) < -0.3;
    const fist = (px, py, alpha) => { c.globalAlpha = alpha; c.fillStyle = OUT; c.fillRect(Math.round(px) - 2, Math.round(py) - 3, 5, 5); c.fillStyle = '#eef3fa'; c.fillRect(Math.round(px) - 1, Math.round(py) - 2, 3, 3); c.globalAlpha = 1; };
    const fistAt = (hand, q) => {                            // 拳頭的位置：hand＝-1 左手、1 右手、0 雙手；q＝這一招的進度
      const sx = -fy, sy = fx, cx = x, cy = y - 9, side = hand || 1;
      let f = 4, sd = 4 * side, up = 0;
      if (mv === 'jabL' || mv === 'jabR') { f += 14 * out(pulse(q, 0, 0.75)); sd = 2 * side; }
      else if (mv === 'hook') { const th = lerp(1.4, -0.2, out(Math.min(1, q * 1.4))), R = 9 * pulse(q, 0, 0.95) + 4; f = Math.cos(th) * R + 2; sd = Math.sin(th) * R * side; }
      else if (mv === 'upper') { f += 7 * pulse(q, 0, 0.9); up = 10 * out(pulse(q, 0.05, 0.9)); sd = side; }
      else if (mv === 'palm' || mv === 'spc') { f += 16 * out(pulse(q, 0.25, 1)); sd = 3 * (hand ? side : 1); }
      return [cx + fx * f + sx * sd, cy + fy * f * 0.6 + sy * sd * 0.6 - up];
    };
    const wp = () => {
      if (W === 'sword') {
        const dir = P.swingDir || 1, rot = k >= 0 ? swordRot(mv, a, k, e, flip, dir) : flip ? -0.6 : 0.6;
        if (k >= 0 && k < 0.85) for (const lag of [0.16, 0.08]) { c.globalAlpha = 0.28 + (0.16 - lag) * 2; weapon(c, 'weapon_knight_sword', hx, hy, swordRot(mv, a, Math.max(0, k - lag), 0, flip, dir), 1); }   // 劍的殘影
        c.globalAlpha = 1; weapon(c, 'weapon_knight_sword', hx, hy, rot, 1);
      } else if (W === 'spear') {
        let rot = k >= 0 ? a + Math.PI / 2 : flip ? -0.35 : 0.35, push = 0;
        if (mv === 'jab') push = 11 * out(pulse(k, 0, 0.7)) - 2 * pulse(k, 0.7, 1);
        else if (mv === 'twin') push = 10 * Math.max(pulse(k, 0, 0.42), pulse(k, 0.48, 0.95));                  // 兩下快刺
        else if (mv === 'sweep') { rot = a + Math.PI / 2 + lerp(2.0, -2.0, out(k)) * -1 * (P.swingDir || 1); push = 3; if (k < 0.8) for (const lag of [0.16, 0.08]) { c.globalAlpha = 0.3; weapon(c, 'weapon_spear', hx, hy, a + Math.PI / 2 + lerp(2.0, -2.0, out(Math.max(0, k - lag))) * -1 * (P.swingDir || 1), 1, 3); } c.globalAlpha = 1; }
        else if (k >= 0) push = sg * 8;
        weapon(c, 'weapon_spear', hx, hy, rot, 1, push);
      } else if (W === 'bow') { const rel = k >= 0 ? (1 - P.swingT) * 0.2 : 9, pull = k >= 0 && k < 0.12 ? 1 - k / 0.12 : P.atkBuf > 0 ? 0.6 : 0; bowPx(c, hx + Math.round(Math.cos(a) * 2) - (k >= 0 && k < 0.3 ? Math.round(Math.cos(a) * 1) : 0), hy - 2, a, pull, k >= 0.12 ? rel - 0.024 : 9, false); }   // 拉滿 → 放弦 → 弦抖
      else {                                                 // 雙拳：出手的那隻往前，另一隻收在身前
        const act = P.hand === undefined ? 1 : P.hand;
        for (const hand of [-1, 1]) {
          const moving = k >= 0 && (act === 0 || hand === act);
          if (moving && k < 0.8) for (const lag of [0.14, 0.07]) { const [gx, gy] = fistAt(hand, Math.max(0, k - lag)); fist(gx, gy, 0.3); }
          const [px, py] = moving ? fistAt(hand, k) : [x + fx * 3 - fy * 4 * hand, y - 9 + fy * 2 + fx * 4 * hand * 0.6];
          fist(px, py, 1);
        }
      }
    };
    if (back) wp(); blit(c, spr, r, x, y, 1, flip, al, 1); if (!back) wp();
    if (P.huntT > 0) { c.fillStyle = 'rgba(255,179,71,0.35)'; c.fillRect(x - 9, y - 30, 18, 2); }
  }

  /* ---------- 房間底圖 ---------- */
  PX.buildRoom = function (room) {
    const sc = room.scene || {}, rpal = roomPal(room);
    const W = room.W, H = room.H, tw = Math.ceil(W / 45), th = Math.ceil(H / 45), mx = 16, my = 48, pw = Math.round(W * K), ph = Math.round(H * K), c = mk(pw + mx * 2, ph + my + 30), x = c.getContext('2d'), b = room.biome;
    const tile = (n, X, Y) => { const r = T[n]; if (r) x.drawImage(img, r[0], r[1], r[2], r[3], X, Y, r[2], r[3]); };
    x.save(); x.beginPath(); x.rect(mx, my, pw, ph); x.clip();
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) tile(Math.random() < (sc.plain || 0.86) ? 'floor_1' : 'floor_' + (2 + Math.floor(Math.random() * 7)), mx + i * 16, my + j * 16);
    x.restore();
    // 地表變化：用雜訊在地板上長出一片片苔蘚／餘燼／霜，每個房間都不一樣，也打破圖塊的重複感
    const gs = 13, gw = Math.ceil(pw / gs) + 2, grid = []; for (let i = 0; i < gw * (Math.ceil(ph / gs) + 2); i++) grid.push(Math.random());
    const sm = q => q * q * (3 - 2 * q), nz = (X, Y) => { const fx = X / gs, fy = Y / gs, i = fx | 0, j = fy | 0, u = sm(fx - i), v = sm(fy - j), o = j * gw + i; return lerp(lerp(grid[o], grid[o + 1], u), lerp(grid[o + gw], grid[o + gw + 1], u), v); };
    const acc = sc.acc || [rpal.moss, '#ff8a3a', '#eaf6ff'][b];
    for (let Y = 0; Y < ph; Y += 2) for (let X = 0; X < pw; X += 2) { const n = nz(X, Y); if (n > 0.66) { x.fillStyle = rgba(acc, Math.min(0.45, (n - 0.66) * 2)); x.fillRect(mx + X, my + Y, 2, 2); } else if (n < 0.3) { x.fillStyle = 'rgba(0,0,0,' + ((0.3 - n) * 0.9).toFixed(2) + ')'; x.fillRect(mx + X, my + Y, 2, 2); } }
    const doorsTop = room.doors.filter(d => d.wall === 'y').map(d => Math.round(d.p * K)), tor = room.torches.filter(q => q.wall === 'y').map(q => Math.round(q.p * K)), ban = ['wall_banner_green', 'wall_banner_red', 'wall_banner_blue'][b];
    for (let i = -1; i <= tw; i++) { const X = mx + i * 16; tile('wall_top_mid', X, 0); tile('wall_mid', X, 16); tile('wall_mid', X, 32); const cx = i * 16 + 8, free = !doorsTop.some(p => Math.abs(p - cx) < 36) && !tor.some(p => Math.abs(p - cx) < 12); if (free && i >= 0 && i < tw) { const q = Math.random(); if (q < 0.16) tile(ban, X, 24); else if (q < 0.22) tile('wall_hole_' + (1 + (i & 1)), X, 32); else if (q < 0.27) tile('wall_goo', X, 32); } }
    if (sc.wall && sc.wall !== 'cracks') for (let X = mx + 1; X < mx + pw - 2; X += 3) { if (Math.random() > 0.42) continue; const L = 2 + (Math.random() * 7 | 0);   // 牆腳垂下來的藤蔓、樹根或冰柱
      if (sc.wall === 'icicles') { x.fillStyle = '#dff4ff'; x.fillRect(X, my - 1, 2, L >> 1); x.fillRect(X, my - 1 + (L >> 1), 1, (L >> 1) + 1); }
      else { x.fillStyle = sc.wall === 'vines' ? '#4a9a5a' : '#5a4630'; x.fillRect(X, my - 2, 1, L + 2); if (L > 4) { x.fillStyle = sc.wall === 'vines' ? '#8ad89a' : '#7a6248'; x.fillRect(X + 1, my + L - 4, 1, 2); } } }
    x.fillStyle = '#1c1520'; x.fillRect(mx - 7, 6, 7, ph + my); x.fillRect(mx + pw, 6, 7, ph + my); x.fillRect(mx - 7, my + ph, pw + 14, 7);
    x.fillStyle = '#4a4458'; x.fillRect(mx - 2, my, 2, ph); x.fillRect(mx + pw, my, 2, ph); x.fillRect(mx - 2, my + ph, pw + 4, 2);
    const g = x.createLinearGradient(0, my + ph + 7, 0, my + ph + 30); g.addColorStop(0, 'rgba(20,14,26,0.9)'); g.addColorStop(1, 'rgba(20,14,26,0)'); x.fillStyle = g; x.fillRect(mx - 7, my + ph + 7, pw + 14, 23);
    for (const l of room.lava) { x.fillStyle = '#1a0805'; x.beginPath(); x.arc(mx + l.x * K, my + l.y * K, (l.r + 8) * K, 0, TAU); x.fill(); }
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = sc.tint || ['rgba(60,150,110,0.26)', 'rgba(200,90,40,0.3)', 'rgba(70,140,235,0.36)'][b]; x.fillRect(0, 0, c.width, c.height);   // 各區、各場景的色調
    x.globalCompositeOperation = 'source-over';
    if (sc.deco) {                                         // 場景擺設：避開柱子與熔岩，數量跟著房間大小走
      const free = (X, Y) => !room.pillars.some(p => Math.hypot(X - p.x * K, Y - p.y * K) < p.r * K + 6) && !room.lava.some(l => Math.hypot(X - l.x * K, Y - l.y * K) < l.r * K + 5);
      for (let i = 0, n = Math.round(pw * ph / 620); i < n; i++) { const X = 6 + Math.random() * (pw - 30), Y = 8 + Math.random() * (ph - 18); if (free(X, Y)) DECO[sc.deco[i % sc.deco.length]](x, mx + (X | 0), my + (Y | 0), Math.random()); }
      if (sc.ring) { const R0 = Math.min(pw, ph) * 0.2; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, X = pw / 2 + Math.cos(a) * R0, Y = ph / 2 + Math.sin(a) * R0 * 0.9; if (free(X, Y)) DECO.shroom(x, mx + (X | 0), my + (Y | 0), i % 3 / 3); } }   // 房間中央的妖精環
      if (sc.wall === 'cracks') for (let i = 0; i < tw; i++) if (Math.random() < 0.4) { x.fillStyle = '#ff8a2a'; x.fillRect(mx + i * 16 + (Math.random() * 14 | 0), 18 + (Math.random() * 18 | 0), 1, 3 + (Math.random() * 6 | 0)); }
    }
    x.globalCompositeOperation = 'source-atop';
    const v = x.createRadialGradient(mx + pw / 2, my + ph / 2, Math.min(pw, ph) * 0.3, mx + pw / 2, my + ph / 2, Math.max(pw, ph) * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = v; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-over';
    room.cv = c; room.cvRS = K; room.cvOx = mx / K; room.cvOy = my / K; room.cv3d = false; room.pxMx = mx; room.pxMy = my;
    room.pillars.forEach((p, i) => { const w = Math.round(p.r * 2 * K), h = Math.round(p.r * K * 3.4) + (i % 3) * 3; p.px = (p.bar ? null : prop(sc.prop, w, h, rpal, i * 1.7 + 0.3)) || stone(w, h, rpal, b, i * 1.7); });
    return true;
  };

  /* ---------- 每幀：世界畫在低解析度的底層畫布 ---------- */
  PX.world = function (t) {
    const c = ctxB, room = G.room, P = G.P, d = G.dprB, pal = roomPal(room);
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
    hazGround(c, t);
    drawGround(t);                                          // 預警圈、熔岩、召喚陣沿用向量畫法，畫在低解析度上自然成了像素
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
    const list = [], now = new Set();
    for (const p of room.pillars) {
      const dy = p.y - P.y, hide = !P.dead && dy > 0 && dy < 130 && Math.abs(p.x - P.x) < p.r + 22; p.a = lerp(p.a === undefined ? 1 : p.a, hide ? 0.4 : 1, 0.2);
      list.push({ y: p.y, f: () => { const [x, y] = P2(p.x, p.y), s = p.px; if (!s) return; shadow(c, x, y - 1, s.width * 0.5); c.globalAlpha = p.a; c.drawImage(s, x - (s.width >> 1), y - s.height + 3); c.globalAlpha = 1; } });
    }
    hazTall(c, t, list);
    for (const o of room.objs) list.push({ y: o.y, f: () => {
      const [x, y] = P2(o.x, o.y);
      if (o.kind === 'npctalk') return;
      if (o.kind === 'merchant') { shadow(c, x, y, 9); const tl = (n, X, Y) => { const r = T[n]; if (r) c.drawImage(img, r[0], r[1], r[2], r[3], X, Y, r[2], r[3]); }; tl('crate', x - 24, y - 20); tl('chest_full_open_anim_f2', x + 9, y - 12); tl('flask_big_green', x - 22, y - 4); tl('flask_big_red', x + 12, y + 2); { const f = Q.puca[Math.floor(t * 2.5) % 2]; blit(c, f, [0, 0, f.width, f.height], x, y, 1, false, 1, 1); } const cr = fr('coin_anim', Math.floor(t * 8) % 4); c.drawImage(img, cr[0], cr[1], cr[2], cr[3], x + 14, y - 16, cr[2], cr[3]); }
      else if (o.kind !== 'fountain') propPx(c, o, x, y, t);
      else { const R = Math.round(o.r * K); c.fillStyle = OUT; c.beginPath(); c.ellipse(x, y - 2, R + 2, R * 0.7 + 2, 0, 0, TAU); c.fill(); c.fillStyle = '#6f7c84'; c.beginPath(); c.ellipse(x, y - 2, R + 1, R * 0.7 + 1, 0, 0, TAU); c.fill(); c.fillStyle = o.used ? '#1c2a30' : '#2fc7b0'; c.beginPath(); c.ellipse(x, y - 3, R - 2, R * 0.7 - 2, 0, 0, TAU); c.fill(); if (!o.used) { c.fillStyle = '#dcfff5'; c.fillRect(x - 3 + Math.round(Math.sin(t * 2) * 3), y - 4, 2, 1); c.fillRect(x + 2, y - 2 - Math.floor(t * 3) % 2, 1, 1); } c.fillStyle = '#5a4028'; c.fillRect(x - R - 2, y - 24, 2, 22); c.fillStyle = '#3f8a4a'; c.fillRect(x - R - 6, y - 30, 10, 7); c.fillRect(x - R - 3, y - 33, 6, 3); }
    } });
    for (const e of G.enemies) {
      if (e.hidden) continue;   // 普卡在攤子上時由攤子畫
      now.add(e); e._px = { kind: e.kind, x: e.x, y: e.y, r: e.r, t: e.t, facing: e.facing, elite: e.elite, mini: e.mini, boss: e.boss, moving: false, state: 'active', alpha: 1, flash: 0 };
      if (e.segs) list.push({ y: e.y + 1, f: () => drawCrom(c, e, t) }); else list.push({ y: e.y, f: () => drawEnemy(c, e, t) });
    }
    if (PX.prev) for (const e of PX.prev) if (!now.has(e) && e._px && !e.segs) dying.push({ e: e._px, t: 0 });   // 剛消失的敵人：留一個白色殘影
    PX.prev = now;
    for (let i = dying.length - 1; i >= 0; i--) { const q = dying[i]; q.t += 1 / 60; if (q.t > 0.32) { dying.splice(i, 1); continue; } const k = q.t / 0.32; list.push({ y: q.e.y, f: () => drawEnemy(c, q.e, t, { a: 1 - k, sq: 1 - k * 0.55 }) }); }
    for (const p of G.projs) if (p.kind !== 'rift') list.push({ y: p.y, f: () => drawProj(p, t) });
    for (const l of G.lobs) list.push({ y: l.y1, f: () => { const k = l.t / l.dur, [x, y] = P2(lerp(l.x0, l.x1, k), lerp(l.y0, l.y1, k), Math.sin(k * Math.PI) * 190 + 20); glowPx(c, x, y, 7, l.color); c.fillStyle = OUT; c.fillRect(x - 3, y - 4, 7, 8); c.fillRect(x - 4, y - 3, 9, 6); c.fillStyle = l.color; c.fillRect(x - 3, y - 3, 7, 6); c.fillRect(x - 2, y - 4, 5, 8); c.fillStyle = '#ffffff'; c.fillRect(x - 1, y - 2, 2, 2); const tx = lerp(l.x0, l.x1, Math.max(0, k - 0.08)), ty = lerp(l.y0, l.y1, Math.max(0, k - 0.08)), [x2, y2] = P2(tx, ty, Math.sin(Math.max(0, k - 0.08) * Math.PI) * 190 + 20); c.globalAlpha = 0.45; c.fillStyle = l.color; c.fillRect(x2 - 2, y2 - 2, 4, 4); c.globalAlpha = 1; } });   // 拋射物：發光的彈體與一點殘影
    list.push({ y: P.y, f: () => drawPlayer(c, P, t) });
    if (warmQ.length) { const t0 = performance.now(); while (warmQ.length && performance.now() - t0 < 3) warmQ.shift()(); }
    list.sort((p, q) => p.y - q.y); for (const it of list) { it.f(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  };
  PX.sheet = function (k) {                                  // 測試用：所有程式繪製的角色（站立與跑步各一格）
    const names = Object.keys(Q), c = mk(names.length * 44 * k / 2 | 0, 2 * 62 * k), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#2a3a34'; x.fillRect(0, 0, c.width, c.height);
    names.forEach((n, i) => { const col = i % (names.length / 2 | 0 || 1), row = i / (names.length / 2 | 0 || 1) | 0; [0, 2].forEach((f, j) => { const s = Q[n][f]; x.drawImage(s, (col * 44 + j * 21 + 2) * k, (row * 62 + 60 - s.height) * k, s.width * k, s.height * k); }); });
    return c;
  };
  PX.sprite = (k, f) => Q[k] && Q[k][f || 0];
  PX.kit = { human, quad };                                  // 給 pxboss.js 畫 NPC 用（跟主角同一套比例）
  /* 閒著的時候先把接下來會出場的首領畫好：每幀最多花 3 毫秒 */
  let warmQ = [];
  PX.warm = e => { warmQ = e && PB ? PB.warmList(e) : []; };
  PX.warmLeft = () => warmQ.length; PX.bossCache = () => PB.cacheSize();
  PX.clear = () => { dying.length = 0; PX.prev = null; };
})();
