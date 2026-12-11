// Animation setting (gear sheet): Automatic / Rich / Calm, with and without a device reduced-motion request, and the
// saved Lite detail level. Real movement is measured: on-screen animated map elements are sampled twice, 700 ms apart.
// Converted to assertions in Phase 7 from the mobile-motion session (scratchpad mot/flow.cjs, 2026-12-10), which ran the
// same sequence on iPhone WebKit, Pixel Chromium and desktop Chromium and logged the counts.
const KEY = 'pod.book-dragon.motion';
const Q = '?world=ro0&done=3&time=day&wx=sunny';

async function moving(page) {
  await page.evaluate(() => { const c = document.querySelector('.cp-current'); if (c) c.scrollIntoView({ block: 'center' }); });
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    const card = document.querySelector('.w-mapcard');
    const ts = [...new Set(document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.target && card.contains(a.effect.target)).map(a => a.effect.target))]
      .filter(t => { const r = t.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; });
    window.__s = ts.slice(0, 300).map(t => { const r = t.getBoundingClientRect(), c = getComputedStyle(t); return [t, r.x, r.y, r.width, r.height, c.opacity, c.transform]; });
  });
  await page.waitForTimeout(700);
  return page.evaluate(() => window.__s.filter(([t, x, y, w, h, o, tf]) => { const r = t.getBoundingClientRect(), c = getComputedStyle(t); return Math.abs(r.x - x) > .3 || Math.abs(r.y - y) > .3 || Math.abs(r.width - w) > .3 || Math.abs(r.height - h) > .3 || c.opacity !== o || c.transform !== tf; }).length);
}
const state = page => page.evaluate(k => ({ store: localStorage.getItem(k), podMotion: document.documentElement.classList.contains('pod-motion'), calm: document.body.classList.contains('is-calm'), note: !!document.querySelector('.w-motionnote') }), KEY);
async function choose(page, mobile, v) {
  await page.evaluate(() => scrollTo(0, 0));
  await page.click(mobile ? '#sound-btn' : '#sound-btn-d'); await page.waitForTimeout(600);
  await page.click('#mo-' + v); await page.waitForTimeout(400);
  const pressed = await page.evaluate(id => document.getElementById(id).getAttribute('aria-pressed'), 'mo-' + v);
  await page.click('#pod-overlay .icon-btn[data-action="close"]'); await page.waitForTimeout(500);
  return pressed === 'true';
}

const reducedDevice = (name, w, h, mobile, browser) => ({ name, url: app => app + Q, w, h, reduced: true, browser, mobile, async run(page, hp) {
  await hp.wait(2800);
  let s = await state(page);
  hp.ok('Automatic + device reduce: map still, note shown', (await moving(page)) === 0 && s.note && !s.podMotion);
  hp.ok('Rich is selectable', await choose(page, mobile, 'rich'));
  s = await state(page);
  hp.ok('Rich: map moves, choice saved as "on"', (await moving(page)) > 0 && s.store === 'on' && s.podMotion && !s.note, JSON.stringify(s));
  await page.reload(); await hp.wait(2800);
  hp.ok('Rich survives a reload', (await moving(page)) > 0 && (await state(page)).podMotion);
  hp.ok('Calm is selectable', await choose(page, mobile, 'calm'));
  s = await state(page);
  hp.ok('Calm: map still, saved as "calm"', (await moving(page)) === 0 && s.store === 'calm' && s.calm, JSON.stringify(s));
  await page.reload(); await hp.wait(2800);
  s = await state(page);
  hp.ok('Calm survives a reload', (await moving(page)) === 0 && s.calm, JSON.stringify(s));
  hp.ok('Automatic is selectable', await choose(page, mobile, 'auto'));
  s = await state(page);
  hp.ok('Automatic again follows the device (still, note back)', (await moving(page)) === 0 && s.note && !s.calm && !s.podMotion, JSON.stringify(s));
  await page.evaluate(() => document.querySelector('.w-motionnote button').scrollIntoView({ block: 'center' }));
  await page.click('.w-motionnote button'); await hp.wait(500);
  hp.ok('the note\'s own button turns animations on', (await moving(page)) > 0 && (await state(page)).podMotion);
} });

const liteSaved = (name, w, h, mobile, browser) => ({ name, url: app => app + Q, w, h, browser, mobile, async run(page, hp) {
  await hp.wait(1500);
  await page.evaluate(() => localStorage.setItem('pod.design-lab.book-dragon.detail', 'lite')); await page.reload(); await hp.wait(2800);
  hp.ok('saved Lite detail is applied', await page.evaluate(() => document.querySelector('.w-mapcard').dataset.detail === 'lite'));
  await choose(page, mobile, 'calm');
  hp.ok('Calm stops the map', (await moving(page)) === 0);
  await choose(page, mobile, 'rich');
  hp.ok('Rich overrides the saved Lite detail and moves the map', (await moving(page)) > 0 && await page.evaluate(() => document.querySelector('.w-mapcard').dataset.detail === 'rich' && localStorage.getItem('pod.design-lab.book-dragon.detail') === 'rich'));
} });

module.exports = [
  reducedDevice('mobile-chromium-reduce', 412, 915, true, 'chromium'),
  reducedDevice('desktop-chromium-reduce', 1366, 900, false, 'chromium'),
  reducedDevice('iphone-webkit-reduce', 390, 844, true, 'webkit'),
  liteSaved('mobile-chromium-lite', 412, 915, true, 'chromium')
];
