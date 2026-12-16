// ---------- Visites guidées (tutoriels au premier passage)
// L'écran s'assombrit, un seul élément reste éclairé, une bulle explique à quoi il sert (Suivant / Précédent / Passer).
// Deux visites : « atlas » (premier lancement du site, ?visite dans l'adresse, bouton du Guide ; localStorage atlas-visite)
// et « etude » (première ouverture de l'Espace Étude, ?visite=etude, lien en bas de l'accueil d'Étude ; localStorage atlas-visite-etude).
// Pour en relancer une d'ailleurs : dispatchEvent(new CustomEvent('atlas-visite', { detail: 'etude' })).
// Les textes sont écrits en français ; en anglais, i18n.js les traduit à l'affichage (outils/i18n/interface.tsv).
import { $ } from './commun.js?v=185a93bec2';

const telephone = () => matchMedia('(pointer: coarse), (max-width: 860px)').matches;
const visible = (el) => {
  if (!el || el.hidden || !el.getClientRects().length) return false;
  const r = el.getBoundingClientRect(), s = getComputedStyle(el);
  return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none' && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
};
// Rectangle qui englobe les éléments visibles (null si aucun : l'étape est sautée)
function englobe(els) {
  const rs = els.filter(visible).map((e) => e.getBoundingClientRect());
  if (!rs.length) return null;
  const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top));
  return { left: l, top: t, width: Math.max(...rs.map((r) => r.right)) - l, height: Math.max(...rs.map((r) => r.bottom)) - t };
}
// Zone de la vue 3D : l'espace libre entre la liste, la fiche, le haut et la barre du bas
function zone3D() {
  const list = $('list'), card = $('card'), dock = $('dock'), top = $('top');
  const R = (e) => (visible(e) ? e.getBoundingClientRect() : null);
  const rl = R(list), rc = R(card), rd = R(dock), rt = R(top);
  let l = 16, r = innerWidth - 16, t = (rt ? rt.bottom : 0) + 10, b = (rd ? rd.top : innerHeight) - 10;
  if (telephone()) {
    if (rl) t = Math.max(t, rl.bottom + 10);
    if (rc && !card.classList.contains('folded') && rc.top > innerHeight * 0.35) b = Math.min(b, rc.top - 10);
  } else {
    if (rl && !list.classList.contains('folded')) l = rl.right + 14;
    if (rc && !card.classList.contains('folded')) r = rc.left - 14;
  }
  if (r - l < 120 || b - t < 120) return { left: innerWidth * 0.2, top: innerHeight * 0.2, width: innerWidth * 0.6, height: innerHeight * 0.5 };
  return { left: l, top: t, width: r - l, height: b - t };
}

