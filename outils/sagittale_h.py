"""Légendes de la coupe sagittale de l'homme (CM 11, diapo 37) dans la section Reproducteur.

1. Découpe l'ampoule du conduit déférent dans data/reproducteur.json (même règle que ZONES_ID de convert.py,
   pour ne pas devoir refaire tout le JSON à partir des STL de BodyParts3D). Sans effet si c'est déjà fait.
2. Choisit la pointe de chaque flèche : vue de droite (comme la diapo, l'avant à droite), image de profondeur
   des pièces opaques ; pour chaque terme, le pixel de sa pièce le plus loin des bords de ce qui en est visible.
   Écrit la liste à coller dans LEGENDE (reproducteur.js), en mm patient.

Usage : python3 outils/sagittale_h.py data/reproducteur.json
"""
import sys, json, base64
import numpy as np
from scipy import ndimage

PATH = sys.argv[1]
d = json.load(open(PATH, encoding='utf-8')); C = np.array(d['center']); S = d['scale']

def lire(m):
    q = np.frombuffer(base64.b64decode(m['pos']), '<i2').reshape(-1, 3)
    f = np.frombuffer(base64.b64decode(m['idx']), '<u4' if m['i32'] else '<u2').reshape(-1, 3)
    return q, f

# ---------------------------------------------------------------- 1. ampoule du conduit déférent
m = d['meshes']['deferents']
if len(m['parts']) == 2:
    q, f = lire(m)
    v = q / 32767 * S + C; v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)   # three -> patient (x gauche, y arrière, z haut)
    nq, nf, parts = [], [], []; off = nfc = 0
    for nom, v0, nv, f0, nfa in m['parts']:
        ff = f[f0:f0 + nfa]; c = v[ff].mean(1)
        amp = (np.abs(c[:, 0]) < 24) & (c[:, 2] < 826) & (c[:, 1] > -75)
        cote = nom.split()[-1]
        for k, sel in ((f'Conduit déférent {cote}', ~amp), (f'Ampoule du conduit déférent {cote}', amp)):
            g = ff[sel]; u, inv = np.unique(g.ravel(), return_inverse=True)
            nq.append(q[u]); nf.append(inv.reshape(-1, 3) + off)
            parts.append([k, off, len(u), nfc, len(g)]); off += len(u); nfc += len(g)
    q2 = np.concatenate(nq).astype('<i2'); f2 = np.concatenate(nf)
    m['pos'] = base64.b64encode(q2.tobytes()).decode()
    m['i32'] = len(q2) >= 65536
    m['idx'] = base64.b64encode(f2.astype('<u4' if m['i32'] else '<u2').tobytes()).decode()
    m['parts'] = parts; m['zones'] = True
    json.dump(d, open(PATH, 'w', encoding='utf-8'), separators=(',', ':'))
    print('ampoule découpée :', [(p[0], p[4]) for p in parts], file=sys.stderr)

# pointes des flèches quand on clique « Conduits déférents » (vue de face) : le sommet le plus proche du centre de la boîte
# tombait au milieu du bassin, loin du conduit. Mêmes points que ANCRES['deferents'] de convert.py.
ANC_DEF = [('Conduit déférent droit', [-36.8, -153.05, 809.43]), ('Ampoule du conduit déférent droit', [-12.3, -60.54, 812.23]),
           ('Conduit déférent gauche', [34.52, -152.98, 808.03]), ('Ampoule du conduit déférent gauche', [10.1, -60.78, 812.93])]
m['ancres'] = [[n, [round(float(x), 4) for x in (np.array([p[0], p[2], -p[1]]) - C) / S]] for n, p in ANC_DEF]
json.dump(d, open(PATH, 'w', encoding='utf-8'), separators=(',', ':'))

# ---------------------------------------------------------------- 2. pointes des flèches
def pieces(k):
    q, f = lire(d['meshes'][k]); v = q / 32767 * S + C; v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
    return v, f, d['meshes'][k].get('parts')

