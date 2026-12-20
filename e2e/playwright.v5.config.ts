/**
 * The version 5 demo in a real browser (step 9d of docs/phone-catalog.md): the server in UNITS_V5_DEMO mode on a memory
 * store, and the client built in the `v5demo` mode. Ports of their own, so the live app's tests can run beside it.
 * Run: npm run test:e2e:v5 (at the root)
 */
import { defineConfig, devices } from '@playwright/test';

/* The tests' own saves are marked as the version 5 build's (support/player.ts): the workers inherit this */
process.env.BEESAFE_UNITS_V5 = '1';

const SERVER_PORT = 3101;
const CLIENT_PORT = 5175;
const CLIENT_URL = `http://localhost:${String(CLIENT_PORT)}`;
const CI = Boolean(process.env.CI);

export default defineConfig({
  fullyParallel: false,
  workers: 1,
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  reporter: CI ? 'github' : 'list',
  use: { baseURL: CLIENT_URL, locale: 'he-IL', trace: 'on-first-retry' },
  projects: [
    { name: 'v5', testDir: './v5-tests', use: { ...devices['Desktop Chrome'] } },
    /* The live app's own specs for what the demo shares with it: the teacher's class pages, assigning units and
       following progress, Arabic, sign-in, the map and the unit-creation page, and the student feed investigation */
    {
      name: 'v5-shared-specs',
      testDir: './tests',
      testMatch:
        /(dashboard|class-assignments|arabic|login|app|create-unit|phone-investigation|map-and-closet|certificate)\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    /* Stages 2 (WebGL, in software), 3 and 4 on the unit the stages are written for, one at a time */
    {
      name: 'v5-stages',
      testDir: './tests',
      testMatch: /(bee-kingdom|time-machine|swarm)\.spec\.ts/,
      workers: 1,
      use: { ...devices['Desktop Chrome'] },
      ...(CI && { timeout: 120_000 }),
    },
  ],
  webServer: [
    {
      command: 'npm run dev:login:v5 --workspace @beesafe/backend -- --empty-assignments',
      cwd: '..',
      url: `http://127.0.0.1:${String(SERVER_PORT)}/api/health`,
      env: {
        PORT: String(SERVER_PORT),
        DATA_STORE: 'memory',
        NODE_ENV: 'test',
        CLIENT_ORIGIN: CLIENT_URL,
        LOG_LEVEL: 'warn',
      },
      reuseExistingServer: false,
    },
    {
      command: `npm run build:v5 --workspace @beesafe/frontend && npm run preview:v5 --workspace @beesafe/frontend -- --port ${String(CLIENT_PORT)}`,
      cwd: '..',
      url: CLIENT_URL,
      timeout: 180_000,
      env: { BEESAFE_E2E: '1', API_PROXY_TARGET: `http://127.0.0.1:${String(SERVER_PORT)}` },
      reuseExistingServer: false,
    },
  ],
});
