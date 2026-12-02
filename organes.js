// Contenu pédagogique : résumé des cours CM 8 et CM 10 (Appareil digestif).
// Chaque organe : nom, groupe, couleur, rôle, accroche, fiches (Situation, Rapports…), à retenir.
// "note" signale une hypothèse faite sur le modèle 3D.

export const GROUPES = [
  { id: 'tube', nom: 'Tube digestif' },
  { id: 'annexe', nom: 'Glandes annexes' },
  { id: 'repere', nom: 'Repères' },
];

export const ABSENTS = ['Langue, lèvres et palais', 'Pharynx', 'Glandes salivaires', 'Voies biliaires'];

export const ORGANES = {
  bouche: {
    nom: 'Bouche (dents et gencives)', groupe: 'tube', couleur: '#efe6d2', role: 'Entrée du tube digestif : mastication, goût',
    accroche: 'Cavité orale au 1/3 inférieur de la face : les 2 arcades dentaires (28 dents définitives) et leurs gencives.',
    fiches: [
      ['Situation', '1/3 inférieur de la face, sous les cavités nasales, au-dessus de la région hyoïdienne, devant l’oropharynx.'],
      ['Forme', 'Orifice antérieur : fente orale. Orifice postérieur : isthme du gosier. Parois : lèvres (avant), joues (côtés), palais dur et voile (haut), langue et plancher (bas).'],
      ['Constitution', 'Les arcades dentaires séparent le vestibule oral (devant) de la cavité orale proprement dite (derrière). Par demi-arcade : 2 incisives, 1 canine, 2 prémolaires, 2 molaires (dents de sagesse non modélisées).'],
      ['Palais', 'Paroi supérieure de la bouche, entre fosses nasales et cavité orale. Palais osseux en avant, voile et luette en arrière : le voile ferme les choanes pendant la déglutition et la phonation.'],
      ['Langue', 'Pyramide triangulaire sur le plancher oral, divisée par le V lingual (1/3 postérieur fixe, 2/3 antérieurs mobiles). 4 muscles extrinsèques (position) et 4 intrinsèques (forme).'],
    ],
    retenir: 'La digestion commence dans la bouche : mastication (dents) et salive.',
    note: 'seules les dents et les gencives existent dans BodyParts3D. Langue, lèvres, palais et glandes salivaires n’y sont pas.',
  },
  oesophage: {
    nom: 'Œsophage', groupe: 'tube', couleur: '#d98b84', role: 'Conduction',
    accroche: 'Long tube en S de 25 cm qui conduit le bol alimentaire du pharynx à l’estomac.',
    fiches: [
      ['Situation', 'De C7 (pharynx) à T11 (estomac), dans le médiastin postérieur.'],
      ['Rapports', 'Devant la colonne vertébrale, derrière la trachée puis le cœur. Traverse le diaphragme.'],
      ['Configuration', '4 segments : cervical, thoracique, diaphragmatique, abdominal. 4 rétrécissements : cricoïdien, aortique, bronchique, diaphragmatique.'],
      ['Constitution', 'Muqueuse rosée à plis longitudinaux. Musculeuse à 2 couches et 2 sphincters. Péritoine sur le segment abdominal.'],
      ['Vascularisation', 'Aorte, veine azygos et veine porte. Innervation : nerfs vagues G et D.'],
    ],
    retenir: 'Seul son segment abdominal est recouvert de péritoine.',
  },
  estomac: {
    nom: 'Estomac', groupe: 'tube', couleur: '#e39a8f', role: 'Digestion : bol alimentaire → chyme',
    accroche: 'Poche musculaire en J (debout) qui brasse et digère le bol alimentaire pour en faire du chyme.',
    fiches: [
      ['Situation', 'Épigastre et hypochondre gauche.'],
      ['Rapports', 'Sous le diaphragme, à gauche du foie, au-dessus du côlon transverse, devant la rate et la queue du pancréas.'],
      ['Configuration', 'Fundus, corps, antre. 2 faces, 2 bords (grande et petite courbures), 2 extrémités : cardia et pylore. Angle de His entre œsophage et fundus.'],
      ['Constitution', 'Muqueuse rouge à plis sinueux, glandes tubulaires. Musculeuse à 3 couches, 2 sphincters. Péritoine : petit et grand omentum (épiploons).'],
      ['Vascularisation', '2 arcades artérielles (petite et grande courbure), veine porte. Innervation : nerfs vagues.'],
    ],
    retenir: 'C’est le seul segment du tube digestif avec une musculeuse à 3 couches : elle sert au brassage.',
  },
  duodenum: {
    nom: 'Duodénum', groupe: 'tube', couleur: '#eeb08f', role: 'Début de l’intestin grêle',
    accroche: 'Cadre en C qui entoure la tête du pancréas et reçoit la bile et le suc pancréatique.',
    fiches: [
      ['Situation', 'Épigastre et région ombilicale.'],
      ['Rapports', 'Entre le pylore et le jéjunum. Cadre autour de la tête du pancréas, derrière le côlon transverse.'],
      ['Configuration', 'Longueur : 12 travers de doigt. 4 portions (D1 à D4). Du bulbe à l’angle de Treitz. L’ampoule de Vater s’ouvre dans D2.'],
      ['Constitution', 'Muqueuse à valvules conniventes, glandes tubulaires dans la sous-muqueuse, musculeuse à 2 couches, fascia de Treitz.'],
      ['Vascularisation', '2 arcades pancréatico-duodénales, veine porte. Innervation : plexus solaire.'],
    ],
    retenir: 'L’angle de Treitz marque la fin du duodénum et le début du jéjunum.',
  },
  jejunum: {
    nom: 'Jéjunum', groupe: 'tube', couleur: '#f0bda3', role: 'Absorption des nutriments',
    accroche: 'Première partie du jéjuno-iléon (environ 3 m), aux anses repliées sous le grand omentum.',
    fiches: [
      ['Situation', 'Région ombilicale et hypogastre, recouvert par le grand omentum.'],
      ['Rapports', 'Fait suite au duodénum à l’angle de Treitz. Encadré par les segments du côlon.'],
      ['Configuration', 'Le jéjuno-iléon mesure 6 à 8 m. Muqueuse à plis transversaux couverts de villosités.'],
      ['Constitution', 'Muqueuse, sous-muqueuse (plaques de Peyer), musculeuse à 2 couches. Intrapéritonéal, suspendu par le mésentère.'],
      ['Vascularisation', 'Artère mésentérique supérieure (12 à 15 artères jéjuno-iléales), veine porte.'],
    ],
    retenir: 'L’intestin grêle absorbe 90 % des nutriments et de l’eau.',
  },
  ileon: {
    nom: 'Iléon', groupe: 'tube', couleur: '#e6a98f', role: 'Absorption des nutriments',
    accroche: 'Dernière partie de l’intestin grêle, qui se jette dans le caecum par la valvule iléo-caecale.',
    fiches: [
      ['Situation', 'Région ombilicale, hypogastre et fosse iliaque droite.'],
      ['Rapports', 'Entre le jéjunum et le côlon droit. Se termine à la valvule iléo-caecale (de Bauhin).'],
      ['Motricité', 'Segmentation (brassage, 8 fois par minute dans le grêle) puis péristaltisme. Le chyme reste 3 à 5 h dans le grêle.'],
      ['Absorption', 'Glucides en monosaccharides, protéines en acides aminés, lipides en acides gras et glycérol. Les sels biliaires sont réabsorbés dans l’iléon terminal.'],
      ['Vascularisation', 'Artère mésentérique supérieure, veine porte. Innervation : plexus solaire.'],
    ],
    retenir: '90 à 95 % des sels biliaires sont recyclés : iléon → veine porte → foie.',
  },
  colon: {
    nom: 'Côlon', groupe: 'tube', couleur: '#c9a27a', role: 'Absorption des liquides',
    accroche: 'Cadre large et bosselé (1,5 m) qui entoure l’intestin grêle, absorbe l’eau et forme les selles.',
    fiches: [
      ['Situation', 'Présent dans tous les segments de l’abdomen.'],
      ['Rapports', 'Entre l’iléon et le rectum. Encadre l’intestin grêle, sous le foie, l’estomac et la rate.'],
      ['Configuration', '5 segments : caecum, côlon ascendant, transverse, descendant, sigmoïde. Diamètre 6,5 cm. Appendices épiploïques.'],
      ['Constitution', 'Haustrations, 3 bandelettes longitudinales (taenias), 2 mésocôlons.'],
      ['Vascularisation', 'Artères mésentériques supérieure et inférieure (arcade de Riolan), veine porte.'],
    ],
    retenir: 'La flore du côlon produit les vitamines K et B. Le contenu y reste 3 à 10 h.',
    note: 'Le modèle regroupe le caecum et les 4 autres segments en une seule pièce.',
  },
  appendice: {
    nom: 'Appendice vermiforme', groupe: 'tube', couleur: '#d4a983', role: 'Diverticule du caecum',
    accroche: 'Petit tube borgne accroché au caecum, là où les 3 taenias se rejoignent.',
    fiches: [
      ['Situation', 'Fosse iliaque droite. Repère clinique : point de McBurney.'],
      ['Rapports', 'Sur le caecum, près de la valvule iléo-caecale. Position très variable.'],
      ['Constitution', 'Riche en plaques de Peyer (tissu lymphoïde). Suspendu par le méso-appendice.'],
      ['Vascularisation', 'Artère iléo-caeco-appendiculaire.'],
    ],
    retenir: 'Sa position varie beaucoup : la douleur d’une appendicite n’est pas toujours au même endroit.',
  },
  rectum: {
    nom: 'Rectum', groupe: 'tube', couleur: '#b98269', role: 'Stockage et défécation',
    accroche: 'Segment terminal du gros intestin, logé dans le pelvis, devant le sacrum.',
    fiches: [
      ['Situation', 'Hypogastre, loge pelvienne postérieure.'],
      ['Rapports', 'Entre le côlon sigmoïde et l’anus, devant le sacrum. Femme : derrière l’utérus et le vagin. Homme : derrière la vessie et la prostate.'],
      ['Configuration', '2 courbures inversées. 2 parties : ampoule rectale (10 cm) et canal anal (2 cm).'],
      ['Constitution', 'Muqueuse lisse, 3 valvules. Musculeuse circulaire et longitudinale. Péritoine sur le dôme rectal seulement.'],
      ['Vascularisation', '3 artères et 3 veines rectales. Innervation : plexus hypogastrique.'],
    ],
    retenir: 'La distension de l’ampoule déclenche le réflexe de défécation.',
  },
  anus: {
    nom: 'Anus (sphincter externe)', groupe: 'tube', couleur: '#a5675b', role: 'Défécation',
    accroche: 'Canal étroit au centre du périnée postérieur, fermé par deux sphincters.',
    fiches: [
      ['Situation', 'Au centre du périnée postérieur. Canal incliné en arrière.'],
      ['Constitution', 'Revêtement interne : peau (ligne ano-cutanée, ligne pectinée). 2 sphincters : lisse (involontaire) et strié (volontaire).'],
      ['Vascularisation', 'Artère et veines rectales inférieures.'],
    ],
    retenir: 'Le sphincter interne s’ouvre par réflexe, le sphincter externe reste sous contrôle volontaire.',
    note: 'Le modèle montre le sphincter strié externe, pas le canal anal lui-même.',
  },
  foie: {
    nom: 'Foie', groupe: 'annexe', couleur: '#9b4a3c', role: 'Épuration et métabolisme',
    accroche: 'Plus gros viscère plein (1,5 à 2 kg), brun, qui fabrique, stocke et détoxifie.',
    fiches: [
      ['Situation', 'Hypochondre droit, épigastre, hypochondre gauche.'],
      ['Rapports', 'Sous le diaphragme, à droite de l’estomac, au-dessus du côlon droit et du rein droit.'],
      ['Configuration', 'Ovoïde à grosse extrémité droite. 2 lobes, 8 segments. 3 faces, 3 bords. Hile : veine porte, artère hépatique, conduit hépatique.'],
      ['Constitution', 'Capsule de Glisson, séreuse discontinue, 5 ligaments. Artère hépatique (nutritive), veine porte (fonctionnelle), veines sus-hépatiques.'],
      ['Fonctions', 'Production : albumine, facteurs de coagulation, bile. Stockage : glucides, lipides, vitamines A, B12, D, E, K. Détoxification : hémoglobine → bilirubine, protéines → urée.'],
    ],
    retenir: 'Le foie reçoit deux sangs : l’artère hépatique le nourrit, la veine porte lui apporte ce qui a été absorbé.',
  },
  vesicule: {
    nom: 'Vésicule biliaire', groupe: 'annexe', couleur: '#5f9a63', role: 'Stockage de la bile',
    accroche: 'Sac en forme de poire sous le foie, qui stocke et concentre la bile.',
    fiches: [
      ['Configuration', 'Sac piriforme borgne : fond, corps, col, infundibulum. Le conduit cystique, spiralé, rejoint le cholédoque.'],
      ['La bile', '800 à 1000 ml par jour : eau, sels biliaires, cholestérol, bilirubine. Elle émulsionne les graisses et aide la lipase pancréatique.'],
      ['Vascularisation', 'Artère cystique (branche de l’artère hépatique droite). Innervation : nerf vague.'],
      ['Clinique', 'Les calculs se forment dans la vésicule, puis peuvent migrer dans le cystique et le cholédoque. Repère : point de Murphy.'],
    ],
    retenir: 'La vésicule n’est pas indispensable à la vie, contrairement à la voie biliaire principale.',
  },
  pancreas: {
    nom: 'Pancréas', groupe: 'annexe', couleur: '#e8c27a', role: 'Digestion (et hormones)',
    accroche: 'Glande en virgule, rosée à jaunâtre, couchée derrière l’estomac dans le cadre duodénal.',
    fiches: [
      ['Situation', 'Épigastre et hypochondre gauche.'],
      ['Rapports', 'Encadré par le duodénum, la queue va jusqu’au hile de la rate. Devant la veine cave inférieure et l’aorte, derrière l’estomac.'],
      ['Configuration', 'Tête, isthme, corps, queue, processus unciné. Organe mou.'],
      ['Constitution', 'Tissu exocrine (enzymes digestives) et endocrine (îlots, hormones). Fascia de Treitz.'],
      ['Vascularisation', '3 artères, veine porte. Innervation : plexus solaire.'],
    ],
    retenir: 'Une même glande, deux rôles : enzymes vers le duodénum, hormones vers le sang.',
  },
  wirsung: {
    nom: 'Conduit pancréatique', groupe: 'annexe', couleur: '#f3dc8e', role: 'Évacuation du suc pancréatique',
    accroche: 'Canal qui parcourt le pancréas et déverse les enzymes dans le duodénum.',
    fiches: [
      ['Trajet', 'Le conduit principal (de Wirsung) traverse la glande de la queue vers la tête et rejoint le cholédoque dans l’ampoule de Vater (D2).'],
      ['Conduit accessoire', 'Le conduit de Santorini s’ouvre un peu plus haut dans le duodénum.'],
    ],
    retenir: 'Bile et suc pancréatique arrivent ensemble dans D2 par l’ampoule de Vater.',
    note: 'Hypothèse : le modèle correspond au conduit principal (Wirsung).',
  },
  rate: {
    nom: 'Rate', groupe: 'annexe', couleur: '#7d3650', role: 'Système lymphoïde',
    accroche: 'Organe plein couleur lie-de-vin (250 à 300 g) qui filtre le sang.',
    fiches: [
      ['Situation', 'Hypochondre gauche.'],
      ['Rapports', 'Sous le diaphragme, au-dessus de l’angle colique gauche, derrière l’estomac, devant le rein gauche, au bout de la queue du pancréas.'],
      ['Configuration', 'Ovoïde, consistance élastique. 3 faces, 3 bords, 2 extrémités.'],
      ['Constitution', 'Capsule sensible, pulpe rouge et pulpe blanche. Intrapéritonéale.'],
      ['Fonctions', 'Filtre sanguin, phagocytose, prolifération des lymphocytes. Vascularisation : artère splénique, veine porte.'],
    ],
    retenir: 'Classée avec l’appareil digestif, mais c’est un organe lymphoïde, non indispensable à la vie.',
  },
  diaphragme: {
    nom: 'Diaphragme', groupe: 'repere', couleur: '#c46a5e', role: 'Limite supérieure de l’abdomen', opacite: 0.16,
    accroche: 'Muscle en coupole qui sépare le thorax de l’abdomen.',
    fiches: [
      ['Repère', 'Limite réelle de l’abdomen en haut, comme les muscles du périnée en bas. L’œsophage le traverse par le hiatus œsophagien.'],
    ],
    retenir: 'Foie, estomac et rate sont juste sous le diaphragme.',
  },
  squelette: {
    nom: 'Squelette', groupe: 'repere', couleur: '#e9e2d3', role: 'Repères osseux', opacite: 0.45,
    accroche: 'Vertèbres T10 à L5, côtes 7 à 12, os coxaux et sacrum, pour situer les organes.',
    fiches: [
      ['Repères', 'Rebord costal et ceinture ilio-pubienne : limites apparentes de l’abdomen. L’œsophage descend jusqu’à T11, le tronc cœliaque naît en T12.'],
    ],
    retenir: 'Les 9 régions de l’abdomen se tracent à partir de ces repères.',
  },
};

export const ECLATE = {   // vue éclatée : chaque pièce rejoint sa place dans une planche lisible de face
  bouche: [0, 0.3, 0.08],
  oesophage: [-0.009, 0.25, 0.036], foie: [-0.535, 0.312, 0.0], estomac: [0.375, 0.277, 0.0], rate: [0.66, 0.196, 0.0],
  vesicule: [-0.705, 0.009, 0.0], duodenum: [-0.437, 0.045, 0.0], pancreas: [0.205, 0.116, 0.0], wirsung: [0.259, -0.107, 0.152],
  colon: [0.0, -0.08, -0.152], jejunum: [-0.669, -0.232, 0.152], ileon: [0.66, -0.116, 0.161], appendice: [-0.286, -0.384, 0.098],
  rectum: [0.0, -0.223, 0.036], anus: [0.0, -0.384, 0.062],
};
