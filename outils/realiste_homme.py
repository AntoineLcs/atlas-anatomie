"""Organes masculins refaits en plus réaliste (décembre 2026), d'après la figure du CM 11 (diapo 39).
Usage : python3 outils/realiste_homme.py, puis outils/binaire.py et outils/versions.py
Remplace dans data/reproducteur.json : coupe_testicule, spermatozoide, scrotum ; lisse testicules et épididymes (très facettés
dans BodyParts3D) et donne un grain de tissu aux autres pièces. À relancer après `convert.py reproducteur`, une seule fois
(les pièces lissées le seraient deux fois : le script s'arrête s'il trouve déjà leur matière)."""
from sculpture import *
R = ouvrir('reproducteur')

# ================================================================== testicule et épididyme en coupe (agrandis 2 fois)
C = np.array([-214.0, 759.5, 110.0]); RT = np.array([27.0, 40.0, 20.5]); CR = np.array([-195.0, 768.0])      # centre, demi-axes, médiastinum


def coupe_testicule():
    P = Piece(f=190, b=.28, m=.14); g = Grille((-247, 713, 84), (-179, 812, 112), .5); X = g.X; W = g.z - 110
    q = X - C; q = np.stack([q[..., 0] - .0022 * q[..., 1] ** 2 * 0 + .05 * q[..., 1], q[..., 1], q[..., 2]], -1); k0 = np.linalg.norm(q / RT, axis=-1); T = (k0 * (k0 - 1) / (np.linalg.norm(q / RT ** 2, axis=-1) + 1e-6)).astype(np.float32)
    dxy = X[..., :2] - CR; an = np.degrees(np.arctan2(dxy[..., 1], dxy[..., 0])) % 360; s = np.linalg.norm(dxy, axis=-1)
    ANG = np.array([84, 104, 121, 137, 152, 167, 182, 197, 212, 228, 246, 266, 288.0]); rg = np.random.default_rng(3)
    # rete testis : réseau de canaux creusé dans le médiastinum
    med = np.sqrt(((X[..., 0] + 194.6) / 5.6) ** 2 + ((X[..., 1] - 768) / 15.5) ** 2 + (W / 8) ** 2) - 1; med = med * 5
    trous = bruit(X * [1, .75, 1], 2.3, 4); rete = inter(med, W - .5 * np.abs(trous) * 1.6 + .5 - 1.8 * lisse01(.12, .3, np.abs(trous)) * -1 * .6, k=.4)
    # tuniques
    alb_ep = 2.1 + 3.0 * np.exp(-((X[..., 0] + 188) / 7) ** 2 - ((X[..., 1] - 768) / 20) ** 2)
    alb = inter(T, -(T + alb_ep), W - .12 * bruit(X, 1.6, 2), k=.4); alb = moins(alb, med - .2, k=.3)
    ouvre = lisse01(-196, -190, X[..., 0])                      # la vaginale s'arrête à l'épididyme
    onde = .5 * bruit(X, 9, 7); v1, v2 = np.abs(T - 1.0) - .42, np.abs(T - 3.3 - onde) - .55; vag = np.minimum(v1, v2)
    pont = np.abs(T - 2.2) - 1.5; bord = np.abs(X[..., 0] + 195.5 + .1 * np.abs(X[..., 1] - 760)) - .8
    vag = union(vag, np.maximum(pont, bord), k=.4); vag = inter(vag, W + .25, X[..., 0] + 195 + 3 * ouvre + .1 * np.abs(X[..., 1] - 760), k=.4)
    # lobules et cloisons
    da = np.min(np.abs(an[..., None] - (ANG + 1.0 * 0)), -1) * np.pi / 180 * s; e = .42 + .02 * s
    dedans = T + 2.0
    sept = inter(da - e - .15 * bruit(X, 3, 5), dedans, W - .35, -(med - .1), k=.35)
    lob = inter(dedans, -(da - e - .05), W + 1.0 - .3 * bruit(X, 1.5, 3), -(med - .1), k=.4)
    P.ajouter('Vaginale (tunique)', g.surface(vag, 5000), '#e9cfd0', lambda Q: .15 * bruit(Q, 5, 2) - .5 * crete(Q, 7, 9) ** 2)
    P.ajouter('Albuginée (tunique)', g.surface(alb, 5000), '#efe2d8', lambda Q: .3 * bruit(Q * [1, 1, 2], 1.6, 3) - .25 * crete(Q, 8, 4) ** 2 - .05)
    P.ajouter('Septums (cloisons)', g.surface(sept, 4500), '#e9d3c6', lambda Q: .3 * bruit(Q, 1.8, 3) - .05)
    P.ajouter('Lobules du testicule', g.surface(lob, 4500), '#c97f74', lambda Q: .35 * bruit(Q, 1.5, 3) - .3)
    P.ajouter('Rete testis (dans le médiastinum)', g.surface(rete, 6000), '#d9a184', lambda Q: np.where(np.abs(bruit(Q * [1, .75, 1], 2.3, 4)) < .12, -.6, .1) + .1 * bruit(Q, 1, 2))
    # tubules séminifères contournés : dans chaque lobule, un tubule replié en rangs serrés, puis droit près du rete
    def bord_t(d):
        o = np.array([CR[0], CR[1], 110.0]); t = np.linspace(2, 90, 900); Q = o + np.outer(t, [d[0], d[1], 0]) - C; return t[np.argmax(np.linalg.norm((Q + [0, 0, 0] + np.outer(Q[:, 1], [.05, 0, 0])) / (RT - 3.3), axis=1) > 1)]
    tub = []
    for a0, a1 in zip(ANG[:-1], ANG[1:]):
        am, h = np.radians((a0 + a1) / 2), np.radians((a1 - a0) / 2); d = np.array([np.cos(am), np.sin(am)]); nn = np.array([-d[1], d[0]]); L = bord_t(d); pts = [CR + d * 4.5]; r0 = 9.0; k = 0; ph = rg.uniform(0, 6)
        while r0 < L - .2:
            lar = max(.25, r0 * np.tan(h) - .5 - .02 * r0 - 1.0); sg = 1 if k % 2 else -1
            lar = min(lar, max(.3, 1e9))
            for u in np.linspace(-1, 1, max(4, int(lar * 2 / 1.1))):
                p = CR + d * (r0 + .55 * np.sin(u * lar * 1.15 + ph) + .35 * (u * sg > .8)) + nn * (u * sg * lar); lim = np.linalg.norm((np.r_[p, 110.0] - C + [(p[1] - C[1]) * .05, 0, 0]) / (RT - 3.2))
                if lim < 1: pts.append(p)
            k += 1; r0 += 2.12
        pts = np.array(pts); z = 109.75 + .35 * bruit(np.c_[pts, np.zeros(len(pts))], 3, 8); tub.append(boyau(np.c_[pts, z], lambda t: np.interp(t, [0, .03, .08, 1], [.45, .5, .92, .96]), .85, 6, lambda Q, t, a: .1 * bruit(Q, 1.3, 2)))
    P.ajouter('Tubules séminifères contournés', coller(*tub), '#dd9a88', lambda Q: .3 * bruit(Q, 2.5, 3) - .55 * lisse01(110.35, 109.3, Q[:, 2]))
    # canalicules efférents : droits au départ, puis de plus en plus pelotonnés (cônes) vers la tête de l'épididyme
    eff = []
    for k in range(8):
        a, b = np.array([-196.5 + k * 1.1, 779 + (k % 3) * 1.2]), np.array([-203.5 + k * 2.7, 794.5 + 1.8 * np.sin(k * .45)]); t = np.linspace(0, 1, 60); am = 1.05 * lisse01(.25, 1, t); d = unit(b - a); nn = np.array([-d[1], d[0]])
        eff.append(boyau(np.c_[a + np.outer(t, b - a) + np.outer(am * np.sin(t * 34 + k), nn), 109.9 + .55 * lisse01(0, .3, t) + .5 * np.cos(t * 34 + k) * am], .52, .7, 6))
    P.ajouter('Canalicules efférents', coller(*eff), '#cf9a5c', lambda Q: .25 * bruit(Q, 1.5, 3))
    # épididyme : conduit très pelotonné dans une gaine ; tête coiffant le haut du testicule, corps mince, queue recourbée
    ge = Grille((-212, 708, 94), (-170, 812, 113.5), .42); We = ge.z - 110; qe = ge.X - C; qe = np.stack([qe[..., 0] + .05 * qe[..., 1], qe[..., 1], qe[..., 2]], -1); k1 = np.linalg.norm(qe / RT, axis=-1); Te = k1 * (k1 - 1) / (np.linalg.norm(qe / RT ** 2, axis=-1) + 1e-6)
    ax = spline([(-206, 801, 107), (-198, 799.5, 107), (-190.5, 793, 107), (-185.6, 783, 107.5), (-183.4, 770, 107.6), (-183.2, 755, 107.6), (-185, 741, 107.4), (-188.5, 729, 107), (-193.5, 721.5, 107)], 16); t = np.linspace(0, 1, len(ax)); rr = np.interp(t, [0, .08, .2, .32, .45, .7, .84, .93, 1], [4.5, 7, 7.4, 5.6, 4.1, 4.1, 5.6, 6.4, 4.4])
    tout = moins(ge.chemin(ax, rr, 30), Te - .25, k=.4); _, idx = cKDTree(ax).query(ge.X.reshape(-1, 3), workers=4); tp = t[idx].reshape(We.shape)
    Pt, Tt = ax, np.gradient(ax, axis=0); Tt /= np.linalg.norm(Tt, axis=1)[:, None]
    def pelote(t0, t1):   # conduit épididymaire en serpentin sur la face de coupe
        L = np.linalg.norm(np.diff(ax, axis=0), axis=1).sum() * (t1 - t0); n = int(L / 1.75); pts = []
        for k in range(n):
            tt = t0 + (t1 - t0) * (k + .5) / n; c = np.array([np.interp(tt, t, ax[:, i]) for i in range(3)]); T_ = np.array([np.interp(tt, t, Tt[:, i]) for i in range(3)]); nn = np.array([-T_[1], T_[0], 0]); r = np.interp(tt, t, rr) - 1.35; sg = 1 if k % 2 else -1
            for u in np.linspace(-1, 1, max(4, int(2 * r / 1.0))): p = c + nn * u * sg * r + T_ * .5 * np.sin(u * r * 1.5 + k); p[2] = 109.95 + .3 * np.sin(k * 2.1); pts.append(p)
        pts = np.array(pts); q_ = pts - C; ok = np.linalg.norm((q_ + np.outer(q_[:, 1], [.05, 0, 0])) / (RT + 1.6), axis=1) > 1; return boyau(pts[ok], .82, .85, 6, lambda Q, t, a: .08 * bruit(Q, 1.2, 2))
    te = lambda Q: .3 * bruit(Q, 2, 3) - .5 * lisse01(110.3, 109.2, Q[:, 2]) * (Q[:, 2] > 108.6)
    for nom, t0, t1, c, n in (('Tête de l’épididyme', 0, .3, '#8fa8c8', 3200), ('Corps de l’épididyme', .3, .76, '#7b96bd', 3200), ('Queue de l’épididyme', .76, 1, '#6884b0', 2600)):
        d = inter(tout, We + .5 - .15 * bruit(ge.X, 1.5, 3), np.where(t0 > 0, (t0 - tp) * 100, -9), np.where(t1 < 1, (tp - t1) * 100, -9), k=.3); P.ajouter(nom, coller(ge.surface(d, n), pelote(t0 + .015, t1 - .012)), c, te)
    # conduit déférent : sinueux près de la queue, puis droit, à paroi musculaire épaisse
    y = np.linspace(724, 811.6, 140); am = 1.7 * lisse01(778, 735, y); xd = np.interp(y, [724, 735, 760, 790, 812], [-178.5, -174, -172.8, -172.4, -171.8]) + am * np.sin(y * .85)
    c = np.vstack([[(-190.5, 717.6, 107.5), (-185.5, 716.6, 107.8), (-181, 719.5, 108)], np.c_[xd, y, 107.6 + .5 * am * np.cos(y * .85)]]); P.ajouter('Conduit déférent', boyau(c, [1.6, 2.1, 2.3, 2.3, 2.3], .75, 14, lambda Q, t, a: .12 * bruit(Q, 2, 4)), '#4f6f9e', lambda Q: .3 * bruit(Q * [2, .5, 2], 2.4, 3) + .1)
    P.ecrire(R, 'coupe_testicule', ancres=True)


