"""Petit bassin féminin modelé dans Blender (sans écran), calé sur les repères osseux et viscéraux de l'atlas.
Usage : <python avec bpy> bassin_feminin.py <dossier_stl_bodyparts3d>
Écrit SYNvessie_f, SYNvagin, SYNcol, SYNuretre_f, SYNvulve_* et SYNlig_* (mm, repère patient : x vers la gauche,
y vers l'arrière, z vers le haut).

Repères mesurés sur le modèle (coupe sagittale x = 0, bassin féminin de convert.py femme()) :
  symphyse pubienne : bord inférieur z 797, face postérieure y -121, face antérieure y -142
  rectum : face antérieure y -56 de z 800 à 840 ; canal anal jusqu'à z 756, anus vers (0, -40, 752)
  vessie BodyParts3D (modèle masculin) : de y -139 (avant) à y -56 (arrière), elle touche le rectum.
Disposition visée, d'après la coupe sagittale du cours (CM 11, diapo 46) :
  vessie derrière la symphyse ; vagin entre vessie et rectum, oblique en haut et en arrière (environ 65°) ;
  col qui entre dans le haut du vagin par sa face antérieure (fornix postérieur plus profond) ; utérus antéversé
  couché sur le dôme de la vessie ; urètre devant le vagin, derrière la symphyse ; vestibule sous l'arcade pubienne
  avec, d'avant en arrière : clitoris, ostium de l'urètre, ostium du vagin ; périnée entre vestibule et anus."""
import sys, math, numpy as np, bpy, bmesh
from mathutils import Vector

SRC = sys.argv[-1].rstrip('/')

def vide():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for c in (bpy.data.meshes, bpy.data.curves, bpy.data.metaballs):
        for b in list(c): c.remove(b)

def exporter(objs, nom):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.wm.stl_export(filepath=f'{SRC}/SYN{nom}.stl', export_selected_objects=True, apply_modifiers=True, ascii_format=False)
    n = sum(len(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh().polygons) for o in objs)
    print('écrit', nom, n)

def en_maillage(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH'); return bpy.context.view_layer.objects.active

def catmull(ctrl, n=10):
    c = np.asarray(ctrl, float); c = np.vstack([c[0], c, c[-1]]); out = []
    for i in range(1, len(c) - 2):
        p0, p1, p2, p3 = c[i - 1], c[i], c[i + 1], c[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(c[-2]); return np.array(out)

def tube(nom, pts, rx, ry=None, axe_y=(0, 1, 0), lisse=1, sec=24):
    """Tube lisse le long d'une spline passant par pts ; section elliptique : rx selon x, ry selon axe_y (rayons par point).
    Maillage construit directement, puis subdivision de surface de Blender pour l'arrondir."""
    n = len(pts); rx = np.broadcast_to(np.asarray(rx, float), (n,)); ry = rx if ry is None else np.broadcast_to(np.asarray(ry, float), (n,))
    C = catmull(pts); m_ = len(C); u = np.linspace(0, n - 1, m_)
    RX = np.interp(u, np.arange(n), rx); RY = np.interp(u, np.arange(n), ry)
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    ay = np.array(axe_y, float); V = []
    for k in range(m_):
        ey = ay - (ay @ T[k]) * T[k]
        if np.linalg.norm(ey) < 1e-6: ey = np.cross(T[k], [1, 0, 0])
        ey /= np.linalg.norm(ey); ex = np.cross(ey, T[k])
        for j in range(sec):
            a = 2 * math.pi * j / sec; V.append(C[k] + ex * math.cos(a) * RX[k] + ey * math.sin(a) * RY[k])
    F = []
    for k in range(m_ - 1):
        for j in range(sec):
            p, q = k * sec + j, k * sec + (j + 1) % sec; F.append((p, q, q + sec, p + sec))
    c0, c1 = len(V), len(V) + 1; V += [C[0], C[-1]]; last = (m_ - 1) * sec
    for j in range(sec):
        F.append((c0, (j + 1) % sec, j)); F.append((c1, last + j, last + (j + 1) % sec))
    me = bpy.data.meshes.new(nom); me.from_pydata([tuple(v) for v in V], [], F); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nom, me); bpy.context.collection.objects.link(o)
    if lisse:
        mod = o.modifiers.new('sub', 'SUBSURF'); mod.levels = lisse; mod.render_levels = lisse
    return o

def boules(nom, elems, seuil=0.6, res=1.2):
    """Métaboules : elems = liste de (centre, rayon, (sx, sy, sz) ellipsoïde ou None, rotation euler ou None)."""
    mb = bpy.data.metaballs.new(nom); mb.resolution = res; mb.render_resolution = res; mb.threshold = seuil
    for c, r, s, rot in elems:
        e = mb.elements.new(); e.co = Vector(c); e.radius = r
        if s: e.type = 'ELLIPSOID'; e.size_x, e.size_y, e.size_z = s
        if rot: from mathutils import Euler; e.rotation = Euler(rot).to_quaternion()
    o = bpy.data.objects.new(nom, mb); bpy.context.collection.objects.link(o)
    return en_maillage(o)

def lire_stl(fid):
    bpy.ops.wm.stl_import(filepath=f'{SRC}/{fid}.stl'); return bpy.context.selected_objects[0]

def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)

