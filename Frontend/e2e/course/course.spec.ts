import { type Page, expect, test } from '../fixtures';
import {
  LESSONS,
  answer,
  check,
  counter,
  feedback,
  goOn,
  kind,
  layer,
  meaning,
  next,
  openLesson,
  playThrough,
  playUntil,
  sayAloud,
  stage,
  start,
  tray,
  word,
} from './play';

// The course's lessons on the learning map (D-061, D-062): Greetings' three lessons, played as a learner plays them.
// The rules behind them are tested in src/app/core/domain/course/ and the store's part in
// map-store.course.spec.ts; here: the screens, what they do with real input, and what the map does afterwards.
// Every lesson is the redesigned one (D-062, D-064): ten kinds of exercise, in an order drawn for each visit. Lessons 2
// and 3 first bring back what the lessons before them taught, outside the twenty answers.

const XP = '.a-top .chip-xp b';
const SUMMARY = '[data-course-summary]';
const FINISH = '[data-action="course-finish"]';
const LISTEN = '[data-action="course-listen"]';
const BADGE = '[data-course-badge]';
/**
 * A lesson played without a mistake, from its first card on: twenty-two steps. Two cards, two words to say, and twenty answers: two from each
 * of ten kinds of exercise (matching and the story ask for both words at once).
 */
const VARIED: Readonly<Record<string, number>> = {
  intro: 2,
  'listen-image': 2,
  'read-image': 2,
  'image-word': 2,
  match: 1,
  fits: 2,
  'missing-letter': 2,
  'build-word': 2,
  pronounce: 2,
  'write-word': 2,
  dialogue: 2,
  story: 1,
};
/** How many assessed answers a step of the plan gives. */
const answersIn = (k: string): number =>
  k === 'intro' || k === 'pronounce' ? 0 : k === 'match' || k === 'story' ? 2 : 1;
const tally = (kinds: readonly string[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const k of kinds) out[k] = (out[k] ?? 0) + 1;
  return out;
};

/** Plays the first `index` steps without a mistake. */
async function playTo(page: Page, index: number): Promise<void> {
  for (let i = 0; i < index; i++) {
    await answer(page);
    await goOn(page);
  }
}

/** Counts the recordings the page starts: the lesson's own, and the learner's take (TAKE). Before the app starts. */
async function countRecordings(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const started: string[] = [];
    (window as unknown as { started: string[] }).started = started;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      const src = this.currentSrc || this.src || '';
      if (src.startsWith('blob:')) started.push('TAKE');
      else if (src.includes('/assets/P01_Saluturile/')) started.push(src.split('/').pop() ?? '');
      return play.call(this);
    };
  });
}
const recordings = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window as unknown as { started: string[] }).started);

/** The pictures the step shows, by their names for a reader who cannot see them. */
const pictures = (page: Page): Promise<string[]> =>
  stage(page)
    .locator('.cl-scene, [data-art]')
    .evaluateAll((all) => all.map((picture) => picture.getAttribute('aria-label') ?? ''));

/** The parts of the lesson that never stop moving. With less motion asked for, or in calm mode: none. */
const moving = (page: Page): Promise<string[]> =>
  layer(page).evaluate((el) =>
    [el, ...el.querySelectorAll('*')]
      .map((node) => {
        const style = getComputedStyle(node);
        return style.animationName !== 'none' &&
          parseFloat(style.animationDuration) > 0.05 &&
          style.animationIterationCount === 'infinite'
          ? node.className.toString()
          : '';
      })
      .filter(Boolean),
  );

test.describe('the three lessons, start to end', () => {
  for (const [i, lesson] of LESSONS.entries()) {
    const n = i + 1,
      [a = '', b = ''] = lesson.terms;
    test(`plays lesson ${String(n)} (${word(a)}, ${word(b)}): twenty answers, the score, and what the map does then`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      await openLesson(page, n);
      await expect(layer(page)).toHaveAttribute('data-course-open', lesson.id);
      await expect(page.locator(XP)).toHaveText('0');
      // lessons 2 and 3: what was learnt before comes back first, once each, under its own label and outside the twenty
      const back: string[] = [];
      for (let k = 0; k < (lesson.recall ?? []).length; k++) {
        await expect(page.locator(BADGE)).toHaveText('Emlékszel még?');
        back.push(
          (await stage(page).locator('[data-term]').first().getAttribute('data-term')) ?? '',
        );
        await answer(page);
        await expect(counter(page)).toHaveText('0/20');
        await goOn(page);
      }
      expect([...back].sort()).toEqual([...(lesson.recall ?? [])].sort());
      // the first card: the word in Romanian, what it means in Hungarian, and its picture
      await expect(stage(page).locator('[data-course-word]')).toHaveText(word(a));
      await expect(stage(page).locator('[data-course-word]')).toHaveAttribute('lang', 'ro');
      await expect(stage(page).locator('.cl-meaning [lang="hu"]')).toHaveText(meaning(a));

      await expect(counter(page)).toHaveText('0/20');

      const played = await playThrough(page);
      expect(tally(played)).toEqual(VARIED);
      // the two cards first, the story of both words last; the order between is drawn for the visit (its rule
      // is tested with the session), and never brings one kind of exercise three times in a row
      expect(played.slice(0, 2)).toEqual(['intro', 'intro']);
      expect(played.at(-1)).toBe('story');
      expect(
        played.filter((k, at) => at > 2 && k === played[at - 1] && k === played[at - 2]),
      ).toEqual([]);

      await expect(page.locator(SUMMARY)).toBeVisible();
      await expect(page.locator('[data-course-score]')).toHaveText('100%');
      await expect(page.locator('[data-course-first]')).toHaveText('20 válaszból 20 elsőre helyes');
      await expect(page.locator(`${SUMMARY} [data-term]`)).toHaveCount(2);
      await page.locator(FINISH).click();
      await expect(layer(page)).toBeHidden();

      if (n < 3) {
        // a lesson before the chapter's last: recorded, the learner walks on, nothing is awarded
        await expect(page.locator('#pod-overlay .pod-lesson')).toHaveCount(0);
        await expect(page.locator(`#step-l1-${String(n)}`)).toHaveClass(/st-done/u);
        await expect(page.locator(`#step-l1-${String(n + 1)}`)).toHaveAttribute(
          'aria-current',
          'step',
        );
        await expect(page.locator(XP)).toHaveText('0');
      } else {
        // the chapter's closing lesson: the chapter's own reward screen, with the lesson's score of twenty
        await expect(page.locator('#done-title')).toHaveText('Lecke kész');
        await expect(page.locator('#pod-overlay')).toContainText('20/20');
        await expect(page.locator('#pod-overlay')).toContainText('+30');
        await page.locator('#pod-overlay .lesson-foot .btn').click();
        await expect(page.locator('#pod-overlay .pod-lesson')).toHaveCount(0);
        await expect(page.locator(XP)).toHaveText('30');
        for (const k of [1, 2, 3])
          await expect(page.locator(`#step-l1-${String(k)}`)).toHaveClass(/st-done/u);
        await expect(page.locator('#step-l1-4')).toHaveCount(0);
        // the next chapter waits for its Start
        await expect(page.locator('#node-l2')).toHaveAttribute('aria-current', 'step');
      }
    });
  }

  test('shows three stones for Greetings and five for the other chapters', async ({ page }) => {
    await page.goto(start());
    await expect(page.locator('[id^="step-l1-"]')).toHaveCount(3);
    await expect(page.locator('[id^="step-l2-"]')).toHaveCount(5);
    await expect(page.locator('#node-l1 .cp-state')).toContainText('0/3');
    await expect(page.locator('#node-l2 .cp-state')).toContainText('0/5');
  });
});

