// Appareil urinaire : cours CM 11 (fonctions du rein, néphron, filtration, réabsorption, vessie et miction, urètre).
// Modèles BodyParts3D ; rein droit en coupe frontale, uretère droit raccourci et urètre féminin : outils/urinaire.py.

export const GROUPES = [
  { id: 'reins', nom: 'Reins' },
  { id: 'voies', nom: 'Voies urinaires' },
  { id: 'vaisseaux', nom: 'Vaisseaux du rein' },
  { id: 'repere', nom: 'Repères' },
];

export const ABSENTS = ['Sphincters de l’urètre', 'Plancher pelvien'];

const C = { rein: '#a9483f', voie: '#d8b25f', vessie: '#d49a5c', uretre: '#d9876a' };

const URETERE = {
  groupe: 'voies', couleur: C.voie, role: 'Conduit l’urine vers la vessie',
  fiches: [
    ['Trajet', 'Tube musculaire qui descend du bassinet, au hile du rein, jusqu’à la face postérieure de la vessie. Il croise les vaisseaux iliaques à l’entrée du bassin.'],
    ['Entrée dans la vessie', 'Il traverse la paroi de la vessie de manière tangentielle (en oblique). Quand la vessie se contracte, elle écrase l’uretère : l’urine ne remonte pas vers le rein.'],
    ['Calculs (pierre au rein)', 'Calcul dans un calice, ou qui bouche l’uretère (colique néphrétique). Favorisés par la déshydratation, un pH alcalin, une infection, la goutte, l’hyperparathyroïdie. On les casse par ondes de choc ou on les retire par endoscopie.'],
  ],
  retenir: 'Entrée oblique dans la vessie = pas de reflux vers le rein.',
};

