// Usage: node card-pixels.mjs [newBase] — element screenshots of the map card, prototype vs /map, with motion reduced
// and a fixed clock, compared pixel by pixel in the page.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { OUT, REFERENCE } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const REF = REFERENCE;
const NEW = process.argv[2] || 'http://localhost:4301/map';
const OUT_DIR = OUT + '/card-out';
mkdirSync(OUT_DIR, { recursive: true });
const CASES = [
  ['day', 'time=day&wx=sunny&season=spring', 390],
  ['night-snow', 'time=night&wx=snow&season=winter&festive=on', 390],
  ['dusk-rain', 'time=dusk&wx=rain&season=autumn', 390],
  ['dawn-fog-1280', 'time=dawn&wx=fog&season=summer', 1280],
];
const browser = await chromium.launch();
async function shot(base, q, width) {
  const ctx = await browser.newContext({
    viewport: { width, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    timezoneId: 'Europe/Bucharest',
  });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-04-15T10:30:00'));
  await page.goto(`${base}?world=ro0&done=3&noscroll&${q}`);
  const card = page.locator('.a-main .w-mapcard');
  await card.waitFor();
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  await page.waitForTimeout(400);
  // The observer's pause classes depend on scroll position, which differs by layout until slice 3.
  await page.evaluate(() =>
    document
      .querySelectorAll('.is-idle,.is-offscreen')
      .forEach((e) => e.classList.remove('is-idle', 'is-offscreen')),
  );
  // Compare the picture and its layers only: hide what floats over the page (fixed bars, toasts) and what slice 4 adds.
  await page.addStyleTag({
    content:
      '.map > .map-nodes, .map > .pod-marker, .map > .w-spots { visibility: hidden !important; }',
  });
  await page.evaluate(() => {
    for (const e of document.querySelectorAll('body *')) {
      const p = getComputedStyle(e).position;
      if ((p === 'fixed' || p === 'sticky') && !e.closest('.w-mapcard'))
        e.style.visibility = 'hidden';
    }
  });
  // Both pages place the card at a different fraction of a pixel (the hello card above it is not ported yet): move it
  // onto a whole pixel so that both are drawn on the same grid.
  await page.evaluate(() => {
    const c = document.querySelector('.a-main .w-mapcard');
    const f = c.getBoundingClientRect().top % 1;
    if (f) {
      if (getComputedStyle(c).position === 'static') c.style.position = 'relative';
      c.style.top = `${1 - f}px`;
    }
  });
  await page.waitForTimeout(100);
  const png = await card.screenshot({ animations: 'disabled' });
  await ctx.close();
  return png;
}
const page = await browser.newPage();
for (const [name, q, width] of CASES) {
  const a = await shot(REF, q, width),
    b = await shot(NEW, q, width);
  writeFileSync(`${OUT_DIR}/${name}-ref.png`, a);
  writeFileSync(`${OUT_DIR}/${name}-new.png`, b);
  const r = await page.evaluate(
    async ([x, y]) => {
      const load = async (b64) => {
        const i = new Image();
        i.src = `data:image/png;base64,${b64}`;
        await i.decode();
        const c = new OffscreenCanvas(i.width, i.height);
        const g = c.getContext('2d');
        g.drawImage(i, 0, 0);
        return { w: i.width, h: i.height, d: g.getImageData(0, 0, i.width, i.height).data };
      };
      const A = await load(x),
        B = await load(y);
      if (A.w !== B.w || A.h !== B.h) return { size: [A.w, A.h, B.w, B.h] };
      let diff = 0;
      for (let i = 0; i < A.d.length; i += 4)
        if (A.d[i] !== B.d[i] || A.d[i + 1] !== B.d[i + 1] || A.d[i + 2] !== B.d[i + 2]) diff++;
      return { size: [A.w, A.h], diff };
    },
    [a.toString('base64'), b.toString('base64')],
  );
  console.log(name, JSON.stringify(r));
}
await browser.close();
