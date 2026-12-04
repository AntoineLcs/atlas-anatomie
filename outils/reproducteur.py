"""Appareil reproducteur (CM 11) : pièces schématiques qui manquent à BodyParts3D, et deux coupes agrandies posées
à côté du bassin, du côté droit du patient.
Usage : python3 reproducteur.py <dossier_stl_bodyparts3d>
- Homme : scrotum (sac translucide autour des testicules), glandes bulbo-urétrales, conduits éjaculateurs ;
  coupe de testicule et d'épididyme agrandie 2 fois (diapo 39) ; spermatozoïde agrandi environ 1000 fois (diapo 41).
- Femme : coupe frontale de l'utérus, des trompes et d'un ovaire avec les stades des follicules (diapos 48 et 49).
Les coupes gardent la moitié postérieure : on voit la face coupée de face. Travail en voxels, surfaces par marching cubes.
Coordonnées patient en mm : x vers la gauche, y vers l'arrière, z vers le haut."""
import sys, numpy as np, trimesh, fast_simplification as fs
from scipy import ndimage
from skimage import measure

SRC = sys.argv[1].rstrip('/')

def tube(pts, r, sec=12):
    """Tube lisse balayé le long d'une ligne (repères de transport parallèle), bouts fermés."""
    pts = np.asarray(pts, float)
    keep = np.r_[True, np.linalg.norm(np.diff(pts, axis=0), axis=1) > 1e-6]; pts = pts[keep]
    rr = np.asarray(r, float)[keep] if np.ndim(r) else np.full(len(pts), float(r))
    t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
    n = np.cross(t[0], [0.3, 1, 0.2]); n /= np.linalg.norm(n); N = []
    for k in range(len(pts)):
        n = n - (n @ t[k]) * t[k]; n /= np.linalg.norm(n); N.append(n)
    N = np.array(N); B = np.cross(t, N)
    a = np.linspace(0, 2 * np.pi, sec, endpoint=False)
    V = (pts[:, None, :] + rr[:, None, None] * (np.cos(a)[None, :, None] * N[:, None, :] + np.sin(a)[None, :, None] * B[:, None, :])).reshape(-1, 3)
    F = []
    for k in range(len(pts) - 1):
        for j in range(sec):
            p, q = k * sec + j, k * sec + (j + 1) % sec
            F += [[p, q, q + sec], [p, q + sec, p + sec]]
    c0, c1 = len(V), len(V) + 1; V = np.vstack([V, pts[0], pts[-1]]); last = (len(pts) - 1) * sec
    for j in range(sec):
        F += [[c0, (j + 1) % sec, j], [c1, last + j, last + (j + 1) % sec]]
    m = trimesh.Trimesh(V, np.array(F), process=True)
    if m.volume < 0: m.invert()
    return m

def lisse(ctrl, n=10):                      # spline de Catmull-Rom à travers les points de contrôle
    c = np.asarray(ctrl, float); c = np.vstack([c[0], c, c[-1]]); out = []
    for i in range(1, len(c) - 2):
        p0, p1, p2, p3 = c[i - 1], c[i], c[i + 1], c[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(c[-2]); return np.array(out)

class Grille:
    """Grille de voxels (coordonnées locales de la coupe) ; on y peint des étiquettes puis on sort une surface par étiquette."""
    def __init__(self, lo, hi, p):
        self.p = p; self.lo = np.array(lo, float)
        n = np.ceil((np.array(hi) - self.lo) / p).astype(int) + 1
        self.X = (self.lo + np.indices(n).transpose(1, 2, 3, 0) * p).astype(np.float32)
        self.L = np.zeros(n, np.uint8)
    def ell(self, c, r): d = (self.X - np.array(c, np.float32)) / np.array(r, np.float32); return (d ** 2).sum(-1) <= 1
    def boule(self, c, r): return np.linalg.norm(self.X - np.array(c, np.float32), axis=-1) <= r
    def seg(self, a, b, r):
        a, b = np.array(a, np.float32), np.array(b, np.float32); ab = b - a
        t = np.clip(((self.X - a) @ ab) / (ab @ ab), 0, 1)
        return np.linalg.norm(self.X - (a + t[..., None] * ab), axis=-1) <= r
    def surface(self, lab, cible, sig=0.6):
        m = ndimage.gaussian_filter((self.L == lab).astype(np.float32), sig)
        if m.max() < 0.5: return None
        v, f, _, _ = measure.marching_cubes(np.pad(m, 2), 0.5)
        v = self.lo + (v - 2) * self.p
        if len(f) > cible: v, f = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=1 - cible / len(f))
        mm = trimesh.Trimesh(v, f)
        if mm.volume < 0: mm.invert()
        return mm

