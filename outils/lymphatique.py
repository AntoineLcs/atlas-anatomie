"""Système lymphatique (CM 9).
Nœuds lymphatiques, tonsilles palatines : Z-Anatomy (LymphoidOrgans100.fbx, CC BY-SA 4.0), même calage que zanatomy.py.
Conduit thoracique, citerne du chyle et conduit lymphatique droit : absents des deux bases, tracés ici de façon schématique
le long de l'aorte BodyParts3D jusqu'aux angles veineux (jugulaire interne + subclavière).
Usage : python3 lymphatique.py <dossier FBX Z-Anatomy> <dossier STL BodyParts3D>  -> ZAlym_*.stl et SYNconduit_*.stl"""
import sys, re, numpy as np, trimesh
from skimage.measure import marching_cubes
from fbxread import load
SRC, STL = sys.argv[1], sys.argv[2]
S, T = 9.79858505, np.array([0.27848615, -99.00579204, -27.27116574])
X = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) * S + T
M = {n: (v, f) for n, v, f in load(f'{SRC}/LymphoidOrgans100.fbx') if not n.endswith(('.j', '.i', '.t')) and len(f)}
GROUPES = {   # partie -> motifs de noms (re.search)
 'tete': r'Occipital|Mastoid|auricular|parotid|Nasolabial|Bucinator|Mandibular node|Submental|Submandibular',
 'cou': r'cervical|jugular|Jugulodigastric|Supraclavicular|Retropharyngeal|Pretracheal|Thyroid nodes',
 'axillaires': r'axillary|Interpectoral|Infraclavicular|Brachial nodes',
 'ms': r'Cubital|Supratrochlear',
 'thorax': r'tracheobronchial|Paratracheal thoracic|Parasternal|Intercostal|Prevertebral|pericardial|Juxta-oesophageal|diaphragmatic|ligamentum arteriosum|arch of azygos|Brachiocephalic nodes',
 'poumons': r'Intrapulmonary',
 'abdo_aorte': r'lumbar|aortic|caval|Coeliac',
 'abdo_visc': r'gastric|gastro-omental|pyloric|pancreatic|Splenic nodes|Cystic|mesenteric|Ileocolic|caecal|Appendicular|colic|Sigmoid',
 'bassin': r'iliac|sacral|Obturator|gluteal|vesical|Pararectal|lacunar|epigastric',
 'inguinaux': r'inguinal',
 'mi': r'popliteal|tibial node|Fibular node',
 'tonsilles': r'Palatine tonsil',
}
used = set()
for p, pat in GROUPES.items():
    L = [n for n in M if re.search(pat, n, re.I) and n not in used]; used |= set(L)
    m = trimesh.util.concatenate([trimesh.Trimesh(X(M[n][0]), M[n][1]) for n in L]); m.export(f'{STL}/ZAlym_{p}.stl')
    print(p, len(L), len(m.faces))
print('non classés :', [n for n in M if n not in used])

def tube(pts, r, n=120, k=16):
    """Tube de rayon r (nombre ou liste par point) le long d'une courbe lissée passant par pts : anneaux reliés, bouts fermés."""
    pts = np.asarray(pts, float); t = np.linspace(0, 1, len(pts)); tt = np.linspace(0, 1, n)
    cur = np.stack([np.interp(tt, t, pts[:, i]) for i in range(3)], 1)
    rr = np.interp(tt, t, np.broadcast_to(np.asarray(r, float), len(pts)))
    for _ in range(6): cur[1:-1] = (cur[:-2] + cur[1:-1] * 2 + cur[2:]) / 4; rr[1:-1] = (rr[:-2] + rr[1:-1] * 2 + rr[2:]) / 4
    tg = np.gradient(cur, axis=0); tg /= np.linalg.norm(tg, axis=1)[:, None]
    u = np.cross(tg[0], [1, 0, 0] if abs(tg[0][0]) < 0.9 else [0, 1, 0]); u /= np.linalg.norm(u)
    a = np.linspace(0, 2 * np.pi, k, endpoint=False); V = []; F = []
    for i in range(n):
        u = u - tg[i] * (u @ tg[i]); u /= np.linalg.norm(u); w = np.cross(tg[i], u)   # repère transporté le long de la courbe
        V += list(cur[i] + rr[i] * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w))
    for i in range(n - 1):
        for j in range(k):
            p, q = i * k + j, i * k + (j + 1) % k; F += [[p, q, q + k], [p, q + k, p + k]]
    V += [cur[0], cur[-1]]; c0, c1 = len(V) - 2, len(V) - 1
    for j in range(k): F += [[c0, (j + 1) % k, j], [c1, (n - 1) * k + j, (n - 1) * k + (j + 1) % k]]
    m = trimesh.Trimesh(np.array(V), np.array(F)); m.fix_normals(); return m
# Conduit thoracique : citerne du chyle (L1-L2, à droite et derrière l'aorte), hiatus aortique, montée à droite de l'aorte,
# passage à gauche vers T5, montée à gauche de l'œsophage, crosse au-dessus de la clavicule, angle veineux gauche.
CT = [(-7, -113, 1030), (-7, -113, 1060), (-4, -104, 1095), (-4, -92, 1140), (-5, -78, 1190), (-3, -66, 1232), (3, -60, 1268),
      (8, -68, 1305), (13, -84, 1332), (19, -98, 1352), (25, -110, 1364), (25, -116, 1356)]
R = [6, 5.5, 2.2, 1.8, 1.8, 1.8, 1.8, 1.8, 1.8, 1.9, 2, 2]   # la citerne est une dilatation à l'origine
from scipy.spatial import cKDTree
# écarte la courbe des organes voisins (aorte, crosse, œsophage, vertèbres) : chaque point trop proche est repoussé le long de la normale
OBST = [trimesh.load(f'{STL}/FMA{i}.stl') for i in ('3784', '3768', '7131', '13072', '13073', '10081', '10059', '10037', '10014')]
OV = np.concatenate([o.vertices for o in OBST]); ON = np.concatenate([o.vertex_normals for o in OBST]); KT = cKDTree(OV)
t0 = np.linspace(0, 1, len(CT)); tt = np.linspace(0, 1, 90)
P = np.stack([np.interp(tt, t0, np.asarray(CT, float)[:, i]) for i in range(3)], 1); RR = np.interp(tt, t0, R)
fixe = tt > 0.93   # le bout qui rejoint l'angle veineux ne bouge pas
for _ in range(60):
    d, j = KT.query(P); s_ = ((P - OV[j]) * ON[j]).sum(1); sd = np.where(s_ < 0, -d, d)
    push = np.clip(RR + 1.0 - sd, 0, None); push[fixe] = 0
    P += ON[j] * push[:, None] * 0.6
    P[1:-1] = P[1:-1] * 0.6 + (P[:-2] + P[2:]) * 0.2   # garde la courbe lisse
d, j = KT.query(P); s_ = ((P - OV[j]) * ON[j]).sum(1); print('distance mini aux organes (mm, bord du conduit) :', (np.where(s_ < 0, -d, d) - RR)[~fixe].min().round(2))
m = tube(P, RR, n=160); m.export(f'{STL}/SYNconduit_thoracique.stl'); print('conduit thoracique', m.bounds.round(0).tolist(), len(m.faces))
m = tube([(-33, -108, 1372), (-30, -111, 1366), (-25, -115, 1357)], 2.0, n=20); m.export(f'{STL}/SYNconduit_droit.stl'); print('conduit droit', len(m.faces))
