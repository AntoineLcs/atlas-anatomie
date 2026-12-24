import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { chargerMaillages, octets } from './maillages.js?v=468be03cf6';
import { preparerMatiere, habiller } from './matiere.js?v=b22f785cb6';
import { SYSTEMES, ORDRE, BIENTOT, DEV } from './systemes.js?v=a9dafd044e';
import * as CY from './cycle.js?v=d28a66b798';
import { traduireObjet, observer } from './i18n.js?v=dbe7895578';
import { revEtat } from './revision.js?v=f53ac12004';
import { initEtude, ouvrirEtude, fermerEtude, etudeOuverte } from './etude.js?v=a4d4d17e9f';
import { initSchemas, schemasSection, schemasPiece, schemasDispo, setSchema, schemaOuvert } from './schemas.js?v=3e5b31146b';
import { $, reduceMotion, tactile, esc } from './atlas/commun.js?v=185a93bec2';
import { installer as installerBattement } from './atlas/battement.js?v=6bbe6cc566';
import { installer as installerCycle } from './atlas/cycle-hormonal.js?v=827457a40f';
import { installer as installerFleches } from './atlas/fleches.js?v=a476c26fef';
import { installer as installerLegendes } from './atlas/legendes.js?v=32bc7a2ad5';
import { installer as installerBoussole } from './atlas/boussole.js?v=84de4323a3';
import { installer as installerGuide } from './atlas/guide.js?v=859c1b7095';
import { installer as installerPanneaux } from './atlas/panneaux.js?v=ac9a1da85a';
import { installer as installerPuzzle } from './atlas/puzzle.js?v=4451b2fa6d';
import { installer as installerAnnuler } from './atlas/annuler.js?v=3105b7c735';
import { installer as installerVisite } from './atlas/visite.js?v=ce76edd2b0';

// ATLAS : l'atlas vu par les modules d'atlas/ (accès en lecture, et en écriture pour les variables qu'ils modifient).
// Les getters lisent la valeur au moment de l'appel : l'ordre de définition dans ce fichier n'importe pas.
const ATLAS = {
  get HOME_CAM() { return HOME_CAM; },
  get HOME_TARGET() { return HOME_TARGET; },
  get ORG() { return ORG; },
  get PAUSE_ICO() { return PAUSE_ICO; },
  get PLAY_ICO() { return PLAY_ICO; },
  get SEC_COUL() { return SEC_COUL; },
  get SEXE() { return SEXE; },
  get SYS() { return SYS; },
  get SYS_DATA() { return SYS_DATA; },
  get SYS_ID() { return SYS_ID; },
  get activePickables() { return activePickables; },
  get arrowCol() { return arrowCol; },
  get arrowHead() { return arrowHead; },
  get beat() { return beat; },
  get buildLegende() { return buildLegende; },
  get cBox() { return cBox; },
  get cSvg() { return cSvg; },
  get calloutFor() { return calloutFor; }, set calloutFor(v) { calloutFor = v; },
  get camAnim() { return camAnim; }, set camAnim(v) { camAnim = v; },
  get camera() { return camera; },
  get card() { return card; },
  get clearUndo() { return clearUndo; },
  get controls() { return controls; },
  get cyc() { return cyc; },
  get focusTarget() { return focusTarget; }, set focusTarget(v) { focusTarget = v; },
  get modeRange() { return modeRange; },
  get rangerModeEmploi() { return rangerModeEmploi; },
  get foldState() { return foldState; }, set foldState(v) { foldState = v; },
  get followSel() { return followSel; }, set followSel(v) { followSel = v; },
  get frame() { return frame; },
  get host() { return host; },
  get hovered() { return hovered; }, set hovered(v) { hovered = v; },
  get isShown() { return isShown; },
  get layers() { return layers; },
  get leg() { return leg; },
  get legActive() { return legActive; },
  get nomsCaches() { return nomsCaches; },
  get norm() { return norm; },
  get organs() { return organs; },
  get paintFold() { return paintFold; },
  get paintParts() { return paintParts; },
  get paintRev() { return paintRev; },
  get pickables() { return pickables; },
  get pourSexe() { return pourSexe; },
  get puzzle() { return puzzle; },
  get renderCard() { return renderCard; },
  get renderPuzzleCard() { return renderPuzzleCard; },
  get select() { return select; },
  get selected() { return selected; }, set selected(v) { selected = v; },
  get setBeat() { return setBeat; },
  get setCycle() { return setCycle; },
  get setExplode() { return setExplode; },
  get setHiPart() { return setHiPart; },
  get setMsg() { return setMsg; },
  get showArrows() { return showArrows; }, set showArrows(v) { showArrows = v; },
  get showSystem() { return showSystem; },
  get stopIntro() { return stopIntro; },
  get stopPuzzle() { return stopPuzzle; },
  get toPx() { return toPx; },
  get updateList() { return updateList; },
  get worldPos() { return worldPos; },
};

// Langue : en anglais, les textes des sections et de toute la page sont traduits (i18n.js)
traduireObjet(SYSTEMES); traduireObjet(BIENTOT); traduireObjet(CY); observer();

