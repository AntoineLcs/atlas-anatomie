// ---------- Annuler un déplacement (extrait d'app.js)
// installer(ATLAS) pose les écouteurs et renvoie les fonctions dont le reste de l'atlas a besoin.
// ATLAS (défini dans app.js) donne accès à l'état partagé de l'atlas : ATLAS.SYS, ATLAS.organs, ATLAS.camera, ATLAS.select()…
import { $ } from './commun.js?v=185a93bec2';

export function installer(ATLAS) {
  // Chaque prise d'organe (ou « Assembler ») mémorise où étaient les pièces avant ; Annuler les y renvoie, une étape à la fois.
  const undoStack = [];
  function pushUndo(ms) {
    if (!ms.length) return;
    undoStack.push(ms.map((m) => ({ m, target: m.userData.dragTarget.clone(), placed: m.userData.placed })));
    if (undoStack.length > 60) undoStack.shift();
    updateUndo();
  }
  function dropUndo() {   // geste abandonné (pincement) : la pièce revient et l'étape est oubliée
    for (const { m, target } of undoStack.pop() || []) m.userData.dragTarget.copy(target);
    updateUndo();
  }
  function clearUndo() { undoStack.length = 0; updateUndo(); }
  function updateUndo() { $('bUndo').disabled = !undoStack.length; }
  function undo() {
    const step = undoStack.pop();
    if (!step) return;
    ATLAS.stopIntro();
    for (const { m, target, placed } of step) {
      if (!m.parent) continue;                       // section changée entre-temps
      const u = m.userData;
      u.dragTarget.copy(target);
      if (ATLAS.puzzle.on && !ATLAS.puzzle.done && u.placed !== placed) {
        u.placed = placed; u.snapped = false; u.ghost.visible = !placed;
        if (!placed) u.drag.set(0, 0, 0);            // la pièce repart de sa place vers où elle était
      }
    }
    if (ATLAS.puzzle.on) { ATLAS.setMsg('Déplacement annulé.', ''); ATLAS.renderPuzzleCard(); }
    ATLAS.updateList(); updateUndo();
  }
  $('bUndo').addEventListener('click', undo);
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z' && !e.target.closest('input, textarea, [contenteditable]')) {
      if (!undoStack.length) return;
      e.preventDefault(); undo();
    }
  });
  return { pushUndo, dropUndo, clearUndo };
}
