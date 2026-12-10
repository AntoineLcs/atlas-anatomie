// Cœur et gros vaisseaux : résumé des cours CM 7 (le cœur) et CM 9 (les vaisseaux), lus sur les diapositives.
// Vue éclatée : artères vers la droite de l'écran, veines vers la gauche, pièces du cœur devant.

export const GROUPES = [
  { id: 'coeur', nom: 'Le cœur' },
  { id: 'coro', nom: 'Vaisseaux du cœur' },
  { id: 'art', nom: 'Aorte et ses branches' },
  { id: 'vein', nom: 'Veines' },
  { id: 'pulm', nom: 'Petite circulation' },
  { id: 'repere', nom: 'Repères' },
];

export const ABSENTS = ['Péricarde', 'Capillaires et lymphatiques'];

const PAROI_ART = 'Paroi en 3 tuniques : intima (endothélium), média (muscle lisse et fibres élastiques), adventice.';
const VEINE = 'Veines : paroi mince à média fine, basse pression (0 à 15 mmHg), valvules anti-reflux, grand calibre. Elles servent de réservoir de sang.';

export const ORGANES = {
  coeur: {
    nom: 'Cœur', groupe: 'coeur', couleur: '#b9524e', role: 'Pompe du sang',
    accroche: 'Muscle creux conique de 250 à 300 g, à 4 cavités, qui propulse le sang dans deux circulations.',
    fiches: [
      ['Localisation', 'Étage inférieur du médiastin, derrière le sternum, sur le diaphragme. Apex en bas, en avant et à gauche, au 5e espace intercostal gauche.'],
      ['Configuration', 'Base en haut, en arrière et à droite. 3 faces : sterno-costale, diaphragmatique, pulmonaire. Sillon coronaire entre atriums et ventricules, sillon interventriculaire entre gauche et droite.'],
      ['4 cavités', 'Atriums (oreillettes) : cubiques, postérieurs, parois minces, chambres de remplissage. Ventricules : coniques, antérieurs, parois épaisses (VD 3 à 5 mm, VG 12 à 15 mm), chambres d’éjection.'],
      ['Paroi', 'Endocarde (revêtement interne), myocarde (cardiomyocytes reliés par des disques intercalaires), péricarde (fibreux, et séreux à 2 feuillets autour d’une cavité virtuelle).'],
      ['Conduction', 'Nœud sinusal (pacemaker, environ 100/min) → nœud atrio-ventriculaire (environ 50/min) → faisceau de His → branches droite et gauche → fibres de Purkinje.'],
      ['Cycle', 'Environ 0,8 s (75/min) : systole auriculaire 0,1 s, systole ventriculaire 0,3 s, diastole 0,4 s. ECG : onde P (atriums), complexe QRS (ventricules), onde T (repolarisation).'],
    ],
    retenir: 'Cœur droit = sang pauvre en O₂ vers les poumons. Cœur gauche = sang riche en O₂ vers tout le corps.',
    note: 'Les 4 cavités viennent de Z-Anatomy (CC BY-SA 4.0), calées sur BodyParts3D.',
  },
  tricuspide: {
    nom: 'Valve tricuspide', groupe: 'coeur', couleur: '#ead7ad', role: 'Entre atrium et ventricule droits',
    accroche: 'Valve atrio-ventriculaire droite, à 3 cuspides.',
    fiches: [
      ['Position', 'Entre l’atrium droit et le ventricule droit.'],
      ['Fonctionnement', 'Ouverte pendant la diastole (remplissage). Fermée pendant la systole pour empêcher le reflux vers l’atrium.'],
      ['Bruit', 'La fermeture des valves atrio-ventriculaires donne le 1er bruit du cœur (B1).'],
    ],
    retenir: 'Tricuspide à droite (3 cuspides), mitrale à gauche (2 cuspides).',
  },
  mitrale: {
    nom: 'Valve mitrale', groupe: 'coeur', couleur: '#e3c98f', role: 'Entre atrium et ventricule gauches',
    accroche: 'Valve atrio-ventriculaire gauche, à 2 cuspides.',
    fiches: [
      ['Position', 'Entre l’atrium gauche et le ventricule gauche.'],
      ['Fonctionnement', 'Contraction isovolumétrique : valves fermées, la pression monte sans changement de volume. Puis éjection par la valve aortique.'],
      ['Bruit', 'Sa fermeture participe au 1er bruit du cœur (B1).'],
    ],
    retenir: 'Elle porte le nom de la mitre d’évêque, à cause de ses 2 cuspides.',
  },
  pulmonaire: {
    nom: 'Valve pulmonaire', groupe: 'coeur', couleur: '#f0e2c2', role: 'Sortie du ventricule droit',
    accroche: 'Valve artérielle (sigmoïde) à 3 replis semi-lunaires, à l’entrée du tronc pulmonaire.',
    fiches: [
      ['Position', 'Entre le ventricule droit et le tronc pulmonaire.'],
      ['Fonctionnement', 'S’ouvre à l’éjection ventriculaire, se ferme à la relaxation. La fermeture des valves sigmoïdes donne le 2e bruit (B2).'],
    ],
    retenir: 'Valves artérielles = sigmoïdes (3 replis semi-lunaires). Valves atrio-ventriculaires = cuspides.',
  },
  aortique: {
    nom: 'Valve aortique', groupe: 'coeur', couleur: '#f3e6c8', role: 'Sortie du ventricule gauche',
    accroche: 'Valve artérielle (sigmoïde) à 3 valvules semi-lunaires, à l’entrée de l’aorte.',
    fiches: [
      ['Position', 'Entre le ventricule gauche et l’aorte ascendante, en arrière et à droite de la valve pulmonaire.'],
      ['3 valvules', 'Droite et gauche : derrière elles naissent les artères coronaires droite et gauche. Postérieure : non coronaire.'],
      ['Fonctionnement', 'S’ouvre à l’éjection du ventricule gauche, se ferme à la relaxation et empêche le reflux vers le ventricule. Sa fermeture participe au 2e bruit (B2).'],
    ],
    retenir: 'Les coronaires naissent juste au-dessus de la valve aortique : le cœur se sert en premier.',
  },
  papillaires: {
    nom: 'Muscles papillaires', groupe: 'coeur', couleur: '#a5423f', role: 'Tiennent les valves',
    accroche: 'Petits piliers musculaires des ventricules reliés aux cuspides par des cordages.',
    fiches: [
      ['Position', 'Dans les ventricules droit et gauche.'],
      ['Rôle', 'En se contractant avec le ventricule, ils tendent les cordages et empêchent les cuspides de se retourner dans l’atrium.'],
    ],
    retenir: 'Ils ne font pas s’ouvrir les valves : ce sont les différences de pression qui le font.',
  },
  conduction: {
    nom: 'Système de conduction', groupe: 'coeur', couleur: '#f0c63a', role: 'Commande les battements',
    accroche: 'Tissu nodal : cellules cardiaques spécialisées qui fabriquent et conduisent l’influx électrique, du nœud sino-atrial jusqu’aux fibres de Purkinje.',
    fiches: [
      ['Voie de conduction', 'Nœud sino-atrial (SA) → nœud atrio-ventriculaire (AV) → faisceau de His → branches droite et gauche → fibres de Purkinje.'],
      ['Nœud sino-atrial (SA)', 'Dans la paroi de l’atrium droit, à l’arrivée de la veine cave supérieure. Environ 100 par minute : c’est le pacemaker principal. Son influx gagne les deux atriums (onde P de l’ECG).'],
      ['Nœud atrio-ventriculaire (AV)', 'Dans le bas du septum interatrial, juste au-dessus de la valve tricuspide. Environ 50 par minute. Seul passage de l’influx des atriums vers les ventricules : il le retarde un peu, le temps que les atriums finissent de remplir les ventricules.'],
      ['Faisceau de His et branches', 'Le faisceau de His descend dans le haut du septum interventriculaire puis se divise en branche droite (vers le ventricule droit) et branche gauche (vers le ventricule gauche), de chaque côté du septum.'],
      ['Fibres de Purkinje', 'Réseau sous l’endocarde des deux ventricules (tissu sous-endocardique), de la pointe vers la base. Conduction rapide : les ventricules se dépolarisent ensemble (complexe QRS) et se contractent de la pointe vers les valves.'],
      ['Tissu nodal', 'Cardiomyocytes modifiés, dans le myocarde (nœuds SA et AV) et le tissu sous-endocardique (fibres de Purkinje). Dépolarisation spontanée (automaticité) : pacemaker endogène. Ces cellules se dépolarisent seules, produisent un potentiel d’action et déclenchent la contraction.'],
      ['Activité du nœud SA', 'Le potentiel monte lentement depuis −60 mV (potentiel entraîneur, dépolarisation spontanée) puis déclenche un potentiel d’action (jusqu’à environ +10 mV), à peu près toutes les 0,8 s.'],
    ],
    retenir: 'SA (100/min, pacemaker) → AV (50/min) → His → branches droite et gauche → Purkinje. Onde P = atriums, QRS = ventricules.',
    note: 'Dessiné pour l’atlas d’après le schéma du cours (CM 7, diapo 24), posé dans les 4 cavités : il n’existe pas dans BodyParts3D ni Z-Anatomy. Le cœur devient transparent quand tu le choisis. Avec le bouton Battements, l’influx s’allume en jaune vif au rythme de l’ECG. Le trait entre les deux nœuds (voie internodale) est celui du schéma du cours.',
    courts: {
      'Nœud sino-atrial (SA)': 'Nœud SA', 'Nœud atrio-ventriculaire (AV)': 'Nœud AV', 'Voie internodale': 'Voie internod.',
      'Faisceau de His': 'His', 'Branche droite': 'Branche D', 'Branche gauche': 'Branche G', 'Fibres de Purkinje': 'Purkinje',
    },
  },
  coronaire_d: {
    nom: 'Artère coronaire droite', groupe: 'coro', couleur: '#d9603f', role: 'Nourrit le cœur',
    accroche: 'Elle naît de l’aorte ascendante et chemine dans le sillon coronaire droit.',
    fiches: [
      ['Origine', 'Aorte ascendante, juste au-dessus de la valve aortique.'],
      ['Distribution', 'Cœur droit et face inférieure, branche interventriculaire postérieure.'],
    ],
    retenir: 'Les coronaires sont les premières branches de l’aorte.',
  },
  coronaire_g: {
    nom: 'Artère coronaire gauche', groupe: 'coro', couleur: '#e5764f', role: 'Nourrit le cœur',
    accroche: 'Courte, elle se divise vite en deux branches.',
    fiches: [
      ['Branches', 'Artère interventriculaire antérieure (IVA) et artère circonflexe.'],
      ['Clinique', 'Une artère coronaire bouchée peut être contournée par un pontage coronarien.'],
    ],
    retenir: 'IVA + circonflexe = coronaire gauche.',
  },
  veines_coeur: {
    nom: 'Veines du cœur', groupe: 'coro', couleur: '#5d78b0', role: 'Draine le cœur',
    accroche: 'Les veines du cœur se réunissent dans le sinus coronaire, à l’arrière, qui se jette dans l’atrium droit.',
    fiches: [
      ['Veines', 'Grande veine du cœur (dans le sillon interventriculaire antérieur), veine moyenne du cœur (sillon postérieur), veines postérieures du ventricule gauche. La petite veine du cœur, très fine, n’est pas modélisée.'],
      ['Terminaison', 'Le sinus coronaire s’ouvre dans l’atrium droit.'],
    ],
    retenir: 'Le sang du muscle cardiaque revient au cœur droit par le sinus coronaire.',
    courts: { 'Grande veine du cœur': 'Grande veine', 'Veine moyenne du cœur': 'Veine moyenne', 'Veines postérieures du ventricule · côté gauche': 'Veines post. VG' },
  },
  aorte_asc: {
    nom: 'Aorte ascendante', groupe: 'art', couleur: '#c8413f', role: 'Sortie du ventricule gauche',
    accroche: 'Premier segment de l’aorte, qui monte du ventricule gauche jusqu’en T2.',
    fiches: [
      ['Origine', 'Ventricule gauche, par la valve aortique (T4).'],
      ['Collatérales', 'Les artères coronaires.'],
      ['Paroi', 'Artère élastique : média riche en fibres élastiques, qui amortit les variations de pression. ' + PAROI_ART],
    ],
    retenir: 'Grande circulation : sang saturé en O₂, pression artérielle d’environ 120 mmHg.',
  },
  crosse: {
    nom: 'Crosse de l’aorte', groupe: 'art', couleur: '#cc4a45', role: 'Distribue la tête et les bras',
    accroche: 'Arc de l’aorte, au-dessus du cœur, en T4.',
    fiches: [
      ['Trajet', 'Transversale, d’avant en arrière et vers la gauche, dans le médiastin supérieur.'],
      ['Collatérales', 'Tronc brachio-céphalique, artère carotide commune gauche, artère subclavière gauche.'],
      ['Rapports', 'Elle passe au-dessus du tronc pulmonaire et de la bronche principale gauche.'],
    ],
    retenir: 'Trois branches sur la crosse, de droite à gauche.',
  },
  aorte_desc: {
    nom: 'Aorte descendante', groupe: 'art', couleur: '#c23b3a', role: 'Distribue thorax et abdomen',
    accroche: 'Elle longe la colonne de T4 à L4 : aorte thoracique puis abdominale.',
    fiches: [
      ['Trajet', 'Thoracique (T4 à T12), traverse le diaphragme par le hiatus aortique, puis abdominale (T12 à L4).'],
      ['Rapports', 'Longe la face antérieure du rachis.'],
      ['Collatérales', 'Branches pariétales (paroi) et viscérales (organes).'],
      ['Terminaison', 'Artères iliaques communes droite et gauche, et artère sacrale médiane.'],
    ],
    retenir: 'Diamètre et pression baissent de l’aorte vers les capillaires ; la surface totale, elle, augmente.',
  },
  troncs_supra: {
    nom: 'Branches de la crosse', groupe: 'art', couleur: '#d0504a', role: 'Tête, cou et membres supérieurs',
    accroche: 'Tronc brachio-céphalique, carotides communes et subclavières.',
    fiches: [
      ['Droite', 'Le tronc brachio-céphalique se divise en carotide commune droite et subclavière droite.'],
      ['Gauche', 'Carotide commune gauche et subclavière gauche naissent directement de la crosse.'],
      ['Vocabulaire', 'Chaque artère a une origine, un trajet, des collatérales et des terminales. Les anastomoses permettent une circulation collatérale.'],
    ],
    retenir: 'Carotides = tête et cou. Subclavières = membres supérieurs.',
  },
  art_visc: {
    nom: 'Branches digestives et rénales', groupe: 'art', couleur: '#d55a4f', role: 'Organes de l’abdomen',
    accroche: 'Tronc cœliaque, artères mésentériques et artères rénales.',
    fiches: [
      ['Tronc cœliaque', 'Naît en T12 : foie, estomac, rate, duodénum, pancréas.'],
      ['Mésentériques', 'Supérieure : intestin grêle et côlon droit. Inférieure : côlon gauche et rectum.'],
      ['Rénales', 'Une artère par rein, de chaque côté de l’aorte.'],
    ],
    retenir: 'Le lien avec la section digestive : tronc cœliaque, AMS, AMI.',
  },
  iliaques: {
    nom: 'Artères iliaques', groupe: 'art', couleur: '#c94a48', role: 'Pelvis et membres inférieurs',
    accroche: 'Terminaisons de l’aorte, en L4.',
    fiches: [
      ['Division', 'Iliaques communes → iliaques externes (membre inférieur) et iliaques internes (organes du pelvis).'],
      ['Type', 'Artères musculaires : média riche en muscle lisse (comme l’artère fémorale).'],
    ],
    retenir: 'L’artère iliaque externe devient l’artère fémorale à la cuisse.',
  },
  vcs: {
    nom: 'Veine cave supérieure', groupe: 'vein', couleur: '#4f73b8', role: 'Retour du haut du corps',
    accroche: 'Veine courte qui ramène le sang de la tête, du cou et des membres supérieurs.',
    fiches: [
      ['Terminaison', 'Atrium droit.'],
      ['Origine', 'Union des deux veines brachio-céphaliques.'],
      ['Paroi', VEINE],
    ],
    retenir: 'VCS courte (haut du corps), VCI longue (abdomen, pelvis, membres inférieurs).',
  },
  vbc: {
    nom: 'Veines brachio-céphaliques', groupe: 'vein', couleur: '#5a7fc2', role: 'Tête, cou et bras',
    accroche: 'Chacune naît de l’union de la veine jugulaire interne et de la veine subclavière.',
    fiches: [
      ['Composition', 'Veines jugulaires internes (tête et cou) et veines subclavières (membres supérieurs).'],
      ['Terminaison', 'Elles s’unissent pour former la veine cave supérieure.'],
    ],
    retenir: 'La gauche est plus longue : elle croise devant les branches de la crosse.',
  },
  vci: {
    nom: 'Veine cave inférieure', groupe: 'vein', couleur: '#4568ad', role: 'Retour du bas du corps',
    accroche: 'Longue veine à droite de l’aorte, qui remonte de l’abdomen jusqu’au cœur.',
    fiches: [
      ['Trajet', 'Naît de l’union des veines iliaques communes, monte à droite de l’aorte, traverse le diaphragme.'],
      ['Terminaison', 'Atrium droit.'],
      ['Retour veineux', 'Valvules, pompe musculaire (les muscles du mollet compriment les veines), pulsations artérielles et respiration aident le sang à remonter.'],
    ],
    retenir: 'Les veines sont des vaisseaux de capacité : elles contiennent la plus grande partie du sang.',
  },
  veines_bas: {
    nom: 'Veines iliaques et rénales', groupe: 'vein', couleur: '#5b7cb9', role: 'Pelvis, reins, membres inférieurs',
    accroche: 'Elles forment la veine cave inférieure et la rejoignent.',
    fiches: [
      ['Iliaques', 'Iliaques externes (membre inférieur) et internes (pelvis) forment les iliaques communes.'],
      ['Rénales', 'Une veine par rein, rejoint la veine cave inférieure.'],
      ['Réseaux', 'Réseau superficiel et réseau profond, reliés par des veines perforantes. 2 veines accompagnent souvent 1 artère.'],
    ],
    retenir: 'Le sang du tube digestif ne passe pas directement dans la VCI : il traverse d’abord le foie par la veine porte.',
  },
  azygos: {
    nom: 'Système azygos', groupe: 'vein', couleur: '#6a86c4', role: 'Draine la paroi du thorax',
    accroche: 'Veines le long de la colonne, dans le médiastin postérieur, qui se jettent dans la veine cave supérieure.',
    fiches: [
      ['Veine azygos', 'Monte à droite de la colonne vertébrale, puis fait une crosse au-dessus du pédicule du poumon droit pour se jeter dans la VCS.'],
      ['Côté gauche', 'Veines hémi-azygos (en bas) et hémi-azygos accessoire (en haut) : elles croisent la colonne pour rejoindre l’azygos.'],
      ['Territoire', 'Veines intercostales (paroi du thorax), œsophage, bronches.'],
      ['Rapports', 'À droite de la trachée et du poumon droit, la crosse de l’azygos ; derrière, l’œsophage.'],
    ],
    retenir: 'L’azygos relie les deux veines caves : une voie de secours si la VCI est bouchée.',
    courts: { 'Veine azygos': 'Azygos', 'Veine hémi-azygos': 'Hémi-azygos', 'Veine hémi-azygos accessoire': 'Hémi-azygos acc.' },
  },
  porte: {
    nom: 'Système porte hépatique', groupe: 'vein', couleur: '#7b5fb0', role: 'Sang du tube digestif vers le foie',
    accroche: 'La veine porte amène au foie le sang de l’estomac, de la rate, du pancréas, de l’intestin et du côlon.',
    fiches: [
      ['Formation', 'Veine splénique + veine mésentérique supérieure (+ veine mésentérique inférieure, qui rejoint la splénique) → veine porte hépatique.'],
      ['Veine splénique', 'Rate, estomac, pancréas.'],
      ['Mésentérique supérieure', 'Jéjuno-iléon, côlon droit, pancréas, duodénum.'],
      ['Mésentérique inférieure', 'Côlon gauche et rectum.'],
      ['Foie', 'Entre par le hile. Elle est fonctionnelle (apporte le sang de l’intestin) ; l’artère hépatique est trophique (nourrit le foie).'],
    ],
    retenir: 'Tube digestif → veine porte → foie → veines hépatiques → VCI.',
    courts: { 'Veine porte hépatique': 'V. porte', 'Veine splénique': 'V. splénique', 'Veine mésentérique supérieure': 'V. mésent. sup.', 'Veine mésentérique inférieure': 'V. mésent. inf.' },
  },
  v_hepatiques: {
    nom: 'Veines hépatiques', groupe: 'vein', couleur: '#4d6fb5', role: 'Sortie du sang du foie',
    accroche: 'Veines (sus-)hépatiques : elles ramènent le sang du foie à la veine cave inférieure, juste sous le diaphragme.',
    fiches: [
      ['Origine', 'Veines centrales des lobules hépatiques, qui se rejoignent dans le foie.'],
      ['Terminaison', 'Veine cave inférieure, juste sous le diaphragme.'],
    ],
    retenir: 'Le sang de l’intestin rejoint la VCI seulement après avoir traversé le foie.',
  },
  v_testic: {
    nom: 'Veines testiculaires', groupe: 'vein', sexe: 'h', couleur: '#5f86c0', role: 'Retour des testicules',
    accroche: 'Elles remontent du testicule, par le cordon spermatique, jusqu’à la veine cave et la veine rénale.',
    fiches: [
      ['Origine', 'Plexus pampiniforme, dans le cordon spermatique (avec le conduit déférent et l’artère testiculaire).'],
      ['Terminaison', 'Droite : veine cave inférieure. Gauche : veine rénale gauche.'],
      ['Section', 'Coupées à l’entrée du bassin ici : la fin du trajet (cordon, testicule) est dans la section Reproducteur.'],
    ],
    retenir: 'Droite → VCI, gauche → veine rénale gauche.',
  },
  v_ovar: {
    nom: 'Veines ovariques', groupe: 'vein', sexe: 'f', couleur: '#5f86c0', role: 'Retour des ovaires',
    accroche: 'Elles remontent de l’ovaire, par le ligament suspenseur, jusqu’à la veine cave et la veine rénale.',
    fiches: [
      ['Trajet', 'Ligament suspenseur de l’ovaire, puis le long du muscle psoas, derrière le péritoine.'],
      ['Terminaison', 'Droite : veine cave inférieure. Gauche : veine rénale gauche.'],
      ['Modèle', 'Tracé schématique (même trajet que les veines testiculaires au-dessus du bassin).'],
    ],
    retenir: 'Droite → VCI, gauche → veine rénale gauche.',
  },
  art_pulm: {
    nom: 'Artères pulmonaires', groupe: 'pulm', couleur: '#5b7fc4', role: 'Petite circulation',
    accroche: 'Le tronc pulmonaire part du ventricule droit et envoie le sang désaturé vers les poumons.',
    fiches: [
      ['Origine', 'Ventricule droit.'],
      ['Trajet', 'Tronc court (2,5 à 3 cm), en haut et à gauche, sous la crosse de l’aorte.'],
      ['Distribution', 'Artère pulmonaire gauche plus courte, droite plus longue. Elles se ramifient comme les bronches.'],
      ['Pression', 'Environ 20 mmHg, contre 120 mmHg dans l’aorte.'],
    ],
    retenir: 'Seules artères à transporter du sang pauvre en O₂.',
  },
  veines_pulm: {
    nom: 'Veines pulmonaires', groupe: 'pulm', couleur: '#c8474b', role: 'Retour du sang oxygéné',
    accroche: '4 veines qui ramènent le sang oxygéné des poumons à l’atrium gauche.',
    fiches: [
      ['Terminaison', 'Atrium gauche.'],
      ['Circuit', 'Cœur droit → artères pulmonaires → capillaires pulmonaires → veines pulmonaires → cœur gauche.'],
    ],
    retenir: 'Seules veines à transporter du sang riche en O₂.',
  },
  poumons: {
    nom: 'Poumons', groupe: 'repere', couleur: '#e7a3a5', role: 'Repère', opacite: 0.14, toujours: true,
    accroche: 'Affichés en transparence pour situer le cœur entre les deux poumons.',
    fiches: [['Repère', 'Voir la section Respiratoire pour le détail des lobes.']],
    retenir: 'Le cœur creuse l’incisure cardiaque du poumon gauche.',
  },
  foie: {
    nom: 'Foie', groupe: 'repere', couleur: '#b5674e', role: 'Repère', opacite: 0.2, toujours: true,
    accroche: 'Affiché en transparence pour voir la veine porte entrer dans le foie et les veines hépatiques en sortir.',
    fiches: [['Repère', 'Voir la section Digestif pour le détail du foie (8 segments).']],
    retenir: 'Hile du foie : veine porte, artère hépatique, conduit hépatique.',
  },
  squelette: {
    nom: 'Squelette', groupe: 'repere', couleur: '#e9e2d3', role: 'Repères osseux', opacite: 0.35,
    accroche: 'Cage thoracique, colonne et bassin.',
    fiches: [['Repères', 'Crosse de l’aorte en T4, tronc cœliaque en T12, bifurcation de l’aorte en L4.']],
    retenir: 'Voir la section Squelette pour le détail des os.',
  },
};

