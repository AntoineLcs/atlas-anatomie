// Peau : cours CM 12 (système tégumentaire). Bloc de peau en coupe et vues agrandies construits par outils/peau.py :
// modèle pédagogique d'après les schémas du cours (diapos 7, 9, 13, 18 et 22), pas un scan. Épiderme très épaissi.

export const GROUPES = [
  { id: 'couches', nom: 'Couches de la peau' },
  { id: 'annexes', nom: 'Annexes : poils et glandes' },
  { id: 'sens', nom: 'Innervation et récepteurs' },
  { id: 'vaisseaux', nom: 'Vaisseaux' },
  { id: 'agrandis', nom: 'Vues agrandies' },
];

export const ABSENTS = ['Glandes cérumineuses (conduit auditif)'];

const REC = 'Les récepteurs de la peau (diapo 13) : nocicepteur, terminaison libre → douleur ; corpuscule tactile non capsulé (terminaison libre) → froid et chaud ; mécanorécepteur cutané de type I (disque de Merkel) → pression légère ; corpuscule tactile capsulé (Meissner), dans une papille du derme → toucher ; mécanorécepteur cutané de type II (Ruffini) → étirement ; plexus de la racine du poil → récepteur du follicule pileux ; corpuscule lamelleux (Pacini) → pression.';
const SENS = 'Sensibilité cutanée : au toucher, à la pression, à la température et à la douleur. Corpuscules tactiles libres (Merkel) et encapsulés (Meissner) près de la surface ; corpuscules de Ruffini et de Pacini plus profonds.';
const THERMO = 'Régulation thermique : garder 36,8 °C (± 0,5 à 0,75 °C) en dissipant la chaleur de manière contrôlée, selon l’écart entre la température du corps et celle de l’environnement, la surface du corps exposée à l’air et les couches de vêtements.';
const PERTE = 'Perte de chaleur par évaporation de la sueur, conduction (objets en contact avec la peau) et convection (l’air). Contrôle nerveux central : sécrétion de sueur et diamètre des vaisseaux artériels. Fermer les vaisseaux garde la chaleur : les mains deviennent froides.';
const c = { ep: '#e7a3a8', de: '#efa293', hy: '#f6dfa6', poil: '#74503a', gl: '#eec25a', sens: '#dcaa14', va: '#c8362e', ag: '#c86a7c' };