def spermatozoide():
    P = Piece(f=300, b=.12, m=.08); S = np.array([-213.0, 688.0, 110.0]); g = Grille((-34, -3.2, -2.6), (-22, 3.2, 2.6), .11); x, y, z = g.x, g.y, g.z
    # tête aplatie, ovale de face, plus étroite vers l'avant ; l'acrosome la coiffe sur les deux tiers
    u = np.clip((x + 33) / 5.6, .001, .999); lar = 1.95 * np.sqrt(1 - (2 * u - 1) ** 2) ** .92 * (1 + .16 * (u - .4)); ep = .95 * np.sqrt(1 - (2 * u - 1) ** 2) * (.55 + .55 * u)
    d = (np.sqrt((y / lar) ** 2 + (z / ep) ** 2) - 1) * np.minimum(lar, ep); d = np.maximum(d, np.maximum(-33 - x, x + 27.4)); d = ndimage.gaussian_filter(d.astype(np.float32), 1.6); d = g.plisser(d, .05, lambda Q: bruit(Q, 1.1, 2))
    bord = x + 29.3 - .28 * np.cos(np.clip(y, -2, 2) * 1.5); P.ajouter('Tête (noyau)', (lambda vf: (vf[0] + S, vf[1]))(g.surface(d, 3000)), '#6c7fb3', lambda Q: .3 * bruit(Q, .8, 3) - .2 * (bruit(Q, 1.4, 6) > .35))
    P.ajouter('Acrosome', (lambda vf: (vf[0] + S, vf[1]))(g.surface(inter(d - .17, bord, k=.18), 2200)), '#dcb95e', lambda Q: .15 * bruit(Q, 1.5, 3))
    # pièce intermédiaire : axonème entouré d'une hélice de mitochondries ; collet, puis flagelle qui s'affine (pièce principale, pièce terminale)
    t = np.linspace(0, 1, 420); a = t * 2 * np.pi * 11; xs = -26.4 + 6.2 * t; hel = boyau(np.c_[xs, .52 * np.cos(a), .52 * np.sin(a)] + S, .31, .16, 8, lambda Q, tt, b: .05 * np.sin(tt * 260), brut=True)
    hel2 = boyau(np.c_[xs, -.52 * np.cos(a), -.52 * np.sin(a)] + S, .31, .16, 8, lambda Q, tt, b: .05 * np.sin(tt * 260 + 1), brut=True)
    P.ajouter('Pièce intermédiaire (mitochondries)', coller(boyau(np.array([(-27.8, 0, 0), (-27, 0, 0), (-26, 0, 0), (-20, 0, 0)]) + S, [.62, .5, .46, .42], .3, 12), hel, hel2, boyau(np.array([(-20.35, 0, 0), (-20, 0, 0), (-19.7, 0, 0)]) + S, .72, .12, 14)), '#cd7350', lambda Q: .3 * bruit(Q, .6, 3))
    xs = np.linspace(-20.2, 31.6, 240); w = (xs + 20.2) / 51.8; f = np.c_[xs, (.25 + 2.5 * w) * np.sin((xs + 20.2) * .3) * lisse01(0, .08, w), .5 * w * np.cos((xs + 20) * .3)]
    P.ajouter('Flagelle (queue)', boyau(f + S, lambda t: np.interp(t, [0, .1, .82, .84, 1], [.5, .46, .26, .15, .1]), .3, 10, brut=True), '#a3aecb', lambda Q: .1 * np.sin(Q[:, 0] * 9)); P.ecrire(R, 'spermatozoide')


