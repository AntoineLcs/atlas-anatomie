import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SYSTEMES, ORDRE, BIENTOT, DEV } from './systemes.js?v=60c28f9376';
import * as CY from './cycle.js?v=d28a66b798';
import { LANG, choisirLangue, traduireObjet, observer, lettre } from './i18n.js?v=1adf77ffe5';
import { REV, saveRev, POIDS, POIDS_NEUF, revEtat } from './revision.js?v=f53ac12004';
import { initEtude, ouvrirEtude, fermerEtude, etudeOuverte } from './etude.js?v=bd7ce4fd8d';
import { initSchemas, schemasSection, schemasPiece, schemasDispo, setSchema, schemaOuvert } from './schemas.js?v=22902221df';

// Langue : en anglais, les textes des sections et de toute la page sont traduits (i18n.js)
traduireObjet(SYSTEMES); traduireObjet(BIENTOT); traduireObjet(CY); observer();

let SYS = null, ORG = {}, SYS_ID = '';   // système affiché et ses organes
// Vue « Corps entier » : calques par système (affiché ?, opacité) et coupe frontale
const layers = {};
const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
let cutV = 0;

const $ = (id) => document.getElementById(id);
const host = $('scene');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tactile = matchMedia('(pointer: coarse)').matches;

// ---------- Rendu ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.localClippingEnabled = true;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50);
const HOME_CAM = new THREE.Vector3(0.3, 0.12, 3.9);
const HOME_TARGET = new THREE.Vector3(0, 0, 0);
camera.position.copy(HOME_CAM);

scene.add(new THREE.HemisphereLight(0xffffff, 0x8a6f66, 0.8));
const key = new THREE.DirectionalLight(0xfff4ea, 2.2); key.position.set(2, 3, 4); scene.add(key);
const rim = new THREE.DirectionalLight(0xbfe3ff, 1.4); rim.position.set(-3, 1, -3); scene.add(rim);

// ---------- Interaction : écouteurs posés AVANT OrbitControls pour pouvoir le couper ----------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const organs = {};          // id -> mesh
let pickables = [];
const beat = { on: false, t: 0, pause: false, scrub: false };   // cœur qui bat : voir « Cœur qui bat » plus bas
let hovered = null, selected = null;
let press = null;           // état du clic en cours
let showReperes = false;

function setNdc(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
}
function pick(e) {
  setNdc(e);
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(activePickables(), false);
  // organe choisi : il passe devant les autres, qui sont estompés (on l'attrape même s'il est derrière)
  const hit = selected && !puzzle.on && !quiz.on && !exam.on ? hits.find((h) => h.object === selected) || hits[0] : hits[0];
  if (hit || !puzzle.on) return hit || null;
  // Puzzle : les pièces fines ou en anneau (duodénum, appendice, conduit) se saisissent aussi près de leur centre
  let best = null, bestD = Infinity;
  for (const m of activePickables()) {
    const c = toPx(m.position);
    const edge = toPx(m.position.clone().add(new THREE.Vector3(m.userData.size * m.scale.x * 0.5, 0, 0)));
    const d = Math.hypot(c.x - e.clientX, c.y - e.clientY);
    if (d < Math.max(28, Math.abs(edge.x - c.x)) && d < bestD) { best = m; bestD = d; }
  }
  return best ? { object: best, point: best.position.clone() } : null;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  stopIntro();
  // Souris : clic gauche glissé = faire glisser la vue (un simple clic choisit l'organe), clic droit = déplacer un organe
  // et rien d'autre, la vue ne tourne qu'avec la boussole (#gizmo). Au doigt, rien ne change (un doigt dans le vide tourne).
  controls.enableRotate = e.pointerType !== 'mouse';   // sinon Maj/Ctrl + clic gauche ferait tourner (OrbitControls)
  const hit = pick(e);
  press = { x: e.clientX, y: e.clientY, hit, dragging: false, id: e.pointerId };
  if (hit && !hit.object.userData.repere && e.button === (e.pointerType === 'mouse' ? 2 : 0)) {
    controls.enabled = false;                       // on attrape l'organe, la vue ne tourne pas
    const n = camera.getWorldDirection(new THREE.Vector3());
    press.plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, hit.point);
    press.grab = hit.point.clone().sub(hit.object.position);
    renderer.domElement.setPointerCapture(e.pointerId);
    if (puzzle.on) puzzle.lastGrab = hit.object;
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  if (press && press.plane) {
    if (!press.dragging && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 4) {
      press.dragging = true; host.style.cursor = 'grabbing'; setTip(null);
      const dm = press.hit.object;
      dm.renderOrder = 10; dm.material.depthTest = false;
      pushUndo([dm]);
    }
    if (press.dragging) {
      setNdc(e); raycaster.setFromCamera(ndc, camera);
      const p = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(press.plane, p)) {
        const m = press.hit.object;
        m.userData.drag.copy(p.sub(press.grab)).sub(basePosition(m));
        m.userData.dragTarget.copy(m.userData.drag);
        if (puzzle.on) puzzleDragUpdate(m);
      }
      return;
    }
  }
  if (e.pointerType === 'mouse' && !press) hoverAt(e);
});

window.addEventListener('pointerup', (e) => {
  if (!press) return;
  const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y);
  if (!press.dragging && moved < 5) {
    const m = press.hit && !press.hit.object.userData.repere ? press.hit.object : null;
    onOrganClick(m);
  }
  if (press.dragging) {
    const dm = press.hit.object;
    dm.renderOrder = 0; dm.material.depthTest = true;
    if (puzzle.on) puzzleDrop(dm);
  }
  if (press.plane && renderer.domElement.hasPointerCapture?.(press.id)) renderer.domElement.releasePointerCapture(press.id);
  controls.enabled = true; host.style.cursor = '';
  press = null;
});
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());   // le clic droit sert à déplacer les organes
renderer.domElement.addEventListener('pointerleave', () => { if (!press) { setHover(null); setTip(null); } });

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME_TARGET);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 0.3; controls.maxDistance = 8;
controls.zoomToCursor = true;   // la molette / le pincement zoome là où se trouve le curseur
controls.rotateSpeed = 0.8; controls.zoomSpeed = 0.9;
controls.autoRotate = !reduceMotion; controls.autoRotateSpeed = 0.7;
controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.PAN, RIGHT: -1 };   // tourner : boussole seulement
let focusTarget = null, followSel = false;   // followSel : la vue suit l'organe choisi jusqu'à ce qu'on tourne ou zoome soi-même
// Organe choisi : la caméra revient doucement à la distance de cadrage (celle de la vue d'accueil), qu'on ait zoomé
// ou dézoomé à la molette. fitView règle ensuite le zoom pour que l'organe remplisse bien la zone libre.
const FOCUS_DIST = HOME_CAM.distanceTo(HOME_TARGET);
let distGoal = null;
controls.addEventListener('start', () => { focusTarget = null; followSel = false; distGoal = null; stopIntro(); });

function stopIntro() { controls.autoRotate = false; }

// ---------- Chargement des maillages ----------
function b64(str, Type) {
  const bin = atob(str); const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Type(u8.buffer);
}

const cache = {};
async function loadData(url, progres = (f) => { $('loadbar').style.width = Math.min(100, f * 100) + '%'; }) {
  if (cache[url]) return cache[url];
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const total = +res.headers.get('content-length') || 2200000;
  const reader = res.body.getReader(); const chunks = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    chunks.push(value); got += value.length;
    progres(Math.min(1, got / total));
  }
  progres(1);
  return (cache[url] = JSON.parse(new TextDecoder().decode(await new Blob(chunks).arrayBuffer())));
}

const root = new THREE.Group(); scene.add(root);
let SYS_CENTER = new THREE.Vector3(), SYS_DATA = null;

// Modèle masculin (BodyParts3D) ou féminin (bassin déformé, appareil génital schématique) : les pièces marquées « sexe » ne s'affichent que pour lui
let SEXE = 'h';
try { SEXE = localStorage.getItem('atlas-sexe') === 'f' ? 'f' : 'h'; } catch { /* stockage indisponible */ }
const pourSexe = (o) => !o.sexe || o.sexe === SEXE;
function paintSexe() {
  const any = Object.values(ORG).some((o) => o.sexe);
  $('bSexe').hidden = !any;
  $('lSexe').textContent = SEXE === 'f' ? 'Femme' : 'Homme';
  $('icF').toggleAttribute('hidden', SEXE !== 'f'); $('icH').toggleAttribute('hidden', SEXE === 'f');
  $('bSexe').setAttribute('aria-pressed', String(SEXE === 'f'));
  $('bSexe').title = SEXE === 'f' ? 'Modèle féminin affiché : passer au modèle masculin' : 'Modèle masculin affiché : passer au modèle féminin';
}
$('bSexe').addEventListener('click', () => {
  stopIntro(); SEXE = SEXE === 'f' ? 'h' : 'f';
  try { localStorage.setItem('atlas-sexe', SEXE); } catch { /* stockage indisponible */ }
  const id = SYS_ID; SYS = null; showSystem(id);
});

function buildMeshes(data) {
  for (const [id, d] of Object.entries(data.meshes)) {
    const info = ORG[id]; if (!info || !pourSexe(info)) continue;
    const q = b64(d.pos, Int16Array);
    const pos = new Float32Array(q.length), xf = d.xf;
    if (xf) for (let i = 0; i < q.length; i++) { const a = i % 3; pos[i] = ((q[i] / 32767) * xf.s + xf.c[a] - xf.gc[a]) / xf.gs; }
    else for (let i = 0; i < q.length; i++) pos[i] = q[i] / 32767;
    const idx = d.i32 ? b64(d.idx, Uint32Array) : b64(d.idx, Uint16Array);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingBox();
    const c = g.boundingBox.getCenter(new THREE.Vector3());
    g.translate(-c.x, -c.y, -c.z);
    g.computeVertexNormals(); g.computeBoundingSphere();

    const repere = info.groupe === 'repere';
    const mat = new THREE.MeshPhysicalMaterial({
      color: info.couleur,
      roughness: repere ? 0.75 : 0.42,
      clearcoat: repere ? 0 : 0.45, clearcoatRoughness: 0.35,
      sheen: repere ? 0 : 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(info.couleur).offsetHSL(0, 0, 0.2),
      transparent: true, opacity: 1, side: id.endsWith('diaphragme') ? THREE.DoubleSide : THREE.FrontSide,
      clippingPlanes: SYS.composite ? [clip] : null,
      emissive: new THREE.Color(info.couleur), emissiveIntensity: 0,
    });
    const m = new THREE.Mesh(g, mat);
    m.name = id;
    // composition utile seulement si les sous-parties ne sont pas juste « côté droit / côté gauche » d'un même muscle
    if (d.parts && !repere && new Set(d.parts.map(([n]) => n.replace(/ · côté \w+$/, ''))).size > 1) {
      setupParts(m, g, mat, d.parts, info.couleur);
      m.userData.zones = !!d.zones;
      // pointes de flèche choisies à la main (schémas dessinés, coupe du rein) : point visible de face, propre à la partie
      for (const [nom, q] of d.ancres || []) {
        const i = d.parts.findIndex(([n]) => n === nom); if (i < 0) continue;
        const p = new THREE.Vector3(...q.map((x, a) => (xf ? (x * xf.s + xf.c[a] - xf.gc[a]) / xf.gs : x))).sub(c);
        m.userData.partAnchors[i].copy(p);   // point pris sur la surface vue de face : pas de recalage sur un sommet (les faces de coupe planes n'ont des sommets qu'à leurs bords)
      }
      // repères du cours (cardia, pylore…) : même transformation que les sommets, puis recentrés comme la géométrie
      m.userData.marks = (d.marks || []).map(([nom, q]) => {
        const p = new THREE.Vector3(...q.map((x, a) => (xf ? (x * xf.s + xf.c[a] - xf.gc[a]) / xf.gs : x))).sub(c);
        let best = 0, bd = Infinity; const w = new THREE.Vector3();
        for (let j = 0; j < g.attributes.position.count; j += 3) { w.fromBufferAttribute(g.attributes.position, j); const dd = w.distanceToSquared(p); if (dd < bd) { bd = dd; best = j; } }
        return { nom, p, part: d.parts.findIndex(([, v0, nv]) => best >= v0 && best < v0 + nv) };   // le repère suit sa partie quand on écarte
      });
    }
    const size = g.boundingBox.getSize(new THREE.Vector3());
    m.userData = { ...m.userData, id, repere, hidden: false, size: Math.max(size.x, size.y, size.z), placed: false, snapped: false, pzScale: 1, hintT: 0, slot: new THREE.Vector3(), home: c.clone(), drag: new THREE.Vector3(), dragTarget: new THREE.Vector3(), explode: new THREE.Vector3(), half: size.clone().multiplyScalar(0.5), opacity: 1 };
    if (repere) { m.renderOrder = 2; mat.depthWrite = false; m.visible = !!info.toujours; }
    m.position.copy(c);
    if (d.activ) { m.userData.activ = b64(d.activ, Uint8Array); m.userData.suit = b64(d.suit, Uint8Array); }   // système de conduction : instant d'arrivée de l'influx et cavité suivie, par sommet
    root.add(m); organs[id] = m;
    if (!repere) {   // silhouette « fantôme » qui montre l'emplacement en mode puzzle
      const gh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: GHOST, transparent: true, opacity: 0.1, depthWrite: false }));
      gh.position.copy(c); gh.visible = false; gh.renderOrder = 1; gh.userData.isGhost = true;
      root.add(gh); m.userData.ghost = gh;
    }
  }
  pickables = Object.values(organs).filter((m) => !m.userData.repere);

  // Centre du système (hors repères) et directions d'écartement
  const box = new THREE.Box3();
  pickables.forEach((m) => box.expandByPoint(m.userData.home));
  SYS_CENTER = box.getCenter(new THREE.Vector3());
  const custom = SYS.ECLATE;
  for (const m of pickables) {
    const c = custom[m.userData.id];
    if (c) m.userData.explode.set(...c);
    else m.userData.explode.copy(m.userData.home).sub(SYS_CENTER).multiplyScalar(1.2);
    m.userData.explodeGoal = m.userData.explode.clone();
  }
  if (SYS.composite) {
    // Corps entier : écartement propre à chaque système (u.inner), calculé autour du centre de ce système
    const centers = {};
    for (const m of pickables) { const s = ORG[m.userData.id].sys; (centers[s] ??= new THREE.Box3()).expandByPoint(m.userData.home); }
    for (const m of pickables) {
      const u = m.userData, c = custom[u.id];
      u.inner = c ? new THREE.Vector3(...c) : u.home.clone().sub(centers[ORG[u.id].sys].getCenter(new THREE.Vector3())).multiplyScalar(1.2);
      u.inner.z *= 0.3;   // on reste à plat face à la caméra : la largeur mesurée reste juste
      u.explode2 = new THREE.Vector3(); u.explode2Goal = new THREE.Vector3();
    }
  }
  layoutColumns(true);
}

// ---------- Écartement ----------
let explodeT = 0, explodeTarget = 0;
function basePosition(m) {
  const u = m.userData;
  if (u.inner) {
    // Corps entier, en deux temps : 1re moitié du curseur = systèmes en colonnes, 2e moitié = chaque organe écarté dans sa colonne
    const s1 = Math.min(1, explodeT * 2), s2 = Math.max(0, explodeT * 2 - 1);
    return u.home.clone().addScaledVector(u.explode, s1).addScaledVector(u.explode2, s2);
  }
  return u.home.clone().addScaledVector(u.explode, explodeT);
}
function setExplode(v, fromSlider = false) {
  explodeTarget = THREE.MathUtils.clamp(v, 0, 1);
  if (!fromSlider) $('explode').value = Math.round(explodeTarget * 100);
  paintRange($('explode'));
}
// Remplissage des curseurs (Chrome, Safari) : la partie gauche en couleur
function paintRange(r) { r.style.setProperty('--fill', ((r.value - r.min) / (r.max - r.min)) * 100 + '%'); }
document.addEventListener('input', (e) => { if (e.target.type === 'range') paintRange(e.target); });
$('explode').addEventListener('input', (e) => { stopIntro(); setExplode(e.target.value / 100, true); });
$('bExplode').addEventListener('click', () => {
  stopIntro(); setExplode(1);
  if (SYS.camEclate) camAnim = { from: camera.position.clone(), to: new THREE.Vector3(...SYS.camEclate), t: 0 };   // couches avant/arrière : vue de trois quarts
});
$('bAssemble').addEventListener('click', () => {
  stopIntro(); setExplode(0);
  pushUndo(pickables.filter((m) => m.userData.dragTarget.lengthSq() > 1e-10));
  pickables.forEach((m) => m.userData.dragTarget.set(0, 0, 0));
});

