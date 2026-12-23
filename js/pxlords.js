'use strict';
/* ===== HADIS 彼世歸途 — 前三章首領的造型 =====
   姿勢表、手的位置、出招的節奏都沿用 pxboss.js，這裡只重畫身體：受光的甲片、布摺、毛髮、火焰。 */
(function () {
  const { small, mk } = PB.kit, { mat, far, bez, spline, frame, along, sprite, hash } = DGA, { M, F, joint, seg, strand, furry, cuff, weapon, lame, wob } = FIG, R = Math.round, FLAT = { flat: true, noLine: true };

  /* ================= 無頭騎士杜拉漢 ================= */
  const DI = mat(['#08060f', '#14101f', '#251e36', '#3a3054', '#574a78', '#7e70a4', '#b0a4ce', '#ece6fa'], { rim: '#2c8a50', fc: '#07060f' }), CAPE = mat(['#10020a', '#28040e', '#4a0a18', '#741424', '#a02632', '#c84a44', '#e87a5c'], {}), CIN = mat(['#080206', '#160408', '#28080e', '#3c0e16', '#54161c'], {}), DEAD = mat(['#1c2a20', '#3f5846', '#6e8866', '#a2b68a', '#d0deaa', '#eef2d0', '#ffffff'], { line: '#0c140e' }), HAIR = mat(['#06050a', '#120f1c', '#241e34', '#3a3050', '#5a4c74'], {});
  const greenLine = { line: '#0a3a1c', flat: true };
  /* 頸口的魂火：三條火舌往後飄 */
  function soul(part, x, y, f, k) {
    const w = wob(f), w2 = wob(f, 0.3); part(g => { for (const [dx, h, r, b] of [[-3.4, 12, 3.2, -8], [2.8, 13, 3, -3], [-0.4, 21, 5, -7]]) { const H = h * k + (dx < 0 ? w : w2) * 1.6; g.flame(bez([x + dx, y + 1], [x + dx * 1.1 + 2, y - H * 0.5], [x + dx + b + w * 1.5, y - H], 9, r, 0.5), F.green); } }, greenLine);
    part(g => { g.flame(bez([x, y + 1], [x + 1.4, y - 5 * k], [x - 1.6 + w2, y - 11 * k], 7, 2.8, 0.4), F.green, { amb: 1.12 }); for (let i = 0; i < 4; i++) { const u = ((f / 4 + i * 0.27) % 1); g.d(x - 3 - u * 7 + i * 1.7, y - 13 * k - u * 9, u < 0.5 ? '#b0ff9a' : '#4fd86a'); } }, FLAT);
  }
  /* 提在手上的頭：灰白的臉、垂下來的黑髮、亮著綠光的眼、咧開的嘴 */
  function deadHead(part, x, y, f) {
    const w = wob(f, 0.2); part(g => { g.tube(bez([x + 0.5, y - 8], [x - 7, y - 2], [x - 7 + w * 0.8, y + 12], 8, 3, 0.8), HAIR, { mark: strand(6) }); g.tube(bez([x + 2, y - 8], [x + 7, y - 3], [x + 6 + w * 0.5, y + 6], 8, 2.4, 0.7), HAIR, { mark: strand(6) }); });
    part(g => { g.blob(x + 0.8, y - 0.6, 5.4, 5.8, 0, DEAD, {}); g.blob(x + 1.6, y + 3.8, 3.8, 3, 0, DEAD, {}); });
    part(g => { g.r(x - 2.4, y - 1.8, 3, 2.4, '#0a160e'); g.r(x + 2.4, y - 1.8, 3, 2.4, '#0a160e'); g.r(x - 1.4, y - 1.2, 1.3, 1.3, '#a8ff90'); g.r(x + 3.2, y - 1.2, 1.3, 1.3, '#a8ff90'); g.l(x - 1.6, y + 4, x + 4.6, y + 3.4, '#0a160e', 1.8); for (let i = 0; i < 4; i++) g.d(x - 1 + i * 1.6, y + 3.4 - i * 0.15, '#fbfce6'); }, FLAT);
    part(g => { g.tube(bez([x - 4.4, y - 2], [x - 3, y - 8], [x + 5.6, y - 3.4], 8, 1.8, 0.8), HAIR, { mark: strand(5) }); }, { soft: 1 });
  }
  /* 上半身：站著與騎馬共用 */
  function knight(part, f, p, B, dx, dy, big) {
    const T = (x, y, r) => r === undefined ? [x + dx, y + B + dy] : [x + dx, y + B + dy, r], hf = T(p.hf[0], p.hf[1]), hh = T(p.hh[0], p.hh[1]), k = big ? 1.1 : 1;
    const arm = (g, s, h, bend, m) => { const e = joint(s, h, bend, 0.5); g.tube(seg(s, e, 3.4, 3), m, {}); g.tube(seg(e, h, 3.6, 2.6), m, { tex: 'band', rp: 3.6 }); g.blob(e[0], e[1], 3.3, 3.1, 0, m, { gain: 0.95 }); g.spike(e[0], e[1], Math.atan2(e[1] - (s[1] + h[1]) / 2, e[0] - (s[0] + h[0]) / 2), 6, 3, m, 0.2); };
    /* 提頭的手 */
    part(g => arm(g, T(-9, -38), hh, 3.6, far(DI, 0.18))); if (!p.nh) deadHead(part, hh[0] - 1.6, hh[1] + 10, f); part(g => g.blob(hh[0], hh[1], 3, 2.8, 0, far(DI, 0.1), { gain: 0.95 }));
    /* 胸甲：左右兩大片，中間裂開透出綠光 */
    part(g => { g.tube([T(-0.5, -25, 7), T(-0.5, -29, 7.8), T(0, -34, 9.6), T(0, -39, 10.6), T(0, -43, 8.6)], DI, { gain: 0.72 }); });
    part(g => { g.poly([T(-9, -42.4), T(-0.4, -44), T(0.6, -36), T(-1.4, -30), T(-7.6, -32.4), T(-10, -37)], DI, { l: 0.6, b: 2.8, g: [-0.14, -0.2] }); }, { soft: 1 }); part(g => { g.poly([T(1.6, -44), T(9.6, -42.4), T(10.2, -37), T(7.6, -32.4), T(1.2, -29.6), T(2.8, -36)], DI, { l: 0.44, b: 2.6, g: [-0.1, -0.2] }); }, { soft: 1 });
    part(g => { g.poly([T(-6.8, -31.4), T(-1.4, -29), T(-1.2, -26), T(-6.4, -27.6)], DI, { l: 0.46, b: 1.4 }); g.poly([T(6.8, -31.4), T(1.4, -28.8), T(1.4, -26), T(6.6, -27.6)], DI, { l: 0.36, b: 1.4 }); }, { soft: 1 });
    part(g => { for (const [a, b, c, d, q, t] of [[0.4, -42.6, 1.6, -39.4, '#4fd86a', 1.4], [1.6, -39.4, 0.2, -36.4, '#b0ff9a', 2], [0.2, -36.4, 1.6, -33, '#d8ffc0', 2], [1.6, -33, -0.2, -29.6, '#4fd86a', 1.4], [0.2, -36.4, -3.4, -34.8, '#2a9a48', 1], [1.6, -39.4, 5, -40.4, '#2a9a48', 1], [1.6, -33, 4.4, -32, '#1e7a3a', 1]]) g.l(...T(a, b), ...T(c, d), q, t); }, FLAT);
    /* 腰帶、骷髏扣、一片片的裙甲 */
    part(g => { for (const [x, w, l, q] of [[-8.4, 5.8, 9.5, 0.4], [7.6, 5.6, 9.5, 0.32], [-4, 6.2, 10.5, 0.52], [3.4, 6.2, 10.5, 0.44], [-0.4, 5, 8.5, 0.6]]) g.poly([T(x - w / 2, -26), T(x + w / 2, -26), T(x + w / 2 + 0.8, -26 + l * 0.7), T(x + 0.2, -26 + l), T(x - w / 2 - 0.8, -26 + l * 0.7)], DI, { l: q, b: 1.8, g: [0, -0.16] }); });
    part(g => { g.tube([T(-8, -26.4, 1.8), T(0, -25.6, 2), T(8, -26.4, 1.8)], M.leather, {}); g.blob(...T(0, -25.4), 3.2, 3, 0, M.bone, {}); g.d(...T(-1.2, -25.6), '#120a10'); g.d(...T(1.2, -25.6), '#120a10'); g.l(...T(-0.8, -23.4), ...T(1, -23.4), '#120a10'); });
    /* 空的領口與魂火 */
    part(g => { g.tube([T(-6, -43.6, 2.6), T(0, -42.4, 3), T(6, -43.6, 2.6)], DI, { spec: 0.4 }); g.e(...T(0, -45.2), 5, 1.9, '#04140a'); g.e(...T(0, -45), 3.4, 1.1, '#1e8a3e'); }); soul(part, ...T(-0.2, -45), f, k);
    /* 肩甲：三層疊下來的弧形甲片，頂上長著骨刺 */
    const paul = (part, x, y, s, m, sp) => { part(g => { for (const [a, l, w, c] of sp) g.spike(x + Math.cos(a) * 3 * s, y + Math.sin(a) * 2 * s, a, l * s, w, M.bone, c); }); for (const [oy, r, l] of [[3.4, 4.8, 0.42], [1.4, 5.8, 0.52]]) part(g => g.poly(lame(x, y + oy * s, 0, r * s, -Math.PI, 0, 0.7).slice(0, 10).concat([[x + (r - 0.6) * s, y + (oy + 1.8) * s], [x, y + (oy + 2.8) * s], [x - (r - 0.6) * s, y + (oy + 1.8) * s]]), m, { l, b: 1.6, g: [-0.16, 0] })); part(g => { g.blob(x, y - 0.8 * s, 6.4 * s, 4.6 * s, 0, m, { gain: 0.95 }); }); };
    paul(part, ...T(-10.8, -41), 0.82, far(DI, 0.12), [[-1.9, 14, 3.6, -0.7], [-2.75, 10, 3, -0.5]]);
    return { hf, T, arm, paul };
  }
  const shoulder = (part, K) => { K.paul(part, ...K.T(11.2, -41), 0.96, DI, [[-1.2, 16, 4.2, 0.8], [-0.4, 12, 3.6, 0.5], [-2.1, 10, 3.2, -0.3]]); part(g => { g.r(...K.T(10.4, -43.4), 1.4, 2.6, '#6ae87e'); g.r(...K.T(9.6, -42.6), 3, 1, '#c8ffb4'); }, FLAT); };
  function foot(f, pose, p) {
    return sprite(120, 104, (part, meta) => {
      const run = pose === 'run', B = p.dn + (run ? f & 1 : f === 1 || f === 2 ? 0.6 : 0), wv = wob(f) * 2, st = run ? [-4, 0, 4, 0][f] : p.st, cp = p.cp;
      /* 破爛的披風：裡外兩層 */
      part(g => { g.drape([[-10, -43 + B], [-2, -45 + B], [7, -42 + B]], [[-26 - cp * 1.6, -5 + wv - cp * 1.2], [-12 - cp, -0.5 - wv * 0.6 - cp * 0.8], [4 - cp * 0.6, -3 + wv * 0.4]], CIN, { n: 5, ph: 0.2 + f * 0.05, tear: 0.16, l: 0.5 }); });
      part(g => { g.drape([[-12, -43 + B], [-7, -45.5 + B], [1, -44 + B]], [[-31 - cp * 1.9, -9 - wv - cp * 1.8], [-22 - cp * 1.4, -2 + wv * 0.7 - cp], [-10 - cp * 0.8, -3 - wv * 0.5]], CAPE, { n: 4, ph: 0.55 + f * 0.06, tw: 0.25, tear: 0.24, amp: 0.27, l: 0.46 }); });
      const leg = (g, x0, s, m) => { const hip = [x0, -21 + B], ft = [x0 + s * 1.6, -2.4], kn = joint(hip, ft, x0 < 0 ? -2 : -2.4, 0.48); g.tube(seg(hip, kn, 4.6, 3.6), m, {}); g.tube(seg(kn, [ft[0], ft[1] - 1], 3.7, 2.7), m, { tex: 'band', rp: 3.6 }); g.poly([[ft[0] - 3.4, ft[1] - 1.6], [ft[0] + 2, ft[1] - 2.6], [ft[0] + 7.4, ft[1] + 0.8], [ft[0] + 7, ft[1] + 2.4], [ft[0] - 3.6, ft[1] + 2.4]], m, { l: 0.5, b: 1.5 }); g.spike(kn[0] + 1.6, kn[1] - 0.6, -0.5, 6, 3.4, m, -0.4); g.blob(kn[0] + 0.6, kn[1], 3.6, 3.3, 0, m, { gain: 1 }); };
      part(g => leg(g, -4.6, -st, far(DI, 0.26))); part(g => leg(g, 3.6, st, DI));
      const K0 = knight(part, f, p, B, 0, 0); part(g => K0.arm(g, K0.T(9.4, -38), K0.hf, p.hf[0] < 4 ? 4.4 : -3.4, DI)); shoulder(part, K0);
      meta.hand = [p.hf[0], p.hf[1] + B]; meta.top = 60;
    });
  }
  /* 戰馬：黑馬、骨頭面甲、紅底金邊的馬衣，鬃毛、尾巴與蹄子燒著綠火 */
  const HM = mat(['#07050c', '#130e1e', '#221a34', '#35294e', '#4e3e6e', '#705e94', '#9e8ec0'], { rim: '#2c8a50', fc: '#07060f' }), GAIT = { stand: [[1.4, 10.5, 0, 24], [-3, 10.5, 0.6, 24]], gather: [[5, 8, 0, 17], [4, 10, 9, 20]], extend: [[8, 8, 15, 19], [-5, 10, -13, 20]] };
  function horse(part, f, run) {
    const seq = run ? ['gather', 'stand', 'extend', 'stand'] : ['stand', 'stand', 'stand', 'stand'], B = run ? (f === 0 ? -2 : f === 2 ? -1 : 0) : f === 1 || f === 2 ? 0.7 : 0, w = wob(f), w2 = wob(f, 0.35), pa = GAIT[seq[(f + 1) % 4]], pb = GAIT[seq[f]], nod = run ? w * 1.4 : w * 0.7, N = (x, y, r) => r === undefined ? [x, y + B + nod * (x / 30)] : [x, y + B + nod * (x / 30), r];
    const leg = (g, hx, hy, q, m) => { const k = [hx + q[0], hy + q[1]], ft = [hx + q[2], hy + q[3]]; g.tube(seg([hx - 0.6, hy - 5], k, 6.2, 3), m, {}); g.tube(seg(k, [ft[0] - 0.6, ft[1] - 3.4], 2.9, 1.9), m, {}); g.blob(k[0] + 0.4, k[1], 3, 2.8, 0, m, { gain: 0.95 }); g.poly([[ft[0] - 2.4, ft[1] - 4.4], [ft[0] + 2.2, ft[1] - 4.4], [ft[0] + 4.2, ft[1] + 1.6], [ft[0] - 3, ft[1] + 1.6]], M.bone, { l: m === HM ? 0.34 : 0.22, b: 1 }); };
    const sock = (g, hx, hy, q, k) => { const x = hx + q[2], y = hy + q[3]; for (const [dx, h, b, r] of [[-1.8, 10, -8, 1.7], [0.4, 7, -7, 1.5], [2.2, 6, -3, 1.3]]) g.flame(bez([x + dx, y - 2.4], [x + dx + 0.6, y - 2 - h * 0.6], [x + dx + b + (k & 1 ? w : w2) * 1.4 - (run ? 4 : 0), y - 2 - h], 7, r, 0.4), F.green, { amb: 0.84 }); };
    part(g => { for (const [y, l, up, r, q] of [[-40, 19, -2, 3.8, w], [-37, 23, 5, 4.2, w2], [-34, 20, 13, 3.6, -w], [-38, 15, 17, 3, -w2]]) g.flame(bez([-22, y + B], [-30, y - 6 + B + q], [-24 - l, y + up + B + q * 2.4], 10, r, 0.5), F.green); }, greenLine);                    // 火尾
    part(g => { leg(g, 13, -24 + B, pa[0], far(HM, 0.3)); leg(g, -17, -25 + B, pa[1], far(HM, 0.3)); }); part(g => { sock(g, 13, -24 + B, pa[0], 1); sock(g, -17, -25 + B, pa[1], 0); }, greenLine);
    part(g => { g.tube(spline([N(-18, -34, 10.5), N(-8, -32.5, 10.2), N(4, -31.5, 10.6), N(14, -34, 11), N(18, -40, 9.4)], 5), HM, {}); g.tube(spline([N(14, -38, 10), N(20, -47, 8), N(24, -55, 6.2), N(27, -60, 5)], 5), HM, {}); g.blob(...N(-16, -36), 9, 9, 0, HM, {}); g.blob(...N(15, -35), 8, 9, 0.2, HM, {}); });
    part(g => { g.l(...N(8, -40), ...N(6, -28), '#130e1e', 1); g.l(...N(-9, -40), ...N(-11, -29), '#130e1e', 1); g.l(...N(18, -44), ...N(22, -52), '#705e94', 1); g.l(...N(-20, -42), ...N(-12, -44), '#9e8ec0', 1); }, FLAT);
    /* 馬衣 */
    part(g => { g.drape([N(-14, -42), N(-4, -43.5), N(6, -42)], [N(-17, -23 + w * 0.6), N(-5, -20), N(8, -23 - w * 0.6)], CAPE, { n: 3, ph: 0.3, amp: 0.13, hem: [M.gold, 0.13], l: 0.46, tear: 0.03 }); }); part(g => { for (const [x, y] of [[-4, -35], [-4, -31], [-6.2, -33], [-1.8, -33]]) g.r(...N(x - 0.6, y), 1.7, 1.7, '#f0b83c'); g.d(...N(-3.7, -32.6), '#fff8d0'); }, FLAT);
    /* 胸前與頸側的甲片 */
    part(g => { for (const [x, y, r, l] of [[19.4, -33, 6.6, 0.36], [18.6, -37, 7, 0.44], [18.6, -41.4, 6.8, 0.52]]) g.poly([N(x - r * 1.1, y - 2.6), N(x + r * 0.7, y - 3.6), N(x + r, y + 0.6), N(x + r * 0.2, y + 5), N(x - r, y + 3)], DI, { l, b: 1.7, g: [-0.1, -0.12] }); g.spike(...N(25, -36.6), 0.15, 7, 3.4, M.bone, -0.6); });
    part(g => { for (let i = 0; i < 4; i++) { const u = i / 3, x = 17 + u * 7.6, y = -46.4 - u * 11; g.poly([N(x - 3.4, y - 2.6), N(x + 1.8, y - 3.6), N(x + 3.8, y + 1), N(x - 1.2, y + 2.6)], DI, { l: 0.44 + u * 0.1, b: 1.4 }); } });
    /* 頭：長臉、骨頭面甲、兩支角 */
    part(g => { g.spike(...N(23.4, -63), -1.75, 7, 3.4, HM, 0.2); g.tube(spline([N(25.6, -60, 5.6), N(29.4, -56.6, 4.8), N(33.4, -52, 3.4), N(36, -49, 3)], 5), HM, {}); g.tube([N(28, -53.4, 2.6), N(31, -49.6, 1.9), N(33.4, -47, 1.5)], HM, {}); });
    part(g => { g.spike(...N(25.4, -63.6), -1.15, 13, 4, M.bone, -1.4); g.spike(...N(28.6, -61.4), -0.95, 10, 3.4, M.bone, -1.1); g.poly([N(24, -64.6), N(28.4, -64), N(34, -56.6), N(37.4, -51), N(35.6, -49.4), N(31.4, -53.4), N(27, -56.8), N(24.4, -60)], M.bone, { l: 0.58, b: 1.6, g: [-0.1, 0.1] }); });
    part(g => { g.r(...N(28, -60), 3.4, 2.4, '#04140a'); g.r(...N(29.2, -59.6), 1.8, 1.5, '#b0ff9a'); g.l(...N(28, -60.6), ...N(23.6, -62.6 + w), '#4fd86a', 1); g.r(...N(35, -51), 1.4, 1.2, '#04140a'); g.l(...N(30.6, -48.8), ...N(35.6, -47.4), '#04140a', 1); g.l(...N(33, -48.6), ...N(9, -43), '#6c4428', 1); if (run && f % 2 === 0) { g.d(...N(39, -51), '#4fd86a'); g.d(...N(41, -53), '#1e8a3e'); } }, FLAT);
    /* 火鬃 */
    part(g => { for (let i = 0; i < 6; i++) { const u = i / 5, x = 24.6 - u * 11, y = -63 + u * 17, q = i & 1 ? w : w2; g.flame(bez(N(x, y), N(x - 6, y - 5 + q), N(x - 15 - (run ? 4 : 0) + q * 1.4, y - 4 + q * 1.6 + u * 4), 8, 2.5, 0.4), F.green, { amb: 0.8 + (i & 1) * 0.16 }); } }, greenLine);
    part(g => { leg(g, 15.6, -24 + B, pb[0], HM); leg(g, -14.6, -25 + B, pb[1], HM); }); part(g => { sock(g, 15.6, -24 + B, pb[0], 0); sock(g, -14.6, -25 + B, pb[1], 1); }, greenLine);
    return B;
  }
  function ride(f, p, run) {
    return sprite(150, 130, (part, meta) => {
      const wv = wob(f) * 2, B = horse(part, f, run), dx = -3, dy = -21 + B, b = p.dn * 0.5, cp = p.cp + (run ? 7 : 1), Q = (x, y) => [x + dx, y + b + dy];
      part(g => { g.drape([Q(-11, -43), Q(-5, -45.5), Q(3, -43)], [Q(-31 - cp, -17 - wv - cp), Q(-21 - cp * 0.8, -9 + wv * 0.7 - cp * 0.6), Q(-10 - cp * 0.4, -12 - wv * 0.5)], CAPE, { n: 4, ph: 0.55 + f * 0.06, tw: 0.25, tear: 0.24, amp: 0.27, l: 0.46 }); });
      const K0 = knight(part, f, p, b, dx, dy);
      part(g => { const hip = [3 + dx, -22 + dy], kn = [9.4 + dx, -12 + dy], ft = [6 + dx, 0.6 + dy]; g.tube(seg(hip, kn, 5, 3.9), DI, {}); g.tube(seg(kn, ft, 3.8, 2.8), DI, { tex: 'band', rp: 3.6 }); g.poly([[ft[0] - 3.2, ft[1] - 1.4], [ft[0] + 2, ft[1] - 2.2], [ft[0] + 7.4, ft[1] + 1], [ft[0] + 6.6, ft[1] + 2.8], [ft[0] - 3, ft[1] + 2.8]], DI, { l: 0.5, b: 1.5 }); g.spike(kn[0] + 1.6, kn[1] - 0.6, -0.5, 6, 3.4, DI, -0.4); g.blob(kn[0] + 0.4, kn[1], 3.7, 3.4, 0, DI, {}); }); part(g => { g.l(1.4 + dx, 3.8 + dy, 12.4 + dx, 3.8 + dy, '#cc8a26', 1.2); g.l(7 + dx, -10 + dy, 7 + dx, 3 + dy, '#6c4428', 1); }, FLAT);
      part(g => K0.arm(g, K0.T(9.4, -38), K0.hf, p.hf[0] < 4 ? 4.4 : -3.4, DI)); shoulder(part, K0); meta.hand = K0.hf; meta.top = 84;
    });
  }
  const HS = {}; let HEAD = null; const horseSpr = (f, stand) => HS[f + (stand ? 4 : 0)] || (HS[f + (stand ? 4 : 0)] = small(0.84, () => sprite(130, 100, part => { horse(part, f, !stand); }))()), headSpr = () => HEAD || (HEAD = small(1.1, () => sprite(40, 40, part => { const y = -(R(40 * PB.kit.ds()) / 2 - 5) / PB.kit.ds(); deadHead(part, 0, y, 0); }, true))());
  /* 巨劍：黑鐵寬刃、鋸齒的刃口、發光的符文溝、骨頭護手 */
  const SWORD = weapon(0.84, 26, 100, (part, T) => {
    part(g => { g.poly([T(-3.6, -8), T(-4.2, -20), T(-3.2, -22), T(-4, -34), T(-2.8, -36), T(-2.6, -41), T(0.4, -47.5), T(3, -40), T(3.6, -30), T(2.8, -28), T(3.9, -16), T(3.6, -8)], M.iron, { l: 0.5, b: 2.2, g: [-0.34, 0] }); }); part(g => { g.poly([T(-0.9, -9), T(-0.9, -36), T(0.1, -39), T(1.1, -36), T(1.1, -9)], M.black, { l: 0.3, b: 0.5 }); }, { soft: 1 });
    part(g => { for (let i = 0; i < 6; i++) { const y = -12 - i * 4.6; g.l(...T(0, y), ...T(i & 1 ? 0.9 : -0.6, y - 2.4), '#4fd86a', 1); g.d(...T(0, y - 1), '#f0ffe0'); } g.l(...T(-3.2, -21), ...T(-3.4, -10), '#d8d0ee', 0.8); }, FLAT);
    part(g => { g.tube([T(0, -7, 1.7), T(0, 8, 1.5)], M.leather, { tex: 'band', rp: 2.2 }); g.blob(...T(0, 9.6), 2.6, 2.4, 0, M.bone, {}); }); part(g => { g.tube([T(-9.5, -10.4, 0.8), T(-5, -7.8, 1.9), T(0, -7.2, 2.5), T(5, -7.8, 1.9), T(9.5, -10.4, 0.8)], M.bone, {}); g.d(...T(0, -7.2), '#4fd86a'); });
  }, DI);
  /* ================= 精靈女王 烏娜 ================= */
  const SILK = mat(['#4a5478', '#7886aa', '#a6b4d0', '#ccd8ea', '#e8f0f8', '#fafcff', '#ffffff'], { line: '#1c2038' }), DUSK = mat(['#3a2c68', '#6450a0', '#9480cc', '#bcace6', '#dcd0f6', '#f4eeff', '#ffffff'], { line: '#1a1238' }), FAIR = mat(['#8a4a3c', '#c07c60', '#e4ac88', '#f8d4b4', '#ffeada', '#fff8f0'], { line: '#3a1c20' });
  const QW = [{ m: mat(['#0c3c46', '#187078', '#2ea8a4', '#5cd6c2', '#9cf2d6', '#dcfff0', '#ffffff'], {}), line: '#0c3a42', ring: M.gold, silk: SILK, leaf: mat(['#0c3428', '#1a6048', '#2e946c', '#58c492', '#98eabc', '#dcfff0'], {}), dot: '#eafff8' }, { m: mat(['#1a0e48', '#3a2286', '#6844c2', '#9c74e6', '#ccaaf8', '#f2e2ff', '#ffffff'], {}), line: '#1c1048', ring: mat(['#5a1450', '#a02c80', '#e060b0', '#ff9cd4', '#ffdcf2'], {}), silk: DUSK, leaf: mat(['#1c0e44', '#3a2080', '#6440b8', '#9670e0', '#c8a6f8', '#f2e4ff'], {}), dot: '#fff0fc' }];
  /* 一片蝶翅：從翅根放射出去的翅脈、往外變深的顏色、鑲白點的波浪邊、一枚眼斑 */
  function fwing(part, rx, ry, sx, W, up, dy) {
    const sh = up ? [[-4, -20], [-13, -39], [-29, -52], [-45, -54], [-56, -46], [-57, -33], [-48, -19], [-33, -8], [-13, -1]] : [[-15, -2], [-32, 2], [-43, 11], [-41, 21], [-35, 27], [-37, 37], [-31, 45], [-25, 32], [-14, 22], [-4, 12]], O = spline(sh.map(v => [rx + v[0] * sx, ry + v[1] + dy * Math.abs(v[0]) / 50, 1]), 5), nv = up ? 9 : 8, ey = up ? [0.52, 0.66] : [0.42, 0.62], er = up ? 1 : 0.8;
    part(g => g.drape([[rx, ry], [rx, ry]], O, W.m, { n: 0, amp: 0, l: 0.99, sd: 0, mark: (u, t) => {
      const q = u * nv, fr = Math.abs(q - R(q)), d = Math.hypot((u - ey[0]) * 2.6 * t, t - ey[1]) / er; if (d < 0.035) return { p: W.m.p, h: W.m.h, dt: 0 } && 0.9; if (d < 0.08) return -0.9; if (d < 0.135) return W.ring; if (d < 0.165) return -0.8;
      const edge = 0.9 + 0.05 * Math.cos(q * TAU); if (t > edge) return fr > 0.36 && t > 0.92 && t < 0.975 ? 0.5 : -0.86; if (t > edge - 0.05) return -0.62; if (fr < 0.05 / Math.max(0.24, t)) return -0.26 - 0.5 * t; return -0.56 * Math.pow(t, 1.3) + (fr > 0.3 ? 0.07 : 0) + (t > 0.3 && t < 0.42 ? 0.05 : 0);
    } }), { line: W.line, flat: true, alpha: 0.95 });
  }
  function queen(f, ph, p) {
    return sprite(150, 136, (part, meta) => {
      const W = QW[ph], fs = [1, 0.84, 0.6, 0.84][f] * p.wg, s1 = wob(f), s2 = wob(f, 0.3), dy = [0, 3, 7, 3][f];
      fwing(part, 0, -48, -0.7 * fs, W, false, dy * 0.4); fwing(part, 0, -52, -0.76 * fs, W, true, dy); fwing(part, -2, -48, 0.94 * fs, W, false, dy * 0.4); fwing(part, -2, -52, fs, W, true, dy);
      /* 腰間飄起的薄紗 */
      part(g => { g.drape([[-6, -45], [-3, -44]], [[-34 + s1 * 3, -17 + s2 * 2], [-27 + s1 * 2, -8 - s2]], W.silk, { n: 2, amp: 0.12, l: 0.8, tw: 0.4 }); g.drape([[4, -44], [7, -45]], [[24 - s1 * 2, -9 + s2], [30 - s1 * 3, -18 - s2 * 2]], W.silk, { n: 2, amp: 0.12, l: 0.74, tw: 0.4 }); }, { line: W.line, flat: true, alpha: 0.7 });
      /* 垂到裙襬的金髮 */
      part(g => { g.tube(spline([[-2, -69, 5.6], [-8, -60, 6.2], [-12, -46, 6], [-13 + s1, -30, 5], [-15 + s1 * 1.6, -17, 3.4], [-20 + s1 * 2, -7, 0.8]], 6), M.blond, { mark: strand(7), gain: 0.62 }); g.tube(spline([[-6, -52, 3], [-7 + s2, -36, 3], [-7 + s2 * 1.6, -22, 2.4], [-11 + s2 * 2, -11, 0.7]], 6), M.blond, { mark: strand(5, 1), gain: 0.62 }); });
      /* 長裙：銀紗拖地，前襟繡著金色的藤蔓，外面覆著一圈花瓣 */
      part(g => g.drape([[-5.6, -45], [0.5, -46], [6.4, -45]], [[-20 + s1 * 1.4, -3.4], [-10 + s1, -0.4], [1, 0.6], [12 + s1, -0.4], [21 + s1 * 1.4, -4]], W.silk, { n: 6, ph: 0.15 + f * 0.05, tw: 0.12, amp: 0.2, l: 0.56, hem: [M.gold, 0.055], bow: 3 }));
      part(g => g.drape([[-2.4, -44], [3.6, -44]], [[-7 + s1, -1.6], [1.4 + s1 * 0.5, 0.8], [9.6 + s1, -1.6]], W.silk, { n: 2, ph: 0.4, amp: 0.08, l: 0.9, sd: 0.12, mark: (u, t) => { const c = 0.5 + Math.sin(t * 15) * 0.2, a = Math.abs(u - c); return a < 0.07 && t > 0.05 && t < 0.92 ? M.gold : t > 0.93 ? M.gold : 0; } }), { soft: 1 });
      part(g => { for (const [x0, x, l, q] of [[-4.6, -14, 24, 0.5], [5, 14.6, 24, 0.4], [-2.6, -7.6, 27, 0.62], [3.6, 8.8, 27, 0.52]]) g.poly([[x0 - 2.4, -45], [x0 + 2.4, -45], [x + 4.6, -45 + l * 0.62], [x + 0.6 + s1 * 0.7, -45 + l], [x - 4.2, -45 + l * 0.62]], W.leaf, { l: q, b: 1.7, g: [-0.1, -0.24] }); });
      part(g => { for (const [x, y] of [[-14, -23], [14.8, -23], [-7.4, -19.6], [9, -19.6]]) g.l(x, y, x * 0.56, -39, W.dot, 0.7); for (const [x, y] of [[-15, -9], [-6, -12], [16, -10], [11, -6], [-11, -4.6]]) if ((x + f) % 3) g.d(x, y, '#ffffff'); }, FLAT);
      const bh = p.bh, be = p.be, fh = p.fh, fe = p.fe, arm = (g, s, e, h) => { g.tube(seg(s, e, 2.3, 1.9), FAIR, {}); g.tube(seg(e, h, 1.9, 1.5), FAIR, {}); g.blob(h[0], h[1], 1.8, 1.7, 0, FAIR, {}); }, sleeve = (g, e, k, l) => g.drape([[e[0] - 2.4, e[1] - 1.6], [e[0] + 2.8, e[1] - 1.2]], [[e[0] - 6 * k, e[1] + 14 + s1], [e[0] - 1.6 * k, e[1] + 19 + s2], [e[0] + 3.6 * k, e[1] + 12]], W.silk, { n: 2, amp: 0.2, l, hem: [M.gold, 0.08], tw: 0.2 });
      part(g => { arm(g, [-6, -55], be, bh); sleeve(g, be, 1, 0.6); });
      /* 上身：綴金的馬甲、金頸環、綠寶石 */
      part(g => { g.tube([[0, -44, 5], [0, -48, 5.2], [0.4, -53, 6.4], [0.6, -56.6, 5.4]], W.silk, { gain: 0.6, amb: 0.34 }); g.tube([[1, -57, 2.4], [1.2, -61, 2.2]], FAIR, {}); }); part(g => { g.poly([[-3, -58.4], [5, -58.4], [1.4, -51.6]], FAIR, { l: 0.72, b: 0.8 }); g.poly([[-5.6, -52], [-1.4, -50], [-0.8, -44], [-5, -44.6]], W.leaf, { l: 0.56, b: 1 }); g.poly([[6.4, -52], [2.4, -50], [2, -44], [5.8, -44.6]], W.leaf, { l: 0.44, b: 1 }); }, { soft: 1 });
      part(g => { g.tube([[-5.8, -44.6, 1.1], [0.4, -43.6, 1.3], [6.4, -44.6, 1.1]], M.gold, {}); g.tube([[-2, -58.6, 0.9], [1.2, -57.6, 1.1], [4.4, -58.6, 0.9]], M.gold, {}); g.blob(0.6, -43.6, 2.1, 2.1, 0, W.leaf, { gain: 1.1 }); }, { soft: 1 });
      /* 臉、尖耳、頭髮：五官最後才點上去，不會被瀏海和冠的輪廓蓋掉 */
      part(g => { g.spike(-4.8, -64.6, -2.74, 9, 4, FAIR, 0.3); }); part(g => { g.blob(1, -64.8, 6.8, 6.8, 0, FAIR, { gain: 0.42, amb: 0.5 }); g.blob(2, -61, 4.2, 3.4, 0, FAIR, { gain: 0.42, amb: 0.5 }); }, { line: '#4a2430' });
      part(g => { g.tube(spline([[-5.4, -58, 1.4], [-7, -65, 2.6], [-4, -71.4, 3.2], [2, -73, 3], [8, -70, 2.4], [9, -64.6, 1.4]], 5), M.blond, { mark: strand(5) }); }, { flat: true, soft: 2, line: '#5a2c0c' }); part(g => { g.tube(spline([[8.8, -66, 1.8], [10.2, -57, 2.1], [9.4 + s2 * 0.5, -48, 1.8], [10.8 + s2, -40, 0.6]], 5), M.blond, { mark: strand(4, 1) }); }, { line: '#5a2c0c' });
      /* 鹿角金冠 */
      part(g => { const ant = (P, r) => g.tube(spline(P.map((q, i) => [q[0], q[1], r * (1 - i / P.length * 0.72)]), 4), M.gold, {}); ant([[-3, -74], [-7, -81], [-6.4, -89], [-9, -95]], 1.8); ant([[-6.4, -80], [-11, -83], [-14, -88.6]], 1.3); ant([[-6.6, -87], [-3.4, -90], [-3, -93.6]], 1.1); ant([[5, -75], [9, -81], [8.8, -89], [12, -95]], 1.8); ant([[8.6, -80.4], [13, -83], [16.4, -88.6]], 1.3); ant([[9, -87], [5.8, -90], [5.6, -93.6]], 1.1); }); part(g => { g.tube([[-6.6, -71.6, 1.1], [1, -74.4, 1.4], [8.8, -71.6, 1.1]], M.gold, {}); }, { flat: true, soft: 2, line: '#5a2c0c' });
      part(g => { g.r(-0.6, -66, 1.5, 3, '#14463a'); g.r(4.4, -66, 1.5, 3, '#14463a'); g.r(-0.6, -64.6, 1.5, 1.5, ph ? '#c070ff' : '#38c890'); g.r(4.4, -64.6, 1.5, 1.5, ph ? '#c070ff' : '#38c890'); g.d(-2, -61.6, '#f09a90'); g.d(7, -61.6, '#f09a90'); g.r(2.2, -60, 1.6, 1, '#c83c5c'); }, FLAT);
      part(g => { g.blob(1.4, -75, 2.2, 2.6, 0, W.leaf, { gain: 1.2 }); g.d(0.8, -76, '#ffffff'); }); part(g => { arm(g, [6.4, -55], fe, fh); sleeve(g, fe, -0.9, 0.7); });
      part(g => { for (let i = 0; i < 8; i++) { const x = -50 + i * 14 + (f * 3) % 5, y = -22 - ((f * 11 + i * 17) % 66); g.d(x, y, '#ffffff'); if ((i + f) % 3 === 0) { g.d(x - 1.5, y, W.dot); g.d(x + 1.5, y, W.dot); g.d(x, y - 1.5, W.dot); g.d(x, y + 1.5, W.dot); } } }, FLAT);
      meta.hand = fh;
    });
  }
  /* 月杖：白樺杖身纏著藤，頂端一彎新月托著光珠 */
  const STAFF = weapon(0.7, 36, 112, (part, T) => {
    part(g => { g.tube([T(0, -34, 1.6), T(0, 16, 1.4), T(0, 24, 0.7)], M.bone, { mark: (s, v) => Math.sin(s * 0.55 + v * 2) > 0.72 ? -0.26 : 0 }); }); part(g => { const P = []; for (let i = 0; i <= 22; i++) P.push(T(Math.sin(i * 0.62) * 2.1, -33 + i * 1.9, 0.8)); g.tube(P, QW[0].leaf, {}); for (const [x, y, a] of [[2.4, -22, -0.5], [-2.4, -12, -2.6], [2.4, -3, -0.4]]) g.spike(...T(x, y), a, 5, 2.6, QW[0].leaf); }, { soft: 1 });
    part(g => { const P = []; for (let i = 0; i <= 18; i++) { const a = 0.32 * Math.PI + i / 18 * -1.64 * Math.PI + Math.PI * 0.5, u = i / 18, r = 0.5 + 2.7 * Math.sin(u * Math.PI); P.push(T(Math.sin(a + 2.55) * 10, -43 - Math.cos(a + 2.55) * 10, r)); } g.tube(P, M.gold, {}); });
    part(g => { g.blob(...T(0, -44), 4.6, 4.6, 0, mat(['#4ab8c8', '#8ce4e4', '#c8fff0', '#ffffff'], { line: '#1a5a6a' }), { gain: 0.6, amb: 0.5 }); g.d(...T(-1.4, -45.6), '#ffffff'); }, { line: '#1a5a6a' }); part(g => { g.tube([T(-2.4, -33.6, 1), T(0, -32.8, 1.7), T(2.4, -33.6, 1)], M.gold, {}); });
  }, FAIR);

  /* ================= 貝武夫 ================= */
  const BEAR = mat(['#0e0806', '#241610', '#40291a', '#604028', '#86603e', '#ac8458', '#d2b084'], {}), RUDDY = mat(['#4a1c14', '#80402c', '#b06a48', '#d6966c', '#f0bf98', '#fce0c4', '#fff4e6'], { line: '#2a1210' }), SNOW = mat(['#4c5268', '#7e889c', '#aeb8c6', '#d4dce4', '#f0f4f6', '#ffffff'], { line: '#20222e' }), WRAP = mat(['#2e2018', '#5a4632', '#8a7252', '#b8a27a', '#dccba4'], {});
  function beowulf(f, pose, armed, p) {
    return sprite(130, 122, (part, meta) => {
      const run = pose === 'run' || pose === 'bash', leap = pose === 'leap', bash = pose === 'bash', B = p.dn + (run ? f & 1 : leap ? -1 : f === 1 || f === 2 ? 0.6 : 0), w = wob(f), st = run ? [-5, 0, 5, 0][f] : p.st, tk = leap ? 5 : 0, ln = p.ln, fly = leap || bash ? 8 : run ? 4 : 0, T = (x, y, r, k) => { const u = ln * (k === undefined ? 1 : k); return r === undefined ? [x + u, y + B] : [x + u, y + B, r]; };
      /* 熊皮披風：整張熊皮，毛一撮一撮的，下襬參差 */
      part(g => { g.drape([T(-13, -49), T(-4, -51), T(8, -48)], [[-27 - fly * 1.4, -13 - w - fly], [-17 - fly, -3 + w * 1.4 - fly * 0.6], [-5 - fly * 0.6, -6 - w - fly * 0.3], [3 - fly * 0.4, -9 + w]], BEAR, { n: 3, ph: 0.4 + f * 0.04, amp: 0.13, l: 0.44, tear: 0.17, bow: 4, mark: furry(15, 7) }); });
      const leg = (g, x0, s, m, m2, m3) => { const hip = [x0, -24 + B], ft = [x0 + s * 1.6, -2.4 - tk], kn = joint(hip, ft, -2.4 - (leap ? 3 : 0), 0.5); g.tube(seg(hip, kn, 5.2, 3.9), m, {}); g.tube(seg(kn, [ft[0], ft[1] - 1], 3.9, 3), m2, { tex: 'band', rp: 3 }); g.poly([[ft[0] - 3.6, ft[1] - 2.4], [ft[0] + 2.6, ft[1] - 2.8], [ft[0] + 7.4, ft[1] + 0.4], [ft[0] + 7.2, ft[1] + 2.4], [ft[0] - 3.8, ft[1] + 2.4]], m3, { l: 0.46, b: 1.4 }); cuff(g, kn, ft, 0.04, 0.26, 4.2, m3); };
      part(g => leg(g, -6, -st, far(M.leather, 0.3), far(WRAP, 0.3), far(M.leather, 0.4))); part(g => leg(g, 4.4, st, M.leather, WRAP, far(M.leather, 0.12)));
      const shield = (part, x, y, k) => { part(g => { g.blob(x, y, 11 * k, 12 * k, 0, M.steel, { gain: 0.6 }); }); part(g => { g.blob(x, y, 9 * k, 10 * k, 0, M.wood, { gain: 0.44, amb: 0.3 }); }, { soft: 1 }); part(g => { g.poly([[x, y - 9.4 * k], [x + 6.4 * k, y - 7 * k], [x + 8.6 * k, y], [x, y]], M.red, { l: 0.56, b: 0.6 }); g.poly([[x, y + 9.4 * k], [x - 6.4 * k, y + 7 * k], [x - 8.6 * k, y], [x, y]], M.red, { l: 0.42, b: 0.6 }); }, { noLine: true, flat: true }); part(g => { for (const a of [0.4, 1.4, 2.6, 3.6, 4.7, 5.7]) g.d(x + Math.cos(a) * 10 * k, y + Math.sin(a) * 11 * k, '#ffffff'); g.l(x - 8 * k, y, x + 8 * k, y, '#2e1a10', 1); g.l(x, y - 9 * k, x, y + 9 * k, '#2e1a10', 1); }, FLAT); part(g => { g.blob(x, y, 3.8 * k, 3.8 * k, 0, M.gold, { gain: 0.95 }); }); };
      const hb0 = armed && bash ? [17, -36] : leap && !armed ? [0, -63] : p.hb, hf0 = armed && bash ? [-8, -30] : p.hf, hb = [hb0[0], hb0[1] + B], hf = [hf0[0], hf0[1] + B];
      /* 粗壯的手臂：肌肉、金臂環、皮護腕、拳頭 */
      const arm = (g, s, h, m, k) => { const up = h[1] < s[1] - 8, e = joint(s, h, (up ? 4.4 : h[0] < s[0] ? 4.4 : -4) * (k || 1), 0.48); g.tube(seg(s, e, 4.9, 3.9), m, { gain: 0.8 }); g.tube(seg(e, h, 4.3, 2.9), m, { gain: 0.8 }); cuff(g, s, e, 0.46, 0.68, 5, m === RUDDY ? M.gold : far(M.gold, 0.25)); cuff(g, e, h, 0.36, 0.86, 4.1, m === RUDDY ? M.leather : far(M.leather, 0.25), { rp: 2.2, l: 0.66 }); g.blob(h[0], h[1], 3.7, 3.5, 0, m, { gain: 0.85 }); g.l(h[0] - 1.6, h[1] + 0.6, h[0] + 2, h[1] + 1, m.h[1], 0.8); };
      if (!(armed && bash)) { part(g => arm(g, T(-11, -44), hb, far(RUDDY, 0.2), hb0[0] < -11 ? 1 : 1)); if (armed) shield(part, T(-15, 0)[0], -32 + B, 1); }
      /* 藍色短袍的下襬 */
      part(g => g.drape([T(-10, -31, undefined, 0.5), T(0, -30, undefined, 0.5), T(10, -31, undefined, 0.5)], [[-14, -17.6 + B + w * 0.5], [-4, -16 + B], [5, -16 + B], [14.4, -17.6 + B - w * 0.5]], M.blue, { n: 4, ph: 0.2, amp: 0.16, l: 0.52, hem: [M.gold, 0.16] }));
      /* 鎖子甲 */
      part(g => { g.tube([T(0, -26, 9, 0.5), T(0, -31, 10.4, 0.6), T(0, -37, 12.6, 0.8), T(0, -43, 13), T(0, -46, 11)], M.steel, { tex: 'scale', sc: 3.5, gain: 0.6, amb: 0.2 }); for (let i = -2; i <= 2; i++) g.poly([T(i * 4 - 2.2, -27, undefined, 0.5), T(i * 4 + 2.2, -27, undefined, 0.5), T(i * 4, -22.6, undefined, 0.5)], M.steel, { l: 0.46 - i * 0.05, b: 0.9 }); });
      part(g => { g.tube([T(-11, -32.4, 1.7, 0.5), T(0, -31, 2, 0.5), T(11, -32.4, 1.7, 0.5)], M.leather, {}); g.blob(...T(0.4, -31, undefined, 0.5), 3.1, 3, 0, M.gold, { gain: 0.95 }); g.d(...T(0.4, -31, undefined, 0.5), '#5a2c0c'); g.tube([T(4, -30, 1, 0.5), T(5.6, -23, 0.8, 0.5)], M.leather, {}); });
      /* 肩上的熊頭與毛領 */
      part(g => { g.tube(spline([T(-14, -45, 3.6), T(-7, -48.6, 4.6), T(1, -49.6, 4.6), T(8, -48.6, 4.6), T(14, -45, 3.6)], 5), BEAR, { mark: (s, v) => (hash(Math.floor(s / 1.7), Math.floor(v * 2.4)) - 0.5) * 0.3 }); for (let i = 0; i < 9; i++) { const x = -14 + i * 3.5; g.spike(...T(x, -44.6 - Math.sin(i / 8 * Math.PI) * 2.6), Math.PI / 2 + (x * 0.03), 5, 3.4, BEAR, 0.4); } });
      part(g => { const q = T(-13, -48.4); g.blob(q[0] + 4.6, q[1] - 4.6, 2.3, 2.4, 0, BEAR, {}); g.blob(q[0] - 4.8, q[1] - 4.8, 2.3, 2.4, 0, BEAR, {}); g.blob(q[0], q[1] - 0.4, 7.2, 6.2, 0, BEAR, { gain: 0.72 }); }); part(g => { const q = T(-13, -48.4); g.blob(q[0] - 2.6, q[1] + 3, 4.4, 3.2, 0.2, BEAR, { gain: 0.5, amb: 0.44 }); }, { soft: 1 }); part(g => { const q = T(-13, -48.4); g.r(q[0] - 5.4, q[1] + 1, 3.2, 1.8, '#0e0806'); g.l(q[0] - 6.4, q[1] - 3.4, q[0] - 3.6, q[1] - 1.8, '#0e0806', 1.2); g.l(q[0] + 2.6, q[1] - 3.6, q[0] - 0.4, q[1] - 1.8, '#0e0806', 1.2); g.d(q[0] - 4.6, q[1] - 1, '#ffb43c'); g.d(q[0] + 0.8, q[1] - 1, '#ffb43c'); g.r(q[0] - 6.6, q[1] + 4.8, 8, 1.4, '#3a0c10'); for (const [dx, h] of [[-6.4, 3.4], [-4, 2], [-1.8, 2], [0.4, 3.4]]) g.r(q[0] + dx, q[1] + 5, 1.2, h, '#fff8e0'); }, FLAT);
      /* 頭：編成辮的白鬚、鐵盔、金眉脊、盔頂的野豬 */
      const hx = 1 + ln * 1.5, hy = -56 + B;
      part(g => { g.poly([[hx - 8, hy - 3], [hx - 3, hy - 3], [hx - 4, hy + 7], [hx - 11, hy + 6.6]], M.steel, { l: 0.44, b: 1.2 }); }); part(g => { g.blob(hx + 1, hy + 0.4, 6.8, 6.4, 0, RUDDY, { gain: 0.45, amb: 0.46 }); }, { line: '#2a1210' });
      part(g => { g.tube(spline([[hx + 1.4, hy + 5, 6.6], [hx + 1.4, hy + 9.6, 6], [hx + 1.2, hy + 14.6, 4.2], [hx + 1.6 + w * 0.5, hy + 19, 2.6], [hx + 2 + w * 0.8, hy + 23, 0.8]], 5), SNOW, { mark: strand(9), gain: 0.42, amb: 0.5 }); }, { flat: true }); part(g => { cuff(g, [hx + 1.2, hy + 15], [hx + 1.5, hy + 19], 0.3, 0.9, 3, M.gold); }, { soft: 1, flat: true });
      part(g => { g.tube(bez([hx + 2.6, hy + 3.2], [hx + 8, hy + 3], [hx + 9.6, hy + 9], 6, 2.1, 0.7), SNOW, { amb: 0.44 }); g.tube(bez([hx + 1.4, hy + 3.2], [hx - 4, hy + 3], [hx - 5.6, hy + 9], 6, 2.1, 0.7), SNOW, { amb: 0.44 }); }, { soft: 1, flat: true });
      part(g => { g.blob(hx + 0.4, hy - 4, 8.2, 7.4, 0, M.steel, { gain: 0.95 }); g.cut(hx - 10, hy - 2.6, 21, 8); g.poly([[hx - 7.8, hy - 3], [hx - 3.8, hy - 3], [hx - 3.4, hy + 4], [hx - 6.4, hy + 5.6]], M.steel, { l: 0.46, b: 1.2 }); }, { flat: true });
      part(g => { g.tube([[hx - 7.6, hy - 3.6, 1.1], [hx, hy - 4.2, 1.5], [hx + 8.4, hy - 3.6, 1.1]], M.gold, {}); g.tube([[hx + 3, hy - 4, 1.1], [hx + 3.4, hy + 1.6, 1]], M.gold, {}); }, { soft: 1, flat: true });
      part(g => { g.r(hx - 1.6, hy - 1.8, 3.4, 1.7, '#240e10'); g.r(hx + 5, hy - 1.8, 3, 1.7, '#240e10'); g.r(hx, hy - 1.8, 1.5, 1.5, '#a8dcff'); g.r(hx + 6, hy - 1.8, 1.4, 1.5, '#a8dcff'); }, FLAT);
      part(g => { g.tube(spline([[hx - 7.4, hy - 9.4, 1.2], [hx - 3, hy - 12.4, 2.6], [hx + 3, hy - 13, 2.9], [hx + 8, hy - 11.4, 2.1], [hx + 11.4, hy - 9.8, 1.5]], 4), M.gold, { gain: 0.85, mark: (q, v) => v < -0.4 && Math.floor(q / 1.6) & 1 ? 0.3 : 0 }); g.spike(hx + 9, hy - 9.4, -1.1, 5, 1.8, M.bone, -0.8); g.spike(hx + 4, hy - 14.6, -2, 3.4, 2, M.gold); g.spike(hx - 6.6, hy - 9.6, 2.7, 4, 1.4, M.gold, 0.8); g.d(hx + 7, hy - 12.2, '#2a1206'); });
      if (armed && bash) { part(g => arm(g, T(10, -43), hb, RUDDY)); shield(part, 18, -36 + B, 1.08); }
      part(g => arm(g, T(12, -45), hf, RUDDY)); meta.hand = hf; meta.top = 74;
    });
  }
  /* 巨人之劍：藍白的寬刃、金護手，劍身一排發亮的盧恩文 */
  const GSWORD = weapon(0.78, 34, 122, (part, T) => {
    part(g => { g.poly([T(-4.6, -9), T(-5, -38), T(-3.4, -47), T(0, -55), T(3.4, -47), T(5, -38), T(4.6, -9)], M.steel, { l: 0.62, b: 2.6, g: [-0.36, -0.06] }); }); part(g => { g.poly([T(-1.3, -10), T(-1.3, -43), T(0, -47), T(1.3, -43), T(1.3, -10)], M.blue, { l: 0.42, b: 0.6 }); }, { soft: 1 }); part(g => { for (let i = 0; i < 6; i++) { const y = -14 - i * 5.2; g.l(...T(0, y), ...T(0, y - 3), '#ffd76a', 1); g.d(...T(i & 1 ? 1.4 : -1.4, y - 1.6), '#fff4c0'); } g.l(...T(-4, -36), ...T(-3.6, -12), '#ffffff', 0.8); }, FLAT);
    part(g => { g.tube([T(0, -7, 1.9), T(0, 8.6, 1.7)], M.leather, { tex: 'band', rp: 2.4 }); g.blob(...T(0, 11), 3.4, 3.1, 0, M.gold, {}); g.d(...T(0, 11), '#b02a34'); }); part(g => { g.tube([T(-11.4, -6.4, 2), T(-6, -8.6, 1.7), T(0, -8.4, 2.6), T(6, -8.6, 1.7), T(11.4, -6.4, 2)], M.gold, {}); g.blob(...T(0, -8.4), 1.7, 1.7, 0, M.red, {}); });
  }, RUDDY);

  /* ================= 凱思琳 ================= */
  const SEA = mat(['#1c3440', '#3c6470', '#6a98a2', '#9cc4c8', '#c8e4e2', '#ecfaf6', '#ffffff'], { line: '#0c1c26' }), KELP = mat(['#030c10', '#081c22', '#0f3038', '#1a4a50', '#2a6a6c', '#4a968e', '#86ccb8'], {}), ROBE = mat(['#060a1c', '#0f1a38', '#1b2f5a', '#2c4a82', '#466cae', '#74a0d6', '#b4d8f6'], {}), CORAL = mat(['#4a1c2c', '#8a3c48', '#c46c68', '#eaa48e', '#fcd8bc', '#fff6e4'], {}), SHELL = mat(['#0c3a3e', '#1e6664', '#3a948c', '#6cc2b4', '#aee8d8', '#e8fff6'], {}), INKY = mat(['#04070e', '#0c1622', '#182a3a', '#284458', '#40667c', '#6c98a8'], {}), PURP = mat(['#1c0416', '#3e0c30', '#6a1c50', '#983678', '#c860a4', '#f0a4d0'], {});
  function cethlenn(f, pose, ph, p) {
    return sprite(150, 138, (part, meta) => {
      const walk = pose === 'walk', cast = p.cs > 0.5, B = walk ? f & 1 : f === 1 || f === 2 ? 0.6 : 0, w = wob(f), w2 = wob(f, 0.3), ln = p.ln, sp = Math.max(ph ? 7 : 0, p.sp), T = (x, y, r) => r === undefined ? [x + ln, y + B] : [x + ln, y + B, r];
      /* 海藻披風：外緣拖著一條條會捲的藻葉 */
      part(g => { for (let i = 0; i < 7; i++) { const u = i / 6, sd = u < 0.5 ? -1 : 1, k = Math.abs(u - 0.42) * 2, x = -20 + i * 6.4 + sd * sp * k * 1.3, y = -9 - sp * k * 1.2; g.tube(spline([[x * 0.8, y - 16, 3.4], [x, y - 4, 3.2], [x + sd * (3 + sp * 0.8) * k + (i & 1 ? w : w2) * 1.4, y + 4 - sp * k, 2.2], [x + sd * (7 + sp) * k + (i & 1 ? w2 : w) * 2.4, y + 7.6 - sp * k * 1.6, 0.7]], 5), KELP, { mark: (s, v) => Math.abs(v) < 0.2 ? 0.14 : 0 }); } });
      part(g => g.drape([T(-11, -58), T(0, -60), T(9, -58)], [[-26 - sp * 1.3, -10 - sp * 1.1 + w], [-13 - sp * 0.4, -4 - w], [2, -3 + w2], [19 + sp * 1.2, -10 - sp + w2]], KELP, { n: 6, ph: 0.2 + f * 0.05, tw: 0.2, amp: 0.2, l: 0.46, tear: 0.2, bow: 5 }));
      /* 頸後的扇貝高領、箭筒與備用標槍 */
      part(g => { for (let i = 0; i < 3; i++) { const q = T(-9 - i * 1.6, -56 + i), a = -1.72 - i * 0.24, L = 25 - i * 2.4, t = [q[0] + Math.cos(a) * L, q[1] + Math.sin(a) * L]; g.tube([[q[0], q[1], 1], [t[0], t[1], 0.9]], M.bone, {}); g.spike(t[0], t[1], a, 9, 4.6, M.bronze); } g.tube([T(-9.4, -60, 4.2), T(-6.8, -44, 3.6)], M.leather, { tex: 'band', rp: 5 }); });
      part(g => { const O = []; for (let i = 0; i <= 28; i++) { const a = -Math.PI * (0.02 + 0.96 * i / 28), r = 22 + 2 * Math.abs(Math.sin(i / 28 * 7 * Math.PI)); O.push(T(-Math.cos(a) * r, -58 + Math.sin(a) * r * 0.96)); } g.drape([T(-3, -58), T(3, -58)], O, SHELL, { n: 7, ph: 0.75, amp: 0.2, l: 0.52, sd: 0.2, hem: [CORAL, 0.1] }); });
      const hb = [p.hb[0], p.hb[1] + B], hf = [p.hf[0], p.hf[1] + B], arm = (g, s, h, m) => { const e = joint(s, h, h[1] < s[1] - 6 ? (h[0] > s[0] ? 2.6 : -2.6) : h[0] > s[0] ? -2.4 : 2.4, 0.5); g.tube(seg(s, e, 2.7, 2.1), m, {}); g.tube(seg(e, h, 2.2, 1.6), m, {}); cuff(g, e, h, 0.3, 0.86, 2.6, m === SEA ? M.bronze : far(M.bronze, 0.2), { rp: 2.4 }); g.blob(h[0], h[1], 2.3, 2.1, 0, m, {}); };
      part(g => arm(g, T(-7, -56), hb, far(SEA, 0.16)));
      /* 深海藍長袍：鱗紋、中間的前襟、浪花下襬 */
      part(g => g.drape([T(-6.4, -43), T(0, -44), T(6.8, -43)], [[-19 + w, -3], [-9 + w * 0.6, -0.4], [2, 0.6], [12 + w * 0.6, -0.4], [21 + w, -3]], ROBE, { n: 5, ph: 0.1 + f * 0.05, tw: 0.1, amp: 0.16, l: 0.5, bow: 2, mark: (u, t) => { if (t > 0.9) { const q = Math.sin(u * 44); return t > 0.955 - q * 0.02 ? M.bronze : t > 0.93 - q * 0.02 ? 0.5 : 0; } const a = t * 13, r = Math.floor(a), b = u * 11 + (r & 1) * 0.5, fb = b - Math.floor(b) - 0.5, d = (a - r) - 0.5 + fb * fb * 2; return Math.abs(d) < 0.16 ? 0.13 : 0; } }));
      part(g => g.drape([T(-2.4, -43), T(3.4, -43)], [[-4.6 + w * 0.5, -1.4], [1, 0], [7 + w * 0.5, -1.4]], SHELL, { n: 1, ph: 0.3, amp: 0.1, l: 0.44, mark: (u, t) => u < 0.13 || u > 0.87 ? M.bronze : t > 0.92 ? M.bronze : 0 }), { soft: 1 }); part(g => { for (const y of [-34, -24.6, -15]) { g.blob(0.8, y, 2.2, 2.2, 0, CORAL, { gain: 0.8 }); g.d(0.4, y - 0.4, '#8fffe4'); } }, { soft: 1 });
      /* 上身與貝殼腰帶 */
      part(g => { g.tube([T(0, -43, 5.8), T(0, -48, 5.6), T(0, -54, 7), T(0, -57.4, 5.4)], ROBE, { gain: 0.7 }); }); part(g => { for (const x of [-5.6, -2, 2, 5.8]) g.blob(...T(x, -43.4 + Math.abs(x) * -0.12), 2.1, 2.2, 0, x === 2 || x === -2 ? CORAL : M.bronze, {}); }, { soft: 1 });
      part(g => { for (const [x, y, r, l] of [[-10.6, -54, 4.6, 0.5], [10.8, -54, 4.6, 0.36], [-5.6, -52.4, 4.8, 0.6], [6, -52.4, 4.8, 0.46], [0.2, -51.6, 4.8, 0.56]]) { const O = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; O.push(T(x - Math.cos(a) * r, y + Math.sin(a) * r)); } g.drape([T(x * 0.4 - 1, -60), T(x * 0.4 + 1, -60)], O, SHELL, { n: 4, amp: 0.2, l, sd: 0.1, hem: [M.bronze, 0.1] }); } g.blob(...T(0.4, -58), 2.2, 2.4, 0, M.bronze, { gain: 0.95 }); g.d(...T(0.2, -58.4), '#8fffe4'); });
      const hx = 1 + ln * 1.4, hy = -66 + B;
      /* 黑髮：兩條垂到腰的辮子，揭下眼罩後向外飄起 */
      part(g => { g.blob(hx - 0.4, hy - 0.6, 9, 9.4, 0, INKY, { gain: 0.8 }); for (const sd of [-1, 1]) { const x0 = hx + sd * 7.6, P = ph ? [[x0, hy + 3, 3], [x0 + sd * 7, hy + 10, 2.7], [x0 + sd * 15 + w, hy + 8 + w2 * 2, 2.3], [x0 + sd * 21 + w * 2, hy + 1 + w2 * 3, 1.1]] : [[x0, hy + 3, 3], [x0 + sd * 1.6, hy + 12, 2.7], [x0 + sd * 0.6 + w * 0.5, hy + 21, 2.4], [x0 + sd * 1.4 + w, hy + 30, 1.1]], Q = spline(P, 6); g.tube(Q, INKY, { tex: 'band', rp: 3.2 }); const A = along(Q); for (const u of [0.36, 0.72, 0.95]) { const q = A.at(A.len * u); g.blob(q.x === undefined ? q[0] : q.x, q.y === undefined ? q[1] : q.y, 2.5, 1.7, 0, M.bronze, {}); } } });
      part(g => { g.blob(hx + 0.8, hy + 0.4, 7.4, 7.8, 0, SEA, { gain: 0.4, amb: 0.5 }); g.blob(hx + 1.8, hy + 5, 4.8, 3.6, 0, SEA, { gain: 0.4, amb: 0.46 }); }, { line: '#0c1c26' }); part(g => { g.tube(spline([[hx - 7.2, hy + 3, 1.2], [hx - 8, hy - 3, 2.2], [hx - 3, hy - 8.4, 2.6], [hx + 5, hy - 8.4, 2.6], [hx + 9, hy - 3, 1.8], [hx + 8.8, hy + 3, 1]], 5), INKY, { mark: strand(5) }); }, { soft: 2, flat: true });
      /* 珊瑚王冠 */
      part(g => { for (const [i, l] of [[-2, 10], [2, 10], [-1, 14], [1, 14], [0, 18]]) { const x = hx + 0.8 + i * 3.2, y = hy - 9 + Math.abs(i) * 0.6, a = -Math.PI / 2 + i * 0.26, X = u => x + Math.cos(a) * l * u + Math.sin(u * 5 + i) * 0.5, Y = u => y + Math.sin(a) * l * u, sd = i < 0 ? -1 : 1; g.tube([[X(0), Y(0), 1.9], [X(0.5), Y(0.5), 1.4], [X(1), Y(1), 0.6]], CORAL, { gain: 0.8 }); g.tube([[X(0.45), Y(0.45), 1.1], [X(0.6) + sd * 3, Y(0.75), 0.6]], CORAL, {}); if (!i) g.tube([[X(0.55), Y(0.55), 1], [X(0.7) - 3, Y(0.85), 0.6]], CORAL, {}); } }, { line: '#2a0e18' });
      part(g => { g.tube([[hx - 8, hy - 7.4, 1.3], [hx + 0.8, hy - 9.8, 1.7], [hx + 9.4, hy - 7.4, 1.3]], M.bone, {}); g.blob(hx + 1, hy - 9.8, 2, 2.2, 0, SHELL, { gain: 1.1 }); }, { flat: true, soft: 1 });
      if (ph) part(g => { for (const x of [-2, 4.4]) { g.r(hx + x, hy - 1.8, 3.2, 3, '#2a0c5a'); g.r(hx + x + 0.6, hy - 1.2, 2, 1.6, '#c890ff'); g.d(hx + x + 1.8, hy - 0.6, '#ffffff'); g.l(hx + x - 0.4, hy - 2.4, hx + x - 3.4 + w * 0.6, hy - 5.4, '#a868f0', 1); } g.d(hx + 1.6, hy - 5.4, '#c890ff'); g.d(hx + 1.6, hy + 1.6, '#7ab0b8'); }, FLAT); else { part(g => { g.tube([[hx - 7.6, hy - 1.6, 1.7], [hx + 1, hy - 0.8, 1.9], [hx + 8.4, hy - 1.6, 1.6]], PURP, {}); g.tube(bez([hx - 7.4, hy - 1], [hx - 12, hy + 1], [hx - 16 + w, hy + 5 + w2], 6, 1.4, 0.6), PURP, {}); g.tube(bez([hx - 7.4, hy - 0.6], [hx - 10, hy + 5], [hx - 13 + w2, hy + 11 + w], 6, 1.3, 0.5), PURP, {}); }, { line: '#1c0416', flat: true }); part(g => { g.r(hx + 0.4, hy - 1.6, 3.2, 1.4, '#ffd76a'); g.d(hx + 1.8, hy - 1.4, '#6a1c50'); g.d(hx - 0.8, hy - 0.8, '#ffd76a'); g.d(hx + 4.6, hy - 0.8, '#ffd76a'); }, FLAT); }
      part(g => { g.l(hx - 1, hy + 4.6, hx + 5.4, hy + 4.2, '#4a1024', 1.3); g.r(hx - 0.6, hy + 4.8, 1.3, 1.6, '#ffffff'); g.r(hx + 4, hy + 4.6, 1.3, 1.6, '#ffffff'); }, FLAT);
      part(g => arm(g, T(7, -56), hf, SEA));
      if (cast) { const x = hb[0], y = hb[1] - 6, c = ph ? F.violet : mat(['#0c5a58', '#1e9a90', '#5ce0cc', '#b8fff0', '#ffffff'], { line: '#0c3a3e' }); part(g => { g.blob(x, y, 4.2, 4.2, 0, c, { gain: 0.6, amb: 0.5 }); for (let i = 0; i < 3; i++) { const a = f * 1.57 + i * 2.09; g.d(x + Math.cos(a) * 7, y + Math.sin(a) * 5, '#ffffff'); } }, { flat: true, line: c.h[0] }); }
      meta.hand = hf; meta.eye = [hx + 2, hy - 1]; meta.palm = [hb[0], hb[1] - 5];
    });
  }
  /* 標槍：骨白的槍桿、帶倒鉤的青銅槍頭，尖端滴著毒 */
  const JAVELIN = weapon(0.7, 24, 112, (part, T) => {
    part(g => { g.tube([T(0, -36, 1.4), T(0, 40, 1.2)], M.bone, { mark: (s, v) => Math.floor(s / 5) % 3 === 0 ? -0.16 : 0 }); g.poly([T(-2.6, 38), T(0, 44), T(2.6, 38), T(0, 36)], M.bronze, { l: 0.5, b: 1 }); }); part(g => { g.poly([T(0, -52), T(3.4, -43), T(5.8, -36), T(1.6, -39), T(1.4, -34), T(-1.4, -34), T(-1.6, -39), T(-5.8, -36), T(-3.4, -43)], M.bronze, { l: 0.62, b: 1.8, g: [-0.24, 0] }); }); part(g => { g.l(...T(0, -51), ...T(0, -42), '#7cf49a', 1); g.d(...T(-1.4, -44), '#3ac068'); g.d(...T(1.4, -46), '#d0ffd8'); }, FLAT); part(g => { g.tube([T(0, -34, 2), T(0, -30, 2)], PURP, {}); g.tube(bez(T(-1, -31), T(-5, -28), T(-7, -21), 6, 1.2, 0.5), PURP, {}); });
  }, SEA);

  /* ================= 邪眼巴羅爾 ================= */
  const HIDE = mat(['#160a16', '#321a2e', '#543046', '#7a4a5e', '#a06a78', '#c49296', '#e4bcb4'], { rim: '#5a3a7a', line: '#120812' }), HORN = mat(['#1c140e', '#42321e', '#746040', '#a89468', '#d8c898', '#f6ecc8'], {}), PELT = mat(['#0e0808', '#24160f', '#402a1c', '#62442c', '#8a6642', '#b28e60'], {}), LAVA = mat(['#5a0c06', '#b02a08', '#f46a10', '#ffb42c', '#fff08a', '#ffffff'], { line: '#3a0604' });
  const chain = (g, P, k) => { const A = along(P); for (let d = 0, i = 0; d < A.len; d += 2.5 * k, i++) { const q = A.at(d); if (i & 1) g.d(q.x, q.y, '#c8c4d4'); else { g.d(q.x, q.y, '#6a6880'); g.d(q.x + 1, q.y, '#3a3850'); } } };
  function balor(f, pose, lid, p) {
    return sprite(150, 128, (part, meta) => {
      const walk = pose === 'walk', B = p.dn + (walk ? f & 1 : f === 1 || f === 2 ? 0.7 : 0), st = walk ? [-4, 0, 4, 0][f] : p.st, w = wob(f), hf = [p.hf[0], p.hf[1] + B], hb = [p.hb[0], p.hb[1] + B], FH = far(HIDE, 0.2);
      const arm = (g, s, h, m, sd) => { const up = h[1] < s[1] - 12, e = joint(s, h, (up ? 7 : 6) * sd, 0.46); g.tube(seg(s, e, 7.4, 6), m, {}); g.tube(seg(e, h, 6.8, 4.4), m, {}); g.blob((s[0] + e[0]) / 2, (s[1] + e[1]) / 2, 6.6, 7.4, 0.3, m, { gain: 0.8 }); return e; }, fist = (g, h, m) => { g.blob(h[0], h[1], 6, 5.6, 0, m, { gain: 0.8 }); for (let i = -1; i < 3; i++) g.l(h[0] - 3.4 + i * 2.4, h[1] + 1.4, h[0] - 3 + i * 2.4, h[1] + 4, m.h[1], 0.8); };
      part(g => { const e = arm(g, [-20, -58 + B], hb, FH, hb[0] < -20 ? 1 : 1); cuff(g, e, hb, 0.42, 0.86, 6.4, far(M.iron, 0.1), { rp: 3 }); fist(g, hb, FH); });
      /* 粗短的腿、鐵護脛與骨刺 */
      const leg = (g, x0, s, m, mi) => { const hip = [x0, -25 + B], ft = [x0 + s * 1.5, -4], kn = joint(hip, ft, x0 < 0 ? 1.6 : -1.6, 0.5); g.tube(seg(hip, kn, 9, 7), m, {}); g.tube(seg(kn, ft, 7, 5.6), m, {}); cuff(g, kn, ft, 0.2, 0.9, 6.6, mi, { rp: 3.4 }); g.poly([[ft[0] - 6.6, ft[1] - 1], [ft[0] + 4, ft[1] - 2.4], [ft[0] + 10.6, ft[1] + 1.4], [ft[0] + 10.4, ft[1] + 4.2], [ft[0] - 6.8, ft[1] + 4.2]], m, { l: 0.44, b: 2 }); for (let i = 0; i < 3; i++) g.spike(ft[0] + 5 + i * 2.4, ft[1] + 2.6, 0.3, 3.4, 2.2, HORN); g.spike(kn[0] + 2, kn[1] + 1, -0.7, 8, 4.4, HORN, -0.6); };
      part(g => leg(g, -9.6, -st, FH, far(M.iron, 0.2))); part(g => leg(g, 8.6, st, HIDE, M.iron));
      /* 軀幹：胸、肚、舊傷與戰紋 */
      part(g => { g.tube(spline([[0, -32 + B, 17], [0, -40 + B, 20.6], [0, -50 + B, 21.6], [0, -58 + B, 17]], 5), HIDE, { gain: 0.62, amb: 0.2 }); g.blob(-20, -57 + B, 8, 7.6, 0, HIDE, {}); g.blob(19, -57 + B, 8.6, 8, 0, HIDE, {}); }); part(g => { g.blob(-9.4, -55 + B, 11, 8.4, 0.12, HIDE, { gain: 0.62, amb: 0.24 }); g.blob(10, -55 + B, 11, 8.4, -0.12, HIDE, { gain: 0.62, amb: 0.2 }); }, { soft: 1, flat: true }); part(g => { g.blob(-0.4, -40 + B, 13.6, 9.6, 0, HIDE, { gain: 0.5, amb: 0.3 }); }, { soft: 1, flat: true });
      part(g => { for (const [a, b, c, d, q, t] of [[-17, -60, -8, -49, '#e8c4bc', 1], [-14, -61.6, -5, -51, '#e8c4bc', 1], [-15.6, -54, -11.4, -56.6, '#542a3c', 1], [-12.4, -50.4, -8, -53, '#542a3c', 1], [4, -45, 13, -39, '#e8c4bc', 1]]) g.l(a, b + B, c, d + B, q, t); g.e(0, -37 + B, 1.6, 1.5, '#321a2e'); const cx = 11, cy = -55 + B; for (let i = 0; i < 26; i++) { const a = i * 0.52, r = 0.9 + i * 0.2; g.d(cx + Math.cos(a) * r, cy + Math.sin(a) * r, i > 16 ? '#d8402c' : '#a01c24'); } for (let i = 0; i < 3; i++) g.l(16 + i * 2, -48 + B + i * 1.6, 12 + i * 2, -44.6 + B + i * 1.6, '#b8282c', 1); }, FLAT);
      /* 獸皮腰布、垂著的鐵鍊 */
      part(g => g.drape([[-18, -34 + B], [0, -31 + B], [18, -34 + B]], [[-22, -16 + B + w], [-11, -11 + B], [0, -9 + B - w], [11, -11 + B], [22, -16 + B + w]], PELT, { n: 4, ph: 0.3, amp: 0.13, l: 0.46, tear: 0.24, bow: 4, mark: furry(18, 5) }));
      /* 金腰帶、骷髏扣、鐵鍊 */
      part(g => { g.tube(spline([[-19, -34 + B, 2.4], [-8, -30.4 + B, 2.9], [8, -30.4 + B, 2.9], [19, -34 + B, 2.4]], 5), M.gold, { tex: 'band', rp: 5 }); }); part(g => { g.blob(0, -31.4 + B, 5.4, 5, 0, M.bone, { gain: 0.8 }); g.blob(0, -27.4 + B, 3.4, 2.4, 0, M.bone, { gain: 0.8 }); g.e(-2, -31.6 + B, 1.4, 1.5, '#160a10'); g.e(2.2, -31.6 + B, 1.4, 1.5, '#160a10'); g.d(0.2, -29 + B, '#160a10'); for (let i = -1; i < 2; i++) g.d(i * 1.7, -26.4 + B, '#160a10'); }); part(g => { chain(g, spline([[-15, -31 + B, 1], [-10, -23 + B + w, 1], [-4, -29 + B, 1]], 6), 1); chain(g, spline([[5, -29 + B, 1], [11, -21.6 + B - w, 1], [16, -31 + B, 1]], 6), 1); }, { flat: true });
      /* 彎角：一節一節的紋 */
      part(g => { for (const sd of [-1, 1]) g.tube(spline([[sd * 10, -79 + B, 5.2], [sd * 18, -86 + B, 5], [sd * 27, -86 + B, 4.2], [sd * 32, -79 + B, 3.2], [sd * 30, -72 + B, 2], [sd * 26, -70 + B, 0.7]], 6), HORN, { tex: 'ring', rp: 3, sc: 3 }); });
      /* 頭：垂肉的臉、獠牙、編成辮的鬍鬚 */
      part(g => { g.blob(-13, -69 + B, 3.4, 4.6, 0.3, HIDE, {}); g.blob(13.6, -69 + B, 3.4, 4.6, -0.3, HIDE, {}); g.blob(0, -72.4 + B, 14, 12, 0, HIDE, { gain: 0.6, amb: 0.24 }); g.blob(0, -64.6 + B, 11.6, 7.4 + p.jw * 0.5, 0, HIDE, { gain: 0.6, amb: 0.24 }); }); part(g => { g.d(-13.4, -65 + B, '#ffd76a'); g.d(14, -65 + B, '#ffd76a'); g.r(-1.6, -67.4 + B, 1.4, 1.2, '#321a2e'); g.r(1, -67.4 + B, 1.4, 1.2, '#321a2e'); g.l(-10.6, -68 + B, -6, -65.6 + B, '#543046', 1); g.l(10.8, -68 + B, 6.4, -65.6 + B, '#543046', 1); }, FLAT);
      part(g => { const j = p.jw; g.r(-8, -64.4 + B, 16, 3.4 + j, '#1c060c'); if (j > 2) g.e(0.4, -61.4 + B + j * 0.6, 5, j * 0.36, '#a8242c'); for (let i = -3; i <= 3; i++) { g.r(i * 2.2 - 0.6, -64.4 + B, 1.4, 1.8, '#f0e4c4'); if (j > 1 && i & 1) g.r(i * 2.2 - 0.6, -62.6 + B + j, 1.4, 1.6, '#d8c898'); } }, FLAT); part(g => { g.spike(-7.4, -61.4 + B, -1.75, 7.4, 3.4, HORN, -0.3); g.spike(7.8, -61.4 + B, -1.4, 7.4, 3.4, HORN, 0.3); });
      part(g => { const y = -60 + B + p.jw; for (const [x, l, k] of [[-6, 10, 0.6], [6.4, 10, 0.6], [-2.4, 16, 1], [2.8, 16, 1]]) g.tube(spline([[x, y - 1, 3], [x * 0.9, y + l * 0.5, 2.6], [x * 0.7 + w * 0.6, y + l, 1.6 + k * 0.3]], 5), INKY, { tex: 'band', rp: 3 }); for (const [x, l] of [[-2.4, 14], [2.8, 14]]) g.blob(x * 0.75 + w * 0.5, y + l - 1, 2.6, 1.6, 0, M.gold, {}); });
      /* 邪眼 */
      if (!lid) { part(g => { g.blob(0.4, -74 + B, 9.6, 6.6, 0, HIDE, { gain: 0.7, amb: 0.14 }); }, { soft: 1 }); part(g => { g.l(-8.6, -72.4 + B, -4, -70 + B, '#160a10', 1.4); g.l(-4, -70 + B, 4.6, -70 + B, '#160a10', 1.4); g.l(4.6, -70 + B, 9.2, -72.4 + B, '#160a10', 1.4); for (let i = -2; i < 3; i++) g.d(i * 2.6 + 0.4, -69 + B, '#f46a10'); g.l(-6, -76 + B, 6.6, -76 + B, '#543046'); }, FLAT); part(g => { g.tube(spline([[-1.6, -70.6 + B, 0.8], [-2, -67.6 + B, 0.8], [0.6, -66.4 + B, 0.8], [2.8, -67.6 + B, 0.8], [2.4, -70.6 + B, 0.8]], 4), M.gold, {}); }, { flat: true }); }
      else { const o = lid === 2 ? 7.4 : 4; part(g => { g.blob(0.4, -74 + B, 11, o + 2, 0, HIDE, { gain: 0.5, amb: 0.06 }); }, { soft: 1 }); part(g => { g.blob(0.4, -74 + B, 9.4, o, 0, LAVA, { gain: 0.5, amb: 0.62 }); }, { line: '#3a0604', flat: true }); part(g => { const n = lid === 2 ? 12 : 7; for (let i = 0; i < n; i++) { const a = i / n * TAU + f * 0.1; g.l(0.4 + Math.cos(a) * 3.4, -74 + B + Math.sin(a) * o * 0.5, 0.4 + Math.cos(a) * 6.8, -74 + B + Math.sin(a) * o * 0.86, '#e0480c', 0.8); } g.e(0.4, -74 + B, o * 0.56, o * 0.62, '#ff5a0c'); g.e(0.4, -74 + B, o * 0.36, o * 0.42, '#fff4a0'); g.r(-0.3, -74 + B - o * 0.7, 1.6, o * 1.4, '#160404'); g.d(-2.2, -76 + B, '#ffffff'); }, FLAT); }
      /* 鐵冠 */
      part(g => { for (let i = -2; i <= 2; i++) g.spike(i * 5.6, -81 + B + Math.abs(i) * 0.7, -Math.PI / 2 + i * 0.13, i ? 9 : 12, 4.4, M.iron); g.tube(spline([[-13.6, -78 + B, 2.2], [-6, -81.4 + B, 2.6], [6, -81.4 + B, 2.6], [13.6, -78 + B, 2.2]], 5), M.iron, { spec: 0.4 }); g.blob(0, -81.6 + B, 2.6, 2.6, 0, M.red, { gain: 1.1 }); g.d(-7, -80.6 + B, '#c8c4d4'); g.d(7, -80.6 + B, '#c8c4d4'); });
      /* 前臂、金護腕、帶骨刺的肩甲 */
      part(g => { const e = arm(g, [21, -57 + B], hf, HIDE, hf[0] < 14 ? 1 : -1); cuff(g, e, hf, 0.36, 0.84, 6.8, M.gold, { rp: 3.4 }); fist(g, hf, HIDE); });
      part(g => { g.spike(19, -65 + B, -1.9, 13, 5, HORN, 0.7); g.spike(26, -64 + B, -1.1, 14, 5, HORN, -0.6); }); part(g => { g.poly(lame(22.4, -57 + B, 0, 10.6, -Math.PI, 0, 0.72).slice(0, 10).concat([[32, -54 + B], [22.4, -51.6 + B], [13, -54 + B]]), M.iron, { l: 0.36, b: 1.8 }); }); part(g => { g.blob(22.4, -61.4 + B, 10, 7, 0, M.iron, { gain: 0.95 }); for (const [x, y] of [[15.6, -58.4], [22.6, -57], [29.6, -58.4]]) g.d(x, y + B, '#e2dcf4'); });
      meta.hand = hf; meta.top = 92; meta.eye = [0, 73 - B];
    });
  }
  /* 戰錘：鐵箍的石錘頭，裂縫裡透著火光 */
  const MAUL = weapon(0.8, 40, 116, (part, T) => {
    part(g => { g.tube([T(0, -36, 2.1), T(0, 14, 1.9), T(0, 18, 1.4)], M.wood, { tex: 'band', rp: 6 }); g.blob(...T(0, 18), 3, 2.6, 0, M.iron, {}); }); part(g => { g.spike(...T(-1, -50), -1.9, 7, 4, HORN); g.spike(...T(3, -50), -1.3, 7, 4, HORN); g.poly([T(-15, -50), T(-11, -53), T(11, -53), T(15, -50), T(16, -40), T(14, -32), T(10, -30), T(-10, -30), T(-14, -32), T(-16, -40)], M.stone, { l: 0.52, b: 3.4, g: [-0.1, -0.16] }); });
    part(g => { for (const x of [-9.4, 7]) g.poly([T(x, -53.6), T(x + 3, -53.6), T(x + 3, -29.4), T(x, -29.4)], M.iron, { l: 0.56, b: 0.9 }); }, { soft: 1 }); part(g => { for (const [a, b, c, d, q] of [[-3.4, -50, 0, -44, '#f46a10'], [0, -44, -2.4, -39, '#ffb42c'], [-2.4, -39, 1.4, -33.6, '#f46a10'], [0, -44, 4.6, -41, '#c83a10'], [-14, -44, -11, -38, '#c83a10'], [12, -46, 13.6, -38, '#c83a10']]) g.l(...T(a, b), ...T(c, d), q, 1); g.d(...T(0, -44), '#fff08a'); for (const x of [-8, 8.4]) { g.d(...T(x, -50), '#e2dcf4'); g.d(...T(x, -33), '#e2dcf4'); } }, FLAT);
  }, HIDE);

  /* ================= 克羅姆．克魯赫 ================= */
  const IDOL = [mat(['#2a1006', '#5c2e0c', '#96601a', '#c88e2a', '#eebc44', '#ffe28a', '#fffbe0'], { rim: '#a8482a', line: '#1c0a08', fc: '#3a1404' }), mat(['#1c0806', '#421408', '#74300e', '#a85a1c', '#d88c34', '#ffc86a', '#fff0c0'], { rim: '#ff6a1a', line: '#1a0604', fc: '#300a02' }), mat(['#1c1c1c', '#383836', '#585650', '#7a776e', '#9c988c', '#c0bcae', '#e2dfd2'], { line: '#141414' })];
  const GORE = [mat(['#1c0408', '#480a12', '#801420', '#b82a30', '#e86050'], {}), null, mat(['#22221f', '#3c3a35', '#54514a', '#6e6a60', '#8a867a'], {})]; GORE[1] = GORE[0]; const TUSK = [M.bone, M.bone, IDOL[2]];
  /* 熔岩裂縫：暗紅的邊、橘色、中間一點黃白 */
  const crack = (g, P) => { for (let i = 1; i < P.length; i++) g.l(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], '#c8340c', 2); for (let i = 1; i < P.length; i++) g.l(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], i & 1 ? '#ff9a2a' : '#ffd45a', 1); };
  /* 凱爾特螺旋刻紋 */
  const coil = (g, x, y, r, c, d) => { for (let i = 0; i < r * 11; i++) { const a = i * 0.24 * (d || 1), q = r * (1 - i / (r * 11)); g.d(x + Math.cos(a) * q, y + Math.sin(a) * q, c); } };
  function cromHead(f, jaw, view, pal) {
    const A = IDOL[pal], G = GORE[pal], Tk = TUSK[pal], sd = view === 1, bk = view === 2, lk = sd ? 5 : 0, B = (f & 1) - [0, 2, 7][jaw], j = [1, 3.2, 4.2][jaw], ln = A.line;
    return sprite(112, 96, part => {
      const horn = (sg, dx, m) => part(g => { g.tube(spline([[sg * 11 + dx, -38 + B, 6.4], [sg * 20 + dx, -47 + B, 6.6], [sg * 31 + dx, -45 + B, 5.8], [sg * 37 + dx, -35 + B, 4.8], [sg * 33 + dx, -25 + B, 3.6], [sg * 25 + dx, -25 + B, 2.4], [sg * 23 + dx, -31 + B, 0.9]], 7), m, { tex: 'ring', rp: 3.4 }); }, { line: ln });
      const crest = () => part(g => { for (let i = -2; i <= 2; i++) g.spike(i * 6.4 + (sd ? -1 : 0), -42 + B + Math.abs(i) * 1.6, -Math.PI / 2 + i * 0.2 - (sd ? 0.22 : 0), i ? 13 - Math.abs(i) * 1.6 : 18, 6, A, i * 0.4); }, { line: ln });
      crest(); if (!bk) { horn(1, sd ? -8 : 0, sd ? far(A, 0.3) : A); if (!sd) horn(-1, 0, A); }
      if (bk) {                                               // 後腦：一片片交疊的金鱗
        part(g => { g.blob(0, -29 + B, 19, 18, 0, A, { gain: 0.6 }); g.blob(0, -14 + B, 14, 9, 0, A, { gain: 0.6 }); }, { line: ln }); for (let i = 0; i < 4; i++) part(g => { const y = -14 - i * 8 + B, w = 15.5 - Math.abs(i - 1.4) * 2; g.poly([[-w, y - 6], [0, y - 9], [w, y - 6], [w * 0.92, y + 1], [0, y + 6], [-w * 0.92, y + 1]], A, { l: 0.42 + i * 0.05, b: 2.2, g: [-0.14, -0.1] }); g.l(0, y - 7, 0, y + 4, A.h[1], 1); }, { line: ln, soft: 1 });
        horn(1, 0, A); horn(-1, 0, A); if (pal === 1) part(g => { crack(g, [[-10, -40 + B], [-4, -32 + B], [-8, -22 + B], [-2, -14 + B]]); crack(g, [[9, -36 + B], [5, -26 + B], [9, -18 + B]]); }, FLAT); return;
      }
      /* 下顎與嘴裡 */
      part(g => { g.poly([[-16 + lk, -14 + B * 0.4 + j * 0.3], [16 + lk, -14 + B * 0.4 + j * 0.3], [14.4 + lk, -5 + j], [6 + lk, -0.6 + j], [-6 + lk, -0.6 + j], [-14.4 + lk, -5 + j]], A, { l: 0.36, b: 2.6 }); for (const x of [-5.6, 0, 5.6]) g.l(x + lk, -5 + j, x + lk, -1.6 + j, A.h[1], 1); }, { line: ln });
      if (jaw) part(g => { g.poly([[-13 + lk, -16 + B], [13 + lk, -16 + B], [11.6 + lk, -6 + j], [-11.6 + lk, -6 + j]], mat(['#120204', '#2a0608', '#4a0c10'], {}), { l: 0.4, b: 1 }); if (pal < 2) { g.blob(lk + 0.6, -6.6 + j, 7, 2.6, 0, G, { gain: 0.8 }); g.l(lk, -9 + j, lk + 0.6, -5.6 + j, G.h[1]); } }, FLAT);
      part(g => { for (let i = -2; i <= 2; i++) g.spike(i * 5.2 + lk, -6.4 + j, -Math.PI / 2 + i * 0.05, 5.6 + (Math.abs(i) === 2 ? 2.4 : 0), 3.2, Tk); }, { line: ln });
      /* 黃金面具：圓頂、兩頰、鼻樑、眉骨都是分開的面 */
      part(g => { g.blob(0, -31 + B, 19, 17.4, 0, A, { gain: 0.62 }); g.poly([[-18.6, -30 + B], [18.6, -30 + B], [16.4 + lk * 0.6, -13 + B], [9 + lk, -10.4 + B], [-9 + lk, -10.4 + B], [-16.4 + lk * 0.6, -13 + B]], A, { l: 0.5, b: 3, g: [-0.22, -0.12] }); }, { line: ln });
      part(g => { g.poly([[-17 + lk * 0.5, -26 + B], [-8 + lk, -22 + B], [-6 + lk, -14 + B], [-11 + lk, -11 + B], [-16 + lk * 0.6, -15 + B]], A, { l: 0.6, b: 2 }); g.poly([[17 + lk * 0.2, -26 + B], [8 + lk, -22 + B], [6 + lk, -14 + B], [11 + lk, -11 + B], [16 + lk * 0.4, -15 + B]], A, { l: 0.44, b: 2 }); g.poly([[-2.6 + lk, -34 + B], [2.6 + lk, -34 + B], [4.4 + lk, -17 + B], [lk, -14 + B], [-4.4 + lk, -17 + B]], A, { l: 0.66, b: 1.8, g: [-0.3, 0] }); }, { line: ln, soft: 1 });
      part(g => { g.poly([[-19 + lk * 0.4, -38 + B], [-3 + lk, -31.6 + B], [-2.4 + lk, -28 + B], [-10 + lk, -30.4 + B], [-18.4 + lk * 0.4, -33 + B]], A, { l: 0.76, b: 1.8 }); g.poly([[19 - lk * 0.3, -38 + B], [3 + lk, -31.6 + B], [2.4 + lk, -28 + B], [10 + lk, -30.4 + B], [18.4 - lk * 0.2, -33 + B]], A, { l: 0.56, b: 1.8 }); }, { line: ln, soft: 1 });
      const eye = pal === 2 ? ['#262522', '#3a3833', '#4a4740'] : pal ? ['#ff8a1a', '#ffd84a', '#fffbd0'] : ['#e01c10', '#ff5a24', '#ffd0a0'];
      part(g => { for (const x of [-8.4, sd ? 8 : 8.4]) { const w = sd && x > 0 ? 3.6 : 4.6; g.e(x + lk, -26.4 + B, w, 3.6, '#140406'); g.e(x + lk + 0.4, -26.4 + B, w * 0.6, 2.2, eye[0]); g.e(x + lk + 0.4, -26.8 + B, w * 0.36, 1.3, eye[1]); g.d(x + lk, -27.2 + B, eye[2]); g.l(x + lk, -22.6 + B, x + lk - 0.6, -13 + B, G.h[pal === 2 ? 1 : 2], 2); g.l(x + lk, -22.6 + B, x + lk - 0.6, -15 + B, G.h[3], 1); } g.r(lk - 2.4, -17 + B, 1.6, 1.4, '#140406'); g.r(lk + 1, -17 + B, 1.6, 1.4, '#140406'); coil(g, -12.4 + lk, -18.4 + B, 3, A.h[1]); coil(g, 12.6 + lk * 0.8, -18.4 + B, 3, A.h[1], -1); coil(g, lk * 0.8, -41 + B, 3.4, A.h[1]); for (const x of [-11, -6.4, 6.4, 11]) g.r(x + lk * 0.7, -39.6 + B + Math.abs(x) * 0.14, 1.3, 2.8, pal === 2 ? '#383836' : pal ? '#ff9a2a' : G.h[2]); }, FLAT);
      part(g => { g.poly([[-14.6 + lk, -14.6 + B], [14.6 + lk, -14.6 + B], [13 + lk, -11 + B], [-13 + lk, -11 + B]], G, { l: 0.36, b: 1 }); }, { line: ln, soft: 1 }); part(g => { for (let i = -2; i <= 2; i++) g.spike(i * 5.2 + lk, -12.4 + B, Math.PI / 2 - i * 0.05, (jaw ? 6.4 : 4.6) + (Math.abs(i) === 2 ? 3 : 0), 3.4, Tk); }, { line: ln });
      if (pal === 1) part(g => { crack(g, [[-15, -44 + B], [-10, -39 + B], [-12.6, -34 + B], [-7, -31 + B]]); crack(g, [[16, -26 + B], [12, -21 + B], [15, -14 + B]]); crack(g, [[4, -47 + B], [7, -40 + B], [4 + lk, -35 + B]]); }, FLAT);
      if (pal === 2) part(g => { for (const P of [[[-14, -42], [-8, -35], [-12, -25], [-7, -16]], [[13, -39], [7, -28], [11, -18]]]) for (let i = 1; i < P.length; i++) g.l(P[i - 1][0], P[i - 1][1] + B, P[i][0], P[i][1] + B, '#1c1c1c', 1); }, FLAT);
      if (sd) horn(-1, 6, A);
    });
  }
  function cromSeg(r, v, pal) {
    const A = IDOL[pal || 0], G = GORE[pal || 0], D = v ? far(A, 0.14) : A, ln = A.line;
    return sprite(r * 2 + 26, r * 2 + 32, part => {
      part(g => { g.spike(0, -r * 1.9, -Math.PI / 2, r * 0.9 + 5, r * 0.62, A, 0.4); for (const s of [-1, 1]) { g.spike(s * r * 0.8, -r * 1.36, -Math.PI / 2 + s * 1.02, r * 0.6 + 4, r * 0.5, A, s * 0.8); g.spike(s * r * 0.9, -r * 0.62, s > 0 ? 0.24 : Math.PI - 0.24, r * 0.4 + 3, r * 0.4, Tk0(pal), -s * 0.7); } }, { line: ln });
      part(g => { g.blob(0, -r, r, r, 0, D, { gain: 0.72 }); }, { line: ln });
      part(g => { const q = r * 0.98; g.poly([[-q * 0.86, -r - q * 0.42], [0, -r - q * 0.94], [q * 0.86, -r - q * 0.42], [q * 0.94, -r + q * 0.04], [0, -r + q * 0.5], [-q * 0.94, -r + q * 0.04]], D, { l: 0.6, b: Math.max(1.4, r * 0.2), g: [-0.2, -0.16] }); }, { line: ln, soft: 1 });
      part(g => { coil(g, 0, -r * 1.2, Math.max(2.2, r * 0.4), A.h[1], v ? -1 : 1); g.l(-r * 0.66, -r * 0.5, 0, -r * 0.24, A.h[1], 1); g.l(r * 0.66, -r * 0.5, 0, -r * 0.24, A.h[1], 1); if (!v) { g.l(-r * 0.4, -r * 0.42, -r * 0.42, -r * 0.1, G.h[2], 1); g.d(r * 0.3, -r * 0.26, G.h[3]); } if (pal === 1) { crack(g, [[-r * 0.8, -r * 1.3], [-r * 0.3, -r * 0.94], [-r * 0.5, -r * 0.36]]); crack(g, [[-r * 0.3, -r * 0.94], [r * 0.4, -r * 0.8], [r * 0.7, -r * 0.34]]); } if (pal === 2) { g.l(-r * 0.6, -r * 1.5, 0, -r, '#1c1c1c'); g.l(0, -r, r * 0.4, -r * 0.4, '#1c1c1c'); } }, FLAT);
    });
  }
  const Tk0 = pal => TUSK[pal || 0], tailTip = pal => sprite(28, 46, part => { const A = IDOL[pal]; part(g => { g.tube([[0, 0, 5], [0, -6, 5.4], [0, -11, 4.4]], A, { tex: 'ring', rp: 3 }); g.blob(0, -14, 5.4, 4, 0, A, {}); g.blob(0, -19.6, 4.2, 3.4, 0, A, {}); g.spike(0, -21, -Math.PI / 2, 15, 6, TUSK[pal], 0); for (const s of [-1, 1]) g.spike(s * 3.4, -15, -Math.PI / 2 + s * 0.9, 8, 3.4, TUSK[pal], -s * 0.5); }, { line: A.line }); });

  /* ================= 三首火龍 艾連．特雷亨 ================= */
  const ELS = mat(['#0e0308', '#26070e', '#470c14', '#701618', '#9e2a1c', '#cc4e24', '#f68a3e'], { rim: '#5a2a5a', line: '#120408', fc: '#140610' }), OBS = mat(['#08060a', '#161018', '#2a1e28', '#443240', '#66505a', '#94808a', '#ccbcc0'], { rim: '#d8481c', line: '#0c0408' }), MAG = mat(['#4a0c08', '#8e1c08', '#d2440c', '#ff8420', '#ffc044', '#fff0a0'], { line: '#1a0604', amb: 0.34 }), ELW = mat(['#160408', '#320a0e', '#5a1210', '#8c2212', '#c4441a', '#f4822c', '#ffc864'], { line: '#120408' }), EC = M.bone;
  /* 三顆頭各有各的樣子：0 主首（後掠的長角）、1 前首（張開的頰鰭與額刀）、2 後首（盤捲的羊角） */
  function elHead(g, T, op, v, m) {
    const J = T.sub(1, 4, op * 0.056), h = (a, b, c, r, r1) => g.tube(bez(T(...a), T(...b), T(...c), 12, r * T.k, r1 || 0.5), OBS, { tex: 'ring', rp: 3 });
    if (v === 0) { h([-1, -5], [-14, -12], [-30, -8], 3.4); h([-2, -3], [-12, -4], [-21, 2], 2.6); } else if (v === 2) { const Q = spline([T(-1, -5, 3.6), T(-9, -13, 4), T(-18, -11, 3.6), T(-20, -2, 2.8), T(-13, 2, 2), T(-10, -3, 0.8)], 6); g.tube(Q, OBS, { tex: 'ring', rp: 3 }); }
    if (v === 1) { const w = (a, l) => { const o = T(-4, 1), e = [o[0] + Math.cos(T.a + a) * l * T.k, o[1] + Math.sin(T.a + a) * l * T.k]; return bez(o, [(o[0] + e[0]) / 2, (o[1] + e[1]) / 2], e, 8, 1.4 * T.k, 0.4); }, W = [w(2.2, 13), w(2.66, 18), w(3.16, 20), w(3.66, 19), w(4.1, 14)]; for (let i = 0; i < 4; i++) g.web(W[i], W[i + 1], ELW, { sag: 0.2, l0: 0.4, l1: 0.86, fold: 0.1 }); for (const q of W) g.tube(q, OBS, {}); } else for (const [u, q, a, l] of [[-4, 6, 2.6, 9], [-5, 2, 2.95, 10]]) { const p = T(u, q); g.spike(p[0], p[1], T.a + a, l * T.k, 4.4 * T.k, OBS, 0.4); }
    g.tube(J.m([[-3, 0, 4.4], [6, 2.2, 3.9], [14, 2.4, 3], [20, 1.4, 2.2], [23, 0, 1.4]]), far(m, 0.1), { belly: MAG, bw: 0.46, bp: 3.4 }); for (const [u, l] of [[3, 6], [10, 4.4], [18, 5]]) { const p = J(u, 4.2); g.spike(p[0], p[1], J.a + 1.9, l * T.k, 3 * T.k, OBS, 0.5); }
    if (op > 1.2) g.poly([T(1, 2), T(24, 1.6), J(21.6, -1.4), J(8, -0.6)], mat(['#1c0404', '#4a0c08', '#8e1c08']), { l: 0.36, b: 1 });
    g.tube(T.m([[-5, -1.5, 6.8], [2, -2.8, 7.2], [9, -2.4, 6], [15, -1.4, 4.9], [21, -1, 4.1], [26, 0.2, 2.8]]), m, { sc: 3.1, dir: -1 }); g.poly([T(0, -7), T(7, -11.4), T(15, -7.4), T(16, -4.4), T(9.4, -5.6), T(3, -4.4)], OBS, { l: 0.56, b: 2.2 });
    if (v === 1) { const p = T(3, -7); g.spike(p[0], p[1], T.a - 1.9, 16 * T.k, 6 * T.k, OBS, -0.8); } else if (v === 0) { const a = T(23.4, -3.4), b = T(17.4, -4.6); g.spike(a[0], a[1], T.a - 1.6, 8 * T.k, 4.6 * T.k, OBS, -0.6); g.spike(b[0], b[1], T.a - 1.8, 5 * T.k, 3.6 * T.k, OBS, -0.5); h([1, -7], [-8, -23], [-27, -24], 3.8); } else { const Q = spline([T(2, -6, 4.2), T(-6, -16, 4.6), T(-17, -17, 4.2), T(-22, -8, 3.4), T(-16, -1, 2.6), T(-10, -5, 1)], 7); g.tube(Q, OBS, { tex: 'ring', rp: 3.2 }); }
  }
  function elFace(g, T, op, hot, awake) {
    const J = T.sub(1, 4, op * 0.056), k = T.k; if (op > 1.2) { if (hot) for (const [c, z] of [['#d2440c', 1], ['#ff9a2a', 0.7], ['#fff0a0', 0.36]]) { const p = T(16, 3 + op * 0.45); g.e(p[0], p[1], (6 + op * 0.4) * z * k, (1.6 + op * 0.3) * z * k, c); } else { const a = J(5, 0), b = J(16, -1.6); g.l(a[0], a[1], b[0], b[1], '#e85a3a', 1.6); } for (let u = 7; u <= 23; u += 3.2) { const p = T(u, 2.4); g.spike(p[0], p[1], T.a + 1.6, (u > 19 ? 6 : 3.6) * k, 2.3 * k, EC, 0); } for (let u = 6; u <= 20; u += 3.6) { const p = J(u, 0); g.spike(p[0], p[1], J.a - 1.5, 3.2 * k, 2 * k, EC, 0); } }
    else { const a = T(4, 3.6), b = T(25, 3); g.l(a[0], a[1], b[0], b[1], '#1c0404', 1); for (const [u, l] of [[11, 2.6], [16, 2.8], [22, 5]]) { const p = T(u, 3); g.spike(p[0], p[1], T.a + 1.6, l * k, 2.2 * k, EC, 0); } }
    if (awake) { const a = T(8, -4.6), b = T(13.4, -3); g.l(a[0], a[1], b[0], b[1], '#0c0408', 2); const p = T(9.8, -3.4); g.r(p[0], p[1], 3 * k, 1.4 * k, '#ffd84a'); const q = T(11.8, -3); g.d(q[0], q[1], '#ffffff'); } else { const a = T(8, -3), b = T(13, -2.2); g.l(a[0], a[1], b[0], b[1], '#0c0408', 1.4); } const n = T(24.6, -1); g.d(n[0], n[1], hot ? '#ffc044' : '#0c0408');
  }
  function dragon(f, pose, awake, p) {
    return sprite(230, 176, (part, meta) => {
      const walk = pose === 'walk', br = p.op > 3.5, B = p.dn + (walk ? f & 1 : f === 1 || f === 2 ? 0.7 : 0), w = wob(f), w2 = wob(f, 0.3), sw = w * 3 + p.tl, st = walk ? [-5, 0, 5, 0][f] : p.st, nod = w, fl = p.fl + (p.fv ? 0 : [-6, 0, 8, 0][f]), tk = p.tk, op = p.op, so = awake ? Math.max(1, op * 0.7) : 0.6, ELF = far(ELS), OBF = far(OBS), hot = br || p.gl > 0.3, th = R((-2.28 - fl * 0.026) * 25) / 25, sp = R((0.92 + (p.fv ? 0.08 : 0)) * 20) / 20, wk = 'el' + th + '/' + sp;
      const hA = [p.hA[0], p.hA[1] + B + nod], hC = [p.hC[0], p.hC[1] + B - nod], hM = [p.hM[0], p.hM[1] + B + nod], mc = [12 + clamp((p.hM[0] - 44) * 0.5, -10, 7), -68 + B + clamp((p.hM[1] + 70) * 0.4, -10, 14)];
      part(g => PXW.wing(g, 0, 0, th + 0.22, sp, 0.78, OBF, far(ELW, 0.3), { cl: far(M.bone), l1: 0.7 }), { key: 'f' + wk, at: [16, -46 + B], box: 96, line: ELS.line });
      /* 尾巴、身體的脊線 */
      const SP = spline([[-88, -48 + sw * 1.5 + B * 0.5, 1.2], [-82, -34 + sw * 1.3, 2.6], [-70, -22 + sw * 0.8, 4.2], [-54, -16 + sw * 0.4, 6.4], [-38, -20 + B, 9], [-22, -26 + B, 12.6], [-4, -29 + B, 13.6], [12, -31 + B, 13.4], [22, -33 + B, 11]], 7), A = along(SP), lg = (g, x, y, s, k, m, c, fr) => { if (tk > 5) PXW.tuck(g, [x, y - tk * 0.4], fr ? [6.4, 4.6, 3.4, 3] : [8.6, 5.2, 3.8, 3.2], m, c, { sc: 3.2 }); else if (fr) PXW.leg(g, [x, y], [x - 4 + s * 0.2, y + 11], [x + 1 + s * 0.6, -11 + B * 0.4], [x + 3 + s, -3], [7.4, 4.8, 3.6, 3.2], m, c, { sc: 3.2 }); else PXW.leg(g, [x, y], [x + 7 + s * 0.3, y + 9], [x - 7 + s, -11 + B * 0.4], [x + s, -3], [10, 5.8, 4, 3.4], m, c, { sc: 3.4 }); void k; };
      part(g => { lg(g, -14, -26 + B, -st, 0, ELF, far(EC), 0); lg(g, 20, -28 + B, st, 0, ELF, far(EC), 1); }, { line: ELS.line });
      part(g => PXW.ridge(g, A, 8, A.len - 8, 7, 1, (u, i) => (6 + 9 * Math.sin(Math.min(1, u * 1.2) * Math.PI * 0.62)) * (i & 1 ? 0.68 : 1), OBS, { lean: 0.8, w: 0.6 }), { line: ELS.line }); part(g => { const e = A.at(2), a = e.a + Math.PI; for (const [d, l, z] of [[-0.9, 11, 5], [0.9, 11, 5], [-0.42, 16, 6], [0.42, 16, 6], [0, 22, 8]]) g.spike(e.x, e.y, a + d, l, z, OBS, 0); g.flame(bez([e.x - 6, e.y], [e.x - 14, e.y - 6], [e.x - 17 + w * 2, e.y - 18 + w2 * 2], 7, 3.4, 0.5), F.fire); }, { line: ELS.line });
      /* 三條頸子：背側黑曜石的刺，喉側是發亮的熔岩腹甲 */
      const neck = (P, r0, r1, m, hd, k, v, o2, aw, sd) => { const Q = spline(P.map((q, i) => [q[0], q[1], r0 + (r1 - r0) * i / (P.length - 1)]), 6), W = along(Q), e = W.at(W.len), T = frame(hd[0], hd[1], hd[2], k); part(g => PXW.ridge(g, W, 6, W.len - 3, 5.4, 1, (u, i) => 7 - u * 2 + (i & 1), v === 2 ? OBF : OBS, { lean: 0.7 }), { line: ELS.line }); part(g => g.tube(Q, m, { sc: 3.6, belly: MAG, bs: 1, bw: hot && aw ? 0.18 : 0.34, bp: 4, dir: -1 }), { line: ELS.line, soft: sd ? 1 : 0 }); part(g => elHead(g, T, o2, v, m), { line: ELS.line }); part(g => elFace(g, T, o2, br && aw, aw), FLAT); void e; return T; };
      const ang = (h, d) => clamp((h[1] - d) * 0.012, -0.5, 0.5), aM = ang(p.hM, -70) + (op > 5 ? 0.12 : 0), aC = ang(p.hC, -41) * 0.8 + 0.1, aA = ang(p.hA, -86) - 0.12;
      neck([[2, -36 + B], [-10, -52 + B], [-13 + hA[0] * 0.3, -68 + B], [hA[0] - 9, hA[1] + 6], [hA[0] - 2, hA[1]]], 9.4, 5.6, far(ELS, 0.16), [hA[0], hA[1], aA], 0.84, 2, so > 1 ? Math.min(6, so) : 0.6, awake);
      /* 軀幹、腹甲、胸口的火 */
      part(g => g.tube(SP, ELS, { sc: 5, dir: -1, belly: MAG, bs: 1, bw: 0.4, bp: 5, mark: (s, v) => { const c = Math.sin(s * 0.19 + v * 2.6) + Math.sin(s * 0.083 - v * 3.3); return Math.abs(c) < 0.075 && v < 0.3 && s > 40 ? MAG : v < -0.5 ? -0.14 : 0; } }), { line: ELS.line });
      if (p.gl > 0.3) part(g => { for (const [c, z] of [['#d2440c', 1], ['#ff9a2a', 0.72], ['#ffe88a', 0.4]]) g.e(18, -24 + B, 10 * p.gl * z, 7 * p.gl * z, c); }, FLAT);
      part(g => { g.blob(-20, -26 + B, 12.4, 13.4, 0.3, ELS, { sc: 5.2 }); lg(g, -17, -21 + B, st, 0, ELS, EC, 0); }, { line: ELS.line, soft: 1 });
      neck([[18, -30 + B], [32, -21 + B], [(42 + hC[0]) / 2 + 1, -20 + B + (hC[1] - B + 41) * 0.4], [hC[0] - 7, hC[1] + 7], [hC[0] - 2, hC[1] + 1]], 9.4, 5.8, ELS, [hC[0], hC[1], aC], 0.88, 1, so, awake, 1);
      part(g => { g.blob(19, -31 + B, 9.6, 11.4, 0.2, ELS, { sc: 5.2 }); lg(g, 19, -26 + B, -st, 0, ELS, EC, 1); }, { line: ELS.line, soft: 1 });
      const TM = neck([[11, -34 + B], [(11 + mc[0]) / 2 + 1, (-34 + B + mc[1]) / 2 - 2], [mc[0] + 5, mc[1] + 2], [(mc[0] + hM[0]) / 2 + 5, (mc[1] + hM[1]) / 2 - 3], [hM[0] - 3, hM[1]]], 11, 6.6, ELS, [hM[0], hM[1], aM], 1.04, 0, op, true, 1);
      part(g => PXW.wing(g, 0, 0, th, sp, 0.84, OBS, ELW, { cl: EC, l1: 0.94, vk: 0.12 }), { key: 'n' + wk, at: [-1, -42 + B], box: 102, line: ELS.line });
      part(g => { for (let i = 0; i < 10; i++) { const x = -56 + i * 12 + (f * 5) % 9, y = -8 - ((f * 9 + i * 13) % 58); g.d(x, y, i % 3 ? '#ff8420' : '#ffd84a'); if (i % 4 === 0) g.d(x + 1, y - 1, '#fff0a0'); } }, FLAT);
      const mo = TM(23, 4 + op * 0.4); meta.mouth = [mo[0], mo[1]]; meta.top = 100;
    });
  }

  PB.art({ dragon, cromHead, cromSeg, tailTip, balor, MAUL, beowulf, GSWORD, cethlenn, JAVELIN, queen, STAFF, dullahanFoot: foot, dullahanRide: ride, horseSpr, headSpr, SWORD });
})();
