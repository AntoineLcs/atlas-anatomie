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

// Dossier testé : le dépôt, ou le dossier publié (node outils/test_site.mjs _site)
const RACINE = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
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

async function page(options = {}, init, visite = false) {
  const ctx = await navigateur.newContext(options);
  // La visite guidée se lance seule à la première visite : on la dit déjà vue, sauf pour la page qui la teste (visite = true)
  if (!visite) await ctx.addInitScript(() => { localStorage.setItem('atlas-visite', 'vue'); localStorage.setItem('atlas-visite-etude', 'vue'); });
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
// corps entier : le squelette s'affiche d'abord, les autres sections arrivent en fond (window.__corpsComplet)
const complet = (p) => p.waitForFunction(() => window.__corpsComplet === true && document.getElementById('chargeFond').hidden, null, { timeout: 90000 });
const pieces = async (p) => +((await p.textContent('#subtitle')).match(/(\d+)/)?.[1] || 0);
const verifier = (ok, msg) => { if (!ok) erreurs.push(`[${etape}] ${msg}`); };

try {
  // 1. Ordinateur, en français : corps entier puis chaque section
  const p = await page({ viewport: { width: 1400, height: 850 } });
  etape = 'corps entier';
  await p.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await charge(p);
  verifier(await pieces(p) > 20, 'le squelette n’est pas affiché d’abord : ' + await p.textContent('#subtitle'));
  await complet(p);
  verifier(!(await p.$('.lattente')), 'la liste annonce encore des sections en chargement');
  verifier(await pieces(p) > 100, 'le corps entier affiche trop peu de pièces : ' + await p.textContent('#subtitle'));
  etape = 'corps entier · tout masquer puis un seul système';
  await p.click('#list .lall'); await p.waitForTimeout(200);
  verifier(await p.$$eval('#list .vis', (bs) => bs.every((b) => b.getAttribute('aria-pressed') === 'false')), '« Tout masquer » ne décoche pas les systèmes');
  await p.click('#list .vis[data-sys="urinaire"]'); await p.waitForTimeout(200);
  verifier(await p.evaluate(() => { const o = Object.entries(window.atlasDebug.organs); return o.filter(([k]) => k.startsWith('urinaire.')).every(([, m]) => !m.userData.hidden); }), 'cocher Urinaire après « Tout masquer » ne l’affiche pas en entier');
  await p.click('#lreset'); await p.waitForTimeout(200);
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

  etape = 'corps entier · recherche → section de l’organe';
  await p.evaluate(() => { location.hash = 'corps'; }); await complet(p);
  await p.fill('#lsearch', 'aorte'); await p.click('#list .irow:not([hidden]) .item');
  await p.waitForFunction(() => document.querySelector('#tabs [data-sys="coeur"]').getAttribute('aria-selected') === 'true' && document.getElementById('loader').hidden, null, { timeout: 60000 });
  await p.waitForTimeout(300);
  verifier(/aorte/i.test(await p.textContent('#card h3')), 'la recherche « aorte » n’ouvre pas sa fiche dans Cœur et vaisseaux');
  console.log('ok  recherche « aorte » → Cœur et vaisseaux');

  etape = 'corps entier · un seul système → bouton « Ouvrir »';
  await p.evaluate(() => { location.hash = 'corps'; }); await complet(p);
  verifier(!(await p.isVisible('#bSection')), 'le bouton « Ouvrir … » s’affiche alors que tout le corps est visible');
  await p.click('#list .lall'); await p.waitForTimeout(200);
  await p.click('#list .vis[data-sys="respiratoire"]'); await p.waitForTimeout(200);
  verifier(await p.isVisible('#bSection') && await p.getAttribute('#bSection', 'data-sys') === 'respiratoire', 'le bouton « Ouvrir … » n’apparaît pas avec Respiratoire seul');
  await p.click('#list .vis[data-sys="digestif"]'); await p.waitForTimeout(200);
  verifier(!(await p.isVisible('#bSection')), 'le bouton « Ouvrir … » reste avec deux systèmes affichés');
  await p.click('#list .vis[data-sys="digestif"]'); await p.waitForTimeout(200);
  await p.click('#bSection');
  await p.waitForFunction(() => document.querySelector('#tabs [data-sys="respiratoire"]').getAttribute('aria-selected') === 'true' && document.getElementById('loader').hidden, null, { timeout: 60000 });
  verifier(!(await p.isVisible('#bSection')), 'le bouton « Ouvrir … » reste affiché dans la section');
  console.log('ok  Corps entier, Respiratoire seul → section Respiratoire');

  // 2. Boutons et gestes de l'atlas (sélection, déplacement + Annuler, éclatement, puzzle, cœur qui bat, cycle, légendes, boussole, guide…)
  const allerA = async (id) => {
    etape = 'boutons · ' + id;
    await p.evaluate((s) => { location.hash = s; }, id);
    await p.waitForFunction((s) => document.querySelector(`#tabs [data-sys="${s}"]`).getAttribute('aria-selected') === 'true' && document.getElementById('loader').hidden, id, { timeout: 60000 });
    await p.waitForTimeout(800);
  };
  const clic = async (id) => { await p.click('#' + id); await p.waitForTimeout(700); };
  const estOn = (id) => p.$eval('#' + id, (b) => b.classList.contains('on'));
  const pixelDe = (id) => p.evaluate((k) => {   // centre de l'organe à l'écran
    const D = window.atlasDebug, m = D.organs[k]; const r = document.getElementById('scene').getBoundingClientRect();
    const q = D.toPx(m.getWorldPosition(m.position.clone().set(0, 0, 0))); return { x: r.left + q.x, y: r.top + q.y };
  }, id);

  await allerA('coeur');
  etape = 'boutons · sélection';
  let q = await pixelDe('coeur');
  await p.mouse.click(q.x, q.y); await p.waitForTimeout(1200);
  verifier(await p.$eval('#card', (c) => !c.classList.contains('welcome') && c.textContent.length > 20), 'cliquer le cœur n’ouvre pas sa fiche');
  etape = 'boutons · déplacer puis Annuler';
  q = await pixelDe('coeur');
  await p.mouse.move(q.x, q.y); await p.mouse.down({ button: 'right' });
  for (let i = 1; i <= 8; i++) await p.mouse.move(q.x + i * 12, q.y + i * 4);
  await p.mouse.up({ button: 'right' }); await p.waitForTimeout(500);
  verifier(await p.$eval('#bUndo', (b) => !b.disabled && !b.hidden), 'après un déplacement, Annuler n’est pas disponible');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(500);
  verifier(await p.$eval('#bUndo', (b) => b.disabled || b.hidden), 'Ctrl+Z n’a pas annulé le déplacement');
  etape = 'boutons · cœur qui bat';
  await clic('bBeat'); verifier(await estOn('bBeat') && await p.$eval('#ecg', (e) => !e.hidden), 'le cœur qui bat ne démarre pas');
  await p.waitForTimeout(1500); await clic('bBeat'); verifier(!(await estOn('bBeat')), 'le cœur qui bat ne s’arrête pas');
  etape = 'boutons · éclater / rassembler';
  await clic('bExplode'); await p.waitForTimeout(800); await clic('bAssemble');
  etape = 'boutons · repères';
  await clic('bRepere'); verifier(await estOn('bRepere'), 'Repères ne s’allume pas'); await clic('bRepere');
  etape = 'boutons · puzzle';
  await clic('bPuzzle'); verifier(await p.evaluate(() => document.body.classList.contains('puzzle-on')), 'le puzzle ne démarre pas');
  await p.waitForTimeout(1000); await clic('bPuzzle'); verifier(!(await p.evaluate(() => document.body.classList.contains('puzzle-on'))), 'le puzzle ne s’arrête pas');
  etape = 'boutons · tout masquer / afficher';
  await p.click('#list .lall'); await p.waitForTimeout(400); await p.click('#list .lall'); await p.waitForTimeout(400);
  etape = 'boutons · boussole';
  const g = await p.$eval('#gizmo', (c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move(g.x + 30, g.y + 10, { steps: 5 }); await p.mouse.up();
  await p.mouse.click(g.x, g.y - 35); await p.waitForTimeout(800);
  etape = 'boutons · schéma';
  if (await p.$eval('#bSchema', (b) => !b.hidden)) { await clic('bSchema'); await p.waitForTimeout(800); await clic('bSchema'); }

  // Légendes : la première section qui en a
  let legOk = false;
  for (const s of ['coeur', 'peau']) {
    await allerA(s);
    if (await p.$eval('#bLegende', (b) => b.hidden)) continue;
    etape = 'boutons · légendes ' + s;
    await clic('bLegende'); verifier(await estOn('bLegende'), 'Légendes ne s’allume pas');
    await p.waitForTimeout(800); await clic('bLegende');
    console.log('ok  légendes (' + s + ')');
    legOk = true; break;
  }
  verifier(legOk, 'aucune section ne propose le bouton Légendes');
  // Cycle hormonal : modèle féminin, section reproducteur
  await allerA('reproducteur');
  etape = 'boutons · cycle';
  if (await p.$eval('#lSexe', (l) => l.textContent !== 'Femme')) { await clic('bSexe'); await p.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 60000 }); }
  await clic('bCycle'); verifier(await estOn('bCycle') && await p.$eval('#cycle', (c) => !c.hidden), 'le cycle ne démarre pas');
  await p.waitForTimeout(1500); await clic('bCycle');
  await clic('bSexe'); await p.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 60000 });
  etape = 'boutons · guide';
  await clic('bGuide'); verifier(await p.$eval('#guideFond', (f) => !f.hidden), 'le Guide ne s’ouvre pas');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  verifier(await p.$eval('#guideFond', (f) => f.hidden), 'Échap ne ferme pas le Guide');
  etape = 'boutons · à propos';
  await clic('bGuide'); await p.click('#guide [data-aide="apropos"]'); await p.waitForTimeout(200);
  verifier(await p.$eval('#aproposFond', (f) => !f.hidden) && await p.$eval('#guideFond', (f) => f.hidden), 'l’onglet À propos de l’Aide ne s’ouvre pas');
  await p.click('#apropos a[data-guide="g-contact"]'); await p.waitForTimeout(300);
  verifier(await p.$eval('#aproposFond', (f) => f.hidden) && await p.$eval('#guideFond', (f) => !f.hidden), 'le lien Contact d’À propos n’ouvre pas le Guide');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  etape = 'boutons · visite guidée';
  await clic('bGuide'); await p.click('#bVisite'); await p.waitForTimeout(300);
  verifier(await p.$eval('#visite', (v) => !v.hidden) && await p.$eval('#guideFond', (f) => f.hidden), 'le bouton Visite guidée du Guide ne lance pas la visite');
  const nEtapes = +(await p.textContent('#visite .vnum')).split('/')[1];
  verifier(nEtapes >= 8, 'visite guidée : ' + nEtapes + ' étapes seulement');
  for (let k = 1; k < nEtapes; k++) await p.click('#visite .vsuiv');
  verifier((await p.textContent('#visite .vnum')).trim() === `${nEtapes} / ${nEtapes}`, 'visite guidée : la dernière étape n’est pas atteinte');
  await p.click('#visite .vsuiv'); await p.waitForTimeout(200);
  verifier(await p.$eval('#visite', (v) => v.hidden), 'visite guidée : « C’est parti » ne la ferme pas');
  console.log('ok  boutons de l’atlas');

  // 3. Espace Étude : accueil, onglet Schémas (diapos d'un CM, légendes cachées), Cours (diapo à droite),
  //    puis, depuis le Quiz, les cartes « Reconnaître les pièces » avec la petite vue 3D
  etape = 'espace étude';
  await p.click('#bEtude');
  etape = 'espace étude · schémas';
  await p.click('#etude [data-o="schemas"]');
  await p.click('.etcmitem[data-cm="12"]');
  await p.waitForFunction(() => document.querySelectorAll('#etschemas .etschfig img').length >= 5, null, { timeout: 20000 })
    .catch(() => verifier(false, 'l’onglet Schémas ne montre pas les diapos du CM 12'));
  await p.click('#etschemas .etschhaut .schcacher');
  await p.waitForFunction(() => document.querySelectorAll('#etschemas .schcache').length > 10, null, { timeout: 10000 })
    .catch(() => verifier(false, 'Schémas : « Cacher les légendes » ne pose pas les caches jaunes'));
  await p.click('#etschemas .etschhaut .schcacher');   // remet les légendes (réglage gardé dans le navigateur)
  etape = 'espace étude · cours';
  await p.click('#etsc18 [data-lire]');
  await p.waitForFunction(() => /Slide 18/.test(document.querySelector('.etlecschcap')?.textContent || '') && document.querySelector('.etlecschimg img'), null, { timeout: 20000 })
    .catch(() => verifier(false, 'Cours : la diapo de la slide lue ne s’affiche pas à droite (« Lire le cours » depuis Schémas)'));
  await p.waitForFunction(() => document.querySelector('.etlecschimg img')?.complete && document.querySelector('.etlecschimg img').naturalWidth > 0, null, { timeout: 20000 })
    .catch(() => verifier(false, 'Cours : l’image de la diapo ne se charge pas'));
  etape = 'espace étude · cartes';
  await p.click('#etude [data-o="quiz"]');
  await p.click('[data-x="cartesp"]');
  await p.waitForFunction(() => document.querySelector('.v3dcanvas'), null, { timeout: 60000 });
  await p.waitForTimeout(2000);
  await p.click('[data-x="quitter"]');
  verifier(!!(await p.$('.etquizcartes')), '« Arrêter » les cartes lancées du Quiz ne revient pas au Quiz');
  console.log('ok  espace étude (schémas, cours avec diapo, cartes 3D)');
  // Fiches : les organes féminins y sont même quand l'atlas est réglé sur Homme
  etape = 'espace étude · fiches';
  await p.click('[data-x="fiches"]'); await p.fill('.etsearch', 'utérus'); await p.waitForTimeout(200);
  verifier(await p.$$eval('.etitem', (L) => L.length) > 0, 'Fiches : « utérus » introuvable avec l’atlas réglé sur Homme');
  await p.click('[data-x="retquiz"]');
  // Quiz « Nommer » : cliquer le modèle ne répond pas ; « Voir la fiche » puis retour garde la correction sans recompter
  etape = 'espace étude · quiz';
  for (const t of ['fiche', 'legende', 'retrouver']) await p.click(`[data-t="${t}"]`);
  await p.click('[data-x="go"]'); await p.waitForSelector('.exchoix button', { timeout: 60000 }); await p.waitForTimeout(2000);
  const bv = await p.locator('.v3dcanvas').boundingBox();
  for (let k = 1; k < 9; k++) await p.mouse.click(bv.x + bv.width / 2, bv.y + (bv.height * k) / 9);
  verifier(await p.$eval('.etcorr', (c) => c.hidden), 'Quiz « Nommer » : cliquer le modèle compte comme une réponse');
  await p.click('.exchoix button'); const score = await p.textContent('.etscore');
  await p.click('[data-x="fiche"]'); await p.click('#etude [data-o="quiz"]'); await p.waitForTimeout(500);
  verifier(await p.$eval('.etcorr', (c) => !c.hidden) && await p.isVisible('[data-x="suiv"]') && await p.textContent('.etscore') === score, 'Quiz : la correction est perdue au retour de « Voir la fiche »');
  await p.click('[data-x="fin"]');
  console.log('ok  espace étude (fiches, quiz)');
  // Le bouton Étude rouvre toujours l'accueil, même après être parti d'un autre onglet
  const ongletEtude = () => p.evaluate(() => document.querySelector('#etude [aria-current="true"]')?.dataset.o);
  await p.click('#etude [data-x="atlas"]'); await p.waitForTimeout(300);
  await p.click('#bEtude'); await p.waitForTimeout(500);
  verifier(await ongletEtude() === 'accueil', 'le bouton Étude rouvre « ' + await ongletEtude() + ' » au lieu de l’accueil');
  // Recharger la page sur l'adresse #etude : l'accueil s'affiche (avant le 14/12/2026 : erreur JS et écran vide)
  etape = 'espace étude · rechargement sur #etude';
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => document.querySelector('#etude:not([hidden]) .ettuiles'), null, { timeout: 30000 })
    .catch(() => verifier(false, 'recharger la page sur #etude laisse un écran vide'));
  console.log('ok  espace étude (bouton → accueil, rechargement)');
  await p.context().close();   // une seule page à la fois : sans carte graphique, le rendu 3D est lent

  // 4. Mode anglais
  etape = 'anglais';
  const en = await page({ viewport: { width: 1400, height: 850 } }, () => localStorage.setItem('atlas-lang', 'en'));
  await en.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await charge(en);
  const st = await en.textContent('#subtitle');
  verifier(/anatomical pieces/.test(st), 'sous-titre pas traduit : ' + st);
  console.log('ok  anglais : ' + st);
  // Version de développement (?dev) : l'étiquette ouvre la liste des différences, traduite, et un lien mène à la section
  etape = 'différences du site dev';
  verifier(!(await en.isVisible('#devTag')), 'l’étiquette « développement » s’affiche hors de la version de développement');
  await en.goto(BASE + '?dev', { waitUntil: 'domcontentloaded', timeout: 60000 }); await charge(en);
  await en.click('#devTag');
  const attendues = JSON.parse(fs.readFileSync(path.join(RACINE, 'data/nouveautes.json'), 'utf8'));
  await en.waitForFunction((n) => document.querySelectorAll('#diffCorps li').length === n, attendues.length, { timeout: 10000 })
    .catch(() => verifier(false, 'la liste des différences n’affiche pas toutes les entrées de data/nouveautes.json'));
  const nonTraduits = await en.evaluate((T) => { const v = document.getElementById('diffCorps').textContent; return T.filter((t) => t && v.includes(t)); }, attendues.map((n) => n.titre));
  verifier(!nonTraduits.length, 'différences sans traduction anglaise : ' + nonTraduits.join(' / '));
  await en.keyboard.press('Escape'); verifier(await en.$eval('#diffFond', (f) => f.hidden), 'Échap ne ferme pas la liste des différences');
  if (attendues.length) {
    await en.click('#devTag'); await en.click('#diffCorps [data-ici]');
    verifier(await en.$eval('#diffFond', (f) => f.hidden) && await en.evaluate(() => location.hash.length > 1), 'un lien de la liste des différences ne mène pas à la section');
  }
  console.log('ok  différences du site dev');
  await en.context().close();

  // 5. Téléphone
  etape = 'téléphone';
  const tel = await page({ ...devices['iPhone 13'] }, undefined, true);   // première visite : la visite guidée se lance seule
  await tel.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await charge(tel);
  await tel.waitForFunction(() => document.getElementById('visite') && !document.getElementById('visite').hidden, null, { timeout: 10000 })
    .catch(() => verifier(false, 'la visite guidée ne se lance pas à la première visite'));
  await tel.click('#visite .vpasser'); await tel.waitForTimeout(200);
  verifier(await tel.$eval('#visite', (v) => v.hidden), 'visite guidée : « Passer » ne la ferme pas');
  // Première ouverture de l'Espace Étude : sa visite se lance seule, on la suit jusqu'au bout
  await tel.click('#bEtudeDock');
  await tel.waitForFunction(() => !document.getElementById('visite').hidden && /Espace Étude/.test(document.querySelector('#visite h2').textContent), null, { timeout: 10000 })
    .catch(() => verifier(false, 'la visite de l’Espace Étude ne se lance pas à la première ouverture'));
  const nEt = +(await tel.textContent('#visite .vnum')).split('/')[1];
  for (let k = 0; k < nEt; k++) await tel.click('#visite .vsuiv');
  verifier(await tel.$eval('#visite', (v) => v.hidden), 'visite de l’Espace Étude : « C’est parti » ne la ferme pas');
  await tel.click('#etude [data-visite]'); await tel.waitForTimeout(300);
  verifier(await tel.$eval('#visite', (v) => !v.hidden), 'le lien « Revoir la visite » d’Étude ne la relance pas');
  await tel.keyboard.press('Escape'); await tel.click('#etude [data-x="atlas"]'); await tel.waitForTimeout(300);
  await complet(tel);
  verifier(await pieces(tel) > 100, 'corps entier incomplet sur téléphone');
  console.log('ok  téléphone : ' + await tel.textContent('#subtitle'));

  // 6. Veille : la 3D n'est plus redessinée quand rien ne bouge, et repart au premier geste
  etape = 'veille';
  for (const c of navigateur.contexts()) await c.close();   // les pages d'avant tournent encore et ralentissent tout
  const v = await page({ viewport: { width: 700, height: 500 } });
  await v.goto(BASE + '#oreille', { waitUntil: 'domcontentloaded' });
  await charge(v);
  await v.click('#bReset');
  const images = () => v.evaluate(() => window.atlasDebug.images);
  // la vue met une soixantaine d'images à se poser : sur une machine lente (GitHub), cela peut prendre plus de 30 s
  let calme = false; const fin = Date.now() + 120000;
  while (!calme && Date.now() < fin) { const n = await images(); await v.waitForTimeout(3000); calme = await images() === n; }
  verifier(calme, 'la 3D est redessinée en continu alors que rien ne bouge');
  const avant = await images();
  await v.evaluate(() => document.querySelector('#list .item[data-id]').click());
  await v.waitForTimeout(1500);
  verifier(await images() > avant, 'la 3D ne se redessine pas quand on choisit un organe');
  console.log('ok  veille');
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
