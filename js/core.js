'use strict';
/* ===== HADIS 冥途 — 核心：數學、存檔、輸入、音效 ===== */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* 等角投影：世界座標 (x,y) → 畫面 */
const ISO_A = 0.8, ISO_B = 0.4;
const isoX = (x, y) => (x - y) * ISO_A;
const isoY = (x, y) => (x + y) * ISO_B;
function unIso(sx, sy) { const u = sx / ISO_A, v = sy / ISO_B; return { x: (u + v) / 2, y: (v - u) / 2 }; }
/* 世界角度 → 畫面角度 */
function scrAng(a) { const c = Math.cos(a), s = Math.sin(a); return Math.atan2((c + s) * ISO_B, (c - s) * ISO_A); }

/* ===== 存檔 ===== */
const SAVE_KEY = 'hadis_save_v1';
const defaultSave = () => ({
  dark: 0, keys: 0, mirror: {}, weapons: { sword: true }, weapon: 'sword', heat: 0,
  stats: { runs: 0, wins: 0, best: 0, kills: 0 }, sfx: true, music: true, seenHelp: false
});
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s) { const d = defaultSave(); return Object.assign(d, s, { stats: Object.assign(d.stats, s.stats || {}), weapons: Object.assign({ sword: true }, s.weapons || {}), mirror: s.mirror || {} }); }
  } catch (e) { /* ignore */ }
  return defaultSave();
}
let SAVE = loadSave();
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* ignore */ } }

/* ===== 輸入 ===== */
const Input = {
  keys: {}, mouse: { x: 0, y: 0 }, touch: false, btn: {}, pressed: {}, tb: {},
  joy: { active: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 },
  press(n) { this.pressed[n] = true; },
  take(n) { const v = this.pressed[n]; this.pressed[n] = false; return !!v; },
  clear() { this.pressed = {}; this.btn = {}; this.tb = {}; this.joy.active = false; this.keys = {}; },
  moveVec() {
    let x = 0, y = 0; const k = this.keys;
    if (k.KeyA || k.ArrowLeft) x -= 1; if (k.KeyD || k.ArrowRight) x += 1;
    if (k.KeyW || k.ArrowUp) y -= 1; if (k.KeyS || k.ArrowDown) y += 1;
    if (x || y) { const l = Math.hypot(x, y); return { x: x / l, y: y / l }; }
    if (this.joy.active) {
      const dx = this.joy.x - this.joy.ox, dy = this.joy.y - this.joy.oy, l = Math.hypot(dx, dy);
      if (l < 9) return { x: 0, y: 0 };
      const m = l > 22 ? 1 : l / 22; return { x: dx / l * m, y: dy / l * m };
    }
    return { x: 0, y: 0 };
  }
};

/* ===== 音效（Web Audio 合成，無外部素材） ===== */
const Sfx = {
  ctx: null, master: null, nbuf: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.55;
      const comp = this.ctx.createDynamicsCompressor(); this.master.connect(comp); comp.connect(this.ctx.destination);
      const n = this.ctx.sampleRate; this.nbuf = this.ctx.createBuffer(1, n, n);
      const d = this.nbuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      Music.start();
    } catch (e) { this.ctx = null; }
  },
  tone(f, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0, dest) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.2, freq = 1200, q = 0.8, type = 'bandpass', delay = 0, slide = 0) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.nbuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  },
  last: {},
  play(n) {
    if (!SAVE.sfx || !this.ctx) return;
    const now = this.ctx.currentTime; if (this.last[n] && now - this.last[n] < 0.035) return; this.last[n] = now;
    switch (n) {
      case 'slash': this.noise(0.13, 0.22, 2600, 0.7, 'bandpass', 0, -1800); break;
      case 'heavy': this.noise(0.2, 0.3, 1600, 0.6, 'bandpass', 0, -1200); this.tone(120, 0.18, 'triangle', 0.2, -60); break;
      case 'shoot': this.noise(0.09, 0.16, 3400, 1.2, 'bandpass', 0, -2000); this.tone(660, 0.08, 'triangle', 0.08, -300); break;
      case 'hit': this.noise(0.07, 0.25, 900, 0.9); this.tone(190, 0.07, 'square', 0.1, -90); break;
      case 'crit': this.noise(0.1, 0.3, 1800, 1); this.tone(880, 0.12, 'square', 0.1, 500); break;
      case 'kill': this.noise(0.22, 0.25, 500, 0.6, 'lowpass', 0, -350); this.tone(140, 0.22, 'sawtooth', 0.1, -90); break;
      case 'dash': this.noise(0.16, 0.2, 700, 0.5, 'bandpass', 0, 2600); break;
      case 'hurt': this.tone(160, 0.25, 'sawtooth', 0.25, -90); this.noise(0.18, 0.3, 400, 0.6, 'lowpass'); break;
      case 'thunder': this.noise(0.28, 0.32, 5000, 0.4, 'highpass', 0, -4400); this.tone(90, 0.3, 'sawtooth', 0.14, -50); break;
      case 'explode': this.noise(0.45, 0.42, 320, 0.5, 'lowpass', 0, -240); this.tone(70, 0.4, 'sine', 0.3, -40); break;
      case 'frost': this.tone(1500, 0.22, 'sine', 0.1, 900); this.noise(0.2, 0.12, 6000, 2, 'bandpass'); break;
      case 'wave': this.noise(0.4, 0.3, 500, 0.5, 'bandpass', 0, 900); break;
      case 'cast': this.tone(330, 0.2, 'triangle', 0.16, 330); this.noise(0.12, 0.1, 2400, 1); break;
      case 'coin': this.tone(1320, 0.07, 'square', 0.07); this.tone(1760, 0.12, 'square', 0.07, 0, 0.06); break;
      case 'dark': this.tone(440, 0.25, 'sine', 0.14, 440); break;
      case 'heal': this.tone(523, 0.14, 'sine', 0.14); this.tone(659, 0.14, 'sine', 0.14, 0, 0.1); this.tone(784, 0.26, 'sine', 0.14, 0, 0.2); break;
      case 'boon': [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.13, 0, i * 0.07)); break;
      case 'select': this.tone(740, 0.07, 'triangle', 0.1, 200); break;
      case 'deny': this.tone(170, 0.14, 'square', 0.1, -40); break;
      case 'door': this.noise(0.5, 0.22, 220, 0.6, 'lowpass', 0, 200); this.tone(98, 0.5, 'triangle', 0.16, 30); break;
      case 'clear': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.11, 0, i * 0.09)); break;
      case 'tele': this.tone(300, 0.2, 'sawtooth', 0.05, 320); break;
      case 'spawn': this.noise(0.3, 0.12, 300, 1.2, 'bandpass', 0, 900); break;
      case 'roar': this.tone(70, 0.9, 'sawtooth', 0.3, -30); this.noise(0.8, 0.26, 240, 0.7, 'lowpass'); break;
      case 'beam': this.tone(200, 0.35, 'sawtooth', 0.14, 500); this.noise(0.3, 0.14, 3000, 1); break;
      case 'defy': [220, 277, 330, 440, 554].forEach((f, i) => this.tone(f, 0.6, 'sawtooth', 0.09, 0, i * 0.06)); break;
      case 'death': this.tone(220, 1.4, 'sawtooth', 0.22, -170); this.noise(1.2, 0.2, 300, 0.6, 'lowpass', 0, -200); break;
      case 'win': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.9, 'triangle', 0.12, 0, i * 0.12)); break;
    }
  }
};

