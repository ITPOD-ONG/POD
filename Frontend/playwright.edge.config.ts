import { defineConfig, devices } from '@playwright/test';

// The offline browser test (D-042) once more, against the hosting of D-053: the production build served by the edge
// (../Edge, in Cloudflare's own runtime on this machine) and the API behind it, reachable only through the edge.
// What it proves is that the edge's rules suit the app and its service worker: the pages, the files, the session
// cookie on one origin, and the API that refuses everything but the edge.
//
//   npm run build && npx playwright test -c playwright.edge.config.ts     (needs "npm ci" in ../Edge once)
//
// The API runs from the sources on its own port; the container (Backend/Dockerfile) is the same code.
const API_PORT = 4010;
const EDGE_PORT = 8787;
const GATE_PORT = 4321;
const APP = `http://localhost:${String(GATE_PORT)}`;
// Synthetic, for this machine's test processes only.
const SECRET = 'a-synthetic-edge-secret-for-the-local-e2e-run';

export default defineConfig({
  testDir: './e2e/offline',
  testMatch: /\.pwa\.ts$/,
  workers: 1,
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    baseURL: APP,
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
      env: { PORT: String(API_PORT), CORS_ORIGINS: APP, ORIGIN_SECRET: SECRET },
      url: `http://127.0.0.1:${String(API_PORT)}/api/v1/health`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npx wrangler dev --ip 127.0.0.1 --port ${String(EDGE_PORT)} --var ORIGIN_SECRET:${SECRET} --var API_ORIGIN:http://127.0.0.1:${String(API_PORT)}`,
      cwd: '../Edge',
      url: `http://127.0.0.1:${String(EDGE_PORT)}/`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'node e2e/offline/edge-gate.mjs',
      env: { PORT: String(GATE_PORT), POD_EDGE: `http://127.0.0.1:${String(EDGE_PORT)}` },
      url: `${APP}/`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
});
