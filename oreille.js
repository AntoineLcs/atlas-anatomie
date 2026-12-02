// Oreille droite. Peu présente dans les cours : os temporal (CM 1), cartilage élastique du pavillon (CM 2.1, CM 5),
// trompe auditive dans le nasopharynx (CM 3, CM 8), parotide devant le pavillon (CM 8). Le reste : anatomie classique.
// Osselets, tympan, cochlée, vestibule, trompe et nerf VIII : Z-Anatomy (CC BY-SA 4.0). Pavillon et os temporal : BodyParts3D.
// Conduit auditif externe : tracé schématique (outils/oreille.py).

export const GROUPES = [
  { id: 'externe', nom: 'Oreille externe' },
  { id: 'moyenne', nom: 'Oreille moyenne' },
  { id: 'interne', nom: 'Oreille interne' },
  { id: 'repere', nom: 'Repères' },
];

export const ABSENTS = ['Caisse du tympan (cavité)', 'Muscles des osselets', 'Cellules mastoïdiennes'];

const CHAINE = 'Chaîne des osselets : marteau → enclume → étrier. Elle transmet les vibrations du tympan à la fenêtre ovale et les amplifie (environ 20 fois en pression), car le tympan est bien plus grand que la fenêtre ovale.';
const HORS = 'Hors cours : anatomie classique, pour situer les structures.';

