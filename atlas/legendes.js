// ---------- Légendes du cours (bouton « Légendes ») (extrait d'app.js)
// installer(ATLAS) pose les écouteurs et renvoie les fonctions dont le reste de l'atlas a besoin.
// ATLAS (défini dans app.js) donne accès à l'état partagé de l'atlas : ATLAS.SYS, ATLAS.organs, ATLAS.camera, ATLAS.select()…
import * as THREE from 'three';
import { $ } from './commun.js?v=185a93bec2';

export function installer(ATLAS) {
  // Tous les termes d'une figure du cours fléchés en même temps, vus comme la figure (Reproducteur : coupe sagittale de
  // l'homme, CM 11 diapo 37). Les étiquettes restent du côté où elles sont sur la diapo ; clic = fiche de l'organe.
  const leg = { on: false, items: [], hi: -1, ext: null };
  const legendeOK = () => !!ATLAS.SYS?.LEGENDE && !ATLAS.SYS.composite && ATLAS.pourSexe(ATLAS.SYS.LEGENDE);
  const legActive = () => leg.on && !ATLAS.puzzle.on && !ATLAS.quiz.on && !ATLAS.exam.on;
  function paintLegendeBtn() { $('bLegende').hidden = !legendeOK(); }
  function legPoint(q) {   // mm patient -> repère de la section (comme les sommets), puis par rapport au centre de l'organe
    const c = ATLAS.SYS_DATA.center, s = ATLAS.SYS_DATA.scale;
    return new THREE.Vector3((q[0] - c[0]) / s, (q[2] - c[1]) / s, (-q[1] - c[2]) / s);
  }
  function setLegende(v) {
    leg.on = v && legendeOK();
    $('bLegende').classList.toggle('on', leg.on); $('bLegende').setAttribute('aria-pressed', String(leg.on));
    ATLAS.calloutFor = null;
    if (!leg.on) { if (!ATLAS.selected) { ATLAS.focusTarget = ATLAS.HOME_TARGET.clone(); ATLAS.camAnim = { from: ATLAS.camera.position.clone(), to: ATLAS.HOME_CAM.clone(), t: 0 }; } return; }
    if (ATLAS.cyc.on) ATLAS.setCycle(false);
    if (ATLAS.beat.on) ATLAS.setBeat(false);
    ATLAS.setExplode(0); ATLAS.select(null, false);
    const L = ATLAS.SYS.LEGENDE;
    leg.items = L.items.filter(([, id]) => ATLAS.organs[id]).map(([nom, id, part, q, cote]) => ({ nom, id, part, cote, p: legPoint(q).sub(ATLAS.organs[id].userData.home) }));
    const box = new THREE.Box3(); for (const it of leg.items) box.expandByPoint(it.p.clone().add(ATLAS.organs[it.id].userData.home));
    const sz = box.getSize(new THREE.Vector3()), dir = new THREE.Vector3(...L.vue).normalize();
    leg.ext = { w: Math.hypot(sz.z * dir.x, sz.x * dir.z) * 1.05 + 0.04, h: sz.y * 1.05 + 0.04 };   // largeur vue de côté ≈ profondeur avant-arrière
    const target = box.getCenter(new THREE.Vector3());
    ATLAS.focusTarget = target; ATLAS.followSel = false;
    ATLAS.camAnim = { from: ATLAS.camera.position.clone(), to: target.clone().add(dir.multiplyScalar(ATLAS.camera.position.distanceTo(ATLAS.controls.target))), t: 0 };
    ATLAS.controls.autoRotate = false;
    if (matchMedia('(max-width: 860px)').matches && !ATLAS.foldState.card) { ATLAS.foldState.card = true; ATLAS.paintFold('card'); }   // téléphone : la fiche se range pour laisser voir les légendes
  }
  function buildLegende() {
    const court = matchMedia('(max-width: 860px)').matches ? ATLAS.SYS.LEGENDE.courts : null;
    const heads = [];
    leg.items.forEach((it, i) => {
      const o = ATLAS.organs[it.id], pi = it.part && o.userData.parts ? o.userData.parts.findIndex(([n]) => n === it.part) : -1;
      const col = ATLAS.arrowCol(pi >= 0 ? o.userData.partStrong[pi] : new THREE.Color(ATLAS.ORG[it.id].couleur).offsetHSL(0, 0.05, -0.12));
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('stroke', col); path.setAttribute('marker-end', `url(#lArrow${i})`);
      heads.push(ATLAS.arrowHead(`lArrow${i}`, col));
      ATLAS.cSvg.append(path);
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'clabel'; el.style.setProperty('--c', col);
      el.textContent = court?.[it.nom] ?? it.nom; if (court?.[it.nom]) el.title = it.nom;
      el.addEventListener('pointerenter', () => { leg.hi = i; ATLAS.hovered = o; });
      el.addEventListener('pointerleave', () => { leg.hi = -1; if (ATLAS.hovered === o) ATLAS.hovered = null; });
      el.addEventListener('click', () => {
        if (ATLAS.nomsCaches() && !el.classList.contains('montre')) { el.classList.add('montre'); return; }
        ATLAS.select(it.id);
        const b = pi >= 0 && ATLAS.card.querySelector(`.part[data-i="${pi}"]`); if (b) b.click();
      });
      ATLAS.cBox.append(el);
    });
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = heads.join(''); ATLAS.cSvg.prepend(defs);
  }
  $('bLegende').addEventListener('click', () => { ATLAS.stopIntro(); if (ATLAS.puzzle.on || ATLAS.quiz.on || ATLAS.exam.on) return; setLegende(!leg.on); });
  for (const b of ['bPuzzle', 'bQuiz', 'bExam', 'bBeat', 'bCycle', 'bExplode']) $(b).addEventListener('click', () => { if (leg.on) setLegende(false); }, true);
  return { leg, legendeOK, legActive, paintLegendeBtn, setLegende, buildLegende };
}
