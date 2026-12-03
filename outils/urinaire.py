"""Appareil urinaire (CM 11) : rein droit en coupe frontale et urètre féminin schématique.
Usage : python3 urinaire.py <dossier_stl_bodyparts3d>
Le rein droit de BodyParts3D (FMA7204) est plein. On le remplit de structures internes posées à l'œil d'après la
coupe frontale du cours (capsule, cortex, colonnes, pyramides, papilles, calices, bassinet, graisse du sinus),
puis on garde sa moitié postérieure pour montrer la coupe de face. Travail en voxels (0,6 mm), surfaces par
marching cubes. Coordonnées patient en mm : x vers la gauche, y vers l'arrière, z vers le haut."""
import sys, numpy as np, trimesh, fast_simplification as fs
from scipy import ndimage
from skimage import measure

SRC = sys.argv[1].rstrip('/')
P = 0.6
K = trimesh.load(f'{SRC}/FMA7204.stl'); K.merge_vertices()
vox = K.voxelized(P).fill()
pad = 20
M = np.pad(vox.matrix, pad)
org = vox.transform[:3, 3] - pad * P          # centre du voxel (0,0,0)
I = np.indices(M.shape).transpose(1, 2, 3, 0).astype(np.float32)
X = org + I * P                                # coordonnées patient de chaque voxel
dist = ndimage.distance_transform_edt(M) * P   # distance à la surface (mm), 0 dehors

