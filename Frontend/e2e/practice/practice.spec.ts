import { PRACTICE_GAME_IDS } from '../../src/app/core/domain/practice/types';
import { practiceCopy } from '../../src/app/features/map/practice/practice.i18n';
import { type Page, chooseMapLanguage, expect, test } from '../fixtures';
import {
  act,
  card,
  feedback,
  layer,
  level,
  next,
  openGame,
  openHub,
  playRound,
  solveRound,
  stage,
} from './play';

// Practice (Phase 9, D-049): the hub of the nine mini games on the map's second tab, each game played as a learner
// plays it, and the proof that playing changes nothing of the map's: no XP, no bridge plank, no saved progress.

const XP = '.a-top .chip-xp b';
// The bridge's plank count, on the header's meter (D-055).
const PLANKS = '.a-top .chip-bridge .g-meter-txt';
const hu = practiceCopy.hu;
const ro = practiceCopy.ro;
const en = practiceCopy.en;

/**
 * Collects what must never happen on a page: an uncaught error or an error on the console. The one expected error is
 * the browser's note of the weather's 503: the fixtures answer every weather request so (D-044), and the map then
 * shows its estimate.
 */
function watch(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.location().url.includes('/api/v1/weather?'))
      errors.push(message.text());
  });
  return errors;
}

/** Counts the saves the page sends (the fixture answers them). */
function saves(page: Page): () => number {
  let count = 0;
  page.on('request', (request) => {
    if (request.method() !== 'GET' && request.url().includes('/api/v1/progress/')) count++;
  });
  return () => count;
}

test('the hub shows nine games and nothing else, in the interface language', async ({ page }) => {
  const errors = watch(page);
  await openHub(page);
  await expect(page.getByRole('heading', { level: 1, name: hu.title })).toBeVisible();
  for (const game of PRACTICE_GAME_IDS) {
    await expect(card(page, game)).toBeEnabled();
    await expect(card(page, game)).toContainText(hu.games[game].name);
  }
  await expect(page.locator('.pg-note')).toHaveText(hu.draft);
  // Practice holds the nine games and, below them, the roleplay scenes' card (D-061); the scripted conversation's
  // card is not offered here.
  await expect(page.locator('[data-action="talk"]')).toHaveCount(0);
  await expect(page.locator('.a-main .talk-card:not(.pg-scenes)')).toHaveCount(0);
  await expect(page.locator('.a-main .pg-scenes [data-action="rphub"]')).toBeVisible();
  // The interface language is chosen in Settings (D-043), and the hub follows it.
  await chooseMapLanguage(page, 'ro');
  await page.locator('.a-bottom [data-action="tab"][data-v="practice"]').click();
  await expect(page.getByRole('heading', { level: 1, name: ro.title })).toBeVisible();
  await expect(card(page, 'pisica')).toContainText(ro.games.pisica.name);
  // English: every card, the note, and the page's language.
  await chooseMapLanguage(page, 'en');
  await page.locator('.a-bottom [data-action="tab"][data-v="practice"]').click();
  await expect(page.getByRole('heading', { level: 1, name: en.title })).toBeVisible();
  for (const game of PRACTICE_GAME_IDS)
    await expect(card(page, game)).toContainText(en.games[game].name);
  await expect(page.locator('.pg-note')).toHaveText(en.draft);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  // The choice is kept for the next visit (a reload stays on the tab, D-059).
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(errors).toEqual([]);
});

