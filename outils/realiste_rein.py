"""Rein droit en coupe, néphron, corpuscule rénal et barrière de filtration refaits en plus réaliste (décembre 2026),
d'après les figures du CM 11 (diapos 3 à 6).
Usage : python3 outils/realiste_rein.py, puis outils/binaire.py et outils/versions.py
Remplace dans data/urinaire.json : rein_d, uretere_d (même trajet), nephron, corpuscule, filtration. Le contour du rein est celui de BodyParts3D, gardé dans
outils/rein_contour.json. À relancer après `convert.py urinaire`, qui remettrait les anciennes formes.
Règle à garder (retours du 9 décembre 2026) : au centre du rein, seulement l'arbre blanc des calices et du bassinet, sans graisse
jaune ; l'artère et la veine rénales s'arrêtent au hile."""
import sys
from sculpture import *
U = ouvrir('urinaire'); CONTOUR = f'{RACINE}/outils/rein_contour.json'
ZC = 70.6    # face de coupe


def contour():
    """Carte de la face postérieure du rein (z le plus en arrière pour chaque x, y), tirée une seule fois de l'ancien modèle."""
    if not os.path.exists(CONTOUR):
        vs = [lire(U, 'rein_d', n) for n in ('Capsule fibreuse', 'Cortex rénal', 'Colonnes rénales', 'Pyramides rénales (médulla)', 'Sinus rénal')]; pas = .5; lo = np.array([-99.0, 1002.0]); N = (134, 206); Z = np.full(N, 99.0)
        for v, f in vs:
            A = v[f]; i, j = np.meshgrid(np.arange(13), np.arange(13)); ok = i + j <= 12; a, b = (i[ok] / 12)[None, :, None], (j[ok] / 12)[None, :, None]; Q = (A[:, None, 0] * (1 - a - b) + A[:, None, 1] * a + A[:, None, 2] * b).reshape(-1, 3); q = ((Q[:, :2] - lo) / pas).round().astype(int); np.minimum.at(Z, (q[:, 0], q[:, 1]), Q[:, 2])
        json.dump({'lo': lo.tolist(), 'pas': pas, 'z': np.round(Z, 1).tolist()}, open(CONTOUR, 'w'), separators=(',', ':'))
    d = json.load(open(CONTOUR)); return np.array(d['lo']), d['pas'], np.array(d['z'])


