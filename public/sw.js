/**
 * Service Worker cho Offline Mode
 * - Cache các static assets (JS, CSS, HTML) --> App shell hoạt động khi mất mạng
 * - Cache API calls cơ bản (danh sách đơn hàng) 
 * - Queue các action cập nhật trạng thái đơn khi offline -> tự sync khi có mạng
 */

const CACHE_NAME = 'giaohang-v1';
const API_CACHE_NAME = 'giaohang-api-v1';
const OFFLINE_QUEUE_KEY = 'offline-queue';

// Static assets cần cache (App Shell)
const STATIC_ASSETS = [
    '/',
    '/index.html',
];

// === INSTALL: Cache App Shell ===
self.addEventListener('install', (event) => {
    console.log('[SW] Installing...');
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(STATIC_ASSETS).catch(err => {
                console.warn('[SW] Cache addAll failed:', err);
            });
        }).then(() => self.skipWaiting())
    );
});

// === ACTIVATE: Dọn cache cũ ===
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating...');
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter(name => name !== CACHE_NAME && name !== API_CACHE_NAME)
                    .map(name => {
                        console.log('[SW] Deleting old cache:', name);
                        return caches.delete(name);
                    })
            );
        }).then(() => self.clients.claim())
    );
});

// === FETCH: Chiến lược Cache + Network ===
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Goong Map tiles: Network first, fallback cache
    if (url.hostname === 'tiles.goong.io') {
        event.respondWith(networkFirst(event.request, API_CACHE_NAME));
        return;
    }

    // API requests: Network first, fallback cache (GET only)
    if (url.pathname.startsWith('/api/') && event.request.method === 'GET') {
        event.respondWith(networkFirst(event.request, API_CACHE_NAME));
        return;
    }

    // Static assets: Cache first
    if (event.request.method === 'GET') {
        event.respondWith(cacheFirst(event.request, CACHE_NAME));
        return;
    }
});

// === BACKGROUND SYNC: Sync offline queue khi có mạng ===
self.addEventListener('sync', (event) => {
    if (event.tag === 'sync-offline-queue') {
        console.log('[SW] Background sync triggered');
        event.waitUntil(syncOfflineQueue());
    }
});

// === MESSAGE: Nhận lệnh từ app ===
self.addEventListener('message', (event) => {
    if (event.data?.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

// ============ HELPER FUNCTIONS ============

async function networkFirst(request, cacheName) {
    try {
        const networkResponse = await fetch(request);
        if (networkResponse.ok) {
            const cache = await caches.open(cacheName);
            cache.put(request, networkResponse.clone());
        }
        return networkResponse;
    } catch {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) return cachedResponse;
        // Fallback cho navigation requests
        if (request.mode === 'navigate') {
            return caches.match('/index.html');
        }
        return new Response(JSON.stringify({ error: 'Offline', cached: false }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}

async function cacheFirst(request, cacheName) {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) return cachedResponse;

    try {
        const networkResponse = await fetch(request);
        if (networkResponse.ok) {
            const cache = await caches.open(cacheName);
            cache.put(request, networkResponse.clone());
        }
        return networkResponse;
    } catch {
        if (request.mode === 'navigate') {
            return caches.match('/index.html') || new Response('Offline', { status: 503 });
        }
        return new Response('Offline', { status: 503 });
    }
}

async function syncOfflineQueue() {
    // Đọc queue từ IndexedDB (thông qua broadcast channel)
    try {
        const clients = await self.clients.matchAll();
        clients.forEach(client => {
            client.postMessage({ type: 'SYNC_OFFLINE_QUEUE' });
        });
        console.log('[SW] Broadcast SYNC_OFFLINE_QUEUE to', clients.length, 'clients');
    } catch (err) {
        console.error('[SW] Sync queue error:', err);
    }
}