export const ORGANES = {
  epiderme: {
    nom: 'Épiderme', groupe: 'couches', couleur: c.ep, role: 'Barrière : 5 couches de cellules',
    accroche: 'Épithélium pavimenteux kératinisé stratifié, sans vaisseaux. Cinq couches, de la profondeur à la surface : germinative, épineuse, granuleuse, claire, cornée.',
    fiches: [
      ['Les 5 couches', 'Couche germinative (stratum germinativum, ou basale) : une rangée de cellules qui se divisent, posée sur le derme. Couche épineuse (stratum spinosum) : 8 rangées, tonofilaments. Couche granuleuse (stratum granulosum) : 3 à 5 rangées, kératohyaline et lipides. Couche claire (stratum lucidum) : 3 à 5 rangées, kératine, seulement dans la peau épaisse. Couche cornée (stratum corneum) : 25 rangées de cellules mortes pleines de kératine ; son épaisseur est celle de la couche morte.'],
      ['Crêtes et papilles', 'La base de l’épiderme fait des crêtes épidermiques qui s’emboîtent avec les papilles du derme, en forme de vague : ce sont les empreintes digitales. Cloque : l’épiderme se décolle du derme.'],
      ['Peau fine, peau épaisse', 'Peau épaisse (paume des mains, face palmaire des doigts, plante des pieds : zones de frottement) : épiderme de 0,6 à 4,5 mm, couche claire et couche cornée épaisses, crêtes épidermiques, pas de follicules pileux ni de glandes sébacées, glandes sudoripares nombreuses, récepteurs denses. Peau fine (tout le reste du corps) : 0,10 à 0,15 mm, en général pas de couche claire, couche cornée mince, pas de crêtes, poils et glandes sébacées présents, glandes sudoripares rares, récepteurs clairsemés.'],
      ['Protection, barrière', 'La peau protège contre l’invasion par les microbes, les produits chimiques, les agents physiques (rayons UV, traumas légers) et la déshydratation.'],
      ['Vitamine D', 'Sous l’effet des UV, la peau transforme le 7-déhydrocholestérol en vitamine D, nécessaire à l’absorption du calcium et du phosphate et à la fixation minérale dans l’os.'],
      ['Absorption, excrétion', 'Deux fonctions limitées. Absorption : usage thérapeutique (AINS, antalgiques, hormones, nicotine en patch) ; exposition à des toxiques (le mercure). Excrétion : sodium (sueur), urée (quand la fonction rénale est atteinte), substances aromatiques (ail, épices).'],
      ['Maladies', 'Psoriasis : renouvellement de la couche cornée trop rapide, elle n’a pas le temps de se stabiliser. Hyperkératose (cor) : la couche cornée s’épaissit. Verrue : causée par un virus.'],
    ],
    retenir: 'Germinative → épineuse → granuleuse → claire → cornée. La couche claire n’existe que dans la peau épaisse.',
    note: 'Bloc dessiné pour l’atlas comme le schéma du cours : l’épiderme est très épaissi pour qu’on voie ses 5 couches (en vrai, il est 10 à 20 fois plus fin que le derme).',
    courts: { 'Couche germinative (basale)': 'C. germinative', 'Couche granuleuse': 'C. granuleuse', 'Couche épineuse': 'C. épineuse', 'Couche cornée': 'C. cornée', 'Couche claire': 'C. claire', 'Crête épidermique': 'Crête épiderm.' },
  },
  derme: {
    nom: 'Derme', groupe: 'couches', couleur: c.de, role: 'Tissu conjonctif : fibres, vaisseaux, annexes',
    accroche: 'Sous l’épiderme : derme papillaire en haut (les papilles), derme réticulaire en dessous (les fibres). Il porte les vaisseaux, les nerfs, les poils et les glandes.',
    fiches: [
      ['Deux couches', 'Derme papillaire : mince, il forme les papilles du derme, avec les capillaires en boucle et les corpuscules tactiles capsulés. Derme réticulaire : épais, fibres de collagène et fibres élastiques, follicules pileux et glandes.'],
      ['Fibres élastiques', 'Nombreuses chez le jeune. Quand elles se rompent : vergetures. Les fibres tirent aussi sur une cicatrice.'],
      ['Fibres de collagène', 'Avec l’âge, elles retiennent de moins en moins d’eau : la peau se ride. Injection de collagène ou d’acide hyaluronique en sous-cutané pour combler. Lifting : on retend le muscle peaucier, la cicatrice est cachée dans les cheveux et derrière l’oreille.'],
      ['Sillons, lignes de Langer', 'Sillons (plis du poignet, de la paume) : le derme s’y renforce pour que la peau ne glisse pas ; on évite d’y faire une cicatrice, elle durcirait. Lignes de Langer : direction des fibres du derme, cartographiées sur tout le corps.'],
      ['Cicatrisation', 'Maintien de l’homéostasie. Plaie superficielle : les cellules basales de l’épiderme se divisent et migrent vers le centre de la plaie, puis l’épiderme s’épaissit. Plaie profonde : inflammation (caillot), prolifération (tissu de granulation : anses capillaires, fibroblastes, phagocytes), maturation (cicatrice fibreuse qui se rétracte).'],
      ['Escarre', 'Perte de tissu par une pression prolongée : inflammation, perte de tissu, tissu de granulation, organisation, puis cicatrice fibreuse ; une nouvelle couche de cellules épidermiques recouvre, la cicatrice se rétracte et toute l’épaisseur de la peau se reconstruit.'],
      ['Brûlures', '1er degré : épiderme seul (coup de soleil). 2e degré : épiderme et une partie du derme (cloques). 3e degré : toute l’épaisseur de la peau, jusqu’au fascia superficiel. Centre des brûlés si 3e degré, plus de 10 % de la surface du corps, ou visage et mains. Règle des neuf pour estimer la surface (tête et cou 9 %, chaque membre supérieur 9 %, tronc 36 %, chaque membre inférieur 18 %, périnée 1 %). Greffe : on prélève l’épiderme et les papilles du derme.'],
    ],
    retenir: 'Papillaire = papilles (capillaires en boucle, Meissner). Réticulaire = fibres de collagène et élastiques.',
    courts: { 'Fibres de collagène': 'Collagène', 'Papille du derme': 'Papille' },
  },
  hypoderme: {
    nom: 'Hypoderme (fascia superficiel)', groupe: 'couches', couleur: '#f6dfa6', role: 'Graisse ; la peau glisse dessus',
    accroche: 'Sous le derme : tissu conjonctif lâche et lobules de graisse. Il laisse la peau bouger et porte les gros vaisseaux.',
    fiches: [
      ['Contenu', 'Tissu adipeux en lobules, tissu conjonctif lâche, l’artère et la veine qui nourrissent la peau, les corpuscules lamelleux (Pacini), le fond des glandes sudoripares apocrines.'],
      ['Rôle', 'Le fascia superficiel permet à la peau de bouger et porte les vaisseaux. La graisse isole et amortit.'],
      ['Brûlure du 3e degré', 'Elle détruit l’épiderme et le derme et descend jusqu’au fascia superficiel.'],
    ],
    retenir: 'Hypoderme = fascia superficiel : graisse et gros vaisseaux, la peau glisse dessus.',
    courts: { 'Tissu adipeux (lobules)': 'Tissu adipeux', 'Tissu conjonctif lâche': 'Conjonctif lâche' },
  },
  poil: {
    nom: 'Poil et follicule pileux', groupe: 'annexes', couleur: c.poil, role: 'Protection, toucher fin',
    accroche: 'La tige sort de la peau ; la racine reste dans le follicule pileux, qui s’élargit en bas en bulbe pileux autour de la papille du poil.',
    fiches: [
      ['Où', 'Tout le corps sauf la paume des mains, la plante des pieds, la face palmaire des doigts et la face plantaire des orteils. Cuir chevelu, arcades sourcilières, aisselles, organes génitaux externes (ces derniers liés aux hormones sexuelles).'],
      ['Rôles', 'Protection de la tête et des organes sensitifs (nez, yeux, oreilles). Toucher fin : il annonce que quelque chose approche.'],
      ['Structure', 'Racine du poil : médulla, cortex, cuticule. Paroi du follicule : gaine épithéliale interne, gaine épithéliale externe, gaine de tissu conjonctif. En bas, le bulbe pileux coiffe la papille du poil (du chorion), qui apporte les vaisseaux. Autour, le plexus de la racine du poil sent le poil bouger.'],
      ['Croissance', 'Phase de croissance de 2 à 6 ans (85 % des poils en action), phase de repos de 3 mois (15 %), puis expulsion et nouveau cycle. Perte multifactorielle (calvitie, chimiothérapie, pelade).'],
      ['Puberté', 'Hommes : 95 % de poils adultes, 5 % de duvet. Femmes : 35 % de poils adultes, 65 % de duvet.'],
    ],
    retenir: 'Tige dehors, racine dedans ; le poil pousse dans le bulbe, nourri par la papille.',
    courts: { 'Follicule pileux': 'Follicule', 'Papille du poil': 'Papille du poil' },
  },
  sebacee: {
    nom: 'Glande sébacée', groupe: 'annexes', couleur: c.gl, role: 'Sécrète le sébum',
    accroche: 'Glande en grappe collée au follicule pileux, dans l’angle avec le muscle arrecteur : elle verse le sébum dans le follicule.',
    fiches: [
      ['Où', 'Avec la pilosité, sauf la région génitale ; nombreuses sur les seins, le visage, le cou et le thorax ; absentes des paumes et des plantes (pas de poils).'],
      ['Sébum', 'Cholestérol, phéromones, protéines. Il lustre le poil, assouplit la peau, limite l’évaporation et freine la croissance des bactéries.'],
      ['Acné', 'Maladie des glandes sébacées (photo du cours).'],
    ],
    retenir: 'Sébum : lustre le poil, assouplit la peau, limite l’évaporation, antibactérien.',
  },
  arrecteur: {
    nom: 'Muscle arrecteur du poil', groupe: 'annexes', couleur: '#9c4a3c', role: 'Redresse le poil',
    accroche: 'Petit muscle qui va du follicule pileux au derme papillaire : en se contractant, il redresse le poil (chair de poule).',
    fiches: [
      ['Quand', 'Stress physiologique (le froid) et stress psychologique.'],
      ['Rôle', 'Les poils dressés créent une couche isolante.'],
    ],
    retenir: 'Froid ou stress → poil redressé → couche isolante.',
  },
  sud_merocrine: {
    nom: 'Glande sudoripare mérocrine', groupe: 'annexes', couleur: '#6f9fd3', role: 'Sueur : refroidit le corps',
    accroche: 'Peloton sécréteur dans le derme profond ; son canal monte en spirale à travers l’épiderme et s’ouvre par un pore à la surface.',
    fiches: [
      ['Où', 'Partout, mais surtout paumes, plantes, aisselles et aines (zones de frottement : la sueur lubrifie).'],
      ['Sueur', '600 mL par jour. Eau (99 %), ions, acide urique, ammoniac, acide lactique (il attire les moustiques).'],
      ['Fonctions', 'Thermorégulation (évaporation de la sueur) et expression des sentiments (le stress fait transpirer sous les bras). Excrétion limitée : sodium.'],
      ['Thermorégulation', THERMO],
    ],
    retenir: 'Mérocrine : partout, s’ouvre par un pore, sert à refroidir.',
    courts: { 'Portion sécrétrice (peloton)': 'Portion sécrétrice' },
  },
  sud_apocrine: {
    nom: 'Glande sudoripare apocrine', groupe: 'annexes', couleur: '#8c79c7', role: 'Sueur odorante',
    accroche: 'Plus grosse et plus profonde ; son canal s’ouvre dans un follicule pileux, pas directement à la surface.',
    fiches: [
      ['Où', 'Aisselles, pubis, région périanale, aréoles, barbe : là où il y a des poils.'],
      ['Rôle', 'Odeur sexuelle, expression des sentiments : une odeur appréciée chez l’autre (« L’amour, c’est d’abord aimer follement l’odeur de l’autre »).'],
      ['Glandes cérumineuses', 'Glandes sudoripares du conduit auditif : le cérumen englobe et bloque ce qui entre dans l’oreille.'],
    ],
    retenir: 'Apocrine : zones à poils, s’ouvre dans le follicule, odeur.',
    courts: { 'Portion sécrétrice (apocrine)': 'Portion sécrétrice', 'Canal (s’ouvre dans le follicule)': 'Canal → follicule' },
  },
  meissner: {
    nom: 'Corpuscule tactile capsulé (de Meissner)', groupe: 'sens', couleur: '#e0802f', role: 'Toucher',
    accroche: 'Petit récepteur ovale logé dans une papille du derme, juste sous l’épiderme.',
    fiches: [['Sensibilité', 'Toucher.'], ['Récepteurs', REC], ['Sensibilité cutanée', SENS]],
    retenir: 'Meissner = toucher, dans une papille du derme.',
  },
  pacini: {
    nom: 'Corpuscule lamelleux (de Pacini)', groupe: 'sens', couleur: '#f1c79b', role: 'Pression',
    accroche: 'Gros récepteur fait de lamelles en pelure d’oignon, profond, dans l’hypoderme.',
    fiches: [['Sensibilité', 'Pression.'], ['Récepteurs', REC]],
    retenir: 'Pacini = pression, profond, en lamelles.',
  },
  ruffini: {
    nom: 'Corpuscule de Ruffini', groupe: 'sens', couleur: '#c8874a', role: 'Étirement',
    accroche: 'Mécanorécepteur cutané de type II : récepteur allongé dans le derme.',
    fiches: [['Sensibilité', 'Étirement de la peau.'], ['Récepteurs', REC]],
    retenir: 'Ruffini = étirement.',
  },
  libres: {
    nom: 'Terminaisons nerveuses libres', groupe: 'sens', couleur: '#e6bb2f', role: 'Douleur, froid et chaud',
    accroche: 'Fibres nerveuses sans capsule qui montent jusque dans l’épiderme : nocicepteurs (douleur) et récepteurs du froid et du chaud (corpuscule tactile non capsulé).',
    fiches: [['Sensibilité', 'Nocicepteur : récepteur de la douleur. Corpuscule tactile non capsulé (terminaison libre) : froid et chaud.'], ['Récepteurs', REC]],
    retenir: 'Terminaison libre = douleur, froid et chaud.',
  },
  merkel: {
    nom: 'Disque de Merkel', groupe: 'sens', couleur: '#9a5fb3', role: 'Pression légère',
    accroche: 'Cellule de Merkel de la couche basale et terminaison nerveuse en disque : mécanorécepteur cutané de type I. Le cours l’appelle aussi « corpuscule tactile non capsulé », comme les récepteurs du froid et du chaud.',
    fiches: [['Sensibilité', 'Pression légère.'], ['Récepteurs', REC]],
    retenir: 'Merkel = pression légère, dans la couche basale.',
  },
  plexus: {
    nom: 'Plexus de la racine du poil', groupe: 'sens', couleur: '#d9a326', role: 'Sent le poil bouger',
    accroche: 'Fibres nerveuses enroulées autour du follicule pileux : récepteur du follicule.',
    fiches: [['Sensibilité', 'Il sent le moindre mouvement du poil : toucher fin.'], ['Récepteurs', REC]],
    retenir: 'Le poil bouge, le plexus le sent.',
  },
  nerf: {
    nom: 'Nerf sensitif', groupe: 'sens', couleur: '#e8c547', role: 'Ramène les sensations',
    accroche: 'Il court dans le derme profond et envoie une branche à chaque récepteur.',
    fiches: [['Sensibilité cutanée', SENS], ['Contrôle nerveux central', PERTE]],
    retenir: 'Un nerf sensitif, une branche par récepteur.',
  },
  vaisseaux: {
    nom: 'Vaisseaux de la peau', groupe: 'vaisseaux', couleur: c.va, role: 'Nourrir, régler la chaleur',
    accroche: 'Artère et veine dans l’hypoderme ; des branches montent jusqu’au réseau sous les papilles et aux capillaires en boucle des papilles du derme. L’épiderme n’a pas de vaisseaux.',
    fiches: [
      ['Régulation thermique', THERMO],
      ['Perte de chaleur', PERTE],
      ['Couleur de la peau', 'La saturation de l’hémoglobine (le sang) colore la peau : plus de saturation en O₂, meilleure mine.'],
    ],
    retenir: 'Froid : les vaisseaux se ferment, on garde la chaleur (mains froides).',
    courts: { 'Capillaires en boucle': 'Capillaires' },
  },
  epiderme_cellules: {
    nom: 'Épiderme agrandi (cellules)', groupe: 'agrandis', couleur: c.ag, role: 'Les acteurs de l’épiderme',
    accroche: 'Les 4 types de cellules de l’épiderme : kératinocytes, mélanocytes, macrophagocytes intraépidermiques et cellules de Merkel.',
    fiches: [
      ['Kératinocyte', 'Fabrique la kératine (protéine fibreuse) : barrière physique. En surface, les kératinocytes morts se détachent.'],
      ['Mélanocyte', 'Dans la couche basale ; il donne ses granules de mélanine aux kératinocytes : protège des UV.'],
      ['Macrophagocyte intraépidermique', 'Immunité (aussi appelé cellule de Langerhans).'],
      ['Cellule de Merkel', 'Sensibilité : avec la terminaison du neurone sensitif, elle forme le corpuscule tactile non capsulé.'],
      ['Couleur de la peau', 'Mélanine ; saturation de l’hémoglobine ; pigments biliaires et carotène (teint jaune). Albinos : pas de mélanine.'],
    ],
    retenir: 'Kératinocyte = barrière ; mélanocyte = UV ; macrophagocyte = immunité ; Merkel = sensibilité.',
    note: 'Vue agrandie dessinée pour l’atlas d’après le schéma du cours (diapo 7, « Les acteurs »).',
    courts: {
      'Couche germinative (cellules basales)': 'Cellules basales', 'Granules lamellés (couche granuleuse)': 'Granules lamellés', 'Kératinocytes morts (couche cornée)': 'Kératinocytes morts',
      'Macrophagocyte intraépidermique': 'Macrophagocyte', 'Corpuscule tactile non capsulé': 'Corpuscule non capsulé', 'Granules de mélanine': 'Mélanine',
    },
  },
  ongle: {
    nom: 'Ongle (coupe sagittale)', groupe: 'agrandis', couleur: '#f2d2c9', role: 'Protège le bout du doigt',
    accroche: 'Plaque de kératine dure posée sur le lit de l’ongle ; elle pousse à partir de la matrice, sous la racine.',
    fiches: [
      ['Kératine', 'L’ongle est fait de kératine dure ; la peau, de kératine molle.'],
      ['Parties', 'Bord libre, corps de l’ongle, lunule (la partie blanche), éponychium (la cuticule), racine de l’ongle sous le repli unguéal proximal ; dessous, la matrice (qui fabrique l’ongle), le lit de l’ongle et l’hyponychium sous le bord libre ; tout en bas, la phalange distale.'],
      ['Ongle incarné', 'Le bord de l’ongle s’enfonce dans la peau (photo du cours).'],
    ],
    retenir: 'La matrice fabrique l’ongle ; la lunule est sa partie blanche ; l’éponychium est la cuticule.',
    note: 'Vue agrandie dessinée pour l’atlas d’après la coupe sagittale du cours (diapo 22), le bout du doigt vers la droite.',
    courts: { 'Éponychium (cuticule)': 'Éponychium', 'Repli unguéal proximal': 'Repli proximal', 'Bord libre de l’ongle': 'Bord libre', 'Matrice de l’ongle': 'Matrice', 'Racine de l’ongle': 'Racine', 'Corps de l’ongle': 'Corps', 'Lit de l’ongle': 'Lit de l’ongle' },
  },
  coupe_poil: {
    nom: 'Poil en coupe transversale', groupe: 'agrandis', couleur: '#6e4b33', role: 'Couches du poil et du follicule',
    accroche: 'Du centre vers l’extérieur : médulla, cortex, cuticule (le poil), puis gaine épithéliale interne, gaine épithéliale externe et gaine de tissu conjonctif (la paroi du follicule).',
    fiches: [['Couches', 'Racine du poil : médulla, cortex, cuticule. Paroi du follicule pileux : gaine épithéliale interne, gaine épithéliale externe, gaine de tissu conjonctif.']],
    retenir: 'Poil : médulla, cortex, cuticule. Follicule : 2 gaines épithéliales et une gaine conjonctive.',
    note: 'Coupe agrandie, les couches en marches d’escalier pour les voir toutes (diapo 18).',
    courts: { 'Gaine de tissu conjonctif': 'Gaine conjonctive', 'Gaine épithéliale externe': 'Gaine épith. externe', 'Gaine épithéliale interne': 'Gaine épith. interne' },
  },
};

