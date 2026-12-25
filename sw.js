/* 離線可玩：第一次開啟時把整個遊戲存下來，之後連網時一律向伺服器確認有沒有新版，沒有網路或訊號太差才用存下來的那份。
   檔案清單直接從 index.html 讀，新增腳本不用改這裡。 */
const CACHE = 'hadis-v28', EXTRA = ["./","assets/fonts/alegreya-italic.woff2","assets/fonts/alegreya.woff2","assets/fonts/noto-serif-tc.woff2","assets/fonts/uncial-antiqua.ttf","assets/logo/barrowbound-zh.png","assets/logo/barrowbound.png","assets/pixel/dungeon.png","assets/sfx/foes.bin","css/style.css?v=28","game.en.js?v=28","game.zh.js?v=28","index.html","manifest.json","icons/apple-touch-icon.png?v=bb1","icons/favicon-16.png?v=bb1","icons/favicon-32.png?v=bb1","icons/icon-192.png?v=bb1","icons/icon-512.png?v=bb1","icons/icon-maskable-192.png?v=bb1","icons/icon-maskable-512.png?v=bb1"], ART_FILES = ["assets/items/aengus.webp","assets/items/arianrhod.webp","assets/items/bard.webp","assets/items/bow.webp","assets/items/brigid.webp","assets/items/cailleach.webp","assets/items/cernunnos.webp","assets/items/cerridwen.webp","assets/items/club.webp","assets/items/dagda.webp","assets/items/dullahan.webp","assets/items/epona.webp","assets/items/fists.webp","assets/items/glaistig.webp","assets/items/lugh.webp","assets/items/manannan.webp","assets/items/morrigan.webp","assets/items/nuada.webp","assets/items/ogma.webp","assets/items/puca.webp","assets/items/queen.webp","assets/items/ranger.webp","assets/items/shield.webp","assets/items/smith.webp","assets/items/spear.webp","assets/items/sword.webp","assets/items/taranis.webp","assets/portraits/aengus.webp","assets/portraits/arianrhod.webp","assets/portraits/bard.webp","assets/portraits/brigid.webp","assets/portraits/cael.webp","assets/portraits/cailleach.webp","assets/portraits/cernunnos.webp","assets/portraits/cerridwen.webp","assets/portraits/dagda.webp","assets/portraits/dullahan.webp","assets/portraits/epona.webp","assets/portraits/faces.webp","assets/portraits/faces2.webp","assets/portraits/glaistig.webp","assets/portraits/lugh.webp","assets/portraits/manannan.webp","assets/portraits/morrigan.webp","assets/portraits/nuada.webp","assets/portraits/ogma.webp","assets/portraits/puca.webp","assets/portraits/queen.webp","assets/portraits/ranger.webp","assets/portraits/smith.webp","assets/portraits/taranis.webp","assets/powers/ao_atk.webp","assets/powers/ao_break.webp","assets/powers/ao_cast.webp","assets/powers/ao_dash.webp","assets/powers/ao_spc.webp","assets/powers/ao_swan.webp","assets/powers/ar_atk.webp","assets/powers/ar_cast.webp","assets/powers/ar_dash.webp","assets/powers/ar_moon.webp","assets/powers/ar_spc.webp","assets/powers/ar_tide.webp","assets/powers/bow-big.webp","assets/powers/bow-pierce.webp","assets/powers/bow-swift.webp","assets/powers/bow-triple.webp","assets/powers/br_atk.webp","assets/powers/br_cast.webp","assets/powers/br_dash.webp","assets/powers/br_defy.webp","assets/powers/br_guard.webp","assets/powers/br_spc.webp","assets/powers/ca_atk.webp","assets/powers/ca_cast.webp","assets/powers/ca_dash.webp","assets/powers/ca_shatter.webp","assets/powers/ca_spc.webp","assets/powers/ca_winter.webp","assets/powers/club-big.webp","assets/powers/club-leech.webp","assets/powers/club-swift.webp","assets/powers/club-wide.webp","assets/powers/cn_atk.webp","assets/powers/cn_cast.webp","assets/powers/cn_dash.webp","assets/powers/cn_pack.webp","assets/powers/cn_spc.webp","assets/powers/cn_thorn.webp","assets/powers/cw_atk.webp","assets/powers/cw_brew.webp","assets/powers/cw_burst.webp","assets/powers/cw_cast.webp","assets/powers/cw_dash.webp","assets/powers/cw_spc.webp","assets/powers/du_aegis.webp","assets/powers/du_boil.webp","assets/powers/du_ferry.webp","assets/powers/du_floe.webp","assets/powers/du_heartlock.webp","assets/powers/du_hunt.webp","assets/powers/du_kingmoon.webp","assets/powers/du_kiss.webp","assets/powers/du_skyspear.webp","assets/powers/du_storm.webp","assets/powers/du_sunmoon.webp","assets/powers/du_whitewolf.webp","assets/powers/ep_cast.webp","assets/powers/ep_dash.webp","assets/powers/ep_dodge.webp","assets/powers/ep_gold.webp","assets/powers/ep_haste.webp","assets/powers/ep_speed.webp","assets/powers/fists-big.webp","assets/powers/fists-heavy.webp","assets/powers/fists-leech.webp","assets/powers/fists-swift.webp","assets/powers/lu_atk.webp","assets/powers/lu_cast.webp","assets/powers/lu_crit.webp","assets/powers/lu_dash.webp","assets/powers/lu_mark.webp","assets/powers/lu_spc.webp","assets/powers/ma_atk.webp","assets/powers/ma_cast.webp","assets/powers/ma_dash.webp","assets/powers/ma_slam.webp","assets/powers/ma_spc.webp","assets/powers/ma_wealth.webp","assets/powers/mo_atk.webp","assets/powers/mo_blood.webp","assets/powers/mo_cast.webp","assets/powers/mo_dash.webp","assets/powers/mo_doom.webp","assets/powers/mo_spc.webp","assets/powers/nu_atk.webp","assets/powers/nu_cast.webp","assets/powers/nu_dash.webp","assets/powers/nu_king.webp","assets/powers/nu_ret.webp","assets/powers/nu_spc.webp","assets/powers/og_atk.webp","assets/powers/og_cast.webp","assets/powers/og_dash.webp","assets/powers/og_share.webp","assets/powers/og_spc.webp","assets/powers/og_weak.webp","assets/powers/shield-big.webp","assets/powers/shield-leech.webp","assets/powers/shield-swift.webp","assets/powers/shield-wide.webp","assets/powers/spear-big.webp","assets/powers/spear-leech.webp","assets/powers/spear-swift.webp","assets/powers/spear-wide.webp","assets/powers/sword-big.webp","assets/powers/sword-leech.webp","assets/powers/sword-swift.webp","assets/powers/sword-wide.webp","assets/powers/ta_atk.webp","assets/powers/ta_cast.webp","assets/powers/ta_chain.webp","assets/powers/ta_dash.webp","assets/powers/ta_spc.webp","assets/powers/ta_static.webp"];

