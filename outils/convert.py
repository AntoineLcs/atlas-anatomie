"""Convertit des STL BodyParts3D en un JSON compact (positions int16 + indices), un fichier par système.
Usage : python3 convert.py <dossier_stl> <systeme> <sortie.json> [--seulement piece1,piece2]
--seulement : ne refait que ces pièces dans un JSON déjà construit (même centre et même échelle), sans recharger les autres STL."""
import sys, os, json, base64, numpy as np, trimesh, fast_simplification as fs
from noms_fr import fr
SRC, SYS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SEUL = set(sys.argv[sys.argv.index('--seulement') + 1].split(',')) if '--seulement' in sys.argv else None
NOMS = {}  # identifiant -> nom anglais (parts_list_e.txt), pour la composition des pièces
for l in open(os.path.join(os.path.dirname(SRC.rstrip('/')), 'parts_list_e.txt'), encoding='utf-8', errors='ignore'):
    a = l.rstrip('\n').split('\t')
    if len(a) == 2: NOMS[a[0].strip('"')] = a[1]
# Pièces tirées de Z-Anatomy (CC BY-SA 4.0), extraites et calées par zanatomy.py : identifiant ZA<slug> -> nom français
ZNOMS = {
 'ZAv_azygos': 'Veine azygos', 'ZAv_hemiazygos': 'Veine hémi-azygos', 'ZAv_hemiazygos_acc': 'Veine hémi-azygos accessoire',
 'ZAv_porte': 'Veine porte hépatique', 'ZAv_splenique': 'Veine splénique', 'ZAv_mes_sup': 'Veine mésentérique supérieure', 'ZAv_mes_inf': 'Veine mésentérique inférieure',
 'ZAv_hepatiques': 'Veines hépatiques', 'SYNv_testic_d': 'Veine testiculaire · côté droit', 'SYNv_testic_g': 'Veine testiculaire · côté gauche',
 'SYNv_ovarique_d': 'Veine ovarique · côté droit', 'SYNv_ovarique_g': 'Veine ovarique · côté gauche',
 'SYNuretere_d_f': 'Uretère droit', 'SYNuretere_g_f': 'Uretère gauche',
 'SYNvessie_f': 'Vessie',
 'SYNvulve_mont': 'Mont du pubis', 'SYNvulve_grandes': 'Grandes lèvres', 'SYNvulve_petites': 'Petites lèvres', 'SYNvulve_clitoris': 'Clitoris',
 'SYNlig_uterosacraux': 'Ligaments utérosacraux', 'SYNlig_paracervix': 'Paracervix (ligaments cervicaux transverses)', 'SYNprepuce': 'Prépuce',
 'SYNdiaphragme_ug': 'Diaphragme urogénital', 'SYNlig_susp_penis': 'Ligament suspenseur du pénis',
 'SYNscrotum': 'Scrotum',
 'SYNbulbo': 'Glandes bulbo-urétrales',
 'SYNejac': 'Conduits éjaculateurs',
 'SYNtest_vaginale': 'Vaginale (tunique)',
 'SYNtest_albuginee': 'Albuginée (tunique)',
 'SYNtest_septums': 'Septums (cloisons)',
 'SYNtest_lobules': 'Lobules du testicule',
 'SYNtest_rete': 'Rete testis (dans le médiastinum)',
 'SYNtest_epi_tete': 'Tête de l’épididyme',
 'SYNtest_epi_corps': 'Corps de l’épididyme',
 'SYNtest_epi_queue': 'Queue de l’épididyme',
 'SYNtest_tubes': 'Tubules séminifères contournés',
 'SYNtest_efferents': 'Canalicules efférents',
 'SYNtest_deferent': 'Conduit déférent',
 'SYNspz_tete': 'Tête (noyau)',
 'SYNspz_acrosome': 'Acrosome',
 'SYNspz_inter': 'Pièce intermédiaire (mitochondries)',
 'SYNspz_flagelle': 'Flagelle (queue)',
 'SYNfem_perimetrium': 'Périmétrium (séreuse)',
 'SYNfem_myometre': 'Myomètre (muscle)',
 'SYNfem_endometre': 'Endomètre (muqueuse)',
 'SYNfem_col': 'Col de l’utérus et canal cervical',
 'SYNfem_vagin': 'Vagin',
 'SYNfem_ov_cortex': 'Cortex de l’ovaire',
 'SYNfem_ov_medulla': 'Médulla de l’ovaire',
 'SYNfem_f_primordial': 'Follicules primordiaux',
 'SYNfem_f_primaire': 'Follicule primaire',
 'SYNfem_f_secondaire': 'Follicule secondaire',
 'SYNfem_f_mur': 'Follicule mûr (de De Graaf)',
 'SYNfem_ovulation': 'Follicule rompu (ovulation)',
 'SYNfem_ovocyte': 'Ovocytes',
 'SYNfem_antrum': 'Antrum (liquide folliculaire)',
 'SYNfem_corps_jaune': 'Corps jaune',
 'SYNfem_corps_hemo': 'Corps hémorragique',
 'SYNfem_corps_blanc': 'Corps blanc',
 'SYNfem_ov_surface': 'Ovaire gauche (surface)',
 'SYNfem_t_isthme': 'Isthme de la trompe',
 'SYNfem_t_ampoule': 'Ampoule de la trompe',
 'SYNfem_t_infundibulum': 'Infundibulum (pavillon)',
 'SYNfem_t_franges': 'Franges (fimbriae)',
 'SYNfem_l_propre': 'Ligament propre de l’ovaire',
 'SYNfem_l_rond': 'Ligament rond de l’utérus',
 'SYNfem_l_suspenseur': 'Ligament suspenseur de l’ovaire',
 'SYNfem_l_large': 'Ligament large',
 'FMA19618': 'Corps caverneux',
 'FMA19617nsn': 'Corps spongieux',
 'FMA18247': 'Gland',
 'FMA18256': 'Épididyme droit',
 'FMA18257': 'Épididyme gauche',
 'FMA19387': 'Vésicule séminale droite',
 'FMA19388': 'Vésicule séminale gauche',
 'FMA19235': 'Conduit déférent droit',
 'FMA19236': 'Conduit déférent gauche',
 'FMA14544': 'Rectum',
 'ZAlym_tete': 'Nœuds de la tête', 'ZAlym_cou': 'Nœuds cervicaux', 'ZAlym_tonsilles': 'Tonsilles palatines',
 'ZAlym_axillaires': 'Nœuds axillaires', 'ZAlym_ms': 'Nœuds du coude (cubitaux)', 'ZAlym_thorax': 'Nœuds du médiastin et de la paroi', 'ZAlym_poumons': 'Nœuds intrapulmonaires',
 'ZAlym_abdo_aorte': 'Nœuds lombaux (autour de l’aorte et de la VCI)', 'ZAlym_abdo_visc': 'Nœuds des viscères (cœliaques, mésentériques)',
 'ZAlym_bassin': 'Nœuds iliaques et pelviens', 'ZAlym_inguinaux': 'Nœuds inguinaux', 'ZAlym_mi': 'Nœuds poplités et de la jambe',
 'SYNconduit_thoracique': 'Conduit thoracique et citerne du chyle', 'SYNconduit_droit': 'Conduit lymphatique droit',
 'SYNrein_d_capsule': 'Capsule fibreuse', 'SYNrein_d_cortex': 'Cortex rénal', 'SYNrein_d_colonnes': 'Colonnes rénales',
 'SYNrein_d_pyramides': 'Pyramides rénales (médulla)', 'SYNrein_d_papilles': 'Papilles rénales', 'SYNrein_d_calices_min': 'Calices mineurs',
 'SYNrein_d_calices_maj': 'Calices majeurs', 'SYNrein_d_bassinet': 'Bassinet (pelvis rénal)', 'SYNrein_d_sinus': 'Sinus rénal',
 'SYNrein_d_artere': 'Artère rénale', 'SYNrein_d_veine': 'Veine rénale',
 'SYNrein_d_nephron': 'Néphron', 'SYNrein_d_collecteur': 'Tube rénal collecteur', 'SYNrein_d_droit': 'Tubule rénal droit d’une pyramide rénale',
 'SYNglom_capsule': 'Feuillet pariétal de la capsule glomérulaire',
 'SYNglom_glomerule': 'Capillaires du glomérule (endothélium)',
 'SYNglom_podocytes': 'Podocytes (feuillet viscéral de la capsule)',
 'SYNglom_pedicelles': 'Pédicelles des podocytes',
 'SYNglom_mesangiales': 'Cellules mésangiales',
 'SYNglom_art_aff': 'Artériole glomérulaire afférente',
 'SYNglom_art_eff': 'Artériole glomérulaire efférente',
 'SYNglom_juxta': 'Cellules juxtaglomérulaires',
 'SYNglom_tcd': 'Partie ascendante de l’anse / tubule distal',
 'SYNglom_macula': 'Macula densa',
 'SYNglom_tcp': 'Tubule contourné proximal',
 'SYNfilt_globules': 'Globules rouges (restent dans le sang)',
 'SYNfilt_molecules': 'Petites molécules (eau, glucose, urée, ions)',
 'SYNfilt_endothelium': 'Endothélium à pores (70 à 100 nm)',
 'SYNfilt_membrane': 'Membrane basale',
 'SYNfilt_pedicelles': 'Pédicelles et fentes de filtration (6 à 7 nm)',
 'SYNfilt_podocytes': 'Podocytes',
 'SYNneph_glomerule': 'Glomérule',
 'SYNneph_capsule': 'Capsule glomérulaire (de Bowman)',
 'SYNneph_art_aff': 'Artériole glomérulaire afférente',
 'SYNneph_art_eff': 'Artériole glomérulaire efférente',
 'SYNneph_art_int': 'Artère interlobulaire',
 'SYNneph_capillaires': 'Capillaires péritubulaires',
 'SYNneph_tcp': 'Tubule contourné proximal',
 'SYNneph_anse_desc': 'Anse de Henlé : partie descendante',
 'SYNneph_papille': 'Papille rénale', 'SYNneph_calice': 'Calice rénal mineur', 'SYNneph_capsule_fib': 'Capsule fibreuse', 'SYNneph_sens': 'Sens de l’urine (flèches)',
 'SYNneph_art_arq': 'Artère arquée', 'SYNneph_veine_int': 'Veine interlobulaire', 'SYNneph_veine_arq': 'Veine arquée', 'SYNneph_vasa_recta': 'Artériole et veinule droites',
 'SYNneph_anse_asc_grele': 'Anse de Henlé : partie ascendante (segment grêle)',
 'SYNneph_anse_asc_large': 'Anse de Henlé : partie ascendante (segment large)',
 'SYNneph_tcd': 'Tubule contourné distal',
 'SYNneph_collecteur': 'Tubule rénal collecteur',
 'SYNneph_papillaire': 'Conduit papillaire',
 'SYNneph_fond_cortex': 'Cortex rénal',
 'SYNneph_fond_medulla': 'Médulla (pyramide rénale)',
 'SYNneph_fond_lien': 'Origine : jonction cortex-médulla du rein',
 'SYNglom_fleche': 'Flèche : glomérule du néphron, agrandi au-dessus',
 'SYNfilt_fleche': 'Flèche : paroi d’un capillaire, agrandie à côté',
 'SYNuretere_d': 'Uretère droit', 'FMA3784': 'Aorte descendante (thoracique et abdominale)', 'FMA10951': 'Veine cave inférieure',
 'FMA15629': 'Glande surrénale droite', 'FMA15630': 'Glande surrénale gauche', 'FMA16202': 'Sacrum', 'FMA16586': 'Os coxal droit', 'FMA16587': 'Os coxal gauche', 'SYNuretre_f': 'Urètre féminin',
 'SYNpavillon_d': 'Pavillon', 'SYNconduit_auditif': 'Conduit auditif externe', 'ZAor_tympan': 'Membrane du tympan',
 'ZAor_marteau': 'Marteau', 'ZAor_enclume': 'Enclume', 'ZAor_etrier': 'Étrier', 'ZAor_cochlee': 'Cochlée', 'ZAor_vestibule': 'Vestibule et canaux semi-circulaires',
 'ZAor_trompe': 'Trompe auditive', 'ZAor_nerf8': 'Nerf vestibulo-cochléaire (VIII)', 'ZAor_cochleaire': 'Nerf cochléaire', 'ZAor_vestibulaire': 'Nerf vestibulaire',
 'ZAart_atm_capsule': 'Capsule articulaire', 'ZAart_atm_disque': 'Disque articulaire', 'ZAart_atm_ligs': 'Ligaments (latéral, sphéno- et stylo-mandibulaire)',
 'ZAart_disques_c': 'Disques cervicaux', 'ZAart_disques_t': 'Disques thoraciques', 'ZAart_disques_l': 'Disques lombaux',
 'ZAart_noyaux_c': 'Noyaux pulpeux cervicaux', 'ZAart_noyaux_t': 'Noyaux pulpeux thoraciques', 'ZAart_noyaux_l': 'Noyaux pulpeux lombaux',
 'ZAart_lig_long_ant': 'Ligament longitudinal antérieur', 'ZAart_lig_long_post': 'Ligament longitudinal postérieur', 'ZAart_lig_jaunes': 'Ligaments jaunes',
 'ZAart_lig_epineux': 'Ligaments supra- et interépineux', 'ZAart_nucal': 'Ligament nucal',
 'ZAart_symphyse': 'Symphyse pubienne (disque interpubien)', 'ZAart_lig_pubiens': 'Ligaments pubiens supérieur et inférieur',
 'ZAart_sacroil': 'Ligaments sacro-iliaques', 'ZAart_sacrotub': 'Ligaments sacro-tubéral et sacro-épineux', 'ZAart_iliolomb': 'Ligaments ilio-lombaux', 'ZAart_obturatrice': 'Membranes obturatrices',
 'ZAart_sc_capsule': 'Capsule et disque sterno-claviculaires', 'ZAart_sc_ligs': 'Ligaments sterno-claviculaires et interclaviculaire',
 'ZAart_ac': 'Articulation acromio-claviculaire', 'ZAart_coracoclav': 'Ligaments coraco-claviculaires (trapézoïde, conoïde)',
 'ZAart_gh_capsule': 'Capsule articulaire', 'ZAart_gh_labrum': 'Bourrelet glénoïdal', 'ZAart_gh_ligs': 'Ligaments gléno-huméraux', 'ZAart_coracohum': 'Ligaments coraco-huméral et transverse',
 'ZAart_coude_capsule': 'Capsule articulaire', 'ZAart_coude_lcr': 'Ligament collatéral radial', 'ZAart_coude_lcu': 'Ligament collatéral ulnaire', 'ZAart_annulaire': 'Ligament annulaire du radius',
 'ZAart_membrane_ab': 'Membrane interosseuse de l’avant-bras',
 'ZAart_rc_capsule': 'Capsule radio-carpienne', 'ZAart_ru_disque': 'Disque radio-ulnaire distal', 'ZAart_rc_ligs': 'Ligaments du poignet',
 'ZAart_h_capsule': 'Capsule et zone orbiculaire', 'ZAart_h_labrum': 'Bourrelet acétabulaire', 'ZAart_iliofem': 'Ligament ilio-fémoral', 'ZAart_pubofem': 'Ligament pubo-fémoral',
 'ZAart_ischiofem': 'Ligament ischio-fémoral', 'ZAart_lig_tete': 'Ligament de la tête fémorale',
 'ZAart_g_capsule': 'Capsule articulaire', 'ZAart_g_menisques': 'Ménisques', 'ZAart_g_croises': 'Ligaments croisés (LCA, LCP)', 'ZAart_g_lct': 'Ligament collatéral tibial',
 'ZAart_g_lcf': 'Ligament collatéral fibulaire', 'ZAart_g_poplites': 'Ligaments poplités oblique et arqué',
 'ZAart_tf_sup': 'Articulation tibio-fibulaire supérieure', 'ZAart_membrane_j': 'Membrane interosseuse de la jambe', 'ZAart_tf_inf': 'Syndesmose tibio-fibulaire inférieure',
 'ZAart_deltoide': 'Ligament collatéral médial (deltoïde)', 'ZAart_lig_lat': 'Ligament collatéral latéral', 'ZAart_plantaires': 'Ligaments plantaires',
 'SYNuterus': 'Utérus (corps et fond)', 'SYNcol': 'Col de l’utérus', 'SYNvagin': 'Vagin', 'SYNtrompe_d': 'Trompe utérine droite', 'SYNtrompe_g': 'Trompe utérine gauche',
 'SYNovaire_d': 'Ovaire droit', 'SYNovaire_g': 'Ovaire gauche',
 'ZAmenisque_med_d': 'Ménisque médial', 'ZAmenisque_lat_d': 'Ménisque latéral', 'ZAmenisque_med_g': 'Ménisque médial', 'ZAmenisque_lat_g': 'Ménisque latéral',
 'ZAlca_d': 'Ligament croisé antérieur (LCA)', 'ZAlcp_d': 'Ligament croisé postérieur (LCP)', 'ZAlca_g': 'Ligament croisé antérieur (LCA)', 'ZAlcp_g': 'Ligament croisé postérieur (LCP)',
 'ZAlcm_sup_d': 'Ligament collatéral tibial (superficiel)', 'ZAlcm_prof_d': 'Ligament collatéral tibial (profond)', 'ZAlcl_d': 'Ligament collatéral fibulaire',
 'ZAlcm_sup_g': 'Ligament collatéral tibial (superficiel)', 'ZAlcm_prof_g': 'Ligament collatéral tibial (profond)', 'ZAlcl_g': 'Ligament collatéral fibulaire',
 'SYNpalais_max': 'Processus palatins des maxillaires', 'SYNpalais_pal': 'Lames horizontales des os palatins', 'FMA59815nsn': 'Lèvres',
 'ZAfoie1': 'Segment I (lobe caudé)', 'ZAfoie2': 'Segment II (lobe gauche)', 'ZAfoie3': 'Segment III (lobe gauche)',
 'ZAfoie4': 'Segment IV (avec le lobe carré)', 'ZAfoie5': 'Segment V (lobe droit)', 'ZAfoie6': 'Segment VI (lobe droit)',
 'ZAfoie7': 'Segment VII (lobe droit)', 'ZAfoie8': 'Segment VIII (lobe droit)',
 'ZAlangue': 'Langue', 'ZAvoile': 'Voile du palais', 'ZAluette': 'Luette',
 'ZAparotide_d': 'Glande parotide · côté droit', 'ZAparotide_g': 'Glande parotide · côté gauche',
 'ZAparotide_acc_d': 'Parotide accessoire · côté droit', 'ZAparotide_acc_g': 'Parotide accessoire · côté gauche',
 'ZAc_parotide_d': 'Conduit parotidien · côté droit', 'ZAc_parotide_g': 'Conduit parotidien · côté gauche',
 'ZAsubmand_d': 'Glande submandibulaire · côté droit', 'ZAsubmand_g': 'Glande submandibulaire · côté gauche',
 'ZAc_submand_d': 'Conduit submandibulaire · côté droit', 'ZAc_submand_g': 'Conduit submandibulaire · côté gauche',
 'ZAsublinguale_d': 'Glande sublinguale · côté droit', 'ZAsublinguale_g': 'Glande sublinguale · côté gauche',
 'ZAnasopharynx': 'Nasopharynx', 'ZAoropharynx': 'Oropharynx', 'ZAlaryngopharynx': 'Laryngopharynx',
 'ZAvoie_biliaire': 'Voie biliaire principale', 'ZAepiglotte': 'Épiglotte', 'ZAthyroide': 'Glande thyroïde',
 'ZAparathyr_sd': 'Parathyroïde supérieure · côté droit', 'ZAparathyr_id': 'Parathyroïde inférieure · côté droit',
 'ZAparathyr_sg': 'Parathyroïde supérieure · côté gauche', 'ZAparathyr_ig': 'Parathyroïde inférieure · côté gauche',
 'ZAadenohypophyse': 'Adénohypophyse (lobe antérieur)', 'ZAneurohypophyse': 'Neurohypophyse (lobe postérieur)',
 'ZAbr_d_princ': 'Bronche principale droite',
 'ZAbr_d_sup': 'Bronche lobaire supérieure droite',
 'ZAbr_d_inter': 'Bronche intermédiaire (droite)',
 'ZAbr_d_moy': 'Bronche lobaire moyenne',
 'ZAbr_d_inf': 'Bronche lobaire inférieure droite',
 'ZAbr_d_1': 'B1 apicale (droite)',
 'ZAbr_d_2': 'B2 postérieure (droite)',
 'ZAbr_d_3': 'B3 antérieure (droite)',
 'ZAbr_d_4': 'B4 latérale (lobe moyen)',
 'ZAbr_d_5': 'B5 médiale (lobe moyen)',
 'ZAbr_d_6': 'B6 supérieure (droite)',
 'ZAbr_d_7': 'B7 basale médiale (droite)',
 'ZAbr_d_8': 'B8 basale antérieure (droite)',
 'ZAbr_d_9': 'B9 basale latérale (droite)',
 'ZAbr_d_10': 'B10 basale postérieure (droite)',
 'ZAbr_g_princ': 'Bronche principale gauche',
 'ZAbr_g_sup': 'Bronche lobaire supérieure gauche',
 'ZAbr_g_inf': 'Bronche lobaire inférieure gauche',
 'ZAbr_g_12': 'B1+2 apico-postérieure (gauche)',
 'ZAbr_g_3': 'B3 antérieure (gauche)',
 'ZAbr_g_4': 'B4 lingulaire supérieure',
 'ZAbr_g_5': 'B5 lingulaire inférieure',
 'ZAbr_g_6': 'B6 supérieure (gauche)',
 'ZAbr_g_78': 'B7+8 basale antéro-médiale (gauche)',
 'ZAbr_g_7': 'B7 basale médiale (gauche)',
 'ZAbr_g_8': 'B8 basale antérieure (gauche)',
 'ZAbr_g_9': 'B9 basale latérale (gauche)',
 'ZAbr_g_10': 'B10 basale postérieure (gauche)',
 'ZArein_d': 'Rein droit',
 'ZArein_g': 'Rein gauche',
 'ZAbassinet_d': 'Bassinet droit',
 'ZAbassinet_g': 'Bassinet gauche',
 'ZAsig_ao_d': 'Valvule semi-lunaire droite (coronaire)',
 'ZAsig_ao_g': 'Valvule semi-lunaire gauche (coronaire)',
 'ZAsig_ao_nc': 'Valvule semi-lunaire postérieure (non coronaire)',
 'ZAatrium_d': 'Atrium droit', 'ZAventricule_d': 'Ventricule droit', 'ZAatrium_g': 'Atrium gauche', 'ZAventricule_g': 'Ventricule gauche',
}
ZFOIE = [f'ZAfoie{i}' for i in range(1, 9)]
ZSAL = ['ZAparotide_d', 'ZAparotide_g', 'ZAparotide_acc_d', 'ZAparotide_acc_g', 'ZAc_parotide_d', 'ZAc_parotide_g', 'ZAsubmand_d', 'ZAsubmand_g',
        'ZAc_submand_d', 'ZAc_submand_g', 'ZAsublinguale_d', 'ZAsublinguale_g']