# pièces qui cachent (opaques en mode légende) ; prostate et corps spongieux deviennent translucides pour voir
# les conduits éjaculateurs et l'urètre spongieux, comme dans la coupe
OPAQUES = ['testicules', 'epididymes', 'deferents', 'vesicules', 'ejaculateurs', 'uretre', 'caverneux', 'bulbo', 'gland']
R = 0.4   # mm par pixel
lo = np.array([-230.0, 680.0]); W, H = int(200 / R), int(200 / R)   # plan (y, z)
zbuf = np.full((H, W), np.inf); lab = np.full((H, W), -1)
etiq = []
def raster(v, f, num):
    # vue de droite : la caméra est du côté x négatif, le plus proche = le plus petit x
    P = (v[:, [1, 2]] - lo) / R
    for t in f:
        a, b, c = P[t]; za, zb, zc = v[t, 0]
        x0, x1 = int(max(0, np.floor(min(a[0], b[0], c[0])))), int(min(W - 1, np.ceil(max(a[0], b[0], c[0]))))
        y0, y1 = int(max(0, np.floor(min(a[1], b[1], c[1])))), int(min(H - 1, np.ceil(max(a[1], b[1], c[1]))))
        if x1 < x0 or y1 < y0: continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9: continue
        l1 = ((b[1] - c[1]) * (xs - c[0]) + (c[0] - b[0]) * (ys - c[1])) / den
        l2 = ((c[1] - a[1]) * (xs - c[0]) + (a[0] - c[0]) * (ys - c[1])) / den
        l3 = 1 - l1 - l2
        ins = (l1 >= -1e-6) & (l2 >= -1e-6) & (l3 >= -1e-6)
        z = l1 * za + l2 * zb + l3 * zc
        zb_ = zbuf[y0:y1 + 1, x0:x1 + 1]; lb = lab[y0:y1 + 1, x0:x1 + 1]
        ok = ins & (z < zb_)
        zb_[ok] = z[ok]; lb[ok] = num

for k in OPAQUES + ['prostate', 'spongieux', 'prepuce']:
    v, f, parts = pieces(k)
    for nom, v0, nv, f0, nfa in parts or [[k, 0, len(v), 0, len(f)]]:
        etiq.append((k, nom)); raster(v, f[f0:f0 + nfa], len(etiq) - 1) if k in OPAQUES else None
lab_op = lab.copy(); z_op = zbuf.copy()

def pointe(k, nom, filtre=None, seule=False):
    """Point visible de la pièce (seule = ignore ce qui la cache : pièce translucide ou dans une translucide)."""
    v, f, parts = pieces(k)
    p = next(p for p in (parts or [[nom, 0, len(v), 0, len(f)]]) if p[0] == nom)
    global zbuf, lab
    if seule or k not in OPAQUES: zbuf = np.full((H, W), np.inf) if seule else z_op.copy(); lab = np.full((H, W), -1) if seule else lab_op.copy()
    else: zbuf = z_op.copy(); lab = lab_op.copy()
    if seule or k not in OPAQUES: raster(v, f[p[3]:p[3] + p[4]], 999)
    num = 999 if (seule or k not in OPAQUES) else etiq.index((k, nom))
    msk = lab == num
    if filtre is not None:
        ys, xs = np.mgrid[0:H, 0:W]; Y = lo[0] + (xs + 0.5) * R; Z = lo[1] + (ys + 0.5) * R
        msk &= filtre(Y, Z)
    if not msk.any(): return None
    dt = ndimage.distance_transform_edt(np.pad(msk, 1))[1:-1, 1:-1]
    iy, ix = np.unravel_index(np.argmax(dt), dt.shape)
    return [round(float(zbuf[iy, ix]), 2), round(float(lo[0] + (ix + 0.5) * R), 2), round(float(lo[1] + (iy + 0.5) * R), 2)]

v, _, _ = pieces('gland'); ostium = v[np.argmin(v[:, 2])].round(2).tolist()
LISTE = [
    ('Vésicule séminale', 'vesicules', 'Vésicule séminale droite', None, False),
    ('Ampoule du conduit déférent', 'deferents', 'Ampoule du conduit déférent droit', None, False),
    ('Conduit éjaculateur', 'ejaculateurs', 'ejaculateurs', None, True),
    ('Épididyme', 'epididymes', 'Épididyme droit', None, False),
    ('Testicule', 'testicules', 'Testicule · côté droit', None, False),
    ('Conduit déférent', 'deferents', 'Conduit déférent droit', lambda Y, Z: Z > 830, False),
    ('Prostate', 'prostate', 'prostate', None, False),
    ('Corps caverneux', 'caverneux', 'caverneux', lambda Y, Z: Y > -150, False),
    ('Partie spongieuse de l’urètre', 'uretre', 'Partie spongieuse', lambda Y, Z: Z > 735, True),
    ('Pénis', 'caverneux', 'caverneux', lambda Y, Z: (Y < -160), False),
    ('Corps spongieux du pénis', 'spongieux', 'Corps spongieux du pénis', None, False),
    ('Couronne du gland', 'gland', 'Couronne du gland', None, False),
    ('Gland du pénis', 'gland', 'Gland du pénis', None, False),
    ('Prépuce', 'prepuce', 'prepuce', None, False),
]
out = []
for lbl, k, nom, fil, seule in LISTE:
    p = pointe(k, nom, fil, seule)
    print(lbl, k, nom, p, file=sys.stderr)
    out.append([lbl, k, nom if nom != k else None, p])
out.append(['Ostium externe de l’urètre', 'gland', None, ostium])
print(json.dumps(out, ensure_ascii=False))
