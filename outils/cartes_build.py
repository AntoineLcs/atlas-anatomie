"""Construit data/cartes.json (cartes questions-réponses de l'Espace Étude) à partir de outils/cartes/<section>.py.

Chaque fichier définit CARTES = [(pièces, question, réponse), ...] :
  - pièces : liste d'identifiants de pièces de la section (ORGANES de <section>.js) ; la carte sort quand une de ces
    pièces est dans la révision choisie (CM, filtres, Homme/Femme) ; la 1re pièce affichée est montrée en 3D au recto ;
  - question : précise, une seule chose à répondre (« Tubule contourné proximal : il réabsorbe quoi ? ») ;
  - réponse : courte (quelques mots), fidèle aux fiches et aux slides du cours.
Vérifier ensuite les identifiants : node outils/cartes_verif.mjs

    python3 outils/cartes_build.py
"""
import glob, importlib.util, json, os, sys

ICI = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(ICI)
out, n, longues = {}, 0, []
for f in sorted(glob.glob(os.path.join(ICI, 'cartes', '*.py'))):
    sec = os.path.splitext(os.path.basename(f))[0]
    spec = importlib.util.spec_from_file_location('cartes_' + sec, f)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    vues = set()
    for p, q, r in m.CARTES:
        if q in vues:
            sys.exit(f'{sec} : question en double : {q}')
        vues.add(q)
        if len(r) > 140:
            longues.append(f'{sec} : {q} ({len(r)} car.)')
    out[sec] = [[list(dict.fromkeys(p)), q, r] for p, q, r in m.CARTES]
    n += len(m.CARTES)
with open(os.path.join(SITE, 'data', 'cartes.json'), 'w', encoding='utf-8') as o:
    json.dump(out, o, ensure_ascii=False, separators=(',', ':'))
print(n, 'cartes', {k: len(v) for k, v in out.items()})
for l in longues:
    print('réponse longue :', l)
