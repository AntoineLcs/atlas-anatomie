// Petite vue 3D de l'espace Étude : un organe seul (fiches), un organe allumé dans sa section (questions « Nommer »),
// une partie allumée (« Légender ») ou toute la section où l'on clique une pièce (« Retrouver »).
// Indépendante de la grande scène de l'atlas (app.js) : son propre rendu, ses propres contrôles.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { chargerMaillages } from './maillages.js?v=468be03cf6';
import { preparerMatiere, habiller } from './matiere.js?v=b22f785cb6';
import { SYSTEMES } from './systemes.js?v=15077b1e0e';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const sexe = () => { try { return localStorage.getItem('atlas-sexe') === 'f' ? 'f' : 'h'; } catch { return 'h'; } };
export const pourSexe = (o, sx = sexe()) => !o.sexe || o.sexe === sx;
// Une pièce a une « composition » utile si ses parties ne sont pas juste côté droit / côté gauche du même muscle
export const nomsParties = (parts) => [...new Set((parts || []).map(([n]) => n))];
const utile = (parts) => parts && new Set(parts.map(([n]) => n.replace(/ · côté \w+$/, ''))).size > 1;

// ---------- Données : chaque section est téléchargée et décodée une seule fois ----------
const sections = new Map();
export function chargerSection(sec) {
  if (!sections.has(sec)) {
    const p = chargerMaillages(SYSTEMES[sec].data).then((data) => {   // même téléchargement que l'atlas
      const out = new Map();
      for (const [id, d] of Object.entries(data.meshes)) {
        const q = d.pos, pos = new Float32Array(q.length);
        for (let i = 0; i < q.length; i++) pos[i] = q[i] / 32767;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setIndex(new THREE.BufferAttribute(d.idx, 1));
        g.computeBoundingBox();
        const c = g.boundingBox.getCenter(new THREE.Vector3());
        g.translate(-c.x, -c.y, -c.z); g.computeVertexNormals(); g.computeBoundingSphere();
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length).fill(1), 3));
        preparerMatiere(g, d);
        out.set(id, { g, c, parts: d.parts || null });
      }
      return out;
    });
    p.catch(() => sections.delete(sec));   // nouvel essai au prochain affichage
    sections.set(sec, p);
  }
  return sections.get(sec);
}
// Parties d'une pièce (pour les questions « Légender ») sans attendre la vue
export async function partiesDe(sec, id) { const s = await chargerSection(sec); return s.get(id)?.parts || null; }

const PAL = ['#c0504d', '#3f7fbf', '#e0a030', '#4f9a6a', '#8a5fb5', '#d0703a', '#2f9aa0', '#b5487f', '#7a8f2e', '#5d6fd0'];
const GRIS = new THREE.Color(0xc9cfd1);
export const couleurPartie = (parts, i, base) => {
  const p = parts[i]; if (p[5]) return new THREE.Color(p[5]);
  const noms = nomsParties(parts), k = noms.indexOf(p[0]);
  return new THREE.Color(base).lerp(new THREE.Color(PAL[k % PAL.length]), 0.68);
};