ZBR = [k for k in ['ZAbr_d_princ', 'ZAbr_d_sup', 'ZAbr_d_inter', 'ZAbr_d_moy', 'ZAbr_d_inf', 'ZAbr_d_1', 'ZAbr_d_2', 'ZAbr_d_3', 'ZAbr_d_4', 'ZAbr_d_5', 'ZAbr_d_6', 'ZAbr_d_7', 'ZAbr_d_8', 'ZAbr_d_9', 'ZAbr_d_10', 'ZAbr_g_princ', 'ZAbr_g_sup', 'ZAbr_g_inf', 'ZAbr_g_12', 'ZAbr_g_3', 'ZAbr_g_4', 'ZAbr_g_5', 'ZAbr_g_6', 'ZAbr_g_78', 'ZAbr_g_7', 'ZAbr_g_8', 'ZAbr_g_9', 'ZAbr_g_10', 'ZArein_d', 'ZArein_g', 'ZAbassinet_d', 'ZAbassinet_g', 'ZAsig_ao_d', 'ZAsig_ao_g', 'ZAsig_ao_nc'] if k.startswith('ZAbr_')]
ZPHAR = ['ZAnasopharynx', 'ZAoropharynx', 'ZAlaryngopharynx']
ZMARKS = json.load(open(os.path.join(os.path.dirname(SRC.rstrip('/')), 'za_reperes.json'), encoding='utf-8'))
DENTS = ['55680','55681','55682','55683','55798','55799','55688','55689','55690','55691','55697','55698','55699','55700',
         '57140','57141','57142','57143','55686','55687','55692','55693','55694','55695','55703','55704','55705','55706']
