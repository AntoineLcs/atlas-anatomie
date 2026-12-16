"""Toutes les diapos des CM en images, pour l'onglet Cours de l'Espace Étude : la diapo de la slide lue s'affiche à droite
du texte (sur ordi). Les schémas importants (outils/schemas.py, liste GARDEES) sont déjà dans schemas/<CM>/<page>.webp en
meilleure qualité, avec leurs légendes cachables ; ce script ajoute, dans le même dossier, les autres pages, plus légères.

Lancer : python3 outils/diapos.py /mnt/project-files   (dossier qui contient les PDF vierges « CM ... .pdf »)
Demande : pip install pymupdf pillow
Une image déjà présente n'est pas refaite : à relancer après outils/schemas.py si on a vidé schemas/.
Puis : python3 outils/versions.py (la version des images, constante V de schemas.js, change).
"""
import glob, os, re, sys
import pymupdf as fitz
from PIL import Image

LARGEUR, QUALITE = 1000, 55
racine = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files'

def cm_de(f):
    m = re.match(r'CM ?(\d+(?:\.\d+)?)', os.path.basename(f)); return m and m.group(1)

nouvelles, total = 0, 0
for f in sorted(glob.glob(os.path.join(src, 'CM*.pdf'))):
    cm = cm_de(f)
    if not cm: continue
    d = fitz.open(f)
    os.makedirs(os.path.join(racine, 'schemas', cm), exist_ok=True)
    for i in range(d.page_count):
        sortie = os.path.join(racine, 'schemas', cm, f'{i + 1}.webp')
        if not os.path.exists(sortie):
            p = d[i]; z = LARGEUR / p.rect.width
            pix = p.get_pixmap(matrix=fitz.Matrix(z, z), alpha=False)
            Image.frombytes('RGB', (pix.width, pix.height), pix.samples).save(sortie, 'WEBP', quality=QUALITE, method=6)
            nouvelles += 1
        total += os.path.getsize(sortie)
    print(f'CM {cm} : {d.page_count} diapos')
print(nouvelles, 'nouvelles images ; dossier schemas/ :', round(total / 2**20, 1), 'Mo')
