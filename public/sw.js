// SmartPE India - Service Worker KILL SWITCH (2026-12-30)
// Permanent fix for stale-chunk errors: the old caching worker served an
// old app shell referencing hashed chunks that a later deploy deleted
// ("Failed to fetch dynamically imported module: FitnessReports-*.js").
// This worker caches NOTHING. On activate it deletes every cache,
// unregisters itself, and reloads open pages once so phones get the
// fresh shell. The app no longer registers a service worker at all.
self.addEventListener('install', () => {
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    } catch (e) { /* ignore */ }
    try { await self.registration.unregister(); } catch (e) { /* ignore */ }
    try {
      const clients = await self.clients.matchAll({ type: 'window' });
      await Promise.all(clients.map((client) => {
        try { return client.navigate(client.url); } catch (e) { return null; }
      }));
    } catch (e) { /* ignore */ }
  })());
});
// No fetch handler: every request goes straight to the network.
