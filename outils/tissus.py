"""Tissus (CM 2.1 et CM 2.2) : blocs de tissu schématiques construits ici, à l'échelle microscopique.
Aucune base 3D libre ne propose de tissus : chaque bloc est un modèle pédagogique, pas un scan.
Couleurs proches d'une coloration hématoxyline-éosine (noyaux violets, cytoplasme rose), avec quelques teintes
choisies pour la lisibilité (kératine, cartilage, myéline).
Usage : python3 tissus.py <sortie.json>   (même format que convert.py ; chaque partie porte sa couleur en 6e champ)"""
import sys, json, base64, numpy as np, trimesh
from trimesh.creation import box as _box, icosphere, cylinder

OUT = sys.argv[1]
C = dict(cyto='#efb2c4', noyau='#5a3d8f', mb='#b05f9f', conj='#f3d9df', kerat='#f0c477', coll='#e2808f', elast='#4e2c4a',
         mcart='#b4b0de', chondro='#efe0f4', os='#f0c4ae', ostcy='#6a4a7a', vaiss='#c0504d', sang='#c8362e', adipo='#fbeec8',
         musc='#d65a6e', claire='#f2a7b2', disque='#3f2240', neur='#c39ad3', axone='#f0d27a', myel='#f3e3b0', peri='#e79aaa',
         epi='#f6d3d9', fibro='#d58aa3', lumen='#f7e6ea', mucus='#a5c8e4', reti='#9d6fb0', moelle='#e8a27a')
rng = np.random.default_rng(7)

def bx(c, s): m = _box(extents=s); m.apply_translation(c); return m
def ell(c, r, sub=2): m = icosphere(subdivisions=sub); m.apply_scale(r); m.apply_translation(c); return m
def tube(p0, p1, r, sec=10):
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    return cylinder(radius=r, segment=[p0, p1], sections=sec)
def sweep(pts, r, sec=10, cap=True):
    pts = np.asarray(pts, float); r = np.broadcast_to(np.asarray(r, float), (len(pts),))
    V, F = [], []
    up = np.array([0, 1.0, 0])
    for i, p in enumerate(pts):
        t = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; t /= np.linalg.norm(t)
        a = up if abs(np.dot(t, up)) < 0.9 else np.array([1.0, 0, 0])
        u = np.cross(t, a); u /= np.linalg.norm(u); w = np.cross(t, u)
        for k in range(sec):
            th = 2 * np.pi * k / sec; V.append(p + r[i] * (np.cos(th) * u + np.sin(th) * w))
    for i in range(len(pts) - 1):
        for k in range(sec):
            a0, a1 = i * sec + k, i * sec + (k + 1) % sec
            F += [[a0, a1, a0 + sec], [a1, a1 + sec, a0 + sec]]
    if cap:
        n = len(V); V += [pts[0], pts[-1]]
        for k in range(sec):
            F += [[n, (k + 1) % sec, k], [n + 1, (len(pts) - 1) * sec + k, (len(pts) - 1) * sec + (k + 1) % sec]]
    return trimesh.Trimesh(np.array(V), np.array(F), process=False)
def wavy(p0, p1, amp, n=14, freq=2.0, phase=0.0):
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float); d = p1 - p0
    a = np.cross(d, [0, 1.0, 0]) if abs(d[1]) < 0.9 * np.linalg.norm(d) else np.cross(d, [1.0, 0, 0]); a /= np.linalg.norm(a)
    t = np.linspace(0, 1, n)[:, None]
    return p0 + t * d + amp * np.sin(2 * np.pi * freq * t + phase) * a
def diff(a, b): return trimesh.boolean.difference([a, b], engine='manifold')