def rein():
    lo, pas, Z = contour(); plein = ndimage.binary_fill_holes(ndimage.binary_closing(np.pad(Z < 90, 8), iterations=5))[8:-8, 8:-8]
    s2 = (ndimage.distance_transform_edt(~plein) - ndimage.distance_transform_edt(plein)) * pas; s2 = ndimage.gaussian_filter(s2, 2.0)
    i_ = ndimage.distance_transform_edt(Z > 90, return_indices=True)[1]; Zb = ndimage.gaussian_filter(Z[tuple(i_)], 2.5)
    g = Grille((-98, 1003, 43), (-34, 1104, 72.4), .45); X = g.X; ij = lambda P: ((np.asarray(P)[..., :2] - lo) / pas)
    ech = lambda T, P: ndimage.map_coordinates(T, np.moveaxis(ij(P), -1, 0), order=1, mode='nearest')
    S2 = np.repeat(ech(s2, X[:, :, 0])[..., None], X.shape[2], 2).astype(np.float32); ZB = np.repeat(ech(Zb, X[:, :, 0])[..., None], X.shape[2], 2)
    ext = inter(S2, (ZB - g.z) * .75, k=5).astype(np.float32); ext = g.plisser(ext, .35, lambda P: bruit(P, 14, 2)); W = g.z - ZC
    # disposition : sinus en croissant ouvert vers le hile, pyramides en éventail tout autour
    CS = np.array([-57.5, 1051.0]); ang = np.radians([56, 84, 111, 138, 164, 190, 216, 242, 267]); R0 = np.array([9.5, 21.0])
    pyr = []
    for a in ang:
        u = np.array([np.cos(a), np.sin(a)]); tip = CS + u * R0; d = unit(u * [1.25, 1]); t = np.linspace(0, 60, 400); ligne = ech(s2, tip + np.outer(t, d)); L = t[np.argmax(ligne > -6.6)] if (ligne > -6.6).any() else 12; pyr.append([tip, d, max(L, 9.0), None])
    base = np.array([p + d * L for p, d, L, _ in pyr]); ec = np.linalg.norm(np.diff(base, axis=0), axis=1)
    for k, p in enumerate(pyr): p[3] = .5 * min(ec[max(k - 1, 0)], ec[min(k, len(ec) - 1)]) - 1.35
    x2 = X[..., :2]; dp = None; quel = np.zeros(W.shape, np.int8); H = np.zeros(W.shape, np.float32); LT = np.zeros(W.shape, np.float32)
    for k, (tip, d, L, hw) in enumerate(pyr):
        q = x2 - tip; h = q @ d; l = q @ np.array([-d[1], d[0]]); t = np.clip(h / L, 0, 1.2); lar = 2.0 + (hw - 2.0) * np.clip(t, 0, 1) ** .8
        e = np.maximum((np.abs(l) - lar) * .92, -h - .2); e = np.where(h < 2.2, np.maximum(e, np.sqrt((h - 2.2) ** 2 + l ** 2) - 2.35), e); e = inter(e, S2 + 6.6, k=2.0).astype(np.float32)
        if dp is None: dp = e; H = t; LT = l / lar
        else: m = e < dp; quel[m] = k; H = np.where(m, t, H); LT = np.where(m, l / lar, LT); dp = np.minimum(dp, e)
    sinus = (np.sqrt(((X[..., 0] - CS[0]) / 11.5) ** 2 + ((X[..., 1] - CS[1]) / 24.5) ** 2) - 1) * 11.5; hile = np.maximum(np.abs(X[..., 1] - 1050) - 6.5 - .35 * np.clip(X[..., 0] + 47, 0, 20), -(X[..., 0] + 58)); sinus = union(sinus, hile, k=4).astype(np.float32)
    # parties ; petits reliefs de la face de coupe : rayons des pyramides, grain du cortex
    I = lambda T, P: ndimage.map_coordinates(T, ((P - g.lo) / g.p).T, order=1, mode='nearest')
    ray = lambda k, l, h: bruit(np.stack([l * 5 + k * 3.7, h * .7, 0 * l], -1), .75, 3)
    Rg = ray(quel, LT, H); GR = bruit(X, 1.3, 8)
    pap = H < .24; mince = inter(ext + 1.15, -(sinus), k=.3)
    caps = inter(ext, -(ext + 1.05), W - .55, -(hile - .4), k=.35)
    coeur_ = ext + 1.2
    cortex = inter(coeur_, -(S2 + 6.9), W - .1 * GR - .1, -(sinus - .1), -(dp - .12), k=.3)
    colonnes = inter(coeur_, S2 + 7.0, W - .08 * GR, -(sinus - .1), -(dp - .12), k=.3)
    pyra = inter(dp, coeur_, W - .2 - .22 * Rg, (.225 - H) * 14, k=.3)
    papi = inter(dp, coeur_, W - .2 - .16 * Rg, (H - .235) * 14, k=.3)
    fond = inter(sinus + .05, ext + 1.3, W + 7.5 - .5 * bruit(X, 4, 3), -(dp - .3), k=.4)
    P = Piece(f=150, b=.3, m=.15)
    P.ajouter('Capsule fibreuse', g.surface(caps, 9000), '#ecd9cd', lambda Q: .15 * bruit(Q, 6, 3) - .6 * crete(Q, 9, 5) ** 2 * (Q[:, 2] < ZC - 1))
    ac = lambda Q: np.arctan2(Q[:, 1] - CS[1], (Q[:, 0] - CS[0]) * 1.6)
    def t_cortex(Q): r = bruit(np.stack([ac(Q) * 26, S(Q) * .12, 0 * Q[:, 0]], -1), 1.0, 5); c, _ = cellules(Q, 1.5, 3); return .35 * r + .15 * bruit(Q, 1.2, 3) - .85 * (c < .24) - .02
    S = lambda Q: I(S2, Q)
    P.ajouter('Cortex rénal', g.surface(cortex, 16000), '#d07465', t_cortex); P.ajouter('Colonnes rénales', g.surface(colonnes, 9000), '#cb6e60', lambda Q: .25 * bruit(Q, 1.2, 3) - .6 * (cellules(Q, 1.6, 4)[0] < .2))
    def t_pyr(Q):
        i = tuple(((Q - g.lo) / g.p).round().astype(int).clip(0, np.array(W.shape) - 1).T); h, l, k = I(H, Q), np.clip(I(LT, Q), -1.2, 1.2), quel[i]; return .62 * ray(k, l, h) + .1 - .45 * lisse01(.72, .95, h) + .25 * lisse01(.35, .1, h)
    P.ajouter('Pyramides rénales (médulla)', g.surface(pyra, 17000), '#a8414b', t_pyr); P.ajouter('Papilles rénales', g.surface(papi, 5000), '#b65560', t_pyr)
    # calices : coupelle blanche sur chaque papille, tige, 3 calices majeurs, bassinet, début de l'uretère
    zt = 68.6; cmi = None; tiges = []; MAJ = [(np.array([-55.0, 1066.0]), (0, 1, 2)), (np.array([-60.5, 1050.5]), (3, 4, 5)), (np.array([-55.5, 1035.5]), (6, 7, 8))]; gc = Grille((-79, 1018, 60), (-40, 1086, 76), .36)
    for k, (tip, d, L, hw) in enumerate(pyr):
        q = gc.X - np.r_[tip, zt]; h = q[..., 0] * d[0] + q[..., 1] * d[1]; l = q[..., 0] * -d[1] + q[..., 1] * d[0]; r = np.sqrt(l ** 2 + q[..., 2] ** 2); col_ = 1.15 + 2.1 * lisse01(-3.4, 1.0, h); co = np.maximum(np.maximum(r - col_, h - 1.7), -3.4 - h) * .9
        creux = np.maximum(r - (col_ - .75), -(h + 1.3)); co = moins(co, creux, k=.4).astype(np.float32); m = next(c for c, ks in MAJ if k in ks); b = tip - d * 3.0; t_ = gc.chemin(spline([np.r_[b, zt], np.r_[b * .55 + m * .45 - d * .6, zt - .2], np.r_[m, zt]], 8), np.linspace(1.15, 1.6, 17), 6); co = union(co, t_, k=1.0); cmi = co if cmi is None else union(cmi, co, k=.8)
    BA = np.array([-49.0, 1049.5, 69.6]); cma = None
    for c, _ in MAJ: m = (c + BA[:2]) / 2 + np.array([-1.2, 0]); e = gc.chemin(spline([np.r_[c, zt], np.r_[m, zt + .2], BA], 10), np.linspace(1.8, 2.6, 21), 7); cma = e if cma is None else union(cma, e, k=1.6)
    gb = Grille((-57, 1006, 60), (-28, 1062, 108), .45); pb = spline([(-53, 1050, 69.2), (-47.5, 1049, 70.6), (-42.6, 1044, 75), (-39, 1035, 85), (-36.6, 1022, 96), (-35.8, 1011, 100.6), (-35.5, 1007.5, 101.2)], 14); bas = gb.chemin(pb, np.interp(np.linspace(0, 1, len(pb)), [0, .12, .28, .45, .62, 1], [2.6, 4.7, 4.9, 3.1, 2.2, 2.1]), 10); bas = gb.plisser(bas, .22, lambda Q: bruit(Q, 3.4, 4))
    blanc = lambda Q: .1 * bruit(Q, 2.6, 3) - .28 * crete(Q, 5, 8) ** 2 - .05
    cmi = moins(cmi, cma - .1, k=.2); P.ajouter('Calices mineurs', gc.surface(gc.plisser(cmi, .14, lambda Q: bruit(Q, 1.8, 4)), 9000), '#f4ece6', blanc); P.ajouter('Calices majeurs', gc.surface(gc.plisser(cma, .14, lambda Q: bruit(Q, 2.2, 4)), 4000), '#efe5de', blanc); P.ajouter('Bassinet (pelvis rénal)', gb.surface(bas, 5000), '#ecdfd6', blanc)
    P.ajouter('Sinus rénal', g.surface(fond, 4500), '#b9a199', lambda Q: .25 * bruit(Q, 3, 3) - .15)
    # vaisseaux : courts troncs au hile, puis interlobaires dans les colonnes et arqués à la base des pyramides
    art, vei = [boyau([(-39.5, 1060.5, 75.5), (-44.5, 1058.2, 73), (-51, 1056.5, 68)], [2.7, 2.6, 1.9], .5, 18)], [boyau([(-38.8, 1043.8, 76.5), (-44, 1042.4, 74), (-51, 1041, 68)], [3.2, 3.0, 2.2], .5, 18)]
    zf = ZC + .1; rg = np.random.default_rng(2)
    for k in range(len(pyr) - 1):
        (t0, d0, L0, h0), (t1, d1, L1, h1) = pyr[k], pyr[k + 1]; n0, n1 = np.array([-d0[1], d0[0]]), np.array([d1[1], -d1[0]])
        bord = lambda f, a=0: ((t0 + d0 * L0 * f + n0 * (2 + (h0 - 2) * f ** .8)) + (t1 + d1 * L1 * f + n1 * (2 + (h1 - 2) * f ** .8))) / 2
        lat = unit(bord(.9) - bord(.4)); lat = np.array([-lat[1], lat[0]])
        for liste, sg, r in ((art, 1, .5), (vei, -1, .62)):
            c = np.array([bord(f) + lat * sg * .75 + lat * .25 * np.sin(f * 11 + k) for f in np.linspace(.32, 1.0, 9)]); liste.append(boyau(np.c_[c, np.full(len(c), zf)], [r * .8, r, r, r * .9], .6, 8))
            for (t_, d_, L_, h_, n_) in ((t0, d0, L0, h0, n0), (t1, d1, L1, h1, n1)):   # artère / veine arquée : longe la base
                a = [bord(1.0) + lat * sg * .75]
                for w in (.82, .55, .22): o = t_ + n_ * h_ * w; tt = np.linspace(0, 60, 300); li = ech(s2, o + np.outer(tt, d_)); a.append(o + d_ * (tt[np.argmax(li > -6.55)] + (.15 if sg > 0 else -.75)))
                liste.append(boyau(np.c_[np.array(a), np.full(4, zf)], [r * .7, r * .6, r * .45, r * .25], .6, 8))
    P.ajouter('Artère rénale', coller(*art), '#b8222d', lambda Q: .2 * bruit(Q, 2, 3)); P.ajouter('Veine rénale', coller(*vei), '#35579b', lambda Q: .2 * bruit(Q, 2, 3))
    # petit néphron dans la pyramide du haut
    tip, d, L, hw = pyr[1]; n = np.array([-d[1], d[0]]); kh = 5.2 / (.31 * L); q = lambda h, l, z=.45: np.r_[tip + d * L * (h if h < 1 else 1 + (h - 1) * kh) + n * l, ZC + z]; rg = np.random.default_rng(1)
    tcp = [q(1.27, 1.2), q(1.31, 2.4, .9), q(1.24, 3.4), q(1.30, 4.4, .9), q(1.21, 4.8), q(1.17, 3.4, .9), q(1.13, 4.3), q(1.06, 3.2)]; anse = [q(.9, 2.7), q(.6, 1.9), q(.42, 1.35), q(.38, .85), q(.44, .55), q(.65, .6), q(.95, .9)]; tcd = [q(1.1, 1.2, .9), q(1.16, .2), q(1.1, -.6, .9), q(1.17, -1.3)]
    P.ajouter('Néphron', coller(boule(q(1.27, .4, .6), .95, 3, lambda u: .12 * bruit(u, .45, 3)), boyau(tcp, .42, .3, 8), boyau(tcp[-1:] + anse + tcd[:1], [.4, .27, .22, .22, .3, .34], .4, 8), boyau(tcd, .36, .3, 8)), '#eda23c'); P.ajouter('Tube rénal collecteur', boyau([q(1.24, -1.35), q(1.1, -1.3), q(.95, -1.2), q(.72, -.95)], .5, .5, 10), '#d9862b'); P.ajouter('Tubule rénal droit d’une pyramide rénale', boyau([q(.72, -.95), q(.45, -.6), q(.2, -.25, .4), q(.04, 0, .3)], [.5, .55, .62], .5, 10), '#c9761f')
    P.ecrire(U, 'rein_d', ancres=True, reperes=[['Hile rénal', (-43.5, 1050.5, 74)]])
    # l'uretère du modèle rejoint le bassinet
    v, _ = lire(U, 'uretere_d'); axe = []
    for y in np.arange(1009, 812, -7.0): m = np.abs(v[:, 1] - y) < 4.5; axe += [v[m].mean(0)] if m.sum() > 3 else []
    axe[0] = np.array([-35.6, 1009, 101.0]); Q = Piece(160, .2, .1); Q.ajouter('Uretère droit', boyau(axe, lambda t: 1.95 + .3 * np.sin(t * 31) * np.sin(t * 13), 1.4, 14, lambda q, t, a: .12 * bruit(q, 3, 2)), None, lambda q: .15 * bruit(q, 4, 3) - .4 * crete(q, 7, 5) ** 2); Q.ecrire(U, 'uretere_d', parties=False)
    patiner(U, 'vessie_f', 70, .25, .1); patiner(U, 'uretre_f', 60, .25, .1)


