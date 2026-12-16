// Sections de l'atlas : un système à la fois, pour ne pas tout afficher d'un coup.
import * as digestif from './organes.js?v=7da25792fb';
import * as respiratoire from './respiratoire.js?v=cb625fd0f2';
import * as squelette from './squelette.js?v=a1c50f4f40';
import * as coeur from './coeur.js?v=e88e1c9fc9';
import * as endocrine from './endocrine.js?v=6c5f4230cf';
import * as muscles from './muscles.js?v=491409d54d';
import * as articulations from './articulations.js?v=3fcac74e25';
import * as lymphatique from './lymphatique.js?v=749c574848';
import * as oreille from './oreille.js?v=c37d977561';
import * as tissus from './tissus.js?v=4becd27caa';
import * as urinaire from './urinaire.js?v=3f345e1ff4';
import * as reproducteur from './reproducteur.js?v=ca9ead33d1';
import * as peau from './peau.js?v=3050a49e50';

export const SYSTEMES = {
  digestif: {
    couleur: '#c98a5a',
    court: 'Digestif', nom: 'Appareil digestif', data: 'data/digestif.bin?v=d3b428dd0d', cours: 'CM 8 et CM 10',
    titre: 'Explore le tube digestif',
    cadre: { h: 2.1, w: 0.9, he: 0.75, we: 1.4 },
    ...digestif,
  },
  respiratoire: {
    couleur: '#d98c95',
    court: 'Respiratoire', nom: 'Appareil respiratoire', data: 'data/respiratoire.bin?v=9664f28537', cours: 'CM 3 et CM 2.2',
    titre: 'Explore les voies respiratoires',
    cadre: { h: 2.3, w: 1.0, he: 1.9, we: 2.0, dy: 0.8 },   // h : hauteur réelle tête + poumons (2.0 coupait la tête et la base des poumons)
    ...respiratoire,
  },
  squelette: {
    couleur: '#d8cdb6',
    court: 'Squelette', nom: 'Squelette', data: 'data/squelette.bin?v=21ed7365c2', cours: 'CM 1 et CM 5',
    titre: 'Explore le squelette',
    cadre: { h: 2.05, w: 0.85, he: 0.85, we: 1.45, dy: 0.08 },
    ...squelette,
  },
  articulations: {
    couleur: '#c9a35f',
    court: 'Articulations', nom: 'Articulations', data: 'data/articulations.bin?v=4ac25823b1', cours: 'CM 5',
    titre: 'Explore les articulations',
    cadre: { h: 2.05, w: 0.85, he: 0.85, we: 1.45, dy: 0.08 },
    zoomMax: 5, pzMax: 3,   // capsules et ligaments petits : on zoome plus fort
    ...articulations,
  },
  coeur: {
    couleur: '#b9524e',
    court: 'Cœur', nom: 'Cœur et vaisseaux', battement: true, data: 'data/coeur.bin?v=04727282bf', cours: 'CM 7 et CM 9',
    titre: 'Explore le cœur et les vaisseaux',
    cadre: { h: 2.05, w: 0.9, he: 0.4, we: 2.3, dy: 0 },
    ...coeur,
  },
  lymphatique: {
    couleur: '#7fb07a',
    court: 'Lymphatique', nom: 'Système lymphatique', data: 'data/lymphatique.bin?v=fcffb7a0b2', cours: 'CM 9',
    titre: 'Explore le système lymphatique',
    cadre: { h: 2.05, w: 0.85, he: 0.55, we: 1.2, dy: 0 },
    zoomMax: 4,
    ...lymphatique,
  },
  oreille: {
    couleur: '#c77d6a',
    court: 'Oreille', nom: 'Oreille', data: 'data/oreille.bin?v=a6030f57eb', cours: 'CM 1 + hors cours',
    titre: 'Explore l’oreille',
    cadre: { h: 2.05, w: 0.9, he: 0.6, we: 1.4, dy: 0 },
    zoomMax: 4, pzMax: 3,   // osselets minuscules
    ...oreille,
  },
  urinaire: {
    couleur: '#d8b25f',
    court: 'Urinaire', nom: 'Appareil urinaire', data: 'data/urinaire.bin?v=5288c855fe', cours: 'CM 11',
    titre: 'Explore l’appareil urinaire',
    cadre: { h: 2.05, w: 0.8, he: 0.4, we: 1.2, dy: 0 },
    zoomMax: 4,
    zooms: { nephron: 'Néphron', corpuscule: 'Glomérule', filtration: 'Barrière de filtration' },   // vues agrandies (clé : nom court), en tête de la liste (app.js, blocZooms)
    ...urinaire,
  },
  reproducteur: {
    couleur: '#d98fa8',
    court: 'Reproducteur', nom: 'Appareil reproducteur', data: 'data/reproducteur.bin?v=7bc76625f7', cours: 'CM 11',
    titre: 'Explore l’appareil reproducteur',
    cadre: { h: 1.2, w: 2.1, he: 0.4, we: 0.6, dy: 0 },
    zoomMax: 5, pzMax: 3,   // petites pièces (glandes bulbo-urétrales, follicules)
    zooms: { coupe_testicule: 'Testicule (coupe)', spermatozoide: 'Spermatozoïde', coupe_uterus: 'Utérus et ovaire (coupe)' },
    ...reproducteur,
  },
  endocrine: {
    couleur: '#d06d8f',
    court: 'Endocrine', nom: 'Système endocrinien', data: 'data/endocrine.bin?v=8c2f40d803', cours: 'CM 4',
    titre: 'Explore les glandes endocrines',
    cadre: { h: 2.05, w: 0.7, he: 0.1, we: 0.75, dy: 0 },
    zoomMax: 4, pzMax: 3,   // glandes minuscules : on zoome plus fort et on les grossit dans le bac du puzzle
    ...endocrine,
  },
  tissus: {
    couleur: '#b06a9e', horsCorps: true,   // échelle microscopique : pas dans le corps entier
    court: 'Tissus', nom: 'Tissus (histologie)', data: 'data/tissus.bin?v=7aef84d699', cours: 'CM 2.1 et CM 2.2',
    titre: 'Explore les tissus',
    cadre: { h: 1.8, w: 2.2, he: 0.45, we: 0.5, dy: 0 },
    zoomMax: 4,
    ...tissus,
  },
  peau: {
    couleur: '#e2a08a', horsCorps: true,   // bloc de peau agrandi : pas dans le corps entier
    court: 'Peau', nom: 'Peau (système tégumentaire)', data: 'data/peau.bin?v=1538673201', cours: 'CM 12',
    titre: 'Explore la peau',
    cadre: { h: 1.6, w: 2.2, he: 0.45, we: 0.5, dy: 0 },
    zoomMax: 4,
    zooms: { epiderme_cellules: 'Épiderme (cellules)', coupe_poil: 'Poil (coupe)', ongle: 'Ongle (coupe)' },
    ...peau,
  },
  muscles: {
    couleur: '#a8413f',
    court: 'Muscles', nom: 'Muscles', data: 'data/muscles.bin?v=c7e26dcdd0', cours: 'CM 6',
    titre: 'Explore les muscles',
    cadre: { h: 2.05, w: 0.85, he: 0.4, we: 1.45, dy: 0 },
    ...muscles,
  },
  // Corps entier : réunit toutes les sections dans le repère du squelette. Calques par système, voir app.js (loadComposite).
  corps: {
    court: 'Corps entier', nom: 'Corps entier', composite: true, cours: 'CM 1 à CM 11',
    titre: 'Explore le corps entier',
    cadre: { h: 2.05, w: 0.85, he: 0.55, we: 0.7, dy: 0 },
    zoomMax: 5,
    repereGlobal: 'squelette',
    masques: ['muscles', 'articulations', 'lymphatique', 'oreille'],    // affichés à la demande, sinon ils cachent tout
    doublons: ['respiratoire.bouche', 'respiratoire.pharynx', 'endocrine.pancreas', 'endocrine.duodenum', 'endocrine.reins', 'urinaire.nephron', 'urinaire.corpuscule', 'urinaire.filtration', 'endocrine.testicules', 'endocrine.ovaires', 'endocrine.genital_f', 'reproducteur.uretre', 'reproducteur.coupe_testicule', 'reproducteur.spermatozoide', 'reproducteur.coupe_uterus', 'reproducteur.lig_large', 'respiratoire.art_pulm', 'respiratoire.veines_pulm', 'muscles.diaphragme', 'lymphatique.rate', 'lymphatique.thymus'],
    GROUPES: [], ORGANES: {}, ABSENTS: [], ECLATE: {},
  },
};
const TOUTES = ['corps', 'tissus', 'digestif', 'respiratoire', 'squelette', 'articulations', 'coeur', 'lymphatique', 'endocrine', 'urinaire', 'reproducteur', 'oreille', 'muscles', 'peau'];
// Sections en cours de vérification : affichées seulement dans la version de développement (adresse avec ?dev).
// Ailleurs, elles restent dans le menu en « bientôt ». Pour en publier une, retire-la de EN_DEV.
const EN_DEV = [];   // urinaire et reproducteur publiés le 9 décembre 2026
// La branche dev est publiée à part, à l'adresse …/atlas-anatomie/dev/ (.github/workflows/publier.yml) :
// sur le site en ligne, l'adresse avec ?dev y mène, pour voir les changements avant qu'ils passent sur le site principal.
const SITE_DEV = typeof location !== 'undefined' && /\/dev\/(index\.html)?$/.test(location.pathname || '');   // (pas de location dans les vérifications sous Node)
if (typeof location !== 'undefined' && !SITE_DEV && (location.hostname || '').endsWith('github.io') && new URLSearchParams(location.search).has('dev')) {
  location.replace(location.pathname.replace(/[^/]*$/, '') + 'dev/' + location.search + location.hash);
}
export const DEV = (() => { try { return SITE_DEV || new URLSearchParams(location.search).has('dev'); } catch { return false; } })();
export const BIENTOT = (DEV ? [] : EN_DEV).map((id) => ({ id, court: SYSTEMES[id].court, cours: SYSTEMES[id].cours, couleur: SYSTEMES[id].couleur }));
for (const { id } of BIENTOT) delete SYSTEMES[id];
export const ORDRE = TOUTES.filter((id) => SYSTEMES[id]);
// Corps entier : on ne cache que les pièces dont le remplaçant est bien affiché
const REMPLACE_PAR = { 'endocrine.testicules': 'reproducteur', 'endocrine.ovaires': 'reproducteur', 'endocrine.genital_f': 'reproducteur' };
SYSTEMES.corps.doublons = SYSTEMES.corps.doublons.filter((d) => SYSTEMES[d.split('.')[0]] && (!REMPLACE_PAR[d] || SYSTEMES[REMPLACE_PAR[d]]));