export const ORGANES = {
  pavillon: {
    nom: 'Pavillon de l’oreille', groupe: 'externe', couleur: '#e0a98f', role: 'Capte les sons',
    accroche: 'Lame de cartilage élastique couverte de peau, qui recueille les sons et les dirige vers le conduit auditif.',
    fiches: [
      ['Cartilage', 'Cartilage élastique, riche en fibres élastiques, entouré d’un périchondre : il se plie et reprend sa forme (CM 2.1 et CM 5).'],
      ['Reliefs', 'Hélix (bord enroulé), anthélix, tragus devant l’entrée du conduit, conque au centre. Le lobule, en bas, n’a pas de cartilage.'],
      ['Rapports', 'La glande parotide est juste devant le pavillon (CM 8).'],
    ],
    retenir: 'Pavillon = cartilage élastique (sauf le lobule).',
  },
  conduit: {
    nom: 'Conduit auditif externe', groupe: 'externe', couleur: '#d49a80', role: 'Mène le son au tympan',
    accroche: 'Tube d’environ 2,5 cm, de la conque au tympan, légèrement en S.',
    fiches: [
      ['Structure', 'Partie externe cartilagineuse (1/3), partie interne osseuse creusée dans l’os temporal (2/3). La peau contient des glandes cérumineuses (cérumen).'],
      ['Hors cours', HORS],
    ],
    retenir: 'Il se termine au tympan, qui ferme l’oreille externe.',
    note: 'Conduit tracé de façon schématique : il est absent des modèles 3D.',
  },
  tympan: {
    nom: 'Membrane du tympan', groupe: 'moyenne', couleur: '#c9a7a0', role: 'Vibre avec le son',
    accroche: 'Fine membrane en cône, entre le conduit auditif et la caisse du tympan. Le manche du marteau y est fixé.',
    fiches: [
      ['Rôle', 'Elle vibre sous l’effet des ondes sonores et transmet ces vibrations au marteau.'],
      ['Limite', 'Elle sépare l’oreille externe (air extérieur) de l’oreille moyenne (air venu du pharynx par la trompe).'],
      ['Hors cours', HORS],
    ],
    retenir: 'Tympan = frontière oreille externe / oreille moyenne.',
  },
  marteau: {
    nom: 'Marteau', groupe: 'moyenne', couleur: '#e6dcc4', role: 'Premier osselet',
    accroche: 'Le plus externe des osselets : son manche est collé au tympan, sa tête s’articule avec l’enclume.',
    fiches: [['Chaîne', CHAINE], ['Hors cours', HORS]],
    retenir: 'Marteau collé au tympan.',
  },
  enclume: {
    nom: 'Enclume', groupe: 'moyenne', couleur: '#ddd0b2', role: 'Osselet du milieu',
    accroche: 'Osselet central : son corps s’articule avec le marteau, sa longue branche avec l’étrier.',
    fiches: [['Chaîne', CHAINE], ['Hors cours', HORS]],
    retenir: 'Enclume au milieu de la chaîne.',
  },
  etrier: {
    nom: 'Étrier', groupe: 'moyenne', couleur: '#d3c39f', role: 'Dernier osselet',
    accroche: 'Le plus petit os du corps (environ 3 mm). Sa base ferme la fenêtre ovale de l’oreille interne.',
    fiches: [['Chaîne', CHAINE], ['Fenêtre ovale', 'La base de l’étrier pousse sur la fenêtre ovale et met en mouvement le liquide de l’oreille interne.'], ['Hors cours', HORS]],
    retenir: 'Étrier = plus petit os du corps, sur la fenêtre ovale.',
  },
  trompe: {
    nom: 'Trompe auditive', groupe: 'moyenne', couleur: '#d98c95', role: 'Équilibre la pression',
    accroche: 'Conduit qui relie la caisse du tympan au nasopharynx (CM 3 et CM 8).',
    fiches: [
      ['Rôle', 'Elle s’ouvre en avalant ou en bâillant et égalise la pression de l’air des deux côtés du tympan (oreilles bouchées en avion).'],
      ['Pharynx', 'Son orifice est sur la paroi latérale du nasopharynx, près de la tonsille pharyngée (CM 8).'],
      ['Clinique', 'Chemin des infections du nez et de la gorge vers l’oreille moyenne (otite), surtout chez l’enfant.'],
    ],
    retenir: 'Trompe auditive = pont entre oreille moyenne et pharynx.',
  },
  cochlee: {
    nom: 'Cochlée', groupe: 'interne', couleur: '#c77d6a', role: 'Organe de l’audition',
    accroche: 'Tube enroulé en limaçon (2 tours et demi), creusé dans le rocher de l’os temporal.',
    fiches: [
      ['Rôle', 'Elle contient l’organe spiral (de Corti), dont les cellules ciliées changent les vibrations du liquide en messages nerveux.'],
      ['Os temporal', 'L’oreille interne est logée dans l’os temporal, qui abrite les organes de l’audition et de l’équilibre (CM 1).'],
      ['Hors cours', HORS],
    ],
    retenir: 'Cochlée = audition.',
  },
  vestibule: {
    nom: 'Vestibule et canaux semi-circulaires', groupe: 'interne', couleur: '#b98fb0', role: 'Organe de l’équilibre',
    accroche: 'Partie centrale du labyrinthe osseux, avec les 3 canaux semi-circulaires disposés dans les 3 plans de l’espace.',
    fiches: [
      ['Rôle', 'Le vestibule (utricule et saccule) sent la position de la tête et les accélérations en ligne droite. Les canaux semi-circulaires sentent les rotations.'],
      ['Fenêtre ovale', 'La base de l’étrier s’appuie sur la fenêtre ovale, dans la paroi du vestibule.'],
      ['Hors cours', HORS],
    ],
    retenir: 'Vestibule et canaux = équilibre.',
  },
  nerf: {
    nom: 'Nerf vestibulo-cochléaire (VIII)', groupe: 'interne', couleur: '#e6c35c', role: 'Porte l’audition et l’équilibre',
    accroche: 'Huitième nerf crânien, formé du nerf cochléaire (audition) et du nerf vestibulaire (équilibre).',
    fiches: [
      ['Trajet', 'De l’oreille interne au tronc cérébral, par le méat acoustique interne de l’os temporal.'],
      ['Hors cours', HORS],
    ],
    retenir: 'VIII = nerf de l’audition et de l’équilibre.',
  },
  temporal: {
    nom: 'Os temporal', groupe: 'repere', couleur: '#d8cdb6', role: 'Repère', opacite: 0.22, toujours: true,
    accroche: 'Os latéral du crâne qui abrite l’oreille moyenne et l’oreille interne.',
    fiches: [['Crâne', 'Le crâne protège l’encéphale et abrite les organes de l’audition et de l’équilibre (CM 1).']],
    retenir: 'Voir la section Squelette.',
  },
};

// Écarter : oreille externe vers le dehors (droite du patient = x négatif), oreille interne vers le dedans
export const ECLATE = {
  pavillon: [-0.55, 0.05, 0], conduit: [-0.3, 0, 0], tympan: [-0.1, 0.15, 0],
  marteau: [0, 0.35, 0.05], enclume: [0.12, 0.42, -0.05], etrier: [0.22, 0.3, 0.05],
  trompe: [0.2, -0.25, 0.25], cochlee: [0.4, -0.05, 0.2], vestibule: [0.4, 0.2, -0.15], nerf: [0.65, 0, 0],
};
