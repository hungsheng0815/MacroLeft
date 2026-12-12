/* 簡易 Service Worker：網路優先、失敗時用快取，讓 App 可離線開啟。
   採用網路優先，開發時修改檔案不會被舊快取卡住。 */
const CACHE = 'macroleft-v5';
const FILES = [
  './', 'index.html', 'manifest.json', 'icon.svg', 'css/style.css',
  'js/cloud-config.js', 'js/cloud.js', 'js/utils.js', 'js/calc.js', 'js/foods.js', 'js/suggest.js', 'js/store.js', 'js/ai.js', 'js/app.js',
  'vendor/bootstrap.min.css', 'vendor/bootstrap.bundle.min.js', 'vendor/chart.umd.min.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return; // AI API 等外部請求不處理
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req))
  );
});
