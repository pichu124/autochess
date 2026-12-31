/* Keeps the game on the device. VERSION and FILES are filled in by the build (vite.config.ts). */
const VERSION = '__VERSION__';
const FILES = __FILES__;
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

async function openFile(request) {
  return (await caches.match(request, { ignoreSearch: true })) ?? fetch(request);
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
