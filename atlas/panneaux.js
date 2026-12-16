// ---------- Panneaux repliables (extrait d'app.js)
// installer(ATLAS) pose les écouteurs et renvoie les fonctions dont le reste de l'atlas a besoin.
// ATLAS (défini dans app.js) donne accès à l'état partagé de l'atlas : ATLAS.SYS, ATLAS.organs, ATLAS.camera, ATLAS.select()…
import { $ } from './commun.js?v=185a93bec2';

export function installer(ATLAS) {
  const ARROW = { l: 'm15 18-6-6 6-6', r: 'm9 18 6-6-6-6', d: 'm6 9 6 6 6-6', u: 'm18 15-6-6-6 6' };
  const FOLDS = {
    list: { open: 'l', closed: 'r', label: () => (ATLAS.SYS?.composite ? 'Calques' : 'Organes') },
    card: { open: 'r', closed: 'l', label: () => 'Fiche' },   // « Mode d’emploi » retiré le 16 décembre 2026 : il doublait le bouton Aide
    dock: { open: 'd', closed: 'u', label: () => 'Commandes' },
    brand: { open: 'l', closed: 'r', label: () => '' },
  };
  try { ATLAS.foldState = JSON.parse(localStorage.getItem('atlas-panneaux') || '{}'); } catch { ATLAS.foldState = {}; }
  // Barre du bas trop longue (Cœur : Battements, Légendes, Schéma, Homme…) : au lieu de passer sur 2 lignes (ordinateur)
  // ou de déborder à droite (téléphone), on la resserre par paliers : 1 = boutons plus étroits sans le curseur Écarter, 2 = icônes seules (le nom reste en info-bulle).
  const dock = $('dock');
  let attente = 0;
  function serrerDock() {
    attente = 0;
    const deborde = () => (matchMedia('(max-width: 860px)').matches ? dock.scrollWidth > dock.clientWidth + 1 : dock.offsetHeight > 64);
    dock.classList.remove('serre1', 'serre2');
    if (dock.classList.contains('folded') || !deborde()) return;
    dock.classList.add('serre1');
    if (deborde()) { dock.classList.remove('serre1'); dock.classList.add('serre2'); }
  }
  const plusTard = () => { if (!attente) attente = requestAnimationFrame(serrerDock); };
  new MutationObserver(plusTard).observe(dock, { subtree: true, attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true });
  addEventListener('resize', plusTard); document.fonts?.ready.then(plusTard); plusTard();
  const foldEl = (k) => (k === 'brand' ? document.querySelector('.brand') : $(k));
  function foldBtn(k) { return k === 'brand' ? document.querySelector('.tfold') : foldEl(k).querySelector(':scope > .fold'); }
  function ensureFold(k) {
    if (foldBtn(k)) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'fold' + (k === 'brand' ? ' tfold' : '');
    b.addEventListener('click', (e) => { e.stopPropagation(); setFold(k, !ATLAS.foldState[k]); });
    if (k === 'brand') $('top').append(b); else if (k === 'dock') foldEl(k).append(b); else foldEl(k).prepend(b);
    paintFold(k);
  }
  function paintFold(k) {
    const b = foldBtn(k); if (!b) return;
    const f = FOLDS[k], on = !!ATLAS.foldState[k], lbl = f.label();
    foldEl(k).classList.toggle('folded', on);
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ARROW[on ? f.closed : f.open]}"/></svg>${lbl ? `<span class="flbl">${lbl}</span>` : ''}`;
    const t = (on ? 'Afficher ' : 'Ranger ') + (lbl ? (k === 'card' ? (lbl === 'Fiche' ? 'la fiche' : 'le mode d’emploi') : k === 'dock' ? 'les commandes' : 'la liste') : 'le titre');
    b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-expanded', String(!on));
  }
  function setFold(k, v) {
    ATLAS.foldState[k] = v; paintFold(k);
    const garde = { ...ATLAS.foldState }; if (ATLAS.modeRange) garde.card = false;   // mode d'emploi rangé d'office (écran moyen) : pas un choix à retenir
    try { localStorage.setItem('atlas-panneaux', JSON.stringify(garde)); } catch { /* stockage indisponible */ }
  }
  for (const k of Object.keys(FOLDS)) {
    ensureFold(k);
    if (k === 'list' || k === 'card') new MutationObserver(() => ensureFold(k)).observe(foldEl(k), { childList: true });   // la liste et la fiche sont redessinées souvent
  }
  return { paintFold };
}
