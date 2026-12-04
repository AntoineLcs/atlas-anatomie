"""Volume commun (mm³, voxels de 1 mm) entre pièces de l'atlas : repère les organes qui se traversent."""
import sys, itertools, numpy as np
sys.path.insert(0, sys.path[0]); from decode import lire
P = 1.0; vox = {}
for src, keys in (a.split(':') for a in sys.argv[1:]):
    M = lire(src)
    for k in keys.split(','):
        m = M[k]; m.merge_vertices()
        try: g = m.voxelized(P).fill()
        except Exception as e: print('vox', k, e); continue
        pts = g.points; vox[k] = set(map(tuple, np.round(pts / P).astype(int)))
for a, b in itertools.combinations(vox, 2):
    n = len(vox[a] & vox[b])
    if n: print(f'{a:12s} x {b:12s} {n:6d} mm³  ({100 * n / min(len(vox[a]), len(vox[b])):.0f} % du plus petit)')
