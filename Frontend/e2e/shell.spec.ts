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

test('shows Podi on a loading screen while the application starts, and nothing between it and the map (D-071)', async ({
  page,
}) => {
  // The server is slow to say who is signed in, and slower still with the map's lessons.
  let answerSession = (): void => undefined;
  let answerLessons = (): void => undefined;
  const session = new Promise<void>((resolve) => (answerSession = resolve));
  const lessons = new Promise<void>((resolve) => (answerLessons = resolve));
  await page.route('**/api/v1/auth/me', async (route) => {
    await session;
    await route.continue();
  });
  await page.route('**/api/v1/map/lessons', async (route) => {
    await lessons;
    await route.continue();
  });
  // What was on the screen each time the page changed: the loading screen, the map, or neither.
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { podSeen: seen });
    // A loading screen that has begun to leave is fading out over the page: it no longer counts.
    const leaving = new WeakSet<Element>();
    const look = (): void => {
      const screen = document.querySelector('pod-start-screen');
      if (screen?.classList.contains('is-leaving')) leaving.add(screen);
      const now =
        screen && !leaving.has(screen)
          ? 'loading'
          : document.querySelector('pod-worlds-screen')
            ? 'map'
            : document.querySelector('pod-root')?.childElementCount
              ? 'nothing'
              : 'before';
      if (seen.at(-1) !== now) seen.push(now);
    };
    new MutationObserver(look).observe(document, {
      childList: true,
      subtree: true,
      attributes: true,
    });
  });
  // The language is the one last chosen on this device.
  await page.addInitScript(() => {
    localStorage.setItem('pod.locale.v1', 'ro');
  });
  await page.goto('/worlds');
  const screen = page.locator('pod-start-screen');
  await expect(screen).toBeVisible();
  await expect(screen.getByRole('status')).toHaveText('Se încarcă…');
  await expect(screen.locator('svg.dragon')).toBeVisible();
  await expect(page.locator('.app-skeleton')).toHaveCount(0);
  // It fills the screen, in the application's cream, with Podi in the middle.
  const box = await screen.boundingBox();
  const viewport = page.viewportSize();
  expect([box?.x, box?.y, box?.width, box?.height]).toEqual([
    0,
    0,
    viewport?.width,
    viewport?.height,
  ]);
  await expect(screen).toHaveCSS('background-color', 'rgb(251, 248, 243)');
  const podi = await screen.locator('svg.dragon').boundingBox();
  expect(
    Math.abs((podi?.x ?? 0) + (podi?.width ?? 0) / 2 - (viewport?.width ?? 0) / 2),
  ).toBeLessThan(2);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);

  // The session is known: the map's code and lessons load under the same screen.
  answerSession();
  await expect(page.locator('pod-root .sr-only[role="status"]')).toBeAttached();
  await expect(screen).toBeVisible();
  answerLessons();
  await expect(page.locator('pod-worlds-screen')).toBeVisible();
  await expect(screen).toHaveCount(0);
  const seen = await page.evaluate(() => (window as unknown as { podSeen: string[] }).podSeen);
  expect(
    seen.filter((state) => state !== 'before'),
    seen.join(' > '),
  ).toEqual(['loading', 'map']);
});

test('the loading screen stands still for a learner who asked for less motion (D-071)', async ({
  page,
}) => {
  let answer = (): void => undefined;
  const session = new Promise<void>((resolve) => (answer = resolve));
  await page.route('**/api/v1/auth/me', async (route) => {
    await session;
    await route.continue();
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/worlds');
  const screen = page.locator('pod-start-screen');
  await expect(screen).toHaveClass(/is-still/);
  for (const part of [
    '.pod-start-art',
    '.pod-start-shadow',
    '.pod-start-dots i:first-child',
    '.d-eyes',
  ])
    await expect(screen.locator(part).first()).toHaveCSS('animation-name', 'none');
  answer();
  await expect(page.locator('pod-worlds-screen')).toBeVisible();
  await expect(screen).toHaveCount(0);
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
      // The engines write the list differently (WebKit leaves a name's quotation marks out): compared without them.
      font: body.fontFamily.replaceAll('"', ''),
      bodyMargin: body.margin,
      overflowX: body.overflowX,
    };
  });
  expect(styles).toEqual({
    primary: '#127370',
    background: 'rgb(251, 248, 243)',
    color: 'rgb(30, 42, 59)',
    minWidth: '320px',
    // The app's one typeface (D-074), then the device's own until it has loaded.
    font: 'POD Baloo, Baloo 2, ui-rounded, Segoe UI, system-ui, sans-serif',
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
  // In the look of the rest of the app (D-074): the warm ground, and a button that leads back into it.
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(251, 248, 243)');
  const home = page.getByRole('link', { name: 'Vissza a kezdőlapra' });
  const box = await home.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await home.click();
  await expect(page).toHaveURL(/\/worlds$/);
  expect(errors).toEqual([]);
});
