import { expect, test, type Page } from './fixtures';

// The shell: the document's metadata, the home page (the learning map, D-056), base styles and the 404 page.

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

test('opens the learning map at /, dropping the query string, without overflow', async ({
  page,
}) => {
  await page.goto('/?lang=ro');
  await expect(page).toHaveURL(/\/worlds$/);
  await expect(page).toHaveTitle(
    'POD Design Lab · Concept A · Living Picture-Book Dragon · Opus art direction',
  );
  await expect(page.locator('body')).toHaveClass(/is-worlds/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    'content',
    'width=device-width, initial-scale=1, viewport-fit=cover',
  );
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    '/manifest.webmanifest',
  );
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('applies the tokens and base styles on a page outside the map', async ({ page }) => {
  // The sign-in page, as a visitor sees it.
  await page.route('**/api/v1/auth/me', (route) =>
    route.fulfill({ status: 401, json: { success: false, error: { code: 'UNAUTHORIZED' } } }),
  );
  const errors = collectErrors(page);
  await page.goto('/login');
  await page.locator('form').first().waitFor();
  await expect(page).toHaveTitle('Belépés · POD');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'Temporary engineering interface for POD domain validation',
  );
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#127370');
  const styles = await page.evaluate(() => {
    const html = getComputedStyle(document.documentElement);
    const body = getComputedStyle(document.body);
    return {
      primary: html.getPropertyValue('--color-primary').trim(),
      background: html.backgroundColor,
      color: html.color,
      minWidth: html.minWidth,
      font: body.fontFamily,
      bodyMargin: body.margin,
      overflowX: body.overflowX,
    };
  });
  expect(styles).toEqual({
    primary: '#127370',
    background: 'rgb(251, 248, 243)',
    color: 'rgb(30, 42, 59)',
    minWidth: '320px',
    font: 'Arial, Helvetica, sans-serif',
    bodyMargin: '0px',
    overflowX: 'hidden',
  });
  // The session check answered 401, which the browser reports by itself.
  expect(errors.filter((error) => !error.includes('401'))).toEqual([]);
});

test('serves the web manifest', async ({ request }) => {
  const response = await request.get('/manifest.webmanifest');
  expect(response.ok()).toBe(true);
  // The id is the former start address: an app installed before D-059 stays the same app.
  expect(await response.json()).toMatchObject({
    short_name: 'POD',
    id: '/map',
    start_url: '/worlds',
    lang: 'hu',
  });
});

test('shows the 404 page for unknown paths, the former lesson pages included', async ({ page }) => {
  const errors = collectErrors(page);
  // The development lesson's page is gone (D-056): its addresses are no page of the app.
  for (const path of ['/hu', '/ro']) {
    await page.goto(path);
    await expect(page).toHaveTitle('404: Ez az oldal nem található.');
    await expect(page.getByRole('heading', { level: 1, name: '404' })).toBeVisible();
  }
  await page.goto('/en');
  // In the language chosen on the device (the fixtures choose Hungarian; English without a choice), D-052.
  await expect(page).toHaveTitle('404: Ez az oldal nem található.');
  await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
  await expect(page.getByRole('heading', { level: 1, name: '404' })).toBeVisible();
  await expect(
    page.getByRole('heading', { level: 2, name: 'Ez az oldal nem található.' }),
  ).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  expect(errors).toEqual([]);
});
