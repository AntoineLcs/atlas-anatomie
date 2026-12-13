"""Pavillon de l'oreille : recoupe propre au ras du crâne.
oreille.py coupait le pavillon BodyParts3D en gardant les triangles dont le centre est à x < -61 mm : le bord de la coupe
restait en dents de scie, et ces dents formaient des pointes blanches derrière le pavillon. Ici on recoupe le maillage
déjà dans data/oreille.json par un vrai plan (x = -62 mm, les triangles traversés sont recoupés), bord net.
Usage : python3 outils/pavillon_coupe.py  (puis outils/binaire.py et outils/versions.py)"""
import json, base64, os, numpy as np, trimesh
from decode import lire
F = os.path.join(os.path.dirname(__file__), '..', 'data', 'oreille.json')
d = json.load(open(F, encoding='utf-8')); c = np.array(d['center']); s = d['scale']
p = lire(F)['pavillon']
q = trimesh.intersections.slice_mesh_plane(p, plane_normal=[-1, 0, 0], plane_origin=[-62, 0, 0])
q.merge_vertices(); q.remove_unreferenced_vertices()
v = np.stack([q.vertices[:, 0], q.vertices[:, 2], -q.vertices[:, 1]], 1)   # patient -> three
pos = np.round((v - c) / s * 32767).clip(-32767, 32767).astype('<i2')
f = q.faces.astype('<u2')
d['meshes']['pavillon'].update(pos=base64.b64encode(pos.tobytes()).decode(), idx=base64.b64encode(f.tobytes()).decode(), i32=False)
json.dump(d, open(F, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('pavillon :', len(p.faces), '->', len(q.faces), 'triangles ; x max', q.vertices[:, 0].max().round(1))
