// Schémas du cours : les diapos des CM (images schemas/<CM>/<page>.webp, liste data/schemas.json faite par outils/schemas.py)
// montrées à côté de la vue 3D. Ordi : panneau à droite. Téléphone : le panneau prend la place de la 3D (bouton « Schéma » / « 3D »).
// La diapo suit la section ouverte et, si une pièce est choisie, ses diapos à elle passent d'abord.
// Les images appartiennent aux enseignants : bouton montré seulement dans la version de développement (?dev).
import { LANG } from './i18n.js?v=dbe7895578';
const V = 'b0a94d5d2d';   // version des images schemas/ (calculée par outils/versions.py)
const DIAPO = LANG === 'en' ? 'slide' : 'diapo';
let DATA = null, charge = null;
export function chargerSchemas() {
  if (!charge) charge = fetch('data/schemas.json?v=7c123bc761').then((r) => (r.ok ? r.json() : null)).catch(() => null).then((d) => (DATA = d));
  return charge;
}
// Légendes au bout des flèches (data/legendes.json, faite par outils/legendes.py) : { "<CM>-<page>": [[x, y, l, h] en millièmes] }
let LEG = null, chargeLeg = null;
const chargerLegendes = () => (chargeLeg ||= fetch('data/legendes.json?v=0ea3a92754').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((d) => (LEG = d)));
const cleDe = (src) => { const m = /schemas\/([\d.]+)\/(\d+)\.webp/.exec(src || ''); return m ? m[1] + '-' + m[2] : null; };
let cacher = false;
try { cacher = localStorage.getItem('atlas-schemas-cacher') === '1'; } catch { /* stockage indisponible */ }
const boutonsCacher = new Set(), calques = new Set();
// Pose les étiquettes sur une image (calque = div au-dessus de l'image, même taille). Un tap sur une étiquette la retourne.
function poserCaches(calque, src) {
  calque.dataset.cle = cleDe(src) || '';
  calque.innerHTML = '';
  const L = cacher && LEG?.[calque.dataset.cle];
  calque.hidden = !L?.length;
  if (L) calque.innerHTML = L.map(([x, y, w, h], i) => `<button type="button" class="schcache" data-i="${i}" aria-label="Légende cachée ${i + 1} : touche pour la voir" style="left:${x / 10}%;top:${y / 10}%;width:${w / 10}%;height:${h / 10}%"></button>`).join('');
  majBoutons();
}
function majBoutons() {
  for (const b of boutonsCacher) {
    if (b.dataset.cles !== undefined) {   // bouton d'un groupe de diapos (Espace Étude, onglet Cours)
      if (!b.isConnected) { boutonsCacher.delete(b); continue; }
      b.hidden = !LEG || !b.dataset.cles.split(' ').some((k) => LEG[k]?.length);
    } else {
      const cle = cleDe(b.closest('.schgrand') ? gi.getAttribute('src') : img.getAttribute('src'));
      b.hidden = !LEG || !LEG[cle]?.length;
    }
    b.setAttribute('aria-pressed', String(cacher));
    b.querySelector('span').textContent = cacher ? 'Montrer les légendes' : 'Cacher les légendes';
  }
}
function setCacher(v) {
  cacher = v; try { localStorage.setItem('atlas-schemas-cacher', v ? '1' : '0'); } catch { /* stockage indisponible */ }
  chargerLegendes().then(() => {
    for (const c of calques) {
      if (!c.isConnected && c !== calqueP && c !== calqueG) { calques.delete(c); continue; }
      poserCaches(c, c.previousElementSibling.getAttribute('src'));
    }
    majBoutons();
  });
}
// Diapo affichée ailleurs (Espace Étude, onglet Cours) : image + étiquettes ; clic hors étiquette = plein écran
export function cadreDiapo(src, alt) {
  const d = document.createElement('div');
  d.className = 'schcadre';
  d.innerHTML = `<img loading="lazy" decoding="async" alt=""><div class="schcaches" hidden></div>`;
  const im = d.firstChild, c = d.lastChild;
  im.src = src; im.alt = alt;
  calques.add(c);
  im.addEventListener('click', () => ouvrirGrand(src, alt));
  c.addEventListener('click', (ev) => { const bt = ev.target.closest('.schcache'); ev.stopPropagation(); if (bt) retourner(bt); else ouvrirGrand(src, alt); });
  chargerLegendes().then(() => poserCaches(c, src));
  return d;
}
// Bouton « Cacher les légendes » pour un groupe de diapos (montré si l'une d'elles a des légendes)
export function boutonCacherPour(srcs) {
  const b = boutonCacher();
  b.dataset.cles = srcs.map(cleDe).filter(Boolean).join(' ');
  chargerLegendes().then(majBoutons);
  return b;
}
function retourner(bt) { const v = bt.classList.toggle('vu'); bt.setAttribute('aria-label', v ? 'Légende ' + (+bt.dataset.i + 1) + ' : touche pour la recacher' : 'Légende cachée ' + (+bt.dataset.i + 1) + ' : touche pour la voir'); }
const OEIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="12" height="5" rx="1"/><rect x="9" y="14" width="12" height="5" rx="1"/><path d="M3 18h3M18 9h3"/></svg>';
function boutonCacher() {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn schcacher'; b.hidden = true;
  b.title = 'Cacher les légendes au bout des flèches pour s’interroger ; touche une étiquette pour la voir';
  b.innerHTML = OEIL + '<span></span>';
  b.addEventListener('click', (ev) => { ev.stopPropagation(); setCacher(!cacher); });
  boutonsCacher.add(b); return b;
}
export const urlDiapo = (cm, n) => `schemas/${cm}/${n}.webp?v=${V}`;
// Pages d'une slide du cours (« 7 » ou « 7-8 ») qui ont une image
export async function diaposDe(cm, n) {
  const d = await chargerSchemas(); if (!d) return [];
  const [a, b] = String(n).split('-').map(Number), pages = d.pages[cm] || [];
  return pages.filter((p) => p >= a && p <= (b || a));
}

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ordreCM = (c) => c.split('.').map(Number).reduce((a, x, i) => a + x / (i ? 10 : 1), 0);
const st = { on: false, liste: [], i: 0, piece: null, nomPiece: '', parPiece: [], filtre: false, sec: null, composite: false };
let hooks = { nom: (k) => k, change: () => {} };

