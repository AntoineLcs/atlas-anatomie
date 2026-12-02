import re
names = {}
for l in open('avail.txt'):
    i, n = l.rstrip('\n').split('\t'); names[n] = i
P = {  # pièce -> noms anglais (côté droit) ; le côté gauche est déduit
 'temporal':['right temporalis'], 'masseter':['superficial part of right masseter','deep part of right masseter'],
 'frontal':['right frontalis'], 'scm':['right sternocleidomastoid'],
 'trapeze':['descending part of right trapezius','transverse part of right trapezius','ascending part of right trapezius'],
 'deltoide':['clavicular part of right deltoid','acromial part of right deltoid','spinal part of right deltoid'],
 'grand_pectoral':['clavicular part of right pectoralis major','sternocostal part of right pectoralis major','abdominal part of right pectoralis major'],
 'dentele':['right serratus anterior'], 'droit_abdo':['right rectus abdominis'], 'oblique_ext':['right external oblique'],
 'grand_dorsal':['right latissimus dorsi'], 'rhomboides':['right rhomboid major','right rhomboid minor'],
 'coiffe':['right infraspinatus muscle','right teres minor','right teres major'],
 'erecteurs':['right iliocostalis lumborum','right iliocostalis thoracis','right iliocostalis cervicis','right longissimus thoracis','right longissimus cervicis','right longissimus capitis'],
 'biceps':['long head of right biceps brachii','short head of right biceps brachii'], 'brachial':['right brachialis'],
 'triceps':['long head of right triceps brachii','lateral head of right triceps brachii','medial head of right triceps brachii'],
 'brachio_radial':['right brachioradialis'],
 'flechisseurs_ab':['right flexor carpi radialis','humeral head of right flexor carpi ulnaris','ulnar head of right flexor carpi ulnaris','humeroulnar head of right flexor digitorum superficialis','radial head of right flexor digitorum superficialis','right flexor digitorum profundus','right flexor pollicis longus','humeral head of right pronator teres','ulnar head of right pronator teres','right pronator quadratus'],
 'extenseurs_ab':['right extensor carpi radialis longus','right extensor carpi radialis brevis','right extensor digitorum','right extensor digiti minimi','humeral head of right extensor carpi ulnaris','ulnar head of right extensor carpi ulnaris','right extensor indicis','right extensor pollicis brevis','right extensor pollicis longus','right supinator'],
 'grand_fessier':['right gluteus maximus'], 'moyen_fessier':['right gluteus medius'],
 'ilio_psoas':['right iliacus','right psoas major'], 'tfl':['right tensor fasciae latae'],
 'quadriceps':['right rectus femoris','right vastus lateralis','right vastus medialis','right vastus intermedius'],
 'sartorius':['right sartorius'],
 'adducteurs':['right adductor longus','right adductor brevis','right adductor magnus','right adductor minimus','right gracilis','right pectineus'],
 'ischio':['long head of right biceps femoris','short head of right biceps femoris','right semitendinosus','right semimembranosus'],
 'triceps_sural':['lateral head of right gastrocnemius','medial head of right gastrocnemius','right soleus'],
 'loge_ant':['right tibialis anterior','right extensor digitorum longus','right extensor hallucis longus','right fibularis tertius'],
 'fibulaires':['right fibularis longus','right fibularis brevis'],
}
out = {}
for k, ns in P.items():
    ids = []
    for n in ns:
        for side in (n, n.replace('right', 'left')):
            if side not in names: print('MISSING', k, side); continue
            i = names[side]; ids.append(i[3:] if i.startswith('FMA') else i)
    out[k] = ids
print(repr(out))
