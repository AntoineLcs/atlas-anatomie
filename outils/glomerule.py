"""Corpuscule rénal (glomérule) agrandi et barrière de filtration (CM 11, diapos « Glomérule » et « Filtration
glomérulaire »), posés au-dessus et à côté du néphron agrandi (section Urinaire), avec des flèches légères qui montrent d'où ils viennent.
Usage : python3 glomerule.py <dossier_stl_bodyparts3d>
Schéma, pas à l'échelle : corpuscule environ 200 fois plus grand (40 mm pour 0,2 mm), barrière de filtration
encore bien plus agrandie. Disposition d'après la figure du cours (corpuscule rénal, vue interne) :
  pôle vasculaire en haut : artériole afférente (large) qui entre, artériole efférente (plus fine) qui sort,
  cellules juxtaglomérulaires dans la paroi de l'afférente, macula densa (tubule distal / anse ascendante) dans
  l'angle entre les deux artérioles ; glomérule = pelote d'anses capillaires, couvert de podocytes (feuillet viscéral)
  dont les pédicelles entourent les capillaires ; cellules mésangiales entre les capillaires ; feuillet pariétal
  (capsule) ouvert devant pour voir l'intérieur ; chambre glomérulaire entre les deux feuillets ; pôle urinaire
  en bas, d'où part le tubule contourné proximal.
Coordonnées patient en mm : x vers la gauche, y vers l'arrière, z vers le haut (l'avant, -y, fait face à l'écran)."""
import sys, numpy as np, trimesh

SRC = sys.argv[1].rstrip('/')
C = np.array([-128.0, -72.0, 1162.0])       # centre du corpuscule : juste au-dessus du néphron agrandi (son glomérule est en (-128, -72, 1092))
R_EXT, R_INT = 19.0, 17.6                     # feuillet pariétal : rayon externe et interne
V = C + [0, 0, R_INT - 1.0]                   # pôle vasculaire (haut)
U = np.array([0.6, 0.0, -0.8])                # direction du pôle urinaire (bas, vers l'extérieur)

def tube(pts, r, sec=14):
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
    Vv = (pts[:, None, :] + rr[:, None, None] * (np.cos(a)[None, :, None] * N[:, None, :] + np.sin(a)[None, :, None] * B[:, None, :])).reshape(-1, 3)
    F = []
    for k in range(len(pts) - 1):
        for j in range(sec):
            p, q = k * sec + j, k * sec + (j + 1) % sec
            F += [[p, q, q + sec], [p, q + sec, p + sec]]
    c0, c1 = len(Vv), len(Vv) + 1; Vv = np.vstack([Vv, pts[0], pts[-1]]); last = (len(pts) - 1) * sec
    for j in range(sec):
        F += [[c0, (j + 1) % sec, j], [c1, last + j, last + (j + 1) % sec]]
    m = trimesh.Trimesh(Vv, np.array(F), process=True)
    if m.volume < 0: m.invert()
    return m

