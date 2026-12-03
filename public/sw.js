// Service Worker for Debating Society of HSTU PWA
const CACHE_NAME = 'hstu-rs-cache-v4';
const STATIC_CACHE = 'hstu-rs-static-v4';
const ASSET_CACHE = 'hstu-rs-assets-v4';
const PAGE_CACHE = 'hstu-rs-pages-v5';
const VALID_CACHES = new Set([CACHE_NAME, STATIC_CACHE, ASSET_CACHE, PAGE_CACHE]);

const MAX_ASSET_ENTRIES = 80;
const NAVIGATION_TIMEOUT_MS = 3000;
const PRECACHE_PAGES = ['/'];
const PRECACHE_ASSETS = ['/logo.png', '/manifest.json'];

const OFFLINE_HTML =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline | Debating Society of HSTU</title></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#01030c;color:#f8fafc;font-family:system-ui,sans-serif;text-align:center;padding:24px"><main><h1>You are offline</h1><p>Please check your internet connection and reload.</p></main></body></html>';

function isCacheableBasicResponse(response) {
  return Boolean(response && response.status === 200 && response.type === 'basic');
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const excess = keys.length - maxEntries;
  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
}

function isAssetRequest(request, url) {
  if (
    request.destination === 'image' ||
    request.destination === 'font' ||
    url.pathname === '/logo.png' ||
    url.pathname === '/favicon.ico' ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/_next/image')
  ) {
    return true;
  }
  return /\.(?:png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf)$/i.test(url.pathname);
}

function shouldSkipRequest(request, url) {
  if (request.method !== 'GET') return true;
  if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') return true;
  if (!url.protocol.startsWith('http')) return true;

  // Never intercept cross-origin requests (Firestore, googleapis, gstatic, GTM, GA, Vercel insights, etc.)
  if (url.origin !== self.location.origin) return true;

  // Never intercept API routes or Vercel insights endpoints
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/_vercel/')) return true;

  // Never intercept React Server Component payloads or Next.js router prefetches
  if (request.headers.get('RSC') === '1') return true;
  if (request.headers.has('Next-Router-Prefetch')) return true;
  if (url.searchParams.has('_rsc')) return true;

  return false;
}

// Install: pre-cache core shell & icons, then activate immediately
self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(PAGE_CACHE).then((cache) =>
        Promise.allSettled(PRECACHE_PAGES.map((url) => cache.add(url)))
      ),
      caches.open(ASSET_CACHE).then((cache) =>
        Promise.allSettled(PRECACHE_ASSETS.map((url) => cache.add(url)))
      ),
    ])
  );
  self.skipWaiting();
});

// Activate: remove old caches and take control of clients
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (!VALID_CACHES.has(key)) {
              return caches.delete(key);
            }
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

// Fetch strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (shouldSkipRequest(request, url)) return;

  // 1. Content-hashed Next.js static bundles: Cache-First (long-lived)
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (isCacheableBasicResponse(response)) {
          await cache.put(request, response.clone());
        }
        return response;
      })
    );
    return;
  }

  // 2. Images, fonts, /logo.png, icons: Stale-While-Revalidate with size cap
  if (isAssetRequest(request, url)) {
    event.respondWith(
      caches.open(ASSET_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request).then(async (response) => {
          if (isCacheableBasicResponse(response)) {
            await cache.put(request, response.clone());
            await trimCache(ASSET_CACHE, MAX_ASSET_ENTRIES);
          }
          return response;
        });

        if (cached) {
          event.waitUntil(networkPromise.catch(() => undefined));
          return cached;
        }

        try {
          return await networkPromise;
        } catch {
          const fallbackLogo = await cache.match('/logo.png');
          return fallbackLogo || Response.error();
        }
      })
    );
    return;
  }

  // 3. Page navigations: Network-First with timeout, falling back to cached URL, '/', or inline offline shell
  if (request.mode === 'navigate') {
    const cachePromise = caches.open(PAGE_CACHE);
    const networkPromise = fetch(request).then((response) => {
      if (isCacheableBasicResponse(response)) {
        // Don't hold the page back on the cache write
        const copy = response.clone();
        event.waitUntil(cachePromise.then((cache) => cache.put(request, copy)).catch(() => undefined));
      }
      return response;
    });

    event.waitUntil(networkPromise.catch(() => undefined));

    event.respondWith(
      (async () => {
        let timeoutId;
        const timeoutPromise = new Promise((resolve) => {
          timeoutId = setTimeout(() => resolve(null), NAVIGATION_TIMEOUT_MS);
        });

        try {
          const response = await Promise.race([networkPromise, timeoutPromise]);
          if (response) return response;
        } catch {
          // Network error: fall through to cached fallback
        } finally {
          clearTimeout(timeoutId);
        }

        const cache = await cachePromise;
        const cached = await cache.match(request);
        if (cached) return cached;

        const homeCached = await cache.match('/');
        if (homeCached) return homeCached;

        return new Response(OFFLINE_HTML, {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      })()
    );
  }
});