RIBS = ['7857','7882','7909','7957','8066','8175','7987','8012','8039','8148','8093','8202',
        '8229','8256','8283','8310','8364','8391','8445','8472','8531','8532','8533','8534']
SYSTEMES = {  # pièce -> (identifiants FMA, nombre de faces visé par fichier)
 'digestif': {
  'bouche':(['59763','59764']+DENTS,9000),
  'langue':(['ZAlangue'],2500), 'palais':(['ZAvoile','ZAluette'],3000), 'levres':(['59815nsn'],3000), 'palais_osseux':(['SYNpalais_max','SYNpalais_pal'],4000), 'salivaires':(ZSAL,7000),
  'pharynx':(ZPHAR,5000), 'voies_biliaires':(['ZAvoie_biliaire'],2000),
  'oesophage':(['7131'],6000), 'estomac':(['7148'],9000), 'duodenum':(['7206'],9000),
  'jejunum':(['7207'],14000), 'ileon':(['7208'],14000), 'colon':(['14543nsn'],22000),
  'appendice':(['14542'],700), 'rectum':(['14544'],8000), 'anus':(['21930'],3600),
  'foie':(ZFOIE,16000), 'vesicule':(['7202'],6000), 'pancreas':(['7198nsn'],9000),
  'wirsung':(['10419'],3000), 'rate':(['7196'],8000), 'diaphragme':(['13295'],9000),
  'squelette':(['16202','10037','10059','10081','13072','13073','13074','13075','13076','16586','16587']+RIBS[12:],2200),
 },
 'squelette': {  # pièces regroupées par région (CM 1) ; listes générées depuis parts_list_e.txt
  'crane':(['52734', '52735', '52736', '52738', '52739', '52740', '52788', '52789', '52892', '52893', '53645', '53646', '53647', '53648', '53649', '53650', '53655', '53656', '54737', '54738', '9710'],16000),
  'mandibule':(['52748'],3000),
  'cervical':(['12519', '12520', '12521', '12522', '12523', '12524', '12525'],5000),
  'thoracique':(['10014', '10037', '10059', '10081', '9165', '9187', '9209', '9248', '9922', '9945', '9968', '9991'],8000),
  'lombal':(['13072', '13073', '13074', '13075', '13076'],5000),
  'sacrum':(['16202'],3000), 'sacrum_f':(['16202'],3000), 'coxal_d_f':(['16586'],3000), 'coxal_g_f':(['16587'],3000),
  'sternum':(['7486', '7487', '7488'],2500),
  'cotes_d':(['7857', '7875', '7882', '7886', '7909', '7913', '7957', '7976', '8066', '8070', '8175', '8194', '8229', '8248', '8283', '8364', '8445', '8531', '8533', 'BP28'],9000),
  'clavicule_d':(['13322'],3000),
  'scapula_d':(['13395'],3000),
  'humerus_d':(['23130'],3000),
  'radius_d':(['23464'],3000),
  'ulna_d':(['23467'],3000),
  'main_d':(['23725', '24435', '24437', '24439', '24441', '24443', '24446', '24448', '24450', '24451', '24452', '24453', '24454', '24455', '24456', '24457', '24458', '24459', '24460', '24461', '24462', '24463', '24464', '24466', '24468', '24470', '24472'],7000),
  'coxal_d':(['16586'],3000),
  'femur_d':(['24474'],3000),
  'patella_d':(['24486'],3000),
  'menisques_d':(['ZAmenisque_med_d','ZAmenisque_lat_d'],1500),
  'ligaments_d':(['ZAlca_d','ZAlcp_d','ZAlcm_sup_d','ZAlcm_prof_d','ZAlcl_d'],3000),
  'tibia_d':(['24477'],3000),
  'fibula_d':(['24480'],3000),
  'pied_d':(['230986', '24482', '24497', '24500', '24507', '24509', '24511', '24513', '24515', '24521', '24523', '24525', '24528', '32634', '32636', '32638', '32640', '32642', '32644', '32646', '32650', '32652', '32654', '32656', '32658', '43253'],7000),
  'cotes_g':(['7987', '8005', '8012', '8031', '8039', '8058', '8093', '8112', '8148', '8167', '8202', '8221', '8256', '8275', '8310', '8391', '8472', '8532', '8534', 'BP24'],9000),
  'clavicule_g':(['13323'],3000),
  'scapula_g':(['13396'],3000),
  'humerus_g':(['23131'],3000),
  'radius_g':(['23465'],3000),
  'ulna_g':(['23468'],3000),
  'main_g':(['23938', '23940', '23942', '23944', '23951', '23953', '23955', '23957', '23959', '24436', '24438', '24440', '24442', '24444', '24445', '24447', '24449', '24465', '24467', '24469', '24471', '24473', '65470', '66791', '71908', '71915', '71916'],7000),
  'coxal_g':(['16587'],3000),
  'femur_g':(['24475'],3000),
  'patella_g':(['24487'],3000),
  'menisques_g':(['ZAmenisque_med_g','ZAmenisque_lat_g'],1500),
  'ligaments_g':(['ZAlca_g','ZAlcp_g','ZAlcm_sup_g','ZAlcm_prof_g','ZAlcl_g'],3000),
  'tibia_g':(['24478'],3000),
  'fibula_g':(['24481'],3000),
  'pied_g':(['230988', '24483', '24498', '24501', '24508', '24510', '24512', '24514', '24516', '24522', '24524', '24526', '24529', '32635', '32637', '32639', '32641', '32643', '32645', '32647', '32651', '32653', '32655', '32657', '32659', '43254'],7000),
 },
 'coeur': {  # cœur et gros vaisseaux (CM 7, CM 9)
  'coeur':(['ZAatrium_d','ZAventricule_d','ZAatrium_g','ZAventricule_g'],20000), 'aortique':(['ZAsig_ao_d','ZAsig_ao_g','ZAsig_ao_nc'],1500), 'tricuspide':(['7234'],5000), 'mitrale':(['7235'],5000), 'pulmonaire':(['7246'],3000),
  'papillaires':(['7260','7261','7262','7266','9352nsn'],4000),
  'coronaire_d':(['3802','3818','3840nsn','76994','71669'],6000), 'coronaire_g':(['4685','3862nsn','3895','71670'],6000),
  'veines_coeur':(['4706','4707','4713','76751'],5000),
  'aorte_asc':(['3736'],3000), 'crosse':(['3768'],4000), 'aorte_desc':(['3784'],6000),
  'troncs_supra':(['3932nsn','3941','4058','3953','4694'],6000),
  'art_visc':(['50737','14749','14750','14752','14753'],7000),
  'iliaques':(['14765','14766','18806','18807','18809','18810'],6000),
  'vcs':(['4720'],3000), 'vbc':(['4751','4761','4754','4762','4755','4763'],6000), 'vci':(['10951'],5000),
  'veines_bas':(['21387','21388','18885','18886','18887','18888','14335','14336'],7000),
  # veines importantes du cours tirées de Z-Anatomy (zanatomy.py --seulement v_…) ; veines ovariques : veines_gonades.py
  'azygos':(['ZAv_azygos','ZAv_hemiazygos','ZAv_hemiazygos_acc'],4000),
  'porte':(['ZAv_porte','ZAv_splenique','ZAv_mes_sup','ZAv_mes_inf'],6000),
  'v_hepatiques':(['ZAv_hepatiques'],1500),
  'foie':(ZFOIE,6000),   # repère transparent : la veine porte y entre, les veines hépatiques en sortent
  'v_testic':(['SYNv_testic_d','SYNv_testic_g'],4000), 'v_ovar':(['SYNv_ovarique_d','SYNv_ovarique_g'],3000),
  'art_pulm':(['66326'],14000), 'veines_pulm':(['66643'],10000),
  'poumons':(['7333','7383','7337','7370','7371'],12000),
  'squelette':(['7486','7487','7488','16202','16586','16587','12525','10037','10059','10081','13072','13073','13074','13075','13076']+RIBS,1800),
 },
 'endocrine': {  # glandes endocrines (CM 4) ; SYN* = formes schématiques de synth_thyroide.py
  'hypothalamus':(['62008nsn'],3000), 'hypophyse':(['ZAadenohypophyse','ZAneurohypophyse'],2500), 'epiphyse':(['62033'],1500),
  'thyroide':(['ZAthyroide'],5000), 'parathyroides':(['ZAparathyr_sd','ZAparathyr_id','ZAparathyr_sg','ZAparathyr_ig'],2000),
  'thymus':(['71194','71195'],9000), 'surrenale_d':(['15629'],3500), 'surrenale_g':(['15630'],3500),
  'pancreas':(['7198nsn'],8000), 'testicules':(['7211','7212'],1500), 'ovaires':(['SYNovaire_d','SYNovaire_g'],2400),
  'genital_f':(['SYNuterus','SYNcol','SYNvagin','SYNtrompe_d','SYNtrompe_g'],9000),
  'encephale':(['258714','258716','61993nsn','67943','62004','67944','86464'],9000),
  'voies_air':(['55099','7394'],5000), 'reins':(['ZArein_d','ZArein_g','ZAbassinet_d','ZAbassinet_g'],8000), 'duodenum':(['7206'],4000),
  'squelette':(['52734','52735','52736','52738','52739','52740','52788','52789','52748','12519','12520','12521','12522','12523','12524','12525','16202','16586','16587','7486','7487','7488','10037','10059','10081','13072','13073','13074','13075','13076']+RIBS,2400),
  'squelette_f':(['52734','52735','52736','52738','52739','52740','52788','52789','52748','12519','12520','12521','12522','12523','12524','12525','16202','16586','16587','7486','7487','7488','10037','10059','10081','13072','13073','13074','13075','13076']+RIBS,2400),
 },
 'muscles': {  # muscles squelettiques, pièces bilatérales (droite + gauche) ; ids : outils/muscles_ids.py
  'temporal':(['49007', '49008'],5000),
  'masseter':(['49001', '49002', '49004', '49005'],5000),
  'frontal':(['46759', '46760'],5000),
  'scm':(['13408', '13409'],5000),
  'trapeze':(['33586', '33587', '33584', '33585', '33581', '33583'],8000),
  'deltoide':(['34680', '34681', '34682', '34683', '34684', '34685'],5000),
  'grand_pectoral':(['34690', '34691', '79979', '79980', '45874', '45875'],5000),
  'dentele':(['13398', '13399'],5000),
  'droit_abdo':(['13377', '13378'],5000),
  'oblique_ext':(['13336', '13337'],5000),
  'grand_dorsal':(['13358', '13359'],6000),
  'rhomboides':(['13381', '13382', '13383', '13384'],5000),
  'coiffe':(['32547', '32548', '32553', '32554', '32551', '32552'],5000),
  'erecteurs':(['22740', '22741', '22742', '22743', '22744', '22745', '22751', '22753', '22757', '22758', '22754', '22756'],7000),
  'biceps':(['37686', '37687', '37684', '37685'],5000),
  'brachial':(['37668', '37669'],5000),
  'triceps':(['37699', '37700', '37697', '37698', '37695', '37696'],5000),
  'brachio_radial':(['38486', '38487'],5000),
  'flechisseurs_ab':(['38460', '38461', '38617', '38618', '38619', '38620', '38638', '38639', '38640', '38641', '38479', '38480', '38482', '38484', '38560', '38561', '38562', '38563', '38454', '38455'],8000),
  'extenseurs_ab':(['38495', '38496', '38498', '38499', '38501', '38502', '38504', '38505', 'BP45', 'BP44', 'BP47', 'BP46', '38525', '38526', '38519', '38520', '38522', '38523', '38513', '38514'],8000),
  'grand_fessier':(['22328', '22329'],6000),
  'moyen_fessier':(['22330', '22331'],5000),
  'ilio_psoas':(['22322', '22323', '22342', '22343'],5000),
  'tfl':(['22425', '22426'],5000),
  'quadriceps':(['38928', '38929', '38930', '38931', '38932', '38933', '38934', '38935'],8000),
  'sartorius':(['22354', '22355'],5000),
  'adducteurs':(['22456', '22457', '22452', '22454', '22459', '22460', '43886', '43887', '43883', '43884', '22450', '22451'],8000),
  'ischio':(['45888', '45889', '45891', '45892', '22358', '22359', '22448', '22449'],7000),
  'triceps_sural':(['45960', '45961', '45957', '45958', '22558', '22559'],5000),
  'loge_ant':(['22544', '22545', '22548', '22549', '22546', '22547', '22550', '22551'],5000),
  'fibulaires':(['22552', '22553', '22554', '22555'],5000),
  'diaphragme':(['13295'],5000),
  'squelette':(['52734','52735','52736','52738','52739','52740','52788','52789','52748','12519','12520','12521','12522','12523','12524','12525','16202','16586','16587','7486','7487','7488','10037','10059','10081','13072','13073','13074','13075','13076','13322','13323','13395','13396','23130','23131','23464','23465','23467','23468','24474','24475','24486','24487','24477','24478','24480','24481']+RIBS,2400),
 },
 'respiratoire': {
  'bouche':(['59763','59764']+DENTS,6000),
  'nez':(['71704','53647','53648'],4000), 'cavites':(['9710','54737','54738'],2500),
  'hyoide':(['52749'],2500), 'larynx':(['55099','ZAepiglotte'],7000), 'pharynx':(ZPHAR,5000), 'trachee':(['7394'],8000),
  'bronches':(ZBR,22000), 'lobe_sup_d':(['7333'],10000), 'lobe_moy':(['7383'],8000),
  'lobe_inf_d':(['7337'],12000), 'lobe_sup_g':(['7370'],11000), 'lobe_inf_g':(['7371'],11000),
  'art_pulm':(['66326'],20000), 'veines_pulm':(['66643'],14000), 'diaphragme':(['13295'],9000),
  'intercost_ext':(['9756'],12000), 'intercost_int':(['9757'],12000),
  'coeur':(['7274'],9000),
  'squelette':(['7486','7487','7488','12521','12522','12523','12524','12525','10037','10059','10081','13072']+RIBS,1800),
 },
 'articulations': {  # articulations (CM 5) : objets Z-Anatomy de outils/articulations.py ; membres du côté droit
  'atm':(['ZAart_atm_capsule','ZAart_atm_disque','ZAart_atm_ligs'],2500),
  'disques':(['ZAart_disques_c','ZAart_disques_t','ZAart_disques_l','ZAart_noyaux_c','ZAart_noyaux_t','ZAart_noyaux_l'],12000),
  'lig_rachis':(['ZAart_lig_long_ant','ZAart_lig_long_post','ZAart_lig_jaunes','ZAart_lig_epineux','ZAart_nucal'],9000),
  'symphyse':(['ZAart_symphyse','ZAart_lig_pubiens'],2000),
  'bassin_ligs':(['ZAart_sacroil','ZAart_sacrotub','ZAart_iliolomb','ZAart_obturatrice'],6000),
  'sterno_clav':(['ZAart_sc_capsule','ZAart_sc_ligs'],2000),
  'acromio':(['ZAart_ac','ZAart_coracoclav'],2000),
  'epaule':(['ZAart_gh_capsule','ZAart_gh_labrum','ZAart_gh_ligs','ZAart_coracohum'],5000),
  'coude':(['ZAart_coude_capsule','ZAart_coude_lcr','ZAart_coude_lcu','ZAart_annulaire'],4000),
  'membrane_ab':(['ZAart_membrane_ab'],1500),
  'poignet':(['ZAart_rc_capsule','ZAart_ru_disque','ZAart_rc_ligs'],4000),
  'hanche':(['ZAart_h_capsule','ZAart_h_labrum','ZAart_iliofem','ZAart_pubofem','ZAart_ischiofem','ZAart_lig_tete'],6000),
  'genou':(['ZAart_g_capsule','ZAart_g_menisques','ZAart_g_croises','ZAart_g_lct','ZAart_g_lcf','ZAart_g_poplites'],6000),
  'tibiofib':(['ZAart_tf_sup','ZAart_membrane_j','ZAart_tf_inf'],3000),
  'cheville':(['ZAart_deltoide','ZAart_lig_lat','ZAart_plantaires'],4000),
 },
 'lymphatique': {  # système lymphatique (CM 9) : nœuds Z-Anatomy et conduits schématiques de outils/lymphatique.py
  'tete_cou':(['ZAlym_tete','ZAlym_cou','ZAlym_tonsilles'],5000),
  'axillaires':(['ZAlym_axillaires','ZAlym_ms'],4000),
  'thorax':(['ZAlym_thorax','ZAlym_poumons'],5000),
  'abdomen':(['ZAlym_abdo_aorte','ZAlym_abdo_visc'],6000),
  'bassin':(['ZAlym_bassin'],5000),
  'inguinaux':(['ZAlym_inguinaux','ZAlym_mi'],3000),
  'conduits':(['SYNconduit_thoracique','SYNconduit_droit'],4000),
  'rate':(['7196'],5000), 'thymus':(['71194','71195'],6000),
  'vaisseaux':(['3736','3768','3784','4720','4751','4761','4754','4762','4755','4763','10951'],6000),
 },
 'urinaire': {  # appareil urinaire (CM 11) ; rein droit en coupe frontale et urètre féminin : outils/urinaire.py
  'rein_d':(['SYNrein_d_capsule','SYNrein_d_cortex','SYNrein_d_colonnes','SYNrein_d_pyramides','SYNrein_d_papilles','SYNrein_d_calices_min','SYNrein_d_calices_maj','SYNrein_d_bassinet','SYNrein_d_sinus','SYNrein_d_artere','SYNrein_d_veine','SYNrein_d_nephron','SYNrein_d_collecteur','SYNrein_d_droit'],90000),
  'nephron':(['SYNneph_glomerule','SYNneph_capsule','SYNneph_art_aff','SYNneph_art_eff','SYNneph_art_int','SYNneph_art_arq','SYNneph_veine_int','SYNneph_veine_arq','SYNneph_capillaires','SYNneph_vasa_recta','SYNneph_tcp','SYNneph_anse_desc','SYNneph_anse_asc_grele','SYNneph_anse_asc_large','SYNneph_tcd','SYNneph_collecteur','SYNneph_papillaire','SYNneph_papille','SYNneph_calice','SYNneph_capsule_fib','SYNneph_sens'],30000), 'neph_cortex':(['SYNneph_fond_cortex','SYNneph_fond_lien','SYNglom_fleche','SYNfilt_fleche'],1200), 'neph_medulla':(['SYNneph_fond_medulla'],200), 'corpuscule':(['SYNglom_capsule', 'SYNglom_glomerule', 'SYNglom_podocytes', 'SYNglom_pedicelles', 'SYNglom_mesangiales', 'SYNglom_art_aff', 'SYNglom_art_eff', 'SYNglom_juxta', 'SYNglom_tcd', 'SYNglom_macula', 'SYNglom_tcp'],60000), 'filtration':(['SYNfilt_globules', 'SYNfilt_molecules', 'SYNfilt_endothelium', 'SYNfilt_membrane', 'SYNfilt_pedicelles', 'SYNfilt_podocytes'],12000),
  'rein_g':(['7205'],7000), 'uretere_d':(['SYNuretere_d'],1500), 'uretere_g':(['15572'],1500), 'uretere_d_f':(['SYNuretere_d_f'],1500), 'uretere_g_f':(['SYNuretere_g_f'],1500),
  'vessie':(['15900'],4000), 'vessie_f':(['SYNvessie_f'],4000), 'uretre':(['19667'],1200), 'uretre_f':(['SYNuretre_f'],600),
  'arteres_renales':(['14752','14753'],2400), 'veines_renales':(['14335','14336'],1800),
  'gros_vaisseaux':(['3784','10951','14765','14766','21387','21388'],5000),
  'surrenales':(['15629','15630'],3000), 'prostate':(['9600'],1500),
  'squelette':(['10037','10059','10081','13072','13073','13074','13075','13076','16202','16586','16587','8445','8472','8531','8532','8533','8534'],2000),
  'squelette_f':(['10037','10059','10081','13072','13073','13074','13075','13076','16202','16586','16587','8445','8472','8531','8532','8533','8534'],2000),
 },
 'reproducteur': {  # appareil reproducteur (CM 11) ; pièces SYN* et coupes agrandies : outils/reproducteur.py
  'testicules':(['7211','7212'],1500), 'epididymes':(['18256','18257'],1200), 'scrotum':(['SYNscrotum'],2500),
  'deferents':(['19235','19236'],2400), 'vesicules':(['19387','19388'],2000), 'ejaculateurs':(['SYNejac'],800), 'prostate':(['9600'],1500),
  'bulbo':(['SYNbulbo'],500), 'uretre':(['19667'],1200), 'caverneux':(['19618'],4000), 'spongieux':(['19617nsn'],2200), 'gland':(['18247'],3000),
  'coupe_testicule':(['SYNtest_vaginale','SYNtest_albuginee','SYNtest_septums','SYNtest_lobules','SYNtest_rete','SYNtest_tubes','SYNtest_efferents','SYNtest_epi_tete','SYNtest_epi_corps','SYNtest_epi_queue','SYNtest_deferent'],180000), 'spermatozoide':(['SYNspz_tete','SYNspz_acrosome','SYNspz_inter','SYNspz_flagelle'],8000),
  'ovaires':(['SYNovaire_d','SYNovaire_g'],2400), 'trompes':(['SYNtrompe_d','SYNtrompe_g'],3000), 'uterus':(['SYNuterus'],3000),
  'col':(['SYNcol'],1200), 'vagin':(['SYNvagin'],1500),
  'vulve':(['SYNvulve_mont','SYNvulve_grandes','SYNvulve_petites','SYNvulve_clitoris'],12000), 'lig_col':(['SYNlig_uterosacraux','SYNlig_paracervix'],2000),
  'prepuce':(['SYNprepuce'],2500), 'diaphragme':(['SYNdiaphragme_ug'],1500), 'lig_susp':(['SYNlig_susp_penis'],800),
  'coupe_uterus':(['SYNfem_perimetrium','SYNfem_myometre','SYNfem_endometre','SYNfem_col','SYNfem_vagin','SYNfem_t_isthme','SYNfem_t_ampoule','SYNfem_t_infundibulum','SYNfem_t_franges','SYNfem_ov_cortex','SYNfem_ov_medulla','SYNfem_f_primordial','SYNfem_f_primaire','SYNfem_f_secondaire','SYNfem_f_mur','SYNfem_antrum','SYNfem_ovocyte','SYNfem_ovulation','SYNfem_corps_hemo','SYNfem_corps_jaune','SYNfem_corps_blanc','SYNfem_ov_surface','SYNfem_l_propre','SYNfem_l_rond','SYNfem_l_suspenseur'],150000), 'lig_large':(['SYNfem_l_large'],1500),
  'vessie':(['15900'],2500), 'vessie_f':(['SYNvessie_f'],2500), 'rectum':(['14544'],3000), 'squelette':(['13074','13075','13076','16202','16586','16587'],12000), 'squelette_f':(['13074','13075','13076','16202','16586','16587'],12000),
 },
 'oreille': {  # oreille droite : Z-Anatomy et BodyParts3D calés par outils/oreille.py
  'pavillon':(['SYNpavillon_d'],7000), 'conduit':(['SYNconduit_auditif'],1600), 'tympan':(['ZAor_tympan'],1600),
  'marteau':(['ZAor_marteau'],2500), 'enclume':(['ZAor_enclume'],2000), 'etrier':(['ZAor_etrier'],2500),
  'cochlee':(['ZAor_cochlee'],4000), 'vestibule':(['ZAor_vestibule'],6000), 'trompe':(['ZAor_trompe'],1800),
  'nerf':(['ZAor_nerf8','ZAor_cochleaire','ZAor_vestibulaire'],4000),
  'temporal':(['52738'],9000),
 },
}
# Pièces d'un seul tenant découpées en zones qui suivent le cours (BodyParts3D n'a pas ces sous-parties).
# Chaque règle reçoit les centres des faces en coordonnées patient (mm ; x vers la gauche du patient, y vers l'arrière, z vers le haut)
# et rend le numéro de zone de chaque face. Les limites sont posées à l'œil sur le modèle : zones approximatives.
def _foie(c): return (c[:, 0] >= -5).astype(int)
def _oeso(c): return np.where(c[:, 2] > 1346, 0, np.where(c[:, 2] > 1190, 1, 2))
def _estomac(c): return np.where(c[:, 2] > 1155, 0, np.where((c[:, 0] < 30) & (c[:, 2] < 1110), 2, 1))
def _duod(c):
    x, z = c[:, 0], c[:, 2]
    return np.where(z >= 1068, 0, np.where(x >= 5, 3, np.where((x < -38) & (z >= 1030), 1, 2)))
