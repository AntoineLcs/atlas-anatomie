"""Convertit les modèles 3D data/<section>.json en data/<section>.bin, le format que le site télécharge.

Pourquoi : dans les .json, les sommets et les triangles sont écrits en texte « base64 », 33 % plus gros que
les données et qui se compresse mal. Le .bin garde exactement la même surface, mais rangée de proche en proche
(voir maille.py) pour que la compression gzip soit efficace : les modèles pèsent environ quatre fois moins à télécharger.

Les .json restent la source : les scripts d'outils/ continuent de les écrire, puis on lance ce script.
  python3 outils/binaire.py              reconstruit les .bin dont le .json a changé
  python3 outils/binaire.py --verifier   n'écrit rien ; code de sortie 1 si un .bin n'est pas à jour

Format (avant gzip) :
  « ATL2 », longueur L de l'en-tête (uint32, petit-boutiste), en-tête JSON (L octets, complété d'espaces),
  puis pour chaque maillage, dans l'ordre de l'en-tête (nv sommets, ni indices) :
  - rangé (en-tête r: [nombre de codes « libres », nombre de numéros en clair]) :
    ni / 3 codes de triangles, codes libres, numéros en clair (uint32, octets par plan), écarts de position x, puis y,
    puis z (int16 modulo 2^16, en zigzag, octets faibles puis octets forts), puis nv octets par liste (en-tête o) ;
  - pièces qui ne se rangent pas (pas de r) :
    sommets  : x, puis y, puis z ; chacun = nv différences entre sommets successifs, codées de la même façon ;
    triangles: ni différences entre indices successifs (modulo 2^16 ou 2^32), en zigzag, octet par octet.
  L'en-tête reprend le .json sans 'pos', 'idx' ni les listes d'octets.
Décodage : maillages.js.
"""
import base64, glob, gzip, json, os, sys
import numpy as np
import maille

OCTETS = ('teinte', 'activ', 'suit')   # champs du .json : un octet par sommet, en base64

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERIFIER = '--verifier' in sys.argv


def zigzag(v, bits):
    """Entiers (modulo 2^bits) codés en zigzag, en entiers non signés de cette largeur."""
    u = np.uint16 if bits == 16 else np.uint32
    s = np.int16 if bits == 16 else np.int32
    d = v.astype(np.int64).astype(u).view(s).astype(np.int64)
    return ((d << 1) ^ (d >> (bits - 1))).astype(u)


def zigzag_delta(v, bits):
    """Différences successives (modulo 2^bits) codées en zigzag."""
    return zigzag(np.diff(v.astype(np.int64), prepend=0), bits)


def plans(a):
    """Octets d'un tableau rangés par plan : tous les octets n°0, puis tous les n°1…"""
    return a.view(np.uint8).reshape(-1, a.itemsize).T.tobytes()


def convertir(chemin_json):
    d = json.load(open(chemin_json, encoding='utf-8'))
    tete = {k: v for k, v in d.items() if k != 'meshes'}
    tete['meshes'] = {}
    corps = []
    for nom, m in d['meshes'].items():
        pos = np.frombuffer(base64.b64decode(m['pos']), '<i2').reshape(-1, 3)
        idx = np.frombuffer(base64.b64decode(m['idx']), '<u4' if m.get('i32') else '<u2')
        info = {k: v for k, v in m.items() if k not in ('pos', 'idx')}
        info['nv'], info['ni'] = len(pos), len(idx)
        tete['meshes'][nom] = info
        listes = [k for k in OCTETS if k in m]
        valeurs = [base64.b64decode(m[k]) for k in listes]
        r = maille.ranger(pos, idx, m.get('parts'), valeurs) if all(len(v) == len(pos) for v in valeurs) else None
        if r:
            codes, libres, clairs, ecarts, ecarts_oct = r
            info['r'] = [len(libres), len(clairs)]
            if listes:
                info['o'] = listes
                for k in listes:
                    del info[k]
            corps += [codes, libres, plans(clairs)] + [plans(zigzag(ecarts[:, axe], 16)) for axe in range(3)] + ecarts_oct
        else:
            for axe in range(3):
                corps.append(plans(zigzag_delta(pos[:, axe], 16)))
            corps.append(plans(zigzag_delta(idx, 32 if m.get('i32') else 16)))
    t = json.dumps(tete, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    t += b' ' * (-len(t) % 4)
    brut = b'ATL2' + len(t).to_bytes(4, 'little') + t + b''.join(corps)
    return gzip.compress(brut, compresslevel=9, mtime=0)   # mtime=0 : même entrée, même fichier


def main():
    pas_a_jour = []
    for j in sorted(glob.glob(os.path.join(RACINE, 'data', '*.json'))):
        with open(j, encoding='utf-8') as f:
            if '"meshes"' not in f.read(4096):
                continue   # pas un fichier de modèles 3D (cours, cartes, légendes…)
        b = j[:-5] + '.bin'
        neuf = convertir(j)
        if os.path.exists(b) and open(b, 'rb').read() == neuf:
            continue
        pas_a_jour.append(os.path.relpath(b, RACINE))
        if not VERIFIER:
            open(b, 'wb').write(neuf)
            print(f'{os.path.relpath(b, RACINE)} : {os.path.getsize(j) / 1e6:.1f} Mo (json) -> {len(neuf) / 1e6:.1f} Mo')
    if VERIFIER:
        if pas_a_jour:
            print('Modèles .bin pas à jour :', ', '.join(pas_a_jour))
            print('Lance : python3 outils/binaire.py, puis python3 outils/versions.py')
            sys.exit(1)
        print('Modèles .bin à jour.')
    elif not pas_a_jour:
        print('Modèles .bin déjà à jour.')


if __name__ == '__main__':
    main()
