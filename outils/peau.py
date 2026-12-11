"""Peau (CM 12, système tégumentaire) : bloc de peau en coupe et vues agrandies, construits ici (aucune base 3D libre
ne propose la peau en coupe). Modèle pédagogique, pas un scan : l'épiderme est très épaissi pour qu'on voie ses 5 couches.

Comme une maquette de peau en plastique : un bloc (épiderme, derme, hypoderme) dont la face avant est la coupe ; les poils,
glandes, récepteurs, nerfs et vaisseaux sont posés en relief sur cette face (moitié dans le bloc, moitié devant), d'après
le schéma du cours (diapo 9, « Derme ») et la diapo 13 (« L'innervation »).
Vues agrandies posées autour du bloc : épiderme en cellules (diapo 7, « Les acteurs »), ongle en coupe sagittale
(diapo 22), poil en coupe transversale (diapo 18, « Follicule pileux »).

Repère : x à droite, y en haut, z vers l'observateur (directement celui de three.js). Unité ≈ 0,25 mm dans le bloc.
Chaque partie porte sa couleur (6e champ de `parts`) ; `ancres` = pointe de chaque flèche (point visible de face) ;
`marks` = repères fléchés sans pièce. Le script affiche aussi les points des « Légendes » (LEGENDE de peau.js).

Usage : python3 outils/peau.py data/peau.json
"""
import sys, json, base64, numpy as np, trimesh
from trimesh.creation import icosphere, cylinder, extrude_polygon
from shapely.geometry import Polygon, Point, box as sbox
from shapely.ops import unary_union

OUT = sys.argv[1]
ZF = 6.0          # face avant (coupe) du bloc
ZB = -6.0         # face arrière
X0, X1 = -10.0, 10.0
rng = np.random.default_rng(12)

C = dict(cornee='#e6bf98', claire='#fdf9f0', gran='#a2507a', epin='#e98f9c', germ='#7f3558', pap='#f3b6a8', reti='#f4c9bb',
         fibre='#e4a090', hypo='#f4d9b8', graisse='#efb95a', tige='#4b3328', racine='#74503a', gaine='#ead0b6', bulbe='#8e5a3c',
         papille='#d6505a', seb='#eec25a', arr='#9c4a3c', mero='#6f9fd3', apo='#8c79c7', pore='#2f4f7a', meiss='#e0802f',
         pacini='#f1c79b', ruff='#c8874a', libre='#e2b01a', merkel='#9a5fb3', plexus='#d9a326', nerf='#dcaa14',
         art='#c8362e', vei='#3c5fa6', cap='#d9473f', os='#efe6d0', ongle='#f3d6cf', lunule='#fbf3ee', matrice='#c76f84')


# ---------- primitives ----------
def ell(c, r, sub=3, R=None):
    m = icosphere(subdivisions=sub); m.apply_scale(r)
    if R is not None:
        T = np.eye(4); T[:3, :3] = R; m.apply_transform(T)
    m.apply_translation(c); return m


def rot_y_to(d):
    """Rotation qui amène l'axe y sur la direction d."""
    d = np.asarray(d, float); d /= np.linalg.norm(d); y = np.array([0, 1.0, 0])
    v = np.cross(y, d); s = np.linalg.norm(v); cth = np.dot(y, d)
    if s < 1e-9: return np.eye(3) if cth > 0 else np.diag([1, -1, -1.0])
    k = v / s; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + s * K + (1 - cth) * K @ K


def sweep(pts, r, sec=12, cap=True):
    """Tube le long d'une polyligne (repères transportés : pas de torsion brusque dans les pelotons)."""
    pts = np.asarray(pts, float); n = len(pts); r = np.atleast_1d(np.asarray(r, float))
    r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r) if len(r) > 1 else np.full(n, r[0])
    T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    a = np.array([0, 0, 1.0]) if abs(T[0][2]) < 0.9 else np.array([1.0, 0, 0])
    U = [np.cross(T[0], a)]; U[0] /= np.linalg.norm(U[0])
    for i in range(1, n):
        u = U[-1] - np.dot(U[-1], T[i]) * T[i]; nu = np.linalg.norm(u)
        if nu < 1e-6: u = np.cross(T[i], a); nu = np.linalg.norm(u)
        U.append(u / nu)
    V, F = [], []
    for i in range(n):
        w = np.cross(T[i], U[i])
        for k in range(sec):
            th = 2 * np.pi * k / sec; V.append(pts[i] + r[i] * (np.cos(th) * U[i] + np.sin(th) * w))
    for i in range(n - 1):
        for k in range(sec):
            a0, a1 = i * sec + k, i * sec + (k + 1) % sec
            F += [[a0, a1, a0 + sec], [a1, a1 + sec, a0 + sec]]
    if cap:
        m = len(V); V += [pts[0], pts[-1]]
        for k in range(sec):
            F += [[m, (k + 1) % sec, k], [m + 1, (n - 1) * sec + k, (n - 1) * sec + (k + 1) % sec]]
    t = trimesh.Trimesh(np.array(V), np.array(F), process=False)
    if t.volume < 0: t.invert()
    return t


