"""Met à jour tous les numéros de version « ?v=… » du site, automatiquement.

Pourquoi : les navigateurs gardent les fichiers en mémoire (cache). Le « ?v=… » au bout d'une adresse force
le rechargement quand il change. Avant, ces numéros étaient écrits à la main ; un oubli laissait certains
visiteurs avec un mélange d'anciens et de nouveaux fichiers. Ici, la version de chaque fichier est une
empreinte (hash) de son contenu : elle change toute seule quand le fichier change, et seulement dans ce cas.

Les versions se propagent : si data/cours.json change, sa version change dans etude.js, donc etude.js
change, donc sa version change dans app.js, puis celle d'app.js dans index.html.

Usage (depuis la racine du dépôt) :
  python3 outils/versions.py            réécrit les versions (à lancer avant chaque commit)
  python3 outils/versions.py --verifier n'écrit rien ; code de sortie 1 si une version n'est pas à jour
"""
import base64, hashlib, os, re, sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERIFIER = '--verifier' in sys.argv

# Une adresse locale entre guillemets : './app.js', "app.js?v=123", 'data/coeur.json?v=…'
REF = re.compile(r'''(?P<q>["'])(?P<chemin>(?:\.\.?/)?(?:[\w-]+/)*[\w.-]+\.(?:js|json|bin))(?:\?v=[\w-]*)?(?P=q)''')
# Politique de sécurité (CSP) d'index.html : le seul script écrit dans la page (l'importmap) est autorisé par son empreinte,
# qui change dès que l'importmap change (par exemple quand la version de three.js change).
IMPORTMAP = re.compile(r'<script type="importmap">(.*?)</script>', re.S)
CSP = re.compile(r"('sha256-)[A-Za-z0-9+/=]*(')")
# Modules du démarrage, annoncés dans index.html (<link rel="modulepreload">) : le navigateur les demande tous d'un coup
# au lieu de découvrir les imports un étage après l'autre.
IMPORT = re.compile(r"""^import\s(?:[^'"]*?from\s*)?['"]([^'"?]+)(?:\?v=[\w-]*)?['"]""", re.M)
MODULES = re.compile(r'(<!-- modules : .*? -->\n).*?(<!-- /modules -->)', re.S)
CARTE = {   # comme l'importmap d'index.html
    'three': 'vendor/three/three.atlas.min.js',
    'three/addons/controls/OrbitControls.js': 'vendor/three/addons/OrbitControls.js',
    'three/addons/environments/RoomEnvironment.js': 'vendor/three/addons/RoomEnvironment.js',
}
# Images des diapos : une seule version pour tout le dossier schemas/ (constante V de schemas.js)
IMAGES = re.compile(r"(const V = ')[\w-]*(')")


def fichiers_texte():
    """Fichiers du site qui contiennent des adresses : index.html et les .js de la racine."""
    noms = ['index.html'] + sorted(f for f in os.listdir(RACINE) if f.endswith('.js'))
    noms += sorted('atlas/' + f for f in os.listdir(os.path.join(RACINE, 'atlas')) if f.endswith('.js'))
    return [n for n in noms if n != 'i18n-en.js'] + ['vendor/fflate/browser.js']   # i18n-en.js : gros dictionnaire sans adresse


def empreinte(octets):
    return hashlib.sha256(octets).hexdigest()[:10]


def empreinte_fichier(chemin, memo):
    if chemin not in memo:
        with open(os.path.join(RACINE, chemin), 'rb') as f:
            memo[chemin] = empreinte(f.read())
    return memo[chemin]


def empreinte_images():
    h = hashlib.sha256()
    dossier = os.path.join(RACINE, 'schemas')
    for d, _, fs in sorted(os.walk(dossier)):
        for f in sorted(fs):
            p = os.path.join(d, f)
            h.update(os.path.relpath(p, dossier).encode())
            with open(p, 'rb') as fh:
                h.update(fh.read())
    return h.hexdigest()[:10]


def modules(textes, depart='app.js'):
    """Tous les modules qu'app.js importe au démarrage, de proche en proche (sans les import() à la demande)."""
    vus, file = [], [depart]
    while file:
        nom = file.pop(0)
        if nom in vus:
            continue
        vus.append(nom)
        for m in IMPORT.finditer(textes.get(nom, '')):
            chemin = m.group(1)
            file.append(os.path.normpath(os.path.join(os.path.dirname(nom), chemin)) if chemin.startswith('.') else CARTE[chemin])
    return vus


def un_passage(textes, memo, img):
    """Réécrit une fois chaque texte. Renvoie la liste des fichiers modifiés."""
    modifies = []
    liens = ''.join(f'<link rel="modulepreload" href="{m}">\n' for m in modules(textes))
    for nom, texte in textes.items():
        def rempl(m):
            chemin = m.group('chemin')
            # « ./x » ou « ../x » (import) : relatif au fichier qui l'écrit ; sinon (fetch, index.html) : relatif à la page
            base = os.path.dirname(nom) if chemin.startswith(('./', '../')) else ''
            cible = os.path.normpath(os.path.join(base, chemin))
            if not os.path.isfile(os.path.join(RACINE, cible)):
                return m.group(0)   # pas un fichier du site (ex. « three », adresse externe)
            v = memo[cible] if cible in memo else empreinte_fichier(cible, memo)
            return f"{m.group('q')}{chemin}?v={v}{m.group('q')}"
        if nom == 'index.html':
            texte_l = MODULES.sub(lambda m: m.group(1) + liens + m.group(2), texte)
        else:
            texte_l = texte
        nouveau = REF.sub(rempl, texte_l)
        if nom == 'index.html':
            m = IMPORTMAP.search(nouveau)
            h = base64.b64encode(hashlib.sha256(m.group(1).encode('utf-8')).digest()).decode()
            nouveau = CSP.sub(lambda c: c.group(1) + h + c.group(2), nouveau, count=1)
        if nom == 'schemas.js':
            nouveau = IMAGES.sub(lambda m: m.group(1) + img + m.group(2), nouveau)
        if nouveau != texte:
            textes[nom] = nouveau
            modifies.append(nom)
    return modifies


def main():
    os.chdir(RACINE)
    noms = fichiers_texte()
    textes = {n: open(n, encoding='utf-8').read() for n in noms}
    origine = dict(textes)
    img = empreinte_images()
    for _ in range(20):   # jusqu'à ce que plus rien ne bouge (les imports forment une chaîne sans boucle)
        memo = {n: empreinte(t.encode('utf-8')) for n, t in textes.items()}
        if not un_passage(textes, memo, img):
            break
    else:
        sys.exit('Les versions ne se stabilisent pas : deux fichiers s’importent-ils l’un l’autre ?')
    changes = [n for n in noms if textes[n] != origine[n]]
    if VERIFIER:
        if changes:
            print('Versions pas à jour dans :', ', '.join(changes))
            print('Lance : python3 outils/versions.py')
            sys.exit(1)
        print('Versions à jour.')
        return
    for n in changes:
        with open(n, 'w', encoding='utf-8') as f:
            f.write(textes[n])
    print('Versions mises à jour dans :', ', '.join(changes) if changes else 'aucun fichier (déjà à jour)')


if __name__ == '__main__':
    main()
