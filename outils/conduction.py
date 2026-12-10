"""Système de conduction du cœur (tissu nodal, CM 7 diapos 24-25) ajouté à data/coeur.json comme pièce « conduction ».
Usage : python3 outils/conduction.py [data/coeur.json]   (à relancer après chaque `convert.py coeur`, qui réécrit le JSON)

Rien de tel dans BodyParts3D ni Z-Anatomy : tout est dessiné ici, posé sur les 4 cavités Z-Anatomy de la pièce « coeur »
(coquilles de myocarde). Comme sur la figure du cours :
  nœud sino-atrial (SA) dans la paroi de l'atrium droit, à l'abouchement de la veine cave supérieure (affleure dehors) ;
  voie internodale (trait du schéma) le long de l'atrium droit jusqu'au
  nœud atrio-ventriculaire (AV), dans le bas du septum interatrial, au-dessus de la valve tricuspide ;
  faisceau de His : traverse le plancher fibreux et longe le haut du septum interventriculaire, puis se divise en
  branches droite (face droite du septum, puis bande modératrice vers la paroi libre du VD) et gauche (face gauche,
  2 faisceaux en éventail) ;
  fibres de Purkinje : réseau sous l'endocarde des deux ventricules, de la pointe vers la base.
Les chemins sont placés par lancers de rayons depuis l'axe du ventricule gauche (base = milieu des valves mitrale et
aortique, pointe = sommet du VG le plus loin) : 1er impact = endocarde du VG, impact suivant sur le VD = face droite du
septum, encore suivant = paroi libre du VD.
Le JSON reçoit aussi, par sommet : « activ » (instant d'arrivée de l'influx, 0 à 0,2 s du cycle, codé sur 0-255) et
« suit » (cavité dont il suit la contraction : 0 atrium droit, 1 ventricule droit, 3 ventricule gauche), utilisés par
le bouton Battements (app.js)."""
import sys, json, base64, numpy as np, trimesh
from scipy.spatial import cKDTree

OUT = sys.argv[1] if len(sys.argv) > 1 else 'data/coeur.json'
D = json.load(open(OUT, encoding='utf-8'))
S = D['scale']; MM = 1 / S                      # 1 mm en unités du JSON

def mesh(k):
    m = D['meshes'][k]
    v = np.frombuffer(base64.b64decode(m['pos']), '<i2').reshape(-1, 3) / 32767
    f = np.frombuffer(base64.b64decode(m['idx']), '<u4' if m['i32'] else '<u2').reshape(-1, 3)
    return v, f, m

v, f, mc = mesh('coeur')
NOMS = [p[0] for p in mc['parts']]
PV = {n: v[v0:v0 + nv] for n, v0, nv, f0, nf in mc['parts']}
LV, RV, RA = PV['Ventricule gauche'], PV['Ventricule droit'], PV['Atrium droit']
TM = trimesh.Trimesh(v, f, process=False)
LAB = np.zeros(len(f), int)
for i, (n, v0, nv, f0, nf) in enumerate(mc['parts']): LAB[f0:f0 + nf] = i
iLV, iRV, iRA = NOMS.index('Ventricule gauche'), NOMS.index('Ventricule droit'), NOMS.index('Atrium droit')

mit, ao = mesh('mitrale')[0].mean(0), mesh('aortique')[0].mean(0)
B = (mit + ao) / 2                                         # base du VG
A = LV[np.linalg.norm(LV - B, axis=1).argmax()]           # pointe
L = np.linalg.norm(A - B); AX = (A - B) / L
rvc = RV.mean(0); E0 = (rvc - B) - ((rvc - B) @ AX) * AX; E0 /= np.linalg.norm(E0); E1 = np.cross(AX, E0)
# θ = 0 : vers le ventricule droit (septum) ; θ ≈ -25 : en avant ; θ ≈ +100 : en bas (face diaphragmatique)

def dirc(th):
    t = np.radians(th); return np.cos(t) * E0 + np.sin(t) * E1