def sortir(nom, m, decal, ech=1.0):
    m = m.copy(); m.apply_scale(ech); m.apply_translation(decal)
    m.export(f'{SRC}/SYN{nom}.stl'); print(nom, len(m.faces), np.round(m.bounds, 0).tolist(), file=sys.stderr)

# ---------------------------------------------------------------- homme : pièces du corps
def champ(prims, lo, hi, p=0.6):
    g = Grille(lo, hi, p); M = np.zeros(g.L.shape, bool)
    for c, r in prims: M |= g.ell(c, r)
    g.L[M] = 1; return g.surface(1, 4000, 1.2)
scrotum = champ([((-18, -152, 706), (17, 16, 22)), ((18, -152, 706), (17, 16, 22)), ((0, -150, 722), (24, 13, 15))], (-45, -175, 678), (45, -128, 745))
sortir('scrotum', scrotum, (0, 0, 0))
ejac = trimesh.util.concatenate([tube(lisse([(s * 6, -70, 792), (s * 4.5, -74, 788), (s * 2.5, -78, 784), (s * 1, -81, 781)]), 1.1, 10) for s in (-1, 1)])
sortir('ejac', ejac, (0, 0, 0))

# ---------------------------------------------------------------- homme : coupe de testicule agrandie 2 fois
T0 = np.array([-215.0, -110.0, 760.0])
g = Grille((-34, -1.5, -52), (52, 26, 54), 0.4); X = g.X
R = np.array([26.0, 20.0, 40.0]); test = g.ell((0, 0, 0), R) & (X[..., 1] >= 0)
dist = ndimage.distance_transform_edt(g.ell((0, 0, 0), R)) * g.p
vag = g.ell((0, 0, 0), R + 4.2) & ~g.ell((0, 0, 0), R + 3.0) & (X[..., 0] < 16) & (X[..., 1] >= 0)
rete = g.ell((19, 0, 12), (5, 9, 17)) & test
tete = g.ell((22, 0, 35), (11, 10, 10)); corps = g.seg((29, 0, 24), (29, 0, -26), 5.2); queue = g.ell((27, 0, -37), (10, 10, 9))
haut = X[..., 1] >= 0
g.L[vag] = 1
g.L[test] = 4                                     # lobules
CR = np.array([18.0, 10.0])                       # centre d'où partent les septums (x, z)
ANG = np.radians(np.arange(75, 330, 30))
for a in ANG:
    d = np.array([np.cos(a), np.sin(a)])
    g.L[(np.abs((X[..., 0] - CR[0]) * d[1] - (X[..., 2] - CR[1]) * d[0]) < 0.7) & (((X[..., 0] - CR[0]) * d[0] + (X[..., 2] - CR[1]) * d[1]) > 0) & test] = 3
g.L[test & (dist <= 2.2)] = 2                     # albuginée
g.L[rete] = 5                                     # rete testis (dans le médiastinum)
g.L[tete & haut] = 7; g.L[corps & haut & ~tete] = 8; g.L[queue & haut] = 9
noms_t = {1: 'test_vaginale', 2: 'test_albuginee', 3: 'test_septums', 4: 'test_lobules', 5: 'test_rete', 7: 'test_epi_tete', 8: 'test_epi_corps', 9: 'test_epi_queue'}
cibles = {1: 2500, 2: 5000, 3: 4000, 4: 5000, 5: 1500, 7: 2500, 8: 2500, 9: 2000}
for lab, nom in noms_t.items():
    m = g.surface(lab, cibles[lab]); sortir(nom, m, T0)