// ---------- Survol, sélection ----------
function hoverAt(e) {
  const hit = pick(e);
  const m = hit ? hit.object : null;
  const pi = m ? partAt(m, hit.faceIndex) : -1;
  setHover(m);
  if (m) setHiPart(m, pi);
  setTip(exam.on || quiz.on ? null : m, e, pi);   // quiz et examen : pas de nom au survol
}
function setHover(m) {
  if (hovered === m) return;
  if (hovered) setHiPart(hovered, -1);
  hovered = m;
  host.style.cursor = m ? 'grab' : '';
}
const tip = $('tip');
function setTip(m, e, pi = -1) {
  if (!m || (pi >= 0 && nomsCaches())) { tip.hidden = true; return; }   // noms cachés : le survol ne doit pas donner la réponse
  tip.innerHTML = esc(ORG[m.userData.id].nom) + (pi >= 0 ? `<small>${esc(m.userData.parts[pi][0])}</small>` : '');
  tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px';
  tip.hidden = false;
}

function onOrganClick(m) {
  if (puzzle.on) return;
  if (quiz.on) { if (m && quiz.mode === 'trouver') quizAnswer(m.userData.id); return; }
  if (exam.on) { exClic(m); return; }
  select(m ? m.userData.id : null);
}

function releaseSel() {
  if (selected && selected.userData.focusPart != null) { selected.userData.focusPart = null; if (selected.userData.compo) paintParts(selected); }
  if (selected && selected.userData.parts) selected.userData.sepTarget = 0;
}
function paintItems() {
  document.querySelectorAll('.item').forEach((b) => { const m = organs[b.dataset.id]; b.setAttribute('aria-pressed', String(!!m && m === selected)); });
}
function select(id, focus = true) {
  releaseSel();
  selected = id ? organs[id] : null;
  paintItems();
  renderCard(id);
  schemasPiece(id);
  followSel = !!(selected && focus);
  if (selected && focus) { focusTarget = worldPos(selected); distGoal = FOCUS_DIST; }
  if (!selected && focus) focusTarget = HOME_TARGET.clone();
}

// centre de l'organe, ou de la sous-partie choisie dans sa composition
function worldPos(m) {
  const u = m.userData;
  if (u.focusPart != null && u.partBoxes) return u.partBoxes[u.focusPart].getCenter(new THREE.Vector3()).addScaledVector(u.partOffs[u.focusPart], u.sep * SEP).multiplyScalar(m.scale.x).add(m.position);
  return m.position.clone();
}

// ---------- Fiche ----------
const card = $('card');
const ICON = {
  rotate: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
  grab: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11.5v-8a1.5 1.5 0 0 1 3 0V12M14 10.5a1.5 1.5 0 0 1 3 0V12M17 11.5a1.5 1.5 0 0 1 3 0V16a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-2.7L4.3 15a1.5 1.5 0 0 1 2.5-1.7L8 15"/></svg>',
  click: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 9l5 12 1.8-5.2L21 14 9 9z"/><path d="M7.2 2.2 8 5.1M5.1 8 2.2 7.2M14 4.1 12 6.2M6.2 12l-2.1 2"/></svg>',
  split: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
};
ICON.layers = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/></svg>';
ICON.reglages = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>';
ICON.cut = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/></svg>';
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function renderCard(id) {
  if (!id) {
    card.classList.add('welcome');
    card.innerHTML = `
      <div class="eyebrow">Mode d’emploi</div>
      <h3>${SYS.titre}</h3>
      <p class="lead">${SYS.composite ? 'Toutes les sections réunies dans un seul corps. Les muscles sont masqués au départ : active-les dans la liste.' : 'Chaque organe est une pièce que tu peux sortir du corps, comme un puzzle.'}</p>
      <p class="lead mobile-only">Touche un organe pour lire sa fiche.</p>
      <ul class="steps">${SYS.composite ? `
        <li><span class="ic">${ICON.layers}</span><div><b>Calques</b><span>Affiche ou masque chaque système à gauche, règle sa transparence, ouvre-le pour masquer un organe.</span></div></li>
        <li><span class="ic">${ICON.click}</span><div><b>Isoler</b><span>Clique sur un organe, puis « Isoler » pour ne voir que lui.</span></div></li>
        <li><span class="ic">${ICON.cut}</span><div><b>Couper</b><span>Le curseur Coupe enlève l’avant du corps pour voir l’intérieur.</span></div></li>` : ''}
        <li><span class="ic">${ICON.rotate}</span><div><b>Tourner</b><span>${tactile ? 'Glisse dans le vide. Pince pour zoomer.' : 'Glisse sur la boussole G/D, H/B, A/P en haut à droite (clique une lettre pour te placer de ce côté). Clic gauche et glisse pour faire glisser la vue (haut, bas, gauche, droite) ; la molette zoome là où est le curseur.'}</span></div></li>
        <li><span class="ic">${ICON.layers}</span><div><b>Composition</b><span>Zoome sur un organe ou clique-le : ses parties (os, lobes, dents…) se colorent une à une.</span></div></li>
        <li><span class="ic">${ICON.split}</span><div><b>Écarter</b><span>Bouton Éclater, ou le curseur en bas.</span></div></li>
        <li><span class="ic">${ICON.grab}</span><div><b>Déplacer</b><span>${tactile ? 'Attrape un organe et tire-le où tu veux.' : 'Clic droit sur un organe et tire-le où tu veux. Le clic droit ne sert qu’à ça. Un simple clic gauche ouvre sa fiche.'}</span></div></li>
        <li><span class="ic">${ICON.click}</span><div><b>Apprendre</b><span>Clique sur un organe pour voir sa fiche.</span></div></li>${legendeOK() ? `
        <li><span class="ic">${ICON.layers}</span><div><b>Légendes</b><span>${SYS.LEGENDE.aide || 'Le bouton Légendes montre l’atlas de côté avec tous les termes de la coupe sagittale du cours (diapo 37).'}</span></div></li>` : ''}
      </ul>
      <p class="credit">Textes : ${SYS_ID === 'oreille' ? 'cours CM 1, CM 2.1, CM 3, CM 5 et CM 8, complétés par l’anatomie classique' : 'résumés des cours ' + SYS.cours}. Modèles 3D : BodyParts3D, Z-Anatomy et autres, licences Creative Commons · <a href="#g-sources" data-guide="g-sources">Sources et licences</a> · © 2026 Antoine L., tous droits réservés · <a href="#g-contact" data-guide="g-contact">Contact</a></p>`;
    return;
  }
  const o = ORG[id];
  const g = SYS.GROUPES.find((x) => x.id === o.groupe);
  card.classList.remove('welcome');
  card.innerHTML = `
    <button class="close" type="button" aria-label="Fermer la fiche">×</button>
    <div class="eyebrow"><span class="dot" style="background:${o.couleur}"></span>${esc(g.nom)}</div>
    <h3>${esc(o.nom)}</h3>
    <span class="role">${esc(o.role)}</span>
    <p class="lead">${esc(o.accroche)}</p>
    ${compoHTML(id)}
    <dl>${o.fiches.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
    <p class="key"><b>À retenir.</b> ${esc(o.retenir)}</p>
    ${o.note ? `<p class="note">Note sur le modèle : ${esc(o.note)}</p>` : ''}
    ${puzzle.on ? '' : `<div class="row acts"><button class="btn ghost" type="button" data-act="isoler">Isoler</button><button class="btn ghost" type="button" data-act="masquer">Masquer</button>${SYS.composite ? `<a class="btn ghost" href="#${o.sys}">Voir la section ${esc(SYSTEMES[o.sys].court)}</a>` : ''}</div>`}`;
  card.querySelector('.close').addEventListener('click', () => select(null));
  bindCompo(id);
  card.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.act === 'isoler') isolate([id]); else { setHidden(id, true); select(null); }
  }));
  card.scrollTop = 0;
}

// ---------- Vue éclatée en colonnes ----------
// Corps entier : chaque système visible dans sa colonne. Muscles : couches superficielle et profonde côte à côte.
const COL_ORDRE = ['squelette', 'respiratoire', 'coeur', 'digestif', 'endocrine', 'muscles'];
let columns = [];
function layoutColumns(snap = false) {
  if (!SYS) return;
  if (SYS.composite) {
    const vis = COL_ORDRE.filter((s) => layers[s] && layers[s].on);
    // largeur de chaque colonne : regroupée (w0) et tout écartée (w1), mesurée sur les pièces
    const ext = {};
    for (const m of pickables) {
      const u = m.userData, s = ORG[u.id].sys; if (!vis.includes(s)) continue;
      const e = ext[s] ??= { a0: Infinity, b0: -Infinity, a1: Infinity, b1: -Infinity, y0: Infinity, y1: -Infinity };
      const x0 = u.home.x, x1 = u.home.x + u.inner.x, y1 = u.home.y + u.inner.y;
      e.a0 = Math.min(e.a0, x0 - u.half.x); e.b0 = Math.max(e.b0, x0 + u.half.x);
      e.a1 = Math.min(e.a1, x1 - u.half.x); e.b1 = Math.max(e.b1, x1 + u.half.x);
      e.y0 = Math.min(e.y0, y1 - u.half.y, u.home.y - u.half.y); e.y1 = Math.max(e.y1, y1 + u.half.y, u.home.y + u.half.y);
    }
    const gap = 0.14;
    const place = (A, B) => {
      const W = vis.map((s) => ext[s] ? ext[s][B] - ext[s][A] : 0);
      const total = W.reduce((a, w) => a + w, 0) + gap * Math.max(0, vis.length - 1);
      let x = -total / 2; const pos = {};
      vis.forEach((s, i) => { pos[s] = x - (ext[s] ? ext[s][A] : 0); x += W[i] + gap; });   // décalage qui pose le bord gauche de la colonne en x
      return { pos, total };
    };
    const L0 = place('a0', 'b0'), L1 = place('a1', 'b1');
    for (const m of pickables) {
      const u = m.userData, s = ORG[u.id].sys;
      u.explodeGoal.set(L0.pos[s] ?? 0, 0, 0);
      u.explode2Goal.copy(u.inner).add(new THREE.Vector3((L1.pos[s] ?? 0) - (L0.pos[s] ?? 0), 0, 0));
      if (snap) { u.explode.copy(u.explodeGoal); u.explode2.copy(u.explode2Goal); }
    }
    const ys = Object.values(ext);
    const H1 = ys.length ? Math.max(...ys.map((e) => e.y1)) - Math.min(...ys.map((e) => e.y0)) : 2;
    SYS.cadre.we = Math.max(0.2, (L1.total + 0.2) * 1.12 - SYS.cadre.w);
    SYS.cadre.he = Math.max(0.3, H1 - SYS.cadre.h + 0.4);
    columns = vis.map((s) => ({ nom: SYSTEMES[s].court, couleur: SYSTEMES[s].couleur, test: (m) => ORG[m.userData.id].sys === s }));
  } else if (SYS.COLONNES) {
    columns = SYS.COLONNES.map((c) => ({ ...c, test: (m) => Math.abs(m.userData.explodeGoal.x - c.x) < 1e-3 }));
  } else columns = [];
  $('collabels').innerHTML = columns.map((c) => `<span class="collabel">${c.couleur ? `<span class="dot" style="background:${c.couleur}"></span>` : ''}${esc(c.nom)}</span>`).join('');
}
const _v = new THREE.Vector3();
function drawColumnLabels() {
  const els = $('collabels').children;
  const show = explodeT > 0.05 && !puzzle.on;
  for (let i = 0; i < columns.length; i++) {
    const c = columns[i], el = els[i]; if (!el) continue;
    if (!show) { el.style.opacity = 0; continue; }
    // au-dessus de la pièce la plus haute de la colonne
    let top = -Infinity, cx = 0, n = 0;
    for (const m of pickables) if (m.visible && c.test(m)) { top = Math.max(top, m.position.y + m.userData.size * 0.5); cx += m.position.x; n++; }
    if (!n) { el.style.opacity = 0; continue; }
    const p = toPx(_v.set(cx / n, top + 0.05, 0));
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    el.style.opacity = Math.min(1, (explodeT - 0.05) * 2);
  }
}

