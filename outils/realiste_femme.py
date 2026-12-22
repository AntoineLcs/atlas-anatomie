"""Organes féminins refaits en plus réaliste (décembre 2026), d'après les figures du CM 11 (diapos 46, 48 et 49).
Usage : python3 outils/realiste_femme.py [pièce…]   (sans argument : tout), puis outils/binaire.py et outils/versions.py
Remplace dans data/reproducteur.json : coupe_uterus, lig_large, uterus, col, vagin, trompes, ovaires, lig_col, vulve ;
dans data/endocrine.json : ovaires et genital_f (mêmes formes).
À relancer après `convert.py reproducteur` ou `convert.py endocrine`, qui remettraient les anciennes formes."""
import sys
from sculpture import *

SEUL = sys.argv[1:]
def veut(n): return not SEUL or n in SEUL
R = ouvrir('reproducteur')

# ================================================================== coupe agrandie : utérus, trompes, ovaire
# Repère local : x comme l'atlas, y vers le haut, z vers l'avant ; la face de coupe est à z = 0.
F0, EF = np.array([-214.0, 862.0, 100.0]), 0.72
def monde(vf): return vf[0] * EF + F0, vf[1]
def locale(P): return (P - F0) / EF
def teinte_locale(fn): return lambda P: fn(locale(P))

# demi-largeur de l'utérus selon la hauteur (poire : col, isthme, corps, fond bombé)
YU = [-37, -36, -33, -28, -18, -8, -1, 6, 14, 22, 30, 36, 41, 45, 48, 49.5]
LU = [0.5, 6, 9.5, 11, 11.8, 11.2, 10.4, 11.5, 15, 19.5, 23.5, 25, 24, 19.5, 11, 0.5]
EP = [0.5, 5, 8, 9.5, 10.2, 9.8, 9.2, 10, 12.5, 15, 16.5, 16.5, 15, 12, 7, 0.5]


def uterus_exterieur(g):
    y = np.clip(g.y, -37, 49.5); L = np.interp(y, YU, LU); E = np.interp(y, YU, EP)
    from scipy.interpolate import PchipInterpolator as Pc
    L, E = Pc(YU, LU)(y), Pc(YU, EP)(y); k = np.sqrt((g.x / L) ** 2 + (g.z / E) ** 2)
    d = (k - 1) * np.minimum(L, E); hors = np.maximum(-37 - g.y, g.y - 49.5)
    d = np.where(hors > 0, np.maximum(d, hors), d); d = ndimage.gaussian_filter(d.astype(np.float32), 1.2 / g.p)   # adoucit les bouts
    for s in (-1, 1): d = union(d, g.chemin([(s * 14, 34, 0), (s * 22, 40, 0), (s * 29, 42.5, 0)], [9, 5, 2.6], 30), k=5)   # cornes utérines
    return d