def bord(p0, d):                                  # distance de p0 au bord de l'ellipse (x, z) le long de d
    a = (d[0] / R[0]) ** 2 + (d[1] / R[2]) ** 2; b = 2 * (p0[0] * d[0] / R[0] ** 2 + p0[1] * d[1] / R[2] ** 2)
    c = (p0[0] / R[0]) ** 2 + (p0[1] / R[2]) ** 2 - 1
    return (-b + np.sqrt(b * b - 4 * a * c)) / (2 * a)
tubes = []
for a0, a1 in zip(ANG[:-1], ANG[1:]):
    am = (a0 + a1) / 2; d = np.array([np.cos(am), np.sin(am)]); nrm = np.array([-d[1], d[0]])
    L = bord(CR, d) - 4.0; pts = []
    for s in np.linspace(5, L, 60):               # aller en zigzag, demi-tour, retour : une anse de tubule séminifère
        w = 0.17 * s; pts.append(CR + s * d + nrm * (w * 0.45 + w * 0.35 * np.sin(s * 0.9)))
    for s in np.linspace(L, 5, 60):
        w = 0.17 * s; pts.append(CR + s * d + nrm * (-w * 0.45 + w * 0.35 * np.sin(s * 0.9 + 1.3)))
    pts = np.array(pts); tubes.append(tube(np.c_[pts[:, 0], np.full(len(pts), 0.4), pts[:, 1]], 0.75, 8))
sortir('test_tubes', trimesh.util.concatenate(tubes), T0)
eff = []
for k in range(7):                                # canalicules efférents : du rete testis à la tête de l'épididyme
    x0, z0 = 18 + k * 0.6, 20 + k * 1.6
    pts = [(x0 + t * 7, 0.4, z0 + t * (36 - z0) * 0.55 + 1.2 * np.sin(t * 9 + k)) for t in np.linspace(0, 1, 30)]
    eff.append(tube(pts, 0.55, 8))
sortir('test_efferents', trimesh.util.concatenate(eff), T0)
sortir('test_deferent', tube(lisse([(30, 2, -44), (38, 3, -42), (42, 3, -30), (42, 3, 0), (42, 3, 30), (44, 3, 52)]), 2.4), T0)
# Spermatozoïde (environ 60 µm, ici 60 mm) sous la coupe, couché horizontalement
S0 = T0 + np.array([0, 0, -72.0])
tete_s = trimesh.creation.icosphere(3, 1.0); tete_s.apply_scale([2.6, 1.0, 1.8]); tete_s.apply_translation([-28, 0, 0])
acro = trimesh.creation.icosphere(3, 1.0); acro.apply_scale([1.9, 1.15, 1.95]); acro.apply_translation([-29.4, -0.05, 0])
acro = trimesh.boolean.difference([acro, trimesh.creation.box(extents=[10, 10, 10]).apply_translation([-29.4 + 5 + 0.3, 0, 0])], engine='manifold')
xs = np.linspace(-25.6, -20, 12); inter = tube(np.c_[xs, np.zeros_like(xs), np.zeros_like(xs)], 0.75, 10)
xs = np.linspace(-20, 34, 120); amp = 0.4 + 2.6 * (xs + 20) / 54
flag = tube(np.c_[xs, np.zeros_like(xs), amp * np.sin((xs + 20) * 0.32)], np.linspace(0.75, 0.35, len(xs)), 8)
cou = tube([[-26.4, 0, 0], [-25.4, 0, 0]], 0.6, 10)
for nom, m in (('spz_tete', tete_s), ('spz_acrosome', acro), ('spz_inter', trimesh.util.concatenate([cou, inter])), ('spz_flagelle', flag)):
    sortir(nom, m, S0)

