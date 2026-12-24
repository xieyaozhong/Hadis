'use strict';
/* ===== HADIS 彼世歸途 — 啟動、輸入綁定、主迴圈 ===== */
(function () {
  const probe = document.getElementById('safe');
  function resize() {
    G.vw = window.innerWidth; G.vh = window.innerHeight; G.dpr = Math.min(window.devicePixelRatio || 1, G.dprCap || 2);
    G.Z = clamp(Math.sqrt(G.vw * G.vh) / 900, 0.58, 1.35);
    // 像素風：底層畫布一個像素＝一個美術像素（圖塊 16 像素＝45 世界單位），放大時不做平滑；介面層維持清晰
    G.dprB = PX.on ? PX.K / G.Z : G.dpr; document.body.classList.toggle('pixel', PX.on);
    cv.width = Math.round(G.vw * G.dpr); cv.height = Math.round(G.vh * G.dpr); cvb.width = Math.round(G.vw * G.dprB); cvb.height = Math.round(G.vh * G.dprB); GFX.resize();

    const cs = getComputedStyle(probe);
    G.safeTop = parseFloat(cs.paddingTop) || 0; G.safeBottom = parseFloat(cs.paddingBottom) || 0; G.safeLeft = parseFloat(cs.paddingLeft) || 0; G.safeRight = parseFloat(cs.paddingRight) || 0;
    const rs = clamp(G.Z * G.dpr, 1, 2);
    if (Math.abs(rs - G.RS) > 0.05) { G.RS = rs; if (G.room && !PX.on) buildRoomCanvas(G.room); }
    const w = G.vw, h = G.vh, s = clamp(Math.min(w, h) / 400, 0.85, 1.2) * [0.86, 1, 1.16][SAVE.btnSize === undefined ? 1 : SAVE.btnSize], bx = w - 16 * s - G.safeRight, by = h - 30 * s - G.safeBottom;
    G.btns = [
      { n: 'attack', x: bx - 56 * s, y: by - 60 * s, r: 46 * s }, { n: 'dash', x: bx - 158 * s, y: by - 36 * s, r: 34 * s },
      { n: 'special', x: bx - 140 * s, y: by - 122 * s, r: 32 * s }, { n: 'cast', x: bx - 50 * s, y: by - 160 * s, r: 32 * s },
      { n: 'pause', x: w - 28 * s - G.safeRight, y: G.safeTop + 30 * s, r: 18 * s }
    ];
  }
  /* 畫風：像素（預設）或 3D。像素素材載入失敗時改用 3D；3D 也不行時由 gfx3d.js 退回 2.5D */
  if (SAVE.style === '3d') { SAVE.style = 'pixel'; saveGame(); }   // 只做像素畫風：舊存檔選了 3D 的也換回像素（3D／2.5D 只在像素素材載入失敗時當備用）
  window.applyStyle = function () { const px = SAVE.style !== '3d' && PX.ready; PX.on = px; TOPDOWN = px; GFX.setActive(!px && (SAVE.style === '3d' || PX.failed)); resize(); };
  PX.onReady = () => { if (G.state !== 'play') applyStyle(); if (PX.on) { PX.heroPoses(); HUD.warm(); HALL.warm(); ROOM.ahead(0); } };   // 停在標題的時候先把主角與第一層畫好
  window.refit = resize; G.RS = 0; resize();
  window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 200));

  const hitBtn = (x, y) => { for (const b of G.btns) if (Math.hypot(x - b.x, y - b.y) < b.r + 10) return b; return null; };
  cv.addEventListener('touchstart', e => {
    e.preventDefault(); Input.touch = true; Sfx.init();
    for (const t of e.changedTouches) {
      const b = hitBtn(t.clientX, t.clientY);
      if (b) { Input.tb[t.identifier] = b.n; Input.btn[b.n] = true; Input.press(b.n); }
      else if (t.clientX < G.vw * 0.55 && !Input.joy.active) { const j = Input.joy; j.active = true; j.id = t.identifier; j.ox = j.x = t.clientX; j.oy = j.y = t.clientY; }
    }
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    e.preventDefault(); const j = Input.joy;
    for (const t of e.changedTouches) if (j.active && t.identifier === j.id) {
      j.x = t.clientX; j.y = t.clientY; const dx = j.x - j.ox, dy = j.y - j.oy, l = Math.hypot(dx, dy);
      if (l > 70) { j.ox = j.x - dx / l * 70; j.oy = j.y - dy / l * 70; }
    }
  }, { passive: false });
  const tEnd = e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (Input.joy.active && t.identifier === Input.joy.id) Input.joy.active = false;
      const n = Input.tb[t.identifier]; if (n) { Input.btn[n] = false; delete Input.tb[t.identifier]; }
    }
  };
  cv.addEventListener('touchend', tEnd, { passive: false }); cv.addEventListener('touchcancel', tEnd, { passive: false });

  cv.addEventListener('mousemove', e => { Input.mouse.x = e.clientX; Input.mouse.y = e.clientY; if (e.movementX || e.movementY) { Input.mouseUsed = true; Input.touch = false; } });
  cv.addEventListener('mousedown', e => {
    if (Input.touch && e.timeStamp - (Input.lastTouch || 0) < 800) return;
    Sfx.init(); Input.mouse.x = e.clientX; Input.mouse.y = e.clientY; Input.mouseUsed = true; Input.touch = false;
    const b = hitBtn(e.clientX, e.clientY); if (b && b.n === 'pause') { Input.press('pause'); return; }
    if (e.button === 0) { Input.btn.attack = true; Input.press('attack'); } else if (e.button === 2) { Input.btn.special = true; Input.press('special'); }
  });
  window.addEventListener('mouseup', e => { if (e.button === 0) Input.btn.attack = false; else if (e.button === 2) Input.btn.special = false; });
  cv.addEventListener('touchend', e => { Input.lastTouch = e.timeStamp; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', e => {
    if (Story.active) { if (e.repeat) return; if (e.code === 'Escape') Story.skip(); else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE' || e.code === 'KeyJ') { e.preventDefault(); Story.tap(); } return; }
    if (UI.open) {
      if (UI.on.key && !e.altKey && !e.ctrlKey && !e.metaKey && UI.on.key(e.code)) { e.preventDefault(); return; }
      if (e.code.startsWith('Digit')) { const c = UI.el.querySelectorAll('.card')[+e.code.slice(5) - 1]; if (c) c.click(); }
      else if (e.code === 'Escape' && UI.on.resume) UI.on.resume();
      else if ((e.code === 'Enter' || e.code === 'Space') && UI.screen !== 'choice' && !UI.el.contains(document.activeElement)) { const p = UI.el.querySelector('.btn.primary'); if (p) { e.preventDefault(); p.click(); } }
      return;
    }
    Input.keys[e.code] = true; if (e.repeat) return; Sfx.init();
    switch (e.code) {
      case 'Space': case 'ShiftLeft': case 'ShiftRight': Input.press('dash'); e.preventDefault(); break;
      case 'KeyJ': Input.press('attack'); break; case 'KeyK': Input.press('special'); break;
      case 'KeyQ': case 'KeyL': Input.press('cast'); break;
      case 'KeyE': case 'KeyF': case 'Enter': Input.press('interact'); break;
      case 'Escape': case 'KeyP': Input.press('pause'); break;
      case 'ArrowUp': case 'ArrowDown': case 'ArrowLeft': case 'ArrowRight': e.preventDefault(); break;
    }
  });
  window.addEventListener('keyup', e => { Input.keys[e.code] = false; });
  window.addEventListener('blur', () => { Input.keys = {}; Input.btn = {}; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play' && !G.paused && !UI.open && !G.P.dead) UI.pause(); });

  let last = performance.now(), slowAvg = 0.016, slowN = 0;
  function frame(now) {
    const raw = (now - last) / 1000, dt = Math.min(0.05, Math.max(0, raw)); last = now;
    // 效能保護：連續掉幀時自動降低解析度
    if (G.state === 'play' && !G.paused && raw < 0.25) { slowAvg = slowAvg * 0.97 + raw * 0.03; if (++slowN > 150 && slowAvg > 0.024) { if ((G.dprCap || 2) > 1) { G.dprCap = Math.max(1, Math.min(G.dpr, G.dprCap || 2) - 0.5); resize(); } else { GFX.shadows = false; G.slowGpu = true; } slowN = 0; slowAvg = 0.016; } }   // 先降解析度，還是慢就關掉即時陰影
    try { update(dt); render(); } catch (err) { console.error(err); G.lastError = String(err && err.stack || err); }
    requestAnimationFrame(frame);
  }
  if ('serviceWorker' in navigator && !window.BT && location.protocol.startsWith('http')) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));   // 離線可玩
  applyStyle(); Story.init(); UI.menu();
  window.addEventListener('load', () => setTimeout(() => Sfx.load(), 1200));   // 畫面先出來，再在背景載入音效包
  requestAnimationFrame(frame);
})();
