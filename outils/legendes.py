"""Légendes des schémas du cours : repère sur chaque diapo gardée (data/schemas.json) les mots au bout des flèches,
pour que l'atlas puisse les cacher sous une étiquette (mode « Cacher les légendes », un tap en révèle une).

Lancer : python3 outils/legendes.py /mnt/project-files     (dossier des PDF vierges « CM ... .pdf »)
Demande : pip install pymupdf rapidocr_onnxruntime numpy
Écrit data/legendes.json : { "<CM>-<page>": [[x, y, l, h], ...] } en millièmes de la largeur / hauteur de la diapo.

Deux sources :
- le texte du PDF (mots tapés sur la diapo) : gardé s'il touche une figure ou une flèche / un trait, et s'il n'est
  ni le titre, ni une source (Sobotta, Netter, http...), ni une phrase longue du cours ;
- la lecture des images (OCR RapidOCR) pour les légendes imprimées DANS les figures (Netter, Marieb...).
Les lignes proches et alignées sont fusionnées : une légende de 2-3 lignes = une seule étiquette.
COUPES ci-dessous : points où séparer deux légendes voisines que la fusion avait collées en un seul carré.
CORRIGE ci-dessous : retouches à la main diapo par diapo (vérifiées en regardant chaque diapo).
  "+": [(x0, y0, x1, y1), ...] étiquettes ajoutées (mêmes pixels : diapo en 1000 × 750)
  "-": [(x, y), ...] étiquettes retirées (celle qui contient ce point ; ou (x0, y0, x1, y1) : celles centrées dedans)
--verif DOSSIER : dessine les étiquettes numérotées sur chaque diapo dans DOSSIER pour les vérifier.
"""
import glob, json, os, re, sys
import numpy as np
import pymupdf as fitz

racine = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
src = args[0] if args else '/mnt/project-files'
verif = sys.argv[sys.argv.index('--verif') + 1] if '--verif' in sys.argv else None
cache = sys.argv[sys.argv.index('--cache') + 1] if '--cache' in sys.argv else None   # OCR déjà fait (pour retoucher vite)

