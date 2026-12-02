// Squelette : résumé du cours CM 1 (ostéologie) et du genou du CM 5 (arthrologie).
// Les os sont regroupés par région : 33 pièces au lieu de 206 os, plus ménisques et ligaments du genou (Z-Anatomy).

export const GROUPES = [
  { id: 'tete', nom: 'Tête osseuse' },
  { id: 'rachis', nom: 'Colonne vertébrale' },
  { id: 'thorax', nom: 'Squelette du thorax' },
  { id: 'msd', nom: 'Membre supérieur droit' },
  { id: 'msg', nom: 'Membre supérieur gauche' },
  { id: 'mid', nom: 'Membre inférieur droit' },
  { id: 'mig', nom: 'Membre inférieur gauche' },
];

export const ABSENTS = ['Osselets de l’oreille', 'Capsule et ligaments des autres articulations'];

const OS_LONG = 'Os long : une dimension plus grande que les deux autres. Épiphyses (surface articulaire en cartilage), métaphyses (cartilage de croissance), diaphyse en os compact autour de la cavité médullaire, le tout entouré du périoste.';
const COMPACT = 'Os compact (cortical) : 80 % de la masse du squelette, densité 1,85 g/cm³, renouvelé à 2,5 % par an. Os spongieux (trabéculaire) : 20 % de la masse, 0,3 g/cm³, renouvelé à 10-50 % par an.';
const GENOU = 'Genou : 2 articulations, fémoro-tibiale (2 condyles) et fémoro-patellaire (trochlée), mono-axiale. 2 ménisques, capsule lâche, 2 ligaments collatéraux et 2 ligaments croisés (LCA antéro-latéral et horizontal, LCP postéro-médial et vertical) qui empêchent le tiroir du tibia.';

const IVOIRE = { tete: '#eadcc2', rachis: '#e2cfae', thorax: '#efe4cf', ms: '#e7dcc6', mi: '#e0d2b8', menisque: '#8fb8c9', ligament: '#c9a35f' };

