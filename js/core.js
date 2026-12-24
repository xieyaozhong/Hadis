'use strict';
/* ===== HADIS 彼世歸途 — 核心：數學、存檔、輸入、音效 ===== */
/* 頁面與腳本要是同一版：瀏覽器有時會拿暫存的舊頁面來配新的腳本，少了新加的檔案就會壞掉。對不上就重新載入一次。
   發新版時三個地方一起改：這裡、index.html 與 boss-test.html 的 data-v、sw.js 的 CACHE */
const BUILD = 24;
if (document.documentElement.dataset.v !== String(BUILD)) try { if (sessionStorage.getItem('hadis_build') !== String(BUILD)) { sessionStorage.setItem('hadis_build', String(BUILD)); location.reload(); } } catch (e) { /* 不能用 sessionStorage 就算了 */ }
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
let TOPDOWN = false;   // 像素風用正上方俯視：地面座標直接對應畫面；3D 與 2.5D 用斜角等角投影
const isoX = (x, y) => TOPDOWN ? x : (x - y) * ISO_A;
const isoY = (x, y) => TOPDOWN ? y : (x + y) * ISO_B;
function unIso(sx, sy) { if (TOPDOWN) return { x: sx, y: sy }; const u = sx / ISO_A, v = sy / ISO_B; return { x: (u + v) / 2, y: (v - u) / 2 }; }
/* 世界角度 → 畫面角度 */
function scrAng(a) { if (TOPDOWN) return a; const c = Math.cos(a), s = Math.sin(a); return Math.atan2((c + s) * ISO_B, (c - s) * ISO_A); }

