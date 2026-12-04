"""Relit un data/<section>.json de l'atlas et rend les maillages en coordonnées patient (mm)."""
import json, base64, numpy as np, trimesh
def lire(path):
    d = json.load(open(path)); c = np.array(d['center']); s = d['scale']; out = {}
    for k, m in d['meshes'].items():
        q = np.frombuffer(base64.b64decode(m['pos']), '<i2').reshape(-1, 3).astype(float) / 32767 * s + c
        f = np.frombuffer(base64.b64decode(m['idx']), '<u4' if m['i32'] else '<u2').reshape(-1, 3)
        v = np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1)   # three (x, y haut, z avant) -> patient (x, y arrière, z haut)
        out[k] = trimesh.Trimesh(v, f, process=False)
    return out
