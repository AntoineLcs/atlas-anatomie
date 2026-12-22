// Fabrique vendor/three/three.atlas.min.js : Three.js réduit à ce dont l'atlas se sert (environ 30 % de moins à télécharger et à lire).
//   node outils/three.mjs              refait le fichier (il faut : npm i --no-save three@0.170.0 esbuild)
//   node outils/three.mjs --verifier   n'écrit rien ; code de sortie 1 si le code utilise un THREE.X absent du fichier
// À relancer quand on utilise un nouvel élément de Three.js (THREE.Xxx) ou qu'on change de version.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SORTIE = path.join(RACINE, 'vendor/three/three.atlas.min.js');
const lire = (d) => fs.readdirSync(path.join(RACINE, d)).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(RACINE, d, f), 'utf8'));

const noms = new Set();
for (const t of [...lire('.'), ...lire('atlas')]) for (const m of t.matchAll(/\bTHREE\.([A-Z]\w*)/g)) noms.add(m[1]);
for (const t of lire('vendor/three/addons')) for (const m of t.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]three['"]/g)) m[1].split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => noms.add(x));

if (process.argv.includes('--verifier')) {
  const presents = new Set(Object.keys(await import(SORTIE)));
  const absents = [...noms].filter((n) => !presents.has(n));
  if (absents.length) { console.log('Absents de vendor/three/three.atlas.min.js :', absents.join(', '), '\nLance : node outils/three.mjs'); process.exit(1); }
  console.log(`Three.js réduit : les ${noms.size} éléments utilisés sont là.`);
} else {
  const { build } = createRequire(path.join(process.cwd(), 'x.js'))('esbuild');
  await build({ stdin: { contents: `export { ${[...noms].sort().join(', ')} } from 'three';`, resolveDir: process.cwd() }, bundle: true, format: 'esm', minify: true, legalComments: 'inline', outfile: SORTIE });
  console.log(`${path.relative(RACINE, SORTIE)} : ${noms.size} éléments, ${(fs.statSync(SORTIE).size / 1e3).toFixed(0)} Ko`);
}
