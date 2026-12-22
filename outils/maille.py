"""Range un maillage pour qu'il se compresse bien, sans changer sa forme (utilisé par binaire.py, décodé par maillages.js).

Dans les .json, les triangles et les sommets sont dans un ordre quelconque : chaque indice coûte alors 1 à 2 octets et chaque
sommet est loin du précédent. Ici on parcourt la surface de proche en proche :
  - un triangle partage presque toujours un côté avec un des derniers triangles vus : un octet suffit pour le décrire ;
  - le nouveau sommet est deviné en prolongeant le triangle voisin (parallélogramme) : on n'écrit que l'écart, petit.
Les nombres sont exactement les mêmes ; seul leur ordre change, à l'intérieur de chaque partie (les parties gardent leurs
plages de sommets et de triangles).

Un octet par triangle : (côté << 4) | sommet
  côté   : 0 à 14 = rang dans la file des derniers côtés (0 = le plus récent) ; 15 = aucun, les 3 sommets suivent ;
  sommet : 0 = nouveau sommet ; 1 à 14 = rang + 1 dans la file des derniers sommets ; 15 = numéro écrit en clair.
Pour « côté = 15 », les bas de l'octet valent 0 et les 3 sommets sont décrits par 3 octets de la liste « libres » (même code que sommet).
Les numéros en clair sont écrits « nombre de sommets déjà vus - numéro ».
Valeurs par sommet (teinte, activ, suit) : écart à la moyenne des deux bouts du côté partagé (ou au sommet précédent).
"""
import numpy as np

NC, NS = 15, 14   # longueurs des files de côtés et de sommets


def plages(parts, nv, nt):
    """Plages (premier triangle, fin) à parcourir séparément, une par partie ; None si les parties ne découpent pas proprement la pièce."""
    if not parts:
        return [(0, nt, 0, nv)]
    P = sorted((p[3], p[3] + p[4], p[1], p[1] + p[2]) for p in parts)
    f = v = 0
    for f0, f1, v0, v1 in P:
        if f0 != f or v0 != v:
            return None
        f, v = f1, v1
    return P if (f, v) == (nt, nv) else None


def ranger(pos, idx, parts, octets=()):
    """Renvoie (codes, libres, clairs, écarts de position (nv, 3), écarts de chaque liste d'octets) ou None si la pièce
    ne s'y prête pas (sommets sans triangle, parties qui se chevauchent) : binaire.py garde alors l'ordre d'origine.
    octets : listes d'un octet par sommet (teinte…)."""
    nv, nt = len(pos), len(idx) // 3
    P = plages(parts, nv, nt)
    if P is None:
        return None
    T = idx.reshape(-1, 3).tolist()
    XYZ = pos.tolist()
    neuf = [-1] * nv            # ancien numéro -> nouveau
    ordre = []
    codes, libres, clairs, ecarts = bytearray(), bytearray(), [], []
    ecarts_oct = [bytearray() for _ in octets]
    for f0, f1, v0, v1 in P:
        if f1 > f0:
            t = idx[3 * f0:3 * f1]
            if t.min() < v0 or t.max() >= v1:
                return None
        voisins = {}            # côté orienté (a, b) -> triangles qui le contiennent dans ce sens
        for f in range(f0, f1):
            a, b, c = T[f]
            voisins.setdefault((a, b), []).append(f)
            voisins.setdefault((b, c), []).append(f)
            voisins.setdefault((c, a), []).append(f)
        fait = bytearray(f1 - f0)
        cotes, sommets = [], []  # files : le plus récent en premier ; un côté = (a, b, sommet opposé), à lire (b, a) chez le voisin
        germe = f0

        def decrire(s, devine, a, b):
            """Code d'un sommet ; s'il est nouveau, écrit son écart à la position devinée (a, b : sommets voisins, pour les octets)."""
            if neuf[s] < 0:
                neuf[s] = len(ordre); ordre.append(s)
                x = XYZ[s]
                ecarts.append((x[0] - devine[0], x[1] - devine[1], x[2] - devine[2]))
                for e, o in zip(ecarts_oct, octets):
                    e.append((o[s] - (o[a] + o[b] >> 1 if a >= 0 else 0)) & 255)
                k = 0
            elif s in sommets:
                return sommets.index(s) + 1
            else:
                clairs.append(len(ordre) - neuf[s]); k = 15
            sommets.insert(0, s); del sommets[NS:]
            return k

        for _ in range(f1 - f0):
            choix = None
            for r, (a, b, o) in enumerate(cotes):
                for f in voisins.get((b, a), ()):
                    if not fait[f - f0]:
                        choix = (r, a, b, o, f); break
                if choix:
                    break
            if choix:
                r, a, b, o, f = choix
                t = T[f]
                i = next(i for i in range(3) if t[i] == b and t[(i + 1) % 3] == a)
                c = t[(i + 2) % 3]
                A, B, O = XYZ[a], XYZ[b], XYZ[o]
                codes.append(r << 4 | decrire(c, (A[0] + B[0] - O[0], A[1] + B[1] - O[1], A[2] + B[2] - O[2]), a, b))
                del cotes[r]
                cotes[:0] = [(a, c, b), (c, b, a)]      # côtés du triangle (b, a, c) encore ouverts
            else:
                while fait[germe - f0]:
                    germe += 1
                f = germe; t = T[f]
                codes.append(0xF0)
                for s in t:
                    d = ordre[-1] if ordre else -1   # dernier sommet nouveau
                    libres.append(decrire(s, XYZ[d] if ordre else (0, 0, 0), d, d))
                a, b, c = t
                cotes[:0] = [(a, b, c), (b, c, a), (c, a, b)]
            del cotes[NC:]
            fait[f - f0] = 1
        if len(ordre) != v1:         # des sommets sans triangle : les plages des parties seraient décalées
            return None
    return bytes(codes), bytes(libres), np.array(clairs, np.uint32), np.array(ecarts, np.int64).reshape(-1, 3), ecarts_oct
