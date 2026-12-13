// ---------- Puzzle (extrait d'app.js)
// installer(ATLAS) pose les écouteurs et renvoie les fonctions dont le reste de l'atlas a besoin.
// ATLAS (défini dans app.js) donne accès à l'état partagé de l'atlas : ATLAS.SYS, ATLAS.organs, ATLAS.camera, ATLAS.select()…
import * as THREE from 'three';
import { $, esc, reduceMotion, tactile } from './commun.js?v=185a93bec2';

export function installer(ATLAS) {
  const GHOST = new THREE.Color(0x6b8088), GHOST_NEAR = new THREE.Color(0x0d7480);
  const PUZZLE_CAM = new THREE.Vector3(0, 0, 3.9);
  const puzzle = { on: false, narrow: false, done: false, start: 0, end: 0, errors: 0, hints: 0, msg: '', cls: '', lastGrab: null, timer: null };
  function isShown(m) {
    // hors Corps entier : une pièce masquée revient pendant le puzzle (toutes les pièces y servent)
    if (ATLAS.cyc.on && m === ATLAS.cyc.mesh) return true;   // cycle hormonal : la coupe utérus-ovaire reste visible
    if (ATLAS.leg.on && !puzzle.on && ATLAS.SYS.LEGENDE?.cacher?.includes(m.userData.id)) return false;   // légendes du cours : les coupes agrandies boucheraient la vue
    if (!ATLAS.SYS.composite) return puzzle.on || !m.userData.hidden;
    const L = ATLAS.layers[ATLAS.ORG[m.userData.id].sys];
    return L.on && !m.userData.hidden;
  }
  function activePickables() { return puzzle.on ? ATLAS.pickables.filter((m) => !m.userData.placed) : ATLAS.pickables.filter(isShown); }
  const placedCount = () => ATLAS.pickables.filter((m) => m.userData.placed).length;

  function makeSlots(narrow, n) {
    // Bac de pièces autour du corps ; s'agrandit quand il y a beaucoup de pièces (squelette : 33)
    const out = [];
    if (narrow) {
      const xs = n > 16 ? [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75] : [-0.48, -0.16, 0.16, 0.48];
      const half = Math.ceil(Math.ceil(n / xs.length) / 2), step = n > 16 ? 0.29 : 0.32;
      for (let r = 0; r < half; r++) for (const sgn of [1, -1]) for (const x of xs) out.push(new THREE.Vector3(x, sgn * (1.18 + r * step), 0.15));
      Object.assign(puzzle, { mw: 2 * Math.max(...xs) + 0.3, mh: 2 * (1.18 + (half - 1) * step) + 0.35, fit: step * 0.85 });
    } else {
      const xs = n > 16 ? [0.72, 1.08, 1.44] : [0.85, 1.25];
      const rows = Math.ceil(n / (2 * xs.length)), step = Math.min(0.52, 1.7 / Math.max(1, rows - 1));
      for (let r = 0; r < rows; r++) for (const x of xs) for (const sgn of [-1, 1]) out.push(new THREE.Vector3(sgn * x, 0.85 - r * step, 0.15));
      Object.assign(puzzle, { mw: 2 * Math.max(...xs) + 0.35, mh: 2.25, fit: Math.min(0.3, step * 0.85) });
    }
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }
  function toPx(v) {
    const p = v.clone().project(ATLAS.camera);
    return { x: (p.x + 1) * ATLAS.host.clientWidth / 2, y: (1 - p.y) * ATLAS.host.clientHeight / 2 };
  }
  function screenDist(a, b) { const A = toPx(a), B = toPx(b); return Math.hypot(A.x - B.x, A.y - B.y); }
  function snapPx() {
    // 0,07 unité de scène convertie en pixels, au moins 24 px pour rester confortable au doigt
    return Math.max(24, screenDist(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.07, 0, 0)));
  }

  function startPuzzle() {
    ATLAS.clearUndo();
    ATLAS.select(null, false); ATLAS.stopIntro(); ATLAS.setExplode(0);
    Object.assign(puzzle, { on: true, done: false, errors: 0, hints: 0, msg: '', cls: '', lastGrab: null, start: performance.now(), narrow: ATLAS.host.clientWidth <= 860 });
    document.body.classList.add('puzzle-on'); $('bPuzzle').classList.add('on'); $('bPuzzle').setAttribute('aria-pressed', 'true');
    const slots = makeSlots(puzzle.narrow, ATLAS.pickables.length);
    const fit = puzzle.fit;
    ATLAS.pickables.forEach((m, i) => {
      const u = m.userData;
      Object.assign(u, { placed: false, snapped: false, hintT: 0, pzScale: Math.min(ATLAS.SYS.pzMax ?? 1, fit / u.size) });
      u.slot.copy(slots[i]); u.dragTarget.copy(u.slot).sub(u.home);
      u.ghost.visible = true;
    });
    ATLAS.camAnim = { from: ATLAS.camera.position.clone(), to: PUZZLE_CAM.clone(), t: 0 };
    ATLAS.focusTarget = ATLAS.HOME_TARGET.clone();
    clearInterval(puzzle.timer); puzzle.timer = setInterval(updateTime, 1000);
    renderPuzzleCard(); updateList();
  }
  function stopPuzzle() {
    ATLAS.clearUndo();
    puzzle.on = false; clearInterval(puzzle.timer);
    document.body.classList.remove('puzzle-on'); $('bPuzzle').classList.remove('on'); $('bPuzzle').setAttribute('aria-pressed', 'false');
    ATLAS.pickables.forEach((m) => { const u = m.userData; u.placed = false; u.snapped = false; u.hintT = 0; u.dragTarget.set(0, 0, 0); u.ghost.visible = false; });
    ATLAS.controls.autoRotate = false;
    ATLAS.card.classList.remove('pz', 'finished'); ATLAS.renderCard(null); updateList();
  }
  $('bPuzzle').addEventListener('click', () => (puzzle.on ? stopPuzzle() : startPuzzle()));

  function puzzleDragUpdate(m) {
    const u = m.userData;
    const free = u.home.clone().add(u.drag);
    u.near = screenDist(free, u.home);
    u.snapped = u.near < snapPx();
  }
  function puzzleDrop(m) {
    const u = m.userData;
    const free = u.home.clone().add(u.drag);
    const thr = snapPx();
    if (screenDist(free, u.home) < thr) {
      u.placed = true; u.snapped = false; u.hintT = 0;
      u.drag.set(0, 0, 0); u.dragTarget.set(0, 0, 0);
      u.ghost.visible = false;
      flash(m, 0x2f8a4c);
      setMsg(`${ATLAS.ORG[u.id].nom} : bien placé !`, 'good');
      if (placedCount() === ATLAS.pickables.length) return finishPuzzle();
    } else {
      u.snapped = false;
      const wrong = ATLAS.pickables.find((o) => o !== m && screenDist(free, o.userData.home) < thr * 0.8);
      if (wrong) {
        puzzle.errors++;
        flash(m, 0xb5473a);
        u.dragTarget.copy(u.slot).sub(u.home);
        setMsg(`Pas ici : cette place est celle de « ${ATLAS.ORG[wrong.userData.id].nom} ». La pièce retourne sur le côté.`, 'bad');
      } else {
        u.dragTarget.copy(u.drag);        // posée librement, sans pénalité
        setMsg('', '');
      }
    }
    renderPuzzleCard(); updateList();
  }
  function giveHint() {
    const left = ATLAS.pickables.filter((m) => !m.userData.placed);
    if (!left.length) return;
    const m = puzzle.lastGrab && !puzzle.lastGrab.userData.placed ? puzzle.lastGrab : left[Math.floor(Math.random() * left.length)];
    puzzle.hints++;
    m.userData.hintT = 3;
    setMsg(`Indice : ${ATLAS.ORG[m.userData.id].nom} et sa place clignotent.`, '');
    renderPuzzleCard();
  }
  function updateGhost(m, dt, grabbed) {
    const u = m.userData, gm = u.ghost.material;
    if (u.hintT > 0) u.hintT -= dt;
    let target = 0.1, near = false;
    if (grabbed && u.near !== undefined) {
      const thr = snapPx();
      if (u.near < thr * 2.5) { near = true; target = 0.18 + 0.27 * (1 - Math.min(1, u.near / (thr * 2.5))); }
    }
    if (u.hintT > 0) { near = true; target = 0.3 + 0.2 * Math.sin(performance.now() / 120); }
    gm.color.lerp(near ? GHOST_NEAR : GHOST, 0.2);
    gm.opacity += (target - gm.opacity) * 0.2;
  }
  function setMsg(t, cls) { puzzle.msg = t; puzzle.cls = cls; }
  function fmt(ms) { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  function updateTime() { const el = $('pzTime'); if (el && puzzle.on && !puzzle.done) el.textContent = fmt(performance.now() - puzzle.start); }
  function readBest() { try { return +localStorage.getItem(`atlas-${ATLAS.SYS_ID}-puzzle-best`) || 0; } catch { return 0; } }
  function writeBest(ms) { try { localStorage.setItem(`atlas-${ATLAS.SYS_ID}-puzzle-best`, String(ms)); } catch {} }

  function finishPuzzle() {
    puzzle.done = true; puzzle.end = performance.now(); clearInterval(puzzle.timer);
    ATLAS.clearUndo();
    const ms = puzzle.end - puzzle.start;
    const pen = puzzle.errors + 2 * puzzle.hints;
    puzzle.stars = pen === 0 ? 3 : pen <= 3 ? 2 : 1;
    const best = readBest();
    puzzle.record = !best || ms < best;
    if (puzzle.record) writeBest(ms);
    puzzle.best = puzzle.record ? ms : best;
    ATLAS.pickables.forEach((m, i) => setTimeout(() => flash(m, 0x2f8a4c), i * 80));
    ATLAS.controls.autoRotate = !reduceMotion;
    renderPuzzleCard(); updateList();
  }

  function renderPuzzleCard() {
    const n = placedCount(), N = ATLAS.pickables.length;
    ATLAS.rangerModeEmploi(false);   // la carte du puzzle s'affiche, même sur écran moyen
    ATLAS.card.classList.remove('welcome'); ATLAS.card.classList.add('pz');
    ATLAS.card.classList.toggle('finished', puzzle.done);
    if (puzzle.done) {
      const ms = puzzle.end - puzzle.start;
      ATLAS.card.innerHTML = `
        <div class="eyebrow">Mode puzzle</div>
        <h3>Puzzle terminé !</h3>
        <div class="stars" aria-label="${puzzle.stars} étoiles sur 3">${'★'.repeat(puzzle.stars)}<span>${'★'.repeat(3 - puzzle.stars)}</span></div>
        <dl class="stats">
          <div><dt>Temps</dt><dd>${fmt(ms)}</dd></div>
          <div><dt>Erreurs</dt><dd>${puzzle.errors}</dd></div>
          <div><dt>Indices</dt><dd>${puzzle.hints}</dd></div>
        </dl>
        <p class="best">${puzzle.record ? 'Nouveau record sur cet appareil.' : `Ton record : ${fmt(puzzle.best)}.`} Trois étoiles = aucune erreur et aucun indice.</p>
        <div class="row" style="margin-top:14px"><button class="btn primary" id="pzRestart" type="button">Rejouer</button><button class="btn ghost" id="pzQuit" type="button">Retour à l’atlas</button></div>`;
    } else {
      ATLAS.card.innerHTML = `
        <div class="eyebrow">Mode puzzle</div>
        <h3>Remets chaque organe à sa place</h3>
        <p class="pz-help">${tactile ? 'Attrape une pièce sur le côté et glisse-la sur sa silhouette grise. Elle s’aimante quand tu es assez près. Tu peux tourner la vue en glissant dans le vide.' : 'Attrape une pièce sur le côté avec le clic droit et glisse-la sur sa silhouette grise. Elle s’aimante quand tu es assez près. Tourne la vue avec la boussole en haut à droite.'}</p>
        <div class="pz-head"><span class="pz-count"><b>${n}</b> / ${N} placés</span><span class="pz-count" id="pzTime">${fmt(performance.now() - puzzle.start)}</span></div>
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${N}" aria-valuenow="${n}"><i style="width:${(n / N) * 100}%"></i></div>
        <p class="feedback ${puzzle.cls}" aria-live="polite">${esc(puzzle.msg)}</p>
        <dl class="stats">
          <div><dt>Restants</dt><dd>${N - n}</dd></div>
          <div><dt>Erreurs</dt><dd>${puzzle.errors}</dd></div>
          <div><dt>Indices</dt><dd>${puzzle.hints}</dd></div>
        </dl>
        <div class="row"><button class="btn ghost" id="pzHint" type="button">Indice</button><button class="btn ghost" id="pzRestart" type="button">Recommencer</button><button class="btn ghost" id="pzQuit" type="button">Quitter</button></div>`;
      $('pzHint').addEventListener('click', giveHint);
    }
    $('pzRestart').addEventListener('click', startPuzzle);
    $('pzQuit').addEventListener('click', stopPuzzle);
  }
  function updateList() {
    document.querySelectorAll('.item').forEach((b) => {
      const m = ATLAS.organs[b.dataset.id];
      b.classList.toggle('done', !!(puzzle.on && m && m.userData.placed));
    });
  }
  // Éclair de couleur sur une pièce (bonne place en vert, erreur en rouge), estompé dans la boucle d'animation
  const flashes = new Map();
  function flash(m, hex) { if (m) flashes.set(m, { color: new THREE.Color(hex), t: 1 }); }
  return { flashes, GHOST, PUZZLE_CAM, puzzle, isShown, activePickables, toPx, stopPuzzle, puzzleDragUpdate, puzzleDrop, updateGhost, setMsg, renderPuzzleCard, updateList };
}