def coupe_uterus():
    P = Piece(f=230, b=0.28, m=0.16)
    g = Grille((-34, -40, -20), (34, 53, 3), 0.42); X = g.X
    ext = uterus_exterieur(g)
    # cavité : triangle aplati à pointe en bas, puis isthme et canal du col en fuseau
    YC = [-38, -33, -26, -18, -8, 0, 4, 12, 22, 32, 38]; LC = [2.4, 2.0, 2.9, 3.4, 2.6, 1.5, 1.7, 3.2, 6.8, 12, 16]
    yc = np.clip(g.y, -38, 38); lc = np.interp(yc, YC, LC); ec = np.interp(yc, YC, [2.2, 2, 2.6, 3, 2.4, 1.5, 1.7, 2.4, 3.0, 3.2, 3.0])
    haut = g.y - (37 - 2.2 * np.cos(np.clip(g.x / 14, -1, 1) * np.pi))   # fond bombé vers le bas au milieu
    cav = np.maximum((np.sqrt((g.x / lc) ** 2 + (g.z / ec) ** 2) - 1) * np.minimum(lc, ec), haut)
    for s in (-1, 1): cav = union(cav, g.chemin([(s * 13, 37, 0), (s * 21, 40.5, 0), (s * 31, 43, 0)], [1.8, 1.0, 0.8], 40), k=2)
    ep = np.interp(g.y, [-2, 4, 12, 40], [0.7, 1.6, 3.2, 3.4]) * (1 - .82 * lisse01(13, 20, np.abs(g.x)))   # épaisseur de l'endomètre
    endo = np.where(g.y > -2, cav - ep, 5.0)
    corps = lisse01(-4, 1, g.y)
    # face de coupe : le muscle bombe en faisceaux arqués, la muqueuse est veloutée
    prof = -ext; faisc = bruit(np.stack([prof * 1.0, (g.y + 0.6 * np.abs(g.x)) * 0.12, g.z * 0.4], -1), 1.15, 3)
    face_m = g.z - 0.28 * faisc; face_s = g.z + 0.35
    peri = inter(ext, -(ext + 1.05), face_s, k=0.4); peri = np.maximum(peri, -(g.y + 1.45))
    myo = inter(ext + 1.15, -(endo - 0.12), face_m, -(g.y + 1.45), k=0.3)
    pli = lambda P: 0.55 * bruit(P, (1.7, 1.9, 1.7), 5) + 0.25 * bruit(P, 0.9, 6)
    cav_p = cav.copy(); m = np.abs(cav) < 3; cav_p[m] = cav[m] + pli(X[m]) * np.clip((g.y[m] + 2) / 8, 0.15, 1) * 0.9
    en = inter(endo, -cav_p, g.z - 0.1, -(g.y + 1.45), k=0.25)
    # col : plis palmés (« arbre de vie ») dans le canal, museau arrondi, lèvres de l'ostium externe
    palm = np.sin((g.y - 1.1 * np.abs(g.x)) * 2.4) * 0.35 * lisse01(-34, -30, g.y)
    cv = cav - 0.0; cv = np.where(np.abs(cv) < 3, cv + palm, cv)
    col = inter(ext + 0.1, -cv, face_m * 0.9 + 0.05, g.y + 1.35, k=0.25)
    T_ext = lambda L: -0.15 + 0.30 * crete(L, (9, 9, 9), 11) * -1 + 0.12 * bruit(L, 5, 2)
    def t_myo(L):
        i = np.clip(((L - g.lo) / g.p).round().astype(int), 0, np.array(ext.shape) - 1); pr = prof[tuple(i.T)]; st = bruit(np.stack([pr, (L[:, 1] + 0.6 * np.abs(L[:, 0])) * 0.12, L[:, 2] * 0.4], -1), 1.15, 3)
        vx = crete(np.stack([pr * 0.7, L[:, 1] * 0.5, L[:, 2] * 0], -1), 3.1, 9)   # artères arquées
        return 0.55 * st - 0.05 - 0.35 * vx ** 2
    P.ajouter('Périmétrium (séreuse)', monde(g.surface(peri, 6000)), '#efd3c8', teinte_locale(T_ext))
    P.ajouter('Myomètre (muscle)', monde(g.surface(myo, 17000)), '#c4555c', teinte_locale(t_myo))
    P.ajouter('Endomètre (muqueuse)', monde(g.surface(en, 12000)), '#dd8288', teinte_locale(lambda L: 0.45 * bruit(L, (1.7, 1.9, 1.7), 5) - 0.12 - 0.3 * lisse01(0, -2.6, L[:, 2])))
    P.ajouter('Col de l’utérus et canal cervical', monde(g.surface(col, 8000)), '#d98f97', teinte_locale(lambda L: 0.35 * fbm(L * [1, .5, 1], 2.4, 2, 4) + 0.35 * np.sin((L[:, 1] - 1.1 * np.abs(L[:, 0])) * 2.4) * (np.abs(L[:, 0]) < 4) * (L[:, 2] < -.6)))
    # vagin : tube aplati ouvert devant, rides transversales, cul-de-sac (fornix) autour du col
    g = Grille((-22, -64, -14), (22, -17, 2), 0.42); X = g.X
    y = g.y; lx = 14.2 + 1.4 * np.sin(y * 0.16) * lisse01(-20, -40, y) + 1.2 * np.exp(-((y + 24) / 5) ** 2); lz = 10.8
    tube_ = (np.sqrt((g.x / lx) ** 2 + (g.z / lz) ** 2) - 1) * lz
    rides = (np.sin(y * 1.75 + 1.6 * bruit(X, (6, 4, 6), 1) + 0.09 * np.abs(g.x)) * 0.55 + 0.45 * bruit(X, (3.5, 1.4, 2), 2)) * lisse01(-24, -29, y)
    luminale = tube_ + 2.7 + np.where(np.abs(tube_ + 2.7) < 4, rides, 0)
    haut_v = g.y + 20.5; dome = g.ell((0, -31, 0), (15.6, 11, 10.8)); ext_v = np.where(y > -31, np.maximum(dome, tube_), tube_)
    lum_d = g.ell((0, -31, 0), (13.0, 8.4, 8.4)); lum = np.where(y > -31, np.maximum(lum_d, luminale), luminale)
    ge = uterus_exterieur(g) - 0.15
    vag = inter(ext_v, -lum, g.z + 0.15, -(y + 62 + 0.8 * bruit(X, 5, 7)), k=0.5); vag = moins(vag, ge, k=0.2)
    P.ajouter('Vagin', monde(g.surface(vag, 10000)), '#d9858d', teinte_locale(lambda L: 0.42 * np.sin(L[:, 1] * 1.75 + 1.6 * bruit(L, (6, 4, 6), 1) + 0.09 * np.abs(L[:, 0])) * (L[:, 2] < -1) * lisse01(-24, -29, L[:, 1]) + 0.15 * bruit(L, 3, 3) - 0.05))
    # ---------------- trompes : isthme droit et fin, ampoule large et tortueuse, pavillon en entonnoir, franges
    iso, amp, inf, fra = [], [], [], []
    for s in (-1, 1):
        o = np.array([s, 1, 1.0]); paroi = lambda P, t, a: 0.22 * bruit(P, (2.6, 2.6, 2.6), 8)
        iso.append(boyau(np.array([(24, 41, -1), (33, 44.2, 1), (40, 43.6, 1.6), (47, 45.4, 1.8)]) * o, [2.9, 2.1, 2.1, 2.4], 0.7, 16, paroi, rond=(True, False)))
        ax = np.array([(46, 45.0, 1.8), (52, 49, 2.6), (58, 49.8, 3.4), (63, 46.6, 3.2), (69, 46.6, 2), (75, 50.4, 1.8), (82, 49.6, 3), (87.5, 44.4, 4), (92.6, 41, 3.6), (96.4, 35.6, 2.8), (96.8, 30, 2.2)]) * o
        amp.append(boyau(ax, [2.3, 2.9, 3.6, 3.7, 4.0, 4.4, 4.6, 4.6, 4.4, 4.2, 4.0], 0.9, 18, lambda P, t, a: 0.3 * bruit(P, 3.2, 8) + 0.35 * bruit(np.stack([t * 40, np.cos(a) * 1.3, np.sin(a) * 1.3], -1), 1.0, 4) * lisse01(0, .06, t), rond=(False, True)))
        # pavillon : entonnoir creux ouvert vers le bas, au-dessus de l'ovaire
        gi = Grille((78 if s > 0 else -108, 10, -10), (108 if s > 0 else -78, 36, 16), 0.42)
        c0, c1 = np.array([s * 96.8, 32, 2.2]), np.array([s * 93.4, 20.5, 2.6]); ax_ = unit(c1 - c0); H = np.linalg.norm(c1 - c0)
        q = gi.X - c0; h = q @ ax_; rad = q - h[..., None] * ax_; rr = np.linalg.norm(rad, axis=-1); an = np.arctan2(rad[..., 2], rad[..., 0] * s)
        prof_r = 3.9 + 5.4 * np.clip(h / H, 0, 1.2) ** 1.7 + 0.75 * np.sin(an * 7 + 0.6) * np.clip(h / H, 0, 1) ** 2
        bord = H - 1.2 + 1.5 * np.sin(an * 7 + 0.6)
        en_ = inter(rr - prof_r, -(rr - prof_r + 1.35), h - bord, -h - 0.8, k=0.6)
        inf.append(gi.surface(en_, 2600))
        # franges : languettes ondulées, de longueurs inégales, avec de petites franges secondaires ; une longue touche l'ovaire
        e1 = unit(np.cross(ax_, [0, 0, 1.0])); e2 = np.cross(ax_, e1); rg = np.random.default_rng(12); fp = []
        for k in range(17):
            a = 2 * np.pi * (k + 0.35 * rg.uniform(-1, 1)) / 17; dr = e1 * np.cos(a) + e2 * np.sin(a); base = c0 + ax_ * (H - 1.6) + dr * 8.6
            L = rg.uniform(6.5, 11.5); vr = e1 * -np.sin(a) + e2 * np.cos(a); w = rg.uniform(-1, 1); mou = np.array([0, -1, 0])
            pts = [base - ax_ * 1.8 - dr * 1.4, base, base + ax_ * L * .35 + dr * 2.4 + vr * w, base + ax_ * L * .55 + dr * 2.8 + mou * L * .22 - vr * w * .9, base + ax_ * L * .7 + dr * 1.7 + mou * L * .5 + vr * w * .8]
            fp.append((pts, [1.0, 1.45, 1.25, 0.9, 0.45]))
            for q_ in (2, 3):
                b = np.array(pts[q_]); sg = 1 if (k + q_) % 2 else -1; fp.append(([b, b + vr * sg * 1.5 + mou * 1.1, b + vr * sg * 2.1 + mou * 2.7], [0.9, 0.65, 0.35]))
        gf = Grille((76 if s > 0 else -114, 0, -14), (114 if s > 0 else -76, 27, 19), 0.42); df = None
        for pts, r in fp:
            dd = gf.chemin(spline(pts, 8), np.interp(np.linspace(0, 1, 8 * (len(pts) - 1) + 1), np.linspace(0, 1, len(r)), r), 4.0); df = dd if df is None else union(df, dd, k=0.5)
        df = gf.plisser(df, 0.25, lambda P: bruit(P, 1.6, 3)); fra.append(gf.surface(df, 6500))
    rose = lambda b=0.0: teinte_locale(lambda L: b + 0.22 * fbm(L, 5, 2, 3) - 0.38 * crete(L, 4.6, 21))
    P.ajouter('Isthme de la trompe', monde(coller(*iso)), '#df9087', rose()); P.ajouter('Ampoule de la trompe', monde(coller(*amp)), '#e59c90', rose())
    P.ajouter('Infundibulum (pavillon)', monde(coller(*inf)), '#dd8a80', rose(-0.05)); P.ajouter('Franges (fimbriae)', monde(coller(*fra)), '#d4736f', teinte_locale(lambda L: 0.35 * bruit(L, 1.8, 5) + 0.2 * lisse01(12, 2, L[:, 1])))
    # ---------------- ovaire droit en coupe
    O = np.array([-74.0, 6, 0]); RO = np.array([22.0, 13.0, 9.0]); g = Grille(O - RO - [9, 4, 3], O + RO + [9, 4, 2.6 - 9], 0.3); X = g.X; W = g.z
    pos = lambda th, d: O + np.array([np.cos(np.radians(th)) * (RO[0] - d), np.sin(np.radians(th)) * (RO[1] - d), 0])
    ov = g.ell(O, RO); ov = g.plisser(ov, 0.7, lambda P: bruit(P, (8, 8, 8), 2)); ov = union(ov, *[g.ell(pos(t, d), (r, r, r * .9)) for t, d, r in ((318, 4.0, 6.3), (86, 4.6, 5.0), (272, 3.6, 3.0))], k=1.6)
    B = {}   # stades : (champ, faces, couleur, teinte)
    creux = lambda c, r, p: W + p * np.clip(1 - ((X[..., :2] - np.asarray(c)[:2]) ** 2).sum(-1) / r ** 2, 0, 1) ** 0.6   # cuvette ouverte devant
    prim = [g.ell(pos(t, d) + [0, 0, -.1], (r, r, r)) for t, d, r in ((150, 1.8, .85), (158, 3.6, .7), (168, 1.6, .85), (177, 3.4, .7), (186, 1.7, .75), (196, 1.6, .85), (205, 3.3, .7), (214, 1.6, .85))]
    d_prim = np.maximum(union(*prim), W - 0.45)
    c1 = pos(240, 2.6); d1 = inter(g.ell(c1, (1.6, 1.6, 1.6)), W - 0.4, k=.2)
    c2 = pos(272, 3.6); gran2 = g.plisser(g.ell(c2, (2.75, 2.75, 2.75)), .15, lambda P: bruit(P, .8, 1)); a2 = g.ell(c2 + [.5, .35, 0], (1.45, 1.15, 2)); d2 = inter(gran2, -inter(a2, -creux(c2, 3, 1.3)), W - .5, k=.2)
    c3 = pos(318, 4.0); gran3 = g.ell(c3, (5.8, 5.8, 5.8)); an3 = g.plisser(g.ell(c3 + [.2, .2, 0], (4.75, 4.75, 4.75)), .22, lambda P: bruit(P, 1.0, 4)); oo = c3 + [-2.5, -2.4, -.5]
    cum = g.plisser(g.ell(oo, (2.0, 2.0, 1.9)), .2, lambda P: bruit(P, .7, 9)); d3 = union(inter(gran3, -an3, W - .5, k=.25), inter(cum, W - .9, k=.3), k=.5)
    fond3 = inter(an3 + .1, W - .22, -(cum - .05), k=.2); fond2 = inter(a2 + .05, W - .22, k=.15)   # le liquide affleure : quand le follicule disparaît (cycle), il ne laisse pas de trou
    cr = pos(12, .6); coque = g.plisser(g.ell(cr, (3.6, 3.9, 3.6)), .5, lambda P: bruit(P, 1.7, 3)); vide_r = g.plisser(g.ell(cr + [.5, .1, 0], (2.4, 2.6, 3)), .5, lambda P: bruit(P, 1.3, 5)); ouverture = g.chemin([cr, cr + [6, 1.4, 0]], [1.3, 2.4], 9)
    dr = inter(coque, -vide_r, -ouverture, W - .35, k=.35)
    po = pos(12, -6.5); cor = g.plisser(g.ell(po, (2.1, 2.1, 1.9)), .45, lambda P: bruit(P, .75, 2)); cor = inter(cor, W - .5, k=.3)
    oeufs = [(c1, .7, .45), (c2 + [-1.45, -.95, 0], .72, .5), (oo, 1.0, 1.15), (po, 1.1, .85)]
    do = union(*[inter(g.ell(c, (r, r, r)), W - h, k=.15) for c, r, h in oeufs])
    ch = pos(50, 3.2); dh = inter(g.plisser(g.ell(ch, (2.6, 2.7, 2.6)), .4, lambda P: bruit(P, 1.3, 6)), W - .4 * bruit(X, 1.2, 7) - .1, k=.3)
    cj = pos(86, 4.6); qj = X - cj; aj = np.arctan2(qj[..., 1], qj[..., 0]); rj = np.linalg.norm(qj, axis=-1)
    dj = inter(rj - 4.6 - .3 * np.sin(aj * 5), -(rj - 1.55 - .65 * np.sin(aj * 9 + .5) - .35 * np.sin(aj * 5 + 2)), W - .35 - .3 * np.sin(aj * 9 + .5) * np.clip(rj / 4, 0, 1), k=.35); caillot = inter(g.ell(cj, (1.35, 1.2, 1.4)), W - .3, k=.3)
    dj = union(dj, caillot, k=.35)
    cb = pos(124, 3.4); qb = X - cb; ab = np.arctan2(qb[..., 1], qb[..., 0]); db = inter(np.linalg.norm(qb * [.85, 1.25, 1], axis=-1) - 2.1 - .45 * np.sin(ab * 4 + 1) - .2 * np.sin(ab * 7), W - .4 * np.sin(ab * 4 + 1) * .5 - .1, k=.3)
    ep_c = 4.3 + .9 * bruit(X, 5, 4)
    strom = .16 * bruit(X, (1.6, .9, 1), 5); hile = g.chemin([(-99, 5.4, 0), (-92, 5.6, 0)], [2.0, .5], 9)
    med = inter(ov + ep_c, W - strom + .05, k=.35)
    cort = inter(ov, -(ov + ep_c - .1), W - .1 - .1 * bruit(X, .8, 6), k=.35)
    n_ = lambda t, a=.35: teinte_locale(lambda L: a * bruit(L, t, 5) + .1 * bruit(L, t / 2, 6) - .08)
    vaisseaux = teinte_locale(lambda L: .28 * bruit(L * [1, 1.8, 1], 2.4, 5) - .75 * crete(L * [1, 1.5, 1], 5.5, 31) ** 2)
    P.ajouter('Cortex de l’ovaire', monde(g.surface(cort, 9000)), '#ecc9bd', n_(1.1)); P.ajouter('Médulla de l’ovaire', monde(g.surface(med, 6000)), '#dd9f96', vaisseaux)
    P.ajouter('Follicules primordiaux', monde(g.surface(d_prim, 1500)), '#a98cc4', n_(.6)); P.ajouter('Follicule primaire', monde(g.surface(moins(d1, g.ell(c1, (.75,) * 3)), 1100)), '#c79a63', n_(.5))
    P.ajouter('Follicule secondaire', monde(g.surface(d2, 3600)), '#cf9f5f', n_(.55, .5)); P.ajouter('Follicule mûr (de De Graaf)', monde(g.surface(moins(d3, g.ell(oo, (1.05,) * 3), k=.1), 5500)), '#d6a765', n_(.6, .5))
    P.ajouter('Antrum (liquide folliculaire)', monde(g.surface(union(fond3, fond2), 3600)), '#c3aee0', n_(3, .25)); P.ajouter('Ovocytes', monde(g.surface(do, 3000)), '#e8b7c6', teinte_locale(lambda L: np.select([np.linalg.norm(L[:, :2] - c[:2], axis=1) < r * .42 for c, r, _ in oeufs] + [np.linalg.norm(L[:, :2] - c[:2], axis=1) < r * .85 for c, r, _ in oeufs], [-.8] * 4 + [.1] * 4, .9)))
    P.ajouter('Follicule rompu (ovulation)', monde(g.surface(union(dr, cor), 5200)), '#c98d62', n_(.8, .7)); P.ajouter('Corps hémorragique', monde(g.surface(dh, 2200)), '#9c2a35', n_(.8, .6))
    P.ajouter('Corps jaune', monde(g.surface(dj, 6000)), '#e6bf4a', teinte_locale(lambda L: np.where(np.linalg.norm(L[:, :2] - cj[:2], axis=1) < 1.35, -1.0, .35 * bruit(L, .9, 5)))); P.ajouter('Corps blanc', monde(g.surface(db, 1800)), '#f1ebdc', n_(.8, .3))
    # ---------------- ovaire gauche entier : amande bosselée, cicatrices des ovulations, follicules qui affleurent
    P.ajouter('Ovaire gauche (surface)', monde(ovaire(np.array([74.0, 6, -2]), np.diag([22.0, 13, 9.5]), 7000, 4)), '#ecc6b8', teinte_locale(lambda L: teinte_ovaire(L, 1.0)))
    # ---------------- ligaments : bandes fibreuses, évasées à leurs attaches
    fib = lambda P, t, a: .28 * np.sin(a * 5 + t * 9) * .8 + .2 * bruit(P, 2, 3); lp, lr, ls = [], [], []
    for s in (-1, 1):
        o = np.array([s, 1, 1.0])
        lp.append(boyau(np.array([(18, 32, -6), (27, 27, -5), (38, 19, -4.4), (48, 11.5, -3.6), (54, 8, -3)]) * o, [3.2, 1.9, 1.6, 1.8, 3.0], .7, 16, fib))
        lr.append(boyau(np.array([(21, 37, 1), (28, 30, 5.5), (36, 16, 8), (42, 0, 8.6), (47, -13, 8.6), (50, -20, 8.4)]) * o, [2.2, 2.0, 1.8, 1.7, 1.6, 2.2], .7, 16, fib))
        ls.append(boyau(np.array([(93, 6, -3), (98, 9.5, -4), (102.5, 17, -4.4), (106, 29, -4.6), (107.5, 44, -4.6)]) * o, [3.6, 2.5, 2.2, 2.2, 3.1], .7, 16, fib))
    tf = teinte_locale(lambda L: .4 * bruit(L * [1, .5, 1], 1.8, 4) - .12 - .3 * crete(L, 6, 8) ** 2)
    P.ajouter('Ligament propre de l’ovaire', monde(coller(*lp)), '#d9bfae', tf); P.ajouter('Ligament rond de l’utérus', monde(coller(*lr)), '#cda795', tf); P.ajouter('Ligament suspenseur de l’ovaire', monde(coller(*ls)), '#c9a99b', tf)
    w = lambda x, y, z=0: F0 + EF * np.array([x, y, z], float)
    P.ecrire(R, 'coupe_uterus', ancres=True, reperes=[['Fundus (fond)', w(0, 48.3, -1)], ['Corps de l’utérus', w(-20.5, 28)], ['Cavité utérine', w(0, 27, -3)], ['Isthme', w(-9.4, 2)], ['Ostium interne du col', w(0, 1.5, -1.2)],
             ['Ostium externe du col', w(0, -34.5, -1.5)], ['Fornix du vagin', w(-12.4, -26.5, -4)], ['Mésovarium', w(-58, 17, -8)]])
    # ligament large : voile de péritoine tendu entre l'utérus, la trompe et l'ovaire, avec ses plis et ses vaisseaux
    L = Piece(f=110, b=.2, m=.12); vs = []
    for s in (-1, 1):
        u_, v_ = np.meshgrid(np.linspace(0, 1, 60), np.linspace(0, 1, 36), indexing='ij')
        haut_ = np.stack([np.interp(u_[:, 0], np.linspace(0, 1, 9), [20, 28, 38, 47, 57, 67, 77, 87, 96]), np.interp(u_[:, 0], np.linspace(0, 1, 9), [40, 41.5, 42.5, 43.5, 47.5, 45.5, 48, 43, 32])], 1)
        bas = np.stack([np.interp(u_[:, 0], [0, .3, .7, 1], [10, 30, 62, 101]), np.interp(u_[:, 0], [0, .15, .4, .7, .9, 1], [-22, -23, -20, -14, -4, 12])], 1)
        xy = haut_[:, None] * (1 - v_[..., None]) + bas[:, None] * v_[..., None]; Q = np.stack([xy[..., 0], xy[..., 1], np.zeros(u_.shape)], -1)
        Q[..., 2] = -8.4 + (1.3 * np.sin(u_ * 17 + v_ * 2.5) * v_ + .8 * bruit(Q, 9, 2)) * (.25 + .75 * v_); ep_ = .35
        A = Q.copy(); A[..., 2] += ep_; Bq = Q.copy(); Bq[..., 2] -= ep_; n, m = u_.shape; V = np.vstack([A.reshape(-1, 3), Bq.reshape(-1, 3)]) * [s, 1, 1]
        i, j = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij'); q = (i * m + j).ravel(); F = np.vstack([np.stack([q, q + m, q + m + 1], 1), np.stack([q, q + m + 1, q + 1], 1)]); N = n * m
        b = np.r_[np.arange(m), np.arange(1, n) * m + m - 1, (n - 1) * m + np.arange(m - 2, -1, -1), np.arange(n - 2, 0, -1) * m]; b2 = np.roll(b, -1)
        F = np.vstack([F, F[:, ::-1] + N, np.stack([b, b2, b2 + N], 1), np.stack([b, b2 + N, b + N], 1)]); F = F if trimesh.Trimesh(V, F, process=False).volume > 0 else F[:, ::-1]; vs.append((V, F))
    L.ajouter('Ligament large', monde(coller(*vs)), None, teinte_locale(lambda P: .1 - .9 * crete(P * [1, .75, 0], 13, 41) ** 1.5 - .4 * crete(P * [1, 1, 0], 6, 42) ** 2)); L.ecrire(R, 'lig_large', parties=False)