test.describe('the counter of answers', () => {
  test('counts the twenty answers of the plan only: practice after a mistake, cards and speaking never move it', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openLesson(page, 1);
    const seen: { kind: string; origin: string; before: string; after: string }[] = [];
    // three first answers missed, in three kinds of exercise
    const miss = new Set(['read-image', 'fits', 'build-word']);
    for (let i = 0; i < 80 && (await kind(page)) !== 'summary'; i++) {
      const k = (await kind(page)) ?? '',
        origin = (await stage(page).getAttribute('data-origin')) ?? '',
        before = (await counter(page).textContent()) ?? '';
      await answer(page, origin === 'plan' && miss.delete(k));
      seen.push({ kind: k, origin, before, after: (await counter(page).textContent()) ?? '' });
      await goOn(page);
    }
    expect(miss.size).toBe(0);
    const given = (text: string) => Number(text.split('/')[0]);
    // out of twenty from the first step to the last, whatever is added for practice
    expect(seen.map((s) => s.before.split('/')[1])).toEqual(seen.map(() => '20'));
    expect(seen.map((s) => s.after.split('/')[1])).toEqual(seen.map(() => '20'));
    expect(seen[0]?.before).toBe('0/20');
    expect(seen.at(-1)?.after).toBe('20/20');
    for (const [at, step] of seen.entries()) {
      // a step of the plan adds its answers, a missed one too; anything else adds nothing
      const adds = step.origin === 'plan' ? answersIn(step.kind) : 0;
      expect(given(step.after) - given(step.before), `step ${String(at)} (${step.kind})`).toBe(
        adds,
      );
      if (at) expect(step.before).toBe(seen[at - 1]?.after);
    }
    // the three missed words came back, each as practice that is told apart from the plan
    const practice = seen.filter((s) => s.origin !== 'plan');
    expect(practice.length).toBeGreaterThanOrEqual(3);
    expect(seen).toHaveLength(22 + practice.length);
    // a first answer that was wrong stays wrong: seventeen of twenty, however well the practice went
    await expect(page.locator('[data-course-score]')).toHaveText('85%');
    await expect(page.locator('[data-course-first]')).toHaveText('20 válaszból 17 elsőre helyes');
    const bar = page.locator('.cl-layer [role="progressbar"]');
    await expect(bar).toHaveAttribute('aria-valuemax', '20');
    await expect(bar).toHaveAttribute('aria-valuenow', '20');
  });

  test('labels practice after a mistake, and brings the word back in another exercise with another picture', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openLesson(page, 1);
    await expect(page.locator('[data-course-badge]')).toHaveAttribute('data-chip', 'new');
    await playUntil(page, 'image-word');
    const missed =
        (await stage(page).locator('[data-term]').first().getAttribute('data-term')) ?? '',
      [shown = ''] = await pictures(page);
    expect(shown).not.toBe('');
    await answer(page, true);
    await goOn(page);
    const again: { kind: string; shows: string[] }[] = [];
    for (let i = 0; i < 80 && (await kind(page)) !== 'summary'; i++) {
      if ((await stage(page).getAttribute('data-origin')) === 'review') {
        await expect(page.locator('[data-course-badge]')).toHaveAttribute('data-chip', 'review');
        await expect(stage(page).locator('[data-term]').first()).toHaveAttribute(
          'data-term',
          missed,
        );
        again.push({ kind: (await kind(page)) ?? '', shows: await pictures(page) });
      }
      await answer(page);
      await goOn(page);
    }
    // twice, as the specification asks (after two questions, then after four more); never as the exercise missed
    expect(again).toHaveLength(2);
    for (const step of again) {
      expect(step.kind).not.toBe('image-word');
      expect(step.shows).not.toContain(shown);
    }
  });
});

