/* Dot16 Studio Service Worker（自作・依存なし）
 * - インストール時: アプリシェルと index.html が参照するビルド成果物を事前キャッシュ
 * - ページ遷移: ネットワーク優先 → オフライン時はキャッシュ
 * - その他の同一オリジン GET: キャッシュ優先 + 裏で更新（stale-while-revalidate）
 * 更新時は CACHE_VERSION を上げてください。
 */
const CACHE_VERSION = 'dot16-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/favicon.svg',
  './icons/gem.png',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

/** index.html から ./assets/ 配下の JS/CSS を拾う */
async function collectAssets() {
  try {
    const res = await fetch('./index.html', { cache: 'no-cache' });
    const html = await res.text();
    const found = new Set();
    const re = /(?:src|href)="([^"]*assets\/[^"]+)"/g;
    let m;
    while ((m = re.exec(html)) !== null) found.add(m[1]);
    return Array.from(found);
  } catch {
    return [];
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(SHELL);
    const assets = await collectAssets();
    await Promise.all(assets.map(url => cache.add(url).catch(() => undefined)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(CACHE_VERSION);
        cache.put('./index.html', fresh.clone());
        return fresh;
      } catch {
        return (await caches.match(req)) || (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const cached = await cache.match(req);
    const network = fetch(req)
      .then(res => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      })
      .catch(() => undefined);
    return cached || (await network) || Response.error();
  })());
});