/* 圖片很大又很少換：新版安裝時先看上一版存的那張還是不是同一個檔案（只問大小，不下載），一樣就直接搬過來 */
const sizeOf = async res => res.headers.get('content-length') || String((await res.clone().blob()).size);
async function art(c, prev, u) {
  for (const o of prev) {
    const old = await o.match(u); if (!old) continue;
    try { const h = await fetch(u, { method: 'HEAD', cache: 'no-cache' }); if (h.ok && h.headers.get('content-length') !== await sizeOf(old)) break; } catch (err) { /* 沒有網路：先留著舊的 */ }
    return c.put(u, old);
  }
  return c.add(new Request(u, { cache: 'no-cache' }));
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), html = await (await fetch('index.html', { cache: 'no-cache' })).text();
  const list = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]).filter(u => !EXTRA.includes(u));
  await Promise.all(EXTRA.concat(list).map(u => c.add(new Request(u, { cache: 'no-cache' }))));
  // 圖集可退回向量繪製。分批下載，個別圖片失敗不影響遊戲離線安裝。
  const prev = await Promise.all((await caches.keys()).filter(k => /^hadis-v\d/.test(k) && k !== CACHE).sort().reverse().map(k => caches.open(k)));
  for (let i = 0; i < ART_FILES.length; i += 6) await Promise.allSettled(ART_FILES.slice(i, i + 6).map(u => art(c, prev, u)));
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('hadis-') && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
/* 頁面本身也一律向伺服器確認（不然瀏覽器會拿十分鐘內的舊頁面去配新的腳本）。
   訊號很差的時候：開頁面等超過 3.5 秒，這一次就整個用存下來的那份；中途斷線也一樣，不會每個檔案各等一次 */
const SLOW = new Set(), wait = ms => new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const nav = r.mode === 'navigate', id = nav ? e.resultingClientId : e.clientId;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), saved = () => c.match(r, { ignoreSearch: true });
    if (/\/assets\/(portraits|items|powers)\//.test(u.pathname) && !u.search) {
      const hit = await c.match(r);
      if (hit) return hit;
    }
    if (!nav && SLOW.has(id)) { const hit = await saved(); if (hit) return hit; }
    const keep = async res => { const old = await c.match(r), t = res.headers.get('etag'); if (!old || !t || old.headers.get('etag') !== t) await c.put(r, res); };   // 沒變就不用再寫一次
    const net = (nav ? fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(new Request(r, { cache: 'no-cache' }))).then(res => { if (res.ok && !u.search) keep(res.clone()).catch(() => { }); return res; });
    try { return await (await saved() ? Promise.race([net, wait(nav ? 3500 : 12000)]) : net); }
    catch (err) { net.catch(() => { }); const hit = await saved(); if (!hit) throw err; if (id) { SLOW.add(id); if (SLOW.size > 20) SLOW.delete(SLOW.values().next().value); } return hit; }
  })());
});