// ---------- Liste ----------
const EYE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 4.2-.9M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
function buildLayers() {
  const nav = $('list');
  nav.classList.add('layers');
  nav.classList.remove('reglages');
  nav.innerHTML = `
    <button class="lset" type="button" id="lset" aria-expanded="false">${ICON.reglages}<span>Réglages</span></button>
    <div class="lhead">
      <input type="search" id="lsearch" placeholder="Chercher un organe…" aria-label="Chercher un organe" autocomplete="off">
      <label class="cut"><span>Coupe</span><input type="range" id="lcut" min="0" max="100" value="${Math.round(cutV * 100)}" aria-label="Couper le corps de l’avant vers l’arrière"></label>
      <div class="lbtns"><button class="lreset" type="button" id="lreset">Tout réafficher</button><button class="lreset lall" type="button">Tout masquer</button></div>
    </div>` + SYS.GROUPES.map((g) => {
    const L = layers[g.id];
    const items = Object.entries(ORG).filter(([, o]) => o.groupe === g.id && pourSexe(o));
    return `<section class="group sys" data-sys="${g.id}">
      <div class="sysrow">
        <button class="vis" type="button" data-sys="${g.id}" aria-pressed="${L.on}" title="Afficher ou masquer"><span class="dot" style="background:${g.couleur}"></span><span class="sname">${esc(g.nom)}</span></button>
        <button class="open" type="button" data-sys="${g.id}" aria-expanded="false" aria-label="Voir les organes">${items.length} ›</button>
      </div>
      <input class="op" type="range" min="10" max="100" value="${Math.round(L.op * 100)}" data-sys="${g.id}" aria-label="Transparence : ${esc(g.nom)}">
      <ul hidden>${items.map(([id, o]) => `<li class="irow"><button class="item" type="button" data-id="${id}" aria-pressed="false"><span class="dot" style="background:${o.couleur}"></span>${esc(o.nom)}</button><button class="eyeb" type="button" data-id="${id}" aria-label="Masquer ${esc(o.nom)}">${EYE}</button></li>`).join('')}</ul>
    </section>`;
  }).join('');
  nav.querySelectorAll('.vis').forEach((b) => b.addEventListener('click', () => {
    const L = layers[b.dataset.sys]; L.on = !L.on; b.setAttribute('aria-pressed', String(L.on)); layoutColumns();
    if (!L.on && selected && ORG[selected.userData.id].sys === b.dataset.sys) select(null);
  }));
  nav.querySelectorAll('.open').forEach((b) => b.addEventListener('click', () => {
    const ul = b.closest('.sys').querySelector('ul'); ul.hidden = !ul.hidden; b.setAttribute('aria-expanded', String(!ul.hidden));
  }));
  nav.querySelectorAll('.op').forEach((r) => r.addEventListener('input', () => { layers[r.dataset.sys].op = r.value / 100; }));
  nav.querySelectorAll('.eyeb').forEach((b) => b.addEventListener('click', () => setHidden(b.dataset.id, !organs[b.dataset.id].userData.hidden)));
  nav.querySelectorAll('.item').forEach((b) => b.addEventListener('click', (e) => {
    stopIntro(); const id = b.dataset.id;
    if (quiz.on) return;
    if (organs[id].userData.hidden) setHidden(id, false);
    const L = layers[ORG[id].sys]; if (!L.on) { L.on = true; refreshLayers(); layoutColumns(); }
    select(selected && selected.userData.id === id ? null : id);
  }));
  $('lsearch').addEventListener('input', (e) => filterLayers(e.target.value));
  $('lcut').addEventListener('input', (e) => setCut(e.target.value / 100));
  $('lreset').addEventListener('click', resetLayers);
  nav.querySelectorAll('.lall').forEach((b) => b.addEventListener('click', toggleAll));
  $('lset').addEventListener('click', () => {
    const on = nav.classList.toggle('reglages'); $('lset').setAttribute('aria-expanded', String(on));
    $('lset').querySelector('span').textContent = on ? 'Fermer' : 'Réglages';
    nav.scrollTo(0, 0);
  });
  setCut(cutV); refreshLayers();
  nav.querySelectorAll('input[type=range]').forEach(paintRange);
}
const norm = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function filterLayers(q) {
  q = norm(q.trim());
  document.querySelectorAll('#list .sys').forEach((sec) => {
    let n = 0;
    sec.querySelectorAll('.irow').forEach((li) => {
      const ok = !q || norm(li.textContent).includes(q); li.hidden = !ok; if (ok) n++;
    });
    const ul = sec.querySelector('ul');
    if (q) { sec.hidden = n === 0; ul.hidden = n === 0; } else { sec.hidden = false; ul.hidden = sec.querySelector('.open').getAttribute('aria-expanded') !== 'true'; }
  });
}
// Bouton « Tout masquer / Tout afficher » : masque tout s'il reste une pièce visible, sinon réaffiche tout.
const anyShown = () => pickables.some((m) => !m.userData.hidden && (!SYS.composite || layers[ORG[m.userData.id].sys].on));
function toggleAll() {
  stopIntro();
  if (anyShown()) { for (const m of pickables) m.userData.hidden = true; select(null); }
  else {
    for (const m of pickables) m.userData.hidden = false;
    if (SYS.composite) { for (const L of Object.values(layers)) L.on = true; layoutColumns(); }
  }
  refreshLayers();
}
function refreshLayers() {
  const all = anyShown();
  document.querySelectorAll('#list .lall').forEach((b) => { b.innerHTML = (SYS.composite ? '' : all ? EYE_OFF : EYE) + `<span>${all ? 'Tout masquer' : 'Tout afficher'}</span>`; });
  document.querySelectorAll('#list .op').forEach((r) => requestAnimationFrame(() => paintRange(r)));
  document.querySelectorAll('#list .vis').forEach((b) => b.setAttribute('aria-pressed', String(layers[b.dataset.sys].on)));
  document.querySelectorAll('#list .op').forEach((r) => { r.value = Math.round(layers[r.dataset.sys].op * 100); });
  document.querySelectorAll('#list .eyeb').forEach((b) => {
    const h = organs[b.dataset.id].userData.hidden;
    b.innerHTML = h ? EYE_OFF : EYE; b.classList.toggle('off', h);
    b.setAttribute('aria-label', (h ? 'Afficher ' : 'Masquer ') + ORG[b.dataset.id].nom);
    b.previousElementSibling.classList.toggle('hidden-organ', h);
  });
}
function setHidden(id, h) {
  organs[id].userData.hidden = h;
  if (h && selected === organs[id]) select(null);
  refreshLayers();
}
// Isoler un organe : on ne voit plus que lui
function isolate(ids) {
  const keep = new Set(ids.map((id) => organs[id]));
  for (const m of pickables) m.userData.hidden = !keep.has(m);
  if (SYS.composite) {
    for (const k of Object.keys(layers)) layers[k].on = true;
    for (const id of ids) layers[ORG[id].sys].op = 1;
    layoutColumns();
  }
  refreshLayers();
  select(ids[0]);
}
function resetLayers() {
  for (const m of pickables) m.userData.hidden = false;
  for (const [k, L] of Object.entries(layers)) L.on = true;
  setCut(0); $('lcut').value = 0; paintRange($('lcut'));
  refreshLayers(); layoutColumns();
}
function setCut(v) {
  cutV = v;
  clip.constant = v > 0 ? 0.3 - v * 0.6 : 10;   // le plan avance de l'avant (z +) vers l'arrière du corps
  for (const m of pickables) m.material.side = v > 0 || m.userData.id.endsWith('diaphragme') ? THREE.DoubleSide : THREE.FrontSide;
}

function buildList() {
  const nav = $('list');
  nav.classList.remove('layers');
  if (SYS.composite) return buildLayers();
  nav.innerHTML = SYS.GROUPES.map((g, gi) => {
    const items = Object.entries(ORG).filter(([, o]) => o.groupe === g.id && pourSexe(o));
    const extra = gi === SYS.GROUPES.length - 2 ? `<p class="absent">Pas encore en 3D : <b>${SYS.ABSENTS.join(', ')}</b>.</p>` : '';
    return `<section class="group"><h2>${g.nom}</h2><ul>${items.map(([id, o]) => g.id === 'repere'
      ? `<li><button class="item" type="button" data-id="${id}" aria-pressed="false"><span class="dot" style="background:${o.couleur}"></span>${esc(o.nom)}</button></li>`
      : `<li class="irow"><button class="item" type="button" data-id="${id}" aria-pressed="false"><span class="dot" style="background:${o.couleur}"></span>${esc(o.nom)}</button><button class="eyeb" type="button" data-id="${id}" aria-label="Masquer ${esc(o.nom)}">${EYE}</button></li>`).join('')}</ul>${extra}</section>`;
  }).join('');
  nav.insertAdjacentHTML('afterbegin', '<div class="lallrow"><button class="lall" type="button"></button></div>');
  nav.querySelector('.lall').addEventListener('click', () => { if (!puzzle.on) toggleAll(); });
  nav.querySelectorAll('.eyeb').forEach((b) => b.addEventListener('click', () => { if (!puzzle.on) setHidden(b.dataset.id, !organs[b.dataset.id].userData.hidden); }));
  nav.querySelectorAll('.item').forEach((b) => b.addEventListener('click', (e) => {
    stopIntro();
    const id = b.dataset.id;
    if (ORG[id].groupe === 'repere' && !showReperes) toggleReperes(true);
    if (quiz.on || puzzle.on) return;  // pas de triche pendant le quiz ou le puzzle
    if (organs[id].userData.hidden) setHidden(id, false);
    select(selected && selected.userData.id === id ? null : id);
  }));
  refreshLayers();
}

// ---------- Repères ----------
function toggleReperes(v = !showReperes) {
  showReperes = v;
  $('bRepere').classList.toggle('on', v);
  $('bRepere').setAttribute('aria-pressed', String(v));
  Object.values(organs).forEach((m) => { if (m.userData.repere) m.visible = v || !!ORG[m.userData.id].toujours; });
}
$('bRepere').addEventListener('click', () => { stopIntro(); toggleReperes(); });

// ---------- Vue ----------
$('bReset').addEventListener('click', () => {
  stopIntro(); if (!puzzle.on) select(null, false);
  camAnim = { from: camera.position.clone(), to: (puzzle.on ? PUZZLE_CAM : HOME_CAM).clone(), t: 0 };
  focusTarget = HOME_TARGET.clone();
});
let camAnim = null;

// ---------- Suivi des révisions (répétition espacée, sur cet appareil) ----------
// Chaque pièce a une boîte de 0 à 4 : bonne réponse = boîte suivante, erreur = retour en boîte 0.
// Le quiz tire plus souvent les pièces des petites boîtes ; boîte 3 ou plus = maîtrisée.
// Données partagées avec l'espace Étude : revision.js
const revKey = (id) => (SYS.composite ? id : `${SYS_ID}.${id}`);
function revNote(id, ok) {
  const k = revKey(id), r = REV[k] || (REV[k] = { b: 0, n: 0, ok: 0 });
  r.n++; if (ok) r.ok++;
  r.b = ok ? Math.min(4, r.b + 1) : 0; r.t = Date.now();
  saveRev(); paintRev();
}
// Tirage pondéré : jamais deux fois de suite la même pièce
function revPick(ids) {
  const cand = ids.length > 1 ? ids.filter((id) => id !== quiz.last) : ids;
  const w = cand.map((id) => { const r = REV[revKey(id)]; return r ? POIDS[r.b] : POIDS_NEUF; });
  let x = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cand.length; i++) { x -= w[i]; if (x <= 0) return (quiz.last = cand[i]); }
  return (quiz.last = cand[cand.length - 1]);
}
// Pièces qui comptent pour la progression d'une section (sans repères, selon le modèle homme/femme)
function revPieces(sec) {
  const S = SYSTEMES[sec];
  if (S.composite) return ORDRE.filter((x) => x !== sec && !SYSTEMES[x].composite && !SYSTEMES[x].horsCorps).flatMap((x) => revPieces(x).filter((k) => !(S.doublons || []).includes(k)));
  return Object.entries(S.ORGANES).filter(([, o]) => o.groupe !== 'repere' && pourSexe(o)).map(([k]) => `${sec}.${k}`);
}
function revStats(sec) {
  const ks = revPieces(sec);
  let ok = 0, ko = 0, vu = 0;
  for (const k of ks) { const e = revEtat(k); if (e) vu++; if (e === 'ok') ok++; if (e === 'ko') ko++; }
  return { n: ks.length, ok, ko, vu };
}
function paintRev() {
  // Menu des sections : part de pièces maîtrisées
  document.querySelectorAll('#tabs [data-sys]').forEach((b) => {
    const st = revStats(b.dataset.sys), el = b.querySelector('.rv');
    el.hidden = !st.vu; el.textContent = st.vu ? `${Math.round((100 * st.ok) / st.n)} %` : '';
    el.title = `${st.ok} pièces maîtrisées sur ${st.n}`;
  });
  if (!SYS) return;
  // Liste : pastille maîtrisée / à revoir
  document.querySelectorAll('#list .item[data-id]').forEach((b) => { b.dataset.rv = revEtat(revKey(b.dataset.id)); });
  // Panneau du quiz : barre de progression de la section
  const st = revStats(SYS_ID);
  $('qprog').style.width = `${st.n ? (100 * st.ok) / st.n : 0}%`;
  $('qprogtxt').innerHTML = `<b>${st.ok}</b> / ${st.n} maîtrisées${st.ko ? ` · <span class="rvko">${st.ko} à revoir</span>` : ''}`;
}
$('qreset').addEventListener('click', () => {
  const b = $('qreset');
  if (!b.dataset.sur) { b.dataset.sur = '1'; b.textContent = 'Sûr ? Effacer'; setTimeout(() => { delete b.dataset.sur; b.textContent = 'Effacer'; }, 3000); return; }
  delete b.dataset.sur; b.textContent = 'Effacer';
  const ks = new Set(revPieces(SYS_ID)); for (const k of Object.keys(REV)) if (ks.has(k)) delete REV[k];
  saveRev(); paintRev();
});

// ---------- Quiz ----------
const quiz = { on: false, target: null, score: 0, tries: 0, mode: 'trouver', wait: false, last: null, first: true };
// Quiz « Questions » : un extrait de fiche (ou le « à retenir ») dont le nom est masqué, 4 propositions
function masque(txt, nom) {
  const mots = nom.replace(/[()]/g, ' ').split(/[\s'’-]+/).filter((w) => w.length >= 4 && !/^(droit|droite|gauche|glande|glandes|articulation|ligaments?|partie|nœuds?)$/i.test(w));
  let t = esc(txt);
  for (const w of mots) t = t.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, Math.max(4, w.length - 2)) + '\\p{L}*', 'giu'), '<b>…</b>');
  return t;
}
function questionNext() {
  const ids = activePickables().map((m) => m.userData.id).filter((id) => ORG[id].fiches?.length);
  if (ids.length < 2) { $('qq').textContent = 'Pas assez de pièces pour ce quiz ici.'; return; }
  const id = revPick(ids), o = ORG[id];
  const vus = new Map();   // textes communs à plusieurs pièces (ex. structure d'une synoviale) : pas de question dessus
  for (const x of ids) for (const [, t] of ORG[x].fiches) vus.set(t, (vus.get(t) || 0) + 1);
  let items = [...o.fiches.map(([t, x]) => [t, x]), ['À retenir', o.retenir]].filter(([, x]) => x && (vus.get(x) || 0) < 2);
  if (!items.length) items = [['À retenir', o.retenir]];
  const [titre, txt] = items[Math.floor(Math.random() * items.length)];
  const autres = ids.filter((x) => x !== id && ORG[x].nom !== o.nom).sort(() => Math.random() - 0.5).slice(0, 3);
  const choix = [id, ...autres].sort(() => Math.random() - 0.5);
  quiz.target = id; quiz.wait = false;
  $('qscore').textContent = `Questions · ${quiz.score} / ${quiz.tries}`;
  $('qq').innerHTML = `<b>${esc(titre)}.</b> ${masque(txt, o.nom)}<br><span class="score">De quelle pièce parle-t-on ?</span>`;
  $('qchoices').innerHTML = choix.map((c) => `<button type="button" data-id="${c}">${esc(ORG[c].nom)}</button>`).join('');
  $('qchoices').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => questionAnswer(b)));
  $('quiz').classList.remove('good', 'bad');
}
function questionAnswer(b) {
  if (quiz.wait) return; quiz.wait = true;
  const ok = b.dataset.id === quiz.target; quiz.tries++; if (ok) quiz.score++;
  revNote(quiz.target, ok);
  $('qchoices').querySelectorAll('button').forEach((x) => { if (x.dataset.id === quiz.target) x.classList.add('ok'); else if (x === b) x.classList.add('ko'); });
  $('quiz').classList.toggle('good', ok); $('quiz').classList.toggle('bad', !ok);
  $('qscore').textContent = (ok ? 'Bravo ! · ' : `Non : c’était ${ORG[quiz.target].nom} · `) + `${quiz.score} / ${quiz.tries}`;
  flash(organs[quiz.target], 0x2f8a4c); focusTarget = worldPos(organs[quiz.target]);
  setTimeout(questionNext, ok ? 1400 : 2600);
}
function quizMode(m) {
  quiz.mode = m; quiz.score = 0; quiz.tries = 0; quiz.last = null;
  $('quiz').classList.toggle('qa', m === 'questions');
  $('qmode').textContent = m === 'questions' ? 'Retrouver' : 'Questions';
  $('qmode').title = m === 'questions' ? 'Quiz : retrouver l’organe dans le modèle' : 'Quiz : questions sur les fiches du cours';
  if (m === 'questions') questionNext(); else quizNext();
}
$('qmode').addEventListener('click', () => quizMode(quiz.mode === 'questions' ? 'trouver' : 'questions'));
function quizNext() {
  quiz.target = revPick(activePickables().map((m) => m.userData.id)); quiz.first = true;
  $('qtarget').textContent = ORG[quiz.target].nom;
  $('qscore').textContent = `Quiz · ${quiz.score} / ${quiz.tries}`;
  $('quiz').classList.remove('good', 'bad');
}
function quizAnswer(id) {
  quiz.tries++;
  const ok = id === quiz.target;
  if (ok) quiz.score++;
  if (quiz.first) { quiz.first = false; revNote(quiz.target, ok); }   // seule la première tentative compte
  $('quiz').classList.toggle('good', ok); $('quiz').classList.toggle('bad', !ok);
  $('qscore').textContent = ok ? `Bravo ! · ${quiz.score} / ${quiz.tries}` : `Non, ça c’est : ${ORG[id].nom} · ${quiz.score} / ${quiz.tries}`;
  flash(organs[id], ok ? 0x2f8a4c : 0xb5473a);
  if (ok) setTimeout(quizNext, 1100);
}
function setQuiz(v) {
  quiz.on = v; $('quiz').hidden = !v; $('bQuiz').classList.toggle('on', v);
  document.body.classList.toggle('quiz-on', v);
  if (v) { select(null); paintRev(); quizMode(quiz.mode); }
}
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !puzzle.on && !exam.on) { if (quiz.on) setQuiz(false); else select(null); } });
$('bQuiz').addEventListener('click', () => { stopIntro(); setQuiz(!quiz.on); });
$('qstop').addEventListener('click', () => setQuiz(false));
$('qskip').addEventListener('click', () => {
  quiz.tries++;
  if (quiz.mode === 'questions' ? !quiz.wait : quiz.first) revNote(quiz.target, false);   // passer = pas su
  if (quiz.mode === 'questions') questionNext(); else quizNext(); });
const flashes = new Map();
function flash(m, hex) { if (m) flashes.set(m, { color: new THREE.Color(hex), t: 1 }); }


