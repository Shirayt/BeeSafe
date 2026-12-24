import { defineConfig, devices } from '@playwright/test';

const SERVER_PORT = process.env.BEESAFE_E2E_PORT ?? '3110';
const CLIENT_URL = `http://127.0.0.1:${SERVER_PORT}`;
const CI = Boolean(process.env.CI);
const STAGE_SPECS = /(bee-kingdom|time-machine|swarm)\.spec\.ts/;

export default defineConfig({
  fullyParallel: false,
  workers: 1,
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  reporter: CI ? 'github' : 'list',
  use: { baseURL: CLIENT_URL, locale: 'he-IL', trace: 'on-first-retry' },
  projects: [
    { name: 'generic-games', testDir: './v5-tests', use: { ...devices['Desktop Chrome'] } },
    /* Common app flows: login, classes, progress, localization, map and editor. */
    {
      name: 'app',
      testDir: './tests',
      testIgnore: STAGE_SPECS,
      use: { ...devices['Desktop Chrome'] },
    },
    /* Stages 2 (WebGL, in software), 3 and 4 on the unit the stages are written for, one at a time */
    {
      name: 'stages',
      testDir: './tests',
      testMatch: STAGE_SPECS,
      workers: 1,
      use: { ...devices['Desktop Chrome'] },
      ...(CI && { timeout: 120_000 }),
    },
  ],
  webServer: {
    command: 'npm run build && npm run dev:login:backend:empty',
    cwd: '..',
    url: CLIENT_URL + '/api/health',
    env: {
      PORT: SERVER_PORT,
      DATA_STORE: 'memory',
      NODE_ENV: 'test',
      CLIENT_ORIGIN: CLIENT_URL,
      CLIENT_DIR: '../frontend/dist',
      LOG_LEVEL: 'warn',
      GENERATION_PROVIDER: 'mock',
      BEESAFE_E2E: '1',
    },
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