export const ORGANES = {
  crane: {
    nom: 'Crâne et face', groupe: 'tete', couleur: IVOIRE.tete, role: 'Protège l’encéphale',
    accroche: 'La tête osseuse surmonte la colonne vertébrale. Le crâne protège l’encéphale, la face forme la charpente du visage.',
    fiches: [
      ['Os du crâne', 'Frontal, ethmoïde, sphénoïde, occipital, pariétaux et temporaux.'],
      ['Os de la face', 'Maxillaires, palatins, zygomatiques, nasaux, lacrymaux, cornets nasaux inférieurs, vomer (et mandibule).'],
      ['Rôle du crâne', 'Protège l’encéphale, loge les organes de l’audition et de l’équilibre, sert d’insertion aux muscles de la tête.'],
      ['Rôle de la face', 'Passage de l’air et de la nourriture, loge les organes de la vue, du goût et de l’odorat, porte les dents et les muscles de l’expression et de la mastication.'],
      ['Type d’os', 'La voûte du crâne est faite d’os plats : deux lames d’os compact autour du diploé (moelle hématopoïétique).'],
    ],
    retenir: 'Crâne = protection, face = passages et organes des sens.',
  },
  mandibule: {
    nom: 'Mandibule', groupe: 'tete', couleur: '#e6d6b9', role: 'Mastication',
    accroche: 'Seul os mobile de la tête, elle porte les dents du bas.',
    fiches: [
      ['Région', 'Os de la face.'],
      ['Rôle', 'Support des dents inférieures et insertion des muscles de la mastication.'],
    ],
    retenir: 'C’est le seul os de la tête relié au crâne par une vraie articulation mobile.',
  },
  cervical: {
    nom: 'Vertèbres cervicales', groupe: 'rachis', couleur: IVOIRE.rachis, role: 'Porte la tête',
    accroche: '7 vertèbres, de l’atlas (C1) et l’axis (C2) jusqu’à C7.',
    fiches: [
      ['Nombre', '7 vertèbres cervicales.'],
      ['Courbure', 'Lordose cervicale (concave en arrière).'],
      ['Type d’os', 'Les vertèbres sont des os irréguliers, riches en os spongieux.'],
    ],
    retenir: 'Colonne : 7 cervicales, 12 thoraciques, 5 lombales, sacrum (5) et coccyx (4-5).',
  },
  thoracique: {
    nom: 'Vertèbres thoraciques', groupe: 'rachis', couleur: '#dccaa7', role: 'Portent les côtes',
    accroche: '12 vertèbres, chacune articulée avec une paire de côtes.',
    fiches: [
      ['Nombre', '12 vertèbres thoraciques (T1 à T12).'],
      ['Courbure', 'Cyphose thoracique (convexe en arrière), une courbure primitive.'],
      ['Repères', 'La carina est en regard de T4, l’œsophage descend jusqu’à T11.'],
    ],
    retenir: 'Une courbure latérale anormale de la colonne s’appelle une scoliose.',
  },
  lombal: {
    nom: 'Vertèbres lombales', groupe: 'rachis', couleur: '#e2cfae', role: 'Supportent le tronc',
    accroche: '5 grosses vertèbres qui portent le poids du haut du corps.',
    fiches: [
      ['Nombre', '5 vertèbres lombales (L1 à L5).'],
      ['Courbure', 'Lordose lombale (concave en arrière).'],
      ['Os spongieux', 'Leur corps est fait d’os trabéculaire, très poreux, donc très sensible à l’âge et à l’ostéoporose.'],
    ],
    retenir: 'Plus on descend, plus les vertèbres sont grosses : elles portent plus de poids.',
  },
  sacrum: {
    nom: 'Sacrum et coccyx', groupe: 'rachis', couleur: '#d9c6a2', role: 'Relie la colonne au bassin',
    accroche: 'Os triangulaire fait de 5 vertèbres soudées, coincé entre les deux os coxaux, prolongé en bas par le coccyx.',
    fiches: [
      ['Constitution', '5 vertèbres sacrées soudées. Le coccyx (4-5 vertèbres) le prolonge en bas.'],
      ['Coccyx', '4 à 5 petites vertèbres coccygiennes soudées : vestige de la queue. Il donne attache au muscle coccygien et au releveur de l’anus.'],
      ['Rapports', 'Le rectum est posé devant lui.'],
    ],
    retenir: 'Sacrum et os coxaux forment ensemble le bassin.',
    note: 'Dans BodyParts3D, sacrum et coccyx forment un seul maillage : la limite entre les deux est placée à l’apex du sacrum.',
  },
  sternum: {
    nom: 'Sternum', groupe: 'thorax', couleur: IVOIRE.thorax, role: 'Ferme le thorax en avant',
    accroche: 'Os plat médian du thorax, sur lequel s’attachent les côtes vraies.',
    fiches: [
      ['Constitution', '3 parties : manubrium, corps, processus xiphoïde. L’angle sternal (de Louis) est entre le manubrium et le corps.'],
      ['Type d’os', 'Os plat : une dimension plus petite que les deux autres.'],
    ],
    retenir: 'L’angle de Louis, palpable, est en face de la 2e côte : il sert à compter les côtes.',
  },
  cotes_d: {
    nom: 'Côtes droites', groupe: 'thorax', couleur: '#ece0c8', role: 'Protègent cœur et poumons',
    accroche: '12 côtes droites avec leurs cartilages costaux.',
    fiches: [
      ['Classement', '7 côtes sternales (vraies), 3 asternales (rejoignent le cartilage du dessus), 2 flottantes.'],
      ['Type d’os', 'Os plats.'],
      ['Rôle', 'Protection des viscères, insertion des muscles intercostaux (respiration).'],
    ],
    retenir: '7 vraies, 3 fausses, 2 flottantes.',
  },
};