// ---------- Puzzle ----------
const GHOST = new THREE.Color(0x6b8088), GHOST_NEAR = new THREE.Color(0x0d7480);
const PUZZLE_CAM = new THREE.Vector3(0, 0, 3.9);
const puzzle = { on: false, narrow: false, done: false, start: 0, end: 0, errors: 0, hints: 0, msg: '', cls: '', lastGrab: null, timer: null };
function isShown(m) {
  // hors Corps entier : une pièce masquée revient pendant le puzzle, le quiz et l'examen (toutes les pièces y servent)
  if (cyc.on && m === cyc.mesh) return true;   // cycle hormonal : la coupe utérus-ovaire reste visible
  if (leg.on && !puzzle.on && !quiz.on && !exam.on && SYS.LEGENDE?.cacher?.includes(m.userData.id)) return false;   // légendes du cours : les coupes agrandies boucheraient la vue
  if (!SYS.composite) return puzzle.on || quiz.on || exam.on || !m.userData.hidden;
  const L = layers[ORG[m.userData.id].sys];
  return L.on && !m.userData.hidden;
}
function activePickables() { return puzzle.on ? pickables.filter((m) => !m.userData.placed) : pickables.filter(isShown); }
const placedCount = () => pickables.filter((m) => m.userData.placed).length;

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
  const p = v.clone().project(camera);
  return { x: (p.x + 1) * host.clientWidth / 2, y: (1 - p.y) * host.clientHeight / 2 };
}
function screenDist(a, b) { const A = toPx(a), B = toPx(b); return Math.hypot(A.x - B.x, A.y - B.y); }
function snapPx() {
  // 0,07 unité de scène convertie en pixels, au moins 24 px pour rester confortable au doigt
  return Math.max(24, screenDist(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.07, 0, 0)));
}

function startPuzzle() {
  clearUndo();
  if (quiz.on) setQuiz(false);
  select(null, false); stopIntro(); setExplode(0);
  Object.assign(puzzle, { on: true, done: false, errors: 0, hints: 0, msg: '', cls: '', lastGrab: null, start: performance.now(), narrow: host.clientWidth <= 860 });
  document.body.classList.add('puzzle-on'); $('bPuzzle').classList.add('on'); $('bPuzzle').setAttribute('aria-pressed', 'true');
  const slots = makeSlots(puzzle.narrow, pickables.length);
  const fit = puzzle.fit;
  pickables.forEach((m, i) => {
    const u = m.userData;
    Object.assign(u, { placed: false, snapped: false, hintT: 0, pzScale: Math.min(SYS.pzMax ?? 1, fit / u.size) });
    u.slot.copy(slots[i]); u.dragTarget.copy(u.slot).sub(u.home);
    u.ghost.visible = true;
  });
  camAnim = { from: camera.position.clone(), to: PUZZLE_CAM.clone(), t: 0 };
  focusTarget = HOME_TARGET.clone();
  clearInterval(puzzle.timer); puzzle.timer = setInterval(updateTime, 1000);
  renderPuzzleCard(); updateList();
}
function stopPuzzle() {
  clearUndo();
  puzzle.on = false; clearInterval(puzzle.timer);
  document.body.classList.remove('puzzle-on'); $('bPuzzle').classList.remove('on'); $('bPuzzle').setAttribute('aria-pressed', 'false');
  pickables.forEach((m) => { const u = m.userData; u.placed = false; u.snapped = false; u.hintT = 0; u.dragTarget.set(0, 0, 0); u.ghost.visible = false; });
  controls.autoRotate = false;
  card.classList.remove('pz', 'finished'); renderCard(null); updateList();
}
$('bPuzzle').addEventListener('click', () => (puzzle.on ? stopPuzzle() : startPuzzle()));

// ---------- Annuler un déplacement ----------
// Chaque prise d'organe (ou « Assembler ») mémorise où étaient les pièces avant ; Annuler les y renvoie, une étape à la fois.
const undoStack = [];
function pushUndo(ms) {
  if (!ms.length) return;
  undoStack.push(ms.map((m) => ({ m, target: m.userData.dragTarget.clone(), placed: m.userData.placed })));
  if (undoStack.length > 60) undoStack.shift();
  updateUndo();
}
function clearUndo() { undoStack.length = 0; updateUndo(); }
function updateUndo() { $('bUndo').disabled = !undoStack.length; }
function undo() {
  const step = undoStack.pop();
  if (!step) return;
  stopIntro();
  for (const { m, target, placed } of step) {
    if (!m.parent) continue;                       // section changée entre-temps
    const u = m.userData;
    u.dragTarget.copy(target);
    if (puzzle.on && !puzzle.done && u.placed !== placed) {
      u.placed = placed; u.snapped = false; u.ghost.visible = !placed;
      if (!placed) u.drag.set(0, 0, 0);            // la pièce repart de sa place vers où elle était
    }
  }
  if (puzzle.on) { setMsg('Déplacement annulé.', ''); renderPuzzleCard(); }
  updateList(); updateUndo();
}
$('bUndo').addEventListener('click', undo);
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z' && !e.target.closest('input, textarea, [contenteditable]')) {
    if (!undoStack.length || exam.on) return;
    e.preventDefault(); undo();
  }
});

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
    setMsg(`${ORG[u.id].nom} : bien placé !`, 'good');
    if (placedCount() === pickables.length) return finishPuzzle();
  } else {
    u.snapped = false;
    const wrong = pickables.find((o) => o !== m && screenDist(free, o.userData.home) < thr * 0.8);
    if (wrong) {
      puzzle.errors++;
      flash(m, 0xb5473a);
      u.dragTarget.copy(u.slot).sub(u.home);
      setMsg(`Pas ici : cette place est celle de « ${ORG[wrong.userData.id].nom} ». La pièce retourne sur le côté.`, 'bad');
    } else {
      u.dragTarget.copy(u.drag);        // posée librement, sans pénalité
      setMsg('', '');
    }
  }
  renderPuzzleCard(); updateList();
}
function giveHint() {
  const left = pickables.filter((m) => !m.userData.placed);
  if (!left.length) return;
  const m = puzzle.lastGrab && !puzzle.lastGrab.userData.placed ? puzzle.lastGrab : left[Math.floor(Math.random() * left.length)];
  puzzle.hints++;
  m.userData.hintT = 3;
  setMsg(`Indice : ${ORG[m.userData.id].nom} et sa place clignotent.`, '');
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
function readBest() { try { return +localStorage.getItem(`atlas-${SYS_ID}-puzzle-best`) || 0; } catch { return 0; } }
function writeBest(ms) { try { localStorage.setItem(`atlas-${SYS_ID}-puzzle-best`, String(ms)); } catch {} }

function finishPuzzle() {
  puzzle.done = true; puzzle.end = performance.now(); clearInterval(puzzle.timer);
  clearUndo();
  const ms = puzzle.end - puzzle.start;
  const pen = puzzle.errors + 2 * puzzle.hints;
  puzzle.stars = pen === 0 ? 3 : pen <= 3 ? 2 : 1;
  const best = readBest();
  puzzle.record = !best || ms < best;
  if (puzzle.record) writeBest(ms);
  puzzle.best = puzzle.record ? ms : best;
  pickables.forEach((m, i) => setTimeout(() => flash(m, 0x2f8a4c), i * 80));
  controls.autoRotate = !reduceMotion;
  renderPuzzleCard(); updateList();
}

function renderPuzzleCard() {
  const n = placedCount(), N = pickables.length;
  card.classList.remove('welcome'); card.classList.add('pz');
  card.classList.toggle('finished', puzzle.done);
  if (puzzle.done) {
    const ms = puzzle.end - puzzle.start;
    card.innerHTML = `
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
    card.innerHTML = `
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
    const m = organs[b.dataset.id];
    b.classList.toggle('done', !!(puzzle.on && m && m.userData.placed));
  });
}

// ---------- Boucle ----------
function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
// Cadre libre entre les panneaux : on y centre le modèle et on l'y fait tenir.
const frame = { cx: 0, cy: 0, zoom: 1, init: false };
function fitView(k) {
  const W = host.clientWidth, H = host.clientHeight;
  const narrow = W <= 860;
  const rect = (id) => { const el = $(id); return el && !el.hidden && !el.classList.contains('folded') && el.getClientRects().length ? el.getBoundingClientRect() : null; };
  const list = rect('list'), cardR = rect('card') || rect('exam'), dock = rect('dock'), top = $('top').getBoundingClientRect();
  let l = 0, r = W, t = top.bottom + 8, b = dock ? dock.top - 8 : H;
  const sch = narrow ? null : rect('schema');   // schéma du cours à droite (ordi) : la 3D se range à sa gauche
  if (narrow) {
    if (list) t = list.bottom + 6;
    if (cardR) b = Math.min(b, cardR.top - 6);
  } else {
    if (list) l = list.right + 8;
    if (cardR) r = cardR.left - 8;
    if (sch) r = Math.min(r, sch.left - 8);
    t = 20 + (top.bottom - 12) * explodeT;   // vue éclatée : on garde la place des étiquettes sous l'en-tête
  }
  if (beat.on) t = Math.max(t, $('ecg').getBoundingClientRect().bottom + 8);   // cœur qui bat : sous le tracé ECG
  if (cyc.on) t = Math.max(t, $('cycle').getBoundingClientRect().bottom + 8);   // cycle hormonal : sous le graphique
  const fw = Math.max(80, r - l), fh = Math.max(80, b - t);
  Object.assign(frame, { l, r, t, b });
  const unitsPerPx = 2.24 / H;
  const cf = SYS ? SYS.cadre : { h: 2.1, w: 0.9, he: 0.75, we: 1.4 };
  let mh = cf.h + cf.he * explodeT, mw = cf.w + cf.we * explodeT;
  if (narrow) mw *= 1 + 0.15 * explodeT;
  if (puzzle.on) { mh = puzzle.mh; mw = puzzle.mw; }
  let zoom = Math.min(1.6, fw / (mw / unitsPerPx), fh / (mh / unitsPerPx));
  // Organe choisi : on s'approche des petites pièces (cœur, valves…).
  if (selected && !puzzle.on) {
    const u = selected.userData, sz = u.focusPart != null && u.partBoxes ? u.partBoxes[u.focusPart].getSize(new THREE.Vector3()).length() * 0.8 : u.size;
    zoom *= Math.min(u.focusPart != null || u.parts ? Math.max(4, (SYS.zoomMax ?? 2.2) * 1.5) : (SYS.zoomMax ?? 2.2), Math.max(1, (u.parts && u.focusPart == null ? 1.15 : 0.8) / (sz * selected.scale.x)));   // organe composé : plus gros, pour lire ses parties
    // mais on laisse la place des étiquettes fléchées de chaque côté
    if (u.parts && showArrows && u.focusPart == null && !narrow) zoom = Math.max(Math.min(1.6, fw / (mw / unitsPerPx)), Math.min(zoom, Math.max(140, fw - 480) / ((u.half.x * 2 * selected.scale.x) / unitsPerPx)));
  }
  if (beat.on && !selected && organs.coeur) zoom *= Math.min(3.2, Math.max(1, 0.9 / organs.coeur.userData.size));   // cœur qui bat : on s'approche du cœur
  if (cyc.on && !selected && cyc.mesh) {   // cycle : on s'approche de la coupe utérus-ovaire, sans la couper sur les côtés
    const u = cyc.mesh.userData;
    zoom = Math.min(zoom * Math.min(4, Math.max(1, 2.2 / (u.size * cyc.mesh.scale.x))), Math.max(zoom, 0.92 * fw / ((u.half.x * 2 * cyc.mesh.scale.x) / unitsPerPx)));
  }
  if (legActive() && !selected && leg.ext) {   // légendes du cours : on s'approche des organes légendés, en gardant la place des étiquettes
    const side = narrow ? 210 : 440;
    zoom = Math.max(zoom, Math.min(zoom * 4, Math.max(fw * 0.42, fw - side) / (leg.ext.w / unitsPerPx), (fh - 30) / (leg.ext.h / unitsPerPx)));
  }
  const cx = (l + r) / 2, cy = (t + b) / 2;
  if (!frame.init) { Object.assign(frame, { cx, cy, zoom, init: true }); }
  frame.cx += (cx - frame.cx) * k; frame.cy += (cy - frame.cy) * k; frame.zoom += (zoom - frame.zoom) * k;
  camera.setViewOffset(W, H, W / 2 - frame.cx, H / 2 - frame.cy, W, H);
  camera.zoom = frame.zoom;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const clock = new THREE.Clock();
function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (etudeOuverte()) { requestAnimationFrame(tick); return; }   // espace Étude plein écran : l'atlas ne se dessine pas derrière
  if (typeof GZ !== 'undefined') drawGizmo();
  const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 7);
  const prevT = explodeT;
  explodeT += (explodeTarget - explodeT) * k;
  if (Math.abs(explodeTarget - explodeT) < 1e-4) explodeT = explodeTarget;
  // la planche éclatée descend plus bas qu'elle ne monte : on suit son centre
  const dy = (SYS?.cadre.dy ?? 0) * (explodeT - prevT);
  if (dy && !selected) { controls.target.y -= dy; camera.position.y -= dy; if (focusTarget) focusTarget.y -= dy; }

  for (const m of Object.values(organs)) {
    const u = m.userData;
    if (!press || !press.dragging || press.hit.object !== m) u.drag.lerp(u.dragTarget, k);
    if (u.repere) {
      // les repères s'effacent quand on écarte les organes
      m.material.opacity = (ORG[u.id].opacite ?? 0.4) * (1 - explodeT * 0.8);
      continue;
    }
    const grabbed = press && press.dragging && press.hit.object === m;
    if (u.explodeGoal) u.explode.lerp(u.explodeGoal, k);
    if (u.explode2Goal) u.explode2.lerp(u.explode2Goal, k);
    m.position.copy(basePosition(m));
    if (!(puzzle.on && u.snapped && grabbed)) m.position.add(u.drag);
    const sc = !puzzle.on || u.placed || grabbed ? 1 : u.pzScale;
    m.scale.setScalar(m.scale.x + (sc - m.scale.x) * k);
    if (u.ghost) updateGhost(m, dt, grabbed);
    const isSel = selected === m, isHov = hovered === m;
    m.visible = isShown(m);
    const base = (ORG[u.id].opacite ?? 1) * (SYS.composite ? layers[ORG[u.id].sys].op : 1) * (beat.on && organs.conduction && /^(coronaire_|veines_coeur)/.test(u.id) ? 0.45 : 1) * (beat.on && u.id === 'coeur' ? 0.35 : 1) * (legActive() && SYS.LEGENDE.translucides?.includes(u.id) ? 0.4 : 1);
    const dim = selected ? (isSel ? 1 : Math.min(base, 0.22)) : base;
    u.opacity += (dim - u.opacity) * k;
    m.material.opacity = u.opacity;
    m.material.depthWrite = u.opacity > 0.95;
    let ei = isSel ? 0.22 : isHov ? 0.14 : 0;
    if (u.hintT > 0) ei = Math.max(ei, 0.35 + 0.3 * Math.sin(performance.now() / 120));
    const f = flashes.get(m);
    if (f) {
      m.material.emissive.copy(f.color); ei = Math.max(ei, 0.7 * f.t); f.t -= dt * 1.2;
      if (f.t <= 0) { flashes.delete(m); m.material.emissive.set(ORG[u.id].couleur); }
    }
    if (beat.on && VALVES[u.id]) { const open = valveOpen(u.id); const c = open ? '#2fae55' : '#c8362e'; m.material.color.set(c); m.material.emissive.set(c); ei = Math.max(ei, 0.35); }
    m.material.emissiveIntensity += (ei - m.material.emissiveIntensity) * k;
  }
  if (beat.on) stepBeat(dt);
  if (cyc.on) stepCycle(dt);
  if (selected && followSel) focusTarget = worldPos(selected);
  updateCompositions();
  if (focusTarget) {
    controls.target.lerp(focusTarget, k * 0.6);
    if (controls.target.distanceTo(focusTarget) < 1e-3 && !selected) focusTarget = null;
  }
  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 1.6); distGoal = null;
    const e = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.from, camAnim.to, e);
    if (camAnim.t >= 1) camAnim = null;
  } else if (distGoal != null) {
    // on garde l'angle de vue, seule la distance à la cible change
    const off = camera.position.clone().sub(controls.target), d = off.length();
    const nd = Math.abs(distGoal - d) < 1e-3 ? distGoal : d + (distGoal - d) * k * 0.6;
    camera.position.copy(controls.target).add(off.multiplyScalar(nd / Math.max(d, 1e-6)));
    if (nd === distGoal) distGoal = null;
  }
  fitView(k);
  controls.update(dt);
  drawColumnLabels();
  updateSeparation(k); drawCallouts();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