class Bloc:
    def __init__(s): s.p = {}
    def add(s, nom, col, *ms):
        s.p.setdefault(nom, [C[col] if col in C else col, []])[1].extend(ms)
    def couper(s, cellules, lo, hi):
        """Coupe histologique : on retire un coin du bloc (boîte lo-hi) dans les cellules pour montrer les noyaux.
        Les autres pièces entièrement dans le coin sont retirées, celles à cheval restent entières (elles dépassent de la coupe)."""
        lo, hi = np.asarray(lo, float), np.asarray(hi, float); k = bx((lo + hi) / 2, hi - lo)
        for nom, (col, ms) in list(s.p.items()):
            if nom in cellules:
                m = trimesh.util.concatenate(ms)
                try: s.p[nom][1] = [diff(m, k)]
                except Exception as e: print('coupe impossible', nom, e, file=sys.stderr)
            else:
                s.p[nom][1] = [m for m in ms if not ((m.bounds[0] > lo + 0.05) & (m.bounds[1] < hi + 0.05)).all()]
        return s

def socle(b, h=0.9, col='conj', nom='Tissu conjonctif sous-jacent'):
    b.add(nom, col, bx([0, -h / 2 - 0.12, 0], [10, h, 10]))
    b.add('Membrane basale', 'mb', bx([0, -0.06, 0], [10, 0.12, 10]))

def grille(n, pas):
    xs = (np.arange(n) - (n - 1) / 2) * pas
    return [(x, z) for x in xs for z in xs]

# ---------- Épithéliums de revêtement ----------
def ep_pav():
    b = Bloc(); socle(b)
    for i, (x, z) in enumerate(grille(4, 2.5)):
        x += (i % 2) * 0.2
        b.add('Cellules pavimenteuses', 'cyto', bx([x, 0.18, z], [2.42, 0.36, 2.42]))
        b.add('Noyaux (aplatis)', 'noyau', ell([x, 0.38, z], [0.6, 0.16, 0.45]))
    return b
def ep_cub():
    b = Bloc(); socle(b)
    for x, z in grille(5, 2.0):
        b.add('Cellules cubiques', 'cyto', bx([x, 0.95, z], [1.92, 1.9, 1.92]))
        b.add('Noyaux (ronds, au centre)', 'noyau', ell([x, 0.95, z], [0.48, 0.48, 0.48]))
    return b.couper({'Cellules cubiques'}, [0, 0.0, 0], [6, 5, 6])
def ep_cyl(cils=False):
    b = Bloc(); socle(b)
    for x, z in grille(7, 1.42):
        b.add('Cellules cylindriques', 'cyto', bx([x, 2.0, z], [1.36, 4.0, 1.36]))
        b.add('Noyaux (allongés, près de la base)', 'noyau', ell([x, 1.2, z], [0.32, 0.7, 0.32]))
        for k in range(2):
            for l in range(2):
                b.add('Microvillosités', 'cyto', tube([x - 0.3 + 0.6 * k, 4.0, z - 0.3 + 0.6 * l], [x - 0.3 + 0.6 * k, 4.35, z - 0.3 + 0.6 * l], 0.09, 5))
    return b.couper({'Cellules cylindriques'}, [0, 0.0, 0], [6, 6, 6])
def ep_pluri_cyl():
    b = Bloc(); socle(b)
    for x, z in grille(6, 1.66):   # couche basale : cellules arrondies
        b.add('Cellules basales', 'cyto', ell([x, 0.75, z], [0.8, 0.72, 0.8]))
        b.add('Noyaux', 'noyau', ell([x, 0.75, z], [0.34, 0.34, 0.34], 1))
    for x, z in grille(5, 2.0):    # couche intermédiaire
        b.add('Cellules intermédiaires', 'cyto', ell([x, 2.05, z], [0.98, 0.7, 0.98]))
        b.add('Noyaux', 'noyau', ell([x, 2.05, z], [0.34, 0.3, 0.34], 1))
    for x, z in grille(7, 1.42):   # couche superficielle cylindrique
        b.add('Cellules cylindriques de surface', 'cyto', bx([x, 3.9, z], [1.36, 2.4, 1.36]))
        b.add('Noyaux', 'noyau', ell([x, 3.55, z], [0.3, 0.55, 0.3], 1))
    return b.couper({'Cellules basales', 'Cellules intermédiaires', 'Cellules cylindriques de surface'}, [0, 0.0, 0], [6, 6, 6])
