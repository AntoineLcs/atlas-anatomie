"""Appareil génital féminin schématique (absent de BodyParts3D et de Z-Anatomy, dont le modèle est masculin).
Formes simples placées dans le petit bassin BodyParts3D, entre symphyse pubienne (devant) et rectum (derrière), en mm, repère patient :
utérus antéversé-antéfléchi (corps 7,5 x 5 x 2,5 cm), col, vagin (environ 7 cm, aplati d'avant en arrière), 2 trompes (environ 10 cm)
qui coiffent les ovaires de synth_ovaires.py.
Usage : python3 synth_genital.py <dossier_stl>  -> écrit SYNuterus.stl, SYNcol.stl, SYNvagin.stl, SYNtrompe_d.stl, SYNtrompe_g.stl"""
import sys, numpy as np, trimesh
from skimage.measure import marching_cubes
OUT = sys.argv[1]
def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def field(prims, lo, hi, step=0.6):
    """prims : liste de (centre, demi-axes (a, b, c), axe principal) ; c le long de l'axe, a selon x quand c'est possible."""
    xs = [np.arange(lo[i], hi[i], step) for i in range(3)]
    P = np.stack(np.meshgrid(*xs, indexing='ij'), -1); F = np.zeros(P.shape[:3])
    for c, (a, b, l), ax in prims:
        w = unit(ax); u = unit(np.cross(w, [0, 1, 0]) if abs(w[1]) < 0.95 else [1, 0, 0]); v = np.cross(w, u)
        d = P - c
        F += np.exp(-(((d @ u) / a)**2 + ((d @ v) / b)**2 + ((d @ w) / l)**2) * 1.6)
    vv, f, _, _ = marching_cubes(F, level=np.exp(-1.6), spacing=(step,)*3)
    m = trimesh.Trimesh(vv + np.array(lo), f[:, ::-1]); trimesh.smoothing.filter_laplacian(m, iterations=3)
    return m
def tube(pts, r0, r1, n=40):
    """Tube le long d'une courbe passant par pts (spline), rayon de r0 à r1."""
    pts = np.asarray(pts, float); t = np.linspace(0, 1, len(pts)); tt = np.linspace(0, 1, n)
    cur = np.stack([np.interp(tt, t, pts[:, i]) for i in range(3)], 1)
    for _ in range(3): cur[1:-1] = (cur[:-2] + cur[1:-1] * 2 + cur[2:]) / 4   # adoucit la courbe
    prims = []
    for i in range(n - 1):
        r = r0 + (r1 - r0) * i / (n - 2); seg = cur[i + 1] - cur[i]
        prims.append(((cur[i] + cur[i + 1]) / 2, (r, r, max(np.linalg.norm(seg), r) * 0.9), seg))
    lo = cur.min(0) - r1 * 3; hi = cur.max(0) + r1 * 3
    return field(prims, lo, hi, step=0.4)
AX = unit([0, -35, 55])                               # axe col -> fond : antéversion (le fond bascule en avant, au-dessus de la vessie)
corps = field([((0, -103, 862), (25, 13, 24), AX), ((0, -112, 878), (28, 12, 14), AX)], (-45, -145, 820), (45, -70, 910))
col = field([((0, -86, 835), (13, 11, 14), AX)], (-25, -110, 810), (25, -62, 860))
vagin = field([((0, -95, 803), (13, 4.5, 33), unit([0, 22, 60]))], (-25, -125, 760), (25, -65, 850))
for m, n in ((corps, 'uterus'), (col, 'col'), (vagin, 'vagin')):
    m.export(f'{OUT}/SYN{n}.stl'); print(n, m.bounds.round(1).tolist(), len(m.faces))
for cote, s in (('d', -1), ('g', 1)):
    # corne utérine -> isthme -> ampoule qui passe au-dessus de l'ovaire -> pavillon (franges) contre son pôle supérieur
    pts = [(21 * s, -114, 886), (34 * s, -112, 893), (47 * s, -104, 902), (58 * s, -92, 900), (60 * s, -82, 892), (55 * s, -78, 884)]
    t = tube(pts, 2.2, 5.0)
    pav = field([((55 * s, -79, 887), (7, 7, 4), (0, 1, 0.3))], (40 * s - 20, -95, 870), (40 * s + 30, -65, 905)) if s > 0 else \
          field([((55 * s, -79, 887), (7, 7, 4), (0, 1, 0.3))], (-70, -95, 870), (-40, -65, 905))
    m = trimesh.util.concatenate([t, pav]); m.export(f'{OUT}/SYNtrompe_{cote}.stl'); print('trompe', cote, m.bounds.round(1).tolist(), len(m.faces))