let SYS = null, ORG = {}, SYS_ID = '';   // système affiché et ses organes
// Vue « Corps entier » : calques par système (affiché ?, opacité) et coupe frontale
const layers = {};
const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
let cutV = 0;
let foldState = {};
let calloutFor = null;
let showArrows = true;

const host = $('scene');

// ---------- Rendu ----------
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (err) {
  // pas de WebGL (vieil appareil, accélération matérielle coupée) : on l'explique au lieu de rester sur « Chargement… »
  $('loader').classList.add('sans3d');
  $('loadtxt').textContent = 'La 3D ne peut pas s’afficher : ce navigateur n’a pas accès à WebGL. Active l’accélération matérielle dans ses réglages ou essaie un autre navigateur, puis recharge la page.';
  throw err;
}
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

// Pièces opaques : de la plus proche à la plus lointaine, la carte graphique saute ce qui est caché derrière (three.js les
// groupe d'abord par matière, or ici chaque pièce a la sienne)
renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id);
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
let survol = null;          // dernier mouvement de souris au-dessus de la 3D, pas encore traité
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
  const hit = selected && !puzzle.on ? hits.find((h) => h.object === selected) || hits[0] : hits[0];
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

const doigts = new Map();   // doigts posés sur la vue : id -> dernier événement
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.rejoue) return;     // voir pincer()
  stopIntro();
  if (e.pointerType === 'touch') {
    doigts.set(e.pointerId, e);
    if (doigts.size > 1) { pincer(); return; }
  }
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

// Un 2e doigt se pose : c'est un zoom. Si le 1er avait attrapé un organe, on le lâche où il était
// et on rejoue son appui pour OrbitControls, qui ne l'avait pas reçu (controls.enabled était coupé).
function pincer() {
  if (!press) return;
  const p = press; press = null;
  controls.enabled = true; host.style.cursor = '';
  if (p.dragging) {
    const m = p.hit.object; m.renderOrder = 0; m.material.depthTest = true;
    dropUndo();
  }
  if (!p.plane) return;
  const d = doigts.get(p.id);
  const ev = new PointerEvent('pointerdown', { pointerId: p.id, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1, clientX: d.clientX, clientY: d.clientY, bubbles: false, cancelable: true });
  ev.rejoue = true;
  renderer.domElement.dispatchEvent(ev);
}

renderer.domElement.addEventListener('pointermove', (e) => {
  if (doigts.has(e.pointerId)) doigts.set(e.pointerId, e);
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
  if (e.pointerType === 'mouse' && !press) survol = e;   // traité une fois par image, dans tick()
});

window.addEventListener('pointerup', lacher);
window.addEventListener('pointercancel', lacher);
function lacher(e) {
  doigts.delete(e.pointerId);
  if (!press) return;
  const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y);
  if (!press.dragging && moved < 5 && e.type === 'pointerup') {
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
}
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());   // le clic droit sert à déplacer les organes
renderer.domElement.addEventListener('pointerleave', () => { survol = null; if (!press) { setHover(null); setTip(null); } });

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

// ---------- Chargement des maillages (format .bin décodé par maillages.js, partagé avec l'Espace Étude) ----------
const loadData = (url, progres = (f) => { $('loadbar').style.width = Math.min(100, f * 100) + '%'; }) => chargerMaillages(url, progres);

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
// Change de modèle ; SYS = null oblige showSystem à reconstruire la scène
function changerSexe(s) {
  SEXE = s; SYS = null;
  try { localStorage.setItem('atlas-sexe', SEXE); } catch { /* stockage indisponible */ }
}
$('bSexe').addEventListener('click', () => { stopIntro(); changerSexe(SEXE === 'f' ? 'h' : 'f'); showSystem(SYS_ID); });

