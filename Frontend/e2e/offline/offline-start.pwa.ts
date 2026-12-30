import {
  expect,
  test,
  type APIRequestContext,
  type BrowserContext,
  type Page,
  type Response,
} from '@playwright/test';
import { greetedToday } from '../fixtures';

// The app opened with no network (D-042), against the production build and the API. One synthetic account, made
// and deleted by the test. The network is cut where it can be cut for the page, the service worker and the API
// requests alike: the server stops answering (e2e/offline/serve-dist.mjs), and in Chromium the browser itself goes
// offline too, as a phone without signal does. (WebKit's offline switch does not reach its service worker.)

const PASSWORD = 'Synthetic-e2e-password1';
const MAP = '/map?world=ro0&noscroll';
const PENDING = 'pod.progress.pending.map.v1';
// The switch of the server under test (serve-dist.mjs, or edge-gate.mjs in front of the edge), at the base URL.
const SWITCH = '/__test/network';

type SavedMap = {
  progress?: { status: Record<string, string> };
  path?: { done: Record<string, number> };
};
const saves = (page: Page, holds: (state: SavedMap) => boolean) =>
  page.waitForResponse((response: Response) => {
    const request = response.request();
    return (
      request.method() === 'PUT' &&
      response.url().endsWith('/api/v1/progress/map') &&
      response.ok() &&
      holds((request.postDataJSON() as { state: SavedMap }).state)
    );
  });
const pending = (page: Page) => page.evaluate((key) => localStorage.getItem(key), PENDING);

type Cut = Readonly<{ context: BrowserContext; request: APIRequestContext; browserName: string }>;
/** Cuts the network, or brings it back and tells the open pages, as a browser does. */
async function network(state: 'off' | 'on', { context, request, browserName }: Cut) {
  if (state === 'on') await request.post(`${SWITCH}?state=on`);
  if (browserName === 'chromium') await context.setOffline(state === 'off');
  if (state === 'off') await request.post(`${SWITCH}?state=off`);
  else
    for (const page of context.pages())
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
}

/** Whether the service worker has taken the page over and holds the app's files. */
async function workerReady(page: Page): Promise<boolean> {
  return page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 20_000)),
    ]);
    if (!registration?.active) return false;
    // Its copy of the app's files is complete once every file of its list is in its cache.
    for (let waited = 0; waited < 20_000; waited += 250) {
      const names = (await caches.keys()).filter((name) => name.includes(':assets:app:cache'));
      const kept = (
        await Promise.all(names.map(async (n) => (await (await caches.open(n)).keys()).length))
      ).reduce((sum, n) => sum + n, 0);
      if (kept >= 10 && navigator.serviceWorker.controller) return true;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    return false;
  });
}

// The server answers again whatever a test left behind.
test.afterEach(async ({ request }) => {
  await request.post(`${SWITCH}?state=on`);
});

