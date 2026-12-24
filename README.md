# Atlas anatomique 3D (prototype)

## Licence

© 2026 Antoine L. **Tous droits réservés.** Le code, l'interface, les textes, fiches et questions de l'atlas ne sont pas libres : toute copie ou réutilisation, même partielle, est interdite sans autorisation écrite (voir [`LICENSE`](LICENSE)). Le dépôt est public seulement pour héberger le site.

Restent sous leur propre licence : les modèles BodyParts3D (CC BY-SA 2.1 JP) et Z-Anatomy (CC BY-SA 4.0), le rein de lissiecowley (CC BY-NC 4.0), les modèles 3D adaptés ou dessinés pour l'atlas (`data/*.json`, CC BY-SA 4.0 par obligation de partage dans les mêmes conditions), Three.js (MIT, `vendor/three/`) et les diapositives des cours (`schemas/`, propriété des enseignants). Détails plus bas et dans le Guide du site (partie 6).

Site statique, organisé en sections (un système à la fois, choisi par les onglets ; lien direct : `#corps`, `#digestif`, `#respiratoire`, `#squelette`, `#coeur`, `#endocrine`, `#muscles`). L’onglet Corps entier réunit toutes les sections dans le repère du squelette (`loadComposite` dans app.js) avec calques par système, transparence, recherche, isoler, masquer et coupe frontale.
- `index.html`, `app.js` : page et scène Three.js (chargement, sélection, fiche, liste, vue éclatée, boucle d'animation, sections)
- `atlas/` : les parties de l'atlas sorties d'`app.js` (un fichier par fonction) : `battement.js` (cœur qui bat + ECG), `cycle-hormonal.js`, `fleches.js` (flèches vers les parties, Cacher les noms), `legendes.js`, `boussole.js`, `puzzle.js`, `annuler.js`, `panneaux.js` (panneaux repliables), `guide.js` (Guide + contact), `visite.js` (visites guidées : atlas au premier lancement, bouton « Visite guidée » du Guide ou `?visite` ; Espace Étude à sa première ouverture, lien « Revoir la visite » de son accueil ou `?visite=etude` ; `localStorage` `atlas-visite` et `atlas-visite-etude` = déjà vues ; textes anglais dans `outils/i18n/interface.tsv`), `commun.js` (petites fonctions partagées). Chaque module exporte `installer(ATLAS)` : `ATLAS`, défini en haut d'`app.js`, donne accès à l'état partagé (`ATLAS.SYS`, `ATLAS.organs`, `ATLAS.camera`, `ATLAS.select()`…), en écriture seulement pour les quelques variables que les modules modifient (`camAnim`, `focusTarget`…). Un nom d'`app.js` utilisé par un module doit figurer dans `ATLAS`.
- `systemes.js` : liste des sections (nom, fichier 3D, cadrage)
- `organes.js` : textes du digestif (CM 8, CM 10) ; `respiratoire.js` : textes du respiratoire (CM 3, CM 2.2) ; `squelette.js` : textes du squelette (CM 1, genou du CM 5), 216 os regroupés en 33 pièces ; `coeur.js` : textes du cœur et des vaisseaux (CM 7, CM 9), 26 pièces par modèle (+ 3 repères : poumons, foie, squelette) ; `endocrine.js` : glandes endocrines (CM 4), 11 pièces dont thyroïde, parathyroïdes, hypophyse et reins tirés de Z-Anatomy ; `muscles.js` : muscles (CM 6), 32 pièces droite + gauche, identifiants dans `outils/muscles_ids.py`
- `data/*.json` : modèles 3D compressés, un fichier par système

Pour ajouter un système : un fichier de textes sur le modèle de `respiratoire.js` (ORGANES, GROUPES, ABSENTS, ECLATE),
une entrée dans `systemes.js`, et sa liste de pièces dans `outils/convert.py` :

    python3 outils/convert.py <dossier_stl> respiratoire data/respiratoire.json


## Versions des fichiers (`?v=`) et sécurité de la page

- **Versions** : chaque adresse locale du site (`app.js?v=…`, `data/coeur.json?v=…`, images `schemas/`) porte une empreinte de son contenu, calculée par `python3 outils/versions.py`. **Le lancer avant chaque commit** qui modifie un `.js`, un `data/*.json`, `index.html` ou une image de `schemas/`. Il ne touche que ce qui a changé et propage les versions (un JSON modifié change la version de la page qui le charge, et ainsi de suite jusqu'à `index.html`), pour que les visiteurs ne gardent jamais un mélange d'anciens et de nouveaux fichiers. `python3 outils/versions.py --verifier` dit si tout est à jour, sans rien écrire. Ne plus écrire de `?v=` à la main.
- **Modèles 3D (`data/*.bin`)** : le site télécharge `data/<section>.bin`, pas le `.json`. Le `.json` reste la source écrite par les scripts d'`outils/` ; `python3 outils/binaire.py` en tire le `.bin` (mêmes nombres, rangés pour bien se compresser : ~2 fois plus léger à télécharger), décodé par `maillages.js` (partagé par l'atlas et l'Espace Étude, un seul téléchargement par section). **Après tout changement d'un `data/<section>.json` : `python3 outils/binaire.py` puis `python3 outils/versions.py`.** Décompression native (`DecompressionStream`), ou `vendor/fflate/` (MIT) sur les vieux navigateurs.
- **Ordre des maillages** (22 décembre 2026) : `outils/maille.py`, appelé par `binaire.py`, range sommets et triangles de proche en proche ; mêmes nombres, moitié moins à télécharger (10,7 → 5,7 Mo pour tout l'atlas). L'ordre des sommets du `.bin` n'est donc plus celui du `.json` (les plages des parties, elles, ne changent pas).
- **Démarrage** : `index.html` annonce tous les modules (`<link rel="modulepreload">`, liste écrite par `versions.py`) et `amorce.js` lance tout de suite le téléchargement du premier modèle. Nouvelle section : ajouter son `.bin` dans `amorce.js` (sinon elle marche, un peu moins vite).
- **Three.js réduit** : `vendor/three/three.atlas.min.js` ne contient que les éléments utilisés. Si on utilise un nouveau `THREE.Xxx`, relancer `node outils/three.mjs` (la vérification GitHub signale l'oubli).
- **Images à la demande** : la boucle de `app.js` ne redessine la 3D que si caméra, pièces, couleurs ou opacités ont changé (`imageChangee()`), et s'endort après 1 s sans mouvement. Si un nouvel effet anime autre chose (uniform, lumière…), l'ajouter à `imageChangee()` ou à `anime`, sinon il ne se verra pas. Même principe dans `vue3d.js` (`aDessiner`).
- **Corps entier, chargement progressif** : le squelette est téléchargé seul d'abord (le corps s'affiche en ~3 s au lieu de ~14 s sur une connexion moyenne), puis les autres sections deux à la fois dans l'ordre `PRIORITE` d'`app.js` (cœur, digestif, respiratoire… ; muscles, masqués au départ, en dernier). Chacune apparaît dans la scène dès qu'elle arrive (`ajouterAuCorps`), avec la barre « Chargement des autres parties » et la ligne « Encore en chargement » dans les calques. `PREMIERES` = sections attendues avant le premier affichage.
- **Tests automatiques** : à chaque PR, GitHub (`.github/workflows/verif.yml`) vérifie les `.bin`, les versions, les cartes et le cours, puis ouvre le site dans Chromium (`outils/test_site.mjs`) : corps entier, chaque section, Espace Étude, mode anglais, vue téléphone. Le test échoue à la moindre erreur dans la console, fichier introuvable, violation CSP ou appel à un site extérieur. En local : `node outils/test_site.mjs` (avec Playwright installé).
- **Ce qui est publié** : `python3 outils/site.py` rassemble dans `_site/` les seuls fichiers du site (pages, `.js`, `atlas/`, `data/*.bin` et les petits `.json` du cours, `schemas/`, `icons/`, `fonts/`, `vendor/`, `LICENSE`). Les outils, le README et les `.json` sources des modèles 3D restent dans le dépôt mais ne sont plus servis. GitHub publie `_site/` par `.github/workflows/publier.yml` à chaque envoi sur `main`, seulement si les vérifications et le test dans un navigateur passent. Réglage à faire une fois : *Settings > Pages > Build and deployment > Source* = **GitHub Actions** (avant ce réglage, Pages continue de servir tout le dépôt). Le zip et la copie du projet se font aussi depuis `_site/`.
- **Polices** : Inter et Instrument Serif sont dans `fonts/` (licence SIL OFL 1.1, `fonts/OFL-*.txt`), plus chez Google Fonts : la page ne contacte aucun site tiers.
- **CSP** (`<meta http-equiv="Content-Security-Policy">` dans `index.html`) : le navigateur n'exécute que les scripts du site lui-même, plus l'importmap autorisée par son empreinte `sha256-…` (tenue à jour par `outils/versions.py`). Toute ressource ajoutée depuis un autre site (CDN, police, image) sera bloquée : l'héberger dans le dépôt. L'artifact claude.ai charge three.js depuis jsdelivr : y retirer cette ligne CSP (ou y ajouter `https://cdn.jsdelivr.net` à `script-src`).

## Fonctions
- Atlas : tourner, écarter (vue éclatée), déplacer les organes, cliquer pour lire la fiche, repères osseux, puzzle (les quiz et l'examen sont dans l'Espace Étude).
- Interface : sections dans un menu déroulant en haut à gauche ; liste, fiche, commandes et titre se rangent avec leur flèche (état gardé dans le navigateur). La molette zoome vers le curseur.
- Composition : `convert.py` garde pour chaque pièce faite de plusieurs maillages la liste `parts` (nom français via `outils/noms_fr.py`, plages de sommets et de faces). Quand on choisit un organe, ou qu'on zoome et le survole, ses parties se colorent ; la fiche les liste et un clic zoome sur une partie. Des étiquettes fléchées (bouton Flèches) relient chaque partie à son nom, et « Écarter les parties » les sépare. Les organes d'un seul tenant sont découpés en zones du cours (`ZONES` dans `convert.py` : œsophage, estomac, duodénum D1–D4, côlon en 5 segments, pancréas, rectum, foie, os longs en épiphyses/métaphyses/diaphyse), avec des repères fléchés (`MARKS` : cardia, pylore, courbures, angle de Treitz, ampoule de Vater, angles coliques). Limites approximatives, posées à l'œil. Le foie est coupé en lobes droit et gauche approximatifs (`ZONES` dans `convert.py`) : BodyParts3D n'a pas de lobes du foie, ni de sous-parties pour l'estomac, le côlon, le pancréas, le rein ou les cavités du cœur.
- Bouche : 28 dents et 2 gencives (digestif et respiratoire). Langue, lèvres, palais, glandes salivaires et pharynx n'existent pas dans BodyParts3D.
- Mode puzzle : les 14 pièces sont rangées sur les côtés, réduites. On les glisse sur leur silhouette grise ; elles s'aimantent
  quand elles sont assez près (0,07 unité de scène à l'écran, au moins 24 px). Lâcher une pièce sur la place d'un autre organe
  compte une erreur et la renvoie sur le côté. Indice : la pièce et sa place clignotent. Fin : temps, erreurs, indices, 1 à 3
  étoiles, record gardé dans le navigateur (localStorage).

## Lancer en local
Le site charge des fichiers, il faut donc un petit serveur (double-cliquer sur index.html ne suffit pas) :

    python3 -m http.server 8000

puis ouvrir http://localhost:8000. Three.js 0.170.0 est chargé depuis cdn.jsdelivr.net.

## Mettre en ligne (GitHub Pages)
Pousser ce dossier dans un dépôt GitHub, puis Settings > Pages > Deploy from branch > main / root.

## Modifier les textes
Dans `organes.js` ou `respiratoire.js` : nom, couleur, rôle, accroche, fiches, « À retenir ».

## Modèles 3D
Certaines pièces viennent de Z-Anatomy (https://www.z-anatomy.com, licence CC BY-SA 4.0, dérivé de BodyParts3D) : 8 segments du foie, 4 cavités du cœur, langue, voile du palais, pharynx (3 étages), glandes salivaires, voie biliaire principale, épiglotte, thyroïde, parathyroïdes, adéno- et neurohypophyse, bronches lobaires et segmentaires (B1 à B10), 3 valvules de la valve aortique, veines azygos et hémi-azygos, veine porte hépatique, veines splénique et mésentériques, veines hépatiques, axe des veines testiculaires (CardioVascular41.fbx), ménisques et ligaments croisés et collatéraux des deux genoux (Joints100.fbx, recalés par translation sur fémur, tibia et patella, écart médian < 1 mm). `outils/fbxread.py` lit les FBX du dépôt GitHub LluisV/Z-Anatomy (Resources/Models/FBX) ; `outils/zanatomy.py` les cale sur BodyParts3D (échelle et translation ajustées par ICP, écart médian 1 à 5 mm ; thyroïde descendue de 23 mm sous le cartilage thyroïde) et les écrit en STL `ZA*.stl` à côté des STL BodyParts3D, avec `za_reperes.json` (repères fléchés). Le rein et le bassinet viennent du modèle « Kidney » de lissiecowley inclus dans Z-Anatomy, sous licence CC BY-NC 4.0 (https://creativecommons.org/licenses/by-nc/4.0/) : le site reste donc gratuit et non commercial. Ils sont recentrés sur les reins BodyParts3D. L’oreille interne (aussi NC) n’est pas utilisée.
BodyParts3D, © The Database Center for Life Science, licence CC BY-SA 2.1 Japon
(https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html), via la copie en STL de
https://github.com/Kevin-Mattheus-Moerman/BodyParts3D (version 3.0). Les maillages ont été simplifiés
et convertis par `outils/convert.py`. La licence impose de garder cette mention et de partager les
modèles modifiés sous la même licence.

## Application installable (PWA) et mise en ligne
- `manifest.webmanifest`, `icons/` (générées par `outils/icons.py`), `sw.js` (hors connexion), `pwa.js` (bouton Installer, aide iPhone).
- three.js est copié dans `vendor/three/` (licence MIT) : le site ne dépend d'aucun CDN.
- Après chaque mise à jour du site, augmenter `VERSION` dans `sw.js` pour que les appareils installés se mettent à jour.
- Hébergement gratuit : GitHub Pages (dépôt public, Settings > Pages > Deploy from a branch > main / root) ou Netlify Drop (glisser le dossier sur app.netlify.com/drop).
- `../app-anatomie-site.zip` : le site prêt à déposer (sans `outils/`).


Autres découpes : le coccyx est séparé du « sacrum » de BodyParts3D (qui l’inclut) sous l’apex du sacrum (zone `sacrum` de `convert.py`). Le palais osseux est extrait des maxillaires et palatins par `outils/palais.py` (fichiers `SYNpalais_*.stl`). Les lèvres sont le maillage BodyParts3D « labial part of mouth ». Les ovaires n’existent ni dans BodyParts3D ni dans Z-Anatomy : `outils/synth_ovaires.py` dessine deux amandes schématiques (3,5 x 2 x 1 cm) dans la fossette ovarique (`SYNovaire_*.stl`).

## Modèle féminin (bouton Homme / Femme)
BodyParts3D et Z-Anatomy sont des modèles masculins. Le bouton Homme / Femme (sections Squelette, Endocrine et Corps entier, choix gardé dans `localStorage` `atlas-sexe`) (l'Espace Étude, lui, fait réviser les organes des deux sexes) remplace les pièces marquées `sexe: 'h'` par leurs versions `sexe: 'f'` :
- os coxaux et sacrum `_f` : le bassin masculin est déformé dans `convert.py` (fonction `femme`) : bassin plus large, arcade pubienne plus ouverte, ischions écartés, petit bassin moins haut, sacrum plus large et plus court ; les cotyles restent en place ;
- utérus, col, vagin et trompes schématiques (`outils/synth_genital.py`, fichiers `SYNuterus/col/vagin/trompe_*.stl`) et ovaires (`outils/synth_ovaires.py`) à la place des testicules.
Ce ne sont pas des scans d'une vraie femme. Un vrai bassin féminin scanné existe sur NIH 3D (3DPX-015843, CC BY-NC-SA 4.0) si on veut le substituer plus tard.

## Articulations (CM 5)
Section `articulations.js` / `data/articulations.json` : capsules, ligaments, disques, bourrelets et ménisques de Z-Anatomy (`Joints100.fbx`, CC BY-SA 4.0), membres du côté droit. `outils/articulations.py` cale chaque région (ATM, rachis, bassin, épaule, coude, poignet, hanche, genou, jambe, cheville) par translation ICP des os Z-Anatomy voisins sur ceux de BodyParts3D (écart médian 0,3 à 2,3 mm) et écrit `ZAart_*.stl`.

## Système lymphatique (CM 9)
Section `lymphatique.js` / `data/lymphatique.json`. `outils/lymphatique.py` regroupe les nœuds de Z-Anatomy (`LymphoidOrgans100.fbx`) par région (`ZAlym_*.stl`) et trace de façon schématique le conduit thoracique (citerne du chyle à L1-L2 jusqu'à l'angle veineux gauche) et le conduit lymphatique droit (`SYNconduit_*.stl`), en écartant automatiquement la courbe de l'aorte, de l'œsophage et des vertèbres.

## Cœur qui bat (CM 7)
Bouton « Battements » de la section Cœur (`battement: true` dans `systemes.js`, `atlas/battement.js`) : cycle de 0,8 s joué 2 fois plus lentement, atriums puis ventricules qui se contractent, valves vertes (ouvertes) ou rouges (fermées), tracé ECG schématique avec les 5 phases du cycle et les bruits B1 et B2.

Veines importantes (CM 8 diapo 36, CM 9 diapos 5-6 et 16, CM 3, CM 11) : pièces `azygos` (azygos, hémi-azygos, hémi-azygos accessoire), `porte` (veine porte hépatique, veines splénique, mésentériques supérieure et inférieure), `v_hepatiques`, `v_testic` (homme) et `v_ovar` (femme), plus la grande et la moyenne veine du cœur dans `veines_coeur` et le foie en repère transparent. Pour les refaire : `python3 outils/zanatomy.py <FBX> <stl> --seulement v_azygos,v_hemiazygos,v_hemiazygos_acc,v_porte,v_splenique,v_mes_sup,v_mes_inf,v_hepatiques,v_testic_d,v_testic_g,foie1,…,foie8`, puis `python3 outils/veines_gonades.py <stl>` (veines testiculaires en tubes de 2 mm arrêtées à z = 775 mm, bas du JSON ; veines ovariques schématiques : même axe au-dessus du bassin puis ligament suspenseur jusqu'à l'ovaire), puis `convert.py <stl> coeur data/coeur.json --seulement veines_coeur,azygos,porte,v_hepatiques,v_testic,v_ovar,foie`.

Système de conduction (CM 7, diapos 24-25) : pièce `conduction` de `data/coeur.json` (nœud sino-atrial, voie internodale, nœud atrio-ventriculaire, faisceau de His, branches droite et gauche, fibres de Purkinje), dessinée par `outils/conduction.py` sur les 4 cavités Z-Anatomy (lancers de rayons depuis l'axe du ventricule gauche). **À relancer après chaque `convert.py coeur`**, qui réécrit le JSON sans elle. Le script écrit aussi, par sommet, l'instant d'arrivée de l'influx (`activ`) et la cavité suivie (`suit`) : avec Battements, l'influx s'allume en jaune vif en phase avec l'ECG (`INFLUX`, `stepInflux` dans atlas/battement.js : SA à l'onde P, retard du nœud AV, His et branches puis Purkinje au QRS) et la pièce suit la contraction des cavités. Légendes du Cœur = schéma de la diapo 24 (points imprimés par le script).

Bouton « Cycle » (mode Femme de Reproducteur, et d’Endocrine ; `cycle.js` pour les courbes, les textes et les étapes, `atlas/cycle-hormonal.js`) : graphique schématique des 28 jours avec FSH, LH, œstrogènes et progestérone, bandes des phases (règles, folliculaire, ovulation, lutéale), pause (Espace) et barre rouge déplaçable comme l’ECG. Dans Reproducteur, la coupe agrandie (`coupe_uterus`) suit le jour : chaque stade de follicule (secondaire, de De Graaf, rompu avec l’ovocyte libéré, corps hémorragique, corps jaune, corps blanc) grandit ou disparaît (tables `CLES` de `cycle.js`), l’endomètre s’amincit vers le myomètre pendant les règles (et rougit) puis s’épaissit jusqu’au jour 21. Contenu : CM 4 (GnRH, FSH, LH, œstrogènes, progestérone, inhibine) et CM 11, complétés par la physiologie classique.

## Réglages du corps entier sur téléphone
Sur petit écran, le bouton « Réglages » en tête de la rangée de calques ouvre un panneau avec la recherche, le curseur Coupe et la transparence de chaque système.

## Suivi des révisions
Le quiz de l'Espace Étude retient sur l’appareil (localStorage `atlas-revision`) chaque réponse par pièce, en boîtes de 0 à 4 : bonne réponse = boîte suivante, erreur ou « Passer » = boîte 0. Les pièces des petites boîtes reviennent plus souvent ; à partir de la boîte 3 une pièce est maîtrisée. Le panneau du quiz montre la progression de la section (avec « Effacer »), la liste marque les pièces maîtrisées ou à revoir, et le menu des sections affiche le pourcentage maîtrisé.

## Oreille
Section `oreille.js` / `data/oreille.json` (oreille droite). Les cours en parlent peu (os temporal CM 1, cartilage élastique du pavillon CM 2.1 et CM 5, trompe auditive CM 3 et CM 8) : les fiches complètent avec l’anatomie classique et le disent. `outils/oreille.py` cale sur l’os temporal BodyParts3D (ICP) les osselets, le tympan, la cochlée, le vestibule, la trompe auditive et le nerf VIII de Z-Anatomy, garde le pavillon droit de BodyParts3D (FMA52780, coupé au ras du crâne) et trace un conduit auditif externe schématique.

## Tissus (histologie, CM 2.1 et CM 2.2)
Section `tissus.js` / `data/tissus.json`, hors du corps entier (`horsCorps`). `outils/tissus.py` construit 23 blocs schématiques (épithéliums, glandes, muscles, neurone et nerf, conjonctifs, cartilages, os compact et spongieux) avec des couleurs proches d’une coloration HE ; chaque partie porte sa couleur (6e champ de `parts`), toujours affichée. Un coin des blocs est retiré (booléens manifold3d) pour montrer les noyaux et les chondroplastes, comme une coupe. Modèles pédagogiques, pas des scans.

## Navigation à la souris
Clic gauche glissé : faire glisser la vue (haut, bas, gauche, droite), même sur un organe ; simple clic gauche : choisir l’organe. Clic droit : uniquement déplacer un organe (le menu du navigateur est désactivé sur la 3D). Tourner la vue : seulement avec la boussole en haut à droite. Molette : zoom. Une boussole (G/D, H/B, A/P) près de la fiche tourne la vue quand on glisse dessus et place la caméra face à un côté quand on clique une lettre. Au doigt, rien ne change (un doigt dans le vide tourne la vue).

## Boussole en haut à droite (atlas-v23)

La boussole G/D, H/B, A/P est maintenant en haut à droite, à gauche de la fiche. Quand on replie la fiche, elle glisse dans le coin, sous le bouton « Fiche ». Pendant un examen blanc, elle reste à gauche du panneau.

## Guide des fonctionnalités (atlas-v24)

Le bouton « Guide » (point d'interrogation, à côté du titre) ouvre la liste de toutes les fonctionnalités, en quatre parties : Explorer, Manipuler, Se tester, Pratique. Le texte est dans index.html (bloc `#guideFond`) : à mettre à jour à chaque nouvelle fonctionnalité.

Guide (atlas-v25) : les parties alternent deux teintes proches et chaque fonctionnalité est séparée par un trait léger.

Menus (atlas-v26) : même style que le Guide partout (variable CSS `--tint`). Les groupes de la liste des organes, les sections du menu, les blocs de la fiche, le mode d'emploi et les erreurs de l'examen alternent deux teintes proches, avec un trait léger entre chaque ligne.

## Contact (atlas-v27)

Partie 5 « Contact » du Guide, également accessible par le lien « Contact » dans les crédits de la fiche : auteur Antoine L., lien GitHub « Signaler une erreur » (issues du dépôt), GitHub et LinkedIn. L'adresse e-mail n'apparaît nulle part en clair dans le code : elle est assemblée en JavaScript au clic sur « Afficher l'adresse », pour que les robots ne la récupèrent pas.

## Sources et licences dans le Guide (atlas-v28)

Les crédits détaillés (BodyParts3D, Z-Anatomy, rein CC BY-NC, modèles propres, textes, Three.js) sont dans la partie 6 du Guide. La fiche n'affiche plus qu'une ligne courte avec un lien « Sources et licences », ce que les licences Creative Commons autorisent (attribution par un lien vers une page qui contient les informations).

## Aperçu du lien (atlas-v29)

Balises Open Graph ajoutées par build_site.py : quand on partage le lien (WhatsApp, Messenger, Teams, e-mail), un aperçu s'affiche avec le titre, une description et l'image icons/apercu.jpg (capture du Corps entier, 1200×630).

## Site non installable pour le moment (2026-12-03)

À la demande d'Antoine, le site n'est plus installable comme application : pas de manifeste, pas de bouton « Installer », pas de mode hors ligne, et la ligne « Hors ligne » du Guide est retirée.
- `sw.js` est maintenant un service worker de retrait (outils/sw-desinstalle.js). Les appareils qui avaient déjà installé l'atlas le récupèrent, vident leurs caches et se désinscrivent. `pwa.js` (outils/pwa-desinstalle.js) fait de même à chaque visite.
- L'icône déjà posée sur un écran d'accueil reste, mais elle ouvre simplement le site en ligne.
- **Pour revenir en arrière :** lancer `python3 outils/build_site.py <site> <sortie> --installable`. Le script remet alors outils/sw-pwa.js et outils/pwa-installable.js. Il faut aussi changer leur VERSION dans outils/sw-pwa.js (actuellement atlas-v29) et remettre la ligne « Hors ligne » dans la partie Pratique du Guide (index.html).

Menu des sections (2026-12-03) : entrée « Urinaire · CM 11 · bientôt » ajoutée à côté de « Peau · bientôt ». Le cours CM 11 est dans les fichiers du projet.

Menu (2026-12-03) : entrée « Reproducteur · CM 11 · bientôt » ajoutée. Antoine a choisi deux onglets distincts pour le CM 11 (Urinaire et Reproducteur).

## Appareil urinaire (CM 11, 2026-12-03)

Nouvelle section « Urinaire » (urinaire.js, data/urinaire.json). Elle remplace l'entrée « bientôt » du menu ; « Reproducteur · CM 11 · bientôt » reste.
- **Pièces :** rein droit en coupe frontale, rein gauche, deux uretères, vessie, urètre masculin (bouton Homme) ou féminin (bouton Femme), artères et veines rénales.
- **Repères :** aorte, veine cave inférieure et vaisseaux iliaques ; surrénales ; prostate (homme) ; squelette de T10 au bassin.
- **Rein droit en coupe** (outils/urinaire.py, qui ne lit que FMA7204.stl et FMA15571.stl) : BodyParts3D n'a qu'un rein plein. On le remplit en voxels de 0,6 mm avec des structures posées d'après la coupe du cours (diapo 3/60), 14 parties : capsule fibreuse, cortex, colonnes, pyramides, papilles, calices mineurs et majeurs, bassinet, sinus rénal, artère et veine rénales, et un petit néphron dessiné dans la pyramide du haut (néphron, tube rénal collecteur, tubule rénal droit jusqu'à la papille, comme la diapo 3). Au centre, comme au cours, on ne voit que l'arbre blanc des calices (une coupelle sur la pointe de chaque papille coupée, et seulement là : chaque calice mineur part d'une pyramide ; 3 calices majeurs, le bassinet) posé sur le fond du sinus mis en retrait ; l'artère et la veine rénales s'arrêtent au hile, et de petits vaisseaux interlobaires restent dans les colonnes (retours du 2026-12-09 : pas de jaune, « que des tubes blancs »). On garde ensuite la moitié postérieure, et les couleurs fixes viennent de COULEURS_PARTIES dans convert.py. Le script écrit aussi SYNuretere_d (l'uretère droit de BodyParts3D, sans la partie qu'il fait passer dans le sinus) et SYNuretre_f.
- **Zones** dans convert.py : vessie (corps et dôme / base, avec des flèches sur les ostiums des uretères, l'ostium interne de l'urètre et le détrusor) et urètre masculin (parties prostatique, membranacée et spongieuse).
- **Corps entier :** l'appareil urinaire est un calque, et endocrine.reins passe en doublon.
- Reconstruire : `python3 outils/urinaire.py <stl>`, puis `python3 outils/convert.py <stl> urinaire data/urinaire.json`.

**Néphron agrandi (2026-12-03).** Il est posé à côté du rein droit en coupe : glomérule, capsule de Bowman, artérioles afférente et efférente, artère interlobulaire, capillaires péritubulaires, tubules proximal et distal, deux branches de l'anse de Henlé, tube collecteur et conduit papillaire.
- Deux panneaux en repère (cortex en haut, médulla en bas) et un petit trait montrent où il se trouve dans le rein.
- Tubes balayés le long de splines (outils/nephron.py), couleurs fixes dans COULEURS_PARTIES.
- Exclu du Corps entier (doublon `urinaire.nephron`), car il est hors échelle.

**Flèches du néphron, du glomérule et de la barrière de filtration (2026-12-06).**
- Pointes des flèches : un marqueur SVG par couleur, avec un liseré blanc (le marqueur unique en `context-stroke` n'était pas dessiné par Chrome : les flèches n'avaient pas de pointe, dans toutes les sections).
- Point visé : `ANCRES` dans `convert.py` (mm patient) donne, pour ces trois schémas, la coupe du rein droit et les coupes agrandies du testicule et de l'utérus (Reproducteur), un point bien visible de face et propre à chaque partie ; l'atlas pose la pointe exactement dessus (`ancres` du JSON). Sans cela, la flèche visait le sommet le plus proche du centre de la boîte de la partie : au milieu du glomérule pour le feuillet pariétal, les podocytes, les pédicelles… et dans le sinus pour toutes les parties du rein en coupe (2026-12-06, signalé avec le schéma « Coupe frontale du rein droit » du cours). Points choisis avec une image de profondeur vue de face (plus grande distance au bord de la partie visible).
- Le corpuscule agrandi est tourné comme la figure du cours « Corpuscule rénal (vue interne) » (`TOURNE` dans `glomerule.py`) : pôle vasculaire à gauche, afférente en haut, efférente en bas, macula densa entre les deux, tubule proximal à droite. Le néphron suit l'autre figure du cours (néphron juxtamédullaire) : afférente à droite, du côté de l'artère interlobulaire ; les deux figures du cours ne sont pas dans le même sens.
- Néphron (figure « Néphron juxtamédullaire ») : artère arquée, veines interlobulaire et arquée, artériole et veinule droites (vasa recta) et repère « Jonction corticomédullaire » ajoutés (2026-12-06).
- Néphron, comme la figure du cours : capsule fibreuse en haut, tube collecteur courbé vers la papille rénale qui s’ouvre dans un calice mineur, petites flèches sombres pour le sens de l’urine (SYNneph_papille, _calice, _capsule_fib, _sens dans outils/nephron.py) (2026-12-06).
- Néphron, diapo 5 du CM 11 : pôle vasculaire à droite (afférente au-dessus, efférente en dessous), le tubule contourné proximal part du côté gauche du corpuscule et **monte** vers la capsule fibreuse avant de redescendre vers l’anse ; flèche de sens vers le haut sur le tubule proximal ; ancres des flèches refaites pour les pièces modifiées (2026-12-09).
- Anse de Henlé : partie descendante, puis partie ascendante en deux segments (grêle, puis large), comme la figure du cours.
- Téléphone : noms courts sur les étiquettes (`courts` dans la fiche de l'organe, `urinaire.js`), nom complet au survol.
- Refaire seulement ces pièces : `python3 outils/nephron.py <stl>`, `python3 outils/glomerule.py <stl>`, puis `python3 outils/convert.py <stl> urinaire data/urinaire.json --seulement nephron,corpuscule` (le JSON garde son centre et son échelle ; seuls les fichiers SYNneph_/SYNglom_ sont relus).

## Appareil reproducteur (CM 11, décembre 2026)
- Nouvelle section « Reproducteur » (remplace l'onglet « bientôt ») : `reproducteur.js`, `data/reproducteur.json`.
- Homme (BodyParts3D) : testicules, épididymes, conduits déférents, vésicules séminales, prostate, urètre (3 parties), corps caverneux, corps spongieux, gland. Dessinés pour l'atlas : scrotum translucide, glandes bulbo-urétrales, conduits éjaculateurs.
- Femme (formes schématiques) : ovaires, trompes, utérus, col, vagin.
- Coupes agrandies posées à côté du bassin : testicule et épididyme (2 fois), spermatozoïde (environ 1000 fois), coupe frontale de l'utérus, des trompes et de l'ovaire avec les stades des follicules et les ligaments.
- Modèles : `outils/reproducteur.py <dossier_stl>` puis `outils/convert.py <dossier_stl> reproducteur data/reproducteur.json`.
- Corps entier : les testicules, ovaires et organes génitaux de la section Endocrine y sont remplacés par ceux de cette section ; les coupes agrandies n'y figurent pas.
- Compléments (même jour, « tout ce qu'il y a dans le cours ») : vulve (mont du pubis, grandes et petites lèvres, clitoris, ostiums fléchés), ligaments utérosacraux et paracervix, culs-de-sac vésico-utérin, recto-utérin et recto-vésical, mésovarium, fundus ; prépuce, couronne du gland, ostium externe, bulbe du pénis, diaphragme urogénital, ligament suspenseur du pénis. Tout est dessiné dans `outils/reproducteur.py`.

## Peau (CM 12, 10 décembre 2026)
Section « Peau » (`peau.js`, `data/peau.json`), qui remplace l’onglet « Peau · bientôt ». Hors du corps entier (`horsCorps`, comme Tissus) : c’est un bloc de peau agrandi.
- **Modèle** construit par `outils/peau.py` (aucune base 3D libre n’a la peau en coupe), comme une maquette en plastique d’après le schéma du cours (diapo 9, « Derme ») : un bloc épiderme (5 couches, très épaissi), derme (papillaire avec les papilles, réticulaire avec les fibres de collagène), hypoderme (fascia superficiel, lobules de graisse). Sur la face avant (la coupe), en relief : poil et follicule pileux (tige, racine, follicule, bulbe, papille), glande sébacée, muscle arrecteur, glandes sudoripares mérocrine (canal en spirale, pore) et apocrine (s’ouvre dans le follicule), récepteurs de la diapo 13 (Meissner dans une papille, Pacini dans l’hypoderme, Ruffini, terminaisons libres, disque de Merkel, plexus de la racine du poil), nerf sensitif, artère, veine et capillaires en boucle.
- **Vues agrandies** autour du bloc : épiderme en cellules (diapo 7 : kératinocytes, mélanocyte, macrophagocyte, cellule de Merkel…), ongle en coupe sagittale (diapo 22), poil en coupe transversale en marches d’escalier (diapo 18).
- Chaque partie porte sa couleur ; pointes des flèches (`ancres`) et repères (crête épidermique, papille du derme) écrits dans le script ; noms courts sur téléphone (`courts`). Bouton « Légendes » : le bloc de face avec les 22 termes de la diapo 9 (points affichés à la fin de la sortie de `peau.py`, à recopier dans `LEGENDE` de `peau.js` si le bloc change).
- Reconstruire : `python3 outils/peau.py data/peau.json` (Python avec numpy, trimesh, manifold3d, shapely ; pas de fichiers BodyParts3D). Les faces planes ont des sommets séparés (arêtes vives), sinon l’atlas lisse les normales.
- Espace Étude : CM 12 dans `CMS` d’`etude.js` (un CM nouveau est coché d’office, clé `atlas-etude-cm-connus`), cours `outils/cours/12.py` (texte des schémas compris), cartes `outils/cartes/peau.py`, slides → pièces dans `outils/cours3d.py`.

## Schémas du cours à côté de la 3D (10 décembre 2026, publiés le 11 décembre 2026)
Bouton « Schéma » (barre du bas) : la diapo du CM s'ouvre à droite de la 3D sur ordinateur (la fiche se range
et revient à la fermeture), et prend la place de la 3D sur téléphone (le bouton devient « 3D »). Flèches, liste des diapos et touches ← →.
Quand une pièce est choisie, ses diapos (d'après `data/cours3d.json`) passent d'abord. Clic sur la diapo = plein écran, zoom molette / pincer / clic.
Dans l'Espace Étude, l'onglet **Schémas** (à la place de l'ancien onglet Fiches depuis le 16/12/2026) montre les diapos de `data/schemas.json` (`pages`) CM par CM, l'une sous l'autre, avec « Cacher les légendes », une recherche par titre et « Lire le cours › » qui ouvre la même slide dans le Cours. Dans le Cours, sur ordi (≥ 1180 px), la colonne de droite montre la diapo de la slide lue ; sur les écrans plus petits, « Voir la diapo » (schémas importants seulement) l'ouvre sous le texte. Pour cela `outils/diapos.py` met en images **toutes** les pages des PDF (1000 px, qualité 55, ~19 Mo de plus) dans le même dossier `schemas/<CM>/` ; les schémas importants gardent leur image 1200 px de `outils/schemas.py` et sont les seuls à avoir des légendes cachables. Après avoir vidé `schemas/` et relancé `schemas.py`, relancer `diapos.py`. Ailleurs dans l'Étude, un petit bouton « Schéma du cours » (`btnSch` dans etude.js) ouvre en plein écran les diapos de la pièce (sinon de sa section), avec ‹ › : fiches, dos des cartes, après la réponse au quiz, correction de l'examen, erreurs. Jamais avant la réponse. Code : `schemas.js` (panneau, plein écran) ; images `schemas/<CM>/<page>.webp`
(1200 px, WebP qualité 58, ~10 Mo pour 162 diapos) et liste `data/schemas.json`, faites par `python3 outils/schemas.py <dossier des PDF>`
(pymupdf + pillow), depuis les PDF **vierges** (sans notes). Seuls les schémas importants sont gardés : liste `GARDEES` par CM en tête du script
(CM 12 choisi par l'étudiante, les autres sur ce modèle), avec les sections de chaque CM et les plages de pages (CM 9, CM 11).
Pour changer la sélection : modifier `GARDEES`, supprimer `schemas/`, relancer.
**Cacher les légendes** (pour s'interroger) : bouton « Cacher les légendes » sous la diapo, dans la barre du plein écran et au-dessus des diapos de l'onglet Cours de l'Étude (`cadreDiapo`, `boutonCacherPour`) ; chaque légende
au bout d'une flèche est recouverte d'une étiquette jaune, un tap la retourne (et la recache). Le choix est gardé (`localStorage` `atlas-schemas-cacher`).
Les étiquettes sont dans `data/legendes.json` (`"<CM>-<page>": [[x, y, l, h], ...]` en millièmes de la diapo), faites par
`python3 outils/legendes.py <dossier des PDF>` (pymupdf + rapidocr_onnxruntime) : texte du PDF + lecture (OCR) des légendes imprimées dans
les figures, en laissant visibles titres, phrases du cours et sources. Le dict `CORRIGE` du script garde les retouches faites à la main
diapo par diapo (`--verif DOSSIER` dessine les étiquettes sur chaque diapo pour vérifier ; `--cache ocr.json` évite de relancer l'OCR).
Après un changement de `GARDEES`, relancer aussi `outils/legendes.py` et monter `VL` dans schemas.js.
**Les diapos appartiennent aux enseignants** : publiées sur le site principal le 11 décembre 2026 à la demande d'Antoine
(`robots.txt` demande toujours de ne pas indexer `schemas/`). Pour les retirer du site principal : remettre `!DEV ||` dans `paintSchemaBtn` (app.js),
`DEV &&` dans `btnSch` et devant `chargerSchemas()` (etude.js) et la classe `devonly` (avec `hidden`) sur l'entrée « Schéma du cours » du Guide.

## Version de développement (4 décembre 2026)
- 9 décembre 2026 : tout l'atlas est publié sur le site normal (Urinaire, Reproducteur, cycle hormonal, Légendes du cours, Cacher les noms, anglais).
- 11 décembre 2026 : l'Espace Étude et les schémas du cours sont publiés aussi ; `?dev` ne montre plus que l'étiquette « développement » (et les sections de `EN_DEV`, vide).
- Version de développement, avec tout : ajouter `?dev` à l'adresse, par exemple https://antoinelcs.github.io/atlas-anatomie/?dev (une étiquette « Développement » s'affiche à côté du titre).
- **Différences avec le vrai site** (24 décembre 2026) : l'étiquette « développement » est un bouton qui ouvre la liste de ce qui change (`atlas/differences.js`). **À chaque changement visible fait sur `dev`, ajouter une entrée dans `data/nouveautes.json`** (`id` unique, `type` : modeles, contenu, etude, affichage ou vitesse, `titre`, `texte` ou `avant`/`apres`, `sections`) et sa traduction dans `outils/i18n/interface.tsv`. Sur le site dev, la page lit aussi le fichier du vrai site et retire ce qui y est déjà : la liste se vide seule quand `dev` passe sur `main`, il n'y a rien à effacer.
- Pour publier une section vérifiée : la retirer de `EN_DEV` dans `systemes.js`.

## Placement des modèles dessinés (4 décembre 2026, version ?dev)
- Petit bassin féminin refait dans Blender (sans écran, `outils/bassin_feminin.py`, à lancer avec un Python qui a `bpy` 5.2) : vessie féminine (vessie BodyParts3D dont la paroi postérieure est ramenée vers l'avant), vagin, col, utérus antéversé et antéfléchi, urètre, vulve, trompes, uretères féminins prolongés jusqu'à la vessie, ligaments utérosacraux et paracervix. Chaque position est calée sur des repères mesurés (symphyse, rectum, vessie, os du bassin) : voir l'en-tête du script.
- Ce script remplace les formes de `synth_genital.py` (ne plus lancer ce dernier : il écraserait SYNuterus, SYNcol, SYNvagin et SYNtrompe_*). Ovaires déplacés de 2 à 3 mm (`synth_ovaires.py`) pour ne plus toucher l'os.
- Homme : prépuce qui suit le gland et le corps du pénis, diaphragme urogénital posé dans l'espace libre entre prostate et bulbe, glandes bulbo-urétrales dedans, ligament suspenseur de la symphyse au dos du pénis (`reproducteur.py`).
- Légendes du cours (bouton « Légendes », modèle Homme) : vue de côté, l'avant à droite, comme la coupe sagittale du CM 11 (diapo 37), avec les 15 termes entourés fléchés en même temps (`LEGENDE` dans `reproducteur.js` ; côté de chaque étiquette comme sur la diapo ; prostate et corps spongieux translucides pour voir les conduits éjaculateurs et l'urètre spongieux ; coupes agrandies cachées). Pointes choisies par `outils/sagittale_h.py data/reproducteur.json` (image de profondeur vue de droite), qui découpe aussi l'ampoule du conduit déférent dans le JSON (même règle que `ZONES_ID` de `convert.py`). Un autre schéma du cours peut être ajouté de la même façon dans n'importe quelle section (export `LEGENDE`).
- Contrôles : `outils/sagittal.py` et `outils/coupe.py` dessinent des coupes, `outils/chevauche.py` liste les organes qui se traversent.
- La section Endocrine n'est pas encore régénérée : elle garde les anciennes formes féminines jusqu'à la validation.

## Langue : français / anglais (publiée le 9 décembre 2026)
Le Guide propose un menu « Langue · Language » (Français / English), gardé dans le navigateur (`localStorage` `atlas-lang`). Par défaut, l'atlas est en français.
- Les textes restent écrits en français dans les fichiers des sections et dans `app.js` / `index.html`. En anglais, `i18n.js` les remplace : `traduireObjet()` traduit les données des sections au démarrage (noms, fiches, quiz, cycle), et un `MutationObserver` traduit tout le texte affiché (boutons, fiches, flèches, puzzle, examen). Un texte sans traduction reste simplement en français.
- Dictionnaire : `outils/i18n/contenu.tsv` (sections, parties des organes) et `outils/i18n/interface.tsv` (interface, Guide), une ligne `français<TAB>anglais`, nombres variables écrits `{0}`, `{1}`. Les phrases construites avec un nom (« Masquer … », « Pas ici : cette place est celle de « … » ») sont dans `MOTIFS` de `i18n.js`.
- Après une modification : `python3 outils/i18n_build.py` régénère `i18n-en.js`. Pour trouver les textes encore en français : `python3 -m http.server 8765` puis `node outils/i18n_manque.js` (Playwright) ; dans le navigateur, `atlasManque()` dans la console les liste aussi.
- Quand un texte français change, sa traduction ne s'applique plus : ajouter la nouvelle phrase au .tsv.

## Espace Étude (9 décembre 2026, publié le 11 décembre 2026)
Les boutons Quiz et Examen de l'atlas laissent la place au bouton « Étude » (dans l'en-tête ; dans la barre du bas sur téléphone), qui ouvre un espace plein écran à part (adresse `#etude`). Le code est séparé de l'atlas pour pouvoir en faire plus tard une page à part (`etude.html`) sans rien réécrire :
- `etude.js` : l'espace lui-même (Accueil, Cours, Schémas, Quiz, Examen blanc, Erreurs ; les fiches des pièces n'ont plus d'onglet : « Lire les fiches des pièces » sur la page du Quiz, « Voir la fiche » dans les corrections, et un clic sur une ligne de progression) et le choix des CM. Chaque section est rattachée aux CM cités dans son champ `cours` de `systemes.js` (Digestif = CM 8 et CM 10, Cœur = CM 7 et CM 9…) ; les titres des CM sont dans `CMS`. Il ne reçoit de `app.js` que deux fonctions (`initEtude`) : ouvrir une pièce dans l'atlas et prévenir quand l'espace s'ouvre ou se ferme (l'atlas ne se dessine plus pendant ce temps).
- `vue3d.js` : la petite vue 3D (son propre rendu Three.js) : pièce seule, pièce en couleur dans sa section, partie allumée en orange, ou section entière où l'on clique une pièce. Chaque section n'est téléchargée et décodée qu'une fois.
- `revision.js` : le suivi des révisions (`atlas-revision`, partagé avec l'atlas) et la liste des erreurs à revoir (`atlas-erreurs`) : une pièce ratée y reste jusqu'à 2 bonnes réponses d'affilée (quiz, examen ou cartes « Je savais »).
- Préférences gardées sur l'appareil : CM choisis (`atlas-etude-cm`), types de questions, nombre de questions et chrono de l'examen. Les notes d'examen restent dans `atlas-examens`.
- Page du **Quiz**, bloc « Cartes à retourner » (et toujours en haut de la liste des fiches), deux paquets de 20 cartes : **Cartes questions** (une question précise au recto, « Tubule contourné proximal : il réabsorbe quoi ? », une réponse courte au verso, avec la petite vue 3D de la pièce) et **Reconnaître les pièces** (recto : le modèle seul ; verso : nom, rôle, « À retenir », la fiche entière se déplie). Les cartes questions sont écrites à la main d'après les fiches, section par section, dans `outils/cartes/<section>.py` (`CARTES = [(pièces, question, réponse), ...]`), compilées par `python3 outils/cartes_build.py` en `data/cartes.json` et vérifiées par `node outils/cartes_verif.mjs` (pièce inconnue = erreur ; liste les pièces sans carte). Suivi par carte dans `atlas-etude-cartes` (boîtes 0 à 4, les cartes ratées reviennent plus souvent) ; une carte ratée met sa pièce dans les erreurs. Après un changement de `data/cartes.json`, lancer `python3 outils/versions.py` (voir « Versions des fichiers »). Texte en français même en mode anglais.
- Onglet **Cours** : le texte de chaque CM, slide par slide (mode « Cacher les titres » / « Cacher le texte » qui floute une partie, dévoilée au clic ; sur ordi, « ‹ Masquer les CM » en haut de la lecture range la liste des CM de gauche, choix gardé dans `atlas-etude-cours-plie` ; colonne de droite qui suit la lecture : boutons, diapo de la slide lue (avant le 16/12/2026 : petite vue 3D de la pièce), « Voir dans l’atlas › » vers la pièce dont parle la slide, sommaire avec la slide en cours. Correspondance slide → pièces : `outils/cours3d.py` → `data/cours3d.json`, vérifiée par `node outils/cours3d_verif.mjs`), rédigé fidèlement d'après les PDF (sans les images des profs), avec une recherche dans tous les cours. Source : `outils/cours/<CM>.py`, compilée par `python3 outils/cours_build.py` en `data/cours.json` (`{ "<CM>": { titre, slides: [{ n, titre, texte }] } }` ; dans `texte`, une ligne qui commence par « - » est une puce). Après un changement de `data/cours.json`, lancer `python3 outils/versions.py` (voir « Versions des fichiers »). Le texte reste en français même en mode anglais (`translate="no"`, respecté par `i18n.js`). Avant tout usage payant ou public, les profs doivent valider ces textes.
- **Remettre à zéro** : sur l'Accueil, chaque ligne de progression a un bouton (deux clics) qui efface la révision et les erreurs de cette section (`REV`/`ERR` dont la clé commence par `<section>.`) ; un bouton sous l'historique efface les examens (`atlas-examens`).
- Depuis le 9 décembre 2026, l'ancien Quiz et l'ancien Examen ne sont plus affichés nulle part ; leur code a été supprimé le 11 décembre 2026 (accord d'Antoine), il reste dans l'historique Git avant la PR 56. Le bouton « Étude » est ouvert à tous depuis le 11 décembre 2026 (l'ancienne bulle « bientôt » `#etBientot` est supprimée).

## Organes dessinés, version réaliste (22 décembre 2026)
Les organes qui n'existent dans aucune base 3D sont maintenant **sculptés** par des scripts Python (numpy, scipy, scikit-image, trimesh, fast-simplification ; ni Blender ni fichier STL) qui écrivent directement dans `data/*.json`, en gardant les noms, les parties et les places d'avant. Aucun modèle extérieur ajouté, donc aucune nouvelle licence.
- `outils/sculpture.py` : la boîte à outils (formes pleines mélangées en douceur, bruit, tubes le long d'une courbe, allègement, ancres des flèches).
- `outils/realiste_femme.py` : coupe de l'utérus et de l'ovaire, utérus, col, vagin, trompes, ovaires, ligaments, vulve ; ovaires et `genital_f` d'Endocrine.
- `outils/realiste_homme.py` : coupe du testicule, spermatozoïde, scrotum ; testicules et épididymes lissés, grain sur les autres organes.
- `outils/realiste_rein.py` : rein droit en coupe, uretère droit, néphron, corpuscule, barrière de filtration. `outils/rein_contour.json` = contour du rein droit BodyParts3D, tiré de l'ancien modèle.
- `outils/grain.py` : seulement un grain de tissu (peau, tissus, conduits de l'oreille et lymphatiques), sans toucher aux formes.
- `matiere.js` (atlas et Espace Étude) : dessine le grain et les nuances des maillages qui ont les champs `matiere` (`f` finesse, `b` relief, `m` marbrure) et `teinte` (un octet par sommet, 128 = neutre).

**Refaire** : `realiste_femme.py`, puis `realiste_homme.py`, `realiste_rein.py`, `grain.py`, enfin `binaire.py` et `versions.py`. **Les relancer après tout `convert.py`** sur ces sections (ou `peau.py`, `tissus.py`), qui remettrait les anciennes formes. Ces scripts remplacent les formes de `reproducteur.py`, `bassin_feminin.py`, `urinaire.py`, `nephron.py` et `glomerule.py`.
