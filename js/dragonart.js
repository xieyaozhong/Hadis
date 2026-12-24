'use strict';
/* ===== HADIS 彼世歸途 — 龍的畫筆 =====
   pxboss.js 的畫筆是一塊一塊平塗、最後才在邊緣提亮壓暗；龍改用這一套：每個部位都算得出「這一點朝哪裡」，
   再照光線決定用色盤的哪一階，所以圓的地方是圓的、鱗片會跟著身體的弧度轉。
   - tube　一條粗細會變的身體：背鱗、腹甲、花紋都沿著它包過去　　- blob　肌肉
   - spike 刺、爪、牙、角　　- web　翅膀的皮膜（兩根指骨之間撐開）　　- poly　骨板、甲片
   座標與 pxboss.js 相同（腳底中央是原點、y 向上為負），也吃同一個縮放（PB.kit.small）。 */
const DGA = (function () {
  const { mk, ds } = PB.kit, R = Math.round, FL = Math.floor, hyp = Math.hypot, L = [-0.44, -0.72, 0.537], RM = [0.8, 0.6];
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5), hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - FL(v); };
  const HX = {}, pk = h => HX[h] || (HX[h] = (0xff000000 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0), dim = (v, k) => (0xff000000 | (v & 0xff00ff) * k >>> 8 & 0xff00ff | (v >>> 8 & 255) * k & 0xff00) >>> 0;   // k：0…256
  /* 材質：由暗到亮的色盤；rim 是背光那一側的反光、line 是描邊 */
  const mat = (ramp, o) => Object.assign({ p: ramp.map(pk), h: ramp, rim: null, line: '#15101c', dt: 0.28 }, o, o && o.rim ? { rim: pk(o.rim) } : null);
  /* 遠側的肢體：同一種材質，整體暗一階、偏冷 */
  const far = (M, k) => { const key = '_f' + (k === undefined ? '' : k); return M[key] || (M[key] = mat(M.h.map(h => mixHex(mixHex(h, '#000000', k === undefined ? 0.3 : k), M.fc || '#1a1836', M.fc ? 0.42 : 0.24)), { line: M.line, dt: M.dt })); };
  const bez = (a, b, c, n, r0, r1) => { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; o.push([v * v * a[0] + 2 * v * u * b[0] + u * u * c[0], v * v * a[1] + 2 * v * u * b[1] + u * u * c[1], r0 === undefined ? 1 : r0 + (r1 - r0) * u]); } return o; };
  /* 平滑曲線：穿過每一個點（含粗細），n 是每段切幾格 */
  const spline = (P, n) => { const o = [], g = i => P[Math.max(0, Math.min(P.length - 1, i))]; for (let i = 0; i < P.length - 1; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); o.push([f(0), f(1), Math.max(0.5, f(2))]); } } o.push(P[P.length - 1].slice()); return o; };
  /* 局部座標：轉 a、放大 k、搬到 (x, y)；頭、爪子這些成組的部位用它一起轉 */
  const frame = (x, y, a, k) => { const c = Math.cos(a) * k, s = Math.sin(a) * k, T = (u, v, r) => r === undefined ? [x + u * c - v * s, y + u * s + v * c] : [x + u * c - v * s, y + u * s + v * c, r * k]; T.a = a; T.k = k; T.m = P => P.map(q => T(q[0], q[1], q[2])); T.sub = (u, v, da) => { const q = T(u, v); return frame(q[0], q[1], a + da, k); }; return T; };
  /* 朝左的同一套關節：d 是臉朝的方向，上下不顛倒（flip＝-1，角度往反方向加） */
  const mirror = (x, y, d, k) => { const c = Math.cos(d) * k, s = Math.sin(d) * k, F = (u, v, r) => r === undefined ? [x + u * c + v * s, y + u * s - v * c] : [x + u * c + v * s, y + u * s - v * c, r * k]; F.a = d; F.k = k; F.flip = -1; F.m = P => P.map(q => F(q[0], q[1], q[2])); F.sub = (u, v, da) => { const q = F(u, v); return mirror(q[0], q[1], d - da, k); }; return F; };
  /* 沿著一條線走：第 u 段的位置、方向、粗細 */
  const along = P => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const len = S[S.length - 1]; return { len, at(d) { d = Math.max(0, Math.min(len, d)); let i = 1; while (i < S.length - 1 && S[i] < d) i++; const a = P[i - 1], b = P[i], t = (d - S[i - 1]) / ((S[i] - S[i - 1]) || 1), l = hyp(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, r: a[2] + (b[2] - a[2]) * t, dx, dy, a: Math.atan2(dy, dx) }; } }; };

  /* 暫存區：一次算一個部位，算完就清掉，不必每個部位各要一塊記憶體 */
  let QN = 0, Q = null, TT = null, SG = null, CB = null, HN = 0, RA = null, RB = null; const pool = n => { if (n > QN) { QN = n; Q = new Float32Array(n); TT = new Float32Array(n); SG = new Int16Array(n); CB = new Uint32Array(n); } }, rows = h => { if (h > HN) { HN = h; RA = new Int16Array(h); RB = new Int16Array(h); } };
  const ASN = new Float32Array(1025), SNP = new Float32Array(257); for (let i = 0; i <= 1024; i++) ASN[i] = Math.asin(i / 512 - 1); for (let i = 0; i <= 256; i++) SNP[i] = Math.sin(i / 256 * Math.PI);
  const grain = (a, b) => { let v = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; v = Math.imul(v ^ v >>> 13, 1274126177); return ((v ^ v >>> 16) >>> 0) / 4294967296; };
  /* 一排一排錯開的鱗片：a 沿著身體、b 繞著身體（都以片為單位），cs 是一片幾個像素；回傳要加減多少亮度 */
  const scale = (a, b, cs, l) => { let row = FL(a), b2 = b + (row & 1) * 0.5, fb = b2 - FL(b2) - 0.5, ed = 1 - 3 * fb * fb - (a - row); if (ed < 0) { row++; b2 = b + (row & 1) * 0.5; fb = b2 - FL(b2) - 0.5; ed = 1 - 3 * fb * fb - (a - row); } const k = Math.max(0, 1.12 - Math.abs(l - 0.45) * 2.5), e = ed * cs; return (grain(row, FL(b2)) - 0.5) * 0.07 + (e < 1 ? -0.19 * k : e < 2.1 ? 0.12 * k : 0); };
  /* 幾乎在一直線上的點先併掉（差不到五分之一個像素），一條身體要比對的段數少一半以上 */
  const thin = D => { const n = D.length; if (n < 4) return D; const o = [D[0]]; let i = 0; while (i < n - 1) { let j = i + 1; for (; j + 1 < n; j++) { const a = D[i], b = D[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy; let ok = l2 > 0; for (let k = i + 1; ok && k <= j; k++) { const p = D[k], t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, ex = p[0] - a[0] - dx * t, ey = p[1] - a[1] - dy * t, er = p[2] - a[2] - (b[2] - a[2]) * t; ok = t >= 0 && t <= 1 && ex * ex + ey * ey < 0.04 && er * er < 0.03; } if (!ok) break; } o.push(D[j]); i = j; } return o; };
  const line = (P, K, X, Y, A, B) => { const n = P.length - 1; for (let k = 0; k <= K; k++) { const t = k / K * n, i = Math.min(n - 1, FL(t)), u = t - i, a = P[i], b = P[i + 1]; A[k] = X(a[0] + (b[0] - a[0]) * u); B[k] = Y(a[1] + (b[1] - a[1]) * u); } };
  let WN = 0, FX = null, FY = null, GX = null, GY = null;
  function painter(w, h, ox, oy, z, buf) {
    const C = buf || new Uint32Array(w * h), bb = [w, h, 0, 0], X = v => ox + v * z, Y = v => oy + v * z, gr = (a, b, c, d) => { if (a < bb[0]) bb[0] = Math.max(0, a); if (b < bb[1]) bb[1] = Math.max(0, b); if (c > bb[2]) bb[2] = Math.min(w, c); if (d > bb[3]) bb[3] = Math.min(h, d); };
    const tone = (M, l, i, j) => { const n = M.p.length, k = FL(l * n + BAY[(j & 3) * 4 + (i & 3)] * M.dt); return M.p[k < 0 ? 0 : k >= n ? n - 1 : k]; }, set = (i, j, v) => { if (i >= 0 && j >= 0 && i < w && j < h) { C[j * w + i] = v; gr(i, j, i + 1, j + 1); } };
    const g = { C, w, h, bb, z, ox, oy,
      /* 平塗的細節：眼睛、裂紋、牙縫 */
      d(x, y, c) { set(FL(X(x)), FL(Y(y)), pk(c)); return g; }, r(x, y, W, H, c) { const v = pk(c), a = R(X(x)), b = R(Y(y)), m = Math.max(1, R(W * z)), n = Math.max(1, R(H * z)); for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) set(a + i, b + j, v); return g; },
      l(x0, y0, x1, y1, c, t) { const v = pk(c), a = X(x0), b = Y(y0), e = X(x1), f = Y(y1), n = Math.max(1, R(Math.max(Math.abs(e - a), Math.abs(f - b)))), k = Math.max(1, R((t || 1) * z)); for (let i = 0; i <= n; i++) { const x = R(a + (e - a) * i / n - (k - 1) / 2), y = R(b + (f - b) * i / n - (k - 1) / 2); for (let m = 0; m < k; m++) for (let q = 0; q < k; q++) set(x + q, y + m, v); } return g; },
      e(cx, cy, rx, ry, c) { const v = pk(c), a = X(cx), b = Y(cy), m = rx * z, n = ry * z; for (let j = FL(b - n); j <= b + n; j++) for (let i = FL(a - m); i <= a + m; i++) { const u = (i + 0.5 - a) / m, q = (j + 0.5 - b) / n; if (u * u + q * q <= 1) set(i, j, v); } return g; },
      /* 一條粗細會變的身體。o：sc 鱗片大小、belly 腹甲材質、bs 腹在哪一側（1 右手邊）、bw 腹甲從哪裡開始（-1…1）、bp 腹甲一節多長、mark(s,v,len) 花紋、tex 'scale'／'ring'／'facet'／'band'、s0 紋理位移、amb／gain 明暗、spec 亮斑 */
      tube(P, M, o) {
        o = o || {}; pool(w * h); rows(h); let x0 = w, y0 = h, x1 = 0, y1 = 0, D = P.map(p => [X(p[0]), Y(p[1]), Math.max(0.6, p[2] * z)]); for (const p of D) { x0 = Math.min(x0, FL(p[0] - p[2] - 1)); y0 = Math.min(y0, FL(p[1] - p[2] - 1)); x1 = Math.max(x1, Math.ceil(p[0] + p[2] + 1)); y1 = Math.max(y1, Math.ceil(p[1] + p[2] + 1)); } x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w, x1); y1 = Math.min(h, y1); if (x1 <= x0 || y1 <= y0) return g; for (let j = y0; j < y1; j++) { Q.fill(9, j * w + x0, j * w + x1); RA[j] = x1; RB[j] = x0; }
        D = thin(D); const N = D.length, LS = [0], UX = [], UY = []; let len = 0;
        /* 每一點離哪一段最近（以粗細為單位）；每一列只看這一段掃得到的範圍 */
        for (let k = 1; k < N; k++) { const a = D[k - 1], b = D[k], ax = a[0], ay = a[1], ar = a[2], dr = b[2] - ar, dx = b[0] - ax, dy = b[1] - ay, l2 = dx * dx + dy * dy, l = Math.sqrt(l2), iv = l2 ? 1 / l2 : 0, m = Math.max(ar, b[2]) + 1, bx0 = Math.min(ax, b[0]) - m, bx1 = Math.max(ax, b[0]) + m, j0 = Math.max(y0, FL(Math.min(ay, b[1]) - m)), j1 = Math.min(y1, Math.ceil(Math.max(ay, b[1]) + m)), st = Math.abs(dy) > 0.01 ? m * l / Math.abs(dy) : 1e9, sl = Math.abs(dy) > 0.01 ? dx / dy : 0; UX.push(l ? dx / l : 1); UY.push(l ? dy / l : 0);
          for (let j = j0; j < j1; j++) { const py = j + 0.5 - ay, mid = ax + sl * py, i0 = Math.max(x0, FL(Math.max(bx0, mid - st))), i1 = Math.min(x1, Math.ceil(Math.min(bx1, mid + st))); if (i1 <= i0) continue; if (i0 < RA[j]) RA[j] = i0; if (i1 > RB[j]) RB[j] = i1;
            for (let i = i0, id = j * w + i0; i < i1; i++, id++) { const px = i + 0.5 - ax; let t = (px * dx + py * dy) * iv; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - dx * t, ey = py - dy * t, r = ar + dr * t, q = (ex * ex + ey * ey) / (r * r); if (q <= 1 && q < Q[id]) { Q[id] = q; TT[id] = t; SG[id] = dx * ey - dy * ex >= 0 ? k : -k; } } } len += l; LS.push(len); }
        /* 節點的方向取前後兩段的平均，段與段之間才不會有折痕；急轉彎與兩端照圓頭算 */
        const AX = [0], AY = [0], BX = [], BY = [], RD = [1]; for (let k = 1; k < N; k++) { const x = UX[k - 1], y = UY[k - 1], c = k < N - 1 ? x * UX[k] + y * UY[k] : -1; if (k === 1) { AX.push(x); AY.push(y); } if (c > 0.5) { const u = x + UX[k], v = y + UY[k], q = Math.sqrt(u * u + v * v); BX[k] = u / q; BY[k] = v / q; RD.push(0); AX.push(u / q); AY.push(v / q); } else { BX[k] = x; BY[k] = y; RD.push(1); if (k < N - 1) { AX.push(UX[k]); AY.push(UY[k]); } } }
        const amb = o.amb === undefined ? (M.amb === undefined ? 0.17 : M.amb) : o.amb, gain = o.gain === undefined ? 0.7 : o.gain, cs = (o.sc || 0) * z, s0 = (o.s0 || 0) * z, tn = o.tex || (cs >= 2.4 ? 'scale' : ''), tex = tn === 'scale' ? 1 : tn === 'ring' ? 2 : tn === 'band' ? 3 : tn === 'feather' ? 4 : tn === 'facet' ? 5 : 0, bs = o.bs || 1, bw = o.bw === undefined ? 0.3 : o.bw, bp = Math.max(2.4, (o.bp || 4) * z), dr = o.dir || 1, rp = Math.max(2, (o.rp || 3) * z), lum = o.lum || 0, bel = o.belly, mark = o.mark, spec = o.spec, grad = o.grad, LZ = len / z;
        for (let j = y0; j < y1; j++) for (let i = RA[j], e = RB[j], id = j * w + i; i < e; i++, id++) { const q2 = Q[id]; if (q2 > 1) continue; const sg = SG[id], k = sg < 0 ? -sg : sg, t = TT[id], a = D[k - 1], b = D[k], q = Math.sqrt(q2), v = sg < 0 ? -q : q, r = a[2] + (b[2] - a[2]) * t, s = LS[k - 1] + (LS[k] - LS[k - 1]) * t + s0; let nx, ny;
          if (t === 0 && RD[k - 1]) { nx = (i + 0.5 - a[0]) / r; ny = (j + 0.5 - a[1]) / r; } else if (t === 1 && RD[k]) { nx = (i + 0.5 - b[0]) / r; ny = (j + 0.5 - b[1]) / r; } else { nx = -(AY[k] + (BY[k] - AY[k]) * t) * v; ny = (AX[k] + (BX[k] - AX[k]) * t) * v; }
          const nz = Math.sqrt(1 - q2), dif = nx * L[0] + ny * L[1] + nz * L[2], sd = v * bs; let l = amb + gain * dif, m = M;
          if (bel && sd > bw && r > 1.6) { m = bel; const u = (sd - bw) / (1 - bw), n = (s + u * bp * 0.5) / bp, f = (n - FL(n)) * bp; l = amb + 0.14 + gain * dif * 0.9; if (f < 1) l -= 0.3; else if (f < 2) l += 0.13; if (sd - bw < 1.2 / r) l -= 0.26; }
          else { if (tex === 1) { if (r > 3) l += scale(dr * s / cs, ASN[(v + 1) * 512 + 0.5 | 0] * r / (cs * 0.92), cs, l); }
            else if (tex === 5) { l = (nx * 0.5 + ny * 0.86 < 0 ? 0.74 : 0.28) + dif * 0.2; if (q * r < 0.7) l += 0.2; }
            else if (tex === 4) { const n = (s + q * r * 1.5) / (3 * z); l = (ny + nx * 0.4 < 0 ? 0.6 : 0.36) + lum; if (q * r < 0.75) l += 0.24; else if (n - FL(n) < 0.34) l -= 0.13; if (q > 0.72) l -= 0.08; }
            else if (tex === 2) { const n = (s + v * r * 0.35) / rp, f = (n - FL(n)) * rp; if (f < 1) l -= 0.26; else if (f < 2) l += 0.1; }
            else if (tex === 3) { const n = s / rp, f = (n - FL(n)) * rp; if (f < 1) l -= 0.3; else l += 0.18 * (1 - f / rp) - 0.06; }
            if (mark) { const n = mark(s / z, v, LZ, i, j); if (n) { if (n.p) { m = n; if (n.glow) l = Math.max(l, 0.62 + 0.3 * nz); else l *= 0.86; } else l += n; } } }
          if (spec) { const n = nx * -0.25 + ny * -0.41 + nz * 0.877; if (n > 0.93) l += spec * (n - 0.93) / 0.07; } if (grad) l += grad(s / z, LZ, v);
          C[id] = m.rim !== null && q > 1 - 1.5 / r && r > 2.4 && nx * RM[0] + ny * RM[1] > 0.72 ? m.rim : tone(m, l, i, j); } gr(x0, y0, x1, y1); return g;
      },
      blob(cx, cy, rx, ry, a, M, o) {                        // 橢圓的肌肉；sc 有給就長鱗片
        o = o || {}; const m = X(cx), n = Y(cy), A = rx * z, B = ry * z, cs = (o.sc || 0) * z, ca = Math.cos(a), sa = Math.sin(a), e = Math.max(A, B) + 1, amb = o.amb === undefined ? (M.amb === undefined ? 0.17 : M.amb) : o.amb, gain = o.gain === undefined ? 0.7 : o.gain; const i0 = Math.max(0, FL(m - e)), i1 = Math.min(w, Math.ceil(m + e)), j0 = Math.max(0, FL(n - e)), j1 = Math.min(h, Math.ceil(n + e));
        for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const dx = i + 0.5 - m, dy = j + 0.5 - n, u = (dx * ca + dy * sa) / A, v = (-dx * sa + dy * ca) / B, q = u * u + v * v; if (q > 1 || (o.cut && o.cut(u, v))) continue; const nz = Math.sqrt(1 - q), nx = u * ca - v * sa, ny = u * sa + v * ca; let l = amb + gain * (nx * L[0] + ny * L[1] + nz * L[2]); if (cs >= 2.4) l += scale(ASN[(u + 1) * 512 + 0.5 | 0] * A / cs, ASN[(v + 1) * 512 + 0.5 | 0] * B / (cs * 0.92), cs, l); C[j * w + i] = M.rim !== null && q > 0.8 && nx * RM[0] + ny * RM[1] > 0.78 * Math.sqrt(q) ? M.rim : tone(M, l, i, j); } gr(i0, j0, i1, j1); return g;
      },
      /* 骨板：邊緣有斜面；o.l 中間多亮、o.b 斜面多寬 */
      poly(P, M, o) {
        o = o || {}; const D = P.map(p => [X(p[0]), Y(p[1])]), n = D.length, bv = (o.b || 3) * z, base = o.l === undefined ? 0.55 : o.l; let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9, ar = 0; D.forEach((p, i) => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); const q = D[(i + 1) % n]; ar += p[0] * q[1] - q[0] * p[1]; }); const sg = ar > 0 ? 1 : -1; y0 = Math.max(0, FL(y0)); y1 = Math.min(h - 1, Math.ceil(y1)); x0 = Math.max(0, FL(x0)); x1 = Math.min(w - 1, Math.ceil(x1));
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const px = i + 0.5, py = j + 0.5; let ins = false, bd = 1e9, bx = 0, by = 0; for (let k = 0, m = n - 1; k < n; m = k++) { const a = D[m], b = D[k]; if ((a[1] > py) !== (b[1] > py) && px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1; let t = ((px - a[0]) * dx + (py - a[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = hyp(px - a[0] - dx * t, py - a[1] - dy * t); if (d < bd) { bd = d; const l = Math.sqrt(l2); bx = dy / l * sg; by = -dx / l * sg; } } if (!ins && bd > 0.45) continue; let l = base; if (bd < bv) l += (1 - bd / bv) * (bx * -0.5 + by * -0.85) * 0.42; if (o.g) l += (px - (x0 + x1) / 2) / (x1 - x0 + 1) * o.g[0] + (py - (y0 + y1) / 2) / (y1 - y0 + 1) * o.g[1]; C[j * w + i] = tone(M, l, i, j); } gr(x0, y0, x1 + 1, y1 + 1); return g;
      },
      /* 一根刺：a 方向、len 長、wd 根部寬、c 彎多少（弧度） */
      spike(x, y, a, len, wd, M, c, o) { const P = [], n = Math.max(4, R(len * z / 2)); let u = x, v = y, t = a - (c || 0) * 0.5; for (let i = 0; i <= n; i++) { const k = i / n; P.push([u, v, Math.max(0.32, wd * 0.5 * (1 - k * 0.94))]); t = a + (c || 0) * (k - 0.5); u += Math.cos(t) * len / n; v += Math.sin(t) * len / n; } return g.tube(P, M, Object.assign({ tex: 'facet' }, o)); },
      /* 一根羽毛：中間一條羽軸、兩邊斜斜的羽枝；tip 是羽尖的顏色 */
      feather(x, y, a, len, wd, M, tip, c, lum) { const P = []; let u = x, v = y, t = a - (c || 0) * 0.5; for (let i = 0; i <= 10; i++) { const k = i / 10; P.push([u, v, Math.max(0.5, wd * (k < 0.16 ? 0.4 + k * 3.4 : k < 0.72 ? 0.95 + (k - 0.16) * 0.1 : (1 - k) / 0.28 * 0.92 + 0.06))]); t = a + (c || 0) * (k - 0.5); u += Math.cos(t) * len / 10; v += Math.sin(t) * len / 10; } return g.tube(P, M, { tex: 'feather', lum, mark: tip ? (s, v, L) => s > L * (0.76 - Math.abs(v) * 0.12) ? tip : 0 : null }); },
      /* 皮膜：在兩條線 F、G 之間撐開。o.sag 邊緣往內凹多少、l0／l1 根部與邊緣的亮度、fold 皺褶、vein 血管材質 */
      web(F, G, M, o) {
        o = o || {}; const sag = o.sag === undefined ? 0.2 : o.sag, l0 = o.l0 === undefined ? 0.26 : o.l0, l1 = o.l1 === undefined ? 0.62 : o.l1, fold = o.fold === undefined ? 0.16 : o.fold, sd = o.sd || 0, vk = o.vk === undefined ? -0.14 : o.vk, f0 = F[0], f1 = F[F.length - 1], g0 = G[0], g1 = G[G.length - 1], nu = Math.max(4, R(Math.max(hyp(f1[0] - g1[0], f1[1] - g1[1]), hyp(f0[0] - g0[0], f0[1] - g0[1])) * z * 1.7)), nv = Math.max(4, R(Math.max(hyp(f1[0] - f0[0], f1[1] - f0[1]), hyp(g1[0] - g0[0], g1[1] - g0[1])) * z * 1.7)), K = nv * 2;
        if (K >= WN) { WN = K + 64; FX = new Float32Array(WN); FY = new Float32Array(WN); GX = new Float32Array(WN); GY = new Float32Array(WN); } line(F, K, X, Y, FX, FY); line(G, K, X, Y, GX, GY); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = 0; k <= K; k++) { x0 = Math.min(x0, FX[k], GX[k]); x1 = Math.max(x1, FX[k], GX[k]); y0 = Math.min(y0, FY[k], GY[k]); y1 = Math.max(y1, FY[k], GY[k]); }
        const wide = k => Math.abs(GX[k] - FX[k]) + Math.abs(GY[k] - FY[k]), v1 = 1.275 / nu, v2 = 1.02 / nu;
        for (let n = 0; n <= nv; n++) { const t = n / nv, lt = l0 + (l1 - l0) * t * t + (t > 0.94 ? 0.12 : 0) - 0.04, vn = t > 0.3 && t < 0.92 ? 0.5 + 0.16 * Math.sin(t * 6 + sd) : 9, br = t > 0.52 && t < 0.86 ? 0.24 + 0.1 * Math.sin(t * 9 + sd * 2) : 9, mu = Math.min(nu, Math.max(4, Math.ceil(Math.max(wide(R(t * K)), wide(R(t * (1 - sag) * K))) * 1.7)));   // 越靠近根部越窄，取樣跟著變少
          for (let m = 0; m <= mu; m++) { const u = m / mu, sn = SNP[u * 256 + 0.5 | 0], k = t * (1 - sag * sn) * K + 0.5 | 0, i = FL(FX[k] + (GX[k] - FX[k]) * u), j = FL(FY[k] + (GY[k] - FY[k]) * u); if (i < 0 || j < 0 || i >= w || j >= h) continue; let l = lt + (u < 0.5 ? 1 : -0.55) * fold * (1 - sn) + sn * 0.08; if (Math.abs(u - vn) < v1 || Math.abs(u - br) < v2 || Math.abs(u - 1 + br) < v2) l += vk; C[j * w + i] = tone(M, l, i, j); } } gr(FL(x0), FL(y0), FL(x1) + 1, FL(y1) + 1); return g;
      },
      /* 垂下來的布：T 上緣、B 下襬（都由左到右）。o：n 幾道摺、ph 摺的位置、tw 往下時摺歪多少、amp 摺多深、l 亮度、sd 左右明暗差、hem [材質, 佔幾成] 滾邊、tear 破爛程度、bow 中間往外鼓多少、mark(u,t) 花紋 */
      drape(T, B, M, o) {
        o = o || {}; const at = (P, u) => { const n = P.length - 1, i = Math.min(n - 1, FL(u * n)), k = u * n - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k]; }, span = P => { let s = 0; for (let i = 1; i < P.length; i++) s += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
        const n = o.n === undefined ? 4 : o.n, ph = o.ph || 0, tw = o.tw || 0, amp = o.amp === undefined ? 0.2 : o.amp, base = o.l === undefined ? 0.46 : o.l, sd = o.sd === undefined ? 0.26 : o.sd, tear = o.tear || 0, bow = o.bow || 0, nu = Math.max(4, Math.ceil(Math.max(span(T), span(B)) * z * 1.6)), ln = Math.max(...[0, 0.5, 1].map(u => { const a = at(T, u), b = at(B, u); return hyp(b[0] - a[0], b[1] - a[1]); })), nv = Math.max(4, Math.ceil(ln * z * 1.6));
        for (let m = 0; m <= nu; m++) { const u = m / nu, a = at(T, u), b = at(B, u), cut = 1 - tear * (0.5 + 0.5 * Math.sin(u * 23 + ph * 7) * Math.sin(u * 9.7 + 2 + ph * 3)) - (tear ? hash(FL(u * nu / 2.2), 7 + FL(ph * 9)) * tear * 0.5 : 0);
          for (let k = 0; k <= nv; k++) { const t = k / nv; if (t > cut) break; const bw = bow * Math.sin(t * Math.PI * 0.9) * (u - 0.5) * 2, i = FL(X(a[0] + (b[0] - a[0]) * t + bw)), j = FL(Y(a[1] + (b[1] - a[1]) * t)); if (i < 0 || j < 0 || i >= w || j >= h) continue; const f = Math.sin((u * n + ph + tw * t) * 6.2832); let l = base + amp * (0.3 + 0.7 * t) * (f > 0 ? f : f * 1.15) + (0.5 - u) * sd - 0.07 * t, mt = M; if (o.hem && t > (1 - o.hem[1]) * Math.min(1, cut + 0.02)) { mt = o.hem[0]; l += 0.08; } if (o.mark) { const q = o.mark(u, t, f); if (q) { if (q.p) mt = q; else l += q; } } C[j * w + i] = tone(mt, l, i, j); gr(i, j, i + 1, j + 1); } }
        return g;
      },
      /* 一條火舌：根部白熱、往尖端變暗變細；P 是走向，粗細照給的 */
      flame(P, M, o) { return g.tube(P, M, Object.assign({ amb: 1.02, gain: 0.12, grad: (s, L, v) => -0.78 * Math.pow(s / L, 0.9) - Math.abs(v) * 0.2 }, o)); },
      /* 石頭、樹皮的斑駁：這個部位裡屬於材質 M 的點，一塊一塊地亮一階或暗一階；k 是佔多少、sx／sy 一塊多大 */
      rough(M, k, sx, sy, sd) { const P = M.p, n = P.length, th = 0.5 - k / 2, vn = (x, y) => { const i = FL(x), j = FL(y), u = x - i, v = y - j, s = a => a * a * (3 - 2 * a), p = s(u), q = s(v), G = (a, b) => grain(a + sd * 31, b + sd * 17); return (G(i, j) * (1 - p) + G(i + 1, j) * p) * (1 - q) + (G(i, j + 1) * (1 - p) + G(i + 1, j + 1) * p) * q; }; for (let j = bb[1]; j < bb[3]; j++) for (let i = bb[0]; i < bb[2]; i++) { const id = j * w + i, c = C[id]; if (!c) continue; const a = P.indexOf(c); if (a < 0) continue; const q = vn((i - ox) / (sx * z) + 40, (j - oy) / (sy * z) + 40); if (q > 1 - th) C[id] = P[Math.min(n - 1, a + 1)]; else if (q < th) C[id] = P[Math.max(0, a - 1)]; } return g; },
      cut(x, y, W, H) { const a = R(X(x)), b = R(Y(y)); for (let j = Math.max(0, b); j < Math.min(h, b + R(H * z)); j++) for (let i = Math.max(0, a); i < Math.min(w, a + R(W * z)); i++) C[j * w + i] = 0; return g; }
    }; return g;
  }
  /* 描邊：緊貼在外面的一圈。soft：疊在自己身上的輪廓只壓暗、不畫黑線（under 是底下那張圖）；soft 給 2 就連暗也不壓 */
  const edge = (C, w, h, b, ln, under, soft) => { const x0 = Math.max(1, b[0] - 1), y0 = Math.max(1, b[1] - 1), x1 = Math.min(w - 1, b[2] + 1), y1 = Math.min(h - 1, b[3] + 1), A = []; for (let j = y0; j < y1; j++) for (let i = x0, k = j * w + x0; i < x1; i++, k++) if (!C[k] && (C[k - 1] || C[k + 1] || C[k - w] || C[k + w])) A.push(k); for (const k of A) if (under && under[k]) { if (soft !== 2) under[k] = dim(under[k], 128); } else C[k] = ln; };
  const wipe = (w, h, b) => { for (let j = Math.max(0, b[1] - 2), a = Math.max(0, b[0] - 2), e = Math.min(w, b[2] + 2); j < Math.min(h, b[3] + 2); j++) CB.fill(0, j * w + a, j * w + e); };
  /* 同一個樣子會重複出現的大零件（翅膀）：畫一次留著，之後直接蓋上去；只留最近用過的幾十張 */
  const KEEP = new Map(), piece = (key, z, box, fn, ln) => {
    let v = KEEP.get(key); if (v) { KEEP.delete(key); KEEP.set(key, v); return v; } const n = R(box * 2 * z), m = n >> 1; pool(n * n); const g = painter(n, n, m, m, z, CB), b = g.bb; fn(g); if (b[2] <= b[0]) return null; edge(CB, n, n, b, ln);
    const x0 = Math.max(0, b[0] - 1), y0 = Math.max(0, b[1] - 1), x1 = Math.min(n, b[2] + 1), y1 = Math.min(n, b[3] + 1), W = x1 - x0, H = y1 - y0, C = new Uint32Array(W * H); for (let j = 0; j < H; j++) C.set(CB.subarray((y0 + j) * n + x0, (y0 + j) * n + x1), j * W); wipe(n, n, b); v = { x: x0 - m, y: y0 - m, W, H, C }; KEEP.set(key, v); if (KEEP.size > 80) KEEP.delete(KEEP.keys().next().value); return v;
  };
  /* 疊成一格：每一層先描邊，蓋上去的時候在底下那層壓出一道陰影。
     part 的選項：erase 把畫到的地方擦掉、line 輪廓色、noLine／soft 輪廓畫法、flat 不壓陰影、alpha 透明；key＋at＋box 是可以重複使用的零件（以 at 為原點來畫，box 是它伸得到多遠） */
  let LATER = null;
  function sprite(W, H, build, keep) {
    const z = ds(), w = R(W * z), h = R(H * z), ox = w >> 1, oy = h - 5, O = new Uint32Array(w * h), meta = {}, out = mk(1, 1), U = [ox - 1, oy, ox + 1], o1 = w + 1, o2 = 2 * w + 1, o3 = 2 * w, o4 = 3 * w + 2;
    const part = (fn, o) => { o = o || {}; const ln = pk(o.line || '#15101c'), al = o.alpha; let b;
      if (o.key) { const v = piece(o.key + '@' + z.toFixed(3), z, o.box, fn, ln); if (!v) return; pool(w * h); const x = R(ox + o.at[0] * z) + v.x, y = R(oy + o.at[1] * z) + v.y, a = Math.max(0, -x), e = Math.min(v.W, w - x), t = Math.max(0, -y), u = Math.min(v.H, h - y); if (e <= a || u <= t) return; for (let j = t; j < u; j++) CB.set(v.C.subarray(j * v.W + a, j * v.W + e), (y + j) * w + x + a); b = [x + a, y + t, x + e, y + u]; }
      else { pool(w * h); const g = painter(w, h, ox, oy, z, CB); fn(g); b = g.bb; if (b[2] <= b[0]) return; if (o.erase) { for (let j = b[1]; j < b[3]; j++) for (let k = j * w + b[0], e = j * w + b[2]; k < e; k++) if (CB[k]) O[k] = 0; return wipe(w, h, b); } if (!o.noLine) edge(CB, w, h, b, ln, o.soft ? O : null, o.soft); }
      U[0] = Math.min(U[0], b[0] - 1); U[1] = Math.min(U[1], b[1] - 1); U[2] = Math.max(U[2], b[2] + 1);
      const C = CB, x0 = Math.max(1, b[0] - 1), y0 = Math.max(1, b[1] - 1), x1 = Math.min(w - 1, b[2] + 1), y1 = Math.min(h - 1, b[3] + 1);
      if (!o.flat) for (let j = y0; j < Math.min(h - 3, y1 + 1); j++) for (let i = x0, k = j * w + x0; i < x1; i++, k++) { if (!C[k]) continue; let m = k + o1, v; if (!C[m] && (v = O[m]) && v !== ln) O[m] = dim(v, 180); if (!C[m = k + o2] && (v = O[m]) && v !== ln) O[m] = dim(v, 205); if (!C[m = k + o3] && (v = O[m]) && v !== ln) O[m] = dim(v, 205); if (i + 2 < w && !C[m = k + o4] && (v = O[m]) && v !== ln) O[m] = dim(v, 230); }
      for (let j = Math.max(0, y0 - 1); j < Math.min(h, y1 + 1); j++) for (let i = Math.max(0, x0 - 1), k = j * w + i; i < Math.min(w, x1 + 1); i++, k++) { const c = C[k]; if (!c) continue; if (!al) { O[k] = c; continue; } const d = O[k], q = s => R((c >> s & 255) * al + (d >> s & 255) * (1 - al)); O[k] = d ? (0xff000000 | q(16) << 16 | q(8) << 8 | q(0)) >>> 0 : (c & 0xffffff | R(255 * al) << 24) >>> 0; }
      wipe(w, h, b); };
    /* 四周的空白裁掉再存（左右對稱地裁、下緣不動，原點就不會跑掉），大型的龍一張能省三成記憶體；keep：照原尺寸，給以正中央為準的圖用 */
    const end = () => { const m = keep ? ox : Math.min(ox, Math.max(ox - U[0], U[2] - ox)), t = keep ? 0 : Math.max(0, U[1]); out.width = m * 2; out.height = h - t; out.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(O.buffer), w, h), m - ox, -t); if (z !== 1) for (const k in meta) meta[k] = Array.isArray(meta[k]) ? meta[k].map(v => Array.isArray(v) ? v.map(q => q * z) : v * z) : typeof meta[k] === 'number' ? meta[k] * z : meta[k]; }; out.meta = meta;
    if (LATER) { const q = LATER; build((fn, o) => q.push(() => part(fn, o)), meta); q.push(end); } else { build(part, meta); end(); } return out;
  }
  /* 預先準備時用：先不畫，把每個部位排成一串小工作還給呼叫的人，一點一點做，不會卡住一格畫面 */
  const later = fn => { const q = LATER = []; try { fn(); } finally { LATER = null; } return q; };
  /* 借給 pxboss.js 的畫筆用：在它那張圖上畫，之後仍由它描邊 */
  function onPen(q, fn) { const c = q.c, w = c.width, h = c.height; pool(w * h); const g = painter(w, h, q.ox, q.oy, q.z || 1, CB), b = g.bb; fn(g); if (b[2] <= b[0]) return q; const W = b[2] - b[0], H = b[3] - b[1], im = new ImageData(W, H), D = new Uint32Array(im.data.buffer), t = mk(W, H); for (let j = 0; j < H; j++) D.set(CB.subarray((b[1] + j) * w + b[0], (b[1] + j) * w + b[2]), j * W); wipe(w, h, b); t.getContext('2d').putImageData(im, 0, 0); c.getContext('2d').drawImage(t, b[0], b[1]); const k = c.bb; if (k) { k[0] = Math.min(k[0], b[0]); k[1] = Math.min(k[1], b[1]); k[2] = Math.max(k[2], b[2]); k[3] = Math.max(k[3], b[3]); } return q; }
  /* 每一格形狀都不同的東西（竄出去的長蛇）：直接算好貼到畫面 c 上；B 是它在畫面上的範圍 [左, 上, 右, 下] */
  let LV = null;
  function live(c, B, fn, ln) {
    const x = FL(B[0]), y = FL(B[1]), w = Math.ceil(B[2]) - x, h = Math.ceil(B[3]) - y; if (w < 3 || h < 3 || w * h > 4e5) return; pool(w * h); const g = painter(w, h, -x, -y, 1, CB), b = g.bb; fn(g); if (b[2] <= b[0]) return; if (ln) edge(CB, w, h, b, pk(ln));
    const x0 = Math.max(0, b[0] - 1), y0 = Math.max(0, b[1] - 1), W = Math.min(w, b[2] + 1) - x0, H = Math.min(h, b[3] + 1) - y0, im = new ImageData(W, H), D = new Uint32Array(im.data.buffer); for (let j = 0; j < H; j++) D.set(CB.subarray((y0 + j) * w + x0, (y0 + j) * w + x0 + W), j * W); wipe(w, h, b);
    if (!LV || LV.width < W || LV.height < H) LV = mk(Math.max(W, LV ? LV.width : 128), Math.max(H, LV ? LV.height : 128)); LV.getContext('2d').putImageData(im, 0, 0); c.drawImage(LV, 0, 0, W, H, x + x0, y + y0, W, H);
  }
  return { mat, far, bez, spline, frame, mirror, along, sprite, later, live, onPen, hash };
})();