export const ECLATE = {
  coeur: [0, 0, 0.15],
  conduction: [-0.42, -0.62, 0.45],
  tricuspide: [-0.15, -0.38, 0.45], mitrale: [0.08, -0.4, 0.45], pulmonaire: [-0.05, -0.33, 0.5], aortique: [0.25, -0.35, 0.5], papillaires: [0.05, -0.62, 0.4],
  coronaire_d: [-0.2, -0.85, 0.35], coronaire_g: [0.1, -0.85, 0.35], veines_coeur: [-0.05, -1.0, 0.4],
  aorte_asc: [0.42, 0.06, 0.05], crosse: [0.45, 0.14, 0.05], troncs_supra: [0.55, 0.24, 0], aorte_desc: [0.5, 0.02, 0.05],
  art_visc: [0.55, -0.12, 0.05], iliaques: [0.55, -0.24, 0.05],
  vcs: [-0.42, 0.06, 0.05], vbc: [-0.6, 0.24, 0], vci: [-0.48, 0.02, 0.05], veines_bas: [-0.55, -0.22, 0.05],
  azygos: [-0.7, 0.1, -0.2], porte: [-0.75, -0.08, 0.15], v_hepatiques: [-0.62, 0.0, 0.1], v_testic: [-0.7, -0.3, 0.05], v_ovar: [-0.7, -0.3, 0.05], foie: [-0.75, -0.05, 0.1],
  art_pulm: [-0.95, -0.15, 0], veines_pulm: [1.0, -0.15, 0],
};

