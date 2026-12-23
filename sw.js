/* 離線可玩：第一次開啟時把整個遊戲存下來，之後連網時一律向伺服器確認有沒有新版，沒有網路才用存下來的那份。
   檔案清單直接從 index.html 讀，新增腳本不用改這裡。 */
const CACHE = 'hadis-v4', FONT = 'hadis-font';
const EXTRA = ['./', 'index.html', 'manifest.json', 'assets/pixel/dungeon.png', 'assets/sfx/foes.bin', 'icons/icon-192.png', 'icons/favicon-32.png'];
const OWNERS = [
  'dagda', 'taranis', 'manannan', 'morrigan', 'lugh', 'brigid', 'cailleach',
  'epona', 'puca', 'bard', 'smith', 'pilgrim', 'ranger', 'seer', 'queen', 'beowulf', 'dullahan',
  'crom', 'dragon', 'cethlenn', 'balor',
  'beithir', 'ramhorn', 'oilliph', 'ddraig', 'caoranach', 'meiche'
];
const ART_FILES = [
  ...['faces', 'faces2', 'cael', ...OWNERS].map(id => 'assets/portraits/' + id + '.webp'),
  ...['sword', 'bow', 'spear', 'fists', ...OWNERS].map(id => 'assets/items/' + id + '.webp')
];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), html = await (await fetch('index.html', { cache: 'no-cache' })).text();
  const list = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]);
  await Promise.all(EXTRA.concat(list).map(u => c.add(new Request(u, { cache: 'no-cache' }))));
  // 圖集可退回向量繪製。分批下載，個別圖片失敗不影響遊戲離線安裝。
  for (let i = 0; i < ART_FILES.length; i += 4) {
    await Promise.allSettled(ART_FILES.slice(i, i + 4).map(u => c.add(u)));
  }
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('hadis-') && k !== CACHE && k !== FONT) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.hostname === 'fonts.gstatic.com' || u.hostname === 'fonts.googleapis.com') {   // 字型檔不會變：有存過就直接用
    e.respondWith((async () => { const c = await caches.open(FONT), hit = await c.match(r); if (hit) return hit; const res = await fetch(r); if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; })()); return;
  }
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if ((u.pathname.includes('/assets/portraits/') || u.pathname.includes('/assets/items/')) && !u.search) {
      const hit = await c.match(r);
      if (hit) return hit;
    }
    try { const res = await fetch(r.mode === 'navigate' ? r : new Request(r, { cache: 'no-cache' })); if (res.ok && !u.search) c.put(r, res.clone()); return res; }
    catch (err) { const hit = await c.match(r, { ignoreSearch: true }); if (hit) return hit; throw err; }
  })());
});
