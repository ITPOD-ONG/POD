// Mama Manu roleplay: functional checks (hub entry, focus trap, evaluation keys, retry, completion, replay,
// exit confirmation, return to the map, storage isolation, corrupt-store recovery, neutral branding, reload).
// Recovered from the Phase 5 session (scratchpad pol/plan7.cjs, 2026-12-09). Assertions unchanged; Phase 7 only
// replaced the hard-coded file URL with the app under test (tests/prototype/harness/env.cjs).
const U = q => app => app + '?world=ro0' + q;
const KEY = 'pod.design-lab.book-dragon.roleplay.v1';
function ok(h, name, cond, extra) { h.log((cond ? 'PASS ' : 'FAIL ') + name + (extra != null ? '  [' + extra + ']' : '')); }
const navClick = () => { const b = [...document.querySelectorAll('.nav-talk')].find(x => x.getClientRects().length); b && b.click(); return !!b; };
const snapStore = k => JSON.stringify(Object.keys(localStorage).filter(x => x !== k).sort().map(x => [x, localStorage.getItem(x)]));
module.exports = [
  { name: 'entry', url: U(''), async run(page, h) {
    await h.wait(1300);
    const before = await h.ev(snapStore, KEY);
    ok(h, 'nav button is the hub entry', await h.ev(() => [...document.querySelectorAll('.nav-talk')].every(b => b.dataset.action === 'rphub')));
    await h.ev(navClick); await h.wait(700);
    ok(h, 'hub open + focus on hub title', await h.ev(() => document.activeElement && document.activeElement.id === 'rp-hub-title'));
    // Tab cycles inside the dialog
    const tabs = []; for (let i = 0; i < 9; i++) { await page.keyboard.press('Tab'); tabs.push(await h.ev(() => { const a = document.activeElement; return (a.closest('.rp-root') ? 'in:' : 'OUT:') + (a.dataset.rp || a.dataset.action || a.tagName); })); }
    ok(h, 'hub Tab stays inside', tabs.every(t => t.startsWith('in:')), tabs.join(' '));
    // legacy dialogues
    await page.click('[data-rp="legacy"]'); await h.wait(700);
    ok(h, 'legacy dialogues open (PODTALK)', await h.ev(() => !!document.querySelector('#pod-overlay .talk, #pod-overlay [class*="talk"]')), await h.ev(() => (document.querySelector('#pod-overlay') || {}).className + ' ' + ((document.querySelector('#pod-overlay > *') || {}).className || '')));
    await page.keyboard.press('Escape'); await h.wait(500);
    ok(h, 'legacy closes back to the map', await h.ev(() => !document.querySelector('#pod-overlay .rp-root, #pod-overlay [class*="talk"]')));
    // hub again → start → intro → skip
    await h.ev(navClick); await h.wait(600);
    await page.click('[data-rp="start"]'); await h.wait(500);
    ok(h, 'scene starts in intro with skip', (await h.st()).state === 'intro' && await h.ev(() => !document.querySelector('.rp-skip').hidden));
    await page.click('.rp-skip'); await h.waitState('awaiting', 8000);
    ok(h, 'skip → awaiting S1', (await h.st()).stepId === 's1-order');
    // Escape → confirm → stay; Escape → confirm → exit
    await page.keyboard.press('Escape'); await h.wait(250);
    ok(h, 'Escape opens exit confirm, focus on Stay', await h.ev(() => !document.querySelector('.rp-confirm').hidden && document.activeElement.dataset.rp === 'stay'));
    await page.keyboard.press('Escape'); await h.wait(200);
    ok(h, 'Escape again closes the confirm only', await h.ev(() => document.querySelector('.rp-confirm').hidden && document.querySelector('.rp-root').dataset.view === 'scene'));
    await page.click('[data-rp="back"]'); await h.wait(200); await page.click('[data-rp="exit"]'); await h.wait(400);
    ok(h, 'exit → hub, nothing running', await h.ev(() => document.querySelector('.rp-root').dataset.view === 'hub' && PODRP.debug.state().clock.running === false && PODRP.debug.state().clock.tweens === 0));
    // close hub → map; nav focused
    await page.click('.rp-hub [data-action="close"], .rp-hub [data-rp="close"]'); await h.wait(500);
    ok(h, 'hub closes to map, focus back on Podi button', await h.ev(() => !document.querySelector('#pod-overlay .rp-root') && document.activeElement && document.activeElement.classList.contains('nav-talk')), await h.ev(() => document.activeElement && document.activeElement.className));
    const after = await h.ev(snapStore, KEY);
    ok(h, 'no non-roleplay storage changed by entering/leaving', before === after);
  } },
  { name: 'data', url: U('&rp=mama-manu&rpquick'), async run(page, h) {
    await h.waitState('awaiting', 20000);
    const before = await h.ev(snapStore, KEY);
    // evaluation mapping
    const map = await h.ev(() => PODRP.scenarios()[0].steps.map(s => s.id + ':' + s.options.map(o => o.id + (PODRP.evaluate(s, o.id).ok ? '+' : '-')).join('')).join(' '));
    ok(h, 'evaluation keys', map === 's1-order:a-b+c- s2-veg:a-b+c- s3-sauce:a+b-c- s4-dine:a-b+c- s5-pay:a-b-c+ s6-bye:a+b+c-', map);
    ok(h, 'unknown option rejected', await h.ev(() => PODRP.evaluate(PODRP.scenarios()[0].steps[0], 'z').known === false));
    // wrong: no advance, order untouched
    await h.ev(() => PODRP.debug.choose('a')); await h.waitState('retry', 20000);
    let s = await h.st();
    ok(h, 'wrong answer: same step, order untouched', s.step === 0 && s.order.ordered === false, JSON.stringify(s.order));
    // rapid double submit
    await h.ev(() => [PODRP.debug.choose('b'), PODRP.debug.choose('b'), PODRP.debug.choose('c')].map(p => p instanceof Promise ? 'P' : String(p)));
    await h.wait(50);
    const r2 = await h.ev(async () => [await PODRP.debug.choose('c'), await PODRP.debug.choose('a')]);
    ok(h, 'double submit ignored while speaking', r2.every(v => v === false), JSON.stringify(r2));
    await h.waitState('awaiting', 20000);
    s = await h.st();
    ok(h, 'correct once → step 2, order committed once', s.step === 1 && s.order.ordered && s.order.meat && s.log.filter(x => x === 'advancing').length === 1, JSON.stringify(s.order));
    // keys 1-3 answer too
    await page.keyboard.press('2'); await h.waitState(['awaiting'], 20000);
    ok(h, 'keyboard "2" answers B (veg)', (await h.st()).step === 2);
    // hidden page pauses the clock
    await h.ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    ok(h, 'hidden tab stops the scene clock', (await h.st()).clock.running === false);
    await h.ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    ok(h, 'visible again restarts it', (await h.st()).clock.running === true);
    // finish the run
    for (const id of ['a', 'b', 'c']) { await h.ev(i => PODRP.debug.choose(i), id); await h.waitState(['awaiting'], 30000); }
    await h.ev(() => PODRP.debug.choose('c')); await h.waitState('retry', 30000);
    s = await h.st();
    ok(h, 'S6 C is not accepted', s.state === 'retry' && s.order.bye === null);
    await h.ev(() => PODRP.debug.choose('b')); await h.waitState('completed', 30000);
    s = await h.st();
    const store = await h.ev(k => JSON.parse(localStorage.getItem(k)), KEY);
    ok(h, 'completed with B, saved once', s.order.bye === 'b' && store.done['mama-manu'].n === 1, JSON.stringify(store));
    await h.wait(450);   // the title takes focus 350 ms after the card's entrance (UI.done)
    ok(h, 'completion card + focus on its title', await h.ev(() => !document.querySelector('.rp-done').hidden && document.activeElement.id === 'rp-done-title'));
    ok(h, 'no map / XP storage changed', before === await h.ev(snapStore, KEY));
    // again → quick replay path; completion recorded per run
    await page.click('[data-rp="again"]'); await h.wait(400);
    ok(h, 'again restarts at intro (replay)', (await h.st()).state === 'intro' && await h.ev(() => PODRP.CTL.replay === true));
    await h.waitState('awaiting', 20000);
    await page.click('[data-rp="back"]'); await page.click('[data-rp="exit"]'); await h.wait(300);
    ok(h, 'hub shows Completed pill + Replay', await h.ev(() => !!document.querySelector('.rp-done-pill') && document.querySelector('.rp-card .rp-cta').innerText.trim().length > 0), await h.ev(() => document.querySelector('.rp-card-meta').innerText.replace(/\s+/g, ' ')));
    // corrupt store → defaults
    await h.ev(k => localStorage.setItem(k, '{"v":9,"done":"x"}'), KEY);
    ok(h, 'corrupt store falls back to defaults', await h.ev(() => { const d = PODRP.store.load(); return d.v === 1 && typeof d.done === 'object' && !Array.isArray(d.done); }), await h.ev(() => JSON.stringify(PODRP.store.load())));
    await h.ev(k => localStorage.removeItem(k), KEY);
  } },
  { name: 'tomap', url: U('&rp=mama-manu&rpquick'), async run(page, h) {
    await h.waitState('awaiting', 20000);
    await h.ev(() => PODRP.debug.jump(5)); await h.waitState('awaiting', 20000);
    await h.ev(() => PODRP.debug.choose('a')); await h.waitState('completed', 30000); await h.wait(300);
    await page.click('[data-rp="tomap"]'); await h.wait(600);
    ok(h, 'to map closes the overlay, clock stopped', await h.ev(() => !document.querySelector('#pod-overlay .rp-root') && PODRP.debug.state().clock.running === false));
    ok(h, 'map is interactive again (nav visible)', await h.ev(() => [...document.querySelectorAll('.nav-talk')].some(b => b.getClientRects().length)));
  } },
  { name: 'neutral', url: U('&rp=mama-manu&rpquick&rpbrand=neutral'), async run(page, h) {
    await h.waitState('awaiting', 20000);
    ok(h, 'neutral sign text', await h.ev(() => [...document.querySelectorAll('.rp-sign text')].map(t => t.textContent).join('|')) === 'Shaormerie|FAST-FOOD');
    ok(h, 'no "Mama Manu" anywhere in the neutral scene', await h.ev(() => !document.querySelector('.rp-root').innerHTML.includes('Mama Manu')));
  } },
  { name: 'reload', url: U(''), async run(page, h) {
    await h.wait(1200); await h.ev(navClick); await h.wait(500);
    await page.click('[data-rp="start"]'); await h.waitState(['intro', 'awaiting'], 8000);
    await page.reload(); await h.wait(1400);
    ok(h, 'mid-scene reload returns to the map (nothing resumed)', await h.ev(() => !document.querySelector('#pod-overlay .rp-root')));
  } }
];
