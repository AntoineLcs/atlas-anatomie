// Tissus : cours CM 2.1 (histologie, les 4 tissus fondamentaux) et CM 2.2 (technique et colorations).
// Blocs schématiques construits par outils/tissus.py : modèles pédagogiques, pas des scans. Couleurs proches d'une coloration HE.

export const GROUPES = [
  { id: 'epith', nom: 'Épithéliums de revêtement' },
  { id: 'glandes', nom: 'Épithéliums glandulaires' },
  { id: 'muscle', nom: 'Tissus musculaires' },
  { id: 'nerveux', nom: 'Tissu nerveux' },
  { id: 'conj', nom: 'Tissus conjonctifs' },
  { id: 'squel', nom: 'Cartilages et os' },
];

export const ABSENTS = ['Ganglion nerveux', 'Plaque de croissance épiphysaire'];

const EPI = 'Épithélium : couches de cellules étroitement associées par des jonctions, posées sur la membrane basale (collagène et laminine). Pas de vaisseaux. Rôle : protéger et transporter le long de la surface.';
const HE = 'Coloration HE (CM 2.2) : l’hématoxyline colore en bleu-violet ce qui est basophile (ADN : les noyaux), l’éosine colore en rose ce qui est acidophile (protéines : le cytoplasme).';
const MUSC = 'Trois muscles : squelettique (strié, volontaire), cardiaque (strié, involontaire), lisse (non strié, involontaire).';
const CONJ = 'Tissu conjonctif : cellules isolées dans une matrice extracellulaire faite de fibres (le grillage) et de substance fondamentale amorphe. Tous dérivent du mésoderme.';
const CART = 'Cartilage : gel ferme, matrice très hydratée, moins rigide que l’os. Pas de vaisseaux, donc il se répare mal. Les chondrocytes vivent dans des logettes, les chondroplastes.';
const OS = 'Tissu osseux : calcifié, rigide, très vascularisé, il se répare bien. Matrice : 30 à 40 % organique (collagène, glycoprotéines), 60 à 70 % minérale. Ostéoblastes (fabriquent), ostéoclastes (résorbent), ostéocytes (ostéoblastes emmurés dans la matrice).';
const c = { epi: '#efb2c4', gl: '#e7a0b9', mu: '#d65a6e', ne: '#c39ad3', co: '#e2808f', ca: '#b4b0de', os: '#f0c4ae' };

