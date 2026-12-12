// Petites fonctions partagées par app.js et les modules d'atlas/.
export const $ = (id) => document.getElementById(id);
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const tactile = matchMedia('(pointer: coarse)').matches;
export const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