CORRIGE = {
    '1-14': {'-': [(200, 225), (150, 455)], '+': [(118, 185, 280, 215), (118, 235, 280, 265), (143, 690, 282, 725)]},
    '1-15': {'-': [(390, 168), (835, 167), (400, 300), (800, 300), (765, 300), (850, 240), (760, 412), (840, 665), (420, 635), (420, 686)], '+': [(320, 620, 520, 700)]},
    '1-17': {'-': [(310, 165), (790, 165), (318, 503), (510, 503), (510, 565), (510, 630), (510, 700), (502, 345), (502, 380)], '+': [(455, 330, 550, 395)]},
    '1-19': {'-': [(657, 402)]},
    '1-34': {'-': [(490, 188), (212, 190), (757, 190), (225, 555), (795, 555)]},
    '1-35': {'-': [(470, 200), (470, 247)]},
    '1-49': {'-': [(200, 247), (100, 617), (300, 247), (275, 617)]},
    '1-52': {'-': [(160, 650), (590, 610), (850, 670), (345, 670), (625, 657)]},
    '1-53': {'+': [(40, 170, 212, 222), (8, 337, 210, 390), (55, 503, 210, 555), (70, 585, 210, 640), (75, 660, 210, 715)]},
    '1-54': {'-': [(557, 123)]},
    '1-56': {'-': [(225, 260)], '+': [(698, 382, 780, 412)]},
    '2.1-13': {'-': [(45, 243), (930, 625)]},
    '2.1-19': {'-': [(30, 300, 180, 445), (815, 300, 960, 475), (172, 612), (328, 612)]},
    '2.1-27': {'+': [(430, 130, 735, 162), (455, 455, 618, 487)]},
    '2.1-30': {'-': [(325, 400), (655, 650)]},
    '2.1-42': {'-': [(670, 617)]},
    '2.1-53': {'-': [(750, 193), (685, 225)]},
    '2.1-58': {'-': [(150, 225)]},
    '2.2-22': {'-': [(260, 680), (720, 130), (580, 575)]},
    '2.2-23': {'-': [(240, 605), (780, 325)]},
    '2.2-24': {'-': [(50, 125), (820, 145), (795, 315)]},
    '2.2-25': {'-': [(380, 195)]},
    '2.2-27': {'-': [(100, 145), (660, 730)]},
    '3-2': {'-': [(355, 200, 1000, 480)]},
    '3-4': {'-': [(10, 90, 430, 360)]},
    '3-6': {'+': [(740, 218, 785, 248), (682, 306, 718, 336)]},
    '3-9': {'-': [(25, 105, 440, 740), (840, 70), (480, 660, 940, 740)]},
    '1-55': {'-': [(350, 515)], '+': [(510, 150, 623, 178), (293, 465, 400, 530)]},
    '2.1-6': {'-': [(373, 343)]},
    '3-11': {'-': [(185, 315), (260, 570), (598, 262), (623, 352), (887, 237), (887, 527)], '+': [(893, 168, 945, 195), (893, 408, 935, 435)]},
    '3-16': {'-': [(140, 448), (285, 478)], '+': [(650, 188, 775, 245)]},
    '3-17': {'-': [(880, 668), (920, 98)]},
    '3-18': {'-': [(755, 80), (527, 218)]},
    '3-31': {'-': [(240, 275), (190, 410), (270, 470)]},
    '3-32': {'-': [(110, 515), (400, 577), (400, 605), (720, 695)]},
    '3-34': {'-': [(110, 590)], '+': [(812, 175, 900, 255), (545, 540, 648, 595)]},
    '3-35': {'-': [(215, 205)]},
    '3-40': {'-': [(545, 642)], '+': [(893, 418, 952, 442)]},
    '3-43': {'-': [(555, 137), (865, 137), (717, 100), (680, 622)], '+': [(510, 284, 553, 310), (562, 268, 592, 292)]},
    '3-47': {'-': [(350, 690), (715, 690), (672, 695)]},
    '3-50': {'-': [(155, 95), (235, 197), (130, 227), (355, 713), (607, 328), (828, 318), (567, 510)], '+': [(762, 182, 825, 210), (742, 318, 800, 345)]},
    '3-56': {'-': [(0, 0, 1000, 185), (155, 695)]},
    '3-67': {'-': [(265, 155), (485, 155), (400, 710), (85, 210, 150, 565), (200, 648), (825, 650)]},
    '4-13': {'-': [(208, 130), (538, 458)]},
    '4-15': {'+': [(185, 318, 298, 347)]},
    '4-24': {'-': [(775, 60), (120, 637)]},
    '4-26': {'-': [(90, 125), (258, 142)]},
    '4-27': {'+': [(645, 310, 797, 340)]},
    '4-39': {'-': [(190, 122), (957, 555)]},
    '4-40': {'-': [(110, 100), (270, 130), (220, 400), (200, 672), (200, 700), (225, 240), (780, 105)]},
    '4-47': {'-': [(0, 400, 870, 460), (728, 235), (290, 465), (0, 470, 1000, 750)]},
    '5-5': {'-': [(855, 715), (615, 717), (45, 463)]},
    '5-12': {'-': [(180, 105)]},
    '5-18': {'-': [(243, 105), (265, 345)]},
    '5-33': {'-': [(345, 220)]},
    '5-44': {'-': [(320, 295), (215, 375)]},
    '5-46': {'-': [(0, 140, 700, 750)]},
    '5-49': {'+': [(335, 545, 662, 612)]},
    '5-50': {'+': [(325, 175, 660, 207), (335, 510, 660, 605)]},
    '5-53': {'-': [(923, 198)]},
    '5-56': {'-': [(140, 400), (878, 290)]},
    '5-57': {'-': [(140, 400)]},
    '5-58': {'-': [(140, 400), (904, 285)]},
    '6-5': {'-': [(265, 197), (388, 712), (668, 712)]},
    '6-11': {'-': [(503, 65), (501, 147)]},
    '6-20': {'-': [(325, 145), (300, 240)], '+': [(465, 602, 555, 624)]},
    '6-22': {'-': [(170, 125), (220, 322), (160, 497), (170, 630), (280, 662), (460, 722)]},
    '6-29': {'-': [(425, 147), (390, 183), (580, 215), (745, 262), (115, 655), (140, 727), (905, 550)]},
    '6-31': {'-': [(470, 168), (320, 225), (410, 705)]},
    '6-41': {'-': [(140, 135), (240, 690), (335, 155), (600, 383), (212, 560), (890, 645), (928, 220)]},
    '6-43': {'-': [(300, 332), (310, 520), (308, 705)]},
    '6-45': {'-': [(450, 290), (550, 330), (510, 733), (205, 650), (550, 650)]},
    '6-55': {'-': [(540, 95), (335, 65), (705, 527), (780, 495)]},
    '6-56': {'-': [(0, 40, 1000, 160), (0, 190, 730, 750), (1000, 0, 1000, 0), (700, 670, 1000, 750)]},
    '7-10': {'+': [(390, 357, 432, 390)]},
    '7-12': {'-': [(490, 865), (300, 100, 650, 470)]},
    '7-14': {'-': [(55, 710), (813, 722)], '+': [(5, 335, 60, 358), (20, 660, 72, 685), (545, 370, 592, 398), (718, 350, 752, 375), (560, 488, 595, 515), (563, 622, 605, 648)]},
    '7-15': {'-': [(250, 733), (752, 672)], '+': [(865, 215, 900, 243), (920, 408, 955, 435), (352, 578, 393, 605)]},
    '7-17': {'-': [(350, 240), (365, 297), (695, 257), (745, 330), (750, 370), (748, 445), (885, 568), (830, 200)]},
    '7-23': {'-': [(840, 230), (815, 367), (850, 420), (850, 560), (70, 550), (610, 562)]},
    '7-24': {'-': [(265, 300)]},
    '7-27': {'-': [(110, 210), (110, 310)]},
    '7-31': {'-': [(215, 220), (715, 240), (372, 677)]},
    '7-33': {'-': [(0, 140, 280, 680), (385, 225), (385, 270), (390, 430), (395, 455)]},
    '8-2': {'-': [(510, 162), (570, 472), (365, 358), (365, 610), (438, 670)]},
    '8-6': {'-': [(160, 70), (140, 497), (458, 587), (935, 420), (750, 665), (823, 652), (880, 610)]},
    '8-8': {'-': [(185, 315), (260, 570), (598, 262), (623, 352), (887, 237), (887, 527), (245, 120)], '+': [(893, 168, 945, 195), (893, 408, 935, 435)]},
    '8-10': {'-': [(190, 55)]},
    '8-12': {'-': [(90, 75), (490, 92), (740, 697)]},
    '8-15': {'-': [(170, 120), (765, 50)]},
    '8-32': {'-': [(505, 122)], '+': [(58, 193, 265, 222), (58, 350, 330, 380), (58, 507, 322, 538)]},
    '8-36': {'+': [(365, 350, 525, 380)]},
    '8-42': {'-': [(440, 405)]},
    '9-7': {'-': [(320, 245), (690, 215), (680, 270), (545, 620)]},
    '9-8': {'-': [(200, 82), (790, 82), (485, 388), (70, 420), (325, 422), (920, 422), (600, 717)]},
    '9-12': {'-': [(0, 100, 360, 700), (655, 665), (565, 580)]},
    '9-13': {'-': [(0, 50, 390, 720), (650, 700), (500, 660)]},
    '9-14': {'-': [(215, 85), (795, 82), (497, 405), (60, 423), (338, 420), (640, 423), (920, 420), (610, 713), (350, 717)], '+': [(870, 182, 925, 200)]},
    '9-15': {'-': [(700, 120, 1000, 640), (420, 628)]},
    '9-16': {'-': [(0, 70, 460, 530)], '+': [(598, 165, 665, 195), (595, 417, 660, 445)]},
    '9-17': {'-': [(0, 520, 1000, 750), (60, 290), (60, 437), (65, 575), (265, 180), (855, 192), (365, 490), (653, 490), (940, 490)]},
    '9-29': {'-': [(0, 420, 240, 620)]},
    '9-30': {'-': [(700, 180, 1000, 620), (0, 515, 700, 620), (165, 197), (475, 197)]},
    '9-31': {'-': [(145, 397), (135, 610), (305, 610), (452, 610), (610, 610), (757, 610), (905, 610)]},
    '10-3': {'-': [(255, 140), (280, 492)]},
    '10-5': {'-': [(0, 40, 470, 195), (607, 93), (600, 216)], '+': [(523, 208, 580, 239), (586, 208, 692, 224)]},   # Capillaire sanguin | Vaisseau chylifère (une seule ligne lue)
    '10-6': {'-': [(447, 42)]},
    '10-13': {'-': [(660, 148)]},
    '10-18': {'+': [(62, 72, 120, 85)]},
    '10-19': {'-': [(70, 318), (157, 378), (565, 600)]},
    '10-20': {'-': [(365, 270)]},
    '10-25': {'-': [(195, 120), (180, 195)]},
    '11-3': {'-': [(860, 252), (870, 312), (390, 660), (660, 160)]},
    '11-4': {'-': [(880, 633), (865, 650), (868, 642), (472, 703)], '+': [(756, 280, 990, 305)]},
    '11-6': {'-': [(550, 522)]},
    '11-28': {'-': [(250, 513), (270, 550), (250, 605)], '+': [(225, 503, 331, 541), (222, 543, 334, 617)]},   # Couche de muscle lisse | Couche externe ... (tissu fibreux)
    '11-21': {'-': [(508, 57), (528, 272), (528, 300)]},
    '11-22': {'-': [(158, 87), (685, 668), (195, 588), (210, 620), (390, 682), (390, 727)]},
    '11-32': {'-': [(152, 160), (152, 440), (325, 365), (350, 693)]},
    '11-37': {'-': [(30, 560, 420, 750), (490, 650)]},
    '11-39': {'-': [(130, 135), (365, 652), (785, 355)]},
    '11-40': {'-': [(640, 697), (780, 265)]},
    '11-46': {'-': [(540, 692)]},
    '11-48': {'-': [(150, 218), (470, 635)]},
    '11-49': {'-': [(165, 693)]},
    '11-52': {'-': [(500, 428, 870, 446), (480, 682, 850, 702), (575, 728), (715, 365)]},
    '12-31': {'-': [(185, 505), (810, 510)]},
}

