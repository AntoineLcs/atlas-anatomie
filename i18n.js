// Langue de l'atlas : français (par défaut) ou anglais, choisie dans le Guide et gardée dans le navigateur (localStorage atlas-lang).
// Les textes restent écrits en français dans les fichiers ; en anglais, ils sont remplacés à l'affichage grâce au dictionnaire
// i18n-en.js (clé = texte français exact, valeur = traduction). Un texte absent du dictionnaire reste en français.
// - traduireObjet() traduit les données des sections (noms, fiches, quiz) au démarrage ;
// - observer() traduit tout le texte de la page au fil des changements (boutons, fiches, flèches, quiz…) ;
// - les nombres variables sont gérés par des clés à trous : « {0} pièces maîtrisées sur {1} ».
// En test : l'anglais n'est proposé que sur le site de développement (?dev).
const DEV = (() => { try { return new URLSearchParams(location.search).has('dev'); } catch { return false; } })();
const lu = (() => { try { return localStorage.getItem('atlas-lang'); } catch { return null; } })();
export const LANG = DEV && lu === 'en' ? 'en' : 'fr';
export function choisirLangue(l) { try { localStorage.setItem('atlas-lang', l); } catch { /* navigation privée */ } location.reload(); }

let D = null, VALEURS = null;
// Textes construits avec un nom (organe, section…) : [motif, fonction(résultat, t)]
const MOTIFS = [
  [/^(.+) · (\d+) pièces anatomiques$/, (r, t) => `${t(r[1])} · ${r[2]} anatomical pieces`],
  [/^(Masquer|Afficher|Isoler) (.+)$/, (r, t) => `${{ Masquer: 'Hide', Afficher: 'Show', Isoler: 'Isolate' }[r[1]]} ${t(r[2])}`],
  [/^Transparence : (.+)$/, (r, t) => `Transparency: ${t(r[1])}`],
  [/^Chargement : (.+)…$/, (r, t) => `Loading: ${t(r[1])}…`],
  [/^Chargement du corps entier : (.+) \((\d+)\/(\d+)\)…$/, (r, t) => `Loading the whole body: ${t(r[1])} (${r[2]}/${r[3]})…`],
  [/^Textes : résumés des cours (.+)\. Modèles 3D : BodyParts3D, Z-Anatomy et autres, licences Creative Commons ·$/, (r, t) => `Texts: summaries of lectures ${t(r[1])}. 3D models: BodyParts3D, Z-Anatomy and others, Creative Commons licences ·`],
  [/^Textes : (.+)\. Modèles 3D : BodyParts3D, Z-Anatomy et autres, licences Creative Commons ·$/, (r, t) => `Texts: ${t(r[1])}. 3D models: BodyParts3D, Z-Anatomy and others, Creative Commons licences ·`],
  [/^Voir la section (.+)$/, (r, t) => `See the ${t(r[1])} section`],
  [/^(.+) : bien placé !$/, (r, t) => `${t(r[1])}: correctly placed!`],
  [/^Non : c’était (.+)$/, (r, t) => `No: it was ${t(r[1])}`],
  [/^Non : c’était (.+) · (\d+) \/ (\d+)$/, (r, t) => `No: it was ${t(r[1])} · ${r[2]} / ${r[3]}`],
  [/^Non, ça c’est : (.+) · (\d+) \/ (\d+)$/, (r, t) => `No, that is: ${t(r[1])} · ${r[2]} / ${r[3]}`],
  [/^Pas ici : cette place est celle de « (.+) »\. La pièce retourne sur le côté\.$/, (r, t) => `Not here: this is the place of “${t(r[1])}”. The piece goes back to the side.`],
  [/^Indice : (.+) et sa place clignotent\.$/, (r, t) => `Hint: ${t(r[1])} and its place are flashing.`],
  [/^Note sur le modèle : (.+)$/s, (r, t) => `Note on the model: ${t(r[1])}`],
  [/^Retirer (.+) de la sélection$/, (r, t) => `Remove ${t(r[1])} from the selection`],
  [/^Question (\d+) \/ (\d+) · (Fiche|Nommer|Légender|Retrouver) · (.+)$/, (r, t) => `Question ${r[1]} / ${r[2]} · ${{ Fiche: 'Card', Nommer: 'Name', Légender: 'Label', Retrouver: 'Find' }[r[3]]} · ${t(r[4])}`],
  [/^Ta réponse : (.+)$/, (r, t) => `Your answer: ${t(r[1])}`],
  [/^([^:]+) :$/, (r, t) => `${t(r[1])}:`],
  [/^Repères fléchés : (.+)\.$/, (r) => `Arrowed landmarks: ${r[1].split(', ').map(nom).join(', ')}.`],
  [/^[^.:;]+, [^.:;]+$/, (r) => { const p = r[0].split(', ').map((x) => cherche(x)); return p.includes(null) ? null : p.join(', '); }],   // liste de noms
];
if (LANG === 'en') {
  const m = await import('./i18n-en.js?v=2026120904');
  D = new Map(Object.entries(m.EN));
  VALEURS = new Set(D.values());
  document.documentElement.lang = 'en';
}
export const manque = new Set();   // textes français sans traduction (console : atlasManque())
if (D) window.atlasManque = () => [...manque];

