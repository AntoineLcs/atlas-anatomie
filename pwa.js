// Site non installable pour le moment : retire le service worker et les caches laissés par une ancienne installation.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
}
if ('caches' in self) caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {});
