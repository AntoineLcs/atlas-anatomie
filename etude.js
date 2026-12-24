// ---------- Espace Étude ----------
// Un espace plein écran, à part de l'atlas, avec son propre menu : Accueil, Cours, Schémas, Quiz, Examen blanc, Erreurs.
// - Cours : le texte de chaque CM slide par slide ; sur ordi, la diapo de la slide lue s'affiche à droite.
// - Schémas : les diapos importantes du cours, rangées par CM, avec « Cacher les légendes » pour s'interroger.
// - Choix des CM à réviser (en haut, gardé sur l'appareil) : chaque section est rattachée aux CM de son champ « cours ».
// - Fiches (plus un onglet depuis le 16/12/2026, on les ouvre depuis le Quiz, « Voir la fiche » et la progression) : le résumé
//   de chaque pièce avec sa vue 3D ; les deux paquets de cartes (questions courtes, reconnaître la pièce) se lancent du Quiz.
// - Quiz : correction immédiate. Examen blanc : chrono, correction à la fin.
// - Erreurs à revoir : chaque erreur reste dans la liste jusqu'à 2 bonnes réponses d'affilée (revision.js).
// Tout le module est indépendant de app.js : il ne reçoit que deux fonctions (initEtude). Pour en faire une page à part
// (etude.html), il suffirait de l'importer depuis cette page et de faire pointer « Atlas » vers index.html.
import { SYSTEMES, ORDRE, BIENTOT } from './systemes.js?v=a9dafd044e';
import { LANG } from './i18n.js?v=dbe7895578';
import { diaposDe, urlDiapo, ouvrirGrand, chargerSchemas, diaposPour, ouvrirListe, cadreDiapo, boutonCacherPour } from './schemas.js?v=3e5b31146b';
import { REV, ERR, noter, revEtat, revPoids, retirerErreur, saveRev, saveErr, MAITRISE } from './revision.js?v=f53ac12004';
import { Vue3D, pourSexe, sexe, nomsParties, partiesDe, couleurPartie } from './vue3d.js?v=81ab0e5d38';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const melange = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SEC_COUL = (id) => SYSTEMES[id]?.couleur || '#999';
const dateCourte = (t) => new Date(t).toLocaleDateString(LANG === 'en' ? 'en-GB' : 'fr-BE', { day: 'numeric', month: 'short' });
const fmtMin = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const lire = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } };

// ---------- CM du cours ----------
const CMS = [
  ['1', 'Introduction et ostéologie'], ['2.1', 'Histologie'], ['2.2', 'Histologie (suite)'], ['3', 'Appareil respiratoire'],
  ['4', 'Glandes endocrines'], ['5', 'Arthrologie'], ['6', 'Myologie'], ['7', 'Angiologie (partie 1)'], ['8', 'Appareil digestif (partie 1)'],
  ['9', 'Angiologie (partie 2)'], ['10', 'Appareil digestif (partie 2)'], ['11', 'Appareil urinaire et reproducteur'],
  ['12', 'Système tégumentaire'],
];
const SECS = ORDRE.filter((s) => !SYSTEMES[s].composite);
const cmsDe = (s) => [...(SYSTEMES[s]?.cours || '').matchAll(/CM ?(\d+(?:\.\d+)?)/g)].map((m) => m[1]);
const secsDuCM = (cm) => SECS.filter((s) => cmsDe(s).includes(cm));
const CM_KEY = 'atlas-etude-cm';
const CM_PLIE_KEY = 'atlas-etude-cm-plie';
let choixCM = lire(CM_KEY, null);
const cmsDispo = () => CMS.filter(([cm]) => secsDuCM(cm).length);
// Barre des CM repliée : par défaut dès qu'un choix a déjà été enregistré ; ensuite, on garde le dernier état choisi
let cmPlie = lire(CM_PLIE_KEY, Array.isArray(choixCM));
if (!Array.isArray(choixCM)) choixCM = cmsDispo().map(([cm]) => cm);
// Un CM qui vient d'arriver (CM 12 le 10 décembre 2026) est coché d'office, même si un choix était déjà enregistré
const CM_CONNUS_KEY = 'atlas-etude-cm-connus';
{
  const connus = lire(CM_CONNUS_KEY, ['1', '2.1', '2.2', '3', '4', '5', '6', '7', '8', '9', '10', '11']), dispo = cmsDispo().map(([cm]) => cm);
  const neufs = dispo.filter((cm) => !connus.includes(cm) && !choixCM.includes(cm));
  if (neufs.length) { choixCM = [...choixCM, ...neufs]; ecrire(CM_KEY, choixCM); }
  ecrire(CM_CONNUS_KEY, [...new Set([...connus, ...dispo])]);
}
const secsActives = () => SECS.filter((s) => cmsDe(s).some((cm) => choixCM.includes(cm)));

// ---------- Pièces ----------
const O = (sec) => SYSTEMES[sec].ORGANES;
// Toutes les pièces à réviser, homme et femme. Une pièce qui existe dans les deux modèles sous le même nom (vessie, os coxal…)
// n'est comptée qu'une fois, dans la version du sexe choisi dans l'atlas.
const pieces = (sec) => {
  const L = Object.entries(O(sec)).filter(([, o]) => o.groupe !== 'repere'), noms = new Set(L.filter(([, o]) => pourSexe(o)).map(([, o]) => o.nom));
  return L.filter(([, o]) => pourSexe(o) || !noms.has(o.nom)).map(([k]) => k);
};
const cle = (sec, id) => `${sec}.${id}`;
const deCle = (k) => { const i = k.indexOf('.'); return [k.slice(0, i), k.slice(i + 1)]; };
const existe = (sec, id) => !!SYSTEMES[sec]?.ORGANES[id];
function stats(sec) {
  const ks = pieces(sec).map((id) => cle(sec, id)); let ok = 0, ko = 0, vu = 0;
  for (const k of ks) { const e = revEtat(k); if (e) vu++; if (e === 'ok') ok++; if (e === 'ko') ko++; }
  return { n: ks.length, ok, ko, vu };
}
const erreursActives = () => Object.keys(ERR).filter((k) => { const [s, id] = deCle(k); return existe(s, id); });

// Extrait de fiche dont le nom de la pièce est masqué
function masque(txt, nom) {
  const mots = nom.replace(/[()]/g, ' ').split(/[\s'’-]+/).filter((w) => w.length >= 4 && !/^(droit|droite|gauche|glande|glandes|articulation|ligaments?|partie|nœuds?)$/i.test(w));
  let t = esc(txt);
  for (const w of mots) t = t.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, Math.max(4, w.length - 2)) + '\\p{L}*', 'giu'), '<b class="trou">…</b>');
  return t;
}
// Pièges : d'abord des pièces du même groupe, puis le reste de la section ; jamais une pièce citée dans l'extrait
function pieges(sec, id, n = 3, texte = '') {
  const OO = O(sec), o = OO[id], t = norm(texte);
  const cite = (k) => t && norm(OO[k].nom).split(/[^a-z]+/).some((w) => w.length >= 5 && t.includes(w));
  const ids = pieces(sec).filter((k) => k !== id && OO[k].nom !== o.nom && !cite(k) && (!o.sexe || !OO[k].sexe || OO[k].sexe === o.sexe));   // pas un organe de l'autre sexe : trop facile
  const out = [], noms = new Set([o.nom]);
  for (const k of [...melange(ids.filter((k) => OO[k].groupe === o.groupe)), ...melange(ids.filter((k) => OO[k].groupe !== o.groupe))]) {
    if (out.length >= n) break; if (!noms.has(OO[k].nom)) { noms.add(OO[k].nom); out.push(k); }
  }
  return out;
}
// Tirage pondéré par le suivi des révisions (pièces ratées ou jamais vues plus souvent), sans répéter « deja »
function tirer(cands, deja = new Set()) {
  const L0 = cands.filter((k) => !deja.has(k)), L = L0.length ? L0 : cands;
  const w = L.map((k) => revPoids(k)); let x = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < L.length; i++) { x -= w[i]; if (x <= 0) return L[i]; }
  return L[L.length - 1];
}

// ---------- Questions (communes au quiz et à l'examen) ----------
export const TYPES = { fiche: 'Fiche', nommer: 'Nommer', legende: 'Légender', retrouver: 'Retrouver' };
const TYPE_AIDE = { fiche: 'Un extrait de fiche, nom caché', nommer: 'Une pièce allumée dans le corps', legende: 'Une partie de pièce allumée', retrouver: 'Cliquer la pièce dans le modèle' };
async function fabriquer(sec, id, type) {
  const OO = O(sec); let o = OO[id];
  const q = { sec, id, type };
  if (type === 'legende') {
    // une pièce qui a au moins 3 parties aux noms distincts (celle tirée si possible)
    let P = await partiesDe(sec, id).catch(() => null);
    if (!P || nomsParties(P).length < 3) {
      const cands = [];
      for (const k of melange(pieces(sec))) { const p = await partiesDe(sec, k).catch(() => null); if (p && nomsParties(p).length >= 3) { cands.push([k, p]); break; } }
      if (cands.length) [[q.id, P]] = cands; else return fabriquer(sec, id, 'nommer');
    }
    o = OO[q.id];
    const noms = nomsParties(P), tot = P.reduce((a, p) => a + p[2], 0);
    const visibles = noms.filter((n) => P.filter((p) => p[0] === n).reduce((a, p) => a + p[2], 0) >= 0.05 * tot);
    const L = visibles.length ? visibles : noms, nom = L[Math.floor(Math.random() * L.length)];
    q.part = { i: P.findIndex(([n]) => n === nom), nom };
    q.prompt = `<span class="etsub"><span>Pièce :</span> <b>${esc(o.nom)}</b></span>Comment s’appelle la partie allumée en orange ?`;
    q.choix = melange([nom, ...melange(noms.filter((n) => n !== nom)).slice(0, 3)]).map((n) => ({ v: n, t: n }));
    q.vue = { mode: 'legende', id: q.id, part: q.part.i };
  } else if (type === 'fiche') {
    const vus = new Map();
    for (const x of pieces(sec)) for (const [, t] of OO[x].fiches || []) vus.set(t, (vus.get(t) || 0) + 1);
    let items = [...(o.fiches || []), ['À retenir', o.retenir]].filter(([, x]) => x && (vus.get(x) || 0) < 2);
    if (items.some(([, x]) => x.length >= 40)) items = items.filter(([, x]) => x.length >= 40);
    if (!items.length) items = [['À retenir', o.retenir]];
    const [titre, txt] = items[Math.floor(Math.random() * items.length)];
    q.prompt = `<span class="etextrait"><b>${esc(titre)}.</b> ${masque(txt, o.nom)}</span>De quelle pièce parle-t-on ?`;
    q.choix = melange([id, ...pieges(sec, id, 3, txt)]).map((k) => ({ v: k, t: OO[k].nom }));
    q.vue = null;
  } else if (type === 'nommer') {
    q.prompt = 'Quelle est la pièce en couleur ?';
    q.choix = melange([id, ...pieges(sec, id)]).map((k) => ({ v: k, t: OO[k].nom }));
    q.vue = { mode: 'contexte', id };
  } else {
    q.prompt = `<span>Clique dans le modèle sur :</span> <b class="etcible">${esc(o.nom)}</b>`;
    q.choix = null;
    q.vue = { mode: 'choisir', id: null, sexe: o.sexe };
  }
  return q;
}
const juste = (q, r) => (q.type === 'legende' ? r === q.part?.nom : r === q.id);
const libReponse = (q, r) => (r == null ? '<i>pas de réponse</i>' : esc(q.type === 'legende' ? r : O(q.sec)[r]?.nom || r));
const libAttendu = (q) => (q.type === 'legende' ? `<span>${esc(O(q.sec)[q.id].nom)}</span> : <b>${esc(q.part?.nom)}</b>` : `<b>${esc(O(q.sec)[q.id].nom)}</b>`);
const pts = (...a) => a.filter(Boolean).map((x) => `<span>${x}</span>`).join(' · ');   // morceaux séparés : chacun se traduit seul (i18n.js)