COUPES = {   # légendes voisines que la fusion collait (un carré cachait aussi la réponse du dessus / du dessous) :
             # un point (x, y) entre les deux, en pixels de l'image de vérification (diapo en 1000 × 750) ; revu à l'œil diapo par diapo
    '1-14': [(728, 576), (772, 679)],
    '1-19': [(760, 393), (809, 416), (236, 556), (619, 636), (556, 658)],
    '1-49': [(663, 231), (604, 715), (602, 729)],
    '1-53': [(692, 300)],
    '1-55': [(329, 620)],
    '1-56': [(722, 583), (696, 691), (696, 718)],
    '2.1-6': [(374, 508), (381, 520), (368, 532), (404, 541), (372, 544), (577, 522), (913, 605)],
    '2.1-39': [(731, 433), (742, 450), (722, 468), (775, 481), (729, 486)],
    '2.1-49': [(59, 463), (509, 574)],
    '2.2-19': [(44, 436)],
    '2.2-22': [(157, 581)],
    '3-9': [(567, 500)],
    '3-16': [(921, 287), (722, 529), (688, 542), (727, 564), (694, 577), (739, 597), (53, 561), (55, 614)],
    '3-17': [(907, 266)],
    '3-18': [(537, 284), (546, 320)],
    '3-31': [(946, 243)],
    '3-32': [(750, 360)],
    '3-35': [(721, 597)],
    '3-40': [(625, 411)],
    '3-47': [(820, 505), (814, 595)],
    '3-50': [(854, 491)],
    '3-67': [(201, 463)],
    '4-13': [(891, 189), (896, 207), (892, 225), (897, 244)],
    '4-24': [(737, 263)],
    '4-27': [(350, 373), (304, 463), (271, 550)],
    '5-5': [(616, 201)],
    '5-48': [(500, 621)],
    '5-49': [(498, 581)],
    '5-50': [(497, 546), (497, 575)],
    '5-57': [(878, 270)],
    '5-58': [(941, 293)],
    '6-11': [(226, 622), (225, 653), (750, 636), (809, 648)],
    '6-27': [(466, 713)],
    '6-31': [(795, 295)],
    '6-43': [(174, 284)],
    '7-23': [(172, 622), (157, 646), (175, 671)],
    '7-32': [(191, 203), (126, 225)],
    '8-2': [(158, 274), (141, 517)],
    '8-10': [(926, 533)],
    '8-17': [(658, 504), (781, 588), (700, 610)],
    '8-22': [(583, 618), (582, 642), (582, 667)],
    '8-29': [(701, 438), (906, 535)],
    '8-32': [(914, 304), (652, 325)],
    '8-36': [(112, 248)],
    '8-42': [(781, 143), (761, 609)],
    '9-8': [(308, 219), (911, 223), (559, 527)],
    '9-14': [(897, 232)],
    '10-5': [(233, 534)],
    '10-6': [(257, 563)],
    '10-18': [(478, 151), (342, 401), (328, 420)],
    '10-22': [(233, 532), (233, 567)],
    '11-1': [(714, 391), (728, 413), (720, 544)],
    '11-4': [(683, 321), (127, 360), (705, 379), (175, 520)],
    '11-21': [(243, 151), (234, 329), (222, 338), (235, 347), (307, 410)],
    '11-22': [(892, 149), (902, 161), (775, 206), (802, 209)],
    '11-32': [(534, 231)],
    '11-37': [(834, 350), (804, 371), (167, 371), (163, 391), (171, 422), (830, 445), (828, 495), (833, 526), (822, 543), (802, 559), (822, 576)],
    '11-43': [(591, 342), (56, 434), (615, 519)],
    '11-46': [(175, 505), (908, 667)],
    '11-49': [(810, 511), (775, 604)],
    '11-52': [(702, 447)],
    '12-7': [(379, 489), (380, 512), (374, 551)],
    '12-9': [(835, 656)],
    '12-18': [(516, 669)],
}