/* ===== 存檔 ===== */
/* 3D 圖層已停用：three.js（約 800 KB）與 gfx3d.js 不再下載。這個空殼讓共用的程式照常呼叫；像素素材載入失敗時退回 model.js 的 2.5D 畫法 */
const GFX = { on: false, state: 'failed', shadows: false, setActive() { }, resize() { }, enterRoom() { }, buildRoom() { return false; }, render() { }, top: () => 110, wait: fn => fn() };
const SAVE_KEY = window.HADIS_SAVE_KEY || 'hadis_save_v1';   // 首領測試頁用另一個存檔，不動正式進度
const defaultSave = () => ({
  dark: 0, keys: 0, runes: 0, rune: {}, gifts: {}, keepsake: null, mirror: {}, weapons: { sword: true }, weapon: 'sword', heat: 0,
  stats: { runs: 0, wins: 0, best: 0, kills: 0 }, sfx: true, music: true, haptic: true, style: 'pixel', story: {}, seenHelp: false
});
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s) { const d = defaultSave(); return Object.assign(d, s, { stats: Object.assign(d.stats, s.stats || {}), weapons: Object.assign({ sword: true }, s.weapons || {}), mirror: s.mirror || {}, gifts: s.gifts || {}, rune: s.rune || {} }); }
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
      Music.start(); if (this.load) this.load();
    } catch (e) { this.ctx = null; }
  },
  tone(f, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0, dest) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.bus || this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.2, freq = 1200, q = 0.8, type = 'bandpass', delay = 0, slide = 0) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.nbuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.bus || this.master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  },
  last: {},
  play(n) {
    if (!SAVE.sfx || !this.ctx) return;
    const now = this.ctx.currentTime; if (this.last[n] && now - this.last[n] < 0.035) return; this.last[n] = now; if (this.samp && this.samp(n)) return;   // 音效包裡有就用錄音，沒有才即時合成
    switch (n) {
      case 'slash': this.noise(0.13, 0.22, 2600, 0.7, 'bandpass', 0, -1800); break;
      case 'swA': this.noise(0.12, 0.22, 2400, 0.8, 'bandpass', 0, -1600); break;                                                  // 連段三種揮砍聲：一聲比一聲沉
      case 'swB': this.noise(0.14, 0.24, 3000, 0.7, 'bandpass', 0, -2200); this.noise(0.06, 0.08, 5200, 1, 'highpass', 0.03); break;
      case 'swC': this.noise(0.22, 0.32, 1500, 0.6, 'bandpass', 0, -1100); this.tone(110, 0.2, 'triangle', 0.18, -55); break;
      case 'whoosh': this.noise(0.1, 0.12, 900, 0.8, 'bandpass', 0, 900); break;                                                     // 舉起來的那一下（往上掃的風聲）
      case 'thrust': this.noise(0.08, 0.2, 3600, 1.1, 'bandpass', 0, -2400); this.tone(420, 0.05, 'triangle', 0.05, -200); break;
      case 'jab': this.noise(0.06, 0.2, 1800, 1, 'bandpass', 0, -900); break;
      case 'thud': this.noise(0.16, 0.26, 380, 0.7, 'lowpass', 0, -200); this.tone(62, 0.18, 'sine', 0.3, -24); break;           // 砸到地上的悶響
      case 'heavy': this.noise(0.2, 0.3, 1600, 0.6, 'bandpass', 0, -1200); this.tone(120, 0.18, 'triangle', 0.2, -60); break;
      case 'shoot': this.noise(0.09, 0.16, 3400, 1.2, 'bandpass', 0, -2000); this.tone(660, 0.08, 'triangle', 0.08, -300); break;
      case 'hit': { const v = 0.88 + Math.random() * 0.24; this.noise(0.045, 0.3, 2800 * v, 0.7, 'highpass'); this.noise(0.09, 0.26, 820 * v, 0.9); this.tone(150 * v, 0.1, 'triangle', 0.24, -80); this.tone(190 * v, 0.06, 'square', 0.08, -90); break; }   // 脆的一下＋悶的一下，每次音高略有不同
      case 'hitHeavy': this.noise(0.06, 0.34, 3000, 0.7, 'highpass'); this.noise(0.17, 0.32, 520, 0.7, 'lowpass', 0, -300); this.tone(84, 0.2, 'sine', 0.34, -40); this.tone(170, 0.09, 'square', 0.1, -90); break;
      case 'crit': this.noise(0.1, 0.3, 1800, 1); this.tone(880, 0.12, 'square', 0.1, 500); break;
      case 'kill': this.noise(0.05, 0.28, 3200, 0.8, 'highpass'); this.noise(0.22, 0.25, 500, 0.6, 'lowpass', 0, -350); this.tone(140, 0.22, 'sawtooth', 0.1, -90); this.tone(96, 0.16, 'sine', 0.26, -50); break;
      case 'dash': this.noise(0.16, 0.2, 700, 0.5, 'bandpass', 0, 2600); break;
      case 'hurt': this.tone(160, 0.25, 'sawtooth', 0.25, -90); this.noise(0.18, 0.3, 400, 0.6, 'lowpass'); break;
      case 'thunder': this.noise(0.28, 0.32, 5000, 0.4, 'highpass', 0, -4400); this.tone(90, 0.3, 'sawtooth', 0.14, -50); break;
      case 'explode': this.noise(0.45, 0.42, 320, 0.5, 'lowpass', 0, -240); this.tone(70, 0.4, 'sine', 0.3, -40); break;
      case 'frost': this.tone(1500, 0.22, 'sine', 0.1, 900); this.noise(0.2, 0.12, 6000, 2, 'bandpass'); break;
      case 'wave': this.noise(0.4, 0.3, 500, 0.5, 'bandpass', 0, 900); break;
      case 'cast': this.tone(330, 0.2, 'triangle', 0.16, 330); this.noise(0.12, 0.1, 2400, 1); break;
      case 'pot': this.noise(0.05, 0.26, 4200, 0.9, 'highpass'); this.noise(0.14, 0.18, 1500, 1.4, 'bandpass', 0.02, -900); this.tone(520 + Math.random() * 160, 0.05, 'triangle', 0.08, -260); break;
      case 'pick': this.tone(1500 + Math.random() * 300, 0.05, 'square', 0.03); break;
      case 'coin': this.tone(1320, 0.07, 'square', 0.07); this.tone(1760, 0.12, 'square', 0.07, 0, 0.06); break;
      case 'dark': this.tone(440, 0.25, 'sine', 0.14, 440); break;
      case 'heal': this.tone(523, 0.14, 'sine', 0.14); this.tone(659, 0.14, 'sine', 0.14, 0, 0.1); this.tone(784, 0.26, 'sine', 0.14, 0, 0.2); break;
      case 'boon': [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.13, 0, i * 0.07)); break;
      case 'select': this.tone(740, 0.07, 'triangle', 0.1, 200); break;
      case 'deny': this.tone(170, 0.14, 'square', 0.1, -40); break;
      case 'door': this.noise(0.5, 0.22, 220, 0.6, 'lowpass', 0, 200); this.tone(98, 0.5, 'triangle', 0.16, 30); break;
      case 'clear': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.11, 0, i * 0.09)); break;
      case 'tele': this.tone(300, 0.2, 'sawtooth', 0.032, 320); break;                                                               // 預警的提示音：壓低一點，讓位給敵人自己的聲音
      case 'spawn': this.noise(0.3, 0.12, 300, 1.2, 'bandpass', 0, 900); break;
      case 'chord': [330, 415, 494, 659].forEach((f, i) => this.tone(f * (0.98 + Math.random() * 0.04), 0.5, 'triangle', 0.09, 0, i * 0.025)); break;
      case 'caw': for (let i = 0; i < 2; i++) { this.tone(620 + Math.random() * 90, 0.11, 'sawtooth', 0.08, -240, i * 0.13); this.noise(0.09, 0.08, 1800, 2, 'bandpass', i * 0.13, -700); } break;
      case 'laugh': for (let i = 0; i < 5; i++) this.tone(520 - i * 28, 0.07, 'square', 0.05, 90, i * 0.085); break;
      case 'slam': this.tone(92, 0.5, 'sine', 0.5, -68); this.noise(0.09, 0.4, 2600, 0.6, 'highpass'); this.noise(0.55, 0.42, 260, 0.5, 'lowpass', 0, -200); this.noise(0.5, 0.12, 900, 0.8, 'bandpass', 0.12, -600); break;   // 重砸：低頻下墜＋脆裂＋碎石滾落
      case 'crash': this.noise(0.12, 0.4, 3400, 0.6, 'highpass'); this.noise(0.4, 0.4, 420, 0.6, 'lowpass', 0, -300); this.tone(78, 0.3, 'sine', 0.36, -40); this.noise(0.3, 0.14, 1600, 1.2, 'bandpass', 0.1, -900); break;
      case 'cleave': this.noise(0.24, 0.34, 3200, 0.5, 'bandpass', 0, -2700); this.tone(1250, 0.12, 'triangle', 0.05, -700); this.tone(96, 0.16, 'sine', 0.2, -40); break;                                           // 大型武器劈開空氣
      case 'rumble': this.noise(0.5, 0.3, 180, 0.6, 'lowpass', 0, -90); this.tone(54, 0.45, 'sine', 0.24, -18); this.noise(0.3, 0.1, 1100, 1, 'bandpass', 0.05, -700); break;
      case 'gallop': for (let i = 0; i < 9; i++) { const d = i * 0.062 + (i % 3) * 0.012, v = 0.1 + 0.2 * Math.sin((i + 1) / 10 * Math.PI); this.noise(0.05, v, 420, 0.8, 'lowpass', d, -200); this.tone(86, 0.05, 'sine', v, -30, d); } break;
      case 'splash': this.noise(0.8, 0.34, 700, 0.4, 'bandpass', 0, 1600); this.noise(0.6, 0.16, 4200, 0.6, 'highpass', 0.25, -2200); break;
      case 'flap': this.noise(0.22, 0.34, 300, 0.6, 'lowpass', 0, 260); this.noise(0.16, 0.12, 900, 0.7, 'bandpass', 0.03, -500); break;
      case 'charge': this.tone(70, 0.6, 'sawtooth', 0.09, 170); this.noise(0.55, 0.1, 300, 1.2, 'bandpass', 0, 1500); break;
      case 'glass': for (let i = 0; i < 6; i++) this.tone(1800 + Math.random() * 2600, 0.12 + Math.random() * 0.1, 'triangle', 0.05, -300, i * 0.02); this.noise(0.18, 0.24, 5200, 0.7, 'highpass'); break;
      case 'screech': this.tone(520, 0.7, 'sawtooth', 0.14, 420); this.tone(538, 0.7, 'sawtooth', 0.1, 380); this.noise(0.6, 0.2, 1800, 1.2, 'bandpass', 0, 900); break;
      case 'roar': this.tone(70, 0.9, 'sawtooth', 0.3, -30); this.noise(0.8, 0.26, 240, 0.7, 'lowpass'); break;
      case 'beam': this.tone(200, 0.35, 'sawtooth', 0.14, 500); this.noise(0.3, 0.14, 3000, 1); break;
      case 'defy': [220, 277, 330, 440, 554].forEach((f, i) => this.tone(f, 0.6, 'sawtooth', 0.09, 0, i * 0.06)); break;
      case 'death': this.tone(220, 1.4, 'sawtooth', 0.22, -170); this.noise(1.2, 0.2, 300, 0.6, 'lowpass', 0, -200); break;
      case 'win': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.9, 'triangle', 0.12, 0, i * 0.12)); break;
      default: if (this.FX && this.FX[n]) this.FX[n].call(this); else if (this.ALT && this.ALT[n]) this.play(this.ALT[n]);   // 敵人的聲音在 foesfx.js
    }
  }
};

