"""Ovaires schématiques (absents de BodyParts3D et de Z-Anatomy, dont le modèle est masculin).
Amande de 3,5 x 2 x 1 cm à grand axe vertical, avec quelques follicules en relief, posée dans la fossette ovarique :
paroi latérale du petit bassin, sous la bifurcation iliaque, entre artère iliaque externe (devant) et interne (derrière).
Usage : python3 synth_ovaires.py <dossier_stl>  -> écrit SYNovaire_d.stl et SYNovaire_g.stl"""
import sys, numpy as np, trimesh
OUT = sys.argv[1]
R = np.array([5.5, 10.0, 17.0])   # demi-axes en mm : épaisseur (transversale), largeur (antéro-post.), longueur (verticale)
rng = np.random.default_rng(4)
for cote, s in (('d', -1), ('g', 1)):
    c = np.array([50.0 * s, -91.0, 876.0])   # 2 mm en dedans et 3 mm en avant : ne touche plus l'os du bassin féminin
    m = trimesh.creation.icosphere(subdivisions=5); u = m.vertices.copy()
    bump = np.zeros(len(u))
    for _ in range(9):   # follicules : petites bosses à la surface
        d = rng.normal(size=3); d /= np.linalg.norm(d); d[2] *= 0.8; d /= np.linalg.norm(d)
        bump += rng.uniform(0.08, 0.14) * np.exp(-np.sum((u - d)**2, 1) / 0.02)
    v = u * (1 + bump)[:, None] * R
    v[:, 1] += 1.5 * (v[:, 2] / R[2])**2   # légère courbure en amande
    m = trimesh.Trimesh(v + c, m.faces)
    m.export(f'{OUT}/SYNovaire_{cote}.stl'); print(cote, m.bounds.round(1).tolist(), len(m.faces), m.is_watertight)
