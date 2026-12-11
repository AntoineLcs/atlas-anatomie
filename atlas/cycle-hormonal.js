// ---------- Cycle hormonal de la femme sur 28 jours (CM 4 et CM 11) (extrait d'app.js)
// installer(ATLAS) pose les écouteurs et renvoie les fonctions dont le reste de l'atlas a besoin.
// ATLAS (défini dans app.js) donne accès à l'état partagé de l'atlas : ATLAS.SYS, ATLAS.organs, ATLAS.camera, ATLAS.select()…
import * as CY from '../cycle.js?v=d28a66b798';
import * as THREE from 'three';
import { $, esc } from './commun.js?v=185a93bec2';

export function installer(ATLAS) {
  // Bouton « Cycle » en mode Femme (Reproducteur et Endocrine) : graphique FSH, LH, œstrogènes,
  // progestérone avec les phases, curseur rouge déplaçable et pause comme l'ECG. Dans Reproducteur, la coupe agrandie
  // de l'utérus et de l'ovaire suit le jour choisi : stades des follicules, ovulation, corps jaune, épaisseur de l'endomètre.
  const cyc = { on: false, t: 0, pause: false, scrub: false, mesh: null, last: -1, etape: -1 };
  const CYC_JOUR_S = 0.9;   // durée d'un jour à l'écran, en secondes
  const cycDay = () => 1 + (cyc.t / (CYC_JOUR_S * CY.JOURS)) % 1 * CY.JOURS;
  const cycleOK = () => ATLAS.SEXE === 'f' && (ATLAS.SYS_ID === 'reproducteur' || ATLAS.SYS_ID === 'endocrine');
  function paintCycleBtn() { $('bCycle').hidden = !cycleOK(); }
  function buildCycle() {
    $('cycle').innerHTML = `<div class="ecgbar"><button class="btn ecgpause" id="cycPause" type="button"></button>${CY.graphique()}</div>
      <div class="cycleg">${CY.HORMONES.map((h) => `<span><i style="background:${h.coul}"></i>${h.nom}</span>`).join('')}</div>
      <div class="ecgtxt"><strong id="cycPh"></strong><span id="cycJ"></span><p id="cycTx"></p><p class="cycet" id="cycEt"></p>
      <small>Courbes schématiques (niveaux relatifs) · cycle de 28 jours, ovulation vers le jour 14 · glisse la barre rouge pour choisir le jour</small></div>`;
    $('cycPause').addEventListener('click', () => setCyclePause(!cyc.pause));
    const svg = $('cycSvg');
    const scrubTo = (e) => { const r = svg.getBoundingClientRect(); cyc.t = Math.min(0.9999, Math.max(0, (e.clientX - r.left) / r.width)) * CYC_JOUR_S * CY.JOURS; };
    svg.addEventListener('pointerdown', (e) => { e.preventDefault(); cyc.scrub = true; svg.setPointerCapture(e.pointerId); scrubTo(e); });
    svg.addEventListener('pointermove', (e) => { if (cyc.scrub) scrubTo(e); });
    const end = () => { cyc.scrub = false; };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end); svg.addEventListener('lostpointercapture', end);
    setCyclePause(false);
  }
  function setCyclePause(v) {
    cyc.pause = v; const b = $('cycPause'); if (!b) return;
    b.innerHTML = v ? ATLAS.PLAY_ICO : ATLAS.PAUSE_ICO; b.title = v ? 'Reprendre (Espace)' : 'Mettre en pause (Espace)';
    b.setAttribute('aria-label', v ? 'Reprendre le cycle' : 'Mettre en pause le cycle'); b.classList.toggle('on', v);
  }
  addEventListener('keydown', (e) => {
    if (!cyc.on || e.code !== 'Space' || e.repeat || e.target.closest('input, textarea, select, button, [contenteditable]')) return;
    e.preventDefault(); setCyclePause(!cyc.pause);
  });
  // Préparation de la coupe agrandie : à quel stade appartient chaque morceau de follicule, et sur quel point du myomètre
  // chaque sommet de l'endomètre se replie quand il s'amincit.
  function prepCycle(m) {
    const u = m.userData; if (u.cyc) return u.cyc;
    const base = u.basePos, idx = m.geometry.index.array, n = base.length / 3;
    const par = new Int32Array(n).map((_, i) => i);
    const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    for (let t = 0; t < idx.length; t += 3) { const a = find(idx[t]), b = find(idx[t + 1]), c = find(idx[t + 2]); par[b] = a; par[c] = a; }
    const P = (i) => new THREE.Vector3(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]);
    const comps = [];   // { part, stade, verts, centre }
    u.parts.forEach(([nom, v0, nv], pi) => {
      const r = CY.STADE_PARTIE.find(([re]) => re.test(nom)); if (!r) return;
      const groupes = new Map();
      for (let i = v0; i < v0 + nv; i++) { const k = find(i); if (!groupes.has(k)) groupes.set(k, []); groupes.get(k).push(i); }
      for (const verts of groupes.values()) {
        const c = new THREE.Vector3(); for (const i of verts) c.add(P(i)); c.divideScalar(verts.length);
        comps.push({ pi, stade: r[1], verts, centre: c });
      }
    });
    // le plus gros morceau de chaque partie « stade » sert de centre au follicule (antrum et ovocyte s'y rattachent)
    const ancres = [];
    for (const st of ['prim', 'sec', 'mur', 'lib']) {
      const c = comps.filter((o) => o.stade === st).sort((a, b) => b.verts.length - a.verts.length)[0];
      if (c) ancres.push(c);
    }
    for (const o of comps) if (o.stade === 'mur' && !ancres.includes(o)) o.stade = null;   // corona radiata de l'ovocyte libéré : rattachée au follicule rompu
    for (const o of comps) if (!o.stade) {
      const a = ancres.reduce((best, x) => (x.centre.distanceTo(o.centre) < best.centre.distanceTo(o.centre) ? x : best));
      o.stade = a.stade; if (a.stade === 'sec' || a.stade === 'mur') o.centre = a.centre;
    }
    for (const o of comps) if (o.stade === 'sec' || o.stade === 'mur') {
      const a = ancres.find((x) => x.stade === o.stade); if (a && o.centre.distanceTo(a.centre) < u.size * 0.05) o.centre = a.centre;
    }
    const iE = u.parts.findIndex(([nom]) => /^Endomètre/.test(nom)), iM = u.parts.findIndex(([nom]) => /^Myomètre/.test(nom));
    let endo = null;
    if (iE >= 0 && iM >= 0) {
      // point d'appui : moyenne des 10 sommets du myomètre les plus proches, puis lissage sur le maillage (bords sans dents de scie)
      const [, e0, en] = u.parts[iE], [, m0, mn] = u.parts[iM], K = 10, anc = new Float32Array(en * 3);
      const bd = new Float64Array(K), bk = new Int32Array(K);
      for (let i = 0; i < en; i++) {
        const j = e0 + i, x = base[j * 3], y = base[j * 3 + 1], z = base[j * 3 + 2]; bd.fill(Infinity);
        for (let k = m0; k < m0 + mn; k++) {
          const dx = base[k * 3] - x, dy = base[k * 3 + 1] - y, dz = base[k * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz;
          if (d < bd[K - 1]) { let q = K - 1; while (q > 0 && bd[q - 1] > d) { bd[q] = bd[q - 1]; bk[q] = bk[q - 1]; q--; } bd[q] = d; bk[q] = k; }
        }
        for (let q = 0; q < K; q++) for (let a = 0; a < 3; a++) anc[i * 3 + a] += base[bk[q] * 3 + a] / K;
      }
      const voisins = Array.from({ length: en }, () => new Set());
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t] - e0, b = idx[t + 1] - e0, c = idx[t + 2] - e0;
        if (a < 0 || a >= en || b < 0 || b >= en || c < 0 || c >= en) continue;
        voisins[a].add(b).add(c); voisins[b].add(a).add(c); voisins[c].add(a).add(b);
      }
      for (let it = 0; it < 4; it++) {
        const nv = anc.slice();
        for (let i = 0; i < en; i++) { const V = voisins[i]; if (!V.size) continue; for (let a = 0; a < 3; a++) { let sum = anc[i * 3 + a]; for (const w of V) sum += anc[w * 3 + a]; nv[i * 3 + a] = sum / (V.size + 1); } }
        anc.set(nv);
      }
      endo = { e0, en, anc, coul: u.partCols[iE].clone() };
    }
    return (u.cyc = { comps, endo });
  }
  const _cycCol = new THREE.Color(), _cycSang = new THREE.Color('#a3283a');
  function applyCycle3D(m, d) {
    const u = m.userData, C = prepCycle(m), a = m.geometry.attributes.position, arr = a.array, base = u.basePos;
    for (const o of C.comps) {
      const s = Math.max(0.001, CY.cle(o.stade, d)), c = o.centre;
      for (const i of o.verts) for (let k = 0; k < 3; k++) arr[i * 3 + k] = c.getComponent(k) + (base[i * 3 + k] - c.getComponent(k)) * s;
    }
    if (C.endo) {
      const s = CY.cle('endo', d), { e0, en, anc } = C.endo;
      for (let i = 0; i < en; i++) for (let k = 0; k < 3; k++) { const j = (e0 + i) * 3 + k; arr[j] = anc[i * 3 + k] + (base[j] - anc[i * 3 + k]) * s; }
      // pendant les règles l'endomètre qui se détache est rouge sang
      const col = m.geometry.attributes.color;
      if (col) {
        _cycCol.copy(C.endo.coul).lerp(_cycSang, CY.cle('regles', d)); const ca = col.array;
        for (let i = e0; i < e0 + en; i++) { ca[i * 3] = _cycCol.r; ca[i * 3 + 1] = _cycCol.g; ca[i * 3 + 2] = _cycCol.b; }
        col.needsUpdate = true;
      }
    }
    a.needsUpdate = true;
  }
  function stepCycle(dt) {
    if (!cyc.pause && !cyc.scrub) cyc.t += dt;
    const d = cycDay(), xc = (d - 1) / CY.JOURS * 400;
    $('cycCur')?.setAttribute('x1', xc); $('cycCur')?.setAttribute('x2', xc);
    const jour = Math.floor(d);
    if (jour !== cyc.last) { cyc.last = jour; $('cycJ').textContent = `Jour ${jour}`; }
    const e = CY.ETAPES.findIndex(([a, b]) => d >= a && d < b);
    if (e !== cyc.etape && e >= 0) {
      cyc.etape = e; const [, , titre, texte, ov, en] = CY.ETAPES[e];
      $('cycPh').textContent = titre; $('cycTx').textContent = texte;
      $('cycEt').innerHTML = `<b>Ovaire :</b> ${esc(ov)}<br><b>Endomètre :</b> ${esc(en)}`;
    }
    const m = cyc.mesh;
    if (m) { m.userData.sep = 0; m.userData.sepTarget = 0; applyCycle3D(m, d); }
  }
  function resetCycleMesh() {
    const m = cyc.mesh; if (!m) return;
    const a = m.geometry.attributes.position; a.array.set(m.userData.basePos); a.needsUpdate = true;
    if (m.userData.cyc) ATLAS.paintParts(m);
    m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox();
  }
  function setCycle(v) {
    if (cyc.on && !v) resetCycleMesh();
    cyc.on = v; cyc.t = 0; cyc.pause = false; cyc.scrub = false; cyc.last = -1; cyc.etape = -1;
    cyc.mesh = v && ATLAS.SYS_ID === 'reproducteur' && ATLAS.organs.coupe_uterus?.userData.parts ? ATLAS.organs.coupe_uterus : null;
    $('bCycle').classList.toggle('on', v); $('bCycle').setAttribute('aria-pressed', String(v));
    $('cycle').hidden = !v;
    if (v) {
      if (ATLAS.beat.on) ATLAS.setBeat(false);
      buildCycle(); ATLAS.setExplode(0); ATLAS.select(null, false);
      if (matchMedia('(max-width: 860px)').matches && !ATLAS.foldState.card) { ATLAS.foldState.card = true; ATLAS.paintFold('card'); }   // téléphone : la fiche se range pour laisser voir la coupe (sans le retenir)
      if (cyc.mesh) { const u = cyc.mesh.userData; u.sepTarget = 0; u.sep = 0; ATLAS.focusTarget = ATLAS.worldPos(cyc.mesh); }
    } else if (!ATLAS.selected) ATLAS.focusTarget = ATLAS.HOME_TARGET.clone();
  }
  $('bCycle').addEventListener('click', () => { ATLAS.stopIntro(); if (ATLAS.puzzle.on || ATLAS.quiz.on) return; setCycle(!cyc.on); });
  for (const b of ['bPuzzle', 'bQuiz', 'bExam', 'bBeat']) $(b).addEventListener('click', () => { if (cyc.on) setCycle(false); }, true);
  return { cyc, paintCycleBtn, stepCycle, setCycle };
}