// Pièces paires : même contenu à droite et à gauche
const PAIRES = {
  clavicule: ['Clavicule', 'ms', 'Relie le bras au tronc', 'Os long en S, à l’avant de la ceinture scapulaire.',
    [['Région', 'Ceinture scapulaire, avec la scapula.'], ['Rapports', 'Entre le manubrium du sternum et la scapula.']],
    'La ceinture scapulaire (clavicule + scapula) attache le membre supérieur au tronc.'],
  scapula: ['Scapula (omoplate)', 'ms', 'Ceinture scapulaire', 'Os plat triangulaire plaqué contre l’arrière du thorax.',
    [['Région', 'Ceinture scapulaire.'], ['Type d’os', 'Os plat.'], ['Rapports', 'Derrière les côtes, articulée avec la clavicule et l’humérus.']],
    'La scapula glisse sur le thorax : c’est ce qui donne autant de liberté à l’épaule.'],
  humerus: ['Humérus', 'ms', 'Squelette du bras', 'Os long du bras, de l’épaule au coude.',
    [['Région', 'Bras.'], ['Structure', OS_LONG]],
    'Un seul os dans le bras, deux dans l’avant-bras.'],
  radius: ['Radius', 'ms', 'Avant-bras, côté pouce', 'Os long latéral de l’avant-bras.',
    [['Région', 'Avant-bras, avec l’ulna.'], ['Position', 'Du côté du pouce.']],
    'Radius = côté pouce, ulna = côté petit doigt.'],
  ulna: ['Ulna (cubitus)', 'ms', 'Avant-bras, côté auriculaire', 'Os long médial de l’avant-bras.',
    [['Région', 'Avant-bras, avec le radius.'], ['Position', 'Du côté du petit doigt, forme la pointe du coude.']],
    'Ancien nom : cubitus.'],
  main: ['Main', 'ms', 'Préhension', 'Carpe, métacarpiens et phalanges : 27 os.',
    [['Constitution', 'Carpe (8 os courts du poignet), 5 métacarpiens, phalanges des doigts.'], ['Os courts', 'Les os du carpe ont trois dimensions à peu près égales.']],
    'Les os du carpe sont l’exemple type des os courts.'],
  coxal: ['Os coxal', 'mi', 'Ceinture pelvienne', 'Os plat du bassin, qui relie la jambe au sacrum.',
    [['Région', 'Ceinture pelvienne.'], ['Type d’os', 'Os plat.']],
    'Le centre de gravité du corps se trouve dans le bassin.'],
  femur: ['Fémur', 'mi', 'Squelette de la cuisse', 'Plus long os du corps, de la hanche au genou.',
    [['Région', 'Cuisse.'], ['Structure', OS_LONG], ['Tissu osseux', COMPACT], ['Genou', GENOU]],
    'Il porte l’axe mécanique du membre inférieur.'],
  patella: ['Patella (rotule)', 'mi', 'Genou', 'Petit os devant le genou, glissé dans le tendon du quadriceps.',
    [['Articulation', 'Fémoro-patellaire : la patella glisse dans la trochlée du fémur.'], ['Genou', GENOU]],
    'Ancien nom : rotule.'],
  tibia: ['Tibia', 'mi', 'Porte le poids de la jambe', 'Os long médial de la jambe, sous la peau du tibia.',
    [['Région', 'Jambe, avec la fibula.'], ['Structure', OS_LONG], ['Genou', GENOU]],
    'Le tibia porte le poids, la fibula stabilise la cheville.'],
  menisques: ['Ménisques', 'menisque', 'Amortissent le genou', '2 fibrocartilages en croissant posés sur le plateau tibial.',
    [['Forme', 'Ménisque médial en C ouvert, ménisque latéral en O presque fermé. Ils rendent les condyles fémoraux et le plateau tibial plus concordants.'], ['Rôle', 'Amortissent les chocs et répartissent la pression dans l’articulation fémoro-tibiale.'], ['Genou', GENOU]],
    'Médial = C, latéral = O.'],
  ligaments: ['Ligaments du genou', 'ligament', 'Stabilisent le genou', '2 ligaments croisés au centre, 2 ligaments collatéraux sur les côtés.',
    [['Croisés', 'LCA : antéro-latéral et horizontal, il empêche le tibia de partir en avant (tiroir antérieur). LCP : postéro-médial et vertical, il empêche le tiroir postérieur.'], ['Collatéraux', 'Collatéral tibial (médial, avec une partie superficielle et une profonde) et collatéral fibulaire (latéral) : ils empêchent le genou de bâiller sur les côtés.'], ['Genou', GENOU]],
    'LCA = Antérieur, s’insère en Avant sur le tibia.'],
  fibula: ['Fibula (péroné)', 'mi', 'Stabilise la cheville', 'Os long et fin, latéral, de la jambe.',
    [['Région', 'Jambe, avec le tibia.'], ['Rôle', 'Les articulations tibio-fibulaires rendent le squelette de la jambe solidaire et stabilisent la cheville.']],
    'Ancien nom : péroné.'],
  pied: ['Pied', 'mi', 'Appui au sol', 'Tarse, métatarsiens et phalanges : 26 os.',
    [['Constitution', 'Tarse (talus, calcanéus, naviculaire, cunéiformes, cuboïde), 5 métatarsiens, phalanges.'], ['Statique', 'Les arches plantaires répartissent le poids sur le sol.']],
    'Les os du tarse sont des os courts, comme ceux du carpe.'],
};
const ORDRE_MS = ['clavicule', 'scapula', 'humerus', 'radius', 'ulna', 'main'];
for (const [cote, nomCote, s] of [['d', 'droit', -1], ['g', 'gauche', 1]]) {
  if (cote === 'g') ORGANES.cotes_g = { ...ORGANES.cotes_d, nom: 'Côtes gauches', couleur: '#e8dcc2', accroche: '12 côtes gauches avec leurs cartilages costaux.' };
  for (const [id, [nom, reg, role, accroche, fiches, retenir]] of Object.entries(PAIRES)) {
    const fem = ['clavicule', 'scapula', 'ulna', 'main', 'patella', 'fibula'].includes(id), pl = ['menisques', 'ligaments'].includes(id);
    ORGANES[`${id}_${cote}`] = {
      nom: pl ? `${nom} (${nomCote})` : `${nom} ${fem ? (cote === 'd' ? 'droite' : 'gauche') : nomCote}`,
      groupe: (ORDRE_MS.includes(id) ? 'ms' : 'mi') + cote, couleur: IVOIRE[reg], role, accroche, fiches, retenir,
    };
  }
}

