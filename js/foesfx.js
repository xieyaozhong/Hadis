'use strict';
/* ===== HADIS 彼世歸途 — 敵人的音效 =====
   assets/sfx/foes.bin 裡是三百多段短音效（CC0 錄音裁切、變調、疊合，加上離線合成的火焰、喉音與電光；產生方式見 assets/sfx/build/），
   同名的音效還沒解碼好、或抓不到檔案時，退回下面 Sfx.FX 的即時合成版。
   Sfx.at(名稱, 位置)：播一次，依位置左右偏移、離畫面越遠越小聲。
   Sfx.hold(代號, 名稱, 位置)：持續音效（噴火、飛行、奔馳、漩渦…），動作進行中每一格呼叫一次；一停止呼叫（結束、倒下、暫停）就自己淡出。
   每一種敵人的起手聲（w）、出手聲（s）、射擊聲（shot）、落點聲（hit）、咆哮（r）、倒下（d）見最下面的 FOE_SND。 */
Object.assign(Sfx, {
  bus: null, busy: [], bank: {}, loops: {}, held: {}, pickd: {}, LEVEL: 0.42,
  /* 音效包：開頭 4 個位元組是索引長度，接著 JSON 索引 {名稱: [[起點, 長度, 循環秒數?], …]}，後面是一段段 mp3 */
  async load() {
    if (this.pack || (this.tries = (this.tries || 0) + 1) > 3) return; this.pack = 1;
    try {
      const b = await (await fetch('assets/sfx/foes.bin')).arrayBuffer(), n = new DataView(b).getUint32(0, true), idx = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      let dec; try { dec = new OC(1, 1, 24000); } catch (e) { dec = new OC(1, 1, 44100); }   // 用 24kHz 解碼，記憶體省一半
      const one = q => new Promise((ok, no) => { const r = dec.decodeAudioData(b.slice(4 + n + q[0], 4 + n + q[0] + q[1]), ok, no); if (r && r.catch) r.catch(no); });
      const first = ['fire_start', 'fire_loop', 'fire_end', 'growl', 'bite', 'slam', 'explode', 'roar'], names = first.concat(Object.keys(idx).filter(k => !first.includes(k)));
      for (let v = 0; v < 8; v++) for (const k of names) { const q = idx[k] && idx[k][v]; if (!q) continue; const a = await one(q); if (q[2]) this.loops[k] = { buf: a, L: q[2] }; else (this.bank[k] = this.bank[k] || []).push(a); }   // 每種先各解一段，再補上變化
      this.ready = true;
    } catch (e) { this.pack = 0; this.failed = true; }
  },
  samp(n) {                                                  // 從音效包挑一段：不連續挑同一段，音高每次差一點點
    const L = this.bank[n]; if (!L || !L.length) return false; const c = this.ctx; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === this.pickd[n]) i = (i + 1) % L.length; this.pickd[n] = i;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = L[i]; s.playbackRate.value = 0.95 + Math.random() * 0.1; g.gain.value = this.LEVEL; s.connect(g); g.connect(this.bus || this.master); s.start(); return true;
  },
  place(o) {                                                 // 位置 → 左右偏移與遠近音量
    if (!o || o.x === undefined || !G.vw) return [0, 1]; const x = sX(o.x, o.y), y = sY(o.x, o.y), out = Math.max(0, -x, x - G.vw, -y, y - G.vh) / Math.max(G.vw, G.vh); return [clamp((x / G.vw - 0.5) * 1.5, -0.75, 0.75), clamp(1 - out * 1.6, 0.18, 1)];
  },
  hold(id, n, o, v, rate) {
    if (!SAVE.sfx || !this.ctx) return; const B = this.loops[n]; if (!B) return; const c = this.ctx, now = c.currentTime, [pan, k] = this.place(o), vol = (v || 1) * k * this.LEVEL; let h = this.held[id];
    if (!h || h.end < now || h.n !== n) { for (const k in this.held) if (this.held[k].end < now) delete this.held[k]; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = B.buf; s.loop = true; s.loopStart = 0.15; s.loopEnd = 0.15 + B.L; g.gain.value = 0; s.connect(g); if (p) { g.connect(p); p.connect(this.master); } else g.connect(this.master); s.start(now, 0.15 + Math.random() * B.L * 0.9); h = this.held[id] = { n, s, g, p }; }
    const q = h.g.gain; q.cancelScheduledValues(now); q.setTargetAtTime(vol, now, 0.045); q.setTargetAtTime(0, now + 0.16, 0.08); if (h.p) h.p.pan.setTargetAtTime(pan, now, 0.05); h.s.playbackRate.setTargetAtTime(rate || 1, now, 0.08); h.s.stop(now + 0.75); h.end = now + 0.6;
  },
  /* 響度校正：離線算過每個聲音的響度，太小的補上來、太大的壓下去，讓每一種攻擊都聽得到 */
  GAIN: { pant: 3, paw: 2.6, roll: 4, whisper: 4, rattle: 3.5, skitter: 3.4, crackle: 3.2, draw: 3.4, leaves: 2.8, spinaxe: 3, leap: 2.6, chain: 2.6, flap: 2.6, vortex: 2.4, caw: 2.4, bellows: 2.6, creak: 2.4, coins: 2, ravenfly: 2.2, laugh: 2.2, spear: 1.9, thorn: 1.9, unsheathe: 1.8, feather: 1.8, spark: 1.7, hoof: 1.7, snort: 1.7, claw: 1.6, coinboom: 1.6, toss: 1.6, flame: 1.6, shoot: 1.6, slash: 1.7, gust: 1.5, chainout: 1.5, silver: 1.5, heft: 1.5, quill: 1.5, hiss: 1.5, arrowhit: 1.4, bone: 1.4, spinup: 1.4, fairy: 1.4, charge: 1.3, ravenhit: 1.3, moan: 0.7, sing: 0.7, omen: 0.75, anvil: 0.8, axeground: 0.85 },
  at(n, o, v) {
    if (!SAVE.sfx || !this.ctx || !n) return; const c = this.ctx, now = c.currentTime; if (this.last[n] && now - this.last[n] < 0.035) return;
    this.busy = this.busy.filter(t => now - t < 0.13); if (this.busy.length > 9) return;   // 同一瞬間最多疊十個聲音，免得糊成一團
    const [pan, k] = this.place(o), vol = (v || 1) * k * (this.bank[n] ? 1 : this.GAIN[n] || 1);   // 左右聲道跟著敵人在畫面上的位置
    const g = c.createGain(); g.gain.value = vol; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.master); } else g.connect(this.master);
    this.busy.push(now); this.bus = g; try { this.play(n); } finally { this.bus = null; }
  },
  /* 喉嚨：鋸齒波過共振峰濾波，可加顫音（vib）與低吼的顆粒（trem） */
  voice(o) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (o.delay || 0), d = o.dur, a = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), k = 0.94 + Math.random() * 0.12;
    a.type = o.type || 'sawtooth'; a.frequency.setValueAtTime(o.f * k, t); if (o.m) a.frequency.exponentialRampToValueAtTime(o.m * k, t + d * 0.4); a.frequency.exponentialRampToValueAtTime((o.f2 || o.f) * k, t + d);
    f.type = o.low ? 'lowpass' : 'bandpass'; f.frequency.setValueAtTime(o.form || 700, t); if (o.form2) f.frequency.exponentialRampToValueAtTime(o.form2, t + d); f.Q.value = o.q || 1.4;
    const at = Math.min(o.at || 0.03, d * 0.4); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + at); g.gain.setValueAtTime(o.vol, t + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const lfo = (hz, amt, to) => { const l = c.createOscillator(), q = c.createGain(); l.frequency.value = hz; q.gain.value = amt; l.connect(q); q.connect(to); l.start(t); l.stop(t + d + 0.02); };
    if (o.vib) lfo(o.vibHz || 6, o.vib, a.frequency); a.connect(f);
    if (o.trem) { const q = c.createGain(); q.gain.value = 0.6; lfo(o.trem, 0.4, q.gain); f.connect(q); q.connect(g); } else f.connect(g);
    g.connect(this.bus || this.master); a.start(t); a.stop(t + d + 0.03);
  },
  /* 金屬：好幾個不成整數比的泛音一起響 */
  ring(f, dur, vol, delay, soft) { [1, 2.76, 5.4, 8.93].forEach((m, i) => this.tone(f * m, dur / (1 + i * 0.7), soft ? 'sine' : 'triangle', vol / (1 + i * 0.9), 0, delay || 0)); },
  reps(n, gap, fn) { for (let i = 0; i < n; i++) fn(i * gap, i); }
});
const PENTA = [294, 330, 392, 440, 494, 587, 659, 784];
Sfx.FX = {
  /* ---------- 喉嚨 ---------- */
  growl() { this.voice({ f: 95, f2: 70, dur: 0.42, vol: 0.3, form: 480, trem: 27 }); this.noise(0.36, 0.06, 420, 0.8); },
  bite() { this.noise(0.05, 0.28, 2600, 1, 'highpass'); this.noise(0.07, 0.3, 900, 1.2, 'bandpass', 0.045, -400); this.tone(180, 0.08, 'square', 0.09, -90, 0.045); },
  chomp() { this.noise(0.06, 0.3, 2200, 0.8, 'highpass'); this.tone(110, 0.16, 'square', 0.14, -60); this.noise(0.14, 0.34, 420, 0.8, 'lowpass', 0.02, -200); this.ring(620, 0.06, 0.04, 0.01); },
  grunt() { this.voice({ f: 135, f2: 88, dur: 0.24, vol: 0.34, form: 620, q: 1.1 }); },
  giant() { this.voice({ f: 78, m: 96, f2: 52, dur: 0.6, vol: 0.42, form: 380, trem: 13 }); this.noise(0.45, 0.1, 260, 0.7, 'lowpass'); },
  beast() { this.voice({ f: 58, m: 82, f2: 40, dur: 0.75, vol: 0.44, form: 330, form2: 210, trem: 19 }); this.noise(0.6, 0.16, 300, 0.7, 'lowpass', 0, -140); },
  dragon() { this.voice({ f: 64, m: 118, f2: 46, dur: 0.85, vol: 0.44, form: 460, form2: 260, trem: 23 }); this.noise(0.7, 0.2, 900, 0.6, 'bandpass', 0.05, -600); },
  boar() { this.voice({ f: 210, m: 320, f2: 120, dur: 0.5, vol: 0.32, form: 820, form2: 480, trem: 31 }); this.noise(0.2, 0.2, 620, 1.2, 'bandpass', 0.36, -260); },
  snort() { this.noise(0.13, 0.32, 760, 1, 'bandpass', 0, -340); this.noise(0.17, 0.28, 620, 1, 'bandpass', 0.17, -320); this.voice({ f: 100, f2: 74, dur: 0.18, vol: 0.12, form: 420, delay: 0.16 }); },
  neigh() { this.voice({ f: 620, m: 980, f2: 330, dur: 0.72, vol: 0.27, form: 1500, form2: 900, vib: 90, vibHz: 13, q: 1 }); this.noise(0.2, 0.18, 700, 1, 'bandpass', 0.6, -300); },
  moan() { this.voice({ f: 210, m: 262, f2: 165, dur: 0.6, vol: 0.24, type: 'triangle', form: 620, vib: 9, vibHz: 5, at: 0.12, low: 1 }); this.noise(0.5, 0.06, 900, 1.6); },
  wail() { this.voice({ f: 520, m: 940, f2: 610, dur: 0.8, vol: 0.2, form: 1700, vib: 26, vibHz: 7, at: 0.1, q: 1 }); this.voice({ f: 528, m: 955, f2: 600, dur: 0.8, vol: 0.12, type: 'triangle', form: 1500, vib: 20, vibHz: 6, at: 0.12, q: 0.8 }); },
  howl() { this.voice({ f: 180, m: 420, f2: 260, dur: 0.75, vol: 0.28, form: 760, vib: 10, vibHz: 6, at: 0.09 }); },
  warcry() { this.voice({ f: 330, m: 440, f2: 290, dur: 0.34, vol: 0.3, form: 1250, q: 1 }); this.noise(0.16, 0.05, 2400, 1); },
  witch() { this.reps(5, 0.1, (d, i) => this.voice({ f: 430 - i * 26, f2: 330 - i * 20, dur: 0.1, vol: 0.26, form: 1350, delay: d, q: 1.2 })); },
  cackle() { this.reps(4, 0.075, (d, i) => this.voice({ f: 560 + (i % 2) * 90, f2: 460, dur: 0.075, vol: 0.24, form: 1700, delay: d })); },
  giggle() { this.reps(4, 0.085, (d, i) => this.voice({ f: 700 - i * 40, f2: 780 - i * 40, dur: 0.08, vol: 0.16, type: 'triangle', form: 1500, low: 1, delay: d })); },
  laughbig() { this.reps(5, 0.14, (d, i) => this.voice({ f: 150 - i * 8, f2: 104, dur: 0.14, vol: 0.38, form: 560, delay: d })); },
  hiss() { this.noise(0.32, 0.16, 5200, 1, 'bandpass', 0, -1400); this.voice({ f: 340, f2: 220, dur: 0.24, vol: 0.1, form: 1400, trem: 34 }); },
  hissbig() { this.noise(0.45, 0.24, 3400, 0.7, 'bandpass', 0, -1700); this.noise(0.3, 0.12, 700, 0.8, 'bandpass', 0, -300); },
  pant() { this.noise(0.2, 0.09, 760, 1.1, 'bandpass', 0, -260); this.noise(0.24, 0.08, 620, 1.1, 'bandpass', 0.3, -220); },
  eagle() { this.voice({ f: 2300, m: 2650, f2: 1500, dur: 0.55, vol: 0.13, form: 2500, vib: 90, vibHz: 27, q: 0.8 }); this.noise(0.36, 0.05, 3600, 2); },
  chant() { this.voice({ f: 147, f2: 147, dur: 0.6, vol: 0.2, form: 520, form2: 900, vib: 3, at: 0.1 }); this.voice({ f: 220, f2: 220, dur: 0.6, vol: 0.12, form: 640, form2: 1100, vib: 4, at: 0.12 }); },
  sing() { this.voice({ f: 440, m: 587, f2: 494, dur: 0.8, vol: 0.18, type: 'triangle', form: 1300, low: 1, vib: 8, vibHz: 6, at: 0.12 }); this.voice({ f: 660, m: 880, f2: 740, dur: 0.8, vol: 0.07, type: 'triangle', form: 1900, low: 1, vib: 10, vibHz: 6, at: 0.16 }); },
  whisper() { this.reps(5, 0.09, (d, i) => this.noise(0.08, 0.17, [2600, 1700, 3400, 2100, 2900][i], 3, 'bandpass', d, -500)); },
  insult() { this.voice({ f: 310, f2: 190, dur: 0.15, vol: 0.28, type: 'square', form: 900 }); this.noise(0.05, 0.16, 3000, 1, 'highpass'); },
  ravenfly() { this.reps(4, 0.06, d => this.noise(0.06, 0.2, 620, 0.9, 'bandpass', d, 300)); this.voice({ f: 640, f2: 460, dur: 0.12, vol: 0.12, form: 1500, trem: 44, delay: 0.1 }); },
  ravenhit() { this.reps(3, 0.045, d => this.noise(0.05, 0.24, 1500, 1, 'bandpass', d, -700)); this.voice({ f: 720, f2: 400, dur: 0.18, vol: 0.18, form: 1500, trem: 40 }); this.noise(0.18, 0.24, 360, 0.7, 'lowpass', 0, -200); },
  /* ---------- 身體 ---------- */
  paw() { this.noise(0.09, 0.2, 480, 0.8, 'lowpass', 0, -240); this.noise(0.07, 0.08, 1900, 1, 'bandpass', 0.02, -900); },
  hoof() { this.tone(210, 0.05, 'square', 0.1, -110); this.noise(0.05, 0.22, 1100, 1.2, 'bandpass', 0, -500); this.noise(0.09, 0.18, 300, 0.8, 'lowpass', 0.01, -140); },
  leap() { this.noise(0.24, 0.2, 520, 0.7, 'bandpass', 0, 1300); this.noise(0.08, 0.2, 260, 0.8, 'lowpass'); },
  land() { this.noise(0.12, 0.28, 340, 0.8, 'lowpass', 0, -180); this.tone(80, 0.12, 'sine', 0.24, -30); },
  stomp() { this.noise(0.2, 0.36, 300, 0.7, 'lowpass', 0, -180); this.tone(66, 0.24, 'sine', 0.42, -30); this.noise(0.12, 0.1, 1400, 1, 'bandpass', 0.05, -800); },
  kick() { this.noise(0.12, 0.26, 1500, 0.7, 'bandpass', 0, -1000); this.tone(150, 0.1, 'triangle', 0.24, -80, 0.03); this.noise(0.07, 0.24, 620, 1, 'bandpass', 0.03, -300); },
  rush() { this.noise(0.34, 0.26, 520, 0.6, 'bandpass', 0, 1100); this.tone(90, 0.2, 'triangle', 0.16, -30); },
  claw() { this.reps(3, 0.045, d => this.noise(0.08, 0.24, 3600, 1.1, 'bandpass', d, -2200)); },
  skitter() { this.reps(9, 0.042, (d, i) => this.noise(0.025, 0.24, 2300 + (i % 3) * 500, 2.2, 'bandpass', d)); },
  dive() { this.noise(0.5, 0.3, 3000, 0.8, 'bandpass', 0, -2500); this.tone(900, 0.45, 'sine', 0.06, -640); },
  feather() { this.reps(3, 0.03, d => this.noise(0.1, 0.18, 4200, 1.3, 'bandpass', d, -2600)); },
  roll() { this.reps(7, 0.065, (d, i) => { this.noise(0.07, 0.24, 260, 0.8, 'lowpass', d, -90); if (i % 2) this.noise(0.03, 0.08, 2600, 2, 'bandpass', d); }); },
  spinup() { this.tone(80, 0.5, 'sawtooth', 0.09, 330); this.noise(0.5, 0.15, 500, 1.4, 'bandpass', 0, 2200); },
  tongue() { this.noise(0.12, 0.26, 700, 1.2, 'bandpass', 0, 1700); this.noise(0.08, 0.24, 1500, 0.8, 'bandpass', 0.1, -1100); this.tone(260, 0.16, 'sine', 0.16, 330); },
  creak() { this.voice({ f: 70, m: 120, f2: 88, dur: 0.34, vol: 0.2, form: 1100, trem: 41, q: 2.4 }); },
  bone() { this.reps(3, 0.03, (d, i) => { this.tone(720 - i * 130, 0.045, 'square', 0.07, -120, d); this.noise(0.04, 0.16, 1700, 2, 'bandpass', d); }); this.noise(0.14, 0.22, 340, 0.8, 'lowpass', 0, -150); },
  poof() { this.noise(0.26, 0.28, 900, 0.5, 'bandpass', 0, 1700); this.tone(380, 0.12, 'sine', 0.14, 520); },
  vanish() { this.noise(0.32, 0.18, 2600, 0.9, 'bandpass', 0, -2200); this.tone(520, 0.3, 'sine', 0.09, -390); },
  /* ---------- 兵器 ---------- */
  heft() { this.noise(0.26, 0.15, 300, 0.8, 'bandpass', 0, 620); this.voice({ f: 120, f2: 100, dur: 0.2, vol: 0.14, form: 520 }); },
  clubhit() { this.noise(0.14, 0.32, 900, 0.7, 'bandpass', 0, -600); this.tone(105, 0.22, 'sine', 0.4, -55); this.tone(240, 0.06, 'square', 0.1, -120); },
  batted() { this.tone(320, 0.07, 'square', 0.18, -170); this.noise(0.07, 0.38, 2000, 0.8, 'bandpass', 0, -1200); this.noise(0.3, 0.16, 800, 0.8, 'bandpass', 0.05, 900); },
  axe() { this.noise(0.22, 0.34, 2600, 0.5, 'bandpass', 0, -2100); this.ring(540, 0.24, 0.05, 0.04); this.tone(110, 0.15, 'sine', 0.24, -50); },
  axeground() { this.noise(0.1, 0.36, 2800, 0.7, 'highpass'); this.ring(430, 0.4, 0.09, 0.01); this.tone(72, 0.36, 'sine', 0.42, -40); this.noise(0.34, 0.28, 320, 0.6, 'lowpass', 0, -200); },
  spinaxe() { this.reps(6, 0.09, (d, i) => this.noise(0.08, 0.26 - i * 0.02, 1100, 0.9, 'bandpass', d, i % 2 ? 900 : -500)); },
  catch() { this.noise(0.05, 0.26, 1500, 1, 'bandpass'); this.ring(700, 0.16, 0.06); this.tone(150, 0.08, 'triangle', 0.18, -60); },
  spear() { this.noise(0.09, 0.26, 3800, 1, 'bandpass', 0, -2600); this.ring(1300, 0.09, 0.03); },
  lunge() { this.noise(0.22, 0.32, 1200, 0.7, 'bandpass', 0, 2200); this.ring(980, 0.18, 0.05, 0.05); this.tone(140, 0.14, 'triangle', 0.2, -70); },
  javelin() { this.noise(0.36, 0.28, 1700, 1.1, 'bandpass', 0, -1200); this.tone(300, 0.34, 'sine', 0.09, -130); },
  spearstick() { this.noise(0.09, 0.34, 700, 0.8, 'lowpass', 0, -400); this.voice({ f: 176, f2: 168, dur: 0.5, vol: 0.2, form: 520, trem: 24, at: 0.004 }); },
  barbs() { this.reps(6, 0.022, (d, i) => this.ring(1100 + i * 170, 0.1, 0.045, d)); this.noise(0.14, 0.26, 4200, 0.8, 'highpass'); },
  unsheathe() { this.noise(0.3, 0.16, 3400, 3, 'bandpass', 0, 3000); this.ring(1500, 0.34, 0.05, 0.1); },
  stab() { this.noise(0.05, 0.28, 4600, 1, 'highpass'); this.noise(0.08, 0.28, 640, 1, 'bandpass', 0.03, -300); },
  behead() { this.noise(0.18, 0.36, 3600, 0.6, 'bandpass', 0, -2900); this.ring(620, 0.4, 0.06, 0.02); this.noise(0.12, 0.24, 420, 0.8, 'lowpass', 0.12, -200); },
  clang() { this.ring(520, 0.6, 0.15); this.noise(0.05, 0.36, 4200, 0.7, 'highpass'); this.tone(96, 0.24, 'sine', 0.38, -50); },
  anvil() { this.ring(310, 1.0, 0.18); this.tone(64, 0.45, 'sine', 0.48, -34); this.noise(0.3, 0.34, 300, 0.6, 'lowpass', 0, -180); },
  bellows() { this.noise(0.42, 0.2, 500, 0.8, 'bandpass', 0, 700); this.noise(0.2, 0.08, 220, 0.8, 'lowpass', 0.05); },
  toss() { this.noise(0.18, 0.2, 700, 0.8, 'bandpass', 0, 900); this.voice({ f: 150, f2: 118, dur: 0.13, vol: 0.14, form: 640 }); },
  draw() { this.voice({ f: 92, m: 118, f2: 150, dur: 0.32, vol: 0.13, form: 1000, trem: 36, q: 2.6, at: 0.05 }); this.noise(0.3, 0.05, 1400, 3, 'bandpass', 0, 700); },
  bow() { this.tone(248, 0.13, 'triangle', 0.26, -120); this.tone(496, 0.06, 'triangle', 0.09, -240); this.noise(0.13, 0.2, 3400, 1.1, 'bandpass', 0.01, -2100); },
  bigbow() { this.tone(170, 0.3, 'triangle', 0.36, -90); this.noise(0.4, 0.32, 4200, 0.7, 'bandpass', 0, -3500); this.tone(880, 0.36, 'sawtooth', 0.07, -500); },
  arrowhit() { this.noise(0.04, 0.24, 1800, 1.4); this.tone(230, 0.07, 'triangle', 0.16, -110); },
  chain() { this.reps(6, 0.045, (d, i) => this.ring(1500 + (i * 397) % 700, 0.05, 0.035, d)); this.noise(0.24, 0.06, 5200, 1.4, 'bandpass'); },
  chainout() { this.noise(0.24, 0.3, 800, 0.8, 'bandpass', 0, 1700); this.reps(7, 0.026, (d, i) => this.ring(1700 + (i * 331) % 800, 0.04, 0.04, d)); },
  snap() { this.noise(0.04, 0.38, 2600, 0.8, 'highpass'); this.tone(340, 0.06, 'square', 0.16, -190); this.noise(0.1, 0.28, 700, 1, 'bandpass', 0.01, -400); },
  shell() { this.tone(180, 0.09, 'square', 0.12, -60); this.noise(0.16, 0.28, 520, 1.6, 'bandpass', 0, -220); this.noise(0.1, 0.2, 900, 1.4, 'bandpass', 0.13, -400); },
  shellhit() { this.tone(230, 0.1, 'square', 0.15, -120); this.noise(0.12, 0.36, 760, 1, 'bandpass', 0, -420); this.tone(74, 0.2, 'sine', 0.34, -30); },
  coins() { this.reps(6, 0.034, (d, i) => this.tone(1900 + (i * 577) % 1400, 0.08, 'square', 0.032, 0, d)); this.noise(0.1, 0.08, 6000, 1.4, 'bandpass'); },
  coinboom() { this.reps(5, 0.028, (d, i) => this.tone(1500 + (i * 463) % 1300, 0.1, 'square', 0.035, -200, d)); this.noise(0.22, 0.28, 420, 0.7, 'lowpass', 0, -260); },
  silver() { this.reps(7, 0.035, (d, i) => this.tone(2100 + i * 210, 0.3, 'sine', 0.035, 0, d)); this.noise(0.3, 0.07, 6200, 2, 'bandpass'); },
  plough() { this.noise(0.55, 0.36, 520, 0.7, 'bandpass', 0, -330); this.reps(6, 0.07, d => this.noise(0.06, 0.2, 1300, 1.2, 'bandpass', d, -600)); this.tone(60, 0.4, 'sine', 0.3, -16); },
  rattle() { this.reps(12, 0.032, (d, i) => this.noise(0.03, 0.08 + i * 0.011, 3200, 2, 'bandpass', d)); },
  quill() { this.reps(4, 0.022, d => this.noise(0.07, 0.2, 5000, 1.2, 'bandpass', d, -3000)); this.tone(320, 0.06, 'triangle', 0.08, -120); },
  /* ---------- 水、火、草木、風、雷、光、石 ---------- */
  bubble() { this.reps(3, 0.06, (d, i) => this.tone(280 + i * 120 + Math.random() * 90, 0.07, 'sine', 0.13, 330, d)); },
  dunk() { this.noise(0.36, 0.34, 1500, 0.5, 'bandpass', 0, -1100); this.tone(210, 0.3, 'sine', 0.22, -130); this.reps(4, 0.08, d => this.tone(320 + Math.random() * 200, 0.06, 'sine', 0.09, 260, d + 0.16)); },
  geyser() { this.noise(0.6, 0.38, 420, 0.5, 'bandpass', 0, 2300); this.noise(0.4, 0.15, 5200, 0.7, 'highpass', 0.16, -2400); this.tone(74, 0.3, 'sine', 0.34, -24); },
  wavecrash() { this.noise(1.0, 0.36, 900, 0.4, 'bandpass', 0, -620); this.noise(0.8, 0.15, 4600, 0.5, 'highpass', 0.12, -2600); },
  vortex() { this.reps(4, 0.24, (d, i) => this.noise(0.3, 0.17 + i * 0.03, 500 + i * 160, 1.6, 'bandpass', d, i % 2 ? -260 : 520)); },
  squelch() { this.noise(0.16, 0.32, 520, 1.6, 'bandpass', 0, 520); this.tone(160, 0.16, 'sine', 0.22, 160); this.noise(0.12, 0.2, 1200, 1.4, 'bandpass', 0.09, -800); },
  gurgle() { this.reps(4, 0.075, (d, i) => this.voice({ f: 120 + (i % 2) * 46, f2: 170, dur: 0.09, vol: 0.2, form: 560, delay: d })); },
  spit() { this.noise(0.14, 0.26, 1300, 1, 'bandpass', 0, -700); this.tone(240, 0.12, 'sine', 0.18, -110); },
  flame() { this.noise(0.3, 0.3, 700, 0.5, 'bandpass', 0, 500); this.reps(4, 0.05, d => this.noise(0.02, 0.13, 3800, 1, 'highpass', d + Math.random() * 0.03)); },
  fireball() { this.noise(0.42, 0.4, 520, 0.5, 'lowpass', 0, -330); this.tone(84, 0.3, 'sine', 0.32, -40); this.reps(5, 0.05, d => this.noise(0.02, 0.15, 3400, 1, 'highpass', d + Math.random() * 0.04)); },
  crackle() { this.reps(7, 0.045, d => this.noise(0.018, 0.2, 2600 + Math.random() * 2400, 1.4, 'bandpass', d + Math.random() * 0.03)); this.noise(0.32, 0.12, 500, 0.7, 'lowpass'); },
  inhale() { this.noise(0.7, 0.2, 480, 1.2, 'bandpass', 0, 1900); this.tone(160, 0.65, 'sine', 0.07, 150); },
  breath() { this.noise(1.15, 0.4, 620, 0.4, 'bandpass', 0, 420); this.noise(1.1, 0.2, 200, 0.6, 'lowpass'); this.reps(11, 0.09, d => this.noise(0.025, 0.15, 3600, 1, 'highpass', d + Math.random() * 0.05)); },
  thorn() { this.reps(4, 0.03, (d, i) => this.noise(0.05, 0.24, 1300 + i * 420, 2, 'bandpass', d, 500)); this.voice({ f: 96, f2: 165, dur: 0.18, vol: 0.15, form: 900, trem: 38 }); },
  leaves() { this.reps(6, 0.055, (d, i) => this.noise(0.08, 0.13, 3300 + (i % 3) * 700, 1.4, 'bandpass', d, 600)); },
  gust() { this.noise(0.48, 0.34, 520, 0.6, 'bandpass', 0, 1200); this.noise(0.4, 0.12, 1700, 0.8, 'bandpass', 0.08, -900); },
  spark() { this.reps(9, 0.04, d => this.noise(0.016, 0.24, 3600 + Math.random() * 2600, 1.6, 'bandpass', d + Math.random() * 0.03)); this.tone(118, 0.4, 'sawtooth', 0.06, 0); },
  zap() { this.noise(0.18, 0.34, 5200, 0.6, 'highpass', 0, -3000); this.tone(1400, 0.14, 'sawtooth', 0.1, -1200); this.tone(82, 0.26, 'sawtooth', 0.14, -34); },
  holy() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.55, 'sine', 0.075, 0, i * 0.018)); this.noise(0.36, 0.1, 6400, 1.4, 'bandpass', 0, -2000); this.tone(98, 0.26, 'sine', 0.2, -20); },
  lantern() { this.tone(1175, 0.7, 'sine', 0.1); this.tone(1760, 0.5, 'sine', 0.05, 0, 0.05); this.tone(294, 0.55, 'triangle', 0.08, 90); },
  staff() { this.tone(210, 0.08, 'square', 0.13, -90); this.noise(0.09, 0.28, 760, 1.1, 'bandpass', 0, -380); this.tone(90, 0.16, 'sine', 0.26, -30); },
  omen() { this.tone(196, 1.0, 'sine', 0.2, -12); this.tone(208, 1.0, 'sine', 0.13, -12); this.tone(589, 0.6, 'sine', 0.05); },
  gaze() { this.tone(240, 0.55, 'sawtooth', 0.13, 420); this.tone(243, 0.55, 'sawtooth', 0.1, 460); this.noise(0.5, 0.22, 2600, 0.8, 'bandpass', 0, 900); },
  hum() { this.voice({ f: 110, f2: 220, dur: 0.7, vol: 0.2, form: 500, form2: 1500, vib: 3, vibHz: 14, at: 0.15 }); this.tone(330, 0.7, 'sine', 0.05, 330); },
  fuse() { this.tone(420, 0.65, 'sine', 0.13, 900); this.reps(8, 0.075, (d, i) => this.noise(0.03, 0.1 + i * 0.012, 4200, 1.6, 'bandpass', d)); },
  ward() { [523, 698, 880].forEach((f, i) => this.tone(f, 0.42, 'triangle', 0.11, 0, i * 0.06)); this.noise(0.24, 0.1, 3000, 1.4); },
  fairy() { this.reps(5, 0.05, (d, i) => this.tone([1047, 1319, 1568, 1976, 2349][i], 0.28, 'sine', 0.06, 0, d)); this.noise(0.2, 0.05, 7000, 2, 'bandpass'); },
  spell() { this.tone(460, 0.17, 'triangle', 0.15, -190); this.noise(0.15, 0.16, 2100, 1.2, 'bandpass', 0, -1100); this.tone(920, 0.1, 'sine', 0.05, 300); },
  ghostshot() { this.tone(520, 0.24, 'sine', 0.15, -260); this.noise(0.22, 0.13, 1500, 1.6, 'bandpass', 0, -800); },
  rockbreak() { this.noise(0.08, 0.38, 2400, 0.7, 'highpass'); this.noise(0.3, 0.38, 420, 0.7, 'lowpass', 0, -260); this.reps(5, 0.05, d => this.noise(0.04, 0.17, 1200 + Math.random() * 900, 1.4, 'bandpass', 0.08 + d)); this.tone(88, 0.2, 'sine', 0.3, -40); },
  /* ---------- 弦樂 ---------- */
  pluck() { const f = PENTA[Math.floor(Math.random() * 8)]; this.tone(f, 0.42, 'triangle', 0.17); this.tone(f * 2, 0.2, 'sine', 0.06); this.noise(0.02, 0.1, 3400, 1); },
  harp() { this.reps(6, 0.055, (d, i) => { this.tone(PENTA[i], 0.55, 'triangle', 0.12, 0, d); this.tone(PENTA[i] * 2, 0.25, 'sine', 0.035, 0, d); }); },
  lute() { const f = PENTA[Math.floor(Math.random() * 7)] * 0.75; this.tone(f, 0.3, 'triangle', 0.18); this.tone(f, 0.16, 'sawtooth', 0.05); this.noise(0.02, 0.13, 2600, 1.2); },
  strum() { [196, 247, 294, 392, 494].forEach((f, i) => { this.tone(f, 0.45, 'triangle', 0.12, 0, i * 0.014); this.tone(f, 0.18, 'sawtooth', 0.035, 0, i * 0.014); }); this.noise(0.05, 0.14, 2400, 1); }
};
/* 只有錄音版的聲音，在音效包還沒載好時先用哪個合成音頂著 */
Sfx.ALT = { fire_start: 'breath', fireblow_start: 'breath', fire_end: 'crackle', fireburst: 'fireball', dragon_big: 'dragon', dragon_claw: 'claw', dragon_land: 'slam', wing: 'flap', tail_whip: 'cleave', greatsword: 'axeground', whipcrack: 'snap', ghostlaugh: 'laughbig', namecall: 'whisper', coach: 'gallop', rade: 'gallop', flutter: 'leaves', horn: 'warcry', mushroom: 'bubble', serpent: 'hissbig', goldrain: 'coins', acid: 'spit', wrestle: 'grunt', fistslam: 'stomp', boulder_lift: 'rumble', gaze_start: 'gaze', lavaeye: 'beast', glasswalk: 'glass', seaspear: 'javelin', poison: 'squelch', fate: 'omen', mancry: 'warcry', bull: 'snort', die_beast: 'growl', die_man: 'grunt', die_ghost: 'moan' };
/* 每一種敵人的聲音。w＝起手、s＝出手（可依招式的動作 act 分開寫，_ 是預設；也可以是函式）、shot＝射出東西、hit＝落點炸開（可依顏色分）、vanish＝消失、r＝咆哮、d＝倒下、run＝衝刺時的持續聲 */
const FOE_SND = {
  sluagh: { w: 'moan', s: 'claw', d: 'die_ghost' }, hound: { w: 'growl', s: 'bite', d: 'die_beast' }, hunter: { w: 'draw', shot: 'bow', d: 'die_man' }, bogman: { w: 'gurgle', s: 'spit', hit: 'squelch', d: 'squelch' }, fomor: { w: 'giant', s: 'rush', run: 'stampede_loop', d: 'die_man' }, banshee: { w: 'wail', shot: 'ghostshot', d: 'die_ghost' }, darkman: { w: 'whisper', s: 'stab', vanish: 'vanish', d: 'die_ghost' }, stag: { w: 'snort', s: 'rush', run: 'gallop_loop', d: 'die_beast' }, elf: { w: 'draw', shot: 'bow', d: 'die_ghost' },
  raider: { w: 'grunt', s: 'axe', d: 'die_man' }, bull: { w: 'bull', s: 'rush', run: 'stampede_loop', d: 'die_beast' }, druid: { w: 'chant', shot: 'spell', d: 'die_man' }, ogham: { w: 'hum', d: 'rockbreak' }, redcap: { w: 'cackle', s: 'spear', d: 'die_man' }, wisp: { w: 'fuse', hit: 'fireburst' }, catsith: { w: 'hiss', s: 'leap', land: 'claw', d: 'hiss' }, kelpie: { w: 'neigh', s: 'splash', run: 'gallop_loop', d: 'die_beast' }, ember: { w: 'crackle', s: 'flame', d: 'fire_end' }, selkie: { w: 'sing', s: 'bubble', hit: 'geyser', d: 'die_ghost' }, shaman: { w: 'chant', shot: 'spell', d: 'die_man' },
  dullahan: { w: { _: 'heft', dash: e => e.mounted ? 'neigh' : 'heft', cast: 'whisper', throw: 'ghostlaugh' }, s: { _: 'cleave', slam: 'greatsword', dash: 'rush', cast: 'ghostshot', throw: 'spinaxe' }, shot: 'ghostshot', hit: 'rockbreak', r: 'moan', run: e => e.mounted ? 'stampede_loop' : null },
  queen: { w: { _: 'fairy' }, s: { _: 'fairy', slam: 'staff', dash: 'gust' }, shot: 'flutter', hit: 'thorn', vanish: 'flutter', r: 'horn' },
  crom: { w: { _: 'serpent', dash: 'beast' }, s: { _: 'chomp', dash: 'serpent' }, shot: 'acid', hit: 'fireburst', r: 'beast', run: 'burrow_loop' },
  dragon: { w: { _: 'dragon', cast: 'inhale', flap: 'wing', crouch: 'growl' }, s: { _: 'stomp', cast: null, flap: 'gust', sweep: 'dragon_claw', back: 'dragon_claw', dash: 'rush' }, shot: 'fireball', hit: 'fireburst', dive: 'dive', land: 'dragon_land', r: 'dragon_big' },
  beowulf: { w: { _: 'heft', slam: 'mancry', cast: 'mancry', dash: 'mancry', grab: 'grunt', heave: 'grunt' }, s: { _: 'cleave', slam: e => e.phase ? 'fistslam' : 'greatsword', thrust: 'lunge', dash: 'rush', cast: 'mancry', grab: 'wrestle', throw: 'toss', heave: 'boulder_lift' }, shot: 'barbs', hit: 'rockbreak', r: 'mancry' },
  balor: { w: { _: 'giant', cast: 'charge' }, s: { _: 'clubhit', thrust: 'gaze_start', sweep: 'cleave', cast: null, throw: 'toss', dash: 'stomp' }, shot: 'fireball', hit: 'fireburst', vanish: 'glasswalk', r: 'lavaeye' },
  cethlenn: { w: { _: 'whisper', thrust: 'unsheathe', throw: 'heft', slam: 'fate', cast: 'chant' }, s: { _: 'spear', throw: 'seaspear', slam: 'staff', cast: 'glass', sweep: 'cleave' }, shot: 'seaspear', hit: { _: 'glass', '#8ef0a0': 'poison', '#7fd8e8': 'spearstick' }, vanish: 'glasswalk', r: 'wail' }
};
/* 小首領與 NPC：衝刺時的持續聲、倒下的聲音（起手與出手寫在 minis.js 的招式裡） */
const MINI_RUN = { twrch: 'stampede_loop', roth: 'roll_loop', muirdris: 'roll_loop', pucabeast: 'gallop_loop', afanc: 'tide_loop' }, MINI_DIE = { fachan: 'giant', glaistig: 'wail', afanc: 'beast', aillen: 'chord', twrch: 'boar', carman: 'die_ghost', scathach: 'warcry', roth: 'zap', muirdris: 'beast', greenknight: 'laughbig', fintan: 'eagle', bricriu: 'laugh', mimic: 'coins', bard: 'strum', smith: 'die_man', pilgrim: 'die_man', seer: 'caw', ranger: 'warcry', pucabeast: 'neigh' };
const foeOf = o => o ? FOE_SND[o.kind] : null, byAct = (q, act, e) => { if (q && typeof q === 'object') q = act in q ? q[act] : q._; return typeof q === 'function' ? q(e) : q; };
/* 每一格檢查：剛換成起手或出手，就播對應的聲音（小首領與 NPC 的聲音寫在各自的招式裡） */
function foeSounds(e) {
  const an = e.anim || '', j = !!e.jump; if (an === e._sa0 && j === !!e._sj) return; const was = e._sa0, wj = e._sj; e._sa0 = an; e._sj = j; if (e.mini || e.passive) return; const S = foeOf(e); if (!S) return;
  if (wj && !j && S.land) Sfx.at(S.land, e); if (an === was) return; const v = e.boss ? 1 : e.elite ? 0.9 : 0.7;
  if (an === 'windup') Sfx.at(byAct(S.w, e.act, e), e, v); else if (an === 'strike' || an === 'whirl') Sfx.at(byAct(S.s, e.act, e), e, v); else if (an === 'vanish') Sfx.at(S.vanish, e, v); else if (an === 'dive') Sfx.at(S.dive, e, v); else if (an === 'land') Sfx.at(S.land, e, v); else if (an === 'tired' && (e.boss || Math.random() < 0.28)) Sfx.at('pant', e, e.boss ? 0.8 : 0.45);   // 小怪偶爾才喘，不然場上全是喘氣聲
}
const foeShot = (e, v) => { const S = foeOf(e); Sfx.at(S && S.shot || 'shoot', e, v || (e.boss ? 1 : 0.8)); };
const foeRoar = e => { const S = foeOf(e); Sfx.at(e.mini ? (MINI_SET[e.mini.id] || {}).roar || 'roar' : S && S.r || 'roar', e, 1.15); };
const foeDie = e => { const S = foeOf(e); if (!e.fled) Sfx.at(e.mini ? MINI_DIE[e.mini.id] : S && S.d, e, e.mini || e.boss ? 1.1 : 0.75); };
/* 持續音效：每一格看看敵人正在做什麼。噴火有起火聲、跟著火焰長短走的燃燒聲、收尾聲；三顆頭一起噴就疊三層 */
function foeLoops() {
  for (const e of G.enemies) {
    if (e.dead || e.passive || e.state === 'spawn') continue; const id = e._sid || (e._sid = 's' + (foeLoops.n = (foeLoops.n || 0) + 1)), mi = e.mini && e.mini.id, br = e.breath > 0 ? Math.min(3, e.breath) : 0;
    if (br !== (e._sbr || 0)) { const blow = mi ? 'fireblow_start' : 'fire_start'; if (br && !e._sbr) { Sfx.at(blow, e, 1.2); if (!mi) Sfx.at('dragon', e, 0.7); } else if (!br) Sfx.at('fire_end', e, mi ? 0.7 : 1); e._sbr = br; }
    for (let i = 0; i < br; i++) Sfx.hold(id + 'f' + i, mi ? 'fireblow_loop' : 'fire_loop', e, 1.25 / Math.sqrt(br), mi ? 1 : [0.94, 1.12, 0.82][i]);
    if ((e.z || 0) > 40) Sfx.hold(id + 'w', 'wind_loop', e, 0.9, e.kind === 'dragon' ? 0.85 : 1.2);
    if (e.anim === 'whirl') Sfx.hold(id + 'r', mi === 'muirdris' ? 'roll_loop' : 'spin_loop', e, 1, 1.1);
    else if (e.mode === 'dir' && (e.dspeed || 0) > 420 && !e.jump) { const S = foeOf(e), n = mi ? MINI_RUN[mi] : S && (typeof S.run === 'function' ? S.run(e) : S.run); if (n) Sfx.hold(id + 'r', n, e, e.boss || mi ? 1 : 0.75, 1.05); }
    if (e.kind === 'crom') { if (e.anim === 'vanish') Sfx.hold(id + 'b', 'burrow_loop', e, 1.1); else if (e.mode === 'serpent') Sfx.hold(id + 'b', 'slither_loop', e, 0.8); }
    if (mi === 'afanc' && e.anim === 'vanish') Sfx.hold(id + 'b', 'bubble_loop', e, 1.1);
    const lz = e.lasers && e.lasers.warm <= 0; if (lz && !e._slz) Sfx.at('gaze_start', e, 1.2); e._slz = lz; if (lz) Sfx.hold(id + 'l', 'gaze_loop', e, 0.9);
  }
  let z = null, zd = 520; const P = G.P; for (const q of G.zones) if (q.from === 'e' && q.kind === 'lava') { const d = Math.hypot(q.x - P.x, q.y - P.y); if (d < zd) { zd = d; z = q; } } if (z) Sfx.hold('lava', 'burn_loop', z, 0.9 * (1 - zd / 620));   // 地上還在燒的熔岩
}
/* 預警引爆時的聲音：看是誰放的、是哪一種元素 */
const EL_SND = { water: 'geyser', flame: 'fireburst', thorn: 'thorn', glass: 'glass', rock: 'rockbreak' };
function teleSnd(t) {
  if (t.snd !== undefined) return t.snd; if (t.fx === 'snd') return 'chord'; if (t.fx === 'none') return null; if (t.act === 'flap') return 'gust'; const o = t.owner || t.by || null, S = foeOf(o); if (o && o.mini || !o && G.mini && !G.boss) return EL_SND[BFX.elOf(o || G.mini).sp] || 'rockbreak';
  return byAct(S && S.hit || (!o && G.boss && foeOf(G.boss) && foeOf(G.boss).hit), t.color) || 'explode';
}
