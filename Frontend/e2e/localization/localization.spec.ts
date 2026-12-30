import { PRACTICE_GAME_IDS } from '../../src/app/core/domain/practice/types';
import { expect, test } from '../fixtures';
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
} from '../map/scenarios';
import * as course from '../course/play';
import { feedback, next, openGame, openHub, solveRound } from '../practice/play';
import { findForeignText } from './foreign-text';

/*
 * Every screen in every interface language (D-052): no text of the interface is left in another language.
 *
 * Each screen is opened in English, Hungarian and Romanian and read by findForeignText(): what is not marked as
 * learning material (a `lang` of its own) must be written in the page's language. The screens of the map are the
 * map's own scenarios (scenarios.ts), so a new overlay or state joins this test by being added to SCREENS.
 */

const LANGUAGES = ['en', 'hu', 'ro'] as const;

/** Names that are the same in every language. */
const ALLOWED = ['Podi', 'POD', 'Mama Manu', 'XP', 'Mărțișor'];

/**
 * Where interface text quotes a word of the language being learned ("With accents: roșu", "use «vă rog»"): the
 * feedback on a typed answer, the scene's hints and tips and its spoken summary for screen readers, the situations'
 * descriptions, the register's tag and the help under Podi's lines in Talk with Podi.
 */
/**
 * Learning material that is not marked apart from a Romanian page: the Romanian dialogue lines Podi says in Talk with
 * Podi and in the conversation's scene. They may quote a word's Hungarian meaning, as a teacher would.
 */
const MATERIAL = '.t-log li.t-podi > p[lang="ro"], .rp-line, .w-wart text';

const QUOTES =
  '.fb-dia, .rp-live, .rp-tip, .rp-hint, .rp-card-desc, .t-scen-body small, .t-tag, .sheet-text, .t-log small, .t-gram-note';

/** The map's scenarios that between them show every tab, sheet, overlay and dialog. */
const SCREENS = [
  'worlds',
  'learn',
  'hello-open',
  'hello-done9-ro',
  'map-day',
  'map-done1',
  'tab-practice',
  'tab-podi',
  'tab-opps',
  'tab-profile',
  'profile-done9-calm',
  'social-chat',
  'social-ranking',
  'social-teams',
  'social-class-ro',
  'sheet-current',
  'sheet-locked',
  'sheet-test',
  'lesson-start',
  'lesson-miss',
  'lesson-reveal',
  'lesson-right',
  'lesson-typed-dia',
  'lesson-done',
  'lesson-test-gold',
  'map-spot-open',
  'map-spot-opened',
  'map-spot-river',
  'map-spot-wear',
  'studio-open',
  'studio-name',
  'audio-open',
  'audio-on',
  'audio-access',
  'rp-hub',
  'rp-first-calm',
  'rp-wrong-calm',
  'rp-right-calm',
  'rp-help-tr-calm',
  'rp-escape-calm',
  'rp-done-calm',
  'talk-setup',
  'talk-chat-calm',
  'talk-done',
  'path-map-fresh',
  'path-map-complete',
  'path-chapter-open',
  'path-chapter-progress',
  'path-chapter-locked',
  'path-chapter-done',
  'path-chapter-content',
  'path-test-sheet',
  'path-lesson-current',
  'path-lesson-locked',
  'path-lesson-waiting',
  'path-lesson-done',
  'path-finish-calm',
  'path-finish-evo',
] as const;

test.use({ timezoneId: MAP_TIMEZONE });

test('every screen this test names is one of the map’s scenarios', () => {
  const known = new Set(MAP_SCENARIOS.map((scenario) => scenario.name));
  expect(SCREENS.filter((name) => !known.has(name))).toEqual([]);
});

