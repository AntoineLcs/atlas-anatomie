"""Donne un grain de tissu (champ `matiere`, voir matiere.js) aux pièces dessinées dont la forme ne change pas : Peau, Tissus,
conduit auditif externe et conduits lymphatiques. Usage : python3 outils/grain.py, puis outils/binaire.py et outils/versions.py
À relancer après peau.py, tissus.py ou `convert.py oreille` / `lymphatique`, qui réécrivent ces fichiers sans le grain."""
from sculpture import *
for sec, seuls, grains, b, m in (('peau', None, 95, .16, .10), ('tissus', None, 140, .16, .10), ('oreille', ('conduit',), 60, .2, .1), ('lymphatique', ('conduits',), 200, .2, .1)):
    d = ouvrir(sec); n = 0
    for nom, M in d['meshes'].items():
        if seuls and nom not in seuls: continue
        v, _ = lire(d, nom); ref = max(np.ptp(v, axis=0)) if seuls else 2 * d['scale']
        M['matiere'] = {'f': round(float(max(12, grains * max(np.ptp(v, axis=0)) / ref)), 1), 'b': b, 'm': m}; n += 1   # même grosseur de grain sur toutes les pièces d'une section
    enregistrer(sec, d); print(sec, n, 'pièces')