test('opens with no network, lets the learner play, and saves the progress when the network is back', async ({
  browser,
  browserName,
  request,
}, testInfo) => {
  // Chapter 1 is finished online first (below), which takes this test past its usual time against a live address.
  test.slow();
  const email = `e2e-offline-${testInfo.project.name}-${String(Date.now())}@pod.test`;
  const context = await browser.newContext();
  // The interface is English until a language is chosen (D-043): this device has Hungarian.
  await context.addInitScript(() => {
    localStorage.setItem('pod.locale.v1', 'hu');
  });
  // The device has greeted its learner today (D-054): the map opens on the map itself.
  await greetedToday(context);
  const page = await context.newPage();

  // Online first: the account, the map and the first chapter started.
  const registered = await page.request.post('/api/v1/auth/register', {
    data: {
      firstName: 'Zsófi',
      lastName: 'Teszt',
      email,
      password: PASSWORD,
      phone: null,
      locale: 'hu',
    },
  });
  expect(registered.status()).toBe(201);
  try {
    await page.goto(MAP);
    await expect(page.locator('#node-l1')).toHaveAttribute('aria-current', 'step');
    const ready = await workerReady(page);
    test.skip(
      !ready,
      'this browser build runs no service worker: the app cannot open offline in it',
    );
    // Chapter 1 is taught by course lessons (D-061), each some twenty answers long. It is finished the short way, on
    // the classic map, where the checkpoint is one lesson of three answers and what is saved is the same; chapter 2,
    // whose lessons have no exercises yet and are marked as done, is the one played with no network.
    await page.goto(`${MAP}&path=classic`);
    await page.locator('#node-l1').click();
    await page.locator('#pod-overlay .sheet-foot .btn-primary').click();
    const main = page.locator('#pod-overlay .lesson-foot .btn');
    const right = page.locator('#pod-overlay .q-feedback.fb-ok');
    for (const word of ['la revedere', 'mulțumesc']) {
      await page.locator(`#pod-overlay .opt[data-v="${word}"]`).click();
      await main.click();
      await expect(right).toBeVisible();
      await main.click();
      await expect(right).toHaveCount(0);
    }
    await page.locator('#type-in').fill('bună ziua');
    await main.click();
    await expect(right).toBeVisible();
    const first = saves(page, ({ progress }) => progress?.status['l1'] === 'done');
    await main.click();
    await first;
    // Back on the map the egg cracks: Podi's evolution plays here, once, and not over the map opened with no network.
    await page.locator('#pod-overlay [data-action="tomap"]').click();
    await expect(page.locator('#evo-title')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#evo-title')).toBeHidden();
    // The learning path again, with the worker in charge, so the lessons pass through it and are kept.
    await page.goto(MAP);
    await expect(page.locator('#node-l2')).toHaveAttribute('aria-current', 'step');
    const started = saves(page, () => true);
    await page.locator('#node-l2').click();
    await page.locator('#pod-overlay [data-action="chstart"]').click();
    await expect(page.locator('#step-l2-1')).toHaveAttribute('aria-current', 'step');
    await started;

    // No network at all, and the app is opened afresh.
    await network('off', { context, request, browserName });
    await page.close();
    const offline = await context.newPage();
    await offline.goto(MAP);
    // The map is there, where the learner left it, and says the progress is kept on the device.
    await expect(offline.locator('#step-l2-1')).toHaveAttribute('aria-current', 'step');
    await expect(offline.locator('.pod-toast')).toHaveText(
      'Nincs internetkapcsolat. A haladásodat ezen az eszközön őrizzük, és elmentjük, amint újra lesz.',
    );
    // The character is called by the name in the map's own document: the device holds nothing else of the account.
    await offline.locator('.a-bottom [data-v="social"]').click();
    await expect(offline.locator('.w-profile-name')).toHaveText('Zsófi');
    await offline.locator('.a-bottom [data-v="learn"]').click();

    // A lesson, played with no network.
    await offline.locator('#step-l2-1').click();
    await offline.locator('#pod-overlay [data-action="stepdone"]').click();
    await expect(offline.locator('#step-l2-2')).toHaveAttribute('aria-current', 'step');
    expect(await pending(offline)).toContain('"l2.1":1');

    // Closed and opened again, still with no network: the lesson played is still done.
    await offline.close();
    const again = await context.newPage();
    await again.goto(MAP);
    await expect(again.locator('#step-l2-2')).toHaveAttribute('aria-current', 'step');

    // The network returns while the page is open: the lesson is saved, the device's unsent copy goes, and the
    // learner is told.
    const sent = saves(again, ({ path }) => path?.done['l2.1'] === 1);
    await network('on', { context, request, browserName });
    await sent;
    await expect.poll(() => pending(again)).toBeNull();
    await expect(again.locator('.pod-toast')).toHaveText(
      'Újra van kapcsolat: a haladásod elmentve a fiókodba.',
    );

    // Another device, with the session and nothing else, finds the lesson done.
    const { cookies } = await context.storageState();
    const other = await browser.newContext({ storageState: { cookies, origins: [] } });
    await greetedToday(other);
    const otherPage = await other.newPage();
    await otherPage.goto(MAP);
    await expect(otherPage.locator('#step-l2-2')).toHaveAttribute('aria-current', 'step');
    await other.close();
  } finally {
    await network('on', { context, request, browserName });
    await context.request.delete('/api/v1/auth/account');
    await context.close();
  }
});

test('does not open for anyone on a device that holds no account, with no network', async ({
  browser,
  browserName,
  request,
}) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('/login');
  const ready = await workerReady(page);
  test.skip(!ready, 'this browser build runs no service worker');
  // Opened once more with the worker in charge, as on any later visit.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
  await network('off', { context, request, browserName });
  await page.goto('/map');
  // The app's files are there, but nobody is signed in on this device: the sign-in page, which needs the network.
  // (WebKit takes some seconds to give up on a server that does not answer.)
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Fmap$/, { timeout: 25_000 });
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
  await context.close();
});