// ---------- Squelette de l'espace ----------
let hooks = { allerAtlas: () => {}, surOuverture: () => {} };
let el = null, main = null, vue = null, hoteVue = null, onglet = 'accueil';
const ICO = {
  atlas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  accueil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/></svg>',
  fiches: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17.5v.01"/></svg>',
  examen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6M9 4a1 1 0 0 0-1 1v1h8V5a1 1 0 0 0-1-1M8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2M8.5 12.5l2 2 4-4.5"/></svg>',
  cours: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5C4.5 4 8.5 4 12 6c3.5-2 7.5-2 10-.5V19c-2.5-1.5-6.5-1.5-10 .5-3.5-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/></svg>',
  erreurs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/><path d="M12 8v4l3 2"/></svg>',
  schemas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="m3 15 5-5 4 4 3-3 6 6"/><circle cx="15.5" cy="8.5" r="1.5"/></svg>',
  cube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/></svg>',
};
const ONGLETS = [['accueil', 'Accueil'], ['cours', 'Cours'], ['schemas', 'Schémas'], ['quiz', 'Quiz'], ['examen', 'Examen blanc'], ['erreurs', 'Erreurs']];
// Vues sans onglet à elles : les fiches des pièces (et leurs cartes) se rangent sous « Quiz » dans le menu
const SOUS = { fiches: 'quiz' };

// « Schéma du cours » (version de développement : les diapos appartiennent aux enseignants) : petit bouton qui ouvre en plein écran
// les diapos de la pièce (d'après cours3d.json), sinon celles de sa section. Jamais avant la réponse : il donnerait la solution.
const ICO_SCH = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="m3 15 5-5 4 4 3-3 6 6"/><circle cx="15.5" cy="8.5" r="1.5"/></svg>';
const btnSch = (s, id) => (diaposPour(s, id) ? `<button type="button" class="lreset etsch" data-sch="${esc(s)}|${esc(id)}">${ICO_SCH}<span>Schéma du cours</span></button>` : '');
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-sch]'); if (!b) return;
  const [s, id] = b.dataset.sch.split('|');
  // Dans les fiches, sur un écran assez large : la diapo s'ouvre dans une colonne à droite de la fiche (il y a la place)
  const pan = b.closest('.etfiches')?.querySelector('.etschpan');
  if (pan && matchMedia(LARGE_SCH).matches) { fi.sch = true; panneauSch(pan, s, id); return; }
  ouvrirListe(diaposPour(s, id));
});
const LARGE_SCH = '(min-width: 1150px)';
function panneauSch(pan, s, id, i = 0) {
  const L = diaposPour(s, id);
  if (!L) { fermerSch(pan); return; }
  i = (i + L.length) % L.length;
  const e = L[i], src = urlDiapo(e.cm, e.n), dia = LANG === 'en' ? 'slide' : 'diapo';
  pan.closest('.etfiches').classList.add('avecsch'); pan.hidden = false;
  pan.innerHTML = `<div class="etschtete"><h4>Schéma du cours</h4><button type="button" class="btn etschx" aria-label="Fermer le schéma" title="Fermer le schéma">×</button></div>
    <p class="etschcap" translate="no"><b>CM ${esc(e.cm)} · ${dia} ${e.n}</b>${e.titre ? ' — ' + esc(e.titre) : ''}</p>
    <div class="etschimg"></div>
    ${L.length > 1 ? `<div class="etschnav"><button type="button" class="btn" data-sg="-1">‹ Précédente</button><span>${i + 1} / ${L.length}</span><button type="button" class="btn" data-sg="1">Suivante ›</button></div>` : ''}
    <p class="etaide">Clique la diapo pour l’agrandir.</p>`;
  pan.querySelector('.etschtete').insertBefore(boutonCacherPour([src]), pan.querySelector('.etschx'));
  pan.querySelector('.etschimg').append(cadreDiapo(src, `CM ${e.cm}, ${dia} ${e.n}${e.titre ? ' : ' + e.titre : ''}`));
  pan.querySelector('.etschx').addEventListener('click', () => { fi.sch = false; fermerSch(pan); });
  pan.querySelectorAll('[data-sg]').forEach((b) => b.addEventListener('click', () => panneauSch(pan, s, id, i + +b.dataset.sg)));
}
function fermerSch(pan) { pan.hidden = true; pan.innerHTML = ''; pan.closest('.etfiches')?.classList.remove('avecsch'); }
function construire() {
  chargerSchemas();
  el = document.createElement('div');
  el.id = 'etude'; el.className = 'etude'; el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Espace Étude');
  el.innerHTML = `
    <header class="ethead">
      <button class="btn etretour" type="button" data-x="atlas" title="Revenir à l’atlas 3D">${ICO.atlas}<span>Atlas</span></button>
      <h2>Étude</h2>
      <nav class="etnav" aria-label="Espace Étude">${ONGLETS.map(([k, t]) => `<button type="button" data-o="${k}">${ICO[k]}<span>${t}</span><i class="etbadge" data-badge="${k}" hidden></i></button>`).join('')}</nav>
    </header>
    <div class="etcm" id="etcm"></div>
    <main class="etmain" id="etmain"></main>`;
  document.body.appendChild(el);
  main = el.querySelector('#etmain');
  hoteVue = document.createElement('div'); hoteVue.className = 'v3d';
  hoteVue.innerHTML = '<div class="v3dmsg v3dload">Chargement du modèle 3D…</div><div class="v3dmsg v3derr">Modèle 3D indisponible. Vérifie la connexion.</div>';
  el.querySelector('[data-x="atlas"]').addEventListener('click', () => fermerEtude(true));
  el.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => aller(b.dataset.o)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && etudeOuverte() && !ex.on) { e.stopImmediatePropagation(); fermerEtude(true); } }, true);
}
function laVue() { if (!vue) vue = new Vue3D(hoteVue); return vue; }
function placerVue(ou) { ou.appendChild(hoteVue); return laVue(); }

export function initEtude(h) { hooks = { ...hooks, ...h }; }
export const etudeOuverte = () => !!el && !el.hidden;
export function ouvrirEtude(o = 'accueil') {   // #etude seul = accueil ; #etude/<onglet> ouvre cet onglet
  if (!el) construire();
  el.hidden = false; document.body.classList.add('etude-on'); hooks.surOuverture(true);
  peindreCM(); aller(ONGLETS.some(([k]) => k === o) || SOUS[o] ? o : 'accueil');
}
export function fermerEtude(versAtlas = false) {
  if (!el || el.hidden) return;
  el.hidden = true; document.body.classList.remove('etude-on'); hooks.surOuverture(false, versAtlas);
}
function aller(o) {
  onglet = o;
  el.querySelectorAll('[data-o]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.o === (SOUS[o] || o))));
  el.querySelector('#etcm').hidden = o === 'erreurs' || o === 'cours' || o === 'schemas' || (o === 'examen' && ex.on) || (o === 'quiz' && qz.on);
  badges();
  main.scrollTop = 0;
  ({ accueil: vueAccueil, cours: vueCours, schemas: vueSchemas, fiches: vueFiches, quiz: vueQuiz, examen: vueExamen, erreurs: vueErreurs })[o]();
}
function badges() {
  const n = erreursActives().length, b = el.querySelector('[data-badge="erreurs"]');
  b.hidden = !n; b.textContent = n;
}

// ---------- Choix des CM ----------
function peindreCM() {
  const bar = el.querySelector('#etcm');
  const dispo = cmsDispo(), bientot = CMS.filter(([cm]) => !secsDuCM(cm).length && BIENTOT.some((b) => cmsDe(b.id).includes(cm)));
  const secs = secsActives();
  // Replié : une seule ligne (CM choisis + « Modifier »), pour laisser la place à la fiche et au modèle 3D
  if (cmPlie && choixCM.length) {
    const choisis = dispo.filter(([cm]) => choixCM.includes(cm)).map(([cm]) => cm);
    bar.classList.add('plie');
    bar.innerHTML = `<button type="button" class="etcmplie" data-x="deplier" aria-expanded="false" title="Changer les CM révisés"><span class="etcmlab">Je révise</span><span class="etcmliste">${choisis.length === dispo.length ? 'Tous les CM' : choisis.map((cm) => `CM ${cm}`).join(', ')}</span><span class="etcmmod">Modifier ▾</span></button>`;
    bar.querySelector('[data-x="deplier"]').addEventListener('click', () => { cmPlie = false; ecrire(CM_PLIE_KEY, false); peindreCM(); });
    return;
  }
  bar.classList.remove('plie');
  bar.innerHTML = `<div class="etcmlab">Je révise <button type="button" class="lreset" data-cm="tout">Tout</button><button type="button" class="lreset" data-cm="rien">Aucun</button>${choixCM.length ? '<button type="button" class="lreset etcmreplier" data-x="replier" aria-expanded="true">Replier ▴</button>' : ''}</div>
    <div class="etchips">${dispo.map(([cm, t]) => `<button type="button" class="exchip" data-cm="${cm}" aria-pressed="${choixCM.includes(cm)}" title="${esc(t)}"><b>CM ${cm}</b><span class="etcmt">${esc(t)}</span></button>`).join('')}
    ${bientot.map(([cm, t]) => `<span class="exchip soon" title="${esc(t)}"><b>CM ${cm}</b><span class="etcmt">bientôt</span></span>`).join('')}</div>
    <div class="etcmsecs">${secs.length ? secs.map((s) => `<span><span class="dot" style="background:${SEC_COUL(s)}"></span>${SYSTEMES[s].court}</span>`).join('') : '<span class="etvide">Choisis au moins un CM.</span>'}</div>`;
  bar.querySelector('[data-x="replier"]')?.addEventListener('click', () => { cmPlie = true; ecrire(CM_PLIE_KEY, true); peindreCM(); });
  bar.querySelectorAll('[data-cm]').forEach((b) => b.addEventListener('click', () => {
    const cm = b.dataset.cm;
    choixCM = cm === 'tout' ? dispo.map(([c]) => c) : cm === 'rien' ? [] : choixCM.includes(cm) ? choixCM.filter((x) => x !== cm) : [...choixCM, cm];
    ecrire(CM_KEY, choixCM); peindreCM();
    if (!(onglet === 'quiz' && qz.on) && !(onglet === 'examen' && ex.on)) aller(onglet);
  }));
}

// ---------- Accueil ----------
function vueAccueil() {
  const secs = secsActives(), nErr = erreursActives().length;
  const h = lire('atlas-examens', []);
  const der = h[h.length - 1];
  main.innerHTML = `<div class="etpage">
    <div class="ettuiles">
      <button type="button" class="ettuile" data-go="cours">${ICO.cours}<b>Cours</b><span>Le texte de chaque CM, avec la diapo à côté</span></button>
      <button type="button" class="ettuile" data-go="schemas">${ICO.schemas}<b>Schémas</b><span>Les schémas des slides, légendes à cacher</span></button>
      <button type="button" class="ettuile" data-go="quiz">${ICO.quiz}<b>Quiz</b><span>Questions corrigées tout de suite, cartes à retourner</span></button>
      <button type="button" class="ettuile" data-go="examen">${ICO.examen}<b>Examen blanc</b><span>${der ? `<span>Dernière note :</span> <b>${der.note} / ${der.n}</b>` : 'Chronométré, corrigé à la fin'}</span></button>
      <button type="button" class="ettuile${nErr ? ' alerte' : ''}" data-go="erreurs">${ICO.erreurs}<b>Erreurs à revoir</b><span>${nErr ? `${nErr} pièces à revoir` : 'Aucune erreur en attente'}</span></button>
    </div>
    <h3 class="etlab">Progression</h3>
    ${secs.length ? `<div class="etprog">${secs.map((s) => { const st = stats(s); return `<div class="etprogr"><button type="button" class="etprogl" data-sec="${s}">
      <span class="etprogn"><span class="dot" style="background:${SEC_COUL(s)}"></span>${SYSTEMES[s].court}<small>${esc(SYSTEMES[s].cours)}</small></span>
      <span class="etbar"><i class="ok" style="width:${(100 * st.ok) / st.n}%"></i><i class="mid" style="width:${(100 * (st.vu - st.ok - st.ko)) / st.n}%"></i><i class="ko" style="width:${(100 * st.ko) / st.n}%"></i></span>
      <span class="etprogc"><b>${st.ok}</b> / ${st.n}</span></button>${st.vu || nErrSec(s) ? `<button type="button" class="lreset etraz" data-raz="${s}" title="Remettre à zéro la progression de cette section">Remettre à zéro</button>` : '<span class="etraz"></span>'}</div>`; }).join('')}</div>
      <p class="etaide"><span class="etleg ok"></span>maîtrisées <span class="etleg mid"></span>en cours <span class="etleg ko"></span>à revoir. Une pièce est maîtrisée après 3 bonnes réponses d’affilée (quiz, examen ou cartes « Reconnaître les pièces »).</p>`
      : '<p class="etvide">Choisis les CM à réviser en haut.</p>'}
    ${h.length ? `<h3 class="etlab">Examens blancs</h3>${histo(h)}<p class="etaide"><button type="button" class="lreset etraz" data-razexam>Effacer l’historique des examens</button></p>` : ''}
    <p class="etaide etrevoir"><button type="button" class="lreset" data-visite>Revoir la visite de l’Espace Étude</button></p>
  </div>`;
  main.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => aller(b.dataset.go)));
  main.querySelector('[data-visite]').addEventListener('click', () => dispatchEvent(new CustomEvent('atlas-visite', { detail: 'etude' })));   // atlas/visite.js
  // Remise à zéro en deux temps (pas de boîte de dialogue) : 1er clic = « Sûr ? », 2e clic = effacer.
  const deuxTemps = (b, faire) => b.addEventListener('click', () => {
    if (b.dataset.sur) { faire(); badges(); vueAccueil(); return; }
    b.dataset.sur = '1'; b.classList.add('sur'); b.textContent = 'Sûr ? Clique encore pour effacer';
    setTimeout(() => { if (b.isConnected && b.dataset.sur) { delete b.dataset.sur; b.classList.remove('sur'); b.textContent = b.hasAttribute('data-razexam') ? 'Effacer l’historique des examens' : 'Remettre à zéro'; } }, 4000);
  });
  main.querySelectorAll('[data-raz]').forEach((b) => deuxTemps(b, () => razSection(b.dataset.raz)));
  const be = main.querySelector('[data-razexam]'); if (be) deuxTemps(be, () => ecrire('atlas-examens', []));
  main.querySelectorAll('[data-sec]').forEach((b) => b.addEventListener('click', () => { fi.filtreSec = b.dataset.sec; fi.id = null; aller('fiches'); }));
}
// Efface la progression (boîtes de révision) et les erreurs à revoir des pièces d'une section.
const nErrSec = (sec) => Object.keys(ERR).filter((k) => k.startsWith(sec + '.')).length;
function razSection(sec) {
  for (const k of Object.keys(REV)) if (k.startsWith(sec + '.')) delete REV[k];
  for (const k of Object.keys(ERR)) if (k.startsWith(sec + '.')) delete ERR[k];
  for (const k of Object.keys(CQ)) if (k.startsWith(sec + '|')) delete CQ[k];
  saveRev(); saveErr(); ecrire(CQ_KEY, CQ);
}
function histo(h) {
  const L = h.slice(-12);
  return `<div class="ethisto">${L.map((e) => { const p = e.n ? e.note / e.n : 0; return `<span class="ethb" title="${e.note} / ${e.n}"><i style="height:${Math.max(4, p * 100)}%" class="${p >= 0.5 ? 'ok' : 'ko'}"></i><small>${Math.round(p * 20)}</small></span>`; }).join('')}</div>
    <p class="etaide">Notes sur 20 des ${L.length} derniers examens (barre verte : au moins 10 / 20).</p>`;
}

