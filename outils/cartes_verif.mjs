// Vérifie data/cartes.json : chaque pièce citée existe dans sa section, et chaque pièce a au moins une carte.
// node outils/cartes_verif.mjs
import fs from 'fs';
globalThis.location = { search: '?dev' };
const { SYSTEMES } = await import('../systemes.js');
const C = JSON.parse(fs.readFileSync(new URL('../data/cartes.json', import.meta.url)));
let err = 0;
for (const [sec, L] of Object.entries(C)) {
  const O = SYSTEMES[sec]?.ORGANES;
  if (!O) { console.log('section inconnue :', sec); err++; continue; }
  const vues = new Set();
  for (const [p, q] of L) for (const id of p) { if (!O[id]) { console.log(`${sec} : pièce inconnue ${id} (${q})`); err++; } vues.add(id); }
  const sans = Object.entries(O).filter(([id, o]) => o.groupe !== 'repere' && !vues.has(id)).map(([id]) => id);
  if (sans.length) console.log(`${sec} : pièces sans carte : ${sans.join(', ')}`);
}
console.log(err ? `${err} erreur(s)` : 'ok');
process.exit(err ? 1 : 0);
