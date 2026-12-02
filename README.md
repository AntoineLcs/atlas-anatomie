# Atlas anatomique 3D (prototype)

Site statique, organisé en sections (un système à la fois, choisi par les onglets ; lien direct : `#corps`, `#digestif`, `#respiratoire`, `#squelette`, `#coeur`, `#endocrine`, `#muscles`). L’onglet Corps entier réunit toutes les sections dans le repère du squelette (`loadComposite` dans app.js) avec calques par système, transparence, recherche, isoler, masquer et coupe frontale.
- `index.html`, `app.js` : page et scène Three.js
- `systemes.js` : liste des sections (nom, fichier 3D, cadrage)
- `organes.js` : textes du digestif (CM 8, CM 10) ; `respiratoire.js` : textes du respiratoire (CM 3, CM 2.2) ; `squelette.js` : textes du squelette (CM 1, genou du CM 5), 216 os regroupés en 33 pièces ; `coeur.js` : textes du cœur et des vaisseaux (CM 7, CM 9), 20 pièces ; `endocrine.js` : glandes endocrines (CM 4), 10 pièces dont thyroïde et parathyroïdes schématiques (`outils/synth_thyroide.py`, à lancer avant `convert.py endocrine`) ; `muscles.js` : muscles (CM 6), 32 pièces droite + gauche, identifiants dans `outils/muscles_ids.py`
- `data/*.json` : modèles 3D compressés, un fichier par système

Pour ajouter un système : un fichier de textes sur le modèle de `respiratoire.js` (ORGANES, GROUPES, ABSENTS, ECLATE),
une entrée dans `systemes.js`, et sa liste de pièces dans `outils/convert.py` :

    python3 outils/convert.py <dossier_stl> respiratoire data/respiratoire.json

## Fonctions
- Atlas : tourner, écarter (vue éclatée), déplacer les organes, cliquer pour lire la fiche, repères osseux, quiz.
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
