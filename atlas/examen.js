// ---------- Examen blanc (extrait d'app.js)
// installer(ATLAS) pose les écouteurs et renvoie les fonctions dont le reste de l'atlas a besoin.
// ATLAS (défini dans app.js) donne accès à l'état partagé de l'atlas : ATLAS.SYS, ATLAS.organs, ATLAS.camera, ATLAS.select()…
import { SYSTEMES, ORDRE } from '../systemes.js?v=82325ee40e';
import { REV, saveRev, POIDS, POIDS_NEUF } from '../revision.js?v=f53ac12004';
import { LANG } from '../i18n.js?v=1adf77ffe5';
import { $, esc } from './commun.js?v=185a93bec2';

export function installer(ATLAS) {
  // Questions mélangées sur les sections choisies, chrono, aucune correction pendant l'épreuve, bilan à la fin.
  // Types : « fiche » (extrait masqué), « nommer » (une pièce allumée), « légender » (une partie allumée), « retrouver » (cliquer la pièce).
  const exam = { on: false, qs: [], i: 0, rep: [], t0: 0, limite: 0, pause: 0, pauseT0: 0, timer: null, chargement: false, secs: [], n: 20, chrono: true };
  const EX_KEY = 'atlas-examens';
  const EX_TYPES = { fiche: 'Fiche', nommer: 'Nommer', legende: 'Légender', retrouver: 'Retrouver' };
  const exSecs = () => ORDRE.filter((s) => !SYSTEMES[s].composite);
  const exPieces = (sec) => Object.entries(SYSTEMES[sec].ORGANES).filter(([, o]) => o.groupe !== 'repere' && ATLAS.pourSexe(o)).map(([k]) => k);
  function exHisto() { try { return JSON.parse(localStorage.getItem(EX_KEY) || '[]'); } catch { return []; } }
  const melange = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Tirage pondéré par le suivi des révisions : les pièces ratées ou jamais vues sortent plus souvent
  function exPick(sec, ids, deja) {
    const c = ids.filter((id) => !deja.has(`${sec}.${id}`)); const L = c.length ? c : ids;
    const w = L.map((id) => { const r = REV[`${sec}.${id}`]; return r ? POIDS[r.b] : POIDS_NEUF; });
    let x = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < L.length; i++) { x -= w[i]; if (x <= 0) return L[i]; }
    return L[L.length - 1];
  }
  // Pièges : d'abord des pièces du même groupe (trois épithéliums, trois os du crâne…), puis le reste de la section
  function exPieges(sec, id, n = 3, texte = '') {
    // une pièce dont le nom apparaît dans l'extrait serait aussi une bonne réponse : on l'écarte
    const t = ATLAS.norm(texte), cite = (k) => t && ATLAS.norm(O[k].nom).split(/[^a-z]+/).some((w) => w.length >= 5 && t.includes(w));
    const O = SYSTEMES[sec].ORGANES, o = O[id], ids = exPieces(sec).filter((k) => k !== id && O[k].nom !== o.nom && !cite(k));
    const meme = melange(ids.filter((k) => O[k].groupe === o.groupe)), autres = melange(ids.filter((k) => O[k].groupe !== o.groupe));
    const out = []; const noms = new Set([o.nom]);
    for (const k of [...meme, ...autres]) { if (out.length >= n) break; if (!noms.has(O[k].nom)) { noms.add(O[k].nom); out.push(k); } }
    return out;
  }
  function exGenerer() {
    const secs = exam.secs.filter((s) => exPieces(s).length >= 4);
    if (!secs.length) return [];
    const tot = secs.reduce((a, s) => a + exPieces(s).length, 0);
    // répartition proportionnelle au nombre de pièces, au moins une question par section
    let parts = secs.map((s) => Math.max(1, Math.round((exam.n * exPieces(s).length) / tot)));
    while (parts.reduce((a, b) => a + b, 0) > exam.n) { const i = parts.indexOf(Math.max(...parts)); parts[i]--; }
    while (parts.reduce((a, b) => a + b, 0) < exam.n) { const i = parts.indexOf(Math.min(...parts)); parts[i]++; }
    const qs = [], deja = new Set();
    secs.forEach((sec, si) => {
      const ids = exPieces(sec), avecFiche = ids.filter((k) => SYSTEMES[sec].ORGANES[k].fiches?.length);
      const types = [];
      for (let k = 0; k < parts[si]; k++) types.push(['fiche', 'nommer', 'legende', 'fiche', 'retrouver', 'nommer', 'legende'][k % 7]);
      const lot = melange(types).map((type) => {
        const pool = type === 'fiche' ? avecFiche : ids;
        const id = exPick(sec, pool.length ? pool : ids, deja); deja.add(`${sec}.${id}`);
        return { sec, type, id };
      });
      qs.push(...lot);
    });
    return qs;
  }
  function exPanneau(html) { const el = $('exam'); el.innerHTML = html; el.hidden = false; return el; }
  function exReglages() {
    if (ATLAS.puzzle.on) ATLAS.stopPuzzle();
    if (ATLAS.quiz.on) ATLAS.setQuiz(false);
    if (ATLAS.beat.on) ATLAS.setBeat(false);
    if (ATLAS.cyc.on) ATLAS.setCycle(false);
    ATLAS.stopIntro();
    if (!exam.secs.length) exam.secs = ATLAS.SYS && !ATLAS.SYS.composite ? [ATLAS.SYS_ID] : exSecs();
    const h = exHisto().slice(-5).reverse();
    exPanneau(`<div class="exhead"><h3>Examen blanc</h3><button class="btn" type="button" data-x="fermer">Fermer</button></div>
      <p class="exaide">Questions mélangées : extraits de fiches, pièce ou partie allumée à nommer, pièce à retrouver dans le modèle. Pas de correction pendant l’épreuve : tout est corrigé à la fin.</p>
      <div class="exlab">Sections <button type="button" class="lreset" data-x="toutes">Tout</button><button type="button" class="lreset" data-x="aucune">Aucune</button></div>
      <div class="exchips">${exSecs().map((s) => `<button type="button" class="exchip" data-s="${s}" aria-pressed="${exam.secs.includes(s)}"><span class="dot" style="background:${ATLAS.SEC_COUL(s)}"></span>${SYSTEMES[s].court}</button>`).join('')}</div>
      <div class="exlab">Nombre de questions</div>
      <div class="exchips">${[10, 20, 40].map((n) => `<button type="button" class="exchip" data-n="${n}" aria-pressed="${exam.n === n}">${n}</button>`).join('')}
        <button type="button" class="exchip" data-x="chrono" aria-pressed="${exam.chrono}">Chrono : 1 min par question</button></div>
      ${h.length ? `<p class="exaide">Dernières notes : ${h.map((e) => `<b>${e.note}/${e.n}</b> <span>(${new Date(e.d).toLocaleDateString(LANG === 'en' ? 'en-GB' : 'fr-BE', { day: 'numeric', month: 'short' })})</span>`).join(' · ')}</p>` : ''}
      <div class="exbtns"><button class="btn primary" type="button" data-x="go">Commencer l’examen</button></div>`);
    const el = $('exam');
    el.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => {
      const s = b.dataset.s; exam.secs = exam.secs.includes(s) ? exam.secs.filter((x) => x !== s) : [...exam.secs, s];
      b.setAttribute('aria-pressed', String(exam.secs.includes(s)));
    }));
    el.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => {
      exam.n = +b.dataset.n; el.querySelectorAll('[data-n]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
    el.querySelector('[data-x="chrono"]').addEventListener('click', (e) => { exam.chrono = !exam.chrono; e.currentTarget.setAttribute('aria-pressed', String(exam.chrono)); });
    el.querySelector('[data-x="toutes"]').addEventListener('click', () => { exam.secs = exSecs(); exReglages(); });
    el.querySelector('[data-x="aucune"]').addEventListener('click', () => { exam.secs = []; exReglages(); });
    el.querySelector('[data-x="fermer"]').addEventListener('click', exFermer);
    el.querySelector('[data-x="go"]').addEventListener('click', () => {
      exam.secs = ORDRE.filter((s) => exam.secs.includes(s));
      if (!exam.secs.length) { el.querySelector('.exaide').textContent = 'Choisis au moins une section.'; return; }
      exDemarrer();
    });
  }
  function exDemarrer() {
    exam.qs = exGenerer(); exam.rep = exam.qs.map(() => null); exam.i = 0; exam.on = true;
    exam.limite = exam.chrono ? exam.qs.length * 60000 : 0; exam.pause = 0; exam.t0 = performance.now();
    document.body.classList.add('exam-on'); ATLAS.select(null, false);
    clearInterval(exam.timer); exam.timer = setInterval(exTic, 500);
    exQuestion();
  }
  const exEcoule = () => performance.now() - exam.t0 - exam.pause - (exam.chargement ? performance.now() - exam.pauseT0 : 0);
  const fmtMin = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function exTic() {
    if (!exam.on) return;
    const el = $('exchrono'); if (!el) return;
    if (exam.limite) {
      const reste = exam.limite - exEcoule(); el.textContent = fmtMin(reste); el.classList.toggle('urgent', reste < 60000);
      if (reste <= 0) exFin(true);
    } else el.textContent = fmtMin(exEcoule());
  }
  function exNettoyer() {
    const m = ATLAS.selected;
    if (m) { m.userData.focusPart = null; if (m.userData.parts) ATLAS.paintParts(m); }
    ATLAS.selected = null; ATLAS.followSel = false;
  }
  async function exQuestion() {
    exNettoyer();
    const q = exam.qs[exam.i]; if (!q) return exFin(false);
    if (ATLAS.SYS_ID !== q.sec) {
      exam.chargement = true; exam.pauseT0 = performance.now();
      exPanneau(`<div class="exhead"><span class="exnum">Question ${exam.i + 1} / ${exam.qs.length}</span></div><p class="exaide">Chargement : ${esc(SYSTEMES[q.sec].nom.toLowerCase())}…</p>`);
      await ATLAS.showSystem(q.sec);
      try { history.replaceState(null, '', '#' + q.sec); } catch { /* */ }
      exam.pause += performance.now() - exam.pauseT0; exam.chargement = false;
      if (!exam.on) return;
      document.body.classList.add('exam-on'); ATLAS.stopIntro(); ATLAS.setExplode(0);
    }
    const O = ATLAS.ORG, o = O[q.id];
    let prompt = '', choix = null;
    if (q.type === 'legende') {
      // une pièce de la section qui a au moins 3 parties aux noms distincts
      const cand = q.cand || ATLAS.pickables.filter((m) => m.userData.parts && ATLAS.isShown(m) && new Set(m.userData.parts.map(([n]) => n)).size >= 3).map((m) => m.userData.id);
      if (!cand.length) q.type = 'nommer';
      else {
        if (!q.part) {
          q.id = cand.includes(q.id) ? q.id : cand[Math.floor(Math.random() * cand.length)];
          const P = ATLAS.organs[q.id].userData.parts, noms = [...new Set(P.map(([n]) => n))];
          // partie à allumer : assez grosse pour être vue (au moins 5 % des sommets de la pièce)
          const tot = P.reduce((a, p) => a + p[2], 0), visibles = noms.filter((n) => P.filter((p) => p[0] === n).reduce((a, p) => a + p[2], 0) >= 0.05 * tot);
          const nom = (visibles.length ? visibles : noms)[Math.floor(Math.random() * (visibles.length || noms.length))];
          q.part = { i: P.findIndex(([n]) => n === nom), nom, choix: melange([nom, ...melange(noms.filter((n) => n !== nom)).slice(0, 3)]) };
        }
        prompt = `Pièce : <b>${esc(O[q.id].nom)}</b>. Comment s’appelle la partie allumée ?`;
        choix = q.part.choix.map((n) => ({ v: n, t: n }));
        const m = ATLAS.organs[q.id]; ATLAS.selected = m; m.userData.focusPart = q.part.i; ATLAS.followSel = true; ATLAS.focusTarget = ATLAS.worldPos(m); ATLAS.paintParts(m);
      }
    }
    if (q.type === 'nommer') {
      prompt = 'Quelle est la pièce allumée dans le modèle ?';
      q.choix = q.choix || melange([q.id, ...exPieges(q.sec, q.id)]);
      choix = q.choix.map((k) => ({ v: k, t: O[k].nom }));
      const m = ATLAS.organs[q.id]; if (m) { ATLAS.selected = m; ATLAS.followSel = true; ATLAS.focusTarget = ATLAS.worldPos(m); }
    }
    if (q.type === 'fiche') {
      if (!q.texte) {
        const vus = new Map();
        for (const x of exPieces(q.sec)) for (const [, t] of O[x].fiches || []) vus.set(t, (vus.get(t) || 0) + 1);
        let items = [...(o.fiches || []), ['À retenir', o.retenir]].filter(([, x]) => x && (vus.get(x) || 0) < 2);
        if (items.some(([, x]) => x.length >= 40)) items = items.filter(([, x]) => x.length >= 40);   // un extrait trop court ne permet pas de trancher
        if (!items.length) items = [['À retenir', o.retenir]];
        const [titre, txt] = items[Math.floor(Math.random() * items.length)];
        q.texte = `<b>${esc(titre)}.</b> ${ATLAS.masque(txt, o.nom)}`; q.choix = melange([q.id, ...exPieges(q.sec, q.id, 3, txt)]);
      }
      prompt = `${q.texte}<br><span class="exsub">De quelle pièce parle-t-on ?</span>`;
      choix = q.choix.map((k) => ({ v: k, t: O[k].nom }));
      ATLAS.focusTarget = ATLAS.HOME_TARGET.clone();
    }
    if (q.type === 'retrouver') {
      prompt = `Clique dans le modèle sur : <b>${esc(o.nom)}</b>`;
      ATLAS.focusTarget = ATLAS.HOME_TARGET.clone();
    }
    const r = exam.rep[exam.i];
    exPanneau(`<div class="exhead"><span class="exnum">Question ${exam.i + 1} / ${exam.qs.length} · ${EX_TYPES[q.type]} · ${esc(SYSTEMES[q.sec].court)}</span>
        <span class="exchrono" id="exchrono"></span></div>
      <div class="exbar"><i style="width:${(100 * exam.i) / exam.qs.length}%"></i></div>
      <p class="exq">${prompt}</p>
      ${choix ? `<div class="qchoices exchoix">${choix.map((c) => `<button type="button" data-v="${esc(c.v)}" class="${r === c.v ? 'pick' : ''}">${esc(c.t)}</button>`).join('')}</div>`
        : `<p class="exsub" id="exret">${r ? `Ta réponse : <b>${esc(O[r]?.nom || '')}</b> (tu peux cliquer une autre pièce)` : 'Tourne et zoome librement, puis clique la pièce.'}</p>`}
      <div class="exbtns"><button class="btn" type="button" data-x="stop">Abandonner</button><button class="btn primary" type="button" data-x="next">${r ? (exam.i + 1 < exam.qs.length ? 'Suivante' : 'Terminer') : 'Passer'}</button></div>`);
    exTic();
    const el = $('exam');
    el.querySelectorAll('.exchoix button').forEach((b) => b.addEventListener('click', () => {
      exam.rep[exam.i] = b.dataset.v; el.querySelectorAll('.exchoix button').forEach((x) => x.classList.toggle('pick', x === b));
      el.querySelector('[data-x="next"]').textContent = exam.i + 1 < exam.qs.length ? 'Suivante' : 'Terminer';
    }));
    el.querySelector('[data-x="next"]').addEventListener('click', () => { exam.i++; exQuestion(); });
    el.querySelector('[data-x="stop"]').addEventListener('click', () => exFin(false, true));
  }
  function exClic(m) {   // réponse « retrouver » : la pièce cliquée dans le modèle
    const q = exam.qs[exam.i]; if (!q || q.type !== 'retrouver' || !m || exam.chargement) return;
    exam.rep[exam.i] = m.userData.id; ATLAS.flash(m, 0x3f7fbf);
    const p = $('exret'); if (p) p.innerHTML = `Ta réponse : <b>${esc(ATLAS.ORG[m.userData.id].nom)}</b> (tu peux cliquer une autre pièce)`;
    const b = $('exam').querySelector('[data-x="next"]'); if (b) b.textContent = exam.i + 1 < exam.qs.length ? 'Suivante' : 'Terminer';
  }
  function exJuste(q, r) { return q.type === 'legende' ? r === q.part?.nom : r === q.id; }
  function exFin(tempsEcoule, abandon = false) {
    if (!exam.on) return;
    exam.on = false; clearInterval(exam.timer); exNettoyer();
    document.body.classList.remove('exam-on');
    const duree = exEcoule(), qs = exam.qs.slice(0, abandon ? exam.i : exam.qs.length);
    const ok = qs.map((q, i) => exJuste(q, exam.rep[i]));
    const note = ok.filter(Boolean).length;
    // le suivi des révisions retient le résultat de chaque pièce
    qs.forEach((q, i) => { const k = `${q.sec}.${q.id}`, r = REV[k] || (REV[k] = { b: 0, n: 0, ok: 0 }); r.n++; if (ok[i]) r.ok++; r.b = ok[i] ? Math.min(4, r.b + 1) : 0; r.t = Date.now(); });
    saveRev(); ATLAS.paintRev();
    if (qs.length && !abandon) { const h = exHisto(); h.push({ d: Date.now(), note, n: qs.length, secs: exam.secs }); try { localStorage.setItem(EX_KEY, JSON.stringify(h.slice(-30))); } catch { /* */ } }
    const parSec = {}; qs.forEach((q, i) => { const s = parSec[q.sec] || (parSec[q.sec] = [0, 0]); s[1]++; if (ok[i]) s[0]++; });
    const sur20 = qs.length ? Math.round((note / qs.length) * 200) / 10 : 0;
    const lib = (q, r) => (r == null ? '<i>pas de réponse</i>' : esc(q.type === 'legende' ? r : SYSTEMES[q.sec].ORGANES[r]?.nom || r));
    const erreurs = qs.map((q, i) => [q, i]).filter(([, i]) => !ok[i]);
    exPanneau(`<div class="exhead"><h3>${abandon ? 'Examen interrompu' : tempsEcoule ? 'Temps écoulé' : 'Résultat'}</h3><button class="btn" type="button" data-x="fermer">Fermer</button></div>
      <div class="exnote"><b>${note}</b> / ${qs.length}${qs.length !== 20 && qs.length ? `<span>soit ${String(sur20).replace('.', ',')} / 20</span>` : ''}<span>en ${fmtMin(duree)}</span></div>
      <div class="exsecs">${Object.entries(parSec).map(([s, [a, n]]) => `<span><span class="dot" style="background:${ATLAS.SEC_COUL(s)}"></span>${SYSTEMES[s].court} ${a}/${n}</span>`).join('')}</div>
      ${erreurs.length ? `<div class="exlab">À revoir (${erreurs.length})</div><ol class="exerr">${erreurs.map(([q, i]) => {
        const o = SYSTEMES[q.sec].ORGANES[q.id];
        return `<li><div class="exe1"><span class="exnum">Q${i + 1} · ${EX_TYPES[q.type]}</span> ${q.type === 'legende' ? `${esc(o.nom)} : <b>${esc(q.part?.nom || '')}</b>` : `<b>${esc(o.nom)}</b>`}</div>
          <div class="exe2">Ta réponse : ${lib(q, exam.rep[i])}</div>
          <div class="exe3"><b>À retenir.</b> ${esc(o.retenir || '')}</div>
          <button type="button" class="lreset" data-fiche="${q.sec}|${q.id}">Voir la fiche ›</button></li>`;
      }).join('')}</ol>` : qs.length ? '<p class="exaide">Aucune erreur, bravo !</p>' : ''}
      <div class="exbtns"><button class="btn" type="button" data-x="reglages">Changer les réglages</button><button class="btn primary" type="button" data-x="encore">Nouvel examen</button></div>`);
    const el = $('exam');
    el.querySelector('[data-x="fermer"]').addEventListener('click', exFermer);
    el.querySelector('[data-x="reglages"]').addEventListener('click', exReglages);
    el.querySelector('[data-x="encore"]').addEventListener('click', exDemarrer);
    el.querySelectorAll('[data-fiche]').forEach((b) => b.addEventListener('click', async () => {
      const [s, id] = b.dataset.fiche.split('|'); exFermer();
      if (ATLAS.SYS_ID !== s) { location.hash = s; await ATLAS.showSystem(s); }
      if (ATLAS.organs[id]) ATLAS.select(id);
    }));
  }
  function exFermer() {
    if (exam.on) { exam.on = false; clearInterval(exam.timer); exNettoyer(); }
    document.body.classList.remove('exam-on'); $('exam').hidden = true; ATLAS.select(null);
  }
  $('bExam').addEventListener('click', () => { if (exam.on) return; if ($('exam').hidden) exReglages(); else exFermer(); });
  return { exam, exClic, exFermer };
}
