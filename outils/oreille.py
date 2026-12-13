"""Oreille (droite) : osselets (SkeletalSystem100.fbx), tympan, cochlée, vestibule, trompe auditive et nerf VIII
(NervousSystem100.fbx) de Z-Anatomy (CC BY-SA 4.0), calés sur l'os temporal droit de BodyParts3D par ICP (translation).
Pavillon droit : moitié droite de BodyParts3D FMA52780 (« ear »).
Conduit auditif externe : absent des deux bases, tracé ici comme un tube en S léger de la conque au tympan.
Usage : python3 oreille.py <dossier FBX Z-Anatomy> <dossier STL BodyParts3D>  -> ZAor_*.stl, SYNpavillon_d.stl, SYNconduit_auditif.stl"""
import sys, numpy as np, trimesh
from scipy.spatial import cKDTree
from fbxread import load
SRC, STL = sys.argv[1], sys.argv[2]
S, T = 9.79858505, np.array([0.27848615, -99.00579204, -27.27116574])
X = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) * S + T
K = {n: (v, f) for n, v, f in load(f'{SRC}/SkeletalSystem100.fbx') if n in ('Temporal bone.r', 'Malleus.r', 'Incus.r', 'Stapes.r')}
NOMS_N = {'tympan': 'Tympanic membrane.r', 'cochlee': 'Cochlea.r', 'vestibule': 'Vestibule.r', 'trompe': 'Auditory tube.r',
          'nerf8': 'Vestibulocochlear nerve (VIII).r', 'cochleaire': 'Cochlear nerve', 'vestibulaire': 'Vestibular nerve.r'}
N = {n: (v, f) for n, v, f in load(f'{SRC}/NervousSystem100.fbx') if n in NOMS_N.values()}
print('trouvés :', sorted(K), sorted(N))
# Calage : os temporal Z-Anatomy -> os temporal droit BodyParts3D
a = X(K['Temporal bone.r'][0]); b = trimesh.load(f'{STL}/FMA52738.stl').vertices
tr = cKDTree(b); t = np.zeros(3)
for _ in range(60):
    d, i = tr.query(a + t); k = d < np.percentile(d, 90); t += (b[i[k]] - (a[k] + t)).mean(0)
d, _ = tr.query(a + t); print('translation', t.round(2), 'écart médian', np.median(d).round(2), 'mm')
def ecrire(nom, v, f):
    m = trimesh.Trimesh(X(v) + t, f, process=True); m.export(f'{STL}/ZAor_{nom}.stl'); return m
M = {}
for nom, z in (('marteau', 'Malleus.r'), ('enclume', 'Incus.r'), ('etrier', 'Stapes.r')): M[nom] = ecrire(nom, *K[z])
for nom, z in NOMS_N.items():
    if z in N: M[nom] = ecrire(nom, *N[z])
# Pavillon droit (x < 0 dans BodyParts3D)
ear = trimesh.load(f'{STL}/FMA52780.stl')
pav = [p for p in ear.split(only_watertight=False) if p.vertices[:, 0].mean() < 0]
pav = trimesh.util.concatenate(pav)
# le modèle est fermé par une plaque plate du côté de la tête : on garde ce qui dépasse du crâne (x < -61 mm)
# NB : cette coupe laisse un bord en dents de scie ; outils/pavillon_coupe.py recoupe ensuite par un vrai plan (x = -62)
pav.update_faces(pav.triangles_center[:, 0] < -61); pav.remove_unreferenced_vertices(); pav.export(f'{STL}/SYNpavillon_d.stl')
# Conduit auditif externe : du tympan vers le dehors (environ 2,5 cm), en S léger
ty = M['tympan']; tc = ty.vertices.mean(0)
conque = tc + np.array([-24.0, 2.0, 3.0])   # entrée du conduit, environ 2,5 cm en dehors du tympan
# normale du tympan (plus petite direction de variance) orientée vers l'extérieur
_, _, vt = np.linalg.svd(ty.vertices - tc); nrm = vt[2] * np.sign(np.dot(vt[2], conque - tc))
L = np.linalg.norm(conque - tc); print('conque -> tympan', L.round(1), 'mm')
P0, P3 = tc + nrm * 0.5, conque
P1 = tc + nrm * 4 + np.array([-6.0, 0, 0]); P2 = conque + np.array([7.0, -3.0, 2.5])   # léger S : le conduit monte puis redescend vers l'avant
ts = np.linspace(0, 1, 40)[:, None]
C = (1 - ts) ** 3 * P0 + 3 * (1 - ts) ** 2 * ts * P1 + 3 * (1 - ts) * ts ** 2 * P2 + ts ** 3 * P3
r = np.linspace(3.0, 3.8, len(C))   # plus étroit près du tympan
ring = 20; verts = []; faces = []
for i, p in enumerate(C):
    tg = C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]; tg /= np.linalg.norm(tg)
    u = np.cross(tg, [0, 0, 1.0]); u /= np.linalg.norm(u); w = np.cross(tg, u)
    for k in range(ring):
        a_ = 2 * np.pi * k / ring; verts.append(p + r[i] * (np.cos(a_) * u + np.sin(a_) * w))
for i in range(len(C) - 1):
    for k in range(ring):
        a0, a1 = i * ring + k, i * ring + (k + 1) % ring; b0, b1 = a0 + ring, a1 + ring
        faces += [[a0, b0, a1], [a1, b0, b1]]
trimesh.Trimesh(np.array(verts), np.array(faces)).export(f'{STL}/SYNconduit_auditif.stl')
for n, m in M.items(): print(n, m.vertices.mean(0).round(1), np.ptp(m.vertices, 0).round(1))
print('pavillon', pav.vertices.mean(0).round(1), np.ptp(pav.vertices, 0).round(1))