const pan = document.createElement('aside');
pan.className = 'schema glass'; pan.id = 'schema'; pan.hidden = true; pan.setAttribute('aria-label', 'Schéma du cours');
pan.innerHTML = `
  <div class="schtete">
    <div class="eyebrow">Schéma du cours</div>
    <button class="btn schferme" type="button" title="Fermer le schéma"><span class="sch3d">3D</span><span class="schx" aria-hidden="true">×</span></button>
  </div>
  <div class="schpiece" hidden></div>
  <div class="schnav">
    <button class="btn schprec" type="button" title="Diapo précédente (←)" aria-label="Diapo précédente"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
    <select class="schchoix" aria-label="Choisir une diapo" translate="no"></select>
    <span class="schnum" translate="no"></span>
    <button class="btn schsuiv" type="button" title="Diapo suivante (→)" aria-label="Diapo suivante"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></button>
  </div>
  <figure class="schimg"><div class="schcadre"><img alt="" decoding="async"><div class="schcaches" hidden></div></div><figcaption translate="no"></figcaption></figure>
  <div class="schoutils"></div>
  <p class="schaide">Clique la diapo pour l’agrandir.</p>
  <p class="schvide" hidden>Pas de schéma du cours pour cette section.</p>`;
document.body.append(pan);
const img = pan.querySelector('img'), cap = pan.querySelector('figcaption'), sel = pan.querySelector('.schchoix'), num = pan.querySelector('.schnum'), chip = pan.querySelector('.schpiece');
const calqueP = pan.querySelector('.schcaches'); calques.add(calqueP);
pan.querySelector('.schoutils').append(boutonCacher());
calqueP.addEventListener('click', (ev) => { const bt = ev.target.closest('.schcache'); ev.stopPropagation(); if (bt) retourner(bt); else img.click(); });

export function initSchemas(h) { hooks = { ...hooks, ...h }; }
export function schemaOuvert() { return st.on; }

