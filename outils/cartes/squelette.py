# Cartes questions-réponses : Squelette (CM 1 et CM 5). Format : voir outils/cartes_build.py.
D, G = '_d', '_g'
deux = lambda n: [n + D, n + G]
COTES, HUM, FEM, TIB = deux('cotes'), deux('humerus'), deux('femur'), deux('tibia')
GENOU = FEM + deux('patella') + TIB + deux('menisques') + deux('ligaments')
COXAL = ['coxal_d', 'coxal_g', 'coxal_d_f', 'coxal_g_f']
SAC = ['sacrum', 'sacrum_f']
H = ['sacrum', 'coxal_d', 'coxal_g']
F = ['sacrum_f', 'coxal_d_f', 'coxal_g_f']
OS_LONG = HUM + FEM + TIB

CARTES = [
    # Tête
    (['crane'], 'Os du crâne ?', 'Frontal, ethmoïde, sphénoïde, occipital, pariétaux, temporaux'),
    (['crane'], 'Os de la face ?', 'Maxillaires, palatins, zygomatiques, nasaux, lacrymaux, cornets inférieurs, vomer, mandibule'),
    (['crane'], 'Crâne : ses rôles ?', 'Protéger l’encéphale, loger l’audition et l’équilibre, insertion des muscles de la tête'),
    (['crane'], 'Face : ses rôles ?', 'Passage de l’air et de la nourriture, organes de la vue, du goût, de l’odorat, dents, muscles'),
    (['crane'], 'Voûte du crâne : quel type d’os ?', 'Des os plats'),
    (['crane'], 'Os plat du crâne : sa structure ?', 'Deux lames d’os compact autour du diploé'),
    (['crane'], 'Diploé : il contient quoi ?', 'De la moelle hématopoïétique'),
    (['mandibule'], 'Seul os mobile de la tête ?', 'La mandibule'),
    (['mandibule'], 'Mandibule : rôles ?', 'Porter les dents du bas, insertion des muscles de la mastication'),
    # Colonne
    (['cervical', 'thoracique', 'lombal'] + SAC, 'Colonne : combien de vertèbres par étage ?', '7 cervicales, 12 thoraciques, 5 lombales, sacrum (5), coccyx (4-5)'),
    (['cervical'], 'C1 et C2 : leurs noms ?', 'L’atlas (C1) et l’axis (C2)'),
    (['cervical'], 'Courbure cervicale ?', 'Lordose (concave en arrière)'),
    (['cervical'], 'Vertèbres : quel type d’os ?', 'Des os irréguliers, riches en os spongieux'),
    (['thoracique'], 'Courbure thoracique ?', 'Cyphose (convexe en arrière), courbure primitive'),
    (['thoracique'], 'Vertèbres thoraciques : articulées avec quoi ?', 'Chacune avec une paire de côtes'),
    (['thoracique'], 'Courbure latérale anormale de la colonne : nom ?', 'Une scoliose'),
    (['thoracique'], 'Carina : en regard de quelle vertèbre ?', 'T4'),
    (['lombal'], 'Courbure lombale ?', 'Lordose (concave en arrière)'),
    (['lombal'], 'Pourquoi les vertèbres lombales sont-elles sensibles à l’ostéoporose ?', 'Leur corps est en os trabéculaire, très poreux'),
    (['lombal'], 'Pourquoi les vertèbres sont-elles plus grosses en bas ?', 'Elles portent plus de poids'),
    (SAC, 'Sacrum : combien de vertèbres soudées ?', '5'),
    (SAC, 'Coccyx : combien de vertèbres, c’est le vestige de quoi ?', '4 à 5 ; vestige de la queue'),
    (SAC, 'Coccyx : quels muscles s’y attachent ?', 'Le muscle coccygien et le releveur de l’anus'),
    (SAC, 'Qu’est-ce qui est posé devant le sacrum ?', 'Le rectum'),
    (SAC + COXAL, 'Bassin : formé par quels os ?', 'Le sacrum et les deux os coxaux'),
    # Bassin
    (H, 'Bassin masculin : forme du détroit supérieur ?', 'En cœur de carte à jouer'),
    (H + F, 'Arcade pubienne : angle chez l’homme et chez la femme ?', 'Environ 60° (homme), environ 90° (femme)'),
    (H, 'Bassin masculin : comparé au féminin ?', 'Plus étroit et plus haut'),
    (F, 'Bassin féminin : forme du détroit supérieur ?', 'Arrondi (ovale transversal)'),
    (F, 'Bassin féminin : comparé au masculin ?', 'Plus large, plus évasé, moins haut ; tubérosités ischiatiques écartées'),
    (F, 'Sacrum féminin : comparé au masculin ?', 'Plus large et plus court'),
    (COXAL, 'Où se trouve le centre de gravité du corps ?', 'Dans le bassin'),
    (COXAL, 'Os coxal : quel type d’os ?', 'Os plat'),
    # Thorax
    (['sternum'], 'Sternum : ses 3 parties ?', 'Manubrium, corps, processus xiphoïde'),
    (['sternum'], 'Angle de Louis : entre quoi ?', 'Le manubrium et le corps du sternum'),
    (['sternum'], 'Angle de Louis : en face de quelle côte ?', 'La 2e côte (il sert à compter les côtes)'),
    (['sternum'], 'Os plat : définition ?', 'Une dimension plus petite que les deux autres'),
    (COTES, 'Côtes : combien de vraies, fausses, flottantes ?', '7 vraies, 3 fausses, 2 flottantes'),
    (COTES, 'Côtes vraies : autre nom ?', 'Côtes sternales'),
    (COTES, 'Côtes asternales : où s’attachent-elles ?', 'Au cartilage de la côte du dessus'),
    (COTES, 'Côtes : leurs rôles ?', 'Protéger les viscères, insertion des muscles intercostaux'),
    # Membre supérieur
    (deux('clavicule') + deux('scapula'), 'Ceinture scapulaire : quels os ?', 'Clavicule + scapula'),
    (deux('clavicule'), 'Clavicule : entre quoi ?', 'Le manubrium du sternum et la scapula'),
    (deux('clavicule'), 'Clavicule : quelle forme ?', 'Os long en S'),
    (deux('scapula'), 'Pourquoi l’épaule est-elle si libre ?', 'La scapula glisse sur le thorax'),
    (deux('scapula'), 'Scapula : avec quels os s’articule-t-elle ?', 'La clavicule et l’humérus'),
    (deux('radius') + deux('ulna'), 'Radius ou ulna : lequel est du côté du pouce ?', 'Le radius (l’ulna est côté petit doigt)'),
    (deux('ulna'), 'Ulna : ancien nom ?', 'Cubitus'),
    (deux('ulna'), 'Quel os forme la pointe du coude ?', 'L’ulna'),
    (deux('main'), 'Main : combien d’os ?', '27'),
    (deux('main'), 'Carpe : combien d’os ?', '8 os courts'),
    (deux('main'), 'Os court : définition ?', 'Trois dimensions à peu près égales'),
    (deux('main') + deux('pied'), 'Exemple type d’os courts ?', 'Les os du carpe (et du tarse)'),
    # Os long, tissu osseux
    (OS_LONG, 'Os long : définition ?', 'Une dimension plus grande que les deux autres'),
    (OS_LONG, 'Os long : où est le cartilage de croissance ?', 'Dans les métaphyses'),
    (OS_LONG, 'Diaphyse : de quoi est-elle faite ?', 'D’os compact autour de la cavité médullaire'),
    (OS_LONG, 'Membrane qui entoure l’os ?', 'Le périoste'),
    (FEM, 'Os compact : quelle part de la masse du squelette ?', '80 %'),
    (FEM, 'Os spongieux : quelle part de la masse du squelette ?', '20 %'),
    (FEM, 'Os compact : renouvellement par an ?', '2,5 % par an'),
    (FEM, 'Os spongieux : renouvellement par an ?', '10 à 50 % par an'),
    (FEM, 'Densité : os compact et os spongieux ?', '1,85 g/cm³ (compact), 0,3 g/cm³ (spongieux)'),
    (FEM, 'Plus long os du corps ?', 'Le fémur'),
    # Genou
    (GENOU, 'Genou : ses 2 articulations ?', 'Fémoro-tibiale et fémoro-patellaire'),
    (GENOU, 'Genou : combien d’axes ?', 'Mono-axial'),
    (deux('patella'), 'Patella : ancien nom ?', 'Rotule'),
    (deux('patella'), 'Patella : glissée dans quel tendon ?', 'Le tendon du quadriceps'),
    (deux('patella'), 'Patella : elle glisse dans quoi ?', 'Dans la trochlée du fémur'),
    (deux('menisques'), 'Ménisque médial : quelle forme ?', 'En C ouvert'),
    (deux('menisques'), 'Ménisque latéral : quelle forme ?', 'En O presque fermé'),
    (deux('menisques'), 'Ménisques : de quoi sont-ils faits ?', 'De fibrocartilage'),
    (deux('menisques'), 'Ménisques : rôles ?', 'Amortir les chocs, répartir la pression, rendre les surfaces concordantes'),
    (deux('ligaments'), 'LCA : position et direction ?', 'Antéro-latéral et horizontal'),
    (deux('ligaments'), 'LCA : il empêche quoi ?', 'Le tiroir antérieur (le tibia qui part en avant)'),
    (deux('ligaments'), 'LCP : position et direction ?', 'Postéro-médial et vertical'),
    (deux('ligaments'), 'LCP : il empêche quoi ?', 'Le tiroir postérieur'),
    (deux('ligaments'), 'Ligaments collatéraux du genou : lesquels ?', 'Tibial (médial) et fibulaire (latéral)'),
    (deux('ligaments'), 'Collatéraux du genou : ils empêchent quoi ?', 'Que le genou bâille sur les côtés'),
    # Jambe, pied
    (TIB + deux('fibula'), 'Tibia ou fibula : lequel porte le poids ?', 'Le tibia (la fibula stabilise la cheville)'),
    (deux('fibula'), 'Fibula : ancien nom ?', 'Péroné'),
    (deux('fibula'), 'Fibula : rôle ?', 'Stabiliser la cheville'),
    (deux('pied'), 'Pied : combien d’os ?', '26'),
    (deux('pied'), 'Os du tarse ?', 'Talus, calcanéus, naviculaire, cunéiformes, cuboïde'),
    (deux('pied'), 'Arches plantaires : rôle ?', 'Répartir le poids sur le sol'),
]