COLLES = {   # l'inverse : deux lignes d'UNE légende que le repérage des traits / puces séparait à tort (même repère que COUPES)
    '2.1-20': [(155, 482)], '2.1-53': [(550, 501)], '7-12': [(90, 436)], '7-33': [(560, 401)], '8-18': [(930, 327)],
    '9-20': [(850, 594)], '9-31': [(65, 309)], '11-3': [(50, 482)], '11-39': [(560, 403), (580, 468)], '11-43': [(600, 247)],
    '12-9': [(230, 501), (230, 532)], '12-18': [(525, 693)],
}

SOURCE = re.compile(r'sobotta|netter|adam\b|kamina|rouvi|marieb|tortora|elsevier|dauber|gray|http|www\.|\.com|\.fr\b|©|copyright|'
                    r'science ?so|wise ?geek|ucl ?ouvain|louvain|biorender|univadis|thieme|rohen|machado|craig|moore|dalley|encyclop|britannica|sciencesource|shutterstock|wikipedia|pearson|benjamin|cummings|mcgraw|wiley|masson|'
                    r'\bd.apr[eè]s\b|\bsource\b|\bfig(ure)?\.? ?\d', re.I)

ORIENT = r'\s*(v\.? ?(ant|post|lat|sup|inf|m[ée]d)\w*\.?|vue (ant|post|lat|sup|inf|m[ée]d)\w*|sup|inf|ant|post|lat|m[ée]d|d|g|[DG] ?[↔←→-]+ ?[DG])\.?\s*'
PUCE = r'\s*[•▪►➢➤✓\uf0a7\uf0d8\uf0b7\uf0fc\uf06e]'