# ------------------------------------------------------------------ aspect des tubules : cellules qui bombent, noyaux
def pave(t, a=.16): return lambda P, _t, _a: a * np.clip(cellules(P, t)[1] * 2.2, 0, 1) - a * .5
def noyaux(t, f=1.0): return lambda P: f * (.12 - .75 * (cellules(P, t)[0] < .26) - .3 * (cellules(P, t)[1] < .07))
def bagues(n, a=.1): return lambda P, t, an: a * np.sin(t * n * 2 * np.pi + .5 * np.sin(an * 2))   # muscle lisse des artérioles
sang = lambda P: .18 * bruit(P, 3, 2) - .25 * crete(P, 6, 4) ** 2


def pelote(C, V0, V1, axe, nb, Rl, Rc, r, tours, graine, res, faces):
    """Glomérule : nb lobules, chacun fait d'anses capillaires enroulées comme un fil ; renvoie aussi le champ."""
    rg = np.random.default_rng(graine); g = Grille(np.minimum(C - Rl - Rc - 3 * r - 1, np.minimum(V0, V1) - 2 * r - 1), np.maximum(C + Rl + Rc + 3 * r + 1, np.maximum(V0, V1) + 2 * r + 1), res); d = None; e1 = unit(np.cross(axe, [0, 0, 1.0])); e2 = np.cross(axe, e1); centres = []
    for k in range(nb):
        if k == nb - 1: u = -axe * .75
        else: a = 2 * np.pi * k / (nb - 1) + rg.uniform(-.15, .15); h = .28 * (-1) ** k; u = (e1 * np.cos(a) + e2 * np.sin(a)) * np.sqrt(1 - h * h) - axe * h
        c = C + u * Rl; centres.append(c); t = np.linspace(0, 1, int(46 * tours)); f = rg.uniform(.8, 1.2, 3); ph = rg.uniform(0, 6.3, 3); w = 2 * np.pi * tours * t
        B = np.stack([np.sin(w * f[0] + ph[0]), np.sin(w * f[1] * 1.31 + ph[1]), np.cos(w * f[2] * .77 + ph[2])], 1); B /= np.linalg.norm(B, axis=1)[:, None] ** .8 + 1e-6; Q = c + B * Rc * (1 + .12 * np.sin(w * 2.3))[:, None]
        pts = np.vstack([spline([V0, V0 * .6 + C * .4 + u * Rl * .25, (C + c) / 2, Q[0]], 10)[:-1], Q, spline([Q[-1], (C + c) / 2 + e2 * r * 1.6, V1 * .6 + C * .4 + u * Rl * .2, V1], 10)[1:]]); e = g.chemin(pts, r, 3 * r + 2); d = e if d is None else union(d, e, k=.15 * r)
    d = g.plisser(d, .1 * r, lambda P: bruit(P, r * 1.4, 5)); return g, d, g.surface(d, faces), centres


