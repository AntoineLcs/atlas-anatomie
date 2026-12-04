// Cycle hormonal de la femme sur 28 jours (CM 4 et CM 11) : courbes FSH, LH, œstrogènes, progestérone, phases,
// et état de l'ovaire (follicules, ovulation, corps jaune) et de l'endomètre pour chaque jour.
// Les courbes sont schématiques (unités relatives) : elles montrent quand chaque hormone monte et descend, pas des dosages.
export const JOURS = 28;
const per = (d, c) => { let x = d - c; x -= Math.round(x / JOURS) * JOURS; return x; };   // écart périodique (le jour 28 touche le jour 1)
const g = (d, c, wl, wr = wl) => { const x = per(d, c); return Math.exp(-((x / (x < 0 ? wl : wr)) ** 2)); };

export const HORMONES = [
  { id: 'fsh', nom: 'FSH', coul: '#3f7fbf', f: (d) => 0.15 + 0.2 * g(d, 3, 3.8) + 0.2 * g(d, 13.6, 0.8) },
  { id: 'lh', nom: 'LH', coul: '#2f9a5a', f: (d) => 0.09 + 0.86 * g(d, 13.6, 0.7, 0.8) + 0.04 * g(d, 21, 4) },
  { id: 'oes', nom: 'Œstrogènes', coul: '#d0703a', f: (d) => 0.08 + 0.56 * g(d, 12.7, 3.3, 1.1) + 0.27 * g(d, 21, 3.2, 3) },
  { id: 'pro', nom: 'Progestérone', coul: '#8a5fb5', f: (d) => 0.03 + 0.64 * g(d, 21.5, 3.6, 3.1) },
];

// Bandes du graphique : cycle de l'ovaire (et de l'endomètre)
export const PHASES = [
  [1, 6, 'Règles', 'm'],
  [6, 14, 'Phase folliculaire · proliférative', 'f'],
  [14, 15, 'Ovulation', 'o'],
  [15, 29, 'Phase lutéale · sécrétoire', 'l'],
];

// Ce qui se passe, jour par jour : [du jour, au jour, titre, texte, ovaire, endomètre]
export const ETAPES = [
  [1, 6, 'Règles (phase menstruelle)',
    'Sans grossesse, le corps jaune du cycle précédent a dégénéré : œstrogènes et progestérone sont au plus bas. Privé d’hormones, l’endomètre fonctionnel se détache et saigne. Le frein sur l’hypothalamus et l’hypophyse est levé : la FSH remonte.',
    'la FSH recrute plusieurs follicules (secondaires) ; le corps blanc s’efface', 'se détache : il devient très fin'],
  [6, 12, 'Phase folliculaire',
    'Sous la FSH, les follicules grandissent ; un seul devient dominant et les autres dégénèrent. Ses cellules sécrètent de plus en plus d’œstrogènes, qui reconstruisent l’endomètre. Œstrogènes et inhibine freinent la FSH (rétro-inhibition).',
    'un follicule dominant grossit (antrum, puis follicule de De Graaf)', 'se reconstruit sous les œstrogènes (phase proliférative)'],
  [12, 13.5, 'Pic d’œstrogènes',
    'Le follicule mûr fabrique beaucoup d’œstrogènes. À forte dose pendant environ 2 jours, ils stimulent au contraire l’hypothalamus (GnRH) et l’hypophyse : c’est le rétrocontrôle positif qui déclenche le pic de LH.',
    'follicule mûr (de De Graaf), environ 2 cm, collé à la surface', 'épais, prêt pour l’ovulation'],
  [13.5, 15, 'Ovulation',
    'Pic de LH (avec un petit pic de FSH) : environ 36 heures plus tard, le follicule mûr se rompt et libère l’ovocyte entouré de sa corona radiata. Les franges de la trompe le captent ; il reste fécondable environ 24 heures.',
    'le follicule se rompt et libère l’ovocyte (vers le jour 14)', 'les œstrogènes baissent un peu'],
  [15, 17.5, 'Formation du corps jaune',
    'Le follicule rompu se remplit de sang (corps hémorragique) puis, sous l’effet de la LH, ses cellules se transforment : il devient le corps jaune.',
    'corps hémorragique puis corps jaune', 'continue de s’épaissir'],
  [17.5, 25, 'Phase lutéale',
    'Le corps jaune sécrète surtout la progestérone, aussi des œstrogènes et de l’inhibine. La progestérone rend l’endomètre sécrétoire (glandes et vaisseaux) : il est prêt pour l’implantation vers le jour 21. Progestérone et œstrogènes freinent GnRH, FSH et LH : aucun nouveau follicule ne mûrit.',
    'corps jaune actif (pic de progestérone vers le jour 21)', 'épaisseur maximale, sécrétoire'],
  [25, 29, 'Fin du cycle',
    'Sans fécondation, le corps jaune dégénère en corps blanc : progestérone et œstrogènes chutent. Les artères de l’endomètre se resserrent, il manque de sang : les règles vont commencer. La FSH remonte déjà pour le cycle suivant. S’il y a grossesse, l’hCG de l’embryon garde le corps jaune en vie.',
    'le corps jaune devient corps blanc ; de nouveaux follicules démarrent', 'manque de sang, va se détacher'],
];