// Bassin féminin (bouton Homme / Femme) : os coxaux et sacrum déformés à partir du bassin masculin de BodyParts3D
const BASSIN_F = ['Bassin féminin', 'Plus large et plus évasé, moins haut. Détroit supérieur arrondi (ovale transversal), arcade pubienne ouverte (environ 90° contre 60° chez l’homme), tubérosités ischiatiques écartées, sacrum plus large et plus court. Il est adapté à l’accouchement.'];
const NOTE_F = 'Bassin féminin obtenu en déformant le bassin masculin de BodyParts3D (proportions classiques) : ce n’est pas le scan d’une vraie femme.';
for (const k of ['coxal_d', 'coxal_g', 'sacrum']) {
  const o = ORGANES[k]; o.sexe = 'h';
  ORGANES[`${k}_f`] = { ...o, sexe: 'f', fiches: [...o.fiches, BASSIN_F], note: o.note ? `${o.note} ${NOTE_F}` : NOTE_F };
  o.fiches = [...o.fiches, ['Bassin masculin', 'Plus étroit et plus haut, détroit supérieur en cœur de carte à jouer, arcade pubienne fermée (environ 60°). Le bouton Femme montre le bassin féminin.']];
}
// remet chaque pièce féminine juste après sa version masculine dans la liste
for (const [k, o] of Object.entries(ORGANES)) { if (k.endsWith('_f')) continue; delete ORGANES[k]; ORGANES[k] = o; if (ORGANES[`${k}_f`]) { const f = ORGANES[`${k}_f`]; delete ORGANES[`${k}_f`]; ORGANES[`${k}_f`] = f; } }

const COTE = {
  clavicule: [0.42, 0.12, 0.1], scapula: [0.5, 0, -0.15], humerus: [0.6, 0.02, 0], radius: [0.74, -0.08, 0.05],
  ulna: [0.6, -0.1, 0], main: [0.66, -0.2, 0.05], cotes: [0.3, 0, 0], coxal: [0.25, 0, 0], femur: [0.25, -0.08, 0],
  patella: [0.25, -0.15, 0.2], menisques: [0.12, -0.15, 0.35], ligaments: [0.4, -0.15, 0.3], tibia: [0.25, -0.22, 0], fibula: [0.38, -0.22, 0], pied: [0.25, -0.32, 0.05],
};
export const ECLATE = {
  crane: [0, 0.3, 0], mandibule: [0, 0.18, 0.15], cervical: [0, 0.12, 0], thoracique: [0, 0.02, -0.1],
  sternum: [0.19, 0.02, 0.2], lombal: [0, -0.08, 0], sacrum: [0, -0.18, 0],
};
for (const [k, [x, y, z]] of Object.entries(COTE)) { ECLATE[`${k}_d`] = [-x, y, z]; ECLATE[`${k}_g`] = [x, y, z]; }
for (const k of ['coxal_d', 'coxal_g', 'sacrum']) ECLATE[`${k}_f`] = ECLATE[k];
