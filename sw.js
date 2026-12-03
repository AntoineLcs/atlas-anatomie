// Service worker de retrait : les appareils qui avaient installé l'atlas récupèrent ce fichier,
// vident leurs caches, se désinscrivent et rechargent la page depuis le site en ligne.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
