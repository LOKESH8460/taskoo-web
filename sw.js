/* TASKOO service worker — offline app shell (v9.7.1). Google Sheets / Drive calls always go to the network. */
const CACHE = 'taskoo-v9.7.1';
const SHELL = ['./', './index.html', './version.js', './ext-core.js', './ext-sync.js', './ext-ui.js', './ext-plus.js',
  './ext-chat.js', './ext-mom.js', './ext-team.js', './ext-desk.js', './ext-update.js', './ext-fixes.js', './ext-sec.js', './ext-back.js', './ext-quote.js', './ext-v94.js', './ext-report.js', './ext-dept.js', './ext-studio.js', './ext-guard.js', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return; // network only
  // network first (fresh updates), fall back to cache when offline
  e.respondWith(fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
});