// ---------- Sections : un système à la fois ----------
let ticking = false, loadingSys = null;
function clearScene() {
  for (const m of [...root.children]) {
    root.remove(m);
    m.material?.dispose();
    if (!m.userData.isGhost) m.geometry?.dispose();
  }
  for (const k of Object.keys(organs)) delete organs[k];
  pickables = []; hovered = null; selected = null; flashes.clear(); setTip(null);
  clearUndo();
}
// Menu déroulant des sections, tout à gauche : il ne recouvre la scène que lorsqu'on l'ouvre
const SEC_COUL = (id) => SYSTEMES[id].couleur || 'conic-gradient(#c98a5a 0 25%, #d98c95 0 50%, #b9524e 0 75%, #d8cdb6 0)';
if (DEV) { $('devTag').hidden = false; document.querySelectorAll('.devonly').forEach((e) => { e.hidden = false; }); }   // version de développement : sections en cours de vérification visibles
function buildTabs() {
  $('tabs').innerHTML = ORDRE.map((id) =>
    `<button class="tab" type="button" data-sys="${id}" aria-selected="false"><span class="dot" style="background:${SEC_COUL(id)}"></span>${SYSTEMES[id].court}<span class="rv" hidden></span><small>${SYSTEMES[id].cours}</small></button>`).join('') +
    BIENTOT.map((s) => `<span class="tab soon" title="Section en cours de vérification"><span class="dot" style="background:${s.couleur}"></span>${s.court}<small>${s.cours} · bientôt</small></span>`).join('');
  $('tabs').querySelectorAll('[data-sys]').forEach((b) => b.addEventListener('click', () => { setMenu(false); location.hash = b.dataset.sys; }));
}
function setMenu(v) { $('tabs').hidden = !v; $('secBtn').setAttribute('aria-expanded', String(v)); }
$('secBtn').addEventListener('click', (e) => { e.stopPropagation(); setMenu($('tabs').hidden); });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.secmenu')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
async function showSystem(id) {
  if (!SYSTEMES[id]) id = ORDRE[0];
  if (SYS === SYSTEMES[id] || loadingSys === id) return;
  loadingSys = id;
  if (puzzle.on) stopPuzzle();
  if (quiz.on) setQuiz(false);
  document.querySelectorAll('#tabs [data-sys]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.sys === id)));
  $('secName').textContent = SYSTEMES[id].court; $('secDot').style.background = SEC_COUL(id);
  const loader = $('loader'); loader.hidden = false; loader.style.opacity = 1; $('loadbar').style.width = '0%';
  $('loadtxt').textContent = 'Chargement : ' + SYSTEMES[id].nom.toLowerCase() + '…';
  try {
    const data = SYSTEMES[id].composite ? await loadComposite(SYSTEMES[id]) : await loadData(SYSTEMES[id].data);
    if (loadingSys !== id) return;
    SYS = SYSTEMES[id]; ORG = SYS.ORGANES; SYS_ID = id;
    document.body.classList.toggle('composite', !!SYS.composite);
    clearScene();
    buildMeshes(data); SYS_DATA = data;
    $('subtitle').textContent = `${SYS.nom} · ${pickables.length} pièces anatomiques`;
    if (cyc.on) { cyc.mesh = null; setCycle(false); }
    if (beat.on) setBeat(false);
    $('bBeat').hidden = !SYS.battement;
    if (leg.on) setLegende(false);
    schemasSection(id, !!SYS.composite);
    buildList(); paintSexe(); paintCycleBtn(); paintLegendeBtn(); paintRev(); select(null, false); toggleReperes(false); paintFold('list');
    explodeT = reduceMotion ? 0 : 0.9; setExplode(0);
    camera.position.copy(HOME_CAM); controls.target.copy(HOME_TARGET); focusTarget = null; camAnim = null;
    controls.autoRotate = !reduceMotion;
    loader.style.opacity = 0;
    setTimeout(() => { if (loader.style.opacity === '0') loader.hidden = true; }, 500);
    if (!ticking) { ticking = true; tick(); }
  } catch (err) {
    $('loadtxt').textContent = 'Impossible de charger les modèles 3D (' + err.message + '). Recharge la page.';
  } finally { if (loadingSys === id) loadingSys = null; }
}
// Corps entier : tous les systèmes dans le repère du squelette (même échelle pour tous)
async function loadComposite(C) {
  const ids = ORDRE.filter((s) => !SYSTEMES[s].composite && !SYSTEMES[s].horsCorps);   // les tissus (échelle microscopique) n'ont pas de place dans le corps
  const all = {};
  // Toutes les sections sont téléchargées en même temps (bien plus rapide qu'une par une) ; la barre suit la moyenne.
  const part = ids.map(() => 0); let finies = 0;
  const afficher = () => {
    $('loadtxt').textContent = `Chargement du corps entier : ${finies}/${ids.length} sections…`;
    $('loadbar').style.width = (part.reduce((a, b) => a + b, 0) / ids.length) * 100 + '%';
  };
  afficher();
  await Promise.all(ids.map((s, i) => loadData(SYSTEMES[s].data, (f) => { part[i] = f; afficher(); })
    .then((d) => { all[s] = d; })
    .catch((e) => { part[i] = 1; console.warn('Section non chargée :', s, e); })   // une section en panne n'empêche pas le reste
    .finally(() => { finies++; afficher(); })));
  if (C.ready) return C.data;
  const G = all[C.repereGlobal] || Object.values(all)[0];
  const meshes = {};
  C.GROUPES = []; C.ORGANES = {}; C.ECLATE = {}; C.ABSENTS = [];
  for (const s of ids) {
    const S = SYSTEMES[s], D = all[s];
    if (!D) continue;
    C.GROUPES.push({ id: s, nom: S.nom, couleur: S.couleur });
    if (!layers[s]) layers[s] = { on: !(C.masques || []).includes(s), op: 1 };
    for (const [k, d] of Object.entries(D.meshes)) {
      const o = S.ORGANES[k], key = `${s}.${k}`;
      if (!o || o.groupe === 'repere' || (C.doublons || []).includes(key)) continue;
      const { opacite, toujours, ...rest } = o;
      C.ORGANES[key] = { ...rest, groupe: s, sys: s };
      meshes[key] = { ...d, xf: { s: D.scale, c: D.center, gs: G.scale, gc: G.center } };
      if (S.ECLATE[k]) C.ECLATE[key] = S.ECLATE[k].map((v) => v * D.scale / G.scale);
    }
  }
  C.ready = true; C.data = { meshes };
  return C.data;
}
// ---------- Panneaux repliables ----------
const ARROW = { l: 'm15 18-6-6 6-6', r: 'm9 18 6-6-6-6', d: 'm6 9 6 6 6-6', u: 'm18 15-6-6-6 6' };
const FOLDS = {
  list: { open: 'l', closed: 'r', label: () => (SYS?.composite ? 'Calques' : 'Organes') },
  card: { open: 'r', closed: 'l', label: () => 'Fiche' },
  dock: { open: 'd', closed: 'u', label: () => 'Commandes' },
  brand: { open: 'l', closed: 'r', label: () => '' },
};
let foldState = {};
try { foldState = JSON.parse(localStorage.getItem('atlas-panneaux') || '{}'); } catch { foldState = {}; }
const foldEl = (k) => (k === 'brand' ? document.querySelector('.brand') : $(k));
function foldBtn(k) { return k === 'brand' ? document.querySelector('.tfold') : foldEl(k).querySelector(':scope > .fold'); }
function ensureFold(k) {
  if (foldBtn(k)) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'fold' + (k === 'brand' ? ' tfold' : '');
  b.addEventListener('click', (e) => { e.stopPropagation(); setFold(k, !foldState[k]); });
  if (k === 'brand') $('top').append(b); else if (k === 'dock') foldEl(k).append(b); else foldEl(k).prepend(b);
  paintFold(k);
}
function paintFold(k) {
  const b = foldBtn(k); if (!b) return;
  const f = FOLDS[k], on = !!foldState[k], lbl = f.label();
  foldEl(k).classList.toggle('folded', on);
  b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ARROW[on ? f.closed : f.open]}"/></svg>${lbl ? `<span class="flbl">${lbl}</span>` : ''}`;
  const t = (on ? 'Afficher ' : 'Ranger ') + (lbl ? (k === 'card' ? 'la fiche' : k === 'dock' ? 'les commandes' : 'la liste') : 'le titre');
  b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-expanded', String(!on));
}
function setFold(k, v) {
  foldState[k] = v; paintFold(k);
  try { localStorage.setItem('atlas-panneaux', JSON.stringify(foldState)); } catch { /* stockage indisponible */ }
}
for (const k of Object.keys(FOLDS)) {
  ensureFold(k);
  if (k === 'list' || k === 'card') new MutationObserver(() => ensureFold(k)).observe(foldEl(k), { childList: true });   // la liste et la fiche sont redessinées souvent
}

