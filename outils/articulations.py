"""Articulations (CM 5) : capsules, ligaments, disques et ménisques de Z-Anatomy (Joints100.fbx, CC BY-SA 4.0), calés sur BodyParts3D.
Usage : python3 articulations.py <dossier FBX Z-Anatomy> <dossier STL BodyParts3D>
Pour chaque région, une translation (ICP) cale les os Z-Anatomy voisins sur ceux de BodyParts3D, puis on l'applique aux objets articulaires.
Écrit ZAart_<partie>.stl (plusieurs objets Z-Anatomy fusionnés par partie) et imprime l'écart médian par région."""
import sys, re, numpy as np, trimesh
from scipy.spatial import cKDTree
from fbxread import load
SRC, STL = sys.argv[1], sys.argv[2]
S, T = 9.79858505, np.array([0.27848615, -99.00579204, -27.27116574])
X = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) * S + T
J = {n: (v, f) for n, v, f in load(f'{SRC}/Joints100.fbx')}
K = {n: (v, f) for n, v, f in load(f'{SRC}/SkeletalSystem100.fbx')}
CERV = [f'{12519 + i}' for i in range(7)]
THOR = ['10014', '10037', '10059', '10081', '9165', '9187', '9209', '9248', '9922', '9945', '9968', '9991']
LOMB = ['13072', '13073', '13074', '13075', '13076']
MAIN = ['23725', '24435', '24437', '24439', '24441', '24443', '24446', '24448', '24450', '24451', '24452', '24453', '24454', '24455', '24456', '24457', '24458', '24459', '24460', '24461', '24462', '24463', '24464', '24466', '24468', '24470', '24472']
PIED = ['230986', '24482', '24497', '24500', '24507', '24509', '24511', '24513', '24515', '24521', '24523', '24525', '24528', '32634', '32636', '32638', '32640', '32642', '32644', '32646', '32650', '32652', '32654', '32656', '32658', '43253']
CARPE = ['Capitate bone.r', 'Hamate bone.r', 'Lunate bone.r', 'Pisiform bone.r', 'Scaphoid bone.r', 'Trapezium bone.r', 'Trapezoid bone.r', 'Triquetrum bone.r']
TARSE = ['Talus.r', 'Calcaneus.r', 'Navicular bone.r', 'Cuboid bone.r', 'Medial cuneiform bone.r', 'Intermediate cuneiform bone.r', 'Lateral cuneiform bone.r']
# région : (os Z-Anatomy, os BodyParts3D, {partie : [motifs d'objets Joints100]})
R = {
 'atm': (['Mandible', 'Temporal bone.r'], ['52748', '52738'], {
   'atm_capsule': ['Articular capsule of temporomandibular joint.r'], 'atm_disque': ['Articular disc of temporomandibular joint.r'],
   'atm_ligs': ['Lateral temporomandibular ligament.r', 'Sphenomandibular ligament.r', 'Stylomandibular ligament.r']}),
 'cerv': ([f'Vertebra C{i}' for i in range(3, 8)] + ['Atlas (C1)', 'Axis (C2)'], CERV, {
   'disques_c': [r'^Intervertebral disc C\d'], 'noyaux_c': [r'^Nucleus pulposus C\d'], 'nucal': ['Nuchal ligament']}),
 'thor': ([f'Vertebra T{i}' for i in range(1, 13)], THOR, {
   'disques_t': [r'^Intervertebral disc T\d'], 'noyaux_t': [r'^Nucleus pulposus T\d']}),
 'lomb': ([f'Vertebra L{i}' for i in range(1, 6)] + ['Sacrum'], LOMB + ['16202'], {
   'disques_l': [r'^Intervertebral disc L\d'], 'noyaux_l': [r'^Nucleus pulposus L\d'],
   'lig_long_ant': ['Anterior longitudinal ligament'], 'lig_long_post': ['Posterior longitudinal ligament'],
   'lig_jaunes': ['Ligamenta flava'], 'lig_epineux': ['Supraspinous ligament', 'Interspinous ligaments']}),
 'bassin': (['Sacrum', 'Hip bone.r', 'Hip bone.l'], ['16202', '16586', '16587'], {
   'symphyse': ['Pubic symphysis', 'Interpubic disc'], 'lig_pubiens': ['Superior pubic ligament', 'Inferior pubic ligament'],
   'sacroil': [r'sacro-iliac ligament\.r$', r'sacro-iliac ligament\.l$'], 'sacrotub': [r'^Sacrotuberous ligament', r'^Sacrospinous ligament'],
   'iliolomb': [r'^Iliolumbar ligament'], 'obturatrice': [r'^Obturator membrane']}),
 'sterno': (['Clavicle.r', 'Manubrium of sternum', 'First rib.r'], ['13322', '7486'], {
   'sc_capsule': ['Articular capsule of sternoclavicular joint.r', 'Articular disc of sternoclavicular joint.r'],
   'sc_ligs': ['Anterior sternoclavicular ligament.r', 'Posterior sternoclavicular ligament.r', 'Interclavicular ligament.r']}),
 'epaule': (['Scapula.r', 'Humerus.r', 'Clavicle.r'], ['13395', '23130', '13322'], {
   'ac': ['Articular capsule of acromioclavicular joint.r', 'Acromioclavicular ligament.r', 'Articular disc of acromioclavicular joint.r'],
   'coracoclav': ['Trapezoid ligament.r', 'Conoid ligament.r'],
   'gh_capsule': ['Articular capsule of glenohumeral joint.r'], 'gh_labrum': ['Glenoid labrum.r'],
   'gh_ligs': [r'glenohumeral ligament\.r$'], 'coracohum': ['Coracohumeral ligament.r', 'Transverse humeral ligament.r']}),
 'coude': (['Humerus.r', 'Radius.r', 'Ulna.r'], ['23130', '23464', '23467'], {
   'coude_capsule': ['Articular capsule of elbow joint.r'], 'coude_lcr': ['Radial collateral ligament.r'],
   'coude_lcu': ['Ulnar collateral ligament.r'], 'annulaire': ['Annular ligament of radius.r'],
   'membrane_ab': ['Interosseous membrane of forearm.r']}),
 'poignet': (['Radius.r', 'Ulna.r'] + CARPE, ['23464', '23467'] + MAIN, {
   'rc_capsule': ['Articular capsule of radiocarpal joint.r'], 'ru_disque': ['Articular disc of distal radio-ulnar joint.r', 'Palmar radio-ulnar ligament.r'],
   'rc_ligs': ['Ulnar collateral ligament of wrist joint.r', 'Radial collateral ligament of wrist joint.r', 'Dorsal radiocarpal ligament.r',
               'Radiate carpal ligament.r', 'Ulnocapitate ligament.r', 'Ulnotriquetral ligament.r', 'Ulnolunate ligament.r', 'Dorsal ulnocarpal ligament.r']}),
 'hanche': (['Hip bone.r', 'Femur.r'], ['16586', '24474'], {
   'h_capsule': ['Articular capsule of hip joint.r', 'Zona orbicularis.r'], 'h_labrum': ['Acetabular labrum.r', 'Transverse acetabular ligament.r'],
   'iliofem': [r'part of iliofemoral ligament\.r$'], 'pubofem': ['Pubofemoral ligament.r'], 'ischiofem': ['Ischiofemoral ligament.r'],
   'lig_tete': ['Ligament of head of femur.r']}),
 'genou': (['Femur.r', 'Tibia.r', 'Patella.r'], ['24474', '24477', '24486'], {
   'g_capsule': ['Articular capsule of knee joint.r'], 'g_menisques': ['Medial meniscus.r', 'Lateral meniscus.r', 'Transverse ligament of knee.r'],
   'g_croises': ['Anterior cruciate ligament.r', 'Posterior cruciate ligament.r'],
   'g_lct': ['Superficial part of tibial collateral ligament.r', 'Deep part of tibial collateral ligament.r'], 'g_lcf': ['Fibular collateral ligament.r'],
   'g_poplites': ['Oblique popliteal ligament.r', 'Arcuate popliteal ligament.r']}),
 'jambe': (['Tibia.r', 'Fibula.r'], ['24477', '24480'], {
   'tf_sup': ['Articular capsule of superior tibiofibular joint.r', 'Anterior ligament of fibular head.r', 'Posterior ligament of fibular head.r'],
   'membrane_j': ['Interosseous membrane of leg.r'],
   'tf_inf': ['Anterior tibiofibular ligament.r', 'Posterior tibiofibular ligament.r', 'Transverse tibiofibular ligament.r']}),
 'cheville': (['Tibia.r', 'Fibula.r'] + TARSE, ['24477', '24480'] + PIED, {
   'deltoide': ['Posterior tibiotalar ligament.r', 'Tibiocalcaneal ligament.r', 'Tibionavicular ligament.r'],
   'lig_lat': ['Anterior talofibular ligament.r', 'Posterior talofibular ligament.r', 'Calcaneofibular ligament.r'],
   'plantaires': ['Long plantar ligament.r', 'Plantar calcaneonavicular ligament.r', 'Plantar calcaneocuboid ligament.r']}),
}
def bp(ids): return np.concatenate([trimesh.load(f'{STL}/FMA{i}.stl').vertices for i in ids])
for reg, (zb, bb, parts) in R.items():
    objs = {p: [n for n in J if any(re.search(m, n) if m.startswith('^') or '\\' in m or m.endswith('$') else n == m for m in pats)] for p, pats in parts.items()}
    jv = np.concatenate([X(J[n][0]) for L in objs.values() for n in L]); c = jv.mean(0); rad = np.ptp(jv, 0).max() / 2 + 40
    a = np.concatenate([X(K[n][0]) for n in zb]); b = bp(bb)
    a = a[np.linalg.norm(a - c, axis=1) < rad]; b = b[np.linalg.norm(b - c, axis=1) < rad + 15]
    tr = cKDTree(b); t = np.zeros(3)
    for _ in range(40):
        d, i = tr.query(a + t); k = d < np.percentile(d, 90); t += (b[i[k]] - (a[k] + t)).mean(0)
    d, _ = tr.query(a + t)
    print(f'{reg}: t={t.round(1).tolist()} médiane={np.median(d):.2f} mm', {p: len(L) for p, L in objs.items()})
    for p, L in objs.items():
        if not L: print('  !! vide', p); continue
        m = trimesh.util.concatenate([trimesh.Trimesh(X(J[n][0]) + t, J[n][1], process=True) for n in L])
        m.export(f'{STL}/ZAart_{p}.stl')
