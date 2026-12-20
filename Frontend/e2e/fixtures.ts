import { test as base } from '@playwright/test';
import { E2E_MAP_SAVE, E2E_USER } from './account';

/*
 * The browser tests of the app's pages run signed in as the synthetic learner (playwright.config.ts gives them its
 * session cookie, so the API serves them the content). Two kinds of request are answered here instead of by the API:
 *
 * - the session check, so a run asks the API for nothing more than it did before accounts (the API allows 300
 *   requests per 15 minutes, and the map's scenarios alone come close);
 * - the saved progress: the account has saved the map's former starting state (E2E_MAP_SAVE) and nothing else, and
 *   every save is accepted, so each test starts from the same state whatever ran before it, in any order and in
 *   parallel.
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
        return route.fulfill({
          json: { success: true, payload: request.method() === 'GET' ? { state } : {} },
        });
      });
      await use(undefined);
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
export type { Page } from '@playwright/test';
