/**
 * Scenarios for the A/B equivalence check (compare.cjs). Each one is rendered by the reference and the candidate copy
 * with the same URL, viewport and steps. URL presets make the map deterministic: `done` (lessons cleared), `time`,
 * `wx` (weather), `season`, `festive`, `lang`, `calm`; `rp=mama-manu&rpquick` opens the roleplay directly.
 *
 * Fields: name, query, w, h, reduced, settle (ms after load), steps(page), volatile (roleplay rig motion is
 * normalized), noPixels (skip the screenshot; used where frame-driven animation makes pixels time-dependent).
 */
const W = q => '?world=ro0' + q;
const DAY = '&time=day&wx=sunny';
const click = async (page, sel, ms = 700) => { await page.click(sel); await page.waitForTimeout(ms); };
const centre = (page, sel) => page.locator(sel).first().evaluate(el => el.scrollIntoView({ block: 'center' }));
const rpState = page => page.evaluate(() => window.PODRP && PODRP.debug.state().state);
async function waitRp(page, states, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if ([].concat(states).includes(await rpState(page))) return; await page.waitForTimeout(40); }
  throw new Error('roleplay did not reach ' + states);
}
async function answerLesson(page, { wrongOnFirst = false, stopAfterWrong = false } = {}) {
  for (let guard = 0; guard < 30; guard++) {
    const q = await page.evaluate(() => { const L = POD.state.lesson; if (!L || L.done) return null; const qn = L.qs[L.i]; return { i: L.i, type: qn.type, answer: qn.answer, options: qn.options || null, phase: L.phase }; });
    if (!q) return;
    if (q.phase === 'answer') {
      if (wrongOnFirst && q.i === 0) {
        if (q.type === 'choice') await page.click(`#pod-overlay .opt[data-v="${q.options.find(o => o !== q.answer)}"]`); else await page.fill('#type-in', 'xx');
        await page.click('#pod-overlay .lesson-foot .btn'); await page.waitForTimeout(400);
        if (stopAfterWrong) return;
        wrongOnFirst = false; continue;
      }
      if (q.type === 'choice') await page.click(`#pod-overlay .opt[data-v="${q.answer}"]`); else await page.fill('#type-in', q.answer);
      await page.click('#pod-overlay .lesson-foot .btn'); await page.waitForTimeout(150);
    }
    await page.click('#pod-overlay .lesson-foot .btn'); await page.waitForTimeout(200);
  }
}
const openCurrent = async page => { await centre(page, '.w-world .cp-current'); await page.waitForTimeout(300); await click(page, '.w-world .cp-current'); };

