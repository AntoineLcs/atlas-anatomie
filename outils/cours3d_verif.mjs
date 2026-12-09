// Vérifie data/cours3d.json : chaque slide existe dans cours.json, chaque section et chaque pièce dans l'atlas.
globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.location = { search: '?dev' };
import { readFileSync } from 'fs';
const R = new URL('..', import.meta.url);
const { SYSTEMES } = await import(new URL('systemes.js', R));
const C = JSON.parse(readFileSync(new URL('data/cours.json', R))), M = JSON.parse(readFileSync(new URL('data/cours3d.json', R)));
let ko = 0;
for (const [cm, sl] of Object.entries(M)) for (const [n, v] of Object.entries(sl)) {
  if (!C[cm]?.slides.some((s) => String(s.n) === n)) { console.log('slide absente', cm, n); ko++; }
  const [sec, ids] = v.split(':'); if (!SYSTEMES[sec]) { console.log('section ?', cm, n, sec); ko++; continue; }
  for (const id of (ids ? ids.split(',') : [])) if (!SYSTEMES[sec].ORGANES[id]) { console.log('pièce ?', cm, n, sec, id); ko++; }
}
console.log(ko ? ko + ' problème(s)' : 'OK');