def cm_de(f):
    m = re.match(r'CM ?(\d+(?:\.\d+)?)', os.path.basename(f)); return m and m.group(1)

def aire(b): return max(0, b[2] - b[0]) * max(0, b[3] - b[1])
def inter(a, b): return aire((max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])))
def dist(b, p):  # distance d'un point à une boîte
    return np.hypot(max(b[0] - p[0], 0, p[0] - b[2]), max(b[1] - p[1], 0, p[1] - b[3]))

def traits(page, textes):
    """Points des flèches / traits de repère (pas les fonds, les cadres, ni le texte dessiné en traits)."""
    pts = []; W, H = page.rect.width, page.rect.height
    for g in page.get_drawings():
        r = g['rect']; items = g['items']
        if r.width * r.height > 0.15 * W * H or max(r.width, r.height) < 12: continue
        if all(i[0] == 're' for i in items) and min(r.width, r.height) > 12: continue          # cadre
        rb = (r.x0, r.y0, r.x1, r.y1)
        if any(inter(rb, t) > 0.7 * max(aire(rb), 1) for t in textes): continue             # lettres dessinées
        if r.height < 4 and any(t[0] - 4 <= r.x0 and r.x1 <= t[2] + 4 and t[3] - 4 <= r.y0 <= t[3] + 6 for t in textes): continue   # soulignement
        for i in items:
            if i[0] == 'l': pts += [(i[1].x, i[1].y), (i[2].x, i[2].y)]
            elif i[0] == 'c': pts += [(i[1].x, i[1].y), (i[4].x, i[4].y)]
            elif i[0] == 're': pts += [(i[1].x0, i[1].y0), (i[1].x1, i[1].y1)]
    return pts

def figures(page):
    W, H = page.rect.width, page.rect.height
    return [im['bbox'] for im in page.get_image_info() if aire(im['bbox']) > 0.03 * W * H]

def lignes_pdf(page):
    L = []
    for b in page.get_text('dict')['blocks']:
        if b['type'] != 0: continue
        for l in b['lines']:
            t = ''.join(s['text'] for s in l['spans']).strip()
            if not t or not re.search(r'\w', t): continue
            # bornes serrées : seulement les morceaux qui ont du texte
            sp = [s for s in l['spans'] if s['text'].strip()]
            x0 = min(s['bbox'][0] for s in sp); x1 = max(s['bbox'][2] for s in sp)
            y0 = min(s['bbox'][1] for s in sp); y1 = max(s['bbox'][3] for s in sp)
            L.append({'b': (x0, y0, x1, y1), 't': t, 'taille': max(s['size'] for s in sp)})
    return L

def candidats(res, pdf, page):
    """Lignes de texte de la diapo : celles lues dans l'image rendue (OCR, voit aussi le texte dessiné en traits
    et les légendes imprimées dans les figures), plus les lignes du PDF que l'OCR n'a pas vues."""
    L = []
    for quad, t, sc in res:
        xs = [q[0] for q in quad]; ys = [q[1] for q in quad]
        b = (min(xs), min(ys), max(xs), max(ys))
        if sc < 0.65 or len(re.findall(r'[A-Za-zÀ-ÿ0-9]', t)) < 1: continue
        lies = [c for c in pdf if inter(b, c['b']) > 0.3 * min(aire(b), aire(c['b']))]
        taille = max([c['taille'] for c in lies], default=0) or (b[3] - b[1]) / 1.15
        L.append({'b': b, 't': ' '.join([t] + [c['t'] for c in lies]), 'taille': taille, 'mots': len(t.split()), 'pdf_t': [c['t'] for c in lies], 'o': t})
    for c in pdf:   # l'OCR rate surtout les lettres isolées (« E », « Th ») ; un texte plus long qu'elle n'a pas vu est caché derrière une image
        if len(c['t']) <= 3 and not any(inter(c['b'], o['b']) > 0.5 * aire(c['b']) for o in L):
            L.append({**c, 'mots': len(c['t'].split())})
    return L

def exclu(c, page):
    t, b = c['t'], c['b']; W, H = page.rect.width, page.rect.height
    if SOURCE.search(t) or re.search(r'SCIE|URCE|SOUR', t): return True
    if any(re.match(PUCE, x) for x in [t] + c.get('pdf_t', [])): return True                # puce : phrase du cours
    if any(re.fullmatch(ORIENT, x, re.I) for x in [c.get('o', t)] + c.get('pdf_t', [])): return True   # repère d'orientation
    if b[3] < 0.2 * H and c['taille'] >= 23: return True                        # titre de la diapo
    if re.fullmatch(r'\d{1,3}', c['t'].split()[0]) and b[1] > 0.9 * H and b[0] > 0.85 * W: return True   # numéro de diapo
    return False