def _colon(c):
    x, z = c[:, 0], c[:, 2]
    return np.where((z >= 1012) & (x >= -72) & (x < 62), 2,
           np.where(x < -30, np.where(z < 945, 0, 1), np.where((x >= 30) & (z >= 895), 3, 4)))
def _pancreas(c): x = c[:, 0]; return np.where(x < -22, 0, np.where(x < -8, 1, np.where(x < 45, 2, 3)))
def _rectum(c): return (c[:, 2] < 782).astype(int)
def _long(c):   # os long (CM 1) : position le long du grand axe, de l'extrémité haute (0) à la basse (1)
    ax = np.linalg.svd(c - c.mean(0), full_matrices=False)[2][0]
    if ax[2] < 0: ax = -ax
    t = (c - c.mean(0)) @ ax; t = (t.max() - t) / (t.max() - t.min())
    return np.digitize(t, [0.12, 0.22, 0.78, 0.88])
OS_LONG = ['Épiphyse proximale', 'Métaphyse proximale', 'Diaphyse (corps)', 'Métaphyse distale', 'Épiphyse distale']
ZONES = {
 'spongieux': (lambda c: (c[:, 1] < -122).astype(int), ['Bulbe du pénis', 'Corps spongieux du pénis']),
 'uterus': (lambda c: (((c - [0, -102.5, 857.3]) @ np.array([0, -50, 35]) / np.hypot(50, 35)) < 14).astype(int), ['Fundus (fond)', 'Corps de l’utérus']),
 'gland': (lambda c: (((c - [-0.9, -186.3, 721.8]) @ np.array([-0.01, -0.53, 0.85])) > 11).astype(int), ['Gland du pénis', 'Couronne du gland']),
 'oesophage': (_oeso, ['Segment cervical', 'Segment thoracique', 'Segments diaphragmatique et abdominal']),
 'estomac': (_estomac, ['Fundus', 'Corps', 'Antre (partie pylorique)']),
 'duodenum': (_duod, ['D1 · bulbe (partie supérieure)', 'D2 · partie descendante', 'D3 · partie horizontale', 'D4 · partie ascendante']),
 'colon': (_colon, ['Caecum', 'Côlon ascendant', 'Côlon transverse', 'Côlon descendant', 'Côlon sigmoïde']),
 'pancreas': (_pancreas, ['Tête', 'Isthme', 'Corps', 'Queue']),
 'rectum': (_rectum, ['Ampoule rectale', 'Canal anal']),
 'sacrum': (lambda c: (c[:, 2] < 822).astype(int), ['Sacrum', 'Coccyx']),
 'sacrum_f': (lambda c: (c[:, 2] < 831).astype(int), ['Sacrum', 'Coccyx']),   # le « sacrum » de BodyParts3D inclut le coccyx (sous z = 822 mm)
 'vessie': (lambda c: (c[:, 2] < 807).astype(int), ['Corps et dôme (muscle détrusor)', 'Base : trigone et col']),
 'vessie_f': (lambda c: (c[:, 2] < 807).astype(int), ['Corps et dôme (muscle détrusor)', 'Base : trigone et col']),
 'uretre': (lambda c: np.where(c[:, 2] >= 770, 0, np.where((c[:, 2] > 748) & (c[:, 1] > -105), 1, 2)), ['Partie prostatique', 'Partie membranacée', 'Partie spongieuse']),
 'humerus_d': (_long, OS_LONG),
 'humerus_g': (_long, OS_LONG),
 'radius_d': (_long, OS_LONG),
 'radius_g': (_long, OS_LONG),
 'ulna_d': (_long, OS_LONG),
 'ulna_g': (_long, OS_LONG),
 'femur_d': (_long, OS_LONG),
 'femur_g': (_long, OS_LONG),
 'tibia_d': (_long, OS_LONG),
 'tibia_g': (_long, OS_LONG),
 'fibula_d': (_long, OS_LONG),
 'fibula_g': (_long, OS_LONG),
}
# Même découpage, mais pour une seule pièce d'un organe fait de plusieurs pièces (clé = numéro BodyParts3D)
def _ampoule(c): return ((np.abs(c[:, 0]) < 24) & (c[:, 2] < 826) & (c[:, 1] > -75)).astype(int)   # partie terminale, derrière la vessie (diapo 37 du CM 11)
ZONES_ID = {
 '19235': (_ampoule, ['Conduit déférent droit', 'Ampoule du conduit déférent droit']),
 '19236': (_ampoule, ['Conduit déférent gauche', 'Ampoule du conduit déférent gauche']),
}
def split(v, f, rule):
    lab = rule(v[f].mean(1)); out = []
    for k in range(lab.max() + 1):
        ff = f[lab == k]
        if not len(ff): out.append(None); continue
        u, inv = np.unique(ff.ravel(), return_inverse=True)
        out.append((v[u], inv.reshape(-1, 3)))
    return out