for (const width of [320, 360, 390, 412, 768, 1366]) {
  test(`the hub and a game fit a ${String(width)} px window`, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await page.goto('/map?world=ro0&noscroll&calm');
    // By the keyboard: at 320 px the map's "jump to today" pill lies over part of the dock.
    await page.locator('[data-action="tab"][data-v="practice"]:visible').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-practice-card]')).toHaveCount(9);
    // Practice's own content is measured: the map's header is not this feature's to lay out.
    for (const box of await page.locator('[data-practice-card]').all()) {
      const size = await box.boundingBox();
      expect(Math.min(size?.width ?? 0, size?.height ?? 0)).toBeGreaterThanOrEqual(44);
      expect(size?.x ?? -1).toBeGreaterThanOrEqual(0);
      expect((size?.x ?? 0) + (size?.width ?? 0)).toBeLessThanOrEqual(width);
    }
    await card(page, 'piata').click();
    await expect(stage(page)).toBeVisible();
    const spill = await layer(page).evaluate((box) =>
      [box, ...box.querySelectorAll('.lesson-body, .pg-stage')].map(
        (part) => part.scrollWidth - part.clientWidth,
      ),
    );
    expect(spill).toEqual([0, 0, 0]);
    // The layer is the window that is seen, also where the page is wider than it (the map's header at 320 px). In a
    // window wider than a phone it is the column in the window's middle, as the page is (D-060).
    const fit = await layer(page).evaluate((box) => {
      const rect = box.getBoundingClientRect();
      const seen = window.visualViewport;
      const column = document.body.getBoundingClientRect();
      const wide = window.innerWidth > 480;
      return [
        rect.left - (wide ? column.left : 0),
        rect.top,
        rect.width - (wide ? column.width : (seen?.width ?? 0)),
        rect.height - (seen?.height ?? 0),
      ];
    });
    expect(fit).toEqual([0, 0, 0, 0]);
    if (width > 480) expect((await page.locator('body').boundingBox())?.width).toBe(480);
    for (const control of await layer(page).locator('button:visible').all()) {
      const size = await control.boundingBox();
      expect(Math.min(size?.width ?? 0, size?.height ?? 0)).toBeGreaterThanOrEqual(44);
    }
  });
}

for (const game of PRACTICE_GAME_IDS) {
  test(`${game}: opens from its card, is solved, goes on and returns to the hub`, async ({
    page,
  }) => {
    const errors = watch(page);
    await openGame(page, game);
    await expect(page).toHaveURL(new RegExp(`[?&]practice=${game}(&|$)`));
    await expect(page.getByRole('dialog', { name: hu.games[game].name })).toBeVisible();
    await expect(layer(page).locator('.lesson-count')).toHaveText('1 / 10');
    await expect(layer(page).getByRole('heading', { level: 1 })).toBeFocused();
    await solveRound(page, game);
    await expect(feedback(page)).toHaveText(hu.solved);
    await expect(next(page)).toBeFocused();
    await next(page).click();
    await expect(layer(page).locator('.lesson-count')).toHaveText('2 / 10');
    await expect(stage(page)).toHaveAttribute('data-practice-phase', 'playing');
    await expect(layer(page).getByRole('heading', { level: 1 })).toBeFocused();
    await layer(page).locator('[data-action="practice-close"]').click();
    await expect(layer(page)).toBeHidden();
    await expect(page).not.toHaveURL(/practice=/);
    await expect(card(page, game)).toBeFocused();
    expect(errors).toEqual([]);
  });
}

test('a wrong answer is explained, changes nothing else, and the right one still solves the round', async ({
  page,
}) => {
  await openGame(page, 'pisica');
  const said = await stage(page).locator('[data-practice-prompt]').innerText();
  const wrong = said.includes('sub masă') ? 'on' : 'under';
  await act(page, () => stage(page).locator(`[data-practice-value="${wrong}"]`).click());
  await expect(feedback(page)).toHaveText(hu.feedback['pisica.mistake.place']);
  await expect(feedback(page)).toHaveAttribute('role', 'status');
  await expect(stage(page).locator(`[data-practice-value="${wrong}"]`)).toHaveClass(/is-wrong/);
  await expect(stage(page)).toHaveAttribute('data-practice-phase', 'playing');
  await expect(layer(page).locator('.lesson-count')).toHaveText('1 / 10');
  await solveRound(page, 'pisica');
  await expect(feedback(page)).toHaveText(hu.solved);
});

