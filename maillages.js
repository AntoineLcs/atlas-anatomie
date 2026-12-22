// Chargement des modèles 3D d'une section (data/<section>.bin, fait par outils/binaire.py à partir du .json).
// Partagé par l'atlas (app.js) et l'Espace Étude (vue3d.js) : chaque fichier est téléchargé et décodé une seule fois.
// Les listes d'un octet par sommet (teinte, activ, suit) arrivent en Uint8Array, ou en base64 si la pièce n'a pas pu être rangée : voir octets().
// Renvoie { center, scale, meshes: { id: { pos: Int16Array (x, y, z), idx: Uint16Array | Uint32Array, parts, … } } }.
const cache = new Map();
const amorce = window.__amorce ??= {};   // téléchargements lancés dès l'ouverture de la page (amorce.js)

// Décompression gzip : native dans les navigateurs récents ; sinon (iOS < 16.4…) petite bibliothèque chargée à la demande.
async function degonfler(octets) {
  if (typeof DecompressionStream === 'function') {
    const flux = new Blob([octets]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(flux).arrayBuffer());
  }
  const { gunzipSync } = await import('./vendor/fflate/browser.js?v=8cc1f687e0');
  return gunzipSync(octets);
}

// n valeurs codées en différences zigzag, rangées octet par octet (voir outils/binaire.py)
function plan16(u8, o, n, sortie, pas, decal) {
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const v = u8[o + i] | (u8[o + n + i] << 8);
    acc = (acc + ((v >>> 1) ^ -(v & 1))) & 0xffff;
    sortie[i * pas + decal] = acc;
  }
  return o + 2 * n;
}
function plan32(u8, o, n, sortie) {
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const v = (u8[o + i] | (u8[o + n + i] << 8) | (u8[o + 2 * n + i] << 16) | (u8[o + 3 * n + i] << 24)) >>> 0;
    acc = (acc + ((v >>> 1) ^ -(v & 1))) >>> 0;
    sortie[i] = acc;
  }
  return o + 4 * n;
}