// nouveaux : true = toute la scène (changement de section) ; sinon on ajoute ces pièces à la scène déjà affichée (corps entier, chargement en fond)
function buildMeshes(data, ajout = false) {
  const avant = new Set(Object.keys(organs));
  for (const [id, d] of Object.entries(data.meshes)) {
    const info = ORG[id]; if (!info || !pourSexe(info)) continue;
    const q = d.pos;
    const pos = new Float32Array(q.length), xf = d.xf;
    if (xf) for (let i = 0; i < q.length; i++) { const a = i % 3; pos[i] = ((q[i] / 32767) * xf.s + xf.c[a] - xf.gc[a]) / xf.gs; }
    else for (let i = 0; i < q.length; i++) pos[i] = q[i] / 32767;
    const idx = d.idx;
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
    if (preparerMatiere(g, d)) habiller(mat, g);   // pièces dessinées pour l'atlas : grain, marbrures et teintes de tissu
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
    if (d.activ) { m.userData.activ = octets(d.activ); m.userData.suit = octets(d.suit); }   // système de conduction : instant d'arrivée de l'influx et cavité suivie, par sommet
    root.add(m); organs[id] = m;
    if (!repere) {   // silhouette « fantôme » qui montre l'emplacement en mode puzzle
      const gh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: GHOST, transparent: true, opacity: 0.1, depthWrite: false }));
      gh.position.copy(c); gh.visible = false; gh.renderOrder = 1; gh.userData.isGhost = true;
      root.add(gh); m.userData.ghost = gh;
    }
  }
  pickables = Object.values(organs).filter((m) => !m.userData.repere);
  const neufs = pickables.filter((m) => !avant.has(m.userData.id));

  // Centre du système (hors repères) et directions d'écartement
  const box = new THREE.Box3();
  pickables.forEach((m) => box.expandByPoint(m.userData.home));
  SYS_CENTER = box.getCenter(new THREE.Vector3());
  const custom = SYS.ECLATE;
  for (const m of neufs) {
    const c = custom[m.userData.id];
    if (c) m.userData.explode.set(...c);
    else m.userData.explode.copy(m.userData.home).sub(SYS_CENTER).multiplyScalar(1.2);
    m.userData.explodeGoal = m.userData.explode.clone();
  }
  if (SYS.composite) {
    // Corps entier : écartement propre à chaque système (u.inner), calculé autour du centre de ce système
    const centers = {};
    for (const m of pickables) { const s = ORG[m.userData.id].sys; (centers[s] ??= new THREE.Box3()).expandByPoint(m.userData.home); }
    for (const m of neufs) {
      const u = m.userData, c = custom[u.id];
      u.inner = c ? new THREE.Vector3(...c) : u.home.clone().sub(centers[ORG[u.id].sys].getCenter(new THREE.Vector3())).multiplyScalar(1.2);
      u.inner.z *= 0.3;   // on reste à plat face à la caméra : la largeur mesurée reste juste
      u.explode2 = new THREE.Vector3(); u.explode2Goal = new THREE.Vector3();
    }
  }
  if (!ajout) { layoutColumns(true); return; }
  // pièces arrivées après coup : les colonnes se recalent en douceur, les nouvelles pièces se posent directement à leur place
  layoutColumns();
  for (const m of neufs) {
    const u = m.userData;
    u.explode.copy(u.explodeGoal); u.explode2?.copy(u.explode2Goal);
    m.position.copy(basePosition(m));
  }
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
  survol = null;
  const hit = pick(e);
  const m = hit ? hit.object : null;
  const pi = m ? partAt(m, hit.faceIndex) : -1;
  setHover(m);
  if (m) setHiPart(m, pi);
  setTip(m, e, pi);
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
  if (u.coteBox && showArrows) return u.coteBox.getCenter(new THREE.Vector3()).multiplyScalar(m.scale.x).add(m.position);   // organe pair : le côté fléché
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

// Écran moyen (vidéoprojecteur 1024×768, petit portable) : le mode d'emploi prenait 40 % de la largeur, la boussole passait
// sur Aide et Étude, les étiquettes des légendes et le cycle n'avaient plus de place. Il s'affiche donc rangé (bouton « Fiche »
// en haut à droite) ; la fiche d'un organe s'ouvre normalement. Si on le rouvre soi-même, il reste ouvert.
const ECRAN_MOYEN = '(min-width: 861px) and (max-width: 1279px)';
let modeRange = false, modeRouvert = false;
function rangerModeEmploi(accueil) {
  if (accueil && !modeRouvert && !foldState.card && matchMedia(ECRAN_MOYEN).matches) { foldState.card = true; modeRange = true; paintFold('card'); }
  else if (!accueil && modeRange) { modeRange = false; foldState.card = false; paintFold('card'); }
}
card.addEventListener('click', (e) => { if (modeRange && e.target.closest('.fold')) { modeRange = false; modeRouvert = true; } }, true);