def corpuscule():
    P = Piece(f=150, b=.22, m=.12); C = np.array([-168.0, 1162.0, 72.0]); Re, Ri = 19.0, 17.4; pu = np.array([.8, -.6, 0]); pv = np.array([-1.0, 0, 0]); V = C + pv * 16.6
    w = lambda x, z, y=0.0: C + np.array([-z, -x, -y])                                    # points de glomerule.py (pôle vasculaire en haut) -> à l'écran
    # feuillet pariétal : épithélium plat, noyaux qui font saillie, membrane basale dehors
    g = Grille(C - 21, C + [21, 21, 6], .55); r = np.linalg.norm(g.X - C, axis=-1); ax = g.X - C; coque = np.maximum(r - Re, Ri - r); nn = lambda Q: np.clip(1 - cellules(Q, 5.2, 2)[0] / .3, 0, 1); m = np.abs(r - Ri) < 2; bos = np.zeros_like(r); bos[m] = nn(g.X[m]); coque = np.maximum(r - Re - .12 * bruit(g.X, 5, 2), Ri - .75 * bos - r)
    tv = np.sqrt(ax[..., 1] ** 2 + ax[..., 2] ** 2) - 7.0; tu = np.linalg.norm(ax - (ax @ pu)[..., None] * pu, axis=-1) - 2.75; coque = inter(coque, g.z - C[2] - 3.0 - .2 * bruit(g.X, 4, 3), -np.maximum(tv, ax[..., 0] + 5), k=.5); coque = moins(coque, np.maximum(tu, -(ax @ pu)), k=.8)
    P.ajouter('Feuillet pariétal de la capsule glomérulaire', g.surface(coque, 13000), '#ecd3a4', lambda Q: np.where(np.linalg.norm(Q - C, axis=1) < Ri + .5, .1 - .75 * (cellules(Q, 5.2, 2)[0] < .2), .1 * bruit(Q, 3, 2)))
    A0, E0 = w(-2.6, 16.1), w(2.6, 16.1); gg, dg, vf, _ = pelote(C + [.6, 0, 0], A0, E0, pv, 9, 8.0, 4.3, .95, 3.7, 11, .38, 32000)
    P.ajouter('Capillaires du glomérule (endothélium)', vf, '#c0353a', lambda Q: .28 * bruit(Q, 2.6, 3) - .3 * lisse01(9, 3, np.linalg.norm(Q - C, axis=1)))
    # podocytes : corps cellulaire bombé, prolongements qui rampent sur les capillaires, pédicelles en peigne
    G = np.stack(np.gradient(dg, gg.p), -1); val = lambda Q: ndimage.map_coordinates(dg, ((Q - gg.lo) / gg.p)[:, None], order=1)[0]
    def nor(Q): i = tuple(np.clip(((Q - gg.lo) / gg.p).round().astype(int), 0, np.array(dg.shape) - 1)); return unit(G[i] + 1e-6)
    def poser(Q, h):
        for _ in range(3): Q = Q - nor(Q) * (val(Q) - h)
        return Q
    rg = np.random.default_rng(6); fib = np.array([[np.sqrt(1 - z * z) * np.cos(2.39996 * i), z, np.sqrt(1 - z * z) * np.sin(2.39996 * i)] for i, z in enumerate(np.linspace(-.95, .95, 34))]); fib = fib[(fib[:, 0] > -.75) & (fib[:, 2] > -.35)]; pod, ped = [], []
    for u in fib:
        t = np.linspace(17, 3, 90); li = C + np.outer(t, u); k = np.argmax([val(q) < .9 for q in li]); 
        if k == 0: continue
        c = poser(li[k], 1.15); o = nor(c); e1 = unit(np.cross(o, rg.normal(size=3))); e2 = np.cross(o, e1); M = np.stack([e1 * 1.75, e2 * 1.35, o * 1.05]); v, f = boule((0, 0, 0), 1, 3, lambda q: .12 * bruit(q, .7, 3)); pod.append((v @ M + c, f if np.linalg.det(M) > 0 else f[:, ::-1]))
        for a in np.linspace(0, 2 * np.pi, 5, endpoint=False) + rg.uniform(0, 1):
            dr = e1 * np.cos(a) + e2 * np.sin(a); p = c + dr * 1.0; bras = [c + o * .1, p]
            for s in range(5): nr = nor(p); dr = unit(dr - (dr @ nr) * nr + .25 * rg.normal(size=3) * (s > 0)); p = poser(p + dr * .85, .32); bras.append(p)
            pod.append(boyau(np.array(bras), [.75, .5, .36, .28, .16], .45, 7))
            for s in range(2, 7):
                nr = nor(bras[s]); lat = unit(np.cross(nr, unit(bras[min(s + 1, 6)] - bras[s - 1])))
                for sg in (1, -1): q1 = poser(bras[s] + lat * sg * .62, .14); q2 = poser(q1 + lat * sg * .6, .1); ped.append(boyau([bras[s], q1, q2], [.17, .16, .1], .42, 5))
    P.ajouter('Podocytes (feuillet viscéral de la capsule)', coller(*pod), '#b9a3d6', lambda Q: .25 * bruit(Q, 1.2, 3)); P.ajouter('Pédicelles des podocytes', coller(*ped), '#cdb9e6')
    # cellules mésangiales : étoilées, entre les capillaires, près du pôle vasculaire
    mes = [boule(c, (1.5, 1.2, 1.3), 3, lambda q, k=k: .38 * bruit(q, .55, k)) for k, c in enumerate([C + [-10, 0, 3.6], C + [-7.5, 3.4, 5.6], C + [-7.5, -3.6, 5.4], C + [-4, 0, 7.4], C + [0, 2.5, 8.4], C + [.5, -3, 8.2], C + [-11.5, 2.4, 2]])]
    P.ajouter('Cellules mésangiales', coller(*mes), '#7fae7a', lambda Q: .3 * bruit(Q, .9, 3))
    def ouvert(ctrl, R, ep, pas, sec, deform, bout=True):   # tuyau dont le bout coupé montre la lumière
        v, f = boyau(ctrl, R, pas, sec, deform, rond=(False, bout)); P_, _ = repartir(spline(ctrl), pas); n = sec; T = unit(P_[1] - P_[0]); k = (R[0] - ep) / R[0]; v = v.copy(); a = np.arange(n); b = (a + 1) % n; L = len(v)
        an1 = P_[0] + (v[:n] - P_[0]) * k; an2 = an1 + T * R[0] * 2.4; f = f[~(f == len(P_) * n).any(1)]; w_ = np.vstack([v, an1, an2, P_[0] + T * R[0] * 2.4]); an = lambda i, j: np.vstack([np.stack([i + a, i + b, j + b], 1), np.stack([i + a, j + b, j + a], 1)])
        F = np.vstack([an(0, L), an(L, L + n), np.stack([L + n + a, L + n + b, np.full(n, L + 2 * n)], 1)]); m1 = np.cross(w_[F[0][1]] - w_[F[0][0]], w_[F[0][2]] - w_[F[0][0]]); F = F if m1 @ T < 0 else F[:, ::-1]; return w_, np.vstack([f, F])
    aff = [w(-16, 40), w(-10, 31), w(-5, 23), A0]; eff = [w(13, 40), w(9, 31), w(5, 23), E0]
    P.ajouter('Artériole glomérulaire afférente', ouvert(aff, [2.95, 2.9, 2.8, 1.7], .85, .45, 26, bagues(17, .11)), '#d6453f', sang); P.ajouter('Artériole glomérulaire efférente', ouvert(eff, [2.15, 2.1, 2.05, 1.5], .6, .45, 22, bagues(20, .08)), '#a8323a', sang)
    # cellules juxtaglomérulaires : manchon de cellules granuleuses dans la paroi de l'afférente
    Q, _ = repartir(spline(aff), .4); jg = []; T, E, B = reperes(Q); n = len(Q)
    for i, k in enumerate(range(int(n * .5), int(n * .86), 4)):
        for a in np.linspace(0, 2 * np.pi, 9, endpoint=False) + .35 * (i % 2): o = E[k] * np.cos(a) + B[k] * np.sin(a); M = np.stack([T[k] * .95, np.cross(T[k], o) * 1.05, o * .72]); v, f = boule((0, 0, 0), 1, 2, lambda q: .1 * bruit(q, .5, 2)); jg.append((v @ M + Q[k] + o * 2.75, f if np.linalg.det(M) > 0 else f[:, ::-1]))
    P.ajouter('Cellules juxtaglomérulaires', coller(*jg), '#e9b44c', lambda Q: .15 - .9 * (cellules(Q, .55, 3)[0] < .27))
    # tubule distal et macula densa (cellules hautes et serrées contre le pôle vasculaire), tubule proximal
    tcd = spline([w(-38, -6, 6), w(-30, 8, 7), w(-20, 18, 7), w(-11, 24.5, 6.8), w(-4, 27.5, 6.6), w(-1, 33, 7), w(-8, 42, 8), w(-22, 46, 8)], 14); a, b = 3 * 14, 5 * 14
    P.ajouter('Partie ascendante de l’anse / tubule distal', coller(ouvert(tcd[:a + 1][::3], [2.8, 2.8, 2.8, 3.1], .9, .55, 26, pave(1.9), False), ouvert(tcd[b - 1:][::-1][::3], [2.8, 2.8, 2.8, 3.1], .9, .55, 26, pave(1.9), False)), '#93b06f', noyaux(1.9))
    P.ajouter('Macula densa', boyau(tcd[a:b + 1], 3.35, .42, 34, pave(1.05, .3), brut=True, rond=(False, False)), '#5d9455', noyaux(1.05, 1.1))
    P.ajouter('Tubule contourné proximal', ouvert([w(38, -24, 2), w(33, -30, -1), w(30, -22, 3), w(25, -14, -1), w(19, -21, 2), C + pu * 22.5, C + pu * 17.0], [3.0, 3.1, 3.0, 3.1, 3.0, 2.9, 2.8], 1.1, .5, 30, pave(2.0, .24)), '#dda052', noyaux(2.0))
    P.ecrire(U, 'corpuscule', ancres=True)