# Repères du cours montrés par une flèche (point en coordonnées patient, calculé sur le maillage d'origine)
def _pt(v, sel, key): w = v[sel]; return w[key(w)]
MARKS = {
 'coupe_uterus': lambda v: [(n, np.array([-214.0, -100.0, 862.0]) + 0.72 * np.array(p)) for n, p in (
     ('Fundus (fond)', [0, 1, 47]), ('Corps de l’utérus', [-17, 0, 26]), ('Cavité utérine', [0, 1.5, 28]), ('Isthme', [-11, 0, 2]),
     ('Ostium interne du col', [0, 1, 3.5]), ('Ostium externe du col', [0, 1, -34]), ('Fornix du vagin', [-12, 2, -25]), ('Mésovarium', [-56, 6, 17]))],
 'gland': lambda v: [('Ostium externe de l’urètre', v[np.argmin(v[:, 2])])],
 'vulve': lambda v: [('Ostium externe de l’urètre', np.array([0, -116, 763.5])), ('Ostium du vagin', np.array([0, -101, 757.5]))],
 'uterus': lambda v: [('Cul-de-sac vésico-utérin', np.array([0, -112, 845.0])), ('Cul-de-sac recto-utérin', np.array([0, -59, 846.0]))],
 'vesicules': lambda v: [('Cul-de-sac recto-vésical', np.array([0, -56, 818.0]))],
 'estomac': lambda v: [('Cardia', v[np.argmin(np.linalg.norm(v - [7, -104, 1166], axis=1))]),
                       ('Pylore', _pt(v, v[:, 2] < 1100, lambda w: np.argmin(w[:, 0]))),
                       ('Grande courbure', _pt(v, (v[:, 2] > 1095) & (v[:, 2] < 1125), lambda w: np.argmax(w[:, 0]))),
                       ('Petite courbure', _pt(v, (v[:, 0] > 20) & (v[:, 0] < 45) & (v[:, 2] > 1105), lambda w: np.argmin(w[:, 2])))],
 'duodenum': lambda v: [('Angle de Treitz', _pt(v, v[:, 0] > 5, lambda w: np.argmax(w[:, 2]))),
                        ('Ampoule de Vater (D2)', _pt(v, (v[:, 0] < -38) & (abs(v[:, 2] - 1048) < 6), lambda w: np.argmax(w[:, 0])))],
 'vessie': lambda v: [(n, v[np.argmin(np.linalg.norm(v - p, axis=1))]) for n, p in (
     ('Ostium de l’uretère droit', [-18, -59.9, 813]), ('Ostium de l’uretère gauche', [15.8, -55.5, 814.6]),
     ('Ostium interne de l’urètre (col)', [-0.5, -87.1, 810.7]), ('Muscle détrusor (dôme)', [0, -100, 845]))],
 'rein_d': lambda v: [('Hile rénal', np.array([-44.0, -70.0, 1050.0]))],   # outils/urinaire.py : hile à z 1050 (le sinus est maintenant une partie)
 'corpuscule': lambda v: [(n, np.array([-128.0, -72.0, 1162.0]) + DECALAGE_SCHEMAS + np.array(p)) for n, p in (   # outils/glomerule.py
     ('Chambre glomérulaire (urine primitive)', [6.0, -6.0, 15.5]), ('Pôle vasculaire', [-19.0, -2.0, 0]), ('Pôle urinaire', [15.2, -1.0, -11.4]))],   # corpuscule tourné comme la figure du cours (TOURNE dans glomerule.py)
 'nephron': lambda v: [('Jonction corticomédullaire', np.array([-100.5, -73.0, 1062.0]) + DECALAGE_SCHEMAS)],
 'filtration': lambda v: [(n, np.array([-205.0, -72.0, 1160.0]) + DECALAGE_SCHEMAS + np.array(p)) for n, p in (
     ('Sang du capillaire', [-18, -7.0, 10.0]), ('Pore de l’endothélium', [-6, -7.0, 6.0]), ('Fente de filtration', [-18.75, -7.0, 1.8]), ('Chambre glomérulaire', [18, -7.0, -6.0]))],
 'vessie_f': lambda v: [(n, v[np.argmin(np.linalg.norm(v - p, axis=1))]) for n, p in (   # vessie féminine : outils/bassin_feminin.py
     ('Ostium de l’uretère droit', [-15.8, -88.0, 812.2]), ('Ostium de l’uretère gauche', [16.0, -88.0, 812.2]),
     ('Ostium interne de l’urètre (col)', [0, -105.1, 786]), ('Muscle détrusor (dôme)', [0, -105, 845]))],
 'colon': lambda v: [('Angle colique droit', _pt(v, v[:, 0] < -60, lambda w: np.argmax(w[:, 2]))),
                     ('Angle colique gauche', _pt(v, v[:, 0] > 55, lambda w: np.argmax(w[:, 2])))],
}
# Bassin féminin : BodyParts3D est un homme. Les pièces « _f » déforment os coxaux et sacrum selon les différences classiques :
# bassin plus large et plus évasé, détroit supérieur plus rond, arcade pubienne plus ouverte (environ 90° au lieu de 60°),
# tubérosités ischiatiques plus écartées, petit bassin moins haut, sacrum plus large et plus court.
# Les cotyles restent en place pour que les fémurs s'emboîtent toujours.
OS_BASSIN = {'16586', '16587', '16202'}
COTYLE = np.array([[-80.0, -92, 818], [80.0, -92, 818]])
def femme(v, fid):
    v = v.copy()
    if fid == '16202':   # sacrum (avec coccyx) : plus large, plus court, base fixe
        top = v[:, 2].max(); v[:, 0] *= 1.08; v[:, 2] = top - (top - v[:, 2]) * 0.92; return v
    x, z = v[:, 0], v[:, 2]
    a = np.interp(z, [770, 800, 830, 900, 970], [0.17, 0.15, 0.09, 0.07, 0.06])   # écartement : fort en bas (arcade, ischions), modéré aux ailes
    d = np.min(np.linalg.norm(v[:, None, :] - COTYLE[None], axis=2), 1)
    w = 1 - np.exp(-(d / 38) ** 2)          # 0 au cotyle, 1 loin de lui
    dx = x * a * w; dx = np.where(np.abs(x) < 4, dx * np.abs(x) / 4, dx)   # la symphyse reste sur la ligne médiane
    v[:, 0] = x + dx
    low = z < 818; v[low, 2] = 818 - (818 - z[low]) * (1 - 0.08 * w[low])       # petit bassin moins haut
    return v
