"""Lymphatique : ajoute un squelette en repère (transparent, affiché d'emblée) pour situer les nœuds dans le corps.
On reprend le squelette repère de data/articulations.json (BodyParts3D, CC BY-SA 2.1 JP), coupé par deux plans aux
limites que data/lymphatique.json peut coder (son centre et son échelle ne changent pas), puis allégé.
Usage : python3 outils/lymph_squelette.py  (puis outils/binaire.py et outils/versions.py)"""
import json, base64, os, numpy as np, trimesh
from decode import lire
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
F = os.path.join(D, 'lymphatique.json')
d = json.load(open(F, encoding='utf-8')); c = np.array(d['center']); s = d['scale']
sq = lire(os.path.join(D, 'articulations.json'))['squelette']
# limites codables en hauteur (three y = patient z) : centre ± échelle, avec une petite marge
bas, haut = c[1] - s * 0.995, c[1] + s * 0.995
sq = trimesh.intersections.slice_mesh_plane(sq, plane_normal=[0, 0, 1], plane_origin=[0, 0, bas])
sq = trimesh.intersections.slice_mesh_plane(sq, plane_normal=[0, 0, -1], plane_origin=[0, 0, haut])
sq.merge_vertices()
n0 = len(sq.faces)
sq = sq.simplify_quadric_decimation(face_count=22000)
v = np.stack([sq.vertices[:, 0], sq.vertices[:, 2], -sq.vertices[:, 1]], 1)   # patient -> three
assert (np.abs(v - c) <= s).all(), 'le squelette sort de la zone codable'
pos = np.round((v - c) / s * 32767).clip(-32767, 32767).astype('<i2')
d['meshes']['squelette'] = {'pos': base64.b64encode(pos.tobytes()).decode(), 'idx': base64.b64encode(sq.faces.astype('<u2' if len(v) < 65536 else '<u4').tobytes()).decode(), 'i32': len(v) >= 65536}
json.dump(d, open(F, 'w', encoding='utf-8'), separators=(',', ':'))
print('squelette repère :', n0, '->', len(sq.faces), 'triangles,', len(v), 'sommets')