# ---------------------------------------------------------------- femme : coupe frontale utérus, trompes, ovaire (échelle 0,72)
F0 = np.array([-214.0, -100.0, 862.0]); EF = 0.72
g = Grille((-100, -1.5, -66), (30, 22, 54), 0.4); X = g.X; haut = X[..., 1] >= 0
x, y, z = X[..., 0], X[..., 1], X[..., 2]
corps = g.ell((0, 0, 22), (25, 16, 26)); col = g.ell((0, 0, -14), (11, 10, 21)) & (z <= 4)
ut = corps | col
cav = (z > 3) & (z < 41) & (np.abs(x) < 2.6 + (z - 3) / 38 * 15) & (np.abs(y) < 2.6)
cav &= ~(z > 41 - (np.abs(x) - 4).clip(0) * 0.35)  # fond un peu bombé
canal = (z > -34) & (z <= 3.5) & (np.abs(x) < 1.6 + 1.6 * np.sin(np.pi * (z + 34) / 37.5).clip(0)) & (np.abs(y) < 2.0)
dc = ndimage.distance_transform_edt(~cav) * g.p
dout = ndimage.distance_transform_edt(ut) * g.p
vout = ((x / 17) ** 2 + (y / 8) ** 2 < 1) & (z > -62) & (z < -18); vlum = ((x / 13) ** 2 + (y / 4) ** 2 < 1) & (z > -63) & (z < -22)
g.L[vout & ~vlum & haut] = 6                       # vagin
g.L[ut & haut] = 2                                 # myomètre
g.L[corps & haut & (dc <= 3.6) & (z > 2)] = 3       # endomètre
g.L[col & ~corps & haut & (dc > 3.6)] = 4          # col (muqueuse et paroi du col)
g.L[corps & haut & (dout <= 1.3) & (z > 4)] = 1     # périmétrium (séreuse)
g.L[(cav | canal) & haut] = 0
# Ovaire droit en coupe (côté éloigné du corps), follicules aux différents stades dans le cortex
O = np.array([-74.0, 0, 6]); RO = np.array([22.0, 9.0, 13.0])
ov = g.ell(O, RO); dov = ndimage.distance_transform_edt(ov) * g.p
g.L[ov & haut] = 11                                # médulla
g.L[ov & haut & (dov <= 4.5)] = 10                 # cortex
def pos(th, d): th = np.radians(th); return O + np.array([np.cos(th) * (RO[0] - d), 0, np.sin(th) * (RO[2] - d)])
for th in (150, 168, 196, 214):  g.L[g.boule(pos(th, 1.6), 0.8) & haut] = 12                 # primordiaux
c = pos(240, 2.6); g.L[g.boule(c, 1.5) & haut] = 13; g.L[g.boule(c, 0.6) & haut] = 18             # primaire
c = pos(272, 3.6); g.L[g.boule(c, 2.6) & haut] = 14; g.L[g.boule(c + [0.6, 0, 0.3], 1.1) & haut] = 19; g.L[g.boule(c - [0.9, 0, 0.6], 0.7) & haut] = 18   # secondaire
c = pos(318, 4.0); g.L[g.boule(c, 5.8) & haut] = 15; g.L[g.boule(c, 4.6) & haut] = 19; g.L[g.boule(c + [-2.6, 0, -2.6], 1.5) & haut] = 15; g.L[g.boule(c + [-2.3, 0, -2.3], 0.9) & haut] = 18   # mûr (de Graaf)
c = pos(12, 0.6); sh = g.boule(c, 3.6) & ~g.boule(c, 2.5) & ov; g.L[sh & haut] = 16                   # follicule rompu (ovulation)
po = pos(12, -6.5); g.L[g.boule(po, 2.0) & haut] = 15; g.L[g.boule(po, 1.1) & haut] = 18                 # ovocyte libéré, avec sa corona radiata
c = pos(50, 3.2); g.L[g.boule(c, 2.6) & haut & ov] = 20                                                # corps hémorragique
c = pos(86, 4.6); g.L[g.boule(c, 4.6) & haut] = 17                                                     # corps jaune
c = pos(124, 3.4); g.L[g.boule(c, 2.4) & haut] = 21                                                    # corps blanc
noms_f = {1: 'fem_perimetrium', 2: 'fem_myometre', 3: 'fem_endometre', 4: 'fem_col', 6: 'fem_vagin', 10: 'fem_ov_cortex', 11: 'fem_ov_medulla',
          12: 'fem_f_primordial', 13: 'fem_f_primaire', 14: 'fem_f_secondaire', 15: 'fem_f_mur', 16: 'fem_ovulation', 18: 'fem_ovocyte', 19: 'fem_antrum',
          17: 'fem_corps_jaune', 20: 'fem_corps_hemo', 21: 'fem_corps_blanc'}
for lab, nom in noms_f.items():
    m = g.surface(lab, 6000 if lab in (1, 2, 3, 6, 10, 11) else 1500, 0.5 if lab >= 12 else 0.6); sortir(nom, m, F0, EF)