def scrotum():
    g = Grille((-40, 680, 130), (40, 742, 173), .7); T, _ = lire(R, 'testicules'); E, _ = lire(R, 'epididymes'); d = None
    for s in (-1, 1):
        c = np.array([16.5 * s, 707.5 + (1.4 if s < 0 else 0), 151.5]); e = g.ell(c, (18.2, 22, 15.8)); e = union(e, g.chemin([c + [0, 12, 0], c + [-3 * s, 28, -1]], [13, 8], 30), k=7); d = e if d is None else union(d, e, k=5)
    d = np.maximum(d, g.y - 736.5); rides = lambda Q: (.5 * np.sin(Q[:, 1] * 1.55 + 3.2 * bruit(Q, (13, 6, 13), 3)) + .55 * bruit(Q, (6, 2.2, 6), 5)) * lisse01(737, 726, Q[:, 1])
    d = g.plisser(d, .75, rides); d = union(d, g.chemin([(0, 733, 166), (0, 712, 165.4), (0, 694, 160), (0, 687.5, 150), (0, 694, 139)], .9, 8), k=2.2)   # raphé médian
    P = Piece(f=110, b=.3, m=.14); P.ajouter('Scrotum', g.surface(d, 8000), None, lambda Q: -.35 * rides(Q) + .1 * bruit(Q, 5, 3) - .35 * np.exp(-(Q[:, 0] / 1.2) ** 2)); P.ecrire(R, 'scrotum', parties=False)


if 'matiere' in R['meshes']['testicules']: print('Pièces déjà lissées : on ne refait que les formes dessinées.')
else:
    for n in ('testicules', 'epididymes'): patiner(R, n, 60, .2, .1, lisser=2)
    for n, a in (('prostate', (60, .35, .14)), ('vesicules', (90, .3, .14)), ('bulbo', (50, .3, .12)), ('caverneux', (110, .25, .12)), ('spongieux', (110, .25, .12)), ('gland', (70, .18, .1)), ('prepuce', (80, .3, .12)), ('deferents', (260, .2, .1)),
                 ('ejaculateurs', (60, .2, .1)), ('uretre', (130, .2, .1)), ('diaphragme', (60, .4, .16)), ('lig_susp', (40, .4, .14)), ('vessie_f', (70, .25, .1))): patiner(R, n, *a)
coupe_testicule(); spermatozoide(); scrotum(); enregistrer('reproducteur', R)