test.describe('answers', () => {
  test('says a right and a wrong answer in words, shows the solution, and does not say the word unasked', async ({
    page,
    browserName,
  }) => {
    test.setTimeout(120_000);
    await countRecordings(page);
    await openLesson(page, 1);
    await page.locator('[data-action="course-sound-on"]').click();
    await playUntil(page, 'listen-image');
    const right =
        (await stage(page).locator('[data-term]').first().getAttribute('data-term')) ?? '',
      wrong = LESSONS[0]?.terms.find((t) => t !== right) ?? '';
    const option = (id: string) => stage(page).locator(`.cl-scene-btn[data-option="${id}"]`);
    const before = (await recordings(page)).length;
    await option(wrong).click();
    await expect(tray(page)).toHaveClass(/is-retry/u);
    await expect(feedback(page)).not.toBeEmpty();
    // the right picture is marked in words too, never by colour alone, and the word is shown with its meaning
    await expect(option(right)).toHaveClass(/is-correct/u);
    await expect(option(wrong)).toHaveClass(/is-wrong/u);
    await expect(stage(page).locator('.cl-mark').first()).toBeVisible();
    await expect(page.locator('[data-course-answer] [lang="ro"]')).toHaveText(word(right));
    await expect(page.locator('[data-course-answer] [lang="hu"]')).toHaveText(meaning(right));
    // a second tap changes nothing
    await option(right).click({ force: true });
    await expect(option(wrong)).toHaveClass(/is-wrong/u);
    // the answer stops the recording and starts none: the word sounds again only if the learner asks for it
    await page.waitForTimeout(1200);
    expect(await recordings(page)).toHaveLength(before);
    await expect(page.locator(`${LISTEN}[data-state="playing"]`)).toHaveCount(0);
    // Playwright's WebKit on Windows has no Web Audio: the sound cannot be turned on there, so nothing can be replayed
    if (browserName === 'chromium') {
      await page.locator(`.cl-tray ${LISTEN}`).click();
      await expect.poll(() => recordings(page)).toHaveLength(before + 1);
    }
    await goOn(page);
    await playThrough(page);
    await expect(page.locator('[data-course-score]')).toHaveText('95%');
    await expect(page.locator('[data-course-first]')).toHaveText('20 válaszból 19 elsőre helyes');
  });

  test('ties a word to its picture by tapping; a wrong pair is told and undoes nothing', async ({
    page,
  }) => {
    await openLesson(page, 1);
    await playUntil(page, 'match');
    const [salut = '', pa = ''] = LESSONS[0]?.terms ?? [];
    const card = (side: 'word' | 'picture', id: string) =>
      stage(page).locator(`[data-card="${side}"][data-option="${id}"]`);
    // the two columns stand side by side, and every card of a column has the same size
    const boxes = await stage(page)
      .locator('[data-card]')
      .evaluateAll((cards) =>
        cards.map((el) => {
          const r = el.getBoundingClientRect();
          return {
            side: el.getAttribute('data-card'),
            top: Math.round(r.top),
            width: Math.round(r.width),
            height: Math.round(r.height),
          };
        }),
      );
    const words = boxes.filter((b) => b.side === 'word'),
      pictures = boxes.filter((b) => b.side === 'picture');
    expect(words).toHaveLength(2);
    expect(pictures).toHaveLength(2);
    expect(new Set(boxes.map((b) => b.height)).size, 'one height for every card').toBe(1);
    expect(new Set(words.map((b) => b.width)).size).toBe(1);
    expect(new Set(pictures.map((b) => b.width)).size).toBe(1);
    expect(words.map((b) => b.top)).toEqual(pictures.map((b) => b.top));
    // one pair made the right way: word, then its picture
    await card('word', salut).click();
    await expect(card('word', salut)).toHaveAttribute('aria-pressed', 'true');
    await card('picture', salut).click();
    await expect(card('word', salut)).toBeDisabled();
    await expect(card('picture', salut)).toBeDisabled();
    await expect(card('word', salut)).toHaveClass(/is-tied/u);
    await expect(stage(page).locator('.cl-thread')).toHaveCount(1);
    await expect(counter(page)).toHaveText(/\/20$/u);
    const given = (await counter(page).textContent()) ?? '';
    await expect(next(page)).toBeDisabled();
    // a card taken up is let go by tapping it again
    await card('word', pa).click();
    await expect(card('word', pa)).toHaveAttribute('aria-pressed', 'true');
    await card('word', pa).click();
    await expect(card('word', pa)).toHaveAttribute('aria-pressed', 'false');
    await expect(stage(page).locator('.cl-thread')).toHaveCount(1);
    // the other way round: picture, then its word
    await card('picture', pa).click();
    await card('word', pa).click();
    await expect(card('word', pa)).toBeDisabled();
    await expect(stage(page).locator('.cl-thread')).toHaveCount(2);
    await expect(tray(page)).toHaveClass(/is-ok/u);
    await expect(next(page)).toBeEnabled();
    expect(Number(((await counter(page).textContent()) ?? '').split('/')[0])).toBe(
      Number(given.split('/')[0]) + 1,
    );
  });

  test('keeps a pair made when the next pairing is wrong', async ({ page }) => {
    test.setTimeout(120_000);
    // lesson 2's board in the same screen; with two words a wrong pair is only possible before any pair is made
    await openLesson(page, 2);
    await playUntil(page, 'match');
    const [a = '', b = ''] = LESSONS[1]?.terms ?? [];
    const card = (side: 'word' | 'picture', id: string) =>
      stage(page).locator(`[data-card="${side}"][data-option="${id}"]`);
    await card('word', a).click();
    await card('picture', b).click();
    await expect(tray(page)).toHaveClass(/is-retry/u);
    await expect(feedback(page)).not.toBeEmpty();
    // both cards stay in play
    await expect(card('word', a)).toBeEnabled();
    await expect(card('picture', b)).toBeEnabled();
    await expect(stage(page).locator('.cl-thread')).toHaveCount(0);
    await card('word', a).click();
    await card('picture', a).click();
    await expect(stage(page).locator('.cl-thread')).toHaveCount(1);
    await card('picture', b).click();
    await card('word', b).click();
    await expect(stage(page).locator('.cl-thread')).toHaveCount(2);
    await expect(next(page)).toBeEnabled();
  });

  test('ties a word to its picture by dragging it there', async ({ page }) => {
    await openLesson(page, 1);
    await playUntil(page, 'match');
    for (const id of LESSONS[0]?.terms ?? []) {
      const from = await stage(page)
          .locator(`[data-card="word"][data-option="${id}"]`)
          .boundingBox(),
        to = await stage(page).locator(`[data-card="picture"][data-option="${id}"]`).boundingBox();
      if (!from || !to) throw new Error('no card');
      await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
      await page.mouse.down();
      await page.mouse.move(from.x + from.width / 2 + 20, from.y + from.height / 2 + 12, {
        steps: 3,
      });
      await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 6 });
      await page.mouse.up();
      await expect(stage(page).locator(`[data-card="word"][data-option="${id}"]`)).toBeDisabled();
    }
    await expect(next(page)).toBeEnabled();
  });

  test('says whether the word fits the situation, and what is said there when it does not', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openLesson(page, 1);
    const fits: string[] = [];
    for (let i = 0; i < 2; i++) {
      await playUntil(page, 'fits');
      const exercise = stage(page).locator('[data-course-exercise="fits"]'),
        truth = (await exercise.getAttribute('data-fits')) ?? '';
      fits.push(truth);
      // the word asked about stands in the speaker's speech bubble; the two answers are words, not colours
      await expect(stage(page).locator('[data-course-bubble]')).toHaveText(
        word((await exercise.getAttribute('data-term')) ?? ''),
      );
      await expect(stage(page).locator('.cl-verdict')).toHaveCount(2);
      // answered wrong where the word does not fit: the lesson says what is said there
      await answer(page, truth === 'no');
      await expect(tray(page)).toHaveClass(truth === 'no' ? /is-retry/u : /is-ok/u);
      if (truth === 'no') await expect(page.locator('[data-course-answer]')).toBeVisible();
      await expect(stage(page).locator('.cl-verdict').first()).toBeDisabled();
      await goOn(page);
    }
    // one situation where the word fits and one where it does not
    expect(fits.sort()).toEqual(['no', 'yes']);
  });

  test('fills the missing letter: a wrong key is told and taken away, the right one completes the word', async ({
    page,
  }) => {
    await openLesson(page, 1);
    await playUntil(page, 'missing-letter');
    const id = (await stage(page).locator('[data-term]').first().getAttribute('data-term')) ?? '',
      text = Array.from(word(id)),
      tiles = stage(page).locator('.cl-tiles-row .cl-tile'),
      gap = stage(page).locator('.cl-tile.is-gap');
    await expect(tiles).toHaveCount(text.length);
    await expect(gap).toHaveText('');
    const at = await tiles.evaluateAll((all) =>
        all.findIndex((tile) => tile.classList.contains('is-gap')),
      ),
      right = text[at] ?? '',
      keys = await stage(page)
        .locator('.cl-key')
        .evaluateAll((all) => all.map((key) => key.getAttribute('data-key') ?? '')),
      wrong = keys.find((key) => key !== right) ?? '';
    expect(keys).toContain(right);
    await expect(check(page)).toBeDisabled();
    await stage(page).locator(`.cl-key[data-key="${wrong}"]`).click();
    await expect(gap).toHaveText(wrong);
    // the letter can be changed before it is checked
    await stage(page).locator(`.cl-key[data-key="${right}"]`).click();
    await expect(gap).toHaveText(right);
    await stage(page).locator(`.cl-key[data-key="${wrong}"]`).click();
    await check(page).click();
    await expect(tray(page)).toHaveClass(/is-retry/u);
    await expect(stage(page).locator(`.cl-key[data-key="${wrong}"]`)).toBeDisabled();
    await expect(next(page)).toHaveCount(0);
    await stage(page).locator(`.cl-key[data-key="${right}"]`).click();
    await check(page).click();
    await expect(tray(page)).toHaveClass(/is-ok/u);
    await expect(stage(page).locator('.cl-tiles')).toHaveAttribute('aria-label', word(id));
    await expect(next(page)).toBeEnabled();
  });

  test('gives the two words different places for the missing letter', async ({ page }) => {
    test.setTimeout(120_000);
    await openLesson(page, 1);
    const places: string[] = [];
    for (let i = 0; i < 2; i++) {
      await playUntil(page, 'missing-letter');
      const tiles = stage(page).locator('.cl-tiles-row .cl-tile');
      const at = await tiles.evaluateAll((all) =>
        all.findIndex((tile) => tile.classList.contains('is-gap')),
      );
      places.push(at === 0 ? 'first' : at === (await tiles.count()) - 1 ? 'last' : 'inside');
      await answer(page);
      await goOn(page);
    }
    expect(new Set(places).size).toBe(2);
  });

  test('builds the word from letter tiles: placed and taken back by tapping, checked only when asked', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openLesson(page, 1);
    await playUntil(page, 'build-word');
    const id = (await stage(page).locator('[data-term]').first().getAttribute('data-term')) ?? '',
      letters = Array.from(word(id)),
      rack = (letter: string) =>
        stage(page).locator(`.cl-rack [data-letter="${letter}"]:not([disabled])`).first(),
      placed = stage(page).locator('.cl-tile.is-placed');
    // every letter of the word is offered, in an order that is not the word's
    const offered = await stage(page)
      .locator('.cl-rack [data-letter]')
      .evaluateAll((all) => all.map((tile) => tile.getAttribute('data-letter') ?? ''));
    for (const letter of letters)
      expect(offered.filter((o) => o === letter).length).toBeGreaterThanOrEqual(
        letters.filter((l) => l === letter).length,
      );
    await expect(check(page)).toBeDisabled();
    // a tile goes to the first empty place, and comes back when it is tapped there
    const last = letters.at(-1) ?? '';
    await rack(last).click();
    await expect(placed).toHaveCount(1);
    await expect(placed.first()).toHaveText(last);
    await placed.first().click();
    await expect(placed).toHaveCount(0);
    await expect(rack(last)).toBeEnabled();
    // back to front: nothing is checked until the learner asks, and a miss is told
    for (const letter of [...letters].reverse()) await rack(letter).click();
    await expect(tray(page)).not.toHaveClass(/is-retry|is-ok/u);
    await expect(check(page)).toBeEnabled();
    await check(page).click();
    await expect(tray(page)).toHaveClass(/is-retry/u);
    // the letters that stand right stay (the middle one of a word with an odd number of letters)
    await expect(placed).toHaveCount(letters.length % 2);
    // each tile is back in the tray before the next is tapped
    for (let left = await placed.count(); left > 0; left--) {
      await placed.first().click();
      await expect(placed).toHaveCount(left - 1);
    }
    for (const letter of letters) await rack(letter).click();
    await check(page).click();
    await expect(tray(page)).toHaveClass(/is-ok/u);
    await expect(stage(page).locator('.cl-tile.is-solved')).toHaveCount(letters.length);
    await expect(next(page)).toBeEnabled();
    // by the keyboard as well: the other word, with Tab's order and Enter alone
    await goOn(page);
    await playUntil(page, 'build-word');
    const other = Array.from(
      word((await stage(page).locator('[data-term]').first().getAttribute('data-term')) ?? ''),
    );
    for (const letter of other) {
      await rack(letter).focus();
      await page.keyboard.press('Enter');
    }
    await check(page).focus();
    await page.keyboard.press('Enter');
    await expect(tray(page)).toHaveClass(/is-ok/u);
  });

  test('completes a short dialogue and the story of the two words, one speech bubble at a time', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openLesson(page, 1);
    await playUntil(page, 'dialogue');
    const id = (await stage(page).locator('[data-term]').first().getAttribute('data-term')) ?? '',
      bubble = stage(page).locator('[data-course-bubble]');
    // the speaker's bubble is empty until the learner chooses what is said
    await expect(bubble).toHaveClass(/is-empty/u);
    await expect(bubble).not.toContainText(word(id));
    await answer(page);
    await expect(bubble).toHaveText(word(id));
    await expect(tray(page)).toHaveClass(/is-ok/u);
    await goOn(page);

    await playUntil(page, 'story');
    const panels = stage(page).locator('.cl-panel');
    await expect(panels).toHaveCount(2);
    await expect(panels.nth(0)).toHaveClass(/is-now/u);
    await expect(panels.nth(1)).toHaveClass(/is-wait/u);
    // the two situations are two drawings, of the two words
    const terms = await panels.evaluateAll((all) => all.map((p) => p.getAttribute('data-term')));
    expect([...terms].sort()).toEqual([...(LESSONS[0]?.terms ?? [])].sort());
    const given = Number(((await counter(page).textContent()) ?? '').split('/')[0]);
    // the first is missed: it is told, the bubble shows what is said there, and the story goes on
    const first = terms[0] ?? '',
      second = terms[1] ?? '';
    await stage(page).locator(`.cl-wordopt[data-option="${second}"]`).click();
    await expect(tray(page)).toHaveClass(/is-retry/u);
    await expect(page.locator('[data-course-answer] [lang="ro"]')).toHaveText(word(first));
    await expect(counter(page)).toHaveText(`${String(given + 1)}/20`);
    await expect(panels.nth(1)).toHaveClass(/is-now/u);
    await expect(next(page)).toBeDisabled();
    // each situation has its own answer: the second is answered by itself
    await stage(page).locator(`.cl-wordopt[data-option="${second}"]`).click();
    await expect(tray(page)).toHaveClass(/is-ok/u);
    await expect(counter(page)).toHaveText(`${String(given + 2)}/20`);
    await expect(next(page)).toBeEnabled();
  });

  test('writes the whole word: capitals do not matter, diacritics do, and Enter checks then goes on', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openLesson(page, 2);
    // the lesson asks for both of its words to be written, in an order drawn for the visit: this is about "Bună"
    const buna = LESSONS[1]?.terms[0] ?? '';
    for (let i = 0; i < 3; i++) {
      await playUntil(page, 'write-word');
      if ((await stage(page).locator('[data-term]').first().getAttribute('data-term')) === buna)
        break;
      await answer(page);
      await goOn(page);
    }
    expect(word(buna)).toBe('Bună');
    const field = page.locator('#cl-write');
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute('lang', 'ro');
    // without its diacritic the word is not right, and the hint names the letters (D-028)
    await field.fill('buna');
    await page.keyboard.press('Enter');
    await expect(tray(page)).toHaveClass(/is-retry/u);
    await expect(feedback(page)).toContainText('ă');
    await expect(field).toBeVisible();
    // the key for the letter the keyboard may lack; small letters are accepted for "Bună"
    await field.fill('bun');
    await stage(page).locator('.cl-key[data-key="ă"]').click();
    await expect(field).toHaveValue('bună');
    await expect(field).toBeFocused();
    const step = await layer(page).getAttribute('data-course-step');
    // Enter twice in a row: the first checks, the second goes on. Neither is lost, and no step is skipped.
    await page.keyboard.press('Enter');
    await expect(tray(page)).toHaveClass(/is-ok/u);
    await expect(layer(page)).toHaveAttribute('data-course-step', step ?? '');
    await page.keyboard.press('Enter');
    await expect(layer(page)).not.toHaveAttribute('data-course-step', step ?? '');
    // the step after it waits for its own answer: the second Enter answered nothing there
    await expect(layer(page)).not.toHaveAttribute('data-course-ready', '');
    await expect(next(page)).toBeDisabled();
  });

  test('shows the word after two misses when writing, without a recording, and the first miss counts', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await countRecordings(page);
    await openLesson(page, 1);
    await page.locator('[data-action="course-sound-on"]').click();
    await playUntil(page, 'write-word');
    const id = (await stage(page).locator('[data-term]').first().getAttribute('data-term')) ?? '';
    // writing is from memory: the word is neither shown nor said
    await expect(stage(page).locator('[data-course-word]')).toHaveCount(0);
    await expect(stage(page).locator(LISTEN)).toHaveCount(0);
    const before = (await recordings(page)).length;
    await page.locator('#cl-write').fill('salot');
    await check(page).click();
    await expect(tray(page)).toHaveClass(/is-retry/u);
    await page.locator('#cl-write').fill('salat');
    await check(page).click();
    await expect(page.locator('#cl-write')).toHaveCount(0);
    await expect(stage(page).locator('[data-course-word]')).toHaveText(word(id));
    await expect(next(page)).toBeEnabled();
    await page.waitForTimeout(1000);
    expect(await recordings(page)).toHaveLength(before);
    await goOn(page);
    // the word comes back for practice; the answer missed at first stays missed
    await playThrough(page);
    await expect(page.locator('[data-course-score]')).toHaveText('95%');
    await expect(page.locator('[data-course-first]')).toHaveText('20 válaszból 19 elsőre helyes');
  });
});

