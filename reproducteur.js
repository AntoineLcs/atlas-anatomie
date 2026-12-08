// Appareil reproducteur : cours CM 11 (organes masculins, testicule, spermatogenèse, glandes annexes, érection et éjaculation ;
// ovaire et follicules, utérus, hormones et cycle, contraception). Modèles BodyParts3D pour l'homme ; formes schématiques,
// scrotum, glandes bulbo-urétrales et coupes agrandies dessinés pour l'atlas : outils/reproducteur.py.

export const GROUPES = [
  { id: 'gonades', nom: 'Gonades et coupes' },
  { id: 'voies', nom: 'Voies génitales' },
  { id: 'glandes', nom: 'Glandes annexes' },
  { id: 'externes', nom: 'Organes externes' },
  { id: 'repere', nom: 'Repères' },
];

export const ABSENTS = ['Glandes mammaires (pas dans le cours)', 'Muscles du périnée autres que le diaphragme urogénital'];

const C = { gonade: '#d98b7a', voie: '#7b96bd', glande: '#c98fa0', erectile: '#c9727c', fem: '#d58a9a' };

const HORMONES_H = ['Hormones', 'L’hypothalamus libère la GnRH, qui fait sécréter FSH et LH par l’adénohypophyse. LH → cellules interstitielles (de Leydig) → testostérone. FSH + testostérone → spermatogenèse. Rétrocontrôles : l’inhibine freine la FSH, la testostérone freine la GnRH et la LH.'];