def impacts(h, th):
    o, d = B + AX * h * L, dirc(th)
    loc, ir, it = TM.ray.intersects_location([o], [d], multiple_hits=True)
    if len(loc) == 0: return []
    t = (loc - o) @ d; s = np.argsort(t)
    return [(t[i], LAB[it[i]], loc[i], d) for i in s]

def endo_vg(h, th, ecart=0.7):                             # endocarde du VG, un peu dans la cavité
    for t, lab, p, d in impacts(h, th):
        if lab == iLV: return p - d * ecart * MM
    return None

def septum_vd(h, th, ecart=0.7):                           # face droite du septum, côté cavité du VD
    for t, lab, p, d in impacts(h, th):
        if lab == iRV: return p + d * ecart * MM
    return None

def paroi_vd(h, th, ecart=0.7):                            # paroi libre du VD, face interne
    rv = [(p, d) for t, lab, p, d in impacts(h, th) if lab == iRV]
    return rv[1][0] - rv[1][1] * ecart * MM if len(rv) >= 2 else None

def milieu_septum(h, th):
    a, b = endo_vg(h, th, 0), septum_vd(h, th, 0); return (a + b) / 2

def chemin(fn, hs, ths):                                    # suite de points sur une surface, trous sautés
    pts = [fn(h, t) for h, t in zip(hs, ths)]
    return np.array([p for p in pts if p is not None])