def spline(ctrl, n=60):
    """Courbe lisse (Catmull-Rom) passant par les points de contrôle."""
    P = np.asarray(ctrl, float); P = np.vstack([P[0], P, P[-1]]); out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for t in np.linspace(0, 1, max(3, n // (len(P) - 3)), endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-2]); return np.array(out)


def slab(ftop, fbot, x0=X0, x1=X1, z0=ZB, z1=ZF, nx=160, nz=48):
    """Couche entre deux surfaces y = ftop(x, z) et y = fbot(x, z), fermée sur les 4 côtés."""
    xs, zs = np.linspace(x0, x1, nx), np.linspace(z0, z1, nz)
    X, Z = np.meshgrid(xs, zs, indexing='ij')
    T, B = ftop(X, Z), fbot(X, Z)
    top = np.stack([X, T, Z], -1).reshape(-1, 3); bot = np.stack([X, B, Z], -1).reshape(-1, 3)
    V = np.vstack([top, bot]); N = nx * nz; idx = lambda i, j: i * nz + j
    F = []
    for i in range(nx - 1):
        for j in range(nz - 1):
            a, b, c, d = idx(i, j), idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1)
            F += [[a, d, c], [a, c, b], [a + N, b + N, c + N], [a + N, c + N, d + N]]
    loop = [idx(i, 0) for i in range(nx)] + [idx(nx - 1, j) for j in range(1, nz)] + \
           [idx(i, nz - 1) for i in range(nx - 2, -1, -1)] + [idx(0, j) for j in range(nz - 2, 0, -1)]
    for k in range(len(loop)):
        a, b = loop[k], loop[(k + 1) % len(loop)]
        F += [[a, b, b + N], [a, b + N, a + N]]
    m = trimesh.Trimesh(V, np.array(F), process=False)
    trimesh.repair.fix_normals(m)
    return plat_(m)


def plat_(m):
    """Sommets séparés par face : arêtes vives (sinon l'atlas lisse les normales et les faces planes se dégradent)."""
    m.unmerge_vertices(); return m


def plat_box(extents):
    return plat_(trimesh.creation.box(extents=extents))


def prisme(poly, z0, z1):
    """Polygone 2D (x, y) extrudé entre z0 et z1."""
    if poly.geom_type == 'MultiPolygon':
        return trimesh.util.concatenate([prisme(p, z0, z1) for p in poly.geoms])
    m = extrude_polygon(poly.simplify(0.01), z1 - z0); m.apply_translation([0, 0, z0]); return plat_(m)


class Piece:
    def __init__(s): s.p = {}; s.anc = {}; s.marks = []
    def add(s, nom, col, *ms, ancre=None):
        s.p.setdefault(nom, [C.get(col, col), []])[1].extend(ms)
        if ancre is not None: s.anc[nom] = np.asarray(ancre, float)
    def mark(s, nom, q): s.marks.append([nom, np.asarray(q, float)])
    def agrandir(s, k, o):
        """Agrandit toute la pièce (maillages, pointes, repères) autour du point o."""
        o = np.asarray(o, float)
        for nom, (col, ms) in s.p.items():
            for m in ms: m.vertices = o + (m.vertices - o) * k
        s.anc = {n: o + (p - o) * k for n, p in s.anc.items()}
        s.marks = [[n, o + (p - o) * k] for n, p in s.marks]


# ---------- Bloc de peau ----------
def eb(x, z):   # base de l'épiderme : crêtes épidermiques (creux) et papilles du derme (bosses), parallèles comme sur la diapo
    return -1.95 + 0.45 * (0.8 + 0.3 * np.sin(0.9 * x + 1.0)) * np.sin(2 * np.pi * x / 2.4) + 0.12 * np.sin(2 * np.pi * z / 3.0)
cst = lambda v: (lambda X, Z: np.full_like(X, v))
plat = dict(nx=2, nz=2)          # couche plane : 8 sommets suffisent
onde = dict(nx=110, nz=18)       # couche limitée par les crêtes épidermiques
Y_PAP, Y_RET, Y_HYP = -3.1, -7.2, -11.2
F = ZF   # z des structures en relief

pieces = {}

ep = Piece()
# 5 couches bien séparées (épaisseurs exagérées pour les voir) : cornée, claire, granuleuse, épineuse, basale
Y_CL, Y_GR, Y_EP = -0.42, -0.66, -0.95
ep.add('Couche cornée', 'cornee', slab(cst(0.0), cst(Y_CL), **plat), ancre=[-8.4, -0.2, ZF])
ep.add('Couche claire', 'claire', slab(cst(Y_CL), cst(Y_GR), **plat), ancre=[-8.0, (Y_CL + Y_GR) / 2, ZF])
ep.add('Couche granuleuse', 'gran', slab(cst(Y_GR), cst(Y_EP), **plat), ancre=[-7.6, (Y_GR + Y_EP) / 2, ZF])
ep.add('Couche épineuse', 'epin', slab(cst(Y_EP), lambda X, Z: eb(X, Z) + 0.24, **onde), ancre=[-8.4, -1.3, ZF])
ep.add('Couche germinative (basale)', 'germ', slab(lambda X, Z: eb(X, Z) + 0.24, eb, **onde), ancre=[-7.8, eb(-7.8, ZF) + 0.12, ZF])
# texture sur la coupe : écailles de kératine (cornée), grains sombres (granuleuse), cellules (épineuse), rangée de cellules (basale)
tx = {'cornee': [], 'gran': [], 'epin': [], 'germ': []}
for x in np.arange(X0 + 0.3, X1 - 0.2, 0.55):
    for y in (-0.12, -0.3):
        tx['cornee'].append(ell([x + rng.uniform(-.1, .1) + (0.27 if y < -0.2 else 0), y, ZF], [0.26, 0.05, 0.03], 1))
for x in np.arange(X0 + 0.15, X1 - 0.1, 0.3):
    for y in (-0.74, -0.87):
        tx['gran'].append(ell([x + rng.uniform(-.06, .06), y + rng.uniform(-.03, .03), ZF], [0.05, 0.04, 0.03], 1))
for x in np.arange(X0 + 0.25, X1 - 0.2, 0.42):
    yb = eb(x, ZF) + 0.24
    for y in np.arange(Y_EP - 0.2, yb + 0.12, -0.32):
        tx['epin'].append(ell([x + rng.uniform(-.05, .05), y, ZF], [0.17, 0.13, 0.035], 1))
for x in np.arange(X0 + 0.15, X1 - 0.1, 0.24):
    tx['germ'].append(ell([x, eb(x, ZF) + 0.12, ZF], [0.1, 0.1, 0.035], 1))
noms = {'cornee': 'Couche cornée', 'gran': 'Couche granuleuse', 'epin': 'Couche épineuse', 'germ': 'Couche germinative (basale)'}
for k, ms in tx.items(): ep.add(noms[k], k, *ms)   # même couleur que la couche : le relief dessine les cellules
ep.mark('Crête épidermique', [6.6, eb(6.6, ZF) + 0.12, ZF])
pieces['epiderme'] = ep

de = Piece()
de.add('Derme papillaire', 'pap', slab(eb, cst(Y_PAP), **onde), ancre=[-8.2, -2.75, ZF])
fib = []   # fibres de collagène du derme réticulaire, en relief léger sur la coupe
for k in range(7):
    y = Y_PAP - 0.5 - k * 0.55
    x = X0 + 0.2
    while x < X1 - 0.8:   # faisceaux ondulés de longueur variable, légèrement inclinés
        L = rng.uniform(1.6, 3.4); ph = rng.uniform(0, 6); pente = rng.uniform(-0.12, 0.12); y0 = y + rng.uniform(-0.15, 0.15)
        xs = np.linspace(x, min(x + L, X1 - 0.2), 40)
        pts = np.stack([xs, y0 + pente * (xs - x) + 0.13 * np.sin(xs * 2.2 + ph), np.full_like(xs, ZF - 0.02)], -1)
        fib.append(sweep(pts, np.concatenate([np.linspace(0.02, 0.065, 8), np.full(24, 0.065), np.linspace(0.065, 0.02, 8)]), 6))
        x += L + rng.uniform(0.15, 0.5)
de.add('Derme réticulaire', 'reti', slab(cst(Y_PAP), cst(Y_RET), **plat), ancre=[-8.3, -6.4, ZF])
de.add('Fibres de collagène', 'fibre', *fib, ancre=[-8.75, Y_PAP - 0.5 - 3 * 0.55 + 0.18 * np.sin(-8.75 * 1.3), ZF + 0.05])
de.mark('Papille du derme', [3.0, eb(3.0, ZF) - 0.2, ZF])
pieces['derme'] = de

hy = Piece()
hy.add('Tissu conjonctif lâche', 'hypo', slab(cst(Y_RET), cst(Y_HYP), **plat), ancre=[9.4, -7.55, ZF])
lob = []; lobc = []
for i, y in enumerate(np.arange(Y_RET - 0.42, Y_HYP + 0.25, -0.64)):   # grappes serrées de petits globules, comme la diapo 9
    for x in np.arange(X0 + 0.35 + (i % 2) * 0.35, X1 - 0.3, 0.7):
        r = rng.uniform(0.34, 0.46); dx, dy = rng.uniform(-.12, .12, 2)
        if abs(x - 6.2) < 1.7 and y < -9: continue   # place du corpuscule lamelleux
        if abs(x + 2.0) < 1.4 and y > -9.6: continue   # place du bulbe pileux
        if np.hypot((x + 8.2) / 1.5, (y + 8.1) / 1.0) < 1: continue   # place de la glande apocrine
        lob.append(ell([x + dx, y + dy, ZF - r + 0.2], [r * 1.05, r * 0.92, r], 2)); lobc.append([x + dx, y + dy, ZF + 0.2])
for y in np.arange(Y_RET - 0.8, Y_HYP + 0.4, -1.5):   # lobules aussi sur la face droite
    for z in np.arange(ZF - 1.0, ZB + 0.5, -1.6):
        r = rng.uniform(0.62, 0.75); lob.append(ell([X1 - r + 0.28, y, z], [r, r * 0.9, r * 1.05], 2))
LOB_A = min(lobc, key=lambda q: np.hypot(q[0] + 5.6, q[1] + 9.4))   # pointe sur un vrai lobule
hy.add('Tissu adipeux (lobules)', 'graisse', *lob, ancre=LOB_A)
pieces['hypoderme'] = hy

# Poil : la tige sort de la peau penchée vers la gauche ; le follicule descend en oblique jusqu'au bulbe, dans le derme profond.
A = np.array([-4.6, 0.0, F]); BC = np.array([-2.3, -7.3, F])
D = (BC - A) / np.linalg.norm(BC - A)
NG = np.array([-D[1], D[0], 0]) * -1   # côté « dessous » du poil (en bas à gauche) : glande sébacée et muscle arrecteur
if NG[0] > 0: NG = -NG
at = lambda t: A + t * (BC - A)
po = Piece()
tige = sweep(spline([A + [0, -0.2, 0.15], A + [-0.9, 2.2, 0.15], A + [-2.4, 4.6, 0.25], A + [-4.0, 6.3, 0.4]], 40), np.linspace(0.27, 0.12, 40))
autres = []
for (x, z, dx) in [(3.4, 0.5, 1.2), (7.2, -3.0, -1.0), (-7.0, -3.5, -1.3), (0.2, -4.4, 0.9), (5.5, 3.2, -0.8), (-2.0, 3.0, 1.1)]:
    b = np.array([x, -0.3, z]); autres.append(sweep(spline([b, b + [dx * 0.5, 2.0, 0.2], b + [dx * 1.3, 4.2, 0.5]], 24), np.linspace(0.24, 0.1, 24)))
po.add('Tige du poil', 'tige', tige, *autres, ancre=A + [-1.6, 3.5, 0.45])
po.add('Racine du poil', 'racine', sweep([at(-0.01) + [0, 0, 0.17], at(0.86) + [0, 0, 0.17]], 0.29), ancre=at(0.42) + [0, 0, 0.46])
po.add('Follicule pileux', 'gaine', sweep([at(0.0) + [0, 0, -0.3], at(0.84) + [0, 0, -0.3]], 0.62), ancre=at(0.62) + [0.45, -0.1, 0.25])
R = rot_y_to(D)
# Bulbe pileux (diapo 18) : renflement en oignon au bas du follicule, creusé par-dessous en cupule où entre la papille du poil.
# Profil (rayon, hauteur le long de l'axe du poil, vers le bas) tourné autour de l'axe, puis coupé au ras de la face avant
# pour montrer la papille dans sa cupule, comme une coupe.
prof = [(0.0, -1.9), (0.6, -1.9), (0.82, -1.3), (1.12, -0.5), (1.22, 0.25), (1.08, 0.95), (0.72, 1.35), (0.4, 1.35),
        (0.43, 0.9), (0.41, 0.3), (0.27, -0.02), (0.0, -0.12)]
bul = trimesh.creation.revolve(np.array(prof), sections=96)
Rx = np.array([[1, 0, 0], [0, 0, 1.0], [0, -1.0, 0]])   # axe z du profil → axe y
T = np.eye(4); T[:3, :3] = rot_y_to(D) @ Rx; bul.apply_transform(T)   # hauteur positive = vers le bas, le long du poil
bul.apply_translation(BC + [0, 0, 0.1])
coupe_av = trimesh.creation.box(extents=[6, 6, 6]); coupe_av.apply_translation(BC + [0, 0, -3 + 0.22])
bul = trimesh.boolean.intersection([bul, coupe_av], engine='manifold')
PP = BC + 0.6 * D
po.add('Bulbe pileux', 'bulbe', plat_(bul) if False else bul, ancre=BC - 0.55 * D + np.array([-D[1], D[0], 0]) * 0.85 + [0, 0, 0.32])
pap = [ell(PP + [0, 0, 0.1], [0.41, 0.7, 0.41], 3, R), sweep([PP + 0.4 * D + [0, 0, 0.1], PP + 1.25 * D + [0, 0, 0.1]], 0.26, 12)]
po.add('Papille du poil', 'papille', *pap, ancre=PP + [0, 0, 0.35])
pieces['poil'] = po

# Glande sébacée : dans l'angle entre le follicule et le muscle arrecteur, elle verse le sébum dans le follicule
P_SEB = at(0.33)
seb = [ell(P_SEB + NG * 1.15 + v, [0.62, 0.55, 0.6], 2) for v in [[0, 0.35, -0.2], [-0.35, -0.35, -0.15], [0.45, -0.45, -0.2], [-0.15, 0.0, 0.05]]]
seb.append(sweep([P_SEB + NG * 0.7 + [0, 0, -0.1], P_SEB + NG * 0.15 + [0, 0, -0.1]], 0.22))
pieces['sebacee'] = Piece(); pieces['sebacee'].add('Glande sébacée', 'seb', *seb, ancre=P_SEB + NG * 1.15 + [-0.15, 0, 0.62])

# Muscle arrecteur : du follicule (sous la glande) au derme papillaire
Q0 = at(0.56) + NG * 0.55; Q1 = np.array([-7.2, -2.45, F])
arr = sweep(spline([Q0 + [0, 0, 0.05], (Q0 + Q1) / 2 + [0.1, -0.45, 0.1], Q1], 30), np.concatenate([np.linspace(0.18, 0.34, 15), np.linspace(0.34, 0.16, 15)]))
pieces['arrecteur'] = Piece(); pieces['arrecteur'].add('Muscle arrecteur du poil', 'arr', arr, ancre=(Q0 + Q1) / 2 + [0.1, -0.45, 0.4])


def peloton(c, rx, ry, tours=5, n=420, rz=0.3):
    """Tube enroulé en pelote (diapo 9) : un ressort serré dont l'axe tourne et se replie sur lui-même."""
    t = np.linspace(0, 1, n)
    ph = abs(c[0]) % 1.7
    ax = np.stack([c[0] + rx * 0.62 * np.sin(2 * np.pi * (1.25 * t) + ph) * np.cos(2 * np.pi * 0.35 * t),
                   c[1] + ry * 0.55 * np.sin(2 * np.pi * (0.9 * t) + 1.3 + ph),
                   c[2] + rz * 0.5 * np.cos(2 * np.pi * 1.6 * t)], -1)
    T = np.gradient(ax, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    U = np.cross(T, [0, 0, 1.0]); U /= np.linalg.norm(U, axis=1)[:, None] + 1e-9; W = np.cross(T, U)
    th = 2 * np.pi * tours * 3.2 * t; rr = 0.3 * min(rx, ry) * (1 + 0.25 * np.sin(2 * np.pi * 3 * t))
    pts = ax + rr[:, None] * (np.cos(th)[:, None] * U + np.sin(th)[:, None] * W)
    return np.vstack([pts, spline([pts[-1], [c[0] + 0.1 * rx, c[1] + ry * 0.95, c[2]]], 8)[1:]])


# Glande sudoripare mérocrine : peloton dans le derme profond, canal qui monte et s'ouvre par un pore à la surface
C_MER = np.array([1.3, -6.5, F])
pel = peloton(C_MER, 0.95, 0.6, tours=6)
canal = spline([pel[-1], C_MER + [0.1, 1.2, 0], [1.0, -4.0, F], [1.5, -3.0, F], [1.1, -2.2, F], [1.7, -1.6, F], [1.2, -1.0, F], [1.7, -0.5, F - 0.1], [1.45, -0.05, F - 0.45]], 120)
me = Piece()
me.add('Portion sécrétrice (peloton)', 'mero', sweep(pel, 0.11, 8), ancre=C_MER + [0.75, -0.15, 0.4])
me.add('Canal sudoripare', 'mero', sweep(canal, 0.13, 10), ancre=[1.0, -4.0, F + 0.13])
pores = [trimesh.creation.torus(0.2, 0.07, 16, 8) for _ in range(5)]
for p, (x, z) in zip(pores, [(1.45, F - 0.45), (-6.0, 1.0), (4.5, -1.6), (8.0, 2.5), (-1.2, -2.0)]):
    p.apply_translation([x, 0.0, z])
me.add('Pore sudoripare', 'pore', *pores, ancre=[1.45, 0.07, F - 0.45 + 0.2])
pieces['sud_merocrine'] = me
me_cols = {'Portion sécrétrice (peloton)': '#6f9fd3', 'Canal sudoripare': '#9cc0e6', 'Pore sudoripare': '#2f4f7a'}
for k, v in me_cols.items(): me.p[k][0] = v

# Glande sudoripare apocrine : plus grosse, plus profonde, son canal s'ouvre dans le follicule pileux (au-dessus de la glande sébacée)
C_APO = np.array([-8.2, -8.1, F])
pel = peloton(C_APO, 1.2, 0.8, tours=6)
canal = spline([pel[-1], C_APO + [0.5, 1.2, 0.1], [-7.0, -6.0, F + 0.2], [-6.1, -4.6, F + 0.35], [-5.6, -3.8, F + 0.55], P_SEB + NG * 1.15 + [-0.3, -0.25, 0.25]], 100)   # monte en diagonale depuis le bas, passe devant le muscle arrecteur et entre dans la glande sébacée par dessous (« vers glande », diapo 9)
ap = Piece()
ap.add('Portion sécrétrice (apocrine)', '#8c79c7', sweep(pel, 0.16, 8), ancre=C_APO + [0.95, -0.2, 0.45])
ap.add('Canal (s’ouvre dans le follicule)', '#b3a6e0', sweep(canal, 0.17, 10), ancre=[-8.3, -5.0, F + 0.15])
pieces['sud_apocrine'] = ap

# Récepteurs et nerfs (diapo 13)
Y_N = -8.9
X_MEI = 5.4
mei = Piece(); mei.add('Corpuscule tactile capsulé (de Meissner)', 'meiss', ell([X_MEI, eb(X_MEI, F) - 0.55, F], [0.28, 0.42, 0.3], 3), ancre=[X_MEI, eb(X_MEI, F) - 0.5, F + 0.3])
pieces['meissner'] = mei
C_PAC = np.array([6.2, -10.0, F - 0.1])
pac = ell(C_PAC, [1.25, 0.72, 0.72], 4)
v = pac.vertices - C_PAC; ang = np.arctan2(v[:, 1] / 0.72, v[:, 0] / 1.25)
pac.vertices = C_PAC + v * (1 + 0.035 * np.sin(14 * np.sqrt((v[:, 0] / 1.25) ** 2 + (v[:, 1] / 0.72) ** 2 + 1e-9) * np.pi))[:, None]
for s in [0.55, 0.3]:   # lamelles visibles en anneaux sur l'avant
    tor = trimesh.creation.torus(1.0, 0.05, 32, 6); tor.apply_scale([1.25 * s * 1.6, 0.72 * s * 1.6, 1]); tor.apply_translation(C_PAC + [0, 0, 0.72 * 0.93]); pac = trimesh.util.concatenate([pac, tor])
pieces['pacini'] = Piece(); pieces['pacini'].add('Corpuscule lamelleux (de Pacini)', 'pacini', pac, ancre=C_PAC + [-0.4, 0.25, 0.72])
C_RUF = np.array([3.7, -5.3, F])
ruf = ell(C_RUF, [0.85, 0.26, 0.26], 3)
fils = [sweep(spline([C_RUF + [-0.6, 0.02 * k, 0.2], C_RUF + [0, 0.12 * k, 0.24], C_RUF + [0.6, -0.05 * k, 0.2]], 12), 0.04, 5) for k in (-1, 0, 1)]
pieces['ruffini'] = Piece(); pieces['ruffini'].add('Corpuscule de Ruffini', 'ruff', ruf, *fils, ancre=C_RUF + [0.3, 0, 0.26])
X_LIB = 7.7
lib = []
for dx, h in [(-0.35, -0.95), (0.0, -0.7), (0.4, -1.05)]:
    lib.append(sweep(spline([[X_LIB - 0.1, -5.2, F + 0.04], [X_LIB + 0.12, -4.1, F + 0.04], [X_LIB - 0.05, -3.0, F + 0.04], [X_LIB + dx * 0.5, eb(X_LIB, F) + 0.1, F + 0.05], [X_LIB + dx, h, F + 0.05]], 30), [0.03, 0.065, 0.065, 0.065], 6))
# terminaison « libre » : courte fibre sans capsule, isolée dans le derme papillaire et l'épiderme (pas reliée au tronc nerveux du bas)
pieces['libres'] = Piece(); pieces['libres'].add('Terminaisons nerveuses libres', 'libre', *lib, ancre=[X_LIB + 0.4, -1.15, F + 0.1])
X_MK = 9.25
mk = Piece()
mk.add('Disque de Merkel', 'merkel', ell([X_MK, eb(X_MK, F) + 0.12, F + 0.03], [0.42, 0.11, 0.2], 2), ell([X_MK, eb(X_MK, F) + 0.38, F + 0.03], [0.25, 0.18, 0.18], 2), ancre=[X_MK, eb(X_MK, F) + 0.38, F + 0.2])
pieces['merkel'] = mk
# Plexus de la racine du poil : fibres nerveuses enroulées autour du follicule
t = np.linspace(0.55, 0.8, 140); th = t * 2 * np.pi * 11
E1 = np.cross(D, [0, 0, 1.0]); E1 /= np.linalg.norm(E1)
hel = np.array([at(tt) + [0, 0, -0.3] + 0.7 * (np.cos(a) * E1 + np.sin(a) * np.array([0, 0, 1.0])) for tt, a in zip(t, th)])
pieces['plexus'] = Piece(); pieces['plexus'].add('Plexus de la racine du poil', 'plexus', sweep(hel, 0.06, 6), ancre=at(0.67) + [0, 0, 0.42])
# Nerf sensitif : tronc dans le derme profond, une branche vers chaque récepteur
xs = np.linspace(X1 - 0.05, -6.5, 60)
ner = [sweep(np.stack([xs, Y_N + 0.12 * np.sin(xs * 0.9) + 0.05 * np.sin(xs * 2.3), np.full_like(xs, F)], -1), 0.26, 12)]
br = [
    [[X_MEI - 0.3, Y_N, F], [X_MEI - 0.2, -5.5, F], [X_MEI + 0.1, -3.2, F], [X_MEI, eb(X_MEI, F) - 0.95, F]],
    [[C_PAC[0] - 1.5, Y_N, F], [C_PAC[0] - 1.45, -9.6, F], C_PAC + [-1.2, 0, 0.1]],
    [[C_RUF[0] - 1.2, Y_N, F], [C_RUF[0] - 1.35, -7.0, F], C_RUF + [-0.85, 0, 0]],
    [[X_MK - 0.1, Y_N, F], [X_MK + 0.2, -5.0, F], [X_MK, eb(X_MK, F) - 0.05, F]],
    [[-1.6, Y_N, F], [-2.0, -7.6, F], at(0.7) + 0.7 * E1 + [0, 0, 0]],
]
def ondule(b, n=40, a=0.09):
    c = spline(b, n); t = np.linspace(0, 1, len(c)); g = rng.uniform(0, 6)
    c[:, 0] += a * np.sin(t * 9 + g) * np.sin(np.pi * t); return c
for b in br: ner.append(sweep(ondule(b), np.linspace(0.11, 0.07, 10), 8))
pieces['nerf'] = Piece(); pieces['nerf'].add('Nerf sensitif', 'nerf', *ner, ancre=[-4.5, Y_N + 0.08, F + 0.32])

# Vaisseaux : artère et veine dans l'hypoderme, branches montantes, réseau sous la papille et capillaires en boucle dans les papilles
Y_A, Y_V, Y_SA, Y_SV = -9.75, -10.5, -3.0, -3.3
va = Piece()
ya = lambda x: Y_A + 0.18 * np.sin(0.7 * x + 0.5) + 0.06 * np.sin(2.1 * x)       # vaisseaux sinueux, pas des tubes droits
yv = lambda x: Y_V + 0.15 * np.sin(0.6 * x + 2.0) + 0.06 * np.sin(1.9 * x + 1)
ysa = lambda x: Y_SA + 0.1 * np.sin(1.1 * x + 0.3)
ysv = lambda x: Y_SV + 0.1 * np.sin(1.0 * x + 1.4)
def ligne(f, r, z, n=90, x0=X0 + 0.05, x1=X1 - 0.05):
    xs = np.linspace(x0, x1, n); return sweep(np.stack([xs, f(xs), np.full_like(xs, z)], -1), r, 10)
art = [ligne(ya, 0.3, F), ligne(ysa, 0.11, F)]
vei = [ligne(yv, 0.34, F - 0.05), ligne(ysv, 0.13, F - 0.04)]
for x in (-5.6, 2.4, 8.6):
    # branche montante sinueuse + petits rameaux latéraux
    ca = spline([[x, ya(x), F], [x + 0.35, -8.0, F], [x - 0.15, -6.5, F], [x + 0.3, -4.8, F], [x - 0.1, ysa(x - 0.1), F]], 50)
    cv = spline([[x + 0.6, yv(x + 0.6), F - 0.05], [x + 0.95, -8.3, F - 0.05], [x + 0.5, -6.6, F - 0.05], [x + 0.9, -4.9, F - 0.05], [x + 0.55, ysv(x + 0.55), F - 0.04]], 50)
    art.append(sweep(ca, np.linspace(0.17, 0.11, 8), 8)); vei.append(sweep(cv, np.linspace(0.2, 0.13, 8), 8))
    for k, sg in ((18, -1), (30, 1)):
        p0 = ca[k]; art.append(sweep(spline([p0, p0 + [sg * 0.6, 0.35, 0.02], p0 + [sg * 1.1, 0.4 + rng.uniform(0, .3), 0.03]], 14), np.linspace(0.08, 0.04, 5), 6))
        p0 = cv[k + 4]; vei.append(sweep(spline([p0, p0 + [-sg * 0.55, 0.3, 0.02], p0 + [-sg * 1.0, 0.5, 0.03]], 14), np.linspace(0.09, 0.045, 5), 6))
art.append(sweep(spline([[-2.3, ya(-2.3), F], [-2.0, -9.35, F + 0.1], BC + 0.45 * D + [0.05, -0.35, 0.35]], 14), 0.09, 6))   # vers la papille du poil
caps = []
for x in (-9.0, -6.6, -1.8, 0.6, 7.8):
    top = eb(x, F) - 0.28
    caps.append(sweep(spline([[x - 0.22, ysa(x - 0.22), F + 0.02], [x - 0.24, top - 0.4, F + 0.03], [x - 0.05, top, F + 0.03], [x + 0.2, top - 0.3, F + 0.03], [x + 0.22, ysv(x + 0.22), F + 0.02]], 30), 0.08, 6))
va.add('Artère', 'art', *art, ancre=[-8.0, Y_A, F + 0.36])
va.add('Veine', 'vei', *vei, ancre=[-6.9, Y_V, F + 0.37])
va.add('Capillaires en boucle', 'cap', *caps, ancre=[-1.8, eb(-1.8, F) - 0.3, F + 0.1])
pieces['vaisseaux'] = va

# ---------- Épiderme agrandi (cellules), diapo 7 ----------
OE = np.array([12.6, 0.2, 0.0]); ZE = 0.0   # coin bas-gauche de la vue agrandie
W = 7.2
ec = Piece()
ec.add('Derme', '#f2b4a4', plat_box(extents=[W, 1.0, 1.6]).apply_translation(OE + [W / 2, 0.5, 0]), ancre=OE + [0.6, 0.5, 0.8])
ec.add('Membrane basale', '#b05f9f', plat_box(extents=[W, 0.1, 1.6]).apply_translation(OE + [W / 2, 1.05, 0]))
noy = []
def cellule(c, s, col_nom, col):
    ec.add(col_nom, col, ell(c, s, 2)); noy.append(ell(c + [0, 0, s[2] * 0.55], np.array(s) * [0.42, 0.42, 0.5], 1))
y = 1.1
xs = np.arange(0.35, W, 0.62)
for i, x in enumerate(xs):   # couche germinative : cellules cubiques sur la membrane basale
    if abs(x - 1.6) < 0.3 or abs(x - 5.0) < 0.3: continue   # places du mélanocyte et de la cellule de Merkel
    cellule(OE + [x, y + 0.33, 0], [0.31, 0.34, 0.5], 'Couche germinative (cellules basales)', '#b55a78')
for r in range(3):   # couche épineuse : kératinocytes polyédriques
    yy = y + 0.75 + r * 0.66 + 0.33
    for x in np.arange(0.4 + (r % 2) * 0.3, W - 0.2, 0.66):
        if r == 1 and abs(x - 6.1) < 0.4: continue   # place du macrophagocyte
        cellule(OE + [x, yy, 0], [0.33, 0.32, 0.5], 'Kératinocytes', '#eaa3ae')
y2 = y + 0.75 + 3 * 0.66
gran = []
for r in range(2):   # couche granuleuse : cellules aplaties pleines de granules
    yy = y2 + 0.2 + r * 0.42
    for x in np.arange(0.45 + (r % 2) * 0.35, W - 0.2, 0.8):
        ec.add('Granules lamellés (couche granuleuse)', '#d58a98', ell(OE + [x, yy, 0], [0.4, 0.2, 0.5], 2))
        for k in range(4): gran.append(ell(OE + [x + rng.uniform(-0.25, 0.25), yy + rng.uniform(-0.08, 0.08), 0.42], [0.06, 0.05, 0.06], 1))
ec.add('Granules lamellés (couche granuleuse)', '#5d2d48', *gran)
y3 = y2 + 0.85
sq = []
for r in range(5):   # couche cornée : squames sans noyau
    yy = y3 + 0.12 + r * 0.24
    for x in np.arange(0.5 + (r % 2) * 0.5, W - 0.2, 1.0):
        sq.append(plat_box(extents=[0.98, 0.16, 1.5]).apply_translation(OE + [x, yy, 0]))
ec.add('Kératinocytes morts (couche cornée)', '#f1e6c9', *sq)
ec.add('Noyaux', '#5a3d8f', *noy)
# Mélanocyte : cellule étoilée de la couche basale, prolongements entre les kératinocytes, granules de mélanine
MC = OE + [1.6, y + 0.35, 0.1]
mel = [ell(MC, [0.33, 0.3, 0.45], 2)]
for ang in (60, 95, 125, 30, 150):
    a = np.radians(ang); mel.append(sweep([MC, MC + [0.6 * np.cos(a), 0.6 * np.sin(a), 0.3], MC + [1.0 * np.cos(a), 1.0 * np.sin(a), 0.45]], [0.1, 0.07, 0.04], 6))
ec.add('Mélanocyte', '#6b4a2b', *mel, ancre=MC + [0, 0, 0.45])
ec.add('Granules de mélanine', '#2e1a0e', *[ell(MC + [rng.uniform(-0.6, 0.6), rng.uniform(0.2, 0.9), 0.55], [0.06, 0.06, 0.06], 1) for _ in range(12)])
# Cellule de Merkel + corpuscule tactile non capsulé (disque) + neurone sensitif
MK = OE + [5.0, y + 0.3, 0.1]
ec.add('Cellule de Merkel', '#9a5fb3', ell(MK, [0.3, 0.27, 0.42], 2), ancre=MK + [0, 0.05, 0.42])
ec.add('Corpuscule tactile non capsulé', '#e0b23a', ell(MK + [0, -0.26, 0.15], [0.36, 0.06, 0.3], 2), ancre=MK + [0.25, -0.26, 0.4])
ec.add('Neurone sensitif', '#e8c547', sweep(spline([MK + [0, -0.3, 0.15], MK + [0.15, -0.7, 0.3], MK + [0.4, -1.3, 0.5]], 12), 0.07, 6), ancre=MK + [0.3, -1.05, 0.5])
# Macrophagocyte intraépidermique (cellule de Langerhans) : étoilée, dans la couche épineuse
LG = OE + [6.1, y + 0.75 + 0.66 + 0.33, 0.1]
lg = [ell(LG, [0.27, 0.25, 0.4], 2)]
for ang in (10, 80, 140, 200, 260, 320):
    a = np.radians(ang); lg.append(sweep([LG, LG + [0.55 * np.cos(a), 0.45 * np.sin(a), 0.25]], [0.08, 0.04], 6))
ec.add('Macrophagocyte intraépidermique', '#7b4fa8', *lg, ancre=LG + [0, 0, 0.4])
ec.agrandir(1.35, OE); pieces['epiderme_cellules'] = ec
TOP_EC = y3 + 1.3

# ---------- Ongle en coupe sagittale, diapo 25 ----------
ON = np.array([12.4, -11.4, 0.0])   # coin bas-gauche
def P(*pts): return Polygon([(ON[0] + u, ON[1] + v) for u, v in pts])
doigt = unary_union([sbox(ON[0], ON[1], ON[0] + 6.2, ON[1] + 4.0), Point(ON[0] + 6.2, ON[1] + 2.0).buffer(2.0, 48)])
repli = P((0, 3.85), (0.5, 3.85), (2.35, 4.53), (2.35, 4.85), (1.6, 4.97), (0, 4.97))
corps_doigt = unary_union([doigt, repli])
grand = unary_union([corps_doigt, sbox(ON[0] - 3, ON[1], ON[0] + 0.5, ON[1] + 4.97)])   # doigt coupé à gauche : pas d'épiderme sur la tranche
interieur = grand.buffer(-0.38).intersection(corps_doigt)
os_ = P((0.0, 1.45), (4.4, 1.6), (5.1, 1.55), (5.9, 1.7), (6.3, 2.0), (6.1, 2.35), (5.2, 2.5), (4.4, 2.55), (0.0, 2.75))
corps_o = P((3.2, 4.0), (6.8, 4.0), (6.8, 4.55), (3.2, 4.55))
lunule = P((2.4, 4.0), (3.2, 4.0), (3.2, 4.55), (2.4, 4.55))
bord = P((6.8, 4.0), (7.8, 3.88), (8.55, 3.62), (8.72, 3.82), (7.9, 4.27), (6.8, 4.55))
racine = P((0.6, 3.35), (2.4, 4.0), (2.4, 4.55), (0.5, 3.85))
epon = P((2.35, 4.53), (2.4, 4.55), (3.1, 4.55), (3.1, 4.64), (2.6, 4.82), (2.35, 4.85))
matrice = P((0.35, 3.0), (2.4, 3.5), (3.2, 3.55), (3.2, 4.0), (2.4, 4.0), (0.6, 3.35), (0.3, 3.3))
lit = P((3.2, 3.55), (6.8, 3.55), (6.8, 4.0), (3.2, 4.0))
hypo_o = P((6.8, 3.3), (7.7, 3.18), (8.3, 3.45), (7.8, 3.88), (6.8, 4.0), (6.8, 3.55))
ongle_tout = unary_union([corps_o, lunule, bord, racine])
lit_tout = unary_union([matrice, lit, hypo_o])
bouche = unary_union([ongle_tout.buffer(0.01), lit_tout.buffer(0.01), epon.buffer(0.01)])
peau = corps_doigt.difference(interieur).difference(bouche)
peau = unary_union([g for g in (peau.geoms if peau.geom_type == 'MultiPolygon' else [peau]) if g.area > 0.05])
derme_o = interieur.difference(unary_union([os_.buffer(0.01), bouche]))
repli_ep = corps_doigt.difference(interieur).intersection(sbox(ON[0], ON[1] + 3.6, ON[0] + 2.5, ON[1] + 5.2)).difference(bouche)
peau_rest = peau.difference(repli_ep.buffer(0.001))
Z0n, Z1n = -1.4, 0.0
on = Piece()
cx = lambda u, v, dz=0.0: np.array([ON[0] + u, ON[1] + v, Z1n + dz])
on.add('Phalange distale', '#efe6d0', prisme(os_, Z0n, Z1n + 0.12), ancre=cx(2.6, 2.1, 0.12))
on.add('Derme', '#f6cfc2', prisme(derme_o, Z0n, Z1n), ancre=cx(2.0, 0.9))
on.add('Épiderme', '#e79aa4', prisme(peau_rest, Z0n, Z1n + 0.04), ancre=cx(4.0, 0.19, 0.04))
on.add('Repli unguéal proximal', '#cf7d8f', prisme(repli_ep, Z0n, Z1n + 0.06), ancre=cx(1.1, 4.75, 0.06))
on.add('Éponychium (cuticule)', '#7e3552', prisme(epon, Z0n, Z1n + 0.1), ancre=cx(2.75, 4.68, 0.1))
on.add('Racine de l’ongle', '#d7b48a', prisme(racine, Z0n, Z1n + 0.1), ancre=cx(1.5, 3.95, 0.1))
on.add('Lunule', '#ffffff', prisme(lunule, Z0n, Z1n + 0.14), ancre=cx(2.85, 4.3, 0.14))
on.add('Corps de l’ongle', '#f3e4c6', prisme(corps_o, Z0n, Z1n + 0.14), ancre=cx(5.0, 4.3, 0.14))
on.add('Bord libre de l’ongle', '#e2cd9f', prisme(bord, Z0n, Z1n + 0.14), ancre=cx(7.9, 4.0, 0.14))
on.add('Matrice de l’ongle', '#7a5aa8', prisme(matrice, Z0n, Z1n + 0.08), ancre=cx(1.6, 3.45, 0.08))
on.add('Lit de l’ongle', '#d9607a', prisme(lit, Z0n, Z1n + 0.08), ancre=cx(5.0, 3.78, 0.08))
on.add('Hyponychium', '#9e3f5e', prisme(hypo_o, Z0n, Z1n + 0.08), ancre=cx(7.6, 3.5, 0.08))
on.agrandir(1.45, ON); pieces['ongle'] = on

# ---------- Poil en coupe transversale (tube télescopique), diapo 21 ----------
CP = np.array([-14.3, -5.2, 0.0])
RT = rot_y_to([0.32, 0.25, 1.0])   # axe du poil incliné vers l'observateur : on voit les anneaux et leurs marches
cp = Piece()
couches = [('Gaine de tissu conjonctif', '#f0c6b0', 2.05, 0.7), ('Gaine épithéliale externe', '#d98c98', 1.7, 1.2), ('Gaine épithéliale interne', '#c46a86', 1.35, 1.7),
           ('Cuticule', '#a0734f', 1.0, 2.2), ('Cortex', '#6e4b33', 0.85, 2.7), ('Médulla', '#2f2018', 0.38, 3.2)]
for nom, col, r, h in couches:
    cyl = plat_(cylinder(radius=r, height=h, sections=96)); cyl.apply_translation([0, 0, h / 2 - 1.6])
    T = np.eye(4); T[:3, :3] = RT @ rot_y_to([0, 0, 1.0]).T; cyl.apply_transform(T); cyl.apply_translation(CP)
    ax = RT @ np.array([0, 1.0, 0]) if False else None
    cp.add(nom, col, cyl)
# pointes : sur la face avant de chaque anneau, du côté haut-gauche
Rm = np.eye(4); Rm[:3, :3] = RT @ rot_y_to([0, 0, 1.0]).T
for nom, col, r, h in couches:
    rr = max(r - 0.17, 0.12) if nom != 'Médulla' else 0.0
    p = np.array([-rr * 0.6, rr * 0.8, h - 1.6]); cp.anc[nom] = CP + Rm[:3, :3] @ p
cp.agrandir(1.15, CP); pieces['coupe_poil'] = cp

# ---------- Écriture ----------
meshes, parts, ancres, marks = {}, {}, {}, {}
for k, pc in pieces.items():
    vs, fs, pr = [], [], []; o = 0; nf = 0
    for nom, (col, ms) in pc.p.items():
        m = trimesh.util.concatenate(ms); v = np.asarray(m.vertices); f = np.asarray(m.faces)
        vs.append(v); fs.append(f + o); pr.append([nom, o, len(v), nf, len(f), col]); o += len(v); nf += len(f)
    meshes[k] = (np.concatenate(vs), np.concatenate(fs)); parts[k] = pr
    print(k, o, nf, file=sys.stderr)
allv = np.concatenate([m[0] for m in meshes.values()]); lo, hi = allv.min(0), allv.max(0)
center = (lo + hi) / 2; scale = float((hi - lo).max() / 2)
N = lambda p: ((np.asarray(p) - center) / scale).round(4).tolist()
out = {'center': center.round(3).tolist(), 'scale': scale, 'meshes': {}}
for k, (v, f) in meshes.items():
    q = np.round((v - center) / scale * 32767).clip(-32767, 32767).astype('<i2')
    idx = f.astype('<u2' if len(v) < 65536 else '<u4')
    e = {'pos': base64.b64encode(q.tobytes()).decode(), 'idx': base64.b64encode(idx.tobytes()).decode(), 'i32': len(v) >= 65536, 'parts': parts[k]}
    if pieces[k].anc: e['ancres'] = [[n, N(p)] for n, p in pieces[k].anc.items()]
    if pieces[k].marks: e['marks'] = [[n, N(p)] for n, p in pieces[k].marks]
    out['meshes'][k] = e
json.dump(out, open(OUT, 'w'), separators=(',', ':'))
print('total faces', sum(len(m[1]) for m in meshes.values()), 'bornes', lo.round(2), hi.round(2), file=sys.stderr)

# Points des « Légendes » (repère « mm patient » attendu par l'atlas : q = [x, -z, y])
LEG = [
    ('Tige du poil', 'poil', 'Tige du poil', A + [-1.6, 3.5, 0.45], 'd'),
    ('Pore sudoripare', 'sud_merocrine', 'Pore sudoripare', [1.45, 0.07, F - 0.25], 'g'),
    ('Crête épidermique', 'epiderme', 'Couche germinative (basale)', [6.6, eb(6.6, F) + 0.12, F], 'd'),
    ('Papille du derme', 'derme', 'Derme papillaire', [3.0, eb(3.0, F) - 0.2, F], 'd'),
    ('Capillaire en boucle', 'vaisseaux', 'Capillaires en boucle', [-1.8, eb(-1.8, F) - 0.3, F + 0.1], 'g'),
    ('Corpuscule tactile capsulé', 'meissner', None, [X_MEI, eb(X_MEI, F) - 0.5, F + 0.3], 'd'),
    ('Corpuscule tactile non capsulé', 'libres', None, [X_LIB + 0.4, -1.15, F + 0.1], 'd'),
    ('Glande sébacée', 'sebacee', None, P_SEB + NG * 1.15 + [-0.15, 0, 0.62], 'g'),
    ('Muscle arrecteur du poil', 'arrecteur', None, (Q0 + Q1) / 2 + [0.1, -0.45, 0.4], 'g'),
    ('Follicule pileux', 'poil', 'Follicule pileux', at(0.62) + [0.45, -0.1, 0.25], 'g'),
    ('Racine du poil', 'poil', 'Racine du poil', at(0.42) + [0, 0, 0.46], 'g'),
    ('Glande sudoripare mérocrine', 'sud_merocrine', 'Portion sécrétrice (peloton)', C_MER + [0.75, -0.15, 0.4], 'g'),
    ('Glande sudoripare apocrine', 'sud_apocrine', 'Portion sécrétrice (apocrine)', C_APO + [0.95, -0.2, 0.45], 'g'),
    ('Corpuscule lamelleux', 'pacini', None, C_PAC + [-0.4, 0.25, 0.72], 'g'),
    ('Nerf sensitif', 'nerf', None, [-4.5, Y_N + 0.08, F + 0.32], 'g'),
    ('Tissu adipeux', 'hypoderme', 'Tissu adipeux (lobules)', LOB_A, 'g'),
    ('Couche cornée', 'epiderme', 'Couche cornée', [9.55, -0.21, F + 0.03], 'd'),
    ('Couche claire', 'epiderme', 'Couche claire', [9.55, (Y_CL + Y_GR) / 2, F], 'd'),
    ('Couche granuleuse', 'epiderme', 'Couche granuleuse', [9.55, (Y_GR + Y_EP) / 2, F], 'd'),
    ('Couche épineuse', 'epiderme', 'Couche épineuse', [9.55, (Y_EP + eb(9.55, F) + 0.24) / 2, F + 0.03], 'd'),
    ('Couche basale (germinative)', 'epiderme', 'Couche germinative (basale)', [8.4, eb(8.4, F) + 0.12, F + 0.03], 'd'),
    ('Derme papillaire', 'derme', 'Derme papillaire', [9.6, -2.75, F], 'd'),
    ('Derme réticulaire', 'derme', 'Derme réticulaire', [9.6, -5.6, F], 'd'),
    ('Hypoderme (fascia superficiel)', 'hypoderme', 'Tissu conjonctif lâche', [9.4, -7.55, F], 'd'),
    ('Veine', 'vaisseaux', 'Veine', [9.4, yv(9.4), F + 0.3], 'd'),
    ('Artère', 'vaisseaux', 'Artère', [9.4, ya(9.4), F + 0.28], 'd'),
]
print('LEGENDE items :')
for nom, id_, part, p, cote in LEG:
    p = np.asarray(p, float)
    print(f"    [{json.dumps(nom, ensure_ascii=False)}, '{id_}', {json.dumps(part, ensure_ascii=False)}, [{p[0]:.3f}, {-p[2]:.3f}, {p[1]:.3f}], '{cote}'],")
