"""Construit le site autonome (GitHub Pages, PWA) à partir des sources de l'artifact.
Usage : python3 build_site.py <dossier_source_site> <dossier_sortie>
Ajoute doctype, manifeste, icônes, three.js local, bouton Installer et aide iPhone autour de index.html."""
import sys, re, shutil, os
SRC, OUT = sys.argv[1], sys.argv[2]
# Site installable (PWA) seulement avec --installable. Sans ce drapeau : pas de manifeste ni de bouton Installer,
# et sw.js est remplacé par un service worker qui se désinstalle et vide les caches des appareils déjà installés.
INSTALLABLE = '--installable' in sys.argv
s = open(f'{SRC}/index.html').read()
def R(o, n):
    global s
    assert s.count(o) == 1, o[:60]; s = s.replace(o, n)
R('<title>Atlas anatomique 3D</title>', '''<title>Atlas anatomique 3D</title>
<meta name="description" content="Anatomie humaine en 3D : explore, sépare les organes, quiz et puzzle.">
@@MANIFEST@@<meta name="theme-color" content="#0d7480">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
@@APPLE@@<meta property="og:type" content="website">
<meta property="og:title" content="Atlas anatomique 3D">
<meta property="og:description" content="Anatomie humaine en 3D d’après les cours : fiches, quiz, puzzle et examen blanc. Gratuit.">
<meta property="og:url" content="https://antoinelcs.github.io/atlas-anatomie/">
<meta property="og:image" content="https://antoinelcs.github.io/atlas-anatomie/icons/apercu.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">''')
R('"three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",', '"three": "./vendor/three/three.module.min.js",')
R('"three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"', '"three/addons/controls/": "./vendor/three/addons/",\n  "three/addons/environments/": "./vendor/three/addons/"')
s, n = re.subn(r'(<script type="module" src="app\.js(\?v=[^"]*)?"></script>)', r'\1\n<script src="pwa.js" defer></script>', s); assert n == 1   # ?v= : force les navigateurs à recharger app.js
if INSTALLABLE:
    R('  <button class="btn" id="bReset" type="button" title="Recentrer la vue">', '''  <button class="btn" id="bInstall" type="button" title="Installer l’application sur cet appareil" hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg><span class="lbl">Installer</span></button>
      <button class="btn" id="bReset" type="button" title="Recentrer la vue">''')
    R('<div class="tip" id="tip" hidden></div>', '''<div class="tip" id="tip" hidden></div>

    <div class="install glass" id="installHelp" hidden role="dialog" aria-label="Installer l’application">
      <button class="close" id="installClose" type="button" aria-label="Fermer">×</button>
      <b>Installer sur iPhone ou iPad</b>
      <ol><li>Ouvre ce site dans <b>Safari</b>.</li><li>Touche le bouton <b>Partager</b> (carré avec une flèche vers le haut).</li><li>Choisis <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</li></ol>
      <p>L’atlas s’ouvre ensuite comme une application, même sans connexion pour les sections déjà ouvertes.</p>
    </div>''')
    R('@media (prefers-reduced-motion: reduce)', '''.install { position: fixed; z-index: 7; left: 0; right: 0; margin: 0 auto; width: min(360px, calc(100% - 32px)); box-sizing: border-box; bottom: calc(80px + env(safe-area-inset-bottom, 0px)); padding: 16px 18px; font-size: 14px; line-height: 1.5; }
    .install ol { margin: 8px 0; padding-left: 20px; }
    .install p { margin: 0; font-size: 12.5px; color: var(--muted); }
    @media (prefers-reduced-motion: reduce)''')

s = s.replace('@@MANIFEST@@', '<link rel="manifest" href="manifest.webmanifest">\n' if INSTALLABLE else '')
s = s.replace('@@APPLE@@', '''<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Atlas 3D">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
''' if INSTALLABLE else '')
if not INSTALLABLE:
    # Retire la ligne « Hors ligne » du Guide, qui n'a plus de sens.
    s = re.sub(r'\s*<dt>Hors ligne</dt><dd>.*?</dd>', '', s, count=1)
i = s.index('<div id="scene"')
html = '<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' + s[:i].rstrip() + '\n</head>\n<body>\n' + s[i:].rstrip() + '\n</body>\n</html>\n'
open(f'{OUT}/index.html', 'w').write(html)
for f in os.listdir(SRC):
    if f.endswith('.js'): shutil.copy(f'{SRC}/{f}', f'{OUT}/{f}')
os.makedirs(f'{OUT}/data', exist_ok=True)
for f in os.listdir(f'{SRC}/data'): shutil.copy(f'{SRC}/data/{f}', f'{OUT}/data/{f}')
HERE = os.path.dirname(os.path.abspath(__file__))
shutil.copy(f'{HERE}/pwa-installable.js' if INSTALLABLE else f'{HERE}/pwa-desinstalle.js', f'{OUT}/pwa.js')
shutil.copy(f'{HERE}/sw-pwa.js' if INSTALLABLE else f'{HERE}/sw-desinstalle.js', f'{OUT}/sw.js')
print('ok', 'installable' if INSTALLABLE else 'non installable')
