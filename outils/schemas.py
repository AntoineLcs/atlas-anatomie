"""Schémas du cours : chaque diapo des PDF (CM 1 à CM 12) qui contient une figure devient une image légère
schemas/<CM>/<page>.webp, et data/schemas.json dit à quelles sections de l'atlas (et à quelles pièces) elle se rapporte.

Lancer : python3 outils/schemas.py /mnt/project-files   (dossier qui contient les PDF « CM ... .pdf »)
Demande : pip install pymupdf pillow

- Diapos retenues : seulement les schémas importants (GARDEES ci-dessous). CM 12 choisi par l'étudiante,
  les autres sur le même modèle : vrais schémas anatomiques ou histologiques, une diapo par notion,
  pas de photos, de dessins humoristiques, de pages de texte ni de doublons. Modifier la liste puis relancer.
- Les PDF doivent être les versions vierges (sans notes manuscrites). Supprimer schemas/ avant de relancer :
  une image déjà présente n'est pas refaite.
- Section : celle du CM (SECTIONS ci-dessous, par plages de pages quand un CM couvre deux sections),
  plus celle de data/cours3d.json si la diapo y est rattachée à une autre section (ex. CM 2.2 diapo 20 → Squelette).
- Pièces : celles de data/cours3d.json pour cette section ; l'atlas ouvre d'abord les diapos de la pièce choisie.
Les images appartiennent aux enseignants : elles ne sont montrées que dans la version de développement (?dev).
"""
import glob, json, os, re, sys, collections
import pymupdf as fitz
from PIL import Image

LARGEUR, QUALITE = 1200, 58
# CM → [(première page, section)] : la section vaut jusqu'à la plage suivante
SECTIONS = {
    '1': [(1, 'squelette')], '2.1': [(1, 'tissus')], '2.2': [(1, 'tissus')], '3': [(1, 'respiratoire')],
    '4': [(1, 'endocrine')], '5': [(1, 'articulations')], '6': [(1, 'muscles')], '7': [(1, 'coeur')],
    '8': [(1, 'digestif')], '9': [(1, 'coeur'), (27, 'lymphatique')], '10': [(1, 'digestif')],
    '11': [(1, 'urinaire'), (37, 'reproducteur')], '12': [(1, 'peau')],
}
# Schémas importants par CM (numéros de page du PDF)
GARDEES = {
    '1': [14, 15, 17, 19, 22, 24, 34, 35, 49, 52, 53, 54, 55, 56],
    '2.1': [6, 13, 19, 20, 27, 30, 39, 42, 49, 53, 58],
    '2.2': [19, 21, 22, 23, 24, 25, 27],
    '3': [2, 4, 6, 9, 11, 16, 17, 18, 31, 32, 34, 35, 40, 43, 47, 50, 56, 67, 70],
    '4': [1, 11, 13, 15, 19, 24, 26, 27, 39, 40, 44, 47],
    '5': [5, 12, 18, 33, 44, 46, 48, 49, 50, 53, 54, 56, 57, 58],
    '6': [5, 7, 11, 20, 22, 27, 29, 31, 41, 43, 45, 55, 56],
    '7': [10, 12, 14, 15, 17, 23, 24, 27, 31, 32, 33],
    '8': [2, 6, 7, 8, 10, 12, 15, 17, 18, 22, 29, 32, 36, 42],
    '9': [7, 8, 12, 13, 14, 15, 16, 17, 20, 29, 30, 31],
    '10': [3, 5, 6, 13, 17, 18, 19, 20, 22, 25],
    '11': [1, 3, 4, 6, 8, 21, 22, 28, 32, 37, 39, 40, 43, 46, 48, 49, 52],
    '12': [3, 7, 9, 13, 18, 22, 31, 33],
}
racine = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files'

def cm_de(f):
    m = re.match(r'CM ?(\d+(?:\.\d+)?)', os.path.basename(f)); return m and m.group(1)

def plage(cle):   # « 7-8 » → (7, 8)
    a, _, b = str(cle).partition('-'); return int(a), int(b or a)

pdfs = {cm_de(f): f for f in glob.glob(os.path.join(src, 'CM*.pdf')) if cm_de(f) in SECTIONS}
assert len(pdfs) == len(SECTIONS), sorted(pdfs)
cours = json.load(open(os.path.join(racine, 'data', 'cours.json')))
m3d = json.load(open(os.path.join(racine, 'data', 'cours3d.json')))

docs = {cm: fitz.open(f) for cm, f in pdfs.items()}

sections, pages, total = collections.defaultdict(list), {}, 0
for cm in sorted(docs, key=lambda c: [float(x) for x in c.split('.')]):
    d = docs[cm]
    os.makedirs(os.path.join(racine, 'schemas', cm), exist_ok=True)
    gardees = []
    for n in GARDEES[cm]:
        sec = [s for debut, s in SECTIONS[cm] if n >= debut][-1]
        titre = next((sl['titre'] for sl in cours.get(cm, {}).get('slides', []) if plage(sl['n'])[0] <= n <= plage(sl['n'])[1]), '')
        lien = next((v for k, v in m3d.get(cm, {}).items() if plage(k)[0] <= n <= plage(k)[1]), None)
        s3, _, ids = (lien or '').partition(':'); ids = ids.split(',') if ids else []
        for s in [sec] + ([s3] if s3 and s3 != sec else []):
            sections[s].append([cm, n, titre] + ([ids] if s == s3 and ids else []))
        sortie = os.path.join(racine, 'schemas', cm, f'{n}.webp')
        if not os.path.exists(sortie):
            p = d[n - 1]; z = LARGEUR / p.rect.width
            pix = p.get_pixmap(matrix=fitz.Matrix(z, z), alpha=False)
            Image.frombytes('RGB', (pix.width, pix.height), pix.samples).save(sortie, 'WEBP', quality=QUALITE, method=6)
        total += os.path.getsize(sortie); gardees.append(n)
    pages[cm] = gardees
    print(f'CM {cm} : {len(gardees)}/{d.page_count} diapos')

# Diapos des CM de la section d'abord (ex. Cœur : CM 7 et CM 9), puis celles qui viennent d'autres CM (ex. CM 2.2)
ordre = lambda c: [float(x) for x in c.split('.')]
for s, L in sections.items():
    propres = {cm for cm, pl in SECTIONS.items() if any(x == s for _, x in pl)}
    L.sort(key=lambda e: (e[0] not in propres, ordre(e[0]), e[1]))
with open(os.path.join(racine, 'data', 'schemas.json'), 'w') as f:
    json.dump({'pages': pages, 'sections': sections}, f, ensure_ascii=False, separators=(',', ':'))
print('data/schemas.json :', sum(len(v) for v in pages.values()), 'images,', round(total / 2**20, 1), 'Mo ;',
      {s: len(v) for s, v in sections.items()})
