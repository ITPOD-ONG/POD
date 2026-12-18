// Captures e2e/map/golden/*.txt (Chromium) or e2e/map/golden-webkit/*.txt (WebKit, as the e2e mobile-webkit project:
// iPhone 13 at 375 × 812) from the read-only prototype export, with the e2e snapshot function and scenarios.
// Usage: node --experimental-strip-types map-golden.mjs [base] [outdir] [regex] [chromium|webkit]
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { mapSnapshot } from '../../e2e/map/snapshot.ts';
import {
  addScenarioCss,
  CLICK_SETTLE_MS,
  FONT_SETTLE_MS,
  mapFontLoaded,
  MAP_SCENARIOS,
  MAP_TIMEZONE,
  SCENARIO_CSS,
} from '../../e2e/map/scenarios.ts';
import { FRONTEND, REFERENCE } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium, webkit, devices } = require('playwright');
const engine = process.argv[5] === 'webkit' ? 'webkit' : 'chromium';
const base = process.argv[2] || REFERENCE;
const out = process.argv[3] || `${FRONTEND}/e2e/map/golden${engine === 'webkit' ? '-webkit' : ''}`;
const browser = await (engine === 'webkit' ? webkit : chromium).launch();
const only = process.argv[4] ? new RegExp(process.argv[4]) : null;
let n = 0;
for (const sc of MAP_SCENARIOS) {
  if (only && !only.test(sc.name)) continue;
  n++;
  const page =
    engine === 'webkit'
      ? await browser.newPage({
          ...devices['iPhone 13'],
          viewport: sc.width ? { width: sc.width, height: 844 } : { width: 375, height: 812 },
          timezoneId: MAP_TIMEZONE,
        })
      : await browser.newPage({
          viewport: { width: sc.width ?? 390, height: 844 },
          timezoneId: MAP_TIMEZONE,
        });
  await page.addInitScript(addScenarioCss, SCENARIO_CSS);
  if (sc.clock) await page.clock.setFixedTime(sc.clock);
  if (sc.storage)
    await page.addInitScript((entries) => {
      for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    }, sc.storage);
  await page.goto(base + (sc.query ? `?${sc.query}` : ''));
  await page.waitForSelector('.w-world, .w-worlds');
  await page.waitForFunction(mapFontLoaded);
  await page.waitForTimeout(FONT_SETTLE_MS);
  for (const c of sc.clicks ?? []) {
    const control = page.locator(c).first();
    await control.scrollIntoViewIfNeeded();
    await page.waitForTimeout(CLICK_SETTLE_MS);
    await control.click();
  }
  if (sc.select) await page.locator(sc.select[0]).selectOption(sc.select[1]);
  await page.waitForTimeout(300);
  writeFileSync(
    `${out}/${sc.name}.txt`,
    await page.evaluate(`(${mapSnapshot.toString()})(${JSON.stringify(sc.regions)})`),
  );
  await page.close();
}
await browser.close();
console.log('captured', n);