// ---------- Fiches ----------
const fi = { id: null, sec: null, filtre: 'toutes', filtreSec: null, q: '', vue: 'seul', cartes: null };
const FILTRES = [['toutes', 'Toutes'], ['revoir', 'À revoir'], ['neuves', 'Pas encore vues'], ['ok', 'Maîtrisées']];
function listeFiches() {
  const secs = fi.filtreSec && secsActives().includes(fi.filtreSec) ? [fi.filtreSec] : secsActives(), q = norm(fi.q.trim());
  const out = [];
  for (const s of secs) for (const id of pieces(s)) {
    const o = O(s)[id], e = revEtat(cle(s, id));
    if (q && !norm(o.nom).includes(q)) continue;
    if (fi.filtre === 'revoir' && !(e === 'ko' || ERR[cle(s, id)])) continue;
    if (fi.filtre === 'neuves' && e) continue;
    if (fi.filtre === 'ok' && e !== 'ok') continue;
    out.push([s, id]);
  }
  return out;
}
function vueFiches() {
  if (fi.cartes) return vueCartes();
  const L = listeFiches();
  if (fi.id && !L.some(([s, id]) => s === fi.sec && id === fi.id) && !(fi.sec && existe(fi.sec, fi.id))) fi.id = null;
  main.innerHTML = `<div class="etfiches${fi.id ? ' detail' : ''}">
    <aside class="etliste">
      <div class="etlhead">
        <div class="etlhaut"><button type="button" class="lreset" data-x="retquiz">‹ Quiz</button><b>Fiches des pièces</b></div>
        <input type="search" class="etsearch" placeholder="Chercher une pièce" value="${esc(fi.q)}" aria-label="Chercher une pièce">
        <div class="etchips small">${FILTRES.map(([k, t]) => `<button type="button" class="exchip" data-f="${k}" aria-pressed="${fi.filtre === k}">${t}</button>`).join('')}</div>
        ${fi.filtreSec ? `<div class="etchips small"><button type="button" class="exchip" data-fs aria-pressed="true"><span class="dot" style="background:${SEC_COUL(fi.filtreSec)}"></span>${SYSTEMES[fi.filtreSec].court} ×</button></div>` : ''}
        <div class="etcartesbtns"><button type="button" class="btn primary etcartesbtn" data-x="cartes" ${L.length ? '' : 'disabled'}>Cartes questions</button><button type="button" class="btn etcartesbtn" data-x="cartesp" ${L.length ? '' : 'disabled'}>Reconnaître les pièces</button></div>
      </div>
      <div class="etitems">${grouperListe(L)}</div>
    </aside>
    <section class="etfiche" id="etfiche"></section>
    <aside class="etschpan" hidden></aside>
  </div>`;
  const s = main.querySelector('.etsearch');
  s.addEventListener('input', () => { fi.q = s.value; main.querySelector('.etitems').innerHTML = grouperListe(listeFiches()); lierItems(); });
  main.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { fi.filtre = b.dataset.f; vueFiches(); }));
  main.querySelector('[data-fs]')?.addEventListener('click', () => { fi.filtreSec = null; vueFiches(); });
  main.querySelector('[data-x="retquiz"]').addEventListener('click', () => aller('quiz'));
  main.querySelector('[data-x="cartes"]').addEventListener('click', () => demarrerCartes(L, 'q'));
  main.querySelector('[data-x="cartesp"]').addEventListener('click', () => demarrerCartes(L, 'p'));
  lierItems();
  if (fi.id) ouvrirFiche(fi.sec, fi.id); else main.querySelector('#etfiche').innerHTML = `<div class="etvide etficheaide">${ICO.fiches}<p>Choisis une pièce dans la liste pour lire sa fiche et tourner son modèle 3D.</p></div>`;
}
function grouperListe(L) {
  if (!L.length) return '<p class="etvide">Aucune pièce ici.</p>';
  let html = '', sec = null, gr = null;
  for (const [s, id] of L) {
    const o = O(s)[id];
    if (s !== sec) { sec = s; gr = null; html += `<div class="etlsec"><span class="dot" style="background:${SEC_COUL(s)}"></span>${SYSTEMES[s].nom}</div>`; }
    if (o.groupe !== gr) { gr = o.groupe; const g = SYSTEMES[s].GROUPES.find((x) => x.id === gr); if (g) html += `<div class="etlgr">${esc(g.nom)}</div>`; }
    html += `<button type="button" class="etitem" data-k="${s}|${id}" data-rv="${revEtat(cle(s, id))}" aria-current="${s === fi.sec && id === fi.id}"><span class="dot" style="background:${o.couleur}"></span>${esc(o.nom)}${ERR[cle(s, id)] ? '<i class="eterrdot" title="Dans tes erreurs à revoir"></i>' : ''}</button>`;
  }
  return html;
}
function lierItems() {
  main.querySelectorAll('.etitem').forEach((b) => b.addEventListener('click', () => {
    const [s, id] = b.dataset.k.split('|');
    main.querySelectorAll('.etitem').forEach((x) => x.setAttribute('aria-current', String(x === b)));
    main.querySelector('.etfiches').classList.add('detail');
    ouvrirFiche(s, id);
  }));
}
// Contenu d'une fiche (aussi utilisé au verso des cartes) ; cacher = recto d'une carte
function htmlFiche(s, id, { cacher = false, nav = true } = {}) {
  const o = O(s)[id], g = SYSTEMES[s].GROUPES.find((x) => x.id === o.groupe), e = revEtat(cle(s, id)), err = ERR[cle(s, id)];
  return `
    ${nav ? '<button type="button" class="lreset etretliste" data-x="liste">‹ Liste</button>' : ''}
    <div class="eyebrow"><span class="dot" style="background:${SEC_COUL(s)}"></span>${pts(esc(SYSTEMES[s].court), esc(g?.nom || ''))} <span class="etcours">${esc(SYSTEMES[s].cours)}</span></div>
    ${cacher ? '<h3 class="etcache">Quelle est cette pièce ?</h3>' : `<h3>${esc(o.nom)}</h3><span class="role">${esc(o.role)}</span>`}
    <div class="etv3dwrap">
      <div class="etv3dhote"></div>
      <div class="etv3dbar">
        ${SYSTEMES[s].horsCorps ? '<span></span>' : `<div class="etseg" role="group" aria-label="Affichage du modèle"><button type="button" data-v="seul" aria-pressed="${fi.vue === 'seul'}">Seule</button><button type="button" data-v="contexte" aria-pressed="${fi.vue === 'contexte'}">Dans le corps</button></div>`}
        ${cacher ? '' : `<button type="button" class="btn etatlas" data-x="voiratlas">${ICO.cube}<span>Voir dans l’atlas</span></button>`}
      </div>
    </div>
    <div class="etcompo" hidden></div>
    ${cacher ? '' : `
    <p class="lead">${esc(o.accroche)}</p>
    <dl class="etdl">${(o.fiches || []).map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
    <p class="key"><b>À retenir.</b> ${esc(o.retenir)}</p>${btnSch(s, id)}
    ${o.note ? `<p class="note">Note sur le modèle : ${esc(o.note)}</p>` : ''}
    <p class="etstatut">${e === 'ok' ? '<span class="etleg ok"></span>Maîtrisée' : e === 'ko' ? '<span class="etleg ko"></span>À revoir' : e ? '<span class="etleg mid"></span>En cours' : 'Pas encore vue en quiz'}${err ? ` · <span>ratée ${err.n} fois, dernière erreur le</span> <span>${dateCourte(err.t)}</span>` : ''}</p>`}`;
}
function lierFiche(box, s, id, { cacher = false } = {}) {
  const v = placerVue(box.querySelector('.etv3dhote'));
  v.partie = null;
  const montrer = () => v.afficher({ sec: s, id, mode: SYSTEMES[s].horsCorps ? 'seul' : fi.vue }).then(() => composition(box, s, id, v));
  montrer();
  box.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => {
    fi.vue = b.dataset.v; box.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); montrer();
  }));
  box.querySelector('[data-x="voiratlas"]')?.addEventListener('click', () => { fermerEtude(); hooks.allerAtlas(s, id); });
  box.querySelector('[data-x="liste"]')?.addEventListener('click', () => { main.querySelector('.etfiches')?.classList.remove('detail'); fi.id = null; });
  if (cacher) box.querySelector('.etcompo').hidden = true;
}
// Parties de la pièce (os du crâne, lobes…) : un clic allume la partie sur le modèle
function composition(box, s, id, v) {
  const c = box.querySelector('.etcompo'), m = v.meshes.get(id);
  if (!c || box.classList.contains('cartecache') || (fi.vue !== 'seul' && !SYSTEMES[s].horsCorps) || !m?.userData.parts) { if (c) c.hidden = true; return; }
  const P = m.userData.parts, noms = nomsParties(P);
  if (noms.length < 2 || noms.length > 40) { c.hidden = true; return; }
  c.hidden = false;
  c.innerHTML = `<div class="etlab">Composition <small>(clique une partie)</small></div><div class="etchips small">${noms.map((n) => { const i = P.findIndex(([x]) => x === n); return `<button type="button" class="exchip" data-p="${i}" aria-pressed="false"><span class="dot" style="background:#${couleurPartie(P, i, O(s)[id].couleur).getHexString()}"></span>${esc(n)}</button>`; }).join('')}</div>`;
  c.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    c.querySelectorAll('[data-p]').forEach((x) => x.setAttribute('aria-pressed', String(on && x === b)));
    v.montrerPartie(on ? +b.dataset.p : null);
  }));
}
function ouvrirFiche(s, id) {
  fi.sec = s; fi.id = id;
  const box = main.querySelector('#etfiche');
  const L = listeFiches(), i = L.findIndex(([a, b]) => a === s && b === id);
  box.innerHTML = htmlFiche(s, id) + `<div class="etficheacts">
      <button type="button" class="btn" data-x="prec" ${i > 0 ? '' : 'disabled'}>‹ Précédente</button>
      <button type="button" class="btn" data-x="suiv" ${i >= 0 && i < L.length - 1 ? '' : 'disabled'}>Suivante ›</button></div>`;
  lierFiche(box, s, id);
  box.querySelector('[data-x="prec"]').addEventListener('click', () => { const [a, b] = L[i - 1]; marquer(a, b); ouvrirFiche(a, b); });
  box.querySelector('[data-x="suiv"]').addEventListener('click', () => { const [a, b] = L[i + 1]; marquer(a, b); ouvrirFiche(a, b); });
  box.scrollTop = 0; if (matchMedia('(max-width: 760px)').matches) main.scrollTop = 0;
  // Colonne « Schéma du cours » ouverte : elle suit la pièce choisie
  const pan = main.querySelector('.etschpan');
  if (pan && fi.sch && matchMedia(LARGE_SCH).matches) panneauSch(pan, s, id);
}
function marquer(s, id) { main.querySelectorAll('.etitem').forEach((x) => x.setAttribute('aria-current', String(x.dataset.k === `${s}|${id}`))); }

