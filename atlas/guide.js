// ---------- Guide des fonctionnalités (extrait d'app.js)
// installer(ATLAS) pose les écouteurs et renvoie les fonctions dont le reste de l'atlas a besoin.
// ATLAS (défini dans app.js) donne accès à l'état partagé de l'atlas : ATLAS.SYS, ATLAS.organs, ATLAS.camera, ATLAS.select()…
import { LANG, choisirLangue } from '../i18n.js?v=dbe7895578';
import { $ } from './commun.js?v=185a93bec2';

export function installer(ATLAS) {
  function setGuide(on) {
    $('guideFond').hidden = !on;
    if (on) { $('guide').querySelector('.gbody').scrollTop = 0; $('guideX').focus(); }
  }
  $('bGuide').addEventListener('click', () => setGuide(true));
  // À propos : une page sobre (contenu, cours, auteur, sources, droits), même fenêtre que le Guide
  function setApropos(on) {
    $('aproposFond').hidden = !on;
    if (on) { $('apropos').querySelector('.gbody').scrollTop = 0; $('aproposX').focus(); }
  }
  // Un seul bouton « Aide » en haut (16 décembre 2026 : Guide et À propos faisaient doublon) ; ses onglets passent
  // d'une page à l'autre dans la même fenêtre.
  document.querySelectorAll('.gtabs [data-aide]').forEach((b) => b.addEventListener('click', () => {
    if (b.getAttribute('aria-selected') === 'true') return;
    const g = b.dataset.aide === 'guide'; setApropos(!g); setGuide(g);
  }));
  $('aproposX').addEventListener('click', () => setApropos(false));
  $('aproposFond').addEventListener('click', (e) => { if (e.target === $('aproposFond')) setApropos(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('aproposFond').hidden) { e.stopImmediatePropagation(); setApropos(false); } }, true);
  $('guideX').addEventListener('click', () => setGuide(false));
  $('langue').value = LANG;
  $('langue').addEventListener('change', (e) => choisirLangue(e.target.value));
  $('guideFond').addEventListener('click', (e) => { if (e.target === $('guideFond')) setGuide(false); });
  $('guide').querySelectorAll('.gnav a').forEach((l) => l.addEventListener('click', (e) => {
    e.preventDefault(); const c = $('guide').querySelector(l.getAttribute('href'));
    const b = $('guide').querySelector('.gbody'); b.scrollTop = c.offsetTop - b.offsetTop;
  }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('guideFond').hidden) { e.stopImmediatePropagation(); setGuide(false); } }, true);

  // Contact : l'adresse est assemblée au clic pour que les robots ne la lisent pas dans la page.
  $('mailBtn').addEventListener('click', (e) => {
    const u = ['enio', 'tna'].join('').split('').reverse().join('') + ['sacul'].join('').split('').reverse().join('') + (2000 + 5);
    const d = String.fromCharCode(103, 109, 97, 105, 108) + '.' + 'moc'.split('').reverse().join('');
    const adr = u + '\u0040' + d, a = document.createElement('a');
    a.href = 'mai' + 'lto:' + adr; a.textContent = adr;
    e.currentTarget.replaceWith(a);
  });
  document.addEventListener('click', (e) => {
    const l = e.target.closest('[data-guide]'); if (!l) return;
    e.preventDefault(); setApropos(false); setGuide(true);
    const c = $(l.dataset.guide), b = $('guide').querySelector('.gbody');
    requestAnimationFrame(() => { b.scrollTop = c.offsetTop - b.offsetTop; });
  });
  return { setGuide, setApropos };
}
