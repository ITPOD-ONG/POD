import { defineConfig, devices } from '@playwright/test';
import { STORAGE_STATE } from './e2e/account';

// CI serves a build made beforehand (npm run build:e2e) instead of starting the dev server: the same development
// build, with no dev server working beside the browser on the runner. Locally the dev server stays the default, so
// a change to the app is under test at once; POD_E2E_BUILT=1 chooses the build there too.
const BUILT = !!process.env['POD_E2E_BUILT'];
// What a push or a pull request runs in CI (POD_E2E_SCOPE=change, D-058): every test in Chromium, and in WebKit every
// test but the check of the interface's languages, which reads the page's text and not its layout, so its answer is
// the same in both engines. The weekly run, a run on demand and a local run leave the scope out: everything in both.
const CHANGE_SCOPE = process.env['POD_E2E_SCOPE'] === 'change';

// Mobile first: the per-change tier runs 390 px Chromium and 375 px WebKit, as the old app did.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // One test at a time in CI: two map pages at once starve each other on its runner, with the API and the database
  // beside them, until actions time out. CI splits the tests over several jobs instead (ci.yml).
  workers: process.env['CI'] ? 1 : 2,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  // In CI, every test with its time as well as the annotations: the log then shows where a run slowed down.
  reporter: process.env['CI'] ? [['list'], ['github']] : 'list',
  use: {
    baseURL: 'http://localhost:4300',
    // A retry is recorded without the screencast: the map never stops moving, so its frames were nine tenths of a
    // trace and of the work of saving it, which outlasted the test's time on the runner and left the archive cut short.
    trace: { mode: 'on-first-retry', screenshots: false },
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
      testIgnore: CHANGE_SCOPE ? /localization\.spec\.ts$/ : [],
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
    BUILT
      ? {
          command: 'node e2e/offline/serve-dist.mjs',
          env: { PORT: '4300', POD_BUILD: 'development' },
          url: 'http://localhost:4300/',
          reuseExistingServer: !process.env['CI'],
          timeout: 30_000,
        }
      : {
          command: 'npm run start -- --port 4300',
          url: 'http://localhost:4300/',
          reuseExistingServer: !process.env['CI'],
          timeout: 120_000,
        },
  ],
});