def ep_pav_strat(kerat):
    b = Bloc(); socle(b)
    for x, z in grille(6, 1.66):
        b.add('Couche basale (cellules cubiques)', 'cyto', bx([x, 0.6, z], [1.6, 1.2, 1.6]))
        b.add('Noyaux', 'noyau', ell([x, 0.6, z], [0.36, 0.36, 0.36], 1))
    for j, y in enumerate([1.75, 2.75]):
        for x, z in grille(5, 2.0):
            x += 0.5 * j
            if abs(x) > 5: continue
            b.add('Couches intermédiaires (cellules polygonales)', 'cyto', ell([x, y, z], [0.98, 0.5, 0.98], 1))
            b.add('Noyaux', 'noyau', ell([x, y, z], [0.32, 0.26, 0.32], 1))
    for j, y in enumerate([3.4, 3.75]):
        for x, z in grille(4, 2.5):
            x += 0.6 * j
            if abs(x) > 4.9: continue
            b.add('Cellules de surface aplaties', 'cyto', bx([x, y, z], [2.44, 0.3, 2.44]))
            if not kerat: b.add('Noyaux', 'noyau', ell([x, y + 0.12, z], [0.5, 0.12, 0.38], 1))
    if kerat:
        for j in range(4):
            b.add('Kératine (cellules mortes sans noyau)', 'kerat', bx([0.15 * (j % 2), 4.05 + 0.2 * j, 0], [9.6, 0.16, 9.6]))
    return b.couper({'Couche basale (cellules cubiques)', 'Couches intermédiaires (cellules polygonales)', 'Cellules de surface aplaties', 'Kératine (cellules mortes sans noyau)'}, [0, 0.0, 0], [6, 6, 6])

# ---------- Glandes ----------
def acinus(b, c, R=1.5, n=9):
    for k in range(n):
        th = 2 * np.pi * k / n
        for phi in (-0.55, 0.55):
            d = np.array([np.cos(th) * np.cos(phi), np.sin(phi), np.sin(th) * np.cos(phi)])
            b.add('Cellules sécrétrices', 'cyto', ell(c + d * R, [0.78, 0.78, 0.78], 1))
            b.add('Noyaux (au pôle basal)', 'noyau', ell(c + d * (R + 0.42), [0.26, 0.26, 0.26], 1))
def gl_exo():
    b = Bloc()
    b.add('Épithélium de surface', 'cyto', bx([0, 6.6, 0], [10, 0.8, 10]))
    b.add('Tissu conjonctif', 'conj', bx([0, 0.2, 0], [10, 0.4, 10]))
    pts = [[0, 6.3, 0], [0, 4.6, 0], [0.4, 3.6, 0.2]]
    b.add('Canal excréteur', 'cyto', sweep(pts, 0.5))
    b.add('Lumière du canal (sécrétion)', 'mucus', sweep([[0, 6.95, 0], [0, 6.2, 0]], 0.25))
    for c, R in (([-1.9, 2.4, 0.8], 1.5), ([2.1, 2.2, -0.6], 1.5), ([0.4, 2.0, 2.6], 1.4)):
        c = np.array(c, float); acinus(b, c, R)
        b.add('Canal excréteur', 'cyto', tube([0.4, 3.6, 0.2], c, 0.35))
    return b.couper({'Cellules sécrétrices', 'Canal excréteur'}, [-6, 0.45, 2.3], [6, 6.1, 6])
def gl_endo():
    b = Bloc()
    b.add('Tissu conjonctif', 'conj', bx([0, 0.2, 0], [10, 0.4, 10]))
    for z in (-2.6, 0.0, 2.6):
        pts = wavy([-5, 2.3, z], [5, 2.3, z], 0.4, 16, 1.2, z)
        b.add('Capillaires sanguins', 'vaiss', sweep(pts, 0.32))
        for x in np.linspace(-4.3, 4.3, 7):
            for dy in (-0.75, 0.75):
                c = np.array([x, 2.3 + dy, z + 0.55 * np.sign(dy)])
                b.add('Cellules endocrines (en cordons)', 'cyto', ell(c, [0.62, 0.55, 0.62], 1))
                b.add('Noyaux', 'noyau', ell(c, [0.24, 0.24, 0.24], 1))
    return b.couper({'Cellules endocrines (en cordons)'}, [0, 0.45, 2.6], [6, 6, 6])

