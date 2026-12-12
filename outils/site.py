"""Rassemble dans un dossier (par défaut _site/) les seuls fichiers que le site publie.

Le dépôt mélange le site et ses outils (scripts Python, sources .json des modèles 3D, README…).
GitHub Pages ne publie que ce dossier (.github/workflows/publier.yml) : les outils et les sources
ne sont plus téléchargeables depuis le site. Sert aussi pour le zip et la copie du projet.
  python3 outils/site.py [dossier]
"""
import glob, json, os, shutil, sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SORTIE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(RACINE, '_site'))

FICHIERS = ['index.html', 'robots.txt', 'manifest.webmanifest', 'LICENSE']
DOSSIERS = ['atlas', 'fonts', 'icons', 'vendor', 'schemas']


def modele_3d(chemin):
    """Les data/<section>.json des modèles 3D sont des sources : le site charge le .bin."""
    with open(chemin, encoding='utf-8') as f:
        return '"meshes"' in f.read(4096)


def main():
    if os.path.exists(SORTIE):
        shutil.rmtree(SORTIE)
    os.makedirs(os.path.join(SORTIE, 'data'))
    for f in FICHIERS + sorted(os.path.basename(p) for p in glob.glob(os.path.join(RACINE, '*.js'))):
        shutil.copy2(os.path.join(RACINE, f), os.path.join(SORTIE, f))
    for d in DOSSIERS:
        shutil.copytree(os.path.join(RACINE, d), os.path.join(SORTIE, d), ignore=shutil.ignore_patterns('__pycache__', '.DS_Store'))
    n = 0
    for p in sorted(glob.glob(os.path.join(RACINE, 'data', '*'))):
        if p.endswith('.bin') or (p.endswith('.json') and not modele_3d(p)):
            shutil.copy2(p, os.path.join(SORTIE, 'data', os.path.basename(p))); n += 1
    taille = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(SORTIE) for f in fs)
    print(f'{SORTIE} : {n} fichiers de données, {taille / 1e6:.1f} Mo en tout')


if __name__ == '__main__':
    main()
