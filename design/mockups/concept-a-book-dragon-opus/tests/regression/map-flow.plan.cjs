// Map, progression and treasure flows of the Opus prototype, as functional assertions.
// Phase 7 (2026-12-11). Built from the Phase 6.1 evidence scripts (lesson run, chest flow, layout audit) and the rules
// in shared/core.js (complete(): +30 XP for a first lesson, +5 for a replay) and book.js (bridgeCount(), regionInfo(),
// the one-unfound-chest-per-open-region rule, DSTAGE_AT). Expected numbers are those rules applied to the URL presets.
const U = q => app => app + '?world=ro0' + q;
const DAY = '&time=day&wx=sunny';

const num = (h, sel) => h.ev(s => { const b = document.querySelector(s + ' b'); return b ? +b.textContent.replace(/\D/g, '') : null; }, sel);
const curId = h => h.ev(() => (document.querySelector('.w-world .cp-current') || {}).id || null);
const overflowX = h => h.ev(() => document.documentElement.scrollWidth - innerWidth);

/** Complete the current lesson: one wrong attempt on the first question, then correct answers from the lesson state. */
async function playLesson(page, h, { wrongFirst = true } = {}) {
  await h.ev(() => document.querySelector('.w-world .cp-current').scrollIntoView({ block: 'center' })); await h.wait(300);
  await page.click('.w-world .cp-current'); await h.wait(600);
  h.ok('checkpoint sheet offers Start', await h.ev(() => !!document.querySelector('#pod-overlay [data-action="start"]')));
  await page.click('#pod-overlay [data-action="start"]'); await h.wait(500);
  const seen = { retry: false, ok: false };
  for (let guard = 0; guard < 40; guard++) {
    const q = await h.ev(() => { const L = POD.state.lesson; if (!L || L.done) return null; const qn = L.qs[L.i]; return { i: L.i, type: qn.type, answer: qn.answer, options: qn.options || null, phase: L.phase }; });
    if (!q) break;
    if (q.phase === 'answer') {
      if (wrongFirst && q.i === 0 && !seen.retry) {
        if (q.type === 'choice') await page.click(`#pod-overlay .opt[data-v="${q.options.find(o => o !== q.answer)}"]`);
        else await page.fill('#type-in', 'xx');
        await page.click('#pod-overlay .lesson-foot .btn'); await h.wait(250);
        seen.retry = await h.ev(() => !!document.querySelector('#pod-overlay .q-feedback.fb-retry'));
        h.ok('wrong answer → retry feedback, same question', seen.retry && await h.ev(() => POD.state.lesson.i === 0));
        continue;
      }
      if (q.type === 'choice') await page.click(`#pod-overlay .opt[data-v="${q.answer}"]`);
      else await page.fill('#type-in', q.answer);
      await page.click('#pod-overlay .lesson-foot .btn'); await h.wait(200);
      if (!seen.ok) { seen.ok = await h.ev(() => !!document.querySelector('#pod-overlay .q-feedback.fb-ok')); h.ok('correct answer → positive feedback', seen.ok); }
    }
    await page.click('#pod-overlay .lesson-foot .btn'); await h.wait(250);   // next / finish
  }
  await h.wait(900);
}

async function toMapAndTravel(page, h) {
  await page.click('#pod-overlay [data-action="tomap"]');
  let walked = false;
  for (let i = 0; i < 160; i++) {   // up to 8 s of travel
    const s = await h.ev(() => { const m = document.querySelector('.w-world .pod-marker'); return m ? m.classList.contains('is-walking') : null; });
    if (s) walked = true;
    if (walked && s === false) break;
    if (!walked && i > 40) break;
    await h.wait(50);
  }
  await h.wait(2200);   // XP count-up and gain feedback
  return walked;
}