test.describe('recordings', () => {
  test('serves the six committed recordings, each from its own file', async ({ page, baseURL }) => {
    for (const file of [
      'Lectia_01/01_salut.mp3',
      'Lectia_01/02_pa.mp3',
      'Lectia_02/01_buna.mp3',
      'Lectia_02/02_la_revedere.mp3',
      'Lectia_03/01_buna_dimineata.mp3',
      'Lectia_03/02_noapte_buna.mp3',
    ]) {
      const response = await page.request.get(`${baseURL ?? ''}/assets/P01_Saluturile/${file}`);
      expect(response.status(), file).toBe(200);
      expect(response.headers()['content-type'], file).toContain('audio/mpeg');
      expect((await response.body()).byteLength, file).toBeGreaterThan(8000);
    }
  });

  test('says so while the sound is off, offers the word instead of the recording, and never pretends to play', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await countRecordings(page);
    await openLesson(page, 1);
    const note = page.locator('[data-course-sound-note]');
    await expect(note).toBeVisible();
    await expect(note.locator('[data-action="course-sound-on"]')).toBeVisible();
    await expect(stage(page).locator(LISTEN)).toHaveAttribute('data-state', 'off');
    await playUntil(page, 'listen-image');
    const id = (await stage(page).locator('[data-term]').first().getAttribute('data-term')) ?? '';
    // hear → picture without sound: the written word is the alternative (D-012); nothing is shown until asked
    await expect(note).toBeVisible();
    await expect(stage(page).locator('[data-course-word]')).toHaveCount(0);
    await page.locator('[data-action="course-show-word"]').click();
    await expect(stage(page).locator('[data-course-word]')).toHaveText(word(id));
    await answer(page);
    await goOn(page);
    // a step that does not begin with a recording does not repeat the notice
    await playUntil(page, 'fits');
    await expect(note).toHaveCount(0);
    expect(await recordings(page)).toEqual([]);
  });

  test('plays a recording by itself once, on a card and in a listening exercise only, through a whole lesson', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Playwright’s WebKit on Windows has no Web Audio');
    test.setTimeout(180_000);
    await countRecordings(page);
    await openLesson(page, 1);
    // the learner turns the sound on, in a tap: the card's recording plays at once, once
    await page.locator('[data-action="course-sound-on"]').click();
    await expect.poll(() => recordings(page)).toHaveLength(1);
    let expected = 1,
      own = 0;
    // one first answer missed in each kind that does not begin with a recording: nothing is said after them
    const miss = new Set([
      'read-image',
      'image-word',
      'fits',
      'missing-letter',
      'build-word',
      'dialogue',
    ]);
    for (let i = 0; i < 80 && (await kind(page)) !== 'summary'; i++) {
      const k = (await kind(page)) ?? '',
        origin = (await stage(page).getAttribute('data-origin')) ?? '';
      // every step is given time to say whatever it would say
      if (i > 0 && (k === 'intro' || k === 'listen-image')) {
        expected++;
        own++;
      }
      await expect.poll(() => recordings(page)).toHaveLength(expected);
      await answer(page, origin === 'plan' && miss.delete(k));
      await page.waitForTimeout(700);
      expect(await recordings(page), `after step ${String(i)} (${k})`).toHaveLength(expected);
      await goOn(page);
    }
    expect(miss.size).toBe(0);
    await page.waitForTimeout(700);
    const all = await recordings(page);
    // the two cards and the listening exercises (two in the plan, more only as practice): each once
    expect(all).toHaveLength(1 + own);
    expect(own).toBeGreaterThanOrEqual(3);
    expect(all.filter((file) => file === 'TAKE')).toEqual([]);
    expect([...new Set(all)].sort()).toEqual(['01_salut.mp3', '02_pa.mp3']);
  });

  test('does not replay when the screen is redrawn, and plays once however fast the button is tapped', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Playwright’s WebKit on Windows has no Web Audio');
    await countRecordings(page);
    await openLesson(page, 1);
    await page.locator('[data-action="course-sound-on"]').click();
    const playing = stage(page).locator(`${LISTEN}[data-state="playing"]`);
    await expect(playing).toHaveCount(1);
    // the screen is redrawn while it sounds and after: a new size, the interface in another language and back
    await page.setViewportSize({ width: 430, height: 900 });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(playing).toHaveCount(0, { timeout: 15_000 });
    await page.setViewportSize({ width: 360, height: 760 });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    expect(await recordings(page)).toHaveLength(1);
    // five quick taps: one recording, from its start, and none queued behind it
    for (let k = 0; k < 5; k++) await stage(page).locator(LISTEN).click();
    await expect(playing).toHaveCount(1);
    expect(await recordings(page)).toHaveLength(2);
    await expect(playing).toHaveCount(0, { timeout: 15_000 });
    await page.waitForTimeout(600);
    expect(await recordings(page)).toHaveLength(2);
    // going on while a recording sounds stops it: only the next card's own recording is heard
    await stage(page).locator(LISTEN).click();
    await expect(playing).toHaveCount(1);
    await goOn(page);
    await expect.poll(() => recordings(page)).toHaveLength(4);
    const sounding = () =>
      page.evaluate(
        () => [...document.querySelectorAll('audio')].filter((a) => !a.paused && !a.ended).length,
      );
    expect(await sounding()).toBeLessThanOrEqual(1);
    // closing the lesson stops whatever sounds
    await page.locator('[data-action="course-close"]').click();
    await expect(layer(page)).toBeHidden();
    await page.waitForTimeout(400);
    expect(await recordings(page)).toHaveLength(4);
  });

  test('plays the real recordings in all three lessons: once at a time, replayed on request, stopped by the next step', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Playwright’s WebKit on Windows has no Web Audio');
    test.setTimeout(120_000);
    const asked: string[] = [];
    page.on('response', (response) => {
      const at = response.url().indexOf('/assets/P01_Saluturile/');
      if (at >= 0 && response.status() < 400) asked.push(response.url().slice(at + 23));
    });
    const playing = stage(page).locator(`${LISTEN}[data-state="playing"]`);
    for (const [i, lesson] of LESSONS.entries()) {
      await openLesson(page, i + 1);
      if (i === 0) {
        // the learner turns the sound on, in a tap: the card's recording plays at once
        await page.locator('[data-action="course-sound-on"]').click();
      } else {
        await page
          .locator('#sound-btn')
          .click({ force: true })
          .catch(() => undefined);
        // what was learnt before comes back first: answered here, up to the lesson's first card
        await playUntil(page, 'intro');
      }
      await expect(page.locator('[data-course-sound-note]')).toHaveCount(0);
      if (i > 0) await stage(page).locator(LISTEN).click();
      await expect(playing).toHaveCount(1);
      // it ends by itself: the ring is on only while the recording really sounds
      await expect(playing).toHaveCount(0, { timeout: 15_000 });
      // replay, and rapid taps: still one recording, from its start
      for (let k = 0; k < 5; k++) await stage(page).locator(LISTEN).click();
      await expect(playing).toHaveCount(1);
      // the next step stops it, and a step that begins with a recording starts its own by itself
      await goOn(page);
      // the second card: the other word's recording
      expect(await kind(page)).toBe('intro');
      await expect(playing).toHaveCount(1);
      await expect(playing).toHaveCount(0, { timeout: 15_000 });
      await page.locator('[data-action="course-close"]').click();
      await expect(layer(page)).toBeHidden();
      expect(lesson.terms).toHaveLength(2);
    }
    expect([...new Set(asked)].sort()).toEqual([
      'Lectia_01/01_salut.mp3',
      'Lectia_01/02_pa.mp3',
      'Lectia_02/01_buna.mp3',
      'Lectia_02/02_la_revedere.mp3',
      'Lectia_03/01_buna_dimineata.mp3',
      'Lectia_03/02_noapte_buna.mp3',
    ]);
  });
});

