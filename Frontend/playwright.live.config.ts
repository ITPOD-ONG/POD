import { createHash } from 'node:crypto';
import { defineConfig, devices } from '@playwright/test';

// The offline browser test (D-042) against a deployed address (D-053): the real edge, API and database. It registers
// one synthetic account and deletes it. Nothing is started here.
//
//   POD_LIVE_URL=https://… [POD_PREVIEW_KEY=…] npx playwright test -c playwright.live.config.ts
//
// POD_PREVIEW_KEY is the key of a private preview (../Edge/src/preview.ts): the browser is given the cookie the key
// form would set. Chromium only: it is the engine whose own offline switch reaches the service worker, and a deployed
// address has no test switch to stop answering.
const address = process.env['POD_LIVE_URL'];
if (!address)
  throw new Error('Set POD_LIVE_URL to the address under test, for example the staging preview.');
const live = new URL(address);
const key = process.env['POD_PREVIEW_KEY'];

export default defineConfig({
  testDir: './e2e/offline',
  testMatch: /\.pwa\.ts$/,
  workers: 1,
  forbidOnly: true,
  reporter: 'list',
  use: {
    baseURL: live.origin,
    trace: { mode: 'on-first-retry', screenshots: false },
    ...(key
      ? {
          storageState: {
            cookies: [
              {
                name: 'pod_preview',
                value: createHash('sha256').update(`pod-preview:${key}`).digest('hex'),
                domain: live.hostname,
                path: '/',
                expires: -1,
                httpOnly: true,
                secure: live.protocol === 'https:',
                sameSite: 'Lax' as const,
              },
            ],
            origins: [],
          },
        }
      : {}),
  },
  projects: [
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 5'], viewport: { width: 390, height: 844 } },
    },
  ],
});
