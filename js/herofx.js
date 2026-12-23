'use strict';
/* ===== HADIS 彼世歸途 — 主角的武器外觀與出招特效 =====
   拿到什麼，身上就看得到什麼：
   - 攻擊祝福 → 武器的材質（纏雷、浪刃、鴉羽、光刃、聖焰、冰晶），刀光與命中也換成同一種元素；稀有度與等級越高，刻紋越多、刀光越厚
   - 特技祝福 → 護手上的寶石與特技的元素；衝刺祝福 → 披風下襬、鞋子與衝刺拖尾；施法祝福 → 繞在身邊的魂晶（數量＝施法次數）
   - 戈布紐之鎚 → 武器的形狀（變長變寬、變薄帶風、鋸齒血槽、星核……）
   - 被動祝福 → 身上的小配件（肩甲、錢袋、渡鴉、金冠、蹄翼……）
   全部畫在低解析度的底層；刀光事先算成小圖快取，出招時只要貼上去 */
const HFX = (function () {
  const R = Math.round, K = PX.K, OUT = '#15101c', FR = 7;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  const P2 = (x, y, z) => [PX.ox + R(x * K), PX.oy + R((y - (z || 0)) * K)];
  const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(R(x), R(y), w, h); };
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, tri = u => Math.abs(((u % 1) + 1) % 1 * 2 - 1) * 2 - 1;
  const add = c => { c.globalCompositeOperation = 'lighter'; }, nor = c => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
  const easeO = k => 1 - (1 - k) * (1 - k);
  /* 每種元素的五階顏色：白熱、亮、中、暗、最深 */
  const PAL = {
    none: ['#ffffff', '#fff6d4', '#ffe29a', '#d8a040', '#7a5420'], taranis: ['#ffffff', '#fff9b8', '#ffe04a', '#d8941c', '#6a4410'], manannan: ['#ffffff', '#d0f4ff', '#56c0f0', '#2474b4', '#123a66'],
    morrigan: ['#ffd8d8', '#ff5a68', '#b01c38', '#4e0e24', '#1c0814'], lugh: ['#ffffff', '#fff4c4', '#ffb840', '#e0742a', '#7a3410'], brigid: ['#fffdf0', '#ffe88a', '#ff9a34', '#dc441c', '#6a1408'],
    cailleach: ['#ffffff', '#e0faff', '#a0e0ff', '#549ed4', '#285890'], epona: ['#ffffff', '#e4ffd0', '#9be86b', '#4a9a3a', '#1e4a20'],
    cerridwen: ['#f8ffe8', '#c8f07a', '#7ac83a', '#5a3a9a', '#2a1848'], cernunnos: ['#fffbe8', '#f0dca8', '#c8a06a', '#7a5a2a', '#3a2a14'], ogma: ['#ffffff', '#ffe9a0', '#4fd8b0', '#1e8a78', '#0e4440'], arianrhod: ['#ffffff', '#eef0ff', '#a8b4ff', '#5a5ac8', '#2a2466'], nuada: ['#ffffff', '#f4f8fc', '#c2ccda', '#7a8698', '#3a4456'], aengus: ['#ffffff', '#ffe0f0', '#ff9ac8', '#d84a8a', '#6a1e48'],
    duo: ['#ffffff', '#fff6d4', '#ffe29a', '#c08bff', '#4a2a7a']
  };
  const STEEL = ['#ffffff', '#f2f7ff', '#c2cede', '#8896ac', '#465064'], SILVER = ['#ffffff', '#f4f8fc', '#ccd6e4', '#8c98ac', '#4c566a'];
  /* 給 bossfx.js 的地面反應用 */
  const GE = {
    none: { rock: ['#7a7468', '#4e4a42', '#9a9484'], dust: '#d8ccb0', glow: '#ffe29a', core: '#ffffff', sp: 'rock', ex: 'spark' }, taranis: { rock: ['#7a7468', '#4e4a42', '#9a9484'], dust: '#f0e0a0', glow: '#ffe04a', core: '#ffffff', sp: 'rock', ex: 'spark' },
    manannan: { rock: ['#5a7a8a', '#3a5464', '#8ab4c4'], dust: '#c8ecf8', glow: '#56c0f0', core: '#ffffff', sp: 'water', ex: 'drop' }, morrigan: { rock: ['#4a3a44', '#2c2028', '#6a5462'], dust: '#8a6a7a', glow: '#ff3a50', core: '#ffc0c8', sp: 'thorn', ex: 'petal', exc: ['#1c0814', '#4e0e24', '#b01c38'], th: ['#2c0e1c', '#5a1428', '#ff5a68', '#ff8a94'] },
    lugh: { rock: ['#8a7a58', '#5e5238', '#c8b888'], dust: '#ffeec0', glow: '#ffb840', core: '#ffffff', sp: 'rock', ex: 'spark' }, brigid: { rock: ['#6a4a3a', '#3e2a20', '#9a7058'], dust: '#e8c0a0', glow: '#ff9a34', core: '#ffe88a', sp: 'flame', ex: 'ember' }, cailleach: { rock: ['#8ab4d0', '#5a84a8', '#d4f0ff'], dust: '#e4f6ff', glow: '#a0e0ff', core: '#ffffff', sp: 'glass', ex: 'glass' },
    cerridwen: { rock: ['#4a3a5a', '#2c2238', '#6a5a7a'], dust: '#b8c890', glow: '#7ac83a', core: '#e8ffb0', sp: 'water', ex: 'drop', exc: ['#c8f07a', '#7ac83a', '#5a3a9a'], wt: ['#f8ffe8', '#5aa030', '#8ad04a', '#e8ffb0'] }, cernunnos: { rock: ['#6a5438', '#453520', '#9a8058'], dust: '#d8c8a0', glow: '#c8a06a', core: '#fffbe8', sp: 'thorn', ex: 'petal', exc: ['#7ac06a', '#c8a06a', '#3e8a3e', '#f0dca8'], th: ['#7a5a2a', '#c8a06a', '#f0dca8', '#fffbe8'] },
    ogma: { rock: ['#c9973a', '#8a6420', '#ffe29a'], dust: '#cfeee2', glow: '#4fd8b0', core: '#ffffff', sp: 'rock', ex: 'gold' }, arianrhod: { rock: ['#7a84c8', '#4a4e90', '#c8d0ff'], dust: '#d8dcff', glow: '#a8b4ff', core: '#ffffff', sp: 'glass', ex: 'spark' }, nuada: { rock: ['#a8b4c4', '#6a7688', '#eef2f8'], dust: '#e8edf4', glow: '#d4deea', core: '#ffffff', sp: 'rock', ex: 'spark' }, aengus: { rock: ['#8a6478', '#5a3e50', '#b88aa0'], dust: '#ffdcec', glow: '#ff9ac8', core: '#ffffff', sp: 'thorn', ex: 'petal', exc: ['#ff9ac8', '#ffffff', '#ffe0f0', '#d84a8a'], th: ['#5a8a4a', '#8ac06a', '#ffe0f0', '#ff9ac8'] }
  };
  const byCol = {}; for (const g in GODS) byCol[GODS[g].color] = g; const elOfCol = c => byCol[c] || 'none';

  /* ---------- 目前的外觀 ---------- */
  const tierOf = b => b ? clamp(R(b.rarity + (b.lv - 1) * 0.6), 0, 3) : 0;
  function look(P) {
    if (P._lkT === G.t && P._lk) return P._lk; P._lkT = G.t; return P._lk = look0(P);
  }
  function look0(P) {
    const s = P.slots, a = s.attack, q = s.special, m = P.mods, md = Object.keys(m).filter(k => m[k]).sort().join('');
    return { w: P.weapon, el: a ? a.def.god : 'none', t: tierOf(a), sp: q ? q.def.god : 'none', st: tierOf(q), dash: s.dash ? s.dash.def.god : null, cast: s.cast ? s.cast.def.god : null, m, md };
  }

  /* ================= 武器本體 ================= */
  const WS = {};
  const cv = (w, h, fn) => { const c = mk(w, h), x = c.getContext('2d'); fn((col, X, Y, W, H) => { x.fillStyle = col; x.fillRect(X, Y, W === undefined ? 1 : W, H === undefined ? 1 : H); }, x, c); return PX.outline(c, OUT); };
  /* 光之劍：ph＝0–3 的動畫格（浪刃會起伏）*/
  function sword(L, ph) {
    const sh = L.w === 'shield', id = 'sw' + (sh ? 's' : '') + L.el + L.t + L.sp + L.md + (L.el === 'manannan' ? ph : ''); if (WS[id]) return WS[id]; const m = sh ? { swift: L.m.swift, leech: L.m.leech } : L.m, len = sh ? 13 : m.wide ? 27 : 21, hw = m.swift && !m.wide ? 1 : m.wide ? 2 : 1, H = len + 16, cx = 13, gy = H - 6, base = gy - 4, B = L.el === 'none' ? STEEL : PAL[L.el], S = PAL[L.sp], G0 = L.sp === 'none' ? null : S;
    const c = cv(27, H, D => {
      for (let j = 0; j < len; j++) {
        const y = base - 2 - j, q = j / len; let w = j > len - 5 ? Math.min(hw, (len - 1 - j) >> 1) : hw, ox = m.swift ? R(q * q * 3) : 0;
        if (L.el === 'taranis') ox += [0, 0, 1, 1, 0, 0, -1, -1][j % 8]; if (L.el === 'manannan') ox += R(Math.sin(j * 0.7 - ph * 1.57) * 0.9);
        for (let i = -w; i <= w; i++) D(w === 0 ? B[0] : i === -w ? B[1] : i === w ? B[3] : j > 2 && j < len - 7 && i === 0 ? (L.el === 'none' ? '#ffe9a8' : B[0]) : B[2], cx + i + ox, y);
        if (L.el === 'cailleach' && j % 5 === 3 && j < len - 4) { const s = j % 2 ? 1 : -1; D(B[1], cx + s * (w + 1), y); D(B[2], cx + s * (w + 1), y + 1); D(B[0], cx + s * (w + 2), y - 1); }   // 冰晶的枝杈
        if (L.el === 'morrigan' && j % 3 === 1 && j < len - 3) { D(B[3], cx + w + 1, y); D(B[4], cx + w + 2, y + 1); D(B[2], cx - w - 1, y + 1); }                                          // 羽毛狀的刃口
        if (L.el === 'lugh' && (j === len - 5 || j === 5)) { D(B[1], cx - w - 1, y); D(B[1], cx + w + 1, y); }
        if (m.leech && j % 3 === 0 && j < len - 3) { D('#ff3a58', cx - w - 1 + ox, y); if (w > 0) D('#c01834', cx + ox, y); }                                                                    // 噬魂：血色鋸齒與血槽
      }
      for (let i = 0; i < L.t; i++) { const y = base - 5 - i * 5; D(B[0], cx - 1, y, 3, 1); D(B[0], cx + (i % 2 ? 1 : -1), y - 1, 1, 1); }   // 刻紋：稀有度與等級
      const gw = m.wide ? 6 : 5; D('#c9973a', cx - gw, base - 1, gw * 2 + 1, 2); D('#ffe29a', cx - gw, base - 2, 2, 1); D('#ffe29a', cx + gw - 1, base - 2, 2, 1); D('#fff3c0', cx - gw + 1, base - 1, gw, 1);
      if (G0) { D(S[2], cx - 1, base - 2, 3, 3); D(S[0], cx - 1, base - 2, 1, 1); D(S[3], cx + 1, base, 1, 1); } else D('#8a5a1c', cx, base - 1, 1, 2);   // 護手上的寶石：特技祝福
      if (m.big) { D('#ffffff', cx, base - 4, 1, 7); D('#ffffff', cx - 3, base - 1, 7, 1); D('#fff3a0', cx - 1, base - 2, 3, 3); D('#ffffff', cx, base - 1); }                               // 崩星：護手上的星核
      D('#5a3a22', cx, base + 1, 1, 4); D('#7a5232', cx - 1, base + 1, 1, 4); D(G0 ? S[2] : '#e0b050', cx - 1, base + 5, 2, 2);
    }); return WS[id] = { c, gx: cx, gy, L: len + 4, hw };
  }
  /* 蓋伯格 */
  function spear(L) {
    const id = 'sp' + L.el + L.t + L.sp + L.md; if (WS[id]) return WS[id]; const m = L.m, sh = m.wide ? 34 : 26, hl = m.big ? 13 : 9, H = sh + hl + 8, cx = 8, B = L.el === 'none' ? ['#ffffff', '#dff2ff', '#9fd8ff', '#5a90c8', '#2c4a78'] : PAL[L.el], S = PAL[L.sp], gy = H - 14;
    const c = cv(17, H, D => {
      for (let j = 0; j < sh; j++) { const y = H - 4 - j; D(j % 6 < 1 ? '#c8a070' : '#7a5232', cx, y); D(j % 6 < 1 ? '#e8c890' : '#9a6c42', cx - 1, y); }
      const top = H - 4 - sh; for (let i = 0; i < L.t; i++) D(B[1], cx - 1, top + 4 + i * 4, 2, 1);
      if (L.sp !== 'none') { D(S[3], cx - 2, top + 1, 4, 2); D(S[1], cx - 1, top + 1, 1, 1); D(S[2], cx - 3, top + 3, 1, 3); D(S[2], cx + 2, top + 2, 1, 4); } else D('#a8322a', cx - 2, top + 1, 4, 2);   // 槍纓：特技祝福
      if (m.swift) { D('#e8f8ff', cx - 4, top + 3, 2, 1); D('#e8f8ff', cx - 5, top + 5, 3, 1); D('#e8f8ff', cx + 2, top + 3, 2, 1); D('#e8f8ff', cx + 2, top + 5, 3, 1); }                                        // 疾刺：羽飾
      for (let j = 0; j < hl; j++) { const y = top - j, w = j < 2 ? 1 : j > hl - 4 ? Math.max(0, (hl - 1 - j) >> 1) : m.wide ? 2 : 1; for (let i = -w; i <= w; i++) D(w === 0 ? B[0] : i === -w ? B[1] : i === w ? B[3] : B[2], cx + i, y); }
      const barbs = m.big ? [1, 3, 5, 7, 9] : [2, 5]; for (const j of barbs) for (const s of [-1, 1]) { const w = m.wide ? 3 : 2; D(m.leech ? '#ff3a58' : B[2], cx + s * w, top - j); D(m.leech ? '#c01834' : B[1], cx + s * (w + 1), top - j + 1); if (m.big) D(B[3], cx + s * (w + 2), top - j + 2); }   // 倒鉤
      if (m.leech) for (let j = 2; j < hl - 3; j++) D('#c01834', cx, top - j);
    }); return WS[id] = { c, gx: cx, gy, L: sh + hl - 10, hw: 2 };
  }
  /* 銀臂 */
  function gaunt(L, lit) {
    const id = 'ga' + L.el + L.t + L.sp + L.md + lit; if (WS[id]) return WS[id]; const m = L.m, z = m.heavy ? 4 : 3, B = L.el === 'none' ? SILVER : PAL[L.el], S = PAL[L.sp], n = z * 2 + 1, cx = 7;
    const c = cv(15, 15, D => {
      for (let j = -z; j <= z; j++) for (let i = -z; i <= z; i++) { if (Math.abs(i) === z && Math.abs(j) === z) continue; const V = L.el === 'none' ? SILVER : B; D(j === -z || i === z ? SILVER[1] : j === z || i === -z ? SILVER[3] : i + j > 1 ? V[3] : V[2], cx + i, cx + j); }
      for (let j = -1; j <= 1; j++) D(L.el === 'none' ? '#ffffff' : B[lit ? 0 : 1], cx + z, cx + j * 2 - 0, 1, 1);
      D(L.el === 'none' ? SILVER[4] : B[lit ? 0 : 1], cx - 1, cx - 1, z, 1); D(L.el === 'none' ? SILVER[4] : B[4], cx - 1, cx + 1, z, 1); D(L.sp === 'none' ? '#c9973a' : S[2], cx - z, cx - 1, 2, 3); if (L.sp !== 'none') D(S[0], cx - z, cx - 1);   // 手背的寶石
      if (m.heavy) for (const j of [-3, 0, 3]) { D('#ffffff', cx + z + 1, cx + j); D(SILVER[2], cx + z + 2, cx + j); }                                     // 重拳：指節尖刺
      if (m.leech) { D('#ff3a58', cx, cx, 2, 1); D('#c01834', cx + 1, cx - 2, 1, 1); D('#c01834', cx + 1, cx + 2, 1, 1); }
      if (m.big) { D('#ffb347', cx - z, cx - z + 1, 1, n - 2); D('#ffe29a', cx - z + 1, cx - z, 1, 1); D('#ffe29a', cx - z + 1, cx + z, 1, 1); }               // 震地：橘色的鎚紋
      if (m.swift) { D('#e8f8ff', cx - z - 1, cx - 3, 2, 1); D('#e8f8ff', cx - z - 2, cx, 3, 1); D('#e8f8ff', cx - z - 1, cx + 3, 2, 1); }
      for (let i = 0; i < L.t; i++) D(B[0], cx - 1 + i, cx);
    }); return WS[id] = { c, gx: cx, gy: cx, L: 6, hw: z };
  }
  /* 投石索的石頭（也是飛出去的彈體） */
  function stone(el, pierce, tier) {
    const id = 'st' + el + (pierce ? 1 : 0) + tier; if (WS[id]) return WS[id]; const B = el === 'none' ? ['#ffffff', '#e8e2d4', '#b8b0a0', '#7c7466', '#4a4438'] : PAL[el], r = 3 + (tier > 1 ? 1 : 0), cx = 9;
    const c = cv(19, 19, D => {
      if (el === 'cailleach') { for (let i = -6; i <= 6; i++) { const h = i > 2 ? 6 - i : R((i + 6) * 0.45); for (let j = -h >> 0; j <= h; j++) if (Math.abs(j) <= Math.min(3, h)) D(j < 0 ? B[1] : j > 1 ? B[3] : B[2], cx + i, cx + j); } D(B[0], cx + 4, cx, 2, 1); D(B[0], cx - 1, cx - 2, 3, 1); }   // 冰錐
      else if (el === 'lugh') { for (let i = -6; i <= 6; i++) { const h = Math.max(0, 2 - (Math.abs(i) >> 1)); D(i ? B[1] : B[0], cx + i, cx - h, 1, h * 2 + 1); D(B[1], cx - h, cx + i, h * 2 + 1, 1); } D(B[0], cx - 1, cx - 1, 3, 3); }   // 四芒星
      else for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d > r + 0.3) continue; D(el === 'none' ? (i + j < -r + 1 ? B[0] : i + j > r - 1 ? B[3] : B[2]) : d < r * 0.4 ? B[0] : d < r * 0.75 ? B[1] : B[2], cx + i, cx + j); }
      if (pierce) for (const [x, y] of [[5, 0], [6, 0], [3, -3], [3, 3], [-3, -3], [-3, 3], [0, -5], [0, 5]]) D(B[1], cx + x, cx + y);   // 貫顱石：長出尖刺
    }); return WS[id] = { c, gx: cx, gy: cx, r };
  }

  /* 沿著刃身跳動的元素（座標已轉到武器方向：刃朝 -y） */
  function aura(c, L, S, t, al, hot) {
    const B = PAL[L.el], n = S.L, w = S.hw, tr = L.t, f = Math.floor(t * 15); c.globalAlpha = al;
    if (L.el === 'brigid') for (let i = 0; i < 9 + tr * 3; i++) { const u = (i * 0.618 + t * 1.7) % 1, j = 5 + ((i * 5.3) % (n - 5)), s = i % 2 ? 1 : -1, h = 3.4 * (1 - u) + 0.6, x = s * (w + 0.5 + u * 2.6); px(c, x - (s < 0 ? h - 1 : 0), -j - u * 5, Math.max(1, R(h)), 1 + (u < 0.4 ? 1 : 0), B[u < 0.25 ? 1 : u < 0.6 ? 2 : 3]); }   // 火舌往上竄
    else if (L.el === 'taranis') for (let q = 0; q < 1 + (tr > 1 ? 1 : 0); q++) { let x = 0; for (let j = 5; j < n; j++) { x += hash(f * 7 + j * 3 + q * 90) > 0.5 ? 1 : -1; x = clamp(x, -w - 3, w + 3); px(c, x, -j, 1, 1, j % 3 ? B[0] : B[1]); if (hash(f + j * 11 + q) > 0.93) px(c, x + (x > 0 ? 1 : -3), -j - 1, 3, 1, B[2]); } }   // 電弧繞著刃跳
    else if (L.el === 'manannan') { const r = (t * 26) % (n + 8); for (let k = 0; k < 3; k++) px(c, -w - 1, -(5 + (r + k * 9) % (n - 4)), w * 2 + 3, 1, k ? B[1] : B[0]); for (let i = 0; i < 3 + tr; i++) { const u = (t * 1.6 + i * 0.37) % 1; px(c, (i % 2 ? 1 : -1) * (w + 1 + u * 3), -8 - ((i * 7) % (n - 9)) + u * u * 9, 1, 1, B[0]); } }   // 水光往刃尖流、水珠滴落
    else if (L.el === 'morrigan') for (let i = 0; i < 6 + tr * 2; i++) { const u = (t * 0.9 + i * 0.29) % 1, j = 6 + ((i * 6.1) % (n - 7)), s = i % 2 ? 1 : -1; c.globalAlpha = al * (1 - u); px(c, s * (w + 1 + u * 5), -j - u * 2, u < 0.5 ? 2 : 1, 1, i % 3 ? B[4] : B[1]); }   // 黑煙與羽屑
    else if (L.el === 'cailleach') for (let i = 0; i < 4 + tr; i++) { if (hash(f * 0.4 + i * 13 | 0) < 0.5) continue; const j = 6 + ((i * 7.7) % (n - 6)), s = i % 2 ? 1 : -1, tw = (Math.floor(t * 9) + i) % 3; if (tw === 0) { px(c, s * (w + 1) - 1, -j, 3, 1, B[0]); px(c, s * (w + 1), -j - 1, 1, 3, B[0]); } else px(c, s * (w + 1), -j, 1, 1, B[1]); }   // 霜花一閃一閃
    else { const r = (t * (L.el === 'lugh' ? 34 : 24)) % (L.el === 'lugh' ? n + 12 : n * 3.4); if (r < n - 4) { px(c, -w, -5 - r, w * 2 + 1, 2, '#ffffff'); px(c, -w - 1, -5 - r, w * 2 + 3, 1, B[0]); } }   // 一道光從護手滑到刃尖
    if (L.m.big && L.w === 'sword') { const z = 3 + ((f >> 1) % 3), Y = -5; c.globalAlpha = al; px(c, -z, Y, z * 2 + 1, 1, '#fff3a0'); px(c, 0, Y - z, 1, z * 2 + 1, '#fff3a0'); px(c, -1, Y - 1, 3, 3, '#ffffff'); px(c, -2, Y - 2, 1, 1, '#ffd76a'); px(c, 2, Y - 2, 1, 1, '#ffd76a'); px(c, -2, Y + 2, 1, 1, '#ffd76a'); px(c, 2, Y + 2, 1, 1, '#ffd76a'); }   // 崩星：護手上一顆會眨的星
    if (L.el === 'none' && !hot) { c.globalAlpha = 1; return; } add(c); const g = L.el === 'none' ? 0.1 : 0.15 + tr * 0.04 + (L.el === 'lugh' ? 0.1 : 0); c.globalAlpha = al * (g + (hot === 3 ? DUEL.heat() * 0.34 : hot ? 0.25 : 0)); const rx = w + 4, ry = R(n * 0.55), gs = glow(rx, ry, hot === 3 ? DUEL.heatCol() : hot === 2 ? '#bfe6ff' : hot ? '#ffd76a' : B[2]);   // hot：1 狩獵、2 看破之後、3 連擊越高越亮 c.drawImage(gs, -rx, -ry * 2 - 2); nor(c);
  }
  const GL = {}; function glow(rx, ry, col) { const id = rx + '|' + ry + col; let s = GL[id]; if (!s) { s = GL[id] = mk(rx * 2, ry * 2); const z = s.getContext('2d'); z.fillStyle = col; z.beginPath(); z.ellipse(rx, ry, rx, ry, 0, 0, TAU); z.fill(); } return s; }
  /* 畫武器：(x, y)＝手的位置、rot＝角度、push＝往前送、al＝透明度、bare＝殘影（不疊元素） */
  function weapon(c, P, x, y, rot, push, al, bare, t, str) {
    const L = look(P), S = L.w === 'spear' ? spear(L) : sword(L, Math.floor(t * 9) % 4); c.save(); c.translate(R(x), R(y)); c.rotate(rot); c.translate(0, -(push || 0)); if (str > 1) c.scale(1, str); c.globalAlpha = al === undefined ? 1 : al; c.drawImage(bare ? tinted(S, L) : S.c, -S.gx, -S.gy); if (!bare) aura(c, L, S, t, al === undefined ? 1 : al, P.ctrT > 0 ? 2 : P.huntT > 0 ? 1 : !P.pv && DUEL.heat() > 0.22 ? 3 : 0); c.restore(); c.globalAlpha = 1;
    if (!bare && !P.pv) P._wd = { x, y, rot, push, str, t, m: c.getTransform() };
    if (!bare) { P._tip = [x + Math.sin(rot) * (S.L + (push || 0)), y - Math.cos(rot) * (S.L + (push || 0))]; P._tipA = rot; }
  }
  const TT = new WeakMap(); function tinted(S, L) { let r = TT.get(S); if (r) return r; const k = mk(S.c.width, S.c.height), z = k.getContext('2d'); z.drawImage(S.c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = PAL[L.el][L.el === 'morrigan' ? 1 : 2]; z.fillRect(0, 0, k.width, k.height); TT.set(S, k); return k; }
  /* 投石索：繩圈在頭上甩，放手的那一刻甩到前方 */
  function sling(c, P, x, y, a, k, t, dir) {
    const L = look(P), n = P.mods.triple ? 3 : 1, S = stone(L.el, P.mods.pierce, L.t), B = PAL[L.el], cyc = P.chg ? 0.15 + (G.t - P.chg.t0) * (1 + P.chg.k * 1.3) : G.t - (P.atkAt || -9), idle = !P.chg && cyc > 0.9; let an, rx = 11, ry = 5, cy = -14, hold = true;
    if (cyc < 0.1) { an = 0; hold = false; } else if (idle) { const w = Math.sin(t * 2.2) * 0.3; rx = 0; an = w; } else an = (cyc - 0.1) * 17 + (P.mods.swift ? cyc * 6 : 0);
    const hx = x, hy = y + (idle ? 0 : -3); let ex, ey; if (!hold) { ex = hx + Math.cos(a) * 13; ey = hy + Math.sin(a) * 9; } else if (idle) { ex = hx + Math.sin(an) * 4 + dir; ey = hy + 8; } else { ex = hx + Math.cos(an) * rx * dir; ey = hy + cy + Math.sin(an) * ry; }
    if (hold && !idle) for (let i = 1; i < 6; i++) { const q = an - i * 0.32; c.globalAlpha = 0.34 * (1 - i / 6); px(c, hx + Math.cos(q) * rx * dir - 1, hy + cy + Math.sin(q) * ry - 1, 3, 3, B[2]); } c.globalAlpha = 1;   // 甩動的殘影
    const m = Math.max(2, R(Math.hypot(ex - hx, ey - hy))); for (let i = 0; i <= m; i++) { const u = i / m, sg = idle ? 0 : Math.sin(u * Math.PI) * 1.5; px(c, hx + (ex - hx) * u, hy + (ey - hy) * u + sg, 2, 2, OUT); } for (let i = 0; i <= m; i++) { const u = i / m, sg = idle ? 0 : Math.sin(u * Math.PI) * 1.5; px(c, hx + (ex - hx) * u, hy + (ey - hy) * u + sg, 1, 1, i % 3 ? '#c8a878' : '#8a6a42'); }
    if (P.mods.swift) { const u = 0.5, X = hx + (ex - hx) * u, Y = hy + (ey - hy) * u; px(c, X - 3, Y - 1, 3, 2, OUT); px(c, X - 3, Y - 1, 3, 1, '#ffffff'); px(c, X + 1, Y, 3, 1, '#e8f8ff'); if (hold && !idle) for (let i = 1; i < 9; i++) { const q = an - i * 0.3; c.globalAlpha = 0.7 * (1 - i / 9); px(c, hx + Math.cos(q) * (rx + 4) * dir, hy + cy + Math.sin(q) * (ry + 2), 2, 1, '#ffffff'); } c.globalAlpha = 1; }   // 速投：繩上的羽毛與風
    if (hold) for (let i = 0; i < n; i++) { const o = n > 1 ? (i - 1) * 4 : 0; c.save(); c.translate(R(ex + o), R(ey + Math.abs(o) * -0.4)); c.scale(0.8, 0.8); c.drawImage(S.c, -S.gx, -S.gy); c.restore(); }
    if (L.el !== 'none' && hold) { add(c); c.globalAlpha = 0.25; const gr = 7 + R(Math.sin(t * 20)); c.drawImage(glow(gr, gr, B[2]), R(ex) - gr, R(ey) - gr); nor(c); }
    P._tip = [ex, ey];
  }
  function fist(c, P, x, y, a, al, bare, lit) { const L = look(P), S = gaunt(L, lit ? 1 : 0); c.save(); c.translate(R(x), R(y)); if (Math.cos(a) < 0) { c.scale(-1, 1); c.rotate(Math.PI - a); } else c.rotate(a); c.globalAlpha = al; c.drawImage(bare ? tinted(S, L) : S.c, -S.gx, -S.gy); c.restore(); c.globalAlpha = 1; if (!bare) { P._tip = [x + Math.cos(a) * 5, y + Math.sin(a) * 5]; if (L.el !== 'none') { const t = G.t, B = PAL[L.el], n = 3 + L.t; for (let i = 0; i < n; i++) { const u = (t * 2.2 + i / n) % 1; c.globalAlpha = al * (1 - u); if (L.el === 'taranis') px(c, x + (hash(Math.floor(t * 16) + i * 9) - 0.5) * 12, y + (hash(Math.floor(t * 16) + i * 5) - 0.5) * 12, 2, 1, B[0]); else px(c, x + Math.sin(i * 2.4 + t * 3) * 4, y - u * 8 + (L.el === 'manannan' ? u * u * 14 : 0), u < 0.4 ? 2 : 1, 2 - (u > 0.5), B[L.el === 'morrigan' ? (i % 2 ? 4 : 1) : 1 + (u > 0.4)]); } c.globalAlpha = 1; } } }

  /* ================= 刀光 ================= */
  const AC = {}; let acN = 0;
  const raster = (w, h, fn) => { const c = mk(w, h), x = c.getContext('2d'), d = x.createImageData(w, h), a = new Uint32Array(d.data.buffer); for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++) { const v = fn(i, j); if (v) a[o] = v; } x.putImageData(d, 0, 0); return c; };
  const RGB = {}; const rgb = h => RGB[h] || (RGB[h] = (0xff000000 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0);
  /* 外緣的形狀：u＝弧上的位置、f＝動畫格 */
  const edgeOf = (el, u, f) => el === 'brigid' ? 0.92 + 0.13 * Math.abs(Math.sin(u * 19 - f * 1.7)) + 0.07 * Math.sin(u * 43 + f * 2.3) : el === 'taranis' ? 0.95 + 0.06 * tri(u * 8 + f * 0.4) : el === 'manannan' ? 0.96 + 0.06 * Math.sin(u * 26 - f * 1.2) : el === 'morrigan' ? ((u * 12 + f * 0.15) % 1 > 0.62 ? 0.86 : 1.02) : el === 'lugh' ? 0.92 + 0.2 * Math.max(0, 1 - Math.abs(((u * 7) % 1) - 0.5) * 6) : el === 'cailleach' ? 0.9 + 0.22 * ((u * 9) % 1) * (0.7 + 0.5 * hash(Math.floor(u * 9) + 3)) : el === 'cerridwen' ? 0.93 + 0.1 * Math.abs(Math.sin(u * 14 + f * 0.8)) * (0.5 + hash(Math.floor(u * 14 / Math.PI) + 5)) : el === 'aengus' ? 0.94 + 0.09 * Math.abs(Math.sin(u * 17 + f * 0.3)) : el === 'ogma' ? 0.98 + 0.03 * (Math.floor(u * 20) & 1) : 1;
  /* 弧形刀光：從尾巴到刀尖越來越厚，外緣白熱。el 決定材質，thick＝厚度，swift＝尾巴帶兩道風
     第一格只展開到刀刃的位置（命中的那一瞬間），之後才跟著刀掃完；內側有幾道速度線與一片淡淡的扇面，把刀刃和刀光連起來 */
  const HEAD = [0.58, 0.93, 1, 1, 1, 1, 1], TAIL = [0, 0.02, 0.15, 0.34, 0.56, 0.76, 0.92], LINES = [[0.82, 0.3], [0.7, 0.44], [0.58, 0.56], [0.46, 0.68], [0.35, 0.8]];
  function arc(el, r, a, f, o) {
    const id = `${el}|${r}|${R(a * 10)}|${f}|${o.thick}|${o.swift ? 1 : 0}|${o.leech ? 1 : 0}`; if (AC[id]) return AC[id]; if (++acN > 340) { for (const k in AC) delete AC[k]; acN = 0; }
    const N = R(r * 1.24) + 3, P = PAL[el].map(rgb), full = a >= TAU - 0.02, k = f / (FR - 1), head = full ? 1 : HEAD[f], tail = full ? 0 : TAIL[f], T0 = o.thick * r * (1 - k * 0.55), red = rgb('#ff3a58'), r0 = Math.pow(full || f > 3 ? Math.max(r * 0.28, r * (full ? 0.8 : 0.84) - T0 * 1.2 - 6) : r * 0.27, 2), r1 = N * N, fan = [0x58, 0x3c, 0x1c, 0][f] || 0;
    return AC[id] = raster(N * 2 + 1, N * 2 + 1, (i, j) => {
      const x = i - N, y = j - N, d2 = x * x + y * y; if (d2 < r0 || d2 > r1) return 0; const d = Math.sqrt(d2); let q = Math.atan2(y, x); let u = full ? ((q + Math.PI) / TAU + f * 0.13) % 1 : (q + a / 2) / a; if (u < 0 || u > 1) { if (full) return null; if (q + a / 2 < 0) q += TAU; u = (q + a / 2) / a; if (u < 0 || u > 1) return null; }
      if (u > head || u < tail) { return null; } const s = full ? ((q + Math.PI) / Math.PI + f * 0.07) % 1 : (u - tail) / Math.max(0.05, head - tail), ro = r * edgeOf(el, u, f) * (full ? 0.84 + 0.16 * s : 1), th = T0 * (full ? (0.12 + s * 1.05) * Math.min(1, (1 - s) * 9 + 0.15) : Math.min(1, Math.pow(s, 0.8) * 1.15) * Math.min(1, (1 - s) * 7 + (f < 2 ? 0.7 : 0.25))); if (!full && f < 4 && d < ro - th) { for (const [q, s0] of LINES) if (s > s0 && Math.abs(d - r * q) < 0.56 && (s > s0 + 0.14 || (i + j) & 1)) return P[s > 0.86 ? 1 : s > 0.7 ? 2 : 3]; if (fan && s > 0.5 && d > r * 0.3) return ((P[2] & 0xffffff) | (fan * Math.min(4, Math.ceil((s - 0.5) * 8)) / 4 << 24)) >>> 0; } if (th < 0.6) return null; const v = (ro - d) / th;
      if (v < 0) { if (o.swift && s > 0.1 && s < 0.9 && (Math.abs(d - r * 1.1) < 0.6 || Math.abs(d - r * 1.17) < 0.5 && s < 0.7)) return P[0]; return null; }
      if (v > 1) { if (o.swift && Math.abs(d - (ro - th - 4)) < 0.6 && s > 0.25) return P[1]; return null; }
      const dz = (i + j) & 1; if (s < 0.22 && dz) return null; if (k > 0.6 && dz && v > 0.35) return null;
      if (el === 'taranis') { const zz = r * (0.86 + 0.09 * tri(u * 10 + f * 0.63)); if (Math.abs(d - zz) < 0.9) return P[0]; const z2 = r * (0.7 + 0.08 * tri(u * 7 - f * 0.5)); if (Math.abs(d - z2) < 0.7) return P[1]; return v < 0.14 ? P[0] : v < 0.42 ? P[2] : v < 0.68 ? P[3] : dz ? P[3] : null; }
      if (el === 'manannan') { if (v < 0.13) return P[0]; if (hash(i * 3.1 + j * 7.7 + f) > 0.93) return P[0]; const b = Math.sin(v * 11 - u * 16 + f * 1.3); return v > 0.75 && dz ? null : b > 0.35 ? P[1] : b > -0.4 ? P[2] : P[3]; }
      if (el === 'morrigan') return v < 0.1 ? P[0] : v < 0.24 ? P[1] : v < 0.36 ? P[2] : v < 0.72 ? P[4] : dz ? P[3] : null;
      if (el === 'cailleach') { const fr = (u * 9) % 1; if (v < 0.1 || Math.abs(v - fr * 0.9) < 0.07) return P[0]; return v > 0.82 && dz ? null : v < fr * 0.9 ? P[1] : v < 0.62 ? P[2] : P[3]; }
      if (el === 'brigid') { const h = v * 0.8 + (1 - s) * 0.35 + (hash(i + j * 13 + f * 5) - 0.5) * 0.22; return h < 0.18 ? P[0] : h < 0.42 ? P[1] : h < 0.7 ? P[2] : h < 0.95 ? P[3] : dz ? P[4] : null; }
      if (el === 'lugh') return v < 0.3 ? P[0] : v < 0.5 ? P[1] : v < 0.62 && dz ? P[2] : v < 0.7 ? null : v < 0.82 ? P[2] : null;   // 光：雙層的細刃
      if (el === 'cernunnos') { const w = v * 3.1, z = w % 1; if (w > 3 || z > 0.62) return null; return z < 0.2 ? P[0] : z < 0.42 ? P[1] : P[2]; }   // 三道爪痕
      if (el === 'cerridwen') { const gx = i / 5, gy = j / 5, cx = Math.floor(gx), cy = Math.floor(gy), hh = hash(cx * 3.7 + cy * 9.1 + f), q = Math.hypot(gx - cx - 0.5, gy - cy - 0.5); if (hh > 0.62 && q < 0.42) return q > 0.26 ? P[0] : P[1]; return v < 0.12 ? P[1] : v < 0.4 ? P[2] : v < 0.62 ? (dz ? P[2] : P[3]) : v < 0.86 ? P[3] : dz ? P[4] : null; }   // 冒泡的毒
      if (el === 'ogma') { const q = (u * r * 0.42 + f * 0.6) % 2; if (v > 0.16 && v < 0.6) { const vv = Math.abs(v - 0.38) / 0.22, qq = Math.abs((q % 1) - 0.5) * 2; if (q < 1 ? (vv > 0.55 || qq > 0.7) : vv < 0.3) return q < 1 ? '' || P[1] : rgb('#e0a83a'); return rgb('#8a6420'); } return v < 0.16 ? P[0] : v < 0.8 ? P[2] : dz ? P[3] : null; }   // 一節一節的金鍊
      if (el === 'arianrhod') { if (hash(i * 5.3 + j * 11.9) > 0.965) return P[0]; const w = Math.sin(s * Math.PI); return v < 0.1 ? P[0] : v < 0.3 * w + 0.1 ? P[1] : v < 0.62 * w + 0.15 ? P[2] : v < 0.8 * w + 0.15 ? P[3] : dz && v < 0.95 ? P[4] : null; }   // 夜空裡的一彎月
      if (el === 'nuada') return v < 0.16 ? P[0] : v < 0.34 ? P[1] : v < 0.4 ? P[4] : v < 0.62 ? P[2] : v < 0.7 ? P[0] : v < 0.84 ? P[3] : null;   // 刀面分明的白銀
      if (el === 'aengus') { const fr = (u * 17 + f * 0.3) / Math.PI % 1; if (v < 0.12) return P[0]; if (Math.abs(fr - 0.5) < 0.07 && v < 0.6) return P[1]; return v < 0.36 ? P[1] : v < 0.66 ? P[2] : v < 0.84 ? P[3] : dz ? P[3] : null; }   // 花瓣
      if (o.leech && v > 0.42 && v < 0.6) return red; return v < 0.22 ? P[0] : v < 0.46 ? P[1] : v < 0.74 ? P[2] : dz ? P[3] : null;
    });
  }
  /* 直線的突刺／劈砍：往 +x 方向 */
  function beam(el, L, W, f, o) {
    const id = `b${el}|${L}|${W}|${f}|${o.leech ? 1 : 0}`; if (AC[id]) return AC[id]; if (++acN > 340) { for (const k in AC) delete AC[k]; acN = 0; } const P = PAL[el].map(rgb), H = R(W * 1.5) + 3, k = f / (FR - 1), g = (f ? 1 : 0.94) * L, tl = Math.max(0, (f - 2) / (FR - 2)) * L * 0.92, red = rgb('#ff3a58');
    return AC[id] = raster(L + 6, H * 2 + 1, (x, j) => { let y = j - H; if (x > g || x < tl) return null; const u = x / L, dz = (x + j) & 1; let h = W * (u < 0.72 ? 0.28 + 0.72 * Math.pow(u / 0.72, 1.2) : (1 - u) / 0.28) * (1 - k * 0.65);
      if (el === 'brigid') h *= 1 + 0.35 * Math.sin(x * 0.5 - f * 2) * Math.sin(x * 0.21 + f); if (el === 'taranis') y -= tri(x * 0.09 + f * 0.37) * 3.2; if (el === 'manannan') { const s = Math.sin(x * 0.28 - f * 1.4) * h * 0.8; if (Math.abs(y - s) < 1.3 || Math.abs(y + s) < 1) return P[0]; } if (el === 'cailleach') h *= 0.7 + 0.6 * hash(Math.floor(x / 5) + 9); if (el === 'morrigan') h *= (x + (y > 0 ? 3 : 0)) % 7 < 4 ? 1.1 : 0.62;
      if (h < 0.5) return Math.abs(y) < 0.6 ? P[0] : null; const v = Math.abs(y) / h; if (v > 1) { if (el === 'lugh' && x % 17 < 2 && v < 2.2 && x > L * 0.2) return P[1]; return null; } if (u < 0.3 && dz) return null;
      if (el === 'morrigan') return v < 0.16 ? P[0] : v < 0.34 ? P[1] : v < 0.85 ? P[4] : P[2]; if (el === 'cernunnos') { const w = (v * 2.4 + 0.18) % 1; return w > 0.66 ? null : w < 0.26 ? P[0] : w < 0.46 ? P[1] : P[2]; } if (el === 'ogma' && v < 0.55) { const q = (x * 0.17 + f * 0.4) % 1; return q < 0.6 ? (v > 0.3 || q < 0.14 || q > 0.46 ? P[1] : rgb('#8a6420')) : v < 0.18 ? rgb('#e0a83a') : P[2]; } if (el === 'cerridwen' && hash(Math.floor(x / 4) * 3.1 + Math.floor(j / 4) * 7 + f) > 0.72) return P[1]; if (o.leech && v > 0.4 && v < 0.62) return red; return v < 0.24 ? P[0] : v < 0.5 ? P[1] : v < 0.78 ? P[2] : dz ? P[3] : null; });
  }
  /* 主角的一刀（G.slashes 裡 hero: true 的那些）：依招式組合弧、直線、衝擊圈 */
  function slash(c, s, k) {
    const P = s.P || G.P, el = s.el, t = s.tier || 0, m = s.m || {}, f = clamp(Math.floor(k * FR), 0, FR - 1), fol = s.free ? 1 : Math.min(1, k * 3), sx = lerp(P.x, s.x, s.free ? 1 : 0.35 * fol), sy = lerp(P.y, s.y, s.free ? 1 : 0.35 * fol), [X, Y] = P2(sx, sy, 24), r = Math.max(8, R(s.range * K / 2) * 2), st = s.style, th = 0.4 + t * 0.045 + (m.wide ? 0.05 : 0), o = { thick: +th.toFixed(2), swift: m.swift, leech: m.leech };
    const put = (img, rot, mir, al, sc) => { c.save(); c.translate(X, Y); c.rotate(rot); if (mir) c.scale(1, -1); if (sc) c.scale(sc, sc); c.globalAlpha = al * dim; c.drawImage(img, -(img.width >> 1), -(img.height >> 1)); c.restore(); c.globalAlpha = 1; };
    const lin = (L, W, off, al, g, x0) => { const img = beam(el, L, W, g === undefined ? f : g, o); c.save(); c.translate(X, Y); c.rotate(s.ang); c.globalAlpha = (al === undefined ? 1 : al) * dim; c.drawImage(img, 7 + R(x0 || 0), -(img.height >> 1) + (x0 ? 0 : off || 0)); c.restore(); c.globalAlpha = 1; };
    if (s.line) { const rush = st === 'rush', L = R(r * (rush ? 1.12 : 0.98)), W = Math.max(4, R(s.width * K * (0.24 + t * 0.03) * (rush ? 1.35 : 1))); if (rush) for (const d of [-1, 1]) put(arc(el, Math.max(8, R(r * 0.4) * 2), 0.9, f, { ...o, thick: 0.22 }), s.ang + d * 0.5, d < 0, 0.8);   // 突進斬：兩側各拉出一道弧
      lin(L, W, s.off ? s.off * K * 1.6 : 0); if (t > 0) { lin(R(L * 0.8), Math.max(3, W - 3), W + 2, 0.7); lin(R(L * 0.8), Math.max(3, W - 3), -W - 2, 0.7); } const q = easeO(k), rr = 4 + q * 9; c.globalAlpha = 1 - k; ringPx(c, X + Math.cos(s.ang) * (L * 0.86), Y + Math.sin(s.ang) * (L * 0.86), rr * 0.55, rr, s.ang, PAL[el][1]); c.globalAlpha = 1; return; }
    if (st === 'smash') { const d = Math.cos(s.ang) < 0 ? -1 : 1, rr = Math.max(8, R(r * 0.45) * 2), g = Math.min(FR - 1, f + 1), L = R(r * 0.62), W = R(7 + t * 1.5 + (m.wide ? 3 : 0)); put(arc(el, rr, 2.5, g, { ...o, thick: +(th * 0.95).toFixed(2) }), s.ang - d * 0.95, d < 0, 1); lin(L, W, 9, 1, undefined, r * 0.56); return; }
    if (st === 'knee') { const L = R(r * 0.9); for (let i = 0; i < 3; i++) lin(R(L * (1 - i * 0.16)), 8 - i, (i - 1) * 9, 0.9 - i * 0.1); const q = easeO(k), rr = 9 + q * 15; c.globalAlpha = 1 - k; ringPx(c, X + Math.cos(s.ang) * L * 0.9, Y + Math.sin(s.ang) * L * 0.9, rr * 0.45, rr, s.ang, '#ffffff'); ringPx(c, X + Math.cos(s.ang) * L * 0.72, Y + Math.sin(s.ang) * L * 0.72, rr * 0.34, rr * 0.78, s.ang, PAL[el][1]); c.globalAlpha = 1; return; }
    if (st === 'punch' || st === 'upper') { const L = R(r * 0.95), W = st === 'upper' ? 6 : 5; lin(L, W + (m.heavy ? 2 : 0)); const q = easeO(k), rr = (m.heavy ? 7 : 5) + q * 10; c.globalAlpha = 1 - k; ringPx(c, X + Math.cos(s.ang) * L * 0.92, Y + Math.sin(s.ang) * L * 0.92, rr * 0.5, rr, s.ang, '#ffffff'); ringPx(c, X + Math.cos(s.ang) * L * 0.86, Y + Math.sin(s.ang) * L * 0.86, rr * 0.36, rr * 0.7, s.ang, PAL[el][2]); c.globalAlpha = 1; if (st === 'upper') { const d = Math.cos(s.ang) < 0 ? -1 : 1, q = easeO(k), img = arc(el, Math.max(8, R(r * 0.36) * 2), 2.5, f, { ...o, thick: +(th + 0.1).toFixed(2) }); c.save(); c.translate(X + Math.cos(s.ang) * L * 0.42, Y + Math.sin(s.ang) * L * 0.5 + 6 - q * 18); c.scale(d, 1); c.rotate(-0.5); c.scale(1, -1); c.drawImage(img, -(img.width >> 1), -(img.height >> 1)); c.restore(); for (const i of [-5, 1, 6]) { const h = R((1 - k) * 9 + 2); px(c, X + Math.cos(s.ang) * L * 0.8 + i, Y + Math.sin(s.ang) * L * 0.8 - 6 - k * 30 + Math.abs(i), 1, h, PAL[el][1]); } } return; }
    if (st === 'palm') { for (let i = 0; i < 3; i++) { const kk = clamp(k * 1.25 - i * 0.16, 0, 1); if (kk <= 0 || kk >= 1) continue; const rr = Math.max(8, R(r * (0.45 + Math.floor(kk * 6) / 6 * 0.7) / 2) * 2); put(arc(el, rr, s.arc, 3, { ...o, thick: 0.3 }), s.ang, i & 1, 1 - kk * 0.8); } return; }
    const full = s.arc >= TAU - 0.02; if (full) { for (const [q, lag, al] of t > 0 ? [[1, 0, 1], [0.76, 0.14, 0.8], [0.54, 0.28, 0.7]] : [[1, 0, 1], [0.74, 0.16, 0.7]]) { const kk = clamp((k - lag) / (1 - lag), 0, 0.999); if (k < lag) continue; const fi = Math.floor(kk * FR); put(arc(el, Math.max(8, R(r * q * (0.6 + 0.4 * easeO(Math.min(1, (fi + 0.6) / FR * 2.2))) / 2) * 2), TAU, fi, { ...o, thick: +(th * 0.72).toFixed(2) }), s.ang + easeO(kk) * 5.2 + q * 2, false, al); } return; }
    if (st === 'double' || t > 1) put(arc(el, Math.max(8, R(r * 0.36) * 2), s.arc, Math.max(0, f - 1), { ...o, thick: +(th * 0.8).toFixed(2), swift: 0 }), s.ang, s.dir < 0, 0.8);   // 內側再補一道
    put(arc(el, r, s.arc, f, st === 'double' ? { ...o, thick: +(th + 0.08).toFixed(2) } : o), s.ang, s.dir < 0, 1);
  }
  const RC = {}; let rcN = 0;
  function ringPx(c, x, y, a, b, rot, col) {                 // 像素圓圈：同樣大小、顏色的只畫一次，之後旋轉貼上
    a = Math.max(1, R(a)); b = Math.max(1, R(b)); const id = a + '|' + b + '|' + col; let s = RC[id]; if (!s) { if (++rcN > 260) { for (const k in RC) delete RC[k]; rcN = 0; } s = RC[id] = mk(a * 2 + 3, b * 2 + 3); const z = s.getContext('2d'), n = Math.max(12, R((a + b) * 3)); z.fillStyle = col; for (let i = 0; i < n; i++) { const q = i / n * TAU; z.fillRect(R(a + 1 + Math.cos(q) * a), R(b + 1 + Math.sin(q) * b), 1, 1); } }
    x = R(x); y = R(y); if (a === b || !rot) { c.drawImage(s, x - a - 1, y - b - 1); return; } c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(s, -a - 1, -b - 1); c.restore();
  }

  /* ================= 命中 ================= */
  function hitDraw(c, h) {                                       // 打擊點：沿出手方向的長星芒，元素各有自己的爆點
    const k = h.t / h.dur, a = 1 - k, X = h.X, Y = h.Y, Rr = (h.big ? 21 : 13) * (0.75 + k * 0.6), B = PAL[h.el || 'none'], an = 0;
    if (h.ty !== 'x') SK.shape(c, X, Y, k, h.ty, h.big, B);  // 斬、刺、鈍、投各有形狀（strike.js）
    else { const ray = (q, L, w, col) => { const cs = Math.cos(q), sn = Math.sin(q), n = R(L); for (let i = -n; i <= n; i++) { const z = Math.max(1, R(w * (1 - Math.abs(i) / n) * a)); px(c, X + cs * i - z / 2, Y + sn * i - z / 2, z, z, col); } };
    ray(an, Rr * 1.45, h.big ? 5 : 3, B[2]); ray(an + Math.PI / 2, Rr * 0.7, h.big ? 4 : 2, B[1]); ray(an, Rr * 1.1, 2, '#ffffff'); ray(an + Math.PI / 4, Rr * 0.45, 2, B[1]); ray(an - Math.PI / 4, Rr * 0.45, 2, B[1]);
    const z = R((h.big ? 7 : 5) * a) + 1; px(c, X - z / 2, Y - z / 2, z, z, '#ffffff'); }
    if (h.el === 'taranis') { const f = R(k * 7) * 5; for (let q = 0; q < 3; q++) { let x = X, y = Y; const d = 2 + q * 2.1 + f; for (let i = 0; i < (h.big ? 9 : 6); i++) { x += Math.cos(d) * 2 + (hash(f + i * 3 + q * 7) - 0.5) * 4; y += Math.sin(d) * 2 + (hash(f + i * 5 + q * 3) - 0.5) * 4; px(c, x, y, 2, 1, i % 2 ? B[1] : '#ffffff'); } } }
    else if (h.el === 'cailleach') for (let q = 0; q < 6; q++) { const d = q / 6 * TAU + 0.3, L = Rr * 0.8; for (let i = 3; i < L; i += 1) { px(c, X + Math.cos(d) * i, Y + Math.sin(d) * i, 1, 1, i > L * 0.6 && (i | 0) % 3 === 0 ? '#ffffff' : B[1]); if ((i | 0) === R(L * 0.6)) for (const s of [0.6, -0.6]) px(c, X + Math.cos(d) * i + Math.cos(d + s) * 3, Y + Math.sin(d) * i + Math.sin(d + s) * 3, 2, 2, B[1]); } }   // 雪花
    else if (h.el === 'lugh') ringPx(c, X, Y, Rr * (0.4 + k), Rr * (0.4 + k), 0, B[1]);
    else if (h.el === 'manannan') { c.globalAlpha = a; ringPx(c, X, Y + 4, Rr * (0.4 + k * 1.1), Rr * (0.2 + k * 0.5), 0, '#ffffff'); ringPx(c, X, Y + 4, Rr * (0.3 + k * 0.8), Rr * (0.15 + k * 0.38), 0, B[2]); c.globalAlpha = 1; }
    else if (h.el === 'cernunnos') for (let q = -1; q <= 1; q++) for (let i = -R(Rr * 0.9); i < Rr * 0.9; i++) { const z = Math.max(1, R(3 * a * (1 - Math.abs(i) / Rr))); px(c, X + i * 0.5 + q * 7 - z / 2, Y + i - z / 2, z, z, z > 1 ? B[1] : B[2]); }   // 三道抓痕
    else if (h.el === 'cerridwen') for (let q = 0; q < 7; q++) { const d = q / 7 * TAU + 0.4, L = Rr * (0.35 + k * 0.7), z = 1 + (q % 3); ringPx(c, X + Math.cos(d) * L, Y + Math.sin(d) * L, z + 1, z + 1, 0, q & 1 ? B[1] : B[2]); px(c, X + Math.cos(d) * L, Y + Math.sin(d) * L, 1, 1, B[0]); }   // 噴開的泡泡
    else if (h.el === 'ogma') for (let q = 0; q < 4; q++) { const d = q / 4 * TAU + 0.78, L = Rr * (0.4 + k * 0.6); ringPx(c, X + Math.cos(d) * L, Y + Math.sin(d) * L, 4, 2, d, '#ffe29a'); }
    else if (h.el === 'arianrhod') { const L = Rr * (0.5 + k * 0.5); for (let i = 0; i < 26; i++) { const d = i / 26 * 3.6 + 1, z = Math.max(1, R(3 * a * Math.sin(i / 26 * Math.PI))); px(c, X + Math.cos(d) * L - z / 2, Y + Math.sin(d) * L - z / 2, z, z, i % 3 ? B[1] : '#ffffff'); } }
    else if (h.el === 'nuada') { const L = Rr * (0.55 + k * 0.4); for (let q = 0; q < 4; q++) for (let i = 0; i < 9; i++) { const d = q * Math.PI / 2 + i / 9 * 1.1 + 0.2; px(c, X + Math.cos(d) * L, Y + Math.sin(d) * L, 2, 2, B[1]); } }
    else if (h.el === 'aengus') for (let q = 0; q < 5; q++) { const d = q / 5 * TAU - 1.57, L = Rr * (0.4 + k * 0.7); DV.heart(c, X + Math.cos(d) * L, Y + Math.sin(d) * L, k < 0.5 ? 2 : 1); }
  }
  const HC = {};
  function hit(c, h) {                                       // 打擊點先畫成五格小圖，再依出手方向轉著貼
    const f = Math.min(4, Math.floor(h.t / h.dur * 5)), el = h.el || 'none', ty = h.ty || 'x', id = el + ty + (h.big ? 1 : 0) + f, Z = h.big ? 58 : 40; let s = HC[id]; if (!s) { s = HC[id] = mk(Z * 2 + 1, Z * 2 + 1); hitDraw(s.getContext('2d'), { X: Z, Y: Z, t: (f + 0.35) / 5, dur: 1, big: h.big, el, ty }); } const [X, Y] = P2(h.x, h.y, 34); c.save(); c.translate(X, Y); c.rotate(h.ang + h.rot); c.drawImage(s, -Z, -Z); c.restore();
  }
  const CC = {};
  function cut(c, s) {                                       // 斬痕：同樣先畫好四格
    const f = Math.min(3, Math.floor(s.t / s.dur * 4)), k = (f + 0.4) / 4, a = 1 - k, n = Math.max(4, R(s.len * K * (0.55 + 0.6 * Math.min(1, k * 3)) / 16) * 8), el = s.el || 'none', id = el + (s.big ? 1 : 0) + f + '_' + n; let g = CC[id]; if (!g) { g = CC[id] = mk(n * 2 + 7, 9); const z = g.getContext('2d'), B = PAL[el]; for (const [w, col] of [[s.big ? 5 : 3, el === 'morrigan' ? B[4] : B[2]], [s.big ? 2 : 1, '#ffffff']]) for (let i = -n; i <= n; i++) { const q = Math.max(1, R(w * a * (1 - Math.abs(i) / n) + 0.3)); px(z, n + 3 + i - (q >> 1), 4 - (q >> 1), q, q, col); } }
    const [X, Y] = P2(s.x, s.y, s.z); c.save(); c.translate(X, Y); c.rotate(s.ang); c.drawImage(g, -n - 3, -4); c.restore();
  }
  const RV = {};
  function raven(c, X, Y, right, i) { const f = Math.floor(G.t * 13 + i * 1.7) % 3, id = f + (right ? 'r' : 'l'); let s = RV[id]; if (!s) { s = RV[id] = mk(27, 27); const g = G.t; G.t = (f + 0.1) / 13; BFX.ravenPx(s.getContext('2d'), 13, 13, right, 0); G.t = g; } c.drawImage(s, R(X) - 13, R(Y) - 13); }
  function hitBits(x, y, ang, big, el, tier) {                 // 噴出來的碎屑
    const n = (big ? 7 : 3) + tier, E = GE[el], B = PAL[el]; for (let i = 0; i < n; i++) { const a = ang + rand(-0.9, 0.9), v = rand(140, big ? 520 : 360), b = { x, y, z: 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(40, 260), g: 700, l: rand(0.25, 0.55), s: 2, col: pick([B[0], B[1], B[2]]), p: rand(9) };
      if (el === 'brigid') Object.assign(b, { k: 'fire', g: 60, dr: 4, s: rand(2, 4.5) }); else if (el === 'manannan') Object.assign(b, { k: 'drop', g: 1000 }); else if (el === 'cailleach') Object.assign(b, { k: 'glass' }); else if (el === 'morrigan') Object.assign(b, { k: 'petal', g: 90, dr: 3, s: 3, col: pick(E.exc), l: rand(0.5, 1) }); else if (el === 'cerridwen') Object.assign(b, { k: 'drop', g: 900, col: pick(E.exc) }); else if (el === 'cernunnos' || el === 'aengus') Object.assign(b, { k: 'petal', g: 120, dr: 3, s: 2, col: pick(E.exc), l: rand(0.5, 1) }); else Object.assign(b, { k: 'streak', dr: 4, s: 1 }); BFX.bit(b); }
  }
  /* 重招落地：地面裂開、元素從裂縫竄出來；有祝福時在地上蓋下那位神的符文 */
  function land(x, y, ang, slot, big) {
    const P = G.P, b = P.slots[slot], el = b ? b.def.god : 'none', t = tierOf(b), E = GE[el], r = 58 + t * 10 + (big ? 26 : 0); DUEL.gust(x, y, r * 3, big ? 60 : 36); if (G.scars.length < 8) BFX.scar(x, y, E, { r, dur: 1.1, hot: 0.9 }); BFX.debris(x, y, 4 + t + (big ? 4 : 0), E, 0.85, ang, 1.3); BFX.extra(x, y, r * 0.6, 5 + t * 2, E); if (big) BFX.dustWave(x, y, r * 1.15, E, 0.3);
    for (let i = 0; i < 2 + t + (big ? 2 : 0); i++) { const a = ang + rand(-0.8, 0.8), d = rand(10, r * 0.8); BFX.spike(x + Math.cos(a) * d, y + Math.sin(a) * d, rand(10, 17) + t * 2, E, d / 900, 0.4, Math.cos(a) * 0.5); } if (b) stamp(x, y, el, 1 + t * 0.2);
  }
  /* 環形新星斬：地上竄起一圈；崩星＝八道星芒往外炸開 */
  function nova(x, y, r, big) { const P = G.P, b = P.slots.special, el = b ? b.def.god : 'none', E = GE[el], t = tierOf(b), sea = el === 'manannan', n = sea ? 7 : 10 + t * 2 + (big ? 6 : 0), a0 = rand(TAU); for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, d = r * rand(0.62, 0.9); BFX.spike(x + Math.cos(a) * d, y + Math.sin(a) * d, (sea ? 8 : 0) + rand(10, 17) + t * 2, E, d / 1100, 0.36, Math.cos(a) * 0.7); } BFX.dustWave(x, y, r * 1.1, E, 0.36); BFX.scar(x, y, E, { type: 'ring', r: r * 0.95, k0: 0.7, dur: 0.9, hot: 0.7 }); if (b) stamp(x, y, el, 2 + t * 0.2);
    if (big) BFX.act({ x, y: y + 200, dur: 0.42, draw(c, k) { const [X, Y] = P2(x, y, 20), B = PAL[el]; for (let q = 0; q < 8; q++) { const a = q / 8 * TAU + 0.2, L = r * K * (q % 2 ? 0.8 : 1.2) * easeO(k), s = L * k * 0.8, w = (1 - k) * 4 + 1; for (let i = R(s); i < L; i++) { const z = Math.max(1, R(w * (1 - (i - s) / Math.max(1, L - s)))); px(c, X + Math.cos(a) * i - z / 2, Y + Math.sin(a) * i - z / 2, z, z, i > L * 0.8 ? '#ffffff' : B[1 + (q & 1)]); } } } }); }
  /* 往外推開的一圈（海神的潮、寒霜新星）：一層接一層從地上竄起來 */
  function surge(x, y, r, el) { const E = GE[el]; if (el === 'manannan') { for (const [q, d] of [[1, 0.42], [0.72, 0.34]]) G.slashes.push({ hero: true, free: true, x, y: y + 18, ang: rand(TAU), range: r * q, arc: TAU, t: 0, dur: d, style: 'double', dir: 1, el, tier: 1, m: {} }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = r * 0.7; BFX.spike(x + Math.cos(a) * d, y + Math.sin(a) * d, rand(22, 30), E, 0.12, 0.34, Math.cos(a) * 0.7); } } else for (let q = 0; q < 3; q++) { const d = r * (0.36 + q * 0.28), n = 6 + q * 5, a0 = rand(TAU); for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; BFX.spike(x + Math.cos(a) * d, y + Math.sin(a) * d, 13 + q * 4 + rand(0, 4), E, 0.03 + q * 0.075, 0.34, Math.cos(a) * 0.7); } } BFX.dustWave(x, y, r * 1.05, E, 0.4); BFX.dustWave(x, y, r * 0.6, E, 0.3); BFX.extra(x, y, r * 0.5, 16, E); stamp(x, y, el, 2.2); }
  /* 施法的那一下：手心亮起一圈，往出手的方向推開 */
  function cast(P, a) { const g = P.slots.cast ? P.slots.cast.def.god : null, B = g ? PAL[g] : ['#ffffff', '#ff8aa0', '#ff3355', '#a01838', '#5a0c20'], x = P.x + Math.cos(a) * 26, y = P.y + Math.sin(a) * 26; BFX.act({ x, y: y + 60, dur: 0.24, draw(c, k) { const [X, Y] = P2(x, y, 26), q = easeO(k), al = 1 - k; c.globalAlpha = al; ringPx(c, X + Math.cos(a) * q * 8, Y + Math.sin(a) * q * 8, 3 + q * 5, 5 + q * 11, a, B[1]); ringPx(c, X + Math.cos(a) * q * 14, Y + Math.sin(a) * q * 14, 2 + q * 3, 3 + q * 7, a, B[2]); DUEL.lens(c, X, Y, a, 11 * al + 1, 4 * al + 0.5, ['#ffffff', B[1], B[2]]); DUEL.lens(c, X, Y, a + Math.PI / 2, 8 * al + 1, 3 * al + 0.5, ['#ffffff', B[1], B[2]]); for (let i = 0; i < 6; i++) { const d = i / 6 * TAU + a, L = 12 * (1 - q); px(c, X + Math.cos(d) * L, Y + Math.sin(d) * L, 2, 2, B[1]); } c.globalAlpha = 1; } }); }
  const ST = {};
  function stampSpr(god, z, hot) { const id = god + z + hot; let m = ST[id]; if (m) return m; const rn = RUNES[KS_RUNE[god]], s = z / 10, N = R(16 * s) + 3, B = PAL[god]; m = ST[id] = mk(N * 2 + 1, N * 2 + 1); const c = m.getContext('2d'); for (const [w, col, o] of [[4, B[3], 0.7], [2, hot ? '#ffffff' : B[1], 1]]) { c.globalAlpha = o; for (const ln of rn.g) for (let i = 0; i < ln.length - 1; i++) { const [x0, y0] = ln[i], [x1, y1] = ln[i + 1], n = R(Math.hypot(x1 - x0, y1 - y0) * s) + 1; for (let q = 0; q <= n; q++) px(c, N + (x0 + (x1 - x0) * q / n) * s - w / 2, N + (y0 + (y1 - y0) * q / n) * s - w / 2, w, w, col); } } c.globalAlpha = 0.8; ringPx(c, N, N, 15 * s, 15 * s, 0, B[1]); return m; }
  function stamp(x, y, god, sc) { if (!RUNES[KS_RUNE[god]]) return; BFX.act({ x, y: y - 500, ground: true, dur: 0.75, draw(c, k) { const [X, Y] = P2(x, y), z = R(10.5 * sc * (0.8 + Math.min(4, Math.floor(k * 20)) * 0.05)), m = stampSpr(god, z, k < 0.25 ? 1 : 0); c.globalAlpha = Math.min(1, (1 - k) * 2.2); c.drawImage(m, X - (m.width >> 1), Y - (m.height >> 1)); c.globalAlpha = 1; } }); }
  /* 天上劈下來的閃電與連鎖 */
  function bolt(c, b) { const a = 1 - b.t / 0.22, [x1, y1] = P2(b.x, b.y, b.fx != null ? 30 : 0); if (b.fx != null) { const [x0, y0] = P2(b.fx, b.fy, 30); BFX.jag(c, x0, y0, x1, y1, '#ffe04a', a, 7); return; } BFX.jag(c, x1 + (hash(b.x) - 0.5) * 40, y1 - 230, x1, y1, '#ffe04a', a, 13); if (b.big) BFX.jag(c, x1 - 14, y1 - 220, x1, y1, '#fff9b8', a, 11); add(c); c.globalAlpha = 0.45 * a; { const gx = b.big ? 26 : 13, gy = b.big ? 15 : 8; c.drawImage(glow(gx, gy, '#ffe04a'), x1 - gx, y1 - gy); } nor(c); if (!b.sc) { b.sc = 1; if (b.big || G.scars.length < 6) BFX.scar(b.x, b.y, GE.taranis, { r: b.big ? 95 : 40, dur: b.big ? 1.4 : 0.7, hot: 1 }); if (b.big) { BFX.debris(b.x, b.y, 12, GE.taranis, 1); stamp(b.x, b.y, 'taranis', 1.6); } } }

  /* ================= 飛出去的東西 ================= */
  function proj(c, p, t) {
    if (DV.proj(c, p, t)) return; const el = elOfCol(p.color), B = PAL[el], a = Math.atan2(p.vy, p.vx), [X, Y] = P2(p.x, p.y, p.z), cs = Math.cos(a), sn = Math.sin(a), P = p.P || G.P, L = look(P), [gx, gy] = P2(p.x, p.y);
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(gx - 3, gy, 6, 2);
    const trail = (n, w, gap, cols) => { for (let i = n; i > 0; i--) { const z = Math.max(1, R(w * (1 - i / (n + 1)))), wb = el === 'brigid' || el === 'morrigan' ? Math.sin(t * 40 + i * 1.7) * 1.5 : el === 'taranis' ? (hash(Math.floor(t * 24) + i) - 0.5) * 5 : 0; c.globalAlpha = 0.9 * (1 - i / (n + 1)); px(c, X - cs * i * gap - sn * wb - z / 2, Y - sn * i * gap + cs * wb - z / 2, z, z, cols[Math.min(cols.length - 1, Math.floor(i / n * cols.length))]); } c.globalAlpha = 1; };
    if (p.kind === 'spear') {                                // 投出去的就是手上那把槍
      const S = spear(L), big = L.m.big ? 1.45 : 1; trail(24, 9 * big, 3.4, [B[0], B[1], B[2], B[2], B[3]]); for (const s of [-1, 1]) for (let i = 0; i < 15 * big; i++) { const w = 3 + i * 0.62 + Math.sin(t * 50 + i) * 0.5; c.globalAlpha = 1 - i / (15 * big); px(c, X + cs * (20 * big - i * 2.2) - sn * w * s, Y + sn * (20 * big - i * 2.2) + cs * w * s, 2, 1, i < 5 ? '#ffffff' : B[1]); } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { c.globalAlpha = 0.7 * (1 - i / 9); const d = Math.sin(p.t * 34 - i * 0.7) * 7 * big; px(c, X - cs * i * 4 - sn * d * s, Y - sn * i * 4 + cs * d * s, 2, 2, B[1]); } c.globalAlpha = 1; c.save(); c.translate(X, Y); c.rotate(a + Math.PI / 2); c.scale(big, big); c.drawImage(S.c, -S.gx, -S.gy + 6); c.restore(); add(c); c.globalAlpha = 0.35; const gr = R(10 * big); c.drawImage(glow(gr, gr, B[2]), R(X + cs * 14) - gr, R(Y + sn * 14) - gr); nor(c); return; }
    if (p.kind === 'lance') { const n = beam('brigid', 34, 8, 2, {}); trail(12, 9, 4, [B[1], B[2], B[3]]); c.save(); c.translate(X, Y); c.rotate(a); c.drawImage(n, -22, -(n.height >> 1)); c.restore(); if (Math.random() < 0.7) BFX.bit({ k: 'fire', x: p.x, y: p.y, z: p.z, vx: rand(-60, 60), vy: rand(-60, 60), vz: rand(20, 90), g: -40, dr: 2, s: rand(3, 6), col: '', l: 0.35 }); return; }
    if (p.kind === 'seek') { trail(14, 4, 3, [B[0], B[1], B[2]]); const n = beam('lugh', 20, 4, 2, {}); c.save(); c.translate(X, Y); c.rotate(a); c.drawImage(n, -10, -(n.height >> 1)); c.restore(); const z = 4 + Math.sin(t * 30) * 1.5; for (const q of [0, Math.PI / 2]) for (let i = -R(z); i <= z; i++) px(c, X + Math.cos(q) * i, Y + Math.sin(q) * i, 1, 1, '#ffffff'); return; }
    if (p.kind === 'blood') { trail(9, 5, 2.4, ['#ff8aa0', '#ff3355', '#8a1230']); crystal(c, X, Y, a, ['#ffffff', '#ff8aa0', '#ff3355', '#a01838', '#5a0c20'], 1.2); return; }
    if (p.kind === 'frost') { trail(9, 6, 2.4, [B[0], B[1], B[2]]); crystal(c, X, Y, a, B, 1.7); return; }
    const pierce = L.m.pierce && p.slot === 'attack', S = stone(el, pierce, p.slot === 'special' ? L.st : L.t);
    if (el === 'morrigan') { trail(7, 4, 2.6, [B[1], B[2], B[4]]); raven(c, X, Y, p.vx >= 0, p.x * 0.013); return; }
    trail(el === 'none' ? 9 : 12, el === 'none' ? 4 : 6, 2.4, el === 'none' ? ['#ffffff', '#fff3c8', '#e8c878'] : [B[0], B[1], B[2], B[3]]); if (pierce) for (let i = 0; i < 3; i++) { const u = (t * 5 + i / 3) % 1; c.globalAlpha = 1 - u; ringPx(c, X - cs * u * 16, Y - sn * u * 16, 1.5 + u * 2, 3 + u * 4, a, B[1]); } c.globalAlpha = 1;
    c.save(); c.translate(X, Y); c.rotate(el === 'cailleach' || pierce ? a : el === 'lugh' ? t * 9 : 0); c.drawImage(S.c, -S.gx, -S.gy); c.restore(); if (el === 'taranis') { const f = Math.floor(t * 22); for (let i = 0; i < 5; i++) px(c, X + (hash(f + i * 3) - 0.5) * 16, Y + (hash(f + i * 7) - 0.5) * 16, 2, 1, i % 2 ? '#ffffff' : B[1]); }
  }
  function crystal(c, X, Y, a, B, s) { c.save(); c.translate(X, Y); c.rotate(a); c.scale(s, s); for (const [x, y, w, h, col] of [[-6, -2, 11, 5, OUT], [-4, -4, 7, 9, OUT], [4, -1, 4, 3, OUT], [-5, -1, 9, 3, B[2]], [-3, -3, 5, 3, B[1]], [-3, 1, 5, 3, B[3]], [3, 0, 4, 1, B[0]], [-2, -2, 3, 1, B[0]]]) px(c, x, y, w, h, col); c.restore(); }
  /* 茉莉甘的鴉群：一圈渡鴉繞著飛，底下是暗紅的影子 */
  function flock(c, x, y, r, t, al) { const [X, Y] = P2(x, y), n = Math.max(5, R(r / 8)); c.globalAlpha = 0.4 * al; c.fillStyle = '#2c0814'; c.beginPath(); c.ellipse(X, Y, r * K, r * K * 0.8, 0, 0, TAU); c.fill(); c.globalAlpha = al; ringPx(c, X, Y, r * K * (0.8 + Math.sin(t * 9) * 0.06), r * K * 0.64, 0, '#ff5a68'); for (let i = 0; i < n; i++) { const q = t * (5.5 - (i % 3)) + i / n * TAU, d = r * K * (0.45 + (i % 3) * 0.24); raven(c, X + Math.cos(q) * d, Y + Math.sin(q) * d * 0.75 - 6 - (i % 4) * 3, Math.sin(q) < 0, i); } c.globalAlpha = 1; }

  /* ================= 身上看得到的祝福 ================= */
  /* 魂晶：施法次數有幾次就繞幾顆，用掉就少一顆，充能時慢慢長回來；形狀跟著施法祝福 */
  function orbs(c, P, x, y, t, front) {
    const n = P.castMax, g = P.slots.cast ? P.slots.cast.def.god : null, B = g ? PAL[g] : ['#ffffff', '#ff8aa0', '#ff3355', '#a01838', '#5a0c20'], sp = 1.5 + (P.boons.ep_cast ? 1.6 : 0);
    for (let i = 0; i < n; i++) { const q = t * sp + i / n * TAU, dz = Math.sin(q); if ((dz > 0) !== front) continue; const full = i < P.cast, part = i === P.cast ? clamp(P.castRegen / 3.2, 0, 1) : 0; if (!full && part < 0.15) continue; const X = R(x + Math.cos(q) * 14), Y = R(y - 15 + dz * 5 + Math.sin(t * 3 + i * 2) * 1.2), z = full ? 1 : part * 0.8; c.globalAlpha = (front ? 1 : 0.75) * (full ? 1 : 0.55);
      if (P.boons.ep_cast) for (let k = 1; k < 4; k++) { c.globalAlpha *= 0.6; px(c, x + Math.cos(q - k * 0.22) * 14, y - 15 + Math.sin(q - k * 0.22) * 5, 2, 2, B[1]); } c.globalAlpha = (front ? 1 : 0.75) * (full ? 1 : 0.55); orb(c, X, Y, g, B, z, t, i); } c.globalAlpha = 1;
  }
  function orb(c, X, Y, g, B, z, t, i) {
    if (z < 0.6) { px(c, X - 1, Y - 1, 2, 2, B[2]); return; }
    if (g === 'morrigan') { raven(c, X, Y, true, i); return; }
    if (g === 'taranis') { px(c, X - 3, Y - 3, 7, 7, OUT); ringPx(c, X, Y, 3, 3, 0, B[2]); const q = t * 6 + i; for (const s of [0, Math.PI / 2]) for (let k = -2; k <= 2; k++) px(c, X + Math.cos(q + s) * k, Y + Math.sin(q + s) * k, 1, 1, B[0]); return; }   // 雷輪
    if (g === 'brigid') { for (const [w, h, col] of [[5, 7, OUT], [3, 6, B[3]], [3, 4, B[2]], [1, 3, B[0]]]) px(c, X - (w >> 1), Y + 2 - h + (h === 6 ? Math.sin(t * 14 + i) : 0), w, h, col); return; }
    if (g === 'manannan') { px(c, X - 3, Y - 2, 6, 5, OUT); px(c, X - 2, Y - 3, 4, 7, OUT); px(c, X - 2, Y - 2, 4, 5, B[2]); px(c, X - 1, Y - 2, 2, 1, B[0]); px(c, X, Y + 1, 2, 1, B[3]); return; }
    if (g === 'lugh') { for (let k = -4; k <= 4; k++) { const w = Math.abs(k) < 2 ? 3 : 1; px(c, X - (w >> 1), Y + k, w, 1, k === 0 ? B[0] : B[1]); } px(c, X - 3, Y, 7, 1, B[2]); return; }
    if (g === 'cerridwen') { px(c, X - 4, Y - 2, 9, 6, OUT); px(c, X - 3, Y - 1, 7, 4, '#4a4256'); px(c, X - 3, Y - 2, 7, 1, B[2]); px(c, X - 3, Y - 1, 2, 3, '#7a7088'); if (Math.floor(t * 5 + i) % 3) px(c, X - 1 + (i % 2), Y - 5 - Math.floor(t * 9 + i) % 3, 2, 2, B[1]); return; }   // 小釜
    if (g === 'cernunnos') { for (const [w, h, x0, y0, col] of [[4, 4, -4, 0, OUT], [4, 4, -2, -2, OUT], [5, 4, 1, -4, OUT], [2, 2, -3, 1, '#7a5a2a'], [2, 2, -1, -1, B[2]], [3, 2, 2, -3, B[1]], [1, 2, 4, -3, B[0]]]) px(c, X + x0, Y + y0, w, h, col); return; }   // 號角
    if (g === 'ogma') { ringPx(c, X - 2, Y, 3, 2, 0, OUT); ringPx(c, X + 2, Y, 3, 2, 0, OUT); ringPx(c, X - 2, Y - 1, 3, 2, 0, '#ffe29a'); ringPx(c, X + 2, Y - 1, 3, 2, 0, '#e0a83a'); return; }   // 兩節金鍊
    if (g === 'arianrhod') { DV.moonDraw(c, X, Y, t, 4, 1); return; }
    if (g === 'nuada') { px(c, X - 3, Y - 4, 7, 7, OUT); px(c, X - 2, Y + 3, 5, 2, OUT); px(c, X - 2, Y - 3, 5, 5, B[2]); px(c, X - 1, Y + 2, 3, 2, B[3]); px(c, X - 2, Y - 3, 5, 1, B[0]); px(c, X, Y - 2, 1, 5, '#c9973a'); return; }   // 小盾
    if (g === 'aengus') { DV.heart(c, X, Y, 2); return; }
    px(c, X - 2, Y - 3, 5, 7, OUT); px(c, X - 1, Y - 4, 3, 9, OUT); px(c, X - 1, Y - 2, 3, 5, B[2]); px(c, X, Y - 3, 1, 7, B[1]); px(c, X - 1, Y - 2, 1, 2, B[0]);   // 魂晶／冰晶
  }
  function under(c, P, x, y, t, dir) {                         // 畫在身體後面、腳下的
    const b = P.boons, n = P.blood && b.mo_blood ? Math.min(10, P.blood) : 0;
    if (n) { for (let i = 0; i < n; i++) { const u = (t * 1.1 + i * 0.31) % 1, q = i * 2.4; c.globalAlpha = 1 - u; px(c, x + Math.cos(q) * 9, y - 1 - u * 20 + Math.sin(q) * 3, 1, 2, i % 2 ? '#ff5a68' : '#b01c38'); } c.globalAlpha = 1; }   // 戰狂：殺越多，血氣越濃
    if (b.ca_shatter) for (let i = 0; i < 3; i++) { const q = -t * 1.3 + i * 2.09, X = R(x + Math.cos(q) * 12), Y = R(y - 1 + Math.sin(q) * 4); px(c, X - 1, Y - 5, 3, 6, OUT); px(c, X, Y - 5, 1, 5, '#e0faff'); px(c, X - 1, Y - 3, 1, 3, '#a0e0ff'); }   // 霜爆：腳邊的冰錐
    if (b.ep_dash) for (let i = 0; i < P.dashMax; i++) { const X = R(x - (P.dashMax - 1) * 3 + i * 6), Y = y + 3, on = i < P.dashes, col = on ? '#e4ffd0' : '#3a5a3a'; px(c, X - 2, Y - 2, 1, 3, col); px(c, X + 1, Y - 2, 1, 3, col); px(c, X - 1, Y - 3, 2, 1, col); }   // 額外衝刺：腳下的馬蹄鐵，亮幾個就能衝幾次
    if (b.br_defy) { const X = R(x - dir * 9), Y = R(y - 22 + Math.sin(t * 2.6) * 1.5); add(c); c.globalAlpha = 0.25; c.drawImage(glow(6, 6, '#ff9a34'), X - 6, Y - 7); nor(c); for (const [w, h, col] of [[5, 7, OUT], [3, 6, '#dc441c'], [3, 4, '#ff9a34'], [1, 3, '#fffdf0']]) px(c, X - (w >> 1), Y + 2 - h, w, h, col); }   // 永恆之火
  }
  function over(c, P, x, y, t, dir, moving, bob) {             // 畫在身體上面的小配件
    const b = P.boons, D = P.slots.dash ? PAL[P.slots.dash.def.god] : null, Y = y + bob, f = Math.floor(t * 12);
    if (D && P.dashT <= 0) { px(c, x - 4, y - 1, 3, 1, D[2]); px(c, x + 1, y - 1, 3, 1, D[2]); if (moving && f % 2) px(c, x - dir * 7, y - 1, 2, 1, D[1]); }                               // 鞋子：衝刺祝福
    if (b.ep_speed) { const w = moving ? f % 2 : 0; for (const o of [-4, 3]) { px(c, x + o - dir * 2, y - 4 - w, 3, 1, '#ffffff'); px(c, x + o - dir * 3, y - 5 - w, 2, 1, '#e4ffd0'); } if (moving) for (let i = 0; i < 2; i++) { const u = (t * 6 + i * 0.5) % 1; c.globalAlpha = 0.7 * (1 - u); px(c, x - dir * (8 + u * 12), y - 6 - i * 7, 5, 1, '#e4ffd0'); } c.globalAlpha = 1; }   // 馳騁：腳踝的小翅膀與風
    if (b.ma_slam) { px(c, x - dir * 5 - 2, Y - 16, 5, 4, OUT); px(c, x - dir * 5 - 1, Y - 16, 3, 3, '#56c0f0'); px(c, x - dir * 5 - 1, Y - 16, 3, 1, '#d0f4ff'); px(c, x - dir * 5, Y - 15, 1, 2, '#ffffff'); }   // 碎礁：貝殼肩甲
    if (b.ma_wealth) { px(c, x - dir * 4 - 2, Y - 8, 5, 5, OUT); px(c, x - dir * 4 - 1, Y - 7, 3, 3, '#a87a4a'); px(c, x - dir * 4 - 1, Y - 8, 3, 1, '#ffd76a'); if (f % 14 < 2) px(c, x - dir * 4, Y - 9, 1, 1, '#ffffff'); }   // 鶴皮囊
    if (b.ep_gold) { px(c, x + dir * 4 - 1, Y - 7, 4, 3, OUT); px(c, x + dir * 4, Y - 6, 2, 1, '#e8d0a0'); px(c, x + dir * 5, Y - 8, 2, 2, '#ffd76a'); }                                            // 豐饒之角
    if (b.br_guard) { px(c, x - 4, Y - 16, 8, 1, '#ffe88a'); px(c, x - 4, Y - 15, 8, 1, '#c8843a'); }   // 聖焰披風：金色的領口
    if (P.weapon === 'bow' && P.mods.big) { px(c, x - dir * 3 - 3, Y - 9, 7, 6, OUT); px(c, x - dir * 3 - 2, Y - 7, 5, 3, '#8a5a34'); px(c, x - dir * 3 - 2, Y - 8, 2, 2, '#e8e2d4'); px(c, x - dir * 3 + 1, Y - 8, 2, 2, '#b8b0a0'); }   // 石雨：裝滿石頭的腰袋
    if (b.lu_crit) { const h = Y - 32 + Math.sin(t * 2.4) * 0.8, s = f % 12; px(c, x - 5, h - 1, 11, 5, OUT); for (const [a, b, w, q] of [[-4, 0, 9, '#ffb840'], [-5, 1, 2, '#ffb840'], [4, 1, 2, '#ffb840'], [-4, 2, 9, '#fff4c4']]) px(c, x + a, h + b, w, 1, q); if (s < 9) px(c, x - 4 + s, h + 2, 2, 1, '#ffffff'); }     // 百藝精通：頭上浮著金環
    if (b.lu_mark) { const X = x + dir * 2; for (const o of [-2, 1]) { px(c, X + o, Y - 23, 1, 2, '#fffbe0'); px(c, X + o, Y - 24, 1, 1, '#ffb840'); px(c, X + o, Y - 21, 1, 1, '#ffb840'); } add(c); c.globalAlpha = 0.5 + Math.sin(t * 5) * 0.15; c.fillStyle = '#ffb840'; c.fillRect(R(X) - 3, R(Y) - 23, 6, 2); if (moving) for (let i = 1; i < 5; i++) { c.globalAlpha = 0.4 * (1 - i / 5); c.fillRect(R(X - dir * i * 2), R(Y) - 22, 2, 1); } nor(c); }   // 光之眼：眼睛發金光
    if (b.mo_doom) { const X = R(x - dir * 8), y0 = R(Y - 20 + (f % 24 < 2 ? -1 : 0)); px(c, X - 3, y0 - 1, 7, 6, OUT); px(c, X - 2, y0, 5, 4, '#2a1e30'); px(c, X - 2 - (dir > 0 ? 2 : -5), y0 + 2, 3, 2, OUT); px(c, X + dir * 2, y0 - 1, 2, 2, '#2a1e30'); px(c, X + dir * 4, y0, 1, 1, '#c8a050'); px(c, X + dir * 2, y0 - 1, 1, 1, '#ff5a68'); }   // 渡口浣衣：肩上停了一隻渡鴉
    if (b.ca_winter) for (let i = 0; i < 4; i++) { const u = (t * 0.5 + i * 0.27) % 1; c.globalAlpha = Math.min(1, (1 - u) * 2); px(c, x + Math.sin(i * 2.1 + t * 1.4) * 11, y - 26 + u * 26, i % 2 ? 1 : 2, i % 2 ? 1 : 2, '#e0faff'); } c.globalAlpha = 1;   // 凜冬：身邊飄著雪
    if (b.ta_static && hash(Math.floor(t * 5)) > 0.55) { const s = Math.floor(t * 20); let X = x + (hash(s) - 0.5) * 12, q = y - 4; for (let i = 0; i < 7; i++) { X += (hash(s + i * 3) - 0.5) * 6; q -= 2.4; px(c, X, q, 2, 1, i % 2 ? '#ffffff' : '#ffe04a'); } }   // 靜電反擊：身上竄過電光
    if (b.ta_chain) { const s = Math.floor(t * 12), T = P._tip || [x + dir * 15, Y - 26]; if (hash(s * 3.3) > 0.25) BFX.jag(c, x + dir * 2, Y - 12, T[0], T[1], '#ffe04a', 0.9, 5); }   // 滾雷：手臂到武器之間的電弧
    DV.wear(c, P, x, y, t, dir, moving, Y); const ks = G.run && G.run.ks; if (ks && typeof CAST !== 'undefined' && CAST[ks.who]) { const sw = R(Math.sin(t * 3 + (moving ? t * 6 : 0))); px(c, x - 1, Y - 7, 1, 1, '#e0c070'); px(c, x - 2 + sw, Y - 6, 3, 3, OUT); px(c, x - 1 + sw, Y - 5, 1, 1, CAST[ks.who].color); }   // 信物：腰帶上的小墜子
  }
  const capeCol = P => { const D = P.slots.dash ? PAL[P.slots.dash.def.god] : null, g = P.boons.br_guard; return { m: g ? '#e8c888' : '#b5332d', d: g ? '#a8743a' : '#7e1f1c', h: D ? D[1] : g ? '#ff9a34' : '#f2c14a', s: D ? D[2] : g ? '#fffdf0' : '#d8524a', el: P.slots.dash ? P.slots.dash.def.god : g ? 'brigid' : null }; };   // 披風：布麗姬的披風換成聖焰色；下襬是衝刺祝福的顏色

  /* ================= 每幀 ================= */
  let em = 0;
  function update(dt) {
    const P = G.P; if (!P || !PX.on || P.dead) return; const L = look(P); em -= dt;
    if (P._tip && em <= 0 && L.el !== 'none') { em = P.swingT > 0 ? 0.02 : 0.11 - L.t * 0.02; const wx = (P._tip[0] - PX.ox) / K, wy = P.y + 2, z = (PX.oy + P.y * K - P._tip[1]) / K; elBit(L.el, wx, wy, Math.max(4, z), P.swingT > 0 ? 1.6 : 0.6); }   // 刃尖飄落的元素
    if (P.dashT > 0) { P._dq = (P._dq || 0) + dt; if (P._dq > 0.018) { P._dq = 0; const g = L.dash; if (g) { dashBit(g, P); } else BFX.puff(P.x + rand(-8, 8), P.y + rand(-4, 4), 3, 0, 0, rand(20, 60), rand(2, 5), '#d8ccb8', 0.35); } }
    if (P._dt0 > 0 && P.dashT <= 0) dashEnd(P, L.dash); P._dt0 = P.dashT; if (G.shots) { G.shots = G.shots.filter(g => G.t - g.t < 0.22); }
    if (P.px * P.px + P.py * P.py > 90 * 90 && P.swingT > 0.25) { P._gq = (P._gq || 0) + dt; if (P._gq > 0.022) { P._gq = 0; (G.shots = G.shots || []).push({ x: P.x, y: P.y, t: G.t, f: P._fi || 0, flip: P._ff, el: P.move === 'spc' ? L.sp : L.el }); } }   // 出招時的殘影
  }
  function elBit(el, x, y, z, v) {
    const B = PAL[el], o = { x: x + rand(-4, 4), y, z, vx: rand(-40, 40) * v, vy: rand(-20, 20) * v, l: rand(0.35, 0.7), s: 2, p: rand(9) };
    if (el === 'brigid') BFX.bit({ ...o, k: 'fire', vz: rand(30, 90), g: -60, dr: 1, s: rand(1.6, 3) * Math.min(1.3, v + 0.3), col: '' }); else if (el === 'manannan') BFX.bit({ ...o, k: 'drop', vz: rand(0, 60), g: 800, col: pick([B[0], B[1]]) }); else if (el === 'morrigan') BFX.bit({ ...o, k: 'petal', vz: 0, g: 60, dr: 2, s: 3, col: pick(GE.morrigan.exc), l: rand(0.7, 1.2) }); else if (el === 'cailleach') BFX.bit({ ...o, k: 'petal', vz: 0, g: 40, dr: 2, col: pick(['#ffffff', '#e0faff']), l: rand(0.7, 1.2) }); else if (el === 'cerridwen') BFX.bit({ ...o, k: 'drop', vz: rand(10, 70), g: 600, col: pick(GE.cerridwen.exc) }); else if (el === 'cernunnos' || el === 'aengus') BFX.bit({ ...o, k: 'petal', vz: rand(0, 20), g: 50, dr: 2, col: pick(GE[el].exc), l: rand(0.7, 1.2) }); else BFX.bit({ ...o, k: 'ember', vz: rand(-20, 40), g: el === 'taranis' ? 300 : -20, dr: 2, s: el === 'taranis' ? 1 : 2, col: pick([B[0], B[1], B[2]]) });
  }
  function dashBit(g, P) {
    const x = P.x + rand(-8, 8), y = P.y + rand(-6, 6);
    if (g === 'brigid') { BFX.bit({ k: 'fire', x, y, z: 3, vz: rand(30, 110), g: -40, dr: 1, s: rand(4, 9), col: '', l: rand(0.4, 0.8) }); if (Math.random() < 0.5) BFX.spike(x, y, rand(9, 16), GE.brigid, 0, 0.5, 0); } else if (g === 'cailleach') { BFX.spike(x, y, rand(7, 13), GE.cailleach, 0, 0.8, rand(-0.4, 0.4)); BFX.bit({ k: 'petal', x, y, z: 20, vz: 10, g: 40, dr: 2, s: 2, col: '#ffffff', l: 0.8, p: rand(9) }); } else if (g === 'manannan') { for (let i = 0; i < 3; i++) BFX.bit({ k: 'drop', x: x + rand(-10, 10), y, z: 6, vx: -P.dashDx * 120 + rand(-140, 140), vy: -P.dashDy * 120 + rand(-140, 140), vz: rand(120, 320), g: 900, s: 2, col: pick(['#ffffff', '#d0f4ff', '#56c0f0']), l: 0.7 }); ringFx(P.x, P.y, 34, '#d0f4ff', 0.3); }
    else if (g === 'morrigan') for (let i = 0; i < 2; i++) BFX.bit({ k: 'petal', x, y, z: rand(10, 60), vx: rand(-60, 60), vy: rand(-60, 60), vz: rand(20, 80), g: 80, dr: 2, s: 3, col: pick(GE.morrigan.exc), l: rand(0.6, 1.2), p: rand(9) }); else if (g === 'taranis') BFX.bit({ k: 'streak', x, y, z: rand(6, 50), vx: rand(-260, 260), vy: rand(-260, 260), vz: rand(0, 160), g: 300, dr: 3, s: 1, col: pick(['#ffffff', '#ffe04a']), l: 0.3 }); else if (g === 'cerridwen') for (let i = 0; i < 2; i++) BFX.bit({ k: 'drop', x, y, z: rand(10, 40), vx: rand(-120, 120), vy: rand(-120, 120), vz: rand(40, 160), g: 800, s: 2, col: pick(GE.cerridwen.exc), l: 0.6 }); else if (g === 'cernunnos' || g === 'aengus') for (let i = 0; i < 2; i++) BFX.bit({ k: 'petal', x, y, z: rand(6, 56), vx: rand(-60, 60), vy: rand(-60, 60), vz: rand(20, 80), g: 70, dr: 2, s: 2, col: pick(GE[g].exc), l: rand(0.6, 1.2), p: rand(9) }); else BFX.bit({ k: 'ember', x, y, z: rand(6, 60), vz: rand(10, 40), g: 0, dr: 1, s: 2, col: pick(PAL[g].slice(0, 3)), l: rand(0.3, 0.6), p: 1 });
  }
  function dashEnd(P, g) { const E = GE[g || 'none']; BFX.dustWave(P.x, P.y, g ? 64 : 46, E, 0.28); if (g === 'cailleach') for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, d = rand(50, 110); BFX.spike(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, rand(13, 22), E, d / 1200, 0.7, Math.cos(a) * 0.6); } }
  /* 衝刺的路徑：雷是一道折線、光是一條直線，其他的由碎屑表現 */
  function dashLine(c, P) { const g = P.slots.dash ? P.slots.dash.def.god : null; if (P.trail.length < 2 || g !== 'taranis' && g !== 'lugh') return; const T = P.trail, a = T[0], [x0, y0] = P2(a.x, a.y, 24), [x1, y1] = P2(P.x, P.y, 24), al = 1 - a.t / 0.25; if (g === 'taranis') { BFX.jag(c, x0, y0, x1, y1, '#ffe04a', al, 9); return; } const n = Math.max(2, R(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i < n; i++) { const u = i / n; c.globalAlpha = al * u; px(c, x0 + (x1 - x0) * u - 1, y0 + (y1 - y0) * u - 1, 3, 3, '#ffb840'); px(c, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 1, 1, '#ffffff'); } c.globalAlpha = 1; }
  /* 低解析度底層：主角的刀光、命中、斬痕、閃電（在角色都畫完之後疊上去） */
  let dim = 1;
  /* 揮最快的那幾格，刀刃疊在刀光最前面：看得出是刀帶出來的光 */
  function lead(c, t) { const P = G.P, W = P._wd, k = 1 - P.swingT; if (!W || W.t !== t || P.swingT <= 0 || P.dead || P.dashT > 0 || Math.sin(P.aim) < -0.3 || !G.slashes.some(s => s.hero && s.t < 0.06)) return; c.save(); c.setTransform(W.m); weapon(c, P, W.x, W.y, W.rot, W.push, 1, false, t, W.str); c.restore(); }
  function draw(c, t) { dim = JX.scan(); for (const s of G.slashes) if (s.hero) slash(c, s, s.t / s.dur); dim = 1; lead(c, t); for (const s of G.cuts) cut(c, s); for (const b of G.bolts) bolt(c, b); for (const h of G.hits) hit(c, h); nor(c); dashLine(c, G.P); const P = G.P; if (P.gainT !== undefined && G.t - P.gainT < 1.3) gainFx(c, P, G.t - P.gainT); }

  /* ================= 拿到升級的那一刻 ================= */
  const VERB = { taranis: '纏上雷電', manannan: '捲起浪花', morrigan: '長出鴉羽', lugh: '灌滿了光', brigid: '燃起聖焰', cailleach: '結滿寒霜', cerridwen: '沾滿了毒', cernunnos: '長出獸牙', ogma: '纏上金鍊', arianrhod: '映著月光', nuada: '鍍上白銀', aengus: '開滿了花' }, GEM = { taranis: '雷晶', manannan: '海晶', morrigan: '血玉', lugh: '日石', brigid: '焰晶', cailleach: '冰玉', cerridwen: '毒晶', cernunnos: '獸骨', ogma: '金環', arianrhod: '月石', nuada: '銀釘', aengus: '粉玉' }, TRAIL = { taranis: '電光', manannan: '浪花', morrigan: '鴉羽', lugh: '光', brigid: '火焰', cailleach: '冰霜', cerridwen: '毒藥', cernunnos: '落葉', ogma: '金光', arianrhod: '月光', nuada: '銀光', aengus: '花瓣' }, ORB = { taranis: '雷輪', manannan: '水珠', morrigan: '渡鴉', lugh: '光槍', brigid: '火苗', cailleach: '冰晶', cerridwen: '小釜', cernunnos: '號角', ogma: '金鍊', arianrhod: '新月', nuada: '銀盾', aengus: '心' };
  const SEEN = { ta_chain: '手臂與武器之間竄起電弧', ta_static: '身上不時竄過電光', ma_slam: '肩上多了貝殼肩甲', ma_wealth: '腰間掛上鶴皮囊', mo_blood: '殺得越多，身上的血氣越濃', mo_doom: '一隻渡鴉停在肩上', lu_crit: '頭上浮起一圈金環', lu_mark: '眼睛亮起金光', br_guard: '披風換成聖焰的金色', br_defy: '一朵小火苗跟在身後', ca_winter: '身邊飄起雪花', ca_shatter: '腳邊繞著冰錐', ep_speed: '腳踝長出小翅膀', ep_haste: '武器揮出重影', ep_dash: '腳下多了一枚馬蹄鐵', ep_dodge: '身影變得虛實難辨', ep_cast: '身邊的魂晶越轉越快', ep_gold: '腰間掛上豐饒之角',
    cw_burst: '腳邊冒著一圈泡泡', cw_brew: '頭上飄著三滴光', cn_pack: '肩上披了狼皮', cn_thorn: '身後跟著兩點獸眼', og_share: '手腕纏上金鍊', og_weak: '嘴邊飄著金色的字', ar_moon: '一枚月輪永遠繞著你', ar_tide: '腳下泛起潮水的光', nu_ret: '肩上多了銀甲', nu_king: '額上戴著銀冠', ao_break: '胸前別了一顆心', ao_swan: '背後落下白羽',
    du_storm: '金鍊上竄著電', du_skyspear: '頭上聚著一朵雷雲', du_floe: '身邊漂著浮冰', du_ferry: '渡鴉的羽毛滴著毒', du_kiss: '一道黑色的吻痕', du_sunmoon: '日與月一起繞著你', du_aegis: '銀盾燒起聖焰', du_boil: '釜底點起了火', du_whitewolf: '狼靈變成了白狼', du_hunt: '號角聲跟著你跑', du_heartlock: '一把同心鎖掛在腰間', du_kingmoon: '月亮守著你的盾' };
  const HSEEN = { sword: { wide: '劍身變長變寬了', swift: '劍身變得又薄又彎，揮起來帶風', leech: '劍刃長出血色的鋸齒', big: '護手上多了一顆星核' }, bow: { triple: '投石索兜住了三顆石頭', pierce: '石頭長出尖刺', swift: '繩索綁上羽毛，甩得更快', big: '腰間掛上滿滿一袋石頭' }, spear: { wide: '槍桿變長了', swift: '槍頭綁上了羽飾', big: '槍頭長滿倒鉤', leech: '倒鉤染成血紅' }, fists: { heavy: '拳套變大，指節長出尖刺', swift: '拳套帶起風，揮出一串殘影', big: '拳套烙上了鎚紋', leech: '手背嵌進血玉' }, shield: { wide: '盾面變大，四道金邊更亮了', swift: '盾緣綁上羽毛，舉起來更輕', big: '盾面浮出三道浪紋', leech: '盾緣長出血色的齒' } };
  const where = (slot, w) => slot === 'special' ? ({ sword: '護手嵌上', spear: '槍纓換成', fists: '手背嵌上', bow: '特技的石頭裹上', shield: '盾心嵌上' })[w] : '';
  function gainText(o) { const w = G.P.weapon, W = WEAPONS[w].name; if (o.hammer) return (HSEEN[w] || {})[o.hammer]; const d = BOON_BY_ID[o.boon], g = d.god; if (d.duo) return SEEN[o.boon]; if (o.up) return d.slot === 'attack' ? W + '更亮了' : d.slot === 'special' ? '特技的力量更強了' : GODS[g].name + '的力量更強了'; if (d.slot === 'attack') return W + VERB[g]; if (d.slot === 'special') return where('special', w) + GEM[g]; if (d.slot === 'dash') return '衝刺會拖出' + TRAIL[g]; if (d.slot === 'cast') return '身邊的魂晶化成了' + ORB[g]; return SEEN[o.boon]; }
  function gain(o) { const P = G.P, g = o.boon ? BOON_BY_ID[o.boon].god : null; warm(); if (!PX.on) return; after(0.12, () => { P.gainT = P.holdAt = G.t; P.gainG = g; Sfx.at(g === 'taranis' ? 'zap' : g === 'manannan' ? 'splash' : g === 'morrigan' ? 'caw' : g === 'brigid' ? 'flame' : g === 'cailleach' ? 'glass' : ({ cerridwen: 'bubble', cernunnos: 'howl', ogma: 'chain', arianrhod: 'silver', nuada: 'shell', aengus: 'sing' })[g] || 'unsheathe', P, 1); Sfx.at('ward', P, 0.7); const E = GE[g] || GE.none; BFX.dustWave(P.x, P.y, 120, E, 0.5); BFX.extra(P.x, P.y, 60, 18, E); if (g && KS_RUNE[g] && GE[g]) stamp(P.x, P.y, g, 1.7); ringFx(P.x, P.y, 110, g ? GODS[g].color : '#ffb347', 0.5, true); shake(3); const s = gainText(o); if (s) notice(s, g ? GODS[g].color : '#ffb347'); }); }
  function gainFx(c, P, u) { const g = P.gainG, B = PAL[g] || PAL.none, [X, Y] = P2(P.x, P.y), al = u < 0.15 ? u / 0.15 : Math.max(0, 1 - (u - 0.15) / 1.0), w = R(9 * al) + 1; add(c); c.globalAlpha = 0.3 * al; c.fillStyle = B[2]; c.fillRect(X - w, 0, w * 2, Y); c.globalAlpha = 0.5 * al; c.fillStyle = B[1]; c.fillRect(X - (w >> 1), 0, w, Y); nor(c); for (let i = 0; i < 14; i++) { const q = (u * 1.4 + i * 0.13) % 1; c.globalAlpha = al * (1 - q); px(c, X + Math.sin(i * 2.4 + u * 5) * 13, Y - q * 46, 1, 3, B[i % 3]); } c.globalAlpha = 1; }
  /* 卡片與暫停畫面上的預覽：拿掉現在的樣子，換成「選了之後」的主角 */
  function preview(cv, lk, t) {
    const P0 = G.P, c = cv.getContext('2d'), W = cv.width, H = cv.height, P = Object.assign({}, P0, { slots: { ...P0.slots }, boons: { ...P0.boons }, mods: { ...P0.mods }, pv: true, x: 0, y: 0, vx: 0, vy: 0, aim: 0, moveAng: 0, moving: false, swingT: 0, dashT: 0, inv: 0, hp: P0.maxHp, fallT: 0, exit: null, dead: false, chg: null, gd: null, shOut: 0, shIn: 0, huntT: 0, trail: [], shots: null, cast: P0.castMax, dashes: P0.dashMax, blood: P0.boons.mo_blood ? Math.max(4, P0.blood || 0) : 0, castAt: undefined, holdAt: undefined, thrAt: undefined, atkAt: undefined, finAt: undefined, gainT: undefined, _cape: undefined, _lk: undefined, _ct: undefined, _wr: undefined, _idle: undefined, _tip: undefined });
    let up = true, d = null; if (lk && lk.hammer) P.mods[lk.hammer] = true; if (lk && lk.boon) { d = BOON_BY_ID[lk.boon]; const b = { def: d, rarity: lk.rarity || 0, lv: lk.lv || 1 }; P.boons[d.id] = b; if (['attack', 'special', 'dash', 'cast'].includes(d.slot)) P.slots[d.slot] = b; else up = false; if (d.slot === 'dash' || d.slot === 'cast') up = false; if (d.id === 'mo_blood') P.blood = 8; if (d.id === 'ep_dash') P.dashes = P.dashMax = P0.dashMax + 1; }
    if (P.weapon === 'bow') up = false; if (up) { P.gainT = P.holdAt = G.t; P.pvRot = P.weapon === 'spear' ? 0.72 : 0.5; } let ox = W * (up && P.weapon !== 'fists' ? 0.34 : 0.46); if (d && d.slot === 'dash') { P.dashT = 0.1; P.dashDx = 1; P.dashDy = 0; ox = W * 0.62; const g = d.god; P.shots = [1, 2, 3].map(i => ({ x: -i * 22, y: 0, t: t - 0.03 - i * 0.045, f: PX.dashPose, flip: false, el: g })); }
    /* 示範：每隔一秒多出一次手，讓人看到這個祝福會讓招式變成什麼樣 */
    const slot = d && d.id !== 'ep_haste' ? d.slot : 'attack', C = 1.7, ph = t % C - 1.05, D = 0.42; let demo = null; if ((slot === 'attack' || slot === 'special') && ph > 0 && ph < D) {
      const k = ph / D, sp = slot === 'special', L = look(P), el = sp ? L.sp : L.el, tier = sp ? L.st : L.t, st = WEAPONS[P.weapon].combo[Math.floor(t / C) % WEAPONS[P.weapon].combo.length], mv = MOVES[st.mv] || {}, base = { P, x: 0, y: 0, ang: 0, dir: Math.floor(t / C) % 2 ? -1 : 1, el, tier, m: P.mods, free: true }; P.gainT = P.holdAt = undefined; P.swingT = Math.max(0.001, 1 - k); P.swingDir = base.dir; P.hand = mv.hand; P.atkAt = G.t - ph;
      if (P.weapon === 'bow' || (P.weapon === 'spear' && sp)) { P.move = sp ? 'spc' : 'jab'; const col = el === 'none' ? '' : GODS[el].color; if (P.weapon === 'spear') { P.swingT = 0; P.thrAt = G.t - ph; } demo = () => { for (const q of sp && P.weapon === 'bow' ? [-0.5, 0, 0.5] : [0]) proj(c, { P, kind: P.weapon === 'spear' ? 'spear' : 'arrow', slot, x: 20 + Math.cos(q) * k * 110, y: Math.sin(q) * k * 110, z: 26, t, vx: Math.cos(q) * 900, vy: Math.sin(q) * 900, color: col }, t); }; }
      else if (sp) { P.move = 'spc'; const s = P.weapon === 'sword' || P.weapon === 'shield' ? { ...base, range: 62, arc: TAU, style: 'double' } : { ...base, range: 88, arc: 2.2, style: 'palm' }; demo = () => slash(c, s, Math.min(0.99, k)); if (P.weapon === 'sword' || P.weapon === 'shield') ox = W * 0.46; }
      else { P.move = st.mv; const s = st.line ? { ...base, range: 100, width: st.width, line: true, style: mv.fx } : { ...base, range: (P.weapon === 'fists' ? 74 : 82) * (P.mods.wide ? 1.2 : 1), arc: st.arc, style: mv.fx }; demo = () => slash(c, s, Math.min(0.99, k)); } }
    const o = [PX.ox, PX.oy]; PX.ox = R(ox); PX.oy = H - (H < 50 ? 5 : 7); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); PX.drawHero(c, P, t); if (demo) demo(); PX.ox = o[0]; PX.oy = o[1]; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  }
  const small = lk => !!lk && !!lk.boon && lk.boon !== 'ep_haste' && !['attack', 'special', 'dash'].includes(BOON_BY_ID[lk.boon].slot);   // 小配件的卡片拉近一點看
  function live(list) { if (!PX.on || !list.length) return; const run = () => { if (!list[0].cv.isConnected) return; const t = performance.now() / 1000; for (const q of list) preview(q.cv, q.lk, t); setTimeout(run, 80); }; run(); }
  /* 把接下來會用到的刀光先算好：每幀最多幾毫秒 */
  function warm() {
    const P = G.P; if (!P || !PX.on || !PX.later) return; const L = look(P), W = WEAPONS[P.weapon], jobs = []; for (const st of (W.combo || []).concat(DASH_ATK[P.weapon] || [])) { if (!st.range) continue; const mv = MOVES[st.mv] || {}; let r = st.range * (L.m.wide ? 1.3 : 1), a = st.arc ? Math.min(TAU, st.arc * (L.m.wide ? 1.3 : 1)) : 0; jobs.push({ P, x: P.x, y: P.y, ang: 0, range: r, arc: a, line: st.line, width: st.width, style: mv.fx, dir: 1, el: L.el, tier: L.t, m: L.m }); } const sp = W.special; if (P.weapon === 'fists') jobs.push({ P, x: P.x, y: P.y, ang: 0, range: sp.range * (L.m.big ? 1.5 : 1), arc: sp.arc, style: 'palm', dir: 1, el: L.sp, tier: L.st, m: L.m }); if (sp.radius) jobs.push({ P, x: P.x, y: P.y, ang: 0, range: sp.radius * (L.m.big ? 1.4 : 1), arc: TAU, style: 'double', dir: 1, el: L.sp, tier: L.st, m: L.m });
    const c = mk(4, 4).getContext('2d'); for (const s of jobs) { const n = s.arc >= TAU - 0.02 || s.style === 'palm' ? 24 : FR; for (let f = 0; f < n; f++) PX.later(() => slash(c, s, (f + 0.5) / n)); }
  }
  return { stone, PAL, GE, look, weapon, sling, fist, slash, draw, update, proj, flock, orbs, under, over, capeCol, hitBits, land, nova, stamp, surge, cast, preview, live, small, gain, warm, elOfCol, tierOf, gainText, beam, arc, raven, ring: (c, x, y, a, b, col) => ringPx(c, x, y, a, b, 0, col) };
})();