# ---------- Muscles ----------
def m_squel():
    b = Bloc()
    for i, (y, z) in enumerate([(y, z) for y in (0.9, 2.5, 4.1) for z in (-3.2, -1.6, 0, 1.6, 3.2)]):
        y += 0.8 * (i % 2) * 0 ; r = 0.72
        segs = np.linspace(-5, 5, 21)
        for k in range(20):
            b.add('Stries sombres' if k % 2 else 'Stries claires', 'musc' if k % 2 else 'claire', tube([segs[k], y, z], [segs[k + 1], y, z], r, 12))
        for k in range(3):
            x = -3.5 + 3.3 * k + 0.6 * (i % 3); th = 0.6 + 2.1 * ((i + k) % 3)
            b.add('Noyaux (nombreux, en périphérie)', 'noyau', ell([x, y + np.sin(th) * r, z + np.cos(th) * r], [0.55, 0.14, 0.14], 1))
    return b
def m_card():
    b = Bloc()
    for z in (-3.2, -1.1, 1.1, 3.2):
        for y in (1.2, 3.2):
            pts = wavy([-5, y, z], [5, y, z], 0.25, 12, 1.0, z)
            b.add('Cardiomyocytes (fibres ramifiées)', 'musc', sweep(pts, 0.62, 12))
            for x in (-3.4, 0.2, 3.6):
                i = int(np.argmin(abs(pts[:, 0] - x)))
                b.add('Noyau central (un seul)', 'noyau', ell(pts[i], [0.42, 0.22, 0.22], 1))
            for x in (-1.6, 1.9):
                i = int(np.argmin(abs(pts[:, 0] - x)))
                b.add('Disques intercalaires', 'disque', tube(pts[i] - [0.05, 0, 0], pts[i] + [0.05, 0, 0], 0.66, 12))
        b.add('Cardiomyocytes (fibres ramifiées)', 'musc', tube([-2.5, 1.2, z], [-0.7, 3.2, z], 0.45, 10), tube([2.6, 3.2, z], [4.0, 1.2, z], 0.45, 10))
    for z0, z1 in ((-3.2, -1.1), (1.1, 3.2)):
        b.add('Cardiomyocytes (fibres ramifiées)', 'musc', tube([0.9, 1.2, z0], [1.6, 1.2, z1], 0.42, 10))
    return b.couper({'Cardiomyocytes (fibres ramifiées)'}, [-6, 2.2, 1.1], [6, 6, 6])
def m_lisse():
    b = Bloc()
    for j, y in enumerate([0.8, 2.1, 3.4]):
        for i, z in enumerate(np.linspace(-4, 4, 6)):
            for x in (-2.6, 2.4):
                x += 1.3 * ((i + j) % 2)
                c = [x, y, z]; b.add('Fibres musculaires lisses (fusiformes)', 'musc', ell(c, [2.6, 0.6, 0.6]))
                b.add('Noyau central (allongé)', 'noyau', ell(c, [0.75, 0.2, 0.2], 1))
    return b.couper({'Fibres musculaires lisses (fusiformes)'}, [-6, 2.75, 0.8], [6, 6, 6])

# ---------- Tissu nerveux ----------
def neurone():
    b = Bloc(); c = np.array([-2.2, 2.6, 0])
    b.add('Corps cellulaire', 'neur', ell(c, [1.5, 1.3, 1.3], 3))
    b.add('Noyau', 'noyau', ell(c + [0.2, 0.3, 0.9], [0.55, 0.55, 0.55]))
    for k in range(6):
        th = 1.4 + k * 0.62; d = np.array([np.cos(th), np.sin(th) * 0.8, np.sin(k * 1.7) * 0.6]); d /= np.linalg.norm(d)
        p1 = c + d * 3.2; b.add('Dendrites', 'neur', tube(c + d * 1.1, p1, 0.22, 8))
        for s in (-0.5, 0.5):
            e = d + np.array([0, s, s * 0.7]); e /= np.linalg.norm(e); b.add('Dendrites', 'neur', tube(p1, p1 + e * 1.4, 0.12, 6))
    pts = wavy(c + [1.3, -0.3, 0], [5, 1.0, 0], 0.3, 14, 0.8)
    b.add('Axone', 'neur', sweep(pts, 0.2, 8))
    for k in range(3):
        a, z = 3 + 4 * k, 5 + 4 * k
        if z < len(pts): b.add('Gaine de myéline', 'myel', sweep(pts[a:z], 0.38, 10))
    for d in ([0.3, 0.5, 0.6], [0.4, -0.4, -0.5], [0.5, 0.1, -0.7]):
        d = np.array(d) / np.linalg.norm(d); b.add('Terminaisons de l’axone', 'neur', tube(pts[-1], pts[-1] + d * 0.9, 0.1, 6))
    return b
