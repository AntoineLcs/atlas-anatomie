"""Coupe d'axe quelconque : plan normal à x, y ou z. Usage : coupe.py json out axe valeur pieces"""
import sys, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
sys.path.insert(0, sys.path[0]); from decode import lire
src, out, ax_, val = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]); keys = sys.argv[5].split(',')
n = {'x': [1, 0, 0], 'y': [0, 1, 0], 'z': [0, 0, 1]}[ax_]; o = np.array(n) * val
uv = {'x': (lambda p: (-p[:, 1], p[:, 2])), 'y': (lambda p: (-p[:, 0], p[:, 2])), 'z': (lambda p: (-p[:, 0], -p[:, 1]))}[ax_]
lab = {'x': ('avant (-y)', 'z'), 'y': ('droite du patient (-x)', 'z'), 'z': ('droite du patient (-x)', 'avant (-y)')}[ax_]
M = lire(src); fig, ax = plt.subplots(figsize=(10, 9)); cols = plt.cm.tab20(np.linspace(0, 1, max(2, len(keys))))
for k, col in zip(keys, cols):
    if k not in M: print('absent', k); continue
    sec = M[k].section(plane_origin=o, plane_normal=n)
    if sec is None: print('pas coupé', k); continue
    for e in sec.discrete: a, b = uv(e); ax.plot(a, b, color=col, lw=1.4)
    a, b = uv(sec.vertices); ax.text(a.mean(), b.mean(), k, fontsize=7, color=col)
ax.set_aspect('equal'); ax.grid(alpha=.3); ax.set_xlabel(lab[0]); ax.set_ylabel(lab[1]); ax.set_title(f'{ax_}={val}')
fig.savefig(out, dpi=80, bbox_inches='tight')