// Cartes, deux paquets :
// - « questions » (data/cartes.json, outils/cartes/<section>.py) : une question précise au recto (« Tubule contourné
//   proximal : il réabsorbe quoi ? »), une réponse courte au verso. Suivi par carte (atlas-etude-cartes, boîtes 0 à 4 comme
//   les pièces) ; une carte ratée met aussi sa pièce dans les erreurs, une carte sue fait avancer une pièce déjà en erreur.
// - « reconnaître » : recto = le modèle 3D seul, verso = le nom, le rôle et « À retenir » (la fiche entière se déplie).
//   « Je savais » / « À revoir » comptent comme une réponse de quiz pour la pièce.
const CQ_KEY = 'atlas-etude-cartes';
const CQ = lire(CQ_KEY, {});
const cq = { data: null };
async function chargerCartes() {
  if (!cq.data) cq.data = await fetch('data/cartes.json?v=538e93b4a7').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  return cq.data;
}
// Cartes dont une pièce est dans la liste L ([[section, id]]) ; la pièce montrée = la 1re de la carte présente dans L
function cartesPour(L) {
  const dans = new Set(L.map(([s, id]) => cle(s, id))), out = [];
  for (const [s, C] of Object.entries(cq.data || {})) {
    if (!SECS.includes(s)) continue;
    for (const [p, q, r] of C) { const id = p.find((x) => dans.has(cle(s, x))); if (id) out.push({ k: `${s}|${q}`, s, id, q, r }); }
  }
  return out;
}
const cqPoids = (k) => { const r = CQ[k]; return r ? [9, 5, 2.5, 1, 0.5][r.b] : 6; };
function tirerCartes(C, n = 20) {
  const reste = [...C], out = [];
  while (out.length < n && reste.length) {
    const w = reste.map((c) => cqPoids(c.k)); let x = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    for (; i < reste.length - 1; i++) { x -= w[i]; if (x <= 0) break; }
    out.push(reste.splice(i, 1)[0]);
  }
  return out;
}
async function demarrerCartes(L, type = 'q', depuis = 'fiches') {
  fi.depuis = depuis;
  if (type === 'q') {
    await chargerCartes();
    fi.cartes = { type, paquet: tirerCartes(cartesPour(L)), i: 0, verso: false, sus: 0, L };
  } else {
    const restant = L.map(([s, id]) => cle(s, id)), paquet = [];
    while (paquet.length < 20 && restant.length) { const k = tirer(restant); paquet.push(k); restant.splice(restant.indexOf(k), 1); }
    fi.cartes = { type, paquet, i: 0, verso: false, sus: 0, L };
  }
  fi.vue = 'seul'; vueCartes();
}
function vueCartes() {
  const c = fi.cartes;
  if (c.i >= c.paquet.length) {
    main.innerHTML = `<div class="etpage etcentre"><h3 class="ettitre">${c.paquet.length ? 'Paquet terminé' : 'Pas encore de cartes ici'}</h3>${c.paquet.length ? `<p class="etgros"><b>${c.sus}</b> / ${c.paquet.length} sues</p>` : '<p class="etaide">Les cartes questions de ces pièces arrivent bientôt. Essaie « Reconnaître les pièces ».</p>'}
      <div class="exbtns"><button class="btn" type="button" data-x="fin">${fi.depuis === 'quiz' ? 'Retour au quiz' : fi.depuis === 'erreurs' ? 'Retour aux erreurs' : 'Retour aux fiches'}</button>${c.paquet.length ? '<button class="btn primary" type="button" data-x="encore">Nouveau paquet</button>' : ''}</div></div>`;
    main.querySelector('[data-x="fin"]').addEventListener('click', finCartes);
    main.querySelector('[data-x="encore"]')?.addEventListener('click', () => { fi.cartes = null; demarrerCartes(c.L, c.type, fi.depuis); });
    return;
  }
  const tete = `<div class="exhead"><span class="exnum">Carte ${c.i + 1} / ${c.paquet.length}</span><button class="btn" type="button" data-x="quitter">Arrêter</button></div>
    <div class="exbar"><i style="width:${(100 * c.i) / c.paquet.length}%"></i></div>`;
  const boutons = (aide, quoi) => `<div class="exbtns">${c.verso
    ? '<button class="btn etko" type="button" data-x="non">À revoir</button><button class="btn primary etok" type="button" data-x="oui">Je savais</button>'
    : `<p class="etaide">${aide}</p><button class="btn primary" type="button" data-x="retourner">${quoi}</button>`}</div>`;
  if (c.type === 'q') {
    const k = c.paquet[c.i], o = O(k.s)[k.id];
    main.innerHTML = `<div class="etpage etcarte etcarteq">${tete}
      <div class="etcartebox">
        <div class="eyebrow"><span class="dot" style="background:${SEC_COUL(k.s)}"></span>${pts(esc(SYSTEMES[k.s].court), esc(o.nom))}</div>
        <h3 class="etcq" translate="no">${esc(k.q)}</h3>
        ${c.verso ? `<p class="etcr" translate="no">${esc(k.r)}</p>${btnSch(k.s, k.id)}` : ''}
        <div class="etv3dwrap"><div class="etv3dhote"></div></div>
      </div>
      ${boutons('Réponds dans ta tête, puis retourne la carte.', 'Voir la réponse')}
    </div>`;
    const v = placerVue(main.querySelector('.etv3dhote')); v.partie = null;
    v.afficher({ sec: k.s, id: k.id, mode: 'seul' });
  } else {
    const [s, id] = deCle(c.paquet[c.i]), o = O(s)[id];
    main.innerHTML = `<div class="etpage etcarte">${tete}
      <div class="etcartebox${c.verso ? '' : ' cartecache'}">${c.verso ? htmlCourte(s, id) : htmlFiche(s, id, { cacher: true, nav: false })}</div>
      ${boutons('Nomme la pièce et dis à quoi elle sert, puis retourne la carte.', 'Retourner la carte')}
    </div>`;
    lierFiche(main.querySelector('.etcartebox'), s, id, { cacher: !c.verso });
    main.querySelector('[data-x="plus"]')?.addEventListener('click', (e) => { e.currentTarget.hidden = true; main.querySelector('.etplus').hidden = false; });
  }
  main.querySelector('[data-x="quitter"]').addEventListener('click', finCartes);
  main.querySelector('[data-x="retourner"]')?.addEventListener('click', () => { c.verso = true; vueCartes(); });
  const rep = (ok) => {
    if (c.type === 'q') {
      const k = c.paquet[c.i], r = CQ[k.k] || (CQ[k.k] = { b: 0, n: 0 });
      r.n++; r.b = ok ? Math.min(4, r.b + 1) : 0; r.t = Date.now(); ecrire(CQ_KEY, CQ);
      const kp = cle(k.s, k.id);
      if (!ok) noter(kp, false, { type: 'carte', rep: null }); else if (ERR[kp]) noter(kp, true, { type: 'carte', rep: null });
    } else noter(c.paquet[c.i], ok, { type: 'carte', rep: null });
    if (ok) c.sus++; c.i++; c.verso = false; badges(); vueCartes();
  };
  main.querySelector('[data-x="oui"]')?.addEventListener('click', () => rep(true));
  main.querySelector('[data-x="non"]')?.addEventListener('click', () => rep(false));
}
function finCartes() { fi.cartes = null; aller(fi.depuis || 'fiches'); }
// Verso court d'une carte « reconnaître » : nom, rôle, à retenir ; le reste de la fiche se déplie
function htmlCourte(s, id) {
  const o = O(s)[id], f = htmlFiche(s, id, { nav: false });
  const i = f.indexOf('<p class="lead">'), j = f.indexOf('<p class="key">'), k = f.indexOf('</p>', j) + 4;
  return f.slice(0, i) + f.slice(j, k) + '<button type="button" class="lreset" data-x="plus">Lire toute la fiche ›</button><div class="etplus" hidden>' + f.slice(i, j) + '</div>' + f.slice(k);
}
// Espace / Entrée : retourner la carte ; 1 ou ← : à revoir ; 2 ou → : je savais
addEventListener('keydown', (e) => {
  if (!etudeOuverte() || !fi.cartes || !main?.querySelector('.etcarte') || e.target.closest?.('input, textarea')) return;
  const b = (x) => main.querySelector(`[data-x="${x}"]`);
  const x = (e.key === ' ' || e.key === 'Enter') ? b('retourner') : (e.key === '1' || e.key === 'ArrowLeft') ? b('non') : (e.key === '2' || e.key === 'ArrowRight') ? b('oui') : null;
  if (x) { e.preventDefault(); x.click(); }
});