// Les étapes. txt : texte ordinateur ; tel : texte téléphone (sinon txt). cible : éléments éclairés (aucune = bulle au centre).
// avant : à faire avant de montrer l'étape (ex. ouvrir l'accueil d'Étude).
const ATLAS_ETAPES = [
  { titre: 'Bienvenue dans l’Atlas anatomique',
    txt: 'Une visite rapide pour découvrir l’atlas, élément par élément. Tu peux la passer, et la relancer quand tu veux depuis le bouton Aide.' },
  { cible: () => [$('secBtn')], titre: 'Les sections',
    txt: 'Ce menu choisit l’appareil à étudier : digestif, respiratoire, cœur et vaisseaux, squelette, muscles, peau… « Corps entier » les réunit tous dans un seul corps.' },
  { cible: () => [$('list')], titre: 'La liste des organes',
    txt: 'Clique un nom pour zoomer sur l’organe et ouvrir sa fiche. L’œil à côté du nom le masque. En haut, « Vues agrandies » mène droit aux zooms (néphron, glomérule, coupes…). Dans Corps entier, chaque système est un calque : affiche-le, masque-le ou rends-le transparent.',
    tel: 'Touche un nom pour zoomer sur l’organe et ouvrir sa fiche. Les noms avec une loupe sont les vues agrandies (néphron, glomérule, coupes…). « Réglages » regroupe les options de la section. Dans Corps entier, chaque système est un calque que tu peux afficher ou masquer.' },
  { cible: 'scene', titre: 'Le modèle en 3D',
    txt: 'Clique un organe pour ouvrir sa fiche. Clic gauche et glisse pour faire glisser la vue, molette pour zoomer. Clic droit et glisse pour sortir un organe de sa place.',
    tel: 'Touche un organe pour ouvrir sa fiche. Glisse un doigt dans le vide pour tourner, pince avec deux doigts pour zoomer. Attrape un organe pour le sortir de sa place.' },
  { cible: () => [$('gizmo')], titre: 'La boussole',
    txt: 'Glisse dessus pour tourner le corps. Clique une lettre pour te placer de ce côté : A avant, P arrière, G gauche, D droite, H haut, B bas.' },
  { cible: () => [$('card')], titre: 'La fiche',
    txt: 'Le résumé du cours (CM) pour l’organe choisi. Sans organe choisi, elle montre comment bien commencer dans la section. Sa petite flèche la range ou la rouvre.' },
  { cible: () => [$('dock')], titre: 'Les commandes',
    txt: 'Éclater et Assembler séparent puis remettent les organes, Puzzle te fait remettre chaque pièce à sa place, Schéma montre la diapo du cours, Recentrer remet la vue de face. Les boutons changent selon la section.',
    tel: 'Éclater et Assembler séparent puis remettent les organes, Puzzle te fait remettre chaque pièce à sa place, Schéma montre la diapo du cours, Recentrer remet la vue de face.' },
  { cible: () => [$('bEtude'), $('bEtudeDock')], titre: 'L’Espace Étude',
    txt: 'Pour réviser : le cours avec ses diapos, les schémas à légendes cachées, quiz, cartes, examen blanc et erreurs à revoir, CM par CM. Ta progression reste dans ce navigateur.' },
  { cible: () => [$('bGuide')], titre: 'L’Aide',
    txt: 'Le bouton Aide rassemble tout : le guide qui explique chaque fonction (et permet de passer en anglais), cette visite à relancer quand tu veux, et « À propos » (l’atlas, les cours et les sources).' },
];

const q = (sel) => document.querySelector(sel);
const accueilEtude = () => { if (q('#etude [data-o="accueil"]')?.getAttribute('aria-current') !== 'true') q('#etude [data-o="accueil"]')?.click(); };
const ETUDE_ETAPES = [
  { titre: 'Bienvenue dans l’Espace Étude', avant: accueilEtude,
    txt: 'C’est ici qu’on révise : lire le cours, s’entraîner, puis se tester comme le jour du partiel. Petit tour des outils.' },
  { cible: () => [q('#etcm')], titre: 'Je révise : choisis tes CM',
    txt: 'Coche les CM de ton prochain partiel : le quiz, les cartes et l’examen ne parlent plus que de ceux-là. « Replier » réduit la barre à une ligne.' },
  { cible: () => [q('#etude [data-o="cours"]')], titre: 'Le cours',
    txt: 'Le texte de chaque CM, slide par slide, fidèle au cours. Sur ordi, la diapo du prof de la slide que tu lis s’affiche à droite ; sur téléphone, « Voir la diapo » l’ouvre sous le texte.' },
  { cible: () => [q('#etude [data-o="schemas"]')], titre: 'Les schémas',
    txt: 'Les schémas importants du cours, rangés par CM. « Cacher les légendes » pose un rectangle jaune sur chaque mot : touche-le pour vérifier ta réponse.' },
  { cible: () => [q('#etude [data-o="quiz"]')], titre: 'Le quiz',
    txt: 'Chaque réponse est corrigée tout de suite, avec le « À retenir » et le schéma du cours. Plus bas : les cartes à retourner (questions, reconnaître les pièces) et les fiches de chaque pièce.' },
  { cible: () => [q('#etude [data-o="examen"]')], titre: 'L’examen blanc',
    txt: 'Comme le vrai : questions mélangées sur tes CM, chrono au choix, rien n’est corrigé pendant l’épreuve. Le bilan donne la note sur 20, gardée dans l’historique de l’accueil.' },
  { cible: () => [q('#etude [data-o="erreurs"]')], titre: 'Les erreurs à revoir',
    txt: 'Chaque pièce ratée arrive ici, et la pastille rouge dit combien il en reste. Revois-les jusqu’à les réussir.' },
  { cible: () => [q('#etude .etprog')], titre: 'La progression',
    txt: 'Pour chaque section : en vert les pièces maîtrisées (3 bonnes réponses d’affilée), puis celles en cours et celles à revoir.' },
  { cible: () => [q('#etude [data-x="atlas"]')], titre: 'Retour à l’atlas',
    txt: 'Ce bouton revient au modèle 3D. Le lien « Revoir la visite » en bas de l’accueil relance cette visite quand tu veux.' },
];
const VISITES = { atlas: { cle: 'atlas-visite', etapes: ATLAS_ETAPES }, etude: { cle: 'atlas-visite-etude', etapes: ETUDE_ETAPES } };

