import { expect, test } from '@playwright/test';

// The map's behaviour around the markup: document state, keyboard use, saved settings and the API states.

test('opens on the world selection with the prototype page metadata', async ({ page }) => {
  await page.goto('/map');
  await expect(page).toHaveTitle(
    'POD Design Lab · Concept A · Living Picture-Book Dragon · Opus art direction',
  );
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0B4F4A');
  await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
  await expect(page.locator('body')).toHaveClass(/is-worlds/);
  await expect(page.getByRole('heading', { level: 1, name: 'Válassz világot' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('leaves no trace on the other pages', async ({ page }) => {
  await page.goto('/map?world=ro0');
  await page.locator('.w-world').waitFor();
  await page.goto('/hu');
  await page.getByRole('button', { name: 'Mintalecke indítása' }).waitFor();
  await expect(page).toHaveTitle('POD development foundation');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#127370');
  await expect(page.locator('link[href="map.css"]')).toHaveCount(0);
});

test('works from the keyboard: enter a world, change tabs, go back', async ({ page }) => {
  await page.goto('/map');
  const enter = page.getByRole('button', { name: 'Folytatás' });
  await enter.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#worlds-open')).toBeFocused();
  const practice = page.locator('.a-bottom [data-v="practice"]');
  await practice.focus();
  await page.keyboard.press('Enter');
  await expect(practice).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('main')).toBeFocused();
  await expect(page.getByRole('heading', { level: 1, name: 'Ismétlésre vár' })).toBeVisible();
  await page.locator('#worlds-open').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.w-worlds-h')).toBeFocused();
});

test('switches the language from the header and tells a Design Lab frame', async ({ page }) => {
  await page.goto('/map?world=ro0');
  await page.locator('.a-top [data-action="lang"][data-v="ro"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ro');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Drumul tău spre tabără' }),
  ).toBeVisible();
});

test('remembers calm mode on this device under the prototype key', async ({ page }) => {
  await page.goto('/map?world=ro0');
  await page.locator('.a-bottom [data-v="profile"]').click();
  await page.getByRole('switch').click();
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.pod-toast')).toHaveText('Nyugodt mód: ON');
  expect(await page.evaluate(() => localStorage.getItem('pod.book-dragon.motion'))).toBe('calm');
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/is-calm/);
});

test('explains a still map under a reduced-motion request and turns animations on', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/map?world=ro0');
  const note = page.getByRole('note');
  await expect(note).toBeVisible();
  await note.getByRole('button').click();
  await expect(note).toHaveCount(0);
  await expect(page.locator('html')).toHaveClass(/pod-motion/);
  expect(await page.evaluate(() => localStorage.getItem('pod.book-dragon.motion'))).toBe('on');
});

test('says when the map cannot be loaded and loads it on retry', async ({ page }) => {
  let fail = true;
  await page.route('**/api/v1/map/lessons', (route) =>
    fail
      ? route.fulfill({ status: 503, json: { success: false, message: 'down' } })
      : route.fallback(),
  );
  await page.goto('/map');
  await expect(page.locator('main [role="alert"]')).toContainText('A térkép nem tölthető be.');
  fail = false;
  await page.getByRole('button', { name: 'Próbáld újra' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Válassz világot' })).toBeVisible();
});
