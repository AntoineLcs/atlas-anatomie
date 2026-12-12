// Chargement des modèles 3D d'une section (data/<section>.bin, fait par outils/binaire.py à partir du .json).
// Partagé par l'atlas (app.js) et l'Espace Étude (vue3d.js) : chaque fichier est téléchargé et décodé une seule fois.
// Renvoie { center, scale, meshes: { id: { pos: Int16Array (x, y, z), idx: Uint16Array | Uint32Array, parts, … } } }.
const cache = new Map();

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

function decoder(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'ATL1') throw new Error('format de modèle inconnu');
  const L = dv.getUint32(4, true);
  const tete = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + L)));
  let o = 8 + L;
  for (const m of Object.values(tete.meshes)) {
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
      const res = await fetch(url);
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