function renderCard(id) {
  rangerModeEmploi(!id);
  if (!id) {
    card.classList.add('welcome');
    card.innerHTML = `
      <div class="eyebrow">Pour commencer</div>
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
  // les colonnes s'écartent pendant l'animation : les noms n'apparaissent qu'en fin d'écartement, et un nom qui
  // chevaucherait son voisin (colonnes encore serrées) reste caché
  const show = explodeT > 0.55 && !puzzle.on;
  const poses = [];
  for (let i = 0; i < columns.length; i++) {
    const c = columns[i], el = els[i]; if (!el) continue;
    if (!show) { el.style.opacity = 0; continue; }
    // au-dessus de la pièce la plus haute de la colonne
    let top = -Infinity, cx = 0, n = 0;
    for (const m of pickables) if (m.visible && c.test(m)) { top = Math.max(top, m.position.y + m.userData.size * 0.5); cx += m.position.x; n++; }
    if (!n) { el.style.opacity = 0; continue; }
    const p = toPx(_v.set(cx / n, top + 0.05, 0));
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    const w = el.offsetWidth, h = el.offsetHeight, x0 = p.x - w / 2, y0 = p.y - h;
    if (poses.some((r) => x0 < r.x1 - 2 && x0 + w - 2 > r.x0 && y0 < r.y1 && y0 + h > r.y0)) { el.style.opacity = 0; continue; }
    poses.push({ x0, x1: x0 + w, y0, y1: y0 + h });
    el.style.opacity = Math.min(1, (explodeT - 0.55) / 0.3);
  }
}

// ---------- Liste ----------
const EYE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 4.2-.9M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
// ---------- Corps entier → section affichée seule ----------
// Souhait d'Antoine (16 décembre 2026) : dans Corps entier, quand un seul système est affiché (« Tout masquer » puis on en coche un,
// ou un organe cliqué dans un système décoché), le bouton « Ouvrir … » de la barre du bas apparaît et ouvre cette section.
function seulSysteme() {
  if (!SYS?.composite) return null;
  const vus = Object.keys(layers).filter((k) => layers[k].on && SYSTEMES[k] && pickables.some((m) => ORG[m.userData.id].sys === k && !m.userData.hidden));
  return vus.length === 1 ? vus[0] : null;
}
function paintCorpsBtn() {
  const b = $('bSection'), sec = seulSysteme();
  b.hidden = !sec;
  if (!sec) return;
  b.dataset.sys = sec;
  b.querySelector('.dot').style.background = SEC_COUL(sec);
  b.querySelector('.nsec').textContent = SYSTEMES[sec].court;
  b.title = 'Ouvrir la section ' + SYSTEMES[sec].nom;
}
$('bSection').addEventListener('click', () => { stopIntro(); const sec = $('bSection').dataset.sys; if (sec) location.hash = sec; });

function buildLayers() {
  const nav = $('list');
  // reconstruite quand une section arrive (chargement en fond) : on garde la recherche, les groupes ouverts et les réglages
  const garde = nav.classList.contains('layers') ? {
    q: $('lsearch')?.value || '', reg: nav.classList.contains('reglages'), haut: nav.scrollTop,
    ouverts: [...nav.querySelectorAll('.open[aria-expanded="true"]')].map((b) => b.dataset.sys),
  } : null;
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
  }).join('') + (SYS.attente?.size ? `<p class="lattente">Encore en chargement : ${ORDRE.filter((s) => SYS.attente.has(s)).map((s) => esc(SYSTEMES[s].court)).join(', ')}</p>` : '');
  nav.querySelectorAll('.vis').forEach((b) => b.addEventListener('click', () => {
    const L = layers[b.dataset.sys]; L.on = !L.on; b.setAttribute('aria-pressed', String(L.on));
    // recocher un système dont toutes les pièces avaient été masquées une à une : on le réaffiche en entier
    const ps = pickables.filter((m) => ORG[m.userData.id].sys === b.dataset.sys);
    if (L.on && ps.every((m) => m.userData.hidden)) for (const m of ps) m.userData.hidden = false;
    refreshLayers(); layoutColumns();
    if (!L.on && selected && ORG[selected.userData.id].sys === b.dataset.sys) select(null);
  }));
  nav.querySelectorAll('.open').forEach((b) => b.addEventListener('click', () => {
    const ul = b.closest('.sys').querySelector('ul'); ul.hidden = !ul.hidden; b.setAttribute('aria-expanded', String(!ul.hidden));
  }));
  nav.querySelectorAll('.op').forEach((r) => r.addEventListener('input', () => { layers[r.dataset.sys].op = r.value / 100; }));
  nav.querySelectorAll('.eyeb').forEach((b) => b.addEventListener('click', () => setHidden(b.dataset.id, !organs[b.dataset.id].userData.hidden)));
  nav.querySelectorAll('.item').forEach((b) => b.addEventListener('click', (e) => {
    stopIntro(); const id = b.dataset.id;
    // Résultat d'une recherche : on ouvre la section de l'organe et on le montre là (ex. « aorte » → Cœur et vaisseaux),
    // plutôt que dans le corps entier (souhait du 16 décembre 2026).
    if ($('lsearch').value.trim()) { allerOrgane(ORG[id].sys, id.slice(ORG[id].sys.length + 1)); return; }
    if (organs[id].userData.hidden) setHidden(id, false);
    const L = layers[ORG[id].sys];
    if (!L.on) {   // système décoché (ex. après « Tout masquer ») : on ne montre que cet organe dans son système
      L.on = true;
      for (const m of pickables) if (ORG[m.userData.id].sys === ORG[id].sys) m.userData.hidden = m !== organs[id];
      refreshLayers(); layoutColumns();
    }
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
  if (garde) {
    for (const id of garde.ouverts) nav.querySelector(`.open[data-sys="${id}"]`)?.click();
    if (garde.reg) $('lset').click();
    if (garde.q) { $('lsearch').value = garde.q; filterLayers(garde.q); }
    nav.scrollTop = garde.haut;
    paintItems();
  }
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
  if (anyShown()) {
    // Corps entier : « Tout masquer » décoche aussi chaque système (souhait du 16 décembre 2026), pour n'en recocher qu'un
    // (ex. Appareil urinaire) et le voir en entier. Les pièces sont remises visibles dans leur calque décoché.
    if (SYS.composite) { for (const L of Object.values(layers)) L.on = false; for (const m of pickables) m.userData.hidden = false; layoutColumns(); }
    else for (const m of pickables) m.userData.hidden = true;
    select(null);
  } else {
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
  paintCorpsBtn();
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
    if (!items.length) return extra ? `<section class="group">${extra}</section>` : '';   // groupe sans organe pour ce sexe (Glandes annexes chez la femme) : pas de titre vide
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
    if (puzzle.on) return;  // pas de triche pendant le puzzle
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
// Boîte 3 ou plus = maîtrisée.
// Données partagées avec l'espace Étude : revision.js
const revKey = (id) => (SYS.composite ? id : `${SYS_ID}.${id}`);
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
}

// ---------- Annuler un déplacement ---------- → atlas/annuler.js
const { pushUndo, dropUndo, clearUndo } = installerAnnuler(ATLAS);

// ---------- Puzzle ---------- → atlas/puzzle.js
const { flashes, GHOST, PUZZLE_CAM, puzzle, isShown, activePickables, toPx, stopPuzzle, puzzleDragUpdate, puzzleDrop, updateGhost, setMsg, renderPuzzleCard, updateList } = installerPuzzle(ATLAS);

// ---------- Boucle ----------
// La 3D n'est redessinée que si quelque chose a changé à l'écran. Quand plus rien ne bouge pendant une seconde, la boucle
// s'endort : un simple coup d'œil quatre fois par seconde (pour ce qui change sans geste : panneau qui se replie, section
// qui arrive…). Le moindre geste la réveille aussitôt. L'ordinateur et le téléphone ne chauffent plus pendant qu'on lit une fiche.
const VEILLE_APRES = 1000, COUP_OEIL = 250;
let forcerImage = true, actifJusqua = 0, reveil = 0, nImages = 0;
let vue = new Float64Array(0), vuePrec = new Float64Array(0), nVue = 0;   // ce qui détermine l'image : caméra, puis position, opacité… de chaque pièce
function noter(v, precision) { vue[nVue++] = v / precision; }
function imageChangee() {
  const ms = root.children, taille = 33 + ms.length * 12;   // 33 = deux matrices et la coupe
  if (vue.length !== taille) { vue = new Float64Array(taille); vuePrec = new Float64Array(taille).fill(NaN); }
  nVue = 0;
  for (const x of camera.matrixWorld.elements) noter(x, 1e-4);
  for (const x of camera.projectionMatrix.elements) noter(x, 1e-4);
  noter(clip.constant, 1e-4);
  for (const m of ms) {
    const t = m.material, a = m.geometry.attributes;
    noter(m.visible ? 1 : 0, 0.5);
    if (!m.visible) { vue.fill(0, nVue, nVue += 11); continue; }
    noter(m.position.x, 5e-5); noter(m.position.y, 5e-5); noter(m.position.z, 5e-5); noter(m.scale.x, 1e-4);
    noter(t.opacity, 1e-3); noter(t.emissiveIntensity ?? 0, 1e-3); noter(t.color.getHex(), 0.5); noter(t.emissive?.getHex() ?? 0, 0.5);
    noter(t.transparent ? 1 : 0, 0.5); noter(a.position.version, 0.5); noter(a.color?.version ?? 0, 0.5);
  }
  // comparé à la dernière image dessinée (et non au dernier passage) : un mouvement très lent finit par être dessiné
  let change = false;
  for (let i = 0; i < taille && !change; i++) change = !(Math.abs(vue[i] - vuePrec[i]) < 1);
  if (change) [vue, vuePrec] = [vuePrec, vue];
  return change;
}
function reveiller() {
  actifJusqua = performance.now() + VEILLE_APRES;
  if (reveil) { clearTimeout(reveil); reveil = 0; requestAnimationFrame(tick); }
}
for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'keydown', 'click', 'input', 'change', 'resize', 'hashchange', 'transitionrun', 'visibilitychange'])
  addEventListener(ev, reveiller, { capture: true, passive: true });
renderer.domElement.addEventListener('webglcontextrestored', () => { forcerImage = true; reveiller(); });
function suite() {
  if (performance.now() < actifJusqua) requestAnimationFrame(tick);
  else reveil = setTimeout(() => { reveil = 0; requestAnimationFrame(tick); }, COUP_OEIL);
}
function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
  forcerImage = true;       // changer la taille efface l'image
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
// Cadre libre entre les panneaux : on y centre le modèle et on l'y fait tenir.
const frame = { cx: 0, cy: 0, zoom: 1, init: false };
function fitView(k) {
  const W = host.clientWidth, H = host.clientHeight;
  const narrow = W <= 860;
  const rect = (id) => { const el = $(id); return el && !el.hidden && !el.classList.contains('folded') && el.getClientRects().length ? el.getBoundingClientRect() : null; };
  const list = rect('list'), cardR = rect('card'), dock = rect('dock'), top = $('top').getBoundingClientRect();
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
    const u = selected.userData, cb = u.coteBox && showArrows && u.focusPart == null ? u.coteBox.getSize(new THREE.Vector3()) : null;
    const sz = u.focusPart != null && u.partBoxes ? u.partBoxes[u.focusPart].getSize(new THREE.Vector3()).length() * 0.8 : cb ? cb.length() : u.size;
    zoom *= Math.min(u.focusPart != null || u.parts ? Math.max(4, (SYS.zoomMax ?? 2.2) * 1.5) : (SYS.zoomMax ?? 2.2), Math.max(1, (u.parts && u.focusPart == null ? 1.15 : 0.8) / (sz * selected.scale.x)));   // organe composé : plus gros, pour lire ses parties
    // mais on laisse la place des étiquettes fléchées de chaque côté
    if (u.parts && showArrows && u.focusPart == null && !narrow) zoom = Math.max(Math.min(1.6, fw / (mw / unitsPerPx)), Math.min(zoom, Math.max(140, fw - 480) / (((cb ? cb.x : u.half.x * 2) * selected.scale.x) / unitsPerPx)));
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
  if (etudeOuverte()) { forcerImage = true; suite(); return; }   // espace Étude plein écran : l'atlas ne se dessine pas derrière
  if (survol && !press) hoverAt(survol);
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
    if (Math.abs(dim - u.opacity) < 2e-3) u.opacity = dim;
    // une pièce pleine est dessinée comme opaque : ce qui est derrière n'est pas calculé (avant, tout passait par la transparence).
    // Celle qu'on déplace reste avec les transparentes, qui sont dessinées en dernier : elle passe devant tout.
    // Les pièces à deux faces (diaphragme) aussi : leur dessin en deux passes demande d'autres programmes.
    const transp = u.opacity < 1 || grabbed || m.material.side === THREE.DoubleSide;
    // NoBlending : le programme de la carte graphique reste le même dans les deux cas, rien à recompiler au premier clic.
    if (m.material.transparent !== !!transp) { m.material.transparent = !!transp; m.material.blending = transp ? THREE.NormalBlending : THREE.NoBlending; }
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
  camera.updateMatrixWorld();
  const anime = beat.on || cyc.on || puzzle.on || flashes.size > 0;   // animations : une image à chaque passage, comme un film
  const change = imageChangee();
  if (change || anime || forcerImage) { forcerImage = false; renderer.render(scene, camera); nImages++; }
  if (change || anime) actifJusqua = performance.now() + VEILLE_APRES;
  suite();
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
if (DEV) { import('./atlas/differences.js?v=7230f7cf9e').then((m) => m.installer()); document.querySelectorAll('.devonly').forEach((e) => { e.hidden = false; }); }   // version de développement : sections en cours de vérification visibles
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
  if (loadingSys === id || (SYS === SYSTEMES[id] && !loadingSys)) return;
  document.querySelectorAll('#tabs [data-sys]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.sys === id)));
  $('secName').textContent = SYSTEMES[id].court; $('secDot').style.background = SEC_COUL(id);
  const loader = $('loader');
  if (SYS === SYSTEMES[id]) { loadingSys = null; loader.hidden = true; return; }   // retour en arrière pendant un chargement : la section est encore là
  loadingSys = id;
  if (puzzle.on) stopPuzzle();
  loader.hidden = false; loader.style.opacity = 1; $('loadbar').style.width = '0%';
  $('loadtxt').textContent = 'Chargement : ' + SYSTEMES[id].nom.toLowerCase() + '…';
  try {
    const data = SYSTEMES[id].composite ? await loadComposite(SYSTEMES[id]) : await loadData(SYSTEMES[id].data);
    if (loadingSys !== id) return;
    SYS = SYSTEMES[id]; ORG = SYS.ORGANES; SYS_ID = id;
    document.body.classList.toggle('composite', !!SYS.composite);
    clearScene();
    buildMeshes(data); SYS_DATA = data;
    if (SYS.composite) progresFond(SYS); else $('chargeFond').hidden = true;
    paintCorpsBtn();
    $('subtitle').textContent = `${SYS.nom} · ${pickables.length} pièces anatomiques`;
    if (cyc.on) { cyc.mesh = null; setCycle(false); }
    if (beat.on) setBeat(false);
    $('bBeat').hidden = !SYS.battement;
    if (leg.on) setLegende(false);
    schemasSection(id, !!SYS.composite);
    buildList(); paintSexe(); paintCycleBtn(); paintLegendeBtn(); paintRev(); select(null, false); toggleReperes(false); paintFold('list');
    explodeT = reduceMotion ? 0 : 0.9; setExplode(0);
    camera.position.copy(HOME_CAM); controls.target.copy(HOME_TARGET); focusTarget = null; camAnim = null;
    // l'ouverture part de la vue éclatée (explodeT 0.9) : tick() remonte la vue de cadre.dy en la refermant,
    // on part donc d'autant plus bas pour arriver sur la vue de « Recentrer » (sinon Respiratoire s'ouvrait décalé)
    const dy0 = (SYS.cadre.dy ?? 0) * explodeT; camera.position.y -= dy0; controls.target.y -= dy0;
    controls.autoRotate = !reduceMotion;
    loader.style.opacity = 0;
    setTimeout(() => { if (loader.style.opacity === '0') loader.hidden = true; }, 500);
    if (!ticking) { ticking = true; tick(); }
  } catch (err) {
    $('loadtxt').textContent = 'Impossible de charger les modèles 3D (' + err.message + '). Recharge la page.';
  } finally { if (loadingSys === id) loadingSys = null; }
}
// Corps entier : tous les systèmes dans le repère du squelette (même échelle pour tous).
// Chargement progressif : le squelette et le cœur d'abord (le corps s'affiche), puis les autres sections, deux à la fois,
// dans l'ordre PRIORITE ; chacune apparaît dans la scène dès qu'elle arrive. Les sections masquées au départ (muscles…) viennent en dernier.
const PREMIERES = ['squelette'];
const PRIORITE = ['squelette', 'coeur', 'digestif', 'respiratoire', 'endocrine', 'urinaire', 'reproducteur', 'lymphatique', 'articulations', 'oreille', 'muscles'];
function loadComposite(C) {
  if (C.premiere) return C.premiere;
  const ids = ORDRE.filter((s) => !SYSTEMES[s].composite && !SYSTEMES[s].horsCorps);   // les tissus (échelle microscopique) n'ont pas de place dans le corps
  const rang = (s) => { const i = PRIORITE.indexOf(s); return i < 0 ? PRIORITE.length : i; };
  const file = [...ids].sort((a, b) => rang(a) - rang(b));
  const premieres = file.filter((s) => PREMIERES.includes(s));
  C.GROUPES = []; C.ORGANES = {}; C.ECLATE = {}; C.ABSENTS = []; C.data = { meshes: {} };
  C.attente = new Set(ids); C.total = ids.length;
  for (const s of ids) if (!layers[s]) layers[s] = { on: !(C.masques || []).includes(s), op: 1 };
  const recus = {}; let G = null;
  window.__corpsComplet = false;   // pour les tests et la mesure du temps de chargement
  // une section reçue rejoint le corps (il faut d'abord le repère global : le squelette)
  const integrer = (s) => {
    const S = SYSTEMES[s], D = recus[s]; delete recus[s];
    if (!D) return;
    const meshes = {};
    C.GROUPES.push({ id: s, nom: S.nom, couleur: S.couleur });
    C.GROUPES.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    for (const [k, d] of Object.entries(D.meshes)) {
      const o = S.ORGANES[k], key = `${s}.${k}`;
      if (!o || o.groupe === 'repere' || (C.doublons || []).includes(key)) continue;
      const { opacite, toujours, ...rest } = o;
      C.ORGANES[key] = { ...rest, groupe: s, sys: s };
      meshes[key] = { ...d, xf: { s: D.scale, c: D.center, gs: G.scale, gc: G.center } };
      if (S.ECLATE[k]) C.ECLATE[key] = S.ECLATE[k].map((v) => v * D.scale / G.scale);
    }
    Object.assign(C.data.meshes, meshes);
    if (SYS === C) ajouterAuCorps({ meshes });
  };
  const arrivee = (s, D) => {
    C.attente.delete(s);
    if (D) recus[s] = D;
    if (!G) {
      if (recus[C.repereGlobal]) G = recus[C.repereGlobal];
      else if (C.attente.has(C.repereGlobal)) { progresFond(C); return; }   // on attend le squelette
      else G = Object.values(recus)[0];                                       // squelette en panne : la première section reçue sert de repère
      if (!G) { progresFond(C); return; }
    }
    for (const x of ids) if (recus[x]) integrer(x);
    if (!D && SYS === C) buildLayers();   // section en panne : elle sort de la liste « encore en chargement »
    progresFond(C);
    if (!C.attente.size) window.__corpsComplet = true;
  };
  const part = {};
  // recu() : appelé une fois, dès la fin du téléchargement (avant le décodage) ou en cas d'échec, pour lancer le suivant sans attendre
  const charger = (s, barre, recu = () => {}) => {
    let fait = false; const une = () => { if (!fait) { fait = true; recu(); } };
    return loadData(SYSTEMES[s].data, (f) => { part[s] = f; if (barre) barre(); if (f >= 1) une(); })
      .then((d) => arrivee(s, d))
      .catch((e) => { console.warn('Section non chargée :', s, e); arrivee(s, null); })   // une section en panne n'empêche pas le reste
      .finally(une);
  };
  const afficher = () => {
    $('loadtxt').textContent = 'Chargement du corps entier…';
    $('loadbar').style.width = (premieres.reduce((a, s) => a + (part[s] || 0), 0) / premieres.length) * 100 + '%';
  };
  afficher();
  C.premiere = Promise.all(premieres.map((s) => charger(s, afficher))).then(() => {
    // le reste en fond, deux sections à la fois (chacune arrive plus vite que si tout partait en même temps)
    const reste = file.filter((s) => !premieres.includes(s));
    const suivant = () => { const s = reste.shift(); if (s) charger(s, null, suivant); };
    suivant(); suivant();
    return C.data;
  });
  return C.premiere;
}
// Pièces d'une section arrivée pendant que le corps entier est affiché
function ajouterAuCorps(data) {
  buildMeshes(data, true);
  setCut(cutV);
  $('subtitle').textContent = `${SYS.nom} · ${pickables.length} pièces anatomiques`;
  paintSexe();
  buildLayers();
}
// Petite barre « Chargement des autres parties » tant que des sections manquent au corps entier
function progresFond(C) {
  const el = $('chargeFond'), n = C.total - C.attente.size;
  el.hidden = SYS !== C || !C.attente.size;
  el.querySelector('span').textContent = `Chargement des autres parties : ${n}/${C.total}`;
  el.querySelector('i').style.width = (100 * n) / C.total + '%';
}
// ---------- Panneaux repliables ---------- → atlas/panneaux.js
const { paintFold } = installerPanneaux(ATLAS);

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
  // Organe pair très découpé (muscles de l'avant-bras…) : les mêmes noms « · côté droit » et « · côté gauche ».
  // Les flèches ne montrent qu'un côté et la vue se cadre sur lui : deux fois moins d'étiquettes, et un membre assez grand pour les lire.
  const dr = parts.map(([nom], i) => (/ · côté droit$/.test(nom) ? i : -1)).filter((i) => i >= 0);
  const nga = parts.filter(([nom]) => / · côté gauche$/.test(nom)).length;
  const cote = dr.length >= 3 && nga === dr.length ? new Set(dr) : null;
  const coteBox = cote ? dr.reduce((b, i) => b.union(boxes[i]), new THREE.Box3()) : null;
  Object.assign(m.userData, { cote, coteBox, parts, partCols: cols, partStrong: strong, partBoxes: boxes, partAnchors: anchors, partOffs: offs, basePos: pos.array.slice(), sep: 0, sepTarget: 0, compo: false, hiPart: -1, focusPart: null, fixe });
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
// ---------- Cœur qui bat : cycle cardiaque et ECG (CM 7) ---------- → atlas/battement.js
const { VALVES, valveOpen, PAUSE_ICO, PLAY_ICO, stepBeat, setBeat } = installerBattement(ATLAS);

// ---------- Cycle hormonal de la femme sur 28 jours (CM 4 et CM 11) ---------- → atlas/cycle-hormonal.js
const { cyc, paintCycleBtn, stepCycle, setCycle } = installerCycle(ATLAS);

// ---------- Composition des organes : survol des parties, fiche ----------
function updateCompositions() {
  const near = !puzzle.on && camera.position.distanceTo(controls.target) < COMPO_DIST && frame.zoom > 0;
  for (const m of pickables) {
    const u = m.userData; if (!u.parts) continue;
    const on = !puzzle.on && (m === selected || (near && !selected && hovered === m));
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
    <p class="chint">${tactile ? 'Touche une partie ou une étiquette pour zoomer dessus.' : 'Survole l’organe, une partie ou une étiquette pour la repérer ; clique une partie pour zoomer dessus.'}</p>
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

// ---------- Flèches vers les parties et écartement des parties ---------- → atlas/fleches.js
const { nomsCaches, revelerNom, SEP, updateSeparation, cSvg, cBox, arrowHead, arrowCol, drawCallouts } = installerFleches(ATLAS);

// ---------- Légendes du cours (bouton « Légendes ») ---------- → atlas/legendes.js
const { leg, legendeOK, legActive, paintLegendeBtn, setLegende, buildLegende } = installerLegendes(ATLAS);

// ---------- Boussole de navigation (comme le gizmo de Blender) ---------- → atlas/boussole.js
const { GZ, drawGizmo } = installerBoussole(ATLAS);

// ---------- Espace Étude (etude.js) ----------
// Version de développement : Quiz et Examen quittent l'atlas pour un espace à part (adresse #etude), ouvert par le bouton « Étude ».
let dernierSys = '';
// Ouvre une section et y choisit un organe (fiche d'Étude « Voir dans l'atlas », recherche du Corps entier)
async function allerOrgane(sec, id) {
  const sx = SYSTEMES[sec].ORGANES[id]?.sexe; if (sx && sx !== SEXE) changerSexe(sx);   // utérus demandé depuis Étude alors que l'atlas est sur Homme
  location.hash = sec; await showSystem(sec);
  if (organs[id]) { if (organs[id].userData.hidden) setHidden(id, false); select(id); }
}
initEtude({
  allerAtlas: allerOrgane,
  surOuverture(v, versAtlas) {
    if (v) { if (schemaOuvert()) setSchema(false); if (puzzle.on) stopPuzzle(); if (beat.on) setBeat(false); if (cyc.on) setCycle(false); stopIntro(); setGuide(false); }
    else if (versAtlas) location.hash = dernierSys;
  },
});
// L'ancien Quiz et l'ancien Examen de l'atlas, cachés depuis le 9 décembre 2026 (l'Espace Étude les remplace), ont été supprimés le 11 décembre 2026.
// Espace Étude publié sur le site principal le 11 décembre 2026.
$('bEtude').hidden = false; $('bEtudeDock').hidden = false;
// Le bouton Étude ouvre toujours l'accueil d'Étude (souhait d'Antoine, 14 décembre 2026), même si l'adresse est déjà #etude.
for (const b of ['bEtude', 'bEtudeDock']) $(b).addEventListener('click', () => { if (location.hash === '#etude') ouvrirEtude('accueil'); else location.hash = 'etude'; });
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
window.atlasDebug = { organs, toPx, puzzle, showSystem, layers, get images() { return nImages; } };   // aide aux tests automatisés

// ---------- Guide des fonctionnalités ---------- → atlas/guide.js
const { setGuide } = installerGuide(ATLAS);

// ---------- Visite guidée (premier lancement, bouton du Guide) ---------- → atlas/visite.js
installerVisite();

// Première route en dernier : ouvrir l'adresse #etude au chargement appelle setGuide (via surOuverture), qui doit déjà exister.
// (Avant le 14 décembre 2026, recharger la page sur Étude plantait ici et laissait un écran vide.)
route();

