// TASKOO CRM v11.213.0 — Offline & Push Notification Service Worker (Web / iPhone PWA)
const CACHE_NAME = 'taskoo-crm-v11.213.0-F3-app';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './taskoo-fix.js',
  './taskoo-fix.css'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        CORE_ASSETS.map((url) => cache.add(url).catch(() => {}))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME && /-app$/.test(k)).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never intercept cross-origin API calls (Google Apps Script, Drive, etc.)
  if (url.origin !== self.location.origin) return;

  // Update checks must always go to the network and are never stored (each ?t= would add a cache entry).
  if (url.pathname.endsWith('/version.json')) return;

  // HTML: network first, but on a slow line (2G) open the saved copy after 3 s and keep downloading the
  // new page in the background for the next start. Without the time limit every start waited for the
  // whole 1.6 MB page (about 53 s on 2G). The page is read completely before it counts as "arrived".
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname === '/') {
    const fresh = fetch(req).then((res) => {
      if (!res || !res.ok) return res;
      return res.blob().then((body) => {
        const hdr = { 'Content-Type': res.headers.get('Content-Type') || 'text/html; charset=utf-8' };
        caches.open(CACHE_NAME).then((c) => c.put('./index.html', new Response(body, { headers: hdr }))).catch(() => {});
        return new Response(body, { status: 200, headers: hdr });
      });
    });
    event.waitUntil(fresh.catch(() => {}));
    event.respondWith(
      caches.match('./index.html').then((cached) => {
        if (!cached) return fresh;
        const slow = new Promise((resolve) => setTimeout(() => resolve(cached), 3000));
        return Promise.race([fresh.catch(() => cached), slow]);
      })
    );
    return;
  }

  // Cache-first with background refresh for static assets (vendor JS/CSS, icons, manifest)
  event.respondWith(
    caches.match(req).then((cached) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const moduleId = (event.notification && event.notification.data && event.notification.data.moduleId) || 'home';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus();
          try { client.postMessage({ type: 'NAVIGATE', moduleId }); } catch (_) {}
          return;
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow('./index.html');
    })
  );
});
