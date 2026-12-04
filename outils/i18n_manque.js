// Parcourt l’atlas en anglais (?dev) et liste les textes français affichés sans traduction (voir outils/i18n_build.py).
// Serveur : python3 -m http.server 8765 ; puis node outils/i18n_manque.js [sections,séparées,par,virgules] [sortie.json]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
  await ctx.addInitScript(() => localStorage.setItem('atlas-lang', 'en'));
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const all = new Set();
  const sections = process.argv[2] ? process.argv[2].split(',') : null;
  await p.goto('http://localhost:8765/?dev', { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  const ids = sections || await p.evaluate(() => [...document.querySelectorAll('#tabs [data-sys]')].map((e) => e.dataset.sys));
  const grab = async () => { for (const s of await p.evaluate(() => window.atlasManque ? atlasManque() : [])) all.add(s); };
  const click = async (sel) => { try { const e = await p.$(sel); if (e && await e.isVisible()) { await e.click({ timeout: 1500 }); await p.waitForTimeout(400); } } catch {} };
  await click('#bGuide'); await grab(); await click('#guideX');
  for (const id of ids) {
    await p.evaluate((id) => { location.hash = id; }, id);
    await p.waitForTimeout(2500);
    for (const sx of [0, 1]) {
      const items = await p.$$('#list .item[data-id]');
      for (const it of items.slice(0, 6).concat(items.slice(-3))) { try { if (await it.isVisible()) { await it.click({ timeout: 1000 }); await p.waitForTimeout(250); } } catch {} }
      await grab();
      await click('#bBeat'); await p.waitForTimeout(1500); await grab(); await click('#bBeat');
      await click('#bCycle'); await p.waitForTimeout(1500); await grab(); await click('#bCycle');
      if (sx === 0) { await click('#bSexe'); await p.waitForTimeout(2500); }
    }
    await click('#bSexe'); await p.waitForTimeout(1500);
    await click('#bQuiz'); await grab();
    for (let i = 0; i < 4; i++) { const bs = await p.$$('#card button, .quiz button'); for (const x of bs.slice(0, 2)) { try { if (await x.isVisible()) await x.click({ timeout: 500 }); } catch {} } await p.waitForTimeout(300); await grab(); }
    await click('#bQuiz');
    await click('#bPuzzle'); await grab(); await click('#bPuzzle');
    await click('#bExplode'); await click('#bAssemble'); await click('#bRepere'); await grab(); await click('#bRepere');
    process.stderr.write(id + ' ' + all.size + '\n');
    fs.writeFileSync(process.argv[3] || '/tmp/manque.json', JSON.stringify([...all], null, 1));
  }
  await click('#bExam'); await grab();
  for (let i = 0; i < 6; i++) { const bs = await p.$$('[data-x], .exam button'); for (const x of bs.slice(0, 3)) { try { if (await x.isVisible()) await x.click({ timeout: 500 }); } catch {} } await p.waitForTimeout(300); await grab(); }
  fs.writeFileSync(process.argv[3] || '/tmp/manque.json', JSON.stringify([...all], null, 1));
  console.log('errors', errs.slice(0, 10));
  await b.close();
})();