# Hile : niveau où le bord médial (x max pour le rein droit) est le plus en retrait.
zs = X[0, 0, :, 2]
ins = np.where(M.any((0, 1)))[0]
zc = ins[len(ins) // 4: 3 * len(ins) // 4]
med = np.array([X[:, :, k, 0][M[:, :, k]].max() for k in zc])
kh = zc[np.argmin(med)]
sl = M[:, :, kh]; pts = X[:, :, kh][sl]
H = np.array([pts[:, 0].max(), pts[:, 1].mean(), zs[kh]])
LAT = np.array([-1.0, 0, 0]); UP = np.array([0, 0, 1.0])
S = H + LAT * 15                                   # centre du sinus
R = np.array([11.0, 9.0, 24.0])                    # demi-axes du sinus
print('hile', H.round(1), 'sinus', S.round(1), file=sys.stderr)

def ell(c, r): d = (X - c) / r; return (d ** 2).sum(-1) <= 1
def tube(a, b, ra, rb):
    ab = b - a; t = np.clip(((X - a) @ ab) / (ab @ ab), 0, 1)
    d = np.linalg.norm(X - (a + t[..., None] * ab), axis=-1); return d <= ra + (rb - ra) * t

sinus = (ell(S, R) | tube(S, H + LAT * 1, 9, 8)) & M
L = np.zeros(M.shape, np.uint8)
L[M] = 2                                   # cortex
L[M & (dist > 7.5)] = 9                    # colonnes rénales (cortex entre les pyramides)
L[sinus] = 8                               # graisse du sinus
# Pyramides : cônes dont la pointe (papille) avance dans le sinus
axes = []
for th in (-110, -80, -50, -18, 18, 50, 80, 110):
    a = np.radians(th); axes.append(np.cos(a) * LAT + np.sin(a) * UP)
for th, yy in ((-65, .7), (-10, .7), (45, .7), (-65, -.7), (-10, -.7), (45, -.7)):
    a = np.radians(th); d = np.cos(a) * LAT + np.sin(a) * UP + np.array([0, yy, 0]); axes.append(d / np.linalg.norm(d))
apex = []
for ax in axes:
    r = 1 / np.sqrt(((ax / R) ** 2).sum()); A = S + ax * r * 0.72; apex.append(A)
    v = X - A; t = v @ ax; ang = np.linalg.norm(v - t[..., None] * ax, axis=-1)
    cone = (t > 0) & (ang < np.tan(np.radians(21)) * t + 0.8) & M & (dist > 6.5)
    L[cone] = 3
    L[cone & (t < 4)] = 4                  # papille
# Calices mineurs : coupelle autour de chaque papille
for A, ax in zip(apex, axes):
    c = A + ax * 1.2; d = np.linalg.norm(X - c, axis=-1); t = (X - A) @ ax
    L[(d > 2.4) & (d < 4.0) & (t < 1.8) & sinus & (L != 4)] = 5
# Calices majeurs et bassinet
B = S + (H - S) * 0.45                     # bassinet, au fond du sinus
U = np.array([-35.8, -100.3, 1012.0])      # haut de l'uretère droit une fois coupé (BodyParts3D le prolonge dans le sinus)
Jh, Jb = S + UP * 11 + LAT * 2, S - UP * 11 + LAT * 2
for A, ax in zip(apex, axes):
    J = Jh if (A - S)[2] >= 0 else Jb
    L[tube(A - ax * 3.2, J, 1.7, 2.4) & ~(L == 4)] = 6
for J in (Jh, Jb): L[tube(J, B, 2.6, 4.0)] = 6
L[tube(B, H + (H - S) * 0.15, 5.5, 4.5) | ell(B, np.array([6.0, 5.5, 8.0]))] = 7
Hx = H + (H - S) * 0.25
L[tube(H + (H - S) * 0.15, Hx, 4.5, 4.0) | tube(Hx, U, 4.0, 2.4)] = 7   # bassinet qui sort par le hile et rejoint l'uretère
L[(dist > 0) & (dist <= 1.5)] = 1                      # capsule fibreuse
# Coupe frontale : on garde la moitié postérieure
y0 = (K.bounds[0][1] + K.bounds[1][1]) / 2
L[(X[..., 1] < y0) & ndimage.binary_dilation(M, iterations=2)] = 0   # hors du rein, le bassinet reste entier
L[(L == 1) & (X[..., 1] < y0 + 1.2)] = 0   # capsule un peu en retrait : liseré net autour de la coupe

NOMS = {1: 'capsule', 2: 'cortex', 9: 'colonnes', 3: 'pyramides', 4: 'papilles', 5: 'calices_min', 6: 'calices_maj', 7: 'bassinet', 8: 'graisse'}
CIBLE = {1: 5000, 2: 10000, 9: 6000, 3: 8000, 4: 2500, 5: 3000, 6: 3000, 7: 2500, 8: 4000}
for lab, nom in NOMS.items():
    m = ndimage.gaussian_filter((L == lab).astype(np.float32), 0.7)
    if m.max() < 0.5: print('vide', nom, file=sys.stderr); continue
    v, f, _, _ = measure.marching_cubes(m, 0.5)
    v = org + v * P
    t = CIBLE[lab]
    if len(f) > t: v, f = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=1 - t / len(f))
    mm = trimesh.Trimesh(v, f)
    if mm.volume < 0: mm.invert()           # marching cubes rend les faces à l'envers ici : normales vers l'extérieur
    mm.export(f'{SRC}/SYNrein_d_{nom}.stl'); print(nom, len(mm.faces), file=sys.stderr)

# Uretère droit sans sa partie haute, que BodyParts3D fait passer dans le sinus du rein
u = trimesh.load(f'{SRC}/FMA15571.stl'); keep = u.triangles_center[:, 2] < 1013.5
u.update_faces(keep); u.remove_unreferenced_vertices(); u.export(f'{SRC}/SYNuretere_d.stl'); print('uretere_d', len(u.faces), file=sys.stderr)

# Urètre féminin : court (3 à 4 cm), du col de la vessie vers le bas et l'avant, derrière la symphyse
top = np.array([-0.5, -87.1, 810.7]); bot = top + np.array([0, -14, -36])
c = trimesh.boolean.union([trimesh.creation.cylinder(radius=3.0, segment=[top, bot], sections=20),
                           trimesh.creation.icosphere(2, 3.0).apply_translation(bot)], engine='manifold')
c.export(f'{SRC}/SYNuretre_f.stl'); print('uretre_f', len(c.faces), file=sys.stderr)
