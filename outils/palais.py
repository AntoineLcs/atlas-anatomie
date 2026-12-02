"""Palais osseux (CM 8) : extrait des maxillaires et des os palatins de BodyParts3D la lame horizontale qui forme le toit de la bouche.
Usage : python3 palais.py <dossier STL BodyParts3D>
Écrit SYNpalais_max.stl (processus palatins des maxillaires) et SYNpalais_pal.stl (lames horizontales des os palatins).
Découpe approximative : faces dont le centre est à moins de 20 mm de la ligne médiane, entre l'arcade incisive et le bord postérieur, à hauteur du plancher nasal."""
import sys, numpy as np, trimesh
SRC = sys.argv[1]
def palais(ids, out):
    m = trimesh.util.concatenate([trimesh.load(f'{SRC}/FMA{i}.stl') for i in ids]); m.merge_vertices()
    c = m.triangles_center
    ok = (abs(c[:, 0]) < 20) & (c[:, 1] > -177) & (c[:, 1] < -135) & (c[:, 2] > 1479) & (c[:, 2] < 1496)
    p = trimesh.Trimesh(m.vertices, m.faces[ok]); p.remove_unreferenced_vertices()
    # garde les morceaux principaux (évite les miettes des alvéoles)
    cc = sorted(p.split(only_watertight=False), key=lambda q: -len(q.faces)); p = trimesh.util.concatenate([q for q in cc if len(q.faces) > 30])
    p.export(f'{SRC}/{out}.stl'); print(out, len(p.faces), p.bounds.round(1).tolist())
palais([53649, 53650], 'SYNpalais_max'); palais([53655, 53656], 'SYNpalais_pal')