export const ORGANES = {
  ep_pav: {
    nom: 'Épithélium unistratifié pavimenteux', groupe: 'epith', couleur: c.epi, role: 'Une couche de cellules plates',
    accroche: 'Une seule couche de cellules très plates, comme des pavés, avec un noyau aplati.',
    fiches: [['Exemples', 'La couche interne des vaisseaux (endothélium) et du cœur (endocarde).'], ['Épithélium', EPI]],
    retenir: 'Plat et unique : endothélium, endocarde.',
  },
  ep_cub: {
    nom: 'Épithélium unistratifié cubique', groupe: 'epith', couleur: c.epi, role: 'Une couche de cellules cubiques',
    accroche: 'Une seule couche de cellules aussi hautes que larges, avec un noyau rond au centre.',
    fiches: [['Exemples', 'Les canaux excréteurs des glandes exocrines.'], ['Épithélium', EPI]],
    retenir: 'Cubique : canaux des glandes exocrines.',
  },
  ep_cyl: {
    nom: 'Épithélium unistratifié cylindrique', groupe: 'epith', couleur: c.epi, role: 'Une couche de cellules hautes',
    accroche: 'Une seule couche de cellules plus hautes que larges, noyau allongé près de la base.',
    fiches: [['Exemples', 'L’épithélium de l’estomac, des intestins et des bronches.'], ['Intestin', 'Dans le côlon, les entérocytes absorbent l’eau, les électrolytes et les vitamines par leurs microvillosités ; les cellules caliciformes sécrètent du mucus (CM 2.2).'], ['Épithélium', EPI]],
    retenir: 'Cylindrique : estomac, intestins, bronches.',
  },
  ep_pluri_cyl: {
    nom: 'Épithélium pluristratifié cylindrique', groupe: 'epith', couleur: c.epi, role: 'Plusieurs couches, surface haute',
    accroche: 'Plusieurs couches de cellules : rondes à la base, cylindriques en surface.',
    fiches: [['Exemples', 'Épithélium du pharynx et du larynx (cylindrique). La version cubique tapisse les canaux excréteurs des glandes exocrines.'], ['Épithélium', EPI]],
    retenir: 'On nomme un épithélium pluristratifié d’après la forme des cellules de surface.',
  },
  ep_pav_ker: {
    nom: 'Épithélium pluristratifié pavimenteux kératinisé', groupe: 'epith', couleur: c.epi, role: 'La peau',
    accroche: 'Plusieurs couches de cellules ; en surface, des cellules mortes sans noyau remplies de kératine.',
    fiches: [['Exemple', 'La peau (épiderme). Les couches de kératine la rendent imperméable.'], ['Différence', 'Non kératinisé (bouche) : les cellules de surface gardent leur noyau et restent humides.']],
    retenir: 'Kératinisé = peau, cellules de surface mortes et sans noyau.',
  },
  ep_pav_nk: {
    nom: 'Épithélium pluristratifié pavimenteux non kératinisé', groupe: 'epith', couleur: c.epi, role: 'Surfaces humides',
    accroche: 'Plusieurs couches de cellules ; en surface, des cellules plates qui gardent leur noyau.',
    fiches: [['Exemple', 'La cavité buccale, et les autres surfaces humides (œsophage, vagin).'], ['Différence', 'Kératinisé (peau) : les cellules de surface meurent, perdent leur noyau et se remplissent de kératine.']],
    retenir: 'Non kératinisé = bouche, surface humide, noyaux gardés.',
  },
  gl_exo: {
    nom: 'Glande exocrine', groupe: 'glandes', couleur: c.gl, role: 'Sécrète vers l’extérieur',
    accroche: 'L’épithélium s’enfonce dans le tissu sous-jacent : des acinus sécrètent dans une lumière, un canal excréteur rejoint la surface.',
    fiches: [
      ['Structure', 'Cellules sécrétrices autour d’une lumière (le lumen) ; cellules polarisées : noyau au pôle basal, sécrétion au pôle apical ; un canal excréteur relie la glande à la surface.'],
      ['Sécrétion', 'Séreuse (protéique), muqueuse ou lipidique, versée dans le milieu extérieur (tube digestif, peau…).'],
      ['Pancréas', 'Glande mixte : enzymes digestives versées dans le duodénum (exocrine), insuline et glucagon des îlots de Langerhans dans le sang (endocrine).'],
    ],
    retenir: 'Exocrine = un canal excréteur vers l’extérieur.',
  },
  gl_endo: {
    nom: 'Glande endocrine', groupe: 'glandes', couleur: c.gl, role: 'Sécrète des hormones dans le sang',
    accroche: 'Cellules serrées en cordons le long des capillaires sanguins, sans canal excréteur.',
    fiches: [
      ['Structure', 'Pas de canal excréteur ; cellules étroitement associées et non polarisées (sauf la thyroïde) ; contact étroit avec les vaisseaux sanguins.'],
      ['Rôle', 'Elles sécrètent des hormones directement dans la circulation sanguine (voir la section Endocrine, CM 4).'],
    ],
    retenir: 'Endocrine = pas de canal, hormones dans le sang.',
  },
  m_squel: {
    nom: 'Muscle strié squelettique', groupe: 'muscle', couleur: c.mu, role: 'Mouvements volontaires',
    accroche: 'Fibres très longues, groupées en faisceaux, striées, avec de nombreux noyaux en périphérie.',
    fiches: [
      ['Fibres', 'Cellules allongées groupées en faisceaux ; plusieurs noyaux périphériques ; aspect strié dû à l’organisation de l’appareil contractile ; attachées aux os par des tendons.'],
      ['Commande', 'Mouvements puissants du squelette, sous le contrôle du système nerveux volontaire.'],
      ['Types', MUSC],
    ],
    retenir: 'Squelettique : strié, multinucléé, noyaux en périphérie, volontaire.',
  },
  m_card: {
    nom: 'Muscle strié cardiaque', groupe: 'muscle', couleur: c.mu, role: 'Contraction rythmique du cœur',
    accroche: 'Cardiomyocytes ramifiés en réseau, un seul noyau central, reliés par des disques intercalaires.',
    fiches: [
      ['Fibres', 'Cellules allongées organisées en réseau ; un seul noyau central (rarement 2) ; ramifiées et connectées par des disques intercalaires.'],
      ['Commande', 'Contraction rythmique du cœur, sous le contrôle du système nerveux involontaire.'],
      ['Cœur', 'Le myocarde est le parenchyme du cœur ; le stroma comprend le tissu conjonctif, l’endocarde et l’épicarde (CM 2.1).'],
    ],
    retenir: 'Cardiaque : strié, 1 noyau central, disques intercalaires, involontaire.',
  },
  m_lisse: {
    nom: 'Muscle lisse', groupe: 'muscle', couleur: c.mu, role: 'Viscères et vaisseaux',
    accroche: 'Cellules fusiformes non striées, un seul noyau central allongé.',
    fiches: [
      ['Fibres', 'Allongées et fusiformes ; un seul noyau ; organisées en faisceaux (viscères) ou en anneaux (vaisseaux).'],
      ['Rôle', 'Péristaltisme du tube digestif ; règle le diamètre des organes creux comme les vaisseaux. Système nerveux involontaire.'],
      ['Types', MUSC],
    ],
    retenir: 'Lisse : fusiforme, pas de stries, involontaire.',
  },
  neurone: {
    nom: 'Neurone', groupe: 'nerveux', couleur: c.ne, role: 'Transmet l’information',
    accroche: 'Un corps cellulaire avec le noyau, des dendrites qui reçoivent, un axone qui transmet.',
    fiches: [
      ['Morphologie', 'Le corps cellulaire contient le noyau. Les dendrites amènent l’information vers le corps cellulaire (sensitive), l’axone l’emmène vers la périphérie (motrice).'],
      ['SNC', 'Substance grise = corps cellulaires ; substance blanche = prolongements. Cerveau : grise en périphérie, blanche au centre. Moelle épinière : l’inverse.'],
      ['Myéline', 'La gaine de myéline autour de l’axone n’est pas détaillée dans le cours : elle est montrée ici pour situer.'],
    ],
    retenir: 'Dendrites vers le corps cellulaire, axone vers la périphérie.',
  },
  nerf: {
    nom: 'Nerf périphérique', groupe: 'nerveux', couleur: c.ne, role: 'Câble du système nerveux',
    accroche: 'Des faisceaux d’axones, chacun entouré du périnèvre, tous réunis par l’épinèvre.',
    fiches: [
      ['Structure', 'Les nerfs périphériques sont faits de faisceaux de prolongements cytoplasmiques. Chaque faisceau est protégé par le périnèvre ; l’épinèvre unit tous les faisceaux.'],
      ['SNP', 'Système nerveux périphérique = nerfs et ganglions (amas de corps cellulaires hors du SNC).'],
    ],
    retenir: 'Périnèvre autour d’un faisceau, épinèvre autour du nerf.',
  },
  tc_lache: {
    nom: 'Tissu conjonctif lâche', groupe: 'conj', couleur: c.co, role: 'Souple, beaucoup de cellules',
    accroche: 'Beaucoup de cellules, peu de fibres, beaucoup de substance fondamentale : très souple.',
    fiches: [['Exemple', 'Le derme, tissu conjonctif de la peau.'], ['Classification', 'Tissu conjonctif non spécialisé (TCNS) lâche.'], ['Conjonctif', CONJ]],
    retenir: 'Lâche = beaucoup de cellules, peu de fibres, flexible.',
  },
  tc_dense_irr: {
    nom: 'Tissu conjonctif dense irrégulier', groupe: 'conj', couleur: c.co, role: 'Résiste dans tous les sens',
    accroche: 'Peu de cellules, beaucoup de gros faisceaux de collagène orientés en tous sens.',
    fiches: [['Propriétés', 'Peu de cellules, beaucoup de fibres, peu de flexibilité.'], ['Exemple', 'Le périchondre qui entoure le cartilage est un TCNS dense irrégulier.'], ['Conjonctif', CONJ]],
    retenir: 'Dense irrégulier = fibres en tous sens.',
  },
  tc_dense_reg: {
    nom: 'Tissu conjonctif dense régulier', groupe: 'conj', couleur: c.co, role: 'Tendons et ligaments',
    accroche: 'Faisceaux de collagène parallèles, avec des rangées de fibroblastes aplatis entre eux.',
    fiches: [['Propriétés', 'Peu de cellules, beaucoup de fibres alignées : très résistant dans une direction. Formes fasciculaire et lamellaire ; il existe aussi un TCNS dense élastique.'], ['Exemple', 'Tendons et ligaments (anatomie classique).'], ['Conjonctif', CONJ]],
    retenir: 'Dense régulier = fibres parallèles (tendon).',
  },
  adipeux: {
    nom: 'Tissu adipeux', groupe: 'conj', couleur: '#f0d48a', role: 'Stocke la graisse',
    accroche: 'Gros adipocytes remplis d’une goutte de graisse, le noyau repoussé contre la membrane.',
    fiches: [['Propriétés', 'Beaucoup d’adipocytes (stockage de graisse), peu de fibres, beaucoup de flexibilité.'], ['Classification', 'Tissu conjonctif spécialisé (TCS) adipeux.'], ['Cœur', 'La graisse de l’épicarde sert d’amortisseur (CM 2.1).']],
    retenir: 'Adipeux = adipocytes, noyau en périphérie.',
  },
  reticule: {
    nom: 'Tissu conjonctif réticulé', groupe: 'conj', couleur: '#9d6fb0', role: 'Trame des organes lymphoïdes',
    accroche: 'Réseau lâche de fibres et de cellules réticulées étoilées, où circulent des cellules sanguines.',
    fiches: [
      ['Structure', 'Cellules réticulées étoilées ; cellules sanguines qui circulent dans le réseau ; fibres de collagène ; pas de substance fondamentale amorphe.'],
      ['Organes', 'Moelle osseuse, rate, nœuds (ganglions) lymphatiques : voir la section Lymphatique.'],
    ],
    retenir: 'Réticulé = trame de la rate, des nœuds lymphatiques et de la moelle.',
  },
  cart_hyalin: {
    nom: 'Cartilage hyalin', groupe: 'squel', couleur: c.ca, role: 'Articulations, voies respiratoires',
    accroche: 'Chondrocytes en petits groupes dans leurs chondroplastes, matrice riche en collagène et en substance fondamentale.',
    fiches: [
      ['Structure', 'Matrice riche en collagène et en substance fondamentale amorphe ; entouré par le périchondre (dense irrégulier, avec vaisseaux et nerfs).'],
      ['Exemples', 'Plaque de croissance épiphysaire (croissance des os longs), cartilage articulaire (amortisseur), soutien des voies respiratoires (trachée, bronches).'],
      ['Cartilage', CART],
    ],
    retenir: 'Hyalin : le plus courant, articulations et trachée.',
  },
  cart_elast: {
    nom: 'Cartilage élastique', groupe: 'squel', couleur: c.ca, role: 'Pavillon de l’oreille',
    accroche: 'Chondrocytes isolés, matrice riche en fibres élastiques : il plie et reprend sa forme.',
    fiches: [
      ['Structure', 'Chondrocytes dans des chondroplastes, non groupés ; matrice riche en fibres élastiques et en substance fondamentale ; entouré du périchondre.'],
      ['Exemple', 'Le pavillon de l’oreille (voir la section Oreille).'],
      ['Cartilage', CART],
    ],
    retenir: 'Élastique : pavillon de l’oreille.',
  },
  cart_fibreux: {
    nom: 'Cartilage fibreux', groupe: 'squel', couleur: c.ca, role: 'Disques intervertébraux',
    accroche: 'Mélange de cartilage hyalin et de conjonctif dense : rangées de petits chondrocytes entre des faisceaux de collagène.',
    fiches: [
      ['Structure', 'Chondrocytes fins dans des chondroplastes, entre des faisceaux de fibres ; matrice riche en collagène, très résistante ; pas de périchondre.'],
      ['Exemples', 'Disques intervertébraux, ménisques, symphyse pubienne (voir la section Articulations, CM 5).'],
      ['Cartilage', CART],
    ],
    retenir: 'Fibreux : disques intervertébraux, sans périchondre.',
  },
  os_compact: {
    nom: 'Os compact', groupe: 'squel', couleur: c.os, role: 'Paroi des os longs',
    accroche: 'Ostéons : lamelles osseuses en cercles autour d’un canal central (de Havers) qui porte les vaisseaux.',
    fiches: [
      ['Architecture', 'Dans un os long, l’os compact forme la paroi de la diaphyse ; l’os spongieux remplit les épiphyses.'],
      ['Ostéon', 'Lamelles concentriques autour du canal central, ostéocytes logés entre les lamelles (anatomie classique, pour situer).'],
      ['Os', OS],
    ],
    retenir: 'Os compact = ostéons autour d’un canal de Havers.',
  },
  os_spongieux: {
    nom: 'Os spongieux', groupe: 'squel', couleur: c.os, role: 'Intérieur des épiphyses',
    accroche: 'Réseau de travées osseuses, avec la moelle osseuse entre elles.',
    fiches: [
      ['Architecture', 'Il remplit les épiphyses des os longs et l’intérieur des os courts et plats ; la moelle osseuse occupe les espaces.'],
      ['Os', OS],
      ['Coloration', HE],
    ],
    retenir: 'Os spongieux = travées + moelle.',
  },
};

// Écarter : chaque bloc s'éloigne du centre de la planche (mêmes rangées que outils/tissus.py)
const RANGS = [['ep_pav', 'ep_cub', 'ep_cyl', 'ep_pluri_cyl', 'ep_pav_ker', 'ep_pav_nk'], ['gl_exo', 'gl_endo', 'm_squel', 'm_card', 'm_lisse'],
  ['neurone', 'nerf', 'tc_lache', 'tc_dense_irr', 'tc_dense_reg', 'adipeux'], ['reticule', 'cart_hyalin', 'cart_elast', 'cart_fibreux', 'os_compact', 'os_spongieux']];
export const ECLATE = Object.fromEntries(RANGS.flatMap((r, i) => r.map((k, j) => [k, [(j - (r.length - 1) / 2) * 0.09, (1.5 - i) * 0.12, 0.05]])));