vide()
# ---------------------------------------------------------------- vessie féminine
# BodyParts3D n'a qu'une vessie d'homme : vue d'en haut elle est triangulaire, pointue vers l'avant (apex), et plaquée
# contre le rectum. Chez la femme, la vessie (vide ou peu remplie) est arrondie, plus large que haute, aplatie en haut là
# où l'utérus antéversé repose sur elle, sa base posée sur la paroi antérieure du vagin et du col, et elle reste derrière
# le pubis. On la modèle donc directement : superellipsoïde, puis contraintes douces (smin / smax) contre les voisins.
def smin(a,b,k=2.5): return -k*np.logaddexp(-a/k,-b/k)
def smax(a,b,k=2.5): return k*np.logaddexp(a/k,b/k)
def ss(e0,e1,x): t=np.clip((x-e0)/(e1-e0),0,1); return t*t*(3-2*t)
C=np.array([0,-107.0,814.0]); A=np.array([31.,21.,27.])
# face postérieure du pubis (y du premier os rencontré vers l'avant depuis le petit bassin), par |x| (lignes) et z (colonnes)
PZ=np.arange(778,830,4.0); PX=np.arange(0,37,6.0)
PG=np.array([[-170,-170,-108,-112,-117,-120,-123,-126,-131,-138,-170,-170,-170],
 [-170,-170,-108,-112,-117,-120,-123,-126,-131,-138,-170,-170,-170],
 [-170,-170,-111,-113,-116,-119,-122,-126,-131,-138,-170,-170,-170],
 [-105,-103,-105,-108,-112,-116,-120,-124,-130,-138,-170,-170,-170],
 [-109,-96,-100,-105,-110,-113,-117,-121,-126,-138,-170,-170,-170],
 [-105,-106,-95,-108,-113,-116,-116,-117,-121,-130,-170,-170,-170],
 [-97,-100,-98,-170,-170,-170,-123,-118,-117,-119,-170,-170,-170]],float)
def pubis(x, z):   # interpolation bilinéaire dans PG
    u = np.clip(np.abs(x), 0, 36) / 6.0; v = (np.clip(z, 778, 826) - 778) / 4.0
    i = np.minimum(u.astype(int), len(PX) - 2); j = np.minimum(v.astype(int), len(PZ) - 2); fu = u - i; fv = v - j
    return (PG[i, j] * (1 - fu) * (1 - fv) + PG[i + 1, j] * fu * (1 - fv) + PG[i, j + 1] * (1 - fu) * fv + PG[i + 1, j + 1] * fu * fv)