export const ORGANES = {
  rein_d: {
    nom: 'Rein droit (coupe frontale)', groupe: 'reins', couleur: C.rein, role: 'Filtre le sang, fabrique l’urine',
    accroche: 'Coupé comme dans le cours : de la capsule jusqu’au bassinet, on suit le chemin de l’urine.',
    fiches: [
      ['Chiffres', '0,5 % de la masse du corps, mais 20 à 25 % du débit cardiaque au repos (1200 mL/min). Un seul rein assure 80 % du travail des deux : le rein est surdimensionné.'],
      ['Structure', 'Capsule fibreuse ; cortex rénal en périphérie (les néphrons) ; médulla en pyramides rénales séparées par les colonnes rénales ; chaque pyramide se termine par une papille ; au centre, le sinus rénal (graisse, calices, vaisseaux) s’ouvre au hile.'],
      ['Chemin de l’urine', 'Néphron → tube rénal collecteur → tubule droit de la pyramide → papille → calice mineur → calice majeur → bassinet → uretère → vessie.'],
      ['Néphron', 'Environ 1 million par rein. Corpuscule rénal (glomérule dans la capsule glomérulaire de Bowman) → tubule contourné proximal → anse du néphron de Henlé (partie descendante puis ascendante) → tubule contourné distal → tubule rénal collecteur → conduit papillaire (8 à 18 papilles). 80 à 85 % de néphrons corticaux, les autres juxtamédullaires à longue anse.'],
      ['Glomérule et filtration', 'Le sang traverse 3 filtres : endothélium à pores de 70 à 100 nm (retient les cellules du sang), membrane basale (retient les protéines), podocytes et leurs pédicelles (fentes de 6 à 7 nm : passent eau, glucose, acides aminés, urée, ions, vitamines). Pression nette de filtration 10 mmHg, débit de filtration 105 à 125 mL/min.'],
      ['Fonctions exocrines', 'Débarrasse le sang des déchets (urée, ammoniac, bilirubine, acide urique, créatinine, médicaments), règle le volume sanguin, les ions (K⁺, Na⁺, Ca²⁺, Cl⁻, HPO₄²⁻) et le pH (H⁺, HCO₃⁻).'],
      ['Fonctions endocrines', 'Pression artérielle (système rénine-angiotensine), métabolisme phosphocalcique (calcitriol), glycémie (néoglucogenèse à partir de la glutamine), production de globules rouges (érythropoïétine, surtout en hypoxie).'],
    ],
    retenir: 'Cortex = néphrons qui filtrent ; pyramides = tubules qui concentrent ; calices et bassinet = recueillent l’urine.',
    note: 'Structures internes dessinées pour l’atlas d’après la coupe du cours (le rein de BodyParts3D est plein) : proportions approximatives.',
  },
  nephron: {
    nom: 'Néphron (agrandi)', groupe: 'reins', couleur: '#e3a34a', role: 'Unité qui fabrique l’urine',
    accroche: 'Agrandi environ 500 fois : dans le rein, il est à cheval entre le cortex (corpuscule, tubules contournés) et la pyramide (anse de Henlé, tube collecteur). Environ 1 million par rein.',
    fiches: [
      ['Où il se trouve', 'Corpuscule rénal et tubules contournés dans le cortex ; anse de Henlé et tube collecteur dans la médulla (pyramide), jusqu’à la papille. Néphrons corticaux (80 à 85 %) : corpuscule haut dans le cortex, anse courte. Néphrons juxtamédullaires : corpuscule près de la médulla, anse longue qui plonge dans la pyramide.'],
      ['Circulation du liquide', 'Capsule glomérulaire → tubule contourné proximal → partie descendante de l’anse → partie ascendante de l’anse (segment grêle puis segment large) → tubule contourné distal → tubule rénal collecteur → conduit papillaire → calice mineur.'],
      ['Corpuscule rénal', 'Glomérule (pelote de capillaires) entre l’artériole afférente qui entre et l’artériole efférente qui sort, dans la capsule glomérulaire de Bowman (feuillet pariétal et feuillet viscéral de podocytes, chambre glomérulaire entre les deux). Cellules mésangiales, cellules juxtaglomérulaires (rénine), macula densa du tubule distal.'],
      ['Filtration', 'Trois filtres : endothélium (pores de 70 à 100 nm), membrane basale (retient les protéines), fentes entre les pédicelles des podocytes (6 à 7 nm). Pression nette de filtration 10 mmHg, débit 105 à 125 mL/min. L’albumine (7,1 nm) passe à moins de 1 %.'],
      ['Le long du tubule', 'Tubule contourné proximal : réabsorbe 65 % de l’eau, avec Na⁺, Cl⁻, tout le glucose et les acides aminés. Anse : gradient osmotique, contre-courant (descendante perméable à l’eau, ascendante imperméable). Tubule distal (peu de villosités) et collecteur : cellules principales (récepteurs ADH et aldostérone) et intercalaires (pH) ; réabsorption facultative de l’eau sous ADH ; sécrétion de H⁺, K⁺, ammonium, créatinine.'],
      ['Urine diluée ou concentrée', 'Sans ADH, le tubule collecteur reste imperméable à l’eau : urine diluée. Avec ADH, l’eau sort vers la médulla très concentrée : urine concentrée.'],
    ],
    retenir: 'Filtrer (glomérule) → réabsorber (proximal) → concentrer (anse) → ajuster (distal et collecteur, ADH et aldostérone).',
    note: 'Schéma dessiné pour l’atlas, pas à l’échelle, comme le schéma du cours : capsule fibreuse en haut, papille et calice mineur en bas, petites flèches sombres = sens de l’urine. Le fond rappelle où se trouve le néphron dans le rein.',
    courts: {
      'Capsule glomérulaire (de Bowman)': 'Capsule (Bowman)', 'Artériole glomérulaire afférente': 'Artériole afférente', 'Artériole glomérulaire efférente': 'Artériole efférente',
      'Capillaires péritubulaires': 'Capillaires', 'Tubule contourné proximal': 'Tubule proximal', 'Tubule contourné distal': 'Tubule distal', 'Tubule rénal collecteur': 'Tube collecteur',
      'Anse de Henlé : partie descendante': 'Anse : descendante', 'Artériole et veinule droites': 'Art. et veinule droites', 'Jonction corticomédullaire': 'Jonction cortico-médul.', 'Anse de Henlé : partie ascendante (segment grêle)': 'Anse : ascendante grêle', 'Anse de Henlé : partie ascendante (segment large)': 'Anse : ascendante large',
      'Sens de l’urine (flèches)': 'Sens de l’urine', 'Calice rénal mineur': 'Calice mineur',
    },
  },
  neph_cortex: {
    nom: 'Fond du néphron : cortex', groupe: 'repere', couleur: '#f1c3b6', role: 'Repère', opacite: 0.55, toujours: true,
    accroche: 'Haut du fond : le cortex, où se trouvent le corpuscule et les tubules contournés. La petite flèche montre où il se trouve dans le rein droit : à la jonction cortex-médulla, au-dessus de la base d’une pyramide ; les flèches claires montrent d’où viennent le glomérule agrandi et la barrière de filtration.',
    fiches: [['Repère', 'Dans le cortex : corpuscules rénaux, tubules contournés proximal et distal.']],
    retenir: 'Cortex = filtrer.',
  },
  neph_medulla: {
    nom: 'Fond du néphron : médulla', groupe: 'repere', couleur: '#b8606a', role: 'Repère', opacite: 0.35, toujours: true,
    accroche: 'Bas du fond : une pyramide de la médulla, où descendent l’anse de Henlé et le tube collecteur jusqu’à la papille.',
    fiches: [['Repère', 'Dans la médulla : anses de Henlé, tubes collecteurs, conduits papillaires.']],
    retenir: 'Médulla = concentrer.',
  },
  corpuscule: {
    nom: 'Glomérule : corpuscule rénal (agrandi)', groupe: 'reins', couleur: '#c0353a', role: 'Filtre le sang : premier pas de l’urine',
    accroche: 'C’est le glomérule du néphron (la flèche part de lui), agrandi environ 200 fois ouvert devant et tourné comme la figure du cours (corpuscule rénal, vue interne) : pôle vasculaire à gauche, avec l’artériole afférente en haut et l’efférente en bas, pôle urinaire et tubule proximal à droite. Le sang arrive par l’artériole afférente, passe dans la pelote de capillaires, ressort par l’efférente ; ce qui est filtré tombe dans la chambre glomérulaire et part dans le tubule proximal.',
    fiches: [
      ['Les deux pôles', 'Pôle vasculaire (à gauche, comme la figure du cours) : l’artériole afférente (large, en haut) entre, l’artériole efférente (plus fine, en bas) sort. Pôle urinaire (à droite) : la chambre glomérulaire se continue par le tubule contourné proximal.'],
      ['Capsule glomérulaire (de Bowman)', 'Deux feuillets : le feuillet pariétal fait la paroi externe ; le feuillet viscéral est fait de podocytes, collés aux capillaires. Entre les deux, la chambre glomérulaire recueille le filtrat (urine primitive).'],
      ['Podocytes et pédicelles', 'Les podocytes enlacent les capillaires avec leurs pédicelles ; les fentes entre pédicelles (6 à 7 nm) sont le dernier filtre. Voir la barrière de filtration agrandie juste à côté.'],
      ['Cellules mésangiales', 'Entre les capillaires, au centre de la pelote. Elles règlent les pores de l’endothélium et la surface de filtration (le facteur natriurétique auriculaire les relâche : la surface de filtration augmente).'],
      ['Appareil juxtaglomérulaire', 'Cellules juxtaglomérulaires dans la paroi de l’artériole afférente (elles sécrètent la rénine). Macula densa : cellules du tubule distal (fin de la partie ascendante de l’anse) collées au pôle vasculaire ; elles sentent le Na⁺ et le Cl⁻ et règlent les artérioles (rétroaction tubulo-glomérulaire).'],
      ['Pourquoi ça filtre si bien', 'Réseau capillaire abondant, long et très perméable (50 fois plus) ; membrane basale mince et poreuse (0,1 µm) ; pression sanguine élevée, car l’efférente est plus fine que l’afférente. Pression nette de filtration 10 mmHg, débit 105 à 125 mL/min.'],
    ],
    retenir: 'Afférente large → pelote de capillaires → efférente fine ; filtrat dans la chambre glomérulaire → tubule proximal.',
    note: 'Schéma dessiné pour l’atlas d’après la figure du cours, pas à l’échelle.',
    courts: {
      'Feuillet pariétal de la capsule glomérulaire': 'Feuillet pariétal', 'Capillaires du glomérule (endothélium)': 'Capillaires (endothélium)', 'Podocytes (feuillet viscéral de la capsule)': 'Podocytes (f. viscéral)',
      'Pédicelles des podocytes': 'Pédicelles', 'Cellules mésangiales': 'Cell. mésangiales', 'Artériole glomérulaire afférente': 'Artériole afférente', 'Artériole glomérulaire efférente': 'Artériole efférente',
      'Cellules juxtaglomérulaires': 'Cell. juxtaglomérulaires', 'Partie ascendante de l’anse / tubule distal': 'Tubule distal', 'Tubule contourné proximal': 'Tubule proximal',
      'Chambre glomérulaire (urine primitive)': 'Chambre glomérulaire',
    },
  },
  filtration: {
    nom: 'Barrière de filtration (agrandie)', groupe: 'reins', couleur: '#cdb9e6', role: 'Les 3 filtres du glomérule',
    accroche: 'La flèche part d’un capillaire du glomérule : c’est sa paroi, en coupe et encore bien plus agrandie : en haut le sang du capillaire, en bas la chambre glomérulaire. Les globules rouges restent en haut ; l’eau et les petites molécules passent.',
    fiches: [
      ['1. Endothélium', 'Cellules du capillaire percées de pores de 70 à 100 nm : retiennent les globules rouges, les plaquettes et les globules blancs. Pores réglés par les cellules mésangiales.'],
      ['2. Membrane basale', 'Collagène et protéoglycanes : retient les protéines du plasma. Très mince (0,1 µm ; la membrane alvéolaire respiratoire fait 0,5 µm).'],
      ['3. Podocytes', 'Leurs pédicelles laissent entre eux des fentes de filtration de 6 à 7 nm : passent l’eau, le glucose, les acides aminés, l’ammoniac, les petites protéines, l’urée, les ions, les vitamines.'],
      ['Albumine', 'Albumine 7,1 nm : moins de 1 % passe. Elle fait 50 % des protéines du plasma, transporte le Ca²⁺ et les hormones thyroïdiennes et tient la pression osmotique du sang.'],
      ['Si le filtre laisse passer les protéines', 'Urine : plus de protéines dans la chambre glomérulaire, donc plus de liquide filtré. Sang : la pression osmotique baisse, le liquide fuit vers les tissus (œdèmes, comme sur la photo du cours).'],
    ],
    retenir: 'Pores (cellules) → membrane basale (protéines) → fentes des pédicelles (6 à 7 nm).',
    note: 'Schéma dessiné pour l’atlas, pas à l’échelle.',
    courts: {
      'Globules rouges (restent dans le sang)': 'Globules rouges', 'Petites molécules (eau, glucose, urée, ions)': 'Petites molécules', 'Endothélium à pores (70 à 100 nm)': 'Endothélium (pores)',
      'Pédicelles et fentes de filtration (6 à 7 nm)': 'Pédicelles (fentes)', 'Sang du capillaire': 'Sang', 'Pore de l’endothélium': 'Pore', 'Fente de filtration': 'Fente',
    },
  },
  rein_g: {
    nom: 'Rein gauche', groupe: 'reins', couleur: '#b5574c', role: 'Filtre le sang',
    accroche: 'Vue externe : forme de haricot, hile tourné vers la colonne. Il est un peu plus haut que le droit, que le foie repousse vers le bas.',
    fiches: [
      ['Situation', 'Contre la paroi postérieure de l’abdomen, en arrière du péritoine, environ de T12 à L3, sous le diaphragme. Surmonté par la glande surrénale.'],
      ['Hile', 'Bord médial creusé : l’artère rénale entre, la veine rénale et le bassinet (début de l’uretère) sortent.'],
      ['Débit de filtration « constant »', 'Autorégulation : mécanisme myogène (les artérioles afférentes se contractent ou se relâchent selon la pression) et rétroaction tubulo-glomérulaire (la macula densa sent le Na⁺ et le Cl⁻). Régulation nerveuse : le sympathique (noradrénaline) contracte les artérioles et active la rénine (hémorragie, effort). Régulation hormonale : facteur natriurétique auriculaire, angiotensine II. Filtration stable entre 80 et 180 mmHg de pression artérielle, arrêt sous 45 mmHg.'],
      ['Rénine, angiotensine, aldostérone', 'Hémorragie → rénine (rein) → l’angiotensinogène (foie) devient angiotensine I → enzyme de conversion (poumons) → angiotensine II : contraction des artérioles et sécrétion d’aldostérone (surrénale) → réabsorption de Na⁺ puis d’eau → le volume sanguin remonte ; excrétion de K⁺ et de H⁺.'],
      ['Réabsorption et sécrétion', '99 % de l’eau filtrée est réabsorbée. Réabsorption obligatoire : 90 % en tout, dont 65 % dans le tubule contourné proximal (avec Na⁺, Cl⁻, glucose). Anse : gradient osmotique, écoulement à contre-courant. Tubule collecteur : réabsorption facultative de l’eau sous ADH, sécrétion de H⁺ (pH), K⁺, ammonium, créatinine, pénicilline. Réabsorption active = 6 % de l’énergie du corps au repos.'],
      ['Hypertension', 'Essentielle (bénigne et lente, ou maligne et accélérée) ou secondaire : rénale (rétention de sel et d’eau, rénine accrue), endocrinienne (aldostérone, cortisol, phéochromocytome), résistance artérielle, rétrécissement de la valve aortique.'],
      ['Insuffisance rénale', 'Quand les reins ne filtrent plus, la dialyse épure le sang par une machine. Une greffe apporte un seul rein, qui suffit.'],
    ],
    retenir: 'Filtration au glomérule, réabsorption surtout au tubule proximal, réglage fin (ADH, aldostérone) au tubule collecteur.',
  },
  uretere_d: { nom: 'Uretère droit', accroche: 'Sort du bassinet du rein droit et descend vers la vessie.', ...URETERE, sexe: 'h' },
  uretere_g: { nom: 'Uretère gauche', accroche: 'Sort du bassinet du rein gauche et descend vers la vessie.', ...URETERE, sexe: 'h' },
  uretere_d_f: { nom: 'Uretère droit', accroche: 'Sort du bassinet du rein droit et descend vers la vessie ; dans le bassin, il longe le col de l’utérus.', ...URETERE, sexe: 'f' },
  uretere_g_f: { nom: 'Uretère gauche', accroche: 'Sort du bassinet du rein gauche et descend vers la vessie ; dans le bassin, il longe le col de l’utérus.', ...URETERE, sexe: 'f' },
  vessie: {
    nom: 'Vessie', groupe: 'voies', sexe: 'h', couleur: C.vessie, role: 'Réservoir de l’urine',
    accroche: 'Organe creux et musculaire derrière la symphyse pubienne : elle se remplit, puis se vide par la miction.',
    fiches: [
      ['Paroi', 'Couche interne bordée d’un épithélium transitionnel (qui s’étire) avec des replis muqueux ; couche de muscle lisse (muscle détrusor) ; couche externe de tissu fibreux ; péritoine sur le dessus.'],
      ['Trigone vésical', 'Triangle lisse entre les deux ostiums des uretères et l’ostium interne de l’urètre (col de la vessie).'],
      ['Sphincters', 'Sphincter lisse de l’urètre au col : involontaire. Sphincter externe de l’urètre dans les muscles profonds du périnée : volontaire.'],
      ['Réflexe de miction', 'Remplissage : détrusor relâché et sphincter interne contracté (réflexe spinal, T11 à L3), sphincter externe contracté (S3). Distension à 200-400 mL : les mécanorécepteurs activent le parasympathique (S2-S3) → le détrusor se contracte, le sphincter interne se relâche, puis le sphincter externe. La miction volontaire : le cerveau l’autorise ou la refuse.'],
      ['Incontinence', 'Nourrisson (moins de 3 ans) : contrôle du sphincter externe pas encore acquis. D’effort (35 %) : plancher pelvien affaibli, pression abdominale (toux, rire, grossesse). Par besoin impérieux (60 %) : vessie irritée (infection, calcul, anxiété). Par regorgement : vessie trop pleine (détrusor qui ne se contracte pas, obstacle comme la prostate). Fonctionnelle : impossible d’arriver à temps. Énurésie : miction complète involontaire la nuit.'],
    ],
    retenir: 'Détrusor = le muscle qui vide ; sphincter interne involontaire, externe volontaire.',
  },
  uretre: {
    nom: 'Urètre masculin', groupe: 'voies', sexe: 'h', couleur: C.uretre, role: 'Évacue l’urine (et le sperme)',
    accroche: 'Long, il traverse la prostate, les muscles du périnée puis le pénis jusqu’à l’ostium externe.',
    fiches: [
      ['Trois parties', 'Partie prostatique (dans la prostate), partie membranacée (à travers les muscles du périnée, avec le sphincter externe), partie spongieuse (dans le pénis).'],
      ['Homme et femme', 'L’urètre féminin est bien plus court : les bactéries remontent plus vite, d’où plus de cystites. Bouton Femme pour le voir.'],
    ],
    retenir: 'Urètre masculin : prostatique, membranacée, spongieuse.',
  },
  uretre_f: {
    nom: 'Urètre féminin', groupe: 'voies', sexe: 'f', couleur: C.uretre, role: 'Évacue l’urine',
    accroche: 'Court (3 à 4 cm), du col de la vessie à l’ostium externe, juste en avant du vagin.',
    fiches: [
      ['Infections', 'Plus court et avec moins de pression : les bactéries remontent plus vite vers la vessie, d’où plus de cystites. Boire beaucoup, et des boissons acides, aide.'],
      ['Sphincters', 'Comme chez l’homme : sphincter lisse au col de la vessie (involontaire), sphincter externe dans le périnée (volontaire).'],
    ],
    retenir: 'Plus court = plus d’infections urinaires.',
    note: 'Forme schématique dessinée pour l’atlas (BodyParts3D est un modèle masculin).',
  },
  arteres_renales: {
    nom: 'Artères rénales', groupe: 'vaisseaux', couleur: '#c8423b', role: 'Apportent le sang à filtrer',
    accroche: 'Branches de l’aorte abdominale, une par rein : elles entrent par le hile.',
    fiches: [
      ['Dans le rein', 'Artère rénale → artères interlobaires (dans les colonnes) → artères arquées (à la jonction cortex-médulla) → artères interlobulaires → artériole glomérulaire afférente → glomérule → artériole efférente → capillaires péritubulaires.'],
      ['Pression élevée', 'Le glomérule est placé entre deux artérioles : la pression y reste haute et pousse la filtration.'],
    ],
    retenir: 'L’artériole afférente entre dans le glomérule, l’efférente en sort.',
  },
  veines_renales: {
    nom: 'Veines rénales', groupe: 'vaisseaux', couleur: '#4f6fa8', role: 'Ramènent le sang filtré',
    accroche: 'Elles sortent par le hile et rejoignent la veine cave inférieure. La gauche, plus longue, passe devant l’aorte.',
    fiches: [['Retour veineux', 'Veines interlobulaires → veines arquées → veines interlobaires → veine rénale → veine cave inférieure.']],
    retenir: 'Artère rénale vient de l’aorte, veine rénale va à la veine cave inférieure.',
  },
  gros_vaisseaux: {
    nom: 'Aorte, veine cave inférieure et vaisseaux iliaques', groupe: 'repere', couleur: '#b9524e', role: 'Repère', opacite: 0.28, toujours: true,
    accroche: 'L’aorte abdominale donne les artères rénales ; la veine cave inférieure reçoit les veines rénales.',
    fiches: [['Repère', 'Les uretères croisent les vaisseaux iliaques à l’entrée du bassin.']],
    retenir: 'Voir la section Cœur et vaisseaux.',
  },
  surrenales: {
    nom: 'Glandes surrénales', groupe: 'repere', couleur: '#e0a24f', role: 'Repère', opacite: 0.45, toujours: true,
    accroche: 'Posées sur le pôle supérieur de chaque rein.',
    fiches: [['Lien avec le rein', 'Le cortex surrénal sécrète l’aldostérone, qui fait réabsorber Na⁺ et eau par le rein. Voir la section Endocrine.']],
    retenir: 'Aldostérone = garder le sel et l’eau.',
  },
  prostate: {
    nom: 'Prostate', groupe: 'repere', sexe: 'h', couleur: '#c98fa0', role: 'Repère', opacite: 0.45, toujours: true,
    accroche: 'Sous la vessie, elle entoure la partie prostatique de l’urètre.',
    fiches: [['Lien avec la vessie', 'Quand elle grossit, elle gêne la vidange de la vessie (incontinence par regorgement).']],
    retenir: 'Prostate grossie = vessie qui se vide mal.',
  },
  squelette: {
    nom: 'Squelette', groupe: 'repere', sexe: 'h', couleur: '#e9e2d3', role: 'Repères osseux', opacite: 0.3,
    accroche: 'Vertèbres T10 à L5, côtes 10 à 12 et bassin.',
    fiches: [['Repère', 'Les reins sont à peu près entre T12 et L3, protégés en arrière par les dernières côtes.']],
    retenir: 'Reins = T12 à L3.',
  },
};
ORGANES.vessie_f = { ...ORGANES.vessie, sexe: 'f', note: 'Vessie de BodyParts3D (modèle masculin) dont la paroi postérieure a été ramenée vers l’avant pour laisser la place au vagin et au col, comme chez la femme.' };
ORGANES.squelette_f = { ...ORGANES.squelette, sexe: 'f', fiches: [...ORGANES.squelette.fiches, ['Bassin', 'Bassin féminin, plus large et plus évasé.']] };

export const ECLATE = {
  rein_d: [-0.35, 0.05, 0.15], nephron: [-0.55, 0, 0.1], corpuscule: [-0.55, 0, 0.3], filtration: [-0.75, 0, 0.3], rein_g: [0.35, 0.05, 0], uretere_d: [-0.18, -0.05, 0.05], uretere_g: [0.18, -0.05, 0], uretere_d_f: [-0.18, -0.05, 0.05], uretere_g_f: [0.18, -0.05, 0],
  vessie: [0, -0.18, 0.15], vessie_f: [0, -0.18, 0.15], uretre: [0, -0.32, 0.2], uretre_f: [0, -0.32, 0.2], arteres_renales: [0, 0.1, 0.3], veines_renales: [0, 0.02, 0.35],
};