def lisse(ctrl, n=12):                      # spline de Catmull-Rom à travers les points de contrôle
    c = np.asarray(ctrl, float); c = np.vstack([c[0], c, c[-1]]); out = []
    for i in range(1, len(c) - 2):
        p0, p1, p2, p3 = c[i - 1], c[i], c[i + 1], c[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(c[-2]); return np.array(out)

def boule(c, r, s=(1, 1, 1), sub=2):
    m = trimesh.creation.icosphere(sub, 1.0); m.apply_scale(1.0); m.vertices = m.vertices * np.array(s) * r + c; return m

def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def perp(d):
    a = np.cross(d, [0, 1, 0]) if abs(d[1]) < 0.9 else np.cross(d, [1, 0, 0]); return unit(a)

pieces = {}
rng = np.random.default_rng(11)

# ---------------------------------------------------------------- artérioles du pôle vasculaire
AFF0, EFF0 = V + [-2.6, 0, -0.5], V + [2.6, 0, -0.5]            # entrée / sortie de la pelote
aff = lisse([C + [-16, 0, 40], C + [-10, 0, 31], C + [-5, 0, 23], AFF0])
eff = lisse([EFF0, C + [5, 0, 23], C + [9, 0, 31], C + [13, 0, 40]])
pieces['art_aff'] = tube(aff, 2.9)
pieces['art_eff'] = tube(eff, 2.1)

# ---------------------------------------------------------------- glomérule : anses capillaires
# Chaque lobule est une anse en épingle : elle part de l'afférente, descend vers la périphérie en ondulant, revient
# vers l'efférente. Les sommets des anses restent à 4 mm du feuillet pariétal (chambre glomérulaire visible).
dirs = []
for k in range(9):
    th = 0.25 * np.pi + 0.62 * np.pi * (k % 3) / 2 + rng.normal(0, 0.06)     # angle depuis le haut
    ph = 2 * np.pi * k / 9 + rng.normal(0, 0.1)
    dirs.append(np.array([np.sin(th) * np.cos(ph), np.sin(th) * np.sin(ph), np.cos(th)]))
anses = []; boucles = []
for d in dirs:
    tip = C + d * 12.0; p = perp(d); q = unit(np.cross(d, p))
    mid = (V + tip) / 2
    ctrl = [AFF0, V + [-1.2, 0, -3], mid + p * 3.2, tip + p * 2.6 + q * 1.5, tip + q * 3.0, tip - p * 2.6 + q * 1.5, mid - p * 3.2, V + [1.2, 0, -3], EFF0]
    pts = lisse(ctrl, 14)
    # petites ondulations (sous-anses) perpendiculaires
    s = np.linspace(0, 1, len(pts)); pts = pts + np.outer(np.sin(6 * np.pi * s) * np.sin(np.pi * s) * 1.1, q)
    boucles.append(pts); anses.append(tube(pts, 1.25, 10))
pieces['glomerule'] = trimesh.util.concatenate(anses)

# ---------------------------------------------------------------- podocytes (feuillet viscéral) et pédicelles
podo = []; ped = []
for pts in boucles:
    for t in (0.3, 0.5, 0.7):
        i = int(t * (len(pts) - 1)); c = pts[i]; o = unit(c - C)
        corps = c + o * 2.2
        e1 = perp(o); e2 = np.cross(o, e1)
        podo.append(boule(corps, 1.25, (1.25, 1.25, 1.25), 2))
        tang = unit(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)])
        for k in (-2, -1, 1, 2):                      # pédicelles qui enlacent le capillaire de part et d'autre
            base = corps + tang * 0.7 * k
            side = np.cross(tang, o)
            for sg in (1, -1):
                pp = [base, base - o * 0.8 + side * sg * 1.0, c + side * sg * 1.45 - o * 0.2, c + side * sg * 1.2 - o * 0.9]
                ped.append(tube(lisse(pp, 3), 0.3, 5))
pieces['podocytes'] = trimesh.util.concatenate(podo)
pieces['pedicelles'] = trimesh.util.concatenate(ped)

# ---------------------------------------------------------------- cellules mésangiales : au centre de la pelote, entre les anses
mes = []
for k in range(7):
    a = 2 * np.pi * k / 7
    mes.append(boule(C + [3.5 * np.cos(a), 3.5 * np.sin(a), 7.5 - 2.2 * (k % 2)], 1.2, (1.2, 1.0, 0.8), 2))
mes.append(boule(C + [0, 0, 4], 1.4, (1, 1, 1), 2))
pieces['mesangiales'] = trimesh.util.concatenate(mes)

# ---------------------------------------------------------------- feuillet pariétal (capsule), ouvert devant
ext = trimesh.creation.icosphere(5, R_EXT); inn = trimesh.creation.icosphere(5, R_INT)
coque = trimesh.boolean.difference([ext, inn], engine='manifold').apply_translation(C)
avant = trimesh.creation.box(extents=[60, 30, 60]).apply_translation(C + [0, -15 - 3.0, 0])       # on enlève la moitié avant
pole_v = trimesh.creation.cylinder(radius=7.0, height=12, sections=40).apply_translation(C + [0, 0, R_INT + 1])
pole_u = trimesh.creation.cylinder(radius=3.0, height=8, sections=24)
pole_u.apply_transform(trimesh.geometry.align_vectors([0, 0, 1], U)); pole_u.apply_translation(C + U * R_INT)
pieces['capsule'] = trimesh.boolean.difference([coque, avant, pole_v, pole_u], engine='manifold')