// ---------- Quiz (correction immédiate) ----------
const qz = { on: false, types: lire('atlas-etude-types', ['fiche', 'nommer', 'legende', 'retrouver']), source: 'cm', q: null, rep: null, fait: false, score: 0, n: 0, deja: new Set(), ratees: [], pool: [] };
function choixTypes(sel, cible) {
  return `<div class="etchips">${Object.entries(TYPES).map(([k, t]) => `<button type="button" class="exchip ettype" data-t="${k}" aria-pressed="${sel.includes(k)}"><b>${t}</b><span class="etcmt">${TYPE_AIDE[k]}</span></button>`).join('')}</div>`;
}
function lierTypes(box, obj, cleStock) {
  box.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.t; obj.types = obj.types.includes(t) ? obj.types.filter((x) => x !== t) : [...obj.types, t];
    if (!obj.types.length) obj.types = [t];
    ecrire(cleStock, obj.types);
    box.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-pressed', String(obj.types.includes(x.dataset.t))));
  }));
}
function vueQuiz() {
  if (qz.on) return afficherQuestionQuiz();
  const nErr = erreursActives().length;
  main.innerHTML = `<div class="etpage etreglages">
    <h3 class="ettitre">Quiz</h3>
    <p class="etaide">Chaque réponse est corrigée tout de suite, avec le « À retenir » de la fiche. Les pièces ratées ou jamais vues reviennent plus souvent.</p>
    <div class="etlab">Questions sur</div>
    <div class="etchips"><button type="button" class="exchip" data-s="cm" aria-pressed="${qz.source === 'cm'}">Les CM choisis en haut</button>
      <button type="button" class="exchip" data-s="err" aria-pressed="${qz.source === 'err'}" ${nErr ? '' : 'disabled'}>Mes erreurs à revoir (${nErr})</button></div>
    <div class="etlab">Types de questions</div>
    ${choixTypes(qz.types)}
    <p class="etmsg" hidden></p>
    <div class="exbtns"><button class="btn primary" type="button" data-x="go">Commencer</button></div>
    <div class="etquizcartes">
      <h3 class="etlab">Cartes à retourner</h3>
      <p class="etaide">Un paquet de 20 cartes sur les CM choisis en haut : tu réponds dans ta tête, tu retournes, tu dis si tu savais.</p>
      <div class="exbtns etgauche"><button class="btn" type="button" data-x="cartesq">Cartes questions</button><button class="btn" type="button" data-x="cartesp">Reconnaître les pièces</button></div>
      <p class="etaide"><button type="button" class="lreset" data-x="fiches">Lire les fiches des pièces ›</button> Le résumé de chaque pièce, avec son modèle 3D.</p>
    </div>
  </div>`;
  const piecesCM = () => secsActives().flatMap((s) => pieces(s).map((id) => [s, id]));
  const cartes = (type) => { const L = piecesCM(); if (!L.length) { const m = main.querySelector('.etmsg'); m.hidden = false; m.textContent = 'Choisis au moins un CM en haut.'; return; } fi.id = null; aller('fiches'); demarrerCartes(L, type, 'quiz'); };
  main.querySelector('[data-x="cartesq"]').addEventListener('click', () => cartes('q'));
  main.querySelector('[data-x="cartesp"]').addEventListener('click', () => cartes('p'));
  main.querySelector('[data-x="fiches"]').addEventListener('click', () => { fi.cartes = null; aller('fiches'); });
  main.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { qz.source = b.dataset.s; main.querySelectorAll('[data-s]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }));
  lierTypes(main, qz, 'atlas-etude-types');
  main.querySelector('[data-x="go"]').addEventListener('click', () => {
    const pool = qz.source === 'err' ? erreursActives() : secsActives().flatMap((s) => pieces(s).map((id) => cle(s, id)));
    if (!pool.length) { const m = main.querySelector('.etmsg'); m.hidden = false; m.textContent = 'Choisis au moins un CM en haut.'; return; }
    Object.assign(qz, { on: true, pool, score: 0, n: 0, deja: new Set(), ratees: [] });
    el.querySelector('#etcm').hidden = true;
    questionQuiz();
  });
}
// La zone de question : modèle 3D à gauche (ou en haut sur téléphone), question et réponses à droite
function cadreQuestion(entete, q) {
  main.innerHTML = `<div class="etq${q.vue ? '' : ' sansvue'}">
    ${q.vue ? '<div class="etqvue"><div class="etv3dhote"></div><p class="etqaide">Tourne le modèle avec le doigt ou la souris, zoome avec deux doigts ou la molette.</p></div>' : ''}
    <div class="etqpan">${entete}<div class="etqcorps"></div></div></div>`;
  return main.querySelector('.etqcorps');
}
async function questionQuiz() {
  const k = qz.source === 'err' ? tirer(qz.pool.filter((x) => ERR[x]).length ? qz.pool.filter((x) => ERR[x]) : qz.pool, qz.deja) : tirer(qz.pool, qz.deja);
  qz.deja.add(k); if (qz.deja.size >= qz.pool.length) qz.deja.clear();
  const [s, id] = deCle(k), type = qz.types[Math.floor(Math.random() * qz.types.length)];
  main.innerHTML = '<p class="etvide">Préparation de la question…</p>';
  qz.q = null; const q = await fabriquer(s, id, type);
  if (!qz.on) return;
  Object.assign(qz, { q, rep: null, fait: false });
  if (onglet !== 'quiz') return;   // parti ailleurs pendant la préparation : la question attend son retour
  afficherQuestionQuiz();
}
function afficherQuestionQuiz() {
  const q = qz.q; if (!q) return questionQuiz();
  const corps = cadreQuestion(`<div class="exhead"><span class="exnum">${pts('Quiz', TYPES[q.type], esc(SYSTEMES[q.sec].court))}</span><span class="etscore" title="Bonnes réponses">${qz.n ? `${qz.score} / ${qz.n}` : ''}</span></div>`, q);
  let v = null;
  if (q.vue) {
    v = placerVue(main.querySelector('.etv3dhote')); v.choix = qz.fait && juste(q, qz.rep) ? qz.rep : null;
    // le modèle ne sert à répondre que dans « Retrouver » ; ailleurs un clic dessus ne fait rien
    v.afficher({ sec: q.sec, ...q.vue, tourne: q.vue.mode !== 'choisir', onPick: q.type === 'retrouver' ? (pid) => { if (!qz.fait) repondreQuiz(pid); } : null });
  }
  corps.innerHTML = `<p class="exq">${q.prompt}</p>
    ${q.choix ? `<div class="qchoices exchoix">${q.choix.map((c) => `<button type="button" data-v="${esc(c.v)}">${esc(c.t)}</button>`).join('')}</div>` : '<p class="etsub" id="etret">Clique la pièce dans le modèle.</p>'}
    <div class="etcorr" hidden></div>
    <div class="exbtns"><button class="btn" type="button" data-x="fin">Terminer</button><button class="btn" type="button" data-x="passer">Passer</button><button class="btn primary" type="button" data-x="suiv" hidden>Suivante</button></div>`;
  corps.querySelectorAll('.exchoix button').forEach((b) => b.addEventListener('click', () => { if (!qz.fait) repondreQuiz(b.dataset.v); }));
  corps.querySelector('[data-x="passer"]').addEventListener('click', () => { if (!qz.fait) repondreQuiz(null); });
  corps.querySelector('[data-x="suiv"]').addEventListener('click', questionQuiz);
  corps.querySelector('[data-x="fin"]').addEventListener('click', finQuiz);
  if (qz.fait) montrerCorrection();   // retour après « Voir la fiche » : la question est déjà corrigée
}
function repondreQuiz(r) {
  const q = qz.q, ok = juste(q, r);
  qz.rep = r; qz.fait = true; qz.n++; if (ok) qz.score++; else qz.ratees.push({ q, r });
  noter(cle(q.sec, q.id), ok, { type: q.type, rep: r });
  if (q.type === 'retrouver' && ok) vue?.choisir(r);
  badges(); montrerCorrection();
}
function montrerCorrection() {
  const q = qz.q, r = qz.rep, ok = juste(q, r), corps = main.querySelector('.etqcorps');
  corps.querySelectorAll('.exchoix button').forEach((b) => { b.disabled = true; if (b.dataset.v === (q.type === 'legende' ? q.part.nom : q.id)) b.classList.add('ok'); else if (b.dataset.v === r) b.classList.add('ko'); });
  if (q.type === 'retrouver' && vue) {
    const ret = corps.querySelector('#etret');
    if (ret) ret.innerHTML = r ? `<span>Tu as cliqué :</span> <b>${esc(O(q.sec)[r]?.nom || '')}</b>` : '';
    if (!ok) vue.afficher({ sec: q.sec, mode: 'contexte', id: q.id, tourne: false });   // montre où était la bonne pièce
  }
  const o = O(q.sec)[q.id];
  const c = corps.querySelector('.etcorr'); c.hidden = false; c.className = `etcorr ${ok ? 'bon' : 'faux'}`;
  c.innerHTML = `<b class="etverdict">${ok ? 'Bonne réponse !' : r == null ? 'Passée.' : 'Non.'}</b>
    ${ok ? '' : `<span><span>La réponse était :</span> ${libAttendu(q)}${q.type === 'retrouver' ? ' (en couleur sur le modèle)' : ''}</span>`}
    <p class="key"><b>À retenir.</b> ${esc(o.retenir)}</p>
    <div class="etlacts"><button type="button" class="lreset" data-x="fiche">Voir la fiche ›</button>${btnSch(q.sec, q.id)}</div>`;
  c.querySelector('[data-x="fiche"]').addEventListener('click', () => voirFiche(q.sec, q.id));
  main.querySelector('.etscore').textContent = qz.n ? `${qz.score} / ${qz.n}` : '';   // rien avant la 1re réponse (pas de « 0 / 0 »)
  corps.querySelector('[data-x="passer"]').hidden = true;
  const s = corps.querySelector('[data-x="suiv"]'); s.hidden = false; s.focus();
}
function finQuiz() {
  qz.on = false; const n = qz.n;
  el.querySelector('#etcm').hidden = false;
  main.innerHTML = `<div class="etpage etcentre"><h3 class="ettitre">Quiz terminé</h3>
    <p class="etgros"><b>${qz.score}</b> / ${n}</p>
    ${qz.ratees.length ? `<div class="etlab">Ratées (${qz.ratees.length})</div>${listeErreursQ(qz.ratees)}` : n ? '<p class="etaide">Aucune erreur, bravo !</p>' : ''}
    <div class="exbtns"><button class="btn" type="button" data-x="reglages">Réglages</button><button class="btn primary" type="button" data-x="encore">Recommencer</button></div></div>`;
  lierErreursQ();
  main.querySelector('[data-x="reglages"]').addEventListener('click', vueQuiz);
  main.querySelector('[data-x="encore"]').addEventListener('click', () => { vueQuiz(); main.querySelector('[data-x="go"]').click(); });
}
function listeErreursQ(L) {
  return `<ol class="exerr">${L.map(({ q, r, i }) => `<li><div class="exe1"><span class="exnum">${pts(i != null ? `Q${i + 1}` : '', TYPES[q.type], esc(SYSTEMES[q.sec].court))}</span> ${libAttendu(q)}</div>
    <div class="exe2"><span>Ta réponse :</span> ${libReponse(q, r)}</div>
    <div class="exe3"><b>À retenir.</b> ${esc(O(q.sec)[q.id].retenir || '')}</div>
    <div class="etlacts"><button type="button" class="lreset" data-fiche="${q.sec}|${q.id}">Voir la fiche ›</button>${btnSch(q.sec, q.id)}</div></li>`).join('')}</ol>`;
}
function lierErreursQ() { main.querySelectorAll('[data-fiche]').forEach((b) => b.addEventListener('click', () => { const [s, id] = b.dataset.fiche.split('|'); voirFiche(s, id); })); }
function voirFiche(s, id) {
  fi.cartes = null; fi.filtreSec = null; fi.filtre = 'toutes'; fi.q = '';
  if (!secsActives().includes(s)) { const cm = cmsDe(s)[0]; if (cm && !choixCM.includes(cm)) { choixCM = [...choixCM, cm]; ecrire(CM_KEY, choixCM); peindreCM(); } }
  fi.sec = s; fi.id = id; aller('fiches');
}

// ---------- Examen blanc (chrono, correction à la fin) ----------
const CHRONOS = [[0, 'Sans chrono'], [60, '1 min par question'], [45, '45 s par question'], [30, '30 s par question']];
const ex = { on: false, n: lire('atlas-etude-exn', 20), chrono: lire('atlas-etude-exchrono', 60), types: lire('atlas-etude-extypes', ['fiche', 'nommer', 'legende', 'retrouver']), qs: [], rep: [], i: 0, t0: 0, limite: 0, timer: null, secs: [] };
function vueExamen() {
  if (ex.on) return questionExamen();
  const h = lire('atlas-examens', []);
  main.innerHTML = `<div class="etpage etreglages">
    <h3 class="ettitre">Examen blanc</h3>
    <p class="etaide">Questions mélangées sur les CM choisis en haut, réparties selon le nombre de pièces de chaque section. Rien n’est corrigé pendant l’épreuve : tu peux revenir sur une question avant de terminer. Le bilan donne la note sur 20 et chaque erreur, qui part dans « Erreurs à revoir ».</p>
    <div class="etlab">Nombre de questions</div>
    <div class="etchips">${[10, 20, 40].map((n) => `<button type="button" class="exchip" data-n="${n}" aria-pressed="${ex.n === n}">${n}</button>`).join('')}</div>
    <div class="etlab">Chrono</div>
    <div class="etchips">${CHRONOS.map(([s, t]) => `<button type="button" class="exchip" data-c="${s}" aria-pressed="${ex.chrono === s}">${t}</button>`).join('')}</div>
    <div class="etlab">Types de questions</div>
    ${choixTypes(ex.types)}
    <p class="etmsg" hidden></p>
    <div class="exbtns"><button class="btn primary" type="button" data-x="go">Commencer l’examen</button></div>
    ${h.length ? `<h3 class="etlab">Dernières notes</h3>${histo(h)}` : ''}
  </div>`;
  main.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => { ex.n = +b.dataset.n; ecrire('atlas-etude-exn', ex.n); main.querySelectorAll('[data-n]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }));
  main.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => { ex.chrono = +b.dataset.c; ecrire('atlas-etude-exchrono', ex.chrono); main.querySelectorAll('[data-c]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }));
  lierTypes(main, ex, 'atlas-etude-extypes');
  main.querySelector('[data-x="go"]').addEventListener('click', demarrerExamen);
}
async function demarrerExamen() {
  const secs = secsActives().filter((s) => pieces(s).length >= 4);
  if (!secs.length) { const m = main.querySelector('.etmsg'); m.hidden = false; m.textContent = 'Choisis au moins un CM en haut.'; return; }
  main.innerHTML = '<p class="etvide">Préparation de l’examen…</p>';
  // répartition proportionnelle au nombre de pièces, au moins une question par section si possible
  const tot = secs.reduce((a, s) => a + pieces(s).length, 0);
  const parts = secs.map((s) => Math.max(1, Math.round((ex.n * pieces(s).length) / tot)));
  while (parts.reduce((a, b) => a + b, 0) > ex.n) { const i = parts.indexOf(Math.max(...parts)); parts[i]--; }
  while (parts.reduce((a, b) => a + b, 0) < ex.n) { const i = parts.indexOf(Math.min(...parts)); parts[i]++; }
  const plan = [], deja = new Set();
  secs.forEach((s, si) => {
    const avecFiche = pieces(s).filter((id) => O(s)[id].fiches?.length).map((id) => cle(s, id)), toutes = pieces(s).map((id) => cle(s, id));
    for (let k = 0; k < parts[si]; k++) {
      const type = ex.types[(k + si) % ex.types.length];
      const kk = tirer(type === 'fiche' && avecFiche.length ? avecFiche : toutes, deja); deja.add(kk);
      plan.push([kk, type]);
    }
  });
  const qs = [];
  for (const [k, type] of melange(plan)) { const [s, id] = deCle(k); qs.push(await fabriquer(s, id, type)); }
  Object.assign(ex, { on: true, qs, rep: qs.map(() => null), i: 0, t0: Date.now(), limite: ex.chrono ? qs.length * ex.chrono * 1000 : 0, secs });
  el.querySelector('#etcm').hidden = true;
  clearInterval(ex.timer); ex.timer = setInterval(ticExamen, 500);
  questionExamen();
}
function ticExamen() {
  if (!ex.on) return;
  const c = $('etchrono'), dt = Date.now() - ex.t0;
  if (ex.limite) {
    const reste = ex.limite - dt;
    if (reste <= 0) { finExamen(true); return; }
    if (c) { c.textContent = fmtMin(reste); c.classList.toggle('urgent', reste < 60000); }
  } else if (c) c.textContent = fmtMin(dt);
}
function questionExamen() {
  if (onglet !== 'examen') return;
  const q = ex.qs[ex.i], r = ex.rep[ex.i], N = ex.qs.length;
  const corps = cadreQuestion(`<div class="exhead"><span class="exnum">${pts(`Question ${ex.i + 1} / ${N}`, TYPES[q.type], esc(SYSTEMES[q.sec].court))}</span><span class="exchrono" id="etchrono"></span></div>
    <div class="etgrille" aria-label="Questions">${ex.qs.map((_, i) => `<button type="button" data-i="${i}" class="${ex.rep[i] != null ? 'rep' : ''}" aria-current="${i === ex.i}">${i + 1}</button>`).join('')}</div>`, q);
  ticExamen();
  if (q.vue) {
    const v = placerVue(main.querySelector('.etv3dhote')); v.choix = q.type === 'retrouver' ? r : null;
    v.afficher({ sec: q.sec, ...q.vue, tourne: q.vue.mode !== 'choisir', onPick: q.type !== 'retrouver' ? null : (pid) => {
      ex.rep[ex.i] = pid; v.choisir(pid);
      const p = $('etret'); if (p) p.innerHTML = `<span>Ta réponse :</span> <b>${esc(O(q.sec)[pid].nom)}</b> <span>(tu peux cliquer une autre pièce)</span>`;
      majBoutons();
    } });
  }
  corps.innerHTML = `<p class="exq">${q.prompt}</p>
    ${q.choix ? `<div class="qchoices exchoix">${q.choix.map((c) => `<button type="button" data-v="${esc(c.v)}" class="${r === c.v ? 'pick' : ''}">${esc(c.t)}</button>`).join('')}</div>`
      : `<p class="etsub" id="etret">${r ? `<span>Ta réponse :</span> <b>${esc(O(q.sec)[r]?.nom || '')}</b> <span>(tu peux cliquer une autre pièce)</span>` : 'Tourne et zoome librement, puis clique la pièce.'}</p>`}
    <div class="exbtns"><button class="btn" type="button" data-x="prec" ${ex.i ? '' : 'disabled'}>‹ Précédente</button><button class="btn primary" type="button" data-x="suiv"></button></div>
    <div class="exbtns etexfin"><button class="btn" type="button" data-x="stop">Abandonner</button><button class="btn" type="button" data-x="terminer">Terminer et corriger</button></div>`;
  const majBoutons = () => {
    corps.querySelector('[data-x="suiv"]').textContent = ex.i + 1 < N ? (ex.rep[ex.i] != null ? 'Suivante ›' : 'Passer ›') : 'Terminer';
    main.querySelector(`.etgrille [data-i="${ex.i}"]`)?.classList.toggle('rep', ex.rep[ex.i] != null);
  };
  majBoutons();
  corps.querySelectorAll('.exchoix button').forEach((b) => b.addEventListener('click', () => {
    ex.rep[ex.i] = b.dataset.v; corps.querySelectorAll('.exchoix button').forEach((x) => x.classList.toggle('pick', x === b)); majBoutons();
  }));
  corps.querySelector('[data-x="prec"]').addEventListener('click', () => { ex.i--; questionExamen(); });
  corps.querySelector('[data-x="suiv"]').addEventListener('click', () => { if (ex.i + 1 < N) { ex.i++; questionExamen(); } else confirmerFin(); });
  corps.querySelector('[data-x="terminer"]').addEventListener('click', confirmerFin);
  corps.querySelector('[data-x="stop"]').addEventListener('click', (e) => {
    const b = e.currentTarget; if (!b.dataset.sur) { b.dataset.sur = '1'; b.textContent = 'Sûr ? Abandonner'; return; }
    finExamen(false, true);
  });
  main.querySelectorAll('.etgrille [data-i]').forEach((b) => b.addEventListener('click', () => { ex.i = +b.dataset.i; questionExamen(); }));
}
function confirmerFin() {
  const vides = ex.rep.filter((r) => r == null).length;
  if (!vides) return finExamen(false);
  const b = main.querySelector('[data-x="terminer"]');
  if (b.dataset.sur) return finExamen(false);
  b.dataset.sur = '1'; b.textContent = `${vides} sans réponse : terminer quand même ?`;
}
function finExamen(tempsEcoule, abandon = false) {
  if (!ex.on) return;
  ex.on = false; clearInterval(ex.timer);
  const duree = Date.now() - ex.t0, qs = ex.qs, rep = ex.rep;
  const ok = qs.map((q, i) => juste(q, rep[i])), note = ok.filter(Boolean).length;
  if (!abandon) {
    qs.forEach((q, i) => noter(cle(q.sec, q.id), ok[i], { type: q.type, rep: rep[i] }));
    const h = lire('atlas-examens', []); h.push({ d: Date.now(), note, n: qs.length, secs: ex.secs, cm: choixCM }); ecrire('atlas-examens', h.slice(-30));
  }
  const parSec = {}, parType = {};
  qs.forEach((q, i) => { for (const [o, k] of [[parSec, q.sec], [parType, q.type]]) { const s = o[k] || (o[k] = [0, 0]); s[1]++; if (ok[i]) s[0]++; } });
  const sur20 = qs.length ? Math.round((note / qs.length) * 200) / 10 : 0;
  const erreurs = qs.map((q, i) => ({ q, r: rep[i], i })).filter(({ i }) => !ok[i]);
  if (onglet !== 'examen') aller('examen');
  el.querySelector('#etcm').hidden = false;
  main.innerHTML = `<div class="etpage">
    <div class="exhead"><h3 class="ettitre">${abandon ? 'Examen abandonné' : tempsEcoule ? 'Temps écoulé' : 'Résultat'}</h3></div>
    ${abandon ? '<p class="etaide">Rien n’a été compté : ni la note, ni les erreurs.</p>' : `
    <div class="exnote"><b>${String(sur20).replace('.', ',')}</b> / 20<span>${note} bonnes réponses sur ${qs.length}</span><span>en ${fmtMin(duree)}</span></div>
    <div class="exsecs">${Object.entries(parSec).map(([s, [a, n]]) => `<span><span class="dot" style="background:${SEC_COUL(s)}"></span><span>${SYSTEMES[s].court}</span> <b>${a}/${n}</b></span>`).join('')}</div>
    <div class="exsecs">${Object.entries(parType).map(([t, [a, n]]) => `<span><span>${TYPES[t]}</span> <b>${a}/${n}</b></span>`).join('')}</div>
    ${erreurs.length ? `<div class="etlab">Erreurs (${erreurs.length}) : elles sont ajoutées à « Erreurs à revoir »</div>${listeErreursQ(erreurs)}` : '<p class="etaide">Aucune erreur, bravo !</p>'}
    <h3 class="etlab">Dernières notes</h3>${histo(lire('atlas-examens', []))}`}
    <div class="exbtns">${erreurs.length && !abandon ? '<button class="btn" type="button" data-x="refaire">Refaire mes erreurs en quiz</button>' : ''}<button class="btn" type="button" data-x="reglages">Réglages</button><button class="btn primary" type="button" data-x="encore">Nouvel examen</button></div></div>`;
  lierErreursQ(); badges();
  main.querySelector('[data-x="reglages"]').addEventListener('click', vueExamen);
  main.querySelector('[data-x="encore"]').addEventListener('click', () => { vueExamen(); demarrerExamen(); });
  main.querySelector('[data-x="refaire"]')?.addEventListener('click', quizErreurs);
}
function quizErreurs() { qz.source = 'err'; qz.on = false; aller('quiz'); main.querySelector('[data-x="go"]').click(); }

// ---------- Erreurs à revoir ----------
function vueErreurs() {
  const L = erreursActives().sort((a, b) => ERR[b].t - ERR[a].t);
  main.innerHTML = `<div class="etpage">
    <h3 class="ettitre">Erreurs à revoir</h3>
    <p class="etaide">Chaque pièce ratée en quiz, en examen ou en cartes arrive ici. Elle repart toute seule après 2 bonnes réponses d’affilée.</p>
    ${L.length ? `<div class="exbtns etgauche"><button class="btn primary" type="button" data-x="quiz">Refaire mes erreurs en quiz (${L.length})</button><button class="btn" type="button" data-x="cartes">Revoir en cartes questions</button></div>
    <ol class="exerr eterrliste">${L.map((k) => {
      const [s, id] = deCle(k), o = O(s)[id], e = ERR[k];
      const rep = e.rep == null ? '' : e.type === 'legende' ? esc(O(s)[e.rep]?.nom || e.rep) : esc(O(s)[e.rep]?.nom || '');
      return `<li><div class="exe1"><span class="dot" style="background:${SEC_COUL(s)}"></span><b>${esc(o.nom)}</b> <span class="exnum">${esc(SYSTEMES[s].court)}</span></div>
        <div class="exe2">${pts(`Ratée ${e.n} fois`, `<span>dernière fois le</span> <span>${dateCourte(e.t)}</span>`, TYPES[e.type] || (e.type === 'carte' ? 'Cartes' : ''), rep ? `<span>ta réponse :</span> <span>${rep}</span>` : '', e.suite ? `${e.suite} bonne réponse depuis` : '')}</div>
        <div class="exe3"><b>À retenir.</b> ${esc(o.retenir || '')}</div>
        <div class="etlacts"><button type="button" class="lreset" data-fiche="${s}|${id}">Voir la fiche ›</button>${btnSch(s, id)}<button type="button" class="lreset" data-retirer="${k}">Retirer de la liste</button></div></li>`;
    }).join('')}</ol>` : '<p class="etvide">Aucune erreur en attente. Fais un quiz ou un examen blanc : les pièces ratées apparaîtront ici.</p>'}
  </div>`;
  lierErreursQ();
  main.querySelectorAll('[data-retirer]').forEach((b) => b.addEventListener('click', () => { retirerErreur(b.dataset.retirer); badges(); vueErreurs(); }));
  main.querySelector('[data-x="quiz"]')?.addEventListener('click', quizErreurs);
  main.querySelector('[data-x="cartes"]')?.addEventListener('click', () => { fi.cartes = null; aller('fiches'); demarrerCartes(L.map(deCle), 'q', 'erreurs'); });
}

// ---------- Cours : lecture pure, CM par CM et slide par slide (data/cours.json) ----------
// cours.json : { "<n° du CM>": { titre, slides: [{ n: numéro de slide (ou « 5-6 »), titre, texte }] } }
// Dans « texte », une ligne qui commence par « - » est une puce ; une ligne vide sépare deux paragraphes.
const co = { data: null, cm: lire('atlas-etude-cours', null), q: '', cache: lire('atlas-etude-cache', ''), plie: lire('atlas-etude-cours-plie', false) };
// Sur ordi, « Masquer les CM » range la liste des CM à gauche pour lire en grand (gardé sur l'appareil).
const TXT_PLIE = { true: '› Afficher les CM', false: '‹ Masquer les CM' };
const CACHES = [['', 'Tout voir'], ['titre', 'Cacher les titres'], ['texte', 'Cacher le texte']];
async function chargerCours() {
  if (!co.data) co.data = await fetch('data/cours.json?v=a7489a375f').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  if (!co.m3d) co.m3d = await fetch('data/cours3d.json?v=cb4335f1e5').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  return co.data;
}
// Slide → pièces de l'atlas (data/cours3d.json : « section:id1,id2 » ou « section »), filtrées pour le sexe choisi.
function pieces3D(cm, n) {
  const v = co.m3d?.[cm]?.[String(n)]; if (!v) return null;
  const [sec, l] = v.split(':'), S = SYSTEMES[sec]; if (!S || !ORDRE.includes(sec)) return null;
  const tous = (l ? l.split(',') : []).filter((id) => S.ORGANES[id]);
  // pièces d'un seul sexe (utérus, prostate…) : montrées avec le modèle de ce sexe, même si l'atlas est réglé sur l'autre
  let sx = sexe(), ids = tous.filter((id) => pourSexe(S.ORGANES[id], sx));
  if (tous.length && !ids.length) { sx = sx === 'f' ? 'h' : 'f'; ids = tous.filter((id) => pourSexe(S.ORGANES[id], sx)); }
  const noms = [...new Set(ids.map((id) => S.ORGANES[id].nom.replace(/ (droite?|gauche)$/, '').replace(/ \((droit|gauche)\)$/, '')))];
  return { sec, sx, ids: ids.length ? ids : null, cle: sx + sec + ':' + ids.join(','), nom: ids.length ? noms.join(', ') : S.nom };
}
function texteHTML(t) {
  const out = []; let ul = null;
  for (const l of String(t || '').split('\n')) {
    const m = l.match(/^\s*[-•]\s+(.*)$/);
    if (m) { if (!ul) { ul = []; out.push(ul); } ul.push(m[1]); continue; }
    ul = null; if (l.trim()) out.push(l.trim());
  }
  // « Cascade (texte du schéma) : » etc. : texte repris d'une image de la slide → petite étiquette ; étapes « 1. », « 5a. », « → » en retrait.
  const cls = (x) => (/^(Cascades?|Schémas?|Tableau|Graphique|Spirogramme|Détail du schéma)\b[^:]*\(texte d/.test(x) ? ' class="etimg"' : /^(\d+[a-c]?(-\d+)?\.|→)\s/.test(x) ? ' class="etpas"' : '');
  return out.map((x) => (Array.isArray(x) ? `<ul>${x.map((li) => `<li>${esc(li)}</li>`).join('')}</ul>` : `<p${cls(x)}>${esc(x)}</p>`)).join('');
}
async function vueCours() {
  main.innerHTML = '<p class="etvide">Chargement du cours…</p>';
  const D = await chargerCours(); if (onglet !== 'cours') return;
  const cms = CMS.filter(([cm]) => D[cm]?.slides?.length);
  if (!cms.length) { main.innerHTML = '<div class="etpage"><h3 class="ettitre">Cours</h3><p class="etvide">Le texte des cours arrive bientôt.</p></div>'; return; }
  if (!D[co.cm]) co.cm = (cms.find(([cm]) => choixCM.includes(cm)) || cms[0])[0];
  main.innerHTML = `<div class="etfiches etcoursv${co.ouvert ? ' detail' : ''}${co.plie ? ' plie' : ''}">
    <aside class="etliste">
      <div class="etlhead"><input type="search" class="etsearch" placeholder="Chercher dans les cours" value="${esc(co.q)}" aria-label="Chercher dans les cours"></div>
      <div class="etitems"></div>
    </aside>
    <section class="etfiche etlecture" id="etlecture"></section>
  </div>`;
  const items = main.querySelector('.etitems'), s = main.querySelector('.etsearch');
  const liste = () => {
    const q = norm(co.q.trim());
    if (!q) {
      items.innerHTML = cms.map(([cm, t]) => `<button type="button" class="etitem etcmitem" data-cm="${cm}" aria-current="${cm === co.cm}"><b>CM ${cm}</b><span translate="no">${esc(D[cm].titre || t)}</span></button>`).join('');
    } else {
      const res = [];
      for (const [cm] of cms) for (const [i, sl] of D[cm].slides.entries()) if (norm(`${sl.titre} ${sl.texte}`).includes(q)) res.push([cm, i, sl]);
      items.innerHTML = res.length ? res.slice(0, 80).map(([cm, i, sl]) => `<button type="button" class="etitem etcmitem" data-cm="${cm}" data-i="${i}"><b>CM ${cm} · ${esc(String(sl.n))}</b><span translate="no">${esc(sl.titre)}</span></button>`).join('') : '<p class="etvide">Rien trouvé.</p>';
    }
    items.querySelectorAll('[data-cm]').forEach((b) => b.addEventListener('click', () => {
      co.cm = b.dataset.cm; ecrire('atlas-etude-cours', co.cm); co.ouvert = true;
      main.querySelector('.etcoursv').classList.add('detail');
      items.querySelectorAll('[data-cm]').forEach((x) => x.setAttribute('aria-current', String(x === b)));
      lecture(b.dataset.i != null ? +b.dataset.i : null);
    }));
  };
  s.addEventListener('input', () => { co.q = s.value; liste(); });
  liste();
  // venu d'ailleurs (onglet Schémas, « Lire le cours ») : la slide visée
  const v = co.viser; co.viser = null; lecture(v ?? null);
}
// Slide du cours (index dans cours.json) qui contient la page n du PDF (slides « 5-6 » comprises)
function slideDe(cm, p) {
  const L = co.data?.[cm]?.slides || [];
  const i = L.findIndex((sl) => { const [a, b] = String(sl.n).split('-').map(Number); return p >= a && p <= (b || a); });
  return i < 0 ? null : i;
}

// ---------- Schémas : les diapos importantes du cours (data/schemas.json), CM par CM ----------
// Chaque diapo garde ses légendes cachables (jaunes, data/legendes.json) ; clic = plein écran avec zoom ; « Lire le cours »
// ouvre l'onglet Cours sur la même slide.
const sc = { cm: lire('atlas-etude-schemas-cm', null), q: '', ouvert: false };
async function vueSchemas() {
  main.innerHTML = '<p class="etvide">Chargement des schémas…</p>';
  const [d] = await Promise.all([chargerSchemas(), chargerCours()]); if (onglet !== 'schemas') return;
  const P = d?.pages || {}, cms = CMS.filter(([cm]) => P[cm]?.length);
  if (!cms.length) { main.innerHTML = '<div class="etpage"><h3 class="ettitre">Schémas</h3><p class="etvide">Les schémas du cours sont indisponibles. Vérifie la connexion.</p></div>'; return; }
  if (!P[sc.cm]) sc.cm = (cms.find(([cm]) => choixCM.includes(cm)) || cms[0])[0];
  const titre = (cm, p) => { const i = slideDe(cm, p); return i == null ? '' : co.data[cm].slides[i].titre; };
  main.innerHTML = `<div class="etfiches etschv${sc.ouvert ? ' detail' : ''}">
    <aside class="etliste">
      <div class="etlhead"><input type="search" class="etsearch" placeholder="Chercher un schéma" value="${esc(sc.q)}" aria-label="Chercher un schéma"></div>
      <div class="etitems"></div>
    </aside>
    <section class="etfiche etschemas" id="etschemas"></section>
  </div>`;
  const items = main.querySelector('.etitems'), s = main.querySelector('.etsearch'), box = main.querySelector('#etschemas');
  const choisir = (cm, p) => {
    sc.cm = cm; ecrire('atlas-etude-schemas-cm', cm); sc.ouvert = true;
    main.querySelector('.etschv').classList.add('detail');
    items.querySelectorAll('[data-cm]').forEach((x) => x.setAttribute('aria-current', String(x.dataset.cm === cm && (p == null || +x.dataset.p === p))));
    peindre(p);
  };
  const liste = () => {
    const q = norm(sc.q.trim());
    if (!q) items.innerHTML = cms.map(([cm, t]) => `<button type="button" class="etitem etcmitem" data-cm="${cm}" aria-current="${cm === sc.cm}"><b>CM ${cm}</b><span translate="no">${esc(co.data?.[cm]?.titre || t)}</span><small>${P[cm].length} schémas</small></button>`).join('');
    else {
      const res = cms.flatMap(([cm]) => P[cm].filter((p) => norm(titre(cm, p)).includes(q)).map((p) => [cm, p]));
      items.innerHTML = res.length ? res.slice(0, 80).map(([cm, p]) => `<button type="button" class="etitem etcmitem" data-cm="${cm}" data-p="${p}"><b>CM ${cm} · slide ${p}</b><span translate="no">${esc(titre(cm, p))}</span></button>`).join('') : '<p class="etvide">Rien trouvé.</p>';
    }
    items.querySelectorAll('[data-cm]').forEach((b) => b.addEventListener('click', () => choisir(b.dataset.cm, b.dataset.p ? +b.dataset.p : null)));
  };
  const peindre = (viser) => {
    const cm = sc.cm, pages = P[cm], srcs = pages.map((p) => urlDiapo(cm, p));
    box.innerHTML = `<button type="button" class="lreset etretliste" data-x="liste">‹ Schémas</button>
      <div class="etschhaut"><div><div class="eyebrow">CM ${esc(cm)} · ${pages.length} schémas</div><h3 translate="no">${esc(co.data?.[cm]?.titre || CMS.find(([c]) => c === cm)[1])}</h3></div></div>
      <p class="etaide">Cache les légendes pour t’interroger : touche un rectangle jaune pour voir le mot. Clique une diapo pour l’agrandir.</p>
      <div class="etschliste">${pages.map((p) => `<figure class="etschfig" id="etsc${p}"><figcaption><span class="etsln">Slide ${p}</span> <b translate="no">${esc(titre(cm, p))}</b>${slideDe(cm, p) != null ? `<button type="button" class="lreset" data-lire="${p}">Lire le cours ›</button>` : ''}</figcaption></figure>`).join('')}</div>`;
    box.querySelector('.etschhaut').append(boutonCacherPour(srcs));
    pages.forEach((p) => box.querySelector('#etsc' + p).append(cadreDiapo(urlDiapo(cm, p), `CM ${cm}, slide ${p}${titre(cm, p) ? ' : ' + titre(cm, p) : ''}`)));
    box.querySelector('[data-x="liste"]').addEventListener('click', () => { sc.ouvert = false; main.querySelector('.etschv').classList.remove('detail'); });
    box.querySelectorAll('[data-lire]').forEach((b) => b.addEventListener('click', () => { co.cm = cm; ecrire('atlas-etude-cours', cm); co.ouvert = true; co.q = ''; co.viser = slideDe(cm, +b.dataset.lire); aller('cours'); }));
    box.scrollTop = 0;
    if (viser != null) requestAnimationFrame(() => box.querySelector('#etsc' + viser)?.scrollIntoView({ block: 'start' }));
  };
  s.addEventListener('input', () => { sc.q = s.value; liste(); });
  liste(); peindre(null);
}
function lecture(i) {
  const D = co.data, C = D[co.cm], box = main.querySelector('#etlecture');
  box.innerHTML = `<button type="button" class="lreset etretliste" data-x="liste">‹ Cours</button>
    <button type="button" class="lreset etplier" data-x="plier" aria-pressed="${co.plie}">${TXT_PLIE[co.plie]}</button>
    <div class="eyebrow">CM ${esc(co.cm)}</div><h3 translate="no">${esc(C.titre)}</h3>
    ${LANG === 'en' ? '<p class="etcoursnote">The course text stays in French, as in the slides.</p>' : ''}
    <div class="etlecgrid"><aside class="etlecside"><div class="etlecsticky">
    <div class="etchips small etcache" role="group" aria-label="Se tester">${CACHES.map(([k, t]) => `<button type="button" class="exchip" data-cache="${k}" aria-pressed="${co.cache === k}">${t}</button>`).join('')}</div>
    <p class="etaide etcacheaide"${co.cache ? '' : ' hidden'}>Clique sur une partie floutée pour la voir.</p>
    <div class="etlecsch"><div class="etlecschbar"><span class="etlecschcap" translate="no"></span></div><div class="etlecschimg"></div><div class="etlecschpied"><button type="button" class="lreset" data-x="lec3datlas" hidden>Voir dans l’atlas ›</button></div></div>
    <nav class="ettoc" translate="no">${C.slides.map((sl, k) => `<a href="#" data-k="${k}"><span>${esc(String(sl.n))}</span><em class="etct">${esc(sl.titre)}</em></a>`).join('')}</nav>
    </div></aside><div class="etleccol">
    ${C.slides.map((sl, k) => `<section class="etslide" id="etsl${k}"><div class="etsln">Slide ${esc(String(sl.n))}</div><div translate="no"><h4 class="etct">${esc(sl.titre)}</h4><div class="etcx">${texteHTML(sl.texte)}</div></div></section>`).join('')}</div></div>`;
  const appliquerCache = () => {
    box.dataset.cache = co.cache;
    box.querySelectorAll('.montre').forEach((x) => x.classList.remove('montre'));
    box.querySelectorAll('[data-cache]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cache === co.cache)));
    box.querySelector('.etcacheaide').hidden = !co.cache;
  };
  appliquerCache();
  box.querySelectorAll('[data-cache]').forEach((b) => b.addEventListener('click', () => { co.cache = b.dataset.cache; ecrire('atlas-etude-cache', co.cache); appliquerCache(); }));
  // Une partie cachée se dévoile au clic (et se recache au clic suivant).
  // onclick et non addEventListener : #etlecture reste le même quand on change de CM, et chaque ouverture ajoutait un
  // écouteur de plus ; avec 2 écouteurs, un clic dévoilait puis recachait aussitôt (« ça ne marche pas toujours »).
  box.onclick = (e) => {
    const t = e.target.closest('.etslide .etct, .etslide .etcx'); if (!t || !co.cache) return;
    if ((co.cache === 'titre' && t.classList.contains('etct')) || (co.cache === 'texte' && t.classList.contains('etcx'))) t.classList.toggle('montre');
  };
  box.querySelector('[data-x="liste"]').addEventListener('click', () => { co.ouvert = false; main.querySelector('.etcoursv').classList.remove('detail'); });
  box.querySelector('[data-x="plier"]').addEventListener('click', (e) => {
    co.plie = !co.plie; ecrire('atlas-etude-cours-plie', co.plie);
    main.querySelector('.etcoursv').classList.toggle('plie', co.plie);
    e.currentTarget.textContent = TXT_PLIE[co.plie]; e.currentTarget.setAttribute('aria-pressed', String(co.plie));
  });
  box.querySelectorAll('[data-k]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); aller2(+a.dataset.k); }));
  const aller2 = (k) => { const t = box.querySelector('#etsl' + k); if (!t) return; t.scrollIntoView({ block: 'start' }); t.classList.add('vise'); setTimeout(() => t.classList.remove('vise'), 1600); };
  box.scrollTop = 0;
  if (i != null) requestAnimationFrame(() => aller2(i));
  suivreLecture(box, C);
  ajouterDiapos(box, C);
}
// « Voir la diapo » : l'image de la slide du cours (schemas/<CM>/<page>.webp), sous le texte ; clic = plein écran avec zoom.
// « Cacher les légendes » au-dessus des diapos les cache ici directement ; un tap sur une étiquette la révèle.
async function ajouterDiapos(box, C) {
  const cm = co.cm;
  const toutes = await Promise.all(C.slides.map((sl) => diaposDe(cm, sl.n)));
  if (co.cm !== cm || !box.isConnected) return;
  for (const [k, ps] of toutes.entries()) {
    const sec = box.querySelector('#etsl' + k);
    if (!ps.length || !sec) continue;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lreset etdiapo'; b.textContent = ps.length > 1 ? 'Voir les diapos' : 'Voir la diapo'; b.setAttribute('aria-expanded', 'false');
    b.onclick = () => {
      let f = sec.querySelector('.etdiapos');
      if (!f) {
        f = document.createElement('div'); f.className = 'etdiapos'; f.hidden = true;
        f.append(...ps.map((p) => cadreDiapo(urlDiapo(cm, p), `CM ${cm}, diapo ${p}`)));
        f.prepend(boutonCacherPour(ps.map((p) => urlDiapo(cm, p))));   // cacher les légendes sans ouvrir le plein écran
        sec.append(f);
      }
      f.hidden = !f.hidden; b.setAttribute('aria-expanded', String(!f.hidden));
      b.textContent = f.hidden ? (ps.length > 1 ? 'Voir les diapos' : 'Voir la diapo') : (ps.length > 1 ? 'Cacher les diapos' : 'Cacher la diapo');
    };
    sec.querySelector('.etsln').append(b);
  }
}
// Ordi : la slide lue est surlignée dans le sommaire de droite, et sa diapo s'affiche au-dessus (images de toutes les pages
// des CM : outils/diapos.py), avec « Cacher les légendes » quand c'est un schéma dont les légendes sont repérées.
const LARGE = matchMedia('(min-width: 1180px)');
const pagesDe = (n) => { const [a, b] = String(n).split('-').map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, i) => a + i); };
function suivreLecture(box, C) {
  const toc = box.querySelector('.ettoc'), liens = [...toc.querySelectorAll('[data-k]')], slides = [...box.querySelectorAll('.etslide')];
  const z = box.querySelector('.etlecsch'), bar = z.querySelector('.etlecschbar'), cap = z.querySelector('.etlecschcap'), zImg = z.querySelector('.etlecschimg'), bAtlas = z.querySelector('[data-x="lec3datlas"]');
  let cur = -1, cle = null, vu = null;
  const cm = co.cm;
  const montrerSch = (k) => {
    if (!LARGE.matches || k < 0) return;
    const sl = C.slides[k], ps = pagesDe(sl.n);
    vu = pieces3D(cm, sl.n); bAtlas.hidden = !vu;
    if (cm + ':' + k === cle) return; cle = cm + ':' + k;
    cap.innerHTML = `<b>Slide ${esc(String(sl.n))}</b> ${esc(sl.titre)}`;
    const srcs = ps.map((p) => urlDiapo(cm, p));
    zImg.replaceChildren(...ps.map((p, j) => cadreDiapo(srcs[j], `CM ${cm}, slide ${p} : ${sl.titre}`)));
    bar.querySelector('.schcacher')?.remove(); bar.append(boutonCacherPour(srcs));
  };
  bAtlas.addEventListener('click', () => { if (!vu) return; fermerEtude(); hooks.allerAtlas(vu.sec, vu.ids?.[0]); });
  const maj = () => {
    const haut = box.getBoundingClientRect().top + 90;
    let k = 0; for (let j = 0; j < slides.length; j++) { if (slides[j].getBoundingClientRect().top <= haut) k = j; else break; }
    if (box.scrollTop + box.clientHeight >= box.scrollHeight - 4) k = slides.length - 1;
    if (k === cur) return; cur = k;
    liens.forEach((a, j) => a.toggleAttribute('aria-current', j === k));
    if (LARGE.matches) { const a = liens[k], h = toc.clientHeight; if (a.offsetTop < toc.scrollTop + 20 || a.offsetTop > toc.scrollTop + h - 40) toc.scrollTop = a.offsetTop - h / 3; }
    montrerSch(k);
  };
  let rq = 0;
  box.onscroll = () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; maj(); }); };   // onscroll : un seul écouteur même si on change de CM
  LARGE.onchange = () => { if (box.isConnected) { cur = -1; cle = null; maj(); } };
  requestAnimationFrame(maj);
}
