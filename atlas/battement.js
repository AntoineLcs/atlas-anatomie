// ---------- Cœur qui bat : cycle cardiaque et ECG (CM 7) (extrait d'app.js)
// installer(ATLAS) pose les écouteurs et renvoie les fonctions dont le reste de l'atlas a besoin.
// ATLAS (défini dans app.js) donne accès à l'état partagé de l'atlas : ATLAS.SYS, ATLAS.organs, ATLAS.camera, ATLAS.select()…
import * as THREE from 'three';
import { $ } from './commun.js?v=185a93bec2';

export function installer(ATLAS) {
  // Un cycle de 0,8 s (75 battements par minute), joué 2 fois plus lentement. Les cavités se contractent, les valves s'allument
  // en vert quand elles sont ouvertes et en rouge quand elles sont fermées, un curseur suit l'ECG.
  // Bouton pause (ou Espace) et curseur rouge déplaçable à la souris ou au doigt : le cœur suit la position du curseur.
  const CYCLE = 0.8, LENT = 2;
  const PHASES = [
    [0, 0.10, 'Systole atriale', 'Les atriums se contractent et finissent de remplir les ventricules. Sur l’ECG : onde P (dépolarisation des atriums).'],
    [0.10, 0.15, 'Contraction isovolumique', 'Les ventricules se contractent, les valves atrio-ventriculaires se ferment : 1er bruit (B1). Toutes les valves sont fermées. Sur l’ECG : complexe QRS.'],
    [0.15, 0.40, 'Éjection ventriculaire', 'Les valves sigmoïdes s’ouvrent : le sang part dans l’aorte et le tronc pulmonaire. Sur l’ECG : segment ST puis onde T (repolarisation).'],
    [0.40, 0.48, 'Relaxation isovolumique', 'Les ventricules se relâchent, les valves sigmoïdes se ferment : 2e bruit (B2). Toutes les valves sont fermées.'],
    [0.48, 0.80, 'Remplissage ventriculaire', 'Diastole : les valves atrio-ventriculaires s’ouvrent et le sang passe des atriums aux ventricules.'],
  ];
  const VALVES = { tricuspide: 'av', mitrale: 'av', pulmonaire: 'sig', aortique: 'sig' };
  const phaseT = () => (ATLAS.beat.t / LENT) % CYCLE;
  function valveOpen(id) { const p = phaseT(); return VALVES[id] === 'av' ? (p < 0.10 || p >= 0.48) : (p >= 0.15 && p < 0.40); }
  function ecg(x) {   // tracé schématique d'un cycle, x en secondes
    const g = (c, w, a) => a * Math.exp(-(((x - c) / w) ** 2));
    return g(0.05, 0.022, 0.13) + g(0.118, 0.006, -0.1) + g(0.13, 0.008, 1) + g(0.143, 0.007, -0.25) + g(0.31, 0.04, 0.28);
  }
  function buildEcg() {
    const W = 400, H = 70, pts = [];
    for (let i = 0; i <= 400; i++) { const x = (i / 400) * CYCLE; pts.push(`${(i / 400 * W).toFixed(1)},${(H * 0.72 - ecg(x) * H * 0.6).toFixed(1)}`); }
    const bands = PHASES.map(([a, b], i) => `<rect x="${a / CYCLE * W}" y="0" width="${(b - a) / CYCLE * W}" height="${H}" class="band b${i}"/>`).join('');
    $('ecg').innerHTML = `<div class="ecgbar"><button class="btn ecgpause" id="ecgPause" type="button"></button>
      <svg id="ecgSvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${bands}<polyline points="${pts.join(' ')}"/><line id="ecgCur" x1="0" x2="0" y1="0" y2="${H}"/></svg></div>
      <div class="ecgtxt"><strong id="ecgPh"></strong><span id="ecgSnd"></span><p id="ecgTx"></p><p id="ecgInf" class="ecginf" hidden></p><small>Ralenti 2 fois · vert : valve ouverte, rouge : fermée${ATLAS.organs.conduction ? ' · jaune vif : influx électrique' : ''} · glisse la barre rouge pour parcourir le cycle</small></div>`;
    $('ecgPause').addEventListener('click', () => setBeatPause(!ATLAS.beat.pause));
    const svg = $('ecgSvg');
    const scrubTo = (e) => { const r = svg.getBoundingClientRect(); ATLAS.beat.t = Math.min(0.9999, Math.max(0, (e.clientX - r.left) / r.width)) * CYCLE * LENT; };
    svg.addEventListener('pointerdown', (e) => { e.preventDefault(); ATLAS.beat.scrub = true; svg.setPointerCapture(e.pointerId); scrubTo(e); });
    svg.addEventListener('pointermove', (e) => { if (ATLAS.beat.scrub) scrubTo(e); });
    const end = () => { ATLAS.beat.scrub = false; };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end); svg.addEventListener('lostpointercapture', end);
    setBeatPause(false);
  }
  const PAUSE_ICO = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  const PLAY_ICO = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L8.5 4.64A1 1 0 0 0 7 5.5z"/></svg>';
  function setBeatPause(v) {
    ATLAS.beat.pause = v; const b = $('ecgPause'); if (!b) return;
    b.innerHTML = v ? PLAY_ICO : PAUSE_ICO; b.title = v ? 'Reprendre (Espace)' : 'Mettre en pause (Espace)';
    b.setAttribute('aria-label', v ? 'Reprendre les battements' : 'Mettre en pause les battements'); b.classList.toggle('on', v);
  }
  addEventListener('keydown', (e) => {
    if (!ATLAS.beat.on || e.code !== 'Space' || e.repeat || e.target.closest('input, textarea, select, button, [contenteditable]')) return;
    e.preventDefault(); setBeatPause(!ATLAS.beat.pause);
  });
  // Influx électrique (système de conduction, CM 7 diapos 24-25) : instants en secondes du cycle, alignés sur l'ECG ci-dessus
  const INFLUX = [
    [0, 0.03, 'Influx : le nœud sino-atrial se dépolarise et l’onde gagne les atriums (onde P).'],
    [0.03, 0.09, 'Influx : ralenti dans le nœud atrio-ventriculaire, le temps que les atriums se vident.'],
    [0.09, 0.12, 'Influx : faisceau de His, puis branches droite et gauche le long du septum.'],
    [0.12, 0.16, 'Influx : fibres de Purkinje, les ventricules se dépolarisent ensemble (QRS).'],
    [0.16, 0.40, 'Les ventricules restent dépolarisés puis se repolarisent (onde T).'],
    [0.40, 0.80, 'Le nœud sino-atrial se recharge lentement (potentiel entraîneur) avant le prochain battement.'],
  ];
  const C_DIM = new THREE.Color('#7a6218'), C_VIF = new THREE.Color('#fff176'), _ci = new THREE.Color(), _co = new THREE.Vector3();
  function stepInflux(p, sAtr, sVen) {
    const k = ATLAS.organs.conduction, m = ATLAS.organs.coeur;
    if (!k?.userData.activ || !k.userData.parts) return;
    const u = k.userData, A = u.activ, S = u.suit, col = k.geometry.attributes.color.array, arr = k.geometry.attributes.position.array, base = u.basePos;
    k.material.color.set(0xffffff);
    const cs = m?.userData.partBoxes ? m.userData.partBoxes.map((b) => b.getCenter(new THREE.Vector3())) : null;
    const off = _co.copy(u.home).sub(m ? m.userData.home : u.home);   // repère du cœur = repère de la conduction + off
    for (let j = 0, n = A.length; j < n; j++) {
      const t = A[j] / 255 * 0.2, d = p - t;
      const g = d >= 0 && d < 0.1 ? Math.pow(1 - d / 0.1, 1.5) : 0;   // s'allume à l'arrivée de l'influx puis s'éteint
      _ci.copy(C_DIM).lerp(C_VIF, g);
      col[j * 3] = _ci.r; col[j * 3 + 1] = _ci.g; col[j * 3 + 2] = _ci.b;
      if (cs) {   // suit la contraction de sa cavité (atrium droit ou ventricule)
        const c = cs[S[j]], s = S[j] === 0 || S[j] === 2 ? sAtr : sVen;
        for (let a = 0; a < 3; a++) { const o = off.getComponent(a), cc = c.getComponent(a); arr[j * 3 + a] = cc + (base[j * 3 + a] + o - cc) * s - o; }
      }
    }
    k.geometry.attributes.color.needsUpdate = true; k.geometry.attributes.position.needsUpdate = true;
    const i = INFLUX.findIndex(([a, b]) => p >= a && p < b), el = $('ecgInf');
    if (el) { el.hidden = k.userData.hidden; if (el.dataset.i !== String(i)) { el.dataset.i = String(i); el.textContent = INFLUX[i]?.[2] ?? ''; } }
  }
  function resetInflux() {
    const k = ATLAS.organs.conduction; if (!k?.userData.parts) return;
    k.geometry.attributes.position.array.set(k.userData.basePos); k.geometry.attributes.position.needsUpdate = true;
    ATLAS.paintParts(k);
  }
  let lastPh = -1;
  function stepBeat(dt) {
    if (!ATLAS.beat.pause && !ATLAS.beat.scrub) ATLAS.beat.t += dt;
    const p = phaseT(), m = ATLAS.organs.coeur;
    $('ecgCur')?.setAttribute('x1', p / CYCLE * 400); $('ecgCur')?.setAttribute('x2', p / CYCLE * 400);
    const ph = PHASES.findIndex(([a, b]) => p >= a && p < b);
    if (ph !== lastPh) {
      lastPh = ph; $('ecgPh').textContent = PHASES[ph][2]; $('ecgTx').textContent = PHASES[ph][3];
      $('ecgSnd').textContent = ph === 1 ? 'B1 « boum »' : ph === 3 ? 'B2 « ta »' : '';
    }
    const sAtr = p < 0.10 ? 1 - 0.07 * Math.sin(Math.PI * p / 0.10) : 1;
    const sVen = p >= 0.10 && p < 0.45 ? 1 - 0.09 * Math.sin(Math.PI * Math.min(1, (p - 0.10) / 0.32)) : 1;
    stepInflux(p, sAtr, sVen);
    if (!m || !m.userData.parts) return;
    const u = m.userData, arr = m.geometry.attributes.position.array, base = u.basePos;
    u.parts.forEach(([nom, v0, nv], i) => {
      const s = /^Atrium/.test(nom) ? sAtr : sVen, c = u.partBoxes[i].getCenter(_bc);
      for (let j = v0; j < v0 + nv; j++) for (let a = 0; a < 3; a++) arr[j * 3 + a] = c.getComponent(a) + (base[j * 3 + a] - c.getComponent(a)) * s;
    });
    m.geometry.attributes.position.needsUpdate = true;
  }
  const _bc = new THREE.Vector3();
  function setBeat(v) {
    ATLAS.beat.on = v; ATLAS.beat.t = 0; ATLAS.beat.pause = false; ATLAS.beat.scrub = false; lastPh = -1;
    $('bBeat').classList.toggle('on', v); $('bBeat').setAttribute('aria-pressed', String(v));
    $('ecg').hidden = !v;
    if (v) {
      buildEcg(); ATLAS.setExplode(0); ATLAS.select(null, false); if (ATLAS.organs.coeur) ATLAS.focusTarget = ATLAS.worldPos(ATLAS.organs.coeur);
      const m = ATLAS.organs.coeur; if (m?.userData.parts) { m.userData.sepTarget = 0; m.userData.sep = 0; }
      const k = ATLAS.organs.conduction; if (k?.userData.parts) { k.userData.sepTarget = 0; k.userData.sep = 0; k.userData.compo = false; k.userData.focusPart = null; }
    } else {
      const m = ATLAS.organs.coeur;
      if (m?.userData.parts) { m.geometry.attributes.position.array.set(m.userData.basePos); m.geometry.attributes.position.needsUpdate = true; }
      resetInflux();
      for (const id of Object.keys(VALVES)) if (ATLAS.organs[id]) { ATLAS.organs[id].material.emissive.set(ATLAS.ORG[id].couleur); ATLAS.organs[id].material.color.set(ATLAS.ORG[id].couleur); }
      if (!ATLAS.selected) ATLAS.focusTarget = ATLAS.HOME_TARGET.clone();
    }
  }
  $('bBeat').addEventListener('click', () => { ATLAS.stopIntro(); if (ATLAS.puzzle.on || ATLAS.quiz.on) return; setBeat(!ATLAS.beat.on); });
  for (const b of ['bPuzzle', 'bQuiz']) $(b).addEventListener('click', () => { if (ATLAS.beat.on) setBeat(false); }, true);
  return { VALVES, valveOpen, PAUSE_ICO, PLAY_ICO, stepBeat, setBeat };
}
