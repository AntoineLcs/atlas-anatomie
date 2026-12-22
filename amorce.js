// Amorce : lance le téléchargement du premier modèle 3D dès l'ouverture de la page, pendant que le code de l'atlas arrive
// (sinon il ne partait qu'une fois tout le code reçu et lu). maillages.js reprend ces téléchargements au vol.
// Adresses : les mêmes que dans systemes.js (les ?v= sont tenus à jour par outils/versions.py). Une section oubliée ici
// marche quand même, elle se charge juste un peu plus tard.
(() => {
  if (window.__amorce) return;                   // le code est arrivé avant : il télécharge lui-même
  const M = {
    digestif: 'data/digestif.bin?v=af31cc4e48', respiratoire: 'data/respiratoire.bin?v=ea0a36a6ff', squelette: 'data/squelette.bin?v=dbe0e2f1b0',
    articulations: 'data/articulations.bin?v=b2e8adf234', coeur: 'data/coeur.bin?v=edc173f908', lymphatique: 'data/lymphatique.bin?v=35ad218d23',
    oreille: 'data/oreille.bin?v=c5c168e222', urinaire: 'data/urinaire.bin?v=84223cebd8', reproducteur: 'data/reproducteur.bin?v=dc973f6a30',
    endocrine: 'data/endocrine.bin?v=6867da1964', tissus: 'data/tissus.bin?v=344fcd864e', peau: 'data/peau.bin?v=6a91f24747', muscles: 'data/muscles.bin?v=7a8e4c027d',
  };
  const h = location.hash.slice(1);
  if (h.startsWith('etude')) return;             // Étude s'ouvre sans modèle 3D
  const url = M[h] || M.squelette;               // corps entier : le squelette d'abord
  const p = fetch(url); p.catch(() => {});       // en cas d'échec, maillages.js réessaie
  window.__amorce = { [url]: p };
})();
