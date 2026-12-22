import { test as base, type Page } from '@playwright/test';
import { E2E_MAP_SAVE, E2E_USER } from './account';

/*
 * The browser tests of the app's pages run signed in as the synthetic learner (playwright.config.ts gives them its
 * session cookie, so the API serves them the content). Two kinds of request are answered here instead of by the API:
 *
 * - the session check, so a run asks the API for nothing more than it did before accounts (the API allows 300
 *   requests per 15 minutes, and the map's scenarios alone come close);
 * - the saved progress: the account has saved the map's former starting state (E2E_MAP_SAVE) and nothing else, and
 *   every save is accepted, so each test starts from the same state whatever ran before it, in any order and in
 *   parallel. A document that was saved is at revision 1, one that was not at 0, and a save answers with the
 *   revision after the one it was based on, as the API does (D-040);
 * - the real weather (D-044), which the API would read from the weather source: it is "not available", so the map
 *   shows its estimate of the weather, the same on every run, and no test depends on the sky or on another
 *   company's server. A test of the real weather answers it itself (map/map-weather.spec.ts).
 *
 * The device has Hungarian chosen as the interface's language (it is English until one is chosen), the language the
 * map's reference snapshots were captured in; ?lang= in an address still decides that visit.
 *
 * The real session check, saving and reading back are tested in auth.spec.ts, against the API.
 */
export const test = base.extend<{ signedIn: undefined }>({
  signedIn: [
    // On the context, so a second page a test opens is answered too.
    async ({ context }, use) => {
      await context.route('**/api/v1/auth/me', (route) =>
        route.fulfill({ json: { success: true, payload: { user: E2E_USER } } }),
      );
      await context.route('**/api/v1/progress/*', (route) => {
        const request = route.request();
        const state = request.url().endsWith('/progress/map') ? E2E_MAP_SAVE : null;
        if (request.method() === 'GET')
          return route.fulfill({
            json: { success: true, payload: { state, revision: state ? 1 : 0 } },
          });
        const { baseRevision } = request.postDataJSON() as { baseRevision: number };
        return route.fulfill({ json: { success: true, payload: { revision: baseRevision + 1 } } });
      });
      await context.route('**/api/v1/weather?*', (route) =>
        route.fulfill({
          status: 503,
          json: { success: false, message: 'The weather is not available' },
        }),
      );
      await context.addInitScript(() => {
        if (!localStorage.getItem('pod.locale.v1')) localStorage.setItem('pod.locale.v1', 'hu');
      });
      await use(undefined);
    },
    { auto: true },
  ],
});

/** Opens the map's settings sheet from the gear: the header's on mobile, the side rail's on desktop (D-047). */
export async function openMapSettings(page: Page): Promise<void> {
  await page.locator('#sound-btn:visible, #sound-btn-d:visible').first().click();
  await page.locator('#audio-title').waitFor();
}

/** Closes the sheet or dialog the map shows, with its close button. */
export async function closeMapSheet(page: Page): Promise<void> {
  await page.locator('#pod-overlay .icon-btn[data-action="close"]').click();
  await page.locator('#pod-overlay').waitFor({ state: 'hidden' });
}

/** Chooses the map's language where the learner does, in the settings sheet, and closes the sheet. */
export async function chooseMapLanguage(page: Page, locale: 'en' | 'ro' | 'hu'): Promise<void> {
  await openMapSettings(page);
  await page.locator('#language-button').click();
  await page.locator(`[data-locale="${locale}"]`).click();
  await closeMapSheet(page);
}

export { expect } from '@playwright/test';
export type { Page } from '@playwright/test';
