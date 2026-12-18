// node slice4-pixels.mjs — slice 4a element screenshots, prototype vs /map (4301): the map card with its checkpoints,
// nameplates and marker, the jump button, and the bridge and journey cards. Motion reduced, fixed clock, the
// prototype's chests hidden (slice 5). Each element is moved onto a whole pixel before its screenshot.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { OUT, REFERENCE } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const REF = REFERENCE;
const NEW = 'http://localhost:4301/map';
const OUT_DIR = OUT + '/s4-out';
mkdirSync(OUT_DIR, { recursive: true });
const CASES = [
  ['card-done3', 'done=3&time=day&wx=sunny', 390, '.a-main .w-mapcard'],
  ['card-done0-dusk', 'done=0&time=dusk&wx=rain&season=autumn', 390, '.a-main .w-mapcard'],
  ['card-done8-ro', 'done=8&time=day&wx=sunny&lang=ro', 390, '.a-main .w-mapcard'],
  ['card-end-1280', 'stage=end&time=night&wx=snow&season=winter', 1280, '.a-main .w-mapcard'],
  ['card-done5-360', 'done=5&time=day&wx=cloudy', 360, '.a-main .w-mapcard'],
  ['jump-390', 'done=3&time=day&wx=sunny', 390, '.a-main .a-jump'],
  ['bridge-390', 'done=3&time=day&wx=sunny', 390, '.a-main .w-below .w-bridgecard'],
  ['journey-390', 'done=6&time=day&wx=sunny', 390, '.a-main .w-below .w-journey'],
  ['bridge-1440', 'stage=end&time=day&wx=sunny', 1440, '.a-rail .w-bridgecard'],
  ['journey-1440-ro', 'done=7&time=day&wx=sunny&lang=ro', 1440, '.a-rail .w-journey'],
];
const browser = await chromium.launch();
async function shot(base, q, width, sel) {
  const ctx = await browser.newContext({
    viewport: { width, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    timezoneId: 'Europe/Bucharest',
  });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const s = document.createElement('style');
    s.textContent = '.w-spot { display: none !important; }';
    const add = () => (document.head ? (document.head.appendChild(s), true) : false);
    if (!add())
      new MutationObserver((r, o) => {
        if (add()) o.disconnect();
      }).observe(document, { childList: true, subtree: true });
  });
  await page.clock.setFixedTime(new Date('2026-04-15T10:30:00'));
  await page.goto(`${base}?world=ro0&noscroll&${q}`);
  const el = page.locator(sel);
  await el.waitFor({ state: 'attached' });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForTimeout(500);
  await page.evaluate(() =>
    document
      .querySelectorAll('.is-idle,.is-offscreen')
      .forEach((e) => e.classList.remove('is-idle', 'is-offscreen')),
  );
  await page.evaluate((sel) => {
    for (const e of document.querySelectorAll('body *')) {
      const p = getComputedStyle(e).position;
      if (
        (p === 'fixed' || p === 'sticky') &&
        !e.closest('.w-mapcard') &&
        !e.closest(sel) &&
        !e.contains(document.querySelector(sel))
      )
        e.style.visibility = 'hidden';
    }
  }, sel);
  await page.evaluate((sel) => {
    const c = document.querySelector(sel);
    const f = c.getBoundingClientRect().top % 1;
    if (f && getComputedStyle(c).position === 'static') {
      c.style.position = 'relative';
      c.style.top = `${1 - f}px`;
    }
  }, sel);
  await page.waitForTimeout(100);
  const png = await el.screenshot({ animations: 'disabled' });
  await ctx.close();
  return png;
}
const page = await browser.newPage();
for (const [name, q, width, sel] of CASES) {
  const a = await shot(REF, q, width, sel),
    b = await shot(NEW, q, width, sel);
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
      let diff = 0,
        big = 0;
      for (let i = 0; i < A.d.length; i += 4) {
        const m = Math.max(
          Math.abs(A.d[i] - B.d[i]),
          Math.abs(A.d[i + 1] - B.d[i + 1]),
          Math.abs(A.d[i + 2] - B.d[i + 2]),
        );
        if (m) diff++;
        if (m > 4) big++;
      }
      return { size: [A.w, A.h], diff, over4: big };
    },
    [a.toString('base64'), b.toString('base64')],
  );
  console.log(name, JSON.stringify(r));
}
await browser.close();