const COTE = / · côté (gauche|droit)$/;
const NUM = /\d+(?:[.,]\d+)?/g;
function cherche(s) {
  if (D.has(s)) return D.get(s);
  let m = s.match(COTE);
  if (m) { const b = cherche(s.slice(0, m.index)); if (b != null) return `${b} · ${m[1] === 'gauche' ? 'left' : 'right'} side`; }
  if (s.endsWith('.') && s.length > 2) { const b = D.get(s.slice(0, -1)); if (b != null) return b + '.'; }   // titre de fiche suivi d'un point
  m = s.match(/ \(zone approximative\)$/);
  if (m) { const b = cherche(s.slice(0, m.index)); if (b != null) return b + ' (approximate zone)'; }
  if (/\d/.test(s)) {
    const nums = []; const k = s.replace(NUM, (x) => `{${nums.push(x) - 1}}`);
    if (D.has(k)) return D.get(k).replace(/\{(\d)\}/g, (_, i) => nums[i].replace(',', '.'));   // 13,3 -> 13.3
  }
  for (const [re, f] of MOTIFS) { const r = s.match(re); if (r) { const v = f(r, nom); if (v != null && v !== s) return v; } }
  return null;
}
const FR = /[a-zA-ZÀ-ÿ]{3}/;
const nom = (x) => cherche(x.trim()) ?? x;   // traduit un nom inséré dans un texte (ou le garde tel quel)
export function t(s) {
  if (!D || typeof s !== 'string') return s;
  const c = s.trim(); if (!c) return s;
  const r = cherche(c);
  if (r == null) { if (FR.test(c) && !VALEURS.has(c)) manque.add(c); return s; }
  VALEURS.add(r);
  return s.replace(c, () => r);
}

// Traduit en place toutes les chaînes d'un objet de données (sauf identifiants, couleurs, fichiers).
const GARDE = new Set(['id', 'couleur', 'coul', 'data', 'groupe', 'sexe', 'sys', 'cle', 'k']);
export function traduireObjet(o, vu = new Set()) {
  if (!D || !o || typeof o !== 'object' || vu.has(o)) return o;
  vu.add(o);
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === 'string') {
      if (GARDE.has(k) || /^[a-z_0-9]+$/.test(v) || v.startsWith('#')) continue;
      const c = v.trim(), r = cherche(c);
      if (r != null) { try { o[k] = v.replace(c, () => r); } catch { /* lecture seule */ } }
    } else if (v && typeof v === 'object') traduireObjet(v, vu);
  }
  return o;
}

// Lettres de la boussole : G/D H/B A/P -> L/R S/I A/P
const BOUSSOLE = { G: 'L', D: 'R', H: 'S', B: 'I', A: 'A', P: 'P' };
export const lettre = (x) => (D ? BOUSSOLE[x] || x : x);

const ATTR = ['title', 'placeholder', 'aria-label', 'alt'];
// translate="no" : le sous-arbre reste tel quel (ex. texte des cours, toujours en français)
const garde = (n) => !!(n.nodeType === 1 ? n : n.parentElement)?.closest?.('[translate="no"]');
function texteNoeud(n) { if (garde(n)) return; const v = n.nodeValue, r = t(v); if (r !== v) n.nodeValue = r; }
function attrs(el) { for (const a of ATTR) { const v = el.getAttribute(a); if (v) { const r = t(v); if (r !== v) el.setAttribute(a, r); } } }
function parcourir(root) {
  if (root.nodeType === 3) { texteNoeud(root); return; }
  if (root.nodeType !== 1 || root.tagName === 'SCRIPT' || root.tagName === 'STYLE' || garde(root)) return;
  attrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    { acceptNode: (n) => (n.nodeType === 1 && n.getAttribute('translate') === 'no' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) { const p = n.parentNode; if (p && (p.tagName === 'SCRIPT' || p.tagName === 'STYLE')) continue; texteNoeud(n); } else attrs(n);
  }
}
export function observer() {
  if (!D) return;
  document.title = t(document.title);
  parcourir(document.body);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'childList') m.addedNodes.forEach(parcourir);
      else if (m.type === 'characterData') texteNoeud(m.target);
      else if (m.type === 'attributes') { const v = m.target.getAttribute(m.attributeName); if (v) { const r = t(v); if (r !== v) m.target.setAttribute(m.attributeName, r); } }
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
}