def ovaire(c, M, faces, graine):
    """Ovaire entier : ellipsoïde (demi-axes = colonnes de M), bosses des follicules, sillons et cicatrices."""
    rg = np.random.default_rng(graine); D = rg.normal(size=(16, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; h = rg.uniform(.05, .13, 16); w = rg.uniform(.02, .07, 16); C = rg.normal(size=(9, 3)); C /= np.linalg.norm(C, axis=1)[:, None]
    def f(u): return (h * np.exp(-((u[:, None] - D) ** 2).sum(-1) / w)).sum(1) - (.07 * np.exp(-((u[:, None] - C) ** 2).sum(-1) / .012)).sum(1) + .06 * bruit(u, .55, graine) + .03 * bruit(u, .25, graine + 1)
    v, fa = boule((0, 0, 0), 1, 5, f); v = v @ np.asarray(M).T; return alleger(v + c, fa, faces)
def teinte_ovaire(L, k): return .04 + .3 * bruit(L, 4 * k, 3) + .15 * bruit(L, 1.4 * k, 4) - .6 * crete(L, 7 * k, 12) ** 1.5 - .3 * crete(L, 3.6 * k, 14) ** 2


# ================================================================== organes à leur vraie taille
IST = np.array([0, 843.0, 82.0]); AX = unit([0, 35, 50]); NU = unit(np.cross([1, 0, 0], AX))      # isthme, axe du corps (antéversé), normale
DC = unit([0, -.8, -.6])                                                                        # axe du col (antéfléchi)


def champ_uterus(g):
    from scipy.interpolate import PchipInterpolator as Pc
    q = g.X - IST; s = q @ AX; n = q @ NU; x = g.x
    S = [-3, -2, 0, 6, 14, 23, 32, 39, 44, 48, 50.5]; L = Pc(S, [3, 8.5, 10, 11, 14.5, 19.5, 23, 23.5, 20.5, 13, 1])(np.clip(s, -3, 50.5)); E = Pc(S, [3, 7.5, 9, 10, 12, 14.5, 16, 15.5, 13.2, 8.6, 1])(np.clip(s, -3, 50.5))
    d = (np.sqrt((x / L) ** 2 + ((n - .8) / E) ** 2) - 1) * np.minimum(L, E); d = np.maximum(d, np.maximum(-3 - s, s - 50.5)); d = ndimage.gaussian_filter(d.astype(np.float32), 1.3 / g.p)
    for c in (-1, 1):
        a = IST + AX * 37 + np.array([c * 14, 0, 0]); b = IST + AX * 41.5 + np.array([c * 23, 0, 0]); d = union(d, g.chemin([a, (a + b) / 2 + AX, b], [8, 5, 2.4], 25), k=4.5)
    return g.plisser(d, .5, lambda P: bruit(P, 11, 2) + .3 * bruit(P, 4, 3))


def uterus_entier():
    g = Grille((-30, 832, 72), (30, 886, 134), .6); return g.surface(champ_uterus(g), 14000)
sereuse = lambda P: .05 + .22 * fbm(P, 11, 2, 3) - .42 * crete(P, 9.5, 12) ** 1.5 - .15 * crete(P, 5, 13) ** 2


def col_entier():
    g = Grille((-16, 812, 54), (16, 852, 94), .45); q = g.X - IST; s = q @ DC; n = np.linalg.norm(q - s[..., None] * DC - 0, axis=-1)
    r = np.interp(s, [-4, 0, 6, 14, 20, 24, 26.5, 28], [9.4, 9.6, 10.4, 11.4, 11.3, 9.6, 6.6, 2]); d = ndimage.gaussian_filter(np.maximum(np.maximum(n - r, -3 - s), s - 27.5).astype(np.float32), 2.0)
    v2 = unit(np.cross([1, 0, 0], DC)); fente = np.sqrt((g.x / 4.6) ** 2 + ((q @ v2) / (1.1 + .25 * np.cos(g.x))) ** 2 + (np.minimum(s - 20, 0) / 3) ** 2) * 1.1 - 1.1   # ostium externe : fente transversale entre deux lèvres
    d = moins(d, fente, k=1.6); return g.surface(g.plisser(d, .3, lambda P: bruit(P, 5, 6)), 7000)
def teinte_col(P): s = (P - IST) @ DC; r = np.linalg.norm(P - IST - s[:, None] * DC, axis=1); return .15 * bruit(P, 4, 2) - .55 * lisse01(23, 27, s) * lisse01(7, 2, r) - .25 * crete(P, 6, 5) ** 2


def vagin_entier():
    C = spline([(0, 760.5, 101), (0, 772, 93), (0, 790, 85), (0, 808, 77), (0, 822, 71), (0, 831, 67)], 14)
    from scipy.interpolate import interp1d
    lar = [8.5, 10.5, 12, 12.6, 14, 11.5]; ep = [4.0, 4.6, 5.0, 5.4, 7.2, 6.4]; P_, t = repartir(C, .7); n = len(P_); T = np.gradient(P_, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; ex = np.array([1.0, 0, 0]); ez = np.cross(ex, T); sec = 56
    a = np.linspace(0, 2 * np.pi, sec, endpoint=False); L = np.interp(t, np.linspace(0, 1, 6), lar); E = np.interp(t, np.linspace(0, 1, 6), ep); f = np.sqrt(np.clip(1 - np.clip((t - .93) / .07, 0, 1) ** 2, .02, 1))
    def couche(L, E, amp, k):   # paroi : section aplatie ; dedans, rides transversales
        ca, sa = np.cos(a), np.sin(a); B = P_[:, None] + ex * (L[:, None] * ca)[..., None] + ez[:, None] * (E[:, None] * np.sign(sa) * np.abs(sa) ** .8)[..., None]; D = B - P_[:, None]; nr = np.linalg.norm(D, axis=-1, keepdims=True) + 1e-6
        q = amp * (np.sin(t * 150)[:, None] * k + bruit(B, 3, 5)); return B + D / nr * q[..., None]
    A = couche(L * f, E * f, .3, .08); I = couche((L - 2.4) * f, np.maximum(E - 2.5, .8) * f, .3, 1.0); I = I + (P_ - P_)[:, None]; I[-3:] -= T[-3:, None] * 1.6
    V = np.vstack([A.reshape(-1, 3), I.reshape(-1, 3), P_[-1:] + T[-1] * .3, P_[-1:] - T[-1] * 1.6]); i, j = np.meshgrid(np.arange(n - 1), np.arange(sec), indexing='ij'); q = i * sec + j; q2 = i * sec + (j + 1) % sec
    F = np.vstack([np.stack([q, q2, q2 + sec], -1).reshape(-1, 3), np.stack([q, q2 + sec, q + sec], -1).reshape(-1, 3)]); N = n * sec; k = np.arange(sec); k2 = (k + 1) % sec; o = (n - 1) * sec
    F = np.vstack([F, F[:, ::-1] + N, np.stack([k2, k, k + N], 1), np.stack([k2, k + N, k2 + N], 1), np.stack([np.full(sec, 2 * N), o + k, o + k2], 1), np.stack([np.full(sec, 2 * N + 1), N + o + k2, N + o + k], 1)])
    if trimesh.Trimesh(V, F, process=False).volume < 0: F = F[:, ::-1]
    return alleger(V, F, 13000)


def trompe(s):
    """Trompe : isthme fin, ampoule tortueuse, pavillon frangé qui coiffe le pôle supérieur de l'ovaire."""
    o = np.array([s, 1, 1.0]); a = IST + AX * 41 + np.array([22.0, 0, 0])
    ax = np.array([a, (27.5, 878, 108.6), (32.5, 881.4, 107), (36, 887.6, 106.4), (39.4, 892.6, 103), (42, 893, 98.6), (44.4, 897, 96), (48, 901, 96.2), (51.4, 899.4, 94), (51.6, 895.6, 92.2)]) * o
    g = Grille((20, 862, 72) if s > 0 else (-68, 862, 72), (68, 908, 116) if s > 0 else (-20, 908, 116), .42); C = spline(ax, 12); d = g.chemin(C, np.interp(np.linspace(0, 1, len(C)), [0, .12, .3, .45, .6, .8, .92, 1], [2.3, 1.7, 1.8, 2.3, 2.9, 3.2, 3.3, 4.4]), 12)
    d = g.plisser(d, .35, lambda P: bruit(P, 3, 6)); c = C[-1]; rg = np.random.default_rng(5); fr = None
    for k in range(21):   # franges : descendent sur l'ovaire en l'enveloppant
        an = 2 * np.pi * (k + .3 * rg.uniform(-1, 1)) / 21; di = np.array([np.cos(an), 0, np.sin(an)]); L = rg.uniform(5.5, 9.5); w = rg.uniform(-.8, .8); tg = np.array([-di[2], 0, di[0]])
        pts = [c + di * 1.5 + [0, .6, 0], c + di * 4.6 + [0, -1.4, 0], c + di * 6.8 + tg * w + [0, -1.4 - L * .35, 0], c + di * 7.3 - tg * w + [0, -1.4 - L * .7, 0], c + di * 6.9 + tg * w * .7 + [0, -1.4 - L, 0]]
        e = g.chemin(spline(pts, 8), np.interp(np.linspace(0, 1, 33), np.linspace(0, 1, 5), [1.4, 1.05, .9, .75, .4]), 6); fr = e if fr is None else union(fr, e, k=.35)
    d = union(d, fr, k=1.2); d = moins(d, g.ell(c + np.array([0, -4.5, 0]), (4.4, 4.6, 4.4)), k=.8)   # entonnoir creux
    return g.surface(d, 9000)
CO = np.array([50.0, 876.0, 91.0])
teinte_trompe = lambda P: .18 * fbm(P, 5, 2, 3) - .4 * crete(P, 5, 21) - .3 * lisse01(894, 888, P[:, 1]) * (np.abs(P[:, 0]) > 42)


def ligaments_col():
    def bande(pts, l, e, n):   # ruban fibreux en éventail
        g = Grille(np.min(pts, 0) - 9, np.max(pts, 0) + 9, .5); ds = []
        P = spline(pts, 10); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; lat = np.cross(T, n); lat /= np.linalg.norm(lat, axis=1)[:, None]; W = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(l)), l)
        for k in np.linspace(-1, 1, 7): ds.append(g.chemin(P + lat * (W * k)[:, None] + np.array([0, .35 * np.sin(k * 9), 0]), e * (1.15 - .35 * abs(k)), 6))
        return g.surface(g.plisser(union(*ds, k=1.1), .2, lambda Q: bruit(Q, 2.4, 4)), 2600)
    us = [bande(np.array([(s * 9, 832, 68), (s * 18, 838, 62), (s * 24.5, 849, 46), (s * 20, 864, 31)], float), [4, 2.2, 2.4, 5], 1.15, (0, .6, .8)) for s in (-1, 1)]
    pc = [bande(np.array([(s * 10.5, 830, 70), (s * 24, 828, 59), (s * 46, 826, 52)], float), [5, 3.6, 6], 1.1, (0, .3, 1)) for s in (-1, 1)]
    P = Piece(f=70, b=.3, m=.14); t = lambda Q: .1 + .4 * bruit(Q, 2.2, 4) - .25 * crete(Q, 6, 3) ** 2
    P.ajouter('Ligaments utérosacraux', coller(*us), '#d2b7a4', t); P.ajouter('Paracervix (ligaments cervicaux transverses)', coller(*pc), '#c2a08e', t); P.ecrire(R, 'lig_col')


def vulve():
    """Mêmes repères que bassin_feminin.py (commissures, mont du pubis) ; formes adoucies et raccordées entre elles."""
    CA, CP = np.array([0, 772.0, 141.0]), np.array([0, 748.0, 80.0]); A = unit(CP - CA); LL = np.linalg.norm(CP - CA); N = unit(np.cross([1, 0, 0], A)); N = -N if N[1] > 0 else N
    le = lambda t, x=0, n=0: CA + A * t * LL + np.array([x, 0, 0]) + N * n; P = Piece(f=90, b=.22, m=.10)
    g = Grille((-34, 772, 132), (34, 820, 166), .6); q = (g.y - 797) / 17.5
    m = (np.sqrt((g.x / (22 - 9 * np.clip(-q, 0, 1) + 3 * np.clip(q, 0, 1))) ** 2 + q ** 2 + ((g.z - 146) / 9.5) ** 2) - 1) * 11; m = np.maximum(m, 144.4 + .012 * g.x ** 2 * -1 - g.z); m = ndimage.gaussian_filter(m.astype(np.float32), 2)
    peau = lambda Q: .12 * bruit(Q, 6, 3) + .08 * bruit(Q, 1.5, 4)
    P.ajouter('Mont du pubis', g.surface(m, 5000), '#e3b7a0', peau)
    g = Grille((-20, 734, 66), (20, 796, 166), .6); gl = []
    for s in (-1, 1):
        t = np.linspace(-.22, 1.04, 48); c = np.array([le(u, s * np.interp(u, [-.22, .1, .35, .7, 1.04], [4.2, 8.8, 9.6, 7.2, 2.2]), -2.4 + 4.4 * u * (1 - u)) for u in t]); r = np.interp(t, [-.22, 0, .2, .45, .75, 1.04], [4.0, 6.0, 7.0, 7.2, 6.0, 3.6]); gl.append(g.chemin(c, r, 20))
    d = g.plisser(union(*gl, k=2.5), .35, lambda Q: bruit(Q, 7, 2) + .4 * bruit(Q, 2.5, 3)); P.ajouter('Grandes lèvres', g.surface(d, 9000), '#d69c89', peau)
    g = Grille((-11, 746, 92), (11, 782, 146), .4); pl = None
    for s in (-1, 1):
        for h, r in ((0, 1.5), (1.6, 1.35), (3.0, 1.1), (4.1, .8)):   # repli mince, bord libre ondulé
            t = np.linspace(.03, .74, 44); b = np.sin(np.pi * (t - .03) / .71) ** .7; c = np.array([le(u, s * (2.0 + 2.6 * w + h * .22 + .45 * np.sin(u * 40 + h)), (1.6 + 1.25 * h * w + .4 * np.sin(u * 33) * h / 4)) for u, w in zip(t, b)]); e = g.chemin(c, r * (.45 + .55 * b), 8); pl = e if pl is None else union(pl, e, k=.9)
    P.ajouter('Petites lèvres', g.surface(pl, 7000), '#cc7f80', lambda Q: .2 * bruit(Q, 2.5, 3) - .1)
    GC = le(.07, 0, 1.0); P.ajouter('Clitoris', boyau([(0, 792, 128.5), (0, 784.5, 131), (0, 777, 134.4), GC], [2.0, 2.5, 2.6, 2.9], .5, 20, lambda Q, t, a: .12 * bruit(Q, 2, 4)), '#bb5a66', lambda Q: .1 * bruit(Q, 2, 3)); P.ecrire(R, 'vulve')


if veut('coupe_uterus'): coupe_uterus()
if veut('taille'):
    ut, co, va, tr = uterus_entier(), col_entier(), vagin_entier(), [trompe(-1), trompe(1)]
    Mo = lambda s: np.array([[5.6, 0, 1.2 * s], [0, 17.2, 0], [-1.0 * s, 1.5, 9.8]])
    ov = [ovaire(CO * [s, 1, 1], Mo(s), 5000, 4 + s) for s in (-1, 1)]
    # corps et fond de l'utérus : même découpe que l'ancien modèle (le fond est au-dessus des cornes)
    P = Piece(f=70, b=.22, m=.14); v, f = ut; sf = ((v[f].mean(1) - IST) @ AX) > 39.5
    def part(m): u, i = np.unique(f[m], return_inverse=True); return v[u], i.reshape(-1, 3)
    P.ajouter('Fundus (fond)', part(sf), None, sereuse); P.ajouter('Corps de l’utérus', part(~sf), None, sereuse); P.ecrire(R, 'uterus', garder=('zones',))
    for nom, vf, t, m in (('col', co, teinte_col, (45, .22, .12)), ('vagin', va, lambda P: .28 * bruit(P, (2.2, 14, 14), 3) + .1 * bruit(P, 4, 3) - .3 * crete(P, (6, 14, 6), 5) ** 2 - .08, (90, .25, .14))):
        P = Piece(*m); P.ajouter(nom, vf, None, t); P.ecrire(R, nom, parties=False)
    P = Piece(100, .22, .14); P.ajouter('Trompe utérine droite', tr[0], None, teinte_trompe); P.ajouter('Trompe utérine gauche', tr[1], None, teinte_trompe); P.ecrire(R, 'trompes')
    P = Piece(170, .25, .1); [P.ajouter(n, o, None, lambda Q: teinte_ovaire(Q, 1.2)) for n, o in zip(('Ovaire droit', 'Ovaire gauche'), ov)]; P.ecrire(R, 'ovaires')
    ligaments_col(); vulve()
    E = ouvrir('endocrine'); P = Piece(170, .25, .1); [P.ajouter(n, o, None, lambda Q: teinte_ovaire(Q, 1.2)) for n, o in zip(('Ovaire droit', 'Ovaire gauche'), ov)]; P.ecrire(E, 'ovaires')
    P = Piece(150, .22, .14)
    for n, vf, t in (('Utérus (corps et fond)', ut, sereuse), ('Col de l’utérus', co, teinte_col), ('Vagin', va, lambda P: .12 * bruit(P, 4, 3)), ('Trompe utérine droite', tr[0], teinte_trompe), ('Trompe utérine gauche', tr[1], teinte_trompe)): P.ajouter(n, alleger(*vf, 3500), None, t)
    P.ecrire(E, 'genital_f'); enregistrer('endocrine', E)
enregistrer('reproducteur', R)