export function installer() {
  let fond = null, trou = null, bulle = null, i = 0, liste = [], suivi = 0, V = VISITES.atlas;

  function construire() {
    fond = document.createElement('div');
    fond.className = 'visite'; fond.id = 'visite';
    fond.innerHTML = '<div class="vtrou"></div><div class="vbulle glass" role="dialog" aria-modal="true" aria-labelledby="vTitre">'
      + '<div class="vhaut"><span class="vnum"></span><button class="vpasser" type="button">Passer</button></div>'
      + '<h2 id="vTitre"></h2><p class="vtxt"></p><div class="vpoints" aria-hidden="true"></div>'
      + '<div class="vbas"><button class="btn vprec" type="button">Précédent</button><button class="btn vsuiv" type="button">Suivant</button></div></div>';
    document.body.appendChild(fond);
    trou = fond.querySelector('.vtrou'); bulle = fond.querySelector('.vbulle');
    fond.querySelector('.vpasser').addEventListener('click', fermer);
    fond.querySelector('.vprec').addEventListener('click', () => aller(-1));
    fond.querySelector('.vsuiv').addEventListener('click', () => aller(1));
    // Rien ne passe à l'atlas pendant la visite (ni clic, ni glisser, ni molette)
    for (const ev of ['pointerdown', 'mousedown', 'wheel', 'contextmenu', 'touchstart'])
      fond.addEventListener(ev, (e) => { if (!bulle.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }, { passive: false });
  }

  // Étapes réellement montrables sur cet écran (la boussole n'existe pas sur téléphone…)
  const montrable = (e) => !e.cible || e.cible === 'scene' || englobe(e.cible()) != null;
  const rect = (e) => (!e.cible ? null : e.cible === 'scene' ? zone3D() : englobe(e.cible()));

  function placer() {
    if (!fond || fond.hidden) return;
    const e = liste[i], r = rect(e), m = 8;
    if (!r) {
      fond.classList.add('centre');
      trou.style.cssText = `left:${innerWidth / 2}px;top:${innerHeight / 2}px;width:0;height:0`;
      bulle.style.left = Math.max(12, (innerWidth - bulle.offsetWidth) / 2) + 'px';
      bulle.style.top = Math.max(12, (innerHeight - bulle.offsetHeight) / 2) + 'px';
      return;
    }
    fond.classList.remove('centre');
    const x = Math.max(4, r.left - m), y = Math.max(4, r.top - m);
    const w = Math.min(innerWidth - 4, r.left + r.width + m) - x, h = Math.min(innerHeight - 4, r.top + r.height + m) - y;
    trou.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    // Bulle : à côté de la zone éclairée, du côté où il y a la place (sinon dedans, en bas)
    const bw = bulle.offsetWidth, bh = bulle.offsetHeight, g = 14;
    const pinces = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
    const essais = [
      [x + w + g, y, innerWidth - (x + w + g) >= bw + 12],               // à droite
      [x - g - bw, y, x - g - bw >= 12],                                  // à gauche
      [x + w / 2 - bw / 2, y + h + g, innerHeight - (y + h + g) >= bh + 12],   // dessous
      [x + w / 2 - bw / 2, y - g - bh, y - g - bh >= 12],                  // dessus
    ];
    if (telephone() || w > innerWidth * 0.5) essais.push(essais.shift(), essais.shift());   // sur téléphone : dessous / dessus d'abord
    let [bx, by] = essais.find((s) => s[2]) || [x + w / 2 - bw / 2, y + h - bh - 16];
    bulle.style.left = pinces(bx, 12, innerWidth - bw - 12) + 'px';
    bulle.style.top = pinces(by, 12, innerHeight - bh - 12) + 'px';
  }
  // Suit les panneaux qui bougent encore (repli, chargement) pendant un instant
  function suivre() {
    cancelAnimationFrame(suivi);
    const fin = performance.now() + 700;
    const pas = () => { placer(); if (performance.now() < fin) suivi = requestAnimationFrame(pas); };
    pas();
  }

  function montrer() {
    const e = liste[i], tel = telephone();
    e.avant?.();
    bulle.querySelector('.vnum').textContent = `${i + 1} / ${liste.length}`;
    bulle.querySelector('h2').textContent = e.titre;
    bulle.querySelector('.vtxt').textContent = (tel && e.tel) || e.txt;
    bulle.querySelector('.vprec').hidden = i === 0;
    bulle.querySelector('.vsuiv').textContent = i === liste.length - 1 ? 'C’est parti' : 'Suivant';
    bulle.querySelector('.vpasser').hidden = i === liste.length - 1;
    bulle.querySelector('.vpoints').innerHTML = liste.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('');
    suivre();
    bulle.querySelector('.vsuiv').focus({ preventScroll: true });
  }
  function aller(d) {
    const k = i + d;
    if (k >= liste.length) return fermer();
    if (k < 0) return;
    i = k; montrer();
  }

  function lancer(nom = 'atlas') {
    if (!fond) construire();
    V = VISITES[nom] || VISITES.atlas;
    $('guideFond').hidden = true; $('aproposFond').hidden = true;   // lancée depuis le Guide : on le ferme
    V.etapes[0].avant?.();
    liste = V.etapes.filter(montrable);
    i = 0; fond.hidden = false; document.body.classList.add('visite-on');
    try { localStorage.setItem(V.cle, 'vue'); } catch { /* stockage indisponible */ }
    montrer();
  }
  function fermer() {
    if (!fond) return;
    fond.hidden = true; document.body.classList.remove('visite-on'); cancelAnimationFrame(suivi);
  }
  const ouverte = () => fond && !fond.hidden;

  // Clavier : Échap = passer, flèches / Entrée = naviguer ; rien d'autre n'atteint l'atlas (Espace, Ctrl+Z, flèches des diapos…)
  addEventListener('keydown', (e) => {
    if (!ouverte()) return;
    if (e.key === 'Tab') {   // le focus reste dans la bulle
      const f = [...bulle.querySelectorAll('button')].filter((b) => !b.hidden);
      const k = f.indexOf(document.activeElement);
      e.preventDefault(); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    } else if (e.key === 'Escape') fermer();
    else if (e.key === 'ArrowRight') aller(1);
    else if (e.key === 'ArrowLeft') aller(-1);
    else if (e.key === 'Enter' || e.key === ' ') { if (bulle.contains(document.activeElement)) { e.stopImmediatePropagation(); return; } e.preventDefault(); aller(1); }   // sur un bouton : son clic normal
    else e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  addEventListener('resize', () => { if (ouverte()) { liste = V.etapes.filter(montrable); i = Math.min(i, liste.length - 1); montrer(); } });

  $('bVisite')?.addEventListener('click', () => lancer('atlas'));
  addEventListener('atlas-visite', (e) => lancer(e.detail));

  const dejaVue = (nom) => { try { return !!localStorage.getItem(VISITES[nom].cle); } catch { return true; } };
  const demande = new URLSearchParams(location.search).get('visite');   // ?visite (atlas) ou ?visite=etude
  const etudeOuverte = () => !!document.querySelector('.etude:not([hidden])');
  // Premier lancement : dès que le premier modèle est affiché
  if (!dejaVue('atlas') || (demande != null && demande !== 'etude')) {
    const go = () => setTimeout(() => { if (!etudeOuverte()) lancer('atlas'); }, 500);
    if ($('loader').hidden) go();
    else { const o = new MutationObserver(() => { if ($('loader').hidden) { o.disconnect(); go(); } }); o.observe($('loader'), { attributes: true }); }
  }
  // Première ouverture de l'Espace Étude (ou ?visite=etude), sauf si une autre visite est en cours
  let forcerEtude = demande === 'etude';
  new MutationObserver(() => {
    if (!document.body.classList.contains('etude-on') || ouverte() || (dejaVue('etude') && !forcerEtude)) return;
    forcerEtude = false;
    setTimeout(() => { if (etudeOuverte() && !ouverte()) lancer('etude'); }, 400);
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  return { lancerVisite: lancer, visiteOuverte: ouverte };
}