# Ovaire gauche entier
ovg = trimesh.creation.icosphere(4, 1.0); ovg.apply_scale(RO); ovg.apply_translation([74, 2, 6]); sortir('fem_ov_surface', ovg, F0, EF)
# Trompes : isthme, ampoule, infundibulum ouvert vers l'ovaire, franges
iso, amp, inf, fra = [], [], [], []
for s in (-1, 1):
    iso.append(tube(lisse([(s * 22, 0, 40), (s * 34, 0, 43), (s * 46, 0, 45)]), 1.9))
    ap = lisse([(s * 46, 0, 45), (s * 60, 0, 49), (s * 75, 0, 48), (s * 88, 0, 41), (s * 95, 0, 31)])
    amp.append(tube(ap, np.linspace(2.2, 3.8, len(ap))))
    ip = lisse([(s * 95, 0, 31), (s * 97, 0, 25), (s * 97.5, 0, 21)]); inf.append(tube(ip, np.linspace(3.8, 7.0, len(ip))))
    for k, a in enumerate(np.linspace(-1.2, 1.2, 7)):
        b = np.array([s * 97.5 + 6.2 * np.sin(a), 6.2 * np.cos(a) * 0.6, 21])
        e = b + np.array([s * (2 * np.sin(a)) - s * 4 * (k % 2), 0, -6 - 2 * (k % 3)])
        fra.append(tube(lisse([b, (b + e) / 2 + [0.8 * (-1) ** k, 0, 0], e]), 0.85, 8))
for nom, ms in (('fem_t_isthme', iso), ('fem_t_ampoule', amp), ('fem_t_infundibulum', inf), ('fem_t_franges', fra)):
    sortir(nom, trimesh.util.concatenate(ms), F0, EF)
# Ligaments : propre de l'ovaire, rond, suspenseur de l'ovaire ; ligament large à part (voile translucide)
lig = {'fem_l_propre': [], 'fem_l_rond': [], 'fem_l_suspenseur': []}
for s in (-1, 1):
    lig['fem_l_propre'].append(tube(lisse([(s * 21, 2, 30), (s * 36, 2, 20), (s * 52, 2, 8)]), 1.8))
    lig['fem_l_rond'].append(tube(lisse([(s * 23, -3, 34), (s * 36, -5, 16), (s * 44, -6, -4), (s * 48, -6, -18)]), 2.0))
    lig['fem_l_suspenseur'].append(tube(lisse([(s * 95, 2, 4), (s * 103, 3, 14), (s * 108, 4, 30), (s * 110, 4, 44)]), 2.2))
for nom, ms in lig.items(): sortir(nom, trimesh.util.concatenate(ms), F0, EF)
gl = Grille((-112, 4, -30), (112, 9, 50), 0.5); x, z = gl.X[..., 0], gl.X[..., 2]
top = np.interp(np.abs(x), [20, 34, 46, 60, 75, 88, 97], [40, 43, 45, 49, 48, 41, 30])
gl.L[(np.abs(x) > 18) & (np.abs(x) < 100) & (z > -22 + (np.abs(x) - 18) * 0.15) & (z < top - 1) & (np.abs(gl.X[..., 1] - 6.5) < 0.8)] = 1
sortir('fem_l_large', gl.surface(1, 2500, 0.5), F0, EF)

# ---------------------------------------------------------------- compléments du cours (diapos 37, 46, 47)
def ell_axes(g, c, A, N, r):
    """Ellipsoïde orienté : r = (demi-axe selon A, selon x, selon N), A et N perpendiculaires à x."""
    d = g.X - np.array(c, np.float32)
    a, x, b = d @ np.array(A, np.float32), d[..., 0], d @ np.array(N, np.float32)
    return (a / r[0]) ** 2 + (x / r[1]) ** 2 + (b / r[2]) ** 2 <= 1
def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
# Vulve, ligaments du col et autres pièces du petit bassin féminin : outils/bassin_feminin.py (Blender).
# Homme : prépuce, diaphragme urogénital, glandes bulbo-urétrales, ligament suspenseur, calés sur les pièces BodyParts3D voisines
def vox(fid, p=1.0):
    m = trimesh.load(f'{SRC}/FMA{fid}.stl'); m.merge_vertices(); return np.round(m.voxelized(p).fill().points).astype(int)
