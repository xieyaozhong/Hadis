/* 離線可玩：第一次開啟時把整個遊戲存下來，之後連網時一律向伺服器確認有沒有新版，沒有網路或訊號太差才用存下來的那份。
   檔案清單直接從 index.html 讀，新增腳本不用改這裡。 */
const CACHE = 'hadis-v24', FONT = 'hadis-font';
const EXTRA = ['./', 'index.html', 'manifest.json', 'assets/pixel/dungeon.png', 'assets/sfx/foes.bin',
  ...['icon-192', 'icon-512', 'icon-maskable-192', 'icon-maskable-512', 'apple-touch-icon', 'favicon-16', 'favicon-32']
    .map(name => 'icons/' + name + '.png?v=cael')
];
const OWNERS = [
  'dagda', 'taranis', 'manannan', 'morrigan', 'lugh', 'brigid', 'cailleach',
  'epona', 'puca', 'bard', 'smith', 'pilgrim', 'ranger', 'seer', 'queen', 'beowulf', 'dullahan',
  'crom', 'dragon', 'cethlenn', 'balor',
  'beithir', 'ramhorn', 'oilliph', 'ddraig', 'caoranach', 'meiche',
  'glaistig', 'scathach', 'greenknight', 'myrddin',
  'cerridwen', 'cernunnos', 'ogma', 'arianrhod', 'nuada', 'aengus'
];
const POWERS = [
  'ta_atk', 'ta_spc', 'ta_dash', 'ta_cast', 'ta_chain', 'ta_static',
  'ma_atk', 'ma_spc', 'ma_dash', 'ma_cast', 'ma_slam', 'ma_wealth',
  'mo_atk', 'mo_spc', 'mo_dash', 'mo_cast', 'mo_blood', 'mo_doom',
  'lu_atk', 'lu_spc', 'lu_dash', 'lu_cast', 'lu_crit', 'lu_mark',
  'br_atk', 'br_spc', 'br_dash', 'br_cast', 'br_guard', 'br_defy',
  'ca_atk', 'ca_spc', 'ca_dash', 'ca_cast', 'ca_winter', 'ca_shatter',
  'ep_speed', 'ep_haste', 'ep_dash', 'ep_dodge', 'ep_cast', 'ep_gold',
  'cw_atk', 'cw_spc', 'cw_dash', 'cw_cast', 'cw_burst', 'cw_brew',
  'cn_atk', 'cn_spc', 'cn_dash', 'cn_cast', 'cn_pack', 'cn_thorn',
  'og_atk', 'og_spc', 'og_dash', 'og_cast', 'og_share', 'og_weak',
  'ar_atk', 'ar_spc', 'ar_dash', 'ar_cast', 'ar_moon', 'ar_tide',
  'nu_atk', 'nu_spc', 'nu_dash', 'nu_cast', 'nu_ret', 'nu_king',
  'ao_atk', 'ao_spc', 'ao_dash', 'ao_cast', 'ao_break', 'ao_swan',
  'du_storm', 'du_skyspear', 'du_floe', 'du_ferry', 'du_kiss', 'du_sunmoon',
  'du_aegis', 'du_boil', 'du_whitewolf', 'du_hunt', 'du_heartlock', 'du_kingmoon',
  'sword-wide', 'sword-swift', 'sword-leech', 'sword-big',
  'bow-triple', 'bow-pierce', 'bow-swift', 'bow-big',
  'spear-wide', 'spear-swift', 'spear-big', 'spear-leech',
  'fists-heavy', 'fists-swift', 'fists-big', 'fists-leech',
  'shield-wide', 'shield-swift', 'shield-big', 'shield-leech'
];
const ART_FILES = [
  ...POWERS.map(id => 'assets/powers/' + id + '.webp'),
  ...['faces', 'faces2', 'cael', ...OWNERS].map(id => 'assets/portraits/' + id + '.webp'),
  ...['sword', 'bow', 'spear', 'fists', 'shield', ...OWNERS].map(id => 'assets/items/' + id + '.webp')
];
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
  const list = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]);
  await Promise.all(EXTRA.concat(list).map(u => c.add(new Request(u, { cache: 'no-cache' }))));
  // 圖集可退回向量繪製。分批下載，個別圖片失敗不影響遊戲離線安裝。
  const prev = await Promise.all((await caches.keys()).filter(k => /^hadis-v\d/.test(k) && k !== CACHE).sort().reverse().map(k => caches.open(k)));
  for (let i = 0; i < ART_FILES.length; i += 6) await Promise.allSettled(ART_FILES.slice(i, i + 6).map(u => art(c, prev, u)));
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('hadis-') && k !== CACHE && k !== FONT) await caches.delete(k); await self.clients.claim(); })()));
/* 頁面本身也一律向伺服器確認（不然瀏覽器會拿十分鐘內的舊頁面去配新的腳本）。
   訊號很差的時候：開頁面等超過 3.5 秒，這一次就整個用存下來的那份；中途斷線也一樣，不會每個檔案各等一次 */
const SLOW = new Set(), wait = ms => new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.hostname === 'fonts.gstatic.com' || u.hostname === 'fonts.googleapis.com') {   // 字型檔不會變：有存過就直接用
    e.respondWith((async () => { const c = await caches.open(FONT), hit = await c.match(r); if (hit) return hit; const res = await fetch(r); if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; })()); return;
  }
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