/* 簡易程序化配樂：低音 + 五聲琶音 */
const Music = {
  mode: 'hub', step: 0, timer: null, gain: null, next: 0,
  scales: {
    hub: { root: 110, notes: [0, 3, 7, 10, 12, 15], tempo: 0.42, wave: 'sine' },
    b0: { root: 98, notes: [0, 3, 5, 7, 10, 12], tempo: 0.3, wave: 'triangle' },
    b1: { root: 87.3, notes: [0, 1, 5, 7, 8, 12], tempo: 0.27, wave: 'triangle' },
    b2: { root: 116.5, notes: [0, 2, 4, 7, 9, 12], tempo: 0.28, wave: 'sine' },
    boss: { root: 82.4, notes: [0, 3, 6, 7, 10, 12], tempo: 0.2, wave: 'sawtooth' }
  },
  start() {
    if (this.timer || !Sfx.ctx) return;
    this.gain = Sfx.ctx.createGain(); this.gain.gain.value = SAVE.music ? 0.5 : 0; this.gain.connect(Sfx.master);
    this.next = Sfx.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.tick(), 90);
  },
  setOn(on) { if (this.gain) this.gain.gain.value = on ? 0.5 : 0; },
  set(m) { if (this.mode !== m) { this.mode = m; this.step = 0; } },
  tick() {
    const c = Sfx.ctx; if (!c || !SAVE.music || c.state !== 'running') { if (c) this.next = c.currentTime + 0.1; return; }
    const sc = this.scales[this.mode] || this.scales.hub;
    while (this.next < c.currentTime + 0.25) {
      const s = this.step++, d = this.next - c.currentTime, f = n => sc.root * Math.pow(2, n / 12);
      const boss = this.mode === 'boss';
      if (s % 8 === 0) { Sfx.tone(f(pick([0, 0, -5, 3]) - 12), sc.tempo * 7.5, 'sine', 0.2, 0, d, this.gain); Sfx.tone(f(7) - 0.5, sc.tempo * 7.5, 'sine', 0.05, 0, d, this.gain); }
      if (boss ? s % 2 === 0 : s % 4 === 0) Sfx.tone(f(0) / 2, 0.16, 'triangle', boss ? 0.2 : 0.12, -20, d, this.gain);
      const pat = [0, 2, 4, 2, 5, 4, 2, 1, 0, 3, 4, 3, 5, 3, 2, 1];
      if (this.mode === 'hub' ? s % 2 === 0 : (s % 16 < 12 || boss)) {
        const n = sc.notes[pat[s % 16] % sc.notes.length] + (s % 32 >= 16 ? 12 : 0) + 12;
        Sfx.tone(f(n), sc.tempo * 1.8, sc.wave, boss ? 0.035 : 0.05, 0, d, this.gain);
      }
      this.next += sc.tempo;
    }
  }
};
