// Application installable : service worker + bouton « Installer » (Android, ordinateur) ou aide pour iPhone.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
const btn = document.getElementById('bInstall');
const help = document.getElementById('installHelp');
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let deferred = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; if (!standalone) btn.hidden = false; });
addEventListener('appinstalled', () => { btn.hidden = true; deferred = null; });
if (ios && !standalone) btn.hidden = false;
btn?.addEventListener('click', async () => {
  if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; btn.hidden = true; return; }
  help.hidden = !help.hidden;
});
document.getElementById('installClose')?.addEventListener('click', () => { help.hidden = true; });