def filtration():
    P = Piece(f=170, b=.18, m=.1); B = np.array([-245.0, 1160.0, 72.0]); w = lambda x, z, y=0.0: B + np.array([x, z, -y])
    g = Grille(w(-10.5, 8, 5), w(10.5, 15, -5), .22); d = None
    gr = []
    for x, inc, ph in ((-9.5, .45, .3), (9.3, -.3, 1.2)):   # globules rouges : disques biconcaves
        c = w(x, 12.6); v, f = boule((0, 0, 0), 1, 4); r = np.hypot(v[:, 0], v[:, 2]); e = np.sqrt(np.clip(1 - r ** 2, 0, 1)) * (.21 + 2.0 * r ** 2 * .42 - 1.12 * r ** 4 * .42); v = np.stack([v[:, 0] * 3.7, np.sign(v[:, 1]) * e * 3.7 * .62, v[:, 2] * 3.7], 1)
        a = np.array([[np.cos(inc), -np.sin(inc), 0], [np.sin(inc), np.cos(inc), 0], [0, 0, 1]]); b = np.array([[1, 0, 0], [0, np.cos(.55), -np.sin(.55)], [0, np.sin(.55), np.cos(.55)]]); gr.append((v @ b.T @ a.T + c, f))
    P.ajouter('Globules rouges (restent dans le sang)', coller(*gr), '#bf2f35', lambda Q: .2 * bruit(Q, 3, 2))
    P.ajouter('Petites molécules (eau, glucose, urée, ions)', coller(*[boule(w(*p[::2], p[1]), .5, 2, lambda q: .15 * bruit(q, .6, 2)) for p in ([-15, 2, 9.6], [-3, -3, 9.2], [0, -6.4, 6.0], [3, 2, 9.4], [15, -2, 9.2], [-6, 0, -1.5], [6, 1, -2.5], [12, -1, 0.4])]), '#5fa8d3')
    # endothélium : nappe mince et ondulée, percée de pores ronds, renflée par un noyau
    g = Grille(w(-22.5, 3.9, 7.4), w(22.5, 10.5, -7.4), .3); x, y, z = g.x - B[0], g.y - B[1], g.z - B[2]; ond = .25 * bruit(g.X, 7, 3); bosse = 2.0 * np.exp(-((x - 15.6) / 3.4) ** 2 - ((z + 1) / 4) ** 2); haut = 6.9 + ond + bosse; nap = np.maximum(y - haut, 4.75 + .1 * ond - y); por = np.full(x.shape, 9.0)
    for i, px in enumerate(np.arange(-19.5, 20, 4.1)):
        for pz in (-7.2, -2.4, 2.4, 7.2):
            px_ = px + (.9 if pz in (-2.4, 7.2) else 0); 
            if abs(px_ - 15.6) < 3.6 and abs(pz) < 5: continue
            por = np.minimum(por, np.hypot(x - px_, z - pz) - 1.32)
    en = inter(nap, np.maximum(np.abs(x) - 22, np.abs(z) - 7), k=.4); en = moins(en, por, k=.7); P.ajouter('Endothélium à pores (70 à 100 nm)', g.surface(en, 13000), '#dd7d70', lambda Q: .25 * bruit(Q, 2.4, 3) - .6 * lisse01(3.4, 2.2, np.hypot(Q[:, 0] - B[0] - 15.6, Q[:, 2] - B[2] + 1)) * (Q[:, 1] > B[1] + 7))
    # membrane basale : trois feuillets, fibreuse sur la tranche
    g = Grille(w(-22.5, 2, 7.4), w(22.5, 5.4, -7.4), .3); x, y, z = g.x - B[0], g.y - B[1], g.z - B[2]; me = inter(np.abs(y - 3.62 - .1 * bruit(g.X, 6, 2)) - 1.0 - .12 * bruit(g.X * [.4, 2, .4], .9, 4), np.maximum(np.abs(x) - 22, np.abs(z) - 7), k=.35); P.ajouter('Membrane basale', g.surface(me, 6000), '#e2cfa0', lambda Q: .3 * bruit(Q * [.35, 1, .35], .8, 3) - .45 * lisse01(.45, .2, np.abs(Q[:, 1] - B[1] - 3.6)))
    # podocytes : corps à gros noyau, prolongements primaires, pédicelles imbriqués posés sur la membrane
    g = Grille(w(-23, -11.5, 9.5), w(23, 3, -9.5), .34); pe, po = None, None; rg = np.random.default_rng(4)
    for sg, c in ((1, w(-7.5, -7.2, 3.6)), (-1, w(7.5, -7.2, -3.6))):
        e = g.ell(c, (6.6, 2.9, 3.6)); e = g.plisser(e, .5, lambda Q: bruit(Q, 3.4, 3))
        for px in (-18, -10, 0, 10, 18): b = w(px, -1.1, sg * 4.3); e = union(e, g.chemin(spline([c, c * .45 + b * .55 + [0, -.9, 0], b], 10), np.linspace(1.7, .85, 21), 7), k=1.6)
        e = union(e, g.chemin(spline([w(-20.5, -.7, sg * 4.6), w(-8, -1.2, sg * 4.2), w(5, -1.0, sg * 4.6), w(20.5, -.7, sg * 4.3)], 10), .85, 7), k=1.0); po = e if po is None else union(po, e, k=.05)
    xs = np.arange(-20.4, 20.5, 2.04)
    for i, x0 in enumerate(xs): sg = 1 if i % 2 == 0 else -1; e = g.chemin(spline([w(x0, -.6, sg * 4.6), w(x0 + rg.uniform(-.1, .1), 1.15, sg * 5.4), w(x0, 1.75, sg * 2), w(x0 + rg.uniform(-.1, .1), 1.75, -sg * 6.3)], 8), [.55, .55] + [.78] * 23, 4); pe = e if pe is None else np.minimum(pe, e)
    pe = inter(pe, g.y - B[1] - 2.5, k=.4); P.ajouter('Pédicelles et fentes de filtration (6 à 7 nm)', g.surface(pe, 13000), '#cdb9e6', lambda Q: .15 * bruit(Q, 1.4, 3))
    P.ajouter('Podocytes', g.surface(moins(po, pe - .05, k=.1), 11000), '#b29ad1', lambda Q: .2 * bruit(Q, 2, 3) - .5 * np.exp(-(((Q[:, 0] - B[0] + 7.5) / 3.2) ** 2 + ((Q[:, 1] - B[1] + 7.2) / 2.0) ** 2) ** 3) * (Q[:, 2] < B[2]) - .5 * np.exp(-(((Q[:, 0] - B[0] - 7.5) / 3.2) ** 2 + ((Q[:, 1] - B[1] + 7.2) / 2.0) ** 2) ** 3) * (Q[:, 2] > B[2])); P.ecrire(U, 'filtration', ancres=True)