// « Légendes » : le schéma du cours (diapo 9, « Derme ») avec tous ses termes fléchés, vu de face comme la diapo.
// Points calculés par outils/peau.py (fin de sa sortie).
export const LEGENDE = {
  nom: 'Schéma du cours (diapo 9)',
  aide: 'Le bouton Légendes montre le bloc de face avec tous les termes du schéma du cours (diapo 9, « Derme »).',
  vue: [0, 0.1, 1],
  cacher: ['epiderme_cellules', 'ongle', 'coupe_poil'],
  items: [
    ['Tige du poil', 'poil', 'Tige du poil', [-6.200, -6.450, 3.500], 'd'],
    ['Pore sudoripare', 'sud_merocrine', 'Pore sudoripare', [1.450, -5.750, 0.070], 'g'],
    ['Crête épidermique', 'epiderme', 'Couche germinative (basale)', [6.600, -6.000, -2.272], 'd'],
    ['Papille du derme', 'derme', 'Derme papillaire', [3.000, -6.000, -1.862], 'd'],
    ['Capillaire en boucle', 'vaisseaux', 'Capillaires en boucle', [-1.800, -6.100, -1.968], 'g'],
    ['Corpuscule tactile capsulé', 'meissner', null, [5.400, -6.300, -2.145], 'd'],
    ['Corpuscule tactile non capsulé', 'libres', null, [8.100, -6.100, -1.150], 'd'],
    ['Glande sébacée', 'sebacee', null, [-5.088, -6.620, -2.755], 'g'],
    ['Muscle arrecteur du poil', 'arrecteur', null, [-5.418, -6.400, -3.802], 'g'],
    ['Follicule pileux', 'poil', 'Follicule pileux', [-2.724, -6.250, -4.626], 'g'],
    ['Racine du poil', 'poil', 'Racine du poil', [-3.634, -6.460, -3.066], 'g'],
    ['Glande sudoripare mérocrine', 'sud_merocrine', 'Portion sécrétrice (peloton)', [2.050, -6.400, -6.650], 'g'],
    ['Glande sudoripare apocrine', 'sud_apocrine', 'Portion sécrétrice (apocrine)', [-7.250, -6.450, -8.300], 'g'],
    ['Corpuscule lamelleux', 'pacini', null, [5.800, -6.620, -9.750], 'g'],
    ['Nerf sensitif', 'nerf', null, [-4.500, -6.320, -8.820], 'g'],
    ['Tissu adipeux', 'hypoderme', 'Tissu adipeux (lobules)', [-5.906, -6.200, -9.456], 'g'],
    ['Couche cornée', 'epiderme', 'Couche cornée', [9.550, -6.030, -0.210], 'd'],
    ['Couche claire', 'epiderme', 'Couche claire', [9.550, -6.000, -0.540], 'd'],
    ['Couche granuleuse', 'epiderme', 'Couche granuleuse', [9.550, -6.000, -0.805], 'd'],
    ['Couche épineuse', 'epiderme', 'Couche épineuse', [9.550, -6.030, -1.352], 'd'],
    ['Couche basale (germinative)', 'epiderme', 'Couche germinative (basale)', [8.400, -6.030, -1.830], 'd'],
    ['Derme papillaire', 'derme', 'Derme papillaire', [9.600, -6.000, -2.750], 'd'],
    ['Derme réticulaire', 'derme', 'Derme réticulaire', [9.600, -6.000, -5.600], 'd'],
    ['Hypoderme (fascia superficiel)', 'hypoderme', 'Tissu conjonctif lâche', [9.400, -6.000, -7.550], 'd'],
    ['Veine', 'vaisseaux', 'Veine', [9.400, -6.300, -10.353], 'd'],
    ['Artère', 'vaisseaux', 'Artère', [9.400, -6.280, -9.575], 'd'],
  ],
  courts: {
    'Corpuscule tactile capsulé': 'C. tactile capsulé', 'Corpuscule tactile non capsulé': 'C. tactile non caps.', 'Muscle arrecteur du poil': 'M. arrecteur',
    'Glande sudoripare mérocrine': 'Gl. sud. mérocrine', 'Glande sudoripare apocrine': 'Gl. sud. apocrine', 'Corpuscule lamelleux': 'C. lamelleux',
    'Hypoderme (fascia superficiel)': 'Hypoderme', 'Couche basale (germinative)': 'Couche basale', 'Capillaire en boucle': 'Capillaire', 'Derme réticulaire': 'Derme réticul.',
  },
};

// Écarter : les couches s'éloignent en hauteur, les annexes et récepteurs avancent devant la coupe
export const ECLATE = {
  epiderme: [0, 0.14, -0.05], derme: [0, 0.02, -0.08], hypoderme: [0, -0.14, -0.1],
  poil: [-0.05, 0.08, 0.25], sebacee: [-0.1, 0.03, 0.3], arrecteur: [-0.12, 0, 0.22], sud_merocrine: [0.02, -0.02, 0.3], sud_apocrine: [-0.12, -0.06, 0.28],
  meissner: [0.06, 0.06, 0.32], pacini: [0.08, -0.12, 0.3], ruffini: [0.05, -0.02, 0.34], libres: [0.1, 0.06, 0.26], merkel: [0.14, 0.05, 0.3], plexus: [-0.04, -0.02, 0.36],
  nerf: [0.02, -0.08, 0.18], vaisseaux: [0, -0.1, 0.12],
  epiderme_cellules: [0.12, 0.08, 0.05], ongle: [0.12, -0.08, 0.05], coupe_poil: [-0.12, 0, 0.05],
};