def nerf():
    b = Bloc(); ax = lambda x: np.array([x, 2.6, 0])
    b.add('Épinèvre (enveloppe du nerf)', 'epi', tube(ax(-5), ax(-0.5), 2.6, 32))
    fas = [(0, 0), (1.25, 0.6), (-1.2, 0.7), (0.3, -1.4), (-0.9, -1.1), (1.3, -0.9)]
    for i, (y, z) in enumerate(fas):
        o = np.array([0, y, z]) * 0.95; r = 0.72 if i else 0.85
        b.add('Périnèvre (autour d’un faisceau)', 'peri', tube(ax(-0.6) + o, ax(1.6) + o, r, 20))
        for k in range(7 if i else 9):
            th = 2 * np.pi * k / (7 if i else 9); q = o + np.array([0, np.cos(th), np.sin(th)]) * r * 0.55
            b.add('Fibres nerveuses (axones)', 'axone', tube(ax(1.5) + q, ax(3.6 + 0.4 * ((i + k) % 3)) + q, 0.15, 8))
        b.add('Fibres nerveuses (axones)', 'axone', tube(ax(1.5) + o, ax(4.3) + o, 0.15, 8))
    b.add('Vaisseaux de l’épinèvre', 'vaiss', tube(ax(-5) + [0, 2.0, 1.2], ax(-0.4) + [0, 2.0, 1.2], 0.22, 10))
    return b

# ---------- Tissus conjonctifs ----------
def fibroblaste(b, c, axe, l=1.4):
    axe = np.asarray(axe, float); axe /= np.linalg.norm(axe)
    m = ell([0, 0, 0], [l, 0.32, 0.32], 1)
    R = trimesh.geometry.align_vectors([1, 0, 0], axe); m.apply_transform(R); m.apply_translation(c)
    b.add('Fibroblastes', 'fibro', m); b.add('Noyaux', 'noyau', ell(c, [0.26, 0.2, 0.2], 1))
def tc_lache():
    b = Bloc(); b.add('Substance fondamentale', 'lumen', bx([0, 0.15, 0], [10, 0.3, 10]))
    for k in range(14):
        p0 = rng.uniform([-5, 0.5, -5], [5, 4.5, 5]); d = rng.normal(size=3); d /= np.linalg.norm(d)
        b.add('Fibres de collagène (peu nombreuses)', 'coll', sweep(wavy(p0 - d * 3, p0 + d * 3, 0.3, 12, 1.5, k), 0.14, 8))
    for k in range(8):
        p0 = rng.uniform([-4.5, 0.6, -4.5], [4.5, 4.2, 4.5]); d = rng.normal(size=3)
        b.add('Fibres élastiques', 'elast', sweep(wavy(p0 - d, p0 + d, 0.2, 10, 1.2, k), 0.05, 6))
    for k in range(12):
        fibroblaste(b, rng.uniform([-4.2, 0.8, -4.2], [4.2, 4.0, 4.2]), rng.normal(size=3))
    b.add('Capillaire sanguin', 'vaiss', sweep(wavy([-5, 2.4, -2], [5, 1.8, 2.5], 0.6, 16, 0.8), 0.35))
    return b
def tc_dense_irr():
    b = Bloc()
    for k in range(34):
        p0 = rng.uniform([-4, 0.6, -4], [4, 4.2, 4]); d = rng.normal(size=3); d[1] *= 0.4; d /= np.linalg.norm(d)
        b.add('Faisceaux de collagène (épais, en tous sens)', 'coll', sweep(wavy(p0 - d * 4, p0 + d * 4, 0.25, 12, 1.0, k), rng.uniform(0.32, 0.5), 10))
    for k in range(5):
        fibroblaste(b, rng.uniform([-4, 1, -4], [4, 4, 4]), rng.normal(size=3), 1.1)
    return b