export const ORGANES = {
  // ------------------------------------------------------------------ homme
  testicules: {
    nom: 'Testicules', groupe: 'gonades', sexe: 'h', couleur: C.gonade, role: 'Fabriquent les spermatozoïdes et la testostérone',
    accroche: 'Deux glandes dans le scrotum, hors de l’abdomen : la spermatogenèse a besoin de 34 à 35 °C, un peu moins que le corps.',
    fiches: [
      ['Structure', 'Entouré de la vaginale puis de l’albuginée, qui envoie des septums vers l’intérieur : 200 à 300 lobules, chacun avec 1 à 4 anses de tubules séminifères. Les tubules se jettent dans le rete testis, puis les canalicules efférents mènent à l’épididyme.'],
      ['Deux fonctions', 'Exocrine : les cellules germinales des tubules séminifères font les spermatozoïdes. Endocrine : les cellules interstitielles (de Leydig), entre les tubules, sécrètent la testostérone.'],
      ['Spermatogenèse', '65 à 75 jours pour passer de la cellule souche au spermatozoïde ; environ 300 millions par jour.'],
      HORMONES_H,
    ],
    retenir: 'Tubules séminifères = spermatozoïdes ; cellules de Leydig = testostérone.',
  },
  coupe_testicule: {
    nom: 'Testicule et épididyme (coupe agrandie)', groupe: 'gonades', sexe: 'h', couleur: '#e7b9a4', role: 'Où naissent et mûrissent les spermatozoïdes',
    accroche: 'Agrandi 2 fois, à côté du bassin. Suis le trajet : tubules séminifères → rete testis → canalicules efférents → tête, corps et queue de l’épididyme → conduit déférent.',
    fiches: [
      ['Enveloppes', 'Vaginale (séreuse en deux feuillets) autour ; albuginée, capsule fibreuse blanche, qui forme le médiastinum et les septums.'],
      ['Lobules et tubules', '200 à 300 lobules séparés par les septums. Dans chacun, 1 à 4 anses de tubules séminifères contournés : leur paroi de cellules germinales fabrique les spermatozoïdes. Entre les tubules, les cellules de Leydig font la testostérone.'],
      ['Rete testis et canalicules efférents', 'Les tubules droits se rejoignent en un réseau, le rete testis, dans le médiastinum. Une dizaine de canalicules efférents le relient à la tête de l’épididyme.'],
      ['Épididyme', 'Conduit très pelotonné d’environ 6 mètres, collé au bord postérieur du testicule : tête, corps, queue. Les spermatozoïdes y mûrissent et deviennent mobiles, puis attendent dans la queue.'],
      ['Conduit déférent', 'Il part de la queue de l’épididyme, remonte dans le cordon spermatique, passe par le canal inguinal et rejoint l’arrière de la vessie.'],
    ],
    retenir: 'Tubules → rete testis → efférents → épididyme (6 m, maturation) → déférent.',
    note: 'Schéma dessiné pour l’atlas d’après la coupe du cours (BodyParts3D n’a pas l’intérieur du testicule). Dans le cours, la coupe est sagittale ; ici elle est montrée de face.',
  },
  spermatozoide: {
    nom: 'Spermatozoïde (agrandi)', groupe: 'gonades', sexe: 'h', couleur: '#6c7fb3', role: 'Gamète masculin',
    accroche: 'Agrandi environ 1000 fois, sous la coupe du testicule : 60 µm de long, dont une tête de 4 à 5 µm.',
    fiches: [
      ['Tête', 'Contient le noyau (23 chromosomes). L’acrosome la coiffe : un sac d’enzymes qui permet de traverser l’enveloppe de l’ovocyte.'],
      ['Pièce intermédiaire', 'Pleine de mitochondries : elles fournissent l’énergie (ATP) au flagelle.'],
      ['Flagelle', 'La queue, qui ondule et fait avancer le spermatozoïde.'],
      ['Production', 'Spermatogenèse de 65 à 75 jours, environ 300 millions par jour, dans les tubules séminifères.'],
    ],
    retenir: 'Tête (noyau + acrosome), pièce intermédiaire (mitochondries), flagelle.',
    note: 'Dessiné pour l’atlas, proportions du cours (60 µm, tête 4 à 5 µm).',
  },
  epididymes: {
    nom: 'Épididymes', groupe: 'voies', sexe: 'h', couleur: '#8fa8c8', role: 'Maturation et stockage des spermatozoïdes',
    accroche: 'Collés au bord postérieur de chaque testicule, de leur pôle haut (tête) à leur pôle bas (queue).',
    fiches: [
      ['Structure', 'Un seul conduit d’environ 6 mètres, très pelotonné : tête, corps, queue.'],
      ['Rôle', 'Les spermatozoïdes y mûrissent et deviennent mobiles. Ils sont stockés dans la queue jusqu’à l’éjaculation.'],
    ],
    retenir: 'Épididyme = 6 m de conduit, maturation.',
  },
  scrotum: {
    nom: 'Scrotum', groupe: 'externes', sexe: 'h', couleur: '#d7a58f', role: 'Garde les testicules au frais', opacite: 0.35,
    accroche: 'Sac de peau qui contient les testicules, hors de l’abdomen.',
    fiches: [
      ['Température', 'La spermatogenèse a besoin d’une température de 34 à 35 °C, plus basse que celle du corps (37 °C). Le scrotum rapproche ou éloigne les testicules du corps selon la température.'],
      ['Septum', 'Une cloison sépare les deux testicules, chacun dans sa loge.'],
    ],
    retenir: 'Scrotum = testicules à 34 à 35 °C.',
    note: 'Forme schématique, translucide pour voir les testicules (absente de BodyParts3D).',
  },
  deferents: {
    nom: 'Conduits déférents', groupe: 'voies', sexe: 'h', couleur: '#4f6f9e', role: 'Mènent les spermatozoïdes vers l’urètre',
    accroche: 'De la queue de l’épididyme, ils remontent par le canal inguinal, passent au-dessus de l’uretère et descendent derrière la vessie.',
    fiches: [
      ['Trajet', 'Queue de l’épididyme → cordon spermatique → canal inguinal → paroi latérale du bassin → arrière de la vessie.'],
      ['Ampoule', 'Leur partie terminale élargie, l’ampoule du conduit déférent, rejoint le conduit de la vésicule séminale pour former le conduit éjaculateur.'],
      ['Vasectomie', 'Couper ou ligaturer les conduits déférents empêche les spermatozoïdes d’arriver dans le sperme.'],
    ],
    retenir: 'Déférent + vésicule séminale = conduit éjaculateur.',
  },
  ejaculateurs: {
    nom: 'Conduits éjaculateurs', groupe: 'voies', sexe: 'h', couleur: '#5d7fb0', role: 'Traversent la prostate jusqu’à l’urètre',
    accroche: 'Courts (environ 2 cm), un de chaque côté : ils traversent la prostate et s’ouvrent dans l’urètre prostatique.',
    fiches: [['Formation', 'Chacun naît de la réunion de l’ampoule du conduit déférent et du conduit de la vésicule séminale.']],
    retenir: 'Ils s’ouvrent dans l’urètre prostatique.',
    note: 'Petits tubes dessinés pour l’atlas (absents de BodyParts3D).',
  },
  uretre: {
    nom: 'Urètre masculin', groupe: 'voies', sexe: 'h', couleur: '#d9876a', role: 'Voie commune de l’urine et du sperme',
    accroche: 'Il traverse la prostate, le périnée puis le corps spongieux du pénis jusqu’à l’ostium externe, au bout du gland.',
    fiches: [
      ['Trois parties', 'Prostatique (reçoit les conduits éjaculateurs et ceux de la prostate), membranacée (traverse le plancher du périnée, sphincter externe), spongieuse (dans le corps spongieux, reçoit les glandes bulbo-urétrales).'],
      ['Pendant l’éjaculation', 'Le sphincter interne de la vessie se ferme : le sperme ne remonte pas vers la vessie et l’urine ne passe pas.'],
    ],
    retenir: 'Urètre : prostatique, membranacée, spongieuse.',
  },
  vesicules: {
    nom: 'Vésicules séminales', groupe: 'glandes', sexe: 'h', couleur: '#b8a05a', role: 'Font 60 % du liquide de l’éjaculat',
    accroche: 'Deux glandes derrière la vessie, au-dessus de la prostate.',
    fiches: [
      ['Leur liquide', 'Riche en prostaglandines (font contracter les muscles lisses des voies génitales), en fructose (énergie des spermatozoïdes) et en protéines de coagulation. Environ 60 % de l’éjaculat.'],
      ['Alcalin', 'Le liquide est alcalin : il neutralise l’acidité de l’urètre (urine) et du vagin.'],
      ['Cul-de-sac recto-vésical', 'Le péritoine descend entre la vessie et le rectum, juste au-dessus des vésicules séminales : c’est le point le plus bas de la cavité péritonéale chez l’homme.'],
    ],
    retenir: 'Vésicules séminales = 60 %, fructose, prostaglandines, alcalin.',
  },
  prostate: {
    nom: 'Prostate', groupe: 'glandes', sexe: 'h', couleur: C.glande, role: 'Fait 25 % du liquide de l’éjaculat',
    accroche: 'Sous la vessie, elle entoure l’urètre prostatique ; les conduits éjaculateurs la traversent.',
    fiches: [
      ['Son liquide', 'Acide citrique (énergie, cycle de Krebs), enzymes qui liquéfient le coagulat, séminalplasmine (antibiotique). Environ 25 % de l’éjaculat. Les spermatozoïdes eux-mêmes ne font qu’environ 15 % du volume.'],
      ['Quand elle grossit', 'Elle serre l’urètre et gêne la vidange de la vessie (voir la section Urinaire).'],
    ],
    retenir: 'Prostate = 25 %, acide citrique, enzymes, séminalplasmine.',
  },
  bulbo: {
    nom: 'Glandes bulbo-urétrales', groupe: 'glandes', sexe: 'h', couleur: '#d6a9b6', role: 'Préparent l’urètre',
    accroche: 'Deux petites glandes de la taille d’un pois, sous la prostate, de chaque côté de l’urètre membranacé, dans le diaphragme urogénital.',
    fiches: [['Rôle', 'Avant l’éjaculation, elles libèrent un mucus qui lubrifie et neutralise les traces d’urine acide dans l’urètre.']],
    retenir: 'Bulbo-urétrales = mucus avant l’éjaculation.',
    note: 'Formes dessinées pour l’atlas (absentes de BodyParts3D).',
  },
  caverneux: {
    nom: 'Corps caverneux', groupe: 'externes', sexe: 'h', couleur: C.erectile, role: 'Tissu érectile principal',
    accroche: 'Deux cylindres sur le dos du pénis, qui s’attachent en arrière aux os du bassin.',
    fiches: [
      ['Pénis', 'Les deux corps caverneux (sur le dos) et le corps spongieux (dessous, autour de l’urètre spongieux) forment le corps du pénis ; le corps spongieux se termine par le gland, recouvert par le prépuce.'],
      ['Érection', 'Excitation sexuelle → fibres parasympathiques → libération de monoxyde d’azote (NO) → relâchement des muscles lisses des artères et du tissu érectile → le sang remplit les sinus → les sinus dilatés écrasent les veines : le sang reste.'],
    ],
    retenir: 'Érection = parasympathique + NO, sinus pleins, veines comprimées.',
  },
  spongieux: {
    nom: 'Corps spongieux', groupe: 'externes', sexe: 'h', couleur: '#d98a8f', role: 'Entoure l’urètre',
    accroche: 'Cylindre sous les corps caverneux : il contient l’urètre spongieux et se termine par le gland.',
    fiches: [
      ['Rôle', 'Tissu érectile qui reste plus souple pendant l’érection : l’urètre reste ouvert pour l’éjaculation.'],
      ['Bulbe du pénis', 'Sa partie arrière élargie, fixée sous le diaphragme urogénital : l’urètre y entre.'],
      ['Éjaculation', 'Triple réflexe : le sphincter interne de la vessie se ferme (sympathique) ; les muscles lisses des voies génitales et de l’urètre se contractent (parasympathique) ; les muscles striés du périnée se contractent en rythme (somatique).'],
    ],
    retenir: 'Éjaculation : sympathique, parasympathique et somatique.',
  },
  gland: {
    nom: 'Gland', groupe: 'externes', sexe: 'h', couleur: '#e0a0a0', role: 'Extrémité du pénis',
    accroche: 'Renflement du corps spongieux au bout du pénis ; l’urètre s’ouvre à son sommet (ostium externe). Le prépuce le recouvre.',
    fiches: [
      ['Repères', 'Couronne du gland : son rebord, à la jonction avec le corps du pénis. Ostium externe de l’urètre : l’orifice au sommet du gland.'],
      ['Prépuce', 'Repli de peau qui recouvre le gland (pièce translucide à part).'],
    ],
    retenir: 'Gland = bout du corps spongieux ; l’urètre s’ouvre à son sommet.',
  },
  prepuce: {
    nom: 'Prépuce', groupe: 'externes', sexe: 'h', couleur: '#e8b7a8', role: 'Protège le gland', opacite: 0.45,
    accroche: 'Repli de peau mobile qui recouvre le gland ; il glisse vers l’arrière pendant l’érection.',
    fiches: [['Rôle', 'Il protège la muqueuse du gland. Le retirer chirurgicalement s’appelle la circoncision.']],
    retenir: 'Prépuce = repli de peau sur le gland.',
    note: 'Manchon translucide dessiné pour l’atlas (absent de BodyParts3D).',
  },
  lig_susp: {
    nom: 'Ligament suspenseur du pénis', groupe: 'externes', sexe: 'h', couleur: '#c9b48f', role: 'Attache le pénis à la symphyse',
    accroche: 'Bande fibreuse qui descend du devant de la symphyse pubienne jusqu’au dos du pénis.',
    fiches: [['Rôle', 'Il tient la racine du pénis contre le bassin.']],
    retenir: 'Suspenseur : de la symphyse pubienne au pénis.',
    note: 'Dessiné pour l’atlas (absent de BodyParts3D).',
  },
  diaphragme: {
    nom: 'Diaphragme urogénital', groupe: 'glandes', sexe: 'h', couleur: '#c08a8a', role: 'Plancher musculaire du périnée', opacite: 0.45,
    accroche: 'Lame musculaire tendue entre les deux branches ischio-pubiennes, sous la prostate. L’urètre membranacé la traverse ; les glandes bulbo-urétrales y sont logées.',
    fiches: [['Rôle', 'Il soutient les organes du petit bassin et forme le sphincter externe de l’urètre, sous contrôle volontaire. Ses muscles striés participent à l’éjaculation.']],
    retenir: 'Diaphragme urogénital = sphincter externe, traversé par l’urètre membranacé.',
    note: 'Lame schématique dessinée pour l’atlas (absente de BodyParts3D).',
  },
  // ------------------------------------------------------------------ femme
  ovaires: {
    nom: 'Ovaires', groupe: 'gonades', sexe: 'f', couleur: '#e6b8a2', role: 'Font mûrir les ovocytes et sécrètent les hormones',
    accroche: 'Deux amandes de 3 à 4 cm sur la paroi latérale du petit bassin, sous le pavillon de la trompe.',
    fiches: [
      ['Réserve', '200 000 à 2 millions de follicules à la naissance → environ 40 000 à la puberté → seulement 400 arrivent à maturité et ovulent.'],
      ['Deux fonctions', 'Gamètes : un ovocyte libéré à chaque cycle. Hormones : œstrogènes (follicules), progestérone (corps jaune), relaxine, inhibine.'],
      ['Moyens de fixation', 'Ligament propre de l’ovaire (vers l’utérus), ligament suspenseur (vers la paroi, avec les vaisseaux), mésovarium (repli du ligament large).'],
    ],
    retenir: 'Ovaire = follicules (œstrogènes) puis corps jaune (progestérone).',
    note: 'Forme schématique dessinée pour l’atlas (BodyParts3D est un modèle masculin).',
  },
  coupe_uterus: {
    nom: 'Utérus, trompes et ovaire (coupe agrandie)', groupe: 'gonades', sexe: 'f', couleur: '#c76c74', role: 'Cycle de l’ovaire et paroi de l’utérus',
    accroche: 'Coupe frontale posée à côté du bassin, comme la figure du cours : utérus ouvert, trompes, ovaire droit coupé avec tous les stades des follicules, ovaire gauche entier.',
    fiches: [
      ['Stades des follicules', 'Dans le cortex de l’ovaire : follicule primordial → primaire → secondaire (apparition de l’antrum) → mûr (de De Graaf) → ovulation (l’ovocyte sort avec sa corona radiata) → corps hémorragique → corps jaune → corps blanc (cicatrice).'],
      ['Ovaire', 'Cortex en périphérie (les follicules), médulla au centre (vaisseaux et nerfs).'],
      ['Paroi de l’utérus', 'Endomètre (muqueuse, se renouvelle à chaque cycle), myomètre (muscle épais), périmétrium (séreuse).'],
      ['Régions de l’utérus', 'Fundus (au-dessus des trompes), corps, isthme, col. La cavité utérine se continue par le canal du col, de l’ostium interne à l’ostium externe, qui s’ouvre dans le vagin. Autour du col, le fornix du vagin.'],
      ['Trompe utérine', 'Environ 10 cm : isthme (contre l’utérus), ampoule (lieu habituel de la fécondation), infundibulum en entonnoir bordé de franges qui captent l’ovocyte.'],
      ['Ligaments', 'Ligament large (repli de péritoine, translucide ici), ligament rond (vers le canal inguinal), ligament propre de l’ovaire, ligament suspenseur de l’ovaire. Mésovarium : repli du ligament large qui tient l’ovaire. Ligaments utérosacraux et paracervix : voir « Ligaments du col ».'],
    ],
    retenir: 'Primordial → primaire → secondaire → mûr → ovulation → corps jaune → corps blanc.',
    note: 'Schéma dessiné pour l’atlas d’après les figures du cours, échelle environ 0,7. Les follicules sont agrandis pour être visibles.',
  },
  lig_col: {
    nom: 'Ligaments du col (utérosacraux et paracervix)', groupe: 'voies', sexe: 'f', couleur: '#b9a78f', role: 'Tiennent le col de l’utérus',
    accroche: 'Les ligaments utérosacraux partent du col vers l’arrière, contournent le rectum et s’attachent au sacrum ; le paracervix (ligament cervical transverse) part du col vers la paroi latérale du bassin.',
    fiches: [['Rôle', 'Ils fixent le col et l’empêchent de descendre : ce sont les principaux moyens de soutien de l’utérus, avec le plancher pelvien. Le ligament rond et le ligament large le maintiennent moins solidement.']],
    retenir: 'Utérosacraux vers le sacrum, paracervix vers les côtés.',
    note: 'Bandes schématiques dessinées pour l’atlas.',
  },
  vulve: {
    nom: 'Vulve', groupe: 'externes', sexe: 'f', couleur: '#e0a59c', role: 'Organes génitaux externes',
    accroche: 'Du mont du pubis, devant la symphyse, jusqu’en avant de l’anus. Entre les petites lèvres, le vestibule reçoit l’ostium externe de l’urètre (en avant) et l’ostium du vagin (en arrière).',
    fiches: [
      ['Parties', 'Mont du pubis (coussin de graisse devant la symphyse), grandes lèvres (replis de peau et de graisse), petites lèvres (replis fins sans poils), clitoris (tissu érectile, à l’avant), vestibule avec l’ostium externe de l’urètre et l’ostium du vagin.'],
      ['Clitoris', 'Tissu érectile comme les corps caverneux de l’homme : même réflexe parasympathique, avec monoxyde d’azote.'],
      ['Urètre court', 'L’urètre féminin (3 à 4 cm) s’ouvre juste devant le vagin : les infections urinaires sont plus fréquentes chez la femme.'],
    ],
    retenir: 'D’avant en arrière : clitoris, ostium de l’urètre, ostium du vagin.',
    note: 'Formes schématiques dessinées pour l’atlas (BodyParts3D est un modèle masculin).',
  },
  lig_large: {
    nom: 'Ligament large', groupe: 'gonades', sexe: 'f', couleur: '#e8d6c8', role: 'Repli de péritoine qui tient l’utérus', opacite: 0.35,
    accroche: 'Voile tendu de chaque côté de l’utérus jusqu’à la paroi du bassin ; la trompe court dans son bord haut.',
    fiches: [['Rôle', 'Il maintient l’utérus, les trompes et les ovaires, et laisse passer leurs vaisseaux.']],
    retenir: 'Ligament large = voile de péritoine.',
  },
  trompes: {
    nom: 'Trompes utérines', groupe: 'voies', sexe: 'f', couleur: '#e8b07f', role: 'Captent l’ovocyte, lieu de la fécondation',
    accroche: 'De chaque coin de l’utérus jusqu’au-dessus de l’ovaire, environ 10 cm.',
    fiches: [
      ['Parties', 'Isthme, ampoule, infundibulum (pavillon) bordé de franges.'],
      ['Rôle', 'Les franges balaient l’ovaire et captent l’ovocyte ; la fécondation a lieu le plus souvent dans l’ampoule ; cils et contractions poussent l’œuf vers l’utérus.'],
      ['Grossesse extra-utérine', 'Si l’œuf s’implante dans la trompe : urgence, risque de rupture.'],
    ],
    retenir: 'Fécondation dans l’ampoule.',
    note: 'Forme schématique dessinée pour l’atlas.',
  },
  uterus: {
    nom: 'Utérus', groupe: 'voies', sexe: 'f', couleur: '#c97a84', role: 'Accueille et nourrit l’embryon',
    accroche: 'Organe musculaire creux entre la vessie (devant) et le rectum (derrière), basculé vers l’avant (antéversé, antéfléchi).',
    fiches: [
      ['Régions et paroi', 'Fundus, corps, isthme, col. Paroi : endomètre, myomètre, périmétrium. Voir la coupe agrandie.'],
      ['Cycle de l’endomètre', 'Phase menstruelle (jours 1 à 5, l’endomètre se détache) → phase proliférative ou préovulatoire (les œstrogènes le reconstruisent) → ovulation vers le jour 14 (pic de LH) → phase sécrétoire ou postovulatoire (la progestérone le prépare à l’implantation). Sans fécondation, le corps jaune régresse, la progestérone chute : nouvelles règles.'],
      ['Culs-de-sac', 'Le péritoine se replie devant l’utérus (cul-de-sac vésico-utérin, entre utérus et vessie) et derrière (cul-de-sac recto-utérin, ou de Douglas, entre utérus et rectum, point le plus bas de la cavité péritonéale).'],
      ['Endométriose', 'Du tissu d’endomètre se développe hors de l’utérus (ovaires, trompes, péritoine) et saigne à chaque cycle : douleurs, parfois infertilité. Environ 1 femme sur 10.'],
    ],
    retenir: 'Menstruelle → proliférative (œstrogènes) → ovulation J14 (LH) → sécrétoire (progestérone).',
    note: 'Forme schématique dessinée pour l’atlas.',
  },
  col: {
    nom: 'Col de l’utérus', groupe: 'voies', sexe: 'f', couleur: '#d9a0b4', role: 'Ferme l’utérus vers le vagin',
    accroche: 'Partie basse et étroite de l’utérus, qui avance dans le fond du vagin.',
    fiches: [
      ['Canal du col', 'De l’ostium interne (vers la cavité) à l’ostium externe (dans le vagin). Son mucus change au cours du cycle : plus fluide à l’ovulation.'],
      ['Accouchement', 'Il s’efface et se dilate ; la relaxine aide à l’assouplir.'],
    ],
    retenir: 'Ostium interne en haut, ostium externe dans le vagin.',
    note: 'Forme schématique dessinée pour l’atlas.',
  },
  vagin: {
    nom: 'Vagin', groupe: 'voies', sexe: 'f', couleur: C.fem, role: 'Conduit de la copulation et de l’accouchement',
    accroche: 'Conduit musculaire d’environ 7 cm, aplati d’avant en arrière, entre la vessie et l’urètre (devant) et le rectum (derrière).',
    fiches: [['Paroi', 'Muqueuse plissée (rides du vagin), milieu acide qui protège des infections. En haut, le fornix entoure le col.']],
    retenir: 'Vagin acide ; fornix autour du col.',
    note: 'Forme schématique dessinée pour l’atlas.',
  },
  // ------------------------------------------------------------------ repères
  vessie: {
    nom: 'Vessie', groupe: 'repere', sexe: 'h', couleur: '#d49a5c', role: 'Repère', opacite: 0.35, toujours: true,
    accroche: 'Devant l’utérus chez la femme, au-dessus de la prostate chez l’homme.',
    fiches: [['Repère', 'Voir la section Urinaire.']],
    retenir: 'Vessie devant, rectum derrière.',
  },
  rectum: {
    nom: 'Rectum', groupe: 'repere', couleur: '#b07a5a', role: 'Repère', opacite: 0.3, toujours: true,
    accroche: 'Derrière l’utérus et le vagin chez la femme, derrière la prostate et les vésicules séminales chez l’homme.',
    fiches: [['Repère', 'Le toucher rectal permet de palper la prostate.']],
    retenir: 'Prostate palpable par le rectum.',
  },
  squelette: {
    nom: 'Bassin', groupe: 'repere', sexe: 'h', couleur: '#e9e2d3', role: 'Repères osseux', opacite: 0.3,
    accroche: 'Vertèbres L3 à L5, sacrum et os coxaux.',
    fiches: [['Repère', 'Le petit bassin contient la vessie, le rectum et les organes génitaux internes.']],
    retenir: 'Organes génitaux internes = petit bassin.',
  },
};
ORGANES.vessie_f = { ...ORGANES.vessie, sexe: 'f' };
ORGANES.squelette_f = { ...ORGANES.squelette, sexe: 'f', fiches: [...ORGANES.squelette.fiches, ['Bassin féminin', 'Plus large et plus évasé : il laisse passer le bébé. La relaxine assouplit la symphyse pubienne en fin de grossesse.']] };
ORGANES.ovaires.fiches.push(['Hormones et cycle', 'FSH : fait grandir les follicules. LH : déclenche l’ovulation (pic vers le jour 14) et forme le corps jaune. Œstrogènes : développement des organes génitaux et caractères sexuels, anabolisme des protéines, baisse du cholestérol, freinent FSH et LH en début de cycle. Progestérone : prépare l’endomètre à l’implantation et les seins, freine GnRH et LH. Relaxine : calme les contractions de l’utérus, assouplit la symphyse et le col. Inhibine : freine la FSH.']);
ORGANES.ovaires.fiches.push(['Contraception', 'Efficacité en usage courant : pilule 98 à 99,5 %, stérilet 96 à 98,5 %, diaphragme environ 90 %. La pilule apporte œstrogènes et progestatif, qui bloquent le pic de LH et donc l’ovulation.']);