export class Vue3D {
  constructor(hote) {
    this.hote = hote;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 0.9;
    this.canvas = this.renderer.domElement; this.canvas.className = 'v3dcanvas';
    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.55;
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a6f66, 0.8));
    const key = new THREE.DirectionalLight(0xfff4ea, 2.2); key.position.set(2, 3, 4);
    const rim = new THREE.DirectionalLight(0xbfe3ff, 1.4); rim.position.set(-3, 1, -3);
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
    this.camera.add(key, rim); this.scene.add(this.camera);   // la lumière suit la caméra : la pièce est éclairée sous tous les angles
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.controls = new OrbitControls(this.camera, this.canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.09, rotateSpeed: 0.8, zoomSpeed: 0.9, zoomToCursor: true, autoRotateSpeed: 1.6 });
    this.controls.addEventListener('start', () => { this.controls.autoRotate = false; });
    this.aDessiner = true;   // rien n'a bougé = on ne redessine pas
    this.meshes = new Map(); this.opts = {}; this.jeton = 0; this.actif = false;
    // clic sans glisser = choisir une pièce (mode « choisir »)
    let bas = null;
    this.canvas.addEventListener('pointerdown', (e) => { bas = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; });   // 2 doigts = zoom, pas un choix
    this.canvas.addEventListener('pointerup', (e) => {
      if (!bas || Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > 6) { bas = null; return; }
      bas = null; const id = this.viser(e); if (id && this.opts.onPick) this.opts.onPick(id);
    });
    new ResizeObserver(() => this.taille()).observe(hote);
  }
  taille() {
    const w = this.hote.clientWidth, h = this.hote.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.aDessiner = true;
  }
  viser(e) {
    const r = this.canvas.getBoundingClientRect(), ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, this.camera);
    const hit = ray.intersectObjects([...this.meshes.values()].filter((m) => m.visible && m.userData.pickable), false)[0];
    return hit?.object.userData.id || null;
  }
  // opts : { sec, id | ids, sexe (sinon celui de la pièce, ou de l'atlas), mode: 'seul' | 'contexte' | 'legende' | 'choisir' | 'tout', part, onPick, tourne }
  async afficher(opts) {
    const jeton = ++this.jeton; this.opts = opts;
    if (this.canvas.parentNode !== this.hote) this.hote.prepend(this.canvas);
    this.hote.classList.add('charge'); this.hote.classList.remove('erreur');
    let geos;
    try { geos = await chargerSection(opts.sec); } catch { if (jeton === this.jeton) { this.hote.classList.remove('charge'); this.hote.classList.add('erreur'); } return; }
    if (jeton !== this.jeton) return;
    this.hote.classList.remove('charge');
    this.vider();
    const O = SYSTEMES[opts.sec].ORGANES, sx = opts.sexe || O[opts.id]?.sexe || sexe(), seul = opts.mode === 'seul' || opts.mode === 'legende';
    for (const [id, d] of geos) {
      const o = O[id]; if (!o || !pourSexe(o, sx)) continue;
      if (seul && !this.vise(id)) continue;
      const repere = o.groupe === 'repere';
      if (repere && !o.toujours) continue;
      const mat = new THREE.MeshPhysicalMaterial({ color: o.couleur, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.35, sheen: 0.3, sheenRoughness: 0.6, transparent: true, emissive: new THREE.Color(o.couleur), emissiveIntensity: 0, side: id.endsWith('diaphragme') ? THREE.DoubleSide : THREE.FrontSide });
      habiller(mat, d.g);
      const m = new THREE.Mesh(d.g, mat);
      m.position.copy(d.c); m.userData = { id, parts: d.parts, pickable: !repere, repere };
      this.root.add(m); this.meshes.set(id, m);
    }
    this.peindre();
    this.cadrer(true);
    this.controls.autoRotate = !reduceMotion && opts.tourne !== false;
    this.taille(); this.demarrer();
  }
  vider() { for (const m of this.meshes.values()) { this.root.remove(m); m.material.dispose(); } this.meshes.clear(); }
  // Couleurs selon le mode ; this.choix = pièce choisie (mode « choisir »), this.partie = partie montrée (fiches)
  peindre() {
    this.aDessiner = true;
    const { mode, id } = this.opts, O = SYSTEMES[this.opts.sec].ORGANES;
    for (const m of this.meshes.values()) {
      const u = m.userData, o = O[u.id], mat = m.material, a = m.geometry.attributes.color;
      const cible = this.vise(u.id);
      let op = 1; mat.emissiveIntensity = 0; mat.depthWrite = true; m.renderOrder = 0; mat.vertexColors = false; mat.color.set(o.couleur);
      if (u.repere) { op = o.opacite ?? 0.3; mat.depthWrite = false; m.renderOrder = 2; if (mode === 'contexte') { mat.color.copy(GRIS); op = Math.min(op, 0.16); } }   // une seule pièce en couleur
      else if (mode === 'contexte') {
        if (cible) { mat.emissive.set('#ff9a3c'); mat.emissiveIntensity = 0.35; }
        else { mat.color.copy(GRIS); op = 0.16; mat.depthWrite = false; m.renderOrder = 1; }
      } else if (mode === 'choisir' && this.choix === u.id) { mat.emissive.set('#3f7fbf'); mat.emissiveIntensity = 0.55; }
      // composition : parties colorées une à une, ou une seule partie allumée
      const part = mode === 'legende' ? this.opts.part : (mode === 'seul' ? this.partie : null);
      if (u.parts && (mode === 'seul' || mode === 'legende') && (utile(u.parts) || u.parts.some((p) => p[5]))) {
        mat.vertexColors = true; mat.color.set(0xffffff);
        const nomP = part != null ? u.parts[part]?.[0] : null;
        u.parts.forEach(([nom, v0, nv], i) => {
          let c = couleurPartie(u.parts, i, o.couleur);
          if (mode === 'legende') c = nom === nomP ? new THREE.Color('#ff8a1f') : new THREE.Color(o.couleur).lerp(GRIS, 0.55);
          else if (nomP != null && nom !== nomP) c = c.clone().lerp(GRIS, 0.75);
          for (let j = v0; j < v0 + nv; j++) { a.array[j * 3] = c.r; a.array[j * 3 + 1] = c.g; a.array[j * 3 + 2] = c.b; }
        });
        a.needsUpdate = true;
      }
      mat.opacity = op; mat.transparent = op < 1; mat.needsUpdate = true;
    }
  }
  // pièce(s) visée(s) : opts.ids (plusieurs, cours) ou opts.id
  vise(id) { return this.opts.ids ? this.opts.ids.includes(id) : id === this.opts.id; }
  choisir(id) { this.choix = id; this.peindre(); }
  montrerPartie(i) { this.partie = i; this.peindre(); }
  // Cadre la pièce visée (ou tout) : de face, un peu de trois quarts
  cadrer(net = false) {
    const box = new THREE.Box3(), { mode, id } = this.opts;
    const tout = [...this.meshes.values()].filter((m) => !m.userData.repere);
    let cible = (mode === 'contexte') ? tout.filter((m) => this.vise(m.userData.id)) : tout;
    if (!cible.length) cible = tout;
    for (const m of cible) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().translate(m.position)); }
    if (box.isEmpty()) return;
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const r = Math.max(s.length() / 2, 0.01) * (mode === 'contexte' ? (this.opts.marge ?? 2.2) : 1);
    const d = r / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 1.05;
    this.controls.target.copy(c);
    this.camera.position.copy(c).add(new THREE.Vector3(0.28, 0.12, 1).normalize().multiplyScalar(d));
    this.camera.near = d / 100; this.camera.far = d * 20; this.camera.updateProjectionMatrix();
    this.controls.minDistance = d * 0.12; this.controls.maxDistance = d * 4;
    if (net) this.controls.update();
    this.aDessiner = true;
  }
  demarrer() {
    this.aDessiner = true;
    if (this.actif) return; this.actif = true;
    const boucle = () => {
      if (!this.canvas.isConnected || !this.hote.offsetParent) { this.actif = false; return; }
      if (this.controls.update() || this.aDessiner) { this.aDessiner = false; this.renderer.render(this.scene, this.camera); }
      requestAnimationFrame(boucle);
    };
    requestAnimationFrame(boucle);
  }
}
