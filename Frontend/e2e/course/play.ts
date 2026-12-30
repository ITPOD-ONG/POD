import { tilesOf } from '../../src/app/core/domain/course/answers';
import { P01_SALUTURILE } from '../../src/app/features/map/course/content/p01-saluturile';
import { type Locator, type Page, expect } from '../fixtures';

// How the browser tests play a lesson of the course (D-061, D-062, D-064): as a learner would, from what the page shows.
// The words come from the Greetings pack the app plays from; the term an exercise asks about is read from the
// exercise (data-term), which is not shown to the learner.

const PACK = P01_SALUTURILE;
export const LESSONS = PACK.lessons;
export const word = (term: string): string => PACK.terms.find((t) => t.id === term)?.text.ro ?? '';
export const meaning = (term: string): string =>
  PACK.terms.find((t) => t.id === term)?.text.hu ?? '';

/** A learner at the very start of the path: Greetings started, its first `done` lessons finished. */
export const start = (done = 0, query = ''): string =>
  `/map?world=ro0&done=0&chapter=start${done ? `&steps=${String(done)}` : ''}&noscroll&calm${query}`;

export const layer = (page: Page): Locator => page.locator('.cl-layer');
export const stage = (page: Page): Locator => page.locator('.cl-layer .cl-stage');
export const next = (page: Page): Locator => page.locator('[data-action="course-next"]');
/** The one button under an exercise that is checked (a letter, a built word, a written word). */
export const check = (page: Page): Locator => page.locator('[data-action="course-check"]');
/** What the lesson says about an answer, in words. */
export const feedback = (page: Page): Locator => page.locator('[data-course-feedback]');
/** The tray those words stand in: its class says whether the answer was right (`is-ok`) or not (`is-retry`). */
export const tray = (page: Page): Locator => page.locator('.cl-layer .cl-tray');
/** The counter of assessed answers, as shown: "3/20". */
export const counter = (page: Page): Locator => page.locator('[data-course-count]');
export const kind = (page: Page): Promise<string | null> =>
  layer(page).getAttribute('data-course-kind');
const term = async (page: Page): Promise<string> =>
  (await stage(page).locator('[data-term]').first().getAttribute('data-term')) ?? '';

/** Opens lesson `n` (1–3) of Greetings from its stone on the map, through its sheet. */
export async function openLesson(page: Page, n: number, done = n - 1, query = ''): Promise<void> {
  await page.goto(start(done, query));
  await page.locator(`#step-l1-${String(n)}`).click();
  await page.locator('#pod-overlay [data-action="course"]').click();
  await expect(layer(page)).toBeVisible();
  await expect(layer(page)).toHaveAttribute('data-course-kind', /.+/u);
}

/** Goes on to the next step, and waits until the page shows it (or the lesson's summary). */
export async function goOn(page: Page): Promise<void> {
  const before = await layer(page).getAttribute('data-course-step');
  await next(page).click();
  await expect(layer(page)).not.toHaveAttribute('data-course-step', before ?? '');
}

/** The options of the exercise shown, by what they answer. */
const options = (page: Page, of: string): Promise<string[]> =>
  stage(page)
    .locator(of)
    .evaluateAll((all) => all.map((one) => one.getAttribute('data-option') ?? ''));

/** Picks the right option among `of`, or (with `wrong`) another one. */
async function pick(page: Page, of: string, right: string, wrong: boolean): Promise<void> {
  const id = wrong ? (await options(page, of)).find((option) => option !== right) : right;
  await stage(page)
    .locator(`${of}[data-option="${id ?? ''}"]`)
    .click();
}

/** The letter left out of the word laid out in tiles: the one at the empty tile's place (spaces have no tile). */
async function missingLetter(page: Page): Promise<string> {
  const gap = await stage(page)
    .locator('.cl-tiles-row .cl-tile')
    .evaluateAll((tiles) => tiles.findIndex((tile) => tile.classList.contains('is-gap')));
  return Array.from(word(await term(page)).replace(/ /gu, ''))[gap] ?? '';
}

/** Lays the tiles of the tray out (letters of a word, words of an expression), in the order given. */
async function lay(page: Page, letters: readonly string[]): Promise<void> {
  for (const letter of letters)
    await stage(page).locator(`.cl-rack [data-letter="${letter}"]:not([disabled])`).first().click();
}

/** Says the word aloud without a microphone: the way every learner has. */
export async function sayAloud(page: Page): Promise<void> {
  const said = stage(page).locator('[data-action="course-said"]');
  if (!(await said.count())) await stage(page).locator('[data-action="course-no-mic"]').click();
  await said.click();
  await expect(stage(page).locator('[data-course-exercise="pronounce"]')).toHaveAttribute(
    'data-say',
    'said',
  );
}