/** A microphone that records nothing real: the page's media APIs, replaced before the app starts. */
async function fakeMicrophone(page: Page, mode: 'works' | 'denied' | 'none'): Promise<void> {
  await page.addInitScript((how) => {
    const log = { asked: 0, live: 0, stopped: 0 };
    (window as unknown as { micLog: typeof log }).micLog = log;
    if (how === 'none') {
      delete (window as unknown as { MediaRecorder?: unknown }).MediaRecorder;
      return;
    }
    class FakeRecorder extends EventTarget {
      state = 'inactive';
      mimeType = 'audio/webm';
      start(): void {
        this.state = 'recording';
      }
      stop(): void {
        this.state = 'inactive';
        const data = new Event('dataavailable') as Event & { data: Blob };
        data.data = new Blob(['take'], { type: 'audio/webm' });
        this.dispatchEvent(data);
        this.dispatchEvent(new Event('stop'));
      }
    }
    (window as unknown as { MediaRecorder: unknown }).MediaRecorder = FakeRecorder;
    const devices = {
      getUserMedia: () => {
        log.asked++;
        if (how === 'denied')
          return Promise.reject(new DOMException('Permission denied', 'NotAllowedError'));
        log.live++;
        return Promise.resolve({
          getTracks: () => [
            {
              stop: () => {
                log.live--;
                log.stopped++;
              },
            },
          ],
        });
      },
    };
    Object.defineProperty(navigator, 'mediaDevices', { value: devices, configurable: true });
  }, mode);
}
const mic = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { micLog: { asked: number; live: number; stopped: number } }).micLog,
  );

