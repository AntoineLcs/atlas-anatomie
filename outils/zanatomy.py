"""Extrait des maillages de Z-Anatomy (CC BY-SA 4.0, https://www.z-anatomy.com), calés sur BodyParts3D.
Usage : python3 zanatomy.py <dossier FBX Z-Anatomy> <dossier de sortie>
Écrit ZA<slug>.stl (coordonnées patient en mm, comme BodyParts3D) et za_reperes.json (points des repères).
Calage : x_BP = s * (x, -z, y)_ZA + t, ajusté par ICP sur estomac, foie, œsophage, pancréas, vésicule, trachée et poumons (écart médian 1 à 5 mm)."""
import sys, json, numpy as np, trimesh
from scipy.spatial import cKDTree
from fbxread import load
SRC, OUT = sys.argv[1], sys.argv[2]
S, T = 9.79858505, np.array([0.27848615, -99.00579204, -27.27116574])
OBJ = {  # slug -> nom de l'objet dans le FBX
 'foie1': 'Posterior segment of liver (I)', 'foie2': 'Left posterior lateral segment of liver (II)', 'foie3': 'Left anterior lateral segment of liver (III)',
 'foie4': 'Left medial segment of liver (IV)', 'foie5': 'Anterior medial segment of liver (V)', 'foie6': 'Anterior lateral segment of liver (VI)',
 'foie7': 'Posterior lateral segment of liver (VII)', 'foie8': 'Posterior medial segment of liver (VIII)',
 'langue': 'Tongue', 'voile': 'Soft palate', 'luette': 'Uvula of palate',
 'parotide_d': 'Parotid gland.r', 'parotide_g': 'Parotid gland.l', 'parotide_acc_d': '(Accessory parotid gland).r', 'parotide_acc_g': '(Accessory parotid gland).l',
 'c_parotide_d': 'Parotid duct.r', 'c_parotide_g': 'Parotid duct.l', 'sublinguale_d': 'Sublingual gland.r', 'sublinguale_g': 'Sublingual gland.l',
 'submand_d': 'Submandibular gland.r', 'submand_g': 'Submandibular gland.l', 'c_submand_d': 'Submandibular duct.r', 'c_submand_g': 'Submandibular duct.l',
 'nasopharynx': 'Nasopharynx', 'oropharynx': 'Oropharynx', 'laryngopharynx': 'Laryngopharynx',
 'voie_biliaire': 'Bile duct', 'epiglotte': 'Epiglottis',
 'thyroide': 'Thyroid gland', 'parathyr_sd': 'Superior parathyroid gland.r', 'parathyr_id': 'Inferior parathyroid gland.r',
 'parathyr_sg': 'Superior parathyroid gland.l', 'parathyr_ig': 'Inferior parathyroid gland.l',
 'adenohypophyse': 'Adenohypophysis', 'neurohypophyse': 'Neurohypophysis',
 'atrium_d': 'Right atrium', 'ventricule_d': 'Right ventricle', 'atrium_g': 'Left atrium', 'ventricule_g': 'Left ventricle',
}
REPERES = {  # pièce de l'atlas -> [(nom français, objet repère .j, slugs de la pièce)]
 'foie': [('Lobe caudé (segment I)', 'Caudate lobe.j'), ('Lobe carré (dans le segment IV)', 'Quadrate lobe.j'), ('Hile du foie', 'Porta hepatis.j')],
 'coeur': [('Septum interatrial', 'Interatrial septum.j'), ('Sillon interventriculaire antérieur', 'Anterior interventricular sulcus.j')],
}
PIECE = {'foie': [f'foie{i}' for i in range(1, 9)], 'coeur': ['atrium_d', 'ventricule_d', 'atrium_g', 'ventricule_g']}
# La thyroïde de Z-Anatomy tombe à hauteur du cartilage thyroïde de BodyParts3D : on la descend sous lui (isthme sur les 2e-4e anneaux trachéaux)
DECALE = {k: (0, 0, -23) for k in ['thyroide', 'parathyr_sd', 'parathyr_id', 'parathyr_sg', 'parathyr_ig']}
mesh = {}
for f in ['VisceralSystem100.fbx', 'CardioVascular41.fbx']:
    for n, v, fa in load(f'{SRC}/{f}'): mesh.setdefault(n, (v, fa))
X = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) * S + T
for slug, n in OBJ.items():
    v, f = mesh[n]; m = trimesh.Trimesh(X(v) + DECALE.get(slug, (0, 0, 0)), f, process=True)
    m.export(f'{OUT}/ZA{slug}.stl'); print(slug, len(m.faces))
rep = {}
for piece, L in REPERES.items():
    tv = np.concatenate([X(mesh[OBJ[s]][0]) for s in PIECE[piece]]); tr = cKDTree(tv); rep[piece] = []
    for nom, j in L:
        jv = X(mesh[j][0]); d, i = tr.query(jv); p = tv[i[np.argmin(d)]]   # bout du trait de l'étiquette le plus proche de l'organe
        rep[piece].append([nom, p.round(2).tolist()])
json.dump(rep, open(f'{OUT}/za_reperes.json', 'w'), ensure_ascii=False, indent=1)
print(rep)
