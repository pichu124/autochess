/* Keeps the game on the device. LATER are the films: each is kept once it was seen, or all when the page asks.
   VERSION, FILES and LATER are filled in by the build (vite.config.ts). */
const VERSION = '__VERSION__';
const FILES = __FILES__;
const LATER = __LATER__;
const CACHE = `autochess-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Unchanged files come from the previous version's cache, so an update downloads little.
      await Promise.all(
        FILES.map(async (file) => {
          const known = file.startsWith('assets/') && (await caches.match(file));
          if (known) return cache.put(file, known);
          return cache.add(new Request(file, { cache: 'reload' }));
        }),
      );
      await Promise.all(
        LATER.map(async (file) => {
          const known = await caches.match(file);
          if (known) await cache.put(file, known);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name.startsWith('autochess-') && name !== CACHE).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

/** One after the other, so the game has the line for itself. */
async function keepRest() {
  const cache = await caches.open(CACHE);
  for (const file of LATER) {
    if (await cache.match(file)) continue;
    await cache.add(file);
  }
}

self.addEventListener('message', (event) => {
  if (event.data === 'keepRest') event.waitUntil(keepRest().catch(() => undefined));
});

async function openFile(request) {
  const hit = await caches.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const fresh = await fetch(request);
  const name = request.url.slice(self.registration.scope.length);
  if (fresh.ok && LATER.includes(name)) {
    const copy = fresh.clone();
    void caches.open(CACHE).then((cache) => cache.put(name, copy)).catch(() => undefined);
  }
  return fresh;
}

/** The page itself comes from the network when there is one, so updates show at once. */
async function openPage(request) {
  try {
    const fresh = await fetch(request, { signal: AbortSignal.timeout(4000) });
    if (fresh.ok) return fresh;
  } catch {
    // Offline or too slow.
  }
  return (await caches.match('./')) ?? Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(request.mode === 'navigate' ? openPage(request) : openFile(request));
});