// Section affichée dans l'atlas (Corps entier : toutes les diapos)
export async function schemasSection(sec, composite) {
  st.sec = sec; st.composite = composite;
  const d = await chargerSchemas(); if (st.sec !== sec) return;
  const S = d?.sections || {};
  let L;
  if (composite) {
    const vu = new Set(); L = [];
    for (const [s, l] of Object.entries(S)) for (const e of l) L.push({ cm: e[0], n: e[1], titre: e[2], ids: e[3] || [], sec: s });
    L.sort((a, b) => ordreCM(a.cm) - ordreCM(b.cm) || a.n - b.n || (b.ids.length - a.ids.length));
    L = L.filter((e) => { const k = e.cm + '-' + e.n; if (vu.has(k)) { const x = L.find((y) => y.cm === e.cm && y.n === e.n); x.autres = [...(x.autres || []), e]; return false; } vu.add(k); return true; });
  } else L = (S[sec] || []).map((e) => ({ cm: e[0], n: e[1], titre: e[2], ids: e[3] || [], sec }));
  st.liste = L; st.i = 0; st.piece = null; st.parPiece = []; st.filtre = false;
  sel.innerHTML = [...new Set(L.map((e) => e.cm))].map((cm) => `<optgroup label="CM ${cm}">${L.map((e, k) => (e.cm === cm ? `<option value="${k}">${e.n} · ${esc(e.titre || DIAPO + ' ' + e.n)}</option>` : '')).join('')}</optgroup>`).join('');
  hooks.change();
  peindre();
}
export const schemasDispo = () => st.liste.length > 0;

// Pièce choisie dans l'atlas (clé « section.id » dans Corps entier)
export function schemasPiece(cle) {
  if (cle === st.piece) return;
  st.piece = cle; st.parPiece = [];
  if (cle) {
    let sec = st.sec, id = cle;
    if (st.composite) [sec, id] = cle.split('.');
    const a = (e) => [e, ...(e.autres || [])].some((x) => x.sec === sec && x.ids.includes(id));
    st.parPiece = st.liste.map((e, k) => (a(e) ? k : -1)).filter((k) => k >= 0);
    st.nomPiece = hooks.nom(cle);
  }
  st.filtre = st.parPiece.length > 0;
  if (st.filtre && !st.parPiece.includes(st.i)) st.i = st.parPiece[0];
  peindre();
}

function aller(pas) {
  const L = st.filtre ? st.parPiece : st.liste.map((_, k) => k); if (!L.length) return;
  const j = L.indexOf(st.i);
  st.i = L[j < 0 ? 0 : (j + pas + L.length) % L.length];
  peindre();
}
function peindre() {
  const L = st.liste, e = L[st.i];
  pan.querySelector('.schvide').hidden = !!e;
  pan.querySelector('.schnav').hidden = pan.querySelector('.schimg').hidden = pan.querySelector('.schaide').hidden = pan.querySelector('.schoutils').hidden = !e;
  if (st.piece) {
    chip.hidden = false;
    chip.innerHTML = st.parPiece.length
      ? `<span class="schpn" translate="no">${esc(st.nomPiece)}</span><span>${st.filtre ? 'Diapos de cette pièce' : 'Toutes les diapos'}</span><b translate="no">${st.filtre ? (st.parPiece.indexOf(st.i) + 1) + ' / ' + st.parPiece.length : ''}</b><button type="button" class="lreset">${st.filtre ? 'Voir toutes les diapos' : 'Seulement cette pièce'}</button>`
      : `<span class="schpn" translate="no">${esc(st.nomPiece)}</span><span>Pas de diapo propre à cette pièce.</span>`;
    chip.querySelector('button')?.addEventListener('click', () => { st.filtre = !st.filtre; if (st.filtre && !st.parPiece.includes(st.i)) st.i = st.parPiece[0]; peindre(); });
  } else chip.hidden = true;
  if (!e) return;
  num.textContent = `${st.i + 1} / ${L.length}`;
  sel.value = String(st.i);
  if (st.on) {
    const src = urlDiapo(e.cm, e.n);
    if (img.getAttribute('src') !== src) { img.classList.add('charge'); img.src = src; poserCaches(calqueP, src); }
    for (const k of [st.i + 1, st.i - 1]) if (L[k]) new Image().src = urlDiapo(L[k].cm, L[k].n);   // la suivante et la précédente arrivent d'avance
  }
  img.alt = `CM ${e.cm}, ${DIAPO} ${e.n}${e.titre ? ' : ' + e.titre : ''}`;
  cap.innerHTML = `<b>CM ${esc(e.cm)} · ${DIAPO} ${e.n}</b>${e.titre ? ' — ' + esc(e.titre) : ''}`;
}
img.addEventListener('load', () => img.classList.remove('charge'));
img.addEventListener('click', () => {   // plein écran : les flèches y passent aux diapos voisines (celles de la pièce si le filtre est mis)
  const L = st.filtre ? st.parPiece.map((k) => st.liste[k]) : st.liste, e = st.liste[st.i];
  if (e) ouvrirListe(L, Math.max(0, L.indexOf(e)), (x) => { st.i = st.liste.indexOf(x); peindre(); });
});
sel.addEventListener('change', () => { st.i = +sel.value; if (st.filtre && !st.parPiece.includes(st.i)) st.filtre = false; peindre(); });
pan.querySelector('.schprec').addEventListener('click', () => aller(-1));
pan.querySelector('.schsuiv').addEventListener('click', () => aller(1));
pan.querySelector('.schferme').addEventListener('click', () => setSchema(false));
addEventListener('keydown', (ev) => {
  if (!st.on) return;
  if (ev.target.closest?.('input, select, textarea') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); aller(ev.key === 'ArrowLeft' ? -1 : 1); }
});