def lisse(ctrl, n=8):                                       # Catmull-Rom
    c = np.asarray(ctrl, float); c = np.vstack([c[0], c, c[-1]]); out = []
    for i in range(1, len(c) - 2):
        p0, p1, p2, p3 = c[i - 1], c[i], c[i + 1], c[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(c[-2]); return np.array(out)

def tube(pts, r, sec=10):
    pts = np.asarray(pts, float)
    keep = np.r_[True, np.linalg.norm(np.diff(pts, axis=0), axis=1) > 1e-7]; pts = pts[keep]
    rr = np.asarray(r, float)[keep] if np.ndim(r) else np.full(len(pts), float(r))
    t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
    n = np.cross(t[0], [0.3, 1, 0.2]); n /= np.linalg.norm(n); N = []
    for k in range(len(pts)):
        n = n - (n @ t[k]) * t[k]; n /= np.linalg.norm(n); N.append(n)
    N = np.array(N); Bn = np.cross(t, N)
    a = np.linspace(0, 2 * np.pi, sec, endpoint=False)
    V = (pts[:, None, :] + rr[:, None, None] * (np.cos(a)[None, :, None] * N[:, None, :] + np.sin(a)[None, :, None] * Bn[:, None, :])).reshape(-1, 3)
    F = []
    for k in range(len(pts) - 1):
        for j in range(sec):
            p, q = k * sec + j, k * sec + (j + 1) % sec
            F += [[p, q, q + sec], [p, q + sec, p + sec]]
    c0, c1 = len(V), len(V) + 1; V = np.vstack([V, pts[0], pts[-1]]); last = (len(pts) - 1) * sec
    for j in range(sec):
        F += [[c0, (j + 1) % sec, j], [c1, last + j, last + (j + 1) % sec]]
    m = trimesh.Trimesh(V, np.array(F), process=False)
    if m.volume < 0: m.invert()
    return m

def ovoide(c, axes, r, sub=3):                              # ellipsoïde : axes = 3 vecteurs unitaires, r = 3 demi-axes (mm)
    m = trimesh.creation.icosphere(sub, 1.0)
    m.vertices = c + (m.vertices * np.array(r) * MM) @ np.array(axes)
    return m

def unit(x): x = np.asarray(x, float); return x / np.linalg.norm(x)

# Chaque morceau : (partie, maillage, points de l'axe, instants d'arrivée de l'influx sur ces points, cavité suivie)
morceaux = []
def ajoute(partie, pts, r, t0, t1, suit, sec=10):
    pts = np.asarray(pts); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    ts = t0 + (t1 - t0) * s / max(s[-1], 1e-9)
    morceaux.append((partie, tube(pts, r * MM, sec), pts, ts, suit))
    return pts, ts

# ---------------------------------------------------------------- nœud sino-atrial
vcs = mesh('vcs')[0]
bas_vcs = vcs[vcs[:, 1] < vcs[:, 1].min() + 6 * MM].mean(0)          # abouchement de la VCS dans l'atrium droit
cible = bas_vcs + np.array([-14, -5, 10]) * MM                         # côté latéral et antérieur (sillon terminal)
tra = cKDTree(RA); _, i = tra.query(cible); sa_c = RA[i]
n_sa = unit(sa_c - RA.mean(0))                                         # vers le dehors
ax_sa = unit(np.array([0, -1.0, 0]) - (-n_sa[1]) * n_sa)             # grand axe vers le bas, le long de la paroi (sillon terminal)
SA = sa_c - n_sa * 0.8 * MM                                            # à moitié dans la paroi : il affleure dehors
sa_m = ovoide(SA, [ax_sa, unit(np.cross(ax_sa, n_sa)), n_sa], (7.5, 3.2, 2.6))
morceaux.append(('Nœud sino-atrial (SA)', sa_m, np.array([SA]), np.array([0.0]), iRA))

# ---------------------------------------------------------------- nœud atrio-ventriculaire
def point_atrium(h, th, rang=-1):                                      # paroi de l'atrium droit (dernier impact = face septale)
    hs = [p for t, lab, p, d in impacts(h, th) if lab == iRA]
    return hs[rang] if hs else None
contact = np.array([0.023, 0.498, 0.047])                              # zone où l'atrium droit touche le VG (septum atrio-ventriculaire)
_, i = tra.query(contact + np.array([-6, 4, -3]) * MM); av_c = RA[i]
_, j = cKDTree(LV).query(av_c)
n_av = unit(LV[j] - av_c)                                              # vers le septum
AV = av_c + n_av * 1.2 * MM
ax_av = unit(np.cross(n_av, [0, 1, 0]))
av_m = ovoide(AV, [ax_av, unit(np.cross(ax_av, n_av)), n_av], (5.0, 3.0, 2.2))

# ---------------------------------------------------------------- voie internodale (trait du schéma du cours)
ra_c = RA.mean(0)
def sur_ra(p, ecart=1.0):                                              # ramène un point sur la face interne de la paroi
    _, i = tra.query(p); q = RA[i]; return q + unit(ra_c - q) * ecart * MM
mid1 = sur_ra(SA + (AV - SA) * 0.33 + unit(ra_c - (SA + AV) / 2) * 6 * MM)
mid2 = sur_ra(SA + (AV - SA) * 0.66 + unit(ra_c - (SA + AV) / 2) * 6 * MM)
inter = lisse([SA, mid1, mid2, AV], 10)
ajoute('Voie internodale', inter, 0.55, 0.0, 0.03, iRA, 8)

morceaux.append(('Nœud atrio-ventriculaire (AV)', av_m, np.array([AV - ax_av * 5 * MM, AV + ax_av * 5 * MM]), np.array([0.03, 0.09]), iRA))
# (le nœud AV ralentit l'influx : 0,03 → 0,09 s d'un bout à l'autre)

# ---------------------------------------------------------------- faisceau de His
H_BIF, TH_BIF = 0.13, 18
bif = milieu_septum(H_BIF, TH_BIF)
crete = milieu_septum(0.04, 26)
his = lisse([AV + ax_av * 3 * MM, (AV + crete) / 2 + n_av * 1.5 * MM, crete, bif], 10)
# on part du bout du nœud le plus proche du septum
if np.linalg.norm(AV - ax_av * 3 * MM - crete) < np.linalg.norm(AV + ax_av * 3 * MM - crete):
    his = lisse([AV - ax_av * 3 * MM, (AV + crete) / 2 + n_av * 1.5 * MM, crete, bif], 10)
ajoute('Faisceau de His', his, 1.35, 0.09, 0.10, iLV)

# ---------------------------------------------------------------- branche gauche (face gauche du septum, 2 faisceaux)
def descente(fn, h0, h1, th0, th1, n=14, onde=0.0, ph=0.0):
    hs = np.linspace(h0, h1, n); ths = np.linspace(th0, th1, n) + onde * np.sin(np.linspace(0, 3, n) + ph)
    return chemin(fn, hs, ths)
g0 = endo_vg(H_BIF + 0.04, TH_BIF)
tronc_g = lisse([bif, (bif + g0) / 2, g0, endo_vg(0.24, TH_BIF + 4)], 6)
p_tronc, t_tronc = ajoute('Branche gauche', tronc_g, 1.0, 0.10, 0.107, iLV)
fasc = []
for th1, h1 in ((-55, 0.58), (100, 0.6), (30, 0.72)):                # antérieur, postérieur, septal
    c = descente(endo_vg, 0.24, h1, TH_BIF + 4, th1, 12)
    pts, ts = ajoute('Branche gauche', lisse(np.vstack([p_tronc[-1:], c[1:]]), 5), 0.8, 0.107, 0.12, iLV)
    fasc.append((pts, ts, th1, h1))

# ---------------------------------------------------------------- branche droite (face droite du septum, puis bande modératrice)
d0 = septum_vd(H_BIF + 0.04, TH_BIF + 4)
cd = descente(septum_vd, H_BIF + 0.06, 0.6, TH_BIF + 4, 12, 12)
br_d = lisse(np.vstack([[bif, (bif + d0) / 2, d0], cd]), 5)
p_brd, t_brd = ajoute('Branche droite', br_d, 0.9, 0.10, 0.12, iRV)
moder = lisse([p_brd[-1], (p_brd[-1] + paroi_vd(0.6, 0)) / 2 + AX * 2 * MM, paroi_vd(0.62, 0)], 6)   # bande modératrice
p_mod, t_mod = ajoute('Branche droite', moder, 0.9, 0.12, 0.125, iRV)

# ---------------------------------------------------------------- fibres de Purkinje (réseau sous l'endocarde)
rng = np.random.default_rng(7)
def arbre(fn, h0, th0, t0, cible_h, cible_th, prof, r, suit, n=9):
    """Une fibre de (h0, θ0) vers (cible_h, cible_θ), qui se ramifie 2 fois en rameaux plus fins."""
    hs = np.linspace(h0, cible_h, n); ths = np.linspace(th0, cible_th, n) + rng.normal(0, 3, n).cumsum() * 0.5
    ths[0] = th0
    pts = chemin(fn, hs, ths)
    if len(pts) < 3: return
    pts = lisse(pts, 3)
    p, ts = ajoute('Fibres de Purkinje', pts, r, t0, t0 + 0.008 + 0.004 * prof, suit, 6)
    if prof >= 2: return
    for k in (len(hs) // 3, 2 * len(hs) // 3):
        hk, tk = hs[k], ths[k]
        for sgn in (-1, 1):
            if rng.random() < 0.25: continue
            arbre(fn, hk, tk, ts[min(len(ts) - 1, k * 3)], hk - rng.uniform(0.08, 0.16), tk + sgn * rng.uniform(14, 26), prof + 1, r * 0.72, suit, 5)

# VG : depuis les bouts des faisceaux et la pointe, en éventail vers la base, sur tout le pourtour
for pts, ts, th1, h1 in fasc:
    for dth in (-30, 0, 30):
        arbre(endo_vg, h1, th1, ts[-1], 0.3, th1 + dth * 1.6, 0, 0.5, iLV)
for th in range(-170, 190, 40):
    arbre(endo_vg, 0.8, th, 0.125, 0.4, th + rng.uniform(-10, 10), 0, 0.5, iLV)
# VD : depuis la bande modératrice et le bas de la branche droite, paroi libre et septum
for th in (-45, -20, 10, 40, 65):
    arbre(paroi_vd, 0.66, 0 + (th - 0) * 0.3, 0.125, 0.25, th, 0, 0.5, iRV)
for th in (-10, 30):
    arbre(septum_vd, 0.6, 12, 0.12, 0.35, th, 1, 0.45, iRV)

# ---------------------------------------------------------------- assemblage
ORDRE = ['Nœud sino-atrial (SA)', 'Voie internodale', 'Nœud atrio-ventriculaire (AV)', 'Faisceau de His', 'Branche droite', 'Branche gauche', 'Fibres de Purkinje']
V, F, T, SU, parts = [], [], [], [], []
off = nf = 0
for nom in ORDRE:
    pv, pf, pt, ps = [], [], [], []
    o2 = 0
    for partie, m, axe, ts, suit in morceaux:
        if partie != nom: continue
        mv = np.asarray(m.vertices); _, k = cKDTree(axe).query(mv)
        if partie.startswith('Nœud atrio'):            # le long du grand axe du nœud : conduction lente
            s = np.clip(((mv - axe[0]) @ (axe[1] - axe[0])) / np.dot(axe[1] - axe[0], axe[1] - axe[0]), 0, 1)
            tv = ts[0] + (ts[1] - ts[0]) * s
        else: tv = ts[k]
        pv.append(mv); pf.append(np.asarray(m.faces) + o2); pt.append(tv); ps.append(np.full(len(mv), suit)); o2 += len(mv)
    pv = np.vstack(pv); pf = np.vstack(pf)
    V.append(pv); F.append(pf + off); T.append(np.concatenate(pt)); SU.append(np.concatenate(ps))
    parts.append([nom, off, len(pv), nf, len(pf)]); off += len(pv); nf += len(pf)
V = np.vstack(V); F = np.vstack(F); T = np.concatenate(T); SU = np.concatenate(SU)
# les fibres suivent le ventricule le plus proche (la branche droite : le VD, la gauche : le VG)
ven = np.vstack([RV, LV]); lab = np.r_[np.full(len(RV), iRV), np.full(len(LV), iLV)]
_, k = cKDTree(ven).query(V)
pk = parts[-1]; SU[pk[1]:pk[1] + pk[2]] = lab[k[pk[1]:pk[1] + pk[2]]]
print('conduction :', len(V), 'sommets,', len(F), 'faces ;', ', '.join(f'{p[0]} {p[2]}' for p in parts))

q = np.round(V * 32767).clip(-32767, 32767).astype('<i2')
i32 = len(V) >= 65536
def anc(p): return [round(float(x), 4) for x in p]
# pointes des flèches : un point visible de chaque partie
mid = lambda a: a[len(a) // 2]
ANCRES = [
    ['Nœud sino-atrial (SA)', anc(SA + n_sa * 2.0 * MM)],
    ['Voie internodale', anc(mid(inter))],
    ['Nœud atrio-ventriculaire (AV)', anc(AV)],
    ['Faisceau de His', anc(mid(his))],
    ['Branche droite', anc(p_brd[len(p_brd) * 2 // 3])],
    ['Branche gauche', anc(fasc[0][0][len(fasc[0][0]) // 2])],
    ['Fibres de Purkinje', anc(endo_vg(0.7, -40))],
]
D['meshes']['conduction'] = {
    'pos': base64.b64encode(q.tobytes()).decode(), 'idx': base64.b64encode(F.astype('<u4' if i32 else '<u2').tobytes()).decode(), 'i32': bool(i32),
    'parts': parts, 'ancres': ANCRES,
    'activ': base64.b64encode(np.round(np.clip(T / 0.2, 0, 1) * 255).astype('u1').tobytes()).decode(),
    'suit': base64.b64encode(SU.astype('u1').tobytes()).decode(),
}
json.dump(D, open(OUT, 'w'), separators=(',', ':'))
np.save('/tmp/conduction_pts.npy', V)
# points des Légendes (coeur.js, LEGENDE) : mêmes ancres, en mm patient
c0 = np.array(D['center'])
for nom, n in ANCRES:
    n = np.array(n) * S; print(f"    [{nom!r}, 'conduction', {nom!r}, [{n[0] + c0[0]:.1f}, {-(n[2] + c0[2]):.1f}, {n[1] + c0[1]:.1f}]],")