// ---------- Composition des organes ----------
// Les pièces faites de plusieurs maillages BodyParts3D (côtes, vertèbres, chefs musculaires, dents…) gardent la liste de leurs sous-parties.
// On les colore une par une quand l'organe est choisi ou quand on zoome de près.
function setupParts(m, g, mat, parts, couleur) {
  const n = g.attributes.position.count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  mat.vertexColors = true;
  const base = new THREE.Color(couleur), pos = g.attributes.position;
  // teintes douces bien distinctes, mêlées à la couleur de l'organe pour rester dans son ton
  const PAL = ['#c0504d', '#3f7fbf', '#e0a030', '#4f9a6a', '#8a5fb5', '#d0703a', '#2f9aa0', '#b5487f', '#7a8f2e', '#5d6fd0'];
  const mix = 0.62 + 0.25 * Math.max(0, base.getHSL({}).l - 0.6) / 0.4;   // organes très clairs (os, dents) : couleurs plus franches
  // couleurs fixées par la section (tissus : teintes de coloration histologique), toujours affichées
  const fixe = parts.some((p) => p[5]);
  const strong = parts.map((p, i) => (p[5] ? new THREE.Color(p[5]).offsetHSL(0, 0.1, 0.06) : new THREE.Color(PAL[i % PAL.length])));
  const cols = parts.map(([nom, , , , , cf], i) => {
    if (cf) return new THREE.Color(cf);
    if (/^Gencive/.test(nom)) return new THREE.Color('#d98585');
    const c = base.clone().lerp(strong[i], mix);
    return i >= PAL.length && (i / PAL.length) % 2 >= 1 ? c.offsetHSL(0, 0, -0.08) : c;
  });
  const boxes = parts.map(([, v0, nv]) => {
    const b = new THREE.Box3(), p = new THREE.Vector3();
    for (let i = v0; i < v0 + nv; i++) b.expandByPoint(p.fromBufferAttribute(pos, i));
    return b;
  });
  // point d'accroche de chaque flèche : le sommet de la partie le plus proche du centre de sa boîte (reste sur l'os même s'il est courbe)
  const anchors = parts.map(([, v0, nv], i) => {
    const c = boxes[i].getCenter(new THREE.Vector3()), p = new THREE.Vector3(); let best = c.clone(), bd = Infinity;
    for (let j = v0; j < v0 + nv; j += 2) { p.fromBufferAttribute(pos, j); const d = p.distanceToSquared(c); if (d < bd) { bd = d; best.copy(p); } }
    return best;
  });
  const offs = boxes.map((b) => b.getCenter(new THREE.Vector3()));   // direction d'écartement des parties (depuis le centre de l'organe)
  Object.assign(m.userData, { parts, partCols: cols, partStrong: strong, partBoxes: boxes, partAnchors: anchors, partOffs: offs, basePos: pos.array.slice(), sep: 0, sepTarget: 0, compo: false, hiPart: -1, focusPart: null, fixe });
  if (fixe) paintParts(m);
}
const _grey = new THREE.Color(0xd9dcdc);
function paintParts(m) {
  const u = m.userData, attr = m.geometry.attributes.color, a = attr.array;
  const white = !u.compo && !u.fixe;
  m.material.color.set(white ? ORG[u.id].couleur : 0xffffff);
  u.parts.forEach(([, v0, nv], i) => {
    let c = white ? null : u.partCols[i];
    const hi = !white && (i === u.hiPart || i === u.focusPart);
    if (!white && u.focusPart != null && !hi) c = c.clone().lerp(_grey, 0.7);   // une partie choisie : les autres s'effacent
    if (!white && i === u.focusPart) c = u.partStrong[i];
    const lit = hi && i !== u.focusPart;   // partie survolée : éclaircie
    const r = white ? 1 : lit ? Math.min(1, c.r * 1.25 + 0.12) : c.r, gg = white ? 1 : lit ? Math.min(1, c.g * 1.25 + 0.12) : c.g, b = white ? 1 : lit ? Math.min(1, c.b * 1.25 + 0.12) : c.b;
    for (let j = v0; j < v0 + nv; j++) { a[j * 3] = r; a[j * 3 + 1] = gg; a[j * 3 + 2] = b; }
  });
  attr.needsUpdate = true;
}
// Zoom fort (caméra proche) : l'organe survolé montre sa composition, même sans le choisir
const COMPO_DIST = 1.7;
// ---------- Cœur qui bat : cycle cardiaque et ECG (CM 7) ----------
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
const phaseT = () => (beat.t / LENT) % CYCLE;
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
    <div class="ecgtxt"><strong id="ecgPh"></strong><span id="ecgSnd"></span><p id="ecgTx"></p><p id="ecgInf" class="ecginf" hidden></p><small>Ralenti 2 fois · vert : valve ouverte, rouge : fermée${organs.conduction ? ' · jaune vif : influx électrique' : ''} · glisse la barre rouge pour parcourir le cycle</small></div>`;
  $('ecgPause').addEventListener('click', () => setBeatPause(!beat.pause));
  const svg = $('ecgSvg');
  const scrubTo = (e) => { const r = svg.getBoundingClientRect(); beat.t = Math.min(0.9999, Math.max(0, (e.clientX - r.left) / r.width)) * CYCLE * LENT; };
  svg.addEventListener('pointerdown', (e) => { e.preventDefault(); beat.scrub = true; svg.setPointerCapture(e.pointerId); scrubTo(e); });
  svg.addEventListener('pointermove', (e) => { if (beat.scrub) scrubTo(e); });
  const end = () => { beat.scrub = false; };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end); svg.addEventListener('lostpointercapture', end);
  setBeatPause(false);
}
const PAUSE_ICO = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
const PLAY_ICO = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L8.5 4.64A1 1 0 0 0 7 5.5z"/></svg>';
function setBeatPause(v) {
  beat.pause = v; const b = $('ecgPause'); if (!b) return;
  b.innerHTML = v ? PLAY_ICO : PAUSE_ICO; b.title = v ? 'Reprendre (Espace)' : 'Mettre en pause (Espace)';
  b.setAttribute('aria-label', v ? 'Reprendre les battements' : 'Mettre en pause les battements'); b.classList.toggle('on', v);
}
addEventListener('keydown', (e) => {
  if (!beat.on || e.code !== 'Space' || e.repeat || e.target.closest('input, textarea, select, button, [contenteditable]')) return;
  e.preventDefault(); setBeatPause(!beat.pause);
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
  const k = organs.conduction, m = organs.coeur;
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
  const k = organs.conduction; if (!k?.userData.parts) return;
  k.geometry.attributes.position.array.set(k.userData.basePos); k.geometry.attributes.position.needsUpdate = true;
  paintParts(k);
}
let lastPh = -1;
function stepBeat(dt) {
  if (!beat.pause && !beat.scrub) beat.t += dt;
  const p = phaseT(), m = organs.coeur;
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
  beat.on = v; beat.t = 0; beat.pause = false; beat.scrub = false; lastPh = -1;
  $('bBeat').classList.toggle('on', v); $('bBeat').setAttribute('aria-pressed', String(v));
  $('ecg').hidden = !v;
  if (v) {
    buildEcg(); setExplode(0); select(null, false); if (organs.coeur) focusTarget = worldPos(organs.coeur);
    const m = organs.coeur; if (m?.userData.parts) { m.userData.sepTarget = 0; m.userData.sep = 0; }
    const k = organs.conduction; if (k?.userData.parts) { k.userData.sepTarget = 0; k.userData.sep = 0; k.userData.compo = false; k.userData.focusPart = null; }
  } else {
    const m = organs.coeur;
    if (m?.userData.parts) { m.geometry.attributes.position.array.set(m.userData.basePos); m.geometry.attributes.position.needsUpdate = true; }
    resetInflux();
    for (const id of Object.keys(VALVES)) if (organs[id]) { organs[id].material.emissive.set(ORG[id].couleur); organs[id].material.color.set(ORG[id].couleur); }
    if (!selected) focusTarget = HOME_TARGET.clone();
  }
}
$('bBeat').addEventListener('click', () => { stopIntro(); if (puzzle.on || quiz.on) return; setBeat(!beat.on); });
for (const b of ['bPuzzle', 'bQuiz']) $(b).addEventListener('click', () => { if (beat.on) setBeat(false); }, true);

// ---------- Cycle hormonal de la femme sur 28 jours (CM 4 et CM 11) ----------
// Bouton « Cycle » en mode Femme (Reproducteur et Endocrine) : graphique FSH, LH, œstrogènes,
// progestérone avec les phases, curseur rouge déplaçable et pause comme l'ECG. Dans Reproducteur, la coupe agrandie
// de l'utérus et de l'ovaire suit le jour choisi : stades des follicules, ovulation, corps jaune, épaisseur de l'endomètre.
const cyc = { on: false, t: 0, pause: false, scrub: false, mesh: null, last: -1, etape: -1 };
const CYC_JOUR_S = 0.9;   // durée d'un jour à l'écran, en secondes
const cycDay = () => 1 + (cyc.t / (CYC_JOUR_S * CY.JOURS)) % 1 * CY.JOURS;
const cycleOK = () => SEXE === 'f' && (SYS_ID === 'reproducteur' || SYS_ID === 'endocrine');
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
  b.innerHTML = v ? PLAY_ICO : PAUSE_ICO; b.title = v ? 'Reprendre (Espace)' : 'Mettre en pause (Espace)';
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
  if (m.userData.cyc) paintParts(m);
  m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox();
}
function setCycle(v) {
  if (cyc.on && !v) resetCycleMesh();
  cyc.on = v; cyc.t = 0; cyc.pause = false; cyc.scrub = false; cyc.last = -1; cyc.etape = -1;
  cyc.mesh = v && SYS_ID === 'reproducteur' && organs.coupe_uterus?.userData.parts ? organs.coupe_uterus : null;
  $('bCycle').classList.toggle('on', v); $('bCycle').setAttribute('aria-pressed', String(v));
  $('cycle').hidden = !v;
  if (v) {
    if (beat.on) setBeat(false);
    buildCycle(); setExplode(0); select(null, false);
    if (matchMedia('(max-width: 860px)').matches && !foldState.card) { foldState.card = true; paintFold('card'); }   // téléphone : la fiche se range pour laisser voir la coupe (sans le retenir)
    if (cyc.mesh) { const u = cyc.mesh.userData; u.sepTarget = 0; u.sep = 0; focusTarget = worldPos(cyc.mesh); }
  } else if (!selected) focusTarget = HOME_TARGET.clone();
}
$('bCycle').addEventListener('click', () => { stopIntro(); if (puzzle.on || quiz.on) return; setCycle(!cyc.on); });
for (const b of ['bPuzzle', 'bQuiz', 'bExam', 'bBeat']) $(b).addEventListener('click', () => { if (cyc.on) setCycle(false); }, true);

function updateCompositions() {
  const near = !puzzle.on && camera.position.distanceTo(controls.target) < COMPO_DIST && frame.zoom > 0;
  for (const m of pickables) {
    const u = m.userData; if (!u.parts) continue;
    const on = !puzzle.on && !quiz.on && (m === selected || (near && !selected && hovered === m));
    if (on !== u.compo) { u.compo = on; if (!on) { u.hiPart = -1; } paintParts(m); }
  }
}
function partAt(m, faceIndex) {
  const P = m.userData.parts; if (!P || faceIndex == null) return -1;
  return P.findIndex(([, , , f0, nf]) => faceIndex >= f0 && faceIndex < f0 + nf);
}
function setHiPart(m, i) {
  if (!m || !m.userData.parts || m.userData.hiPart === i) return;
  m.userData.hiPart = i; if (m.userData.compo) paintParts(m);
}
function compoHTML(id) {
  const m = organs[id], P = m?.userData.parts; if (!P) return '';
  const u = m.userData;
  return `<div class="compo"><dt>${u.zones ? 'Zones' : 'Composition'} · ${P.length} parties</dt>
    ${u.zones ? '<p class="chint">Zones tracées d’après le cours sur le modèle 3D : les limites sont approximatives.</p>' : ''}
    ${u.marks?.length ? `<p class="chint">Repères fléchés : ${u.marks.map((k) => esc(k.nom)).join(', ')}.</p>` : ''}
    <div class="ctools"><button type="button" class="ctog" data-c="fleches" aria-pressed="${showArrows}">Flèches</button><button type="button" class="ctog" data-c="ecarter" aria-pressed="${m.userData.sepTarget > 0}">Écarter les parties</button></div>
    <p class="chint">Survole l’organe, une partie ou une étiquette pour la repérer ; clique une partie pour zoomer dessus.</p>
    <ul>${P.map(([nom], i) => `<li><button type="button" class="part" data-i="${i}" aria-pressed="${m.userData.focusPart === i}"><span class="dot" style="background:#${m.userData.partCols[i].getHexString()}"></span><span class="pn">${esc(nom)}</span></button></li>`).join('')}</ul></div>`;
}
function bindCompo(id) {
  const m = organs[id]; if (!m?.userData.parts) return;
  card.querySelectorAll('.ctog').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.c === 'fleches') { showArrows = !showArrows; b.setAttribute('aria-pressed', String(showArrows)); try { localStorage.setItem('atlas-fleches', showArrows ? '1' : '0'); } catch { /* */ } }
    else { m.userData.sepTarget = m.userData.sepTarget > 0 ? 0 : 1; b.setAttribute('aria-pressed', String(m.userData.sepTarget > 0)); }
  }));
  card.querySelectorAll('.part').forEach((b) => {
    const i = +b.dataset.i;
    b.addEventListener('pointerenter', () => setHiPart(m, i));
    b.addEventListener('pointerleave', () => setHiPart(m, -1));
    b.addEventListener('click', () => {
      if (nomsCaches() && !b.classList.contains('montre')) { revelerNom(i); return; }   // noms cachés : le 1er clic dévoile le nom
      m.userData.focusPart = m.userData.focusPart === i ? null : i;
      card.querySelectorAll('.part').forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.i === m.userData.focusPart)));
      followSel = true; focusTarget = worldPos(m); distGoal = FOCUS_DIST; paintParts(m);
    });
  });
}

// ---------- Flèches vers les parties et écartement des parties ----------
let showArrows = true;
try { showArrows = localStorage.getItem('atlas-fleches') !== '0'; } catch { /* stockage indisponible */ }
// « Cacher les noms » : pour se tester sur un schéma fléché, les étiquettes (et la liste des parties) sont floutées ;
// un clic sur une étiquette ou une partie dévoile ce nom seulement. Choix gardé sur l'appareil.
let cacheNoms = false;
try { cacheNoms = localStorage.getItem('atlas-cache-noms') === '1'; } catch { /* stockage indisponible */ }
const bCacheNoms = $('bCacheNoms');
const nomsCaches = () => cacheNoms && !callouts.hidden;
function revelerNom(i) {
  cBox.children[i]?.classList.add('montre');
  card.querySelector(`.part[data-i="${i}"]`)?.classList.add('montre');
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
  for (const m of pickables) {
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
let calloutFor = null;
const arrowHead = (id, col) => `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0.6 0.8L9.4 5L0.6 9.2z" fill="${col}" stroke="#111" stroke-width="0.9" stroke-linejoin="round"/></marker>`;
// Couleur d'une flèche : les parties très claires (testicule, épididyme, os…) donnaient des flèches blanches sur un organe blanc.
// On garde la teinte mais on l'assombrit, et l'étiquette prend la même couleur (le code couleur reste le même des deux côtés).
const lum = (hex) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
function arrowCol(c) {
  const hsl = c.getHSL({}); if (lum('#' + c.getHexString()) < 0.3) return '#' + c.getHexString();
  return '#' + new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.3 + 0.1), Math.min(hsl.l, 0.34)).getHexString();
}
function buildCallouts(m) {
  calloutFor = m;
  cSvg.innerHTML = ''; cBox.innerHTML = '';
  if (m === 'legende') { buildLegende(); return; }
  if (!m) return;
  const u = m.userData;
  const court = matchMedia('(max-width: 860px)').matches ? ORG[u.id]?.courts : null;   // téléphone : noms courts sur les étiquettes (schémas très légendés)
  const heads = [];   // une pointe par couleur : « context-stroke » n'est pas dessiné par Chrome, les flèches n'avaient pas de pointe
  const sides = new Set(u.parts.map(([n]) => (n.match(/ · côté \w+$/) || [''])[0]));
  const same = sides.size === 1 ? [...sides][0] : '';   // toutes du même côté : inutile de le répéter sur chaque étiquette
  u.parts.forEach(([nom], i) => {
    if (same) nom = nom.slice(0, -same.length);
    const col = arrowCol(u.partStrong[i]);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('stroke', col); path.setAttribute('marker-end', `url(#cArrow${i})`);
    heads.push(arrowHead(`cArrow${i}`, col));
    cSvg.append(path);
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'clabel'; el.style.setProperty('--c', col);
    el.textContent = (court?.[nom] ?? nom).replace(/ \(zone approximative\)/, ' (approx.)');
    if (court?.[nom]) el.title = nom;
    el.addEventListener('pointerenter', () => setHiPart(m, i));
    el.addEventListener('pointerleave', () => setHiPart(m, -1));
    el.addEventListener('click', () => { if (nomsCaches() && !el.classList.contains('montre')) { revelerNom(i); return; } const b = card.querySelector(`.part[data-i="${i}"]`); if (b) b.click(); });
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
  const sel = selected && selected.userData.compo && showArrows && !puzzle.on && !quiz.on && !exam.on && selected.visible ? selected : null;
  const m = sel || (legActive() && !selected ? 'legende' : null);
  if (m !== calloutFor) buildCallouts(m);
  callouts.hidden = !m;
  document.body.classList.toggle('cache-noms', !!m && cacheNoms);
  bCacheNoms.hidden = !m;
  if (!m) return;
  bCacheNoms.style.left = (((frame.l ?? 0) + (frame.r ?? host.clientWidth)) / 2) + 'px'; bCacheNoms.style.top = ((frame.b ?? host.clientHeight) - 42) + 'px';
  const W = host.clientWidth, narrow = W <= 860;
  const labels = [...cBox.children], paths = [...cSvg.querySelectorAll('path[marker-end]')];
  const L = [], R = [];
  let pts, u = null;
  if (m === 'legende') {   // légendes du cours : une flèche par terme, sur la pièce de chaque organe (qui suit l'organe si on le déplace)
    pts = leg.items.map((it) => { const o = organs[it.id]; return toPx(_a.copy(it.p).multiplyScalar(o.scale.x).add(o.position)); });
    leg.items.forEach((it, i) => {
      const vis = organs[it.id].visible; labels[i].hidden = !vis; paths[i].style.display = vis ? '' : 'none';
      if (vis) (it.cote === 'g' ? L : R).push(i);
    });
  } else {
    u = m.userData;
    pts = u.partAnchors.map((a, i) => toPx(_a.copy(a).addScaledVector(u.partOffs[i], u.sep * SEP).multiplyScalar(m.scale.x).add(m.position)));
    for (const mk of u.marks) {
      _a.copy(mk.p); if (mk.part >= 0) _a.addScaledVector(u.partOffs[mk.part], u.sep * SEP);
      pts.push(toPx(_a.multiplyScalar(m.scale.x).add(m.position)));
    }
    const xs = pts.map((p) => p.x), cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    pts.forEach((p, i) => ((p.x < cx ? L : R).push(i)));
  }
  const hiOf = (i) => (u ? u.hiPart === i || u.focusPart === i : leg.hi === i);
  const top = (frame.t ?? 0) + 6, bot = (frame.b ?? host.clientHeight) - 6;
  const gap = narrow ? 18 : 21;
  for (const [side, ids] of [['l', L], ['r', R]]) {
    ids.sort((a, b) => pts[a].y - pts[b].y);
    // on étale les étiquettes pour qu'elles ne se chevauchent pas, en restant entre les panneaux
    const ys = ids.map((i) => pts[i].y);
    for (let j = 1; j < ys.length; j++) ys[j] = Math.max(ys[j], ys[j - 1] + gap);
    const over = ys.length ? ys[ys.length - 1] - (bot - gap / 2) : 0;
    if (over > 0) for (let j = ys.length - 1; j >= 0; j--) ys[j] = Math.min(ys[j] - (j === ys.length - 1 ? over : 0), j < ys.length - 1 ? ys[j + 1] - gap : Infinity);
    if (ys.length && ys[0] < top + gap / 2) { const sh = top + gap / 2 - ys[0]; for (let j = 0; j < ys.length; j++) ys[j] += sh; }
    if (!ids.length) continue;
    const edge = side === 'l' ? Math.min(...ids.map((i) => pts[i].x)) - (narrow ? 26 : 48) : Math.max(...ids.map((i) => pts[i].x)) + (narrow ? 26 : 48);
    ids.forEach((i, j) => {
      const el = labels[i], y = ys[j];
      let x = side === 'l' ? Math.max((frame.l ?? 0) + 4 + el.offsetWidth, edge) : Math.min((frame.r ?? W) - 4 - el.offsetWidth, edge);
      el.classList.toggle('r', side === 'r');
      el.style.left = (side === 'l' ? x - el.offsetWidth : x) + 'px'; el.style.top = y + 'px';
      el.classList.toggle('hi', hiOf(i));
      const p = pts[i], sx = side === 'l' ? x + 2 : x - 2, mx = sx + (side === 'l' ? 10 : -10);
      paths[i].setAttribute('d', `M${sx} ${y}L${mx} ${y}L${p.x} ${p.y}`);
      paths[i].classList.toggle('hi', hiOf(i));
    });
  }
}

// ---------- Légendes du cours (bouton « Légendes ») ----------
// Tous les termes d'une figure du cours fléchés en même temps, vus comme la figure (Reproducteur : coupe sagittale de
// l'homme, CM 11 diapo 37). Les étiquettes restent du côté où elles sont sur la diapo ; clic = fiche de l'organe.
const leg = { on: false, items: [], hi: -1, ext: null };
const legendeOK = () => !!SYS?.LEGENDE && !SYS.composite && pourSexe(SYS.LEGENDE);
const legActive = () => leg.on && !puzzle.on && !quiz.on && !exam.on;
function paintLegendeBtn() { $('bLegende').hidden = !legendeOK(); }
function legPoint(q) {   // mm patient -> repère de la section (comme les sommets), puis par rapport au centre de l'organe
  const c = SYS_DATA.center, s = SYS_DATA.scale;
  return new THREE.Vector3((q[0] - c[0]) / s, (q[2] - c[1]) / s, (-q[1] - c[2]) / s);
}
function setLegende(v) {
  leg.on = v && legendeOK();
  $('bLegende').classList.toggle('on', leg.on); $('bLegende').setAttribute('aria-pressed', String(leg.on));
  calloutFor = null;
  if (!leg.on) { if (!selected) { focusTarget = HOME_TARGET.clone(); camAnim = { from: camera.position.clone(), to: HOME_CAM.clone(), t: 0 }; } return; }
  if (cyc.on) setCycle(false);
  if (beat.on) setBeat(false);
  setExplode(0); select(null, false);
  const L = SYS.LEGENDE;
  leg.items = L.items.filter(([, id]) => organs[id]).map(([nom, id, part, q, cote]) => ({ nom, id, part, cote, p: legPoint(q).sub(organs[id].userData.home) }));
  const box = new THREE.Box3(); for (const it of leg.items) box.expandByPoint(it.p.clone().add(organs[it.id].userData.home));
  const sz = box.getSize(new THREE.Vector3()), dir = new THREE.Vector3(...L.vue).normalize();
  leg.ext = { w: Math.hypot(sz.z * dir.x, sz.x * dir.z) * 1.05 + 0.04, h: sz.y * 1.05 + 0.04 };   // largeur vue de côté ≈ profondeur avant-arrière
  const target = box.getCenter(new THREE.Vector3());
  focusTarget = target; followSel = false;
  camAnim = { from: camera.position.clone(), to: target.clone().add(dir.multiplyScalar(camera.position.distanceTo(controls.target))), t: 0 };
  controls.autoRotate = false;
  if (matchMedia('(max-width: 860px)').matches && !foldState.card) { foldState.card = true; paintFold('card'); }   // téléphone : la fiche se range pour laisser voir les légendes
}
function buildLegende() {
  const court = matchMedia('(max-width: 860px)').matches ? SYS.LEGENDE.courts : null;
  const heads = [];
  leg.items.forEach((it, i) => {
    const o = organs[it.id], pi = it.part && o.userData.parts ? o.userData.parts.findIndex(([n]) => n === it.part) : -1;
    const col = arrowCol(pi >= 0 ? o.userData.partStrong[pi] : new THREE.Color(ORG[it.id].couleur).offsetHSL(0, 0.05, -0.12));
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('stroke', col); path.setAttribute('marker-end', `url(#lArrow${i})`);
    heads.push(arrowHead(`lArrow${i}`, col));
    cSvg.append(path);
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'clabel'; el.style.setProperty('--c', col);
    el.textContent = court?.[it.nom] ?? it.nom; if (court?.[it.nom]) el.title = it.nom;
    el.addEventListener('pointerenter', () => { leg.hi = i; hovered = o; });
    el.addEventListener('pointerleave', () => { leg.hi = -1; if (hovered === o) hovered = null; });
    el.addEventListener('click', () => {
      if (nomsCaches() && !el.classList.contains('montre')) { el.classList.add('montre'); return; }
      select(it.id);
      const b = pi >= 0 && card.querySelector(`.part[data-i="${pi}"]`); if (b) b.click();
    });
    cBox.append(el);
  });
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  defs.innerHTML = heads.join(''); cSvg.prepend(defs);
}
$('bLegende').addEventListener('click', () => { stopIntro(); if (puzzle.on || quiz.on || exam.on) return; setLegende(!leg.on); });
for (const b of ['bPuzzle', 'bQuiz', 'bExam', 'bBeat', 'bCycle', 'bExplode']) $(b).addEventListener('click', () => { if (leg.on) setLegende(false); }, true);

// ---------- Boussole de navigation (comme le gizmo de Blender) ----------
// Les 3 axes du corps vus depuis la caméra : G/D (gauche/droite du patient), H/B (haut/bas), A/P (avant/arrière).
// Glisser dessus fait tourner la vue ; cliquer une boule place la caméra face à ce côté.
const GZ = { el: $('gizmo'), ctx: null, size: 104, hover: null, drag: null, balls: [] };
GZ.ctx = GZ.el.getContext('2d');
const GZ_AXES = [
  { v: new THREE.Vector3(1, 0, 0), t: 'G', nom: 'Vue de gauche', c: '#d0504a' }, { v: new THREE.Vector3(-1, 0, 0), t: 'D', nom: 'Vue de droite', c: '#d0504a' },
  { v: new THREE.Vector3(0, 1, 0), t: 'H', nom: 'Vue du dessus', c: '#5c9a3c' }, { v: new THREE.Vector3(0, -1, 0), t: 'B', nom: 'Vue du dessous', c: '#5c9a3c' },
  { v: new THREE.Vector3(0, 0, 1), t: 'A', nom: 'Vue de face (avant)', c: '#3f7fbf' }, { v: new THREE.Vector3(0, 0, -1), t: 'P', nom: 'Vue de dos (arrière)', c: '#3f7fbf' },
];
function drawGizmo() {
  const { el, ctx, size } = GZ, dpr = Math.min(2, devicePixelRatio || 1);
  if (el.width !== size * dpr) { el.width = el.height = size * dpr; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size);
  const c = size / 2, R = size * 0.34, qi = camera.quaternion.clone().invert();
  if (GZ.hover || GZ.drag) { ctx.fillStyle = 'rgba(127,127,127,.16)'; ctx.beginPath(); ctx.arc(c, c, size / 2 - 1, 0, 7); ctx.fill(); }
  GZ.balls = GZ_AXES.map((a, i) => { const p = a.v.clone().applyQuaternion(qi); return { ...a, i, x: c + p.x * R, y: c - p.y * R, z: p.z, pos: i % 2 === 0 }; }).sort((a, b) => a.z - b.z);
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  for (const b of GZ.balls) {
    if (b.pos) { ctx.strokeStyle = b.c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    const r = b.pos ? 9 : 7.5, hi = GZ.hover === b.t;
    ctx.beginPath(); ctx.arc(b.x, b.y, r + (hi ? 1.5 : 0), 0, 7);
    if (b.pos) { ctx.fillStyle = b.c; ctx.fill(); } else { ctx.fillStyle = dark ? 'rgba(20,24,26,.85)' : 'rgba(255,255,255,.85)'; ctx.fill(); ctx.strokeStyle = b.c; ctx.lineWidth = 1.6; ctx.stroke(); }
    if (hi) { ctx.strokeStyle = dark ? '#fff' : '#222'; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.fillStyle = b.pos ? '#fff' : b.c; ctx.font = `600 ${b.pos ? 10.5 : 9.5}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lettre(b.t), b.x, b.y + 0.5);
  }
}
function gizmoBall(e) {
  const r = GZ.el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  for (const b of [...GZ.balls].reverse()) if (Math.hypot(b.x - x, b.y - y) < 11) return b;
  return null;
}
GZ.el.addEventListener('pointermove', (e) => {
  if (GZ.drag) {
    const dx = e.clientX - GZ.drag.x, dy = e.clientY - GZ.drag.y; GZ.drag.x = e.clientX; GZ.drag.y = e.clientY;
    if (Math.hypot(e.clientX - GZ.drag.x0, e.clientY - GZ.drag.y0) > 3) GZ.drag.moved = true;
    const off = camera.position.clone().sub(controls.target), sph = new THREE.Spherical().setFromVector3(off);
    sph.theta -= dx * 0.012; sph.phi = Math.min(Math.PI - 0.01, Math.max(0.01, sph.phi - dy * 0.012));
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph)); camera.lookAt(controls.target);
    return;
  }
  const b = gizmoBall(e); GZ.hover = b ? b.t : 'fond'; GZ.el.title = b ? b.nom : 'Glisse pour tourner la vue';
});
GZ.el.addEventListener('pointerleave', () => { if (!GZ.drag) GZ.hover = null; });
GZ.el.addEventListener('pointerdown', (e) => {
  e.preventDefault(); stopIntro(); focusTarget = null; followSel = false; camAnim = null;
  GZ.drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, ball: gizmoBall(e) };
  GZ.el.setPointerCapture(e.pointerId);
});
GZ.el.addEventListener('pointerup', (e) => {
  const d = GZ.drag; GZ.drag = null; if (!d) return;
  if (!d.moved && d.ball) {   // clic sur une boule : la caméra vient en face de ce côté
    const dist = camera.position.distanceTo(controls.target), v = d.ball.v.clone();
    if (Math.abs(v.y) > 0.5) v.z = 0.002;   // dessus / dessous : un soupçon d'inclinaison pour garder le haut de l'écran
    camAnim = { from: camera.position.clone(), to: controls.target.clone().add(v.normalize().multiplyScalar(dist)), t: 0 };
  }
});

// ---------- Examen blanc ----------
// Questions mélangées sur les sections choisies, chrono, aucune correction pendant l'épreuve, bilan à la fin.
// Types : « fiche » (extrait masqué), « nommer » (une pièce allumée), « légender » (une partie allumée), « retrouver » (cliquer la pièce).
const exam = { on: false, qs: [], i: 0, rep: [], t0: 0, limite: 0, pause: 0, pauseT0: 0, timer: null, chargement: false, secs: [], n: 20, chrono: true };
const EX_KEY = 'atlas-examens';
const EX_TYPES = { fiche: 'Fiche', nommer: 'Nommer', legende: 'Légender', retrouver: 'Retrouver' };
const exSecs = () => ORDRE.filter((s) => !SYSTEMES[s].composite);
const exPieces = (sec) => Object.entries(SYSTEMES[sec].ORGANES).filter(([, o]) => o.groupe !== 'repere' && pourSexe(o)).map(([k]) => k);
function exHisto() { try { return JSON.parse(localStorage.getItem(EX_KEY) || '[]'); } catch { return []; } }
const melange = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Tirage pondéré par le suivi des révisions : les pièces ratées ou jamais vues sortent plus souvent
function exPick(sec, ids, deja) {
  const c = ids.filter((id) => !deja.has(`${sec}.${id}`)); const L = c.length ? c : ids;
  const w = L.map((id) => { const r = REV[`${sec}.${id}`]; return r ? POIDS[r.b] : POIDS_NEUF; });
  let x = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < L.length; i++) { x -= w[i]; if (x <= 0) return L[i]; }
  return L[L.length - 1];
}
// Pièges : d'abord des pièces du même groupe (trois épithéliums, trois os du crâne…), puis le reste de la section
function exPieges(sec, id, n = 3, texte = '') {
  // une pièce dont le nom apparaît dans l'extrait serait aussi une bonne réponse : on l'écarte
  const t = norm(texte), cite = (k) => t && norm(O[k].nom).split(/[^a-z]+/).some((w) => w.length >= 5 && t.includes(w));
  const O = SYSTEMES[sec].ORGANES, o = O[id], ids = exPieces(sec).filter((k) => k !== id && O[k].nom !== o.nom && !cite(k));
  const meme = melange(ids.filter((k) => O[k].groupe === o.groupe)), autres = melange(ids.filter((k) => O[k].groupe !== o.groupe));
  const out = []; const noms = new Set([o.nom]);
  for (const k of [...meme, ...autres]) { if (out.length >= n) break; if (!noms.has(O[k].nom)) { noms.add(O[k].nom); out.push(k); } }
  return out;
}
function exGenerer() {
  const secs = exam.secs.filter((s) => exPieces(s).length >= 4);
  if (!secs.length) return [];
  const tot = secs.reduce((a, s) => a + exPieces(s).length, 0);
  // répartition proportionnelle au nombre de pièces, au moins une question par section
  let parts = secs.map((s) => Math.max(1, Math.round((exam.n * exPieces(s).length) / tot)));
  while (parts.reduce((a, b) => a + b, 0) > exam.n) { const i = parts.indexOf(Math.max(...parts)); parts[i]--; }
  while (parts.reduce((a, b) => a + b, 0) < exam.n) { const i = parts.indexOf(Math.min(...parts)); parts[i]++; }
  const qs = [], deja = new Set();
  secs.forEach((sec, si) => {
    const ids = exPieces(sec), avecFiche = ids.filter((k) => SYSTEMES[sec].ORGANES[k].fiches?.length);
    const types = [];
    for (let k = 0; k < parts[si]; k++) types.push(['fiche', 'nommer', 'legende', 'fiche', 'retrouver', 'nommer', 'legende'][k % 7]);
    const lot = melange(types).map((type) => {
      const pool = type === 'fiche' ? avecFiche : ids;
      const id = exPick(sec, pool.length ? pool : ids, deja); deja.add(`${sec}.${id}`);
      return { sec, type, id };
    });
    qs.push(...lot);
  });
  return qs;
}
function exPanneau(html) { const el = $('exam'); el.innerHTML = html; el.hidden = false; return el; }
function exReglages() {
  if (puzzle.on) stopPuzzle();
  if (quiz.on) setQuiz(false);
  if (beat.on) setBeat(false);
  if (cyc.on) setCycle(false);
  stopIntro();
  if (!exam.secs.length) exam.secs = SYS && !SYS.composite ? [SYS_ID] : exSecs();
  const h = exHisto().slice(-5).reverse();
  exPanneau(`<div class="exhead"><h3>Examen blanc</h3><button class="btn" type="button" data-x="fermer">Fermer</button></div>
    <p class="exaide">Questions mélangées : extraits de fiches, pièce ou partie allumée à nommer, pièce à retrouver dans le modèle. Pas de correction pendant l’épreuve : tout est corrigé à la fin.</p>
    <div class="exlab">Sections <button type="button" class="lreset" data-x="toutes">Tout</button><button type="button" class="lreset" data-x="aucune">Aucune</button></div>
    <div class="exchips">${exSecs().map((s) => `<button type="button" class="exchip" data-s="${s}" aria-pressed="${exam.secs.includes(s)}"><span class="dot" style="background:${SEC_COUL(s)}"></span>${SYSTEMES[s].court}</button>`).join('')}</div>
    <div class="exlab">Nombre de questions</div>
    <div class="exchips">${[10, 20, 40].map((n) => `<button type="button" class="exchip" data-n="${n}" aria-pressed="${exam.n === n}">${n}</button>`).join('')}
      <button type="button" class="exchip" data-x="chrono" aria-pressed="${exam.chrono}">Chrono : 1 min par question</button></div>
    ${h.length ? `<p class="exaide">Dernières notes : ${h.map((e) => `<b>${e.note}/${e.n}</b> <span>(${new Date(e.d).toLocaleDateString(LANG === 'en' ? 'en-GB' : 'fr-BE', { day: 'numeric', month: 'short' })})</span>`).join(' · ')}</p>` : ''}
    <div class="exbtns"><button class="btn primary" type="button" data-x="go">Commencer l’examen</button></div>`);
  const el = $('exam');
  el.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => {
    const s = b.dataset.s; exam.secs = exam.secs.includes(s) ? exam.secs.filter((x) => x !== s) : [...exam.secs, s];
    b.setAttribute('aria-pressed', String(exam.secs.includes(s)));
  }));
  el.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => {
    exam.n = +b.dataset.n; el.querySelectorAll('[data-n]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
  el.querySelector('[data-x="chrono"]').addEventListener('click', (e) => { exam.chrono = !exam.chrono; e.currentTarget.setAttribute('aria-pressed', String(exam.chrono)); });
  el.querySelector('[data-x="toutes"]').addEventListener('click', () => { exam.secs = exSecs(); exReglages(); });
  el.querySelector('[data-x="aucune"]').addEventListener('click', () => { exam.secs = []; exReglages(); });
  el.querySelector('[data-x="fermer"]').addEventListener('click', exFermer);
  el.querySelector('[data-x="go"]').addEventListener('click', () => {
    exam.secs = ORDRE.filter((s) => exam.secs.includes(s));
    if (!exam.secs.length) { el.querySelector('.exaide').textContent = 'Choisis au moins une section.'; return; }
    exDemarrer();
  });
}
function exDemarrer() {
  exam.qs = exGenerer(); exam.rep = exam.qs.map(() => null); exam.i = 0; exam.on = true;
  exam.limite = exam.chrono ? exam.qs.length * 60000 : 0; exam.pause = 0; exam.t0 = performance.now();
  document.body.classList.add('exam-on'); select(null, false);
  clearInterval(exam.timer); exam.timer = setInterval(exTic, 500);
  exQuestion();
}
const exEcoule = () => performance.now() - exam.t0 - exam.pause - (exam.chargement ? performance.now() - exam.pauseT0 : 0);
const fmtMin = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function exTic() {
  if (!exam.on) return;
  const el = $('exchrono'); if (!el) return;
  if (exam.limite) {
    const reste = exam.limite - exEcoule(); el.textContent = fmtMin(reste); el.classList.toggle('urgent', reste < 60000);
    if (reste <= 0) exFin(true);
  } else el.textContent = fmtMin(exEcoule());
}
function exNettoyer() {
  const m = selected;
  if (m) { m.userData.focusPart = null; if (m.userData.parts) paintParts(m); }
  selected = null; followSel = false;
}
async function exQuestion() {
  exNettoyer();
  const q = exam.qs[exam.i]; if (!q) return exFin(false);
  if (SYS_ID !== q.sec) {
    exam.chargement = true; exam.pauseT0 = performance.now();
    exPanneau(`<div class="exhead"><span class="exnum">Question ${exam.i + 1} / ${exam.qs.length}</span></div><p class="exaide">Chargement : ${esc(SYSTEMES[q.sec].nom.toLowerCase())}…</p>`);
    await showSystem(q.sec);
    try { history.replaceState(null, '', '#' + q.sec); } catch { /* */ }
    exam.pause += performance.now() - exam.pauseT0; exam.chargement = false;
    if (!exam.on) return;
    document.body.classList.add('exam-on'); stopIntro(); setExplode(0);
  }
  const O = ORG, o = O[q.id];
  let prompt = '', choix = null;
  if (q.type === 'legende') {
    // une pièce de la section qui a au moins 3 parties aux noms distincts
    const cand = q.cand || pickables.filter((m) => m.userData.parts && isShown(m) && new Set(m.userData.parts.map(([n]) => n)).size >= 3).map((m) => m.userData.id);
    if (!cand.length) q.type = 'nommer';
    else {
      if (!q.part) {
        q.id = cand.includes(q.id) ? q.id : cand[Math.floor(Math.random() * cand.length)];
        const P = organs[q.id].userData.parts, noms = [...new Set(P.map(([n]) => n))];
        // partie à allumer : assez grosse pour être vue (au moins 5 % des sommets de la pièce)
        const tot = P.reduce((a, p) => a + p[2], 0), visibles = noms.filter((n) => P.filter((p) => p[0] === n).reduce((a, p) => a + p[2], 0) >= 0.05 * tot);
        const nom = (visibles.length ? visibles : noms)[Math.floor(Math.random() * (visibles.length || noms.length))];
        q.part = { i: P.findIndex(([n]) => n === nom), nom, choix: melange([nom, ...melange(noms.filter((n) => n !== nom)).slice(0, 3)]) };
      }
      prompt = `Pièce : <b>${esc(O[q.id].nom)}</b>. Comment s’appelle la partie allumée ?`;
      choix = q.part.choix.map((n) => ({ v: n, t: n }));
      const m = organs[q.id]; selected = m; m.userData.focusPart = q.part.i; followSel = true; focusTarget = worldPos(m); paintParts(m);
    }
  }
  if (q.type === 'nommer') {
    prompt = 'Quelle est la pièce allumée dans le modèle ?';
    q.choix = q.choix || melange([q.id, ...exPieges(q.sec, q.id)]);
    choix = q.choix.map((k) => ({ v: k, t: O[k].nom }));
    const m = organs[q.id]; if (m) { selected = m; followSel = true; focusTarget = worldPos(m); }
  }
  if (q.type === 'fiche') {
    if (!q.texte) {
      const vus = new Map();
      for (const x of exPieces(q.sec)) for (const [, t] of O[x].fiches || []) vus.set(t, (vus.get(t) || 0) + 1);
      let items = [...(o.fiches || []), ['À retenir', o.retenir]].filter(([, x]) => x && (vus.get(x) || 0) < 2);
      if (items.some(([, x]) => x.length >= 40)) items = items.filter(([, x]) => x.length >= 40);   // un extrait trop court ne permet pas de trancher
      if (!items.length) items = [['À retenir', o.retenir]];
      const [titre, txt] = items[Math.floor(Math.random() * items.length)];
      q.texte = `<b>${esc(titre)}.</b> ${masque(txt, o.nom)}`; q.choix = melange([q.id, ...exPieges(q.sec, q.id, 3, txt)]);
    }
    prompt = `${q.texte}<br><span class="exsub">De quelle pièce parle-t-on ?</span>`;
    choix = q.choix.map((k) => ({ v: k, t: O[k].nom }));
    focusTarget = HOME_TARGET.clone();
  }
  if (q.type === 'retrouver') {
    prompt = `Clique dans le modèle sur : <b>${esc(o.nom)}</b>`;
    focusTarget = HOME_TARGET.clone();
  }
  const r = exam.rep[exam.i];
  exPanneau(`<div class="exhead"><span class="exnum">Question ${exam.i + 1} / ${exam.qs.length} · ${EX_TYPES[q.type]} · ${esc(SYSTEMES[q.sec].court)}</span>
      <span class="exchrono" id="exchrono"></span></div>
    <div class="exbar"><i style="width:${(100 * exam.i) / exam.qs.length}%"></i></div>
    <p class="exq">${prompt}</p>
    ${choix ? `<div class="qchoices exchoix">${choix.map((c) => `<button type="button" data-v="${esc(c.v)}" class="${r === c.v ? 'pick' : ''}">${esc(c.t)}</button>`).join('')}</div>`
      : `<p class="exsub" id="exret">${r ? `Ta réponse : <b>${esc(O[r]?.nom || '')}</b> (tu peux cliquer une autre pièce)` : 'Tourne et zoome librement, puis clique la pièce.'}</p>`}
    <div class="exbtns"><button class="btn" type="button" data-x="stop">Abandonner</button><button class="btn primary" type="button" data-x="next">${r ? (exam.i + 1 < exam.qs.length ? 'Suivante' : 'Terminer') : 'Passer'}</button></div>`);
  exTic();
  const el = $('exam');
  el.querySelectorAll('.exchoix button').forEach((b) => b.addEventListener('click', () => {
    exam.rep[exam.i] = b.dataset.v; el.querySelectorAll('.exchoix button').forEach((x) => x.classList.toggle('pick', x === b));
    el.querySelector('[data-x="next"]').textContent = exam.i + 1 < exam.qs.length ? 'Suivante' : 'Terminer';
  }));
  el.querySelector('[data-x="next"]').addEventListener('click', () => { exam.i++; exQuestion(); });
  el.querySelector('[data-x="stop"]').addEventListener('click', () => exFin(false, true));
}
function exClic(m) {   // réponse « retrouver » : la pièce cliquée dans le modèle
  const q = exam.qs[exam.i]; if (!q || q.type !== 'retrouver' || !m || exam.chargement) return;
  exam.rep[exam.i] = m.userData.id; flash(m, 0x3f7fbf);
  const p = $('exret'); if (p) p.innerHTML = `Ta réponse : <b>${esc(ORG[m.userData.id].nom)}</b> (tu peux cliquer une autre pièce)`;
  const b = $('exam').querySelector('[data-x="next"]'); if (b) b.textContent = exam.i + 1 < exam.qs.length ? 'Suivante' : 'Terminer';
}
function exJuste(q, r) { return q.type === 'legende' ? r === q.part?.nom : r === q.id; }
function exFin(tempsEcoule, abandon = false) {
  if (!exam.on) return;
  exam.on = false; clearInterval(exam.timer); exNettoyer();
  document.body.classList.remove('exam-on');
  const duree = exEcoule(), qs = exam.qs.slice(0, abandon ? exam.i : exam.qs.length);
  const ok = qs.map((q, i) => exJuste(q, exam.rep[i]));
  const note = ok.filter(Boolean).length;
  // le suivi des révisions retient le résultat de chaque pièce
  qs.forEach((q, i) => { const k = `${q.sec}.${q.id}`, r = REV[k] || (REV[k] = { b: 0, n: 0, ok: 0 }); r.n++; if (ok[i]) r.ok++; r.b = ok[i] ? Math.min(4, r.b + 1) : 0; r.t = Date.now(); });
  saveRev(); paintRev();
  if (qs.length && !abandon) { const h = exHisto(); h.push({ d: Date.now(), note, n: qs.length, secs: exam.secs }); try { localStorage.setItem(EX_KEY, JSON.stringify(h.slice(-30))); } catch { /* */ } }
  const parSec = {}; qs.forEach((q, i) => { const s = parSec[q.sec] || (parSec[q.sec] = [0, 0]); s[1]++; if (ok[i]) s[0]++; });
  const sur20 = qs.length ? Math.round((note / qs.length) * 200) / 10 : 0;
  const lib = (q, r) => (r == null ? '<i>pas de réponse</i>' : esc(q.type === 'legende' ? r : SYSTEMES[q.sec].ORGANES[r]?.nom || r));
  const erreurs = qs.map((q, i) => [q, i]).filter(([, i]) => !ok[i]);
  exPanneau(`<div class="exhead"><h3>${abandon ? 'Examen interrompu' : tempsEcoule ? 'Temps écoulé' : 'Résultat'}</h3><button class="btn" type="button" data-x="fermer">Fermer</button></div>
    <div class="exnote"><b>${note}</b> / ${qs.length}${qs.length !== 20 && qs.length ? `<span>soit ${String(sur20).replace('.', ',')} / 20</span>` : ''}<span>en ${fmtMin(duree)}</span></div>
    <div class="exsecs">${Object.entries(parSec).map(([s, [a, n]]) => `<span><span class="dot" style="background:${SEC_COUL(s)}"></span>${SYSTEMES[s].court} ${a}/${n}</span>`).join('')}</div>
    ${erreurs.length ? `<div class="exlab">À revoir (${erreurs.length})</div><ol class="exerr">${erreurs.map(([q, i]) => {
      const o = SYSTEMES[q.sec].ORGANES[q.id];
      return `<li><div class="exe1"><span class="exnum">Q${i + 1} · ${EX_TYPES[q.type]}</span> ${q.type === 'legende' ? `${esc(o.nom)} : <b>${esc(q.part?.nom || '')}</b>` : `<b>${esc(o.nom)}</b>`}</div>
        <div class="exe2">Ta réponse : ${lib(q, exam.rep[i])}</div>
        <div class="exe3"><b>À retenir.</b> ${esc(o.retenir || '')}</div>
        <button type="button" class="lreset" data-fiche="${q.sec}|${q.id}">Voir la fiche ›</button></li>`;
    }).join('')}</ol>` : qs.length ? '<p class="exaide">Aucune erreur, bravo !</p>' : ''}
    <div class="exbtns"><button class="btn" type="button" data-x="reglages">Changer les réglages</button><button class="btn primary" type="button" data-x="encore">Nouvel examen</button></div>`);
  const el = $('exam');
  el.querySelector('[data-x="fermer"]').addEventListener('click', exFermer);
  el.querySelector('[data-x="reglages"]').addEventListener('click', exReglages);
  el.querySelector('[data-x="encore"]').addEventListener('click', exDemarrer);
  el.querySelectorAll('[data-fiche]').forEach((b) => b.addEventListener('click', async () => {
    const [s, id] = b.dataset.fiche.split('|'); exFermer();
    if (SYS_ID !== s) { location.hash = s; await showSystem(s); }
    if (organs[id]) select(id);
  }));
}
function exFermer() {
  if (exam.on) { exam.on = false; clearInterval(exam.timer); exNettoyer(); }
  document.body.classList.remove('exam-on'); $('exam').hidden = true; select(null);
}
$('bExam').addEventListener('click', () => { if (exam.on) return; if ($('exam').hidden) exReglages(); else exFermer(); });

// ---------- Espace Étude (etude.js) ----------
// Version de développement : Quiz et Examen quittent l'atlas pour un espace à part (adresse #etude), ouvert par le bouton « Étude ».
let dernierSys = '';
initEtude({
  async allerAtlas(sec, id) {   // « Voir dans l'atlas » depuis une fiche
    location.hash = sec; await showSystem(sec);
    if (organs[id]) { if (organs[id].userData.hidden) setHidden(id, false); select(id); }
  },
  surOuverture(v, versAtlas) {
    if (v) { if (schemaOuvert()) setSchema(false); if (puzzle.on) stopPuzzle(); if (quiz.on) setQuiz(false); if (exam.on || !$('exam').hidden) exFermer(); if (beat.on) setBeat(false); if (cyc.on) setCycle(false); stopIntro(); setGuide(false); }
    else if (versAtlas) location.hash = dernierSys;
  },
});
// L'ancien Quiz et l'ancien Examen de l'atlas ne sont plus proposés (9 décembre 2026) : l'Espace Étude les remplace.
$('bQuiz').hidden = true; $('bExam').hidden = true;
// Espace Étude publié sur le site principal le 11 décembre 2026.
$('bEtude').hidden = false; $('bEtudeDock').hidden = false;
for (const b of ['bEtude', 'bEtudeDock']) $(b).addEventListener('click', () => { location.hash = 'etude'; });
// ---------- Schémas du cours (schemas.js) ----------
// Publiés sur le site principal le 11 décembre 2026 (accord d'Antoine).
// Ordi : panneau à droite de la 3D (la fiche se range pour laisser la place, et revient à la fermeture). Téléphone : bascule 3D / diapo.
let ficheRangeeParSchema = false;
const paintSchemaBtn = () => {
  const b = $('bSchema'); b.hidden = !schemasDispo();
  b.classList.toggle('on', schemaOuvert()); b.setAttribute('aria-pressed', String(schemaOuvert()));
  b.querySelector('.lbl').textContent = schemaOuvert() && matchMedia('(max-width: 860px)').matches ? '3D' : 'Schéma';
};
initSchemas({
  nom: (k) => ORG?.[k]?.nom || k,
  change() {
    paintSchemaBtn();
    const large = !matchMedia('(max-width: 860px)').matches;
    if (schemaOuvert() && large && innerWidth < 1700 && !foldState.card) { foldState.card = true; paintFold('card'); ficheRangeeParSchema = true; }
    else if (!schemaOuvert() && ficheRangeeParSchema) { ficheRangeeParSchema = false; foldState.card = false; paintFold('card'); }
  },
});
$('bSchema').addEventListener('click', () => { stopIntro(); setSchema(!schemaOuvert()); });
addEventListener('resize', paintSchemaBtn);

const route = () => {
  const h = (location.hash || '').slice(1);
  if (h.startsWith('etude')) { ouvrirEtude(h.split('/')[1]); return; }
  fermerEtude(); dernierSys = h; showSystem(h);
};
addEventListener('hashchange', route);
buildTabs(); paintRev();
route();
window.atlasDebug = { organs, toPx, puzzle, showSystem, layers };   // aide aux tests automatisés

// ---------- Guide des fonctionnalités ----------
function setGuide(on) {
  $('guideFond').hidden = !on;
  if (on) { $('guide').querySelector('.gbody').scrollTop = 0; $('guideX').focus(); }
}
$('bGuide').addEventListener('click', () => setGuide(true));
$('guideX').addEventListener('click', () => setGuide(false));
$('langue').value = LANG;
$('langue').addEventListener('change', (e) => choisirLangue(e.target.value));
$('guideFond').addEventListener('click', (e) => { if (e.target === $('guideFond')) setGuide(false); });
$('guide').querySelectorAll('.gnav a').forEach((l) => l.addEventListener('click', (e) => {
  e.preventDefault(); const c = $('guide').querySelector(l.getAttribute('href'));
  const b = $('guide').querySelector('.gbody'); b.scrollTop = c.offsetTop - b.offsetTop;
}));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('guideFond').hidden) { e.stopImmediatePropagation(); setGuide(false); } }, true);

// Contact : l'adresse est assemblée au clic pour que les robots ne la lisent pas dans la page.
$('mailBtn').addEventListener('click', (e) => {
  const u = ['enio', 'tna'].join('').split('').reverse().join('') + ['sacul'].join('').split('').reverse().join('') + (2000 + 5);
  const d = String.fromCharCode(103, 109, 97, 105, 108) + '.' + 'moc'.split('').reverse().join('');
  const adr = u + '\u0040' + d, a = document.createElement('a');
  a.href = 'mai' + 'lto:' + adr; a.textContent = adr;
  e.currentTarget.replaceWith(a);
});
document.addEventListener('click', (e) => {
  const l = e.target.closest('[data-guide]'); if (!l) return;
  e.preventDefault(); setGuide(true);
  const c = $(l.dataset.guide), b = $('guide').querySelector('.gbody');
  requestAnimationFrame(() => { b.scrollTop = c.offsetTop - b.offsetTop; });
});