// Légendes du cours : la coupe sagittale de l'homme (CM 11, diapo 37), tous les termes entourés en même temps (bouton « Légendes »).
// [étiquette, organe, partie (ou null), pointe de la flèche en mm patient, côté de l'étiquette (g/d, comme sur la diapo)].
// Pointes choisies vue de droite sur les pièces visibles : outils/sagittale_h.py.
export const LEGENDE = {
  nom: 'Coupe sagittale du cours (diapo 37)', sexe: 'h',
  vue: [-1, 0.05, 0.12],   // caméra du côté droit du patient : l'avant à droite de l'écran, comme la diapo
  translucides: ['prostate', 'spongieux'],   // pour voir les conduits éjaculateurs et l'urètre spongieux, comme dans la coupe
  cacher: ['coupe_testicule', 'spermatozoide'],   // coupes agrandies posées à droite du bassin : elles boucheraient la vue
  items: [
    ['Vésicule séminale', 'vesicules', "Vésicule séminale droite", [-31.74, -58.6, 810.6], 'g'],
    ['Ampoule du conduit déférent', 'deferents', "Ampoule du conduit déférent droit", [-18.77, -55.0, 817.8], 'g'],
    ['Conduit éjaculateur', 'ejaculateurs', null, [-2.34, -80.6, 781.4], 'g'],
    ['Épididyme', 'epididymes', "Épididyme droit", [-26.2, -152.2, 721.4], 'g'],
    ['Testicule', 'testicules', "Testicule · côté droit", [-30.78, -152.2, 705.4], 'g'],
    ['Conduit déférent', 'deferents', "Conduit déférent droit", [-59.98, -147.4, 832.2], 'd'],
    ['Prostate', 'prostate', null, [-17.87, -79.0, 783.0], 'd'],
    ['Corps caverneux', 'caverneux', null, [-13.51, -137.4, 780.6], 'd'],
    ['Partie spongieuse de l’urètre', 'uretre', "Partie spongieuse", [-2.12, -176.6, 747.4], 'd'],
    ['Pénis', 'caverneux', null, [-12.06, -179.4, 759.4], 'd'],
    ['Corps spongieux du pénis', 'spongieux', "Corps spongieux du pénis", [-6.83, -128.6, 768.2], 'd'],
    ['Couronne du gland', 'gland', "Couronne du gland", [-10.33, -197.8, 734.6], 'd'],
    ['Gland du pénis', 'gland', "Gland du pénis", [-12.46, -186.6, 719.0], 'd'],
    ['Prépuce', 'prepuce', null, [-20.42, -187.4, 730.6], 'd'],
    ['Ostium externe de l’urètre', 'gland', null, [-0.69, -184.98, 707.61], 'd'],
  ],
  courts: { 'Ampoule du conduit déférent': 'Ampoule du déférent', 'Partie spongieuse de l’urètre': 'Urètre spongieux', 'Corps spongieux du pénis': 'Corps spongieux', 'Ostium externe de l’urètre': 'Ostium externe', 'Conduit éjaculateur': 'C. éjaculateur', 'Vésicule séminale': 'Vésicule sémin.' },
};

export const ECLATE = {
  testicules: [0, -0.12, 0.25], epididymes: [0, -0.1, 0.3], scrotum: [0, -0.2, 0.2], deferents: [0, 0.02, 0.2], vesicules: [0, 0.05, -0.25],
  ejaculateurs: [0, 0.02, -0.15], prostate: [0, -0.04, -0.05], bulbo: [0, -0.1, -0.1], uretre: [0, -0.14, 0.1], caverneux: [0, -0.05, 0.4],
  spongieux: [0, -0.12, 0.45], gland: [0, -0.15, 0.55], coupe_testicule: [-0.25, 0, 0.1], spermatozoide: [-0.25, -0.1, 0.1],
  ovaires: [0, 0.02, -0.2], trompes: [0, 0.12, -0.05], uterus: [0, 0.18, 0.2], col: [0, 0.02, 0.15], vagin: [0, -0.18, 0.1],
  coupe_uterus: [-0.25, 0.05, 0.1], vulve: [0, -0.25, 0.25], lig_col: [0, 0.05, -0.25], prepuce: [0, -0.2, 0.65], diaphragme: [0, -0.12, -0.2], lig_susp: [0, 0.05, 0.35], lig_large: [-0.25, 0.05, 0],
};
