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
 'br_d_princ': 'Right main bronchus',
 'br_d_sup': 'Right superior lobar bronchus',
 'br_d_inter': 'Intermediate bronchus.r',
 'br_d_moy': 'Middle lobar bronchus.r',
 'br_d_inf': 'Right inferior lobar bronchus',
 'br_d_1': 'Apical segmental bronchus of right lung (BI)',
 'br_d_2': 'Posterior segmental bronchus of right lung (BII)',
 'br_d_3': 'Anterior segmental bronchus of right lung (BIII)',
 'br_d_4': 'Lateral segmental bronchus of right lung (BIV)',
 'br_d_5': 'Medial segmental bronchus of right lung (BV)',
 'br_d_6': 'Superior segmental bronchus of right lung (BVI)',
 'br_d_7': 'Medial basal segmental bronchus of right lung (BVII)',
 'br_d_8': 'Anterior basal segmental bronchus of right lung (BVIII)',
 'br_d_9': 'Lateral basal segmental bronchus of right lung (BIX)',
 'br_d_10': 'Posterior basal segmental bronchus of right lung (BX)',
 'br_g_princ': 'Left main bronchus',
 'br_g_sup': 'Left superior lobar bronchus',
 'br_g_inf': 'Left inferior lobar bronchus',
 'br_g_12': 'Apicoposterior segmental bronchus of left lung (BI+BII)',
 'br_g_3': 'Anterior segmental bronchus of left lung (BIII)',
 'br_g_4': 'Superior lingular segmental bronchus of left lung (BIV)',
 'br_g_5': 'Inferior lingular segmental bronchus of left lung (BV)',
 'br_g_6': 'Superior segmental bronchus of left lung (BVI)',
 'br_g_78': '(Anteromedial basal segmental bronchus of left lung)',
 'br_g_7': 'Medial basal segmental bronchus of left lung (BVII)',
 'br_g_8': 'Anterior basal segmental bronchus of left lung (BVIII)',
 'br_g_9': 'Lateral basal segmental bronchus of left lung (BIX)',
 'br_g_10': 'Posterior basal segmental bronchus of left lung (BX)',
 'rein_d': 'Kidney.r',
 'rein_g': 'Kidney.l',
 'bassinet_d': 'Renal pelvis.r',
 'bassinet_g': 'Renal pelvis.l',
 'sig_ao_g': 'Left coronary leaflet',
 'sig_ao_d': 'Right coronary leaflet',
 'sig_ao_nc': 'Non-coronary leaflet',
 'menisque_med_d': 'Medial meniscus.r', 'menisque_lat_d': 'Lateral meniscus.r', 'menisque_med_g': 'Medial meniscus.l', 'menisque_lat_g': 'Lateral meniscus.l',
 'lca_d': 'Anterior cruciate ligament.r', 'lcp_d': 'Posterior cruciate ligament.r', 'lca_g': 'Anterior cruciate ligament.l', 'lcp_g': 'Posterior cruciate ligament.l',
 'lcm_sup_d': 'Superficial part of tibial collateral ligament.r', 'lcm_prof_d': 'Deep part of tibial collateral ligament.r', 'lcl_d': 'Fibular collateral ligament.r',
 'lcm_sup_g': 'Superficial part of tibial collateral ligament.l', 'lcm_prof_g': 'Deep part of tibial collateral ligament.l', 'lcl_g': 'Fibular collateral ligament.l',
 'atrium_d': 'Right atrium', 'ventricule_d': 'Right ventricle', 'atrium_g': 'Left atrium', 'ventricule_g': 'Left ventricle',
 # veines importantes du cours (CM 3, 8, 9, 11) : système azygos, système porte, veines hépatiques, veines testiculaires
 'v_azygos': 'Azygos vein', 'v_hemiazygos': 'Hemi-azygos vein', 'v_hemiazygos_acc': 'Accessory hemi-azygos vein',
 'v_porte': 'Hepatic portal vein', 'v_splenique': 'Splenic vein', 'v_mes_sup': 'Superior mesenteric vein', 'v_mes_inf': 'Inferior mesenteric vein',
 'v_hepatiques': 'Hepatic veins', 'v_testic_d': 'Right testicular vein', 'v_testic_g': 'Left testicular vein',
}
REPERES = {  # pièce de l'atlas -> [(nom français, objet repère .j, slugs de la pièce)]
 'foie': [('Lobe caudé (segment I)', 'Caudate lobe.j'), ('Lobe carré (dans le segment IV)', 'Quadrate lobe.j'), ('Hile du foie', 'Porta hepatis.j')],
 'coeur': [('Septum interatrial', 'Interatrial septum.j'), ('Sillon interventriculaire antérieur', 'Anterior interventricular sulcus.j')],
}
PIECE = {'foie': [f'foie{i}' for i in range(1, 9)], 'coeur': ['atrium_d', 'ventricule_d', 'atrium_g', 'ventricule_g']}
# La thyroïde de Z-Anatomy tombe à hauteur du cartilage thyroïde de BodyParts3D : on la descend sous lui (isthme sur les 2e-4e anneaux trachéaux)
DECALE = {k: (0, 0, -23) for k in ['thyroide', 'parathyr_sd', 'parathyr_id', 'parathyr_sg', 'parathyr_ig']}
# Reins (modèle à part dans Z-Anatomy) : recentrés sur les reins de BodyParts3D (centre des boîtes)
DECALE.update({'rein_d': (-7.9, 18.0, 6.2), 'bassinet_d': (-7.9, 18.0, 6.2), 'rein_g': (-5.8, 6.6, 3.5), 'bassinet_g': (-5.8, 6.6, 3.5)})
# Genou (Joints100.fbx) : translation ICP des fémur, tibia et patella Z-Anatomy sur ceux de BodyParts3D (écart médian 0,5 à 0,8 mm)
GENOU_D, GENOU_G = (-2.07, 0.78, 9.0), (0.17, 0.74, 8.91)
for k in OBJ:
    if k.startswith(('menisque', 'lc')): DECALE[k] = GENOU_D if k.endswith('_d') else GENOU_G
# --seulement a,b : n'écrit que ces slugs (sans les repères), par exemple pour ajouter quelques vaisseaux
SEUL = set(sys.argv[sys.argv.index('--seulement') + 1].split(',')) if '--seulement' in sys.argv else None
if SEUL: OBJ = {k: v for k, v in OBJ.items() if k in SEUL}; REPERES = {}
mesh = {}
for f in ['VisceralSystem100.fbx', 'CardioVascular41.fbx', 'Joints100.fbx']:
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
