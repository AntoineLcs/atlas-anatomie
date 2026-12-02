"""Glande thyroïde et parathyroïdes schématiques (absentes de BodyParts3D).
Formes simples (ellipsoïdes fusionnés) placées autour de la trachée BodyParts3D, en mm, repère patient.
Usage : python3 synth_thyroide.py <dossier_stl>  -> écrit SYNthyroide.stl et SYNparathyroides.stl"""
import sys, numpy as np, trimesh
from skimage.measure import marching_cubes
OUT = sys.argv[1]
def blob(ells, lo, hi, step=0.6, iso=1.0, smooth=10):
    xs = [np.arange(lo[i], hi[i], step) for i in range(3)]
    X, Y, Z = np.meshgrid(*xs, indexing='ij'); F = np.zeros_like(X)
    for (c, r, tilt) in ells:
        dx, dy, dz = X - c[0], Y - c[1], Z - c[2]
        dx = dx - tilt * dz                      # lobe incliné : pôle sup. plus médial
        F += np.exp(-((dx/r[0])**2 + (dy/r[1])**2 + (dz/r[2])**2) * 1.6)
    v, f, _, _ = marching_cubes(F, level=np.exp(-1.6) * iso, spacing=(step,)*3)
    m = trimesh.Trimesh(v + np.array(lo), f[:, ::-1])
    if smooth: trimesh.smoothing.filter_taubin(m, iterations=smooth)
    return m
thy = blob([((-18, -107, 1396), (8.5, 8.5, 20), 0.22), ((17.5, -107, 1396), (8.5, 8.5, 20), -0.22),   # lobes (pôle sup. effilé)
            ((-20, -108, 1380), (11, 9.5, 11), 0), ((19.5, -108, 1380), (11, 9.5, 11), 0),                    # base des lobes, plus large
            ((-0.3, -118, 1376), (17, 5, 7.5), 0)], (-40, -132, 1355), (40, -88, 1425))                    # isthme devant la trachée
thy.export(f'{OUT}/SYNthyroide.stl')
par = blob([((x, -96.5, z), (2.6, 2, 3.4), 0) for x in (-18.5, 18) for z in (1406, 1377)], (-26, -102, 1370), (26, -91, 1413), step=0.35, smooth=0)
par.export(f'{OUT}/SYNparathyroides.stl')
print(thy.bounds.round(1).tolist(), len(thy.faces), par.bounds.round(1).tolist(), len(par.faces))