// Taille de chaque stade de l'ovaire (0 : absent, 1 : taille du schéma) et épaisseur de l'endomètre, par jour (interpolées)
export const CLES = {
  prim: [[1, 1], [29, 1]],
  sec: [[1, 0.7], [6, 1], [9, 0], [24, 0], [29, 0.7]],
  mur: [[1, 0], [6, 0], [8, 0.5], [13.4, 1], [14.1, 0], [29, 0]],
  lib: [[1, 0], [13.9, 0], [14.2, 1], [15.6, 1], [16.2, 0], [29, 0]],
  hemo: [[1, 0], [15, 0], [15.8, 1], [16.8, 1], [17.6, 0], [29, 0]],
  jaune: [[1, 0], [16.6, 0], [18, 0.55], [21, 1], [24, 1], [26.5, 0], [29, 0]],
  blanc: [[1, 0.8], [5, 0.4], [7, 0], [25, 0], [27, 0.8], [29, 0.8]],
  endo: [[1, 1], [2.5, 0.72], [5, 0.18], [6, 0.2], [14, 0.62], [20, 1], [27, 1], [29, 1]],
  regles: [[1, 0.85], [4, 0.7], [6, 0], [27.5, 0], [29, 0.85]],
};
export function cle(nom, d) {
  const k = CLES[nom];
  for (let i = 1; i < k.length; i++) if (d <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; const t = (d - a) / (b - a); return va + (vb - va) * t * t * (3 - 2 * t); }
  return k[k.length - 1][1];
}
// Partie de la coupe agrandie → stade (les autres parties de la coupe ne bougent pas)
export const STADE_PARTIE = [
  [/^Follicules primordiaux/, 'prim'], [/^Follicule primaire/, 'prim'], [/^Follicule secondaire/, 'sec'], [/^Follicule mûr/, 'mur'],
  [/^Follicule rompu/, 'lib'], [/^Corps hémorragique/, 'hemo'], [/^Corps jaune/, 'jaune'], [/^Corps blanc/, 'blanc'],
  [/^Antrum/, null], [/^Ovocytes/, null],   // null : stade du follicule le plus proche
];

// Graphique SVG : bandes des phases, courbes, jours, curseur
export function graphique(W = 400, H = 100) {
  const bas = H - 2, haut = 6, y = (v) => (bas - v * (bas - haut)).toFixed(1), x = (d) => ((d - 1) / JOURS * W).toFixed(1);
  const bandes = PHASES.map(([a, b, , c]) => `<rect x="${x(a)}" y="0" width="${(b - a) / JOURS * W}" height="${bas}" class="band c${c}"/>`).join('');
  const courbes = HORMONES.map((h) => {
    const pts = []; for (let i = 0; i <= 280; i++) { const d = 1 + i / 10; pts.push(`${x(d)},${y(h.f(d))}`); }
    return `<polyline points="${pts.join(' ')}" style="stroke:${h.coul}"/>`;
  }).join('');
  // les jours en HTML sous le tracé (un texte SVG serait déformé par preserveAspectRatio="none")
  const jours = [1, 7, 14, 21, 28].map((d) => `<span style="left:${((d - 0.5) / JOURS * 100).toFixed(2)}%">J${d}</span>`).join('');
  return `<div class="cycg"><svg id="cycSvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${bandes}<line x1="0" x2="${W}" y1="${bas}" y2="${bas}" class="axe"/>${courbes}<line id="cycCur" x1="0" x2="0" y1="0" y2="${H}"/></svg><div class="cycj">${jours}</div></div>`;
}
