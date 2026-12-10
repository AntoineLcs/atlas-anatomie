"""Noms français des sous-parties BodyParts3D (composition des pièces). fr('left fifth rib') -> '5e côte · gauche'."""
import re
ORD = {'first': '1re', 'second': '2e', 'third': '3e', 'fourth': '4e', 'fifth': '5e', 'sixth': '6e', 'seventh': '7e',
       'eighth': '8e', 'ninth': '9e', 'tenth': '10e', 'eleventh': '11e', 'twelfth': '12e'}
ORDM = dict(ORD, first='1er')
DOIGT = {'thumb': 'du pouce', 'index finger': 'de l’index', 'middle finger': 'du majeur', 'ring finger': 'de l’annulaire',
         'little finger': 'de l’auriculaire', 'big toe': 'du gros orteil', 'second toe': 'du 2e orteil', 'third toe': 'du 3e orteil',
         'fourth toe': 'du 4e orteil', 'little toe': 'du 5e orteil'}
PHAL = {'proximal': 'Phalange proximale', 'middle': 'Phalange moyenne', 'distal': 'Phalange distale'}
CHEF = {'long head': 'Chef long', 'short head': 'Chef court', 'lateral head': 'Chef latéral', 'medial head': 'Chef médial',
        'humeral head': 'Chef huméral', 'ulnar head': 'Chef ulnaire', 'radial head': 'Chef radial', 'humeroulnar head': 'Chef huméro-ulnaire'}
PART = {'clavicular part': 'Faisceau claviculaire', 'acromial part': 'Faisceau acromial', 'spinal part': 'Faisceau spinal',
        'sternocostal part': 'Faisceau sterno-costal', 'abdominal part': 'Faisceau abdominal', 'descending part': 'Partie descendante',
        'transverse part': 'Partie transverse', 'ascending part': 'Partie ascendante', 'superficial part': 'Partie superficielle', 'deep part': 'Partie profonde'}
MUSC = {'triceps brachii': 'du triceps', 'biceps brachii': 'du biceps', 'biceps femoris': 'du biceps fémoral', 'gastrocnemius': 'du gastrocnémien',
        'extensor carpi ulnaris': 'de l’extenseur ulnaire du carpe', 'flexor carpi ulnaris': 'du fléchisseur ulnaire du carpe',
        'pronator teres': 'du rond pronateur', 'flexor digitorum superficialis': 'du fléchisseur superficiel des doigts',
        'deltoid': 'du deltoïde', 'pectoralis major': 'du grand pectoral', 'trapezius': 'du trapèze', 'masseter': 'du masséter'}
DENT = {'central secondary incisor': 'Incisive centrale', 'lateral secondary incisor': 'Incisive latérale', 'secondary canine': 'Canine',
        'first secondary premolar': '1re prémolaire', 'second secondary premolar': '2e prémolaire', 'first secondary molar': '1re molaire',
        'second secondary molar': '2e molaire', 'third secondary molar': '3e molaire'}
