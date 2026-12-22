"""Boîte à outils de sculpture des organes dessinés pour l'atlas (ceux qui n'existent dans aucune base 3D libre).
Utilisée par realiste_femme.py, realiste_homme.py et realiste_rein.py.

Principe : chaque forme est un champ de distances (négatif dedans, positif dehors, en mm) calculé sur une grille. On fond les
formes entre elles (`union`), on creuse, on plisse avec du bruit, puis on en tire une surface lisse (marching cubes) qu'on
allège. Les tuyaux longs sont des tubes balayés (`boyau`), dont le rayon peut varier sur la longueur et autour.

Repère : celui de l'atlas, en mm : x vers la gauche du patient, y vers le haut, z vers l'avant.
`Piece` rassemble les parties d'un organe et les écrit dans data/<section>.json (mêmes noms de parties qu'avant), avec
`teinte` et `matiere` (voir matiere.js) et des pointes de flèches calculées sur la partie visible de face."""
import base64, json, os
import numpy as np, trimesh, fast_simplification as fs
from scipy import ndimage
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def lisse01(a, b, x): t = np.clip((np.asarray(x) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ------------------------------------------------------------------ bruit
def bruit(P, taille, graine=0):
    """Bruit de Perlin lissé, entre -1 et 1 environ ; `taille` (mm, ou 3 valeurs) = grosseur des bosses."""
    P = np.asarray(P, np.float32) / np.asarray(taille, np.float32) + 17.3 * (graine + 1)
    i = np.floor(P).astype(np.int64); f = (P - i).astype(np.float32); u = f * f * f * (f * (f * 6 - 15) + 10)
    s = np.zeros(P.shape[:-1], np.float32)
    for c in range(8):
        d = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); q = i + d
        h = (q[..., 0] * 374761393 + q[..., 1] * 668265263 + q[..., 2] * 2147483647 + graine * 974711) & 0xffffffff
        h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; h ^= h >> 16
        a = (h & 0xffff) / 65535 * 2 * np.pi; z = (h >> 16) / 65535 * 2 - 1; r = np.sqrt(1 - z * z)
        g = np.stack([r * np.cos(a), r * np.sin(a), z], -1).astype(np.float32)
        w = np.prod(np.where(d, u, 1 - u), -1)
        s += w * (g * (f - d)).sum(-1)
    return s * 1.6


def fbm(P, taille, n=3, graine=0):
    t = np.asarray(taille, float); return sum(bruit(P, t / 2 ** k, graine + k) / 2 ** k for k in range(n)) / 1.6


def crete(P, taille, graine=0):   # filets fins (vaisseaux, plis) : 1 sur la crête, 0 ailleurs
    return np.clip(1 - np.abs(bruit(P, taille, graine)) * 5, 0, 1)


# ------------------------------------------------------------------ grille et champs
class Grille:
    def __init__(self, lo, hi, p):
        self.lo = np.asarray(lo, float); self.p = p
        ax = [np.arange(a, b + p, p, dtype=np.float32) for a, b in zip(lo, hi)]
        self.X = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
        self.x, self.y, self.z = self.X[..., 0], self.X[..., 1], self.X[..., 2]

    def ell(self, c, r):   # ellipsoïde : distance approchée, exacte près de la surface
        d = self.X - np.asarray(c, np.float32); r = np.asarray(r, np.float32)
        k0 = np.linalg.norm(d / r, axis=-1); k1 = np.linalg.norm(d / r ** 2, axis=-1) + 1e-6
        return k0 * (k0 - 1) / k1

    def chemin(self, pts, r, max_d=None):   # tuyau le long de pts (rayon par point)
        pts = np.asarray(pts, float); r = np.broadcast_to(np.asarray(r, float), (len(pts),))
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
        n = max(2, int(L[-1] / (self.p * 0.5))); s = np.linspace(0, L[-1], n)
        P = np.stack([np.interp(s, L, pts[:, a]) for a in range(3)], 1); R = np.interp(s, L, r)
        lim = max_d or R.max() + 4 * self.p + 3
        out = np.full(self.x.shape, lim, np.float32)
        a = np.maximum(((P.min(0) - lim - self.lo) / self.p).astype(int), 0); b = ((P.max(0) + lim - self.lo) / self.p).astype(int) + 2
        sl = tuple(slice(i, j) for i, j in zip(a, np.maximum(b, a)))
        sub = self.X[sl]
        if sub.size:
            d, k = cKDTree(P).query(sub.reshape(-1, 3), workers=4)
            out[sl] = np.minimum(lim, (d - R[k]).reshape(sub.shape[:3]))
        return out

    def plisser(self, d, amp, f):   # déplace la surface de amp(mm) x f(P), calculé seulement près d'elle
        m = np.abs(d) < 2.5 * amp + 2 * self.p; out = d.copy(); out[m] = d[m] - amp * f(self.X[m]); return out

    def surface(self, d, faces=None, lissage=0):
        d = np.pad(d, 1, constant_values=float(max(1.0, self.p * 2)))
        if lissage: d = ndimage.gaussian_filter(d, lissage)
        v, f, _, _ = marching_cubes(d, 0, spacing=(self.p,) * 3)
        v = v + self.lo - self.p
        return alleger(v, f, faces)


def union(*ds, k=0.0):
    out = ds[0]
    for d in ds[1:]:
        if k: h = np.clip(0.5 + 0.5 * (d - out) / k, 0, 1); out = d + (out - d) * h - k * h * (1 - h)
        else: out = np.minimum(out, d)
    return out
def inter(*ds, k=0.0): return -union(*[-d for d in ds], k=k)
def moins(a, b, k=0.0): return inter(a, -b, k=k)


def alleger(v, f, faces=None):
    m = trimesh.Trimesh(v, f, process=False)
    if m.volume < 0: f = f[:, ::-1]
    v = np.asarray(v, np.float32); f = np.asarray(f, np.int32)
    if faces and len(f) > faces: v, f = fs.simplify(v, f, target_reduction=1 - faces / len(f), agg=3)
    if faces and len(f) > 1.3 * faces: v, f = fs.simplify(v, f, target_reduction=1 - faces / len(f), agg=8)   # parois minces : il faut insister
    m = trimesh.Trimesh(v, f, process=True); m.update_faces(m.nondegenerate_faces()); m.remove_unreferenced_vertices()
    return np.asarray(m.vertices, float), np.asarray(m.faces, int)


# ------------------------------------------------------------------ courbes et tuyaux
def spline(ctrl, n=12):
    c = np.asarray(ctrl, float); c = np.vstack([2 * c[0] - c[1], c, 2 * c[-1] - c[-2]]); t = np.linspace(0, 1, n, endpoint=False)[:, None]
    out = [0.5 * (2 * b + (c_ - a) * t + (2 * a - 5 * b + 4 * c_ - d) * t ** 2 + (-a + 3 * b - 3 * c_ + d) * t ** 3) for a, b, c_, d in zip(c[:-3], c[1:-2], c[2:-1], c[3:])]
    return np.vstack(out + [c[-2:-1]])


def repartir(pts, pas):
    pts = np.asarray(pts, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    s = np.linspace(0, L[-1], max(3, int(L[-1] / pas) + 1)); return np.stack([np.interp(s, L, pts[:, a]) for a in range(3)], 1), s / L[-1]


def reperes(P):
    """Repère transporté le long de la courbe (sans vrille)."""
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12
    e = np.cross(T[0], [0, 0, 1.0]); e = e if np.linalg.norm(e) > 0.1 else np.cross(T[0], [1.0, 0, 0]); E = []
    for t in T: e = e - (e @ t) * t; e /= np.linalg.norm(e); E.append(e)
    E = np.array(E); return T, E, np.cross(T, E)


def boyau(ctrl, r, pas=0.8, sec=14, deform=None, aplati=1.0, brut=False, rond=(True, True)):
    """Tuyau balayé. r : rayon, liste interpolée sur la longueur ou fonction de t (0 à 1). deform(P, t, a) : ajout au rayon (mm)."""
    P, t = repartir(ctrl if brut else spline(ctrl), pas)
    R = r(t) if callable(r) else (np.interp(t, np.linspace(0, 1, len(r)), r) if np.ndim(r) else np.full(len(t), float(r)))
    if any(rond):   # bouts arrondis
        L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum()
        for b, d in [e for e, r_ in zip(((0, t * L), (-1, (1 - t) * L)), rond) if r_]: q = np.clip(d / max(R[b], 1e-6), 0, 1); R = R * np.where(q < 1, np.sqrt(np.clip(1 - (1 - q) ** 2, 0.02, 1)), 1)
    _, E, B = reperes(P); a = np.linspace(0, 2 * np.pi, sec, endpoint=False)
    D = E[:, None] * np.cos(a)[None, :, None] + B[:, None] * np.sin(a)[None, :, None] * aplati
    RR = R[:, None] * np.ones(sec)
    if deform: RR = RR + deform(P[:, None] + D * RR[..., None], np.broadcast_to(t[:, None], RR.shape), np.broadcast_to(a, RR.shape))
    v = (P[:, None] + D * RR[..., None]).reshape(-1, 3); n = len(P)
    i, j = np.meshgrid(np.arange(n - 1), np.arange(sec), indexing='ij'); q = i * sec + j; q2 = i * sec + (j + 1) % sec
    f = np.concatenate([np.stack([q, q2, q2 + sec], -1).reshape(-1, 3), np.stack([q, q2 + sec, q + sec], -1).reshape(-1, 3)])
    c0, c1 = len(v), len(v) + 1; v = np.vstack([v, P[0], P[-1]]); k = np.arange(sec); k2 = (k + 1) % sec; o = (n - 1) * sec
    f = np.vstack([f, np.stack([np.full(sec, c0), k2, k], 1), np.stack([np.full(sec, c1), o + k, o + k2], 1)])
    if trimesh.Trimesh(v, f, process=False).volume < 0: f = f[:, ::-1]
    return v, f


def boule(c, r, sub=3, deform=None):
    m = trimesh.creation.icosphere(sub, 1.0); u = m.vertices.copy()
    k = 1 + (deform(u) if deform else 0); return u * np.reshape(k, (-1, 1)) * np.asarray(r, float) + np.asarray(c, float), m.faces.copy()


def coller(*ms):
    v, f, o = [], [], 0
    for a, b in ms: v.append(a); f.append(np.asarray(b) + o); o += len(a)
    return np.vstack(v), np.vstack(f)


# ------------------------------------------------------------------ écriture
def ouvrir(section): return json.load(open(f'{RACINE}/data/{section}.json', encoding='utf-8'))
def enregistrer(section, d): json.dump(d, open(f'{RACINE}/data/{section}.json', 'w', encoding='utf-8'), separators=(',', ':'))


def lire(d, nom, partie=None):
    """Sommets (mm, repère atlas) et triangles d'une pièce du JSON."""
    m = d['meshes'][nom]; v = np.frombuffer(base64.b64decode(m['pos']), '<i2').reshape(-1, 3) / 32767 * d['scale'] + d['center']
    f = np.frombuffer(base64.b64decode(m['idx']), '<u4' if m.get('i32') else '<u2').reshape(-1, 3).astype(int)
    if partie is None: return v, f
    _, v0, nv, f0, nf, *_ = next(p for p in m['parts'] if p[0] == partie); return v[v0:v0 + nv], f[f0:f0 + nf] - v0


class Piece:
    def __init__(self, f=60, b=0.35, m=0.12): self.p = []; self.mat = {'f': f, 'b': b, 'm': m}

    def ajouter(self, nom, vf, couleur=None, teinte=None):
        """teinte(P) : -1 (sombre, sanguin) à 1 (pâle), 0 = couleur de la partie."""
        v, f = vf; t = np.zeros(len(v)) if teinte is None else np.asarray(teinte(v) if callable(teinte) else teinte, float)
        self.p.append((nom, v, f, (128 + 8 * np.round(np.clip(t, -1, 1) * 15.8)).clip(0, 255).astype(np.uint8), couleur))

    def ancres(self, pas=0.25):
        """Pointe de flèche de chaque partie : le point visible de face le plus loin du bord de sa zone visible."""
        V = np.vstack([p[1] for p in self.p]); lo = V.min(0); N = np.ceil((V.max(0) - lo)[:2] / pas).astype(int) + 3
        Z = np.full(N, -np.inf); K = np.full(N, -1)
        for k, (_, v, f, *_r) in enumerate(self.p):
            A = v[f]; n = np.maximum(1, np.ceil(np.linalg.norm(A - np.roll(A, 1, 1), axis=2).max(1) / (pas * 0.8)).astype(int))
            for m in np.unique(n):
                T = A[n == m]; i, j = np.meshgrid(np.arange(m + 1), np.arange(m + 1)); ok = i + j <= m; a, b = i[ok] / m, j[ok] / m
                Q = (T[:, None, 0] * (1 - a - b)[None, :, None] + T[:, None, 1] * a[None, :, None] + T[:, None, 2] * b[None, :, None]).reshape(-1, 3)
                q = ((Q[:, :2] - lo[:2]) / pas).round().astype(int); o = np.argsort(Q[:, 2]); q, z = q[o], Q[o, 2]
                buf = np.full(N, -np.inf); buf[q[:, 0], q[:, 1]] = z; m2 = buf > Z; Z[m2] = buf[m2]; K[m2] = k
        out = []
        for k, p in enumerate(self.p):
            D = ndimage.distance_transform_edt(K == k)
            if D.max() == 0: print('  ! invisible de face :', p[0]); continue
            i, j = np.unravel_index(D.argmax(), D.shape); out.append([p[0], np.array([lo[0] + i * pas, lo[1] + j * pas, Z[i, j]])])
        return out

    def ecrire(self, d, nom, reperes=None, ancres=False, parties=True, garder=()):
        """Remplace la pièce `nom` du JSON d. reperes : [[nom, point mm]] ; None = garder ceux d'avant."""
        ancien = d['meshes'].get(nom, {}); c, s = np.array(d['center']), d['scale']; n3 = lambda p: [round(float(x), 4) for x in (np.asarray(p) - c) / s]
        v = np.vstack([p[1] for p in self.p]); o = np.cumsum([0] + [len(p[1]) for p in self.p]); f = np.vstack([p[2] + a for p, a in zip(self.p, o)])
        g = np.cumsum([0] + [len(p[2]) for p in self.p]); q = (v - c) / s; assert np.abs(q).max() <= 1, (nom, 'sort du cadre de la section')
        i32 = len(v) >= 65536; m = {'pos': base64.b64encode((4 * np.round(q * 32767 / 4)).clip(-32764, 32764).astype('<i2').tobytes()).decode(), 'idx': base64.b64encode(f.astype('<u4' if i32 else '<u2').tobytes()).decode(), 'i32': i32}
        if parties: m['parts'] = [[p[0], int(o[k]), len(p[1]), int(g[k]), len(p[2])] + ([p[4]] if p[4] else []) for k, p in enumerate(self.p)]
        if ancres: m['ancres'] = [[a, n3(p)] for a, p in self.ancres()]
        if reperes is not None: m['marks'] = [[a, n3(p)] for a, p in reperes]
        elif 'marks' in ancien: m['marks'] = ancien['marks']
        for k in garder: m[k] = ancien[k]
        m['teinte'] = base64.b64encode(np.concatenate([p[3] for p in self.p]).tobytes()).decode(); m['matiere'] = self.mat
        d['meshes'][nom] = m; print(f'{nom} : {len(v)} sommets, {len(f)} triangles')


def patiner(d, nom, f=70, b=.25, m=.12, teinte=None, lisser=0):
    """Donne la matière « tissu » à une pièce existante sans changer sa forme (lisser : subdivisions de Loop pour un maillage à facettes)."""
    from trimesh.remesh import subdivide_loop
    M = d['meshes'][nom]; garder = [k for k in ('zones', 'ancres', 'activ', 'suit') if k in M]; P = Piece(f, b, m); v, fa = lire(d, nom); L = M.get('parts') or [[nom, 0, len(v), 0, len(fa)]]
    for nom_p, v0, nv, f0, nf, *c in L:
        vf = v[v0:v0 + nv], fa[f0:f0 + nf] - v0
        if lisser: vf = subdivide_loop(*vf, iterations=lisser)
        P.ajouter(nom_p, vf, c[0] if c else None, teinte or (lambda Q: .2 * bruit(Q, 6, 3) - .3 * crete(Q, 9, 5) ** 2))
    P.ecrire(d, nom, garder=garder, parties='parts' in M)


def cellules(P, taille, graine=0):
    """Pavage de cellules (Worley) : (distance au centre, distance au bord) de la cellule de chaque point, en fraction de `taille`."""
    P = np.asarray(P, np.float32) / taille + 11.7 * (graine + 1); i = np.floor(P).astype(np.int64); F = np.full(P.shape[:-1] + (2,), 9.0, np.float32)
    for c in np.ndindex(3, 3, 3):
        q = i + np.array(c) - 1; h = (q[..., 0] * 73856093) ^ (q[..., 1] * 19349663) ^ (q[..., 2] * 83492791) ^ (graine * 2654435); a = np.stack([((h * m) >> 9 & 0x3ff) / 1023 for m in (1274126177, 668265263, 374761393)], -1)
        d = np.linalg.norm(q + .15 + .7 * a - P, axis=-1); plus = d < F[..., 0]; F[..., 1] = np.where(plus, F[..., 0], np.minimum(F[..., 1], d)); F[..., 0] = np.where(plus, d, F[..., 0])
    return F[..., 0], F[..., 1] - F[..., 0]
