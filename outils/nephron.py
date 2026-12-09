"""Néphron agrandi (CM 11, diapos 4 à 7), posé à côté du rein droit en coupe dans la section Urinaire.
Usage : python3 nephron.py <dossier_stl_bodyparts3d>
Schéma, pas à l'échelle : environ 500 fois plus grand qu'un vrai néphron. Le fond montre où il se trouve :
corpuscule et tubules contournés dans le cortex, anse de Henlé et tube collecteur dans la pyramide (médulla).
Coordonnées patient en mm : x vers la gauche, y vers l'arrière, z vers le haut."""
import sys, numpy as np, trimesh

SRC = sys.argv[1].rstrip('/')
Y = -72.0                                   # plan de la coupe frontale du rein
G = np.array([-128.0, Y, 1092.0])           # centre du glomérule

def tube(pts, r, sec=14):
    """Tube lisse balayé le long d'une ligne (repères de transport parallèle), bouts fermés."""
    pts = np.asarray(pts, float)
    keep = np.r_[True, np.linalg.norm(np.diff(pts, axis=0), axis=1) > 1e-6]; pts = pts[keep]
    rr = np.broadcast_to(np.asarray(r, float), (len(keep),))[keep] if np.ndim(r) else np.full(len(pts), float(r))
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

def lisse(ctrl, n=12):                      # spline de Catmull-Rom à travers les points de contrôle
    c = np.asarray(ctrl, float); c = np.vstack([c[0], c, c[-1]]); out = []
    for i in range(1, len(c) - 2):
        p0, p1, p2, p3 = c[i - 1], c[i], c[i + 1], c[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(c[-2]); return np.array(out)

def P(x, z, dy=0.0): return [x, Y + dy, z]

pieces = {}
# Glomérule : pelote de capillaires
rng = np.random.default_rng(3); gl = []
for k in range(7):
    a = rng.normal(size=3); a /= np.linalg.norm(a)
    b = np.cross(a, rng.normal(size=3)); b /= np.linalg.norm(b)
    t = np.linspace(0, 2 * np.pi, 24)
    gl.append(tube(G + 3.2 * (np.outer(np.cos(t), a) + np.outer(np.sin(t), b)), 1.0, 8))
pieces['glomerule'] = trimesh.util.concatenate(gl)
# Capsule glomérulaire (de Bowman) : coque ouverte vers le pôle vasculaire (à droite, côté artère interlobulaire, comme sur la
# figure « Néphron juxtamédullaire » du CM 11, diapo 5) et vers l'avant pour voir le glomérule
sph = trimesh.creation.icosphere(4, 6.6); inner = trimesh.creation.icosphere(4, 5.6)
coque = trimesh.boolean.difference([sph, inner], engine='manifold').apply_translation(G)
haut = trimesh.creation.box(extents=[10, 20, 20]).apply_translation(G + [4.2 + 5, 0, 0])
avant = trimesh.creation.box(extents=[20, 10, 20]).apply_translation(G + [0, -2.5 - 5, 0])
coque = trimesh.boolean.difference([coque, haut, avant], engine='manifold')
pieces['capsule'] = coque
# Artérioles
art_int = lisse([P(-118, 1112), P(-117, 1100), P(-118, 1085), P(-117, 1066)])
# Pôle vasculaire à droite : l'afférente arrive de l'artère interlobulaire par le haut à droite, l'efférente ressort juste
# en dessous, passe derrière le corpuscule et va vers les artérioles droites (vasa recta) le long de l'anse.
pieces['art_aff'] = tube(lisse([P(-118, 1101), P(-120, 1097), P(-123, 1094.5), G + [2.5, 0, 1.2]]), 1.5)
pieces['art_eff'] = tube(lisse([G + [2.5, 0, -1.5], P(-121.5, 1090, 0), P(-120.5, 1087, 2), P(-123, 1083.5, 3.5), P(-131, 1082, 3.5), P(-141, 1084, 3.5), P(-150, 1086, 3)]), 1.2)
# Jonction corticomédullaire (z 1062) : artère arquée, d'où monte l'artère interlobulaire ; veines interlobulaire et arquée
# juste à côté et un peu en arrière, comme sur la figure du néphron juxtamédullaire du cours.
pieces['art_arq'] = tube(lisse([P(-152, 1063.5, 3), P(-135, 1063, 3), P(-118, 1063.5, 1), P(-104, 1063, 1)]), 1.6)
pieces['art_int'] = tube(lisse([P(-118, 1112), P(-117, 1100), P(-118, 1085), P(-117.5, 1064)]), 2.0)
pieces['veine_int'] = tube(lisse([P(-113, 1110, 2), P(-112.5, 1096, 2), P(-113, 1080, 2), P(-113, 1060.5, 3)]), 1.7)
pieces['veine_arq'] = tube(lisse([P(-152, 1059.5, 4), P(-135, 1059.5, 4), P(-113, 1059.5, 3), P(-104, 1060, 3)]), 1.9)
# Capillaires péritubulaires : réseau ondulé autour des tubules du cortex
cap = []
# Artériole et veinule droites (vasa recta) : anse qui part de l'efférente et descend le long de l'anse de Henlé dans la médulla
pieces['vasa_recta'] = tube(lisse([P(-150, 1086, 3), P(-152.5, 1078, 3), P(-151, 1066, 3), P(-151, 1040, 3), P(-150, 1010, 3), P(-144, 1004, 3), P(-141, 1030, 3), P(-142, 1060, 3), P(-139, 1072, 3)]), 0.7, 8)
for z in (1086, 1076, 1068):
    cap.append(tube(lisse([P(-152, z, 2), P(-145, z + 3, 3), P(-136, z - 2, 3), P(-126, z + 2, 3), P(-118, z, 2)]), 0.6, 8))
pieces['capillaires'] = trimesh.util.concatenate(cap)
# Tubule contourné proximal : part du pôle urinaire (côté gauche du corpuscule, à l'opposé du pôle vasculaire), MONTE en
# serpentant au-dessus du corpuscule vers la capsule fibreuse, puis redescend à gauche jusqu'à la partie descendante de l'anse,
# comme sur la figure du cours (CM 11, diapo 5 : la flèche du tubule proximal pointe vers le haut).
tcp = lisse([G + [-6.0, 0, 0], P(-137.5, 1094), P(-138.5, 1100, 1), P(-133.5, 1104.5, -1), P(-128.5, 1107.5, 1), P(-133, 1111.5, -1),
             P(-140, 1110, 1), P(-145.5, 1104.5, -1), P(-142.5, 1097.5, 1), P(-147.5, 1091, -1), P(-143.5, 1083.5, 1), P(-148, 1076, -1), P(-147, 1069), P(-147, 1064)])
pieces['tcp'] = tube(tcp, 2.0)
# Anse du néphron (Henlé) : branche descendante fine, branche ascendante qui remonte (épaisse en haut)
desc = lisse([P(-147, 1064), P(-147, 1040), P(-147, 1012), P(-145, 1003)])
asc = lisse([P(-145, 1003), P(-141, 1003), P(-139, 1012), P(-139, 1040), P(-139, 1064)])
pieces['anse_desc'] = tube(desc, 1.3)
# Partie ascendante en deux segments, comme la figure du cours : segment grêle (fin, dans la médulla interne)
# puis segment large (plus épais) qui remonte de la médulla externe jusqu'au cortex.
k = int(np.argmin(np.abs(asc[:, 2] - 1036)))
pieces['anse_asc_grele'] = tube(asc[: k + 1], 1.3)
pieces['anse_asc_large'] = tube(asc[k:], 1.9)
# Tubule contourné distal : revient toucher le pôle vasculaire (macula densa) puis rejoint le tube collecteur
tcd = lisse([P(-139, 1064), P(-136, 1072, -2), P(-131, 1068, 2), P(-127, 1074, -2), P(-125, 1080.5, -2), P(-123.8, 1085.3, -2.5), P(-119.5, 1085.5, -4), P(-116, 1088, -4), P(-112, 1091, -3), P(-108, 1092)])
pieces['tcd'] = tube(tcd, 1.8)
# Tube rénal collecteur puis conduit papillaire (s'élargit vers la papille)
# Comme la figure du cours : il descend droit dans la pyramide puis s'incurve vers la papille, au milieu du bas de la pyramide.
pieces['collecteur'] = tube(lisse([P(-108, 1108), P(-108, 1092), P(-108, 1060), P(-108.5, 1032)]), 2.3)
pap = lisse([P(-108.5, 1032), P(-110, 1016), P(-117, 1002), P(-124, 995), P(-126, 990.5)])
pieces['papillaire'] = tube(pap, np.linspace(2.5, 3.4, len(pap)))
# Papille rénale (sommet arrondi de la pyramide, où s'ouvrent les conduits papillaires) et calice rénal mineur qui la coiffe
PAPC = np.array([-126.0, Y, 996.0])
pp = trimesh.creation.icosphere(3, 1.0); pp.vertices = pp.vertices * [11, 3.2, 8] + PAPC
pieces['papille'] = trimesh.boolean.difference([pp, trimesh.creation.box(extents=[40, 20, 20]).apply_translation(PAPC + [0, 0, 10])], engine='manifold')
cal = trimesh.boolean.difference([trimesh.creation.icosphere(3, 14.5), trimesh.creation.icosphere(3, 13.3)], engine='manifold').apply_translation(PAPC + [0, 0, 1])
cal = trimesh.boolean.difference([cal, trimesh.creation.box(extents=[40, 40, 30]).apply_translation(PAPC + [0, 0, 1 + 15 - 4]),
                                  trimesh.creation.box(extents=[40, 20, 40]).apply_translation(PAPC + [0, -10 - 0.5, 0])], engine='manifold')   # coupe ouverte en haut et devant
pieces['calice'] = cal
# Capsule fibreuse : fine enveloppe au-dessus du cortex (en haut de la figure)
pieces['capsule_fib'] = tube(lisse([P(-160, 1114.5, 2), P(-145, 1116, 2), P(-129, 1116.6, 2), P(-113, 1116, 2), P(-98, 1114.5, 2)]), 0.9, 10)
# Sens de l'urine : petites flèches comme sur la figure (anse : descend puis remonte ; tube collecteur : descend)
def pointe(c, d):
    k = trimesh.creation.cone(radius=1.15, height=2.8, sections=14)
    k.apply_transform(trimesh.geometry.align_vectors([0, 0, 1], d)); k.apply_translation(np.asarray(c, float) - np.asarray(d, float) * 1.4); return k
pieces['sens'] = trimesh.util.concatenate([pointe(P(-138.3, 1098, -2.6), [0, 0, 1]), pointe(P(-147, 1032, -2.4), [0, 0, -1]), pointe(P(-139, 1022, -2.4), [0, 0, 1]), pointe(P(-139, 1052, -2.6), [0, 0, 1]),
                                           pointe(P(-108, 1080, -3.0), [0, 0, -1]), pointe(P(-108, 1046, -3.0), [0, 0, -1])])

for k, m in pieces.items():
    m.export(f'{SRC}/SYNneph_{k}.stl'); print(k, len(m.faces), file=sys.stderr)

# Fond : cortex et médulla (pyramide) derrière le néphron, et trait qui relie au rein
fond = {
 'cortex': trimesh.creation.box(extents=[62, 1.2, 52]).apply_translation([-129, Y + 12, 1088]),
 'medulla': trimesh.creation.box(extents=[62, 1.2, 76]).apply_translation([-129, Y + 12, 1024]),
}
# Flèche vers le rein droit en coupe : elle passe devant la face de coupe (y < -71) et sa pointe touche la jonction
# cortex-médulla (x -85,4 à z 1062 : cortex de -91 à -85,4, puis pyramide), là où se trouve le néphron (corpuscule dans
# le cortex, anse qui plonge dans la pyramide). Avant, le trait passait derrière la face de coupe et semblait viser la capsule.
J = np.array([-85.6, Y - 1.6, 1062.0])
cone = trimesh.creation.cone(radius=1.5, height=3.2, sections=16)
cone.apply_transform(trimesh.geometry.align_vectors([0, 0, 1], [1, 0, 0])); cone.apply_translation(J - [3.2, 0, 0])
fond['lien'] = trimesh.util.concatenate([tube([[-98, Y - 1.6, 1062], J - [3.0, 0, 0]], 0.6, 10), cone])
for k, m in fond.items():
    m.export(f'{SRC}/SYNneph_fond_{k}.stl'); print('fond', k, len(m.faces), file=sys.stderr)
