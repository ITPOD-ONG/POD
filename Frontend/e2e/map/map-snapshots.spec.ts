import { expect, test } from '../fixtures';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  addScenarioCss,
  FONT_SETTLE_MS,
  mapFontLoaded,
  MAP_SCENARIOS,
  MAP_TIMEZONE,
  runStep,
  SCENARIO_CSS,
  scenarioStorage,
  settleAfterSteps,
  withApprovedChanges,
} from './scenarios';
import { mapSnapshot } from './snapshot';

// The map's states, compared with their reference snapshots (see scenarios.ts). The references were captured from the
// prototype the map was ported from (archived in 2026-12, D-037), and the port matched every one before the prototype was
// removed: a difference here is a change of the map's behaviour or look. The learning path's references (path-*) were
// captured the same way from the Phase 8 prototype (D-038). The nameplates are sized and placed from the
// page's layout, which differs a little between engines and systems, so each engine has its own references, captured on
// Windows (golden/ Chromium, golden-webkit/ WebKit).
//
// After an intended change, update the references from the app and review their diff before committing:
//   $env:UPDATE_MAP_SNAPSHOTS = '1'; npx playwright test e2e/map/map-snapshots.spec.ts -g "<scenario>"
const UPDATE = !!process.env['UPDATE_MAP_SNAPSHOTS'];
test.use({ timezoneId: MAP_TIMEZONE });

for (const scenario of MAP_SCENARIOS) {
  test(`matches its reference: ${scenario.name}`, async ({ page, browserName }) => {
    test.skip(
      !!scenario.engines && !scenario.engines.some((e) => e === browserName),
      'not run in this engine',
    );
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    if (scenario.width) await page.setViewportSize({ width: scenario.width, height: 844 });
    await page.addInitScript(addScenarioCss, SCENARIO_CSS);
    if (scenario.reducedMotion) await page.emulateMedia({ reducedMotion: 'reduce' });
    // A scenario that pauses the page's timers needs them to be Playwright's from the start: without a date of its
    // own, today's is fixed.
    const pauses = scenario.clicks?.some((step) => typeof step === 'object' && 'pause' in step);
    if (scenario.clock ?? pauses) await page.clock.setFixedTime(scenario.clock ?? new Date());
    if (scenario.pack)
      await page.addInitScript((pack) => {
        (window as Window & { POD_CONTENT_PACK?: unknown }).POD_CONTENT_PACK = pack;
      }, scenario.pack);
    await page.addInitScript((entries) => {
      for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, scenarioStorage(scenario));
    await page.goto(`/map${scenario.query ? `?${scenario.query}` : ''}`);
    await page.locator('.w-world, .w-worlds').first().waitFor();
    await page.waitForFunction(mapFontLoaded);
    await page.waitForTimeout(FONT_SETTLE_MS);
    for (const step of scenario.clicks ?? []) await runStep(page, step);
    if (scenario.select) await page.locator(scenario.select[0]).selectOption(scenario.select[1]);
    await settleAfterSteps(page, scenario.wait);
    const file = join(
      __dirname,
      browserName === 'webkit' ? 'golden-webkit' : 'golden',
      `${scenario.name}.txt`,
    );
    if (UPDATE) {
      // The page draws just after a step, not inside it, and some of it settles a moment later (the jump button's
      // check, 450 ms after a drawing): the reference is what the page settles on, two captures alike half a second
      // apart. A passing state is captured with the page's timers paused, so it stays while this waits.
      let text = await page.evaluate(mapSnapshot, scenario.regions);
      for (let tries = 0; tries < 20; tries++) {
        await page.waitForTimeout(500);
        const next = await page.evaluate(mapSnapshot, scenario.regions);
        if (next === text) break;
        text = next;
      }
      writeFileSync(file, text);
      return;
    }
    // Checked out with CRLF on Windows; the snapshot uses LF.
    const golden = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const expected = withApprovedChanges(golden);
    await expect
      .poll(() => page.evaluate(mapSnapshot, scenario.regions), { timeout: 10_000 })
      .toBe(expected);
    expect(errors).toEqual([]);
    if (scenario.ends) {
      // The timers are still paused: the page stays at the moment the clock reaches.
      await page.clock.runFor(scenario.ends.run);
      const ended = scenario.ends.changes.reduce(
        (text, [from, to]) => text.split(from).join(to),
        expected,
      );
      expect(ended).not.toBe(expected);
      expect(await page.evaluate(mapSnapshot, scenario.regions)).toBe(ended);
      if (scenario.ends.focused) await expect(page.locator(scenario.ends.focused)).toBeFocused();
      expect(errors).toEqual([]);
    }
  });
}