module.exports = [
  // ---- world selection and map states
  { name: 'worlds-390', query: '' },
  ...[0, 3, 6, 7, 9].map(n => ({ name: `map-done${n}-day-390`, query: W(`&done=${n}` + DAY) })),
  { name: 'map-done3-day-360x640', query: W('&done=3' + DAY), w: 360, h: 640 },
  { name: 'map-done3-day-412x915', query: W('&done=3' + DAY), w: 412, h: 915 },
  // The unfinished bridge card in the desktop rail swings its crane hook and runs its water dashes forever. Under the
  // screenshot freeze the hook plank's edge row and the rail card edges rasterize in one of two ways (10 px, max delta
  // 6, same pixels every time, markup and geometry identical): 4 of 10 candidate captures in Batch C. Both are off here.
  { name: 'map-done3-day-1366', query: W('&done=3' + DAY), w: 1366, h: 900, still: ['.w-bridgecard .w-water', '.w-bridgecard .w-hook'] },
  // The finished bridge card in the desktop rail flips between two rasterizations of its infinite water-dash and
  // pennant animations (the reference compared with itself showed 18–37 px, max delta 14). They are switched off here.
  { name: 'map-done9-night-1440', query: W('&done=9&time=night&wx=sunny'), w: 1440, h: 900, still: ['.w-bridgecard .w-water', '.w-bridgecard .w-pennant'] },
  ...[['night-snow', '&time=night&wx=snow'], ['dusk-rain', '&time=dusk&wx=rain'], ['dawn-fog', '&time=dawn&wx=fog'], ['day-storm', '&time=day&wx=storm'],
    ['day-wind', '&time=day&wx=wind'], ['day-cloudy', '&time=day&wx=cloudy']].map(([n, q]) => ({ name: `map-done3-${n}-390`, query: W('&done=3' + q) })),
  ...['spring', 'summer', 'autumn', 'winter'].map(s => ({ name: `map-done6-${s}-390`, query: W(`&done=6&season=${s}` + DAY) })),
  { name: 'map-done6-winter-festive-off-390', query: W('&done=6&season=winter&festive=off' + DAY) },
  { name: 'map-done3-ro-390', query: W('&done=3&lang=ro' + DAY) },
  { name: 'map-done3-reduced-390', query: W('&done=3' + DAY), reduced: true },
  { name: 'map-done3-calm-390', query: W('&done=3&calm' + DAY) },
  { name: 'map-stage-bridge-390', query: W('&stage=bridge' + DAY) },

  // ---- sheets and settings
  { name: 'sheet-current-390', query: W('&done=3' + DAY), steps: openCurrent },
  { name: 'sheet-locked-390', query: W('&done=3' + DAY), steps: async p => { await centre(p, '#node-l6'); await p.waitForTimeout(300); await click(p, '#node-l6'); } },
  { name: 'sheet-level-test-390', query: W('&done=6' + DAY), steps: openCurrent },
  { name: 'settings-sound-motion-390', query: W('&done=3' + DAY), steps: async p => { await p.evaluate(() => scrollTo(0, 0)); await click(p, '#sound-btn'); } },
  { name: 'settings-desktop-1366', query: W('&done=3' + DAY), w: 1366, h: 900, steps: async p => { await click(p, '#sound-btn-d'); } },
  { name: 'studio-390', query: W('&done=3' + DAY), steps: async p => { await p.evaluate(() => scrollTo(0, 0)); await click(p, '[data-action="studio"]:visible'); } },
  // one hidden chest per open region at a time: at done=9 the eligible ones are bakery, hives, boat and fountain
  // (the discovery camera eases the map for ~1.3 s after the tap, so wait for it to settle before capturing)
  { name: 'chest-sheet-390', query: W('&done=9' + DAY), steps: async p => { await centre(p, '#spot-hives'); await p.waitForTimeout(300); await click(p, '#spot-hives', 2400); } },
  { name: 'chest-cosmetic-sheet-390', query: W('&done=9' + DAY), steps: async p => { await centre(p, '#spot-fountain'); await p.waitForTimeout(300); await click(p, '#spot-fountain', 2400); } },
  { name: 'chest-collected-390', query: W('&done=9' + DAY), steps: async p => { await centre(p, '#spot-boat'); await p.waitForTimeout(300); await click(p, '#spot-boat', 1200); await click(p, '#pod-overlay .icon-btn[data-action="close"]', 2600); } },

  // ---- lesson flow
  { name: 'lesson-question-390', query: W('&done=3' + DAY), steps: async p => { await openCurrent(p); await click(p, '#pod-overlay [data-action="start"]'); } },
  { name: 'lesson-wrong-answer-390', query: W('&done=3' + DAY), steps: async p => { await openCurrent(p); await click(p, '#pod-overlay [data-action="start"]'); await answerLesson(p, { wrongOnFirst: true, stopAfterWrong: true }); } },
  { name: 'lesson-done-390', query: W('&done=3' + DAY), settle: 2600, steps: async p => { await openCurrent(p); await click(p, '#pod-overlay [data-action="start"]'); await answerLesson(p); await p.waitForTimeout(1400); } },
  { name: 'lesson-back-on-map-390', query: W('&done=3' + DAY), steps: async p => { await openCurrent(p); await click(p, '#pod-overlay [data-action="start"]'); await answerLesson(p); await p.waitForTimeout(900); await click(p, '#pod-overlay [data-action="tomap"]', 9000); } },

  // ---- Podi
  { name: 'evolution-preview-390', query: W('&done=3' + DAY), steps: async p => { await centre(p, '[data-action="evoplay"][data-v="4"]:visible'); await click(p, '[data-action="evoplay"][data-v="4"]:visible', 2600); } },
  { name: 'dragon-stage5-390', query: W('&done=9' + DAY) },

  // ---- tabs
  ...['practice', 'opps', 'profile'].map(tab => ({ name: `tab-${tab}-390`, query: W('&done=3' + DAY), steps: async p => { await click(p, `.a-bottom [data-action="tab"][data-v="${tab}"]`); } })),

  // ---- roleplay (rig motion normalized: breathing and blinking are driven by the scene clock every frame)
  { name: 'rp-hub-390', query: W('&done=3' + DAY), steps: async p => { await click(p, '.a-bottom .nav-talk', 900); } },
  { name: 'rp-legacy-talk-390', query: W('&done=3' + DAY), steps: async p => { await click(p, '.a-bottom .nav-talk', 900); await click(p, '[data-rp="legacy"]', 900); } },
  { name: 'rp-awaiting-390', query: W('&rp=mama-manu&rpquick'), volatile: true, noPixels: true, settle: 600, steps: async p => { await waitRp(p, 'awaiting'); await p.waitForTimeout(600); } },
  { name: 'rp-retry-390', query: W('&rp=mama-manu&rpquick'), volatile: true, noPixels: true, settle: 600, steps: async p => { await waitRp(p, 'awaiting'); await p.evaluate(() => PODRP.debug.choose('a')); await waitRp(p, 'retry'); await p.waitForTimeout(400); } },
  { name: 'rp-completed-390', query: W('&rp=mama-manu&rpquick'), volatile: true, noPixels: true, settle: 600, steps: async p => { await waitRp(p, 'awaiting'); await p.evaluate(() => PODRP.debug.jump(5)); await waitRp(p, 'awaiting'); await p.evaluate(() => PODRP.debug.choose('a')); await waitRp(p, 'completed'); await p.waitForTimeout(900); } },
  { name: 'rp-awaiting-360x640', query: W('&rp=mama-manu&rpquick'), w: 360, h: 640, volatile: true, noPixels: true, settle: 600, steps: async p => { await waitRp(p, 'awaiting'); await p.waitForTimeout(600); } }
];