export function setSchema(v) {
  st.on = !!v; pan.hidden = !st.on;
  if (st.on) chargerLegendes().then(() => poserCaches(calqueP, img.getAttribute('src')));
  document.body.classList.toggle('schema-on', st.on);
  peindre(); hooks.change();
}

// ---------- Agrandissement : plein écran, molette ou pincer pour zoomer, glisser pour se déplacer ----------
const grand = document.createElement('div');
grand.className = 'schgrand'; grand.hidden = true; grand.setAttribute('role', 'dialog'); grand.setAttribute('aria-label', 'Diapo agrandie');
grand.innerHTML = `<div class="schgboite"><img alt="" draggable="false"><div class="schcaches" hidden></div></div><div class="schgnav" hidden><button class="btn" type="button" data-g="-1" aria-label="Diapo précédente">‹</button><span class="schgcap" translate="no"></span><button class="btn" type="button" data-g="1" aria-label="Diapo suivante">›</button></div><div class="schgbar"><button class="btn" type="button" data-z="-1" aria-label="Dézoomer">−</button><button class="btn" type="button" data-z="1" aria-label="Zoomer">+</button><button class="btn" type="button" data-z="0">Fermer</button></div>`;
document.body.append(grand);
const gi = grand.querySelector('img'), gb = grand.querySelector('.schgboite'), calqueG = grand.querySelector('.schcaches'), z = { s: 1, x: 0, y: 0 }, pts = new Map();
calques.add(calqueG);
grand.querySelector('.schgbar').prepend(boutonCacher());
let pinch = null, bouge = false;
const appliquer = () => { gb.style.transform = `translate(${z.x}px, ${z.y}px) scale(${z.s})`; };
const zoomer = (f, cx = innerWidth / 2, cy = innerHeight / 2) => {
  const s = Math.min(6, Math.max(1, z.s * f)), k = s / z.s;
  z.x = cx - innerWidth / 2 - (cx - innerWidth / 2 - z.x) * k; z.y = cy - innerHeight / 2 - (cy - innerHeight / 2 - z.y) * k; z.s = s;
  if (s === 1) { z.x = 0; z.y = 0; }
  appliquer();
};
// Plusieurs diapos (ex. celles d'une pièce, depuis l'Étude) : flèches ‹ › et ← → pour passer de l'une à l'autre
const gl = { liste: null, i: 0, suite: null };
export function ouvrirListe(liste, i = 0, suite = null) {
  if (!liste?.length) return;
  Object.assign(gl, { liste, i, suite });
  const e = liste[i];
  ouvrirGrand(urlDiapo(e.cm, e.n), `CM ${e.cm}, ${DIAPO} ${e.n}${e.titre ? ' : ' + e.titre : ''}`, true);
  const nav = grand.querySelector('.schgnav'); nav.hidden = false;
  nav.querySelector('.schgcap').innerHTML = `<b>CM ${esc(e.cm)} · ${DIAPO} ${e.n}</b>${e.titre ? ' — ' + esc(e.titre) : ''}${liste.length > 1 ? ` <span>${i + 1} / ${liste.length}</span>` : ''}`;
  nav.querySelectorAll('[data-g]').forEach((b) => { b.hidden = liste.length < 2; });
  suite?.(e);
}
const glAller = (pas) => { if (gl.liste) ouvrirListe(gl.liste, (gl.i + pas + gl.liste.length) % gl.liste.length, gl.suite); };
grand.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', (ev) => { ev.stopPropagation(); glAller(+b.dataset.g); }));
// Diapos d'une pièce (Étude) : les siennes d'après cours3d.json, sinon celles de sa section. null si rien (ou liste pas encore chargée).
export function diaposPour(sec, id) {
  const L = (DATA?.sections?.[sec] || []).map((e) => ({ cm: e[0], n: e[1], titre: e[2], ids: e[3] || [] }));
  const p = L.filter((e) => e.ids.includes(id));
  return p.length ? p : L.length ? L : null;
}
export function ouvrirGrand(src, alt = '', liste = false) {
  if (!liste) { gl.liste = null; grand.querySelector('.schgnav').hidden = true; }
  if (gi.getAttribute('src') !== src) { gi.src = src; Object.assign(z, { s: 1, x: 0, y: 0 }); appliquer(); }
  poserCaches(calqueG, src); chargerLegendes().then(() => { if (calqueG.dataset.cle !== cleDe(gi.getAttribute('src')) || !calqueG.children.length) poserCaches(calqueG, gi.getAttribute('src')); });
  gi.alt = alt; grand.hidden = false; grand.querySelector('[data-z="0"]').focus();
}
const fermerGrand = () => { grand.hidden = true; pts.clear(); pinch = null; };
grand.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', (ev) => { ev.stopPropagation(); const d = +b.dataset.z; if (!d) fermerGrand(); else zoomer(d > 0 ? 1.5 : 1 / 1.5); }));
grand.addEventListener('wheel', (ev) => { ev.preventDefault(); zoomer(Math.exp(-ev.deltaY * 0.0015), ev.clientX, ev.clientY); }, { passive: false });
grand.addEventListener('pointerdown', (ev) => {
  if (ev.target.closest('.schgbar, .schgnav')) return;
  pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); grand.setPointerCapture(ev.pointerId); bouge = false;
  if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: z.s }; }
});
grand.addEventListener('pointermove', (ev) => {
  const p = pts.get(ev.pointerId); if (!p) return;
  const dx = ev.clientX - p.x, dy = ev.clientY - p.y; p.x = ev.clientX; p.y = ev.clientY;
  if (Math.abs(dx) + Math.abs(dy) > 1) bouge = true;
  if (pts.size === 2 && pinch) {
    const [a, b] = [...pts.values()];
    zoomer(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d / z.s, (a.x + b.x) / 2, (a.y + b.y) / 2);
  } else if (z.s > 1) { z.x += dx; z.y += dy; appliquer(); }
});
const lacher = (ev) => {
  const seul = pts.size === 1; pts.delete(ev.pointerId); if (pts.size < 2) pinch = null;
  // simple clic (sans glisser) : sur le fond ferme, sur l'image zoome ou revient à la taille normale
  // (sous capture, la cible est le fond : on regarde ce qu'il y a vraiment sous le doigt) ; sur une étiquette cachée, la retourne
  if (seul && !bouge && ev.type === 'pointerup') {
    const sous = document.elementFromPoint(ev.clientX, ev.clientY);
    if (sous?.classList.contains('schcache')) retourner(sous);
    else if (sous === gi) zoomer(z.s > 1 ? 1 / z.s : 2.5, ev.clientX, ev.clientY); else fermerGrand();
  }
};
grand.addEventListener('pointerup', lacher); grand.addEventListener('pointercancel', lacher);
// Plein écran ouvert : il garde le clavier pour lui (Échap ferme, ← → changent de diapo), rien ne passe à l'atlas ou à l'Étude derrière.
addEventListener('keydown', (ev) => {
  if (grand.hidden || ev.key === 'Tab') return;
  ev.stopImmediatePropagation();
  if (ev.key === 'Escape') fermerGrand();
  else if (gl.liste && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) { ev.preventDefault(); glAller(ev.key === 'ArrowLeft' ? -1 : 1); }
}, true);