def legende(c, page, figs, pts):
    b = c['b']
    sur_fig = any(inter(b, f) > 0.5 * aire(b) for f in figs)
    pres_trait = any(dist(b, p) < 22 for p in pts)
    pres_fig = any(dist(f, ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)) < 45 for f in figs)
    return sur_fig or pres_trait or (pres_fig and c['mots'] <= 5)

def titre_figure(L, figs):
    """Titre écrit dans une figure (« Microscopic Structure of Compact Bone ») : bien plus grand que ses légendes."""
    dans = [c for c in L if c['ok'] and any(inter(c['b'], f) > 0.5 * aire(c['b']) for f in figs)]
    if len(dans) < 3: return L
    med = float(np.median([c['b'][3] - c['b'][1] for c in dans]))
    return [c for c in L if not (c in dans and c['b'][3] - c['b'][1] > 1.7 * med and len(c['t']) > 10)]

def visible(b, rendu):
    """Du texte du PDF peut être caché derrière une image : on regarde s'il y a des contrastes à cet endroit."""
    x0, y0, x1, y1 = (max(0, int(v * 2)) for v in b)
    zone = rendu[y0:y1 + 1, x0:x1 + 1]
    return zone.size and float(zone.std()) > 12

def encre(rendu, x0, y0, x1, y1):
    """Masque des pixels « d'encre » (qui tranchent sur le fond médian) dans une zone en points PDF (rendu × 2)."""
    z = rendu[max(0, int(y0 * 2)):max(0, int(y1 * 2)) + 1, max(0, int(x0 * 2)):max(0, int(x1 * 2)) + 1].astype(np.int16)
    if not z.size: return None
    fond = np.median(z.reshape(-1, 3), axis=0)
    return np.abs(z - fond).max(axis=2) > 60

def separateur(rendu, haut, bas):
    """Trait horizontal (bord d'une case de tableau) entre deux lignes de texte l'une sous l'autre : il dépasse
    largement des deux côtés du texte (un simple soulignement, lui, s'arrête avec le mot)."""
    h = min(haut[3] - haut[1], bas[3] - bas[1])
    x0, x1 = min(haut[0], bas[0]) - 1.5 * h, max(haut[2], bas[2]) + 1.5 * h
    m = encre(rendu, max(0, x0), haut[3] - 0.12 * h, x1, bas[1] + 0.12 * h)
    return m is not None and m.shape[1] > 4 and bool((m.mean(axis=1) > 0.85).any())

def puce(rendu, b):
    """Puce ronde (● dessinée dans l'image) juste à gauche d'une ligne : début d'un nouvel élément de liste."""
    h = b[3] - b[1]; cy = (b[1] + b[3]) / 2
    for d in (0.25, 0.45, 0.65, 0.85):    # la puce peut être un peu plus loin de la ligne
        x1 = b[0] - d * h; x0 = x1 - 0.6 * h
        m = encre(rendu, x0 - 0.25 * h, cy - 0.55 * h, x1 + 0.25 * h, cy + 0.55 * h)
        if m is None or m.shape[0] < 8 or m.shape[1] < 8: continue
        H, W = m.shape; c = m[int(H * .3):int(H * .7) + 1, int(W * .3):int(W * .7) + 1]
        bord = np.concatenate([m[:2].ravel(), m[-2:].ravel(), m[:, :2].ravel(), m[:, -2:].ravel()])
        if c.size and c.mean() > 0.7 and bord.mean() < 0.1: return True
    return False

def trait_au_bord(rendu, c):
    """Trait de repère qui part du bord gauche ou droit de la ligne, à mi-hauteur : la ligne est une légende à elle
    seule (dans une liste de légendes empilées, chacune a son trait)."""
    t = c.get('o', c['t']).strip()
    if re.match(r'^[-–—_]', t) or re.search(r'[-–—_]$', t): return True
    b = c['b']; h = b[3] - b[1]; cy = (b[1] + b[3]) / 2
    for x0, x1 in ((b[0] - 1.1 * h, b[0] - 0.08 * h), (b[2] + 0.08 * h, b[2] + 1.1 * h)):
        m = encre(rendu, x0, cy - 0.75 * h, x1, cy + 0.75 * h)
        if m is None or m.shape[0] < 8 or m.shape[1] < 6: continue
        H = m.shape[0]; mil = m[int(H * .3):int(H * .7) + 1]
        if mil.any(axis=0).mean() > 0.85 and m.mean() < 0.3 and m[:int(H * .15)].mean() < 0.15 and m[-int(H * .15):].mean() < 0.15:
            return True
    return False

