// Jaya Dental Clinic - Progressive Web App Service Worker
// Security Policy: Static UI shell caching ONLY. NEVER cache /api/* or patient clinical records!
const CACHE_NAME = 'jaya-dental-shell-v2';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/css/style.css',
  '/assets/icon-192.svg',
  '/assets/icon-512.svg',
  '/assets/dr-rama-lakshmi.jpg',
  '/assets/helios-scanner.png',
  '/assets/sol-laser.jpg',
  '/assets/genoray-papaya-opg.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Strict privacy & security rule: NEVER cache API requests or patient data
  if (url.pathname.startsWith('/api/') || event.request.method !== 'GET') {
    return;
  }

  // Only handle same-origin static assets cleanly
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
  }
});
