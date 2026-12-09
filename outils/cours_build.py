"""Compile outils/cours/<CM>.py (titre + slides = [("n", "Titre", \"\"\"texte\"\"\")]) en data/cours.json.
Usage : python3 outils/cours_build.py   (depuis la racine du site)"""
import json, glob, os, runpy
ici = os.path.dirname(os.path.abspath(__file__)); racine = os.path.dirname(ici)
cle = lambda f: [float(x) for x in os.path.basename(f)[:-3].split('.')]
out = {}
for f in sorted(glob.glob(os.path.join(ici, 'cours', '*.py')), key=cle):
    cm = os.path.basename(f)[:-3]; m = runpy.run_path(f)
    out[cm] = {'titre': m['titre'], 'slides': [{'n': n, 'titre': t, 'texte': x.strip()} for n, t, x in m['slides']]}
json.dump(out, open(os.path.join(racine, 'data', 'cours.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v['slides']) for k, v in out.items()})
