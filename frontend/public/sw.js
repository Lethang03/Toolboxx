// Munashi Toolbox - Production Offline Service Worker
const CACHE_NAME = 'munashi-toolbox-v1.0.0';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/favicon.svg',
  '/icons.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Never cache mutation requests (POST, PUT, DELETE, PATCH)
  if (request.method !== 'GET') {
    return;
  }

  // Never cache health checks or audit logs
  if (url.pathname.includes('/api/v1/health/') || url.pathname.includes('/api/v1/audit-logs/')) {
    return;
  }

  // Form schemas and dataset downloads: Network-first with cache fallback
  if (url.pathname.includes('/api/v1/projects/') && (url.pathname.includes('/form') || url.pathname.includes('/attachments/'))) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => {
          return caches.match(request).then((cached) => {
            if (cached) return cached;
            return new Response(JSON.stringify({ error: 'Ngoại tuyến: Không có dữ liệu lưu trữ đệm' }), {
              status: 503,
              headers: { 'Content-Type': 'application/json' },
            });
          });
        })
    );
    return;
  }

  // Static Assets & Navigation (HTML, JS, CSS, fonts): Cache-first or Stale-While-Revalidate
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        // Fetch in background to update cache
        fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok) {
              caches.open(CACHE_NAME).then((cache) => cache.put(request, networkResponse));
            }
          })
          .catch(() => {
            // Ignored when offline
          });
        return cachedResponse;
      }

      // If not in cache, fetch from network
      return fetch(request).catch(() => {
        // If navigation request fails, return cached index.html (SPA app shell)
        if (request.mode === 'navigate') {
          return caches.match('/index.html');
        }
        return new Response('Ngoại tuyến: Tài nguyên không khả dụng', { status: 503 });
      });
    })
  );
});