test.describe('saying the word', () => {
  test('asks for the microphone only on request, plays the take back, records again, and lets go of the microphone', async ({
    page,
    browserName,
  }) => {
    // Playwright's WebKit on Windows has no Web Audio: the sound cannot be turned on there, so neither the model nor
    // the take can sound. The microphone's part of the test runs in both engines.
    const sounds = browserName === 'chromium';
    test.setTimeout(120_000);
    await countRecordings(page);
    await fakeMicrophone(page, 'works');
    await openLesson(page, 1);
    await page.locator('[data-action="course-sound-on"]').click();
    await playUntil(page, 'pronounce');
    const say = stage(page).locator('[data-course-exercise="pronounce"]');
    await expect(say).toHaveAttribute('data-say', 'idle');
    // nothing was asked before the learner pressed the button, in the whole lesson, and they are told what will be
    expect((await mic(page)).asked).toBe(0);
    await expect(stage(page).locator('#cl-mic-ask')).toBeVisible();
    // the word is not said by itself here: the learner listens when they choose to
    const before = (await recordings(page)).length;
    await page.waitForTimeout(700);
    expect(await recordings(page)).toHaveLength(before);
    // speaking is a step of the lesson: the way on opens when the word was said
    await expect(next(page)).toBeDisabled();
    await expect(page.locator('#cl-wait')).toBeVisible();
    const given = await counter(page).textContent();
    // the model is stopped when the microphone opens: the take holds the learner's voice only
    if (sounds) {
      await stage(page).locator(LISTEN).first().click();
      await expect(stage(page).locator(`${LISTEN}[data-state="playing"]`)).toHaveCount(1);
    }
    await stage(page).locator('[data-action="course-rec-start"]').click();
    await expect(say).toHaveAttribute('data-say', 'recording');
    await expect(stage(page).locator(`${LISTEN}[data-state="playing"]`)).toHaveCount(0);
    expect(await mic(page)).toMatchObject({ asked: 1, live: 1 });
    await stage(page).locator('[data-action="course-rec-stop"]').click();
    await expect(say).toHaveAttribute('data-say', 'recorded');
    expect(await mic(page)).toMatchObject({ live: 0, stopped: 1 });
    await expect(next(page)).toBeEnabled();
    await expect(page.locator('#cl-wait')).toHaveCount(0);
    // the take is played back when asked, through the lesson's one voice
    if (sounds) {
      await stage(page).locator('[data-action="course-take-play"]').click();
      await expect.poll(() => recordings(page)).toHaveLength(before + 2);
      expect((await recordings(page)).at(-1)).toBe('TAKE');
    }
    // again: the old take is dropped; going on while recording releases the microphone
    await stage(page).locator('[data-action="course-rec-start"]').click();
    await expect(say).toHaveAttribute('data-say', 'recording');
    await goOn(page);
    expect(await mic(page)).toMatchObject({ asked: 2, live: 0, stopped: 2 });
    // nothing is scored or counted
    expect(await counter(page).textContent()).toBe(given);
    await expect(page.locator('.cl-layer')).not.toContainText('%');
  });

  test('offers saying the word aloud when the microphone is refused, and goes on when it was said', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await fakeMicrophone(page, 'denied');
    await openLesson(page, 1);
    await playUntil(page, 'pronounce');
    const say = stage(page).locator('[data-course-exercise="pronounce"]');
    await stage(page).locator('[data-action="course-rec-start"]').click();
    await expect(say).toHaveAttribute('data-say', 'aloud');
    await expect(stage(page).locator('[data-say-note]')).toBeVisible();
    expect(await mic(page)).toMatchObject({ asked: 1, live: 0 });
    // never blocked: the learner says the word aloud, and says so
    await expect(next(page)).toBeDisabled();
    await stage(page).locator('[data-action="course-said"]').click();
    await expect(say).toHaveAttribute('data-say', 'said');
    await expect(stage(page).locator('[data-say-thanks]')).toBeVisible();
    await expect(next(page)).toBeEnabled();
    await goOn(page);
    await playThrough(page);
    await expect(page.locator(SUMMARY)).toBeVisible();
    await expect(page.locator('[data-course-score]')).toHaveText('100%');
  });

  test('lets a learner choose to say the word aloud without the microphone being asked for', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await fakeMicrophone(page, 'works');
    await openLesson(page, 1);
    await playUntil(page, 'pronounce');
    await sayAloud(page);
    await expect(next(page)).toBeEnabled();
    expect((await mic(page)).asked).toBe(0);
    // and back to the microphone, which is asked for only when its button is pressed
    await stage(page).locator('[data-action="course-use-mic"]').click();
    await expect(stage(page).locator('[data-course-exercise="pronounce"]')).toHaveAttribute(
      'data-say',
      'idle',
    );
    expect((await mic(page)).asked).toBe(0);
    await expect(next(page)).toBeEnabled();
  });

  test('offers listening and saying aloud only where the browser cannot record', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await fakeMicrophone(page, 'none');
    await openLesson(page, 1);
    await playUntil(page, 'pronounce');
    await expect(stage(page).locator('[data-course-exercise="pronounce"]')).toHaveAttribute(
      'data-say',
      'aloud',
    );
    await expect(stage(page).locator('[data-say-note]')).toBeVisible();
    await expect(stage(page).locator('[data-action="course-rec-start"]')).toHaveCount(0);
    await expect(stage(page).locator('[data-action="course-use-mic"]')).toHaveCount(0);
    await expect(stage(page).locator(LISTEN).first()).toBeVisible();
    await expect(next(page)).toBeDisabled();
    await stage(page).locator('[data-action="course-said"]').click();
    await expect(next(page)).toBeEnabled();
  });
});