def forme(S):
    s=S.copy()
    # superellipsoïde légèrement « carrée » vue d'en haut (p=2.4), arrondie de profil
    p=2.4; r=(np.abs(s[:,0])**p+np.abs(s[:,1])**p)**(1/p); rr=np.hypot(s[:,0],s[:,1])
    f=np.where(r>1e-9, rr/np.maximum(r,1e-9),1)
    s[:,0]*=f; s[:,1]*=f
    P=C+s*A
    x,y,z=P.T
    # dôme un peu plus large en arrière qu'en avant (base sur le vagin), avant plus étroit en bas
    # paroi postérieure : contre la face antérieure du vagin / col (2 mm de marge), un peu plus en arrière sur les côtés
    vf=np.interp(z,[784,790,802,814,820,826,832,838,846],[-92,-89.9,-84.7,-79.8,-77.5,-80,-84,-88,-88])
    Yb=vf-2.0+5.0*ss(13,24,np.abs(x))
    y=smin(y,Yb,2.0)
    # dessus : sous le corps de l'utérus (antéversé, couché sur le dôme)
    ut=np.interp(y,[-130,-122,-114,-106,-98,-90,-80],[862,853.2,847.4,843.7,840.8,837.6,837])+ (np.abs(x)/15)**2*5
    z=smin(z,ut-1.5,2.0)
    # avant : derrière le pubis (face postérieure)
    y=smax(y,pubis(x,z)+3.0,2.0)
    # col : petit entonnoir vers l'urètre
    d2=(x/7)**2+((y+104)/7)**2
    z=z-2.5*np.exp(-d2)*ss(0,1,(800-z)/8)
    return np.stack([x,y,z],1)
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1.0)
S = np.array([v.co[:] for v in bm.verts]); P = forme(S)
for v, c in zip(bm.verts, P): v.co = Vector(c)
me = bpy.data.meshes.new('vessie_f'); bm.to_mesh(me); bm.free()
ves = bpy.data.objects.new('vessie_f', me); bpy.context.collection.objects.link(ves)
exporter([ves], 'vessie_f')
print('vessie_f boîte', P.min(0).round(1), P.max(0).round(1))
def sur_vessie(p): return P[np.argmin(np.linalg.norm(P - np.asarray(p, float), axis=1))]
# Ostiums des uretères : angles postéro-latéraux de la base (trigone), sur la paroi qui repose sur le vagin
OST = {-1: sur_vessie([-17, -80, 811]), 1: sur_vessie([17, -80, 811])}
NECK = P[np.argmin(P[:, 2])]          # col de la vessie : bas de l'entonnoir, au-dessus de l'urètre
for nom, p in (('ostium uretère droit', OST[-1]), ('ostium uretère gauche', OST[1]), ('col', NECK)):
    print('repère vessie_f', nom, p.round(1))
# Uretères féminins : ils passent à côté du col et du haut du vagin (à 1,5 cm environ) puis s'avancent vers la vessie.
# On garde l'uretère de l'atlas jusqu'à z 824 (là où il quitte la paroi du bassin) et on le prolonge jusqu'à l'ostium.
for fid, nom, s, haut in (('SYNuretere_d', 'uretere_d_f', -1, (-27.0, -57.1, 825.6)), ('FMA15572', 'uretere_g_f', 1, (27.1, -53.5, 826.3))):
    vide(); u = lire_stl(fid); bm = bmesh.new(); bm.from_mesh(u.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < 824.5], context='FACES'); bm.to_mesh(u.data); bm.free()
    ost = OST[s]; h = np.array(haut); fin = ost + np.array([-s * 1.5, -3, -0.5])   # finit dans la paroi de la vessie
    t = tube('ext', [h + [0, 0, 2], h + [s * 1, -6, -4], (h + fin) / 2 + [s * 3, 0, -1], fin], rx=[2.4, 2.4, 2.2, 2.0], lisse=1, sec=14)
    exporter([u, t], nom); print(nom, 'ostium', ost.round(1))