test('the browser Back button and Escape leave a game; an address with a game in it opens the hub', async ({
  page,
}) => {
  await openGame(page, 'fire');
  await page.goBack();
  await expect(layer(page)).toBeHidden();
  await expect(card(page, 'fire')).toBeFocused();
  await expect(page.locator('.a-bottom [data-v="practice"]')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await card(page, 'mesaj').click();
  await expect(stage(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(layer(page)).toBeHidden();
  await expect(card(page, 'mesaj')).toBeFocused();
  // A game is never entered by its address: it starts from the hub, and a stale address is cleaned.
  await page.goto('/map?world=ro0&noscroll&calm&practice=pisica');
  await page.locator('.w-world').waitFor();
  await expect(page).not.toHaveURL(/practice=/);
  await expect(layer(page)).toHaveCount(0);
});

test('a game is played from the keyboard alone', async ({ page }) => {
  await openHub(page);
  await card(page, 'traseu').focus();
  await page.keyboard.press('Enter');
  await expect(layer(page).getByRole('heading', { level: 1 })).toBeFocused();
  for (let guard = 0; guard < 12; guard++) {
    if ((await stage(page).getAttribute('data-practice-phase')) === 'solved') break;
    const step = await stage(page)
      .locator('[aria-current="step"]')
      .getAttribute('data-practice-step');
    await stage(page)
      .locator(`.pad [data-practice-value="${step ?? ''}"]`)
      .focus();
    await act(page, () => page.keyboard.press('Enter'));
  }
  await expect(next(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(layer(page).locator('.lesson-count')).toHaveText('2 / 10');
  await expect(layer(page).getByRole('heading', { level: 1 })).toBeFocused();
  // Nothing behind the game can be reached while it is open.
  await expect(page.locator('.a-app')).toHaveAttribute('inert', '');
  await page.keyboard.press('Escape');
  await expect(card(page, 'traseu')).toBeFocused();
  await expect(page.locator('.a-app')).not.toHaveAttribute('inert');
});

test('the interface language changes the instructions, never what is practised', async ({
  page,
}) => {
  await openGame(page, 'pisica');
  await expect(layer(page).getByRole('heading', { level: 1 })).toHaveText(hu.games.pisica.ask);
  const prompt = stage(page).locator('[data-practice-prompt]');
  await expect(prompt).toHaveAttribute('lang', 'ro');
  await expect(prompt).toContainText('Pisica este');
  await expect(stage(page).locator('[data-practice-value="under"]')).toHaveAttribute(
    'aria-label',
    'A macska az asztal alatt van.',
  );
  await page.keyboard.press('Escape');
  await chooseMapLanguage(page, 'ro');
  await page.locator('.a-bottom [data-action="tab"][data-v="practice"]').click();
  await card(page, 'pisica').click();
  await expect(layer(page).getByRole('heading', { level: 1 })).toHaveText(ro.games.pisica.ask);
  await expect(prompt).toHaveAttribute('lang', 'ro');
  await expect(prompt).toContainText('Pisica este');
  // The drawings are named in the interface's language (D-052); the sentence to learn stays Romanian.
  await expect(stage(page).locator('[data-practice-value="under"]')).toHaveAttribute(
    'aria-label',
    ro.pictures.cat.under,
  );
  // English is an interface language, not a course: the exercise stays Romanian, the drawings are named in English.
  await page.keyboard.press('Escape');
  await chooseMapLanguage(page, 'en');
  await page.locator('.a-bottom [data-action="tab"][data-v="practice"]').click();
  await card(page, 'pisica').click();
  await expect(layer(page).getByRole('heading', { level: 1 })).toHaveText(en.games.pisica.ask);
  await expect(prompt).toHaveAttribute('lang', 'ro');
  await expect(prompt).toContainText('Pisica este');
  await expect(stage(page).locator('[data-practice-value="under"]')).toHaveAttribute(
    'aria-label',
    en.pictures.cat.under,
  );
});

test('the level rises by itself after clean rounds and a mistaken round comes back', async ({
  page,
}) => {
  await openGame(page, 'traseu');
  for (let round = 1; round <= 4; round++) {
    await expect(level(page)).toHaveText('1. szint');
    await playRound(page, 'traseu');
  }
  await expect(level(page)).toHaveText('2. szint');
  // A round with a mistake is served again two rounds later, marked as a repetition.
  const missed = await stage(page).getAttribute('data-practice-round');
  const step = await stage(page)
    .locator('[aria-current="step"]')
    .getAttribute('data-practice-step');
  const other = step === 'up' || step === 'down' ? 'left' : 'up';
  await act(page, () => stage(page).locator(`.pad [data-practice-value="${other}"]`).click());
  await expect(feedback(page)).toHaveClass(/pg-retry/);
  await playRound(page, 'traseu');
  await playRound(page, 'traseu');
  await playRound(page, 'traseu');
  await expect(stage(page)).toHaveAttribute('data-practice-round', `${missed ?? ''}_again`);
  await expect(page.locator('[data-practice-review]')).toHaveText(hu.again);
});

test('ten rounds end in a neutral summary; practice gives no XP and saves nothing', async ({
  page,
}) => {
  const errors = watch(page);
  const saved = saves(page);
  await openHub(page);
  const xp = await page.locator(XP).innerText();
  const planks = (await page.locator(PLANKS).textContent()) ?? '';
  expect(planks).toMatch(/^\d+\/12$/);
  const before = saved();
  await card(page, 'fire').click();
  for (let round = 1; round <= 10; round++) {
    await expect(layer(page).locator('.lesson-count')).toHaveText(`${String(round)} / 10`);
    await playRound(page, 'fire');
  }
  const summary = page.locator('[data-practice-summary]');
  await expect(summary.getByRole('heading', { level: 1 })).toHaveText(hu.summaryTitle);
  await expect(summary.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(summary).toContainText('Megoldott körök: 10');
  await expect(summary).toContainText('Elsőre sikerült: 10');
  await expect(summary.locator('[data-practice-note]')).toHaveText(hu.summaryNote);
  await expect(summary).not.toContainText(/\+\s*\d+\s*XP/);
  // Ten more rounds of the same game, at the level reached.
  await layer(page).locator('[data-action="practice-more"]').click();
  await expect(layer(page).locator('.lesson-count')).toHaveText('1 / 10');
  await expect(level(page)).not.toHaveText('1. szint');
  await playRound(page, 'fire');
  await layer(page).locator('[data-action="practice-close"]').click();
  await expect(card(page, 'fire')).toBeFocused();
  // The map's XP and bridge show what they showed, and not one save was sent while practising…
  await expect(page.locator(XP)).toHaveText(xp);
  expect(await page.locator(PLANKS).textContent()).toBe(planks);
  expect(saved()).toBe(before);
  // …while the same page does save when the map's own state changes (the counter is not blind).
  await page.locator('.a-bottom [data-action="tab"][data-v="profile"]').click();
  // The character's look is chosen in the studio the Profile tab's card opens.
  await page.locator('#studio-open-2').click();
  await page.locator('#pod-overlay [data-action="av"][data-k="hair"][data-v="braids"]').click();
  await expect.poll(saved).toBe(before + 1);
  expect(errors).toEqual([]);
});

test('Radio Podi says that it has no recordings and offers the words as text', async ({ page }) => {
  await openGame(page, 'radio');
  await expect(stage(page).locator('[data-practice-no-recording]')).toHaveText(hu.noRecording);
  const toggle = stage(page).locator('[data-action="practice-transcript"]');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(stage(page).locator('[data-practice-prompt]')).toHaveCount(0);
  await act(page, () => toggle.click());
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toHaveText(hu.hideText);
  await expect(stage(page).locator('[data-practice-prompt]')).toHaveAttribute('lang', 'ro');
  await expect(stage(page).locator('[data-practice-word]').first()).toBeVisible();
});

test('Codul secret keeps POD’s answer rule: diacritics count, and the written form is shown only after a try', async ({
  page,
}) => {
  await openGame(page, 'scris');
  const field = stage(page).locator('[data-practice-input]');
  await expect(stage(page).locator('[data-action="practice-reveal"]')).toHaveCount(0);
  await act(page, () => stage(page).locator('[data-action="practice-check"]').click());
  await expect(feedback(page)).toHaveText(hu.feedback['scris.none.empty']);
  await field.fill('xyz');
  await act(page, () => page.keyboard.press('Enter'));
  await expect(feedback(page)).toHaveClass(/pg-retry/);
  await act(page, () => stage(page).locator('[data-action="practice-reveal"]').click());
  const shown = stage(page).locator('[data-practice-revealed] [lang="ro"]');
  const word = (await shown.innerText()).trim();
  const bare = word.normalize('NFD').replace(/\p{M}/gu, '');
  if (bare !== word) {
    // Typed without its diacritics the word is not accepted: the learner is told what to look at.
    await field.fill(bare);
    await act(page, () => page.keyboard.press('Enter'));
    await expect(feedback(page)).toHaveText(hu.feedback['scris.mistake.diacritics']);
  }
  await field.fill(` ${word.toLocaleUpperCase('ro')}. `);
  await act(page, () => page.keyboard.press('Enter'));
  await expect(feedback(page)).toHaveClass(/pg-ok/);
});

test('a game is fully usable with motion left on', async ({ page }) => {
  await page.goto('/map?world=ro0&noscroll');
  await page.locator('.a-bottom [data-action="tab"][data-v="practice"]').click();
  await card(page, 'culori').click();
  await expect(stage(page)).toBeVisible();
  await solveRound(page, 'culori');
  await expect(next(page)).toBeFocused();
});
