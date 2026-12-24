'use strict';
/* ===== HADIS 彼世歸途 — 夥伴（畫面） =====
   六隻會跟著出征的小獸：布蘭（與妹妹斯科蘭）、守寶的小貓、捎信的椋鳥、馬納南的小豬、白母鹿薩布、紅白雙龍的孩子。
   全部用 dragonart.js 的畫筆；每一隻都先由動作算出關節（petK），再照關節畫皮毛。等級越高身上的東西越多。
   sprite(id, lv, pose, f) 回傳一張圖，腳底中央是原點，臉朝右。 */
const PETART = (function () {
  const { mat, far, bez, spline, frame, sprite, hash } = DGA, { M, F, strand } = FIG;
  const PI = Math.PI, T2 = PI * 2, FL = Math.floor, FT = { flat: true, noLine: true }, NS = { flat: true }, S2 = { flat: true, soft: 1 };
  const C = new Map();

  /* ================= 四足的關節 =================
     o：L 身長、BH 身體多厚、leg 腿長、nk 肩到頭的向量、A 步幅 */
  function petK(o, pose, f) {
    const { L, BH, leg, A } = o, nk = o.nk, h0 = -(leg + BH / 2); let hip = [-L / 2, h0], sh = [L / 2, h0 - 0.3], hd, ha = 0, op = 0, blink = false, tail = 0, up = 0, lie = false; const legs = [], add = (front, fr, x, lift, rx) => legs.push({ front, far: fr, x, lift: lift || 0, rx: rx || 0 });
    const stand = () => { add(1, 1, L / 2 + 1.6); add(0, 1, -L / 2 + 1.6); add(0, 0, -L / 2 - 0.8); add(1, 0, L / 2 - 0.8); };
    if (pose === 'run') { const a = f / 6 * T2, s = Math.sin(a); up = Math.max(0, Math.sin(a + 0.5)) * 1.7; hip = [hip[0], hip[1] + s * 1.2]; sh = [sh[0] + 0.6, sh[1] - s * 1.1]; for (const [fr, fa, ph] of [[1, 1, 0.5], [0, 1, 3.4], [0, 0, 2.9], [1, 0, 0]]) { const q = a + ph; add(fr, fa, (fr ? L / 2 : -L / 2) + Math.cos(q) * A, Math.max(0, -Math.sin(q)) * leg * 0.5); } hd = [sh[0] + nk[0] + 1.2, sh[1] + nk[1] + 1 + Math.sin(a + 0.7) * 0.7]; tail = 1; }
    else if (pose === 'leap' || pose === 'bite') { const r = pose === 'bite' ? 0.05 : [-0.42, -0.06, 0.38][f] || 0, c = Math.cos(r), s = Math.sin(r), T = (x, y) => [x * c - y * s, h0 - 1.6 + x * s + y * c]; up = 1; hip = T(-L / 2, 0); sh = T(L / 2 + 0.8, 0); for (const [fr, fa, d] of [[1, 1, 1.4], [0, 1, -1.2], [0, 0, 0], [1, 0, 0]]) legs.push({ front: fr, far: fa, F: T((fr ? L / 2 + leg * 0.86 : -L / 2 - leg * 0.86) + d, leg * 0.58 + (fr ? 0 : 0.8)) }); hd = [sh[0] + nk[0] * 0.9 + 1.6, sh[1] + nk[1] * 0.62 + 0.6]; ha = r * 0.6; op = pose === 'bite' ? (f ? 0.2 : 1) : 0.3; tail = 1; }
    else if (pose === 'sit' || pose === 'howl') { hip = [-L * 0.36, -BH * 0.6]; sh = [L * 0.24, -(leg + BH * 0.72)]; add(0, 1, -L * 0.36 + 3.6, 0, 1); add(1, 1, L * 0.3 + 1); add(0, 0, -L * 0.36 + 3, 0, 1); add(1, 0, L * 0.3 - 0.8); hd = [sh[0] + nk[0] * 0.72, sh[1] + nk[1] - 0.6 + (f ? 0.5 : 0)]; if (pose === 'howl') { ha = -0.86; hd = [hd[0] - 0.4, hd[1] - 1.4 - (f ? 0.6 : 0)]; op = 0.8; blink = true; } tail = 2; }
    else if (pose === 'bow') { hip = [hip[0] + 0.6, hip[1] - 0.8 - (f ? 1 : 0)]; sh = [L / 2 - 0.4, -BH * 0.62]; add(1, 1, L / 2 + leg * 0.9); add(0, 1, -L / 2 + 1.8); add(0, 0, -L / 2 - 0.4); add(1, 0, L / 2 + leg * 0.6); hd = [sh[0] + nk[0] * 0.9, sh[1] + nk[1] * 0.5 + (f ? 0.6 : 0)]; ha = -0.1; op = 0.5; tail = 3; }
    else if (pose === 'eat') { stand(); sh = [sh[0], sh[1] + 1]; hd = [sh[0] + Math.abs(nk[0]) + 0.6, -(o.eat || 4.8) - (f ? 0.9 : 0)]; ha = 0.62; tail = 0; }
    else if (pose === 'hurt') { stand(); hd = [sh[0] + nk[0] - 0.8, sh[1] + nk[1] + 1.4]; blink = true; tail = 4; }
    else { stand(); const b = f & 1 ? 0.6 : 0; hip[1] += b * 0.6; sh[1] += b; hd = [sh[0] + nk[0], sh[1] + nk[1] + b * 0.8]; blink = pose === 'blink'; tail = pose === 'happy' ? 3 : 0; if (pose === 'happy') { ha = -0.16; op = 0.4; blink = true; } if (pose === 'wind') { hip[1] += 1.4; sh[1] += 2.4; hd = [hd[0] + 1, hd[1] + 3]; ha = 0.1; } }
    if (up) { hip[1] -= up; sh[1] -= up; hd[1] -= up; }
    for (const q of legs) { const b = q.front ? sh : hip; q.r = [b[0] + (q.far ? 0.7 : -0.3) + (q.front ? 0 : -0.2), b[1] + BH * 0.14]; if (!q.F) q.F = [q.x, -q.lift - (pose === 'run' ? up * 0.35 : 0)]; }
    return { o, pose, f, hip, sh, hd, ha, op, blink, tail, legs, up, w: Math.sin(f * 2.4 + 0.6), T: frame(hd[0], hd[1], ha, 1), fly: pose === 'run' || pose === 'leap' || pose === 'bite' };
  }
  /* 一條腿：前腿直、後腿有飛節；坐下的後腿縮成一團大腿 */
  const limb = (g, K, q, r, m, foot) => {
    const [x, y] = q.r, [fx, fy] = q.F, l = fy - y; if (q.rx) { const q0 = r[0] * 1.62; g.blob(x + 0.8, Math.min(y + 0.4, fy - q0 - 0.2), r[0] * 1.8, q0, 0.3, m, { gain: 0.7 }); g.tube([[x + 0.6, fy - 1.2, r[1]], [fx, fy - 1, r[2] * 1.05]], m, {}); foot(g, fx, fy); return; }
    const P = q.front ? [[x, y, r[0]], [x + (fx - x) * 0.45 + 0.3, y + l * 0.5, r[1]], [fx, fy - 1, r[2]]] : [[x, y, r[0] * 1.2], [x + (fx - x) * 0.28 + 1.1, y + l * 0.4, r[1] * 1.12], [fx - 1.1, y + l * 0.7, r[2]], [fx, fy - 1, r[2]]]; g.tube(spline(P, 4), m, {}); foot(g, fx, fy);
  };
  const legs = (part, K, r, m, foot, near) => part(g => { for (const q of K.legs) if (!!q.far !== near) limb(g, K, q, r, near ? m : far(m, 0.28), foot); }, near ? S2 : NS);
  const trunk = (K, k0, k1) => { const a = K.hip, b = K.sh, r = K.o.BH / 2, sg = K.o.sag || 0; return spline([[a[0] - r * 0.6, a[1] + 0.2, r * 0.74], [a[0] + 0.6, a[1], r * (k0 || 1.02)], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sg, r * (k1 || 0.86)], [b[0] - 0.4, b[1], r * 1.08], [b[0] + r * 0.5, b[1] - 0.2, r * 0.84]], 5); };
  /* 眼睛：大而亮，一點高光；閉眼是一道彎 */
  const eye = (g, K, u, v, col, o) => { o = o || {}; const [x, y] = K.T(u, v), w = o.w || 1.7, h = o.h || 1.9; if (K.blink) { g.d(x - 0.8, y + 0.2, col); g.d(x + 0.2, y - 0.4, col); g.d(x + 1.2, y + 0.2, col); return; } g.r(x - w / 2, y - h / 2, w, h, col); g.d(x - w / 2 + 0.1, y - h / 2 + 0.1, o.hi || '#ffffff'); };
  const z = 1;

  /* ================= 布蘭與斯科蘭 ================= */
  /* 詩裡寫的布蘭：黃爪、黑脅、白腹、背上斑駁的青、兩隻紅耳 */
  const BRN = mat(['#0e1020', '#1c2036', '#2e3552', '#465070', '#667296', '#94a2c0', '#d0dcee'], { rim: '#5aa08a', line: '#0c0c1a', dt: 0.18 }), BWH = mat(['#5a5668', '#928e9e', '#c6c2c8', '#ebe8e4', '#fdfcf6', '#ffffff'], { line: '#1c1a2a', dt: 0.14 }), BYL = mat(['#5a3208', '#9a6014', '#d89a2c', '#f6cc5a', '#fff0b0'], { line: '#241408', dt: 0.12 }), BRE = mat(['#420610', '#7e1020', '#c02a30', '#e8564a', '#ff9a80'], { line: '#1e060c', dt: 0.12 });
  const SCR = mat(['#2e120a', '#5c2a16', '#924a26', '#c47440', '#e8a468', '#ffd6a0'], { line: '#1c0c08', dt: 0.16 });
  const DOG = { L: 11.5, BH: 6.6, leg: 5.4, nk: [4, -5], A: 4.4 };
  function dog(part, K, lv, sis) {
    const { hip, sh, T, w } = K, body = sis ? BWH : BRN, sock = sis ? SCR : BYL, earM = sis ? SCR : BRE, paw = (g, x, y) => { g.tube([[x - 0.2, y - 1.1, 1.25], [x + 1.5, y - 0.9, 1.05]], sock, {}); }, r = [2.1, 1.35, 1.05], op = K.op * 2.2;
    legs(part, K, r, body, (g, x, y) => paw(g, x, y), false);
    /* 尾巴：高高翹起來，尾尖白 */
    part(g => { const [x, y] = hip, u = K.tail === 1 ? [[-3, -0.6], [-7, -1.8 + w], [-10.6, -1 + w * 1.6]] : K.tail === 3 ? [[-2.6, -3], [-4.4 + w * 2.4, -7], [-3 + w * 4.6, -11]] : K.tail === 4 ? [[-3, 1.4], [-4.4, 3.6], [-3.6, 5.4]] : [[-3, -2], [-5.6, -5.4], [-3.4 + w * 1.4, -9.4]]; g.tube(spline([[x - 1.8, y - 1.2, 1.5], ...u.map((q, i) => [x + q[0], y + q[1], [1.6, 1.5, 0.6][i]])], 5), body, { mark: (s, v, L) => s > L * 0.72 ? (sis ? SCR : BWH) : 0 }); }, NS);
    part(g => { g.tube(trunk(K, 1.02, 0.84), body, { gain: 0.72, belly: BWH, bw: 0.42, bp: 30, mark: sis ? (s, v, L, i, j) => (v < 0.3 && Math.sin(s * 0.62 + 1.2) > 0.35 ? SCR : 0) : (s, v, L, i, j) => v < -0.2 && hash(i, j) > 0.8 ? 0.26 : 0 }); });
    if (sis) part(g => { g.blob(hip[0] + 0.4, hip[1] - 1.4, 3, 2, 0.2, SCR, {}); }, { flat: true, soft: 2 });
    /* 胸毛與脖子 */
    part(g => { g.tube(spline([[sh[0] - 0.2, sh[1] - 0.4, 3.1], [(sh[0] + K.hd[0]) / 2 + 0.3, (sh[1] + K.hd[1]) / 2 + 0.6, 2.7], [K.hd[0] - 0.8, K.hd[1] + 0.8, 2.4]], 4), body, { gain: 0.7 }); }, S2);
    part(g => { for (const [a, l] of [[1.9, 3.4], [1.5, 3.8], [1.15, 3]]) g.spike(sh[0] + 1.8, sh[1] - 0.6, a, l, 2.2, BWH, 0.2); }, S2);
    if (lv >= 3) part(g => { const a = [sh[0] + 0.2, sh[1] - 3], b = [K.hd[0] + 0.6, K.hd[1] + 3.6]; g.tube(spline([[a[0] - 1.6, a[1] + 0.6, 0.9], [(a[0] + b[0]) / 2 + 0.2, (a[1] + b[1]) / 2 + 1.6, 1.1], [b[0] + 0.8, b[1] - 0.4, 0.9]], 4), M.gold, {}); }, S2);
    /* 頭：額頭寬、口鼻短一點才像還沒長大的狗 */
    part(g => { const e = (u, v, a, m) => { const p = T(u, v), fl = K.fly ? -0.7 - w * 0.16 : K.pose === 'howl' ? 0.9 : 0; g.tube(spline([[p[0], p[1], 1.7], [p[0] - 2 - (K.fly ? 1.4 : 0), p[1] + 1 + fl * 1.4, 1.9], [p[0] - 2.6 - (K.fly ? 2.6 : 0), p[1] + 4.2 + fl * 4, 1]], 4), m, {}); }; e(0.8, -2.4, 0, far(earM, 0.24)); });
    part(g => { g.tube([[...T(1, 1.7 + op * 0.4), 1.5], [...T(4.8, 2.1 + op), 1]], BWH, {}); if (op > 0.7) g.l(...T(2, 1.8), ...T(5, 2 + op * 0.4), '#c23a4a', 1.4); g.blob(...T(0.2, -0.4), 3.7, 3.5, 0, body, { gain: 0.74 }); g.tube([[...T(1.6, 0.6), 2.2], [...T(4.2, 0.9), 1.8], [...T(6, 1), 1.35]], sis ? BWH : BWH, { gain: 0.5, amb: 0.36 }); });
    part(g => { const p = T(2.4, -2.6); g.blob(p[0] - 0.4, p[1] + 0.6, 1, 0.6, 0, sock, {}); }, { flat: true, soft: 2 });
    part(g => { const p = T(-1.2, -2.2), fl = K.fly ? -0.8 - w * 0.16 : K.pose === 'howl' ? 0.9 : 0; g.tube(spline([[p[0], p[1], 1.9], [p[0] - 2.2 - (K.fly ? 1.4 : 0), p[1] + 1.2 + fl * 1.4, 2.1], [p[0] - 2.6 - (K.fly ? 2.8 : 0), p[1] + 4.8 + fl * 4.4, 1.1]], 4), earM, { spec: 0.2 }); });
    part(g => { eye(g, K, 1.9, -0.7, '#1a1020', { w: 1.9, h: 2 }); const n = T(6.6, 0.2); g.r(n[0] - 0.9, n[1] - 0.6, 2, 1.5, '#140c14'); g.d(n[0] - 0.4, n[1] - 0.5, '#9a94a8'); if (op > 0.7) { const q = T(4.6, 2.2); g.d(q[0], q[1], '#ffffff'); if (K.pose === 'bow' || K.pose === 'happy') { const t = T(4, 3.4 + op * 0.3); g.r(t[0], t[1], 1.6, 2, '#f07a88'); } } if (lv >= 3) { const q = [(sh[0] + K.hd[0]) / 2 + 1.2, (sh[1] + K.hd[1]) / 2 + 2.6]; g.r(q[0] - 0.4, q[1], 1.6, 1.6, sis ? '#e8564a' : '#4fd8a0'); g.d(q[0] - 0.2, q[1], '#eafff4'); } }, FT);
    /* 五級：背上一條綠格子披巾 */
    if (lv >= 5) { part(g => { const st = K.pose === 'sit' || K.pose === 'howl', a = st ? [hip[0] - 1, hip[1] - 2.6] : [hip[0] + 2.4, hip[1] - 3.4], b = st ? [sh[0] - 2.6, sh[1] - 2] : [sh[0] - 1, sh[1] - 3.5], c = K.fly ? -1.4 : 0; g.drape([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.3], b], st ? [[a[0] + 3.4, a[1] + 3.6], [(a[0] + b[0]) / 2 + 4.2, (a[1] + b[1]) / 2 + 3], [b[0] + 4, b[1] + 3]] : [[a[0] - 0.8 + c, a[1] + 6], [(a[0] + b[0]) / 2 + c, a[1] + 6.8 + w * 0.3], [b[0] + 0.6 + c * 0.6, b[1] + 6.4]], sis ? M.red : M.green, { n: 1.4, ph: 0.2, amp: 0.12, l: 0.6, hem: [M.gold, 0.2], mark: (u, t) => Math.abs(u * 4 % 1 - 0.5) < 0.12 || Math.abs(t * 3 % 1 - 0.5) < 0.14 ? 0.24 : 0 }); }, S2); }
    legs(part, K, [2.4, 1.5, 1.15], body, (g, x, y) => paw(g, x, y), true);
  }
  /* 蜷起來睡 */
  function dogSleep(part, f, lv, sis) {
    const body = sis ? BWH : BRN, earM = sis ? SCR : BRE, b = f ? 0.5 : 0; part(g => { g.blob(-0.4, -4.4 - b * 0.4, 8.6, 4.6 + b * 0.5, 0, body, { gain: 0.72 }); }); part(g => { g.tube(spline([[-7.6, -4, 1.7], [-6.6, -1.6, 1.8], [-1, -0.8, 1.7], [3.4, -1.2, 0.8]], 5), body, { mark: (s, v, L) => s > L * 0.7 ? (sis ? SCR : BWH) : 0 }); }, S2);
    part(g => { g.tube([[3, -1.2, 1.3], [8.4, -1, 1.2]], sis ? SCR : BYL, {}); }, S2); if (lv >= 5) part(g => g.drape([[-6, -7.6], [-1, -9.2], [3, -8.2]], [[-6.6, -2.8], [-1, -2.6], [3.6, -3.2]], sis ? M.red : M.green, { n: 1.4, amp: 0.1, l: 0.56, hem: [M.gold, 0.16], mark: (u, t) => Math.abs(u * 4 % 1 - 0.5) < 0.12 || Math.abs(t * 3 % 1 - 0.5) < 0.14 ? 0.24 : 0 }), S2);
    part(g => { g.blob(5.4, -4 - b * 0.3, 3.5, 3.1, 0.2, body, { gain: 0.74 }); g.tube([[7, -3, 2], [10, -2.2, 1.4]], BWH, { gain: 0.5, amb: 0.36 }); }); part(g => { g.tube(spline([[4, -5.8, 1.7], [2.2, -4.6, 1.9], [2, -2, 1.1]], 4), earM, {}); }, S2); part(g => { g.d(6.2, -4.2, '#1a1020'); g.d(7, -3.8, '#1a1020'); g.d(7.8, -4.2, '#1a1020'); g.r(10, -3, 1.4, 1.3, '#140c14'); }, FT);
  }

  /* ================= 守寶的小貓 ================= */
  const CTW = mat(['#5c4a52', '#9a8488', '#d0bcb4', '#f2e6da', '#fffaf0', '#ffffff'], { rim: '#ff9a4a', line: '#2a1418', dt: 0.14 }), CTO = mat(['#5a1c08', '#a0400e', '#e0741c', '#ffa844', '#ffdc8a'], { line: '#2a1008', dt: 0.12 });
  const CAT = { L: 8, BH: 5, leg: 4, nk: [3, -3.6], A: 3.4, sag: -0.4 };
  function cat(part, K, lv) {
    const { hip, sh, T, w } = K, r = [1.6, 1.05, 0.9], paw = (g, x, y) => g.tube([[x, y - 1, 1.05], [x + 1.1, y - 0.8, 0.9]], CTW, {}), n = lv >= 5 ? 3 : 1;
    legs(part, K, r, CTW, paw, false);
    /* 尾巴：尾尖一團火，五級時分成三條 */
    for (let i = n - 1; i >= 0; i--) { const s = (i - (n - 1) / 2) * 3.4, [x, y] = hip, u = K.tail === 1 ? [[-4, -1 + s * 0.2], [-8, -2.4 + s * 0.7 + w]] : K.tail === 4 ? [[-3, 1], [-5, 2.4]] : [[-3.6 + s * 0.3, -2.4], [-4 + s * 1 + w * 0.8, -7.4 - Math.abs(s) * -0.3]], e = u[1]; part(g => { g.tube(spline([[x - 1.4, y - 0.8, 1], [x + u[0][0], y + u[0][1], 1.05], [x + e[0], y + e[1], 0.9]], 5), i ? far(CTW, 0.12) : CTW, {}); }, NS); part(g => { const p = [x + e[0], y + e[1]], d = K.tail === 1 ? [-5, -0.6] : [0.6 + w * 0.8, -6]; g.flame(spline([[p[0], p[1] + 0.6, 1.9], [p[0] + d[0] * 0.5 - w * 0.5, p[1] + d[1] * 0.5, 1.6], [p[0] + d[0], p[1] + d[1], 0.4]], 5), F.fire, {}); }, { flat: true, line: '#6a1408' }); }
    part(g => { g.tube(trunk(K, 1.06, 0.92), CTW, { gain: 0.72, mark: (s, v) => v < 0.1 && Math.sin(s * 1.5 + 0.6) > 0.55 ? CTO : 0 }); g.tube([[sh[0], sh[1] - 0.4, 2.2], [K.hd[0] - 0.6, K.hd[1] + 1, 2]], CTW, {}); });
    if (lv >= 3) part(g => { g.tube(spline([[sh[0] + 0.4, sh[1] - 1.8, 0.8], [K.hd[0] + 0.6, K.hd[1] + 3.6, 0.9], [K.hd[0] + 2, K.hd[1] + 2.8, 0.7]], 4), M.gold, {}); }, S2);
    part(g => { const e = (u, v, a, m) => { const p = T(u, v); g.spike(p[0], p[1], a + K.ha + (K.fly ? -0.4 : 0), 3.9, 2.9, m, 0); }; e(-1, -2, -1.95, far(CTO, 0.2)); g.blob(...T(0.4, 0), 3.7, 3.2, 0, CTW, { gain: 0.76 }); g.blob(...T(2.6, 1.1), 1.8, 1.4, 0, CTW, {}); e(1.9, -2.2, -1.4, CTO); });
    part(g => { const [a, b] = T(0.6, -2.6); g.d(a, b, '#ffa844'); g.d(a + 1.4, b, '#ffa844'); eye(g, K, 0.2, -0.1, '#7a3a0c', { w: 1.8, h: 2 }); eye(g, K, 3.2, -0.1, '#7a3a0c', { w: 1.6, h: 2 }); const n1 = T(2.9, 1); g.d(n1[0], n1[1], '#e8707a'); if (K.op > 0.5) { const q = T(2.2, 2.2); g.r(q[0], q[1], 1.8, 1.4, '#a01830'); g.d(q[0], q[1], '#ffffff'); } const q = T(4, 1.6); g.l(q[0], q[1], q[0] + 2.4, q[1] - 0.5, '#d0bcb4', 0.7); if (lv >= 3) { const d = [K.hd[0] + 1.2, K.hd[1] + 4]; g.r(d[0] - 0.6, d[1], 1.8, 1.8, '#ffd76a'); g.d(d[0] - 0.4, d[1], '#fffbe0'); g.d(d[0] + 0.2, d[1] + 1.2, '#7a4408'); } }, FT);
    legs(part, K, [1.8, 1.15, 0.95], CTW, paw, true);
  }
  function catSleep(part, f, lv) {
    const b = f ? 0.4 : 0; part(g => { g.blob(-0.2, -3.4 - b * 0.4, 6.4, 3.5 + b * 0.5, 0, CTW, { gain: 0.72 }); }); part(g => { for (const x of [-3.4, -1, 1.4]) g.l(x, -6.4 - b, x - 0.6, -4.4, '#ffa844', 1.2); }, FT); part(g => { g.blob(4, -3 - b * 0.3, 3.2, 2.7, 0.1, CTW, { gain: 0.76 }); g.spike(2.6, -4.8, -2, 3, 2.4, CTO, 0); g.spike(5, -5, -1.4, 3, 2.4, CTO, 0); }); part(g => { g.tube(spline([[-6, -2.6, 1.1], [-4, -0.8, 1.2], [1.6, -0.8, 1], [4.4, -1, 0.7]], 5), CTW, {}); }, S2);
    part(g => { g.flame(spline([[4.4, -0.8, 1.5], [6.6, -1.4 - b, 1.2], [9, -2.6 - b * 2, 0.4]], 4), F.fire, {}); }, { flat: true, line: '#6a1408' }); part(g => { for (const x of [3, 5.4]) { g.d(x, -2.8, '#7a3a0c'); g.d(x + 0.8, -2.4, '#7a3a0c'); g.d(x + 1.6, -2.8, '#7a3a0c'); } g.d(5, -1.8, '#e8707a'); }, FT);
  }
  /* 變成一支著火的箭：貓的樣子拉長成一道火 */
  const catArrow = f => (part => {
    part(g => { for (let i = 0; i < 5; i++) { const s = (i - 2) * 1.9, l = 24 - Math.abs(i - 2) * 5 + Math.sin(f * 2.1 + i * 1.7) * 3; g.flame(spline([[6, -9 + s * 0.5, 2.9], [-6, -9 + s * 0.9 + Math.sin(f * 1.6 + i) * 0.8, 2.4], [-l, -9 + s * 1.3, 0.5]], 6), F.fire, {}); } }, { flat: true, line: '#6a1408' });
    part(g => { g.tube(spline([[-9, -9, 0.9], [0, -9, 2.5], [6, -9, 2.7]], 5), M.white, { amb: 0.5 }); g.blob(8.4, -9.2, 3.4, 2.8, 0, M.white, { amb: 0.5 }); g.spike(6, -11.4, -2.7, 4, 2.4, CTO, 0); g.spike(8.6, -11.6, -2.4, 3.8, 2.4, CTO, 0); }, { flat: true, line: '#ffb03a' });
    part(g => { g.r(8.6, -10, 1.4, 1.6, '#c8400a'); g.r(10.8, -10, 1.2, 1.6, '#c8400a'); for (const [x, y] of [[12.6, -6], [13, -12]]) g.d(x, y, '#ffe07a'); g.l(3, -5.6, 9, -6.2, '#ffffff'); }, FT);
  });

  /* ================= 捎信的椋鳥 ================= */
  const STR = mat(['#0a0a18', '#161a34', '#24305a', '#2e5a78', '#3e8a86', '#7ac8a0', '#d4f4cc'], { rim: '#a05ad0', line: '#0a0a18', dt: 0.3 }), STP = mat(['#120a22', '#2c1648', '#50287a', '#7e48ac', '#b482da', '#e4c4f8'], { line: '#0a0a18', dt: 0.26 }), BEAK = mat(['#7a4a08', '#d09418', '#ffd24a', '#fff2b0'], { line: '#2a1806', dt: 0.1 });
  /* p：perch 停著（f 0–1）、fly 拍翅（f 0–3）、dive 收翅俯衝 */
  function starling(part, p, f, lv) {
    const fly = p !== 'perch', y0 = fly ? -7 : -5.2, b = fly ? [0.8, 0, -0.8, 0][f & 3] : f ? 0.4 : 0, y = y0 + b, W = p === 'dive' ? null : [-9.4, -3, 5, -1][f & 3], a = p === 'dive' ? 0.5 : fly ? 0.04 : -0.5, c = Math.cos(a), s = Math.sin(a), T = (u, v) => [u * c - v * s, y + u * s + v * c], hd = fly ? T(3.6, -1.6) : [2, y - 3.4], wing = (m, sx) => g => { const q = T(1 + sx, -1), e = [q[0] - 1.6, q[1] + W], r = T(-2.8, 0.2); g.web([q, [q[0] + 0.8, q[1] + W * 0.6], e], [q, [q[0] - 2.4, q[1] + W * 0.5], [e[0] - 3.4, e[1] - W * 0.24]], m, { sag: 0, l0: 0.5, l1: 0.72 }); g.web([q, [q[0] - 2.4, q[1] + W * 0.5], [e[0] - 3.4, e[1] - W * 0.24]], [r, [r[0] - 1.6, q[1] + W * 0.34], [r[0] - 2.6, q[1] + W * 0.42]], m, { sag: 0.1, l0: 0.4, l1: 0.6 }); };
    if (fly && W !== null) part(wing(far(STP, 0.2), 1), NS);
    part(g => { g.poly([T(-3, -0.9), T(-6.8, p === 'dive' ? -0.6 : -1), T(-7, 0.9), T(-3, 1.4)], STR, { l: 0.4, b: 1 }); g.blob(...T(-0.4, 0.2), 4.1, 3.1, a, STR, { gain: 0.8 }); g.blob(...T(1.8, fly ? -0.2 : 0.2), 3, 2.9, 0, STP, { gain: 0.76 }); });
    part(g => { const [x, y1] = hd; g.tube([[x + 1.6, y1 + 0.3, 0.85], [x + 4.6, y1 + 0.7 + (p === 'dive' ? 0.6 : 0), 0.35]], BEAK, {}); }, NS); part(g => { g.blob(hd[0], hd[1], 2.6, 2.4, 0, STR, { gain: 0.8, spec: 0.5 }); }, S2);
    part(g => { for (const [u, v, k] of [[-2.8, -0.4, 0], [-1.2, 1.4, 1], [0.6, 1.8, 0], [2.2, 1.6, 1], [-0.2, -1.4, 0], [3, 0.2, 0], [1.4, 0.4, 1], [-2.4, 1.6, 0]]) { const q = T(u, v); g.d(q[0], q[1], k ? '#d4f4cc' : '#f4ecff'); } }, FT);
    if (p === 'dive') part(g => { g.tube(spline([[...T(1.4, -1.2), 1.7], [...T(-3, -1.2), 1.6], [...T(-7.6, -0.8), 0.5]], 4), STP, {}); }, S2); else if (fly) part(wing(STP, 0)); else part(g => { g.tube(spline([[...T(1, -0.8), 1.7], [...T(-1.8, -0.2), 1.9], [...T(-5.4, 0.4), 0.5]], 4), STR, { tex: 'feather' }); for (const u of [-3.4, -1.4, 0.4]) { const q = T(u, 0); g.d(q[0], q[1], '#d4f4cc'); } }, S2);
    part(g => { const [x, y1] = hd; g.r(x + 0.1, y1 - 0.9, 1.5, 1.5, '#05050c'); g.d(x + 0.3, y1 - 0.8, '#ffffff'); if (!fly) { for (const u of [-0.8, 1]) { g.l(u, y + 2.6, u + 0.2, -0.6, '#d09418', 0.8); g.d(u + 1, -0.4, '#ffd24a'); } } else { const q = T(0, 2.8); g.l(q[0], q[1], q[0] - 0.6, q[1] + 1.8, '#e8564a', 0.8); g.r(q[0] - 2.8, q[1] + 1.8, 4.4, 2.8, '#fff6e0'); g.l(q[0] - 2.8, q[1] + 1.8, q[0] - 0.6, q[1] + 3.4, '#c8b088', 0.7); g.l(q[0] + 1.4, q[1] + 1.8, q[0] - 0.6, q[1] + 3.4, '#c8b088', 0.7); g.d(q[0] - 0.8, q[1] + 3.2, '#d83a3a'); } if (lv >= 5) { for (const [u, v] of [[-1.8, -2.4], [-0.8, -3], [0.2, -3.2], [1.2, -3], [-0.8, -4.2], [1.4, -4.2], [0.2, -4.6]]) g.d(x + u, y1 + v + 0.4, '#ffd76a'); } if (lv >= 3) { g.l(x - 2, y1 + 1.6, x + 1.4, y1 + 2, '#f0b83c', 0.8); } }, FT);
  }

  /* ================= 馬納南的小豬 ================= */
  const PGM = mat(['#5a2430', '#97485a', '#d07c84', '#f2a8a4', '#ffd0c4', '#fff0e6'], { rim: '#c06a9a', line: '#34141e', dt: 0.14 }), PGD = mat(['#3a1c24', '#6a3840', '#9c5c60', '#c8888a'], { dt: 0.14 });
  const PIG = { L: 7.4, BH: 9, leg: 2.4, nk: [5, -0.6], A: 2.2, eat: 5.2 }, PSN = mat(['#a8505c', '#dc8488', '#f8b0a8', '#ffd4c8'], { line: '#5a2430', dt: 0.1 });
  function pig(part, K, lv) {
    const { hip, sh, T, w } = K, r = [1.8, 1.5, 1.3], foot = (g, x, y) => { g.r(x - 1.2, y - 1.5, 2.6, 1.6, '#6a3840'); g.d(x, y - 0.4, '#34141e'); }, m = [(hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2], tl = Math.atan2(sh[1] - hip[1], sh[0] - hip[0]), B = frame(m[0], m[1], tl, 1); legs(part, K, r, PGM, foot, false);
    part(g => { const q = B(-7, -1.4); g.tube(spline([[q[0], q[1], 0.75], [q[0] - 2.2, q[1] - 0.6, 0.75], [q[0] - 2.6, q[1] - 2.6, 0.7], [q[0] - 0.8, q[1] - 2.8, 0.65], [q[0] - 1.4, q[1] - 0.6 - w * 0.4, 0.6], [q[0] - 3.8 - w * 0.6, q[1] - 1.6 - w, 0.45]], 5), PGM, {}); }, NS);
    part(g => { g.blob(...B(-0.4, 0), 7.5, 5, tl, PGM, { gain: 0.76 }); g.blob(...B(-3, -2.4), 2.4, 1.7, tl + 0.2, PGD, { gain: 0.5, amb: 0.34 }); g.blob(...B(1, 1.6), 1.6, 1.2, tl, PGD, { gain: 0.5, amb: 0.34 }); });
    /* 頭：圓臉、往前翹的大鼻子、垂下來的耳朵 */
    const ear = (u, v, mm) => g => { const p = T(u, v), k = K.fly ? -2 - w * 0.3 : 0; g.poly([[p[0] + 1.6, p[1] - 0.6], [p[0] - 1.4, p[1] - 2.6 + k * 0.3], [p[0] + 0.4 - (K.fly ? 2.6 : 0), p[1] + 3 + k * 1.2]], mm, { l: 0.52, b: 1 }); };
    part(ear(2, -2.6, far(PGM, 0.25)), NS); part(g => { g.blob(...T(0, 0), 4.3, 4.1, 0, PGM, { gain: 0.76 }); g.tube([[...T(2, 0.8), 2.5], [...T(4.8, 0.9), 2.1]], PGM, { gain: 0.6, amb: 0.28 }); }); part(g => { const q = T(5.9, 0.9); g.blob(q[0], q[1], 1.6, 2.3, K.ha, PSN, { gain: 0.4, amb: 0.5 }); }, S2); part(ear(-1.2, -2.4, PGM), S2);
    part(g => { const p = T(0.4, -3.8); if (lv >= 5) { g.tube(spline([[...T(-2.8, -2.6), 0.9], [...T(0.2, -3.8), 1], [...T(3, -2.8), 0.9]], 4), M.gold, {}); for (const u of [-2, 0.2, 2.4]) g.spike(...T(u, -3.4 - (u === 0.2 ? 0.4 : 0)), -1.57, u === 0.2 ? 3.4 : 2.6, 1.7, M.gold, 0); } else { g.spike(p[0], p[1], -2.6, 4, 2.6, M.green, 0.3); g.spike(p[0] + 0.4, p[1], -1, 3.6, 2.4, M.green, -0.3); } if (lv >= 3 && lv < 5) { g.blob(p[0] + 1.6, p[1] + 0.2, 1.3, 1.4, 0, M.wood, { spec: 0.6 }); g.blob(p[0] - 1, p[1], 1.2, 1.3, 0, M.wood, { spec: 0.6 }); } }, S2);
    part(g => { eye(g, K, 1.8, -1, '#241018', { w: 1.7, h: 2 }); const n = T(6.1, 0.2), n2 = T(6.1, 1.8); g.r(n[0] - 0.3, n[1] - 0.3, 1, 1.2, '#7a2c40'); g.r(n2[0] - 0.3, n2[1] - 0.3, 1, 1.2, '#7a2c40'); const q = T(2.6, 3); g.l(q[0], q[1], q[0] + 1.8, q[1] + 0.2, '#97485a', 0.8); g.d(...T(0.8, 1.2), '#ff8a90'); g.d(...T(1.6, 1.4), '#ff8a90'); }, FT); legs(part, K, [2, 1.6, 1.4], PGM, foot, true);
  }
  function pigSleep(part, f, lv) { const b = f ? 0.5 : 0; part(g => { g.blob(-1, -4.6 - b * 0.5, 7.6, 4.8 + b * 0.6, 0, PGM, { gain: 0.74 }); g.blob(-3, -6.6 - b, 2.4, 1.7, 0.2, PGD, { gain: 0.5, amb: 0.36 }); }); part(g => { g.tube([[-4, -0.8, 1.4], [-7.4, -0.8, 1.2]], PGM, {}); g.tube([[3, -0.8, 1.4], [7, -0.8, 1.2]], PGM, {}); }, S2); part(g => { g.blob(5, -3.8 - b * 0.3, 4, 3.6, 0.2, PGM, { gain: 0.74 }); g.blob(8.8, -2.6, 1.9, 1.7, 0, PGM, { gain: 0.6, amb: 0.34 }); g.poly([[4, -6.4], [1, -7], [1.4, -3]], PGM, { l: 0.5, b: 1 }); if (lv >= 5) for (const x of [4, 6, 8]) g.spike(x, -7 + Math.abs(x - 6) * 0.4, -1.57, 2.4, 1.6, M.gold, 0); else g.spike(5.4, -7, -1.1, 3.6, 2.2, M.green, -0.3); }); part(g => { g.d(6, -4, '#241018'); g.d(6.8, -3.6, '#241018'); g.d(7.6, -4, '#241018'); g.d(9.8, -3, '#7a2c40'); g.d(9.8, -2, '#7a2c40'); }, FT); }
  /* 縮成一團滾：f 四格轉一圈 */
  const pigRoll = (f, lv) => (part => { const a = f / 4 * T2, T = frame(0, -7.4, a, 1); part(g => { g.blob(0, -7.4, 7.6, 7.2, 0, PGM, { gain: 0.78 }); }); part(g => { g.blob(...T(-3, -3), 2.6, 2, a, PGD, { gain: 0.5, amb: 0.36 }); g.blob(...T(3.4, -1), 3.4, 3, a, PGM, { gain: 0.5, amb: 0.34 }); g.blob(...T(5.6, -0.4), 1.6, 1.8, a, PGM, { amb: 0.5 }); for (const [u, v] of [[-2, 5], [2, 5.4]]) g.blob(...T(u, v), 1.5, 1.5, 0, PGD, {}); if (lv >= 5) for (const u of [0.6, 2.4]) g.spike(...T(u, -4.6), a - 1.4, 3, 1.8, M.gold, 0); else g.spike(...T(1, -4.4), a - 1.2, 3.6, 2.2, M.green, 0); }, S2); part(g => { const e = T(3, -2); g.d(e[0], e[1], '#241018'); g.d(...T(6, -0.8), '#7a2c40'); g.d(...T(6, 0.6), '#7a2c40'); }, FT); });

  /* ================= 白母鹿薩布 ================= */
  const HND = mat(['#5a4a52', '#947f80', '#c8b4a8', '#ecdccb', '#fdf4e6', '#ffffff'], { rim: '#8ad0b0', line: '#241a22', dt: 0.14 }), HNB = mat(['#4a2c20', '#84553a', '#bc8658', '#e4b688', '#f8dcb4'], { line: '#241410', dt: 0.12 }), HOOF = mat(['#1a1418', '#3a2e34', '#6a5a5c', '#a08c86']);
  const HIN = { L: 11.4, BH: 6, leg: 10.6, nk: [4.6, -9.4], A: 5.2, eat: 4.4 }, HNP = mat(['#8a4a50', '#d08888', '#f8bcb0', '#ffe2d8']);
  /* 頭：短短的臉、一對葉子形的大耳朵；lv 五級多了兩根細細的金枝 */
  function hindHead(part, K, T, lv) {
    const w = K.w, sw = K.fly ? 0.34 : w * 0.07, ear = (g, u, v, a, m, inn) => { const p = T(u, v), A = a + (T.a || 0) - sw, P = [[p[0], p[1], 0.8], [p[0] + Math.cos(A) * 2.6, p[1] + Math.sin(A) * 2.6, 1.7], [p[0] + Math.cos(A + 0.1) * 5.4, p[1] + Math.sin(A + 0.1) * 5.4, 0.5]]; g.tube(spline(P, 4), m, {}); if (inn) { g.l(p[0] + Math.cos(A) * 1.4, p[1] + Math.sin(A) * 1.4, p[0] + Math.cos(A) * 3.8, p[1] + Math.sin(A) * 3.8, '#f0a8a0', 1); } };
    if (lv >= 5) part(g => { for (const [u, m] of [[-0.6, far(M.gold, 0.16)], [0.8, M.gold]]) { const p = T(u, -1.8); g.tube(spline([[p[0], p[1], 0.55], [p[0] - 1.6, p[1] - 4, 0.5], [p[0] - 0.4, p[1] - 8, 0.3]], 4), m, { amb: 0.5 }); g.tube([[p[0] - 1.4, p[1] - 3.6, 0.45], [p[0] + 1.2, p[1] - 6, 0.3]], m, { amb: 0.5 }); } }, NS);
    part(g => ear(g, 0.6, -1.6, -1.42, far(HND, 0.1)), NS); part(g => { g.blob(...T(0, 0), 2.6, 2.5, 0, HND, { gain: 0.7 }); g.tube([[...T(1, 0.5), 1.9], [...T(3, 1.3), 1.45], [...T(4.2, 1.7), 1.15]], HND, { gain: 0.5, amb: 0.36 }); }); part(g => ear(g, -0.8, -1.2, -2.35, HND, 1), S2);
    part(g => { const e = T(1, -0.3); if (K.blink) { g.d(e[0] - 0.8, e[1], '#2a1a24'); g.d(e[0], e[1] + 0.5, '#2a1a24'); g.d(e[0] + 0.8, e[1], '#2a1a24'); } else { g.r(e[0] - 0.9, e[1] - 1, 2, 2.1, '#2a1a24'); g.d(e[0] - 0.7, e[1] - 0.8, '#ffffff'); g.d(e[0] + 1.2, e[1] - 1.2, '#2a1a24'); } const n = T(4.9, 1.2); g.r(n[0] - 0.6, n[1] - 0.3, 1.3, 1.3, '#4a2c34'); g.d(...T(1.8, 1.4), '#ffb8a8'); if (lv >= 5) { for (const u of [-0.6, 0.8]) { const p = T(u, -1.8); g.d(p[0] - 0.4, p[1] - 8.6, '#ffffff'); g.d(p[0] + 1.4, p[1] - 6.4, '#ffb0cc'); g.d(p[0] - 1.8, p[1] - 4.6, '#ffb0cc'); } } }, FT);
  }
  const PINKF = mat(['#8a2c50', '#d0608a', '#ffa8c4', '#ffe0ea']), garland = (g, P, lv) => { g.tube(P, M.green, {}); const n = lv >= 5 ? 6 : lv >= 3 ? 4 : 2; for (let i = 0; i < n; i++) { const q = P[FL((i + 0.5) / n * (P.length - 1))]; g.blob(q[0], q[1], 1.25, 1.15, 0, i % 3 === 0 ? M.white : i % 3 === 1 ? M.gold : PINKF, { amb: 0.4 }); } };
  function hind(part, K, lv) {
    if (K.pose === 'sit') { hindLie(part, K.f, lv); return; }
    const { hip, sh, T, w } = K, r = [1.9, 0.95, 0.7], foot = (g, x, y) => { g.r(x - 0.8, y - 1.7, 1.9, 1.8, HOOF.h[1]); g.d(x - 0.4, y - 1.6, HOOF.h[3]); }; legs(part, K, r, HND, foot, false);
    part(g => { const [x, y] = hip; g.spike(x - 2.4, y - 1.6, -2.6 - (K.tail === 3 ? 0.5 + w * 0.3 : 0), 3.8, 2.8, M.white, 0.4); g.tube(trunk(K, 1.02, 0.8), HND, { gain: 0.7, belly: M.white, bw: 0.55, bp: 30 }); });
    part(g => { for (let i = 0; i < 9; i++) { const u = i / 8, x = hip[0] + (sh[0] - hip[0]) * u, y = hip[1] + (sh[1] - hip[1]) * u; g.d(x - 0.6, y - 1.7 + (i % 3) * 1.2, '#e4b688'); } }, FT);
    part(g => { g.tube(spline([[sh[0] - 0.4, sh[1] - 0.4, 2.7], [sh[0] + 1.4, (sh[1] + K.hd[1]) / 2 + 0.8, 1.75], [K.hd[0] - 0.9, K.hd[1] + 0.8, 1.5]], 5), HND, { gain: 0.68 }); }, S2);
    part(g => garland(g, spline([[sh[0] - 1.6, sh[1] - 2.2, 0.9], [sh[0] + 1.4, sh[1] - 1.2, 1], [sh[0] + 2.8, sh[1] - 3.4, 0.8]], 4), lv), S2); hindHead(part, K, T, lv); legs(part, K, [2.2, 1.05, 0.78], HND, foot, true);
  }
  /* 臥在花裡，抬著頭 */
  function hindLie(part, f, lv) {
    const b = f ? 0.5 : 0, K = { fly: false, w: f ? 0.8 : -0.4, blink: false }; part(g => { g.spike(-9.4, -4.6, -2.7, 3.4, 2.4, M.white, 0.3); g.tube(spline([[-8.2, -3.5, 2.5], [-4, -4.2 - b * 0.4, 3.6 + b * 0.3], [2, -4.4 - b * 0.4, 3.4 + b * 0.3], [5.6, -4.6, 2.6]], 5), HND, { gain: 0.7 }); }); part(g => { for (let i = 0; i < 7; i++) g.d(-7 + i * 1.9, -5.8 - b + (i % 3) * 1.1, '#e4b688'); }, FT); part(g => { g.tube([[3.4, -1, 1], [9, -0.9, 0.85]], HND, {}); g.tube([[-7, -1, 1.2], [-2.6, -0.9, 0.9]], HND, {}); g.r(8.8, -1.6, 1.6, 1.5, HOOF.h[1]); }, S2);
    const hd = [8.6, -13.4 + b]; part(g => { g.tube(spline([[5, -5.4, 2.5], [6.6, -9.4, 1.8], [hd[0] - 0.9, hd[1] + 0.8, 1.5]], 5), HND, { gain: 0.68 }); }, S2); part(g => garland(g, spline([[3.6, -7.2, 0.9], [6.4, -6, 1], [8, -8, 0.8]], 4), lv), S2); hindHead(part, K, frame(hd[0], hd[1], 0, 1), lv);
  }
  function hindSleep(part, f, lv) {
    const b = f ? 0.4 : 0; part(g => { g.tube(spline([[-8.4, -3.6, 2.6], [-4, -4.4 - b * 0.4, 3.9 + b * 0.3], [2, -4.6 - b * 0.4, 3.7 + b * 0.3], [6, -4.6, 2.8]], 5), HND, { gain: 0.7 }); g.spike(-9.6, -4.6, -2.7, 3.4, 2.4, M.white, 0.3); }); part(g => { for (let i = 0; i < 7; i++) g.d(-7 + i * 1.9, -6 - b + (i % 3) * 1.1, '#e4b688'); }, FT); part(g => { g.tube([[4, -1, 1.1], [-1.6, -0.9, 1]], HND, {}); g.tube([[-7, -1, 1.3], [-2.6, -0.9, 1]], HND, {}); }, S2);
    part(g => { g.tube(spline([[5.4, -5.6, 2.6], [7.4, -9 - b * 0.3, 2], [5.4, -11.4 - b * 0.4, 1.7]], 5), HND, { gain: 0.68 }); }, S2); part(g => { const x = 4.6, y = -11.4 - b * 0.5; g.spike(x + 1.6, y - 1, -0.7, 4.6, 2.6, HND, 0.2); g.blob(x, y, 2.6, 2.4, 0, HND, { gain: 0.7 }); g.tube([[x - 1, y + 0.8, 1.9], [x - 4.6, y + 2.4, 1.1]], HND, { gain: 0.5, amb: 0.36 }); }); part(g => { const x = 4.6, y = -11.4 - b * 0.5; g.d(x - 1.8, y - 0.2, '#2a1a24'); g.d(x - 1, y + 0.3, '#2a1a24'); g.d(x - 0.2, y - 0.1, '#2a1a24'); g.r(x - 5.6, y + 2, 1.3, 1.2, '#4a2c34'); for (const [u, v, c] of [[6.4, -5.4, '#ffa8c4'], [8, -6.4, '#ffffff'], [5, -4.4, '#ffd76a']]) { g.r(u, v, 1.8, 1.8, c); } }, FT); void lv;
  }

  /* ================= 紅白雙龍的孩子 ================= */
  /* 身體是父親的紅、口鼻與腹甲是母親的白；兩片翅膀一片紅一片白，尾尖是箭頭 */
  const DRR = mat(['#1e040e', '#460816', '#7a0f20', '#b01a2c', '#d8383e', '#f27468', '#ffc4b0'], { rim: '#6a4aa8', line: '#18040c', dt: 0.24 }), DRW = mat(['#4a5478', '#8090b4', '#b6c4dc', '#e0eaf6', '#ffffff'], { line: '#1c1e34', dt: 0.16 }), WGR = mat(['#2e0612', '#5c0c1c', '#94182a', '#c8343e', '#f07a70'], { line: '#18040c', dt: 0.2 }), WGW = mat(['#5a6a94', '#8ea2c8', '#bccce4', '#e2ecf8', '#ffffff'], { line: '#1c1e34', dt: 0.2 });
  const EGG1 = mat(['#3a0610', '#74101e', '#ae1e2e', '#dc4648', '#ffa49a'], { line: '#18040c', dt: 0.2 }), EGG2 = mat(['#5a6688', '#98a8c8', '#d0dcec', '#f6faff', '#ffffff'], { line: '#1c1e34', dt: 0.16 });
  /* 蛋：一半紅、一半白；k 裂到第幾道 */
  const egg = (k, f) => (part => { const s = f === 1 ? 0.7 : f === 2 ? -0.7 : 0; part(g => { g.blob(s, -8, 6.4, 8.2, s * 0.06, EGG1, { gain: 0.8, spec: 0.5 }); }); part(g => { g.blob(s, -8, 6.4, 8.2, s * 0.06, EGG2, { gain: 0.8, spec: 0.5, cut: (u, v) => u < 0.06 + Math.sin(v * 9) * 0.12 }); }, { flat: true, noLine: true }); part(g => { for (const [x, y, c] of [[-3, -11, '#ffd0c4'], [-4, -6, '#74101e'], [-2, -4.4, '#dc4648'], [3, -12, '#98a8c8'], [4, -7.4, '#ffffff'], [2.6, -4, '#98a8c8']]) g.r(x + s, y, 1.4, 1.2, c); if (k > 0) g.l(s - 1, -15.4, s + 1, -12.6, '#ffe07a'); if (k > 0) g.l(s + 1, -12.6, s - 0.6, -10.4, '#ffe07a'); if (k > 1) { g.l(s - 0.6, -10.4, s + 2.6, -8.6, '#ffe07a'); g.l(s - 0.6, -10.4, s - 3.6, -9, '#ffe07a'); } if (k > 2) { g.l(s + 2.6, -8.6, s + 1.4, -5.6, '#fff6c8'); g.l(s - 3.6, -9, s - 2.2, -6, '#fff6c8'); g.r(s - 0.8, -11.4, 2.4, 2, '#fffbe0'); } }, FT); });
  /* st：0 幼龍、1 會飛的少年龍、2 長成的小龍 */
  function dragon(part, pose, f, st) {
    const S = [0.72, 0.94, 1.24][st], air = pose === 'fly' || pose === 'breathF' || pose === 'dive', a = f / 4 * T2, sl = pose === 'sleep', sit = pose === 'sit' || pose === 'happy' || pose === 'breath' || pose === 'idle' && st === 0, w = Math.sin(f * 1.9), b = sl ? 0 : air ? Math.sin(a) * 1.4 : f & 1 ? 0.5 : 0, O = frame(0, air ? -13 * S - 2 : 0, 0, S), mth = pose === 'breath' || pose === 'breathF' ? 1 : pose === 'happy' ? 0.5 : 0.1;
    if (sl) {                                                  // 捲成一圈，鼻子塞在尾巴底下
      part(g => { g.tube(spline(O.m([[-7, -4.4, 4], [-1, -5.6 - (f ? 0.5 : 0), 5], [6, -4.6, 4], [8.6, -2.4, 2.4]]), 5), DRR, { sc: 2.6, gain: 0.74 }); }); if (st) part(g => { g.web([O(-3, -8), O(-7, -9.4), O(-11, -5)], [O(3, -8.4), O(1, -5), O(-2, -1.6)], WGW, { sag: 0.1, l0: 0.44, l1: 0.7 }); }, S2); part(g => { g.tube(spline(O.m([[9, -2.6, 2.2], [6, -1, 2], [-2, -0.8, 1.6], [-9, -1.6, 0.9]]), 5), DRR, { sc: 2.4 }); }, S2);
      part(g => { const h = O.sub(4.6, -4.2, 0.12); g.blob(...h(0, 0), 3.7 * S, 3.2 * S, 0, DRR, { gain: 0.72 }); g.tube(h.m([[2, 0.8, 2.3], [5.4, 1.4, 1.5]]), DRW, { gain: 0.5, amb: 0.34 }); for (const u of [-1.6, 0.2]) g.spike(...h(u, -2.4), -2.5, 3.4 * S, 1.6 * S, DRW, 0.4); }); part(g => { const h = O.sub(4.6, -4.2, 0.12), e = h(1.4, -0.4); g.d(e[0] - 0.8, e[1], '#1c060c'); g.d(e[0], e[1] + 0.5, '#1c060c'); g.d(e[0] + 0.8, e[1], '#1c060c'); }, FT); return;
    }
    const run = pose === 'run' ? f / 6 * T2 : 0, hip = air ? [-4, 1.6 + b] : sit ? [-3, -4] : [-4.4, -6.4 + (pose === 'run' ? Math.sin(run) * 0.8 : b * 0.4)], sh = air ? [3, -1 + b] : sit ? [1.8, -9.4 + b * 0.4] : [3.4, -7.4 - (pose === 'run' ? Math.sin(run) * 0.8 : 0) + b * 0.5], hd = air ? [9, -5.4 + b * 0.8 + (pose === 'breathF' ? 1 : 0)] : pose === 'breath' ? [7.4, -13.4] : pose === 'happy' ? [5.4, -17.4 + b] : sit ? [5, -16.4 + b] : [8.4, -13 + b * 0.8 + (pose === 'run' ? Math.sin(run + 1) * 0.7 : 0)], ha = pose === 'breath' ? 0.12 : pose === 'breathF' ? 0.42 : pose === 'happy' ? -0.35 : air ? 0.06 : 0, hz = S * [1.3, 1.08, 1][st], H = frame(...O(hd[0], hd[1]), ha, hz);
    /* 翅膀：幼龍是兩片小小的，少年之後會拍 */
    const wing = (g, sx, m, bone) => { const R = O(sh[0] - 1.4 + sx * 1.6, sh[1] - 2.2 - sx * 0.5), k = S * [0.42, 0.92, 1.05][st], v = (sx ? -0.2 : 0) + (air ? [-1, -0.36, 0.66, 0.1][f & 3] : pose === 'happy' ? (f & 1 ? -0.86 : -0.4) : st ? -0.62 : -0.5), fold = !air && pose !== 'happy' && st > 0, L = fold ? 13 : 19, e = [R[0] - L * (sx ? 0.3 : 0.42) * k, R[1] + v * L * 0.62 * k], t1 = fold ? [R[0] - 17 * k, R[1] + 3 * k] : [R[0] - 13 * k, R[1] + v * 21 * k + 1], t2 = fold ? [R[0] - 13 * k, R[1] + 8 * k] : [R[0] - 17 * k, R[1] + v * 12 * k + 5 * k], t3 = fold ? [R[0] - 7 * k, R[1] + 9 * k] : [R[0] - 14 * k, R[1] + v * 4 * k + 8 * k], rt = O(hip[0] + 1.6 + sx, hip[1] - 1); g.web([e, [(e[0] + t1[0]) / 2, (e[1] + t1[1]) / 2], t1], [e, [(e[0] + t2[0]) / 2, (e[1] + t2[1]) / 2], t2], m, { sag: 0.18, l0: 0.34, l1: 0.66 }); g.web([e, [(e[0] + t2[0]) / 2, (e[1] + t2[1]) / 2], t2], [e, [(e[0] + t3[0]) / 2, (e[1] + t3[1]) / 2], t3], m, { sag: 0.18, l0: 0.32, l1: 0.6 }); g.web([R, e, t3], [R, [(R[0] + rt[0]) / 2, (R[1] + rt[1]) / 2], rt], m, { sag: 0.12, l0: 0.3, l1: 0.5 }); for (const t of [t1, t2, t3]) g.tube([[e[0], e[1], 0.75 * S], [t[0], t[1], 0.4]], bone, {}); g.tube([[R[0], R[1], 1.5 * S], [e[0], e[1], 1 * S]], bone, {}); g.spike(e[0], e[1], -1.9, 2.4 * S, 1.3 * S, DRW, 0); };
    part(g => wing(g, 1.2, far(WGR, 0.16), far(DRR, 0.2)), NS);
    /* 尾巴：尾尖是一枚白色的箭頭 */
    const TL = spline(O.m(air ? [[hip[0] - 1, hip[1], 2.7], [hip[0] - 6, hip[1] + 1.6 + w, 1.9], [hip[0] - 11, hip[1] + 0.4 + w * 1.8, 1.2], [hip[0] - 15, hip[1] - 1.6 + w * 2, 0.7]] : sit ? [[hip[0] - 1.4, hip[1] + 1, 2.8], [hip[0] - 6, -1.6, 1.9], [hip[0] - 10.4, -2.4, 1.3], [hip[0] - 12 + w, -6, 0.7]] : [[hip[0] - 1.4, hip[1], 2.7], [hip[0] - 6, hip[1] + 1.6, 1.9], [hip[0] - 10.4, hip[1] + 0.4 + w, 1.2], [hip[0] - 13, hip[1] - 3 + w, 0.7]]), 5), te = TL[TL.length - 1];
    part(g => { g.tube(TL, DRR, { sc: 2.4, belly: DRW, bw: 0.4, bp: 2.6 }); }, NS); part(g => { const n = TL.length, d = Math.atan2(te[1] - TL[n - 3][1], te[0] - TL[n - 3][0]); const Q = frame(te[0], te[1], d, S * 1.05); g.poly([Q(-0.6, 0), Q(-1.8, -2.8), Q(5, 0), Q(-1.8, 2.8)], DRW, { l: 0.62, b: 1.2 }); }, NS);
    /* 腿 */
    const lg = (g, bx, by, fx, fy, r, m) => { const P = O.m([[bx, by, r], [bx + (fx - bx) * 0.3 + 1.2, by + (fy - by) * 0.45, r * 0.72], [fx - 0.8, by + (fy - by) * 0.74, r * 0.55], [fx, fy - 1, r * 0.55]]); g.tube(spline(P, 4), m, {}); const q = O(fx, fy); g.tube([[q[0] - 0.4, q[1] - 0.9, 1.1 * S], [q[0] + 1.9 * S, q[1] - 0.7, 0.9 * S]], m, {}); g.d(q[0] + 2.2 * S, q[1] - 0.6, '#ffffff'); }, leg4 = (near, m) => part(g => { const d = near ? 0 : 1.4; if (air) { lg(g, hip[0] + d, hip[1] + 1, hip[0] - 1.6 + d, hip[1] + 6.4, 2.1, m); lg(g, sh[0] + 0.4 + d, sh[1] + 1.6, sh[0] + 1 + d, sh[1] + 6.2, 1.6, m); } else if (sit) { g.blob(...O(hip[0] + 1 + d, hip[1] + 0.8), 2.9 * S, 2.8 * S, 0, m, {}); lg(g, hip[0] + 1 + d, hip[1] + 1.4, hip[0] + 3.4 + d, 0, 1.5, m); lg(g, sh[0] + 0.4 + d, sh[1] + 1, sh[0] + 1.6 + d, 0, 1.6, m); } else { const s0 = pose === 'run' ? Math.cos(run + (near ? 0 : 2.6)) * 3 : 0, s1 = pose === 'run' ? Math.cos(run + (near ? 3 : 0.6)) * 3 : 0; lg(g, hip[0] + d, hip[1] + 0.8, hip[0] + d + s0, -Math.max(0, pose === 'run' ? -Math.sin(run + (near ? 0 : 2.6)) * 1.6 : 0), 2.3, m); lg(g, sh[0] + d, sh[1] + 1, sh[0] + d + s1, -Math.max(0, pose === 'run' ? -Math.sin(run + (near ? 3 : 0.6)) * 1.6 : 0), 1.8, m); } }, near ? S2 : NS); leg4(false, far(DRR, 0.28));
    /* 身體與脖子：背上一排小刺 */
    const BD = spline(O.m([[hip[0] - 1.6, hip[1] + 0.2, 2.8], [hip[0] + 0.8, hip[1], 3.7], [(hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2 + 0.3, 3.9], [sh[0], sh[1], 3.4], [(sh[0] + hd[0]) / 2 + (sit ? 0.4 : 0.8), (sh[1] + hd[1]) / 2 + 0.6, 2.4], [hd[0] - 1.4, hd[1] + 1, 2.2]]), 5);
    part(g => { for (let i = 3; i < BD.length - 2; i += 3) { const p = BD[i], q = BD[i + 1], d = Math.atan2(q[1] - p[1], q[0] - p[0]); g.spike(p[0] + Math.sin(d) * p[2] * 0.8, p[1] - Math.cos(d) * p[2] * 0.8, d - 2, 2.6 * S + 0.6, 1.8 * S + 0.3, i % 2 ? DRW : DRR, 0.2); } }, NS); part(g => { g.tube(BD, DRR, { sc: 2.6 * S + 0.4, belly: DRW, bw: 0.26, bp: 2.8, gain: 0.74 }); });
    part(g => wing(g, 0, WGW, DRW)); leg4(true, DRR);
    /* 頭：大眼睛、白口鼻，一根紅角一根白角 */
    part(g => { g.spike(...H(-1.2, -2.2), -2.5 + ha, (st + 2.6) * 1.7 * S, 2 * S, far(DRR, 0.1), 0.5); g.tube(H.m([[1.4, 1.8 + mth * 0.8, 1.7], [5.4, 2.4 + mth * 2.2, 1]]), DRW, {}); if (mth > 0.4) g.l(...H(2.4, 2), ...H(5.6, 2 + mth), '#ff8a3a', 1.6); g.blob(...H(0, 0), 4 * hz, 3.7 * hz, 0, DRR, { gain: 0.74 }); g.tube(H.m([[2, 0.8, 2.7], [4.6, 1.2, 2.1], [6.8, 1.3, 1.6]]), DRR, { gain: 0.6, amb: 0.26 }); }); part(g => { g.tube(H.m([[2.4, 2.2, 1.2], [6.6, 2.4, 1]]), DRW, { gain: 0.4, amb: 0.4 }); g.spike(...H(-0.2, -2.8), -2.3 + ha, (st + 2.6) * 1.9 * S, 2.2 * S, DRW, 0.5); g.spike(...H(-2.4, 0.4), 3 + ha, 3 * S, 2 * S, DRW, 0); }, S2);
    part(g => { const e = H(1.6, -0.6); if (pose === 'happy' || pose === 'blink') { g.d(e[0] - 0.9, e[1] + 0.3, '#1c060c'); g.d(e[0], e[1] - 0.4, '#1c060c'); g.d(e[0] + 0.9, e[1] + 0.3, '#1c060c'); } else { g.r(e[0] - 1, e[1] - 1.1, 2, 2.4, '#ffd24a'); g.r(e[0] - 0.1, e[1] - 1.1, 1, 2.4, '#1c060c'); g.d(e[0] - 0.9, e[1] - 1, '#ffffff'); } g.d(...H(7.4, 0.6), '#1c060c'); if (mth > 0.4) { g.d(...H(4, 2.6), '#ffffff'); g.d(...H(5.6, 2.8), '#ffffff'); } }, FT);
  }

  /* ================= 取圖 ================= */
  const stage = lv => lv >= 5 ? 2 : lv >= 3 ? 1 : 0, grade = lv => lv >= 5 ? 5 : lv >= 3 ? 3 : 1;
  /* 每種動作幾格 */
  const N = { idle: 2, blink: 1, run: 6, leap: 3, bite: 2, sit: 2, howl: 2, bow: 2, eat: 2, sleep: 2, happy: 2, wind: 1, hurt: 1, fly: 4, dive: 1, perch: 2, breath: 2, breathF: 4, roll: 4, arrow: 4 };
  function get(id, lv, pose, f) {
    const g = grade(lv); f = (f || 0) % (N[pose] || 1); const k = id + g + pose + f; let s = C.get(k); if (s) return s;
    let W = 56, H = 46, fn;
    if (id === 'bran' || id === 'sceo') { const sis = id === 'sceo'; fn = pose === 'sleep' ? part => dogSleep(part, f, g, sis) : part => dog(part, petK(DOG, pose, f), g, sis); }
    else if (id === 'cat') { if (pose === 'arrow') { W = 76; H = 40; fn = catArrow(f); } else fn = pose === 'sleep' ? part => catSleep(part, f, g) : part => cat(part, petK(CAT, pose, f), g); }
    else if (id === 'star') { W = 44; H = 36; const p = pose === 'fly' || pose === 'run' || pose === 'leap' ? 'fly' : pose === 'dive' || pose === 'bite' ? 'dive' : 'perch'; fn = part => starling(part, p, f, g); }
    else if (id === 'pig') fn = pose === 'roll' ? pigRoll(f, g) : pose === 'sleep' ? part => pigSleep(part, f, g) : part => pig(part, petK(PIG, pose, f), g);
    else if (id === 'hind') { H = 60; fn = pose === 'sleep' ? part => hindSleep(part, f, g) : part => hind(part, petK(HIN, pose, f), g); }
    else if (id === 'egg') { W = 32; H = 30; fn = egg(lv, f); }
    else { W = 110; H = 84; fn = part => dragon(part, pose, f, stage(lv)); }
    s = sprite(W, H, fn); C.set(k, s); return s;
  }
  const eggOf = (k, f) => { const key = 'egg' + k + '_' + f; let s = C.get(key); if (!s) C.set(key, s = sprite(32, 30, egg(k, f))); return s; };
  return { get, egg: eggOf, N, stage, grade, C };
})();