module.exports = [
  { name: 'worlds', url: app => app, async run(page, h) {
    await h.wait(1200);
    h.ok('world selection screen with the live world', await h.ev(() => !!document.querySelector('#enter-ro0')));
    await page.click('#enter-ro0'); await h.wait(1500);
    h.ok('entering the world shows the map and the current checkpoint', await h.ev(() => !!document.querySelector('.w-world .w-mapcard') && !!document.querySelector('.w-world .cp-current')));
    h.ok('no horizontal overflow', (await overflowX(h)) <= 0);
  } },

  { name: 'lesson-xp', url: U('&done=3' + DAY), async run(page, h) {
    await h.wait(2200);
    const xp0 = await num(h, '.a-top .chip-xp'), br0 = await num(h, '.a-top .chip-bridge'), cur0 = await curId(h);
    h.ok('preset done=3: 340 XP, 7/12 planks, lesson 4 current', xp0 === 340 && br0 === 7 && cur0 === 'node-l4', `${xp0} XP, ${br0} planks, ${cur0}`);
    await playLesson(page, h);
    h.ok('completion sheet shows +30 XP', await h.ev(() => { const c = document.querySelector('#pod-overlay .pod-done .count-up'); return c && c.dataset.to === '30'; }));
    const walked = await toMapAndTravel(page, h);
    h.ok('Podi and the learner travel to the next checkpoint', walked);
    const xp1 = await num(h, '.a-top .chip-xp'), br1 = await num(h, '.a-top .chip-bridge'), cur1 = await curId(h);
    h.ok('XP 340 → 370', xp1 === 370, xp1);
    h.ok('bridge 7 → 9 planks (today\'s streak plank + the lesson plank)', br1 === 9, br1);
    h.ok('lesson 5 unlocked and current', cur1 === 'node-l5', cur1);
    h.ok('lesson 4 now done', await h.ev(() => document.querySelector('#node-l4').classList.contains('cp-done')));
  } },

  { name: 'replay-xp', url: U('&done=3' + DAY), async run(page, h) {
    await h.wait(2200);
    // replaying a finished lesson gives +5 XP and never moves the current lesson
    await h.ev(() => document.querySelector('#node-l2').scrollIntoView({ block: 'center' })); await h.wait(300);
    await page.click('#node-l2'); await h.wait(600);
    await page.click('#pod-overlay [data-action="start"]'); await h.wait(400);
    for (let guard = 0; guard < 30; guard++) {
      const q = await h.ev(() => { const L = POD.state.lesson; if (!L || L.done) return null; const qn = L.qs[L.i]; return { type: qn.type, answer: qn.answer, phase: L.phase }; });
      if (!q) break;
      if (q.phase === 'answer') { if (q.type === 'choice') await page.click(`#pod-overlay .opt[data-v="${q.answer}"]`); else await page.fill('#type-in', q.answer); await page.click('#pod-overlay .lesson-foot .btn'); await h.wait(150); }
      await page.click('#pod-overlay .lesson-foot .btn'); await h.wait(200);
    }
    await h.wait(800);
    h.ok('replay shows +5 XP', await h.ev(() => { const c = document.querySelector('#pod-overlay .pod-done .count-up'); return c && c.dataset.to === '5'; }));
    await page.click('#pod-overlay [data-action="tomap"]'); await h.wait(2500);
    h.ok('replay keeps lesson 4 current', (await curId(h)) === 'node-l4');
  } },

  { name: 'evolution', url: U('&done=4' + DAY), async run(page, h) {
    await h.wait(2200);
    await playLesson(page, h, { wrongFirst: false });
    await page.click('#pod-overlay [data-action="tomap"]');
    let evo = null;
    for (let i = 0; i < 60 && !evo; i++) { await h.wait(100); evo = await h.ev(() => { const t = document.querySelector('#pod-overlay .w-evo #evo-title'); return t ? t.textContent : null; }); }
    h.ok('5th checkpoint cleared → evolution sheet (hatchling → young dragon)', evo === 'Podi megnőtt!', evo);
    await page.click('#pod-overlay .w-evo [data-action="close"].btn'); await h.wait(300);
    let walked = false;
    for (let i = 0; i < 80 && !walked; i++) { walked = await h.ev(() => !!document.querySelector('.w-world .pod-marker.is-walking')); await h.wait(50); }
    h.ok('travel starts after the evolution sheet closes', walked);
  } },

  { name: 'regions', url: U('&done=5' + DAY), async run(page, h) {
    await h.wait(2200);
    const river = () => h.ev(() => { const r = [...document.querySelectorAll('.w-world .w-regions .w-region')][2]; return r ? r.className.replace('w-region ', '') : null; });
    h.ok('river region locked before lesson 6', (await river()) === 'is-locked', await river());
    await playLesson(page, h, { wrongFirst: false });
    await toMapAndTravel(page, h);
    h.ok('lesson 6 done → river region opens (level test current)', (await river()) === 'is-now' && (await curId(h)) === 'node-p1', `${await river()} ${await curId(h)}`);
  } },

  { name: 'chests', url: U('&done=9' + DAY), w: 390, h: 844, async run(page, h) {
    await h.wait(2600);
    const sizes = await h.ev(() => [...document.querySelectorAll('.w-spot')].map(s => { const r = s.getBoundingClientRect(), c = s.querySelector('.w-chest').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(c.width)]; }));
    h.ok('chest tap areas are 44 × 44 px', sizes.length > 0 && sizes.every(([w, hh]) => w === 44 && hh === 44), JSON.stringify(sizes));
    h.ok('closed chest art is 30 px wide', sizes.every(s => s[2] === 30), JSON.stringify(sizes.map(s => s[2])));
    const oneUnfoundPerRegion = await h.ev(() => document.querySelectorAll('.w-spot:not(.is-found)').length);
    h.ok('one hidden chest per open region at a time (4 regions open)', oneUnfoundPerRegion === 4, oneUnfoundPerRegion);
    const seen = new Set(); let sheets = 0;
    for (let round = 0; round < 3; round++) {
      const ids = await h.ev(() => [...document.querySelectorAll('.w-spot:not(.is-found)')].map(s => s.id));
      for (const id of ids) {
        if (seen.has(id)) continue; seen.add(id);
        await h.ev(i => document.getElementById(i).scrollIntoView({ block: 'center' }), id); await h.wait(350);
        await page.click('#' + id); await h.wait(900);
        if (await h.ev(() => !!document.querySelector('#pod-overlay .w-spotsheet'))) sheets++;
        await page.click('#pod-overlay .icon-btn[data-action="close"]'); await h.wait(2400);
      }
    }
    h.ok('all 8 chests discovered, each with its reward sheet', seen.size === 8 && sheets === 8, `${seen.size} chests, ${sheets} sheets`);
    h.ok('surprises card counts 8/8', await h.ev(() => /8\s*\/\s*8/.test((document.querySelector('.w-surprises .w-h2') || {}).textContent || '')));
    h.ok('found chests stay on the map as collected', await h.ev(() => document.querySelectorAll('.w-spot.is-found').length === 8));
    const audit = await h.ev(() => {
      const R = e => e.getBoundingClientRect(), hit = (a, b, m = 0) => a.left < b.right + m && a.right > b.left - m && a.top < b.bottom + m && a.bottom > b.top - m;
      const bad = [];
      document.querySelectorAll('.w-spot').forEach(s => {
        const btn = R(s), vis = R(s.querySelector('.w-chest'));
        document.querySelectorAll('.w-mapcard .cp-label').forEach(l => { if (hit(vis, R(l), 4) || hit(btn, R(l))) bad.push(s.id + '~plate ' + l.closest('.cp').id); });
        document.querySelectorAll('.w-mapcard .cp-art').forEach(a => { if (hit(btn, R(a))) bad.push(s.id + '~cp ' + a.closest('.cp').id); });
        document.querySelectorAll('.w-spot').forEach(o => { if (o !== s && hit(btn, R(o))) bad.push(s.id + '~' + o.id); });
      });
      return bad;
    });
    h.ok('no chest overlaps a plaque, a checkpoint or another chest', audit.length === 0, audit.join(', '));
  } },

  ...[[360, 640], [390, 844], [412, 915]].map(([w, hh]) => ({ name: `layout-${w}`, url: U('&done=3' + DAY), w, h: hh, async run(page, h) {
    await h.wait(2200);
    h.ok(`${w}×${hh}: no horizontal overflow`, (await overflowX(h)) <= 0, await overflowX(h));
    // Effective hit area: the element box, grown by an absolutely positioned ::after with negative insets (the
    // HU/RO switch and the 360 px gear use `::after { inset: -7px … }` to reach 44 px around a smaller visible shape).
    const small = await h.ev(() => [...document.querySelectorAll('.w-world .a-top :is(button, .chip), .w-world .a-bottom .nav-item')]
      .filter(e => e.getClientRects().length).map(e => {
        const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after');
        const grow = k => (a.content !== 'none' && a.position === 'absolute' && parseFloat(a[k]) < 0 ? -parseFloat(a[k]) : 0);
        const w = r.width + grow('left') + grow('right'), hgt = r.height + grow('top') + grow('bottom');
        return [(e.getAttribute('class') || e.dataset.action || e.tagName) + (e.dataset.v ? ':' + e.dataset.v : ''), Math.round(w), Math.round(hgt)];
      }).filter(([, a, b]) => a < 44 || b < 44));
    h.ok(`${w}×${hh}: HUD and dock hit areas ≥ 44 px`, small.length === 0, JSON.stringify(small));
  } })),

  { name: 'layout-desktop', url: U('&done=3' + DAY), w: 1366, h: 900, async run(page, h) {
    await h.wait(2200);
    h.ok('1366×900: no horizontal overflow', (await overflowX(h)) <= 0);
    h.ok('desktop shows the sidebar and rail, hides the dock', await h.ev(() => getComputedStyle(document.querySelector('.w-world .a-side')).display !== 'none' && getComputedStyle(document.querySelector('.w-world .a-bottom')).display === 'none'));
  } },

  { name: 'language', url: U('&done=3' + DAY), async run(page, h) {
    await h.wait(2200);
    h.ok('starts in Hungarian', await h.ev(() => document.documentElement.lang === 'hu' && document.querySelector('.w-world .a-bottom').textContent.includes('Tanulás')));
    await page.click('.w-world .a-top [data-action="lang"][data-v="ro"]'); await h.wait(700);
    h.ok('switches to Romanian', await h.ev(() => document.documentElement.lang === 'ro' && document.querySelector('.w-world .a-bottom').textContent.includes('Învățare')));
    await page.click('.w-world .a-top [data-action="lang"][data-v="hu"]'); await h.wait(700);
    h.ok('switches back to Hungarian', await h.ev(() => document.documentElement.lang === 'hu'));
    const glyphs = await h.ev(async () => { await document.fonts.ready; return document.fonts.check('800 20px "POD Baloo"', 'ăâîșțĂÂÎȘȚőűŐŰáéíóöúüÁÉÍÓÖÚÜ'); });
    h.ok('bundled Baloo 2 covers the Romanian and Hungarian letters', glyphs);
  } },

  { name: 'keyboard', url: U('&done=3' + DAY), async run(page, h) {
    await h.wait(2200);
    await h.ev(() => { const c = document.querySelector('.w-world .cp-current'); c.scrollIntoView({ block: 'center' }); c.focus(); });
    await page.keyboard.press('Enter'); await h.wait(600);
    h.ok('Enter on the current checkpoint opens its sheet with focus inside', await h.ev(() => !!document.querySelector('#pod-overlay .pod-sheet') && document.querySelector('#pod-overlay').contains(document.activeElement)));
    await page.keyboard.press('Escape'); await h.wait(500);
    h.ok('Escape closes it and focus returns to the checkpoint', await h.ev(() => document.querySelector('#pod-overlay').hidden && document.activeElement && document.activeElement.id === 'node-l4'), await h.ev(() => document.activeElement && document.activeElement.id));
  } },

  ...[['night-snow', '&time=night&wx=snow'], ['dusk-rain', '&time=dusk&wx=rain'], ['day-storm', '&time=day&wx=storm'], ['dawn-fog', '&time=dawn&wx=fog']].map(([name, q]) => ({ name, url: U('&done=3' + q), async run(page, h) {
    await h.wait(2200);
    const [t, wx] = q.match(/time=(\w+)&wx=(\w+)/).slice(1);
    h.ok(`${t} / ${wx} renders`, await h.ev(([a, b]) => { const m = document.querySelector('.w-world .w-mapcard'); return !!m && m.dataset.time === a && m.dataset.wx === b; }, [t, wx]));
  } })),

  { name: 'reduced-motion', url: U('&done=3' + DAY), reduced: true, async run(page, h) {
    await h.wait(2200);
    h.ok('device reduced motion: map note offers to turn animations on', await h.ev(() => !!document.querySelector('.w-motionnote')));
    const running = await h.ev(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.a-top, .a-bottom, .cp-label, .w-mapcard')).length);
    h.ok('no running animations on HUD, dock, plaques or map', running === 0, running);
    const id = await h.ev(() => document.querySelector('.w-spot:not(.is-found)').id);
    await h.ev(i => document.getElementById(i).scrollIntoView({ block: 'center' }), id); await h.wait(300);
    await page.click('#' + id); await h.wait(80);
    h.ok('chest opens its sheet at once (no anticipation beat)', await h.ev(i => !!document.querySelector('#pod-overlay .w-spotsheet') && !document.getElementById(i).classList.contains('is-anticipate'), id));
  } }
];
