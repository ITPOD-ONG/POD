// node el-pixels.mjs — element screenshots, prototype vs /map (4301), motion reduced, fixed clock; raw pixel diff.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { OUT, REFERENCE } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const REF = REFERENCE;
const NEW = 'http://localhost:4301/map';
const OUT_DIR = OUT + '/el-out';
mkdirSync(OUT_DIR, { recursive: true });
const CASES = [
  ['hello-390', 'done=3&time=day&wx=sunny', 390, '.a-main .w-hello', []],
  ['hello-rain-ro', 'done=7&time=dusk&wx=rain&lang=ro', 390, '.a-main .w-hello', []],
  [
    'hello-snow-poked',
    'done=9&time=night&wx=snow&season=winter',
    390,
    '.a-main .w-hello',
    ['.w-poke'],
  ],
  ['lab-1280', 'done=3&time=day&wx=sunny', 1280, '.a-rail .w-lab', []],
  ['lab-mobile', 'done=3&time=dusk&wx=storm', 390, '.a-main .w-below .w-lab', []],
  [
    'lab-open-list',
    'done=3&time=day&wx=rain',
    1280,
    '.a-rail .w-lab',
    ['.a-rail .w-life-list summary'],
  ],
];
const browser = await chromium.launch();
async function shot(base, q, width, sel, clicks) {
  const ctx = await browser.newContext({
    viewport: { width, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    timezoneId: 'Europe/Bucharest',
  });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-04-15T10:30:00'));
  await page.goto(`${base}?world=ro0&noscroll&${q}`);
  await page.locator(sel).first().waitFor();
  for (const c of clicks) await page.locator(c).first().click();
  await page.addStyleTag({
    content: '.w-lab > .w-labrow:has(.w-cmp-txt) { display: none !important; }',
  });
  await page.evaluate((sel) => {
    const c = document.querySelector(sel);
    const f = c.getBoundingClientRect().top % 1;
    if (f) {
      if (getComputedStyle(c).position === 'static') c.style.position = 'relative';
      c.style.top = `${1 - f}px`;
    }
  }, sel);
  await page.mouse.move(0, 0);
  await page.evaluate(
    () => document.activeElement && document.activeElement.blur && document.activeElement.blur(),
  );
  await page.waitForTimeout(400);
  await page.evaluate((sel) => {
    const t = document.querySelector(sel);
    for (const e of document.querySelectorAll('body *')) {
      const p = getComputedStyle(e).position;
      if ((p === 'fixed' || p === 'sticky') && !e.contains(t)) e.style.visibility = 'hidden';
    }
  }, sel);
  const png = await page.locator(sel).first().screenshot({ animations: 'disabled' });
  await ctx.close();
  return png;
}
const page = await browser.newPage();
for (const [name, q, width, sel, clicks] of CASES) {
  const a = await shot(REF, q, width, sel, clicks),
    b = await shot(NEW, q, width, sel, clicks);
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
      return { size: [A.w, A.h], diff, big };
    },
    [a.toString('base64'), b.toString('base64')],
  );
  console.log(name, JSON.stringify(r));
}
await browser.close();
