// Système endocrinien : résumé du cours CM 4 (glandes endocrines).
// Thyroïde, parathyroïdes, hypophyse (adéno- et neurohypophyse) et reins : modèles Z-Anatomy calés sur BodyParts3D.
// Ovaires : forme schématique (outils/synth_ovaires.py).
// Rein : lissiecowley (via Z-Anatomy), CC BY-NC 4.0.

export const GROUPES = [
  { id: 'tete', nom: 'Dans la tête' },
  { id: 'cou', nom: 'Cou et thorax' },
  { id: 'abdo', nom: 'Abdomen' },
  { id: 'gonades', nom: 'Gonades' },
  { id: 'repere', nom: 'Repères' },
];

export const ABSENTS = ['Îlots de Langerhans (microscopiques)', 'Tissus endocrines diffus (eicosanoïdes)'];


export const ORGANES = {
  hypothalamus: {
    nom: 'Hypothalamus', groupe: 'tete', couleur: '#c98bb0', role: 'Chef d’orchestre',
    accroche: 'Jonction entre le système nerveux et le système endocrinien : il commande l’hypophyse.',
    fiches: [
      ['Situation', 'Sous le thalamus, au-dessus de l’hypophyse, avec laquelle il forme une unité fonctionnelle.'],
      ['Connexions', 'Système limbique, cortex, thalamus, systèmes ortho- et parasympathique.'],
      ['9 hormones', 'GHRH / GHIH (somatocrinine) → hGH. TRH (thyréolibérine) → TSH. CRH (corticolibérine) → ACTH. PRH / PIH → prolactine. GnRH (gonadolibérine) → FSH et LH. Plus l’ADH (vasopressine) et l’ocytocine, stockées dans la neurohypophyse.'],
      ['Voie', 'Ses hormones descendent par les axones puis par le système porte vers l’adénohypophyse.'],
      ['ADH', 'Osmorécepteurs → ADH → réabsorption d’eau par le rein, vasoconstriction. Maintient le volume circulant. Sans ADH : diabète insipide (2 l → 20 l d’urine par jour).'],
    ],
    retenir: 'Rétro-inhibition : quand l’hormone finale est suffisante, l’hypothalamus et l’hypophyse freinent leur sécrétion.',
  },
  hypophyse: {
    nom: 'Hypophyse', groupe: 'tete', couleur: '#d06d8f', role: 'Glande maîtresse',
    accroche: 'Petite glande de 1 cm (un pois, 500 mg) qui commande la plupart des autres glandes.',
    fiches: [
      ['Situation', 'Dans la fosse de la selle turcique de l’os sphénoïde, sous l’hypothalamus.'],
      ['3 zones', 'Neurohypophyse (axones venus de l’hypothalamus), pars intermedia (chez le fœtus), adénohypophyse (7 hormones).'],
      ['Adénohypophyse', 'hGH (somatotrophine) : croissance, réparation, métabolisme. TSH : sécrétion de T3 et T4. FSH et LH : ovaires et testicules. PRL (prolactine) : glande mammaire. ACTH : cortisol de la surrénale. MSH : mélanocytes.'],
      ['Hormone de croissance', 'GHRH → hGH → somatomédines (os, cartilage, muscles, foie) : synthèse des protéines, lipolyse, hausse de la glycémie (effet diabétogène).'],
    ],
    retenir: 'Les « stimulines » de l’adénohypophyse (TSH, ACTH, FSH, LH) font travailler d’autres glandes.',
  },
  epiphyse: {
    nom: 'Épiphyse (glande pinéale)', groupe: 'tete', couleur: '#9c7fc4', role: 'Horloge biologique',
    accroche: 'Petite glande en pomme de pin (0,1 à 0,2 g), suspendue au toit du 3e ventricule.',
    fiches: [
      ['Cellules', 'Pinéalocytes.'],
      ['Hormone', 'Mélatonine, dérivée de la sérotonine, sécrétée dans l’obscurité.'],
      ['Rôles', 'Règle l’horloge biologique, induit le sommeil, antioxydant contre les radicaux libres.'],
    ],
    retenir: 'Obscurité → mélatonine → sommeil.',
  },
  thyroide: {
    nom: 'Glande thyroïde', groupe: 'cou', couleur: '#c8566a', role: 'Métabolisme de base',
    accroche: 'Glande en papillon à l’avant du cou, autour de la trachée.',
    fiches: [
      ['Forme', '2 lobes latéraux reliés par un isthme (parfois un lobe pyramidal), 2 échancrures.'],
      ['Rapports', 'Conduit laryngo-trachéal, muscles infra-hyoïdiens, gaine carotidienne. Capsule et gaine péri-thyroïdienne.'],
      ['Vaisseaux', 'Artères et veines thyroïdiennes supérieures et inférieures.'],
      ['Hormones', 'T3 et T4 : accélèrent le métabolisme basal, stimulent la pompe Na⁺/K⁺ (effet calorigène), l’utilisation du glucose et des acides gras, la synthèse des protéines, la lipolyse, et renforcent l’effet des catécholamines. Calcitonine : inhibe la résorption de l’os par les ostéoclastes.'],
      ['Régulation', 'Froid → hypothalamus (TRH) → adénohypophyse (TSH) → captation d’iode et sécrétion de T3 et T4 → production d’ATP et de chaleur.'],
    ],
    retenir: 'Axe TRH → TSH → T3/T4, freiné par rétro-inhibition.',
    note: 'Modèle Z-Anatomy (CC BY-SA 4.0), calé sur BodyParts3D.',
  },
  parathyroides: {
    nom: 'Glandes parathyroïdes', groupe: 'cou', couleur: '#e8a65a', role: 'Calcium et phosphore',
    accroche: 'Petites glandes (habituellement 4) à l’arrière de la thyroïde.',
    fiches: [
      ['Situation', 'Région antérieure du cou, derrière les lobes de la thyroïde.'],
      ['Hormone', 'Parathormone : régule le métabolisme phospho-calcique.'],
      ['Couple', 'Elle travaille en face de la calcitonine thyroïdienne.'],
    ],
    retenir: 'Parathormone et calcitonine règlent le calcium sanguin en sens opposés.',
    note: 'Modèle Z-Anatomy (CC BY-SA 4.0), calé sur BodyParts3D.',
  },
  thymus: {
    nom: 'Thymus', groupe: 'cou', couleur: '#b7a2b8', role: 'Immunité',
    accroche: 'Glande de l’immunité, grosse chez l’enfant, qui s’atrophie progressivement (involution).',
    fiches: [
      ['Situation', 'Médiastin antéro-supérieur, autour de la trachée et des gros vaisseaux, entre les deux poumons.'],
      ['Rapports', 'En avant le plastron sterno-costal, en arrière le péricarde, l’aorte et la veine cave supérieure.'],
      ['Forme', '2 lobes asymétriques adossés, 2 cornes cervicales inconstantes, volume variable. Surface lobulée, grisâtre.'],
      ['Hormones', 'Thymopoïétine (agit sur les cellules nourricières des prothymocytes) et thymuline, qui rend les lymphocytes T immunocompétents.'],
    ],
    retenir: 'Le thymus « éduque » les lymphocytes T.',
  },
  surrenale_d: {
    nom: 'Glande surrénale droite', groupe: 'abdo', couleur: '#e2b44f', role: 'Glande vitale',
    accroche: 'Glande triangulaire, jaunâtre et friable, posée sur le pôle supérieur du rein.',
    fiches: [
      ['Rapports', 'En arrière le diaphragme, en bas le rein. À droite : foie et veine cave inférieure.'],
      ['Cortex', 'Zone glomérulée : minéralocorticoïdes (aldostérone : Na⁺, K⁺, pression et volume sanguin). Zone fasciculée : glucocorticoïdes (cortisol : glucose, rythme jour-nuit, résistance au stress). Zone réticulée : androgènes (DHEA, ou DHA).'],
      ['Médulla', 'Cellules chromaffines (ganglion sympathique modifié) : adrénaline et noradrénaline, qui intensifient les réactions au stress et à l’effort.'],
      ['Vaisseaux', 'Artère phrénique inférieure, artère surrénale moyenne, artère rénale. Innervation par le plexus solaire.'],
    ],
    retenir: 'Cortex = stéroïdes (sel, sucre, sexe). Médulla = catécholamines.',
  },
  surrenale_g: {
    nom: 'Glande surrénale gauche', groupe: 'abdo', couleur: '#e2b44f', role: 'Glande vitale',
    accroche: 'Même structure que la droite, mais de forme plutôt semi-lunaire : les surrénales sont asymétriques.',
    fiches: [
      ['Rapports', 'En arrière le diaphragme, en bas le rein. À gauche : estomac et aorte.'],
      ['Aldostérone', 'Hémorragie → rénine (rein) → angiotensine I → angiotensine II (poumons) → aldostérone → réabsorption de Na⁺ et d’eau → le volume sanguin remonte.'],
      ['Androgènes', 'DHEA (ou DHA) : pilosité axillaire et pubienne, poussée de croissance de fin de puberté. Après la ménopause, seule source d’œstrogènes.'],
    ],
    retenir: 'Les surrénales sont des glandes endocrines vitales.',
  },
  pancreas: {
    nom: 'Pancréas', groupe: 'abdo', couleur: '#e6a98a', role: 'Glande mixte',
    accroche: 'Glande à la fois exocrine (suc digestif) et endocrine (insuline, glucagon).',
    fiches: [
      ['Situation', 'Épigastre et hypochondre gauche, encadré par le duodénum, devant la VCI et l’aorte, derrière l’estomac.'],
      ['Forme', 'En virgule, rosé à jaunâtre, mou : tête, isthme, corps, queue.'],
      ['Îlots de Langerhans', '1 à 2 millions. Cellules α (17 %) : glucagon, augmente la glycémie. Cellules β (70 %) : insuline, diminue la glycémie. Cellules δ (7 %) : somatostatine. Cellules PP : polypeptide pancréatique.'],
      ['Exocrine', '1,2 à 1,5 l de suc par jour : bicarbonate et enzymes (amylase, trypsine, lipase…), versé dans D2 par les conduits de Wirsung et de Santorini.'],
      ['Diabète', 'Type 1 : manque d’insuline. Type 2 : résistance à l’insuline.'],
    ],
    retenir: 'Insuline et glucagon sont antagonistes : l’une baisse la glycémie, l’autre la monte.',
  },
  testicules: {
    nom: 'Testicules', groupe: 'gonades', sexe: 'h', couleur: '#d9a7b5', role: 'Hormones sexuelles',
    accroche: 'Gonades masculines : elles produisent les spermatozoïdes et la testostérone.',
    fiches: [
      ['Testicules', 'Spermatozoïdes. Testostérone et inhibine : production du sperme, caractères sexuels secondaires (voix, barbe).'],
      ['Commande', 'GnRH (hypothalamus) → FSH et LH (adénohypophyse) → gonades.'],
    ],
    retenir: 'FSH et LH de l’hypophyse pilotent les gonades.',
  },
  ovaires: {
    nom: 'Ovaires', groupe: 'gonades', sexe: 'f', couleur: '#e0a3c0', role: 'Hormones sexuelles',
    accroche: 'Gonades féminines : 2 petites amandes dans le petit bassin, qui produisent les ovocytes et les hormones sexuelles.',
    fiches: [
      ['Situation', 'Dans le petit bassin, contre la paroi latérale (fossette ovarique), sous la bifurcation de l’artère iliaque commune. Environ 3 à 4 cm de long.'],
      ['Hormones', 'Œstrogènes (œstradiol, œstrone), progestérone, inhibine (freine la FSH), relaxine (grossesse).'],
      ['Rôles', 'Seins et hanches à la puberté, cycle menstruel avec FSH et LH, maintien de la grossesse, préparation à la lactation.'],
      ['Commande', 'GnRH (hypothalamus) → FSH et LH (adénohypophyse) → ovaires.'],
    ],
    retenir: 'Ovaires : ovocytes + œstrogènes et progestérone, pilotés par FSH et LH.',
    note: 'Forme schématique : le modèle 3D de base est masculin et n’a pas d’ovaires. Ils sont dessinés à leur place habituelle.',
  },
  genital_f: {
    nom: 'Utérus, trompes et vagin', groupe: 'gonades', sexe: 'f', couleur: '#d98da6', role: 'Appareil génital féminin',
    accroche: 'L’utérus, entre vessie et rectum, reçoit les trompes qui coiffent les ovaires.',
    fiches: [
      ['Utérus', 'Organe musculaire creux en poire (environ 7,5 x 5 x 2,5 cm) : fond, corps, isthme et col. Normalement antéversé et antéfléchi, basculé en avant au-dessus de la vessie.'],
      ['Trompes', 'Environ 10 cm, de la corne utérine à l’ovaire : partie interstitielle, isthme, ampoule (lieu de la fécondation) et pavillon frangé qui capte l’ovocyte.'],
      ['Rapports', 'Devant : la vessie. Derrière : le rectum (CM 10 : chez la femme, le rectum est derrière l’utérus et le vagin), avec entre les deux le cul-de-sac de Douglas.'],
      ['Commande hormonale', 'Œstrogènes (phase folliculaire) puis progestérone (corps jaune) préparent la muqueuse utérine à la nidation.'],
    ],
    retenir: 'Ovaire → pavillon → trompe (ampoule : fécondation) → utérus (nidation) → col → vagin.',
    note: 'Formes schématiques placées dans le petit bassin : le modèle 3D de base est masculin. Vessie non représentée.',
  },
  encephale: {
    nom: 'Encéphale (partiel)', groupe: 'repere', couleur: '#e3cfc8', role: 'Repère', opacite: 0.3, toujours: true,
    accroche: 'Thalamus, tronc cérébral, cervelet et corps calleux, pour situer les glandes de la tête.',
    fiches: [['Repère', 'L’hypothalamus est sous le thalamus, l’épiphyse en arrière, au toit du 3e ventricule.']],
    retenir: 'Les hémisphères cérébraux ne sont pas affichés.',
  },
  voies_air: {
    nom: 'Larynx et trachée', groupe: 'repere', couleur: '#9fbfd3', role: 'Repère', opacite: 0.35, toujours: true,
    accroche: 'Le cartilage thyroïde et la trachée, autour desquels se moule la thyroïde.',
    fiches: [['Repère', 'Voir la section Respiratoire.']],
    retenir: 'L’isthme de la thyroïde passe devant les premiers anneaux de la trachée.',
  },
  reins: {
    nom: 'Reins', groupe: 'abdo', couleur: '#a8574e', role: 'Rénine et calcitriol',
    accroche: 'Organe urinaire, mais aussi endocrine : il lance la cascade rénine → aldostérone et active la vitamine D.',
    fiches: [
      ['Situation', 'Rétropéritonéaux, de part et d’autre de la colonne (T12 à L3). Le droit est un peu plus bas, à cause du foie. La surrénale coiffe le pôle supérieur.'],
      ['Rénine', 'Hémorragie ou baisse de pression → rénine (rein) → angiotensinogène (foie) → angiotensine I → angiotensine II (poumons) → aldostérone (surrénale).'],
      ['Cible de l’aldostérone', 'Le rein réabsorbe Na⁺ puis l’eau par osmose (le volume sanguin remonte) et excrète K⁺ et H⁺.'],
      ['Autres rôles', 'Réabsorption d’eau sous ADH (neurohypophyse). Calcitriol : forme active de la vitamine D, sous l’effet de la parathormone.'],
      ['Bassinet', 'Le bassinet (pelvis rénal) collecte l’urine au hile et se prolonge par l’uretère.'],
    ],
    retenir: 'Surrénale = « au-dessus du rein ». Rein → rénine → … → aldostérone → le rein garde Na⁺ et eau.',
    note: 'Modèle du rein : lissiecowley (via Z-Anatomy), licence CC BY-NC 4.0, utilisation non commerciale.',
  },
  duodenum: {
    nom: 'Duodénum', groupe: 'repere', couleur: '#c98a6d', role: 'Repère', opacite: 0.22, toujours: true,
    accroche: 'Le cadre duodénal (D1 à D4) encadre la tête du pancréas.',
    fiches: [['Repère', 'Les conduits pancréatiques débouchent dans D2. Voir la section Digestif.']],
    retenir: 'Duodénum en C autour de la tête du pancréas.',
  },
  squelette: {
    nom: 'Squelette', groupe: 'repere', sexe: 'h', couleur: '#e9e2d3', role: 'Repères osseux', opacite: 0.3,
    accroche: 'Crâne, colonne, cage thoracique et bassin.',
    fiches: [['Repère', 'L’hypophyse est logée dans la selle turcique de l’os sphénoïde.']],
    retenir: 'Voir la section Squelette pour le détail des os.',
  },
};

ORGANES.squelette_f = { ...ORGANES.squelette, sexe: 'f', fiches: [...ORGANES.squelette.fiches, ['Bassin', 'Bassin féminin, plus large et plus évasé.']] };

// Vue éclatée : chaque glande s'écarte sur le côté de sa région.
export const ECLATE = {
  hypothalamus: [-0.17, -0.07, 0.1], hypophyse: [0.17, -0.1, 0.12], epiphyse: [0.17, 0.04, 0],
  thyroide: [-0.32, 0.06, 0.12], parathyroides: [0.3, 0.1, 0.06], thymus: [0.34, -0.06, 0.1],
  surrenale_d: [-0.34, 0.06, 0.05], surrenale_g: [0.34, 0.06, 0.05], pancreas: [0, -0.18, 0.25], reins: [0, 0.1, -0.2],
  testicules: [0, 0.07, 0.15], ovaires: [0, 0.12, 0.25], genital_f: [0, 0.2, 0.35],
};
