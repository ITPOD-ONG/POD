import { defineConfig, devices } from '@playwright/test';
import { STORAGE_STATE } from './e2e/account';

// Mobile first: the per-change tier runs 390 px Chromium and 375 px WebKit, as the old app did.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 2,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4300',
    trace: 'on-first-retry',
  },
  // The app is for signed-in learners: "setup" signs the synthetic learner in once, and the browser projects start
  // with its session (e2e/fixtures.ts says what else the tests are given; auth.spec.ts signs in by itself).
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts$/ },
    {
      name: 'mobile-chromium',
      dependencies: ['setup'],
      use: {
        ...devices['Pixel 5'],
        viewport: { width: 390, height: 844 },
        storageState: STORAGE_STATE,
      },
    },
    {
      name: 'mobile-webkit',
      dependencies: ['setup'],
      use: {
        ...devices['iPhone 13'],
        viewport: { width: 375, height: 812 },
        storageState: STORAGE_STATE,
      },
    },
  ],
  // The API needs the database with content imported (Backend: npm run db:up, migrate, content:import).
  webServer: [
    {
      command: 'node --env-file-if-exists=.env src/server.ts',
      cwd: '../Backend',
      url: 'http://127.0.0.1:4000/api/v1/health',
      reuseExistingServer: !process.env['CI'],
      timeout: 60_000,
    },
    {
      command: 'npm run start -- --port 4300',
      url: 'http://localhost:4300/',
      reuseExistingServer: !process.env['CI'],
      timeout: 120_000,
    },
  ],
});
