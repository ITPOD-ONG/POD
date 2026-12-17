import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MAP_SCENARIOS, MAP_TIMEZONE } from './scenarios';
import { mapSnapshot } from './snapshot';

// /map reproduces the prototype's markup state by state: each golden was captured from prototype/index.html with the
// same snapshot function (see scenarios.ts). A difference here is a change of the ported page's behaviour or look.
test.use({ timezoneId: MAP_TIMEZONE });

for (const scenario of MAP_SCENARIOS) {
  test(`matches the prototype: ${scenario.name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    if (scenario.width) await page.setViewportSize({ width: scenario.width, height: 844 });
    if (scenario.clock) await page.clock.setFixedTime(scenario.clock);
    if (scenario.storage)
      await page.addInitScript((entries) => {
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
      }, scenario.storage);
    await page.goto(`/map${scenario.query ? `?${scenario.query}` : ''}`);
    await page.locator('.w-world, .w-worlds').first().waitFor();
    for (const selector of scenario.clicks ?? []) await page.locator(selector).first().click();
    if (scenario.select) await page.locator(scenario.select[0]).selectOption(scenario.select[1]);
    // Checked out with CRLF on Windows; the snapshot uses LF.
    const golden = readFileSync(join(__dirname, 'golden', `${scenario.name}.txt`), 'utf8').replace(
      /\r\n/g,
      '\n',
    );
    await expect.poll(() => page.evaluate(mapSnapshot, scenario.regions)).toBe(golden);
    expect(errors).toEqual([]);
  });
}
