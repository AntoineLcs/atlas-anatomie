// Service worker : l'application marche hors connexion une fois chaque section ouverte.
// Change VERSION à chaque mise à jour du site pour que les téléphones récupèrent la nouvelle version.
const VERSION = 'atlas-v31';
const SHELL = [
  './', 'index.html', 'app.js', 'pwa.js', 'systemes.js', 'organes.js', 'respiratoire.js', 'squelette.js',
  'coeur.js', 'endocrine.js', 'muscles.js', 'articulations.js', 'lymphatique.js', 'oreille.js', 'tissus.js', 'urinaire.js', 'reproducteur.js', 'manifest.webmanifest',
  'vendor/three/three.module.min.js', 'vendor/three/addons/OrbitControls.js', 'vendor/three/addons/RoomEnvironment.js',
  'icons/icon-192.png', 'icons/favicon-32.png',
];
// Modèles 3D : téléchargés en arrière-plan après l'installation, pour que tout marche hors connexion
const DATA = ['tissus', 'digestif', 'respiratoire', 'squelette', 'articulations', 'coeur', 'lymphatique', 'endocrine', 'urinaire', 'reproducteur', 'oreille', 'muscles'].map((s) => `data/${s}.json`);
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))   // jamais la copie du cache HTTP (GitHub la garde 10 min).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
    .then(() => caches.open(VERSION))
    .then((c) => Promise.all(DATA.map((u) => c.match(u).then((hit) => hit || c.add(new Request(u, { cache: 'reload' })).catch(() => {})))))); 
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const big = url.pathname.includes('/data/') || url.hostname.includes('fonts.g');
  if (big) {
    // modèles 3D et polices : depuis le cache s'ils y sont (gros fichiers), sinon réseau puis mise en cache
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  if (url.origin !== location.origin) return;
  // pages et scripts : réseau d'abord (version à jour), cache si hors connexion
  e.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => {   // revérifie toujours auprès du serveur
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'))));
});
