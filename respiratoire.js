// Appareil respiratoire : résumé des cours CM 3 (Appareil respiratoire) et CM 2.2 (histologie du poumon).
// "note" signale une hypothèse ou une limite du modèle 3D.

export const GROUPES = [
  { id: 'haut', nom: 'Voies aériennes supérieures' },
  { id: 'bas', nom: 'Voies aériennes inférieures' },
  { id: 'poumon', nom: 'Poumons (5 lobes)' },
  { id: 'vaisseau', nom: 'Vaisseaux pulmonaires' },
  { id: 'muscle', nom: 'Muscle de la respiration' },
  { id: 'repere', nom: 'Repères' },
];

export const ABSENTS = ['Cartilages cricoïde et aryténoïdes', 'Plèvres', 'Sinus paranasaux'];

const SURFACTANT = 'Les pneumocytes de type 2 (60 % des cellules) sécrètent le surfactant, qui abaisse la tension superficielle et empêche l’alvéole de se collaber. Les pneumocytes de type 1 (40 % des cellules, 95 % de la surface) assurent les échanges gazeux.';

export const ORGANES = {
  bouche: {
    nom: 'Bouche (dents et gencives)', groupe: 'haut', couleur: '#efe6d2', role: 'Voie d’air accessoire',
    accroche: 'Cavité orale au 1/3 inférieur de la face : les 2 arcades dentaires (28 dents définitives) et leurs gencives.',
    fiches: [
      ['Situation', '1/3 inférieur de la face, sous les cavités nasales, au-dessus de la région hyoïdienne, devant l’oropharynx.'],
      ['Forme', 'Orifice antérieur : fente orale. Orifice postérieur : isthme du gosier. Parois : lèvres (avant), joues (côtés), palais dur et voile (haut), langue et plancher (bas).'],
      ['Constitution', 'Les arcades dentaires séparent le vestibule oral (devant) de la cavité orale proprement dite (derrière). Par demi-arcade : 2 incisives, 1 canine, 2 prémolaires, 2 molaires (dents de sagesse non modélisées).'],
      ['Palais', 'Paroi supérieure de la bouche, entre fosses nasales et cavité orale. Palais osseux en avant, voile et luette en arrière : le voile ferme les choanes pendant la déglutition et la phonation.'],
      ['Langue', 'Pyramide triangulaire sur le plancher oral, divisée par le V lingual (1/3 postérieur fixe, 2/3 antérieurs mobiles). 4 muscles extrinsèques (position) et 4 intrinsèques (forme).'],
    ],
    retenir: 'On respire normalement par le nez ; la bouche prend le relais à l’effort ou quand le nez est bouché.',
    note: 'les dents et les gencives ; la langue et le palais sont dans la section digestive.',
  },
  pharynx: {
    nom: 'Pharynx', groupe: 'haut', couleur: '#d88f86', role: 'Carrefour aéro-digestif',
    accroche: 'Conduit musculaire derrière les fosses nasales, la bouche et le larynx : l’air et les aliments s’y croisent.',
    fiches: [
      ['Situation', 'Devant la colonne vertébrale, de l’occipital à C6. Carrefour des voies respiratoires et digestives.'],
      ['Rapports', 'En avant : fosses nasales, bouche et larynx. Sur les côtés : paquet vasculo-nerveux du cou.'],
      ['Forme', 'Demi-cylindre ouvert en avant. 3 étages : nasopharynx, oropharynx, laryngopharynx. 3 orifices : choanes, isthme du gosier, margelle du larynx.'],
      ['Constitution', 'Muqueuse lisse et rosée, tunique fibreuse attachée au crâne, 3 muscles constricteurs, adventice (aponévrose péripharyngienne).'],
      ['Vascularisation', 'Artère et veine pharyngiennes ascendantes. Innervation : nerfs IX et X.'],
      ['Déglutition', 'Le voile et le larynx s’élèvent, l’épiglotte descend, le muscle crico-pharyngien se relâche ; les 3 constricteurs poussent le bol vers l’œsophage.'],
    ],
    retenir: 'Pendant la déglutition, l’épiglotte ferme le larynx : les aliments vont dans l’œsophage, pas dans la trachée.',
    note: 'Modèle Z-Anatomy (CC BY-SA 4.0), calé sur BodyParts3D.',
  },
  nez: {
    nom: 'Nez', groupe: 'haut', couleur: '#e9c9b4', role: 'Filtre et réchauffe l’air',
    accroche: 'Pyramide à base triangulaire au centre de la face, soutenue par un squelette d’os et de cartilages.',
    fiches: [
      ['Situation', 'Au centre de la face.'],
      ['Rapports', 'Entre le front, les deux joues et la lèvre supérieure.'],
      ['Configuration', 'Racine, dos, ailes, pointe, base. Narines garnies de vibrisses.'],
      ['Constitution', '3 étages : os nasal en haut (soutien), cartilage triangulaire au milieu, cartilage alaire en bas (forme variable). Muscles peauciers : valve nasale.'],
    ],
    retenir: 'Le modèle montre le squelette du nez : les deux os nasaux et les cartilages.',
    note: 'Pièce regroupant les os nasaux et les cartilages du nez.',
  },
  cavites: {
    nom: 'Cavités nasales', groupe: 'haut', couleur: '#d9a7a0', role: 'Filtre, réchauffement, olfaction',
    accroche: 'Deux couloirs séparés par la cloison, qui mènent l’air du nez jusqu’aux choanes.',
    fiches: [
      ['Situation', 'Médiane, au tiers moyen de la face.'],
      ['Rapports', 'Entre la base du crâne et le palais, entre les orbites et les maxillaires.'],
      ['Configuration', 'Orifice antérieur piriforme, orifices postérieurs : les choanes. Cloison : vomer et septum cartilagineux. Paroi latérale : 3 cornets et 3 méats.'],
      ['Constitution', 'Muqueuse avec une tache jaune olfactive (étage olfactif) et une tache vasculaire (épistaxis). Les sinus paranasaux s’ouvrent dans les méats.'],
    ],
    retenir: 'Une fracture de la lame criblée peut entraîner une anosmie (perte de l’odorat).',
    note: 'Le modèle montre le vomer (cloison) et les deux cornets inférieurs.',
  },
  hyoide: {
    nom: 'Os hyoïde', groupe: 'haut', couleur: '#efe6d3', role: 'Suspend le larynx',
    accroche: 'Petit os en fer à cheval du cou, auquel le larynx est suspendu.',
    fiches: [
      ['Situation', 'Région antérieure du cou, au-dessus du larynx.'],
      ['Rapports', 'Relié au cartilage thyroïde par la membrane thyro-hyoïdienne. Insertion des muscles infra- et supra-hyoïdiens.'],
    ],
    retenir: 'C’est le seul os du larynx : « 1 os, 6 cartilages ».',
  },
  larynx: {
    nom: 'Larynx (cartilage thyroïde)', groupe: 'haut', couleur: '#cfe0e6', role: 'Phonation et conduction',
    accroche: 'Tonnelet mobile du cou (4 × 4 × 3 cm) qui contient les cordes vocales.',
    fiches: [
      ['Situation', 'Région antérieure du cou, de C4 à C6.'],
      ['Rapports', 'Entre le pharynx et la trachée. En avant : muscles infra-hyoïdiens. Sur les côtés : gaine carotidienne.'],
      ['Configuration', 'Proéminence laryngée (pomme d’Adam), plus haute et plus étroite chez la femme. Mobile à la déglutition, vibre à la phonation.'],
      ['Constitution', '1 os, 6 cartilages (épiglottique, thyroïde, cricoïde, aryténoïdes, corniculés, cunéiformes), 2 membranes, 6 ligaments, 8 muscles intrinsèques.'],
      ['Étages', '3 plis (ary-épiglottique, vestibulaire, vocal) et 3 étages : supraglottique, glottique, infraglottique. La glotte est l’espace qui vibre.'],
      ['Innervation', 'Nerf laryngé récurrent (branche du nerf vague) : sa paralysie donne une dysphonie.'],
    ],
    retenir: 'La voix naît de la vibration de la glotte : tension des plis vocaux et mouvement des aryténoïdes.',
    note: 'Le modèle montre le cartilage thyroïde (BodyParts3D) et l’épiglotte (Modèle Z-Anatomy (CC BY-SA 4.0), calé sur BodyParts3D).',
  },
  trachee: {
    nom: 'Trachée', groupe: 'bas', couleur: '#d7e7ea', role: 'Conduction de l’air',
    accroche: 'Long tube rectiligne médian (11 à 12 cm), armé d’anneaux de cartilage ouverts en arrière.',
    fiches: [
      ['Situation', 'Médiane : région antérieure du cou (C6-C7) puis médiastin antéro-supérieur (T1-T4).'],
      ['Rapports', 'En avant : thyroïde, thymus, sternum. En arrière : œsophage. Sur les côtés : crosse de l’aorte (G) et azygos (D).'],
      ['Configuration', 'Diamètre d’un auriculaire. 2 rétrécissements : glande thyroïde et aorte. Se divise à la carina (T4).'],
      ['Constitution', '15 à 20 anneaux cartilagineux sur les 3/4 avant, membrane fibreuse et muscle trachéal sur le 1/4 arrière. Muqueuse respiratoire ciliée.'],
      ['Histologie', 'Épithélium pseudostratifié cilié avec cellules caliciformes (mucus).'],
    ],
    retenir: 'La paroi arrière est membraneuse et mince : c’est là qu’une fistule avec l’œsophage peut se former.',
  },
  bronches: {
    nom: 'Arbre bronchique', groupe: 'bas', couleur: '#f2f0ea', role: 'Distribue l’air dans les poumons',
    accroche: 'De la carina aux alvéoles : bronches principales, lobaires, segmentaires, puis bronchioles.',
    fiches: [
      ['Bronches principales', 'Droite : courte (2,5 cm) et verticale. Gauche : longue (5 cm) et horizontale. L’angle entre les deux doit rester sous 90°.'],
      ['Segmentation', 'Bronche principale → lobaire → segmentaire → bronchiole terminale → bronchiole respiratoire → canal alvéolaire → sac alvéolaire → alvéoles.'],
      ['Constitution', 'Bronches : anneaux de cartilage incomplets, épithélium pseudostratifié cilié. Bronchioles : plus de cartilage, épithélium cubique, muscle lisse en spirale.'],
      ['Segments', 'Poumon droit : 3 lobes, 10 segments (B1 à B10). Poumon gauche : 2 lobes, 9 segments (B1+2 apico-postérieur, B4-B5 = lingula). Chaque bronche segmentaire ventile un segment, unité chirurgicale du poumon.'],
      ['Commande', 'Sympathique (adrénaline) : bronchodilatation. Parasympathique et histamine : bronchoconstriction.'],
    ],
    retenir: 'La bronche droite est plus verticale : un corps étranger inhalé y tombe plus souvent.',
    note: 'Bronches lobaires et segmentaires : modèle Z-Anatomy calé sur BodyParts3D. À gauche, B7 et B8 sont parfois réunies en un tronc basal antéro-médial.',
  },
  lobe_sup_d: {
    nom: 'Lobe supérieur droit', groupe: 'poumon', couleur: '#e7a3a5', role: 'Échanges gazeux',
    accroche: 'Lobe du haut du poumon droit, séparé du lobe moyen par la scissure horizontale.',
    fiches: [
      ['Poumon droit', '3 lobes, 10 segments, 2 scissures (oblique et horizontale). Plus volumineux que le gauche.'],
      ['Situation', 'Hémithorax droit. L’apex dépasse la 1re côte de 1 à 2 cm dans le cou.'],
      ['Rapports', 'En dehors : côtes et espaces intercostaux. En dedans : cœur droit et troncs veineux (veine cave supérieure, azygos). En haut : vaisseaux subclaviers.'],
      ['Histologie', SURFACTANT],
    ],
    retenir: 'Une tumeur de l’apex peut comprimer les nerfs du cou : syndrome de Pancoast.',
  },
  lobe_moy: {
    nom: 'Lobe moyen', groupe: 'poumon', couleur: '#dc8f93', role: 'Échanges gazeux',
    accroche: 'Lobe propre au poumon droit, coincé entre les scissures horizontale et oblique.',
    fiches: [
      ['Situation', 'Partie antérieure et moyenne du poumon droit.'],
      ['Configuration', 'Limité en haut par la scissure horizontale (transverse), en bas et en arrière par la scissure oblique.'],
      ['Histologie', SURFACTANT],
    ],
    retenir: 'Seul le poumon droit a un lobe moyen. À gauche, la lingula du lobe supérieur occupe sa place.',
  },
  lobe_inf_d: {
    nom: 'Lobe inférieur droit', groupe: 'poumon', couleur: '#d4878c', role: 'Échanges gazeux',
    accroche: 'Grand lobe postérieur et basal du poumon droit, posé sur la coupole diaphragmatique.',
    fiches: [
      ['Situation', 'Bas et arrière de l’hémithorax droit.'],
      ['Rapports', 'En bas : coupole diaphragmatique droite, et au-delà le foie. En arrière : côtes.'],
      ['Configuration', 'Séparé des lobes supérieur et moyen par la scissure oblique.'],
      ['Plèvre', 'Le sac pleural déborde le poumon vers le bas : le cul-de-sac costo-diaphragmatique, où s’accumule le liquide d’une pleurésie.'],
    ],
    retenir: 'Le diaphragme assure environ 75 % du volume d’air d’une inspiration normale.',
  },
  lobe_sup_g: {
    nom: 'Lobe supérieur gauche', groupe: 'poumon', couleur: '#e9adae', role: 'Échanges gazeux',
    accroche: 'Lobe du haut du poumon gauche, creusé par l’incisure cardiaque et prolongé par la lingula.',
    fiches: [
      ['Poumon gauche', '2 lobes, 9 segments, 1 seule scissure (oblique). Indenté par le cœur.'],
      ['Rapports', 'En dedans : cœur gauche et troncs artériels (crosse de l’aorte). En dehors : côtes.'],
      ['Configuration', 'Incisure cardiaque sur le bord antérieur, lingula en dessous.'],
      ['Couleur', 'Rose chez le sujet sain, il devient gris par accumulation de poussières.'],
    ],
    retenir: 'L’incisure cardiaque explique pourquoi le poumon gauche est plus petit.',
  },
  lobe_inf_g: {
    nom: 'Lobe inférieur gauche', groupe: 'poumon', couleur: '#d98e92', role: 'Échanges gazeux',
    accroche: 'Lobe postérieur et basal du poumon gauche, au-dessus de la coupole gauche.',
    fiches: [
      ['Situation', 'Bas et arrière de l’hémithorax gauche.'],
      ['Rapports', 'En bas : coupole diaphragmatique gauche, et au-delà l’estomac et la rate.'],
      ['Hile', 'Sur la face médiale : bronche principale, artère pulmonaire, 2 veines pulmonaires, vaisseaux et nerfs bronchiques.'],
      ['Membrane alvéolo-capillaire', '0,5 µm d’épaisseur. 300 millions d’alvéoles, soit 70 m² d’échanges.'],
    ],
    retenir: 'Le hile est à mi-hauteur, décalé vers l’arrière du poumon.',
  },
  art_pulm: {
    nom: 'Artères pulmonaires', groupe: 'vaisseau', couleur: '#5b7fc4', role: 'Vascularisation fonctionnelle',
    accroche: 'Elles amènent le sang pauvre en oxygène du cœur droit jusqu’aux alvéoles.',
    fiches: [
      ['Trajet', 'Tronc pulmonaire puis artères droite et gauche qui entrent par le hile.'],
      ['Ramification', 'L’arborisation des artères pulmonaires suit la segmentation des bronches.'],
      ['Double vascularisation', 'Fonctionnelle : artères et veines pulmonaires (échanges gazeux). Trophique : artères et veines bronchiques (nourrissent le poumon).'],
      ['Hypoxie', 'Dans le poumon, un manque d’oxygène fait contracter les vaisseaux fonctionnels : le sang est envoyé vers les zones bien ventilées.'],
    ],
    retenir: 'Exception à retenir : ce sont des artères qui transportent du sang pauvre en oxygène, d’où le bleu.',
  },
  veines_pulm: {
    nom: 'Veines pulmonaires', groupe: 'vaisseau', couleur: '#c8474b', role: 'Retour du sang oxygéné',
    accroche: 'Elles ramènent le sang oxygéné des poumons vers le cœur gauche.',
    fiches: [
      ['Trajet', '2 veines pulmonaires par poumon sortent du hile et rejoignent l’atrium gauche.'],
      ['Rapports', 'En avant des bronches principales, avec les artères pulmonaires.'],
    ],
    retenir: 'Ce sont des veines qui transportent du sang riche en oxygène, d’où le rouge.',
  },
  diaphragme: {
    nom: 'Diaphragme', groupe: 'muscle', couleur: '#c4675d', role: 'Muscle principal de l’inspiration', opacite: 0.55,
    accroche: 'Cloison musculo-aponévrotique en dôme qui sépare le thorax de l’abdomen.',
    fiches: [
      ['Forme', 'Dôme à concavité inférieure. Centre tendineux à 3 folioles. Coupole droite plus haute (le foie est dessous).'],
      ['Insertions', 'Partie sternale (processus xiphoïde), partie costale (côtes 7 à 12), partie lombale (piliers droit L2-L3 et gauche L2).'],
      ['Orifices', 'Hiatus œsophagien (musculaire) : œsophage et nerfs vagues. Hiatus aortique (tendineux) : aorte et conduit thoracique. Orifice de la veine cave inférieure.'],
      ['Action', 'Il se contracte et descend : 75 % du volume d’une inspiration normale, jusqu’à 10 cm de descente en inspiration forcée.'],
      ['Innervation', 'Nerf phrénique, issu du plexus cervical.'],
    ],
    retenir: 'L’expiration normale est passive : le diaphragme se relâche et les poumons se rétractent.',
  },
  intercost_ext: {
    nom: 'Intercostaux externes', groupe: 'repere', couleur: '#b8665e', role: 'Inspiration', opacite: 0.55,
    accroche: 'Muscles tendus entre les côtes, obliques en bas et en dedans.',
    fiches: [
      ['Action', 'Ils soulèvent les côtes : 25 % du volume d’une inspiration normale.'],
      ['Innervation', 'Nerfs intercostaux.'],
      ['Inspiration forcée', 'S’ajoutent les muscles accessoires : petit pectoral, sterno-cléido-mastoïdiens, scalènes.'],
    ],
    retenir: 'Externes = inspiration.',
  },
  intercost_int: {
    nom: 'Intercostaux internes', groupe: 'repere', couleur: '#9e5850', role: 'Expiration forcée', opacite: 0.55,
    accroche: 'Couche plus profonde, oblique en bas et en dehors.',
    fiches: [
      ['Action', 'Ils abaissent les côtes lors de l’expiration forcée, avec les muscles abdominaux (droit, obliques, transverse).'],
      ['Innervation', 'Nerfs intercostaux.'],
    ],
    retenir: 'Internes = expiration forcée. L’expiration normale, elle, n’utilise aucun muscle.',
  },
  coeur: {
    nom: 'Cœur', groupe: 'repere', couleur: '#b5525a', role: 'Repère du médiastin', opacite: 0.5, toujours: true,
    accroche: 'Entre les deux poumons, il creuse l’incisure cardiaque du poumon gauche.',
    fiches: [
      ['Repère', 'Le poumon droit est en rapport avec le cœur droit, le poumon gauche avec le cœur gauche. Il sera détaillé dans la section angiologie.'],
    ],
    retenir: 'Il reste affiché en transparence pour situer les poumons.',
  },
  squelette: {
    nom: 'Cage thoracique', groupe: 'repere', couleur: '#e9e2d3', role: 'Repères osseux', opacite: 0.45,
    accroche: 'Côtes 1 à 12, sternum et vertèbres C3 à L1.',
    fiches: [
      ['Repères', 'Les poumons occupent l’hémithorax de la côte 1 à la côte 10. Le larynx est en regard de C4-C6, la carina de T4.'],
    ],
    retenir: 'Les plèvres descendent plus bas que les poumons (jusqu’à T11-L1 en arrière).',
  },
};

export const ECLATE = {   // vue éclatée : planche lisible de face (poumons sur les côtés, vaisseaux en bas)
  bouche: [0, 0.22, 0.1], pharynx: [0.02, 0.16, -0.2], nez: [-0.3, 0.12, 0.05], cavites: [0.3, 0.12, 0.1], hyoide: [-0.32, 0.02, 0.1], larynx: [0.32, 0.05, 0.1],
  trachee: [0, 0.1, 0.15], bronches: [0, 0.02, 0.35],
  lobe_sup_d: [-0.78, 0.31, 0], lobe_moy: [-1.07, 0, 0.1], lobe_inf_d: [-0.77, -0.33, -0.05],
  lobe_sup_g: [0.77, 0.34, 0], lobe_inf_g: [0.74, -0.35, -0.05],
  art_pulm: [-0.5, -1.05, 0.1], veines_pulm: [0.5, -1.05, 0.1], diaphragme: [0, -1.4, 0.1],
};
