import { expect, test, type Page } from '../fixtures';

// The map's addresses (D-059): the world selection and each tab of a world have their own, which a reload, the
// browser's Back and Forward and a shared link follow. What opens over the map has none.

const tab = (page: Page, key: string) =>
  page.locator(`.a-bottom [data-action="tab"][data-v="${key}"]`);
const at = (page: Page, address: string) =>
  expect(page).toHaveURL((url) => url.pathname + url.search === address);

const TABS = [
  ['learn', '/ro-zero/learn'],
  ['practice', '/ro-zero/practice'],
  ['opps', '/ro-zero/opportunities'],
  ['social', '/ro-zero/social'],
] as const;

test('gives the world selection and every tab an address, which Back and Forward follow', async ({
  page,
}) => {
  await page.goto('/');
  await at(page, '/worlds');
  await page.getByRole('button', { name: 'Folytatás' }).click();
  await at(page, '/ro-zero/learn');
  await expect(tab(page, 'learn')).toHaveAttribute('aria-current', 'page');
  for (const [key, address] of TABS.slice(1)) {
    await tab(page, key).click();
    await at(page, address);
  }
  for (const [key, address] of TABS.slice(0, 3).toReversed()) {
    await page.goBack();
    await at(page, address);
    await expect(tab(page, key)).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('main')).toBeFocused();
  }
  await page.goBack();
  await at(page, '/worlds');
  await expect(page.locator('.w-worlds-h')).toBeFocused();
  await expect(page.locator('body')).toHaveClass(/is-worlds/);
  await page.goForward();
  await at(page, '/ro-zero/learn');
  await expect(page.locator('.w-world .cp-plate').first()).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/is-worlds/);
});

for (const [key, address] of TABS)
  test(`opens ${address} from a link and keeps it over a reload`, async ({ page }) => {
    await page.goto(`${address}?done=3`);
    await expect(tab(page, key)).toHaveAttribute('aria-current', 'page');
    await page.reload();
    await at(page, `${address}?done=3`);
    await expect(tab(page, key)).toHaveAttribute('aria-current', 'page');
  });

test('leads the address the Social tab had as the Profile tab to the new one (D-072)', async ({
  page,
}) => {
  await page.goto('/ro-zero/profile?done=3');
  await at(page, '/ro-zero/social?done=3');
  await expect(tab(page, 'social')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.w-profile-char')).toBeVisible();
});

test('closes an open sheet when Back leads to another tab, and frees the page', async ({
  page,
}) => {
  await page.goto('/ro-zero/social?done=3&path=classic');
  await tab(page, 'learn').click();
  await page.locator('#node-l4').click();
  // The overlay's own box has no size: whether it is open is its "hidden" attribute.
  await expect(page.locator('#pod-overlay')).not.toHaveAttribute('hidden');
  await page.goBack();
  await at(page, '/ro-zero/social?done=3&path=classic');
  await expect(page.locator('#pod-overlay')).toHaveAttribute('hidden');
  await expect(tab(page, 'social')).toHaveAttribute('aria-current', 'page');
  await tab(page, 'practice').click();
  await expect(tab(page, 'practice')).toHaveAttribute('aria-current', 'page');
});

test('leaves a practice game with Back, then the tab', async ({ page }) => {
  await page.goto('/ro-zero/learn?noscroll&calm');
  await tab(page, 'practice').click();
  await page.locator('[data-practice-card="pisica"]').click();
  await expect(page).toHaveURL(/\/ro-zero\/practice\?.*practice=pisica/);
  await page.goBack();
  await expect(page).toHaveURL(/\/ro-zero\/practice\?(?!.*practice=)/);
  await expect(page.locator('[data-practice-card]')).toHaveCount(9);
  await page.goBack();
  await expect(page).toHaveURL(/\/ro-zero\/learn/);
  await expect(tab(page, 'learn')).toHaveAttribute('aria-current', 'page');
});

test('leads the former addresses to the new ones', async ({ page }) => {
  await page.goto('/map');
  await at(page, '/worlds');
  await page.goto('/map?world=ro0&done=3');
  await at(page, '/ro-zero/learn?done=3');
  await page.goto('/ro-zero');
  await at(page, '/ro-zero/learn');
});

test('shows the 404 page for a world or a tab that does not exist', async ({ page }) => {
  for (const address of ['/ro-zero/shop', '/school/learn', '/map/extra']) {
    await page.goto(address);
    await expect(page.getByRole('heading', { level: 1, name: '404' })).toBeVisible();
  }
});
