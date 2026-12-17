import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The first three tests are the former tests/e2e/development-flow.spec.ts, unchanged apart from formatting. The
// rest pin behaviour measured on the former app (a locale switch restarts the lesson, keyboard play) and the
// new failure state of the lesson request.

const loadSavedProgress = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem('pod.progress.v1') ?? 'null') as Record<string, never>,
  );

async function answerIllustrativeLesson(page: Page) {
  await page.getByRole('button', { name: 'Mintalecke indítása' }).click();
  await page.getByLabel('Jó napot').check();
  await page.getByRole('button', { name: 'Válasz ellenőrzése' }).click();
  await page.getByRole('button', { name: 'Következő feladat' }).click();
  await page.getByRole('textbox').fill('Bună ziua!');
  await page.getByRole('button', { name: 'Válasz ellenőrzése' }).click();
}

test('completes, persists and resets the illustrative lesson', async ({ page }) => {
  await page.goto('/hu');
  await expect(page.getByRole('heading', { name: 'POD alkalmazásalap' })).toBeVisible();
  await expect(page.getByText(/Szemléltető tartalom/)).toBeVisible();

  await page.getByRole('button', { name: 'Mintalecke indítása' }).click();
  await page.getByLabel('Viszontlátásra').check();
  await page.getByRole('button', { name: 'Válasz ellenőrzése' }).click();
  await expect(page.getByRole('status')).toHaveText('Próbáld meg még egyszer.');
  await page.getByLabel('Jó napot').check();
  await page.getByRole('button', { name: 'Válasz ellenőrzése' }).click();
  await page.getByRole('button', { name: 'Következő feladat' }).click();
  await page.getByRole('textbox').fill('Bună ziua!');
  await page.getByRole('button', { name: 'Válasz ellenőrzése' }).click();
  await page.getByRole('button', { name: 'Következő feladat' }).click();
  await expect(page.getByTestId('xp-value')).toHaveText('100');

  await page.reload();
  await expect(page.getByTestId('xp-value')).toHaveText('100');
  const saved = await loadSavedProgress(page);
  expect(saved).toMatchObject({
    schemaVersion: 3,
    companions: {
      ro_zero: {
        stage: 'cracked_egg',
        milestones: [{ stage: 'cracked_egg', ceremony: 'pending' }],
      },
    },
    educational: {
      attempts: [{ score: 0 }, { score: 1 }, { score: 1 }],
      vocabulary: { example_vocab_buna_ziua_001: { mistakes: 1 } },
    },
  });
  expect((saved['educational'] as { attempts: object[] }).attempts[2]).not.toHaveProperty('answer');
  await page.getByRole('button', { name: 'Fejlesztői profil törlése' }).click();
  await expect(page.getByTestId('xp-value')).toHaveText('0');
  expect((await loadSavedProgress(page))['educational']).toEqual({
    attempts: [],
    vocabulary: {},
    completions: [],
  });
  expect(
    ((await loadSavedProgress(page))['companions'] as Record<string, unknown>)['ro_zero'],
  ).toEqual({ stage: 'intact_egg', milestones: [] });
});

test('replaying a lesson from another open page preserves one award and the same region count', async ({
  page,
  context,
}) => {
  const replayPage = await context.newPage();
  await Promise.all([page.goto('/hu'), replayPage.goto('/hu')]);
  await answerIllustrativeLesson(page);
  await answerIllustrativeLesson(replayPage);
  const finish = (target: Page) =>
    target.getByRole('button', { name: 'Következő feladat' }).click();
  await Promise.all([finish(page), finish(replayPage)]);
  await Promise.all(
    [page, replayPage].map((target) =>
      expect(target.getByRole('heading', { name: 'A mintalecke kész.' })).toBeVisible(),
    ),
  );
  await page.reload();
  await expect(page.getByTestId('xp-value')).toHaveText('100');
  await expect(
    page.getByRole('article').filter({ hasText: 'Feloldott régiók' }).locator('strong'),
  ).toHaveText('2');
  expect(
    await page.evaluate(
      () =>
        (
          JSON.parse(localStorage.getItem('pod.progress.v1') ?? 'null') as {
            companions: { ro_zero: { milestones: unknown } };
          } | null
        )?.companions.ro_zero.milestones,
    ),
  ).toEqual([{ stage: 'cracked_egg', ceremony: 'pending' }]);
});

test('has no automatically detectable serious accessibility violations', async ({ page }) => {
  await page.goto('/ro');
  await expect(page.getByRole('button', { name: 'Pornește lecția demonstrativă' })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(
    results.violations.filter((violation) =>
      ['serious', 'critical'].includes(violation.impact ?? ''),
    ),
  ).toEqual([]);
});

test('switching language restarts the lesson and keeps the saved progress, as before', async ({
  page,
}) => {
  await page.goto('/hu');
  await page.getByRole('button', { name: 'Mintalecke indítása' }).click();
  await page.getByLabel('Jó napot').check();
  await page.getByRole('button', { name: 'Válasz ellenőrzése' }).click();
  await page.getByRole('link', { name: 'RO' }).click();
  await expect(page).toHaveURL(/\/ro$/);
  await expect(page.getByRole('heading', { name: 'Fundația aplicației POD' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pornește lecția demonstrativă' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'RO' })).toHaveAttribute('aria-current', 'page');
  expect((await loadSavedProgress(page))['educational']).toMatchObject({
    attempts: [{ score: 1 }],
  });
});

test('plays the lesson with the keyboard alone', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit does not move focus to buttons with Tab by default');
  await page.goto('/hu');
  const start = page.getByRole('button', { name: 'Mintalecke indítása' });
  await expect(start).toBeVisible();
  await start.focus();
  await page.keyboard.press('Enter');
  const firstChoice = page.getByLabel('Jó napot');
  await expect(firstChoice).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(firstChoice).toBeFocused();
  await page.keyboard.press('Space');
  await expect(firstChoice).toBeChecked();
  // Angular enables the button on the next frame (React did it within the key event); wait as a person would.
  await expect(page.getByRole('button', { name: 'Válasz ellenőrzése' })).toBeEnabled();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Válasz ellenőrzése' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('Helyes');
  // As in the former app, the button is disabled while the answer is saved, so it loses focus; the next Tab
  // lands on the reset button, and Shift+Tab returns to "next".
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Fejlesztői profil törlése' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Következő feladat' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('exercise-2')).toBeVisible();
});

test('says when the lesson cannot be loaded and recovers on retry', async ({ page }) => {
  let fail = true;
  await page.route('**/api/v1/development-lesson', (route) =>
    fail ? route.abort() : route.continue(),
  );
  await page.goto('/hu');
  await expect(
    page.getByRole('alert').filter({ hasText: 'A lecke nem tölthető be.' }),
  ).toBeVisible();
  fail = false;
  await page.getByRole('button', { name: 'Próbáld újra' }).click();
  await expect(page.getByRole('button', { name: 'Mintalecke indítása' })).toBeVisible();
});
