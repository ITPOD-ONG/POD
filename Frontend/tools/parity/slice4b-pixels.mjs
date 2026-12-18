// node --experimental-strip-types slice4b-pixels.mjs [regex] — overlay screenshots, prototype vs /map (4301): the
// lesson sheet, a question with feedback, the typed answer, the reward screen (slice 4b); the treasure sheets (5), the
// cinematic (7), the avatar studio (8), the sound and animation settings (9) and Talk with Podi (10a) and the roleplay (10b). Motion reduced, fixed clock.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { MAP_SCENARIOS, mapFontLoaded, runStep } from '../../e2e/map/scenarios.ts';
import { OUT, REFERENCE } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT_DIR = OUT + '/s4b-out';
mkdirSync(OUT_DIR, { recursive: true });
const ONLY = process.argv[2] ? new RegExp(process.argv[2]) : null;
const CASES = [
  ['sheet-current', '.pod-sheet'],
  ['sheet-locked', '.pod-sheet'],
  ['sheet-test-silver-1280', '.pod-sheet'],
  ['lesson-miss', '.pod-lesson'],
  ['lesson-reveal', '.pod-lesson'],
  ['lesson-right', '.pod-lesson'],
  ['lesson-typed-dia', '.pod-lesson'],
  ['lesson-done', '.pod-lesson'],
  ['lesson-test-gold', '.pod-lesson'],
  ['map-spot-open', '.pod-sheet'],
  ['map-spot-river', '.pod-sheet'],
  ['map-spot-town-1280', '.pod-sheet'],
  ['map-cine-lab-calm', '.w-cine'],
  ['map-cine-night-snow-ro-1280', '.w-cine'],
  ['studio-open', '.w-studio'],
  ['studio-clothes-ro', '.w-studio'],
  ['studio-extras', '.w-studio'],
  ['studio-locked', '.w-studio'],
  ['studio-about', '.w-studio'],
  ['studio-1280', '.w-studio'],
  ['studio-calm-360', '.w-studio'],
  ['audio-open', '.w-audiosheet'],
  ['audio-open-ro', '.w-audiosheet'],
  ['audio-on', '.w-audiosheet'],
  ['audio-mute', '.w-audiosheet'],
  ['audio-volume', '.w-audiosheet'],
  ['audio-lab-1280', '.w-audiosheet'],
  ['audio-side-1280', '.w-audiosheet'],
  ['audio-calm-360', '.w-audiosheet'],
  ['talk-setup', '.pod-talk'],
  ['talk-setup-ro-1280', '.pod-talk'],
  ['talk-setup-adult-police', '.pod-talk'],
  ['talk-chat-calm', '.pod-talk'],
  ['talk-type-hint-dia', '.pod-talk'],
  ['talk-type-missed', '.pod-talk'],
  ['talk-done', '.pod-talk'],
  ['rp-hub', '.rp-hub'],
  ['rp-hub-ro-neutral', '.rp-hub'],
  ['rp-hub-1280', '.rp-hub'],
  ['rp-first-calm', '.rp-scene'],
  ['rp-wrong-calm', '.rp-scene'],
  ['rp-help-tr-calm', '.rp-scene'],
  ['rp-done-calm', '.rp-scene'],
  ['rp-escape-calm', '.rp-scene'],
];
const browser = await chromium.launch();
async function shot(base, sc, sel) {
  const ctx = await browser.newContext({
    viewport: { width: sc.width ?? 390, height: 844 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    timezoneId: 'Europe/Bucharest',
  });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-04-15T10:30:00'));
  await page.goto(`${base}?${sc.query}`);
  await page.waitForSelector('.w-world');
  await page.waitForFunction(mapFontLoaded);
  await page.waitForTimeout(150);
  for (const s of sc.clicks ?? []) await runStep(page, s);
  await page.waitForTimeout(Math.max(500, sc.wait ?? 0));
  const png = await page.locator(`#pod-overlay ${sel}`).screenshot({ animations: 'disabled' });
  await ctx.close();
  return png;
}
const page = await browser.newPage();
for (const [name, sel] of CASES) {
  if (ONLY && !ONLY.test(name)) continue;
  const sc = MAP_SCENARIOS.find((s) => s.name === name);
  const a = await shot(REFERENCE, sc, sel),
    b = await shot('http://localhost:4301/map', sc, sel);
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
