import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  addScenarioCss,
  FONT_SETTLE_MS,
  mapFontLoaded,
  MAP_SCENARIOS,
  MAP_TIMEZONE,
  runStep,
  SCENARIO_CSS,
  withApprovedChanges,
} from './scenarios';
import { mapSnapshot } from './snapshot';

// /map reproduces the prototype's markup state by state: each golden was captured from prototype/index.html with the
// same snapshot function (see scenarios.ts). A difference here is a change of the ported page's behaviour or look.
// The nameplates are sized and placed from the page's layout, which differs a little between engines, so each engine
// compares with the prototype captured in that engine and device (golden/ Chromium, golden-webkit/ WebKit).
test.use({ timezoneId: MAP_TIMEZONE });

for (const scenario of MAP_SCENARIOS) {
  test(`matches the prototype: ${scenario.name}`, async ({ page, browserName }) => {
    test.skip(
      !!scenario.engines && !scenario.engines.some((e) => e === browserName),
      'not run in this engine',
    );
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    if (scenario.width) await page.setViewportSize({ width: scenario.width, height: 844 });
    await page.addInitScript(addScenarioCss, SCENARIO_CSS);
    if (scenario.clock) await page.clock.setFixedTime(scenario.clock);
    if (scenario.storage)
      await page.addInitScript((entries) => {
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
      }, scenario.storage);
    await page.goto(`/map${scenario.query ? `?${scenario.query}` : ''}`);
    await page.locator('.w-world, .w-worlds').first().waitFor();
    await page.waitForFunction(mapFontLoaded);
    await page.waitForTimeout(FONT_SETTLE_MS);
    for (const step of scenario.clicks ?? []) await runStep(page, step);
    if (scenario.select) await page.locator(scenario.select[0]).selectOption(scenario.select[1]);
    if (scenario.wait) await page.waitForTimeout(scenario.wait);
    // Checked out with CRLF on Windows; the snapshot uses LF.
    const golden = readFileSync(
      join(
        __dirname,
        browserName === 'webkit' ? 'golden-webkit' : 'golden',
        `${scenario.name}.txt`,
      ),
      'utf8',
    ).replace(/\r\n/g, '\n');
    const expected = withApprovedChanges(golden, scenario.query);
    await expect
      .poll(() => page.evaluate(mapSnapshot, scenario.regions), { timeout: 10_000 })
      .toBe(expected);
    expect(errors).toEqual([]);
  });
}
