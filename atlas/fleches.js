// ---------- Flèches vers les parties et écartement des parties (extrait d'app.js)
// installer(ATLAS) pose les écouteurs et renvoie les fonctions dont le reste de l'atlas a besoin.
// ATLAS (défini dans app.js) donne accès à l'état partagé de l'atlas : ATLAS.SYS, ATLAS.organs, ATLAS.camera, ATLAS.select()…
import * as THREE from 'three';
import { $ } from './commun.js?v=185a93bec2';

export function installer(ATLAS) {
  try { ATLAS.showArrows = localStorage.getItem('atlas-fleches') !== '0'; } catch { /* stockage indisponible */ }
  // « Cacher les noms » : pour se tester sur un schéma fléché, les étiquettes (et la liste des parties) sont floutées ;
  // un clic sur une étiquette ou une partie dévoile ce nom seulement. Choix gardé sur l'appareil.
  let cacheNoms = false;
  try { cacheNoms = localStorage.getItem('atlas-cache-noms') === '1'; } catch { /* stockage indisponible */ }
  const bCacheNoms = $('bCacheNoms');
  const bPlusNoms = $('bPlusNoms');   // « +12 noms » : étiquettes qui ne tiennent pas dans la place libre ; ranger la fiche en libère
  bPlusNoms.addEventListener('click', () => ATLAS.card.querySelector(':scope > .fold')?.click());
  const nomsCaches = () => cacheNoms && !callouts.hidden;
  function revelerNom(i) {
    cBox.children[i]?.classList.add('montre');
    ATLAS.card.querySelector(`.part[data-i="${i}"]`)?.classList.add('montre');
  }
  function peindreCacheNoms() {
    bCacheNoms.setAttribute('aria-pressed', String(cacheNoms));
    bCacheNoms.querySelector('span').textContent = cacheNoms ? 'Montrer les noms' : 'Cacher les noms';
    document.querySelectorAll('.clabel.montre, .compo .part.montre').forEach((x) => x.classList.remove('montre'));
  }
  bCacheNoms.addEventListener('click', () => {
    cacheNoms = !cacheNoms; try { localStorage.setItem('atlas-cache-noms', cacheNoms ? '1' : '0'); } catch { /* */ }
    peindreCacheNoms(); document.body.classList.toggle('cache-noms', nomsCaches());
  });
  peindreCacheNoms();
  const SEP = 0.6;   // écartement : chaque partie s'éloigne du centre de l'organe de 60 % de sa distance
  function updateSeparation(k) {
    for (const m of ATLAS.pickables) {
      const u = m.userData; if (!u.parts) continue;
      if (Math.abs(u.sep - u.sepTarget) < 1e-3) { if (u.sep !== u.sepTarget) u.sep = u.sepTarget; else continue; }
      else u.sep += (u.sepTarget - u.sep) * k;
      const a = m.geometry.attributes.position, arr = a.array, base = u.basePos;
      u.parts.forEach(([, v0, nv], i) => {
        const o = u.partOffs[i], dx = o.x * u.sep * SEP, dy = o.y * u.sep * SEP, dz = o.z * u.sep * SEP;
        for (let j = v0; j < v0 + nv; j++) { arr[j * 3] = base[j * 3] + dx; arr[j * 3 + 1] = base[j * 3 + 1] + dy; arr[j * 3 + 2] = base[j * 3 + 2] + dz; }
      });
      a.needsUpdate = true; m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox();
    }
  }
  const callouts = $('callouts'), cSvg = callouts.querySelector('svg'), cBox = callouts.querySelector('.clabels');
  const arrowHead = (id, col) => `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0.6 0.8L9.4 5L0.6 9.2z" fill="${col}" stroke="#111" stroke-width="0.9" stroke-linejoin="round"/></marker>`;
  // Couleur d'une flèche : les parties très claires (testicule, épididyme, os…) donnaient des flèches blanches sur un organe blanc.
  // On garde la teinte mais on l'assombrit, et l'étiquette prend la même couleur (le code couleur reste le même des deux côtés).
  const lum = (hex) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
  function arrowCol(c) {
    const hsl = c.getHSL({}); if (lum('#' + c.getHexString()) < 0.3) return '#' + c.getHexString();
    return '#' + new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.3 + 0.1), Math.min(hsl.l, 0.34)).getHexString();
  }
  function buildCallouts(m) {
    ATLAS.calloutFor = m;
    cSvg.innerHTML = ''; cBox.innerHTML = '';
    document.body.classList.remove('fleches-serrees');
    if (m === 'legende') { ATLAS.buildLegende(); return; }
    if (!m) return;
    const u = m.userData;
    const court = matchMedia('(max-width: 860px)').matches ? ATLAS.ORG[u.id]?.courts : null;   // téléphone : noms courts sur les étiquettes (schémas très légendés)
    const heads = [];   // une pointe par couleur : « context-stroke » n'est pas dessiné par Chrome, les flèches n'avaient pas de pointe
    const montre = (i) => !u.cote || u.cote.has(i);   // organe pair très découpé : un seul côté fléché (voir setupParts)
    const sides = new Set(u.parts.filter((p, i) => montre(i)).map(([n]) => (n.match(/ · côté \w+$/) || [''])[0]));
    const same = sides.size === 1 ? [...sides][0] : '';   // toutes du même côté : inutile de le répéter sur chaque étiquette
    u.parts.forEach(([nom], i) => {
      if (same && nom.endsWith(same)) nom = nom.slice(0, -same.length);
      const col = arrowCol(u.partStrong[i]);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('stroke', col); path.setAttribute('marker-end', `url(#cArrow${i})`);
      heads.push(arrowHead(`cArrow${i}`, col));
      cSvg.append(path);
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'clabel'; el.style.setProperty('--c', col);
      el.textContent = (court?.[nom] ?? nom).replace(/ \(zone approximative\)/, ' (approx.)');
      if (court?.[nom]) el.title = nom;
      el.addEventListener('pointerenter', () => ATLAS.setHiPart(m, i));
      el.addEventListener('pointerleave', () => ATLAS.setHiPart(m, -1));
      el.addEventListener('click', () => { if (nomsCaches() && !el.classList.contains('montre')) { revelerNom(i); return; } const b = ATLAS.card.querySelector(`.part[data-i="${i}"]`); if (b) b.click(); });
      if (!montre(i)) { el.hidden = true; path.style.display = 'none'; }
      cBox.append(el);
    });
    u.marks.forEach(({ nom }) => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('stroke', 'currentColor'); path.setAttribute('marker-end', 'url(#cArrow)'); path.classList.add('mk');
      cSvg.append(path);
      const el = document.createElement('span'); el.className = 'clabel mark'; el.textContent = court?.[nom] ?? nom; cBox.append(el);
      el.addEventListener('click', () => el.classList.toggle('montre'));
    });
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = heads.join('') + '<marker id="cArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0.6 0.8L9.4 5L0.6 9.2z" fill="currentColor" stroke="#111" stroke-width="0.9" stroke-linejoin="round"/></marker>';
    cSvg.prepend(defs);
  }
  const _a = new THREE.Vector3();
  function drawCallouts() {
    const sel = ATLAS.selected && ATLAS.selected.userData.compo && ATLAS.showArrows && !ATLAS.puzzle.on && ATLAS.selected.visible ? ATLAS.selected : null;
    const m = sel || (ATLAS.legActive() && !ATLAS.selected ? 'legende' : null);
    if (m !== ATLAS.calloutFor) buildCallouts(m);
    callouts.hidden = !m;
    document.body.classList.toggle('cache-noms', !!m && cacheNoms);
    bCacheNoms.hidden = !m;
    if (!m) { bPlusNoms.hidden = true; return; }
    // centré dans le cadre, ou à gauche du bouton « Fiche »/« Mode d'emploi » quand la fiche repliée est en bas (téléphone)
    const fr = ATLAS.card.classList.contains('folded') ? ATLAS.card.getBoundingClientRect() : null;
    const droite = fr && fr.top > ATLAS.host.clientHeight / 2 ? Math.min(ATLAS.frame.r ?? ATLAS.host.clientWidth, fr.left - 4) : (ATLAS.frame.r ?? ATLAS.host.clientWidth);
    bCacheNoms.style.left = Math.max(((ATLAS.frame.l ?? 0) + droite) / 2, (ATLAS.frame.l ?? 0) + bCacheNoms.offsetWidth / 2 + 6) + 'px'; bCacheNoms.style.top = ((ATLAS.frame.b ?? ATLAS.host.clientHeight) - 42) + 'px';
    const W = ATLAS.host.clientWidth, narrow = W <= 860;
    const labels = [...cBox.children], paths = [...cSvg.querySelectorAll('path[marker-end]')];
    const L = [], R = [];
    let pts, u = null;
    if (m === 'legende') {   // légendes du cours : une flèche par terme, sur la pièce de chaque organe (qui suit l'organe si on le déplace)
      pts = ATLAS.leg.items.map((it) => { const o = ATLAS.organs[it.id]; return ATLAS.toPx(_a.copy(it.p).multiplyScalar(o.scale.x).add(o.position)); });
      ATLAS.leg.items.forEach((it, i) => {
        const vis = ATLAS.organs[it.id].visible; labels[i].hidden = !vis; paths[i].style.display = vis ? '' : 'none';
        if (vis) (it.cote === 'g' ? L : R).push(i);
      });
    } else {
      u = m.userData;
      pts = u.partAnchors.map((a, i) => ATLAS.toPx(_a.copy(a).addScaledVector(u.partOffs[i], u.sep * SEP).multiplyScalar(m.scale.x).add(m.position)));
      for (const mk of u.marks) {
        _a.copy(mk.p); if (mk.part >= 0) _a.addScaledVector(u.partOffs[mk.part], u.sep * SEP);
        pts.push(ATLAS.toPx(_a.multiplyScalar(m.scale.x).add(m.position)));
      }
      const vus = pts.map((p, i) => i).filter((i) => !labels[i].hidden);
      const xs = vus.map((i) => pts[i].x), cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      vus.forEach((i) => ((pts[i].x < cx ? L : R).push(i)));
    }
    const hiOf = (i) => (u ? u.hiPart === i || u.focusPart === i : ATLAS.leg.hi === i);
    // en bas, on laisse la place du bouton « Cacher les noms » (posé 42 px au-dessus du bas du cadre)
    const top = (ATLAS.frame.t ?? 0) + 6, bot = (ATLAS.frame.b ?? ATLAS.host.clientHeight) - 48;
    // trop d'étiquettes pour la hauteur libre (bouche : 15 par côté) → étiquettes plus petites, et fiche plus basse sur téléphone
    const serrees = document.body.classList.contains('fleches-serrees'), gap = narrow ? (serrees ? 15 : 18) : (serrees ? 17 : 21);
    let deborde = false, reste = 0;
    // obstacles : boussole (ordinateur), menu, titre, boutons Guide et Étude, bouton de la fiche repliée
    const fiche = ATLAS.card.classList.contains('folded') ? ATLAS.card : null;   // fiche repliée : un bouton « Fiche » (en haut à droite sur ordinateur, en bas sur téléphone)
    const obst = [$('gizmo'), ...$('top').children, fiche].filter((e) => e && !e.hidden && e.getClientRects().length).map((e) => e.getBoundingClientRect());
    const hr = ATLAS.host.getBoundingClientRect();
    for (let [side, ids] of [['l', L], ['r', R]]) {
      if (!ids.length) continue;
      ids.sort((a, b) => pts[a].y - pts[b].y);
      const edge = side === 'l' ? Math.min(...ids.map((i) => pts[i].x)) - (narrow ? 26 : 48) : Math.max(...ids.map((i) => pts[i].x)) + (narrow ? 26 : 48);
      // place entre le panneau et l'organe : un nom trop long passe sur deux lignes au lieu de déborder sur l'organe ou hors de l'écran
      const place = Math.max(narrow ? 90 : 120, side === 'l' ? edge - (ATLAS.frame.l ?? 0) - 4 : (ATLAS.frame.r ?? W) - 4 - edge);
      for (const i of ids) {
        const el = labels[i];
        if (el.classList.contains('wrap')) { el.classList.remove('wrap'); el.style.maxWidth = ''; }
        if (el.offsetWidth > place) { el.classList.add('wrap'); el.style.maxWidth = place + 'px'; }
      }
      // on étale les étiquettes pour qu'elles ne se chevauchent pas (selon leur hauteur), en restant entre les panneaux
      // colonne d'étiquettes (en x) : celle qui passerait sous la boussole ou le titre commence sous eux ;
      // sur téléphone, celle qui passerait sous le bouton « Fiche » (fiche repliée, en bas à droite) s'arrête au-dessus
      const lw = Math.max(...ids.map((i) => labels[i].offsetWidth));
      const x0 = side === 'l' ? Math.max((ATLAS.frame.l ?? 0) + 4, edge - lw) : Math.min(edge, (ATLAS.frame.r ?? W) - 4 - lw);
      const x1 = side === 'l' ? Math.max(edge, (ATLAS.frame.l ?? 0) + 4 + lw) : Math.min((ATLAS.frame.r ?? W) - 4, edge + lw);
      const enX = (o) => x1 > o.left - hr.left && x0 < o.right - hr.left;
      let haut = top, bas = bot;
      for (const o of obst) {
        if (!enX(o)) continue;
        if (o.bottom - hr.top < top + (bot - top) / 3) haut = Math.max(haut, o.bottom - hr.top + 4);
        else if (o.top - hr.top > bot - (bot - top) / 3) bas = Math.min(bas, o.top - hr.top - 4);
      }
      const haute = (i) => Math.max(gap, labels[i].offsetHeight + 3);
      // celles qui ne tiennent pas sont retirées (dans l'ordre de la composition, pour ne pas changer en tournant ;
      // la partie survolée ou choisie garde toujours la sienne) : avant, elles passaient sous la fiche et sous la barre du bas
      let libre = bas - haut; const gardees = new Set();
      for (const i of [...ids].sort((a, b) => hiOf(b) - hiOf(a) || a - b)) { const h = haute(i); if (h > libre) break; libre -= h; gardees.add(i); }
      if (gardees.size < ids.length) deborde = true;
      reste += ids.length - gardees.size;
      for (const i of ids) { const v = gardees.has(i) ? '' : 'hidden'; labels[i].style.visibility = v; paths[i].style.visibility = v; }
      ids = ids.filter((i) => gardees.has(i));
      if (!ids.length) continue;
      const hs = ids.map(haute);
      const ecart = (j) => (hs[j - 1] + hs[j]) / 2;
      const ys = ids.map((i) => pts[i].y);
      for (let j = 1; j < ys.length; j++) ys[j] = Math.max(ys[j], ys[j - 1] + ecart(j));
      const over = ys[ys.length - 1] - (bas - hs[ys.length - 1] / 2);
      if (over > 0) for (let j = ys.length - 1; j >= 0; j--) ys[j] = Math.min(ys[j] - (j === ys.length - 1 ? over : 0), j < ys.length - 1 ? ys[j + 1] - ecart(j + 1) : Infinity);
      if (ys[0] < haut + hs[0] / 2) { const sh = haut + hs[0] / 2 - ys[0]; for (let j = 0; j < ys.length; j++) ys[j] += sh; }
      ids.forEach((i, j) => {
        const el = labels[i], y = ys[j];
        let x = side === 'l' ? Math.max((ATLAS.frame.l ?? 0) + 4 + el.offsetWidth, edge) : Math.min((ATLAS.frame.r ?? W) - 4 - el.offsetWidth, edge);
        el.classList.toggle('r', side === 'r');
        el.style.left = (side === 'l' ? x - el.offsetWidth : x) + 'px'; el.style.top = y + 'px';
        el.classList.toggle('hi', hiOf(i));
        const p = pts[i], sx = side === 'l' ? x + 2 : x - 2, mx = sx + (side === 'l' ? 10 : -10);
        paths[i].setAttribute('d', `M${sx} ${y}L${mx} ${y}L${p.x} ${p.y}`);
        paths[i].classList.toggle('hi', hiOf(i));
      });
    }
    if (deborde && !serrees) document.body.classList.add('fleches-serrees');
    // ranger la fiche ne sert que si elle est ouverte : sinon le bouton ne fait qu'annoncer le nombre de noms retirés
    bPlusNoms.hidden = !reste || !serrees; bPlusNoms.disabled = !!fiche;
    if (!bPlusNoms.hidden) {
      const t = `+${reste} nom${reste > 1 ? 's' : ''}`; if (bPlusNoms.dataset.n !== t) { bPlusNoms.dataset.n = t; bPlusNoms.textContent = t; }
      const dx = (bPlusNoms.offsetWidth + 6) / 2, x = parseFloat(bCacheNoms.style.left);
      bPlusNoms.style.top = bCacheNoms.style.top; bPlusNoms.style.left = x + bCacheNoms.offsetWidth / 2 + 3 + 'px'; bCacheNoms.style.left = x - dx + 'px';
    }
  }
  return { nomsCaches, revelerNom, SEP, updateSeparation, cSvg, cBox, arrowHead, arrowCol, drawCallouts };
}