/**
 * Answers the step shown, right or (with `wrong`) wrong at the first attempt, and leaves it answered: the way on is
 * open. A card has nothing to answer. A word to say is said aloud, without a microphone (the tests of the recorder
 * record it).
 */
export async function answer(page: Page, wrong = false): Promise<string> {
  const k = (await kind(page)) ?? '';
  switch (k) {
    case 'listen-image':
    case 'read-image':
      await pick(page, '.cl-scene-btn', await term(page), wrong);
      break;
    case 'image-word':
    case 'dialogue':
      await pick(page, '.cl-wordopt', await term(page), wrong);
      break;
    case 'fits': {
      const fits =
        (await stage(page).locator('[data-course-exercise]').getAttribute('data-fits')) ?? '';
      await pick(page, '.cl-verdict', fits, wrong);
      break;
    }
    case 'story':
      // two speech bubbles, one after the other; a miss (in the first) is told and the story goes on
      for (const part of [0, 1]) {
        await expect(stage(page).locator('[data-course-exercise]')).toHaveAttribute(
          'data-at',
          String(part),
        );
        const now = (await stage(page).locator('.cl-panel.is-now').getAttribute('data-term')) ?? '';
        await pick(page, '.cl-wordopt', now, wrong && part === 0);
      }
      break;
    case 'match': {
      const ids = await options(page, '[data-card="word"]');
      const card = (side: string, id: string) =>
        stage(page).locator(`[data-card="${side}"][data-option="${id}"]`);
      if (wrong) {
        // the first word on the other word's picture: a miss for that word, then both pairs the right way
        await card('word', ids[0] ?? '').click();
        await card('picture', ids[1] ?? '').click();
      }
      for (const id of ids) {
        await card('word', id).click();
        await card('picture', id).click();
      }
      break;
    }
    case 'missing-letter': {
      const right = await missingLetter(page),
        key = (letter: string) => stage(page).locator(`.cl-key[data-key="${letter}"]`);
      if (wrong) {
        const all = await stage(page)
          .locator('.cl-key')
          .evaluateAll((keys) => keys.map((one) => one.getAttribute('data-key') ?? ''));
        await key(all.find((letter) => letter !== right) ?? '').click();
        await check(page).click();
      }
      await key(right).click();
      await check(page).click();
      break;
    }
    case 'build-word': {
      const letters = tilesOf(word(await term(page)));
      if (wrong) {
        // back to front: checked, told, and the letters that do not stand right go back to the tray
        await lay(page, [...letters].reverse());
        await check(page).click();
        // the miss is told once the letters that do not stand right are back in the tray
        await expect(tray(page)).toHaveClass(/is-retry/u);
        const placed = stage(page).locator('.cl-tile.is-placed');
        // each tile is back in the tray before the next is tapped
        for (let left = await placed.count(); left > 0; left--) {
          await placed.first().click();
          await expect(placed).toHaveCount(left - 1);
        }
      }
      await lay(page, letters);
      await check(page).click();
      break;
    }
    case 'write-word': {
      const text = word(await term(page));
      if (wrong) {
        await page.locator('#cl-write').fill('xx');
        await check(page).click();
      }
      await page.locator('#cl-write').fill(text);
      await check(page).click();
      break;
    }
    case 'pronounce':
      await sayAloud(page);
      break;
    default:
  }
  await expect(layer(page)).toHaveAttribute('data-course-ready', '');
  return k;
}

/**
 * Plays the lesson open now to its summary. `miss` names the steps to answer wrong at the first attempt, by their
 * order among the steps played (0 is the first card). Returns the kinds of the steps played, in order.
 */
export async function playThrough(page: Page, miss: readonly number[] = []): Promise<string[]> {
  const played: string[] = [];
  for (let i = 0; i < 80; i++) {
    const k = await kind(page);
    if (k === 'summary') return played;
    played.push(await answer(page, miss.includes(i)));
    await goOn(page);
  }
  throw new Error('the lesson did not end');
}

/** Plays on, without a mistake, until a step of this kind is shown (not answered). */
export async function playUntil(page: Page, wanted: string): Promise<void> {
  for (let i = 0; i < 80; i++) {
    const k = await kind(page);
    if (k === wanted) return;
    if (k === 'summary') break;
    await answer(page);
    await goOn(page);
  }
  throw new Error(`the lesson has no ${wanted}`);
}
