// Système lymphatique : cours CM 9 (échanges capillaires et lymphe, vaisseaux et nœuds lymphatiques).
// Nœuds et tonsilles : Z-Anatomy (CC BY-SA 4.0). Conduit thoracique et conduit lymphatique droit : tracés schématiques (outils/lymphatique.py).

export const GROUPES = [
  { id: 'noeuds', nom: 'Nœuds lymphatiques' },
  { id: 'conduits', nom: 'Conduits collecteurs' },
  { id: 'organes', nom: 'Organes lymphoïdes' },
  { id: 'repere', nom: 'Repères' },
];

export const ABSENTS = ['Capillaires et vaisseaux lymphatiques fins', 'Troncs lymphatiques', 'Moelle osseuse'];

const NOEUD = 'Nœud (ganglion) lymphatique : petit organe en haricot sur le trajet des vaisseaux lymphatiques. Vaisseaux afférents sur la convexité, efférent au hile. Cortex (follicules de lymphocytes B), paracortex (lymphocytes T), médulla. Il filtre la lymphe et déclenche la réponse immunitaire.';
const C = { noeud: '#4f9a4a', conduit: '#9bd06b', organe: '#8f5e9e' };

export const ORGANES = {
  tete_cou: {
    nom: 'Nœuds de la tête et du cou', groupe: 'noeuds', couleur: C.noeud, role: 'Drainent tête et cou',
    accroche: 'Un collier de nœuds autour de la tête (occipitaux, parotidiens, submandibulaires…) puis des chaînes le long de la veine jugulaire.',
    fiches: [
      ['Organisation', 'Cercle péri-cervical (occipitaux, mastoïdiens, parotidiens, submandibulaires, submentaux) puis chaînes cervicales superficielles et profondes, le long de la veine jugulaire interne.'],
      ['Tonsilles', 'Les tonsilles palatines (amygdales) sont des formations lymphoïdes de l’isthme du gosier : première défense contre ce qui entre par la bouche.'],
      ['Nœud', NOEUD],
    ],
    retenir: 'Un nœud gonflé et douloureux au cou signe souvent une infection de la gorge ou des dents.',
  },
  axillaires: {
    nom: 'Nœuds axillaires', groupe: 'noeuds', couleur: C.noeud, role: 'Drainent le bras et le sein',
    accroche: 'Dans le creux de l’aisselle : ils reçoivent la lymphe du membre supérieur, de la paroi du thorax et du sein.',
    fiches: [
      ['Groupes', 'Latéraux, antérieurs (pectoraux), postérieurs, centraux et apicaux ; interpectoraux et infraclaviculaires. Au coude, les nœuds cubitaux (supratrochléaires).'],
      ['Clinique', 'Premier relais de la lymphe du sein : on les examine dans le cancer du sein.'],
    ],
    retenir: 'Aisselle = carrefour lymphatique du membre supérieur et du sein.',
  },
  thorax: {
    nom: 'Nœuds du thorax', groupe: 'noeuds', couleur: C.noeud, role: 'Drainent poumons et médiastin',
    accroche: 'Nœuds trachéo-bronchiques autour de la carina, paratrachéaux, médiastinaux, parasternaux et intercostaux.',
    fiches: [
      ['Poumons', 'Nœuds intrapulmonaires → broncho-pulmonaires (hile) → trachéo-bronchiques (autour de la carina) → paratrachéaux.'],
      ['Paroi', 'Parasternaux le long des vaisseaux thoraciques internes, intercostaux près des têtes de côtes.'],
    ],
    retenir: 'La lymphe du poumon remonte des segments vers le hile puis la carina.',
  },
  abdomen: {
    nom: 'Nœuds de l’abdomen', groupe: 'noeuds', couleur: C.noeud, role: 'Drainent les viscères',
    accroche: 'Nœuds lombaux le long de l’aorte et de la veine cave, nœuds viscéraux le long des artères digestives.',
    fiches: [
      ['Viscéraux', 'Ils suivent les artères : cœliaques (estomac, foie, pancréas, rate), mésentériques supérieurs (intestin grêle, côlon droit), coliques et sigmoïdiens.'],
      ['Lombaux', 'Pré-aortiques, latéro-aortiques, rétro-aortiques et caves : ils reçoivent la lymphe des membres inférieurs, du bassin, des reins et des gonades.'],
      ['Chyle', 'La lymphe de l’intestin, chargée de graisses absorbées (chylomicrons), est laiteuse : c’est le chyle.'],
    ],
    retenir: 'Les nœuds abdominaux suivent les artères de l’organe qu’ils drainent.',
  },
  bassin: {
    nom: 'Nœuds du bassin', groupe: 'noeuds', couleur: C.noeud, role: 'Drainent le pelvis',
    accroche: 'Le long des vaisseaux iliaques : iliaques communs, externes et internes, sacraux, obturateurs, vésicaux, pararectaux.',
    fiches: [
      ['Trajet', 'Ils reçoivent la lymphe des organes du petit bassin et des nœuds inguinaux, puis la passent aux nœuds lombaux.'],
    ],
    retenir: 'Les chaînes iliaques suivent les artères iliaques.',
  },
  inguinaux: {
    nom: 'Nœuds inguinaux et du membre inférieur', groupe: 'noeuds', couleur: C.noeud, role: 'Drainent la jambe',
    accroche: 'Au pli de l’aine, superficiels et profonds ; plus bas, quelques nœuds poplités derrière le genou.',
    fiches: [
      ['Inguinaux', 'Superficiels (sous la peau, en T autour de la grande veine saphène) et profonds (le long de la veine fémorale). Ils drainent le membre inférieur, le périnée et la paroi sous l’ombilic.'],
      ['Poplités', 'Dans la fosse poplitée, derrière le genou.'],
    ],
    retenir: 'Aine = carrefour lymphatique du membre inférieur.',
  },
  conduits: {
    nom: 'Conduit thoracique et conduit lymphatique droit', groupe: 'conduits', couleur: C.conduit, role: 'Rendent la lymphe au sang',
    accroche: 'Le conduit thoracique naît de la citerne du chyle (L1-L2), monte devant la colonne et se jette dans l’angle veineux gauche.',
    fiches: [
      ['Conduit thoracique', 'Environ 40 cm. Citerne du chyle à L1-L2 derrière l’aorte, hiatus aortique du diaphragme, montée à droite de l’aorte, passage à gauche vers T5, crosse au-dessus de la clavicule. Il draine les 3/4 du corps.'],
      ['Conduit droit', 'Court (environ 1 cm) : il draine la moitié droite de la tête, du cou et du thorax et le membre supérieur droit.'],
      ['Angles veineux', 'Jonction de la veine jugulaire interne et de la veine subclavière, de chaque côté : la lymphe y rejoint le sang veineux.'],
      ['Vaisseaux', 'Capillaires lymphatiques borgnes → vaisseaux à valvules (comme les veines) → nœuds → troncs → conduits.'],
    ],
    retenir: 'Toute la lymphe retourne au sang par les 2 angles veineux, surtout le gauche.',
    note: 'Conduits tracés de façon schématique le long de l’aorte (absents des modèles 3D) ; les troncs lymphatiques ne sont pas représentés.',
  },
  rate: {
    nom: 'Rate', groupe: 'organes', couleur: '#8a3b5f', role: 'Filtre le sang',
    accroche: 'Le plus gros organe lymphoïde, dans l’hypochondre gauche, contre le diaphragme.',
    fiches: [
      ['Rôles', 'Filtre le sang (détruit les globules rouges usés), réponse immunitaire (pulpe blanche), réserve de sang (pulpe rouge).'],
      ['Différence', 'Elle filtre le sang, alors que les nœuds filtrent la lymphe.'],
    ],
    retenir: 'Rate = filtre du sang ; nœud = filtre de la lymphe.',
  },
  thymus: {
    nom: 'Thymus', groupe: 'organes', couleur: '#b7a2b8', role: 'École des lymphocytes T',
    accroche: 'Organe lymphoïde primaire du médiastin antérieur, derrière le sternum, très développé chez l’enfant.',
    fiches: [
      ['Rôle', 'Maturation des lymphocytes T. Il régresse après la puberté et est remplacé par de la graisse.'],
      ['Organes lymphoïdes', 'Primaires : moelle osseuse et thymus (production et maturation). Secondaires : nœuds, rate, tonsilles (réponse immunitaire).'],
    ],
    retenir: 'Thymus = T comme lymphocytes T.',
  },
  vaisseaux: {
    nom: 'Aorte, veines caves et brachio-céphaliques', groupe: 'repere', couleur: '#b9524e', role: 'Repère', opacite: 0.28, toujours: true,
    accroche: 'Les grands vaisseaux le long desquels courent les nœuds et le conduit thoracique.',
    fiches: [['Repère', 'Le conduit thoracique se termine à l’angle veineux gauche, entre veine jugulaire interne et veine subclavière.']],
    retenir: 'Voir la section Cœur et vaisseaux.',
  },
  squelette: {
    nom: 'Squelette', groupe: 'repere', couleur: '#e9e2d3', role: 'Repères osseux', opacite: 0.2, toujours: true,
    accroche: 'Affiché en transparence pour situer les nœuds dans le corps (cou, aisselles, aines).',
    fiches: [['Repères', 'Nœuds axillaires dans le creux de l’aisselle, inguinaux au pli de l’aine, sous la clavicule l’angle veineux où se jette le conduit thoracique.']],
    retenir: 'Voir la section Squelette pour le détail des os.',
  },
};

export const ECLATE = {
  tete_cou: [0, 0.25, 0.1], axillaires: [-0.3, 0.1, 0.1], thorax: [0.25, 0.05, 0.25], abdomen: [0.3, -0.05, 0.25],
  bassin: [0, -0.2, 0.25], inguinaux: [-0.3, -0.25, 0.1], conduits: [-0.15, 0, -0.25], rate: [0.4, 0, 0], thymus: [0, 0.12, 0.35],
};
