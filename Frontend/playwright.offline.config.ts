import { defineConfig, devices } from '@playwright/test';

// The offline browser test (D-042): the app opened with no network. It runs against the production build, the only
// one with the service worker, served by e2e/offline/serve-dist.mjs, and against the API (no request is answered by
// the test). Kept apart from playwright.config.ts, whose tests run on the dev server:
//
//   npm run build && npx playwright test -c playwright.offline.config.ts
export default defineConfig({
  testDir: './e2e/offline',
  testMatch: /\.pwa\.ts$/,
  workers: 1,
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4320',
    trace: { mode: 'on-first-retry', screenshots: false },
  },
  projects: [
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 5'], viewport: { width: 390, height: 844 } },
    },
    {
      name: 'mobile-webkit',
      use: { ...devices['iPhone 13'], viewport: { width: 375, height: 812 } },
    },
  ],
  webServer: [
    {
      command: 'node --env-file-if-exists=.env src/server.ts',
      cwd: '../Backend',
      url: 'http://127.0.0.1:4000/api/v1/health',
      reuseExistingServer: !process.env['CI'],
      timeout: 60_000,
    },
    {
      command: 'node e2e/offline/serve-dist.mjs',
      url: 'http://localhost:4320/',
      reuseExistingServer: !process.env['CI'],
      timeout: 30_000,
    },
  ],
});