// Pièce rangée de proche en proche (outils/maille.py) : chaque triangle s'appuie sur un côté déjà vu, chaque nouveau sommet
// est écrit comme l'écart au parallélogramme formé avec le triangle voisin.
const NC = 15, NS = 16;   // files : 15 derniers côtés (a, b, sommet opposé), 16 derniers sommets (14 utiles)
function ranges(u8, o, m) {
  const { nv, ni } = m, nt = ni / 3, [nl, nc] = m.r;
  const oCodes = o, oLibres = o + nt, oClairs = oLibres + nl, oPos = oClairs + 4 * nc, oOct = oPos + 6 * nv;
  const pos = new Int16Array(nv * 3), idx = m.i32 ? new Uint32Array(ni) : new Uint16Array(ni);
  const listes = (m.o || []).map(() => new Uint8Array(nv)), no = listes.length;
  const ca = new Int32Array(NC + 2), cb = new Int32Array(NC + 2), co = new Int32Array(NC + 2), ds = new Int32Array(NS);
  let n = 0, iS = 0, iC = 0, iL = 0, nCotes = 0;   // n = sommets déjà vus
  const ecart = (axe) => { const p = oPos + 2 * nv * axe + n, v = u8[p] | (u8[p + nv] << 8); return (v >>> 1) ^ -(v & 1); };
  // px, py, pz : position devinée ; a, b : sommets voisins pour les listes d'octets
  const sommet = (code, px, py, pz, a, b) => {
    let s;
    if (code === 0) {
      s = n; const j = n * 3;
      pos[j] = px + ecart(0); pos[j + 1] = py + ecart(1); pos[j + 2] = pz + ecart(2);
      for (let k = 0; k < no; k++) { const L = listes[k]; L[n] = (a < 0 ? 0 : (L[a] + L[b]) >> 1) + u8[oOct + k * nv + n]; }
      n++;
    } else if (code === 15) {
      const p = oClairs + iC++;
      s = n - (u8[p] | (u8[p + nc] << 8) | (u8[p + 2 * nc] << 16) | (u8[p + 3 * nc] << 24));
    } else return ds[(iS - code) & (NS - 1)];   // déjà dans la file : il y garde sa place
    ds[iS++ & (NS - 1)] = s;
    return s;
  };
  // fait de la place pour k côtés devant les r premiers
  const decaler = (r, k) => { for (let i = Math.min(r, NC - k) - 1; i >= 0; i--) { ca[i + k] = ca[i]; cb[i + k] = cb[i]; co[i + k] = co[i]; } };
  const debuts = m.parts ? new Set(m.parts.map((p) => p[3])) : null;   // les files repartent de zéro à chaque partie
  for (let t = 0; t < nt; t++) {
    if (debuts?.has(t)) { nCotes = 0; iS = 0; }
    const code = u8[oCodes + t], r = code >> 4, j = t * 3;
    if (r === 15) {
      for (let i = 0; i < 3; i++) {
        const d = n - 1, q = d * 3;
        idx[j + i] = d < 0 ? sommet(u8[oLibres + iL++], 0, 0, 0, -1, -1) : sommet(u8[oLibres + iL++], pos[q], pos[q + 1], pos[q + 2], d, d);
      }
      const a = idx[j], b = idx[j + 1], c = idx[j + 2];
      decaler(nCotes, 3); nCotes = Math.min(NC, nCotes + 3);
      ca[0] = a; cb[0] = b; co[0] = c; ca[1] = b; cb[1] = c; co[1] = a; ca[2] = c; cb[2] = a; co[2] = b;
    } else {
      const a = ca[r], b = cb[r], A = a * 3, B = b * 3, O = co[r] * 3;
      const c = sommet(code & 15, pos[A] + pos[B] - pos[O], pos[A + 1] + pos[B + 1] - pos[O + 1], pos[A + 2] + pos[B + 2] - pos[O + 2], a, b);
      idx[j] = b; idx[j + 1] = a; idx[j + 2] = c;
      for (let i = r; i < nCotes - 1; i++) { ca[i] = ca[i + 1]; cb[i] = cb[i + 1]; co[i] = co[i + 1]; }
      nCotes--;
      decaler(nCotes, 2); nCotes = Math.min(NC, nCotes + 2);
      ca[0] = a; cb[0] = c; co[0] = b; ca[1] = c; cb[1] = b; co[1] = a;
    }
  }
  if (n !== nv) throw new Error('modèle abîmé');
  m.pos = pos; m.idx = idx;
  (m.o || []).forEach((k, i) => { m[k] = listes[i]; });
  return oOct + no * nv;
}
// Liste d'un octet par sommet : déjà décodée, ou encore en base64
export function octets(v) {
  if (typeof v !== 'string') return v;
  const s = atob(v), t = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) t[i] = s.charCodeAt(i);
  return t;
}

function decoder(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'ATL2') throw new Error('format de modèle inconnu');
  const L = dv.getUint32(4, true);
  const tete = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + L)));
  let o = 8 + L;
  for (const m of Object.values(tete.meshes)) {
    if (m.r) { o = ranges(u8, o, m); continue; }
    const pos = new Int16Array(m.nv * 3);   // Int16Array : 0xffff écrit -1, comme à l'encodage
    for (let a = 0; a < 3; a++) o = plan16(u8, o, m.nv, pos, 3, a);
    let idx;
    if (m.i32) { idx = new Uint32Array(m.ni); o = plan32(u8, o, m.ni, idx); }
    else { idx = new Uint16Array(m.ni); o = plan16(u8, o, m.ni, idx, 1, 0); }
    m.pos = pos; m.idx = idx;
  }
  if (o !== u8.length) throw new Error('modèle tronqué');
  return tete;
}

// progres(f) est appelé avec la part téléchargée (0 à 1), si on la connaît.
export function chargerMaillages(url, progres = () => {}) {
  if (!cache.has(url)) {
    const p = (async () => {
      const avance = amorce[url]; delete amorce[url];
      const res = (await avance?.catch(() => null)) || await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      // Le .bin est déjà compressé : la taille annoncée est (en général) la vraie taille à télécharger.
      const total = +res.headers.get('content-length') || 1000000;
      const reader = res.body.getReader(); const morceaux = []; let recu = 0;
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        morceaux.push(value); recu += value.length;
        progres(Math.min(1, recu / total));
      }
      progres(1);
      return decoder(await degonfler(new Uint8Array(await new Blob(morceaux).arrayBuffer())));
    })();
    p.catch(() => cache.delete(url));   // nouvel essai au prochain affichage
    cache.set(url, p);
  } else progres(1);
  return cache.get(url);
}