BASE = {
 'adductor brevis': 'Court adducteur', 'adductor longus': 'Long adducteur', 'adductor magnus': 'Grand adducteur', 'adductor minimus': 'Petit adducteur',
 'atlas': 'Atlas (C1)', 'axis': 'Axis (C2)', 'body of sternum': 'Corps du sternum', 'manubrium': 'Manubrium', 'xiphoid process': 'Processus xiphoïde',
 'brachialis': 'Brachial', 'brachioradialis': 'Brachio-radial', 'calcaneus': 'Calcanéus', 'capitate': 'Capitatum', 'hamate': 'Hamatum',
 'lunate': 'Lunatum', 'pisiform': 'Pisiforme', 'scaphoid': 'Scaphoïde', 'trapezium': 'Trapèze (os)', 'trapezoid': 'Trapézoïde', 'triquetral': 'Triquétrum',
 'cuboid bone': 'Cuboïde', 'talus': 'Talus', 'navicular bone of foot': 'Naviculaire', 'medial cuneiform bone': 'Cunéiforme médial',
 'intermediate cuneiform bone': 'Cunéiforme intermédiaire', 'lateral cuneiform bone': 'Cunéiforme latéral',
 'ethmoid': 'Ethmoïde', 'frontal bone': 'Os frontal', 'occipital bone': 'Os occipital', 'parietal bone': 'Os pariétal', 'sphenoid bone': 'Sphénoïde',
 'temporal bone': 'Os temporal', 'lacrimal bone': 'Os lacrymal', 'maxilla': 'Maxillaire', 'nasal bone': 'Os nasal', 'palatine bone': 'Os palatin',
 'vomer': 'Vomer', 'zygomatic bone': 'Os zygomatique', 'inferior nasal concha': 'Cornet nasal inférieur', 'set of nasal cartilages': 'Cartilages du nez',
 'costal cartilage': 'Cartilage costal', 'extensor carpi radialis brevis': 'Court extenseur radial du carpe', 'extensor carpi radialis longus': 'Long extenseur radial du carpe',
 'extensor digiti minimi': 'Extenseur du petit doigt', 'extensor digitorum': 'Extenseur des doigts', 'extensor digitorum longus': 'Long extenseur des orteils',
 'extensor hallucis longus': 'Long extenseur de l’hallux', 'extensor indicis': 'Extenseur de l’index', 'extensor pollicis brevis': 'Court extenseur du pouce',
 'extensor pollicis longus': 'Long extenseur du pouce', 'external oblique': 'Oblique externe', 'fibularis brevis': 'Court fibulaire',
 'fibularis longus': 'Long fibulaire', 'fibularis tertius': '3e fibulaire', 'flexor carpi radialis': 'Fléchisseur radial du carpe',
 'flexor digitorum profundus': 'Fléchisseur profond des doigts', 'flexor pollicis longus': 'Long fléchisseur du pouce', 'frontalis': 'Frontal (muscle)',
 'gluteus maximus': 'Grand fessier', 'gluteus medius': 'Moyen fessier', 'gracilis': 'Gracile', 'iliacus': 'Iliaque', 'psoas major': 'Grand psoas',
 'iliocostalis cervicis': 'Ilio-costal du cou', 'iliocostalis lumborum': 'Ilio-costal des lombes', 'iliocostalis thoracis': 'Ilio-costal du thorax',
 'longissimus capitis': 'Longissimus de la tête', 'longissimus cervicis': 'Longissimus du cou', 'longissimus thoracis': 'Longissimus du thorax',
 'infraspinatus muscle': 'Infra-épineux', 'latissimus dorsi': 'Grand dorsal', 'pectineus': 'Pectiné', 'pronator quadratus': 'Carré pronateur',
 'rectus abdominis': 'Droit de l’abdomen', 'rectus femoris': 'Droit fémoral', 'rhomboid major': 'Grand rhomboïde', 'rhomboid minor': 'Petit rhomboïde',
 'sartorius': 'Sartorius', 'semimembranosus': 'Semi-membraneux', 'semitendinosus': 'Semi-tendineux', 'serratus anterior': 'Dentelé antérieur',
 'soleus': 'Soléaire', 'sternocleidomastoid': 'Sterno-cléido-mastoïdien', 'supinator': 'Supinateur', 'temporalis': 'Temporal (muscle)',
 'tensor fasciae latae': 'Tenseur du fascia lata', 'teres major': 'Grand rond', 'teres minor': 'Petit rond', 'tibialis anterior': 'Tibial antérieur',
 'vastus intermedius': 'Vaste intermédiaire', 'vastus lateralis': 'Vaste latéral', 'vastus medialis': 'Vaste médial',
 'anterior interventricular branch of coronary artery, nsn': 'Artère interventriculaire antérieure', 'circumflex branch of coronary artery': 'Artère circonflexe',
 'marginal branch of coronary artery': 'Branche marginale', 'posterior interventricular branch of coronary artery, nsn': 'Artère interventriculaire postérieure',
 'posterolateral branch of coronary artery': 'Branche postéro-latérale', 'set of interventricular septal branches of coronary artery': 'Branches septales',
 'stem of coronary artery': 'Tronc de la coronaire', 'trunk of coronary artery': 'Tronc de la coronaire', 'coronary sinus': 'Sinus coronaire', 'great cardiac vein': 'Grande veine du cœur', 'middle cardiac vein': 'Veine moyenne du cœur',
 'set of posterior veins of ventricle': 'Veines postérieures du ventricule', 'anterior papillary muscle of ventricle': 'Muscle papillaire antérieur',
 'posterior papillary muscle of ventricle': 'Muscle papillaire postérieur', 'septal papillary muscle of ventricle': 'Muscle papillaire septal',
 'papillary muscle of ventricle, nsn': 'Muscles papillaires',
 'brachiocephalic artery, nsn': 'Tronc brachio-céphalique', 'brachiocephalic vein': 'Veine brachio-céphalique', 'celiac artery': 'Tronc cœliaque',
 'common carotid artery': 'Carotide commune', 'subclavian artery': 'Artère subclavière', 'subclavian vein': 'Veine subclavière',
 'internal jugular vein': 'Veine jugulaire interne', 'common iliac artery': 'Artère iliaque commune', 'external iliac artery': 'Artère iliaque externe',
 'internal iliac artery': 'Artère iliaque interne', 'common iliac vein': 'Veine iliaque commune', 'external iliac vein': 'Veine iliaque externe',
 'internal iliac vein': 'Veine iliaque interne', 'renal artery': 'Artère rénale', 'renal vein': 'Veine rénale',
 'superior mesenteric artery': 'Artère mésentérique supérieure', 'inferior mesenteric artery': 'Artère mésentérique inférieure',
 'cerebellum': 'Cervelet', 'corpus callosum': 'Corps calleux', 'medulla oblongata': 'Moelle allongée', 'midbrain, nsn': 'Mésencéphale', 'pons': 'Pont',
 'thalamus': 'Thalamus', 'duodenum': 'Duodénum', 'kidney': 'Rein', 'lobe of thymus': 'Lobe du thymus', 'testis': 'Testicule',
 'thyroid cartilage': 'Cartilage thyroïde', 'trachea': 'Trachée', 'upper lobe of lung': 'Lobe supérieur', 'middle lobe of lung': 'Lobe moyen',
 'lower lobe of lung': 'Lobe inférieur', 'gingiva of upper jaw': 'Gencive supérieure', 'gingiva of lower jaw': 'Gencive inférieure',
 'mandible': 'Mandibule',
}
def fr(en):
    side = ''
    m = re.search(r'\b(left|right)\b ?', en)
    if m:
        side = ' · côté ' + ('gauche' if m.group(1) == 'left' else 'droit'); en = re.sub(r'\b(left|right)\b ?', '', en).replace('  ', ' ').strip()
    en = en.replace(' of  ', ' of ')
    if en in BASE: return BASE[en] + side
    m = re.fullmatch(r'(\w+) (cervical|thoracic|lumbar) vertebra', en)
    if m: return f"{ORDM[m.group(1)].replace('1re', '1re')} vertèbre {dict(cervical='cervicale', thoracic='thoracique', lumbar='lombale')[m.group(2)]} ({m.group(2)[0].upper().replace('C','C').replace('T','T').replace('L','L')}{list(ORD).index(m.group(1)) + 1})".replace('1er vertèbre', '1re vertèbre') + side
    m = re.fullmatch(r'(\w+) rib', en)
    if m: return f"{ORD[m.group(1)]} côte" + side
    m = re.fullmatch(r'(\w+) costal cartilage', en)
    if m: return f"{ORDM[m.group(1)]} cartilage costal" + side
    m = re.fullmatch(r'(\w+) (metacarpal|metatarsal) bone', en)
    if m: return f"{ORDM[m.group(1)]} {'métacarpien' if m.group(2) == 'metacarpal' else 'métatarsien'}" + side
    m = re.fullmatch(r'(proximal|middle|distal) phalanx of (.+)', en)
    if m: return f"{PHAL[m.group(1)]} {DOIGT[m.group(2)]}" + side
    m = re.fullmatch(r'(.+ head) of (.+)', en)
    if m and m.group(1) in CHEF: return f"{CHEF[m.group(1)]} {MUSC[m.group(2)]}" + side
    m = re.fullmatch(r'(.+ part) of (.+)', en)
    if m and m.group(1) in PART: return f"{PART[m.group(1)]} {MUSC[m.group(2)]}" + side
    m = re.fullmatch(r'(upper|lower) (.+) tooth', en)
    if m and m.group(2) in DENT: return f"{DENT[m.group(2)]} {'supérieure' if m.group(1) == 'upper' else 'inférieure'}" + side
    return None
