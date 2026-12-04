"""Coupe sagittale (plan x = X0) de pièces de l'atlas, dessinée comme la figure du cours (avant à droite)."""
import sys, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
sys.path.insert(0, sys.path[0]); from decode import lire
src, out, X0 = sys.argv[1], sys.argv[2], float(sys.argv[3]); keys = sys.argv[4].split(',')
M = lire(src); fig, ax = plt.subplots(figsize=(10, 9)); cols = plt.cm.tab20(np.linspace(0, 1, len(keys)))
for k, col in zip(keys, cols):
    if k not in M: print('absent', k); continue
    sec = M[k].section(plane_origin=[X0, 0, 0], plane_normal=[1, 0, 0])
    if sec is None: print('pas coupé', k); continue
    for e in sec.discrete:
        ax.plot(-e[:, 1], e[:, 2], color=col, lw=1.4)
    p = sec.vertices; ax.text(-p[:, 1].mean(), p[:, 2].mean(), k, fontsize=7, color=col)
ax.set_aspect('equal'); ax.grid(alpha=.3); ax.set_xlabel('avant ->  (-y, mm)'); ax.set_ylabel('z mm'); ax.set_title(f'{src.split("/")[-1]} x={X0}')
fig.savefig(out, dpi=80, bbox_inches='tight')