# ---------------------------------------------------------------- tubule contourné proximal : part du pôle urinaire
tcp = lisse([C + U * (R_INT - 0.5), C + U * 22.5, C + [19, 2, -21], C + [25, -1, -14], C + [30, 3, -22], C + [33, -1, -30], C + [38, 2, -24]])
pieces['tcp'] = tube(tcp, 3.0, 18)

# ---------------------------------------------------------------- tubule distal (fin de l'anse ascendante) et macula densa
# Il remonte jusqu'au pôle vasculaire, se colle dans l'angle des artérioles (côté afférente), puis repart.
tcd = lisse([C + [-38, 6, -6], C + [-30, 7, 8], C + [-20, 7, 18], C + [-11, 6.8, 24.5], C + [-4, 6.6, 27.5], C + [-1, 7, 33], C + [-8, 8, 42], C + [-22, 8, 46]], 14)
ii = np.arange(len(tcd)); md = (ii >= 3 * 14) & (ii <= 5 * 14)        # segment collé au pôle vasculaire = macula densa
rr = np.where(md, 3.4, 2.8)
pieces['tcd'] = trimesh.util.concatenate([tube(tcd[: 3 * 14 + 1], rr[: 3 * 14 + 1], 16), tube(tcd[5 * 14:], rr[5 * 14:], 16)])
pieces['macula'] = tube(tcd[3 * 14: 5 * 14 + 1], rr[3 * 14: 5 * 14 + 1], 16)

# ---------------------------------------------------------------- cellules juxtaglomérulaires : dans la paroi de l'afférente
jg = []; n_a = len(aff)
for i in range(int(n_a * 0.45), int(n_a * 0.85), 4):
    c = aff[i]; t = unit(aff[min(i + 1, n_a - 1)] - aff[i - 1]); e1 = perp(t); e2 = np.cross(t, e1)
    for k in range(8):
        a = 2 * np.pi * (k + 0.5 * (i % 2)) / 8; o = e1 * np.cos(a) + e2 * np.sin(a)
        jg.append(boule(c + o * 2.7, 0.9, (1, 1, 1), 1))
pieces['juxta'] = trimesh.util.concatenate(jg)

# Orientation de la figure du cours (corpuscule rénal, vue interne) : pôle vasculaire à gauche de l'écran, artériole
# afférente en haut, efférente en bas, macula densa entre les deux, pôle urinaire et tubule proximal à droite.
# Le dessin ci-dessus est fait pôle vasculaire en haut : on le retourne (x -> -x) puis on le tourne d'un quart de tour
# (le haut part à gauche). Résultat : x' = Cx - (z - Cz), z' = Cz - (x - Cx).
TOURNE = np.array([[0, 0, -1, C[0] + C[2]], [0, 1, 0, 0], [-1, 0, 0, C[2] + C[0]], [0, 0, 0, 1]], float)
for k, m in pieces.items():
    m.apply_transform(TOURNE)
    if m.volume < 0: m.invert()
    m.export(f'{SRC}/SYNglom_{k}.stl'); print(k, len(m.faces), m.bounds.round(1).tolist(), file=sys.stderr)

# ================================================================ barrière de filtration (très agrandie)
# Bloc en coupe sous le corpuscule : du haut (sang du capillaire) vers le bas (chambre glomérulaire) :
# endothélium percé de pores (70 à 100 nm : retient les cellules du sang), membrane basale (retient les protéines),
# pédicelles de deux podocytes imbriqués, séparés par les fentes de filtration (6 à 7 nm).
B = np.array([-205.0, -72.0, 1160.0])        # centre du bloc : à droite (du patient) du corpuscule
W, D = 44.0, 14.0                             # largeur (x) et profondeur (y)
fb = {}
endo = trimesh.creation.box(extents=[W, D, 2.4]).apply_translation(B + [0, 0, 6.0])
trous = [trimesh.creation.cylinder(radius=1.5, height=4, sections=20).apply_translation(B + [x, y, 6.0])
         for x in np.arange(-18, 19, 6.0) for y in (-D / 2, 0.0, D / 2)]   # la rangée avant entaille le bord : pores visibles de face