gl = trimesh.load(f'{SRC}/FMA18247.stl'); m0 = gl.vertices.mean(0); u = np.linalg.svd(gl.vertices - m0)[2][0]
if u[2] < 0: u = -u                                  # u monte du bout du gland vers le corps du pénis
P = np.vstack([gl.vertices, trimesh.load(f'{SRC}/FMA19618.stl').vertices, trimesh.load(f'{SRC}/FMA19617nsn.stl').vertices])
t = (P - m0) @ u; rad = np.linalg.norm((P - m0) - t[:, None] * u, axis=1)
ts = np.linspace(-6, 22, 29); rs = []
for k in ts:   # enveloppe du gland et du corps du pénis autour de l'axe : le prépuce les entoure sans les traverser
    sel = (np.abs(t - k) < 2) & (rad < 24); rs.append(np.percentile(rad[sel], 99) if sel.sum() > 5 else np.nan)
rs = np.array(rs); rs = np.where(np.isnan(rs), np.nanmax(rs), rs); rs = ndimage.maximum_filter1d(rs, 5)
axe = m0 + ts[:, None] * u
prep = trimesh.boolean.difference([tube(axe, rs + 2.6, 28), tube(axe - u * 0.01, rs + 1.2, 28)], engine='manifold')
sortir('prepuce', prep, (0, 0, 0))
# Diaphragme urogénital : lame tendue dans l'espace libre entre le bas de la prostate et le haut du bulbe et des racines
# des corps caverneux (BodyParts3D ne laisse que 1 à 6 mm) ; hauteur calculée colonne par colonne.
occ_b = np.vstack([vox('19617nsn'), vox('19618')]); occ_p = vox('9600')
xs, ys = np.arange(-20, 21), np.arange(-104, -69); H = np.full((len(xs), len(ys)), np.nan)
for i, x in enumerate(xs):
    for j, y in enumerate(ys):
        b = occ_b[(occ_b[:, 0] == x) & (occ_b[:, 1] == y)]; q = occ_p[(occ_p[:, 0] == x) & (occ_p[:, 1] == y)]
        lo = b[:, 2].max() if len(b) else None; hi = q[:, 2].min() if len(q) else None
        if lo is not None and hi is not None and hi > lo: H[i, j] = (lo + hi) / 2
        elif lo is not None: H[i, j] = lo + 1.5
        elif hi is not None: H[i, j] = hi - 1.5
H = ndimage.generic_filter(np.where(np.isnan(H), np.nanmean(H), H), np.nanmean, size=5)
g = Grille((-22, -106, 755), (22, -67, 790), 0.5); X = g.X
ix = np.clip(np.round(X[..., 0] + 20).astype(int), 0, len(xs) - 1); iy = np.clip(np.round(X[..., 1] + 104).astype(int), 0, len(ys) - 1)
dans = (np.abs(X[..., 0]) <= np.interp(X[..., 1], [-104, -95, -85, -70], [9, 15, 19, 20])) & (X[..., 1] >= -104) & (X[..., 1] <= -70)
g.L[dans & (np.abs(X[..., 2] - H[ix, iy]) < 0.9)] = 1
sortir('diaphragme_ug', g.surface(1, 2500, 0.5), (0, 0, 0))
# Glandes bulbo-urétrales (taille d'un pois) dans le diaphragme, de chaque côté de l'urètre membranacé
bul = []
for s_ in (-1, 1):
    x0, y0 = 6 * s_, -82; z0 = H[int(round(x0 + 20)), int(round(y0 + 104))]
    bul.append(trimesh.creation.icosphere(2, 3.2).apply_scale([1, 1, 0.75]).apply_translation([x0, y0, z0])); print('bulbo', x0, y0, round(float(z0), 1), file=sys.stderr)
sortir('bulbo', trimesh.util.concatenate(bul), (0, 0, 0))
# Ligament suspenseur : de la face antérieure de la symphyse (y -146 à z 808) au dos du pénis (z 789 à y -150)
sortir('lig_susp_penis', tube(lisse([(0, -145, 809), (0, -148.5, 801), (0, -152, 793)]), np.linspace(2.0, 2.6, 21)), (0, 0, 0))