def tc_dense_reg():
    b = Bloc()
    for y in (0.8, 2.0, 3.2, 4.4):
        for z in np.linspace(-4.2, 4.2, 7):
            b.add('Faisceaux de collagène (parallèles)', 'coll', sweep(wavy([-5, y, z], [5, y, z], 0.12, 16, 2.0, y + z), 0.52, 12))
    for y in (1.4, 2.6, 3.8):
        for z in np.linspace(-3.5, 3.5, 6):
            for x in (-3.2, 0.2, 3.4):
                fibroblaste(b, [x + 0.5 * (z > 0), y, z], [1, 0, 0], 1.0)
    return b
def adipeux():
    b = Bloc(); pts = []
    for y in (1.3, 3.6):
        for x, z in grille(4, 2.45):
            x += 0.6 * (y > 2) - 0.3; z += 0.6 * (y > 2) - 0.3
            if max(abs(x), abs(z)) > 4.3: continue
            c = np.array([x, y, z]); pts.append(c)
            b.add('Adipocytes (goutte de graisse)', 'adipo', ell(c, [1.22, 1.15, 1.22], 2))
            d = np.array([0.6, 0.5, 0.62]); d /= np.linalg.norm(d)
            b.add('Noyaux (repoussés en périphérie)', 'noyau', ell(c + d * 1.12, [0.42, 0.14, 0.42], 1))
    b.add('Capillaires', 'vaiss', sweep(wavy([-5, 2.45, -4.8], [5, 2.45, 4.8], 0.4, 16, 1.0), 0.18, 8))
    return b
def reticule():
    b = Bloc(); P = rng.uniform([-4.2, 0.6, -4.2], [4.2, 4.4, 4.2], (14, 3))
    for i, p in enumerate(P):
        b.add('Cellules réticulées (étoilées)', 'reti', ell(p, [0.55, 0.45, 0.55], 1)); b.add('Noyaux', 'noyau', ell(p, [0.24, 0.24, 0.24], 1))
        d = np.linalg.norm(P - p, axis=1);
        for j in np.argsort(d)[1:4]:
            if j > i: b.add('Fibres de collagène (réseau)', 'coll', tube(p, P[j], 0.09, 6))
    for k in range(26):
        c = rng.uniform([-4.5, 0.5, -4.5], [4.5, 4.5, 4.5])
        b.add('Cellules sanguines (lymphocytes)' if k % 2 else 'Globules rouges', 'noyau' if k % 2 else 'sang', ell(c, [0.42, 0.42, 0.42] if k % 2 else [0.42, 0.16, 0.42], 1))
    return b

