"""Construit i18n-en.js (dictionnaire français -> anglais) à partir des fichiers outils/i18n/*.tsv.

Chaque ligne des .tsv : texte français exact<TAB>traduction anglaise. Les lignes qui commencent par # sont ignorées.
Les nombres variables s'écrivent {0}, {1}… des deux côtés (« {0} pièces maîtrisées sur {1} »).
Pour trouver les textes encore sans traduction : python3 -m http.server 8765, puis node outils/i18n_manque.js (Playwright),
qui parcourt l'atlas en anglais (?dev) et écrit la liste des textes français affichés sans traduction.

    python3 outils/i18n_build.py
"""
import glob, json, os, sys

ICI = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(ICI)
EN = {}
for f in sorted(glob.glob(os.path.join(ICI, 'i18n', '*.tsv'))):
    for n, l in enumerate(open(f, encoding='utf-8'), 1):
        l = l.rstrip('\n')
        if not l or l.startswith('#'):
            continue
        if '\t' not in l:
            sys.exit(f'{f}:{n} : pas de tabulation')
        fr, en = l.split('\t', 1)
        EN[fr.strip()] = en.strip()
with open(os.path.join(SITE, 'i18n-en.js'), 'w', encoding='utf-8') as out:
    out.write('// Fichier généré par outils/i18n_build.py à partir de outils/i18n/*.tsv : ne pas modifier à la main.\n')
    out.write('export const EN = ')
    json.dump(EN, out, ensure_ascii=False, indent=0)
    out.write(';\n')
print(len(EN), 'traductions')
