// Test automatique du site dans un vrai navigateur (Chromium, via Playwright) : ouvre l'atlas, chaque section,
// l'Espace Étude, le mode anglais et la vue téléphone, et échoue à la moindre erreur.
// Lancé par GitHub à chaque PR (.github/workflows/verif.yml). En local : node outils/test_site.mjs
// (il faut Playwright : npm i playwright && npx playwright install chromium).
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');   // require : trouve aussi un Playwright installé globalement

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.bin': 'application/octet-stream',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

// Petit serveur de fichiers, comme GitHub Pages
const serveur = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RACINE, path.normalize(p));
  if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${serveur.address().port}/`;

const navigateur = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const erreurs = [];
let etape = 'démarrage';

async function page(options = {}, init) {
  const ctx = await navigateur.newContext(options);
  if (init) await ctx.addInitScript(init);
  // Toute violation de la Content-Security-Policy est une erreur
  await ctx.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => console.error('CSP : ' + e.violatedDirective + ' ' + e.blockedURI)));
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error') erreurs.push(`[${etape}] console : ${m.text()}`); });
  p.on('pageerror', (e) => erreurs.push(`[${etape}] erreur JS : ${e.message}`));
  p.on('requestfailed', (r) => erreurs.push(`[${etape}] échec de chargement : ${r.url()}`));
  p.on('response', (r) => { if (r.status() >= 400) erreurs.push(`[${etape}] HTTP ${r.status()} : ${r.url()}`); });
  p.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) erreurs.push(`[${etape}] appel à un site extérieur : ${r.url()}`); });
  return p;
}
const charge = (p) => p.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 60000 });
const pieces = async (p) => +((await p.textContent('#subtitle')).match(/(\d+)/)?.[1] || 0);
const verifier = (ok, msg) => { if (!ok) erreurs.push(`[${etape}] ${msg}`); };

try {
  // 1. Ordinateur, en français : corps entier puis chaque section
  const p = await page({ viewport: { width: 1400, height: 850 } });
  etape = 'corps entier';
  await p.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await charge(p);
  verifier(await pieces(p) > 100, 'le corps entier affiche trop peu de pièces : ' + await p.textContent('#subtitle'));
  const sections = await p.$$eval('#tabs [data-sys]', (bs) => bs.map((b) => b.dataset.sys));
  verifier(sections.length >= 10, 'trop peu de sections dans le menu : ' + sections.join(', '));
  for (const s of sections) {
    if (s === 'corps') continue;
    etape = 'section ' + s;
    await p.evaluate((id) => document.querySelector(`#tabs [data-sys="${id}"]`).click(), s);
    await p.waitForFunction((id) => document.querySelector(`#tabs [data-sys="${id}"]`).getAttribute('aria-selected') === 'true' && document.getElementById('loader').hidden, s, { timeout: 60000 });
    verifier(await pieces(p) > 0, 'aucune pièce affichée');
    console.log(`ok  ${s} : ${await p.textContent('#subtitle')}`);
  }

  // 2. Espace Étude : accueil, puis Fiches avec la petite vue 3D
  etape = 'espace étude';
  await p.click('#bEtude');
  await p.getByText('Fiches', { exact: true }).first().click();
  await p.waitForTimeout(1000);
  await p.locator('button, .btn').filter({ hasText: /Reconnaître|pièces/i }).first().click();
  await p.waitForFunction(() => document.querySelector('.v3dcanvas'), null, { timeout: 60000 });
  await p.waitForTimeout(2000);
  console.log('ok  espace étude (fiches 3D)');
  await p.context().close();   // une seule page à la fois : sans carte graphique, le rendu 3D est lent

  // 3. Mode anglais
  etape = 'anglais';
  const en = await page({ viewport: { width: 1400, height: 850 } }, () => localStorage.setItem('atlas-lang', 'en'));
  await en.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await charge(en);
  const st = await en.textContent('#subtitle');
  verifier(/anatomical pieces/.test(st), 'sous-titre pas traduit : ' + st);
  console.log('ok  anglais : ' + st);
  await en.context().close();

  // 4. Téléphone
  etape = 'téléphone';
  const tel = await page({ ...devices['iPhone 13'] });
  await tel.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await charge(tel);
  verifier(await pieces(tel) > 100, 'corps entier incomplet sur téléphone');
  console.log('ok  téléphone : ' + await tel.textContent('#subtitle'));
} catch (e) {
  erreurs.push(`[${etape}] ${e.message.split('\n')[0]}`);
}

await navigateur.close();
serveur.close();
if (erreurs.length) {
  console.log(`\n${erreurs.length} problème(s) :\n` + erreurs.join('\n'));
  process.exit(1);
}
console.log('\nTout est bon.');
