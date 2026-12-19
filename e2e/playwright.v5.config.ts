/**
 * The version 5 demo in a real browser (step 9d of docs/phone-catalog.md): the server in UNITS_V5_DEMO mode on a memory
 * store, and the client built in the `v5demo` mode. Ports of their own, so the live app's tests can run beside it.
 * Run: npm run test:e2e:v5 (at the root)
 */
import { defineConfig, devices } from '@playwright/test';

const SERVER_PORT = 3101;
const CLIENT_PORT = 5175;
const CLIENT_URL = `http://localhost:${String(CLIENT_PORT)}`;
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './v5-tests',
  fullyParallel: false,
  workers: 1,
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  reporter: CI ? 'github' : 'list',
  use: { baseURL: CLIENT_URL, locale: 'he-IL', trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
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
