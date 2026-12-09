// Suivi des révisions, partagé par l'atlas (quiz, examen) et l'espace Étude (etude.js).
// Tout reste sur l'appareil, dans le navigateur (localStorage).
//
// REV : une entrée par pièce (« section.id ») avec une boîte de 0 à 4 (répétition espacée) :
//   bonne réponse = boîte suivante, erreur = retour en boîte 0 ; boîte 3 ou plus = maîtrisée.
// ERR : les erreurs à revoir (« section.id ») : nombre d'erreurs, date, type de la dernière question ratée,
//   dernière mauvaise réponse et bonnes réponses d'affilée depuis. Une erreur sort de la liste après 2 bonnes réponses de suite.
export const REV_KEY = 'atlas-revision', ERR_KEY = 'atlas-erreurs';
export const MAITRISE = 3, POIDS = [9, 5, 2.5, 1, 0.5], POIDS_NEUF = 6, ERR_SORTIE = 2;

const lire = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch { return {}; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } };

export const REV = lire(REV_KEY);
export const ERR = lire(ERR_KEY);
export const saveRev = () => ecrire(REV_KEY, REV);
export const saveErr = () => ecrire(ERR_KEY, ERR);

export const revEtat = (k) => { const r = REV[k]; return !r ? '' : r.b >= MAITRISE ? 'ok' : r.b === 0 ? 'ko' : 'mid'; };
export const revPoids = (k) => { const r = REV[k]; return r ? POIDS[r.b] : POIDS_NEUF; };

// Une réponse : met à jour la boîte de la pièce et, si demandé, la liste des erreurs.
// info : { type, rep } (type de question, réponse donnée) pour la liste des erreurs.
export function noter(k, ok, info = null) {
  const r = REV[k] || (REV[k] = { b: 0, n: 0, ok: 0 });
  r.n++; if (ok) r.ok++;
  r.b = ok ? Math.min(4, r.b + 1) : 0; r.t = Date.now();
  saveRev();
  if (info) {
    const e = ERR[k];
    if (!ok) ERR[k] = { n: (e?.n || 0) + 1, t: Date.now(), type: info.type || '', rep: info.rep ?? null, suite: 0 };
    else if (e && ++e.suite >= ERR_SORTIE) delete ERR[k];
    saveErr();
  }
}
export function retirerErreur(k) { delete ERR[k]; saveErr(); }