vide()

# ---------------------------------------------------------------- vagin, col, urètre
OV = np.array([0, -101.0, 757.5])     # ostium du vagin, dans le vestibule (sur la fente vulvaire)
OU = np.array([0, -116.0, 763.5])     # ostium externe de l'urètre, 1,5 cm devant
# Axe du vagin : en haut et en arrière (environ 65° sur l'horizontale), légèrement concave vers l'avant ; environ 7,5 cm
vag_pts = [OV, (0, -93, 772), (0, -85, 790), (0, -77, 808), (0, -71, 822), (0, -66, 832)]
vag = tube('vagin', vag_pts, rx=[9, 11, 12, 12.5, 13.5, 13], ry=[3.5, 4.2, 4.6, 4.8, 5.4, 5.0], axe_y=(0, 1, 0))
exporter([vag], 'vagin'); vide()
# Utérus antéversé et antéfléchi : le corps est couché vers l'avant sur le dôme de la vessie, le col part vers le bas et
# l'arrière et entre dans le dôme du vagin par sa face antérieure (fornix postérieur plus profond, derrière le col).
IST = np.array([0, -82.0, 843])        # isthme
AXC = unit([0, -50, 35])               # axe du corps : vers l'avant et le haut (antéversion)
DC = unit([0, 0.6, -0.8])              # axe du col : vers l'arrière et le bas (antéflexion entre les deux)
OSX = IST + DC * 26                    # ostium externe du col, dans le vagin
col = tube('col', [IST - DC * 2, IST + DC * 13, OSX], rx=[12, 12.5, 10.5], ry=[10, 11, 9], axe_y=(0, 0, 1), lisse=2, sec=16)
exporter([col], 'col'); print('ostium externe du col', OSX.round(1)); vide()
CU = IST + AXC * 25                    # centre du corps
RU = (math.atan2(-AXC[1], AXC[2]), 0, 0)   # tourne l'axe z local des ellipsoïdes sur l'axe du corps
# corps en poire : environ 5 cm de long, 5 cm de large au fond, 3 cm d'épaisseur (le col fait le reste des 7,5 cm)
NU = unit(np.cross([1, 0, 0], AXC))   # normale au corps dans le plan sagittal (épaisseur avant-arrière)
ut = tube('uterus', [IST + AXC * k for k in (-2, 8, 18, 28, 38, 45, 50)], rx=[9, 13, 19, 23, 25, 22, 9], ry=[8, 10, 13, 15, 15, 13, 6], axe_y=NU, lisse=2, sec=20)
exporter([ut], 'uterus'); vide()
print('utérus : centre', CU.round(1), 'fond', (IST + AXC * 50).round(1))
# Urètre : du col de la vessie, derrière la symphyse, vers le vestibule (environ 3 cm)
ure = tube('uretre', [NECK + [0, 0, 4], NECK + [0, -2, -7], (0, -112, 769.5), OU], rx=3.0, lisse=1)
exporter([ure], 'uretre_f'); print('urètre', NECK.round(1), '->', OU, 'longueur', round(float(np.linalg.norm(NECK + [0, 0, 4] - OU)), 1)); vide()
# Trompes : de la corne utérine, au-dessus de l'ovaire (fossette ovarique, y -88), pavillon contre son pôle supérieur
tr = []
for s in (-1, 1):
    # trajet calé pour rester devant l'aileron du sacrum (os dès y > -84 au-dessus de z 890) ; le pavillon coiffe le pôle haut de l'ovaire
    tr.append(tube(f'tr{s}', [(s * 22, -110, 869), (s * 32, -108, 881), (s * 40, -104, 892), (s * 46, -99, 899), (s * 50, -93, 900), (s * 50, -90, 898)], rx=[2.2, 2.4, 3.0, 3.6, 4.2, 5.0], lisse=1))
    tr.append(boules(f'pav{s}', [((s * 49.5, -90, 897), 1, (5.5, 5, 3.5), None)] + [((s * (49.5 + 4.5 * math.cos(a)), -90 + 4.5 * math.sin(a), 894), 1, (1.5, 1.5, 3.0), None) for a in np.linspace(0, 2 * math.pi, 8, endpoint=False)], seuil=0.5, res=0.7))
