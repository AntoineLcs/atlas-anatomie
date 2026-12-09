"""Appareil urinaire (CM 11) : rein droit en coupe frontale (et uretère droit raccourci).
Usage : python3 urinaire.py <dossier_stl_bodyparts3d>
Le rein droit de BodyParts3D (FMA7204) est plein. On le remplit de structures internes posées à l'œil d'après la
coupe frontale du cours (capsule, cortex, colonnes, pyramides, papilles, calices, bassinet, sinus clair avec l'arbre blanc des calices, artère et veine rénales au hile),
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
# Le bord médial est creux de z 1032 à 1058 environ et les vaisseaux rénaux y entrent vers z 1041-1066 : on prend le
# milieu, z 1050, à mi-hauteur du rein comme sur la coupe du cours (le minimum seul tombait trop bas, vers z 1035,
# et le sinus se retrouvait dans la moitié inférieure).
kh = int(np.argmin(np.abs(zs - 1050.0)))
sl = M[:, :, kh]; pts = X[:, :, kh][sl]
H = np.array([pts[:, 0].max(), pts[:, 1].mean(), zs[kh]])
LAT = np.array([-1.0, 0, 0]); UP = np.array([0, 0, 1.0])
S = H + LAT * 15                                   # centre du sinus
R = np.array([12.0, 9.5, 28.0])                    # demi-axes du sinus (environ la moitié de la hauteur du rein, comme au cours)
print('hile', H.round(1), 'sinus', S.round(1), file=sys.stderr)

def ell(c, r): d = (X - c) / r; return (d ** 2).sum(-1) <= 1
def tube(a, b, ra, rb):
    ab = b - a; t = np.clip(((X - a) @ ab) / (ab @ ab), 0, 1)
    d = np.linalg.norm(X - (a + t[..., None] * ab), axis=-1); return d <= ra + (rb - ra) * t

sinus = (ell(S, R) | tube(S, H + LAT * 1, 9, 8)) & M
L = np.zeros(M.shape, np.uint8)
L[M] = 2                                   # cortex
L[M & (dist > 7.5)] = 9                    # colonnes rénales (cortex entre les pyramides)
L[sinus] = 8                               # sinus rénal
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
Jh, Jb = S + UP * 13 + LAT * 2, S - UP * 13 + LAT * 2
for A, ax in zip(apex, axes):
    J = Jh if (A - S)[2] >= 0 else Jb
    L[tube(A - ax * 3.2, J, 1.7, 2.4) & ~(L == 4)] = 6
for J in (Jh, Jb): L[tube(J, B, 2.6, 4.0)] = 6
L[tube(B, H + (H - S) * 0.15, 5.5, 4.5) | ell(B, np.array([6.0, 5.5, 8.0]))] = 7
Hx = H + (H - S) * 0.25
L[tube(H + (H - S) * 0.15, Hx, 4.5, 4.0) | tube(Hx, U, 4.0, 2.4)] = 7   # bassinet qui sort par le hile et rejoint l'uretère
# Comme la coupe du cours (diapo 3/60) : au centre, on ne voit que l'arbre blanc des calices et du bassinet, en tubes nets,
# posé sur le fond clair du sinus. Pas de lobules jaunes ni de branches de vaisseaux dans le sinus (retours du 2026-12-09) :
# l'artère (rouge) et la veine rénales (bleu) entrent seulement au hile, et de petits vaisseaux interlobaires restent dans les colonnes.
y0 = (K.bounds[0][1] + K.bounds[1][1]) / 2   # plan de la coupe frontale
yv = np.array([0, y0 - 0.3 - S[1], 0])     # posés sur le plan de coupe (à moitié devant), comme dessinés sur le schéma
def dirv(th): a = np.radians(th); return np.cos(a) * LAT + np.sin(a) * UP
def rayon(d): return 1 / np.sqrt(((d / R) ** 2).sum())
VAS = {}
for lab, porte, angles in ((11, H + UP * 8, (-67, 0, 67, 128)), (12, H - UP * 4, (-88, -35, 35, 94))):
    porte = porte + yv
    vas = tube(porte + (H - S) * 0.4, porte + (S - H) * 0.1, 2.8, 2.6)   # tronc : s'arrête à l'entrée du hile
    for th in angles:                        # artères / veines interlobaires : dans les colonnes (angles mesurés sur la coupe)
        d = dirv(th); r = rayon(d); vas |= tube(S + yv + d * r * 0.95, S + yv + d * (r + 13), 1.0, 0.75)
    VAS[lab] = vas & ndimage.binary_dilation(M, iterations=6)
# Arbre des calices sur le plan de coupe : coupelle autour de chaque papille du plan, calices majeurs, bassinet
yc = np.array([0, y0 + 0.6 - S[1], 0])
ARBRE = np.zeros(M.shape, np.uint8)
PM = [S + yc + UP * 19 + LAT * 1, S + yc + LAT * 4, S + yc - UP * 19 + LAT * 1]   # bouts des calices majeurs, comme la diapo 3
jc = int(round((y0 + 0.3 - org[1]) / P))     # tranche du plan de coupe
for A, ax in zip(apex[:8], axes[:8]):        # les pyramides du plan de coupe
    # Une coupelle par papille réellement visible sur la coupe, posée sur sa pointe (retour du 2026-12-09 : un calice mineur
    # n'était relié à aucune pyramide), et une papille au bout de chaque pyramide coupée. Si la pyramide ne coupe pas le plan, pas de calice.
    tt = [tq for tq in np.arange(0, 12, 0.3) if L[tuple(np.round((A + ax * tq - org) / P).astype(int) * [1, 0, 1] + [0, jc, 0])] in (3, 4)]
    if not tt: continue
    tp = tt[0]
    if tp > 3:                               # pyramide coupée sans pointe (près d'un pôle) : on lui donne sa papille
        v = X - A; t = v @ ax; ang = np.linalg.norm(v - t[..., None] * ax, axis=-1)
        L[(L == 3) & (t < tp + 3.5) & (ang < np.tan(np.radians(21)) * t + 0.8)] = 4
    A = A + yc; v = X - A; t = v @ ax; ang = np.linalg.norm(v - t[..., None] * ax, axis=-1)
    rp = np.tan(np.radians(21)) * np.clip(t, 0, None) + 0.8     # rayon de la papille à cette hauteur
    coupe = X[..., 1] >= y0                  # la coupelle est coupée avec la papille : on la voit en « C » autour de la pointe
    ARBRE[(t > tp - 1.6) & (t < tp + 3.5) & (ang > rp + 0.2) & (ang < rp + 1.3) & coupe] = 5   # coupelle qui entoure la pointe de la papille
    ARBRE[(t > tp - 1.6) & (t <= tp) & (ang <= rp + 0.2) & coupe] = 5                          # fond de la coupelle
    T = A + ax * tp
    ARBRE[tube(T - ax * 1.0, T - ax * 4.5, 1.5, 1.1) & (ARBRE == 0)] = 5         # col du calice mineur
    P_ = min(PM, key=lambda q: np.linalg.norm(q - T))     # calice majeur le plus proche
    ARBRE[tube(T - ax * 4.5, P_, 1.2, 1.5) & (ARBRE == 0)] = 5
for q in PM: ARBRE[tube(q, B + yc, 1.9, 2.9) & (ARBRE == 0)] = 6           # 3 calices majeurs (haut, milieu, bas) vers le bassinet
ARBRE[tube(B + yc, H + (H - S) * 0.15 + yc, 4.2, 3.8) | ell(B + yc, np.array([4.5, 3.5, 6.5]))] = 7
L[(dist > 0) & (dist <= 1.5)] = 1                      # capsule fibreuse
# Coupe frontale : on garde la moitié postérieure
bande = (X[..., 1] >= y0) & (X[..., 1] < y0 + 0.7)   # pyramides sur le plan de coupe : les vaisseaux n'y passent pas
pyr = (np.isin(L, (3, 4)) & bande).any(1, keepdims=True)
L[(X[..., 1] < y0) & ndimage.binary_dilation(M, iterations=2)] = 0   # hors du rein, le bassinet reste entier
L[(L == 1) & (X[..., 1] < y0 + 1.2)] = 0   # capsule un peu en retrait : liseré net autour de la coupe
L[np.isin(L, (5, 6, 7)) & sinus] = 8   # calices 3D retirés du sinus
L[(L == 8) & (X[..., 1] < y0 + 3.0)] = 0   # fond du sinus en retrait (et sans les calices 3D) : seul l'arbre blanc ressort
L[(ARBRE > 0) & ~np.isin(L, (3, 4)) & ~pyr & (sinus | (L == 7))] = ARBRE[(ARBRE > 0) & ~np.isin(L, (3, 4)) & ~pyr & (sinus | (L == 7))]
for lab in (12, 11): L[VAS[lab] & ~pyr] = lab   # vaisseaux après la coupe : continus, devant les calices, jamais sur les pyramides
# Petit néphron dessiné sur la coupe, comme la diapo 3/60 : dans la pyramide du haut, glomérule et tubules contournés dans le
# cortex, anse de Henlé qui descend dans la pyramide, puis tube rénal collecteur et tubule rénal droit jusqu'à la papille.
A6, ax6 = apex[6], axes[6]
n6 = np.cross(ax6, [0, 1.0, 0]); n6 /= np.linalg.norm(n6)
yn = np.array([0, y0 - 0.5 - S[1], 0])     # un peu devant la coupe : dessiné par-dessus, comme au cours
def pt(t, n): return A6 + yn + ax6 * t + n6 * n
def chemin(pts, r):
    m = np.zeros(M.shape, bool)
    for a, b in zip(pts[:-1], pts[1:]): m |= tube(pt(*a), pt(*b), r, r)
    return m
tp6 = next(tq for tq in np.arange(0, 12, 0.3) if L[tuple(np.round((A6 + ax6 * tq - org) / P).astype(int) * [1, 0, 1] + [0, jc, 0])] in (3, 4))
NEPH = ell(pt(21.4, 3.2), np.array([1.25, 1.25, 1.25]))                                    # glomérule (corpuscule rénal)
NEPH |= chemin([(22.4, 3.6), (23.0, 4.6), (21.8, 5.0), (20.8, 4.4), (20.2, 3.4), (19.0, 2.6)], 0.65)       # tubule contourné proximal
NEPH |= chemin([(19.0, 2.6), (16.0, 2.3), (7.0, 2.1), (5.8, 1.1), (7.0, 0.1), (18.4, 0.3)], 0.65)   # anse de Henlé (descend puis remonte)
NEPH |= chemin([(18.4, 0.3), (19.8, 1.0), (21.0, -0.4), (20.8, -1.8), (21.6, -3.1)], 0.65)    # tubule contourné distal -> collecteur
L[NEPH & M] = 13
L[chemin([(23.0, -3.2), (13.6, -2.8)], 0.8) & M] = 14                                           # tube rénal collecteur
L[chemin([(14.6, -2.8), (tp6 + 0.6, -0.4)], 0.8) & M] = 15                                      # tubule rénal droit de la pyramide

NOMS = {1: 'capsule', 2: 'cortex', 9: 'colonnes', 3: 'pyramides', 4: 'papilles', 5: 'calices_min', 6: 'calices_maj', 7: 'bassinet', 8: 'sinus', 11: 'artere', 12: 'veine', 13: 'nephron', 14: 'collecteur', 15: 'droit'}
CIBLE = {1: 5000, 2: 10000, 9: 6000, 3: 8000, 4: 2500, 5: 3000, 6: 3000, 7: 2500, 8: 4000, 11: 3000, 12: 3000, 13: 3000, 14: 800, 15: 800}
SUITE = {13: 14, 14: 15}                   # néphron -> tube collecteur -> tubule droit : chaque partie déborde d'un voxel dans la
for lab, nom in NOMS.items():              # suivante, sinon le lissage laisse un petit trou entre deux tubes qui se suivent
    masque = L == lab
    if lab in SUITE: masque = masque | (ndimage.binary_dilation(masque, iterations=2) & (L == SUITE[lab]))
    m = ndimage.gaussian_filter(masque.astype(np.float32), 0.7)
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

# (L'urètre féminin est maintenant modelé avec le petit bassin féminin : outils/bassin_feminin.py.)