def fusion(L, rendu=None, coupes=(), tout=False, colles=()):
    """Lignes l'une sous l'autre (même légende sur 2-3 lignes) → une boîte.
    Jamais à travers un trait de tableau, ni quand la ligne du dessous commence par une puce, ni à travers une
    coupe faite à la main (COUPES : point entre deux légendes voisines qu'il faut séparer)."""
    L = sorted(L, key=lambda c: c['b'][1]); g = []
    if rendu is not None:
        for c in L: c['trait'] = trait_au_bord(rendu, c)
    def coupe(kb, b, coupes=coupes):
        for (x, y) in coupes:
            ux0, ux1 = min(kb[0], b[0]), max(kb[2], b[2])
            entre_y = min(kb[3], b[3]) - 0.6 * (b[3] - b[1]) <= y <= max(kb[1], b[1]) + 0.6 * (b[3] - b[1])
            if ux0 <= x <= ux1 and entre_y and min((kb[1] + kb[3]) / 2, (b[1] + b[3]) / 2) <= y <= max((kb[1] + kb[3]) / 2, (b[1] + b[3]) / 2): return True
            uy0, uy1 = min(kb[1], b[1]), max(kb[3], b[3])
            if uy0 <= y <= uy1 and min(kb[2], b[2]) - 2 <= x <= max(kb[0], b[0]) + 2: return True
        return False
    for c in L:
        b = c['b']; h = b[3] - b[1]
        for k in g:
            kb = k['b']; kh = k['h']
            dy = b[1] - kb[3]
            chev = min(b[2], kb[2]) - max(b[0], kb[0])
            alignes = abs(b[0] - kb[0]) < 1.2 * h or abs((b[0] + b[2]) - (kb[0] + kb[2])) / 2 < 1.2 * h or abs(b[2] - kb[2]) < 1.2 * h
            dx = max(b[0] - kb[2], kb[0] - b[0] - (b[2] - b[0]))   # écart horizontal sur la même ligne
            meme_ligne = abs((b[1] + b[3]) - (kb[1] + kb[3])) / 2 < 0.35 * h and dx < 0.9 * h
            dessous = not meme_ligne and -0.3 * h < dy < 0.6 * min(h, kh) and chev > -0.2 * h and alignes and abs(h - kh) < 0.45 * max(h, kh)
            if dessous and rendu is not None and (separateur(rendu, k['der'], b) or puce(rendu, b) or c.get('trait')) and not coupe(kb, b, colles): continue
            if (meme_ligne or dessous) and coupe(kb, b): continue
            if meme_ligne or dessous:
                k['b'] = (min(b[0], kb[0]), min(b[1], kb[1]), max(b[2], kb[2]), max(b[3], kb[3])); k['h'] = h
                if dessous: k['der'] = b
                k['ok'] = k['ok'] or c['ok']; k['long'] = k['long'] or c['long']; k['n'] += 1; k['fig'] = k['fig'] and c['fig']; break
        else:
            g.append({'b': b, 'h': h, 'der': b, 'ok': c['ok'], 'long': c['long'], 'n': 1, 'fig': c['fig']})
    # une légende sur plusieurs lignes est gardée entière si l'une de ses lignes touche la figure ou une flèche ;
    # un bloc qui contient une phrase (plus de 7 mots) est du texte du cours, pas une légende
    # (de même un bloc de 4 lignes ou plus hors des figures)
    return [k['b'] for k in g if tout or (k['ok'] and not k['long'] and (k['n'] < 4 or k['fig']))]

def sans_chevauchement(B):
    """Deux carrés ne se recouvrent jamais : sinon, une fois l'un retourné, le bord de l'autre cache encore le haut
    ou le bas des lettres voisines. Doublon (recouvrement de plus de la moitié) → un seul carré ; sinon la frontière
    passe au milieu de la zone commune."""
    B = [list(b) for b in B]
    for _ in range(4):
        change = False
        for i in range(len(B)):
            for j in range(i + 1, len(B)):
                a, b = B[i], B[j]
                if not a or not b: continue
                ow, oh = min(a[2], b[2]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[1], b[1])
                if ow <= 0 or oh <= 0: continue
                change = True
                if ow * oh > 0.5 * min(aire(a), aire(b)):
                    B[i] = [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])]; B[j] = None
                elif oh <= ow:
                    h_, l_ = (a, b) if a[1] < b[1] else (b, a)
                    mi = (max(a[1], b[1]) + min(a[3], b[3])) / 2; h_[3] = mi; l_[1] = mi
                else:
                    g_, d_ = (a, b) if a[0] < b[0] else (b, a)
                    mi = (max(a[0], b[0]) + min(a[2], b[2])) / 2; g_[2] = mi; d_[0] = mi
        B = [b for b in B if b]
        if not change: break
    return [tuple(b) for b in B]

