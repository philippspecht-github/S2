/* ═══════════════════════════════════════════════════
   BAUPROTOKOLL — SERVICE WORKER
   Ermöglicht Offline-Nutzung der App
═══════════════════════════════════════════════════ */

const CACHE_NAME = 'bauprotokoll-v1';

// Alle Dateien, die offline verfügbar sein sollen
const ASSETS_TO_CACHE = [
  './index.html',
  './style.css',
  './app.js',
  './logo.js',
  './docx.umd.js',
  './manifest.json'
];

// ─── INSTALLATION: Dateien in den Cache laden ────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// ─── AKTIVIERUNG: Alten Cache aufräumen ──────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// ─── FETCH: Cache-first Strategie ────────────────
self.addEventListener('fetch', event => {
  // Nur GET-Anfragen cachen
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) {
        // Aus Cache laden und im Hintergrund aktualisieren
        const fetchPromise = fetch(event.request).then(networkResponse => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        }).catch(() => cached);

        return cached;
      }

      // Nicht im Cache: aus dem Netz laden
      return fetch(event.request).then(networkResponse => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      });
    })
  );
});
