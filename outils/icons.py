"""Icônes de l'application (PWA) : silhouette blanche et cœur rouge sur fond bleu-vert."""
import sys
from PIL import Image, ImageDraw
OUT = sys.argv[1]
def icon(size, maskable=False, bg=True):
    S = 1024; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    teal, dark = (13, 116, 128, 255), (9, 84, 93, 255)
    if maskable: d.rectangle([0, 0, S, S], fill=teal)
    else: d.rounded_rectangle([0, 0, S - 1, S - 1], radius=230, fill=teal)
    k = 0.78 if maskable else 1.0          # zone sûre des icônes « maskable »
    c = S / 2; f = lambda v: c + (v - c) * k
    W = (247, 251, 251, 255)
    d.ellipse([f(432), f(170), f(592), f(330)], fill=W)                                  # tête
    d.rounded_rectangle([f(352), f(350), f(672), f(700)], radius=int(130 * k), fill=W)   # tronc
    d.rounded_rectangle([f(392), f(640), f(500), f(880)], radius=int(54 * k), fill=W)    # jambes
    d.rounded_rectangle([f(524), f(640), f(632), f(880)], radius=int(54 * k), fill=W)
    d.rounded_rectangle([f(268), f(380), f(344), f(650)], radius=int(38 * k), fill=W)    # bras
    d.rounded_rectangle([f(680), f(380), f(756), f(650)], radius=int(38 * k), fill=W)
    # cœur
    r = 44 * k; x, y = f(560), f(470)
    d.ellipse([x - 2 * r, y - r, x, y + r], fill=(200, 72, 75, 255)); d.ellipse([x - r * 0.2, y - r, x + 1.8 * r, y + r], fill=(200, 72, 75, 255))
    d.polygon([(x - 2 * r + 4, y + r * 0.25), (x + 1.8 * r - 4, y + r * 0.25), (x - 0.1 * r, y + 2.3 * r)], fill=(200, 72, 75, 255))
    return im.resize((size, size), Image.LANCZOS)
icon(192).save(f'{OUT}/icon-192.png'); icon(512).save(f'{OUT}/icon-512.png')
icon(512, maskable=True).save(f'{OUT}/icon-maskable-512.png')
a = icon(180, maskable=True); a.convert('RGB').save(f'{OUT}/apple-touch-icon.png')
icon(32).save(f'{OUT}/favicon-32.png')