def nephron():
    P = Piece(f=330, b=.2, m=.1); A = lambda x, z, dy=0.0: np.array([x - 40.0, z, 72.0 - dy]); G = A(-128, 1092); T = lambda c, r, pas=.75, sec=14, df=None, b=(True, True): boyau([A(*p) if len(p) < 4 else p[:3] for p in c], r, pas, sec, df, rond=b); o = np.array([1.0, 0, 0]); fin = (False, False)
    _, _, vf, _ = pelote(G, G + [2.5, 1.2, 0], G + [2.5, -1.5, 0], o, 6, 2.5, 1.6, .5, 2.7, 5, .28, 6500); P.ajouter('Glomérule', vf, '#c0353a', lambda Q: .3 * bruit(Q, 1.2, 3) - .15)
    g = Grille(G - 7.4, G + [5, 7.4, 3.4], .33); r = np.linalg.norm(g.X - G, axis=-1); ax = g.X - G; m = np.abs(r - 5.5) < 1; bo = np.zeros_like(r); bo[m] = np.clip(1 - cellules(g.X[m], 2.4, 2)[0] / .3, 0, 1); c = inter(np.maximum(r - 6.5 - .1 * bruit(g.X, 3, 2), 5.65 - .35 * bo - r), ax[..., 0] - 4.1, ax[..., 2] - 2.4, k=.35); c = moins(c, np.maximum(np.hypot(ax[..., 1], ax[..., 2]) - 1.35, ax[..., 0]), k=.5); P.ajouter('Capsule glomérulaire (de Bowman)', g.surface(c, 5500), '#ecd3a4', lambda Q: .1 - .7 * (cellules(Q, 2.4, 2)[0] < .2) * (np.linalg.norm(Q - G, axis=1) < 6))
    mus = lambda n, a=.07: bagues(n, a); v3 = lambda p: (*p, 0)
    P.ajouter('Artériole glomérulaire afférente', T([(-118, 1101), (-120, 1097), (-123, 1094.5), v3(G + [2.5, 1.2, 0])], [1.5, 1.45, 1.4, .8], .4, 16, mus(14)), '#d6453f', sang)
    P.ajouter('Artériole glomérulaire efférente', T([v3(G + [2.5, -1.5, 0]), (-121.5, 1090, 0), (-120.5, 1087, 2), (-123, 1083.5, 3.5), (-131, 1082, 3.5), (-141, 1084, 3.5), (-150, 1086, 3)], [.75, 1.15, 1.15, 1.1, 1.0, .9, .8], .5, 14, mus(45, .05)), '#a8323a', sang)
    P.ajouter('Artère interlobulaire', T([(-118, 1112), (-117, 1100), (-118.2, 1088), (-117.2, 1076), (-117.5, 1064)], [1.6, 1.8, 1.9, 2.0, 2.1], .6, 18, mus(38, .06), fin), '#cf3f3a', sang); P.ajouter('Artère arquée', T([(-152, 1063.5, 3), (-143, 1064, 3), (-135, 1063, 3), (-126, 1063.8, 2), (-118, 1063.5, 1), (-104, 1063, 1)], 1.75, .7, 16, mus(34, .05), fin), '#c93b36', sang)
    vei = lambda Q, t, a: .16 * bruit(Q, 4, 3); P.ajouter('Veine interlobulaire', T([(-113, 1110, 2), (-112.3, 1096, 2), (-113.2, 1080, 2), (-113, 1060.5, 3)], [1.5, 1.7, 1.8, 1.9], .8, 16, vei, fin), '#4f6fa8', sang); P.ajouter('Veine arquée', T([(-152, 1059.5, 4), (-135, 1059.2, 4), (-124, 1059.8, 3.4), (-113, 1059.5, 3), (-104, 1060, 3)], 1.95, .8, 16, vei, fin), '#3f5f98', sang)
    # capillaires péritubulaires : réseau maillé autour des tubules (au lieu de trois fils)
    rg = np.random.default_rng(8); cap = []; niv = (1087, 1080, 1073.5, 1067.5); xs = (-151.5, -144.5, -137, -130, -123, -118.4); N = {(i, j): (x + rg.uniform(-1.2, 1.2) * (0 < i < 5), z + rg.uniform(-1.4, 1.4), 2.6 + 1.0 * np.sin(i * 2 + j)) for i, x in enumerate(xs) for j, z in enumerate(niv)}
    for (i, j), p in N.items():
        for q in ((i + 1, j), (i, j + 1)):
            if q in N and rg.uniform() < (.92 if q[1] == j else .6): b = N[q]; mi = [(p[k] + b[k]) / 2 + rg.uniform(-1, 1) for k in range(3)]; cap.append(T([p, mi, b], [.62, .48, .62], .9, 6))
    P.ajouter('Capillaires péritubulaires', coller(*cap), '#b94c6a', sang)
    P.ajouter('Artériole et veinule droites', T([(-150, 1086, 3), (-152.5, 1078, 3), (-151, 1066, 3), (-151.6, 1052, 3), (-150.6, 1036, 3), (-151, 1022, 3), (-150, 1010, 3), (-146.8, 1003.6, 3), (-144, 1004, 3), (-142, 1014, 3), (-141, 1030, 3), (-142.2, 1046, 3), (-142, 1060, 3), (-139, 1072, 3)], .72, .8, 9, lambda Q, t, a: .08 * bruit(Q, 2, 3)), '#9a5a8c', sang)
    P.ajouter('Tubule contourné proximal', T([v3(G + [-6.0, 0, 0]), (-137.5, 1094), (-138.5, 1100, 1), (-133.5, 1104.5, -1), (-128.5, 1107.5, 1), (-133, 1111.5, -1), (-140, 1110, 1), (-145.5, 1104.5, -1), (-142.5, 1097.5, 1), (-147.5, 1091, -1), (-143.5, 1083.5, 1), (-148, 1076, -1), (-147, 1069), (-147, 1063.6)], [1.6, 2.0] + [2.05] * 11 + [1.5], .5, 20, pave(1.5, .2), (True, False)), '#dda052', noyaux(1.5))
    lis = lambda Q, t, a: .07 * bruit(Q, 1.6, 3); P.ajouter('Anse de Henlé : partie descendante', T([(-147, 1064), (-147.3, 1052), (-146.8, 1040), (-147.2, 1026), (-147, 1012), (-145.6, 1004.6), (-143, 1002.2)], [1.5, 1.25, 1.2, 1.15, 1.15, 1.15], .8, 13, lis, fin), '#e9c77a', noyaux(2.2, .7))
    P.ajouter('Anse de Henlé : partie ascendante (segment grêle)', T([(-143, 1002.2), (-140.4, 1004.6), (-139, 1012), (-138.8, 1024), (-139, 1036)], 1.15, .8, 13, lis, fin), '#d9b15c', noyaux(2.2, .7)); P.ajouter('Anse de Henlé : partie ascendante (segment large)', T([(-139, 1035.4), (-139.2, 1042), (-138.8, 1054), (-139, 1064)], [1.25, 1.85, 1.9, 1.9, 1.9], .5, 18, pave(1.4, .14), fin), '#c9973e', noyaux(1.4))
    P.ajouter('Tubule contourné distal', T([(-139, 1064), (-136, 1072, -2), (-131, 1068, 2), (-127, 1074, -2), (-125, 1080.5, -2), (-123.8, 1085.3, -2.5), (-119.5, 1085.5, -4), (-116, 1088, -4), (-112, 1091, -3), (-108, 1092)], 1.8, .5, 18, pave(1.5, .14), fin), '#8fb36a', noyaux(1.5))
    P.ajouter('Tubule rénal collecteur', T([(-108, 1108), (-108.2, 1092), (-107.8, 1076), (-108, 1060), (-108.5, 1032)], [2.1, 2.3, 2.3, 2.4], .6, 20, pave(1.8, .13), (True, False)), '#6f9cc4', noyaux(1.8)); P.ajouter('Conduit papillaire', T([(-108.5, 1032), (-110, 1016), (-117, 1002), (-124, 995), (-126, 990.5)], [2.4, 2.6, 2.9, 3.2, 3.4], .6, 22, pave(2.0, .13), fin), '#5584b3', noyaux(2.0))
    C = A(-126, 996); g = Grille(C - [16, 16, 16], C + [16, 4.4, 5], .42); q = g.X - C; po = np.full(q.shape[:3], 9.0)
    for a, b in ((-6.8, -3.0), (-3.4, -5.4), (3.4, -5.4), (6.8, -3.0)): po = np.minimum(po, g.chemin([C + [a, b - 2.6, 3.2], C + [a * .8, b + 2, .6]], .62, 5))
    pa = inter(g.ell(C, (11, 8, 3.4)), q[..., 1] - .15 * bruit(g.X, 2, 3), k=.4); pa = moins(pa, po, k=.3); st = lambda Q: .5 * bruit(np.stack([np.arctan2(Q[:, 0] - C[0], 16 - (Q[:, 1] - C[1])) * 22, Q[:, 1] * .1, Q[:, 2] * .1], -1), 1.0, 3); P.ajouter('Papille rénale', g.surface(pa, 4500), '#b04a58', st)
    r = np.linalg.norm(g.X - C - [0, 1, 0], axis=-1); ca = inter(r - 14.4 - .15 * bruit(g.X, 4, 3), 13.1 + .18 * bruit(g.X, 2.4, 5) - r, q[..., 1] + 3 - .5 * bruit(g.X, 5, 6), q[..., 2] - .5, k=.4); P.ajouter('Calice rénal mineur', g.surface(ca, 5000), '#efdfd2', lambda Q: .12 * bruit(Q, 3, 3) - .35 * crete(Q, 6, 5) ** 2)
    P.ajouter('Capsule fibreuse', T([(-160, 1114.5, 2), (-145, 1116, 2), (-129, 1116.6, 2), (-113, 1116, 2), (-98, 1114.5, 2)], .95, .7, 12, lambda Q, t, a: .16 * bruit(Q * [.3, 1, 1], .8, 3)), '#d9cbc0', lambda Q: .3 * bruit(Q * [.3, 1, 1], .9, 3)); v, f = lire(U, 'nephron', 'Sens de l’urine (flèches)'); P.ajouter('Sens de l’urine (flèches)', (v, f), '#3f4a5a'); P.ecrire(U, 'nephron', ancres=True)


for n, fn in (('rein', rein), ('corpuscule', corpuscule), ('filtration', filtration), ('nephron', nephron)):
    if len(sys.argv) < 2 or n in sys.argv[1:]: fn()
enregistrer('urinaire', U)