def main():
    pages = json.load(open(os.path.join(racine, 'data', 'schemas.json')))['pages']
    pdfs = {cm_de(f): f for f in glob.glob(os.path.join(src, 'CM*.pdf'))}
    ocr = json.load(open(cache)) if cache and os.path.exists(cache) else {}
    moteur = None
    sortie = {}
    for cm, L in pages.items():
        d = fitz.open(pdfs[cm])
        for n in L:
            cle = f'{cm}-{n}'; p = d[n - 1]
            W, H = p.rect.width, p.rect.height
            if cle not in ocr:
                if moteur is None:
                    from rapidocr_onnxruntime import RapidOCR
                    moteur = RapidOCR()
                z = 2400 / W
                pix = p.get_pixmap(matrix=fitz.Matrix(z, z), alpha=False)
                res, _ = moteur(np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, 3))
                ocr[cle] = [[[[q[0] / z, q[1] / z] for q in b], t, float(s)] for b, t, s in (res or [])]
            pdf = lignes_pdf(p)
            tous = candidats(ocr[cle], pdf, p)
            figs, pts = figures(p), traits(p, [c['b'] for c in tous])
            pix = p.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
            rendu = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, 3)
            cands = [c for c in tous if not exclu(c, p) and visible(c['b'], rendu)]
            for c in cands: c['fig'] = any(inter(c['b'], f) > 0.5 * aire(c['b']) for f in figs); c['ok'] = legende(c, p, figs, pts); c['long'] = c['mots'] > 7 or bool(re.match(r'\s*▲', c['t']))
            cands = titre_figure(cands, figs)
            corr = CORRIGE.get(cle, {})
            k = W / 1000   # CORRIGE est en pixels de l'image de vérification (diapo en 1000 × 750)
            ote = lambda b: any((len(r) == 2 and b[0] <= r[0] * k <= b[2] and b[1] <= r[1] * k <= b[3]) or
                                (len(r) == 4 and r[0] * k <= (b[0] + b[2]) / 2 <= r[2] * k and r[1] * k <= (b[1] + b[3]) / 2 <= r[3] * k)
                                for r in corr.get('-', []))
            # 1) fusion simple : quels blocs sont des légendes (règles et retraits à la main ci-dessus réglés dessus)
            dans = lambda b, o: o[0] - 1 <= (b[0] + b[2]) / 2 <= o[2] + 1 and o[1] - 1 <= (b[1] + b[3]) / 2 <= o[3] + 1
            gardes = [b for b in fusion(cands) if not ote(b)]
            # 2) chaque bloc gardé est recoupé là où il collait deux légendes voisines (case de tableau, puce, coupe
            #    à la main) : un carré ne cache plus la réponse du dessus / du dessous
            coupes = [(x * k, y * k) for x, y in COUPES.get(cle, [])]
            boites_auto = fusion(cands)
            colles = [(x * k, y * k) for x, y in COLLES.get(cle, [])]
            boites = [f for o in gardes for f in fusion([c for c in cands if dans(c['b'], o)], rendu, coupes, tout=True, colles=colles)]
            boites += [tuple(v * k for v in r) for r in corr.get('+', [])]
            m = 2.5   # marge autour des lettres
            boites = sans_chevauchement([(max(0, b[0] - m), max(0, b[1] - m), min(W, b[2] + m), min(H, b[3] + m)) for b in boites])
            # bords arrondis un à un : deux carrés qui se touchent gardent un bord commun (pas 1 ‰ de recouvrement)
            mil = [[round(b[0] / W * 1000), round(b[1] / H * 1000), round(b[2] / W * 1000), round(b[3] / H * 1000)] for b in boites]
            sortie[cle] = [[x0, y0, x1 - x0, y1 - y0] for x0, y0, x1, y1 in mil]
            if verif: dessiner(p, boites_auto, boites, os.path.join(verif, f'{cle}.png'))
        print(f'CM {cm} :', sum(len(sortie[f"{cm}-{n}"]) for n in L), 'légendes')
    if cache: json.dump(ocr, open(cache, 'w'))
    with open(os.path.join(racine, 'data', 'legendes.json'), 'w') as f:
        json.dump(sortie, f, separators=(',', ':'))
    print('data/legendes.json :', sum(len(v) for v in sortie.values()), 'légendes sur', len(sortie), 'diapos')

def dessiner(p, auto, boites, chemin):
    """Image de vérification : en bleu les étiquettes gardées, en gris celles ôtées à la main (CORRIGE)."""
    from PIL import Image, ImageDraw
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    z = 1000 / p.rect.width
    pix = p.get_pixmap(matrix=fitz.Matrix(z, z), alpha=False)
    im = Image.frombytes('RGB', (pix.width, pix.height), pix.samples); dr = ImageDraw.Draw(im)
    for b in auto:
        if b not in boites: dr.rectangle([v * z for v in b], outline=(150, 150, 150), width=2)
    for b in boites:
        dr.rectangle([v * z for v in b], outline=(0, 200, 255), width=3)
    im.save(chemin)

if __name__ == '__main__':
    main()
