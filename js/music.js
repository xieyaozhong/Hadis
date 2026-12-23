'use strict';
/* ===== 首領專屬配樂 =====
 * 全部用 Web Audio 即時合成：豎琴、音樂盒、鐘、錫口笛、長笛、提琴、銅管、合唱、管風琴、弦樂、貝斯，加上大鼓、小鼓、太鼓、手鼓、鑼、鈴鼓等打擊樂，
 * 共用一個殘響（自己產生的脈衝響應）與一條延遲。每首曲子是 16 小節（A 段 8＋B 段 8）的循環，前面有 2 小節前奏；
 * 首領進入第二階段後會多加幾層（弦樂頑固音型、八度疊奏、更密的鼓）。
 * 寫法：一格＝一個步進；音符如 'd5'、'f#4'、'bb3'；'-'＝延長前一個音；'.'＝休止。
 * 和弦如 'Dm'、'Bb'、'C#'：墊底和弦、貝斯、琶音都依當小節的和弦走。貝斯與琶音用「和弦內音」：1 根音、3 三音、5 五音、7 小七度、8 高八度根音、10、12、15。 */
const BMus = (() => {
  let DIST = null, ctx = null, bus, comp, revIn, dlyIn, nbuf, song = null, cur = '', n = 0, next = 0, phase = 0, out;
  const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const midi = s => { const m = /^([a-g])(#|b)?(-?\d)$/.exec(s); return (+m[3] + 1) * 12 + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const chordOf = s => { const m = /^([A-G])(#|b)?(m|dim)?/.exec(s); const r = PC[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return { r: (r + 12) % 12, q: m[3] === 'm' ? 3 : m[3] === 'dim' ? 3 : 4, dim: m[3] === 'dim' }; };
  const tone = (ch, d) => ({ 1: 0, 3: ch.q, 5: ch.dim ? 6 : 7, 7: 10, 8: 12, 10: 12 + ch.q, 12: 19, 15: 24 })[d];

  function impulse(sec) {                                 // 殘響：雙聲道、指數衰減的雜訊，前段稍微稀疏一點
    const L = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, L, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < L; i++) { const k = i / L; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 3.2) * (i < 600 ? i / 600 : 1); } }
    return b;
  }
  function init() {
    ctx = Sfx.ctx; out = ctx.createGain(); out.gain.value = 0; out.connect(Music.gain);
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.25; comp.connect(out);
    const lo = F('lowshelf', 140), hi = F('highshelf', 3800); lo.gain.value = -4; hi.gain.value = 5; lo.connect(hi); hi.connect(comp);   // 總線等化：收低頻、提亮高頻
    bus = ctx.createGain(); bus.gain.value = 0.85; bus.connect(lo);
    const rev = ctx.createConvolver(); rev.buffer = impulse(2.1); revIn = ctx.createGain(); revIn.gain.value = 1; revIn.connect(rev); const rg = ctx.createGain(); rg.gain.value = 0.55; rev.connect(rg); rg.connect(comp);
    const dl = ctx.createDelay(1.5), fb = ctx.createGain(), dw = ctx.createGain(); fb.gain.value = 0.3; dw.gain.value = 0.32; dlyIn = ctx.createGain(); dlyIn.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(dw); dw.connect(bus); dw.connect(revIn); BMus.dl = dl;
    DIST = ctx.createWaveShaper(); const cv = new Float32Array(512); for (let i = 0; i < 512; i++) cv[i] = Math.tanh((i / 256 - 1) * 3); DIST.curve = cv; const dg = G_(0.8); DIST.connect(dg); dg.connect(bus);
    nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  /* ---------- 小工具 ---------- */
  const G_ = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const O = (type, f, t, stop, det) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.start(t); o.stop(stop); return o; };
  const F = (type, f, q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q !== undefined) b.Q.value = q; return b; };
  const N = (t, stop) => { const s = ctx.createBufferSource(); s.buffer = nbuf; s.loop = true; s.start(t, Math.random() * 1.5); s.stop(stop); return s; };
  function send(node, dry, rv, dly) { const a = G_(dry); node.connect(a); a.connect(bus); if (rv) { const r = G_(rv); node.connect(r); r.connect(revIn); } if (dly) { const d = G_(dly); node.connect(d); d.connect(dlyIn); } }
  function adsr(g, t, a, peak, dec, sus, dur, rel) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(peak * sus, t + a, dec); const off = t + Math.max(dur, a + 0.01); g.gain.setTargetAtTime(0, off, rel); return off + rel * 6; }
  function vib(o, f, t, depth, rate, delay, end) { const l = O('sine', rate, t, end || t + 4), g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(f * depth, t + delay + 0.2); l.connect(g); g.connect(o.frequency); return l; }
  const stopAll = (os, at) => os.forEach(o => { try { o.stop(at); } catch (e) { } });

  /* ---------- 樂器 ---------- */
  const INST = {
    harp(t, f, dur, v) { const g = G_(0), s = t + 2.4, a = O('triangle', f, t, s), b = O('sine', f * 2, t, s), bg = G_(0.25), lp = F('lowpass', Math.min(6000, f * 6)); a.connect(g); b.connect(bg); bg.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + 2.2); g.connect(lp); send(lp, 0.75, 0.45, 0.12); },
    musicbox(t, f, dur, v) { const g = G_(0), s = t + 1.8, a = O('sine', f, t, s), b = O('sine', f * 4, t, s), bg = G_(0); a.connect(g); b.connect(bg); bg.connect(g); bg.gain.setValueAtTime(0.35 * v, t); bg.gain.exponentialRampToValueAtTime(0.0005, t + 0.25); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0005, t + 1.6); send(g, 0.6, 0.6, 0.25); },
    bell(t, f, dur, v, ratio = 3.5, len = 2.6) { const s = t + len + 0.2, c = O('sine', f, t, s), m = O('sine', f * ratio, t, s), mg = G_(0), g = G_(0); m.connect(mg); mg.connect(c.frequency); mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + len * 0.6); c.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + len); send(g, 0.6, 0.7, 0); },
    toll(t, f, dur, v) { INST.bell(t, f, dur, v, 1.41, 5); INST.bell(t, f * 2.01, dur, v * 0.3, 2.76, 3); },   // 喪鐘：低沉、長長的尾音
    whistle(t, f, dur, v) { const s = t + dur + 0.6, a = O('sine', f, t, s), b = O('triangle', f, t, s, 4), bg = G_(0.22), g = G_(0); vib(a, f, t, 0.007, 5.6, 0.18, s); vib(b, f, t, 0.007, 5.6, 0.18, s); a.connect(g); b.connect(bg); bg.connect(g);
      const nz = N(t, t + 0.12), nf = F('bandpass', f * 2, 2), ng = G_(0); nz.connect(nf); nf.connect(ng); ng.connect(g); ng.gain.setValueAtTime(0.5, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.1);   // 吹氣聲
      adsr(g, t, 0.025, v, 0.2, 0.85, dur, 0.07); send(g, 0.7, 0.45, 0.22); },
    flute(t, f, dur, v) { const s = t + dur + 0.8, a = O('sine', f, t, s), b = O('sine', f * 2, t, s), bg = G_(0.12), g = G_(0); vib(a, f, t, 0.005, 5, 0.25, s); a.connect(g); b.connect(bg); bg.connect(g);
      const nz = N(t, s), nf = F('bandpass', f * 1.5, 1.5), ng = G_(0.05); nz.connect(nf); nf.connect(ng); ng.connect(g); adsr(g, t, 0.07, v, 0.3, 0.8, dur, 0.12); send(g, 0.65, 0.6, 0.25); },
    fiddle(t, f, dur, v) { const s = t + dur + 0.6, a = O('sawtooth', f, t, s), b = O('sawtooth', f, t, s, 6), g = G_(0), bp = F('peaking', 2200, 1.2), lp = F('lowpass', 3800, 0.6); bp.gain.value = 6; vib(a, f, t, 0.008, 6.2, 0.12, s); vib(b, f, t, 0.008, 6.2, 0.12, s); a.connect(g); b.connect(g); g.connect(bp); bp.connect(lp); adsr(g, t, 0.035, v * 0.5, 0.15, 0.8, dur, 0.06); send(lp, 0.7, 0.4, 0.12); },
    brass(t, f, dur, v) { const s = t + dur + 0.6, a = O('sawtooth', f, t, s, -5), b = O('sawtooth', f, t, s, 5), g = G_(0), lp = F('lowpass', f * 1.2, 1.6); a.connect(lp); b.connect(lp); lp.connect(g);
      lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.linearRampToValueAtTime(Math.min(5200, f * 7), t + 0.09); lp.frequency.setTargetAtTime(Math.min(3600, f * 4), t + 0.09, 0.25); vib(a, f, t, 0.004, 5, 0.3, s);
      adsr(g, t, 0.045, v * 0.5, 0.3, 0.75, dur, 0.09); send(g, 0.7, 0.5, 0.06); },
    choir(t, f, dur, v) { const s = t + dur + 1.4, g = G_(0), sum = G_(1), os = [-9, 0, 8].map(d => O('sawtooth', f, t, s, d)); os.forEach(o => { vib(o, f, t, 0.004, 4.6, 0.3, s); o.connect(sum); });
      for (const [fq, q, gv] of [[760, 7, 1], [1150, 9, 0.6], [2650, 12, 0.25]]) { const bp = F('bandpass', fq, q), bg = G_(gv); sum.connect(bp); bp.connect(bg); bg.connect(g); }   // 「啊」的三個共振峰
      adsr(g, t, 0.28, v * 1.6, 0.6, 0.85, dur, 0.4); send(g, 0.55, 0.9, 0); },
    pad(t, f, dur, v) { const s = t + dur + 1.6, g = G_(0), lp = F('lowpass', 1300, 0.4), os = [-11, -3, 7].map(d => O('sawtooth', f, t, s, d)); os.forEach(o => o.connect(lp)); lp.connect(g); adsr(g, t, 0.45, v * 0.32, 0.8, 0.85, dur, 0.5); send(g, 0.6, 0.7, 0); },
    organ(t, f, dur, v) { const s = t + dur + 1, g = G_(0); [[1, 1], [2, 0.55], [3, 0.3], [4, 0.22], [6, 0.1], [0.5, 0.4]].forEach(([h, l]) => { const o = O('sine', f * h, t, s), og = G_(l); o.connect(og); og.connect(g); }); adsr(g, t, 0.06, v * 0.28, 0.5, 0.9, dur, 0.25); send(g, 0.55, 0.75, 0); },
    strings(t, f, dur, v) { const s = t + Math.min(0.45, dur + 0.2), a = O('sawtooth', f, t, s, 3), lp = F('lowpass', Math.min(4200, f * 5), 0.8), g = G_(0); a.connect(lp); lp.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.5, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.32, dur + 0.12)); send(g, 0.7, 0.35, 0); },
    pluck(t, f, dur, v) { const s = t + 1.2, a = O('triangle', f, t, s), b = O('sawtooth', f, t, s, 3), bg = G_(0.25), lp = F('lowpass', Math.min(5000, f * 4), 1), g = G_(0); a.connect(lp); b.connect(bg); bg.connect(lp); lp.connect(g); lp.frequency.setValueAtTime(Math.min(7000, f * 8), t); lp.frequency.exponentialRampToValueAtTime(Math.max(200, f * 1.5), t + 0.4);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.9); send(g, 0.7, 0.4, 0.1); },
    bass(t, f, dur, v) { const s = t + dur + 0.4, a = O('sawtooth', f, t, s), b = O('sine', f, t, s), bg = G_(0.45), lp = F('lowpass', 900, 2), g = G_(0); a.connect(lp); b.connect(bg); bg.connect(g); lp.connect(g); lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(380, t + 0.18);
      adsr(g, t, 0.005, v * 0.42, 0.15, 0.7, dur * 0.92, 0.04); send(g, 0.9, 0.08, 0); },
    dbass(t, f, dur, v) { const s = t + dur + 0.25, a = O('square', f, t, s), b = O('sawtooth', f * 1.003, t, s), lp = F('lowpass', 1400, 3), g = G_(0); a.connect(lp); b.connect(lp); lp.connect(g);   // 失真貝斯：每個音自己濾波，失真共用一個
      lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.15); adsr(g, t, 0.004, v * 0.3, 0.1, 0.75, dur * 0.9, 0.03); g.connect(DIST); },
    drone(t, f, dur, v) { const s = t + dur + 2, g = G_(0), lp = F('lowpass', 700, 1); [[f, 0], [f * 1.5, 4], [f * 2, -5]].forEach(([fq, d]) => { const o = O('sawtooth', fq, t, s, d); o.connect(lp); }); lp.connect(g); adsr(g, t, 0.8, v * 0.28, 1, 0.9, dur, 0.8); send(g, 0.6, 0.6, 0); }
  };
  /* ---------- 打擊樂 ---------- */
  function hitN(t, len, vol, type, fq, q, slide) { const s = N(t, t + len + 0.05), f = F(type, fq, q), g = G_(0); s.connect(f); f.connect(g); if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len); return g; }
  function hitO(t, f0, f1, len, vol, type = 'sine') { const o = O(type, f0, t, t + len + 0.05), g = G_(0); o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.6); o.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0005, t + len); return g; }
  const DRUM = {
    k: (t, v) => { send(hitO(t, 150, 42, 0.42, v * 0.8), 1, 0.05); send(hitN(t, 0.02, v * 0.3, 'lowpass', 2000, 0.5), 0.6, 0); },                                          // 大鼓
    s: (t, v) => { send(hitN(t, 0.2, v * 0.55, 'bandpass', 1900, 0.7), 0.8, 0.3); send(hitO(t, 220, 160, 0.1, v * 0.4, 'triangle'), 0.7, 0.2); },                        // 小鼓
    h: (t, v) => send(hitN(t, 0.045, v * 0.32, 'highpass', 7500, 0.7), 0.6, 0.1),                                                                                    // 閉合鈸
    o: (t, v) => send(hitN(t, 0.28, v * 0.18, 'highpass', 7000, 0.7), 0.55, 0.2),                                                                                    // 開放鈸
    t: (t, v) => { send(hitO(t, 120, 75, 0.45, v * 0.8), 0.9, 0.25); send(hitN(t, 0.05, v * 0.2, 'bandpass', 600, 1), 0.6, 0.1); },                                     // 低音通鼓
    T: (t, v) => { send(hitO(t, 190, 130, 0.35, v * 0.7), 0.9, 0.25); send(hitN(t, 0.04, v * 0.2, 'bandpass', 900, 1), 0.6, 0.1); },                                    // 高音通鼓
    x: (t, v) => { send(hitO(t, 78, 46, 1.1, v * 0.95), 0.95, 0.45); send(hitN(t, 0.12, v * 0.45, 'lowpass', 500, 0.8), 0.8, 0.3); },                                      // 太鼓
    b: (t, v) => { send(hitO(t, 105, 62, 0.28, v * 0.85), 0.9, 0.2); send(hitN(t, 0.06, v * 0.25, 'bandpass', 380, 1.4), 0.7, 0.1); },                                    // 愛爾蘭手鼓
    r: (t, v) => send(hitN(t, 0.025, v * 0.35, 'bandpass', 3200, 2), 0.7, 0.15),                                                                                     // 鼓框敲擊
    j: (t, v) => { for (let i = 0; i < 3; i++) send(hitN(t + i * 0.012, 0.09, v * 0.13, 'bandpass', 9500, 2.5), 0.6, 0.25); },                                         // 鈴鼓
    c: (t, v) => send(hitN(t, 1.8, v * 0.26, 'highpass', 4800, 0.6), 0.6, 0.6),                                                                                      // 銅鈸
    g: (t, v) => { const g = G_(0); [1, 1.48, 2.11, 2.73, 3.4, 4.2].forEach((r, i) => { const o = O('sine', 92 * r, t, t + 5); const og = G_(0.5 / (i + 1)); o.connect(og); og.connect(g); });       // 鑼
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.5, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0005, t + 4.6); send(g, 0.6, 0.8, 0); send(hitN(t, 2.2, v * 0.1, 'bandpass', 2500, 0.8), 0.5, 0.6); },
    m: (t, v, f) => { send(hitO(t, f, f * 0.98, 1.3, v * 0.9), 0.85, 0.5); send(hitN(t, 0.08, v * 0.25, 'lowpass', 300, 0.7), 0.7, 0.2); }                              // 定音鼓（音高跟著和弦根音）
  };

  /* ---------- 曲目 ---------- */
  const SONGS = {
    // 杜拉漢〈無頭騎士夜奔〉：D 小調 6/8 的騎馬節奏，喪鐘、提琴、低沉合唱
    dullahan: { bpm: 216, bar: 6, swing: 0.06, inst: { lead: 'fiddle', pad: 'choir', arp: 'strings', bass: 'bass' }, vol: { lead: 0.5, pad: 0.16, arp: 0.32, bass: 0.6 }, padOct: 3, arpOct: 4, bassOct: 2, toll: 2, timp: true,
      chords: ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'A', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'Bb', 'A', 'A'],
      lead: ['a4 - - d5 - e5', 'f5 - e5 d5 - a4', 'bb4 - - d5 - f5', 'e5 - d5 c5 - -', 'a4 - - d5 - e5', 'f5 - g5 a5 - f5', 'bb5 - a5 g5 - f5', 'e5 - c#5 a4 - -',
        'd6 - - bb5 - f5', 'e5 - g5 c6 - -', 'a5 - - f5 - d5', 'e5 - f5 a5 - -', 'bb5 - a5 g5 - d5', 'f5 - d5 bb4 - d5', 'e5 - - c#5 - e5', 'a5 - - - - .'],
      bass: ['1 . 1 1 . 1', '1 . 1 1 . 5'], arp: '1 5 8 5 3 5', arpPhase: 1,
      drums: ['k . h s h h', 'k . h s h k', 'k . h s h h', 'k . t s T t'], drums2: ['kc h h s h k', 'k h k s h k', 'k h h s h k', 'k T T s t t'] },
    // 烏娜〈仙丘的華爾滋〉：A 小調 3/4 華爾滋，長笛、音樂盒、豎琴，美但帶著危險
    queen: { bpm: 300, bar: 6, inst: { lead: 'flute', pad: 'pad', arp: 'harp', bass: 'pluck', lead2: 'musicbox' }, vol: { lead: 0.5, pad: 0.5, arp: 0.32, bass: 0.55, lead2: 0.22 }, padOct: 3, arpOct: 4, bassOct: 2,
      chords: ['Am', 'Am', 'D', 'D', 'F', 'G', 'Am', 'E', 'F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'E'],
      lead: ['e5 - - - a5 b5', 'c6 - b5 - a5 -', 'f#5 - - - e5 f#5', 'a5 - - - g5 f#5', 'e5 - - - c5 f5', 'd6 - b5 - g5 -', 'c6 - b5 - a5 -', 'g#5 - - - b5 -',
        'a5 - - - c6 -', 'b5 - - - d6 -', 'e6 - d6 - b5 -', 'c6 - - - a5 -', 'f5 - a5 - d6 -', 'd6 - c6 - b5 -', 'c6 - - - e6 -', 'g#5 - - - b5 -'],
      lead2Oct: 12, lead2Phase: 1,
      bass: ['1 . . . . .', '1 . . . 5 .'], arp: '1 5 8 10 8 5',
      drums: ['t . j . j .', 't . j . j .', 't . j . j .', 't . j . jr r'], drums2: ['tk . jh . jh .', 't . j . j .', 'tk . jh . jh .', 'm . T . t .'] },
    // 克羅姆．克魯赫〈黃金祭壇〉：E 弗里吉亞的儀式鼓樂，太鼓、鑼、持續低音與合唱詠唱
    crom: { bpm: 92, bar: 16, sub: 4, inst: { lead: 'choir', pad: 'drone', arp: 'pluck', bass: 'bass' }, vol: { lead: 0.42, pad: 0.6, arp: 0.36, bass: 0.42 }, padOct: 2, arpOct: 3, bassOct: 1, gong: 4,
      chords: ['Em', 'F', 'Em', 'Dm', 'Em', 'F', 'G', 'F', 'Am', 'G', 'F', 'Em', 'Am', 'G', 'F', 'E'],
      lead: ['e4 - - - - - - - g4 - - - f4 - - -', 'a4 - - - - - - - g4 - - - f4 - - -', 'e4 - - - - - - - - - - - . . . .', 'd4 - - - f4 - - - e4 - - - d4 - - -',
        'b4 - - - - - - - c5 - - - b4 - - -', 'a4 - - - - - - - c5 - - - a4 - - -', 'b4 - - - d5 - - - c5 - - - b4 - - -', 'a4 - - - - - - - f4 - - - - - - -',
        'e5 - - - - - - - c5 - - - e5 - - -', 'd5 - - - - - - - b4 - - - d5 - - -', 'c5 - - - a4 - - - c5 - - - f5 - - -', 'e5 - - - - - - - - - - - . . . .',
        'a4 - - - c5 - - - e5 - - - a5 - - -', 'g5 - - - f5 - - - e5 - - - d5 - - -', 'c5 - - - - - - - b4 - - - a4 - - -', 'g#4 - - - - - - - - - - - - - - -'],
      bass: ['1 - - - - - 1 - . . 1 - 5 - - -', '1 - - - - - 1 - 1 . 8 - 5 - 1 -'], arp: '1 . . 5 . . 8 . 1 . . 5 . 3 . .', arpPhase: 1,
      drums: ['x . . . . . x . . . x . t . t .', 'x . . . . . x . . . x . t . T T', 'x . . . . . x . . . x . t . t .', 'x . . x . . x . t . t . T T T T'],
      drums2: ['xk . r . k . xr . k . xr . tk . tr r', 'x . r k . r x . k r x . tk . Tr T', 'xk . r . k . xr . k . xr . tk . tr r', 'x k x k x k x k t t T T t t T T'] },
    // 火龍〈焚野〉：C 小調（和聲小調）的猛烈進行，失真貝斯十六分音符、銅管主旋律
    dragon: { bpm: 152, bar: 16, sub: 4, inst: { lead: 'brass', pad: 'choir', arp: 'strings', bass: 'dbass' }, vol: { lead: 0.55, pad: 0.12, arp: 0.3, bass: 0.48 }, padOct: 3, arpOct: 4, bassOct: 1, timp: true,
      chords: ['Cm', 'Cm', 'Ab', 'Bb', 'Cm', 'Cm', 'Fm', 'G', 'Ab', 'Bb', 'Gm', 'Cm', 'Fm', 'Ab', 'G', 'G'],
      lead: ['c5 - - - - - g4 - c5 - d5 - eb5 - - -', 'd5 - - - c5 - - - g4 - - - - - - -', 'ab4 - - - c5 - - - eb5 - - - ab5 - - -', 'g5 - - - f5 - - - d5 - - - bb4 - - -',
        'c5 - - - - - g4 - c5 - d5 - eb5 - - -', 'f5 - - - eb5 - - - d5 - - - c5 - - -', 'ab5 - - - g5 - - - f5 - - - c5 - - -', 'b4 - - - d5 - - - g5 - - - f5 - d5 -',
        'c6 - - - - - - - eb5 - - - ab5 - - -', 'bb5 - - - - - - - d5 - - - f5 - - -', 'g5 - - - bb5 - - - d6 - - - bb5 - - -', 'c6 - - - - - - - - - - - g5 - eb5 -',
        'f5 - - - ab5 - - - c6 - - - f6 - - -', 'eb6 - - - c6 - - - ab5 - - - eb5 - - -', 'd6 - - - b5 - - - g5 - - - d5 - - -', 'b5 - - - - - - - - - - - . . . .'],
      bass: ['1 . 1 1 8 . 1 1 1 . 1 1 8 . 5 .', '1 1 8 1 1 8 1 1 5 5 8 5 7 7 8 7'], arp: '8 5 3 5 8 5 3 5 8 5 3 5 10 8 5 3', arpPhase: 1,
      drums: ['k . h . s . h . k k h . s . h h', 'k . h . s . h . k . h k s . h h', 'k . h . s . h . k k h . s . h h', 'k . h . s . h k s s T T t t sc s'],
      drums2: ['kc . h k s . h k k k h k s . h k', 'k h h k s h h k k k h k s h k k', 'k . h k s . h k k k h k s . h k', 'k k s s k k s s T T T T t t sc sc'] },
    // 貝武夫〈鹿廳的最後一戰〉：A 小調的北方史詩，號角主旋律、戰鼓與男聲合唱
    beowulf: { bpm: 128, bar: 16, sub: 4, inst: { lead: 'brass', pad: 'choir', arp: 'fiddle', bass: 'bass', lead2: 'fiddle' }, vol: { lead: 0.58, pad: 0.2, arp: 0.18, bass: 0.45, lead2: 0.3 }, padOct: 3, arpOct: 4, bassOct: 1, timp: true, crash: 4,
      chords: ['Am', 'G', 'F', 'G', 'Am', 'Em', 'F', 'E', 'F', 'G', 'Am', 'Am', 'Dm', 'Em', 'F', 'E'],
      lead: ['a4 - - - - - - - e4 - - - a4 - b4 -', 'c5 - - - - - - - b4 - - - g4 - - -', 'a4 - - - - - - - f4 - - - a4 - c5 -', 'd5 - - - - - - - - - - - . . . .',
        'e5 - - - - - - - c5 - - - a4 - - -', 'b4 - - - - - - - g4 - - - e4 - - -', 'f4 - - - a4 - - - c5 - - - f5 - - -', 'e5 - - - - - - - - - - - g#4 - - -',
        'c5 - - - - - - - f5 - - - - - - -', 'd5 - - - - - - - g5 - - - - - - -', 'e5 - - - - - - - a5 - - - - - - -', 'g5 - - - f5 - - - e5 - - - c5 - - -',
        'd5 - - - - - - - f5 - - - a5 - - -', 'g5 - - - - - - - e5 - - - b4 - - -', 'c5 - - - - - - - a4 - - - c5 - d5 -', 'e5 - - - - - - - - - - - - - - -'],
      lead2Oct: -12, lead2Phase: 1,
      bass: ['1 - - - 1 - 5 - 1 - - - 8 - 5 -', '1 . 1 . 1 . 5 . 1 . 1 . 8 . 5 .'], arp: '1 . 5 . 8 . 5 . 1 . 5 . 8 . 10 .', arpPhase: 1,
      drums: ['x . . x . . x . k . t . k . T .', 'x . . x . . x . k . t . k T T .', 'x . . x . . x . k . t . k . T .', 'x . . x . . x . t t T T t t T T'],
      drums2: ['xk . h xk . h xk h sk . th . sk h T h', 'xk . h xk . h xk h sk . th . sk T T h', 'xk . h xk . h xk h sk . th . sk h T h', 'xk T T xk T T xk T sk t t t sk t sc t'] },
    // 巴羅爾〈邪眼睜開〉：C 小調的終局，管風琴、合唱、弦樂頑固音型與定音鼓，三全音的「邪眼」動機
    balor: { bpm: 140, bar: 16, sub: 4, inst: { lead: 'brass', pad: 'organ', arp: 'strings', bass: 'bass', lead2: 'choir' }, vol: { lead: 0.55, pad: 0.55, arp: 0.36, bass: 0.45, lead2: 0.3 }, padOct: 3, arpOct: 4, bassOct: 1, timp: true, toll: 4, crash: 4,
      chords: ['Cm', 'Ab', 'Fm', 'G', 'Cm', 'Db', 'G', 'G', 'Ab', 'Bb', 'Eb', 'G', 'Fm', 'Db', 'G', 'G'],
      lead: ['c5 - - - - - - - g4 - - - - - - -', 'ab4 - - - - - - - eb5 - - - c5 - - -', 'f5 - - - - - - - ab5 - - - f5 - - -', 'f#5 - - - - - - - g5 - - - - - - -',
        'c6 - - - - - - - bb5 - - - g5 - - -', 'ab5 - - - - - - - f5 - - - db5 - - -', 'd5 - - - b4 - - - g4 - - - b4 - - -', 'd5 - - - - - - - - - - - . . . .',
        'c5 - - - eb5 - - - ab5 - - - c6 - - -', 'bb5 - - - - - - - f5 - - - d5 - - -', 'eb5 - - - g5 - - - bb5 - - - eb6 - - -', 'd6 - - - - - - - b5 - - - g5 - - -',
        'ab5 - - - - - - - c6 - - - f6 - - -', 'f6 - - - - - - - db6 - - - ab5 - - -', 'g5 - - - b5 - - - d6 - - - f6 - - -', 'eb6 - - - d6 - - - b5 - - - g5 - - -'],
      lead2Oct: -12, lead2Phase: 1,
      bass: ['1 - - - - - - - 1 - - - 5 - - -', '1 . 1 1 . 1 1 . 1 . 1 1 5 . 8 .'], arp: '1 5 8 5 3 5 8 5 1 5 8 5 3 5 8 10',
      drums: ['k . . . s . . . k . k . s . . .', 'k . . . s . . . k . k . s . k .', 'k . . . s . . . k . k . s . . .', 'k . . . s . . . t t T T t t T T'],
      drums2: ['kc . h . s . h . k h k . s . h h', 'k . h k s . h . k h k . s . k h', 'k . h . s . h . k h k . s . h h', 'k k s k s k s s T T T T t t sc sc'] },
    // 凱思琳〈女先知的悲歌〉：E 小調 6/8 愛爾蘭哀歌，錫口笛、豎琴與手鼓；第二階段變成急促的里爾舞
    cethlenn: { bpm: 180, bar: 6, inst: { lead: 'whistle', pad: 'choir', arp: 'harp', bass: 'pluck', lead2: 'fiddle' }, vol: { lead: 0.5, pad: 0.18, arp: 0.32, bass: 0.5, lead2: 0.26 }, padOct: 3, arpOct: 4, bassOct: 2, fast: 1.25,
      chords: ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'B', 'C', 'D', 'G', 'Em', 'C', 'D', 'B', 'B'],
      lead: ['b4 - - e5 - f#5', 'g5 - f#5 e5 - -', 'd5 - - b4 - d5', 'a4 - - f#4 - a4', 'b4 - - e5 - g5', 'b5 - a5 g5 - e5', 'a5 - g5 e5 - c5', 'd#5 - - b4 - -',
        'e5 - - g5 - c6', 'b5 - a5 f#5 - d5', 'g5 - - b5 - d6', 'e6 - - b5 - g5', 'a5 - g5 e5 - g5', 'f#5 - - a5 - f#5', 'd#5 - - f#5 - b5', 'b5 - - - - .'],
      lead2Oct: -12, lead2Phase: 1,
      bass: ['1 . . 5 . .', '1 . 5 8 . 5'], arp: '1 5 8 10 8 5',
      drums: ['b . . r . .', 'b . . r . b', 'b . . r . .', 'b . r b r r'], drums2: ['b r b b r b', 'b r b b r r', 'b r b b r b', 'bk r b bk T t'] },
    // 紅白雙龍〈迪納斯．埃姆里斯〉：D 小調進行曲，銅管（紅龍）與高八度的長笛（白龍）一問一答
    ddraig: { bpm: 144, bar: 16, sub: 4, inst: { lead: 'brass', pad: 'choir', arp: 'strings', bass: 'dbass', lead2: 'flute' }, vol: { lead: 0.52, pad: 0.14, arp: 0.28, bass: 0.44, lead2: 0.34 }, padOct: 3, arpOct: 4, bassOct: 1, timp: true, crash: 4,
      chords: ['Dm', 'C', 'Bb', 'A', 'Dm', 'F', 'C', 'A', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'Bb', 'A', 'A'],
      lead: ['d5 - - - a4 - d5 - f5 - - - e5 - d5 -', 'e5 - - - c5 - - - g4 - - - c5 - e5 -', 'f5 - - - d5 - f5 - bb5 - - - a5 - f5 -', 'e5 - - - c#5 - - - a4 - - - - - - -',
        'a5 - - - f5 - a5 - d6 - - - c6 - a5 -', 'c6 - - - a5 - - - f5 - - - g5 - a5 -', 'g5 - - - e5 - g5 - c6 - - - g5 - e5 -', 'e5 - - - - - - - a5 - - - g5 - e5 -',
        'd6 - - - - - - - f5 - - - bb5 - - -', 'e6 - - - - - - - g5 - - - c6 - - -', 'f6 - - - e6 - d6 - a5 - - - d6 - - -', 'a5 - - - - - - - - - - - f5 - a5 -',
        'bb5 - - - g5 - bb5 - d6 - - - bb5 - g5 -', 'f5 - - - bb5 - - - d6 - - - f6 - - -', 'e6 - - - - - - - c#6 - - - a5 - - -', 'a5 - - - - - - - - - - - . . . .'],
      lead2Oct: 12, lead2Phase: 1,
      bass: ['1 . 1 . 8 . 1 1 5 . 1 . 8 . 5 .', '1 1 8 1 1 1 8 1 5 5 8 5 7 7 8 5'], arp: '1 3 5 8 5 3 1 3 5 8 10 8 5 3 5 8',
      drums: ['k . h . s . h k k . h k s . h .', 'k . h . s . h k k . h k s . T t', 'k . h . s . h k k . h k s . h .', 'k k h . s . h k T T t t s s s s'],
      drums2: ['kc . h k s . h k k k h k s . h k', 'k . h k s . h k k k h k s . T t', 'k . h k s . h k k k h k s . h k', 'k k s k k k s k T T t t sc s sc s'] },
    // 貝希爾〈與閃電賽跑〉：E 小調 7/8，少了半拍，永遠像要跌倒又沒跌倒
    beithir: { bpm: 158, bar: 14, sub: 4, inst: { lead: 'fiddle', pad: 'pad', arp: 'pluck', bass: 'dbass', lead2: 'strings' }, vol: { lead: 0.5, pad: 0.3, arp: 0.34, bass: 0.44, lead2: 0.2 }, padOct: 3, arpOct: 4, bassOct: 1, crash: 4,
      chords: ['Em', 'Em', 'C', 'D', 'Em', 'G', 'Am', 'B', 'C', 'D', 'Em', 'Em', 'Am', 'C', 'B', 'B'],
      lead: ['e5 - b4 - e5 - g5 - f#5 - e5 - b4 -', 'e5 - g5 - b5 - a5 - g5 - f#5 - e5 -', 'c5 - e5 - g5 - c6 - b5 - g5 - e5 -', 'd5 - f#5 - a5 - d6 - a5 - f#5 - d5 -',
        'b5 - - - g5 - - - e5 - - - - -', 'd6 - - - b5 - - - g5 - - - - -', 'c6 - b5 - a5 - e5 - a5 - c6 - e6 -', 'd#6 - - - b5 - - - f#5 - - - - -',
        'e6 - - - c6 - - - g5 - a5 - b5 -', 'f#6 - - - d6 - - - a5 - b5 - c6 -', 'g6 - f#6 - e6 - b5 - g5 - b5 - e6 -', 'b5 - - - - - - - - - - - - -',
        'a5 - c6 - e6 - c6 - a5 - e5 - c5 -', 'g5 - c6 - e6 - c6 - g5 - e5 - c5 -', 'f#5 - b5 - d#6 - b5 - f#5 - d#5 - b4 -', 'b5 - - - - - - - - - . . . .'],
      lead2Oct: -12, lead2Phase: 1,
      bass: ['1 . 1 . 5 . 1 . 8 . 5 . 1 .', '1 1 8 1 5 1 8 1 1 8 1 5 7 8'], arp: '1 5 8 5 1 5 8 5 10 8 5 3 5 8',
      drums: ['k . h . s . h . k . h . s .', 'k . h . s . h . k . h . s h', 'k . h . s . h . k . h . s .', 'k . h . s . t t T T s . s s'],
      drums2: ['kc h h h s h k h k h h h s h', 'k h k h s h k h k h k h s s', 'k h h h s h k h k h h h s h', 'k k s k s k t t T T s s sc s'] },
    // 公羊角蛇〈銀釜浮雕〉：A 小調的林中祭舞，長笛、豎琴與手鼓
    ramhorn: { bpm: 126, bar: 12, sub: 3, inst: { lead: 'flute', pad: 'pad', arp: 'harp', bass: 'pluck', lead2: 'brass' }, vol: { lead: 0.52, pad: 0.42, arp: 0.34, bass: 0.52, lead2: 0.26 }, padOct: 3, arpOct: 4, bassOct: 2, gong: 8,
      chords: ['Am', 'G', 'Am', 'Em', 'F', 'G', 'Am', 'Am', 'C', 'G', 'F', 'G', 'Am', 'Em', 'F', 'E'],
      lead: ['a4 - - c5 - - e5 - - d5 - c5', 'b4 - - d5 - - g5 - - - - -', 'a5 - g5 e5 - d5 c5 - - e5 - -', 'b4 - - - - - g4 - a4 b4 - -', 'c5 - - f5 - - a5 - - g5 - f5', 'd5 - - g5 - - b5 - - a5 - g5', 'c6 - b5 a5 - g5 e5 - - a5 - -', 'a5 - - - - - - - - - - -',
        'g5 - - e5 - - c6 - - b5 - g5', 'd6 - - b5 - - g5 - - - - -', 'a5 - - c6 - - f6 - - e6 - c6', 'd6 - - - - - b5 - - g5 - -', 'e6 - d6 c6 - a5 e5 - - a5 - -', 'g5 - - b5 - - e6 - - - - -', 'c6 - a5 f5 - a5 c6 - - d6 - -', 'b5 - - g#5 - - e5 - - - - -'],
      lead2Oct: -12, lead2Phase: 1,
      bass: ['1 - - 5 - - 8 - - 5 - -', '1 . 1 5 . 5 8 . 8 5 . 3'], arp: '1 5 8 10 8 5 1 5 8 12 10 8',
      drums: ['b . r j . r b . r j . r', 'b . r j . r b . r j r r', 'b . r j . r b . r j . r', 'b . r j . r b b r t T t'],
      drums2: ['bx . r j . b bx . r j . b', 'b r r j r b b r r j r b', 'bx . r j . b bx . r j . b', 'b r r j r b t t T T t T'] },
    // 奧利菲斯特〈吞了風笛手的河〉：D 大調里爾舞曲，錫口笛加上風箱似的持續低音，滑稽又停不下來
    oilliph: { bpm: 116, bar: 16, sub: 4, inst: { lead: 'whistle', pad: 'drone', arp: 'fiddle', bass: 'bass', lead2: 'organ' }, vol: { lead: 0.5, pad: 0.46, arp: 0.14, bass: 0.46, lead2: 0.2 }, padOct: 2, arpOct: 4, bassOct: 1, fast: 1.18,
      chords: ['D', 'D', 'C', 'D', 'D', 'G', 'C', 'A', 'G', 'D', 'C', 'D', 'G', 'A', 'D', 'D'],
      lead: ['d5 - f#5 - a5 - f#5 - d5 - f#5 a5 d6 - a5 -', 'b5 - a5 - f#5 - a5 - d5 - e5 - f#5 - d5 -', 'c5 - e5 - g5 - e5 - c5 - e5 g5 c6 - g5 -', 'a5 - f#5 - d5 - e5 - f#5 - - - - - - -',
        'd6 - a5 - f#5 - a5 - d6 - e6 - f#6 - d6 -', 'b5 - d6 - g5 - b5 - d6 - b5 - g5 - - -', 'e6 - c6 - g5 - c6 - e6 - d6 - c6 - g5 -', 'a5 - c#6 - e6 - c#6 - a5 - - - - - - -',
        'g5 - b5 - d6 - b5 - g5 - a5 - b5 - d6 -', 'a5 - f#5 - d5 - f#5 - a5 - d6 - a5 - f#5 -', 'g5 - e5 - c5 - e5 - g5 - c6 - g5 - e5 -', 'f#5 - d5 - a4 - d5 - f#5 - - - - - - -',
        'b5 - g5 - d5 - g5 - b5 - d6 - g6 - d6 -', 'c#6 - a5 - e5 - a5 - c#6 - e6 - a6 - e6 -', 'd6 - f#6 - a6 - f#6 - d6 - a5 - f#5 - a5 -', 'd5 - - - - - - - - - - - . . . .'],
      lead2Oct: -12, lead2Phase: 1,
      bass: ['1 - - - 5 - - - 1 - - - 8 - 5 -', '1 . 1 5 . 1 5 . 1 . 1 5 8 . 5 .'], arp: '. . 5 . . . 5 . . . 5 . . . 8 .',
      drums: ['b . r r b . r . b . r r b r r .', 'b . r r b . r . b . r r b b r r', 'b . r r b . r . b . r r b r r .', 'b . r r b . r . b b r b b r b b'],
      drums2: ['bk r r r b r r r bk r r r b r r r', 'bk r r r b r r r bk r r r b b r b', 'bk r r r b r r r bk r r r b r r r', 'bk r b r bk r b r t t T T t T t T'] },
    // 奎拉納赫〈紅湖之底〉：F 小調的沉重儀式，合唱、喪鐘與失真低音；長到最大時速度突然拉快
    caoranach: { bpm: 88, bar: 16, sub: 4, inst: { lead: 'choir', pad: 'organ', arp: 'strings', bass: 'dbass', lead2: 'brass' }, vol: { lead: 0.46, pad: 0.34, arp: 0.24, bass: 0.5, lead2: 0.34 }, padOct: 2, arpOct: 3, bassOct: 1, toll: 4, timp: true, fast: 1.42,
      chords: ['Fm', 'Fm', 'Db', 'C', 'Fm', 'Gb', 'Db', 'C', 'Bbm', 'Db', 'Gb', 'C', 'Fm', 'Db', 'C', 'C'],
      lead: ['f4 - - - - - - - ab4 - - - g4 - - -', 'f4 - - - - - - - c5 - - - - - - -', 'db5 - - - - - - - ab4 - - - f4 - - -', 'e4 - - - - - - - g4 - - - - - - -',
        'f5 - - - - - - - c5 - - - ab4 - - -', 'gb5 - - - - - - - db5 - - - bb4 - - -', 'ab5 - - - - - - - f5 - - - db5 - - -', 'g5 - - - - - - - e5 - - - c5 - - -',
        'bb5 - - - - - - - f5 - - - db5 - - -', 'ab5 - - - f5 - - - db5 - - - f5 - - -', 'bb5 - - - gb5 - - - db5 - - - gb5 - - -', 'c6 - - - - - - - g5 - - - e5 - - -',
        'ab5 - - - g5 - - - f5 - - - c5 - - -', 'f5 - - - - - - - ab5 - - - db6 - - -', 'c6 - - - - - - - - - - - bb5 - - -', 'g5 - - - e5 - - - c5 - - - . . . .'],
      lead2Oct: -12, lead2Phase: 1,
      bass: ['1 - - - . . 1 - 1 - - - 5 - 1 -', '1 . 1 1 8 . 1 1 1 . 1 1 7 . 5 .'], arp: '1 . 5 . 8 . 5 . 3 . 5 . 8 . 5 .',
      drums: ['x . . . . . x . . . x . . . . .', 'x . . . . . x . . . x . t . . .', 'x . . . . . x . . . x . . . . .', 'x . . . x . . . x . t . T T t t'],
      drums2: ['xk . h k s . h k xk . h k s . h k', 'xk . h k s . h k xk k h k s . t t', 'xk . h k s . h k xk . h k s . h k', 'xk k s k xk k s k T T t t sc s sc s'] },
    // 梅赫〈渡鴉之子〉：B 小調 6/8 的輓歌，提琴、音樂盒，大鼓是他的心跳；只剩一顆心時越跳越快
    meiche: { bpm: 158, bar: 6, inst: { lead: 'fiddle', pad: 'choir', arp: 'musicbox', bass: 'bass', lead2: 'whistle' }, vol: { lead: 0.48, pad: 0.18, arp: 0.24, bass: 0.5, lead2: 0.24 }, padOct: 3, arpOct: 5, bassOct: 2, fast: 1.3,
      chords: ['Bm', 'G', 'D', 'F#', 'Bm', 'Em', 'G', 'F#', 'G', 'A', 'D', 'Bm', 'Em', 'G', 'F#', 'F#'],
      lead: ['f#5 - - b5 - -', 'a5 - g5 d5 - -', 'f#5 - - a5 - d6', 'c#6 - - a#5 - -', 'b5 - - d6 - f#6', 'e6 - d6 b5 - g5', 'b5 - - d6 - b5', 'a#5 - - f#5 - -',
        'g5 - b5 d6 - -', 'a5 - c#6 e6 - -', 'f#6 - e6 d6 - a5', 'b5 - - f#5 - -', 'g5 - b5 e6 - d6', 'd6 - b5 g5 - b5', 'c#6 - - f#6 - e6', 'c#6 - - - - .'],
      lead2Oct: 12, lead2Phase: 1,
      bass: ['1 - . . 5 .', '1 . 5 8 . 5'], arp: '1 5 8 10 8 5',
      drums: ['x . x . . .', 'x . x . . .', 'x . x . . .', 'x . x . r r'], drums2: ['xk . x h r h', 'xk . x h r h', 'xk . x h r h', 'xk t x T t T'] }
  };

  /* ---------- 排程 ---------- */
  const tokens = s => s.trim().split(/\s+/);
  function hold(arr, i) { let k = 1; while (i + k < arr.length && arr[i + k] === '-') k++; return k; }
  function play(id) {
    if (!ctx) init(); song = SONGS[id] || null; cur = id; n = 0; phase = 0; next = ctx.currentTime + 0.12;
    if (song) { BMus.dl.delayTime.value = Math.min(1.4, 3 * 60 / song.bpm / (song.sub || 1)); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setValueAtTime(out.gain.value, ctx.currentTime); out.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.6); }
  }
  function stop() { if (ctx && song) { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setValueAtTime(out.gain.value, ctx.currentTime); out.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2); } song = null; cur = ''; }
  function tick(c) {
    if (!song) return;
    const S = song, stepDur = 60 / S.bpm / (S.sub || 1);   // 有 sub 的曲子 bpm 是四分音符，一格是 1/sub 拍；6/8、3/4 的曲子 bpm 直接是八分音符
    if (next < c.currentTime - 0.25) next = c.currentTime + 0.05;   // 關掉配樂或切到背景後回來：從現在接著播，不補播漏掉的音
    while (next < c.currentTime + 0.3) {
      const bar = Math.floor(n / S.bar), si = n % S.bar, intro = bar < 2, sb = intro ? 0 : (bar - 2) % 16, t = Math.max(next, c.currentTime + 0.01);
      if (si === 0) phase = G.boss && !G.boss.dead ? (G.boss.phase || 0) : phase;
      const ph = phase, ch = chordOf(S.chords[sb]), sd = stepDur * (ph && S.fast ? 1 / S.fast : 1), I = S.inst, V = S.vol;
      // 墊底和弦（每小節一次）
      if (si === 0) { const base = 12 * (S.padOct + 1) + ch.r; for (const iv of [0, ch.q, ch.dim ? 6 : 7, 12]) INST[I.pad](t, hz(base + iv), sd * S.bar * 0.98, V.pad / 2.2); }
      // 鐘聲、鑼、銅鈸、定音鼓
      if (si === 0 && S.toll && bar % S.toll === 0) INST.toll(t, hz(12 * 4 + ch.r), 4, 0.22);
      if (si === 0 && S.gong && bar % S.gong === 0) DRUM.g(t, 0.8);
      if (si === 0 && S.crash && !intro && sb % S.crash === 0 && ph) DRUM.c(t, 0.8);
      if (S.timp && ph && !intro && (si === 0 || (sb % 4 === 3 && si >= S.bar - 2))) DRUM.m(t, 0.7, hz(12 * 2 + ch.r));
      // 鼓
      const dp = (ph && S.drums2 ? S.drums2 : S.drums)[sb % 4], dtok = tokens(dp)[si] || '.';
      for (const ch2 of dtok) if (ch2 === 'm') DRUM.m(t, 0.7, hz(12 * 3 + ch.r)); else if (DRUM[ch2]) DRUM[ch2](t, 0.8);
      // 貝斯
      const bt = tokens(S.bass[ph ? 1 : 0]), btk = bt[si];
      if (btk && btk !== '.' && btk !== '-') { const k = hold(bt, si); INST[I.bass](t, hz(12 * (S.bassOct + 1) + ch.r + tone(ch, +btk)), sd * k, V.bass); }
      // 琶音／頑固音型
      if ((ph >= (S.arpPhase || 0)) && !intro) { const at = tokens(S.arp), atk = at[si]; if (atk && atk !== '.' && atk !== '-') INST[I.arp](t, hz(12 * (S.arpOct + 1) + ch.r + tone(ch, +atk)), sd * 0.9, V.arp); }
      // 主旋律（第二階段可加上八度疊奏或副旋律）
      if (!intro) {
        const lt = tokens(S.lead[sb]), ltk = lt[si];
        if (ltk && ltk !== '.' && ltk !== '-') {
          const k = hold(lt, si), m = midi(ltk); INST[I.lead](t, hz(m), sd * k * 0.96, V.lead);
          if (I.lead2 && ph >= (S.lead2Phase || 0)) INST[I.lead2](t, hz(m + (S.lead2Oct || 12)), sd * k * 0.96, V.lead2);
        }
      }
      const sw = S.swing ? (si % 2 === 0 ? 1 + S.swing : 1 - S.swing) : 1;
      next += sd * sw; n++;
    }
  }
  return { play, stop, tick, get on() { return !!song; }, get id() { return cur; }, SONGS, reset() { ctx = null; song = null; cur = ''; } };   // reset：換了 AudioContext（測試時離線算音檔）
})();