for (const lang of LANGUAGES) {
  test.describe(`the interface in ${lang}`, () => {
    for (const name of SCREENS) {
      const scenario = MAP_SCENARIOS.find((entry) => entry.name === name);
      if (!scenario) continue;
      test(`map: ${name}`, async ({ page, browserName }) => {
        test.skip(
          !!scenario.engines && !scenario.engines.some((engine) => engine === browserName),
          'This scenario is for another engine.',
        );
        if (scenario.width) await page.setViewportSize({ width: scenario.width, height: 844 });
        await page.addInitScript(addScenarioCss, SCENARIO_CSS);
        const pauses = scenario.clicks?.some((step) => typeof step === 'object' && 'pause' in step);
        if (scenario.clock ?? pauses) await page.clock.setFixedTime(scenario.clock ?? new Date());
        if (scenario.pack)
          await page.addInitScript((pack) => {
            (window as Window & { POD_CONTENT_PACK?: unknown }).POD_CONTENT_PACK = pack;
          }, scenario.pack);
        await page.addInitScript((entries) => {
          for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
        }, scenarioStorage(scenario));
        // The scenario's own language (some are captured in Romanian) gives way to the one under test.
        const query = scenario.query
          .split('&')
          .filter((part) => part && !part.startsWith('lang='))
          .join('&');
        await page.goto(`/map?${query}&lang=${lang}`);
        await page.locator('.w-world, .w-worlds').first().waitFor();
        await page.waitForFunction(mapFontLoaded);
        await page.waitForTimeout(FONT_SETTLE_MS);
        for (const step of scenario.clicks ?? []) await runStep(page, step);
        if (scenario.select)
          await page.locator(scenario.select[0]).selectOption(scenario.select[1]);
        await settleAfterSteps(page, scenario.wait);
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        expect(
          await page.evaluate(findForeignText, {
            allowed: ALLOWED,
            quotes: QUOTES,
            material: MATERIAL,
          }),
        ).toEqual([]);
      });
    }

    for (const game of PRACTICE_GAME_IDS) {
      test(`practice: ${game}, three rounds with their feedback, and leaving`, async ({ page }) => {
        const read = () =>
          page.evaluate(findForeignText, { allowed: ALLOWED, quotes: QUOTES, material: MATERIAL });
        await openGame(page, game, `&lang=${lang}`);
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        for (let round = 0; round < 3; round++) {
          expect(await read(), `round ${String(round + 1)}`).toEqual([]);
          await solveRound(page, game);
          await expect(feedback(page)).toBeVisible();
          expect(await read(), `feedback ${String(round + 1)}`).toEqual([]);
          await next(page).click();
        }
        // Leaving asks first: the question is interface text too.
        await page.keyboard.press('Escape');
        expect(await read(), 'leaving').toEqual([]);
      });
    }

    // Every lesson has every kind of exercise of the redesigned lesson (D-062, D-064). Lesson 2 adds what lesson 1
    // does not have: words that come back under their own label, an expression built from its words, and a word
    // with a diacritic, whose feedback names the letters to mind.
    const kinds = [
      'build-word',
      'dialogue',
      'fits',
      'image-word',
      'intro',
      'listen-image',
      'match',
      'missing-letter',
      'pronounce',
      'read-image',
      'story',
      'write-word',
    ];
    for (const n of [1, 2]) {
      test(`course, lesson ${String(n)}: its sheet, every exercise with its feedback, and the summary`, async ({
        page,
      }) => {
        test.setTimeout(240_000);
        // Quotes of the language learned: the feedback on a written word names the letters to mind ("ă â î ș ț"),
        // and a picture whose speech bubble holds a word says that word in its name ("In the speech bubble: Bună").
        const read = () =>
          page.evaluate(findForeignText, {
            allowed: ALLOWED,
            quotes: `${QUOTES}, .cl-tray-say, .cl-scene:has(.cl-says:not(.is-empty))`,
            material: MATERIAL,
          });
        await page.goto(course.start(n - 1, `&lang=${lang}`));
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        await page.locator(`#step-l1-${String(n)}`).click();
        await expect(page.locator('#pod-overlay [data-action="course"]')).toBeVisible();
        expect(await read(), 'the lesson’s sheet').toEqual([]);
        await page.locator('#pod-overlay [data-action="course"]').click();
        await expect(course.layer(page)).toBeVisible();
        // Each kind of exercise is missed once, so its correction is read as well as its praise.
        const missed = new Set<string>();
        for (let i = 0; i < 80; i++) {
          const kind = (await course.kind(page)) ?? '';
          if (kind === 'summary') break;
          expect(await read(), `${kind}, asked`).toEqual([]);
          const wrong = !missed.has(kind);
          missed.add(kind);
          if (kind === 'pronounce' && wrong) {
            // the way without a microphone, before the word is said
            await course.stage(page).locator('[data-action="course-no-mic"]').click();
            expect(await read(), 'pronounce, aloud').toEqual([]);
          }
          await course.answer(page, wrong);
          expect(await read(), `${kind}, ${wrong ? 'missed' : 'right'}`).toEqual([]);
          await course.goOn(page);
        }
        await expect(page.locator('[data-course-summary]')).toBeVisible();
        expect(await read(), 'the summary').toEqual([]);
        expect([...missed].sort()).toEqual([...kinds]);
      });
    }

    test('practice: the hub', async ({ page }) => {
      await openHub(page, `&lang=${lang}`);
      expect(await page.evaluate(findForeignText, { allowed: ALLOWED })).toEqual([]);
    });

    test('the sign-in pages', async ({ page }) => {
      await page.route('**/api/v1/auth/me', (route) =>
        route.fulfill({ status: 401, json: { success: false, error: { code: 'UNAUTHORIZED' } } }),
      );
      await page.addInitScript((locale) => {
        localStorage.setItem('pod.locale.v1', locale);
      }, lang);
      for (const path of ['/login', '/register']) {
        await page.goto(path);
        await page.locator('form').first().waitFor();
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        // Sending the empty form shows every field's message.
        await page.locator('form button[type="submit"]').first().click();
        expect(
          await page.evaluate(findForeignText, {
            // The language menu names each language in itself; the surname in the example is a name.
            allowed: [...ALLOWED, 'English', 'Română', 'Magyar', 'Kovács'],
          }),
        ).toEqual([]);
      }
    });

    test('the page that is not found', async ({ page }) => {
      await page.addInitScript((locale) => {
        localStorage.setItem('pod.locale.v1', locale);
      }, lang);
      await page.goto('/no/such/page');
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page).toHaveTitle(
        {
          en: '404: This page could not be found.',
          hu: '404: Ez az oldal nem található.',
          ro: '404: Această pagină nu a fost găsită.',
        }[lang],
      );
      expect(await page.evaluate(findForeignText, { allowed: ALLOWED })).toEqual([]);
    });
  });
}