// Bouton Légendes : le cœur de face, transparent, avec les termes du schéma du cours (CM 7, diapo 24, système de conduction).
// Points en mm patient, imprimés par outils/conduction.py (mêmes points que les flèches de la pièce).
export const LEGENDE = {
  nom: 'Schéma du cours (diapo 24)',
  aide: 'Le bouton Légendes montre le cœur de face, transparent, avec les termes du schéma du cours (CM 7, diapo 24) : le système de conduction.',
  vue: [0, 0.05, 1],
  translucides: ['coeur', 'coronaire_d', 'coronaire_g', 'veines_coeur', 'papillaires', 'tricuspide', 'mitrale', 'pulmonaire', 'aortique'],
  items: [
    ['Nœud sino-atrial (SA)', 'conduction', 'Nœud sino-atrial (SA)', [-28.8, -122.3, 1283.2], 'g'],
    ['Nœud atrio-ventriculaire (AV)', 'conduction', 'Nœud atrio-ventriculaire (AV)', [1.2, -118.3, 1247.9], 'g'],
    ['Faisceau de His', 'conduction', 'Faisceau de His', [11.9, -123.3, 1239.3], 'g'],
    ['Branche droite', 'conduction', 'Branche droite', [30.5, -145.9, 1221.3], 'g'],
    ['Branche gauche', 'conduction', 'Branche gauche', [40.1, -141.1, 1227.0], 'd'],
    ['Fibres de Purkinje', 'conduction', 'Fibres de Purkinje', [54.6, -155.6, 1217.2], 'd'],
  ],
  courts: { 'Nœud sino-atrial (SA)': 'Nœud SA', 'Nœud atrio-ventriculaire (AV)': 'Nœud AV', 'Faisceau de His': 'His', 'Branche droite': 'Branche D', 'Branche gauche': 'Branche G', 'Fibres de Purkinje': 'Purkinje' },
};