# ---------- Cartilages et os ----------
def cartilage(kind):
    b = Bloc(); H = 4.2
    mat = bx([0, H / 2, 0], [10, H, 10])
    cells = []
    if kind == 'hyalin':
        for x, z in grille(4, 2.45):
            for y in (1.2, 3.0):
                g = rng.integers(2, 5)   # groupes isogéniques (2 à 4 cellules)
                for k in range(g): cells.append(np.array([x + 0.5 * (k % 2) - 0.25, y + 0.42 * (k // 2) - 0.2, z + 0.45]))
    elif kind == 'elastique':
        for x, z in grille(4, 2.45):
            for y in (1.1, 2.9): cells.append(np.array([x + 0.3, y, z + 0.4]))
    else:
        for z in np.linspace(-4.0, 4.0, 5):
            for x in np.linspace(-4.2, 4.2, 9): cells.append(np.array([x, 2.4 + 0.25 * np.sin(x), z]))
    # chondroplastes creusés dans la matrice, visibles sur les faces coupées
    holes = []
    for c in cells:
        r = [0.48, 0.38, 0.42] if kind != 'fibreux' else [0.36, 0.22, 0.3]
        holes.append(ell(c, np.array(r) * 1.25, 1))
        b.add('Chondrocytes (dans leurs chondroplastes)', 'chondro', ell(c, r, 1))
        b.add('Noyaux', 'noyau', ell(c, np.array(r) * 0.42, 1))
    # on coupe un coin du bloc pour montrer l'intérieur
    coin = bx([2.5, H * 0.75 + 0.01, 2.5], [5.02, H * 0.5 + 0.02, 5.02])
    mat = diff(mat, trimesh.util.concatenate([coin] + holes))
    if kind == 'fibreux':
        mat = diff(mat, bx([0, H, 0], [10.2, 1.2, 10.2]))
        for y in (0.6, 1.3, 1.95, 2.85, 3.5):
            for z in np.linspace(-4.5, 4.5, 8):
                if y > 2.1 and z > 0 and True: pass
                b.add('Faisceaux de collagène', 'coll', sweep(wavy([-5, y - 0.6 * (y > 2.5) * 0, z], [5, y, z], 0.08, 12, 2.0, z), 0.24, 8))
        b.add('Matrice (peu abondante)', 'mcart', mat)
        return b
    b.add('Matrice extracellulaire', 'mcart', mat)
    if kind == 'elastique':
        for k in range(26):
            p0 = rng.uniform([-4.8, 0.3, 5.0], [4.8, H - 0.3, 5.0]) if k % 2 else rng.uniform([-4.8, H + 0.0, -4.8], [4.8, H, 4.8])
            d = rng.normal(size=3); d[2 if k % 2 else 1] = 0; d /= np.linalg.norm(d)
            p0 = p0 + (np.array([0, 0, 0.05]) if k % 2 else np.array([0, 0.05, 0]))
            pts = wavy(p0 - d * 2, p0 + d * 2, 0.25, 10, 1.3, k); pts[:, 0] = pts[:, 0].clip(-4.9, 4.9)
            if k % 2: pts[:, 1] = pts[:, 1].clip(0.1, H - 0.1); pts[:, 2] = 5.05
            else: pts[:, 2] = pts[:, 2].clip(-4.9, 4.9); pts[:, 1] = H + 0.05
            if not (k % 2) and (pts[:, 0] > 0).any() and (pts[:, 2] > 0).any(): pts = pts[~((pts[:, 0] > 0) & (pts[:, 2] > 0))]
            if len(pts) > 2: b.add('Fibres élastiques', 'elast', sweep(pts, 0.07, 6))
    b.add('Périchondre', 'epi', bx([-2.5, H + 0.2, 0], [5, 0.4, 10]), bx([2.5, H + 0.2, -2.5], [5, 0.4, 5]))
    return b
def os_compact():
    b = Bloc(); b.add('Matrice osseuse interstitielle', 'os', bx([0, 0.6, 0], [10, 1.2, 10]))
    for (x, z) in ((-2.4, -2.2), (2.4, -2.0), (0, 2.4), (-3.4, 2.6), (3.5, 2.8)):
        for k, (r0, r1, h) in enumerate(((0.45, 0.9, 4.6), (0.9, 1.35, 4.0), (1.35, 1.8, 3.4), (1.8, 2.15, 2.8))):
            ring = diff(tube([x, 0, z], [x, h, z], r1, 32), tube([x, -0.1, z], [x, h + 0.1, z], r0, 32))
            b.add('Lamelles osseuses (ostéon)', 'os' if k % 2 == 0 else '#e8b39b', ring)
            for t in range(6 + 2 * k):
                th = 2 * np.pi * t / (6 + 2 * k) + 0.3 * k; r = (r0 + r1) / 2
                b.add('Ostéocytes', 'ostcy', ell([x + r * np.cos(th), h + 0.02, z + r * np.sin(th)], [0.16, 0.06, 0.1], 1))
        b.add('Canal central (de Havers) et vaisseaux', 'vaiss', tube([x, 0, z], [x, 5.0, z], 0.3, 12))
    return b
def os_spongieux():
    b = Bloc(); P = []
    for x in np.linspace(-4.2, 4.2, 5):
        for y in np.linspace(0.5, 4.3, 4):
            for z in np.linspace(-4.2, 4.2, 5): P.append(np.array([x, y, z]) + rng.normal(scale=0.45, size=3))
    P = np.array(P); used = set()
    for i, p in enumerate(P):
        d = np.linalg.norm(P - p, axis=1)
        for j in np.argsort(d)[1:4]:
            e = tuple(sorted((i, j)))
            if e in used or d[j] > 2.6: continue
            used.add(e); b.add('Travées osseuses', 'os', tube(p, P[j], rng.uniform(0.2, 0.34), 8))
            m = (p + P[j]) / 2; b.add('Ostéocytes', 'ostcy', ell(m + [0, 0.25, 0], [0.13, 0.08, 0.13], 1))
        b.add('Travées osseuses', 'os', ell(p, [0.38, 0.38, 0.38], 1))
    for k in range(10):
        c = rng.uniform([-4, 0.8, -4], [4, 4, 4]); b.add('Moelle osseuse (entre les travées)', 'moelle', ell(c, [0.5, 0.5, 0.5], 1))
    return b

PIECES = {   # id : fonction (l'ordre et les groupes sont dans site/tissus.js)
 'ep_pav': ep_pav, 'ep_cub': ep_cub, 'ep_cyl': ep_cyl, 'ep_pluri_cyl': ep_pluri_cyl,
 'ep_pav_ker': lambda: ep_pav_strat(True), 'ep_pav_nk': lambda: ep_pav_strat(False),
 'gl_exo': gl_exo, 'gl_endo': gl_endo,
 'm_squel': m_squel, 'm_card': m_card, 'm_lisse': m_lisse, 'neurone': neurone, 'nerf': nerf,
 'tc_lache': tc_lache, 'tc_dense_irr': tc_dense_irr, 'tc_dense_reg': tc_dense_reg, 'adipeux': adipeux, 'reticule': reticule,
 'cart_hyalin': lambda: cartilage('hyalin'), 'cart_elast': lambda: cartilage('elastique'), 'cart_fibreux': lambda: cartilage('fibreux'),
 'os_compact': os_compact, 'os_spongieux': os_spongieux,
}
RANGS = [['ep_pav', 'ep_cub', 'ep_cyl', 'ep_pluri_cyl', 'ep_pav_ker', 'ep_pav_nk'], ['gl_exo', 'gl_endo', 'm_squel', 'm_card', 'm_lisse'],
         ['neurone', 'nerf', 'tc_lache', 'tc_dense_irr', 'tc_dense_reg', 'adipeux'], ['reticule', 'cart_hyalin', 'cart_elast', 'cart_fibreux', 'os_compact', 'os_spongieux']]
meshes = {}; parts = {}
PAS_X, PAS_Y = 14.0, 13.0
for r, rang in enumerate(RANGS):
    for c, k in enumerate(rang):
        off = np.array([(c - (len(rang) - 1) / 2) * PAS_X, -r * PAS_Y, 0])
        bl = PIECES[k](); vs, fs = [], []; pr = []; o = 0; nf = 0
        for nom, (col, ms) in bl.p.items():
            m = trimesh.util.concatenate(ms); v = np.asarray(m.vertices) + off; f = np.asarray(m.faces)
            vs.append(v); fs.append(f + o); pr.append([nom, o, len(v), nf, len(f), col]); o += len(v); nf += len(f)
        meshes[k] = (np.concatenate(vs), np.concatenate(fs)); parts[k] = pr
        print(k, o, nf, file=sys.stderr)
allv = np.concatenate([m[0] for m in meshes.values()]); lo, hi = allv.min(0), allv.max(0)
center = (lo + hi) / 2; scale = float((hi - lo).max() / 2)
out = {'center': center.round(3).tolist(), 'scale': scale, 'meshes': {}}
for k, (v, f) in meshes.items():
    q = np.round((v - center) / scale * 32767).clip(-32767, 32767).astype('<i2')
    idx = f.astype('<u2' if len(v) < 65536 else '<u4')
    out['meshes'][k] = {'pos': base64.b64encode(q.tobytes()).decode(), 'idx': base64.b64encode(idx.tobytes()).decode(), 'i32': len(v) >= 65536, 'parts': parts[k]}
json.dump(out, open(OUT, 'w'), separators=(',', ':'))
print('total faces', sum(len(m[1]) for m in meshes.values()), file=sys.stderr)
