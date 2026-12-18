// Plays the whole roleplay conversation with motion (one miss, then the accepted answers) in the prototype and in
// /map (port 4301), and prints for each: the time taken, the controller states the page went through (.rp-root
// data-state), and the roleplay's own warnings (an animation that failed and fell back). The scene's frames cannot be
// compared node by node with motion; its course, timing and end can.
// Usage: node tools/parity/rp-motion.mjs [chromium|webkit]
import { createRequire } from 'node:module';
import { REFERENCE } from './paths.mjs';
const require = createRequire(import.meta.url);
const pw = require('playwright');
const engine = process.argv[2] || 'chromium';
const browser = await pw[engine].launch();
for (const [name, base] of [
  ['prototype', REFERENCE],
  ['port', 'http://localhost:4301/map'],
]) {
  const page = await browser.newPage(
    engine === 'webkit'
      ? { ...pw.devices['iPhone 13'] }
      : { viewport: { width: 390, height: 844 } },
  );
  const warnings = [];
  page.on('console', (m) => {
    if (/roleplay|error/i.test(m.text()) || m.type() === 'error')
      warnings.push(m.type() + ': ' + m.text().slice(0, 120));
  });
  page.on('pageerror', (e) => warnings.push('pageerror: ' + e.message));
  await page.goto(base + '?world=ro0&done=3&noscroll&time=day&wx=sunny');
  await page.waitForSelector('.w-world');
  await page.click('.a-bottom [data-action="rphub"]');
  await page.click('#pod-overlay [data-rp="start"]');
  await page.evaluate(() => {
    window.__states = [];
    const root = document.querySelector('.rp-root');
    new MutationObserver(() => {
      const s = root.dataset.state;
      if (window.__states.at(-1) !== s) window.__states.push(s);
    }).observe(root, { attributes: true, attributeFilter: ['data-state'] });
  });
  const t0 = Date.now();
  const answers = ['a', 'b', 'b', 'a', 'b', 'c', 'a']; // one miss first, then the accepted answers
  for (const k of answers) {
    await page.waitForFunction(
      () => ['awaiting', 'retry'].includes(document.querySelector('.rp-root')?.dataset.state),
      null,
      { timeout: 60000 },
    );
    await page.click(`#pod-overlay .rp-opt[data-id="${k}"]`);
  }
  await page.waitForFunction(
    () => document.querySelector('.rp-root')?.dataset.state === 'completed',
    null,
    { timeout: 60000 },
  );
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => ({
    states: window.__states.join(' '),
    done: document.querySelector('#rp-done-title')?.textContent,
    phrases: document.querySelectorAll('.rp-phrases li').length,
    focus: document.activeElement?.id,
    stored: localStorage
      .getItem('pod.design-lab.book-dragon.roleplay.v1')
      ?.replace(/\d{4}-\d{2}-\d{2}/, 'DATE'),
    steps: [...document.querySelectorAll('.rp-steps li')].map((l) => l.className).join(','),
  }));
  console.log(
    engine,
    name,
    `${Math.round((Date.now() - t0) / 100) / 10}s`,
    r.states === undefined ? '' : r.states.split(' ').length + ' states',
    'warnings:',
    JSON.stringify(warnings),
  );
  await page.close();
}
await browser.close();
