// ---------- Site dev : ce qui change par rapport au vrai site (bouton « développement » à côté du titre)
// Chargé seulement dans la version de développement. La liste est data/nouveautes.json, à compléter à chaque changement
// visible fait sur dev. Le vrai site publie le même fichier : ce qui y figure déjà est retiré de la liste, qui se vide donc
// toute seule quand dev passe sur main.
import { SYSTEMES, SITE_DEV } from '../systemes.js?v=a9dafd044e';
import { $, esc } from './commun.js?v=185a93bec2';

const TYPES = [['modeles', 'Modèles 3D'], ['contenu', 'Contenu du cours corrigé'], ['etude', 'Espace Étude'], ['affichage', 'Affichage et gestes'], ['vitesse', 'Vitesse']];
const VRAI = '../';   // le site dev est publié dans le dossier dev/ du vrai site
const ONGLETS = { cours: 'Cours', quiz: 'Quiz', examen: 'Examen blanc', fiches: 'Fiches' };
const nom = (h) => (h.startsWith('etude/') ? ONGLETS[h.slice(6)] : SYSTEMES[h]?.court) || h;

const lire = async (url) => { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw Object.assign(new Error(url), { statut: r.status }); return r.text(); };

// { liste, etat } ; etat : 'ok', 'identique' (rien à montrer), 'nondecrit' (sites différents, liste vide), 'seul' (vrai site pas lu)
async function comparer() {
  const liste = JSON.parse(await lire('data/nouveautes.json?v=7b456027e5'));
  if (!SITE_DEV) return { liste, etat: 'seul' };   // ?dev ailleurs que sur le site en ligne : pas de vrai site à côté
  try {
    const publies = await lire(VRAI + 'data/nouveautes.json?v=7b456027e5').then(JSON.parse, (e) => { if (e.statut === 404) return []; throw e; });
    const deja = new Set(publies.map((n) => n.id)), reste = liste.filter((n) => !deja.has(n.id));
    if (reste.length) return { liste: reste, etat: 'ok' };
    // index.html porte l'empreinte de tous les fichiers (?v=) : deux pages identiques = deux sites identiques
    const [ici, la] = await Promise.all([lire('index.html'), lire(VRAI + 'index.html')]);
    return { liste: [], etat: ici === la ? 'identique' : 'nondecrit' };
  } catch { return { liste, etat: 'seul' }; }
}

function entree(n) {
  const liens = n.sections.map((h) => `<span class="dlien"><a href="#${esc(h)}" data-ici>${esc(nom(h))}</a>${SITE_DEV ? `<a href="${VRAI}#${esc(h)}" target="_blank" rel="noopener">Sur le vrai site</a>` : ''}</span>`).join('');
  return `<li><h4>${esc(n.titre)}</h4>${n.texte ? `<p>${esc(n.texte)}</p>` : ''}
    ${n.avant ? `<dl class="davap"><dt>Vrai site</dt><dd>${esc(n.avant)}</dd><dt>Site dev</dt><dd>${esc(n.apres)}</dd></dl>` : ''}
    <div class="dliens">${liens}</div></li>`;
}

function dessiner({ liste, etat }) {
  const n = liste.length;
  $('diffIntro').textContent = etat === 'identique' ? 'Aucune différence : le vrai site a déjà tout ce qui est ici.'
    : etat === 'nondecrit' ? 'Les deux sites ne sont pas identiques, mais aucune différence n’a encore été décrite ici.'
    : etat === 'seul' ? 'Le vrai site n’a pas pu être lu : cette liste peut contenir des changements déjà publiés.'
    : n > 1 ? `${n} différences entre cette version et le vrai site.` : `${n} différence entre cette version et le vrai site.`;
  $('diffCorps').innerHTML = TYPES.map(([t, titre]) => {
    const L = liste.filter((x) => x.type === t);
    return L.length ? `<section><h3>${titre}<span>${L.length}</span></h3><ul class="dliste">${L.map(entree).join('')}</ul></section>` : '';
  }).join('');
}

export function installer() {
  const fond = $('diffFond'), bouton = $('devTag');
  let resultat = null;
  const fermer = () => { fond.hidden = true; bouton.focus({ preventScroll: true }); };
  async function ouvrir() {
    fond.hidden = false; $('diffCorps').scrollTop = 0; $('diffX').focus();
    if (!resultat) {
      $('diffIntro').textContent = 'Comparaison en cours…'; $('diffCorps').innerHTML = '';
      const essai = resultat = comparer();
      essai.then((r) => { if (r.etat === 'seul' && SITE_DEV) resultat = null; }, () => { resultat = null; });   // échec : on réessaiera à la prochaine ouverture
    }
    try { dessiner(await resultat); } catch { $('diffIntro').textContent = 'La liste des différences n’a pas pu être chargée. Vérifie ta connexion puis réessaie.'; }
  }
  if (SITE_DEV) { $('diffVrai').href = VRAI; $('diffVrai').hidden = false; }
  bouton.hidden = false;
  bouton.addEventListener('click', ouvrir);
  $('diffX').addEventListener('click', fermer);
  fond.addEventListener('click', (e) => { if (e.target === fond || e.target.closest('[data-ici]')) fermer(); });   // un lien vers une section : l'adresse change, on range la fenêtre
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !fond.hidden) { e.stopImmediatePropagation(); fermer(); } }, true);
}
