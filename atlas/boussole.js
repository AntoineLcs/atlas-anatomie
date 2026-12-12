// ---------- Boussole de navigation (comme le gizmo de Blender) (extrait d'app.js)
// installer(ATLAS) pose les écouteurs et renvoie les fonctions dont le reste de l'atlas a besoin.
// ATLAS (défini dans app.js) donne accès à l'état partagé de l'atlas : ATLAS.SYS, ATLAS.organs, ATLAS.camera, ATLAS.select()…
import * as THREE from 'three';
import { lettre } from '../i18n.js?v=1adf77ffe5';
import { $ } from './commun.js?v=185a93bec2';

export function installer(ATLAS) {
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
    const c = size / 2, R = size * 0.34, qi = ATLAS.camera.quaternion.clone().invert();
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
      const off = ATLAS.camera.position.clone().sub(ATLAS.controls.target), sph = new THREE.Spherical().setFromVector3(off);
      sph.theta -= dx * 0.012; sph.phi = Math.min(Math.PI - 0.01, Math.max(0.01, sph.phi - dy * 0.012));
      ATLAS.camera.position.copy(ATLAS.controls.target).add(new THREE.Vector3().setFromSpherical(sph)); ATLAS.camera.lookAt(ATLAS.controls.target);
      return;
    }
    const b = gizmoBall(e); GZ.hover = b ? b.t : 'fond'; GZ.el.title = b ? b.nom : 'Glisse pour tourner la vue';
  });
  GZ.el.addEventListener('pointerleave', () => { if (!GZ.drag) GZ.hover = null; });
  GZ.el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); ATLAS.stopIntro(); ATLAS.focusTarget = null; ATLAS.followSel = false; ATLAS.camAnim = null;
    GZ.drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, ball: gizmoBall(e) };
    GZ.el.setPointerCapture(e.pointerId);
  });
  GZ.el.addEventListener('pointerup', (e) => {
    const d = GZ.drag; GZ.drag = null; if (!d) return;
    if (!d.moved && d.ball) {   // clic sur une boule : la caméra vient en face de ce côté
      const dist = ATLAS.camera.position.distanceTo(ATLAS.controls.target), v = d.ball.v.clone();
      if (Math.abs(v.y) > 0.5) v.z = 0.002;   // dessus / dessous : un soupçon d'inclinaison pour garder le haut de l'écran
      ATLAS.camAnim = { from: ATLAS.camera.position.clone(), to: ATLAS.controls.target.clone().add(v.normalize().multiplyScalar(dist)), t: 0 };
    }
  });
  return { GZ, drawGizmo };
}
