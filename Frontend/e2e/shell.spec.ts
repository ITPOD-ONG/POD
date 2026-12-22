import { expect, test, type Page } from './fixtures';

// The shell as the former Next.js app served it: metadata, the / → /hu redirect, base styles and the 404 page.

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

test('redirects / to /hu with the former document metadata, without errors or overflow', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await expect(page).toHaveURL(/\/hu$/);
  await expect(page).toHaveTitle('POD development foundation');
  await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    'content',
    'width=device-width, initial-scale=1, viewport-fit=cover',
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'Temporary engineering interface for POD domain validation',
  );
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#127370');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    '/manifest.webmanifest',
  );
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('applies the former tokens and base styles', async ({ page }) => {
  await page.goto('/ro');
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
});

test('serves the web manifest', async ({ request }) => {
  const response = await request.get('/manifest.webmanifest');
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ short_name: 'POD', start_url: '/hu', lang: 'hu' });
});

test('shows the former 404 page for unknown paths and restores the page title on return', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto('/en');
  // In the language chosen on the device (the fixtures choose Hungarian; English without a choice), D-052.
  await expect(page).toHaveTitle('404: Ez az oldal nem található.');
  await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
  await expect(page.getByRole('heading', { level: 1, name: '404' })).toBeVisible();
  await expect(
    page.getByRole('heading', { level: 2, name: 'Ez az oldal nem található.' }),
  ).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.goto('/hu');
  await expect(page).toHaveTitle('POD development foundation');
  expect(errors).toEqual([]);
});
