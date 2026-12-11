// ---------- Quiz (extrait d'app.js)
// installer(ATLAS) pose les écouteurs et renvoie les fonctions dont le reste de l'atlas a besoin.
// ATLAS (défini dans app.js) donne accès à l'état partagé de l'atlas : ATLAS.SYS, ATLAS.organs, ATLAS.camera, ATLAS.select()…
import * as THREE from 'three';
import { $, esc } from './commun.js?v=185a93bec2';

export function installer(ATLAS) {
  const quiz = { on: false, target: null, score: 0, tries: 0, mode: 'trouver', wait: false, last: null, first: true };
  // Quiz « Questions » : un extrait de fiche (ou le « à retenir ») dont le nom est masqué, 4 propositions
  function masque(txt, nom) {
    const mots = nom.replace(/[()]/g, ' ').split(/[\s'’-]+/).filter((w) => w.length >= 4 && !/^(droit|droite|gauche|glande|glandes|articulation|ligaments?|partie|nœuds?)$/i.test(w));
    let t = esc(txt);
    for (const w of mots) t = t.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, Math.max(4, w.length - 2)) + '\\p{L}*', 'giu'), '<b>…</b>');
    return t;
  }
  function questionNext() {
    const ids = ATLAS.activePickables().map((m) => m.userData.id).filter((id) => ATLAS.ORG[id].fiches?.length);
    if (ids.length < 2) { $('qq').textContent = 'Pas assez de pièces pour ce quiz ici.'; return; }
    const id = ATLAS.revPick(ids), o = ATLAS.ORG[id];
    const vus = new Map();   // textes communs à plusieurs pièces (ex. structure d'une synoviale) : pas de question dessus
    for (const x of ids) for (const [, t] of ATLAS.ORG[x].fiches) vus.set(t, (vus.get(t) || 0) + 1);
    let items = [...o.fiches.map(([t, x]) => [t, x]), ['À retenir', o.retenir]].filter(([, x]) => x && (vus.get(x) || 0) < 2);
    if (!items.length) items = [['À retenir', o.retenir]];
    const [titre, txt] = items[Math.floor(Math.random() * items.length)];
    const autres = ids.filter((x) => x !== id && ATLAS.ORG[x].nom !== o.nom).sort(() => Math.random() - 0.5).slice(0, 3);
    const choix = [id, ...autres].sort(() => Math.random() - 0.5);
    quiz.target = id; quiz.wait = false;
    $('qscore').textContent = `Questions · ${quiz.score} / ${quiz.tries}`;
    $('qq').innerHTML = `<b>${esc(titre)}.</b> ${masque(txt, o.nom)}<br><span class="score">De quelle pièce parle-t-on ?</span>`;
    $('qchoices').innerHTML = choix.map((c) => `<button type="button" data-id="${c}">${esc(ATLAS.ORG[c].nom)}</button>`).join('');
    $('qchoices').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => questionAnswer(b)));
    $('quiz').classList.remove('good', 'bad');
  }
  function questionAnswer(b) {
    if (quiz.wait) return; quiz.wait = true;
    const ok = b.dataset.id === quiz.target; quiz.tries++; if (ok) quiz.score++;
    ATLAS.revNote(quiz.target, ok);
    $('qchoices').querySelectorAll('button').forEach((x) => { if (x.dataset.id === quiz.target) x.classList.add('ok'); else if (x === b) x.classList.add('ko'); });
    $('quiz').classList.toggle('good', ok); $('quiz').classList.toggle('bad', !ok);
    $('qscore').textContent = (ok ? 'Bravo ! · ' : `Non : c’était ${ATLAS.ORG[quiz.target].nom} · `) + `${quiz.score} / ${quiz.tries}`;
    flash(ATLAS.organs[quiz.target], 0x2f8a4c); ATLAS.focusTarget = ATLAS.worldPos(ATLAS.organs[quiz.target]);
    setTimeout(questionNext, ok ? 1400 : 2600);
  }
  function quizMode(m) {
    quiz.mode = m; quiz.score = 0; quiz.tries = 0; quiz.last = null;
    $('quiz').classList.toggle('qa', m === 'questions');
    $('qmode').textContent = m === 'questions' ? 'Retrouver' : 'Questions';
    $('qmode').title = m === 'questions' ? 'Quiz : retrouver l’organe dans le modèle' : 'Quiz : questions sur les fiches du cours';
    if (m === 'questions') questionNext(); else quizNext();
  }
  $('qmode').addEventListener('click', () => quizMode(quiz.mode === 'questions' ? 'trouver' : 'questions'));
  function quizNext() {
    quiz.target = ATLAS.revPick(ATLAS.activePickables().map((m) => m.userData.id)); quiz.first = true;
    $('qtarget').textContent = ATLAS.ORG[quiz.target].nom;
    $('qscore').textContent = `Quiz · ${quiz.score} / ${quiz.tries}`;
    $('quiz').classList.remove('good', 'bad');
  }
  function quizAnswer(id) {
    quiz.tries++;
    const ok = id === quiz.target;
    if (ok) quiz.score++;
    if (quiz.first) { quiz.first = false; ATLAS.revNote(quiz.target, ok); }   // seule la première tentative compte
    $('quiz').classList.toggle('good', ok); $('quiz').classList.toggle('bad', !ok);
    $('qscore').textContent = ok ? `Bravo ! · ${quiz.score} / ${quiz.tries}` : `Non, ça c’est : ${ATLAS.ORG[id].nom} · ${quiz.score} / ${quiz.tries}`;
    flash(ATLAS.organs[id], ok ? 0x2f8a4c : 0xb5473a);
    if (ok) setTimeout(quizNext, 1100);
  }
  function setQuiz(v) {
    quiz.on = v; $('quiz').hidden = !v; $('bQuiz').classList.toggle('on', v);
    document.body.classList.toggle('quiz-on', v);
    if (v) { ATLAS.select(null); ATLAS.paintRev(); quizMode(quiz.mode); }
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ATLAS.puzzle.on && !ATLAS.exam.on) { if (quiz.on) setQuiz(false); else ATLAS.select(null); } });
  $('bQuiz').addEventListener('click', () => { ATLAS.stopIntro(); setQuiz(!quiz.on); });
  $('qstop').addEventListener('click', () => setQuiz(false));
  $('qskip').addEventListener('click', () => {
    quiz.tries++;
    if (quiz.mode === 'questions' ? !quiz.wait : quiz.first) ATLAS.revNote(quiz.target, false);   // passer = pas su
    if (quiz.mode === 'questions') questionNext(); else quizNext(); });
  const flashes = new Map();
  function flash(m, hex) { if (m) flashes.set(m, { color: new THREE.Color(hex), t: 1 }); }
  return { quiz, masque, quizAnswer, setQuiz, flashes, flash };
}