test.describe('leaving and coming back', () => {
  test('takes a lesson up where it was left, offers to start over, and starts another lesson afresh', async ({
    page,
  }) => {
    await openLesson(page, 2);
    await playTo(page, 5);
    const step = await layer(page).getAttribute('data-course-step'),
      given = await counter(page).textContent();
    await page.locator('[data-action="course-close"]').click();
    await expect(layer(page)).toBeHidden();
    // nothing was recorded for a lesson that was left
    await expect(page.locator('#step-l1-2')).toBeFocused();
    await page.locator('#step-l1-2').click();
    await page.locator('#pod-overlay [data-action="course"]').click();
    await expect(layer(page)).toHaveAttribute('data-course-step', step ?? '');
    await expect(counter(page)).toHaveText(given ?? '');
    await expect(page.locator('[data-course-resumed]')).toBeVisible();
    await page.locator('[data-action="course-restart"]').click();
    // from its very first step: in lesson 2, a word of lesson 1 that comes back
    await expect(page.locator(BADGE)).toHaveText('Emlékszel még?');
    await expect(layer(page)).not.toHaveAttribute('data-course-step', step ?? '');
    await expect(counter(page)).toHaveText('0/20');
    await expect(page.locator('[data-course-resumed]')).toHaveCount(0);
    await answer(page);
    await goOn(page);
    await page.keyboard.press('Escape');
    await expect(layer(page)).toBeHidden();
    // another lesson (a finished one, from the chapter's list of lessons): from its own first card
    await page.locator('#node-l1').click();
    await page.locator('#ch-tab-lessons').click();
    await page.locator('#ch-lessons .st-row').nth(0).locator('.st-rowbtn').click();
    await expect(page.locator('#pod-overlay [data-action="course"]')).toHaveText(/Újra/u);
    await page.locator('#pod-overlay [data-action="course"]').click();
    await expect(layer(page)).toHaveAttribute('data-course-open', 'P01L01');
    await expect(layer(page)).toHaveAttribute('data-course-kind', 'intro');
    await expect(stage(page).locator('[data-course-word]')).toHaveText('Salut');
    await expect(page.locator('[data-course-resumed]')).toHaveCount(0);
  });

  test('reports a finished lesson once, however often its last button is pressed', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openLesson(page, 3);
    await playThrough(page);
    await page.locator(FINISH).dblclick();
    await expect(page.locator('#done-title')).toHaveText('Lecke kész');
    await page.locator('#pod-overlay .lesson-foot .btn').click();
    await expect(page.locator(XP)).toHaveText('30');
  });
});

test.describe('the pictures', () => {
  test('shows the village’s situations for both words, never one picture for a word throughout', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openLesson(page, 1);
    const shown = new Map<string, Set<string>>();
    let last: string[] = [];
    for (let i = 0; i < 80 && (await kind(page)) !== 'summary'; i++) {
      const k = (await kind(page)) ?? '';
      const now = await pictures(page);
      expect(now.length, `step ${String(i)} (${k}) has a picture`).toBeGreaterThan(0);
      expect(now.every(Boolean)).toBe(true);
      // a step of one picture never shows the picture of the step before it
      if (now.length === 1 && last.length === 1) expect(now[0]).not.toBe(last[0]);
      last = now;
      if (k === 'intro') {
        // a card shows the word's situation large, and two more of its situations beside it
        expect(new Set(now).size).toBe(3);
        const id =
          (await stage(page).locator('[data-term]').first().getAttribute('data-term')) ?? '';
        shown.set(id, new Set([...(shown.get(id) ?? []), ...now]));
      }
      await answer(page);
      await goOn(page);
    }
    const all = new Set<string>();
    for (const names of shown.values()) for (const name of names) all.add(name);
    // the two words never share a picture
    expect(all.size).toBe(6);
  });

  test('never writes the answer into a picture the learner answers from', async ({ page }) => {
    test.setTimeout(120_000);
    await openLesson(page, 1);
    for (let i = 0; i < 80 && (await kind(page)) !== 'summary'; i++) {
      const k = (await kind(page)) ?? '';
      if (['listen-image', 'read-image', 'image-word', 'match', 'dialogue', 'story'].includes(k)) {
        const text = await stage(page)
          .locator('.cl-scene, [data-art]')
          .evaluateAll((all) =>
            all.map(
              (scene) => `${scene.textContent ?? ''} ${scene.getAttribute('aria-label') ?? ''}`,
            ),
          );
        for (const t of text) expect(t, k).not.toMatch(/\b(Salut|Pa)\b/u);
      }
      await answer(page);
      await goOn(page);
    }
  });
});