exporter(tr[:2], 'trompe_d'); exporter(tr[2:], 'trompe_g'); vide()

# ---------------------------------------------------------------- vulve (métaboules)
CA = np.array([0, -141.0, 772])        # commissure antérieure, sous le mont du pubis (symphyse : bord inférieur z 797)
CP = np.array([0, -80.0, 748])         # commissure postérieure, devant le périnée (anus vers (0, -40, 752))
A = unit(CP - CA)                       # long axe de la fente vulvaire
N = unit(np.cross([1, 0, 0], A)); N = -N if N[2] > 0 else N   # vers le bas (dehors)
def le_long(t, dx=0, dn=0): return CA + A * t * np.linalg.norm(CP - CA) + np.array([dx, 0, 0]) + N * dn
mons = tube('mons', [(0, -148, 812), (0, -151, 806), (0, -152.5, 797), (0, -151, 787), (0, -146.5, 780)], rx=[4, 22, 26, 22, 5], ry=[2, 7, 8.5, 7, 2], axe_y=(0, -1, 0), lisse=2)   # coussin de graisse devant la symphyse
exporter([mons], 'vulve_mont'); vide()
gl = []
for s_ in (-1, 1):   # grandes lèvres : bourrelets de la commissure antérieure à la postérieure, de part et d'autre de la fente
    gl.append(tube(f'gl{s_}', [le_long(t, s_ * (9.5 - 3 * t), -2.0 + 4 * t * (1 - t)) for t in (0, 0.2, 0.45, 0.7, 0.9, 1.0)], rx=[3, 6, 7, 6.5, 5, 2.5], ry=[4, 7, 7.5, 7, 5.5, 3], axe_y=-N, lisse=2))
exporter(gl, 'vulve_grandes'); vide()
pl = []
for s_ in (-1, 1):   # petites lèvres : replis fins entre les grandes lèvres, autour du vestibule
    pl.append(tube(f'pl{s_}', [le_long(t, s_ * (2.5 + 2.5 * math.sin(math.pi * (t - 0.05) / 0.6)), 1.0 + 1.2 * math.sin(math.pi * (t - 0.05) / 0.6)) for t in (0.05, 0.15, 0.3, 0.45, 0.58, 0.65)], rx=[1.2, 1.5, 1.6, 1.6, 1.4, 0.8], ry=[2.5, 4, 5, 5, 4, 2], axe_y=-N, lisse=2))
exporter(pl, 'vulve_petites'); vide()
GC = le_long(0.07, 0, 1.0)              # gland du clitoris, à l'avant des petites lèvres ; corps qui remonte vers la symphyse
cli = tube('clitoris', [(0, -128.5, 792), (0, -131, 784), (0, -134.5, 776), GC], rx=[2.0, 2.4, 2.6, 3.2], lisse=2)
exporter([cli], 'vulve_clitoris'); vide()
print('vulve : clitoris', GC.round(1), 'ostium urètre', OU, 'ostium vagin', OV, 'axe', A.round(2), 'N', N.round(2))

# ---------------------------------------------------------------- ligaments du col
us = [tube(f'us{s}', [(s * 9, -68, 832), (s * 19, -62, 838), (s * 25, -46, 849), (s * 19, -31, 864)], rx=2.2, lisse=1) for s in (-1, 1)]
exporter(us, 'lig_uterosacraux'); vide()
pc = [tube(f'pc{s}', [(s * 11, -70, 830), (s * 24, -58, 828), (s * 46, -52, 826)], rx=[2.6, 2.2, 1.8], lisse=1) for s in (-1, 1)]
exporter(pc, 'lig_paracervix'); vide()