SYSTEMES['articulations']['squelette'] = (list(dict.fromkeys(i for ids, _ in SYSTEMES['squelette'].values() for i in ids if not i.startswith('ZA'))), 14000)
def load(fid, target):
    name = fid if fid.startswith(('BP', 'SYN', 'ZA')) else 'FMA' + fid
    m = trimesh.load(f'{SRC}/{name}.stl'); m.merge_vertices()
    v, f = np.asarray(m.vertices, np.float64), np.asarray(m.faces, np.int64)
    if target and len(f) > target:
        v, f = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=1 - target/len(f))
    return np.asarray(v, np.float64), np.asarray(f, np.int64)
# Couleurs fixes (6e champ de parts) : la coupe du rein garde les teintes du schéma du cours
COULEURS_PARTIES = {'vulve': {'Mont du pubis': '#e9c3a8', 'Grandes lèvres': '#d9a08e', 'Petites lèvres': '#d97d86', 'Clitoris': '#b9475c'}, 'lig_col': {'Ligaments utérosacraux': '#b9a78f', 'Paracervix (ligaments cervicaux transverses)': '#a89070'},
 'coupe_testicule': {'Vaginale (tunique)': '#efe3e6', 'Albuginée (tunique)': '#f4f1ea', 'Septums (cloisons)': '#e6ddd0', 'Lobules du testicule': '#e7b9a4', 'Rete testis (dans le médiastinum)': '#d99a62',
  'Tubules séminifères contournés': '#c9686a', 'Canalicules efférents': '#c48a3d', 'Tête de l’épididyme': '#8fa8c8', 'Corps de l’épididyme': '#7b96bd', 'Queue de l’épididyme': '#6884b0', 'Conduit déférent': '#4f6f9e'},
 'spermatozoide': {'Tête (noyau)': '#6c7fb3', 'Acrosome': '#e6c25a', 'Pièce intermédiaire (mitochondries)': '#d1784e', 'Flagelle (queue)': '#9aa7c4'},
 'coupe_uterus': {'Périmétrium (séreuse)': '#f3dccf', 'Myomètre (muscle)': '#c76c74', 'Endomètre (muqueuse)': '#e9a3a6', 'Col de l’utérus et canal cervical': '#d9a0b4', 'Vagin': '#d58a9a',
  'Isthme de la trompe': '#e0a07a', 'Ampoule de la trompe': '#e8b07f', 'Infundibulum (pavillon)': '#efc08c', 'Franges (fimbriae)': '#f4cf9a',
  'Cortex de l’ovaire': '#efd7c6', 'Médulla de l’ovaire': '#d7a88f', 'Follicules primordiaux': '#9d7fbf', 'Follicule primaire': '#8e6db8', 'Follicule secondaire': '#7d5cae',
  'Follicule mûr (de De Graaf)': '#6b4aa3', 'Antrum (liquide folliculaire)': '#cfe3f0', 'Ovocytes': '#e3497a', 'Follicule rompu (ovulation)': '#5a3b92', 'Corps hémorragique': '#a3283a',
  'Corps jaune': '#e8c23a', 'Corps blanc': '#f7f5ee', 'Ovaire gauche (surface)': '#e6c3b0', 'Ligament propre de l’ovaire': '#b9a78f', 'Ligament rond de l’utérus': '#a8957c', 'Ligament suspenseur de l’ovaire': '#9c8a72'},
 'neph_cortex': {'Cortex rénal': '#f1c3b6', 'Origine : jonction cortex-médulla du rein': '#f1c3b6', 'Flèche : glomérule du néphron, agrandi au-dessus': '#f6f1e8', 'Flèche : paroi d’un capillaire, agrandie à côté': '#f6f1e8'},
 'corpuscule': {'Feuillet pariétal de la capsule glomérulaire': '#f0dca0', 'Capillaires du glomérule (endothélium)': '#c0353a', 'Podocytes (feuillet viscéral de la capsule)': '#b9a3d6', 'Pédicelles des podocytes': '#cdb9e6', 'Cellules mésangiales': '#7fae7a', 'Artériole glomérulaire afférente': '#d6453f', 'Artériole glomérulaire efférente': '#a8323a', 'Cellules juxtaglomérulaires': '#e9b44c', 'Partie ascendante de l’anse / tubule distal': '#8fb36a', 'Macula densa': '#4f8f4a', 'Tubule contourné proximal': '#e3a34a'},
 'filtration': {'Globules rouges (restent dans le sang)': '#c0353a', 'Petites molécules (eau, glucose, urée, ions)': '#5fa8d3', 'Endothélium à pores (70 à 100 nm)': '#e07a6e', 'Membrane basale': '#e8d9b0', 'Pédicelles et fentes de filtration (6 à 7 nm)': '#cdb9e6', 'Podocytes': '#b9a3d6'},
 'nephron': {'Glomérule': '#c0353a', 'Capsule glomérulaire (de Bowman)': '#f0dca0', 'Artériole glomérulaire afférente': '#d6453f', 'Artériole glomérulaire efférente': '#a8323a', 'Artère interlobulaire': '#d6453f', 'Artère arquée': '#c93b36', 'Veine interlobulaire': '#4f6fa8', 'Veine arquée': '#3f5f98', 'Capillaires péritubulaires': '#b94c6a', 'Artériole et veinule droites': '#9a5a8c', 'Tubule contourné proximal': '#e3a34a', 'Anse de Henlé : partie descendante': '#e9c77a', 'Anse de Henlé : partie ascendante (segment grêle)': '#d9b15c', 'Anse de Henlé : partie ascendante (segment large)': '#c9973e', 'Tubule contourné distal': '#8fb36a', 'Tubule rénal collecteur': '#6f9cc4', 'Conduit papillaire': '#5584b3', 'Papille rénale': '#b44a5c', 'Calice rénal mineur': '#efe3cc', 'Capsule fibreuse': '#d9cbc0', 'Sens de l’urine (flèches)': '#3f4a5a'}, 'rein_d': {'Capsule fibreuse': '#f0e4dc', 'Cortex rénal': '#d9776d', 'Colonnes rénales': '#d27066', 'Pyramides rénales (médulla)': '#b54e59',
  'Papilles rénales': '#a64354', 'Calices mineurs': '#f7f3ef', 'Calices majeurs': '#f1ebe6', 'Bassinet (pelvis rénal)': '#ebe3dc', 'Sinus rénal': '#b3a69e',
  'Artère rénale': '#b8222d', 'Veine rénale': '#2f539e',
  'Néphron': '#eda23c', 'Tube rénal collecteur': '#d9862b', 'Tubule rénal droit d’une pyramide rénale': '#c9761f'}}
