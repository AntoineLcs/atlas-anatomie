// Articulations : résumé du cours CM 5 (arthrologie).
// Capsules, ligaments, disques et ménisques : modèles Z-Anatomy (CC BY-SA 4.0) calés sur BodyParts3D (outils/articulations.py).
// Membres : côté droit seulement.

export const GROUPES = [
  { id: 'axe', nom: 'Tête, colonne et bassin' },
  { id: 'ms', nom: 'Membre supérieur droit' },
  { id: 'mi', nom: 'Membre inférieur droit' },
  { id: 'repere', nom: 'Repères' },
];

export const ABSENTS = ['Sutures du crâne', 'Membranes synoviales', 'Articulations des doigts et orteils'];

const SYNOVIALE = 'Articulation synoviale (diarthrose) : surfaces articulaires couvertes de cartilage hyalin, capsule articulaire (membrane fibreuse), ligaments, membrane synoviale qui sécrète le liquide synovial. Parfois un disque ou des ménisques en fibrocartilage.';
const C = { capsule: '#d9c9a3', lig: '#c9a35f', disque: '#8fb8c9', membrane: '#b9a6c9' };

export const ORGANES = {
  atm: {
    nom: 'Articulation temporo-mandibulaire', groupe: 'axe', couleur: C.capsule, role: 'Mastication et parole',
    accroche: 'Entre le condyle de la mandibule et l’os temporal, avec un disque articulaire entre les deux.',
    fiches: [
      ['Type', 'Synoviale bicondylaire (2 articulations droite et gauche qui travaillent ensemble).'],
      ['Disque', 'Disque en fibrocartilage : il rend les surfaces concordantes (congruence) et divise l’articulation en 2 étages.'],
      ['Structure', SYNOVIALE],
    ],
    retenir: 'Disque et ménisques en fibrocartilage améliorent la congruence ; un disque abîmé peut bloquer l’articulation.',
  },
  disques: {
    nom: 'Disques intervertébraux', groupe: 'axe', couleur: C.disque, role: 'Amortissent la colonne',
    accroche: '23 disques entre les corps vertébraux, de C2-C3 à L5-S1 : un anneau fibreux autour d’un noyau pulpeux.',
    fiches: [
      ['Type', 'Amphiarthrose (articulation cartilagineuse) de type symphyse : mobilité faible, de 0 à ±.'],
      ['Constitution', 'Anneau fibreux en fibrocartilage (collagène I et II, résistant à la traction) et noyau pulpeux central, riche en eau.'],
      ['Rôle', 'Amortir les charges et permettre de petits mouvements entre 2 vertèbres ; additionnés, ils donnent la mobilité de la colonne.'],
    ],
    retenir: 'Disque intervertébral = fibrocartilage, comme les ménisques et les bourrelets.',
  },
  lig_rachis: {
    nom: 'Ligaments de la colonne', groupe: 'axe', couleur: C.lig, role: 'Tiennent les vertèbres',
    accroche: 'Ligaments longitudinaux devant et derrière les corps vertébraux, ligaments jaunes entre les lames, ligaments épineux en arrière.',
    fiches: [
      ['Longitudinaux', 'Antérieur, devant les corps vertébraux ; postérieur, dans le canal vertébral, derrière les corps.'],
      ['Arc postérieur', 'Ligaments jaunes (élastiques) entre les lames, ligaments interépineux et supra-épineux, prolongés au cou par le ligament nucal.'],
      ['Ligament', 'Tissu conjonctif dense : fibres de collagène alignées sur le grand axe, 2/3 d’eau, fibroblastes. Il relie os à os.'],
    ],
    retenir: 'Ligament = os à os ; tendon = muscle à os.',
  },
  symphyse: {
    nom: 'Symphyse pubienne', groupe: 'axe', couleur: C.disque, role: 'Ferme le bassin en avant',
    accroche: 'Union des 2 os pubis par un disque interpubien en fibrocartilage.',
    fiches: [
      ['Type', 'Amphiarthrose (cartilagineuse) de type symphyse : presque immobile.'],
      ['Classification', 'Synostoses (osseuses, immobiles) ; synarthroses (fibreuses : sutures, syndesmoses) ; amphiarthroses (cartilagineuses : synchondroses, symphyses) ; diarthroses (synoviales, mobiles).'],
    ],
    retenir: 'Symphyse pubienne et disques intervertébraux sont des symphyses.',
  },
  bassin_ligs: {
    nom: 'Ligaments du bassin', groupe: 'axe', couleur: C.lig, role: 'Ceinture pelvienne',
    accroche: 'Ils solidarisent le sacrum et les os coxaux : la ceinture pelvienne fixe le membre inférieur.',
    fiches: [
      ['Sacro-iliaques', 'Ligaments antérieurs, postérieurs et interosseux autour de l’articulation sacro-iliaque, très peu mobile.'],
      ['À distance', 'Ligaments sacro-tubéral et sacro-épineux, ilio-lombaux ; membrane obturatrice qui ferme le foramen obturé.'],
    ],
    retenir: 'Ceinture pelvienne : elle fixe le membre inférieur au tronc.',
  },
  sterno_clav: {
    nom: 'Articulation sterno-claviculaire', groupe: 'ms', couleur: C.capsule, role: 'Seul lien du bras au tronc',
    accroche: 'Entre la clavicule et le manubrium du sternum, avec un disque articulaire.',
    fiches: [
      ['Type', 'Synoviale en selle (biaxiale), rendue plus concordante par son disque.'],
      ['Ligaments', 'Sterno-claviculaires antérieur et postérieur, interclaviculaire.'],
    ],
    retenir: 'C’est la seule articulation qui relie le membre supérieur au squelette du tronc.',
  },
  acromio: {
    nom: 'Articulation acromio-claviculaire', groupe: 'ms', couleur: C.lig, role: 'Ceinture scapulaire',
    accroche: 'Entre l’acromion de la scapula et la clavicule, tenue par les ligaments coraco-claviculaires.',
    fiches: [
      ['Type', 'Synoviale plane (arthrodie) : petits glissements.'],
      ['Ligaments', 'Acromio-claviculaire et, à distance, coraco-claviculaires : trapézoïde et conoïde.'],
    ],
    retenir: 'Arthrodie = surfaces planes, simples glissements.',
  },
  epaule: {
    nom: 'Articulation scapulo-humérale (épaule)', groupe: 'ms', couleur: C.capsule, role: 'Oriente le bras',
    accroche: 'Tête de l’humérus contre la cavité glénoïdale de la scapula, agrandie par le bourrelet glénoïdal.',
    fiches: [
      ['Type', 'Sphéroïde ou énarthrose : multiaxiale, 3 axes de mouvement.'],
      ['Mouvements', 'Flexion-extension, abduction-adduction, rotations médiale et latérale, circumduction.'],
      ['Stabilité', 'Grande mobilité mais instable : paradoxe articulaire. Bourrelet glénoïdal (fibrocartilage), capsule lâche, ligaments gléno-huméraux et coraco-huméral.'],
      ['Structure', SYNOVIALE],
    ],
    retenir: 'Sphéroïde = 3 axes, très mobile, peu stable : l’épaule se luxe facilement.',
  },
  coude: {
    nom: 'Articulation du coude', groupe: 'ms', couleur: C.capsule, role: 'Plie l’avant-bras',
    accroche: 'Humérus, ulna et radius dans une seule capsule : huméro-ulnaire, huméro-radiale et radio-ulnaire proximale.',
    fiches: [
      ['Huméro-ulnaire', 'Trochlée (ginglyme) : monoaxiale, flexion-extension, très stable.'],
      ['Radio-ulnaire proximale', 'Trochoïde : monoaxiale, rotation (pronation-supination). Le ligament annulaire entoure la tête du radius.'],
      ['Ligaments', 'Collatéraux radial et ulnaire sur les côtés.'],
    ],
    retenir: 'Trochlée = charnière ; trochoïde = pivot.',
  },
  membrane_ab: {
    nom: 'Membrane interosseuse de l’avant-bras', groupe: 'ms', couleur: C.membrane, role: 'Unit radius et ulna',
    accroche: 'Lame fibreuse tendue entre les bords du radius et de l’ulna.',
    fiches: [
      ['Type', 'Synarthrose (articulation fibreuse) de type syndesmose.'],
      ['Rôle', 'Solidarise les 2 os et transmet les forces du radius à l’ulna ; insertion de muscles.'],
    ],
    retenir: 'Syndesmose = os unis par du tissu fibreux.',
  },
  poignet: {
    nom: 'Articulation du poignet', groupe: 'ms', couleur: C.capsule, role: 'Oriente la main',
    accroche: 'Radio-carpienne : le radius et le disque radio-ulnaire contre la 1re rangée du carpe.',
    fiches: [
      ['Type', 'Ellipsoïde = condylienne : biaxiale, flexion-extension et abduction-adduction.'],
      ['Ligaments', 'Collatéraux radial et ulnaire, radio-carpiens et ulno-carpiens, ligament radié du carpe.'],
      ['Comparaison', 'L’articulation trapézo-métacarpienne du pouce est en selle : biaxiale par emboîtement réciproque.'],
    ],
    retenir: 'Biaxiales : ellipsoïde (poignet) et selle (pouce). Deux axes, stables.',
  },
  hanche: {
    nom: 'Articulation coxo-fémorale (hanche)', groupe: 'mi', couleur: C.capsule, role: 'Oriente la cuisse',
    accroche: 'Tête du fémur dans l’acétabulum de l’os coxal, agrandi par le bourrelet acétabulaire.',
    fiches: [
      ['Type', 'Sphéroïde (énarthrose) : 3 axes, mais beaucoup plus stable que l’épaule car la tête est profondément emboîtée.'],
      ['Ligaments', 'Ilio-fémoral (le plus solide du corps), pubo-fémoral, ischio-fémoral sur la capsule ; ligament de la tête fémorale à l’intérieur.'],
      ['Rôle', 'Oriente la cuisse dans l’espace.'],
    ],
    retenir: 'Hanche et épaule sont sphéroïdes ; la hanche sacrifie de la mobilité pour la stabilité.',
  },
  genou: {
    nom: 'Articulation du genou', groupe: 'mi', couleur: C.capsule, role: 'Levier de détente',
    accroche: '2 articulations : fémoro-tibiale (2 condyles) et fémoro-patellaire (trochlée), dans une capsule lâche.',
    fiches: [
      ['Type', 'Mono-axiale : flexion-extension. Les condyles roulent et glissent sur les ménisques.'],
      ['Ménisques', '2 ménisques en fibrocartilage, reliés par le ligament transverse : coaptation et congruence.'],
      ['Ligaments', '2 collatéraux (tibial et fibulaire) contre les mouvements de latéralité. 2 croisés dans la fosse intercondylaire : LCA antéro-latéral et horizontal, LCP postéro-médial et vertical, contre les tiroirs antérieur et postérieur. En arrière : poplités oblique et arqué.'],
      ['Synoviale', 'Elle isole les ligaments croisés ; 3 culs-de-sac : supra-patellaire, infra-patellaire et postérieur.'],
    ],
    retenir: 'Le genou actionne le levier de détente de la jambe.',
  },
  tibiofib: {
    nom: 'Articulations tibio-fibulaires', groupe: 'mi', couleur: C.membrane, role: 'Solidarité de la jambe',
    accroche: 'Tibia et fibula unis en haut par une articulation synoviale, le long de la jambe par une membrane, en bas par une syndesmose.',
    fiches: [
      ['Supérieure', 'Synoviale plane entre la tête de la fibula et le tibia.'],
      ['Membrane et inférieure', 'Membrane interosseuse et syndesmose tibio-fibulaire inférieure (ligaments tibio-fibulaires antérieur, postérieur et transverse) : synarthroses fibreuses.'],
      ['Rôle', 'Solidarité du squelette jambier et stabilité de la cheville (la pince malléolaire).'],
    ],
    retenir: 'Syndesmose tibio-fibulaire = exemple type de synarthrose.',
  },
  cheville: {
    nom: 'Cheville (talo-crurale)', groupe: 'mi', couleur: C.lig, role: 'Positionne le pied',
    accroche: 'Le talus est pris dans la pince formée par les malléoles du tibia et de la fibula.',
    fiches: [
      ['Type', 'Trochlée : monoaxiale, flexion dorsale et flexion plantaire.'],
      ['Ligaments', 'Collatéral médial (deltoïde : tibio-talaire, tibio-calcanéen, tibio-naviculaire) ; collatéral latéral (talo-fibulaires antérieur et postérieur, calcanéo-fibulaire), souvent touché dans l’entorse.'],
      ['Pied', 'Les ligaments plantaires (long ligament plantaire, calcanéo-naviculaire) soutiennent les arches plantaires.'],
    ],
    retenir: 'Cou-de-pied : il positionne le pied sur le sol.',
  },
  squelette: {
    nom: 'Squelette', groupe: 'repere', couleur: '#e9e2d3', role: 'Repères osseux', opacite: 0.35, toujours: true,
    accroche: 'Les os autour des articulations.',
    fiches: [['Repère', 'Voir la section Squelette pour le détail des os.']],
    retenir: 'Articulation = moyen d’union entre 2 ou plusieurs os, centre de leurs mouvements.',
  },
};

export const ECLATE = {
  atm: [0.25, 0.1, 0.2], disques: [0, 0, -0.35], lig_rachis: [0, 0, -0.6], symphyse: [0, -0.1, 0.4], bassin_ligs: [0, -0.1, -0.4],
  sterno_clav: [0, 0.08, 0.4], acromio: [-0.2, 0.15, 0.2], epaule: [-0.35, 0.1, 0.1], coude: [-0.35, 0, 0.1], membrane_ab: [-0.4, -0.05, 0.1],
  poignet: [-0.4, -0.1, 0.1], hanche: [-0.3, 0, 0.2], genou: [-0.3, 0, 0.2], tibiofib: [-0.35, 0, 0.1], cheville: [-0.3, -0.05, 0.2],
};
