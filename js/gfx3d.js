'use strict';
/* ===== HADIS 彼世歸途 — 3D 圖層 =====
   角色：KayKit 的 CC0 低多邊形模型（骨架動畫），用 three.js 即時算圖。
   房間：進房時把 3D 場景（巨石牆、旗幟、壁火的光）算成一張底圖，之後每幀只畫角色、立石與門，手機負擔小。
   鏡頭：正交投影，與 core.js 的等角換算（ISO_A／ISO_B）完全對齊，2D 的預警圈、特效與介面可以直接疊上。
   載入失敗或裝置不支援 WebGL 時 GFX.on 為 false，遊戲退回 model.js 的 2D 畫法。 */
const GFX = { on: false, state: 'none', progress: 0, err: null, shadows: true };
(function () {
  if (!window.T3) { GFX.state = 'failed'; GFX.err = 'three.js 未載入'; return; }
  const { THREE, GLTFLoader, SkeletonUtils } = T3, V3 = THREE.Vector3;
  const U = 43;                                           // KayKit 模型單位 → 遊戲世界單位（角色高約 2.3 → 92）
  const KX = ISO_A * Math.SQRT2, KY = Math.sqrt(2 * ISO_B * ISO_B + 1);
  // 鏡頭的右、上、後三軸（three 座標：X＝遊戲 x、Y＝高度、Z＝遊戲 y）
  const R3 = new V3(Math.SQRT1_2, 0, -Math.SQRT1_2), U3 = new V3(-ISO_B, 1, -ISO_B).divideScalar(KY), B3 = new V3().crossVectors(R3, U3);
  const SUN = new V3(-0.45, 1.75, 1.0).normalize();       // 主光來向：畫面左上、略偏前方
  const FILES = ['anims', 'knight', 'barbarian', 'mage', 'rogue_hooded', 'sk_minion', 'sk_warrior', 'sk_rogue', 'sk_mage', 'weapons', 'props', 'q_horse', 'q_wolf', 'q_bull', 'q_stag', 'q_witch', 'q_zombie', 'q_goblin', 'q_viking', 'q_elf', 'q_wizard'];
  const TPL = {}, CLIPS = {}, SUB = {}, MATC = {};
  let renderer, cv3, scene, cam, sun, hemi, rim, catcher, GLOW, waiters = [];
  const CLIP = [new THREE.Plane(new V3(0, 1, 0), 0)];       // 地面以下不畫：敵人從地裡爬出、倒下後沉入地面
  let player = null, lastT = 0; const actors = new Map(), dying = [], roomObjs = [], roomTrash = [];

  /* ---------- 小工具 ---------- */
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, o));
  const basic = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o));
  const hash = (x, y, z, s) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + s * 4.1414) * 43758.5453; return v - Math.floor(v); };
  const angLerp = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };
  const yawOf = a => Math.PI / 2 - a;                    // 遊戲平面角度 → 繞 Y 軸的轉角（模型原本面向 +Z）
  /* 不規則石塊：把方塊的頂點依位置雜湊擾動，底部不動；flatShading 讓每個面各自受光 */
  function rockGeo(w, h, d, taper, jit, seed, sx, sy) {
    const g = new THREE.BoxGeometry(w, h, d, sx || Math.max(1, Math.round(w / 42)), sy || 3, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = y / h + 0.5, k = 1 - taper * t * t, e = t < 0.02 ? 0 : 1;
      const rx = Math.round(x * 8), ry = Math.round(y * 8), rz = Math.round(z * 8);
      p.setXYZ(i, x * k + (hash(rx, ry, rz, seed) - 0.5) * jit * e, y + (hash(rx, ry, rz, seed + 7) - 0.5) * jit * (t > 0.95 ? 1.6 : 0.5) * e, z * k + (hash(rx, ry, rz, seed + 13) - 0.5) * jit * 0.6 * e);
    }
    g.translate(0, h / 2, 0); return g;
  }
  function stoneGeo(r, h, seed, sides) {
    const g = new THREE.CylinderGeometry(r * 0.62, r * 1.02, h, sides || 7, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = y / h + 0.5, e = t < 0.02 ? 0 : 1, rx = Math.round(x * 8), ry = Math.round(y * 8), rz = Math.round(z * 8), j = r * 0.3;
      p.setXYZ(i, x + (hash(rx, ry, rz, seed) - 0.5) * j * e, y + (hash(rx, ry, rz, seed + 7) - 0.5) * j * (t > 0.95 ? 1.4 : 0.4) * e, z + (hash(rx, ry, rz, seed + 13) - 0.5) * j * e);
    }
    g.translate(0, h / 2, 0); return g;
  }
  /* 紋樣貼圖：螺旋、菱格、鋸齒、三螺旋（白線、透明底，顏色由材質決定） */
  let MOTIF = null;
  function motifs() {
    if (MOTIF) return MOTIF; MOTIF = [];
    for (let k = 0; k < 4; k++) {
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
      if (k === 0) { spiralPath(x, 48, 70, 34, 3, 2.4, 1, 1); spiralPath(x, 92, 44, 24, 3, 2, 3, -1); }
      else if (k === 1) { for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) { const lx = 40 + q * 48, ly = 26 + r * 38, s = 18; x.moveTo(lx, ly - s); x.lineTo(lx + s, ly); x.lineTo(lx, ly + s); x.lineTo(lx - s, ly); x.closePath(); } }
      else if (k === 2) { for (let r = 0; r < 3; r++) { x.moveTo(14, 30 + r * 30); for (let q = 1; q <= 6; q++) x.lineTo(14 + q * 17, 30 + r * 30 + (q % 2 ? 16 : 0)); } }
      else { x.lineWidth = 7; triskele(x, 64, 64, 50, -Math.PI / 2); }
      x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; MOTIF.push(t);
    }
    return MOTIF;
  }

  /* ---------- 啟動與載入 ---------- */
  function fail(msg) { GFX.on = false; GFX.state = 'failed'; GFX.err = msg; const c3 = document.getElementById('cv3'); if (c3) c3.style.display = 'none'; flush(); }
  function flush() { const w = waiters; waiters = []; for (const f of w) f(); }
  GFX.wait = fn => { if (GFX.state === 'loading') waiters.push(fn); else fn(); };
  GFX.init = function () {
    cv3 = document.getElementById('cv3'); if (!cv3) return fail('缺少 3D 畫布');
    try { renderer = new THREE.WebGLRenderer({ canvas: cv3, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return fail('WebGL 無法啟動'); }
    renderer.setClearColor(0x000000, 0); renderer.shadowMap.enabled = true; renderer.localClippingEnabled = true;
    scene = new THREE.Scene();
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 10, 9000); cam.matrixAutoUpdate = false;
    hemi = new THREE.HemisphereLight(0xe6eeff, 0x3a3028, 1.25); scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff0da, 2.5); sun.castShadow = true; scene.add(sun, sun.target);
    const big = Math.min(window.innerWidth, window.innerHeight) > 620, sc = sun.shadow.camera;
    sun.shadow.mapSize.set(big ? 2048 : 1024, big ? 2048 : 1024); sc.left = -760; sc.right = 760; sc.top = 760; sc.bottom = -760; sc.near = 200; sc.far = 4200; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 1.2;
    rim = new THREE.DirectionalLight(0xa8ccff, 1.1); rim.position.set(1, 0.7, -0.8); scene.add(rim);
    GLOW = basic(0xfff2a0);
    cv3.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('WebGL 內容遺失'); if (G.room) buildRoomCanvas(G.room); });
    GFX.state = 'loading'; GFX.resize();
    const ld = new GLTFLoader(); let done = 0;
    Promise.all(FILES.map(n => new Promise((res, rej) => ld.load('assets/models/' + n + '.glb', g => { TPL[n] = g; GFX.progress = ++done / FILES.length; res(); }, undefined, rej))))
      .then(() => { prep(); GFX.state = 'ready'; GFX.on = GFX.want !== false; flush(); if (GFX.on && G.room) { buildRoomCanvas(G.room); GFX.enterRoom(G.room); } })
      .catch(e => { console.warn('3D 模型載入失敗', e); fail('模型載入失敗'); });
  };
  /* 切換畫風時開關 3D 圖層；模型只在第一次用到 3D 時才下載 */
  GFX.setActive = function (on) {
    if (on && GFX.state === 'none') GFX.init();
    GFX.want = on; GFX.on = on && GFX.state === 'ready'; if (cv3) cv3.style.display = on && GFX.state !== 'failed' ? 'block' : 'none'; if (!GFX.on && renderer) { renderer.clear(); GFX.shown = false; }
  };
  GFX.resize = function () { if (!renderer) return; renderer.setPixelRatio(G.dpr || 1); renderer.setSize(G.vw || 300, G.vh || 300, false); };

  function prep() {
    for (const c of TPL.anims.animations) CLIPS[c.name] = c;
    for (const n of FILES) {
      if (n === 'anims') continue;
      TPL[n].scene.traverse(o => {
        if (!o.isMesh) return; o.castShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false;
        const m = o.material;
        if (m.name === 'Glow') o.material = GLOW; else o.material = MATC[m.uuid] || (MATC[m.uuid] = new THREE.MeshLambertMaterial({ map: m.map, color: m.map ? 0xffffff : m.color, name: m.name }));
      });
      if (n[0] === 'q') { TPL[n].scene.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(TPL[n].scene); TPL[n].h = bb.max.y - bb.min.y; }   // Quaternius 模型大小不一，記下原始高度
    }
  }
  const LOWER = /^(root|hips|upperleg|lowerleg|foot|toes)/;
  function sub(name, ch) {                                // 把動作拆成下半身（L）與上半身（U），可以邊跑邊揮砍
    const key = name + '|' + ch; if (SUB[key]) return SUB[key];
    const c = CLIPS[name]; if (!c) return null;
    return SUB[key] = new THREE.AnimationClip(key, c.duration, c.tracks.filter(t => LOWER.test(t.name) === (ch === 'L')));
  }
  function part(file, name) { const o = TPL[file].scene.getObjectByName(name); return o ? o.clone() : new THREE.Group(); }

  /* ---------- 角色 ---------- */
  class Actor {
    constructor(kind) {
      const K = this.K = KINDS[kind]; this.kind = kind; this.grp = new THREE.Group(); this.mats = []; this.bones = {}; this.parts = {}; this.own = [];
      this.root = SkeletonUtils.clone(TPL[K.tpl].scene); this.grp.add(this.root); this.s = U * (K.s || 1); this.root.scale.setScalar(this.s);
      const mine = {};
      this.root.traverse(o => {
        if (o.isBone) this.bones[o.name] = o;
        if (!o.isMesh) return; this.parts[o.name] = o;
        if (!o.isSkinnedMesh) o.visible = !!(K.show && K.show.includes(o.name)); else if (K.hide && K.hide.includes(o.name)) o.visible = false;
        if (o.material === GLOW) { if (K.eye) { o.material = basic(K.eye); this.own.push(o.material); } return; }
        const k = o.material.uuid; if (!mine[k]) { mine[k] = o.material.clone(); this.mats.push(mine[k]); } o.material = mine[k];
      });
      for (const m of this.mats) { if (K.tint) m.color.setHex(K.tint); m.emissive.setHex(K.emis || 0); m.clippingPlanes = CLIP; m.clipShadows = true; }
      this.em = new THREE.Color(K.emis || 0); this.mixer = new THREE.AnimationMixer(this.root); this.acts = {}; this.cur = { L: null, U: null };
      this.st = ''; this.lock = 0; this.yaw = null; this.fade = 1; this.dead = 0;
      if (K.R) this.hold('handslotr', part('weapons', K.R), K.Rt);
      if (K.L) this.hold('handslotl', part('weapons', K.L), K.Lt);
      if (K.build) K.build(this);
      scene.add(this.grp);
    }
    hold(bone, obj, t) {                                  // 把物件掛到骨頭上；t＝[x,y,z, rx,ry,rz, scale]
      const b = this.bones[bone]; if (!b) return obj; t = t || [];
      obj.position.set(t[0] || 0, t[1] || 0, t[2] || 0); obj.rotation.set(t[3] || 0, t[4] || 0, t[5] || 0); obj.scale.setScalar(t[6] || 1); obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.visible = true; } }); b.add(obj); return obj;
    }
    mesh(bone, geo, mat, t) { const m = new THREE.Mesh(geo, mat); this.own.push(geo, mat); return this.hold(bone, m, t); }
    play(ch, name, o) {
      o = o || {}; const cur = this.cur[ch], key = name + '|' + ch;
      if (cur && cur.key === key && !o.restart) { if (o.speed !== undefined && !cur.a.paused) cur.a.timeScale = o.speed; return cur.a; }
      const clip = sub(name, ch); if (!clip) return null;
      const a = this.acts[key] || (this.acts[key] = this.mixer.clipAction(clip)), fade = o.fade === undefined ? 0.14 : o.fade;
      a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!o.once; a.timeScale = o.speed === undefined ? 1 : o.speed; a.time = o.from || 0;
      if (cur && cur.a !== a) { if (fade > 0) { a.play(); a.crossFadeFrom(cur.a, fade, false); } else { cur.a.stop(); a.play(); } } else a.play();
      this.cur[ch] = { key, a, name, holdAt: o.holdAt }; return a;
    }
    set(name, o) { this.play('L', name, o); this.play('U', name, o); }
    resume(speed) { for (const ch of ['L', 'U']) { const c = this.cur[ch]; if (c) { c.holdAt = undefined; c.a.paused = false; c.a.timeScale = speed; } } }
    tick(dt) {
      this.mixer.update(dt); this.lock -= dt;
      for (const ch of ['L', 'U']) { const c = this.cur[ch]; if (c && c.holdAt !== undefined && c.a.time >= c.holdAt) { c.a.time = c.holdAt; c.a.paused = true; } }
    }
    look(flash, alpha, tintEm) {
      const tr = alpha < 0.985;
      for (const m of this.mats) {
        if (flash) m.emissive.setRGB(0.9, 0.9, 0.9); else if (tintEm) m.emissive.copy(tintEm); else m.emissive.copy(m.userData.em || this.em);
        if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = tr ? alpha : 1;
      }
    }
    place(x, y, z, ang, snap) { this.grp.position.set(x, z || 0, y); const t = yawOf(ang); this.yaw = this.yaw === null || snap ? t : angLerp(this.yaw, t, 0.3); this.grp.rotation.y = this.yaw; }
    dispose() { scene.remove(this.grp); this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.root); for (const m of this.mats) m.dispose(); for (const o of this.own) o.dispose(); }
  }
  /* 動作表：hit＝武器揮到最快的時間點（由手部速度量出） */
  const HIT = { '1H_Melee_Attack_Chop': 0.57, '1H_Melee_Attack_Slice_Diagonal': 0.37, '1H_Melee_Attack_Slice_Horizontal': 0.25, '1H_Melee_Attack_Stab': 0.37, '1H_Melee_Attack_Jump_Chop': 0.71, '2H_Melee_Attack_Chop': 0.75, '2H_Melee_Attack_Slice': 0.37,
    '2H_Melee_Attack_Spin': 0.64, '2H_Melee_Attack_Stab': 0.37, Dualwield_Melee_Attack_Slice: 0.56, Dualwield_Melee_Attack_Chop: 0.55, Throw: 0.71, Unarmed_Melee_Attack_Punch_A: 0.42, Unarmed_Melee_Attack_Punch_B: 0.47, Unarmed_Melee_Attack_Kick: 0.31, Spellcast_Shoot: 0.2 };
  const A_MELEE = { idle: 'Idle', move: 'Running_A', atk: '1H_Melee_Attack_Slice_Diagonal', death: 'Death_A' };
  const GEO = { sph: new THREE.SphereGeometry(1, 12, 9), ico: new THREE.IcosahedronGeometry(1, 0), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), cone: new THREE.ConeGeometry(1, 1, 7), box: new THREE.BoxGeometry(1, 1, 1), dod: new THREE.DodecahedronGeometry(1, 0), oct: new THREE.OctahedronGeometry(1, 0) };
  const sk = (o, extra) => Object.assign({ idle: 'Idle', move: 'Walking_D_Skeletons', death: 'Death_C_Skeletons', deathSpeed: 1.7, spawn: 'Spawn_Ground_Skeletons', spawnFrom: 1.75 }, o, extra);
  const KINDS = {
    player: { tpl: 'knight', s: 1, top: 96, show: ['Knight_Cape', '1H_Sword'], build(a) {
      const gold = lam(0xf2c14a, { emissive: 0x5a3a00 }), wood = lam(0x6a4428), tip = lam(0xf4f8ff, { emissive: 0x39424a }), stone = basic(0xfff6d8); a.own.push(gold, wood, tip, stone);
      // 蓋伯格（長槍）、塔斯蘭（投石）、金頸環
      const sp = new THREE.Group(), sh = new THREE.Mesh(GEO.cyl, wood); sh.scale.set(0.035, 2.5, 0.035); sh.position.y = 0.55; const hd = new THREE.Mesh(GEO.cone, tip); hd.scale.set(0.1, 0.5, 0.1); hd.position.y = 2.02; const bd = new THREE.Mesh(GEO.cyl, gold); bd.scale.set(0.055, 0.1, 0.055); bd.position.y = 1.74; sp.add(sh, hd, bd); a.spear = a.hold('handslotr', sp);
      const st = new THREE.Mesh(GEO.sph, stone); a.stone = a.hold('handslotr', st, [0, 0.1, 0, 0, 0, 0, 0.13]);
      const torc = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 14, 5.2), gold); a.own.push(torc.geometry); a.hold('chest', torc, [0, 0.5, 0.03, Math.PI / 2, 0, 2.1]);
      a.sword = a.parts['1H_Sword']; a.arm = a.parts['Knight_ArmRight']; a.armBase = a.arm.material; a.armSilver = a.armBase.clone(); a.armSilver.color.setHex(0xe8f0ff); a.armSilver.emissive.setHex(0x8a98b0); a.armSilver.map = null; a.own.push(a.armSilver);
      a.swordMat = a.sword.material = a.sword.material.clone(); a.own.push(a.swordMat);
    } },
    sluagh: { tpl: 'sk_minion', s: 0.9, top: 84, tint: 0xa8ffe2, emis: 0x0d3a2c, eye: 0xc8fff0, op: 0.92, R: 'Skeleton_Blade', L: 'Skeleton_Shield_Small_A', Lt: [0, 0, 0.1, 0, 0, 0, 0.9], anim: sk({ move: 'Running_A', atk: '1H_Melee_Attack_Slice_Diagonal' }) },
    hunter: { tpl: 'sk_rogue', s: 0.95, top: 92, tint: 0xdfe8c8, eye: 0xffd76a, show: ['Skeleton_Rogue_Hood', 'Skeleton_Rogue_Cape'], R: 'Skeleton_Crossbow', Rt: [0, 0, 0, 0, Math.PI / 2, 0], anim: sk({ move: 'Walking_A', wind: '2H_Ranged_Aiming', rel: '2H_Ranged_Shoot' }), build(a) {
      const m = lam(0xe6dcc0); a.own.push(m);                // 鹿角
      for (const sd of [1, -1]) { a.mesh('head', GEO.cyl, m, [sd * 0.26, 0.92, 0, 0, 0, -sd * 0.5, 1]).scale.set(0.035, 0.55, 0.035); a.mesh('head', GEO.cyl, m, [sd * 0.42, 1.12, 0.02, 0, 0, -sd * 1.2, 1]).scale.set(0.028, 0.3, 0.028); a.mesh('head', GEO.cyl, m, [sd * 0.3, 1.2, 0, 0, 0, sd * 0.2, 1]).scale.set(0.028, 0.3, 0.028); }
    } },
    hound: { q: 'q_wolf', h: 46, top: 58, mat: { Main: 0xf4f1ea, Main_Light: 0xffffff, Nose: 0xb81c14, Eyes_Black: 0xd81a10 }, glow: { Eyes_Black: 0x7a0c06 }, an: { idle: 'Idle', move: 'Gallop', wind: 'Idle_Headlow', strike: 'Gallop', strikeSp: 2.2, hurt: 'Idle_HitReact1' } },
    bogman: { q: 'q_zombie', h: 84, top: 92, wash: ['#4a3220', 0.55], mat: { Skin: 0x5c4630, Face: 0x1a120a }, an: { idle: 'Idle', move: 'Walk', moveSp: 1.2, wind: 'SwordSlash', windSp: 1.1, windOnce: true, hurt: 'RecieveHit' } },
    bull: { q: 'q_bull', h: 82, top: 96, mat: { Main: 0x5a3822, Main_Light: 0x7a5234, Eye_White: 0xff3a1a, Horns: 0xe8dcb0 }, glow: { Eye_White: 0x8a1808 }, an: { idle: 'Idle', move: 'Walk', wind: 'Idle_Headlow', windSp: 2, strike: 'Gallop', strikeSp: 2, hurt: 'Idle_HitReact1' } },
    stag: { q: 'q_stag', h: 84, top: 98, mat: { Material: 0xf0ece2, 'Material.003': 0xffffff, 'Material.010': 0xd8d2c4, 'Material.001': 0xcfc8b4 }, emis: 0x1c2a26, an: { idle: 'Idle', move: 'Gallop', moveSp: 1.1, wind: 'Idle_Headlow', windSp: 2, strike: 'Gallop', strikeSp: 2.2, hurt: 'Idle_HitReact1' } },
    druid: { q: 'q_wizard', h: 108, top: 116, mat: { Skin: 0xe2b38c, Clothes: 0xdcd8c8, Hat: 0xcfcab8, Belt: 0x6a8a3a, Gold: 0xd8b04a }, an: { idle: 'Idle', move: 'Walk', wind: 'Victory', windSp: 1.4, hurt: 'RecieveHit' }, R: 'Skeleton_Staff', Rt: [0, 0, 0, Math.PI / 2, 0, 0] },
    elf: { q: 'q_elf', h: 98, top: 106, mat: { Skin: 0xe8c09a, Clothes: 0x2f7a4a, Hat: 0x1f5a34 }, an: { idle: 'Idle', move: 'Run', wind: 'Shoot_OneHanded', windSp: 0.9, hurt: 'RecieveHit' }, R: 'Skeleton_Crossbow', Rt: [0, 0, 0, 0, 0, 0, 0.8] },
    lepre: { q: 'q_goblin', h: 58, top: 70, mat: { Skin: 0x7a9a4a, Pants: 0x2f8a3a, Teeth: 0xffe07a }, emis: 0x2a2000, an: { idle: 'Idle', move: 'Run', moveSp: 1.7, hurt: 'RecieveHit' } },
    raider: { q: 'q_viking', h: 100, top: 108, wash: ['#3f8a80', 0.28], mat: { Skin: 0xa8c4b0 }, an: { idle: 'Idle', move: 'Run', wind: 'SwordSlash', windSp: 0.55, windOnce: true, strikeSp: 2.2, hurt: 'RecieveHit' }, R: 'Skeleton_Axe', Rt: [0, 0, 0, Math.PI / 2, 0, 0] },
    redcap: { q: 'q_goblin', h: 64, top: 74, mat: { Skin: 0x9aa870, Pants: 0x5a4630, Teeth: 0xffe07a }, an: { idle: 'Idle', move: 'Run', moveSp: 1.6, wind: 'SwordSlash', windSp: 1.5, windOnce: true, hurt: 'RecieveHit' } },
    catsith: { q: 'q_wolf', h: 34, top: 46, mat: { Main: 0x1c1a24, Main_Light: 0x34303f, Nose: 0xe8e8f0, Eyes_Black: 0xb8ff5a }, glow: { Eyes_Black: 0x4a7a10 }, an: { idle: 'Idle', move: 'Gallop', wind: 'Idle_Headlow', strike: 'Gallop', strikeSp: 2.4, hurt: 'Idle_HitReact1' } },
    kelpie: { q: 'q_horse', h: 118, top: 124, mat: { Main: 0x2f5a5e, Main_Dark: 0x1c383c, Main_Light: 0x4f8a8a, Hair: 0x7fe0c8, Hooves: 0x16282c, Muzzle: 0x1c383c, Eye_White: 0xbff7ff, Eye_Black: 0xbff7ff }, glow: { Hair: 0x1c5a4c, Eye_White: 0x4aa0a0, Eye_Black: 0x4aa0a0 }, an: { idle: 'Idle', move: 'Gallop', strike: 'Gallop', strikeSp: 2.2 } },
    ember: { q: 'q_zombie', h: 88, top: 96, wash: ['#2a0c06', 0.7], mat: { Face: 0xffb03a }, emis: 0x3a1004, glow: { Face: 0x8a3a08 }, an: { idle: 'Idle', move: 'Walk', moveSp: 1.1, wind: 'SwordSlash', windSp: 1, windOnce: true, hurt: 'RecieveHit' } },
    selkie: { q: 'q_witch', h: 100, top: 108, wash: ['#7f9aa8', 0.5], mat: { Hair: 0x3a4a5a, Hat: 0x5a6e7c }, an: { idle: 'Idle', move: 'Walk', wind: 'Victory', windSp: 1.5, hurt: 'RecieveHit' } },
    shaman: { q: 'q_wizard', h: 110, top: 118, mat: { Skin: 0xa8c4b0, Clothes: 0x4a3a6a, Hat: 0x32264a, Belt: 0x8fe6d6, Gold: 0x8fe6d6 }, emis: 0x0c0a18, an: { idle: 'Idle', move: 'Walk', wind: 'Victory', windSp: 1.4, hurt: 'RecieveHit' }, R: 'Skeleton_Staff', Rt: [0, 0, 0, Math.PI / 2, 0, 0] },
    steed: { q: 'q_horse', h: 150, top: 150, mat: { Main: 0x1c1626, Main_Dark: 0x120e1a, Main_Light: 0x2a2238, Hair: 0x8cff9a, Hooves: 0x0a080e, Muzzle: 0x16121e, Eye_White: 0xb8ff7a, Eye_Black: 0xb8ff7a }, glow: { Hair: 0x2a7a36, Eye_White: 0x6ad040, Eye_Black: 0x6ad040 }, an: { idle: 'Idle', move: 'Gallop' } },
    fomor: { tpl: 'barbarian', s: 1.42, top: 136, tint: 0xc4ece2, emis: 0x04140f, show: ['Barbarian_Hat', '2H_Axe'], anim: { idle: '2H_Melee_Idle', move: 'Walking_A', wind: 'Taunt', charge: 'Running_B', death: 'Death_A' } },
    queen: { q: 'q_witch', h: 172, top: 196, float: 16, mat: { Skin: 0xf8e2cc, Clothes: 0xeef3f8, Hat: 0xf4cf5a, Hair: 0xf2c64a, Belt: 0xf4cf5a, Gold: 0xf4cf5a }, emis: 0x24302c, an: { idle: 'Idle', move: 'Idle', wind: 'Victory', windSp: 1.4, strike: 'Shoot_OneHanded', strikeSp: 1.6, hurt: 'RecieveHit' }, R: 'Skeleton_Staff', Rt: [0, 0, 0, -Math.PI / 2, 0, 0],
      build(a) {                                             // 精靈女王：背後兩對半透明的蝶翅
        const mat = a.wingM = basic(0xa8f0d8, { transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }); a.own.push(mat);
        const fan = pts => { const v = []; for (let i = 1; i + 1 < pts.length; i++) v.push(0, 0, 0, pts[i][0], pts[i][1], 0, pts[i + 1][0], pts[i + 1][1], 0); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); a.own.push(g); return g; };
        const up = fan([[0, 0], [8, 34], [28, 60], [56, 70], [74, 64], [76, 46], [64, 26], [40, 10], [18, 2]]), lo = fan([[0, 0], [28, 0], [50, -8], [58, -26], [50, -36], [44, -56], [36, -38], [22, -30], [8, -16]]);
        for (const m of a.mats) if (m.name === 'Hat') m.visible = false;                                   // 尖帽換成鹿角金冠
        const gold = lam(0xf4cf5a, { emissive: 0x4a3200 }), gem = basic(0x7af0c0), ring = new THREE.TorusGeometry(15, 2.4, 6, 16); a.own.push(gold, gem, ring); const cr = a.crown = new THREE.Group(); cr.position.set(0, 118, 1); a.grp.add(cr);
        const add = (geo, mat, sx, sy, sz, x, y, z, rz) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.z = rz || 0; m.castShadow = true; cr.add(m); return m; };
        add(ring, gold, 1, 1, 1, 0, 0, 0).rotation.x = Math.PI / 2; add(GEO.oct, gem, 4, 5, 3, 0, 3, 15);
        for (const sd of [-1, 1]) { add(GEO.cyl, gold, 1.6, 26, 1.6, sd * 11, 13, 0, -sd * 0.35); add(GEO.cyl, gold, 1.3, 12, 1.3, sd * 19, 20, 0, -sd * 1.1); add(GEO.cyl, gold, 1.3, 11, 1.3, sd * 13, 28, 0, sd * 0.3); }
        a.wings = [-1, 1].map(sd => { const g = new THREE.Group(); g.position.set(sd * 8, 104, -13); g.scale.setScalar(1.3); for (const geo of [up, lo]) { const m = new THREE.Mesh(geo, mat); m.scale.x = sd; m.frustumCulled = false; g.add(m); } a.grp.add(g); return g; });
      },
      tick(a, e) { const fl = Math.sin(G.t * 9) * 0.35; a.wings[0].rotation.y = 0.45 + fl; a.wings[1].rotation.y = -0.45 - fl; a.wingM.color.set(e.phase ? '#c9a0f4' : '#a8f0d8'); a.wingM.opacity = 0.72 * clamp(e.alpha, 0, 1); } },
    banshee: { q: 'q_witch', h: 112, top: 120, wash: ['#cfe8f4', 0.6], mat: { Hair: 0xffffff, Face: 0xff5a6e }, emis: 0x1c2e3c, glow: { Face: 0x8a1a2a }, op: 0.86, float: 12, an: { idle: 'Idle', move: 'Idle', wind: 'Victory', windSp: 1.5, hurt: 'RecieveHit' } },
    darkman: { tpl: 'rogue_hooded', s: 1.1, top: 104, tint: 0x4a4266, emis: 0x06040c, show: ['Knife', 'Knife_Offhand', 'Rogue_Cape'], anim: { idle: 'Idle', move: 'Running_A', atk: 'Dualwield_Melee_Attack_Slice', death: 'Death_A' }, build(a) {
      const m = basic(0xffffff); a.own.push(m); for (const sd of [1, -1]) a.mesh('head', GEO.sph, m, [sd * 0.17, 0.5, 0.36, 0, 0, 0, 0.055]);
    } },
    cethlenn: { tpl: 'mage', s: 1.7, top: 176, tint: 0x9fd0d8, emis: 0x06141c, show: ['Mage_Cape'], R: 'Skeleton_Arrow', Rt: [0, 0.25, 0, -Math.PI / 2, 0, 0, 2.2], anim: { idle: 'Idle', move: 'Walking_A', throw: 'Throw', roar: 'Spellcast_Raise', death: 'Death_A', boss: true },
      build(a) {                                             // 骨冠與發光的雙眼（揭下眼罩後才亮）
        const bone = lam(0xe8dcc0, { emissive: 0x2a2618 }), eye = a.eyeM2 = basic(0x6a1f4a); a.own.push(bone, eye);
        for (let i = -2; i <= 2; i++) a.mesh('head', GEO.cone, bone, [i * 0.2, 1.05 - Math.abs(i) * 0.06, 0.12 - Math.abs(i) * 0.1, 0, 0, -i * 0.16, 1]).scale.set(0.07, i === 0 ? 0.5 : 0.36, 0.07);
        a.mesh('head', GEO.box, eye, [0, 0.52, 0.5, 0, 0, 0, 1]).scale.set(0.62, 0.13, 0.06);
      },
      tick(a, e) { a.eyeM2.color.set(e.phase ? '#e8d0ff' : '#6a1f4a'); } },
    beowulf: { tpl: 'barbarian', s: 1.75, top: 172, emis: 0x0a0c14, show: ['Barbarian_Hat', 'Barbarian_Cape', 'Barbarian_Round_Shield'], R: 'Skeleton_Blade', Rt: [0, 0, 0, 0, 0, 0, 1.35], anim: { idle: 'Idle_Combat', move: 'Running_A', atk: '1H_Melee_Attack_Chop', charge: 'Running_B', roar: 'Taunt', death: 'Death_B', boss: true },
      build(a) { const h = a.bones.handslotr; a.blade = h && h.children[h.children.length - 1]; a.shield = a.parts['Barbarian_Round_Shield']; },
      tick(a, e) { const armed = !e.phase; if (a.blade) a.blade.visible = armed; if (a.shield) a.shield.visible = armed; } },   // 劍斷之後空手，盾也丟了
    dullahan: { tpl: 'knight', s: 1.8, top: 150, tint: 0xa894d8, emis: 0x120a24, hide: ['Knight_Head'], show: ['2H_Sword', 'Knight_Cape'], anim: { idle: '2H_Melee_Idle', move: 'Running_B', atk: '2H_Melee_Attack_Chop', charge: 'Running_B', death: 'Death_B', boss: true }, build(a) {
      // 左手提著自己的頭盔，盔裡是幽綠的鬼火
      const h = a.parts['Knight_Helmet'], fire = basic(0xb8ff7a); a.own.push(fire);
      if (h) { a.hold('handslotl', h, [0, -0.28, 0.1, 0, 0, 0, 0.62]); a.mesh('handslotl', GEO.sph, fire, [0, -0.3, 0.1, 0, 0, 0, 0.26]); }
      a.mesh('chest', GEO.sph, fire, [0, 0.62, 0, 0, 0, 0, 0.14]);
    } },
    balor: { tpl: 'sk_warrior', s: 2.35, top: 232, tint: 0xd8b49a, emis: 0x1c0a04, eye: 0xff5a1a, show: ['Skeleton_Warrior_Helmet'], R: 'Skeleton_Axe', Rt: [0, 0, 0, 0, 0, 0, 1.35], anim: sk({ idle: 'Idle_Combat', move: 'Walking_A', atk: '2H_Melee_Attack_Chop', laser: 'Spellcasting', roar: 'Taunt', death: 'Death_B', deathSpeed: 1, boss: true, spawn: 'Spawn_Ground', spawnFrom: 0 }), build(a) {
      a.eyeMat = basic(0xff7a1a); a.own.push(a.eyeMat); a.eye = a.mesh('head', GEO.sph, a.eyeMat, [0, 0.66, 0.5, 0, 0, 0, 0.12]);   // 額上的邪眼
    } },
    puca: { q: 'q_goblin', h: 64, top: 76, mat: { Skin: 0x3a3048, Pants: 0x5a3f2a, Teeth: 0xffd76a, Face: 0xffd76a }, glow: { Face: 0x8a6a10 }, an: { idle: 'Idle' } }
  };
  function enemyAnim(a, e, dt) {
    const A = a.K.anim; let st;
    if (e.state === 'spawn') st = 'spawn'; else if (e.dashing && A.move) st = 'dash'; else if (e.anim === 'windup') st = 'windup'; else if (e.anim === 'strike') st = 'strike';   // 衝刺時改播全速奔跑 else if (e.anim === 'roar') st = 'roar';
    else if (e.anim === 'hurt' && e.stun > 0) st = 'hurt'; else if (e.lasers) st = 'laser'; else st = e.moving ? 'move' : 'idle';
    if (st === a.st) { if (st === 'move') a.set(A.move, { speed: clamp(e.speed / 120, 0.8, 1.9) }); return; }
    const prev = a.st;
    if ((st === 'idle' || st === 'move') && a.lock > 0) return;            // 放完出手動作再回待機
    a.st = st;
    switch (st) {
      case 'spawn': { const c = CLIPS[A.spawn || 'Spawn_Ground'], from = A.spawnFrom || 0; a.set(A.spawn || 'Spawn_Ground', { once: true, fade: 0, from, speed: (c.duration - from) / Math.max(0.3, e.st) }); break; }
      case 'dash': a.set(CLIPS.Running_B ? 'Running_B' : A.move, { speed: 1.8, fade: 0.08 }); break;
      case 'windup':
        if (A.wind) a.set(A.wind, { fade: 0.12 });
        else if (A.throw) { a.set(A.throw, { once: true, from: 0.32, speed: 1.15, restart: true }); a.lock = 0.6; }
        else if (A.atk) { const h = HIT[A.atk] || 0.4; a.set(A.atk, { once: true, restart: true, from: Math.max(0, h - 0.4), speed: 1.3, holdAt: h - 0.13 }); }
        break;
      case 'strike':
        if (A.charge && (e.mode === 'dir' || !A.atk)) a.set(A.charge, { speed: 2.1, fade: 0.08 });
        else if (A.atk) { if (prev === 'windup') a.resume(1.7); else a.set(A.atk, { once: true, restart: true, from: Math.max(0, (HIT[A.atk] || 0.4) - 0.12), speed: 1.7 }); a.lock = 0.3; }
        break;
      case 'roar': a.set(A.roar || 'Taunt', { once: true, restart: true, speed: 0.6 }); break;
      case 'laser': a.set(A.laser || A.idle); break;
      case 'hurt': a.set('Hit_A', { once: true, restart: true, fade: 0.05, speed: 1.3 }); break;
      case 'idle': case 'move':
        if (prev === 'windup' && A.rel) { a.set(A.rel, { once: true, restart: true, fade: 0.05 }); a.lock = 0.32; a.st = 'rel'; }
        else a.set(st === 'move' ? A.move : A.idle, { speed: st === 'move' ? clamp(e.speed / 120, 0.8, 1.9) : 1 });
        break;
    }
  }
  /* 主角：下半身跟著移動，上半身跟著出手 */
  const WPN_ATK = { sword: ['1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Jump_Chop'], spear: ['2H_Melee_Attack_Stab', '1H_Melee_Attack_Stab', '2H_Melee_Attack_Slice'], bow: ['Throw'], fists: ['Unarmed_Melee_Attack_Punch_A', 'Unarmed_Melee_Attack_Punch_B', 'Unarmed_Melee_Attack_Punch_A', 'Unarmed_Melee_Attack_Punch_B', 'Unarmed_Melee_Attack_Kick'] };   // 依連段順序：劍＝斜斬、橫掃、躍起下劈；槍＝直刺、快刺、橫掃；拳＝左、右、左、右、重踢
  const WPN_SPC = { sword: '2H_Melee_Attack_Spin', spear: 'Throw', bow: 'Throw', fists: 'Unarmed_Melee_Attack_Kick' };
  function playerAnim(a, P, dt) {
    const W = P.weapon === 'shield' ? 'sword' : P.weapon, atk = P.swingT > (a.pSwing || 0) + 0.5, spc = atk && P.spcCd > (a.pSpc || 0) + 0.01, cast = a.pCast !== undefined && P.cast < a.pCast, dash = P.dashT > 0;
    a.pSwing = P.swingT; a.pSpc = P.spcCd; a.pCast = P.cast;
    a.sword.visible = W === 'sword'; a.spear.visible = W === 'spear'; a.stone.visible = W === 'bow'; a.arm.material = W === 'fists' ? a.armSilver : a.armBase;
    const sg = P.slots.attack; a.swordMat.emissive.set(sg ? GODS[sg.def.god].color : '#000000').multiplyScalar(0.45);
    if (P.dead) { if (a.st !== 'dead') { a.st = 'dead'; a.set('Death_A', { once: true, fade: 0.06 }); } return; }
    if (a.st === 'dead') { a.st = ''; a.cur.L = a.cur.U = null; a.mixer.stopAllAction(); }
    a.oneT = (a.oneT || 0) - dt;
    if (dash) { if (a.st !== 'dash') { a.st = 'dash'; a.oneT = 0; a.set('Dodge_Forward', { once: true, restart: true, fade: 0.05, speed: 0.4 / Math.max(0.12, P.dashT) }); } return; }
    if (a.st === 'dash') a.st = '';
    if (atk) {
      const list = WPN_ATK[W] || WPN_ATK.sword, n = spc ? WPN_SPC[W] : list[(P.combo + list.length - 1) % list.length], h = HIT[n] || 0.4;
      a.one = n; a.oneT = spc ? 0.42 : 0.34; a.play('U', n, { once: true, restart: true, fade: 0.04, from: Math.max(0, h - 0.14), speed: spc ? 1.9 : 1.55 });
    } else if (cast) { a.one = 'Spellcast_Shoot'; a.oneT = 0.34; a.play('U', a.one, { once: true, restart: true, fade: 0.04, from: 0.06, speed: 1.5 }); }
    const base = P.moving ? 'Running_A' : W === 'fists' ? 'Unarmed_Idle' : W === 'spear' ? '2H_Melee_Idle' : 'Idle', sp = P.moving ? 1.3 : 1;
    if (a.oneT > 0) { if (P.moving) a.play('L', 'Running_A', { speed: 1.3, fade: 0.1 }); else { const u = a.cur.U; a.play('L', a.one, { once: true, fade: 0.06, from: u ? u.a.time : 0, speed: u ? u.a.timeScale : 1 }); } }
    else { a.play('L', base, { speed: sp, fade: 0.12 }); a.play('U', base, { speed: sp, fade: 0.16 }); }
  }

  /* Quaternius 的動物與奇幻角色：各自帶骨架與動作；歐甘咒石與克羅姆是程式生成的幾何體 */
  class Beast {
    constructor(kind) {
      const K = this.K = KINDS[kind], src = TPL[K.q]; this.kind = kind; this.grp = new THREE.Group(); this.root = SkeletonUtils.clone(src.scene); this.root.scale.setScalar(K.h / src.h); this.grp.add(this.root);
      this.mats = []; this.own = []; this.bones = {}; const mine = {}, W = K.wash && new THREE.Color(K.wash[0]);
      this.root.traverse(o => {
        if (o.isBone) this.bones[o.name] = o; if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false;
        const one = m => { if (mine[m.uuid]) return mine[m.uuid]; const c = mine[m.uuid] = m.clone(); c.clippingPlanes = CLIP; c.clipShadows = true; if (W) c.color.lerp(W, K.wash[1]); if (K.mat && K.mat[m.name] !== undefined) c.color.setHex(K.mat[m.name]); c.userData.em = new THREE.Color(K.glow && K.glow[m.name] !== undefined ? K.glow[m.name] : K.emis || 0); this.mats.push(c); return c; };
        o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
      });
      this.mixer = new THREE.AnimationMixer(this.root); this.acts = {}; for (const c of src.animations) this.acts[c.name] = this.mixer.clipAction(c);
      this.cur = null; this.st = ''; this.em = new THREE.Color(K.emis || 0); this.yaw = null; this.dead = 0; if (K.build) K.build(this);
      if (K.R && this.bones.FistR) { const w = part('weapons', K.R), t = K.Rt || [], k = src.h / K.h * U; w.position.set(t[0] || 0, t[1] || 0, t[2] || 0); w.rotation.set(t[3] || 0, t[4] || 0, t[5] || 0); w.scale.setScalar(k * (t[6] || 1)); w.traverse(q => { if (q.isMesh) q.castShadow = true; }); this.bones.FistR.add(w); }
      scene.add(this.grp);
    }
    go(n, sp, once, restart) {
      const a = this.acts[n]; if (!a) return; if (this.cur === a && !restart) { a.timeScale = sp; return; }
      a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!once; a.timeScale = sp; a.play(); if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, 0.12, false); this.cur = a;
    }
    update(e, dt) {
      const A = this.K.an, st = e.anim === 'windup' ? 'wind' : e.anim === 'strike' ? 'strike' : e.anim === 'hurt' && e.stun > 0 ? 'hurt' : e.moving ? 'move' : 'idle';
      if (st !== this.st) { this.st = st; this.go(A[st] || (st === 'strike' && A.wind) || A.idle, st === 'wind' ? A.windSp || 1 : st === 'strike' ? A.strikeSp || 1.9 : st === 'move' ? A.moveSp || 1.3 : st === 'hurt' ? 1.4 : 1, st === 'hurt' || (st === 'wind' && A.windOnce), st === 'wind' || st === 'hurt'); }
      this.mixer.update(dt); if (this.K.tick) this.K.tick(this, e, dt);
    }
    die() { this.go(this.K.an.death || 'Death', 1.3, true, true); }
  }
  Beast.prototype.look = Actor.prototype.look; Beast.prototype.place = Actor.prototype.place; Beast.prototype.dispose = Actor.prototype.dispose;
  class Ogham {
    constructor() {
      this.grp = new THREE.Group(); this.K = { top: 104 }; this.mat = lam(0x76828a); this.glow = basic(0x7df0c0); this.mats = [this.mat]; this.own = [this.glow]; this.em = new THREE.Color(0x06100c);
      const g = rockGeo(34, 84, 20, 0.28, 7, 31, 2, 4); this.own.push(g); this.stone = new THREE.Mesh(g, this.mat); this.stone.castShadow = true; this.stone.position.y = 10; this.grp.add(this.stone);
      for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(GEO.box, this.glow); b.scale.set(i % 3 === 1 ? 20 : 12, 2.6, 1.5); b.position.set(i % 2 ? 4 : -4, 22 + i * 8.5, 11.5 - i * 0.5); b.rotation.z = i % 3 === 2 ? 0.5 : 0; this.stone.add(b); }
      this.orb = new THREE.Mesh(GEO.oct, this.glow); this.orb.scale.setScalar(7); this.grp.add(this.orb); this.yaw = null; this.dead = 0; scene.add(this.grp);
    }
    update(e, dt) { const wu = e.anim === 'windup', t = G.t; this.stone.position.y = 10 + Math.sin(t * 2 + e.t) * 3; this.orb.position.set(0, 112 + Math.sin(t * 3 + e.t) * 4, 0); this.orb.rotation.y = t * 2; this.orb.scale.setScalar(wu ? 11 + Math.sin(t * 30) * 2 : 7); this.glow.color.set(wu ? '#ff5a4a' : '#7df0c0'); }
    die() { this.fall = true; }
  }
  Ogham.prototype.look = Actor.prototype.look; Ogham.prototype.place = Actor.prototype.place; Ogham.prototype.dispose = function () { scene.remove(this.grp); this.mat.dispose(); for (const o of this.own) o.dispose(); };
  class Crom {                                             // 黃金血偶像：一節節的金色脊骨與長角的頭
    constructor(e) {
      this.grp = new THREE.Group(); this.K = { top: 110 }; this.gold = lam(0xe0a83a, { emissive: 0x2a1602 }); this.dark = lam(0x7a3a1a); this.eyeM = basic(0xff4a2a); this.mats = [this.gold, this.dark]; this.own = [this.eyeM]; this.em = new THREE.Color(0x2a1602); this.segs = [];
      e.segs.forEach((s, i) => { const g = new THREE.Group(), b = new THREE.Mesh(GEO.dod, this.gold); b.scale.setScalar(s.r * 1.05); b.position.y = s.r * 0.95; b.castShadow = true; g.add(b);
        for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(GEO.cone, this.dark); sp.scale.set(s.r * 0.3, s.r * 0.95, s.r * 0.3); sp.position.set(Math.sin(k * 2.1 + i) * s.r * 0.5, s.r * 1.85, Math.cos(k * 2.1 + i) * s.r * 0.5); sp.rotation.set(Math.cos(k * 2.1 + i) * 0.5, 0, -Math.sin(k * 2.1 + i) * 0.5); g.add(sp); }
        this.grp.add(g); this.segs.push(g); });
      const h = this.head = new THREE.Group(), R = e.r; const sk = new THREE.Mesh(GEO.ico, this.gold); sk.scale.set(R * 1.15, R * 1.05, R * 1.3); sk.position.y = R * 1.25; sk.castShadow = true; h.add(sk);
      for (const sd of [1, -1]) { const hn = new THREE.Mesh(GEO.cone, this.dark); hn.scale.set(R * 0.26, R * 1.5, R * 0.26); hn.position.set(sd * R * 0.85, R * 2.3, -R * 0.1); hn.rotation.z = -sd * 0.6; h.add(hn); const ey = new THREE.Mesh(GEO.sph, this.eyeM); ey.scale.setScalar(R * 0.2); ey.position.set(sd * R * 0.45, R * 1.5, R * 1.05); h.add(ey); }
      const jaw = new THREE.Mesh(GEO.box, this.dark); jaw.scale.set(R * 1.2, R * 0.3, R * 0.9); jaw.position.set(0, R * 0.55, R * 0.7); h.add(jaw); this.jaw = jaw; this.grp.add(h); this.dead = 0; scene.add(this.grp);
    }
    update(e, dt) {
      e.segs.forEach((s, i) => { const g = this.segs[i]; if (g) { g.position.set(s.x, Math.sin(G.t * 4 + i * 0.7) * 3, s.y); g.rotation.y = i * 0.9; } });
      this.head.position.set(e.x, e.anim === 'windup' ? 16 : 4 + Math.sin(G.t * 3) * 3, e.y); this.hy = this.hy === undefined ? yawOf(e.head || 0) : angLerp(this.hy, yawOf(e.head || e.facing || 0), 0.25); this.head.rotation.y = this.hy; this.jaw.position.y = e.r * (e.anim === 'windup' ? 0.3 : 0.55);
    }
    place() { /* 各節自己定位 */ }
    die() { }
  }
  Crom.prototype.look = Actor.prototype.look; Crom.prototype.dispose = Ogham.prototype.dispose = function () { scene.remove(this.grp); for (const m of this.mats) m.dispose(); for (const o of this.own) o.dispose(); };

  class Wisp {                                             // 鬼火：一顆飄著的光球，要炸時變紅變大
    constructor() { this.grp = new THREE.Group(); this.K = { top: 70 }; this.mat = basic(0x9ff5ff, { transparent: true, opacity: 0.9 }); this.mats = []; this.own = [this.mat]; this.em = new THREE.Color(0); this.orb = new THREE.Mesh(GEO.sph, this.mat); this.grp.add(this.orb); this.yaw = null; this.dead = 0; scene.add(this.grp); }
    update(e) { const wu = e.anim === 'windup', t = G.t; this.orb.position.y = 34 + Math.sin(t * 3 + e.t) * 6; this.orb.scale.setScalar(wu ? 17 + Math.sin(t * 30) * 3 : 12); this.mat.color.set(e.flash > 0 ? '#ffffff' : wu ? '#ff8a6a' : '#9ff5ff'); this.mat.opacity = 0.9 * clamp(e.alpha, 0, 1); }
    die() { this.fall = true; }
  }
  Wisp.prototype.look = function () { }; Wisp.prototype.place = Actor.prototype.place; Wisp.prototype.dispose = function () { scene.remove(this.grp); for (const o of this.own) o.dispose(); };
  class Dragon {                                           // 三首火龍：橢球身軀、三條頸與頭、皮膜翅、尖刺長尾
    constructor(e) {
      this.grp = new THREE.Group(); this.K = { top: 190 }; this.red = lam(0xb42c1c, { emissive: 0x1c0402 }); this.dark = lam(0x7c1812); this.belly = lam(0xf0b452); this.bone = lam(0xefe4c8); this.wingM = lam(0x8c1e18, { side: THREE.DoubleSide }); this.fire = basic(0xffd040);
      this.mats = [this.red, this.dark, this.belly, this.bone, this.wingM]; this.own = [this.fire]; this.em = new THREE.Color(0x1c0402); this.dead = 0; this.yaw = null;
      const add = (geo, mat, sx, sy, sz, x, y, z, par) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; (par || this.body).add(m); return m; };
      this.body = new THREE.Group(); this.grp.add(this.body); add(GEO.sph, this.red, 44, 34, 62, 0, 56, 0); add(GEO.sph, this.belly, 34, 20, 52, 0, 40, 4);
      for (const [x, z] of [[-30, 34], [30, 34], [-34, -36], [34, -36]]) { add(GEO.cyl, this.dark, 11, 46, 11, x, 23, z); add(GEO.box, this.dark, 22, 8, 30, x, 4, z + 8); }
      for (let i = 0; i < 7; i++) { add(GEO.sph, this.red, 20 - i * 2.4, 18 - i * 2.2, 22, 0, 52 - i * 3, -64 - i * 20); if (i % 2 === 0) add(GEO.cone, this.bone, 5, 16, 5, 0, 72 - i * 5, -64 - i * 20); }
      for (let i = 0; i < 5; i++) add(GEO.cone, this.bone, 6, 20, 6, 0, 94, 34 - i * 18);
      this.necks = [[0, 1, 1], [-30, 0.8, 0.82], [30, 0.8, 0.82]].map(([x, h, s]) => { const g = new THREE.Group(); g.position.set(x * 0.6, 70, 44); this.body.add(g); for (let i = 0; i < 4; i++) add(GEO.sph, this.red, 15 * s, 17 * s, 15 * s, x * 0.12 * i, 18 * i * h, 13 * i, g);
        const hd = new THREE.Group(); hd.position.set(x * 0.5, 76 * h, 54); g.add(hd); add(GEO.box, this.red, 26 * s, 20 * s, 44 * s, 0, 0, 12, hd); add(GEO.box, this.dark, 22 * s, 8 * s, 38 * s, 0, -13 * s, 12, hd).name = 'jaw'; for (const sd of [-1, 1]) { add(GEO.cone, this.bone, 5 * s, 30 * s, 5 * s, sd * 9 * s, 16 * s, -14, hd).rotation.x = -1.0; add(GEO.sph, this.fire, 3.5 * s, 3.5 * s, 3.5 * s, sd * 13 * s, 4 * s, 20, hd); } return { g, hd, jaw: hd.getObjectByName('jaw'), x }; });
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 40, 70, -10, 150, 60, -30, 0, 0, 0, 150, 60, -30, 165, -10, -70, 0, 0, 0, 165, -10, -70, 110, -40, -90, 0, 0, 0, 110, -40, -90, 20, -20, -50], 3)); wg.computeVertexNormals(); this.own.push(wg);
      this.wings = [-1, 1].map(sd => { const m = new THREE.Mesh(wg, this.wingM); m.scale.x = sd; m.position.set(sd * 26, 84, 10); m.castShadow = true; this.body.add(m); return m; });
      scene.add(this.grp);
    }
    update(e, dt) {
      const t = G.t, wu = e.anim === 'windup', up = (1 - clamp(e.alpha, 0, 1)) * 260, fl = Math.sin(t * (up > 10 ? 9 : 2.4)) * (up > 10 ? 0.7 : 0.22);
      this.body.position.y = up + Math.sin(t * 2) * 2; this.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (fl - 0.15); });
      this.necks.forEach((n, i) => { n.g.rotation.x = (wu || e.breath ? 0.55 : 0.1) + Math.sin(t * 1.7 + i * 2) * 0.07; n.g.rotation.y = Math.sin(t * 1.3 + i * 2.1) * 0.12; n.jaw.position.y = -13 - (wu || e.breath ? 9 : 0); });
      this.fire.color.set(e.breath ? '#fff6c8' : wu ? '#ffb03a' : '#ffd040');
    }
    die() { this.fall = true; }
  }
  Dragon.prototype.look = Actor.prototype.look; Dragon.prototype.place = Actor.prototype.place; Dragon.prototype.dispose = function () { scene.remove(this.grp); for (const m of this.mats) m.dispose(); for (const o of this.own) o.dispose(); };
  function actorFor(e) {
    let a = actors.get(e); if (a) return a;
    const K = KINDS[e.kind]; a = e.kind === 'ogham' ? new Ogham() : e.kind === 'wisp' ? new Wisp() : e.kind === 'crom' ? new Crom(e) : e.kind === 'dragon' ? new Dragon(e) : K && K.q ? new Beast(e.kind) : new Actor(K ? e.kind : 'sluagh');
    a.chill = new THREE.Color(0x12303f); a.gold = new THREE.Color(0x3a2800); actors.set(e, a); return a;
  }
  GFX.top = e => { const K = KINDS[e.kind], t = K ? K.top : e.kind === 'ogham' ? 118 : 110; return (t + (e.mounted ? 96 : 0)) * (isNpc(e) ? 1.08 : e.mini ? 1.7 : e.elite ? 1.25 : 1); };

  /* ---------- 每幀同步與算圖 ---------- */
  function syncCam() {
    const w = unIso(G.cam.x - G.shakeX / G.Z, G.cam.y - G.shakeY / G.Z);
    cam.matrix.makeBasis(R3, U3, B3).setPosition(w.x + B3.x * 3000, B3.y * 3000, w.y + B3.z * 3000); cam.matrixWorldNeedsUpdate = true;
    const hw = G.vw / 2 / (G.Z * KX), hh = G.vh / 2 / (G.Z * KY); cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
    const q = 8, tx = Math.round(w.x / q) * q, tz = Math.round(w.y / q) * q;
    sun.target.position.set(tx, 0, tz); sun.position.set(tx + SUN.x * 2000, SUN.y * 2000, tz + SUN.z * 2000); sun.target.updateMatrixWorld();
  }
  GFX.render = function () {
    if (!GFX.on) return;
    const t = G.t, dt = clamp(t - lastT, 0, 0.05), P = G.P, room = G.room; lastT = t;
    if (G.state !== 'play' || !room) { if (GFX.shown) { renderer.clear(); GFX.shown = false; } return; }
    GFX.shown = true; syncCam();
    // 主角
    if (!player) player = new Actor('player');
    player.grp.visible = true; playerAnim(player, P, dt); player.tick(dt); player.place(P.x, P.y, 0, P.aim, false);
    player.look(false, P.inv > 0 && P.dashT <= 0 && !P.dead && Math.sin(t * 40) > 0 ? 0.45 : 1, P.huntT > 0 ? player.hunt || (player.hunt = new THREE.Color(0x4a3000)) : null);
    // 敵人
    for (const a of actors.values()) a.seen = false;
    for (const e of G.enemies) {
      if (e.hidden) continue;
      const a = actorFor(e), sp = e.state === 'spawn'; a.seen = true;
      if (a instanceof Actor) { enemyAnim(a, e, dt); if (e.mounted) a.play('L', 'Sit_Chair_Idle', { fade: 0.2 }); a.tick(dt); if (a.K.tick) a.K.tick(a, e, dt); } else a.update(e, dt);
      const fl = (a.K.float ? a.K.float + Math.sin(t * 2.4 + e.t) * 4 : 0) + jumpK(e) * (e.boss ? 130 : 55); const ho = hitOff(e); a.place(e.x + ho[0], e.y + ho[1], fl, e.facing, sp || e.anim === 'windup');
      if (e.steedT !== undefined) {                                   // 杜拉漢的戰馬：先從地裡升起，再載著主人
        if (!a.steed) { a.steed = new Beast('steed'); a.steed.rise = 0; }
        const h = a.steed, run = e.mounted && (e.moving || e.mode === 'dir'); h.rise = Math.min(1, h.rise + dt / 1.1);
        h.go(run ? 'Gallop' : 'Idle', run ? (e.mode === 'dir' ? 2.4 : 1.4) : 1); h.mixer.update(dt);
        if (e.mounted) { h.place(e.x, e.y, 0, e.facing, e.anim === 'windup'); a.root.position.set(0, 86 + (run ? Math.abs(Math.sin(t * 13)) * 5 : 0), -6); }
        else { h.place(e.sx, e.sy, -(1 - h.rise) * 160, e.facing, true); a.root.position.set(0, 0, 0); }
        h.look(e.flash > 0 && e.mounted, 1, null);
      }
      const sc = isNpc(e) ? 1.08 : e.mini ? 1.7 : e.elite ? 1.25 : 1; if (a.grp.scale.x !== sc) a.grp.scale.setScalar(sc);
      const total = e.boss ? 1.5 : 0.75, k = sp ? clamp(1 - e.st / total, 0, 1) : 1;
      if (sp && a.K.q) a.grp.position.y -= (1 - k) * a.K.h * 1.15;      // 沒有爬出動作的模型：直接從地面升起
      a.look(e.flash > 0, (a instanceof Dragon ? Math.max(0.6, e.alpha) : e.alpha) * (a.K.op || 1) * (sp ? Math.min(1, k * 2.5) : 1), e.chill > 0 ? a.chill : e.elite ? a.gold : null);
      if (a.eyeMat) { const hot = e.lasers ? 1.7 : e.anim === 'windup' ? 1.35 : e.phase ? 1.2 : 1; a.eye.scale.setScalar(0.12 * hot * (1 + Math.sin(t * 9) * 0.06)); a.eyeMat.color.set(e.lasers ? '#fff0c0' : e.phase ? '#ff3a0a' : '#ff7a1a'); }
    }
    for (const [e, a] of actors) if (!a.seen) {                      // 不在場上了：倒下、沉入地面後移除
      actors.delete(e); a.dead = 0.0001; dying.push(a); if (a.steed) { a.root.position.set(0, 0, 0); a.steed.dead = 0.0001; a.steed.die(); dying.push(a.steed); a.steed = null; }
      if (a instanceof Actor) { const A = a.K.anim; a.set(A.death || 'Death_A', { once: true, restart: true, fade: 0.05, speed: A.deathSpeed || 1.2 }); } else a.die();
    }
    for (let i = dying.length - 1; i >= 0; i--) {
      const a = dying[i]; a.dead += dt; if (a instanceof Actor) a.tick(dt); else if (a.mixer) a.mixer.update(dt);
      const hold = a.K && a.K.anim && a.K.anim.boss ? 2.2 : 0.95, k = clamp((a.dead - hold) / 0.5, 0, 1);
      if (a.fall) { a.grp.rotation.z = Math.min(1.5, a.dead * 5); a.grp.position.y = -a.dead * 14; }
      a.look(a.dead < 0.09, 1 - k, null); if (k > 0) a.grp.position.y -= dt * 40;
      if (k >= 1) { a.dispose(); dying.splice(i, 1); }
    }
    // 立石、門與物件
    for (const o of roomObjs) o.update(t, dt);
    sun.castShadow = GFX.shadows; if (catcher) catcher.visible = GFX.shadows;
    renderer.render(scene, cam);
  };
  GFX.playerTop = () => 96;

  /* ---------- 房間：動態物件（立石、門、商人、井、接影子的地面） ---------- */
  function clearRoom() {
    for (const o of roomObjs) scene.remove(o.obj); roomObjs.length = 0;
    for (const o of roomTrash) o.dispose(); roomTrash.length = 0;
    for (const a of actors.values()) { if (a.steed) a.steed.dispose(); a.dispose(); } actors.clear(); for (const a of dying) a.dispose(); dying.length = 0;
    if (catcher) { scene.remove(catcher); catcher = null; }
  }
  const keepR = o => { roomTrash.push(o); return o; };
  GFX.enterRoom = function (room) {
    if (!GFX.on) return; clearRoom();
    const pal = roomPal(room), W = room.W, H = room.H, seed = room.seed || 1;
    hemi.color.set(pal.ember).lerp(new THREE.Color(0xffffff), 0.55); hemi.groundColor.set(pal.wall1); rim.color.set(pal.glow).lerp(new THREE.Color(0xffffff), 0.35);
    catcher = new THREE.Mesh(keepR(new THREE.PlaneGeometry(W, H)), keepR(new THREE.ShadowMaterial({ opacity: 0.46 }))); catcher.rotation.x = -Math.PI / 2; catcher.position.set(W / 2, 0.3, H / 2); catcher.receiveShadow = true; catcher.renderOrder = -1; scene.add(catcher);
    // 立石
    room.pillars.forEach((p, i) => {
      const crystal = room.biome === 2, h = p.r * (crystal ? 5.2 : 4.4) + hash(i, 3, 1, seed) * 30, m = keepR(crystal ? new THREE.MeshStandardMaterial({ color: pal.stone, roughness: 0.3, metalness: 0.1, emissive: pal.glow, emissiveIntensity: 0.18, flatShading: true }) : lam(pal.stone));
      const g = keepR(crystal ? new THREE.CylinderGeometry(p.r * 0.22, p.r * 0.95, h, 6).translate(0, h / 2, 0) : stoneGeo(p.r, h, seed + i * 5)), mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.position.set(p.x, 0, p.y); mesh.rotation.y = hash(i, 1, 1, seed) * TAU;
      if (!crystal) { const moss = new THREE.Mesh(GEO.sph, keepR(lam(pal.moss))); moss.scale.set(p.r * 0.62, 5, p.r * 0.62); moss.position.y = h * 0.985; mesh.add(moss); const dc = new THREE.Mesh(keepR(new THREE.PlaneGeometry(p.r * 1.3, p.r * 1.3)), keepR(basic(pal.trim, { map: motifs()[i % 3 === 0 ? 3 : 0], transparent: true, opacity: 0.6, depthWrite: false }))); dc.position.set(0, h * 0.52, p.r * 0.86); mesh.add(dc); mesh.rotation.y = Math.PI / 4 + (hash(i, 1, 1, seed) - 0.5) * 0.5; }
      scene.add(mesh); roomObjs.push({ obj: mesh, update() { const a = p.a === undefined ? 1 : p.a, tr = a < 0.98; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = a; mesh.castShadow = a > 0.6; } });
    });
    // 門：三石牌坊（兩柱一楣）、門洞與封門石
    for (const d of room.doors) {
      const g = new THREE.Group(), right = d.wall === 'y'; g.position.set(right ? d.p : 0, 0, right ? 0 : d.p); g.rotation.y = right ? 0 : Math.PI / 2;
      const sm = keepR(lam(pal.stone)), sd = (d.p * 7 + seed) % 97;
      const j1 = new THREE.Mesh(keepR(rockGeo(20, 122, 26, 0.12, 5, sd, 1, 3)), sm), j2 = new THREE.Mesh(keepR(rockGeo(20, 126, 26, 0.12, 5, sd + 3, 1, 3)), sm), lt = new THREE.Mesh(keepR(rockGeo(138, 26, 32, 0.05, 5, sd + 5, 3, 1)), sm);
      j1.position.set(-52, 0, -4); j2.position.set(52, 0, -4); lt.position.set(0, 120, -4); for (const o of [j1, j2, lt]) { o.castShadow = true; g.add(o); }
      const inner = keepR(basic(0x050308)), hole = new THREE.Mesh(keepR(new THREE.PlaneGeometry(88, 122)), inner); hole.position.set(0, 61, -12); g.add(hole);
      const slab = new THREE.Mesh(keepR(rockGeo(86, 118, 10, 0.02, 3, sd + 9, 2, 3)), keepR(lam(new THREE.Color(pal.wall1).lerp(new THREE.Color(pal.stone), 0.35)))); slab.position.set(0, 0, -9); g.add(slab);
      const em = keepR(basic(pal.trim, { map: motifs()[3], transparent: true, depthWrite: false })), tri = new THREE.Mesh(keepR(new THREE.PlaneGeometry(22, 22)), em); tri.position.set(0, 133, 13.5); g.add(tri);
      const sp = new THREE.Mesh(keepR(new THREE.PlaneGeometry(52, 52)), keepR(basic(pal.trim, { map: motifs()[0], transparent: true, opacity: 0.45, depthWrite: false }))); sp.position.set(0, 62, 6.5); slab.add(sp);
      scene.add(g); const c0 = new THREE.Color(0x050308), c1 = new THREE.Color();
      roomObjs.push({ obj: g, update(t) { slab.visible = !d.open; c1.set(d.reward ? rewardColor(d.reward) : pal.trim); inner.color.copy(c0).lerp(c1, clamp(d.glow, 0, 1) * (0.5 + Math.sin(t * 3) * 0.08)); em.color.set(d.open ? c1 : pal.trim); em.opacity = d.open ? 1 : 0.45; tri.rotation.z = d.open ? -t * 0.6 : 0; } });
    }
    // 商人普卡的攤子、智慧之井
    for (const o of room.objs) {
      const g = new THREE.Group(); g.position.set(o.x, 0, o.y); let up = () => {};
      if (o.kind === 'merchant') {
        const a = new Beast('puca'); scene.remove(a.grp); g.add(a.grp); a.grp.rotation.y = Math.PI / 4; a.go('Idle', 1); roomTrash.push({ dispose: () => { a.mixer.stopAllAction(); for (const m of a.mats) m.dispose(); for (const q of a.own) q.dispose(); } });
        const add = (n, x, z, s, ry) => { const p = part('props', n); p.scale.setScalar(U * s); p.position.set(x, 0, z); p.rotation.y = ry || 0; p.traverse(q => { if (q.isMesh) q.castShadow = true; }); g.add(p); };
        add('chest_gold', 46, -34, 0.62, -0.5); add('coin_stack_large', 60, 2, 0.5, 0); add('barrel_large', -50, -30, 0.6, 0); add('crates_stacked', -40, 30, 0.5, 0.4); add('coin_stack_small', 30, 34, 0.6, 1);
        const lamp = new THREE.PointLight(0xffd890, 1.4, 260, 0); lamp.position.set(10, 70, 30); g.add(lamp); roomTrash.push(lamp);
        up = (t, dt) => { a.mixer.update(dt); a.look(false, 1, null); g.visible = G.room.objs.includes(o); };   // 普卡翻臉後攤子收起來
      } else if (o.kind === 'fountain') {
        const sm = keepR(lam(0x6f7c84)), wm = keepR(basic(0x2fc7b0)), R = o.r * 1.05;
        for (let i = 0; i < 11; i++) { const an = i / 11 * TAU, s = new THREE.Mesh(GEO.dod, sm); s.scale.set(10 + i * 7 % 4, 9 + i * 5 % 4, 9); s.position.set(Math.cos(an) * R, 8, Math.sin(an) * R); s.rotation.y = i; s.castShadow = true; g.add(s); }
        const w = new THREE.Mesh(keepR(new THREE.CircleGeometry(R * 0.95, 20)), wm); w.rotation.x = -Math.PI / 2; w.position.y = 9; g.add(w);
        const wood = keepR(lam(0x5a4028)), leaf = keepR(lam(0x3f8a4a)), tr = new THREE.Mesh(GEO.cyl, wood); tr.scale.set(3.4, 74, 3.4); tr.position.set(-R * 0.9, 37, -R * 0.5); tr.rotation.z = -0.22; tr.castShadow = true; g.add(tr);
        for (const q of [[-0.5, 80, -0.4, 15], [-1.2, 70, -0.1, 11], [-0.1, 72, -0.7, 12], [-0.8, 92, -0.6, 10]]) { const l = new THREE.Mesh(GEO.ico, leaf); l.scale.setScalar(q[3]); l.position.set(R * q[0], q[1], R * q[2]); l.castShadow = true; g.add(l); }
        up = t => { wm.color.set(o.used ? '#1c2a30' : '#2fc7b0'); w.position.y = 9 + Math.sin(t * 2) * 0.6; };
      }
      scene.add(g); roomObjs.push({ obj: g, update: up });
    }
  };

  /* ---------- 房間：預先算好的底圖（地板、巨石牆、旗幟、壁火） ---------- */
  GFX.buildRoom = function (room) {
    if (!GFX.on) return false;
    const pal = roomPal(room), W = room.W, H = room.H, RS = G.RS, b = room.biome, trash = [], keep = o => { trash.push(o); return o; };
    room.seed = room.seed || (1 + Math.floor(Math.random() * 9999)); let sd = room.seed; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd & 0xffffff) / 0x1000000; }, rr = (a, c) => a + rnd() * (c - a);
    const mr = Math.random; Math.random = rnd;
    try {
      const st = new THREE.Scene(), C = h => new THREE.Color(h);
      st.add(new THREE.HemisphereLight(C(pal.ember).lerp(C('#ffffff'), 0.5), C(pal.wall1), 1.0));
      const s = new THREE.DirectionalLight(0xfff0da, 2.5), ext = Math.max(W, H) * 0.9 + 260, sc = s.shadow.camera; s.position.copy(SUN).multiplyScalar(2600).add(new V3(W / 2, 0, H / 2)); s.target.position.set(W / 2, 0, H / 2);
      s.castShadow = true; s.shadow.mapSize.set(2048, 2048); sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 200; sc.far = 6000; s.shadow.bias = -0.0006; s.shadow.normalBias = 2; st.add(s, s.target);
      // 地板：沿用石板、三螺旋與繩結飾邊的 2D 圖樣當貼圖，再由 3D 光源打亮
      const fs = clamp(RS, 1, 1.5), fc = document.createElement('canvas'); fc.width = Math.round(W * fs); fc.height = Math.round(H * fs); const fx = fc.getContext('2d'); fx.scale(fs, fs); fx.lineCap = 'round'; fx.lineJoin = 'round'; paintFloor(fx, room, pal);
      const ft = keep(new THREE.CanvasTexture(fc)); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 4;
      const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(W, H)), keep(new THREE.MeshStandardMaterial({ map: ft, roughness: 0.94 }))); floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, H / 2); floor.receiveShadow = true; st.add(floor);
      // 平台側面：往下淡入虛空
      const gc = document.createElement('canvas'); gc.width = 4; gc.height = 64; const gx = gc.getContext('2d'), gg = gx.createLinearGradient(0, 0, 0, 64); gg.addColorStop(0, pal.wall0); gg.addColorStop(0.12, pal.wall1); gg.addColorStop(1, rgba(pal.wall1, 0)); gx.fillStyle = gg; gx.fillRect(0, 0, 4, 64);
      const gt = keep(new THREE.CanvasTexture(gc)); gt.colorSpace = THREE.SRGBColorSpace; const ledge = new THREE.Mesh(keep(new THREE.BoxGeometry(W, 96, H)), keep(basic(0xffffff, { map: gt, transparent: true }))); ledge.position.set(W / 2, -48.6, H / 2); st.add(ledge);
      // 牆：一塊塊立石；第三區是玻璃塔的冰晶柱
      const mats = [-0.1, -0.03, 0.04, 0.1].map(k => keep(b === 2 ? new THREE.MeshStandardMaterial({ color: C(shade(pal.wall0, k)), roughness: 0.28, metalness: 0.15, emissive: C(pal.glow), emissiveIntensity: 0.1, flatShading: true }) : new THREE.MeshStandardMaterial({ color: C(shade(pal.wall0, k + 0.06)), roughness: 0.96, flatShading: true })));
      const mossM = keep(lam(pal.moss)), backM = keep(lam(C(pal.wall1))), carve = motifs().map(t => keep(basic(pal.trim, { map: t, transparent: true, opacity: b === 2 ? 0.75 : 0.5, depthWrite: false })));
      const banners = [['banner_patternA_green', 'banner_shield_green', 'banner_green'], ['banner_patternB_red', 'banner_shield_red', 'banner_red'], ['banner_patternC_blue', 'banner_shield_blue', 'banner_blue']][b];
      const lights = [];
      const wall = right => {                               // right：沿 y=0 的右牆；否則是沿 x=0 的左牆
        const len = right ? W : H, grp = new THREE.Group(); if (!right) { grp.rotation.y = -Math.PI / 2; grp.scale.z = -1; }   // 左牆＝右牆沿對角線鏡射
        const gaps = room.doors.filter(d => (d.wall === 'y') === right).map(d => d.p).sort((p, q) => p - q), tor = room.torches.filter(t => (t.wall === 'y') === right).map(t => t.p), segs = []; let a0 = -6;
        for (const p of gaps) { segs.push([a0, p - 62]); a0 = p + 62; } segs.push([a0, len + 6]);
        const back = new THREE.Mesh(keep(new THREE.BoxGeometry(len + 60, WALL_H + 10, 14)), backM); back.position.set(len / 2, (WALL_H + 10) / 2 - 20, -34); grp.add(back);
        let n = 0;
        for (const [s0, s1] of segs) for (let d = s0; d < s1 - 20;) {
          const w = Math.min(s1 - d, rr(58, 108)), h = WALL_H + rr(-14, 46), dep = rr(26, 36), cx = d + w / 2; let m;
          if (b === 2) { m = new THREE.Mesh(keep(new THREE.CylinderGeometry(w * 0.2, w * 0.55, h + 30, 6).translate(0, (h + 30) / 2, 0)), mats[n % 4]); m.position.set(cx, -6, -dep / 2 - 2); m.rotation.set(rr(-0.06, 0.06), rr(0, 1), rr(-0.1, 0.1)); const m2 = new THREE.Mesh(keep(new THREE.CylinderGeometry(w * 0.1, w * 0.3, h * 0.6, 6).translate(0, h * 0.3, 0)), mats[(n + 2) % 4]); m2.position.set(cx + w * 0.34, -4, -4); m2.rotation.set(0.1, rr(0, 1), -0.22); m2.castShadow = true; grp.add(m2); }
          else { m = new THREE.Mesh(keep(rockGeo(w - 3, h, dep, b === 1 ? 0.2 : 0.1, b === 1 ? 11 : 7, n * 3 + room.seed)), mats[n % 4]); m.position.set(cx, -6, -dep / 2 + 3); m.rotation.set(rr(-0.03, 0.03), 0, rr(-0.035, 0.035)); }
          m.castShadow = true; m.receiveShadow = true; grp.add(m);
          const clear = !tor.some(p => Math.abs(p - cx) < w / 2 + 34);
          if (b !== 2 && w > 70 && clear && rnd() < 0.5) { const q = new THREE.Mesh(keep(new THREE.PlaneGeometry(w * 0.62, w * 0.62)), carve[Math.floor(rnd() * 3)]); q.position.set(cx, h * 0.5, 7.5); grp.add(q); }
          else if (w > 74 && clear && rnd() < 0.42) { const bn = part('props', banners[Math.floor(rnd() * 3)]); bn.scale.setScalar(U * 0.92); bn.position.set(cx, 22, -8); bn.traverse(o => { if (o.isMesh) o.castShadow = true; }); grp.add(bn); }
          if (b !== 2 && rnd() < 0.55) { const ms = new THREE.Mesh(GEO.sph, mossM); ms.scale.set(w * rr(0.2, 0.36), rr(4, 7), 12); ms.position.set(cx + rr(-10, 10), rnd() < 0.5 ? h - 8 : 2, rnd() < 0.5 ? -6 : 8); grp.add(ms); }
          d += w; n++;
        }
        for (const p of tor) {                              // 壁火：火把模型加一盞暖色點光
          const t = part('props', 'torch_mounted'); t.scale.setScalar(U * 0.95); t.position.set(p, 72, 4); grp.add(t);
          const L = new THREE.PointLight(C(pal.glow).lerp(C('#fff2dc'), 0.5), 2.2, 430, 0); L.position.set(p, 104, 34); grp.add(L); lights.push(L);
        }
        st.add(grp);
      };
      wall(true); wall(false);
      for (const [x, z, k] of [[-16, -16, 0], [-16, H + 4, 1], [W + 4, -16, 2]]) { const m = new THREE.Mesh(keep(b === 2 ? new THREE.CylinderGeometry(10, 30, WALL_H + 120, 6).translate(0, (WALL_H + 120) / 2, 0) : rockGeo(46, WALL_H + 78, 46, 0.3, 10, room.seed + k * 11, 2, 4)), mats[k]); m.position.set(x, -8, z); m.rotation.y = 0.5 + k; m.castShadow = true; st.add(m); }
      // 分塊算圖：鏡頭方向與遊戲中相同，逐塊貼到 2D 畫布（省去超大的 WebGL 緩衝區）
      const mar = 40, topM = WALL_H + 150, minX = -H * ISO_A, maxX = W * ISO_A, maxY = (W + H) * ISO_B, ox = -minX + mar, oy = topM + mar;
      const fullW = Math.ceil((maxX - minX + mar * 2) * RS), fullH = Math.ceil((maxY + topM + mar + 110) * RS);
      const c = document.createElement('canvas'); c.width = fullW; c.height = fullH; const x2 = c.getContext('2d');
      const sc2 = new THREE.OrthographicCamera(-ox / KX, (fullW / RS - ox) / KX, oy / KY, -(fullH / RS - oy) / KY, 10, 9000); sc2.matrixAutoUpdate = false; sc2.matrix.makeBasis(R3, U3, B3).setPosition(B3.x * 3000, B3.y * 3000, B3.z * 3000); sc2.matrixWorldNeedsUpdate = true;
      renderer.setPixelRatio(1); renderer.setSize(1024, 1024, false); const bw = 1024, bh = 1024;   // 算底圖時固定用 1024 見方的分塊，與目前的畫面解析度無關
      for (let ty = 0; ty < fullH; ty += bh) for (let tx = 0; tx < fullW; tx += bw) { sc2.setViewOffset(fullW, fullH, tx, ty, bw, bh); renderer.render(st, sc2); x2.drawImage(cv3, tx, ty); }
      renderer.clear(); GFX.resize(); for (const o of trash) o.dispose(); s.dispose(); for (const L of lights) L.dispose();
      room.cv = c; room.cvOx = ox; room.cvOy = oy; room.cvRS = RS; room.cv3d = true;
      return true;
    } catch (e) { console.warn('3D 房間算圖失敗', e); GFX.err = String(e && e.stack || e); GFX.resize(); return false; } finally { Math.random = mr; }
  };

  /* 測試用：把目前的 3D 畫面重畫一次並回傳畫布（截圖時合成三層） */
  GFX.snap = () => { if (GFX.on) { lastT = G.t; GFX.render(); } return cv3; };
  GFX.debug = { actors, KINDS, TPL, CLIPS, get scene() { return scene; }, get player() { return player; } };
})();
