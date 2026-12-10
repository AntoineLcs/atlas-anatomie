"""Veines gonadiques de la section Cœur, en tubes réguliers de 2 mm de rayon (assez épais pour être cliqués).
- Veines testiculaires : axe des veines de Z-Anatomy (ZAv_testic_*.stl, écrites par zanatomy.py --seulement v_testic_d,v_testic_g),
  arrêté à z = 775 mm : coeur.json ne descend pas plus bas (centre et échelle fixes) ; la fin du trajet est dans la section Reproducteur.
- Veines ovariques (absentes de BodyParts3D et de Z-Anatomy, modèle masculin) : même axe au-dessus du détroit supérieur du bassin,
  puis descente dans le ligament suspenseur jusqu'au pôle supérieur de l'ovaire (position des ovaires de reproducteur.json).
Usage : python3 veines_gonades.py <dossier STL>  ->  SYNv_testic_d/g.stl, SYNv_ovarique_d/g.stl"""
import sys, numpy as np, trimesh
D = sys.argv[1]
R = 2.0
OVAIRE = {'d': np.array([-50.0, -91.0, 893.0]), 'g': np.array([50.0, -91.0, 893.0])}   # pôle supérieur (mm patient)

def axe(v, zmin, pas=6.0):
    """Centre de chaque tranche horizontale de la veine, de bas en haut."""
    pts = []
    for z in np.arange(zmin, v[:, 2].max() - 1, pas):
        s = v[(v[:, 2] >= z) & (v[:, 2] < z + pas)]
        if len(s) >= 4: pts.append(s.mean(0))
    return np.array(pts)

def lisse(p, n=2):
    for _ in range(n): p = np.vstack([p[0], (p[:-2] + 2 * p[1:-1] + p[2:]) / 4, p[-1]])
    return p

def tube(a, r=R):
    parts = []
    for p, q in zip(a[:-1], a[1:]):
        if np.linalg.norm(q - p) < 0.5: continue
        parts.append(trimesh.creation.cylinder(radius=r, segment=[p, q], sections=12))
    for p in a: parts.append(trimesh.creation.icosphere(1, radius=r).apply_translation(p))
    return trimesh.util.concatenate(parts)

for c in 'dg':
    v = trimesh.load(f'{D}/ZAv_testic_{c}.stl').vertices
    t = lisse(axe(v, 775.0), 6); tube(t).export(f'{D}/SYNv_testic_{c}.stl')
    h = t[t[:, 2] >= 960]                  # au-dessus du bassin
    a, o = h[0], OVAIRE[c]
    k = np.array([o[0] * 1.15, (a[1] + o[1]) / 2, (a[2] + o[2]) / 2 + 10])   # contrôle : un peu en dehors (ligament suspenseur)
    s = np.linspace(0, 1, 12)[:, None]
    bez = (1 - s) ** 2 * o + 2 * (1 - s) * s * k + s ** 2 * a
    tube(np.vstack([bez[:-1], h])).export(f'{D}/SYNv_ovarique_{c}.stl')
    print(c, 'testiculaire', len(t), 'points ; ovarique', len(bez) + len(h) - 1)