test.describe('the interface', () => {
  for (const [lang, ask, button, recall] of [
    ['hu', 'Hallgasd meg, és nézd meg a képet!', 'Tovább', 'Emlékszel még?'],
    ['ro', 'Ascultă și privește imaginea!', 'Continuă', 'Îți mai amintești?'],
    ['en', 'Listen and look at the picture.', 'Continue', 'Do you remember?'],
  ] as const) {
    test(`speaks ${lang} around the lesson, and never changes what is taught`, async ({ page }) => {
      await openLesson(page, 3, 2, `&lang=${lang}`);
      await expect(page.locator(BADGE)).toHaveText(recall);
      await playUntil(page, 'intro');
      await expect(layer(page).locator('.q-ask')).toContainText(ask);
      await expect(next(page)).toHaveText(button);
      // the word is Romanian and its meaning Hungarian, whatever the interface speaks
      await expect(stage(page).locator('[data-course-word]')).toHaveText('Bună dimineața');
      await expect(stage(page).locator('[data-course-word]')).toHaveAttribute('lang', 'ro');
      await expect(stage(page).locator('.cl-meaning [lang="hu"]')).toHaveText('Jó reggelt');
    });
  }

  test('is a dialog a keyboard can use: focus goes to the question, then to the way on', async ({
    page,
  }) => {
    await openLesson(page, 1);
    await expect(layer(page)).toHaveAttribute('role', 'dialog');
    await expect(layer(page).locator('.q-ask')).toBeFocused();
    // the map behind takes no input
    await expect(page.locator('.a-app')).toHaveAttribute('inert', '');
    await goOn(page);
    await goOn(page);
    // an option by the keyboard: Tab to it, Enter chooses; then the way on has focus and Enter goes on
    const option = stage(page).locator('[data-option]').first();
    await option.focus();
    await page.keyboard.press('Enter');
    await expect(next(page)).toBeFocused();
    const step = await layer(page).getAttribute('data-course-step');
    await page.keyboard.press('Enter');
    await expect(layer(page)).not.toHaveAttribute('data-course-step', step ?? '');
    await page.keyboard.press('Escape');
    await expect(layer(page)).toBeHidden();
    await expect(page.locator('.a-app')).not.toHaveAttribute('inert', '');
    await expect(page.locator('#step-l1-1')).toBeFocused();
  });

  for (const [n, width, height] of [
    [1, 320, 568],
    [1, 360, 760],
    [1, 390, 844],
    [3, 320, 568],
    // a window wider than a phone shows the phone's screen as a 480 px column in its middle (D-060)
    [2, 768, 1024],
    [3, 1280, 800],
  ] as const) {
    test(`fits lesson ${String(n)} into a ${String(width)} px screen: nothing is cut off, every control is large enough`, async ({
      page,
    }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width, height });
      await openLesson(page, n, n - 1);
      const kinds = Object.keys(VARIED),
        seen = new Set<string>();
      const fits = async (what: string): Promise<void> => {
        // the longest words of the chapter must not push the page sideways
        const over = await layer(page).evaluate((el) => el.scrollWidth - el.clientWidth);
        expect(over, `${what}: horizontal overflow`).toBeLessThanOrEqual(0);
        const small = await layer(page).evaluate((el) =>
          [...el.querySelectorAll<HTMLElement>('button:not([disabled]), input')]
            .filter((b) => b.offsetParent !== null)
            .map((b) => {
              const r = b.getBoundingClientRect();
              return { what: b.className, w: Math.round(r.width), h: Math.round(r.height) };
            })
            .filter((b) => b.w < 44 || b.h < 44),
        );
        expect(small, `${what}: controls under 44 px`).toEqual([]);
        const outside = await layer(page).evaluate((el) =>
          [...el.querySelectorAll<HTMLElement>('button, input, .cl-word, .q-ask, .cl-scene')]
            .filter((b) => b.offsetParent !== null)
            .filter((b) => {
              const r = b.getBoundingClientRect(),
                column = el.getBoundingClientRect();
              return r.left < column.left - 0.5 || r.right > column.right + 0.5;
            })
            .map((b) => b.className),
        );
        expect(outside, `${what}: outside the screen`).toEqual([]);
        // the lesson is the phone's screen: edge to edge on a phone, a 480 px column in the middle of a wider window
        const column = await layer(page).evaluate((el) => {
          const r = el.getBoundingClientRect(),
            page = document.documentElement.clientWidth;
          return { width: Math.round(r.width), left: Math.round(r.left), page };
        });
        expect(column.width, `${what}: the lesson's width`).toBe(Math.min(width, 480));
        expect(
          Math.abs(column.left - (column.page - column.width) / 2),
          `${what}: the lesson's place`,
        ).toBeLessThanOrEqual(1);
        // the way on is always on the screen, never under the exercise or below the fold
        const foot = await layer(page)
          .locator('.cl-foot .btn-primary')
          .evaluate((el) => {
            const r = el.getBoundingClientRect();
            return { top: r.top, bottom: r.bottom, screen: window.innerHeight };
          });
        expect(foot.top, `${what}: the button's top`).toBeGreaterThan(0);
        expect(foot.bottom, `${what}: the button's bottom`).toBeLessThanOrEqual(foot.screen + 0.5);
      };
      for (let i = 0; i < 60 && seen.size < kinds.length; i++) {
        const k = (await kind(page)) ?? '';
        if (k === 'summary') break;
        const first = !seen.has(k);
        seen.add(k);
        if (first) await fits(k);
        await answer(page);
        if (first) await fits(`${k}, answered`);
        await goOn(page);
      }
      expect([...seen].sort()).toEqual([...kinds].sort());
    });
  }

  test('keeps still for a learner who asked for less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(start().replace('&calm', ''));
    await page.locator('#step-l1-1').click();
    await page.locator('#pod-overlay [data-action="course"]').click();
    await expect(layer(page)).toBeVisible();
    // the card's picture is the liveliest of the lesson
    expect(await moving(page)).toEqual([]);
    await goOn(page);
    await goOn(page);
    await answer(page);
    expect(await moving(page)).toEqual([]);
  });

  test('keeps still in calm mode, and moves gently without it', async ({ page }) => {
    await openLesson(page, 1);
    expect(await moving(page)).toEqual([]);
    await page.goto(start().replace('&calm', ''));
    await page.locator('#step-l1-1').click();
    await page.locator('#pod-overlay [data-action="course"]').click();
    await expect(layer(page)).toBeVisible();
    expect((await moving(page)).length).toBeGreaterThan(0);
  });
});
