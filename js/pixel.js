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
  /* 被打中的那一下：整個人像被強光照到，深色的描邊與五官還在，不會糊成一塊白 */
  const burn = PX.burn = src => { const c = mk(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'color-dodge'; x.fillStyle = '#bcbcbc'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(src, 0, 0); return c; };
  img.onload = () => { const go = () => { white = burn(img); PX.ready = true; build(); done(); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); };   // 圖比程式先到時，等全部的程式都載完再畫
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
  /* ---------- 動作表：human／quad 會照著每一格的姿勢把關節擺好 ----------
     0、1 站立呼吸；2、3 跑步（只用兩格的地方，如 NPC，仍沿用這四個編號）；其餘依名稱取用，見 out.A */
  const RUN = q => { const a = q / 6 * TAU; return { run: 1, q, ph: q < 3 ? 0 : 1, bob: q % 3 === 1 ? 1 : 0, lean: 1, a }; };
  const POSES = [
    {}, { bob: 1 }, RUN(0), RUN(3), RUN(1), RUN(2), RUN(4), RUN(5), { blink: 1 },
    { lean: -1, bob: 1, arm: [-2, -3], legs: [[-1, 0], [1, 0]] }, { lean: -2, bob: 1, arm: [-4, -6], barm: [3, -1], legs: [[-2, 0], [2, 0]] },      // 蓄力：重心往後、手舉高
    { lean: 3, bob: 1, arm: [4, -1], barm: [-3, -2], legs: [[-3, 0], [3, 0]] }, { lean: 2, bob: 1, arm: [3, 2], barm: [-2, 0], legs: [[-2, 0], [2, 0]] },   // 出手：往前跨步
    { lean: -3, head: -1, arm: [2, -4], barm: [-3, -3], blink: 1, legs: [[-1, 0], [2, 1]] },                                                      // 受傷：身體往後仰
    { bob: 0, arm: [1, -8], barm: [-1, -8] }, { bob: 1, arm: [2, -9], barm: [-2, -9] },                                                             // 施法：雙手舉起
    { lean: 4, bob: 2, arm: [-4, -1], barm: [-5, -1], legs: [[-4, 1], [-1, 2]] },                                                                   // 衝刺：壓低身子
    { lean: 2, bob: 1, arm: [1, 0], barm: [2, 1] }, { lean: 2, bob: 2, arm: [1, 0], barm: [2, 0] },                                                 // 喘氣（主角血量低時）
    { arm: [1, 0], barm: [4, 1], legs: [[-1, 0], [1, 0]] },                                                                                       // 拄劍休息
    /* 20 起是小怪專用的出招姿勢，第一次用到才畫 */
    { lean: -3, head: -1, arm: [-1, 0], barm: [-3, -1], legs: [[-2, 0], [2, 0]] }, { lean: 4, head: 2, bob: 1, arm: [-3, 0], barm: [-5, -1], legs: [[-3, 0], [3, 0]] },   // 20 吸氣、21 往前噴
    { lean: 3, bob: 3, arm: [4, 3], barm: [2, 3], legs: [[-3, 0], [3, 0]] }, { lean: 2, arm: [5, -4], barm: [6, -4], legs: [[-2, 0], [3, 0]] },        // 22 砸在地上、23 雙手推出
    { lean: 2, bob: 1, arm: [-5, -1], barm: [-3, -2], legs: [[-1, 0], [3, 0]] }, { arm: [4, -7], barm: [-3, 0], legs: [[-3, 0], [2, 0]] },              // 24 反手收、25 反手撩
    { lean: -4, bob: 1, arm: [-5, -7], barm: [3, -4], legs: [[-3, 0], [2, 1]] }, { arm: [2, -6], barm: [-3, -6], legs: [[-2, 3], [1, 4]] },             // 26 投擲蓄力、27 騰空
    { bob: 3, lean: 1, arm: [-2, 2], barm: [-3, 1], legs: [[-2, 0], [2, 0]] }, { lean: -2, arm: [-1, -10], barm: [-3, -10], legs: [[-2, 0], [2, 0]] },   // 28 蹲低、29 雙手高舉
    { lean: -2, bob: 1, arm: [-5, -1], barm: [2, -2], legs: [[-3, 0], [1, 0]] }, { lean: 4, bob: 1, arm: [6, -2], barm: [-4, -2], legs: [[-4, 0], [3, 0]] }   // 30 突刺蓄力、31 突刺
  ];
  const ANIM = { idle: [0, 1], run: [2, 4, 5, 3, 6, 7], blink: 8, wind: [9, 10], strike: [11, 12], hurt: 13, cast: [14, 15], dash: 16, tired: [17, 18], rest: 19 };
  /* 四足動物：朝右。腿用相位錯開，奔跑時前後腿收攏再伸展 */
  function quad(o) {
    const out = []; out.o = o; out.mk = quad;
    for (let i = 0; i < POSES.length; i++) {
      if (o.only ? !o.only.includes(i) : i > 19) { out.push(null); continue; }
      const rear = i === 29, kick = i === 25, duck = i === 28 || i === 22, air = i === 27, snap = i === 21, gaze = i === 20 || i === 24;   // 人立、後踢、伏低、騰空、咬、仰頭
      const S = POSES[i], up = o.up || 0, w = o.L + o.hw + 17, h = o.H + o.leg + o.neck + o.hh + up + 6 + (rear ? 8 : 0), c = mk(w, h), x = c.getContext('2d'), R = (col, X, Y, W, H) => { if (W <= 0 || H <= 0) return; x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), W, H); };
      const run = !!S.run, ph = S.ph || 0, wind = i === 9 || i === 10 || duck, stk = i === 11 || i === 12 || i === 16 || snap || air, hurt = i === 13, f = run ? 2 + ph : i === 1 ? 1 : 0, bob = run ? (S.q === 1 || S.q === 4 ? 1 : 0) : i === 1 ? 1 : 0, low = duck ? 3 : wind ? (i === 10 ? 2 : 1) : 0, A = o.leg >= 8 ? 4 : 3;
      const gy = h - 2, by = gy - o.leg - o.H + low + (run ? bob - 1 : stk ? -1 : bob), bx = 8 + (stk ? 1 : hurt ? -1 : 0), pr = rear ? 2 : kick ? -4 : duck ? -1 : run ? Math.round(Math.sin(S.a) * 0.9) : stk ? 1 : 0, pf = rear ? -6 : kick ? 1 : duck ? 1 : run ? -pr : stk ? -1 : hurt ? -1 : 0;   // pr／pf：後半身與前半身的高低
      [[bx + 1, 0, 0], [bx + 4, 1, 0.7], [bx + o.L - 6, 1, 2.6], [bx + o.L - 3, 0, 3.3]].forEach(([lx, k, off], j) => {
        const front = j > 1; let dx = 0, lift = 0; if (rear) { dx = front ? 4 : 1; lift = front ? 6 : 0; } else if (kick) { dx = front ? 1 : -7; lift = front ? 0 : 5; } else if (air) { dx = front ? 4 : -4; lift = 3; } else if (run) { dx = Math.round(Math.cos(S.a + off) * A); lift = Math.max(0, Math.round(-Math.sin(S.a + off) * 2)); } else if (stk) { dx = front ? A : -A; lift = 1; } else if (wind) dx = front ? 2 : -1; else if (hurt) { dx = front ? 1 : 0; lift = front ? 2 : 0; }
        const top = by + o.H - 1 + (front ? pf : pr), bot = gy - lift, m = Math.round((top + bot) / 2), col = k ? o.dark : o.col;
        R(col, lx + Math.round(dx * 0.35), top, 2, Math.max(1, m - top + 1)); R(col, lx + dx, m, 2, Math.max(1, bot - m)); R(o.hoof || o.dark, lx + dx + (lift && dx < 0 ? -1 : 0), bot, 2, 1);
      });
      const hl = o.L >> 1; R(o.col, bx, by + pr, hl + 1, o.H); R(o.col, bx + hl, by + pf, o.L - hl, o.H); R(o.light, bx + 1, by + pr, hl, 1); R(o.light, bx + hl, by + pf, o.L - hl - 2, 1); R(o.dark, bx + 1, by + pr + o.H - 1, hl, 1); R(o.dark, bx + hl, by + pf + o.H - 1, o.L - hl - 1, 1);
      const tl = o.tailLen || 3, tc = o.tail || o.dark, ty = by + pr + 1;      // 尾巴：站著垂下輕擺、奔跑時往後飄、蓄力時豎起
      if (run || stk) for (let j = 0; j < tl + 1; j++) R(tc, bx - 1 - j, ty + Math.round(Math.sin(j * 0.9 + (S.a || 0)) * 0.8) - (j > 2 ? 0 : 0), 1, tl > 5 ? 2 : 1); else if (wind) for (let j = 0; j < tl; j++) R(tc, bx - 1 - (j < 2 ? j : 1), ty - j, 2, 1); else { R(tc, bx - 2, ty, 2, Math.min(tl, 4)); if (tl > 4) R(tc, bx - 3 + (i === 1 ? 1 : 0), ty + 3, 2, tl - 3); }
      const hd = rear ? -1 : gaze ? -3 : duck ? 4 : snap ? 2 : wind ? 2 : run ? (S.q === 0 || S.q === 5 ? 1 : 0) : hurt ? -2 : i === 1 ? 1 : 0, nx = bx + o.L - 4, ny = by + pf - o.neck + 1 + hd; R(o.col, nx, ny, 4, o.neck + 1 - Math.min(0, hd)); if (o.mane) { R(o.mane, nx - 1, ny - 1, 2, o.neck + 2); if (run || stk) R(o.mane, nx - 3, ny + (ph ? 1 : 0), 2, 2); }
      const hx = nx + 1 + (snap ? 3 : stk || run ? 1 : 0), hy = ny - o.hh + 2; R(o.col, hx, hy, o.hw, o.hh); R(o.light, hx + 1, hy, o.hw - 2, 1); R(o.snout || o.dark, hx + o.hw - 2, hy + o.hh - 2, 2, 2 + (stk ? 1 : 0)); R(S.blink ? o.dark : o.eye, hx + o.hw - 4, hy + 1, 1, 1);
      const er = run || stk ? 1 : 0; R(o.ear || o.dark, hx - er, hy - 2 + er, 1 + er, 2 - er); R(o.ear || o.dark, hx + 2 - er, hy - 2 + er, 1 + er, 2 - er);   // 奔跑時耳朵往後貼
      if (o.horn === 'bull') { R(o.hornC, hx + 1, hy - 3, 1, 2); R(o.hornC, hx + o.hw - 2, hy - 3, 1, 3); R(o.hornC, hx + o.hw - 1, hy - 4, 1, 2); }
      if (o.ex) o.ex({ x, R, f, run, ph, bob, bx, by, nx, ny, hx, hy, w, h, gy, o });   // 各角色獨有的細節
      if (o.horn === 'antler') for (const sd of [0, 3]) { R(o.hornC, hx + sd, hy - 7, 1, 6); R(o.hornC, hx + sd - 1, hy - 6, 1, 1); R(o.hornC, hx + sd + 1, hy - 4, 1, 1); R(o.hornC, hx + sd - 1, hy - 8, 3, 1); }
      out.push(outline(c));
    }
    out.A = ANIM; return out;
  }
  /* 人形角色：朝右。o.c 是配色，o.hair 是髮型／頭飾，o.back／o.ex 畫各角色獨有的細節 */
  function human(o) {
    const out = [], H = o.H || 24, bw = o.bw || 8, hw = o.hw || 8, hh = o.noHead ? 0 : o.hh || 7, leg = o.robe || o.ghost ? 0 : o.leg || 5, up = o.up || 4, cw = Math.max(bw, hw) + 24, ch = H + up + 6, C = o.c, meta = { leg, hand: [(bw >> 1) + 1, leg + 4] }, hands = [];
    const dim = col => col && col[0] === '#' ? shade(col, -0.28) : col, AL = o.armLen || 5, big = bw >= 12 ? 1.5 : 1; out.o = o; out.mk = human;
    for (let i = 0; i < POSES.length; i++) {
      if (o.only ? !o.only.includes(i) : i > 19) { hands.push(null); out.push(null); continue; }   // NPC 每個姿勢只需要其中一兩格
      const S = POSES[i], c = mk(cw, ch), x = c.getContext('2d'), R = (col, X, Y, W, Hh) => { if (!col || W <= 0 || Hh <= 0) return; x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), W, Hh); };
      const run = !!S.run, ph = S.ph || 0, f = run ? 2 + ph : i === 1 ? 1 : 0, bob = Math.min(S.bob || 0, leg ? leg - 2 : 2), lean = S.lean || 0, l2 = Math.round(lean / 2), gy = ch - 2, cx = cw >> 1;
      const bodyH = H - leg - hh - (leg ? 0 : bob), bt = gy - leg - bodyH + 1, bT = bt + (leg ? bob : 0), bH = bodyH - (leg ? bob : 0), bl = cx - (bw >> 1) + l2, hx = cx - (hw >> 1) + 1 + lean + (S.head || 0), ht = bt - hh + (leg ? bob : 0) + (S.head ? 1 : 0), A = leg >= 7 ? 4 : leg >= 6 ? 3 : 2;
      const legs = run ? [0, 1].map(k => { const a = S.a + k * Math.PI; return [Math.round(Math.cos(a) * A), Math.max(0, Math.round(-Math.sin(a) * (leg > 5 ? 2.4 : 1.6)))]; }) : S.legs || [[0, 0], [0, 0]];
      const sw = run ? Math.round(-Math.cos(S.a + Math.PI) * 2.2) : 0, arm = S.arm ? [S.arm[0] * big, S.arm[1] * big] : [sw, run ? -1 : 0], ax = bl + bw - 2 + (run ? Math.sign(sw) : 0);
      const g = { x, R, f, run, ph, bob, gy, cx, bt: bT, bl, bw, bodyH: bH, hx, ht, hw, hh, leg, C, ax, sw, cw, ch, meta, i };
      const limb = (col, hc, sx, sy, ex, ey) => { const n = Math.max(Math.abs(ex - sx), Math.abs(ey - sy), 1); for (let k = 0; k <= n; k++) R(col, sx + (ex - sx) * k / n, sy + (ey - sy) * k / n, 2, 1); R(hc, ex, ey, 2, 1); };
      if (!o.noArm && (S.barm || run)) { const b = S.barm || [-sw, -1]; limb(dim(C.arm || C.skin), dim(C.skin), bl, bT + 2, bl + b[0] * big, bT + 1 + AL + b[1] * big); }   // 後面那隻手：平常被身體擋住，擺動時才看得到
      if (o.back) o.back(g);
      if (C.cloak) { const fl = run || i === 16 ? 2 : S.lean > 1 ? 1 : 0; R(C.cloak, bl - 2, bT + 1, 3, bH + (leg ? 2 : -1) - fl); if (fl) for (let j = 0; j < bH - 1; j++) R(C.cloak, bl - 2 - Math.round((j / bH) * (fl + 1.6) + Math.sin(j * 0.8 + (S.a || 0)) * 0.6), bT + 2 + j, 2, 1); }   // 披風：跑動時往後飄
      if (leg) [[cx - 3, 0], [cx + 1, 1]].forEach(([lx, k]) => { const [dx, lift] = legs[k], top = gy - leg + 1 + bob, bot = gy - lift, m = Math.round((top + bot) / 2), col = k ? C.bot : dim(C.bot), hipx = lx + Math.round(l2 * 0.5); R(col, hipx + Math.round(dx * 0.4), top, 2, Math.max(1, m - top + 1)); R(col, lx + dx, m, 2, Math.max(1, bot - m)); if (lift && dx < 1) { R(C.shoe || C.bot, lx + dx - 1, bot - 1, 2, 2); } else R(C.shoe || C.bot, lx + dx, bot, 3, 1); });
      else if (!o.ghost && (run || S.legs)) { const d = run ? legs[1][0] : 1; R(C.shoe || C.top2, cx - 1 + d, gy, 3, 1); }   // 長袍底下露出的腳尖
      if (o.ghost) for (let j = 0; j < bH; j++) { const q = j / bH, w = Math.max(1, Math.round(bw * (1 - q * q * 0.8))), sway = (q > 0.45 ? Math.round(Math.sin(j * 0.9 + i * 1.6) * 1.3) : 0) - Math.round(q * q * (run ? 4 : lean)); R(j % 4 === 3 ? C.top2 : C.top, cx + l2 - (w >> 1) + sway, bT + j, w, 1); }
      else { R(C.top, bl, bT, bw, bH); R(C.top2, bl + bw - 1, bT + 1, 1, bH - 1); R(C.top2, bl, bT + bH - 1, bw, 1); if (!leg && run) { R(C.top, bl - 1, bT + bH - 4, 1, 4); R(C.top2, bl - 2, bT + bH - 2, 1, 2); } if (C.trim && o.belt !== 0) R(C.trim, bl, bT + (o.belt || (leg ? bH - 3 : Math.round(bH * 0.42))), bw, 1); }
      if (hh) {
        R(C.skin, hx, ht, hw, hh); R(C.skin2, hx, ht + hh - 1, hw, 1);
        if (S.blink && (o.oneEye || C.eye)) { if (o.oneEye) R(C.skin2, hx + hw - 6, ht + 3, 5, 2); else { R(C.skin2, hx + hw - 2, ht + (hh >> 1), 1, 1); R(C.skin2, hx + hw - 5, ht + (hh >> 1), 1, 1); } }
        else if (o.oneEye) { R('#f4f4e8', hx + hw - 6, ht + 2, 5, 3); R(C.eye, hx + hw - 4, ht + 3, 2, 2); } else if (C.eye) { R(C.eye, hx + hw - 2, ht + (hh >> 1) - 1, 1, 2); R(C.eye, hx + hw - 5, ht + (hh >> 1) - 1, 1, 2); }
        const hc = C.hair, st = o.hair, bk = run || i === 16 ? 1 : 0;
        if (st === 'spiky') { R(hc, hx - 1, ht - 1, hw + 1, 2); R(hc, hx - 1, ht, 2, hh - 2); R(hc, hx - 2 - bk, ht + 1, 1 + bk, 2); for (let q = 0; q < hw; q += 2) R(hc, hx + q - bk, ht - 2 - (q % 4 ? 1 : 0), 1, 2); }
        else if (st === 'long') { const L = hh + (o.hairLen || 5); R(hc, hx - 1, ht - 1, hw + 1, 2); if (bk) for (let j = 0; j < L; j++) R(hc, hx - 2 - Math.round((j / L) * 3 + Math.sin(j * 0.7 + (S.a || 0)) * 0.6), ht + j, 3, 1); else R(hc, hx - 2, ht, 3, L); R(hc, hx + hw - 1, ht, 1, 2); }
        else if (st === 'hood') { R(hc, hx, ht - 2, hw - 2, 1); R(hc, hx - 1, ht - 1, hw + 1, 3); R(hc, hx - 2, ht, 3, hh + 1); if (bk) R(hc, hx - 3, ht + hh - 2, 2, 2); R(hc, hx + hw - 1, ht + 1, 1, 1); }
        else if (st === 'helm') { R(hc, hx, ht - 2, hw - 1, 1); R(hc, hx - 1, ht - 1, hw + 2, 3); R(C.trim, hx - 1, ht + 2, hw + 2, 1); R(hc, hx + hw - 3, ht + 3, 1, 2); }
        else if (st === 'point') { R(hc, hx - 2, ht - 1, hw + 4, 2); for (let j = 1; j < 9; j++) R(hc, hx + (j >> 1) - (bk && j > 4 ? j - 4 : 0), ht - 1 - j, Math.max(1, hw - j), 1); R(C.trim, hx, ht - 2, hw, 1); }
        else if (st === 'tophat') { R(hc, hx - 2, ht, hw + 4, 1); R(hc, hx, ht - 6, hw, 6); R('#1b1420', hx, ht - 2, hw, 1); R(C.trim, hx + hw - 5, ht - 3, 2, 2); }
        if (C.beard) R(C.beard, hx + hw - 6 - bk, ht + hh - 2, 6, 2 + (o.beardLen || 2));
      }
      if (!o.noArm) limb(C.arm || C.skin, C.skin, ax, bT + 2, ax + arm[0], bT + 1 + AL + arm[1]);
      if (o.ex) o.ex(g); (meta.hs = meta.hs || {})[i] = meta.hand;
      hands.push([meta.hand[0] + l2 + (run ? Math.sign(sw) : 0) + Math.round(arm[0]), meta.hand[1] - bob - Math.round(run ? 0 : arm[1])]);
      out.push(o.noOutline ? c : outline(c, o.outlineCol));
    }
    out.meta = meta; out.hands = hands; out.A = ANIM; return out;
  }
  const lazyMask = set => new Proxy({}, { get: (m, i) => typeof i === 'string' && set[i] && set[i].getContext ? m[i] || (m[i] = burn(set[i])) : set[i] });   // 受擊閃光用的版本：用到才做
  const Q = {}, QW = {};
  function build() {
    const defs = {
      hound: { L: 13, H: 5, leg: 6, neck: 3, hw: 5, hh: 4, col: '#f1eee6', dark: '#c4beb0', light: '#ffffff', ear: '#d42a24', eye: '#d01810', snout: '#3a2a2a', tailLen: 3 },
      wolf: { L: 14, H: 6, leg: 6, neck: 3, hw: 6, hh: 5, col: '#a8a094', dark: '#6e675e', light: '#e8e2d4', ear: '#8a8278', eye: '#ffd76a', snout: '#2a2420', tailLen: 5, tail: '#8a8278' },   // 科爾努諾斯的狼靈
      stag: { L: 15, H: 6, leg: 9, neck: 6, hw: 5, hh: 4, up: 7, col: '#efeadf', dark: '#c2baa6', light: '#ffffff', eye: '#20242a', snout: '#6a5a4a', horn: 'antler', hornC: '#d8c89a', tailLen: 2 },
      bull: { L: 18, H: 9, leg: 6, neck: 2, hw: 6, hh: 6, up: 3, col: '#6a4428', dark: '#472b18', light: '#8a5e3a', eye: '#ff3a1a', snout: '#c9a58a', horn: 'bull', hornC: '#ece2bc', tailLen: 6, tail: '#3a2414' },
      kelpie: { L: 17, H: 7, leg: 9, neck: 6, hw: 6, hh: 5, col: '#2f5a5e', dark: '#1c383c', light: '#4f8a8a', eye: '#bff7ff', snout: '#1c383c', mane: '#7fe0c8', tail: '#7fe0c8', tailLen: 8, hoof: '#16282c' },   // 凱爾派：深青色的水馬，鬃毛像水草
      catsith: { L: 11, H: 4, leg: 4, neck: 2, hw: 5, hh: 4, col: '#1c1a24', dark: '#0e0c14', light: '#34303f', eye: '#b8ff5a', snout: '#e8e8f0', ear: '#1c1a24', tailLen: 6, tail: '#1c1a24' },   // 貓妖：黑貓，胸口一點白
      steed: { L: 17, H: 7, leg: 9, neck: 6, hw: 6, hh: 5, col: '#2a2138', dark: '#171020', light: '#40325a', eye: '#b8ff7a', snout: '#171020', mane: '#7dff9a', tail: '#7dff9a', tailLen: 8, hoof: '#7dff9a' }
    };
    for (const k in defs) { Q[k] = FOLK.has(k) ? FOLK.set(k, POSES, ANIM) : quad(defs[k]); QW[k] = lazyMask(Q[k]); }
    const GOLD = '#f2c14a', INK = '#1b1420', WOAD = '#4aa0e0', BONE = '#e8e2d0', FIRE = '#b8ff7a';
    const people = {
      // 凱爾：石灰染的豎髮、紅披風、金頸環、藍色戰紋
      cael: { H: 24, leg: 6, hair: 'spiky', c: { skin: '#f2c9a0', skin2: '#d9a57c', hair: '#eef58a', top: '#3f8a52', top2: '#2c6a3c', bot: '#6a5238', shoe: '#3a2c20', trim: GOLD, eye: '#1b2a3a' },
        ex(g) { g.R(GOLD, g.bl + 1, g.bt, g.bw - 2, 1); g.R(g.C.top2, g.bl + 2, g.bt + 2, 1, g.bodyH - 5); g.R(g.C.top2, g.bl + 5, g.bt + 2, 1, g.bodyH - 5); g.R(WOAD, g.hx + g.hw - 4, g.ht + g.hh - 2, 2, 1); g.R(WOAD, g.ax, g.bt + 4, 2, 1); } },
      // 鹿角獵手：兜帽下是骷髏臉，頭頂一對鹿角
sluagh: { H: 24, bw: 8, hw: 8, hh: 7, leg: 6, up: 5, belt: 0, outlineCol: '#12302c', armLen: 6, c: { skin: '#c9e6d6', skin2: '#8fb8a8', top: '#24443f', top2: '#17302c', bot: '#9cc4b4', shoe: '#6f9688', cloak: '#3d6f66', arm: '#a9cfbf', eye: '#7dffe0' },
        ex: g => { const { R, bl, bt, bw, bodyH, hx, ht, hw, run, ph, i } = g; for (let j = 1; j < bodyH - 3; j += 2) R('#c9e6d6', bl + 2, bt + j, bw - 3, 1); R('#8fb8a8', bl + (bw >> 1), bt + 1, 1, bodyH - 3);   // 肋骨與脊椎
          for (let q = 0; q < bw; q++) R(q % 3 ? '#3d6f66' : '#2c544d', bl + q - (run ? 1 : 0), bt + bodyH - 2, 1, 2 + ((q * 5 + (run ? ph : i)) % 3)); R('#0c1f1c', hx + 2, ht + 2, 2, 3); R('#0c1f1c', hx + hw - 3, ht + 2, 2, 3); R('#7dffe0', hx + 3, ht + 3, 1, 1); R('#7dffe0', hx + hw - 2, ht + 3, 1, 1); for (let q = 3; q < hw; q += 2) R('#0c1f1c', hx + q, ht + 6, 1, 1);   // 眼窩裡的冷光、牙縫
          R('#3d6f66', hx - 1, ht - 1, hw - 1, 2); R('#2c544d', hx - 2 - (run ? 1 : 0), ht + 1, 2, 5 + (run ? ph & 1 : 0)); } },   // 斯魯亞亡魂：露著肋骨、披著爛裹屍布的亡者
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
    for (const k in people) { Q[k] = FOLK.has(k) ? FOLK.set(k, POSES, ANIM) : human(people[k]); QW[k] = lazyMask(Q[k]); }   // 重畫過的在 pxfolk.js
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
    else if (kind === 'lantern') {                            // 渡口的木樁：掛著一盞燈
      R('#3a281a', cx - 3, by - h, 6, h); R('#6e5034', cx - 3, by - h, 2, h); R('#4a3422', cx - 3, by - h * 0.55, 6, 2); R('#2a1c12', cx - 1, by - h * 0.3, 1, h * 0.2); R('#6e5034', cx - 5, by - h - 1, 10, 3); R('#5a4028', cx + 2, by - h + 6, w * 0.42, 2);
      const lx = cx + w * 0.36, ly = by - h + 9; R('#2a2428', lx - 3, ly, 7, 1); R('#2a2428', lx - 4, ly + 1, 9, 9); R('#ffe9a0', lx - 3, ly + 2, 7, 7); R('#ffffff', lx - 1, ly + 4, 3, 3); R('#2a2428', lx, ly + 1, 1, 9); for (let i = 0; i < 3; i++) R('#8a7a5a', cx - 4, by - 5 - i * 3, 8, 1); R('#4e7a4a', cx - 4, by - 2, 4, 2); }
    else if (kind === 'ribs') {                               // 半埋在土裡的巨獸肋骨
      for (const [dx, k] of [[-0.4, 0.8], [-0.12, 1], [0.18, 0.92], [0.42, 0.66]]) { const bh = h * k; for (let j = 0; j < bh; j++) { const q = j / bh, X = cx + dx * w + Math.pow(q, 1.6) * w * 0.34, ww = 5 - q * 3.4; R('#e8dfc4', X - ww / 2, by - j, ww, 1); R('#b0a282', X + ww / 2 - 1, by - j, 1, 1); if (q < 0.9) R('#fffbe8', X - ww / 2, by - j, 1, 1); } } R('#6a5a48', cx - w * 0.5, by - 2, w, 4); R('#4c4034', cx - w * 0.4, by - 3, w * 0.3, 2); }
    else if (kind === 'spire') {                              // 斷掉的玻璃柱：基座鑲金，斷口透光
      const cw = w * 0.52; R('#8a7a4a', cx - cw / 2 - 3, by - 5, cw + 6, 6); R('#ffe9b0', cx - cw / 2 - 3, by - 5, cw + 6, 1); for (let i = 0; i < cw; i++) { const bh = h * (0.74 + 0.26 * Math.abs(Math.sin(i * 0.55 + seed * 3))), u = i / cw; R(u < 0.22 ? '#f4faff' : u < 0.6 ? '#a8c8f4' : '#6a8cc8', cx - cw / 2 + i, by - 5 - bh, 1, bh); R('#ffffff', cx - cw / 2 + i, by - 5 - bh, 1, 2); } for (let j = 0; j < 3; j++) R('rgba(255,255,255,0.55)', cx - cw * 0.3, by - h * (0.25 + j * 0.2), cw * 0.5, 1); R('#ffe9b0', cx - cw / 2, by - h * 0.42, cw, 2); }
    else if (kind === 'fang') {                               // 地底湖的石筍：半邊紅、半邊白，像兩排牙
      for (const [dx, k, c1, c2, c3] of [[-0.32, 0.62, '#c86a5a', '#8a3a34', '#f0a090'], [0.3, 0.7, '#d8dce4', '#949cac', '#ffffff'], [-0.04, 1, '#b8a8a8', '#7a6a70', '#e8dcdc']]) { const bh = h * k, ww = w * 0.36; for (let j = 0; j < bh; j++) { const hw = ww / 2 * Math.pow(1 - j / bh, 0.7), X = cx + dx * w; R(c1, X - hw, by - j, hw * 2, 1); R(c3, X - hw, by - j, Math.max(1, hw * 0.4), 1); R(c2, X + hw * 0.4, by - j, hw * 0.6, 1); if (j % 7 === 3) R(c2, X - hw * 0.6, by - j, hw * 1.2, 1); } } R('#4a3c44', cx - w * 0.48, by - 2, w * 0.96, 3); }
    else if (kind === 'hoard') {                              // 龍的金堆：錢幣、杯子，上面斜插一把劍
      for (let i = 0; i < w; i++) { const u = i / w, bh = h * 0.46 * Math.sin(Math.min(1, u * 1.02) * Math.PI) + rn(i) * 2; R('#c08a2a', cx - w / 2 + i, by - bh, 1, bh); R(i % 3 ? '#ffd76a' : '#fff3b0', cx - w / 2 + i, by - bh, 1, 1 + (i % 2)); } for (let i = 0; i < w * 0.9; i++) { const X = cx - w * 0.42 + rn(i) * w * 0.84, Y = by - rn(i + 40) * h * 0.3; R(i % 3 ? '#ffd76a' : '#8a5e1a', X, Y, 2, 1); }
      for (let j = 0; j < h * 0.62; j++) R(j < h * 0.36 ? '#c8d4e4' : '#8a5a3a', cx + 2 + j * 0.16, by - h * 0.38 - j, 2, 1); R('#e8c468', cx + 1 + h * 0.36 * 0.16 - 3, by - h * 0.74, 9, 2); R('#c0203a', cx - w * 0.3, by - h * 0.24, 3, 3); R('#5ac8f0', cx + w * 0.2, by - h * 0.2, 3, 2); }
    else if (kind === 'stormrod') {                           // 被雷劈過無數次的立石：焦黑的裂縫裡還在閃
      const cw = w * 0.5; for (let j = 0; j < h; j++) { const t = j / h, hw = cw * (0.34 + 0.2 * t), X = cx + Math.sin(seed + j * 0.23) * 1.2; R(pal.stone, X - hw, by - h + j, hw * 2, 1); R(shade(pal.stone, 0.28), X - hw, by - h + j, hw * 0.5, 1); R(shade(pal.stone, -0.4), X + hw * 0.5, by - h + j, hw * 0.5, 1); } let X = cx, y = by - h + 2; while (y < by - 4) { X += (rn(y) - 0.5) * 5; R('#1a1420', X - 1, y, 3, 2); R('#ffe27a', X, y, 1, 2); if (y % 9 < 2) R('#ffe27a', X + 1, y + 1, 4, 1); y += 2; } R('#3a3a44', cx - cw * 0.6, by - 3, cw * 1.2, 3); R('#ffffff', cx - 1, by - h - 1, 2, 2); }
    else if (kind === 'redspire') {                           // 被血染紅的礁石，尖端掛著牛骨
      for (const [dx, k] of [[-0.26, 0.66], [0.26, 0.78], [0, 1]]) { const bh = h * k, ww = w * 0.42; for (let j = 0; j < bh; j++) { const hw = ww / 2 * Math.pow(1 - j / bh, 0.55) + Math.sin(j * 0.6 + seed + dx) * 0.8, X = cx + dx * w; R('#8a3a44', X - hw, by - j, hw * 2, 1); R('#c85a60', X - hw, by - j, Math.max(1, hw * 0.45), 1); R('#4e1a24', X + hw * 0.4, by - j, hw * 0.6, 1); } } R('#e8e2d0', cx - 4, by - h * 0.62, 9, 5); R('#e8e2d0', cx - 8, by - h * 0.66, 4, 2); R('#e8e2d0', cx + 5, by - h * 0.66, 4, 2); R('#2a0e14', cx - 2, by - h * 0.59, 2, 2); R('#2a0e14', cx + 2, by - h * 0.59, 2, 2); R('#5a1420', cx - w * 0.46, by - 2, w * 0.92, 3); }
    else if (kind === 'cairn') {                              // 疊起來的灰石堆，縫裡塞著烏鴉的羽毛
      let y = by, i = 0; while (y > by - h) { const ww = w * (0.86 - 0.62 * (by - y) / h) * (0.86 + rn(i) * 0.28), hh = Math.max(4, h * (0.17 - i * 0.012)), X = cx + (rn(i + 5) - 0.5) * 4; for (let j = 0; j < hh; j++) { const hw = ww / 2 * Math.sqrt(Math.max(0.2, 1 - Math.pow((j - hh / 2) / (hh * 0.62), 2))); R('#8a828a', X - hw, y - hh + j, hw * 2, 1); if (j < hh * 0.35) R('#b8b0b8', X - hw, y - hh + j, hw * 1.4, 1); if (j > hh * 0.7) R('#5a525c', X - hw, y - hh + j, hw * 2, 1); } y -= hh - 1; i++; } R('#1e1a2a', cx + w * 0.22, by - h * 0.62, 2, 8); R('#463c5e', cx + w * 0.22 + 2, by - h * 0.6, 1, 6); }
    else if (kind === 'silverpost') {                         // 銀釜聖所的柱子：貼著銀箔浮雕，柱頭一對鹿角
      const cw = Math.max(8, w * 0.42); for (let j = 0; j < h * 0.8; j++) { R(j % 11 === 0 ? '#e6c468' : '#aebccc', cx - cw / 2, by - j, cw, 1); R('#f0f6ff', cx - cw / 2, by - j, 2, 1); R('#66768c', cx + cw / 2 - 2, by - j, 2, 1); } for (let i = 0; i < 3; i++) { const Y = by - h * (0.16 + i * 0.22); R('#66768c', cx - 2, Y - 4, 4, 5); R('#ffffff', cx - 1, Y - 3, 1, 1); R('#66768c', cx - 3, Y + 2, 6, 1); } R('#e6c468', cx - cw / 2 - 2, by - h * 0.8 - 2, cw + 4, 3); R('#7a8898', cx - cw / 2 - 3, by - 4, cw + 6, 5);
      for (const s of [-1, 1]) { for (let k = 0; k < h * 0.2; k++) R('#d8c8a0', cx + s * (2 + k * 0.75), by - h * 0.82 - k, 2, 1); R('#d8c8a0', cx + s * (h * 0.09), by - h * 0.94, 1, 4); R('#d8c8a0', cx + s * (h * 0.15), by - h * 1.0, 1, 3); } }
    else if (kind === 'dragonskull') {                        // 側躺的龍頭骨：長吻、空眼窩、往後掃的大角，一半埋在土裡
      const k = (w + h) / 118, v = k, P = a => a.map(q => [q[0] * k, q[1] * v]), B1 = '#e4dac0', B2 = '#a89878', B3 = '#fffbe8'; const sk = PB.kit.stack(Math.ceil(k * 104), Math.ceil(k * 62), part => {
        part(q => q.p(P([[-10, -33], [-24, -46], [-46, -52], [-34, -41], [-20, -27]]), '#b8a880').p(P([[-28, -45], [-22, -42], [-27, -39]]), '#8a7a5a')); part(q => q.p(P([[-24, 2], [-20, -10], [6, -8], [28, -4], [30, 2]]), B2).p(P([[4, -8], [6, -13], [9, -8]]), B3).p(P([[14, -7], [16, -12], [19, -6]]), B3));
        part(q => q.p(P([[-26, -8], [-29, -24], [-20, -35], [-6, -36], [4, -27], [20, -23], [31, -17], [32, -9], [24, -8], [-6, -10], [-14, -5]]), B1).p(P([[-22, -30], [-8, -33], [0, -28], [-12, -27]]), B3)); part(q => q.p(P([[-6, -29], [-24, -37], [-50, -34], [-34, -28], [-18, -21]]), '#d8c8a0').l(-40 * k, -34 * v, -20 * k, -32 * v, '#f4ecd0'));
        part(q => { q.p(P([[-10, -25], [-1, -23], [-3, -16], [-11, -17]]), '#2a1a18').r(-7 * k, -21 * v, 3, 2, '#ff8a4a').p(P([[22, -17], [27, -15], [23, -13]]), '#2a1a18'); for (let i = 0; i < 6; i++) q.p(P([[-2 + i * 6, -10], [1 + i * 6, -3], [3 + i * 6, -10]]), B3); q.l(-20 * k, -20 * v, -14 * k, -10 * v, B2); }, PB.kit.FLAT); });
      const o = mk(sk.width, sk.height), z = o.getContext('2d'); if (rn(3) > 0.5) { z.translate(o.width, 0); z.scale(-1, 1); } z.drawImage(sk, 0, 0); z.setTransform(1, 0, 0, 1, 0, 0); return o; }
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
    player: { q: 'cael' }, sluagh: { q: 'sluagh', w: 'weapon_rusty_sword', alpha: 0.95 }, hunter: { q: 'hunter', w: 'weapon_bow', aim: true }, bogman: { q: 'bogman' }, fomor: { q: 'fomor', w: 'weapon_mace' },
    banshee: { q: 'banshee', alpha: 0.82, float: 4 }, darkman: { q: 'darkman', w: 'weapon_knife' }, elf: { q: 'elf', w: 'weapon_bow', aim: true }, lepre: { q: 'lepre', coin: true }, raider: { q: 'raider', w: 'weapon_axe' },
    druid: { q: 'druid', w: 'weapon_green_magic_staff' }, balor: { q: 'balor', s: 2, w: 'weapon_big_hammer' }, dullahan: { q: 'dullahan', s: 2, w: 'weapon_knight_sword' }, puca: { q: 'puca' },
    hound: { q: 'hound' }, wolf: { q: 'wolf' }, stag: { q: 'stag' }, bull: { q: 'bull' },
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
  function weapon(c, name, x, y, rot, s, push, bare) { const W = FOLK.wep(name, bare); if (W) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(W, -(W.width >> 1) * s, -(W.height >> 1) * s - (push || 0), W.width * s, W.height * s); c.restore(); return; } const r = T[name]; if (!r) return; c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(img, r[0], r[1], r[2], r[3], -Math.round(r[2] * s / 2), -(r[3] - 4) * s - (push || 0), r[2] * s, r[3] * s); c.restore(); }
  const shadow = (c, x, y, rx) => { c.fillStyle = 'rgba(0,0,0,0.32)'; c.beginPath(); c.ellipse(x, y, rx, Math.max(1.5, rx * 0.42), 0, 0, TAU); c.fill(); };
  const sizeOf = e => { const cfg = S[e.kind], s = cfg && cfg.s || 1; if (PB.hasMini(e)) return PB.miniTop(e); if (PB.kinds[e.kind]) return PB.top(e) - (e.mounted ? 34 : 0); if (e.kind === 'crom') return 46; if (e.kind === 'ogham') return 30; if (e.kind === 'wisp') return 16; if (cfg && cfg.q) return (Q[cfg.q][0].height - 4) * s; const r = cfg ? rectOf(cfg, false, 0, false) : [0, 0, 16, 16]; return r[3] * s; };
  PX.top = e => (sizeOf(e) + (e.mounted ? 34 : 0) + (S[e.kind] && S[e.kind].float || 0)) / K * (e.mini && !PB.hasMini(e) ? 2 : e.elite && !e.mini ? 1.25 : 1) + 4 + (e.z || 0);

  /* 選哪一格：走路依實際走過的距離換腳（才不會滑步），出手時先蓄力、再往前跨 */
  function stepPhase(e, per) {
    const d = e._lx === undefined ? 0 : Math.hypot(e.x - e._lx, e.y - e._ly); e._lx = e.x; e._ly = e.y; if (d < 60) e._st = (e._st || 0) + Math.min(d / per, 0.42); return Math.floor(e._st || 0) % 6;
  }
  /* 小怪的出招姿勢：w 起手格、s 出手格（'run'＝跑動）、r 武器的角度（起手、出手）、push 武器往前送多少 */
  const FA = {
    slash: { w: [9, 10], s: [11, 12], r: [-1.5, 1.9] }, back: { w: [24], s: [25], r: [2.6, -0.6] }, over: { w: [29], s: [11, 12], r: [-0.7, 2.2] }, thrust: { w: [30], s: [31], r: [1.5, 1.57], push: [-5, 8] }, throw: { w: [26], s: [11, 12], r: [-1.2, 1.6] },
    cast: { w: [14, 15], s: [23], r: [0, 0.9], osc: 1 }, raise: { w: [29], s: [22], r: [0.05, 0.12] }, slam: { w: [29], s: [22], r: [-0.5, 2.5] }, inhale: { w: [20], s: [21], r: [0.4, 1.2] }, crouch: { w: [28], s: [27], r: [0.9, 0.2] }, dash: { w: [28], s: 'run', r: [1.2, 1.5] },
    shield: { w: [28], s: [16], r: [-1.6, -1.6] }, bow: { w: [9], s: [9], r: [0, 0] }, snap: { w: [28], s: [21], r: [0, 0] }, howl: { w: [20], s: [20], r: [0, 0] }, rear: { w: [29], s: [21], r: [0, 0] }, stomp: { w: [29], s: [22], r: [0, 0] }, kick: { w: [28], s: [25], r: [0, 0] }, seal: { w: [28], s: [16], r: [0, 0] }
  };
  const have = (k, i) => { const s = Q[k]; if (!s[i]) { const n = s.mk(Object.assign({}, s.o, { only: [i] })); s[i] = n[i]; if (s.hands) s.hands[i] = n.hands[i]; } return i; };   // 專用姿勢第一次用到才畫
  const WF = {};
  PX.warmFoe = k => { const fm = ENEMIES[k] && ENEMIES[k].form; if (fm && PB.kit.MA[fm]) { if (WF[fm] !== G.room) { WF[fm] = G.room; warmQ.push(...PB.warmList({ kind: k, mini: { id: fm }, phs: [0] })); } return; } const cfg = S[k], s = cfg && cfg.q && k !== 'wisp' && Q[cfg.q]; if (!s || s.warmed) return; s.warmed = 1; for (let i = s.mk ? 20 : 0; i < POSES.length; i++) warmQ.push(() => { have(cfg.q, i); }); };
  const CASTS = { caster: 1, summoner: 1, warder: 1, lobber: 1 };
  function poseOf(e, cfg, t, ghost) {
    const an = e.anim === 'windup' || e.anim === 'strike' ? e.anim : '', st = stepPhase(e, 11 + (e.r || 18) * 0.12); if (ghost && !e.trail) return ANIM.hurt;
    if (e._an !== an) { e._an = an; e._at = t; } const q = t - (e._at || 0), ai = e.def && e.def.ai;
    if (e.anim === 'hurt' || e.stun > 0.05) return ANIM.hurt;
    if (e.anim === 'roar') return ANIM.cast[Math.floor(t * 8) % 2];
    const F = e.act && !e.boss && !e.mini && FA[e.act], k = cfg.q, bi = !!Q[k].hands;
    if (e.anim === 'tired') return bi ? ANIM.tired[Math.floor(t * 3.4 + (e.t || 0)) % 2] : have(k, 28);   // 喘氣
    if (F && !cfg.aim || F && e.jump) { if (e.jump) return have(k, 27); if (an === 'windup') return have(k, F.osc && bi ? F.w[Math.floor(t * 7) % 2] : F.w[q < 0.12 || F.w.length < 2 ? 0 : 1]); if (an === 'strike') return F.s === 'run' ? ANIM.run[Math.floor(t * 18) % 6] : have(k, F.s[q < 0.14 || F.s.length < 2 ? 0 : 1]); }
    if (an === 'windup') return cfg.aim ? ANIM.wind[0] : CASTS[ai] && !cfg.quad ? ANIM.cast[Math.floor(t * 7) % 2] : ANIM.wind[q < 0.12 ? 0 : 1];
    if (an === 'strike' && !cfg.aim) { if (e.mode === 'dir' && !e.jump && q > 0.1) return ANIM.run[Math.floor(t * 18) % 6]; return ANIM.strike[q < 0.14 ? 0 : 1]; }
    if (e.jump) return ANIM.strike[0];
    if (e.moving) return ANIM.run[st];
    const u = t * 1 + (e.t || 0); return u % 3.6 < 0.13 ? ANIM.blink : ANIM.idle[Math.floor(u * 1.9) % 2];
  }
  /* 武器角度用追的，不會瞬間跳過去：蓄力慢慢舉、出手快速劈下 */
  function swingRot(e, to, k) { const dt = clamp(G.t - (e._wt === undefined ? G.t : e._wt), 0, 0.05); e._wt = G.t; e._wr = e._wr === undefined ? to : e._wr + (to - e._wr) * (1 - Math.exp(-dt * k)); return e._wr; }
  /* 出手前一刻武器閃一下光；被打暈時頭上繞著星星 */
  function tells(c, e, gx, gy, hx, hy, t, wu) {
    if (wu) { let left = 9; for (const q of G.teles) if (q.owner === e && !q.done) left = Math.min(left, q.delay - q.t); if (left < 0.16) { const n = Math.round(5 * Math.sin((1 - left / 0.16) * Math.PI)) + 1; gx = Math.round(gx); gy = Math.round(gy); c.fillStyle = '#ffffff'; c.fillRect(gx - n, gy, n * 2 + 1, 1); c.fillRect(gx, gy - n, 1, n * 2 + 1); c.fillStyle = '#fff3c0'; c.fillRect(gx - 1, gy - 1, 3, 3); } }
    if (e.stun > 0.3) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1, X = Math.round(hx + Math.cos(a) * 7), Y = Math.round(hy - 3 + Math.sin(a) * 2.4); c.fillStyle = '#ffe066'; c.fillRect(X - 1, Y, 3, 1); c.fillRect(X, Y - 1, 1, 3); }
  }
  const burnOf = im => im._b || (im._b = burn(im));
  function sealPx(c, x, y, dir, t, fl) { const im = FOLK.seal(Math.floor(t * 12) & 3), s = fl ? burnOf(im) : im; c.save(); c.translate(x, y); if (dir < 0) c.scale(-1, 1); c.drawImage(s, -(s.width >> 1), -s.height + 4); c.restore(); }   // 海豹：貼著地滑過去
  PX.weaponSpr = n => { const W = FOLK.wep(n, true); if (W) return W; const r = T[n], c = mk(r[2] + 2, r[3] + 2); c.getContext('2d').drawImage(img, r[0], r[1], r[2], r[3], 1, 1, r[2], r[3]); return outline(c, OUT); };
  let hatC = null; PX.hatSpr = () => { if (hatC) return hatC; const c = mk(20, 20), z = c.getContext('2d'), R = (col, X, Y, w, h) => { z.fillStyle = col; z.fillRect(X, Y, w, h); }; for (let j = 0; j < 9; j++) R(j % 3 === 2 ? '#8a1414' : '#c82222', 5 + (j >> 1), 13 - j, Math.max(1, 10 - j), 1); R('#8a1414', 3, 14, 14, 2); R('#e85050', 6, 12, 2, 2); return hatC = outline(c, OUT); };
  PX.drawEnemy = (c, e, t) => drawEnemy(c, e, t);
  /* 畫一個敵人（或死亡殘影）；回傳畫的內容供死亡時重播 */
  function drawEnemy(c, e, t, ghost) { if (ghost) { drawFoe(c, e, t, ghost); return; } JX.under(c, e, t); drawFoe(c, e, t); JX.over(c, e, t); CL.over(c, e, t); if (e.scT) DUEL.scared(c, e, t); }   // 異常狀態畫在身體前後
  const NOCFG = {};
  function drawFoe(c, e, t, ghost) {
    const re = ghost ? null : JX.pose(e, t), cfg = S[e.kind] || (e.form ? NOCFG : S.sluagh), a = scrAng(e.facing), flip = Math.cos(a) < 0, sp = e.state === 'spawn', wu = e.anim === 'windup', stk = e.anim === 'strike';
    const ho = ghost ? [0, 0] : hitOff(e); let [x, y] = P2(e.x + ho[0], e.y + ho[1]); const k0 = sp ? clamp(1 - e.st / (e.boss ? 1.5 : 0.75), 0.05, 1) : 1, en = sp && !ghost ? CL.enter(e, k0) : null; if (en) x += Math.round(en.dx); const s = (cfg.s || 1) * (e.mini ? 2 : 1), k = en ? en.clip : k0, fl = SK.white(e) || (ghost && !ghost.plain);
    const al = (ghost ? ghost.a : e.alpha * (e.ghosty > G.t ? 0.5 : 1)) * (cfg.alpha || 1) * (en ? en.al : sp ? Math.min(1, k * 2) : 1); if (wu) x += Math.round(Math.sin(t * 46));
    const lift = (cfg.float ? cfg.float + Math.round(Math.sin(t * 2.4 + e.t) * 1.5) : 0) + Math.round((ghost ? ghost.z || 0 : jumpK(e)) * 14) + (re ? Math.round(re.z) : 0) + (en ? Math.round(en.z) : 0), sq = ghost ? ghost.sq : 1;
    if (!ghost && e.trail) e.trail.forEach((p, i) => drawEnemy(c, Object.assign(Object.create(e), { x: p.x, y: p.y, facing: p.facing, trail: null }), t, { a: 0.1 + i * 0.05, sq: 1, z: p.z }));   // 衝刺／跳躍的殘影
    if (!sp && !ghost && e.alpha > 0.15 && !((e.z || 0) > 12)) shadow(c, x, y, Math.max(3, e.r * K * (PB.kinds[e.kind] || PB.hasMini(e) ? 1.25 : 0.9) * (1 - jumpK(e) * 0.45)));
    let squash = 1; if (!ghost && e.jump) { const q = (e.t - e.jump.t0) / e.jump.dur; squash = q < 0.3 ? 1.16 : q > 0.78 ? 1.06 : 1; } else if (!ghost && e.landT && G.t - e.landT < 0.14) squash = 0.8; if (re) squash *= re.sq; const dn = !ghost && e.dn > G.t ? Math.min(1, (G.t - e.dn0) / 0.16) : 0; if (dn) squash *= 1 - dn * (0.13 + Math.sin(t * 5) * 0.015);   // 破勢：整個人垮下去   // 起跳拉長、落地壓扁
    if (!ghost && !e.boss && !e.mini) { const dt = clamp(G.t - (e._lt === undefined ? G.t : e._lt), 0, 0.05), to = wu ? -0.09 : stk && e.mode !== 'dir' ? 0.13 : 0; e._lt = G.t; e._ln = (e._ln || 0) + (to - (e._ln || 0)) * (1 - Math.exp(-dt * (stk ? 26 : 9))); }   // 起手時重心慢慢往後、出手瞬間往前
    const lean = dn ? (flip ? -0.16 : 0.16) * dn : re && re.ln ? re.ln : !ghost && e.dashing ? (flip ? -0.22 : 0.22) : !ghost && !e.boss && !e.mini && Math.abs(e._ln || 0) > 0.02 ? e._ln * (flip ? -1 : 1) : 0, warp = (squash !== 1 || lean) && e.kind !== 'wisp' && e.kind !== 'ogham' && e.steedT === undefined;   // 衝刺時身體往前傾
    if (warp) { c.save(); c.transform(1 / Math.sqrt(squash), 0, -lean, squash, x - x / Math.sqrt(squash) + lean * y, y - squash * y); }
    if (e.mini && e.mini.id === 'mimic') {                   // 寶箱怪：放大的寶箱怪貼圖，跳起來時嘴巴張開
      const f = e.anim || e.moving || e.jump ? Math.floor(t * 10) % 3 : 0, r = T['chest_mimic_open_anim_f' + f]; if (r) { c.globalAlpha = al; c.save(); c.translate(x, y - lift); if (flip) c.scale(-1, 1); c.drawImage(img, r[0], r[1], r[2], r[3], -16, -30, 32, 32); if (fl) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7 * al; c.drawImage(img, r[0], r[1], r[2], r[3], -16, -30, 32, 32); } c.restore(); c.globalAlpha = 1; }
      if (warp) c.restore(); return;
    }
    if (e.golden && !ghost) glowPx(c, x, y - 8, 14, '#ffd76a');   // 黃金拉布列康發著金光
    if (PB.hasMini(e)) { PB.drawMini(c, e, t, x, y, flip, fl, al, k, ghost); if (warp) c.restore(); return; }   // 菁英小首領：專屬造型
    if (PB.kinds[e.kind]) { PB.draw(c, e, t, x, y, flip, fl, al, k, ghost); if (warp) c.restore(); return; }   // 首領：原尺寸逐格繪製（pxboss.js）
    if (e.kind === 'wisp') {                               // 鬼火：一團飄著的冷光，膨脹要炸時轉紅
      const by = y - Math.round(Math.sin(t * 3 + (e.t || 0)) * 2), im = FOLK.wisp(Math.floor(t * 9 + (e.t || 0)) & 3, wu); c.globalAlpha = al; c.drawImage(fl ? burnOf(im) : im, x - (im.width >> 1), by - im.height + 5 - (wu ? Math.floor(t * 14) & 1 : 0)); c.globalAlpha = 1; return;
    }
    if (e.kind === 'ogham') { c.save(); if (en) { c.beginPath(); c.rect(x - 16, y - 50, 32, 51); c.clip(); } c.globalAlpha = al; const im = FOLK.ogham(wu, Math.floor(t * 4 + e.t) & 3), by = y - Math.round(Math.sin(t * 2 + e.t) * 1.2) + (en ? Math.round((1 - k) * 30) : 0); c.drawImage(fl ? burnOf(im) : im, x - (im.width >> 1), by - im.height + 4); c.restore(); c.globalAlpha = 1; return; }
    const isQ = !!cfg.q, fi = isQ ? poseOf(e, cfg, t, ghost) : 0, src = isQ ? (fl ? QW : Q)[cfg.q][fi] : fl ? white : img;
    const r = isQ ? [0, 0, src.width, src.height] : rectOf(cfg, e.moving || stk, t + e.t, e.anim === 'hurt'), meta = isQ && Q[cfg.q].meta || { leg: 5, hand: [5, 5] }, dir = flip ? -1 : 1, hnd = isQ && Q[cfg.q].hands && Q[cfg.q].hands[fi] || meta.hand, F = !e.boss && !e.mini && e.act && FA[e.act], wrot = F && e.act === 'thrust' && (wu || stk) ? a + Math.PI / 2 : cfg.aim ? a + Math.PI / 2 - dir * 0.2 : dir * swingRot(e, wu ? (F ? F.r[0] : -1.5) : stk ? (F ? F.r[1] : 1.9) : e.anim === 'tired' ? 2.3 : 0.5 + (e.moving ? Math.sin((e._st || 0) * 1.05) * 0.16 : Math.sin(t * 2 + (e.t || 0)) * 0.05), wu ? 9 : stk ? 34 : 11);
    if (e.steedT !== undefined) {                          // 杜拉漢的戰馬：先從地裡升起，再載著主人
      const run = e.mounted && (e.moving || e.mode === 'dir'), fs = fl && e.mounted ? QW.steed : Q.steed, f = fs[(run ? 2 : 0) + Math.floor(t * (run ? 12 : 2.5)) % 2], rise = clamp((G.t - (e._s0 || (e._s0 = G.t))) / 1.1, 0.05, 1);
      if (e.mounted) { const ry = y - 26 - (run ? Math.floor(t * 12) % 2 : 0); blit(c, src, [r[0], r[1], r[2], r[3] - meta.leg - 1], x, ry, s, flip, al, 1); blit(c, f, [0, 0, f.width, f.height], x, y, 2, flip, al, 1); if (cfg.w) weapon(c, cfg.w, x + dir * meta.hand[0] * s, ry + (meta.leg - meta.hand[1]) * s, wrot, s); return; }
      const [hx, hy] = P2(e.sx, e.sy); shadow(c, hx, hy, 14); blit(c, f, [0, 0, f.width, f.height], hx, hy, 2, flip, 1, rise);
    }
    if (e.seal > G.t && stk && !ghost) { sealPx(c, x, y, dir, t, fl); if (warp) c.restore(); return; }   // 海豹女披上海豹皮
    if (!ghost && !fl && isQ && CL.solid(e)) { const m = JX.mask(src, '#ff9a3a'), R1 = [r[0], r[1], r[2], r[3]], A = al * (0.6 + 0.3 * Math.sin(t * 18)); for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1]]) blit(c, m, R1, x + ox, y - lift + 1 + oy, s, flip, A, 1); }   // 橘邊：這一招打不斷
    blit(c, src, [r[0], r[1], r[2], Math.round(r[3] * sq)], x, y - lift + (wu && isQ ? 1 : 0), s, flip, al, k); if (en && en.sil > 0 && isQ) blit(c, JX.mask(src, en.col || '#0c0814'), r, x, y - lift, s, flip, al * en.sil, k); const tn = ghost || fl || !isQ ? null : JX.tint(e, t) || SK.hurtTint(e, t); if (tn) blit(c, JX.mask(src, tn[0]), [r[0], r[1], r[2], Math.round(r[3] * sq)], x, y - lift + (wu ? 1 : 0), s, flip, al * tn[1], k);   // 中了狀態時身體染色
    const archer = cfg.w === 'weapon_bow'; c.globalAlpha = al;   // 武器跟著身體一起變淡
    if (archer && k >= 1 && !ghost) { const pull = wu && e.drawDur ? clamp((G.t - e.drawT0) / (e.drawDur * 0.85), 0, 1) : 0, rel = e.relT !== undefined ? G.t - e.relT : 9; bowPx(c, x + dir * (meta.hand[0] + 2) * s, y - meta.hand[1] * s - lift - 1 + (rel < 0.1 ? 0 : 0), a + (rel < 0.12 ? -dir * 0.08 : 0), pull, rel, fl); }
    else if (cfg.w && k >= 1 && !ghost && !(e.noWep > G.t)) { const w0 = e._wrP; e._wrP = wrot; if (stk && w0 !== undefined && Math.abs(wrot - w0) > 0.22 && Math.abs(wrot - w0) < 3) for (const q of [0.15, 0.4, 0.68]) { c.globalAlpha = al * (0.12 + q * 0.4); weapon(c, cfg.w, x + dir * hnd[0] * s, y - hnd[1] * s - lift, lerp(w0, wrot, q), s, F && F.push ? F.push[1] * q : 0); } c.globalAlpha = al; weapon(c, cfg.w, x + dir * hnd[0] * s, y - hnd[1] * s - lift, wrot, s, F && F.push ? (wu ? F.push[0] : stk ? F.push[1] : 0) : 0); }   // 揮下去的那幾格，武器後面拖著殘影
    c.globalAlpha = 1; if (!ghost && k >= 1) tells(c, e, x + dir * (hnd ? hnd[0] : 4) * s, y - (cfg.w && !cfg.aim ? 18 : 12) * s - lift, x, y - r[3] * s - lift, t, wu);
    if (warp) c.restore();
    if (cfg.coin && !ghost) { const cr = fr('coin_anim', Math.floor(t * 8) % 4); c.drawImage(img, cr[0], cr[1], cr[2], cr[3], x - 3, y - r[3] - 6 - Math.round(Math.sin(t * 5)), cr[2], cr[3]); }
    if (meta.eye && !ghost && k >= 1 && (wu || e.lasers || e.phase)) {   // 巴羅爾的邪眼睜開
      const z = s * 2, ex = x + dir * meta.eye[0] * s, ey = y - meta.eye[1] * s; c.fillStyle = INKC; c.fillRect(ex - z * 2.5 - 1, ey - z - 1, z * 5 + 2, z * 2 + 2); c.fillStyle = e.lasers ? '#fff8d8' : '#ffd0a0'; c.fillRect(ex - z * 2.5, ey - z, z * 5, z * 2); c.fillStyle = e.lasers ? '#ffffff' : '#ff3a0a'; c.fillRect(ex - z, ey - z, z * 2, z * 2); c.fillStyle = INKC; c.fillRect(ex - z / 2, ey - z / 2, z, z);
    }
  }
  /* ---------- 倒下的敵人：拍下最後一格，往被打的方向摔倒，再從上往下化成光點飄走；手上的武器會飛出去 ---------- */
  function newCorpse(e, t) {
    const own = PB.hasMini(e), big = PB.kinds[e.kind] || own && (e.boss || e.mini), cfg = S[e.kind] || S.sluagh, w = own && e.boss ? 244 : big ? 200 : own ? 150 : 64, h = own && e.boss ? 180 : big ? 150 : own ? 96 : 56, cv = mk(w, h), x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
    const o = [PX.ox, PX.oy], sh = G.shakeX; PX.ox = Math.round(w / 2 - e.x * K); PX.oy = Math.round(h - 8 - e.y * K);
    if (e.kind !== 'wisp' && e.kind !== 'ogham') try { const nw = S[e.kind] && S[e.kind].w; if (nw) S[e.kind].w = null; drawEnemy(x, Object.assign({}, e, { flash: 0, trail: null }), t, { a: 1, sq: 1, plain: 1 }); if (nw) S[e.kind].w = nw; } catch (err) { }
    PX.ox = o[0]; PX.oy = o[1];
    const im = x.getImageData(0, 0, w, h), p = im.data, px = []; let y0 = h; for (let i = 3; i < p.length; i += 4) if (p[i] > 40) { px.push(i - 3); y0 = Math.min(y0, i / 4 / w | 0); }
    for (let i = 0; i < px.length; i++) px[i] = [px[i], ((px[i] / 4 / w | 0) - y0) / Math.max(1, h - 8 - y0) + Math.random() * 0.9]; px.sort((a, b) => a[1] - b[1]);
    const quad = ['hound', 'wolf', 'stag', 'bull', 'kelpie', 'catsith'].includes(e.kind), ang = e.hitAng === undefined ? rand(TAU) : e.hitAng, dir = Math.cos(ang) >= 0 ? 1 : -1;
    const q = { cv, x2: x, im, px, n: 0, t: 0, T: e.boss ? 2.6 : big ? 1.7 : 0.95, fall: big ? 0 : quad ? 0.5 : 1, hold: e.boss ? 0.7 : big ? 0.4 : 0.3, w, h, x: e.x * K, y: e.y * K, ang, dir, col: e.hitCol || ['#9fffd8', '#ffb35a', '#a8d8ff', '#ffd08a'][G.run ? G.run.biome : 0], motes: [], sp: e.fell ? 0 : big ? 0 : 26, fell: e.fell, r: e.r };
    if (cfg.w && !big && !e.fell && T[cfg.w]) q.drop = { n: cfg.w, x: 0, y: 0, z: 10, vx: Math.cos(ang) * 40 + rand(-14, 14), vy: Math.sin(ang) * 22, vz: 70, rot: 0, vr: dir * rand(9, 15) };
    if (!e.fled && !e.fell) JX.deathInit(q, e, big);
    if (e.fled) { q.T = 0.55; q.hold = 0; q.fall = 0; q.sp = 0; q.drop = null; } return q;   // 離開或化光散去的：不倒地，直接消散
  }
  function stepCorpse(q, dt) {
    if (q.sty) { JX.deathStep(q, dt); stepDrop(q, dt); return; } if (q.ko && !q.lnd && q.t > 0.44) { q.lnd = 1; BFX.dustWave(q.x / K, q.y / K, 40, { dust: '#c8b898' }, 0.28); Sfx.at('land', { x: q.x / K, y: q.y / K }, 0.7); }
    q.t += dt; q.sp *= Math.exp(-7 * dt); q.x += Math.cos(q.ang) * q.sp * dt; q.y += Math.sin(q.ang) * q.sp * dt * 0.8;
    const u = clamp((q.t - q.hold) / (q.T - q.hold - 0.12), 0, 1), goal = q.fell ? 0 : Math.floor(u * q.px.length), p = q.im.data, big = q.fall === 0;
    if (goal > q.n) { for (; q.n < goal; q.n++) { const i = q.px[q.n][0]; if (Math.random() < (big ? 0.12 : 0.3) && q.motes.length < 240) { const X = i / 4 % q.w - q.w / 2, Y = (i / 4 / q.w | 0) - (q.h - 8), r = rotOf(q), cs = Math.cos(r), sn = Math.sin(r); q.motes.push({ x: X * cs - Y * sn, y: X * sn + Y * cs, vx: rand(-7, 7) + Math.cos(q.ang) * 5, vy: rand(-26, -9), t: 0, l: rand(0.4, 0.9) }); } p[i + 3] = 0; } q.x2.putImageData(q.im, 0, 0); }
    for (const m of q.motes) { m.t += dt; m.x += (m.vx + Math.sin(m.t * 9 + m.y) * 8) * dt; m.y += m.vy * dt; } q.motes = q.motes.filter(m => m.t < m.l); stepDrop(q, dt);
  }
  function stepDrop(q, dt) {
    const d = q.drop; if (d) { d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 260 * dt; d.rot += d.vr * dt; if (d.z < 0) { d.z = 0; d.vz *= -0.35; d.vx *= 0.5; d.vy *= 0.5; d.vr *= 0.35; if (Math.abs(d.vz) < 8) d.vr = 0; } }
  }
  const rotOf = q => { if (!q.fall || q.fell) return 0; if (q.ko) return q.dir * (q.fall === 1 ? Math.PI / 2 : 0.35) * Math.min(1, q.t / 0.44) + q.dir * TAU * easeK(Math.min(1, q.t / 0.44)); const u = clamp(q.t / 0.26, 0, 1), b = u < 0.75 ? u / 0.75 * (u / 0.75) : 1 - Math.sin((u - 0.75) / 0.25 * Math.PI) * 0.12; return q.dir * b * (q.fall === 1 ? Math.PI / 2 : 0.35); };
  function drawDrop(c, q, x, y) { const d = q.drop; if (!d) return; c.globalAlpha = clamp((q.T - q.t) * 4, 0, 1); weapon(c, d.n, x + Math.round(d.x), y + Math.round(d.y - d.z), d.rot + 1.2, 1, 0, true); c.globalAlpha = 1; }
  const easeK = u => 1 - (1 - u) * (1 - u);
  function drawCorpse(c, q) {
    if (q.sty) { const X = Math.round(PX.ox + q.x), Y = Math.round(PX.oy + q.y); JX.deathDraw(c, q, X, Y, shadow); drawDrop(c, q, X, Y); return; }
    const x = Math.round(PX.ox + q.x), y = Math.round(PX.oy + q.y), r = rotOf(q), jit = q.fall === 0 && q.t < q.hold ? Math.round(Math.sin(q.t * 70) * 1.4) : 0;
    c.save();
    if (q.fell) { const u = Math.min(1, q.t / 0.5), z = 1 - u * 0.85; c.globalAlpha = 1 - u * u; c.translate(x, y + u * 16); c.rotate(q.dir * u * 2.4); c.scale(z, z); }   // 掉進深淵：打轉、越來越小
    else { shadow(c, x, y, Math.max(3, (q.r || 18) * K * 0.9) * (1 - clamp(q.t / q.T, 0, 1))); c.translate(x + jit, y - Math.abs(Math.sin(r)) * 4 - (q.ko && q.t < 0.44 ? Math.sin(q.t / 0.44 * Math.PI) * 17 * q.ko : 0)); c.rotate(r); if (q.fall === 0.5) c.scale(1, 1 - 0.3 * clamp(q.t / 0.26, 0, 1)); }
    c.drawImage(q.cv, -(q.w >> 1), -(q.h - 8)); if (q.t < 0.07) { c.globalCompositeOperation = 'lighter'; c.drawImage(q.cv, -(q.w >> 1), -(q.h - 8)); c.drawImage(q.cv, -(q.w >> 1), -(q.h - 8)); } c.restore();
    c.globalAlpha = 1; drawDrop(c, q, x, y);
    for (const m of q.motes) { const k = 1 - m.t / m.l; c.fillStyle = k > 0.75 ? '#ffffff' : q.col; c.globalAlpha = Math.min(1, k * 1.6); c.fillRect(x + Math.round(m.x), y + Math.round(m.y), 1, 1); } c.globalAlpha = 1;
  }
  /* 隨機事件的道具（像素）：許願井、仙女環、寶箱、奧格姆石碑、血誓祭壇 */
  /* ---------- 機關 ---------- */
  function ellPatch(h) {                                     // 淺水與薄冰：先畫好一片，之後只補反光
    const w = Math.round(h.rx * 2 * K), hh = Math.round(h.ry * 2 * K), cv = mk(w + 4, hh + 4), x = cv.getContext('2d'), ice = h.k === 'ice', cols = ice ? ['#d8f0ff', '#9cc8ec', '#b8dcf6'] : G.room.scene.name === '泥炭沼地' ? ['#6a7230', '#3a401a', '#4a5222'] : ['#5aa8b8', '#1c4a5e', '#2a667a'];
    for (let Y = 0; Y < hh + 4; Y++) for (let X = 0; X < w + 4; X++) { const dx = (X - w / 2 - 2) / (w / 2), dy = (Y - hh / 2 - 2) / (hh / 2), an = Math.atan2(dy, dx), d = (h.rx > h.ry * 3 ? Math.pow(Math.pow(Math.abs(dx), 6) + Math.pow(Math.abs(dy), 6), 1 / 6) + Math.sin(X * 0.35 + h.s) * 0.04 : Math.hypot(dx, dy)) + Math.sin(an * 3 + h.s) * 0.05 + Math.sin(an * 7 + h.s * 2) * 0.03; if (d > 1) continue; x.globalAlpha = ice ? 0.62 : 0.72; x.fillStyle = d > 0.92 ? cols[0] : d > 0.8 ? cols[1] : cols[2]; x.fillRect(X, Y, 1, 1); }
    if (ice) { x.globalAlpha = 0.7; x.fillStyle = '#ffffff'; for (let i = 0; i < w * hh / 160; i++) { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * 0.72, X = w / 2 + Math.cos(a) * q * w / 2, Y = hh / 2 + Math.sin(a) * q * hh / 2, L = 3 + Math.random() * 5; for (let j = 0; j < L; j++) x.fillRect(X + j | 0, Y - j * 0.6 | 0, 1, 1); } }
    return cv;
  }
  function hazGround(c, t) {
    const room = G.room;
    for (const q of G.prints || []) { const [x, y] = P2(q.x, q.y); c.globalAlpha = 0.5 * Math.min(1, (3.2 - q.t) * 0.8); c.fillStyle = q.col; const w = q.big ? 4 : 2; if (Math.abs(Math.cos(q.a)) > 0.6) c.fillRect(x - 1, y, w + 1, q.big ? 2 : 1); else c.fillRect(x, y - 1, q.big ? 2 : 1, w + 1); } c.globalAlpha = 1;   // 腳印
    for (const [n, p] of (room.pits || []).entries()) {       // 深處飄著霧與光點
      const [x, y] = P2(p.x, p.y), w = p.w * K, h = p.h * K, col = (room.scene && room.scene.pitGlow) || ['#4fd8b0', '#ff5a1a', '#6aa8ff', '#ff8a4a'][room.biome]; c.fillStyle = col;
      for (let i = 0, m = Math.round(w * h / 300) + 2; i < m; i++) { const u = (t * (0.05 + (i % 3) * 0.02) + i * 0.37 + n * 0.2) % 1, X = x + 3 + ((i * 61.7 + Math.sin(t * 0.5 + i) * 5) % (w - 8) + w - 8) % (w - 8), Y = y + h - 4 - u * (h - 18); if (h < 20) break; c.globalAlpha = 0.5 * Math.sin(u * Math.PI); c.fillRect(Math.round(X), Math.round(Y), i % 4 ? 1 : 5, 1); } c.globalAlpha = 1;
    }
    { const P = G.P; if (P.trail.length && !P.dead) { const dg = P.slots.dash ? P.slots.dash.def.god : ''; if (PX.dashG !== dg) { PX.dashG = dg; const s = Q.cael[ANIM.dash], k = mk(s.width, s.height), z = k.getContext('2d'); z.drawImage(mask(s), 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = dg ? HFX.PAL[dg][dg === 'morrigan' ? 1 : 2] : '#ff9a5a'; z.fillRect(0, 0, s.width, s.height); PX.dashC = k; }   // 衝刺殘影：主角的剪影
      let lx = 1e9, ly = 0; for (const tr of P.trail) { if (Math.hypot(tr.x - lx, tr.y - ly) < 34) continue; lx = tr.x; ly = tr.y; const [x, y] = P2(tr.x, tr.y), s = PX.dashC; c.globalAlpha = 0.55 * (1 - tr.t / 0.25); c.save(); c.translate(x, 0); if (P.dashDx < 0) c.scale(-1, 1); c.drawImage(s, -(s.width >> 1), y - s.height); c.restore(); } c.globalAlpha = 1; } }
    if (!room.haz) return; const on = room.hzOn === undefined ? 1 : room.hzOn;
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
  /* ---------- 可破壞物、魂燈、環幣 ---------- */
  const POTS = {};
  function potSpr(k, v) {
    const n = v < 0.5 ? 0 : 1, id = k + n; if (POTS[id]) return POTS[id]; const c = mk(18, 20), x = c.getContext('2d'), R = (col, X, Y, w, h) => { x.fillStyle = col; x.fillRect(X, Y, w, h); }, E = (col, cx, cy, rx, ry) => { for (let j = -ry; j <= ry; j++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - j * j / (ry * ry + 0.5)))); R(col, cx - hw, cy + j, hw * 2 + 1, 1); } };
    if (k === 'urn' || k === 'gold' || k === 'jar') { const A = k === 'gold' ? ['#f2c14a', '#fff0b0', '#b8862a', '#b5332d'] : k === 'jar' ? ['#4a5a68', '#8a9aa8', '#2e3a46', '#7dff9a'] : n ? ['#b8683e', '#dc9468', '#7e4226', '#f0d8b0'] : ['#8a94a0', '#b8c2cc', '#5a626c', '#4aa0e0']; E(A[0], 9, 12, 5, 5); R(A[1], 5, 9, 2, 5); R(A[2], 12, 10, 2, 5); R(A[0], 7, 5, 5, 3); R(A[1], 6, 4, 7, 2); R(A[2], 7, 17, 5, 1); R(A[3], 5, 11, 9, 1); if (k === 'jar') { R('#7dff9a', 7, 10, 5, 4); R('#e8ffe8', 8, 11, 3, 2); R('#7dff9a', 8, 3, 3, 2); } else if (n) R(A[3], 6, 13, 7, 1); else for (let i = 0; i < 4; i++) R(A[3], 5 + i * 2 + (i > 1 ? 1 : 0), 13, 1, 1); }
    else if (k === 'crate') { R('#7a5636', 3, 5, 13, 12); R('#9a7248', 3, 5, 13, 2); R('#54381f', 3, 15, 13, 2); R('#54381f', 3, 10, 13, 1); R('#b08858', 4, 7, 2, 8); R('#54381f', 13, 7, 2, 8); for (let i = 0; i < 7; i++) R('#54381f', 6 + i, 14 - i, 1, 1); }
    else if (k === 'barrel' || k === 'mead') { E('#7a5232', 9, 11, 6, 6); R('#9a6e46', 5, 7, 2, 8); R('#54361e', 13, 8, 1, 7); R('#a8a8b4', 3, 8, 13, 1); R('#a8a8b4', 3, 14, 13, 1); R('#54361e', 6, 4, 7, 2); if (k === 'mead') { R('#fff0c0', 5, 3, 9, 3); R('#ffffff', 6, 2, 3, 2); R('#ffe08a', 12, 6, 1, 3); } }
    else if (k === 'bones') { E('#d8d0b8', 9, 14, 6, 3); R('#a89e86', 4, 16, 11, 1); R('#f4f0e0', 5, 7, 7, 6); R('#d8d0b8', 6, 13, 5, 1); R('#1b1420', 6, 9, 2, 2); R('#1b1420', 9, 9, 2, 2); R('#e8e2d0', 11, 11, 5, 1); R('#e8e2d0', 15, 10, 1, 3); if (n) R('#e8e2d0', 2, 13, 5, 1); }
    else if (k === 'shroom') { R('#f0e8d8', 8, 10, 3, 7); R('#c8bea8', 10, 11, 1, 6); const C = n ? ['#e07ab8', '#f8b8e0'] : ['#9a78f0', '#cdb8ff']; E(C[0], 9, 8, 6, 3); R(C[1], 5, 6, 4, 1); R('#ffffff', 6, 8, 1, 1); R('#ffffff', 11, 7, 2, 1); R('#f0e8d8', 13, 13, 2, 4); R(C[0], 12, 12, 4, 2); }
    else if (k === 'crystal') { for (const [X, h, w] of [[5, 7, 3], [8, 13, 4], [13, 8, 3]]) for (let j = 0; j < h; j++) { const q = Math.min(1, j / 4), ww = Math.max(1, Math.round(w * q)); R('#9cbcf8', X + ((w - ww) >> 1), 17 - h + j, ww, 1); R('#f0f8ff', X + ((w - ww) >> 1), 17 - h + j, 1, 1); } }
    else if (k === 'clam') { E('#e8a8b0', 9, 14, 6, 3); E('#f8d8d4', 9, 9, 6, 4); for (let i = 0; i < 4; i++) R('#e0a0a8', 5 + i * 3, 6 + (i % 3 ? 0 : 2), 1, 5); R('#1b1420', 4, 13, 11, 1); R('#ffffff', 8, 12, 3, 2); }
    return POTS[id] = outline(c);
  }
  function terrainTall(c, t, list) {
    const room = G.room;
    for (const p of room.pots || []) if (!p.dead) list.push({ y: p.y, f: () => { const [x, y] = P2(p.x, p.y), s = potSpr(p.k, p.v), w = p.wob > 0 ? Math.round(Math.sin(p.wob * 40) * 1.4) : 0, fz = p.fuse ? Math.sin(t * 50) > 0 : false; shadow(c, x, y, 5); if (p.k === 'jar') glowPx(c, x, y - 7, p.fuse ? 22 : 9 + Math.sin(t * 3 + p.v * 9) * 2, '#7dff9a'); c.drawImage(s, x - 9 + w + (p.fuse ? Math.round(Math.sin(t * 70)) : 0), y - 18); if (fz) { c.globalCompositeOperation = 'lighter'; c.drawImage(s, x - 9, y - 18); c.drawImage(s, x - 9, y - 18); c.globalCompositeOperation = 'source-over'; }
      if (p.fuse) { c.strokeStyle = 'rgba(125,255,154,0.8)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 125 * K, 0, TAU); c.stroke(); } if (p.k === 'gold' && Math.sin(t * 3 + p.v * 20) > 0.86) { c.fillStyle = '#ffffff'; c.fillRect(x - 3, y - 14, 3, 1); c.fillRect(x - 2, y - 15, 1, 3); } } });
    for (const l of room.lamps || []) list.push({ y: l.y, f: () => { const [x, y] = P2(l.x, l.y), R = (col, X, Y, w, h) => { c.fillStyle = col; c.fillRect(X, Y, w, h); }; shadow(c, x, y, 8); if (!l.lit) { c.strokeStyle = l.on ? 'rgba(157,255,224,0.9)' : 'rgba(157,255,224,0.35)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 100 * K, 0, TAU); c.stroke(); c.strokeStyle = '#e8fff6'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 100 * K, -Math.PI / 2, -Math.PI / 2 + TAU * l.k); c.stroke(); }
      R(OUT, x - 6, y - 3, 13, 5); R('#5a6470', x - 5, y - 2, 11, 3); R(OUT, x - 3, y - 14, 7, 12); R('#7a8490', x - 2, y - 13, 5, 10); R('#9aa4b0', x - 2, y - 13, 2, 10); R(OUT, x - 6, y - 25, 13, 12); R('#5a6470', x - 5, y - 24, 11, 10); R(l.lit ? '#d8fff0' : l.k > 0 ? '#3a8a78' : '#1a2028', x - 3, y - 22, 7, 7); R(OUT, x - 7, y - 28, 15, 4); R('#7a8490', x - 6, y - 27, 13, 2);
      if (l.lit || l.k > 0) { const k = l.lit ? 1 : l.k; glowPx(c, x, y - 18, 10 + 16 * k + Math.sin(t * 9) * 1.5, '#9dffe0'); R('#ffffff', x - 1, y - 20 + (Math.floor(t * 8) & 1), 3, 4); } } });
    for (const q of G.coins || []) if (q.t > 0) list.push({ y: q.y + 2, f: () => { const [x, y] = P2(q.x, q.y, q.z), r = fr('coin_anim', Math.floor(t * 12 + q.vx) % 4); c.drawImage(img, r[0], r[1], r[2], r[3], x - (r[2] >> 1), y - r[3], r[2], r[3]); } });
  }
  function hazTall(c, t, list) {                             // 會和角色前後遮擋的部分：荊棘、噴柱、旋轉的火球
    const room = G.room; if (!room.haz) return; const on = room.hzOn === undefined ? 1 : room.hzOn;
    for (const h of room.haz) {
      if (h.k === 'bramble' && !h.cut) list.push({ y: h.y - 6, f: () => { const [X0, Y0] = P2(h.x, h.y); if (!h.px) { const m = h.px = mk(44, 44), q0 = m.getContext('2d'), x = 22, y = 32, R = (col, X, Y, w, q) => { q0.fillStyle = col; q0.fillRect(Math.round(X), Math.round(Y), w, q); }; for (let k = 0; k < 3; k++) for (let i = -7; i <= 7; i++) { const X = x + i, Y = y - 3 - k * 3 + Math.sin(i * 0.8 + k * 2 + h.s * 9) * 2.4 + i * i * 0.05; R(OUT, X, Y + 1, 1, 2); R(k === 1 ? '#6a9a44' : '#456e30', X, Y, 1, 2); if ((i + k * 2 + 9) % 5 === 0) R('#d8e8b0', X, Y - 2, 1, 2); } R(h.s < 0.5 ? '#d83a5a' : '#b87ae0', x - 3 + h.s * 6, y - 10, 2, 2); } c.drawImage(h.px, X0 - 22, Y0 - 32); } });   // 荊棘不會動，畫一次就好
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
    } else if (o.kind === 'hourglass') {                      // 拉布列康的沙漏
      const v = G.room.vault || {}, q = v.state === 'run' ? clamp(v.t / 12, 0, 1) : v.state === 'done' ? 0 : 1; shadow(c, x, y, 8); if (!o.used) glowPx(c, x, y - 14, 18, '#ffd76a'); R(OUT, x - 9, y - 3, 18, 5); R('#b8862a', x - 8, y - 2, 16, 3); R(OUT, x - 9, y - 30, 18, 5); R('#f2c14a', x - 8, y - 29, 16, 3); R('#b8862a', x - 8, y - 25, 2, 22); R('#b8862a', x + 6, y - 25, 2, 22);
      for (let j = 0; j < 22; j++) { const d = Math.abs(j - 11) / 11, hw = 1 + Math.round(d * 4), top = j < 11, on = top ? j > 11 - 11 * q : j > 11 + 11 * q; R(on ? '#ffe08a' : 'rgba(220,240,255,0.35)', x - hw, y - 25 + j, hw * 2, 1); } if (v.state === 'run') R('#ffe08a', x - 1, y - 14, 1, 11);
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
  /* 凱爾該擺哪個姿勢 */
  function heroPose(P, t, k, mv) {
    const st = stepPhase(P, 13.5), hp = P.hp / P.maxHp, fresh = v => v !== undefined && G.t - v;
    if (P.moving || k >= 0 || P.dashT > 0 || G.enemies.some(e => !e.dead && !e.passive)) P._idle = t;
    if (P.fallT > 0) return ANIM.hurt; if (P.dashT > 0) return ANIM.dash; if (G.hurtFlash > 0.62) return ANIM.hurt;
    if (fresh(P.castAt) !== false && G.t - P.castAt < 0.26) return G.t - P.castAt < 0.07 ? ANIM.cast[1] : have('cael', 23); if (P.holdAt !== undefined && G.t - P.holdAt < 0.7) return ANIM.cast[0]; if (k < 0 && (P.chg || P.gd) && !P.moving) return have('cael', P.gd ? 30 : ({ sword: 24, spear: 30, fists: 28, bow: 26 })[P.weapon] || 24);
    if (k >= 0 && k < 0.92) {                                // 每一招各有自己的姿勢：蓄、出、收
      const H = i => have('cael', i), W = P.weapon, S = ANIM.strike;
      if (W === 'bow') return k < 0.6 ? H(23) : S[1];         // 命中的那一格就是出手的姿勢，蓄的樣子留給會蓄的招
      if (mv === 'bash' || mv === 'ram') return k < 0.72 ? H(31) : S[1];
      if (mv === 'smash' || mv === 'edge') return k < 0.2 ? H(29) : k < SK.HIT - 0.05 ? H(27) : k < 0.8 ? H(22) : S[1];
      if (mv === 'back' || mv === 'sweep') return k < 0.62 ? H(25) : S[1];
      if (mv === 'rush') return W === 'sword' ? (k < 0.75 ? S[0] : S[1]) : k < 0.8 ? H(31) : S[1]; if (mv === 'knee') return k < 0.6 ? H(27) : k < 0.85 ? H(31) : S[1];
      if (mv === 'jab') return k < 0.7 ? H(31) : S[1]; if (mv === 'twin') return k > 0.36 && k < 0.5 ? H(30) : H(31);
      if (mv === 'jabL') return k < 0.7 ? H(23) : S[1]; if (mv === 'jabR') return k < 0.7 ? H(31) : S[1]; if (mv === 'hook') return S[0]; if (mv === 'upper') return H(25); if (mv === 'palm') return k < 0.26 ? H(28) : H(23);
      if (mv === 'spc') return W === 'sword' ? (k < 0.1 ? H(24) : Math.floor(k * 6) % 2 ? S[0] : H(25)) : W === 'spear' ? (k < 0.14 ? H(26) : S[0]) : k < 0.4 ? H(28) : H(31);
      return S[k < 0.62 ? 0 : 1];
    }
    if (P.moving || walkOff(P)) return ANIM.run[walkOff(P) ? Math.floor(t * 13) % 6 : st];
    if (hp < 0.3) return ANIM.tired[Math.floor(t * 3.4) % 2];
    if (t - (P._idle || t) > 5) return ANIM.rest;
    return t % 3.3 < 0.13 ? ANIM.blink : ANIM.idle[Math.floor(t * 2) % 2];
  }
  /* 進房時從門口走進來、出門時往門裡走：只影響畫面，不影響操作 */
  function walkOff(P) {
    const age = G.t - (G.room ? G.room.t0 || 0 : 0); if (age < 0.42 && !P.moving && P.dashT <= 0 && G.room && Math.hypot(P.x - (G.room.W - 120), P.y - (G.room.H - 120)) < 60) { const q = Math.pow(1 - age / 0.42, 1.4); return [15 * q, 15 * q]; }
    if (P.exit && G.fade.dir === 1) { const q = clamp(G.fade.a, 0, 1); return [P.exit[0] * 20 * q, P.exit[1] * 20 * q]; } return null;
  }
  /* 披風：六個點串起來，跟著身體跑、有慣性，停下來會盪回去 */
  let CG = null;
  function cape(c, P, x, y, dir, t, low) {
    const ax = x - PX.ox - dir * 3, ay = y - PX.oy - 15 + low, C = P._cape && Math.hypot(P._cape[0][0] - ax, P._cape[0][1] - ay) < 40 ? P._cape : (P._cape = Array.from({ length: 6 }, (_, i) => [ax - dir * i * 0.4, ay + i * 2.3])), dt = clamp(G.t - (P._ct === undefined ? G.t : P._ct), 0, 0.05); P._ct = G.t;
    const sp = Math.min(1, Math.hypot(P.vx || 0, P.vy || 0) / 330) + (P.dashT > 0 ? 1 : 0); C[0][0] = ax; C[0][1] = ay;
    for (let i = 1; i < 6; i++) { const p = C[i], q = C[i - 1], fl = Math.sin(t * (7 + sp * 7) - i * 0.9) * (0.25 + sp * 0.7), tx = q[0] - dir * (0.45 + sp * 0.5) , ty = q[1] + 2.35 - sp * 0.5 + fl * 0.5, k = 1 - Math.exp(-dt * (26 - i * 2.6)); p[0] += (tx - p[0]) * k + fl * dt * 6; p[1] += (ty - p[1]) * k; const dx = p[0] - q[0], dy = p[1] - q[1], d = Math.hypot(dx, dy) || 1, m = 3.1; if (d > m) { p[0] = q[0] + dx / d * m; p[1] = q[1] + dy / d * m; } if (p[1] > y - PX.oy - 1) p[1] = y - PX.oy - 1; }
    /* 布面：沿著脊線往兩側攤開，摺子跟著布身起伏，最下面一道鑲邊；先算進小格子，再描邊、上色 */
    const CC = HFX.capeCol(P), W = 52, H = 46, ox = Math.round(ax) - 26, oy = Math.round(ay) - 14, g = CG || (CG = new Uint8Array(W * H)); g.fill(0); let L = 0; const D = [0]; for (let i = 1; i < 6; i++) D.push(L += Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1])); const n = Math.max(8, Math.ceil(L * 1.8));
    for (let j = 0; j <= n; j++) {
      const s = L * j / n; let i = 0; while (i < 4 && D[i + 1] < s) i++; const f = (s - D[i]) / Math.max(0.01, D[i + 1] - D[i]), u = j / n, A = C[Math.max(0, i - 1)], B = C[i], E = C[i + 1], F = C[Math.min(5, i + 2)], X = lerp(B[0], E[0], f), Y = lerp(B[1], E[1], f), tx = lerp(E[0] - A[0], F[0] - B[0], f), ty = lerp(E[1] - A[1], F[1] - B[1], f), d = Math.hypot(tx, ty) || 1, nx = -ty / d, ny = tx / d, w = (3.6 + u * (4.9 - sp * 0.9)) / 2, wv = Math.sin(t * (6 + sp * 5) - u * 5) * (0.2 + sp * 0.5) * u, m = Math.ceil(w * 3.4);
      for (let q = -m; q <= m; q++) { const v = q / m, hem = Math.sin(v * 7 + t * 5) * 0.5 * u, px = Math.floor(X + nx * (v * w + wv) + tx / d * hem) - ox, py = Math.floor(Y + ny * (v * w + wv) + ty / d * hem) - oy; if (px < 1 || py < 1 || px >= W - 1 || py >= H - 1) continue;
        const fold = Math.sin(v * 5.2 + u * 1.7 + Math.sin(t * (3 + sp * 4) - u * 3) * 0.9), lit = 0.5 + fold * 0.42 - v * dir * 0.26 - (u < 0.2 ? 0.34 : 0) + ((px + py) & 1 ? 0.07 : -0.07); g[py * W + px] = u > 0.86 ? (lit > 0.42 ? 6 : 7) : u > 0.8 ? 1 : lit > 0.8 ? 4 : lit > 0.44 ? 3 : lit > 0.16 ? 2 : 1; }
    }
    const Z = CC.z || (CC.z = [OUT, shade(CC.d, -0.35), CC.d, CC.m, CC.s, CC.s, CC.h, shade(CC.h, -0.3)]), bx = PX.ox + ox, by = PX.oy + oy; c.fillStyle = OUT;
    for (let y1 = 0; y1 < H; y1++) { let x0 = -1; for (let x1 = 0; x1 <= W; x1++) { const k = y1 * W + x1, on = x1 < W && (g[k] || (x1 && g[k - 1]) || (x1 < W - 1 && g[k + 1]) || (y1 && g[k - W]) || (y1 < H - 1 && g[k + W])); if (on) { if (x0 < 0) x0 = x1; } else if (x0 >= 0) { c.fillRect(bx + x0, by + y1, x1 - x0, 1); x0 = -1; } } }
    for (let y1 = 1; y1 < H - 1; y1++) for (let x1 = 1; x1 < W - 1;) { const q = g[y1 * W + x1]; let x2 = x1 + 1; if (q) { while (x2 < W - 1 && g[y1 * W + x2] === q) x2++; c.fillStyle = q === 6 && CC.el && Math.floor(t * 9 + x1) % 3 === 0 ? CC.s : Z[q]; c.fillRect(bx + x1, by + y1, x2 - x1, 1); } x1 = x2; }
  }
  /* 倒下：往後摔在地上，身下漫開一圈暗紅的光，光點慢慢升起 */
  function drawFallen(c, P, x, y, flip, t) {
    if (P._dt === undefined || t < P._dt) P._dt = t; const u = t - P._dt, q = clamp(u / 0.34, 0, 1), r = (flip ? 1 : -1) * Math.PI / 2 * (q < 0.8 ? Math.pow(q / 0.8, 2) : 1 - Math.sin((q - 0.8) * 5 * Math.PI) * 0.1), s = Q.cael[ANIM.hurt];
    const R = Math.min(1, Math.max(0, u - 0.25) * 1.6) * 17; if (R > 1) { c.fillStyle = 'rgba(120,12,22,0.55)'; c.beginPath(); c.ellipse(x, y, R, R * 0.5, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,90,80,0.7)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, R, R * 0.5, 0, 0, TAU); c.stroke(); }
    c.save(); c.translate(x, y - 3); c.rotate(r); c.drawImage(s, -(s.width >> 1), -s.height + 6); c.restore();
    for (let i = 0; i < 12; i++) { const k = (u * 0.6 + i * 0.083) % 1; if (u < 0.35 + i * 0.05) continue; c.globalAlpha = 1 - k; c.fillStyle = i % 3 ? '#ff6a5a' : '#ffd0a0'; c.fillRect(Math.round(x + Math.sin(i * 2.4) * 13 + Math.sin(t * 3 + i) * 2), Math.round(y - 2 - k * 30), 1, 1); } c.globalAlpha = 1;
  }
  function drawPlayer(c, P, t) {
    const [x0, y0] = P2(P.x, P.y), a = scrAng(P.dashT > 0 ? Math.atan2(P.dashDy, P.dashDx) : P.moving && P.swingT <= 0 ? P.moveAng : P.aim), k = P.swingT > 0 ? 1 - P.swingT : -1, flip = Math.cos(a) < 0 !== (k >= 0.1 && k < 0.85 && P.move === 'spc' && P.weapon === 'sword' && Math.floor(k * 6) % 2 === 1), e = k >= 0 ? ease(k) : 0, W = P.weapon, sg = Math.sin(Math.max(0, k) * Math.PI), mv = k >= 0 ? P.move : '';
    const fs = Q.cael, hpi = heroPose(P, t, k, mv), spr = fs[hpi];
    if (P.dead) { drawFallen(c, P, x0, y0, flip, t); return; }
    if (!P._air) shadow(c, x0, y0, 6);
    // 身體：出手時往前壓、重招先跳起再落地
    const fx = Math.cos(a), fy = Math.sin(a); let lean = k >= 0 ? SK.lean(mv, k) : 0, hop = 0;
    if (mv === 'smash' || mv === 'edge') hop = k < SK.HIT - 0.05 ? out(k / (SK.HIT - 0.05)) * 7 : Math.max(0, 7 * (1 - (k - SK.HIT + 0.05) / 0.05));
    if (mv === 'upper') hop = pulse(k, 0.1, 0.7) * 3; if (mv === 'knee') hop = pulse(k, 0, 0.75) * 7;
    const wo = walkOff(P) || [0, 0], fallK = P.fallT > 0 ? 1 - P.fallT / 0.5 : 0, x = Math.round(x0 + fx * lean + wo[0]), y = Math.round(y0 + fy * lean * 0.5 - hop + wo[1]);
    if (fallK) { c.save(); c.globalAlpha = 1 - fallK * fallK; c.translate(x, y + fallK * 14); c.rotate(fallK * 2.2); c.scale(1 - fallK * 0.8, 1 - fallK * 0.8); c.drawImage(spr, -(spr.width >> 1), -spr.height); c.restore(); return; }
    const TT = {}, tintS = (i, col) => { const key = i + col; if (PX._hg && PX._hg[key]) return PX._hg[key]; const s = fs[have('cael', i)], m = mk(s.width, s.height), z = m.getContext('2d'); z.drawImage(mask(s), 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = col; z.fillRect(0, 0, s.width, s.height); return (PX._hg = PX._hg || {})[key] = m; };
    for (const g of (P.pv ? P.shots : G.shots) || []) { const u = (t - g.t) / 0.22; if (u < 0.05 || u > 1) continue; const s = tintS(g.f, HFX.PAL[g.el][2]), [X, Y] = P2(g.x, g.y); c.globalAlpha = 0.42 * (1 - u); c.save(); c.translate(X, 0); if (g.flip) c.scale(-1, 1); c.drawImage(s, -(s.width >> 1), Y - s.height); c.restore(); } c.globalAlpha = 1;   // 出招時留下的殘影
    if (P.boons.mo_blood && P.blood) { const s = tintS(hpi, '#ff2a40'), n = Math.min(10, P.blood), O = n > 5 ? [[-2, 0], [2, 0], [0, -2], [-1, -1], [1, -1]] : [[-1, 0], [1, 0], [0, -1]]; c.globalAlpha = 0.35 + n * 0.045 + Math.sin(t * 9) * 0.1; for (const [ox, oy] of O) { c.save(); c.translate(x + ox, 0); if (flip) c.scale(-1, 1); c.drawImage(s, -(s.width >> 1), y - s.height + oy); c.restore(); } c.globalAlpha = 1; }   // 戰狂：一圈血紅的輪廓，殺越多越亮
    if (P.ctrT > 0 && !P.pv) { const s = tintS(hpi, '#cfeaff'); c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 22); for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1]]) { c.save(); c.translate(x + ox, 0); if (flip) c.scale(-1, 1); c.drawImage(s, -(s.width >> 1), y - s.height + oy); c.restore(); } c.globalAlpha = 1; }   // 看破之後：一圈藍白的光，提醒下一擊會加重
    if (P.boons.ep_dodge) { const i = hpi; for (const o of [-1, 1]) { const s = tintS(i, '#9be86b'); c.globalAlpha = 0.2 + Math.sin(t * 4 + o) * 0.08; c.save(); c.translate(x + o * (3 + Math.sin(t * 2.3 + o) * 2), 0); if (flip) c.scale(-1, 1); c.drawImage(s, -(s.width >> 1), y - s.height); c.restore(); } c.globalAlpha = 1; }   // 幻影：身影左右晃
    const al = P.inv > 0 && P.dashT <= 0 && !P.ex && Math.sin(t * 40) > 0 ? 0.45 : 1, r = [0, 0, spr.width, spr.height], pi = hpi, rest = pi === ANIM.rest, hd = fs.hands[pi], act = k >= 0 && k < 0.92, gk = P.gainT !== undefined && k < 0 && G.t - P.gainT < 0.95 && !P.moving && P.dashT <= 0, hx = gk ? x + (flip ? -3 : 3) : x + (flip ? -1 : 1) * (act && pi < 20 ? 5 : hd[0]), hy = gk ? y - 21 : y - (act && pi < 20 ? 9 : hd[1] - 1), back = Math.sin(a) < -0.3 && !rest, wob = P.moving ? Math.sin(P._st * 1.05) * 0.14 : Math.sin(t * 2) * 0.04;
    const fist = (px, py, alpha, bare) => HFX.fist(c, P, px, py, a, alpha, bare, k >= 0); P._fi = pi; P._ff = flip; P._fx = x; P._fy = y; P._ft = t;
    const fistAt = (hand, q) => {                            // 拳頭的位置：hand＝-1 左手、1 右手、0 雙手；q＝這一招的進度
      const sx = -fy, sy = fx, cx = x, cy = y - 9, side = hand || 1;
      let f = 4, sd = 4 * side, up = 0;
      if (mv === 'jabL' || mv === 'jabR') { f += 16 * SK.ext(q); sd = 2 * side; }
      else if (mv === 'hook') { const th = q < 0 ? 0.35 - q * 7 : lerp(0.35, -0.7, out(Math.min(1, q * 1.7))), R = 13 * SK.ext(Math.max(0, q), 0.3, 0.6) + 4; f = Math.cos(th) * R + 2; sd = Math.sin(th) * R * side; }
      else if (mv === 'upper') { f += 9 * SK.ext(q, 0.3); up = q < 0 ? 4 + q * 40 : q < 0.3 ? 4 + 11 * out(q / 0.3) : 15 * SK.ext(q - 0.3, 0.05, 0.6); sd = side; }
      else if (mv === 'knee') { f += 14 * SK.ext(q, 0.3); sd = 3; }
      else if (mv === 'palm') { f += q < 0.24 ? -5 * out(Math.max(0, q) / 0.24) : 18 * SK.ext(q - 0.25, 0.2, 0.5); sd = 3 * (hand ? side : 1); }
      else if (mv === 'spc') { f += 16 * out(pulse(q, 0.25, 1)); sd = 3 * (hand ? side : 1); }
      return [cx + fx * f + sx * sd, cy + fy * f * 0.6 + sy * sd * 0.6 - up];
    };
    const since = G.t - (P.atkAt === undefined ? -9 : P.atkAt), rec = k < 0 && P._wr !== undefined && since < 0.38 ? clamp((since - 0.2) / 0.18, 0, 1) : 1, twirl = k < 0 && P.finAt !== undefined && G.t - P.finAt > 0.4 && G.t - P.finAt < 0.78 && !P.moving && P.dashT <= 0 ? ease((G.t - P.finAt - 0.4) / 0.38) * TAU : 0, lags = P.boons.ep_haste || P.mods.swift ? [0.3, 0.22, 0.14, 0.07] : [0.16, 0.08];   // rec：收招時武器慢慢放下；twirl：終結技打完轉一圈劍花
    const wp = () => {
      if (W === 'sword') {
        const dir = P.swingDir || 1, idle = gk ? P.pvRot || 0 : rest ? Math.PI : (flip ? -1 : 1) * (P.dashT > 0 ? 2.1 : 0.6 + wob + twirl), rot = P.exR !== undefined ? P.exR : P.chg && k < 0 ? CHG.hold(P, a, flip)[0] : k >= 0 ? SK.rot(mv, a, k, flip, dir) : rec < 1 ? angLerp(P._wr, idle, ease(rec)) : idle; if (k >= 0 || P.chg) P._wr = rot;
        if (k >= 0 && k < 0.85) lags.forEach((lag, i) => HFX.weapon(c, P, hx, hy, SK.rot(mv, a, k - lag, flip, dir), 0, 0.16 + i * (0.4 / lags.length), true, t));   // 劍的殘影
        HFX.weapon(c, P, hx + (rest && !gk ? (flip ? -2 : 2) : 0), rest && !gk ? y - 14 : hy, rot, 0, 1, false, t, k >= 0 ? SK.stretch(mv, k) : 0);
      } else if (W === 'spear') {
        if (P.thrAt !== undefined && G.t - P.thrAt < 0.42) { const u = (G.t - P.thrAt) / 0.42; if (u > 0.55) HFX.weapon(c, P, hx, hy, (flip ? -1 : 1) * 0.35, 0, (u - 0.55) * 2.2, false, t); return; }   // 槍投出去了：手上空一下，再聚回來
        const idle = gk ? P.pvRot || 0 : (flip ? -1 : 1) * (P.dashT > 0 ? 1.7 : rest ? 0.02 : 0.35 + wob + twirl); let rot = k >= 0 ? a + Math.PI / 2 : rec < 1 ? angLerp(P._wr, idle, ease(rec)) : idle, push = 0;
        if (mv === 'rush') { push = SK.push(mv, k); for (const q of [6, 12, 18]) HFX.weapon(c, P, hx, hy, rot, push - q, 0.24, true, t); }
        else if (mv === 'jab') { push = SK.push(mv, k); if (k < 0.6) for (const q of [5, 10, 15]) HFX.weapon(c, P, hx, hy, rot, push - q, 0.25 - q * 0.007, true, t); }
        else if (mv === 'twin') { push = SK.push(mv, k); const o0 = k < 0.45 ? 0.07 : -0.07; rot += o0; for (const o of [-0.14, 0.14]) HFX.weapon(c, P, hx, hy, rot + o, push * 0.7, 0.22, true, t); }   // 兩下快刺
        else if (mv === 'sweep') { rot = SK.spearRot(a, k, P.swingDir); push = 3 + 6 * SK.ext(k, 0.3, 0.5); if (k < 0.8) lags.forEach((lag, i) => HFX.weapon(c, P, hx, hy, SK.spearRot(a, k - lag, P.swingDir), push, 0.16 + i * (0.4 / lags.length), true, t)); }
        else if (k >= 0) push = sg * 8; if (k >= 0) P._wr = rot;
        if (P.chg && k < 0) { const q = CHG.hold(P, a, flip); rot = q[0]; push = q[1]; P._wr = rot; } if (P.exR !== undefined) { rot = P.exR; push = 4; } HFX.weapon(c, P, hx, hy, rot, push, 1, false, t, k >= 0 ? SK.stretch(mv, k) : 0);
      } else if (W === 'shield') {
        const dir = P.swingDir || 1, idle = gk ? P.pvRot || 0 : (flip ? -1 : 1) * (P.dashT > 0 ? 2.1 : P.gd ? 1.9 : 0.9 + wob), sw = mv === 'back' || mv === 'edge', rot = k >= 0 && sw ? SK.rot(mv, a, k, flip, dir) : k >= 0 ? (flip ? -1 : 1) * 2.2 : rec < 1 && P._wr !== undefined ? angLerp(P._wr, idle, ease(rec)) : idle; if (k >= 0) P._wr = rot;
        if (k >= 0 && k < 0.85 && mv === 'back') lags.forEach((lag, i) => HFX.weapon(c, P, hx, hy, SK.rot(mv, a, k - lag, flip, dir), 0, 0.16 + i * (0.4 / lags.length), true, t));
        CHG.hands(c, P, x, y, hx, hy, a, k, mv, flip, t, rot, idle);
      } else if (W === 'bow') HFX.sling(c, P, hx, hy, a, k, t, flip ? -1 : 1);
      else {                                                 // 雙拳：出手的那隻往前，另一隻收在身前；連打時帶出一串拳影
        const act = P.hand === undefined ? 1 : P.hand;
        if (k >= 0 && k < 0.7 && /^jab|^hook/.test(mv)) { const n = lags.length > 2 ? 5 : 3; for (let i = 0; i < n; i++) { const q = Math.sin((P.combo || 0) * 12.9 + i * 78.2 + Math.floor(t * 30)) * 0.5, d = 9 + ((i * 5 + Math.floor(t * 40)) % 12); fist(x + fx * d - fy * q * 20, y - 9 + fy * d * 0.8 + fx * q * 14, 0.3, true); } }
        for (const hand of [-1, 1]) {
          const moving = k >= 0 && (act === 0 || hand === act);
          if (moving && k < 0.8) for (const lag of [0.14, 0.07]) { const [gx, gy] = fistAt(hand, k - lag); fist(gx, gy, 0.3, true); }
          const [px, py] = moving ? fistAt(hand, k) : gk ? [x + hand * 9, y - 19] : [x + fx * (3 + 4 * hand) - fy * 5 * hand, y - 8 + fy * 2 + Math.abs(fx) * hand * 1.5];
          fist(px, py, 1);
        }
      }
    };
    const cp = () => cape(c, P, x, y, flip ? -1 : 1, t, P.dashT > 0 ? 3 : (POSES[pi].bob || 0)); if (!back) cp();
    const bobY = POSES[pi].bob || 0, d1 = flip ? -1 : 1; HFX.under(c, P, x, y, t, d1); HFX.orbs(c, P, x, y, t, false);
    if (back) wp(); blit(c, spr, r, x, y, 1, flip, al, 1); const ht = P.pv ? null : CL.heroTint(P, t); if (ht) blit(c, JX.mask(spr, ht[0]), r, x, y, 1, flip, al * ht[1], 1); if (back) cp(); HFX.over(c, P, x, y, t, d1, P.moving, bobY); if (!back) wp(); HFX.orbs(c, P, x, y, t, true);
    if (P.dashT > 0) for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(255,240,210,0.5)'; const q = (t * 9 + i * 0.37) % 1; c.fillRect(Math.round(x - fx * (8 + q * 14) - fy * (i - 1) * 6), Math.round(y - 11 - fy * (8 + q * 14) + fx * (i - 1) * 6), Math.abs(fx) > 0.5 ? 5 : 1, Math.abs(fx) > 0.5 ? 1 : 5); }
  }

  /* 深淵：看得見北側的斷面往下沒入黑暗，邊緣是碎裂的地磚 */
  function pitPaint(x, room, mx, my, sc, pal, b) {
    if (!room.pits || !room.pits.length) return; const cells = new Set(), key = (i, j) => i + ',' + j; for (const p of room.pits) for (let i = 0; i < p.w / 45; i++) for (let j = 0; j < p.h / 45; j++) cells.add(key(p.x / 45 + i, p.y / 45 + j));
    const has = (i, j) => cells.has(key(i, j)), deep = ['#06100f', '#0e0403', '#081226', '#0c0610'][b], glowC = sc.pitGlow || ['#4fd8b0', '#ff5a1a', '#6aa8ff', '#ff8a4a'][b], hash = (i, j, k) => { const v = Math.sin(i * 12.9 + j * 78.2 + k * 37.7) * 43758.5; return v - Math.floor(v); };
    for (const q of cells) { const [i, j] = q.split(',').map(Number), X = mx + i * 16, Y = my + j * 16; x.fillStyle = deep; x.fillRect(X, Y, 16, 16); }
    for (const q of cells) {
      const [i, j] = q.split(',').map(Number), X = mx + i * 16, Y = my + j * 16; let up = 0; while (up < 3 && has(i, j - up - 1)) up++;
      if (up === 0) { for (let r = 0; r < 16; r++) { x.fillStyle = shade(pal.stone || '#5a6068', -0.2 - r * 0.02); x.fillRect(X, Y + r, 16, 1); } x.fillStyle = 'rgba(0,0,0,0.45)'; for (let k = 0; k < 3; k++) { x.fillRect(X, Y + 5 + k * 5, 16, 1); x.fillRect(X + (k % 2 ? 4 : 11), Y + k * 5, 1, 5); } x.fillStyle = 'rgba(255,255,255,0.14)'; x.fillRect(X, Y, 16, 1); }   // 斷面的石磚
      if (up <= 1) { const g = x.createLinearGradient(0, Y - up * 16, 0, Y - up * 16 + 30); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, deep); x.fillStyle = g; x.fillRect(X, Y, 16, 16); }
      if (!has(i, j + 1)) { const g = x.createLinearGradient(0, Y + 2, 0, Y + 16); g.addColorStop(0, rgba(glowC, 0)); g.addColorStop(1, rgba(glowC, 0.26)); x.fillStyle = g; x.fillRect(X, Y + 2, 16, 14); }
      for (let k = 0; k < 16; k += 2) {                      // 參差的邊緣
        const h1 = 1 + (hash(i, j, k) * 3 | 0); if (!has(i, j - 1)) { x.fillStyle = pal.floor || '#2a2a30'; x.fillRect(X + k, Y, 2, h1); x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(X + k, Y + h1 - 1, 2, 1); }
        if (!has(i, j + 1)) { x.fillStyle = pal.floor || '#2a2a30'; x.fillRect(X + k, Y + 16 - h1, 2, h1); x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(X + k, Y + 16 - h1, 2, 1); }
        if (!has(i - 1, j)) { x.fillStyle = pal.floor || '#2a2a30'; x.fillRect(X, Y + k, h1, 2); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(X + h1, Y + k, 1, 2); }
        if (!has(i + 1, j)) { x.fillStyle = pal.floor || '#2a2a30'; x.fillRect(X + 16 - h1, Y + k, h1, 2); x.fillStyle = 'rgba(255,255,255,0.16)'; x.fillRect(X + 16 - h1, Y + k, 1, 2); }
      }
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (!has(i + dx, j + dy) && hash(i + dx, j + dy, 9) < 0.5) { x.fillStyle = 'rgba(0,0,0,0.5)'; let cx = X + 8 + dx * 9, cy = Y + 8 + dy * 9; for (let k = 0; k < 7; k++) { x.fillRect(cx, cy, 1, 1); cx += dx || (hash(i, j, k) < 0.5 ? 1 : -1); cy += dy || (hash(i, j, k + 5) < 0.5 ? 1 : -1); } }   // 往外裂開的細紋
    }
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
    const acc = sc.acc || [rpal.moss, '#ff8a3a', '#eaf6ff', '#ffcf6a'][b];
    for (let Y = 0; Y < ph; Y += 2) for (let X = 0; X < pw; X += 2) { const n = nz(X, Y); if (n > 0.66) { x.fillStyle = rgba(acc, Math.min(0.45, (n - 0.66) * 2)); x.fillRect(mx + X, my + Y, 2, 2); } else if (n < 0.3) { x.fillStyle = 'rgba(0,0,0,' + ((0.3 - n) * 0.9).toFixed(2) + ')'; x.fillRect(mx + X, my + Y, 2, 2); } }
    pitPaint(x, room, mx, my, sc, rpal, b);
    const doorsTop = room.doors.filter(d => d.wall === 'y').map(d => Math.round(d.p * K)), tor = room.torches.filter(q => q.wall === 'y').map(q => Math.round(q.p * K)), ban = ['wall_banner_green', 'wall_banner_red', 'wall_banner_blue', 'wall_banner_yellow'][b];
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
      const free = (X, Y) => !(room.pits || []).some(p => rectDist(p, X / K, Y / K) < 26) && !room.pillars.some(p => Math.hypot(X - p.x * K, Y - p.y * K) < p.r * K + 6) && !room.lava.some(l => Math.hypot(X - l.x * K, Y - l.y * K) < l.r * K + 5);
      for (let i = 0, n = Math.round(pw * ph / 620); i < n; i++) { const X = 6 + Math.random() * (pw - 30), Y = 8 + Math.random() * (ph - 18); if (free(X, Y)) DECO[sc.deco[i % sc.deco.length]](x, mx + (X | 0), my + (Y | 0), Math.random()); }
      if (sc.ring) { const R0 = Math.min(pw, ph) * 0.2; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, X = pw / 2 + Math.cos(a) * R0, Y = ph / 2 + Math.sin(a) * R0 * 0.9; if (free(X, Y)) DECO.shroom(x, mx + (X | 0), my + (Y | 0), i % 3 / 3); } }   // 房間中央的妖精環
      if (sc.wall === 'cracks') for (let i = 0; i < tw; i++) if (Math.random() < 0.4) { x.fillStyle = '#ff8a2a'; x.fillRect(mx + i * 16 + (Math.random() * 14 | 0), 18 + (Math.random() * 18 | 0), 1, 3 + (Math.random() * 6 | 0)); }
    }
    x.globalCompositeOperation = 'source-atop';
    const v = x.createRadialGradient(mx + pw / 2, my + ph / 2, Math.min(pw, ph) * 0.3, mx + pw / 2, my + ph / 2, Math.max(pw, ph) * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = v; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-over';
    room.cv = c; room.cvRS = K; room.cvOx = mx / K; room.cvOy = my / K; room.cv3d = false; room.pxMx = mx; room.pxMy = my; DUEL.sow(room);
    room.pillars.forEach((p, i) => { const w = Math.round(p.r * 2 * K), h = Math.round(p.r * K * 3.4) + (i % 3) * 3; p.px = p.hide ? null : (p.bar ? null : prop(sc.prop, w, h, rpal, i * 1.7 + 0.3)) || stone(w, h, rpal, b, i * 1.7); });
    return true;
  };

  /* 敵人的光彈：光暈與彈體先畫成小圖，滿場彈幕時不必每顆都重算漸層 */
  const orbs = {}, GLY = {};
  /* 有樣子的彈幕：音符、羽毛、葉子、鬃毛、渡鴉、金幣。朝飛行方向轉 16 個角度，每種先畫好 */
  function glyphSpr(k, col, f) {
    const id = k + col + f; if (GLY[id]) return GLY[id]; const c = mk(19, 19), x = c.getContext('2d'), R = (cl, X, Y, w, h) => { x.fillStyle = cl; x.fillRect(9 + X, 9 + Y, w, h); }, L = mixHex(col, '#ffffff', 0.6);
    if (k === 'note') { R(L, 1, -6, 1, 8); R(L, 2, -6, 3, 1); R(L, 4, -5, 1, 2); R(col, -2, 1, 4, 3); R('#ffffff', -1, 1, 1, 1); }
    else if (k === 'skull') { const d = f & 1; R('#4fd46a', -4, -8 - d, 2, 4); R('#8dff9a', -1, -9 + d, 2, 5); R('#4fd46a', 2, -7 - d, 2, 3); R('#e8ffd8', -4, -4, 8, 6); R('#ffffff', -4, -4, 8, 1); R('#b8d8a8', -3, 2, 6, 2); R('#15301c', -3, -2, 2, 2); R('#15301c', 1, -2, 2, 2); R('#15301c', -1, 1, 1, 1); R('#15301c', -2, 3, 1, 1); R('#15301c', 1, 3, 1, 1); }
    else if (k === 'bubble') { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; R(i % 6 < 2 ? '#ffffff' : col, Math.round(Math.cos(a) * 5), Math.round(Math.sin(a) * 5), 1, 1); } R('#ffffff', -3, -3, 2, 1); x.globalAlpha = 0.3; R(col, -3, -3, 7, 7); x.globalAlpha = 1; }
    else if (k === 'coin') { const w = [4, 3, 1, 3][f]; R(col, -w, -4, w * 2 + 1, 9); R('#fff3b0', -w, -4, Math.max(1, w), 9); if (w > 2) R('#b8862a', 0, -2, 1, 5); }
    else { x.translate(9.5, 9.5); x.rotate(f / 16 * TAU); x.translate(-9.5, -9.5); if (k === 'feather') { R(col, -6, -1, 11, 3); R(L, -6, 0, 12, 1); R('#ffffff', 4, 0, 3, 1); R(mixHex(col, '#000000', 0.35), -4, -2, 6, 1); } else if (k === 'scale') { R(mixHex(col, '#000000', 0.4), -6, -3, 9, 7); R(col, -5, -2, 9, 5); R(L, -3, -2, 6, 2); R('#ffffff', 3, -1, 3, 2); } else if (k === 'knife') { R('#5a4632', -7, -1, 4, 3); R('#c9a24a', -3, -2, 1, 5); R('#c8d0dc', -2, -1, 8, 3); R('#ffffff', -2, 0, 9, 1); } else if (k === 'spit') { R(mixHex(col, '#000000', 0.35), -7, -2, 6, 4); R(col, -4, -3, 8, 6); R(L, 0, -2, 3, 2); } else if (k === 'leaf') { R(col, -4, -2, 8, 5); R(L, -5, 0, 11, 1); R(col, -6, -1, 2, 3); R('#ff4a4a', -1, -1, 1, 1); } else { R(L, -7, 0, 14, 1); R(col, -7, -1, 9, 3); R('#ffffff', 5, 0, 3, 1); } }
    x.setTransform(1, 0, 0, 1, 0, 0); return GLY[id] = outline(c, '#15101c');
  }
  function orbPx(c, p) {
    const col = p.g === 'raven' || p.g === 'bristle' && p.color === '#6a4a3a' ? '#c9a8ff' : p.color /* 深色的渡鴉與鬃毛：光暈用亮色，暗處才看得見 */, key = col + p.r; let s = orbs[key]; if (!s) { const R = Math.ceil(p.r * 2.8 * K) + 1, m = mk(R * 2 + 1, R * 2 + 1), x = m.getContext('2d'), g = x.createRadialGradient(R + 0.5, R + 0.5, 0, R + 0.5, R + 0.5, R); g.addColorStop(0, rgba(col, 0.6)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(0, 0, R * 2 + 1, R * 2 + 1);
      const b = mk(R * 2 + 1, R * 2 + 1), y = b.getContext('2d'), dot = (r, col, o) => { y.fillStyle = col; const q = Math.max(1, r * K); for (let j = -Math.ceil(q); j <= Math.ceil(q); j++) { const w = Math.sqrt(Math.max(0, q * q - j * j)); if (w < 0.4) continue; y.fillRect(R - Math.round(w) + o, R + j + o, Math.round(w) * 2 + 1, 1); } }; dot(p.r + 2.6, '#18060a', 0); dot(p.r, p.color, 0); dot(p.r * 0.6, mixHex(p.color, '#ffffff', 0.6), 0); y.fillStyle = '#ffffff'; y.fillRect(R, R - 1, 1, 1); s = orbs[key] = { R, m, b }; }
    const [x, y] = P2(p.x, p.y, p.z), v = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / v, uy = p.vy / v; c.globalCompositeOperation = 'lighter'; c.drawImage(s.m, x - s.R, y - s.R);
    c.fillStyle = p.color; for (let i = 1; i <= 3; i++) { const w = Math.max(1, Math.round(p.r * (1 - i * 0.2) * K * 1.7)), d = i * p.r * 1.15 * K; c.globalAlpha = 0.42 / i; c.fillRect(Math.round(x - ux * d - w / 2), Math.round(y - uy * d - w / 2), w, w); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (p.g === 'raven') { BFX.ravenPx(c, x, y, p.vx >= 0, p.x * 0.01); return; }
    if (p.g) { const g = glyphSpr(p.g, p.color, p.g === 'note' || p.g === 'bubble' ? 0 : p.g === 'skull' ? Math.floor(p.t * 9) % 2 : p.g === 'coin' ? Math.floor(p.t * 14) % 4 : ((Math.round(Math.atan2(p.vy, p.vx) / TAU * 16) % 16) + 16) % 16); c.drawImage(g, x - (g.width >> 1), y - (g.height >> 1) + (p.g === 'note' ? Math.round(Math.sin(p.t * 12) * 2) : 0)); return; }
    c.drawImage(s.b, x - s.R, y - s.R);
  }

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
      if (!SK.lit()) { c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(pal.glow, 0.1 + 0.03 * f); c.beginPath(); c.arc(x, y + 4, 16, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; }   // 有光影時由 strike.js 照亮
    }
    hazGround(c, t); PXS.ground(c, t); PMV.ground(c, t);
    drawGround(t);                                          // 預警圈、熔岩、召喚陣沿用向量畫法，畫在低解析度上自然成了像素
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; BFX.ground(c); DUEL.ground(c); SK.shade(c, t);
    const list = [], now = new Set(); BFX.tall(c, list);
    for (const p of room.pillars) {
      const dy = p.y - P.y, hide = !P.dead && dy > 0 && dy < 130 && Math.abs(p.x - P.x) < p.r + 22; p.a = lerp(p.a === undefined ? 1 : p.a, hide ? 0.4 : 1, 0.2);
      list.push({ y: p.y, f: () => { const [x, y] = P2(p.x, p.y), s = p.px; if (!s) return; shadow(c, x, y - 1, s.width * 0.5); c.globalAlpha = p.dim ? 0.25 : p.a; const fu = p.fall ? p.fall.u() : 0; if (fu) { const vx = Math.cos(p.fall.a) * fu, vy = lerp(-1, Math.sin(p.fall.a) * 0.8, fu); c.save(); c.transform(1, 0, -vx, -vy, x, y); c.drawImage(s, -(s.width >> 1), 3 - s.height); c.restore(); } else c.drawImage(s, x - (s.width >> 1), y - s.height + 3); c.globalAlpha = 1; } });
    }
    hazTall(c, t, list); terrainTall(c, t, list); PXS.tall(c, t, list); PMV.tall(c, t, list);
    for (const o of room.objs) list.push({ y: o.y, f: () => {
      const [x, y] = P2(o.x, o.y);
      if (o.kind === 'npctalk') return;
      if (o.kind === 'merchant') { shadow(c, x, y, 9); const tl = (n, X, Y) => { const r = T[n]; if (r) c.drawImage(img, r[0], r[1], r[2], r[3], X, Y, r[2], r[3]); }; tl('crate', x - 24, y - 20); tl('chest_full_open_anim_f2', x + 9, y - 12); tl('flask_big_green', x - 22, y - 4); tl('flask_big_red', x + 12, y + 2); { const f = Q.puca[Math.floor(t * 2.5) % 2]; blit(c, f, [0, 0, f.width, f.height], x, y, 1, false, 1, 1); } const cr = fr('coin_anim', Math.floor(t * 8) % 4); c.drawImage(img, cr[0], cr[1], cr[2], cr[3], x + 14, y - 16, cr[2], cr[3]); }
      else if (o.kind !== 'fountain') propPx(c, o, x, y, t);
      else { const R = Math.round(o.r * K); c.fillStyle = OUT; c.beginPath(); c.ellipse(x, y - 2, R + 2, R * 0.7 + 2, 0, 0, TAU); c.fill(); c.fillStyle = '#6f7c84'; c.beginPath(); c.ellipse(x, y - 2, R + 1, R * 0.7 + 1, 0, 0, TAU); c.fill(); c.fillStyle = o.used ? '#1c2a30' : '#2fc7b0'; c.beginPath(); c.ellipse(x, y - 3, R - 2, R * 0.7 - 2, 0, 0, TAU); c.fill(); if (!o.used) { c.fillStyle = '#dcfff5'; c.fillRect(x - 3 + Math.round(Math.sin(t * 2) * 3), y - 4, 2, 1); c.fillRect(x + 2, y - 2 - Math.floor(t * 3) % 2, 1, 1); } c.fillStyle = '#5a4028'; c.fillRect(x - R - 2, y - 24, 2, 22); c.fillStyle = '#3f8a4a'; c.fillRect(x - R - 6, y - 30, 10, 7); c.fillRect(x - R - 3, y - 33, 6, 3); }
    } });
    for (const e of G.enemies) {
      if (e.hidden || e.pmh) { if (e.pmh) now.add(e); continue; }   // 普卡在攤子上時由攤子畫
      now.add(e); e._px = { form: e.form, def: e.def, hitAng: e.hitAng, hitCol: e.hitCol, phase: e.phase, mounted: e.mounted, last: e.last, fled: e.fled || e.passive, fell: e.fell, _wr: e._wr, kind: e.kind, x: e.x, y: e.y, r: e.r, t: e.t, facing: e.facing, elite: e.elite, mini: e.mini, boss: e.boss, moving: false, state: 'active', alpha: 1, flash: 0 };
      if (e.segs) { for (const q of e.parts ? DR.parts(c, e, t) : PB.cromParts(c, e, t, P2, shadow)) list.push(q); } else list.push({ y: e.y + ((e.z || 0) > 30 ? 900 : 0), f: () => drawEnemy(c, e, t) });   // 飛在天上的蓋過地面上的一切
    }
    if (PX.prev) for (const e of PX.prev) if (!now.has(e) && e._px && !e.pm) dying.push(e.segs && !e.parts ? PB.cromFall(e) : newCorpse(Object.assign(e._px, { x: e.x, y: e.y, hitAng: e.hitAng, hitCol: e.hitCol, fell: e.fell, fled: e.fled || e.passive, phase: e.phase, kEl: e.kEl, kMv: e.kMv, kCut: e.kCut }), t));   // 剛倒下的敵人：死因要用當下的，不能用上一格的
    PX.prev = now;
    const ddt = clamp(t - (PX.lt === undefined ? t : PX.lt), 0, 0.05); PX.lt = t;
    for (let i = dying.length - 1; i >= 0; i--) { const q = dying[i]; if (q.crom) PB.cromFallStep(q, ddt); else stepCorpse(q, ddt); if (q.t > q.T) { dying.splice(i, 1); continue; } list.push({ y: q.y / K - (q.t > 0.25 ? 14 : 0), f: () => q.crom ? PB.cromFallDraw(c, q, shadow) : drawCorpse(c, q) }); }
    for (const p of G.projs) list.push({ y: p.y, f: () => p.paint ? p.paint(c, p, t) : p.from === 'p' ? p.kind === 'rift' ? HFX.flock(c, p.x, p.y, p.r, t, Math.min(1, p.life * 3)) : HFX.proj(c, p, t) : p.kind === 'orb' && !(p.hold > 0) ? orbPx(c, p) : drawProj(p, t) });
    for (const z of G.zones) if (z.from === 'p' && z.kind === 'rift') list.push({ y: z.y, f: () => HFX.flock(c, z.x, z.y, z.r, t, Math.min(1, z.t * 5, (z.dur - z.t) * 3)) });
    for (const l of G.lobs) list.push({ y: l.y1, f: () => { const k = l.t / l.dur, [x, y] = P2(lerp(l.x0, l.x1, k), lerp(l.y0, l.y1, k), Math.sin(k * Math.PI) * (l.h || 190) + lerp(l.z0 || 20, 20, k)); if (l.draw) { const g = P2(lerp(l.x0, l.x1, k), lerp(l.y0, l.y1, k)); shadow(c, g[0], g[1], 9); l.draw(c, x, y, k); return; } glowPx(c, x, y, 7, l.color); c.fillStyle = OUT; c.fillRect(x - 3, y - 4, 7, 8); c.fillRect(x - 4, y - 3, 9, 6); c.fillStyle = l.color; c.fillRect(x - 3, y - 3, 7, 6); c.fillRect(x - 2, y - 4, 5, 8); c.fillStyle = '#ffffff'; c.fillRect(x - 1, y - 2, 2, 2); const tx = lerp(l.x0, l.x1, Math.max(0, k - 0.08)), ty = lerp(l.y0, l.y1, Math.max(0, k - 0.08)), [x2, y2] = P2(tx, ty, Math.sin(Math.max(0, k - 0.08) * Math.PI) * 190 + 20); c.globalAlpha = 0.45; c.fillStyle = l.color; c.fillRect(x2 - 2, y2 - 2, 4, 4); c.globalAlpha = 1; } });   // 拋射物：發光的彈體與一點殘影
    list.push({ y: P.y, f: () => { const hp = CL.heroPose(P, t) || SK.body(P); P._air = hp && hp.z > 3; if (P._air) { const [X, Y] = P2(P.x, P.y); shadow(c, X, Y, Math.max(3, 6 - hp.z * 0.04)); } if (hp) { const [X, Y] = P2(P.x, P.y), q = hp.sq || 1, w = 1 / Math.sqrt(q); c.save(); c.transform(w, 0, -hp.ln, q, X - X * w + hp.ln * Y, Y - Y * q - hp.z); } drawPlayer(c, P, t); if (hp) c.restore(); CL.heroOver(c, P, t); CHG.over(c, P, t); } });   // 被打中時整個人往後仰、重擊會離地
    if (warmQ.length) { const t0 = performance.now(), T = G.enemies.some(e => !e.passive) ? 4 : 9; while (warmQ.length && performance.now() - t0 < T) if (warmQ[0]() !== 'more') warmQ.shift(); }
    DV.list(list, c, t); list.sort((p, q) => p.y - q.y); for (const it of list) { it.f(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    { const P = G.P, big = e => e && !e.dead && !e.hidden && e.anim !== 'vanish' && (e.z || 0) < 12 && bodyOf(e) && e.y > P.y && (e.y - P.y) * K < 118 && Math.abs(e.x - P.x) * K < 100; if (P._ft === t && !P.dead && (big(G.boss) || big(G.boss && G.boss.tw) || big(G.mini))) { const s = Q.cael[P._fi]; c.save(); c.globalAlpha = 0.6; c.translate(P._fx, 0); if (P._ff) c.scale(-1, 1); c.drawImage(s, -(s.width >> 1), P._fy - s.height); c.restore(); } }   // 站在巨龍身後時，隔著翅膀也看得見自己
    SK.light(c, t); DUEL.arcs(c); DUEL.mark(c, t); HFX.draw(c, t); SK.parts(c); PXS.over(c, t); PMV.over(c, t); JX.warn(c, t); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };
  PX.sheet = function (k) {                                  // 測試用：所有程式繪製的角色（站立與跑步各一格）
    const names = Object.keys(Q), c = mk(names.length * 44 * k / 2 | 0, 2 * 62 * k), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#2a3a34'; x.fillRect(0, 0, c.width, c.height);
    names.forEach((n, i) => { const col = i % (names.length / 2 | 0 || 1), row = i / (names.length / 2 | 0 || 1) | 0; [0, 2].forEach((f, j) => { const s = Q[n][f]; x.drawImage(s, (col * 44 + j * 21 + 2) * k, (row * 62 + 60 - s.height) * k, s.width * k, s.height * k); }); });
    return c;
  };
  PX.outline = outline; PX.later = f => warmQ.push(f); PX.drawHero = drawPlayer; PX.dashPose = ANIM.dash; PX.heroMask = (i, col) => JX.mask(Q.cael[have('cael', i)], col); PX.heroSpr = i => Q.cael[have('cael', i)]; PX.heroPoses = () => { for (let i = 0; i < POSES.length; i++) warmQ.push(() => { have('cael', i); }); };
  PX.sprite = (k, f) => Q[k] && Q[k][f || 0]; PX.POSES = POSES; PX.folkSet = k => Q[k];
  PX.kit = { human, quad, shadow, glowPx, outline, mk, stone, P2 };                                  // 給 pxboss.js 畫 NPC 用（跟主角同一套比例）
  /* 閒著的時候先把接下來會出場的首領畫好：每幀只花幾毫秒，場上沒有敵人時多花一點；一件工作可以分好幾次做（回傳 'more'） */
  let warmQ = [];
  PX.warm = e => { warmQ = e && PB ? PB.warmList(e).concat(e.boss ? BFX.warm(e.kind) : []) : []; };
  PX.warmLeft = () => warmQ.length; PX.bossCache = () => PB.cacheSize();
  PX.clear = () => { dying.length = 0; PX.prev = null; }; PX.dying = dying; PX.ANIM = ANIM;
})();