/* 程序化配樂：凱爾特調式（多利安／混合利底亞）、6/8 吉格節奏、風笛式持續低音 */
const Music = {
  mode: 'hub', step: 0, timer: null, gain: null, next: 0,
  scales: {
    hub: { root: 146.8, notes: [0, 2, 3, 5, 7, 9, 10, 12], tempo: 0.34, wave: 'triangle', lilt: false },
    b0: { root: 146.8, notes: [0, 2, 3, 5, 7, 9, 10, 12], tempo: 0.2, wave: 'triangle', lilt: true },
    b1: { root: 130.8, notes: [0, 2, 3, 5, 7, 8, 10, 12], tempo: 0.19, wave: 'triangle', lilt: true },
    b3: { root: 138.6, notes: [0, 1, 4, 5, 7, 8, 10, 12], tempo: 0.225, wave: 'triangle', lilt: true },
    b2: { root: 164.8, notes: [0, 2, 4, 5, 7, 9, 10, 12], tempo: 0.185, wave: 'triangle', lilt: true },
    boss: { root: 110, notes: [0, 2, 3, 5, 7, 8, 10, 12], tempo: 0.15, wave: 'sawtooth', lilt: true }
  },
  // 兩段各 12 拍（6/8 兩小節）的旋律走向，數字為音階級數
  tunes: [[0, 2, 4, 7, 4, 2, 3, 4, 5, 4, 2, 1, 0, 2, 4, 7, 6, 4, 5, 4, 2, 1, 0, -1], [4, 5, 7, 4, 2, 0, 1, 2, 4, 2, 1, 0, 4, 5, 7, 6, 4, 2, 3, 2, 1, 0, 1, 0]],
  start() {
    if (this.timer || !Sfx.ctx) return;
    this.gain = Sfx.ctx.createGain(); this.gain.gain.value = SAVE.music ? 0.5 : 0; this.gain.connect(Sfx.master);
    this.next = Sfx.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.tick(), 90);
  },
  setOn(on) { if (this.gain) this.gain.gain.value = on ? 0.5 : 0; },
  set(m) {                                                  // boss:<首領 id> 換成那位首領的專屬曲；calm＝安靜（首領倒下後）
    if (this.mode === m) return; this.mode = m; this.step = 0;
    if (typeof BMus === 'undefined' || !Sfx.ctx || !this.gain) return;
    if (m.slice(0, 5) === 'boss:' && BMus.SONGS[m.slice(5)]) BMus.play(m.slice(5)); else if (BMus.on) BMus.stop();
  },
  tick() {
    const c = Sfx.ctx; if (!c || !SAVE.music || c.state !== 'running') { if (c) this.next = c.currentTime + 0.1; return; }
    if (this.mode.slice(0, 5) === 'boss:' && typeof BMus !== 'undefined') { if (!BMus.on && BMus.SONGS[this.mode.slice(5)]) BMus.play(this.mode.slice(5)); if (BMus.on) { BMus.tick(c); this.next = c.currentTime + 0.1; return; } }
    if (this.mode === 'calm') { this.next = c.currentTime + 0.1; return; }
    const sc = this.scales[this.mode] || this.scales[this.mode.slice(0, 4)] || this.scales.hub, boss = this.mode.slice(0, 4) === 'boss', hub = this.mode === 'hub';
    const deg = n => { const L = sc.notes.length - 1, o = Math.floor(n / L); return sc.root * Math.pow(2, (sc.notes[((n % L) + L) % L] + o * 12) / 12); };
    while (this.next < c.currentTime + 0.25) {
      const s = this.step++, d = this.next - c.currentTime, bar = Math.floor(s / 24), tune = this.tunes[bar % 4 === 3 ? 1 : bar % 2];
      if (s % 12 === 0) { Sfx.tone(sc.root / 2, sc.tempo * 12.5, 'sawtooth', 0.045, 0, d, this.gain); Sfx.tone(sc.root * 0.75, sc.tempo * 12.5, 'sawtooth', 0.03, 0, d, this.gain); Sfx.tone(sc.root / 4, sc.tempo * 12, 'sine', 0.16, 0, d, this.gain); }
      if (!hub && (s % 6 === 0 || (boss && s % 3 === 0))) Sfx.tone(sc.root / 2, 0.12, 'triangle', s % 6 === 0 ? 0.2 : 0.1, -30, d, this.gain);
      const n = tune[s % 24];
      if (n >= 0 && (!hub || s % 3 !== 1)) { Sfx.tone(deg(n + 7), sc.tempo * (s % 3 === 0 ? 2.2 : 1.3), sc.wave, boss ? 0.04 : 0.062, 0, d, this.gain); if (s % 6 === 0) Sfx.tone(deg(n + 7) * 2, sc.tempo * 1.2, 'sine', 0.02, 0, d, this.gain); }
      this.next += sc.tempo * (sc.lilt ? (s % 3 === 0 ? 1.12 : 0.94) : 1);
    }
  }
};