fb['endothelium'] = trimesh.boolean.difference([endo] + trous, engine='manifold')
fb['membrane'] = trimesh.creation.box(extents=[W, D, 1.8]).apply_translation(B + [0, 0, 3.6])
# Pédicelles : doigts arrondis alignés selon y, alternativement du podocyte gauche et droit ; fentes de 0,9 mm entre eux
ped = []; pod = []
xs = np.arange(-20, 20.1, 2.5)
for i, x in enumerate(xs):
    sg = 1 if i % 2 == 0 else -1                 # de quel podocyte vient le doigt (avant / arrière)
    ped.append(tube([B + [x, -D / 2 + 0.8, 1.8], B + [x, D / 2 - 0.8, 1.8]], 0.8, 12))
    ped.append(tube(lisse([B + [x, sg * 2.5, 1.4], B + [x * 0.92, sg * 4.0, -1.5], B + [x * 0.55, sg * 4.5, -4.5]], 6), 0.55, 8))
fb['pedicelles'] = trimesh.util.concatenate(ped)
pod.append(boule(B + [-6, 4.5, -6.5], 3.2, (2.2, 1.0, 0.9), 3)); pod.append(boule(B + [6, -4.5, -6.5], 3.2, (2.2, 1.0, 0.9), 3))
fb['podocytes'] = trimesh.util.concatenate(pod)
# Dans le sang, au-dessus : deux globules rouges (trop gros pour les pores) et des petites molécules qui passent
gr = []
for x in (-10.0, 9.0):
    d = trimesh.creation.cylinder(radius=3.6, height=1.3, sections=40); d.vertices[:, 2] *= 1 + 0.5 * (np.hypot(d.vertices[:, 0], d.vertices[:, 1]) / 3.6) ** 2
    d.apply_transform(trimesh.transformations.rotation_matrix(0.35, [0, 1, 0])); d.apply_translation(B + [x, 0, 11.5]); gr.append(d)
fb['globules'] = trimesh.util.concatenate(gr)
fb['molecules'] = trimesh.util.concatenate([boule(B + p, 0.45, (1, 1, 1), 1) for p in
                                            ([-15, 2, 9.5], [-3, -3, 9.0], [0, -6.6, 6.0], [3, 2, 9.4], [15, -2, 9.2], [-6, 0, -1.5], [6, 1, -2.5], [12, -1, 0.4])])
for k, m in fb.items():
    m.export(f'{SRC}/SYNfilt_{k}.stl'); print('filtration', k, len(m.faces), file=sys.stderr)

# ================================================================ flèches légères « d'où ça vient »
# Glomérule du néphron agrandi -> corpuscule agrandi ; capillaire du corpuscule -> barrière de filtration.
def fleche(a, b, r=0.55, rc=1.9, lc=4.5):
    a, b = np.asarray(a, float), np.asarray(b, float); d = unit(b - a)
    corps = tube([a, b - d * lc], r, 10)
    cone = trimesh.creation.cone(radius=rc, height=lc, sections=16)
    cone.apply_transform(trimesh.geometry.align_vectors([0, 0, 1], d)); cone.apply_translation(b - d * lc)
    return trimesh.util.concatenate([corps, cone])
G_NEPH = np.array([-128.0, -72.0, 1092.0])
fleche(G_NEPH + [0, -3, 8.5], C + [0, -4, -R_EXT - 2.5]).export(f'{SRC}/SYNglom_fleche.stl')
fleche(C + [-13, -9, -6], B + [18, -9, 10]).export(f'{SRC}/SYNfilt_fleche.stl')
print('flèches écrites', file=sys.stderr)