# Pointes des flèches (étiquettes) des schémas dessinés, en mm patient (décalage des schémas compris) : un point bien visible
# de face et propre à la partie (choisi sur une image de profondeur vue de face), au lieu du sommet le plus proche du centre
# de la boîte de la partie, qui tombait au milieu du glomérule pour le feuillet pariétal, les podocytes, etc. L'atlas pose la pointe
# exactement sur ce point (un sommet ne convient pas : les faces de coupe planes n'ont des sommets qu'à leurs bords).
ANCRES = {
 'deferents': [('Conduit déférent droit', [-36.8, -153.05, 809.43]), ('Ampoule du conduit déférent droit', [-12.3, -60.54, 812.23]), ('Conduit déférent gauche', [34.52, -152.98, 808.03]), ('Ampoule du conduit déférent gauche', [10.1, -60.78, 812.93])],   # voir outils/sagittale_h.py
 'coupe_testicule': [('Vaginale (tunique)', [-243.0, -107.68, 770.2]), ('Albuginée (tunique)', [-239.33, -110.03, 753.44]), ('Septums (cloisons)', [-223.98, -110.1, 777.1]), ('Lobules du testicule', [-221.87, -110.1, 742.03]), ('Rete testis (dans le médiastinum)', [-195.96, -110.1, 771.04]), ('Tubules séminifères contournés', [-231.73, -110.29, 767.66]), ('Canalicules efférents', [-192.86, -110.13, 784.98]), ('Tête de l’épididyme', [-193.42, -110.1, 796.25]), ('Corps de l’épididyme', [-185.96, -110.1, 759.21]), ('Queue de l’épididyme', [-188.07, -110.1, 723.02]), ('Conduit déférent', [-173.42, -109.31, 761.75])],
 'coupe_uterus': [('Périmétrium (séreuse)', [-214.11, -100.02, 895.84]), ('Myomètre (muscle)', [-223.11, -100.07, 868.15]), ('Endomètre (muqueuse)', [-214.11, -98.06, 880.61]), ('Col de l’utérus et canal cervical', [-214.11, -98.63, 849.46]), ('Vagin', [-213.88, -97.19, 830.08]), ('Isthme de la trompe', [-197.27, -101.31, 891.23]), ('Ampoule de la trompe', [-174.42, -101.74, 896.53]), ('Infundibulum (pavillon)', [-145.58, -103.3, 881.3]), ('Franges (fimbriae)', [-149.27, -98.6, 873.92]), ('Cortex de l’ovaire', [-269.95, -100.07, 859.15]), ('Médulla de l’ovaire', [-268.57, -100.07, 865.84]), ('Follicules primordiaux', [-281.72, -100.06, 867.92]), ('Follicule primaire', [-274.8, -100.05, 859.85]), ('Follicule secondaire', [-267.64, -100.07, 860.08]), ('Follicule mûr (de De Graaf)', [-254.72, -100.07, 864.23]), ('Antrum (liquide folliculaire)', [-257.72, -100.07, 862.15]), ('Ovocytes', [-259.11, -100.06, 860.54]), ('Follicule rompu (ovulation)', [-254.26, -100.06, 867.69]), ('Corps hémorragique', [-258.64, -100.07, 871.61]), ('Corps jaune', [-266.49, -100.07, 872.31]), ('Corps blanc', [-274.8, -100.07, 872.07]), ('Ovaire gauche (surface)', [-160.81, -105.04, 866.31]), ('Ligament propre de l’ovaire', [-186.88, -99.77, 876.0]), ('Ligament rond de l’utérus', [-232.8, -103.91, 882.92]), ('Ligament suspenseur de l’ovaire', [-284.03, -99.75, 867.46])],
 'rein_d': [('Capsule fibreuse', [-93.28, -69.4, 1058.06]), ('Cortex rénal', [-86.13, -70.8, 1072.78]), ('Colonnes rénales', [-69.19, -71.06, 1073.08]), ('Pyramides rénales (médulla)', [-81.18, -71.05, 1038.11]), ('Papilles rénales', [-65.08, -71.06, 1028.35]), ('Calices mineurs', [-67.44, -71.7, 1058.08]), ('Calices majeurs', [-57.44, -73.41, 1042.83]), ('Sinus rénal', [-57.94, -68.1, 1028.83]), ('Bassinet (pelvis rénal)', [-51.6, -71.1, 1049.81]), ('Artère rénale', [-46.44, -74.1, 1057.83]), ('Veine rénale', [-48.44, -74.03, 1045.58]), ('Néphron', [-71.35, -73.0, 1089.16]), ('Tube rénal collecteur', [-64.94, -72.58, 1087.33]), ('Tubule rénal droit d’une pyramide rénale', [-64.44, -72.64, 1079.08])],   # coupe du rein (arbre blanc des calices sur le sinus, vaisseaux au hile, comme la diapo 3) : pointes choisies sur une image de profondeur vue de face
 'nephron': [('Glomérule', [-167.98, -76.15, 1091.94]), ('Capsule glomérulaire (de Bowman)', [-172.85, -74.5, 1093.35]), ('Artériole glomérulaire afférente', [-160.95, -73.44, 1096.25]), ('Artériole glomérulaire efférente', [-161.65, -73.26, 1090.05]), ('Artère interlobulaire', [-157.95, -73.94, 1090.85]), ('Artère arquée', [-167.79, -71.4, 1063.2]), ('Veine interlobulaire', [-152.94, -71.77, 1085.96]), ('Veine arquée', [-167.21, -70.21, 1059.54]), ('Capillaires péritubulaires', [-181.48, -69.53, 1077.09]), ('Artériole et veinule droites', [-190.85, -69.64, 1038.55]), ('Tubule contourné proximal', [-183.15, -73.27, 1095.95]), ('Anse de Henlé : partie descendante', [-186.88, -73.26, 1034.28]), ('Anse de Henlé : partie ascendante (segment grêle)', [-179.36, -73.2, 1017.11]), ('Anse de Henlé : partie ascendante (segment large)', [-178.97, -73.87, 1049.32]), ('Tubule contourné distal', [-163.95, -76.25, 1084.95]), ('Tubule rénal collecteur', [-148.12, -74.3, 1069.95]), ('Conduit papillaire', [-152.94, -74.66, 1010.36]), ('Papille rénale', [-169.33, -74.89, 993.59]), ('Calice rénal mineur', [-166.05, -64.5, 986.07]), ('Capsule fibreuse', [-168.95, -70.84, 1116.43]), ('Sens de l’urine (flèches)', [-178.59, -75.44, 1051.05])],
 'corpuscule': [('Feuillet pariétal de la capsule glomérulaire', [-151.34, -75.0, 1169.86]), ('Capillaires du glomérule (endothélium)', [-158.33, -75.21, 1168.11]), ('Podocytes (feuillet viscéral de la capsule)', [-164.4, -69.57, 1175.93]), ('Pédicelles des podocytes', [-153.79, -71.36, 1159.95]), ('Cellules mésangiales', [-173.73, -76.44, 1163.1]), ('Artériole glomérulaire afférente', [-198.21, -74.79, 1172.2]), ('Artériole glomérulaire efférente', [-196.11, -74.09, 1154.35]), ('Cellules juxtaglomérulaires', [-193.32, -75.51, 1168.35]), ('Partie ascendante de l’anse / tubule distal', [-188.42, -67.66, 1180.36]), ('Macula densa', [-197.51, -68.64, 1164.38]), ('Tubule contourné proximal', [-148.19, -72.77, 1133.13])],
 'filtration': [('Globules rouges (restent dans le sang)', [-238.81, -74.16, 1172.21]), ('Petites molécules (eau, glucose, urée, ions)', [-260.05, -70.37, 1169.7]), ('Endothélium à pores (70 à 100 nm)', [-246.23, -78.14, 1166.3]), ('Membrane basale', [-245.03, -79.0, 1163.6]), ('Pédicelles et fentes de filtration (6 à 7 nm)', [-265.02, -78.2, 1161.9]), ('Podocytes', [-243.52, -78.93, 1153.48])],
}
DECALAGE_SCHEMAS = np.array([-40.0, 0.0, 0.0])   # mm : néphron, glomérule et barrière de filtration agrandis
PAR_FICHIER = {'SYNglom_pedicelles': 0, 'SYNglom_glomerule': 14000, 'SYNglom_capsule': 9000, 'SYNglom_podocytes': 3000}   # 0 = pas de simplification (pièces fines)
meshes = {}; parts = {}; marks = {}
for k, (ids, t) in SYSTEMES[SYS].items():
    if SEUL and k not in SEUL: continue
    vs, fs_ = [], []; off = 0; nf = 0; pr = []
    per = max(300, t // len(ids)) if len(ids) > 3 else t
    for i in ids:
        v, f = load(i, PAR_FICHIER.get(i, per))
        if i.startswith(('SYNneph_', 'SYNglom_', 'SYNfilt_')):   # schémas agrandis : écartés du rein droit (le trait de rappel s'allonge)
            v = v.copy(); sel = v[:, 0] < -93 if i == 'SYNneph_fond_lien' else slice(None); v[sel] += DECALAGE_SCHEMAS
        if (k.endswith('_f') or k == 'squelette_f') and i in OS_BASSIN: v = femme(v, i)
        key = i if i.startswith(('BP', 'SYN', 'ZA')) else 'FMA' + i
        en = ZNOMS.get(key) or NOMS.get(key, '')
        if k in MARKS: marks[k] = [[n, list(p)] for n, p in MARKS[k](v)]
        if k in ZMARKS and i == ids[0] and SYS in ('digestif', 'coeur'): marks[k] = [[n, p] for n, p in ZMARKS[k]]
        Z = ZONES.get(k) or ZONES_ID.get(i)
        pieces = [(n, p) for n, p in zip(Z[1], split(v, f, Z[0])) if p] if Z else [((fr(en) or en or key), (v, f))]
        for nom, (v, f) in pieces:
            vs.append(v); fs_.append(f + off)
            pr.append([nom, off, len(v), nf, len(f)]); off += len(v); nf += len(f)
    if len(pr) > 1 and k != 'squelette' and not (SYS == 'coeur' and k == 'foie'): parts[k] = pr   # repère d'un seul tenant
    v = np.concatenate(vs); f = np.concatenate(fs_)
    v = np.stack([v[:,0], v[:,2], -v[:,1]], 1)   # patient (X gauche, -Y avant, Z haut) -> three (x, y haut, z vers l'observateur)
    meshes[k] = (v, f); print(k, len(v), len(f), file=sys.stderr)
if SEUL:   # on garde le centre et l'échelle du JSON existant, on ne remplace que les pièces refaites
    out = json.load(open(OUT, encoding='utf-8')); center, scale = np.array(out['center']), out['scale']
else:
    allv = np.concatenate([m[0] for m in meshes.values()])
    lo, hi = allv.min(0), allv.max(0)
    center = (lo + hi) / 2; scale = (hi - lo).max() / 2
    out = {'center': center.round(3).tolist(), 'scale': float(scale), 'meshes': {}}
for k, (v, f) in meshes.items():
    q = np.round((v - center) / scale * 32767).clip(-32767, 32767).astype('<i2')
    idx = f.astype('<u2' if len(v) < 65536 else '<u4')
    out['meshes'][k] = {'pos': base64.b64encode(q.tobytes()).decode(), 'idx': base64.b64encode(idx.tobytes()).decode(), 'i32': len(v) >= 65536}
    if k in parts: out['meshes'][k]['parts'] = parts[k]
    if k in COULEURS_PARTIES: out['meshes'][k]['parts'] = [p + [COULEURS_PARTIES[k].get(p[0])] if COULEURS_PARTIES[k].get(p[0]) else p for p in parts[k]]
    if (k in ZONES or any(i in ZONES_ID for i in SYSTEMES[SYS][k][0])) and k in parts: out['meshes'][k]['zones'] = True   # découpage approximatif (pas dans BodyParts3D)
    if k in ANCRES and k in parts:
        out['meshes'][k]['ancres'] = [[n, [round(float(x), 4) for x in (np.array([p[0], p[2], -p[1]]) - center) / scale]] for n, p in ANCRES[k]]
    if k in marks:   # repères : même passage de coordonnées que les sommets, puis normalisés comme eux
        out['meshes'][k]['marks'] = [[n, [round(float(x), 4) for x in (np.array([p[0], p[2], -p[1]]) - center) / scale]] for n, p in marks[k]]  # [nom, 1er sommet, nb sommets, 1re face, nb faces]
json.dump(out, open(OUT, 'w'), separators=(',', ':'))
