/**
 * The whole app in a real browser: Playwright starts the server, on a memory store so each run starts from the
 * ready-made content only, the client, and the old site in legacy/ to compare with, on ports of their own so a
 * dev server already running is not used.
 * The client is the production build (vite build, then vite preview, which sends /api on as the dev server does):
 * the tests check what is deployed, and on Windows the dev server's Node crashed under the full parallel run.
 * Before the first run: npx playwright install chromium
 */
import { defineConfig, devices } from '@playwright/test';
import { LEGACY_PORT, LEGACY_URL } from './support/compare.ts';

const SERVER_PORT = 3100;
const CLIENT_PORT = 5174;
const CLIENT_URL = `http://localhost:${String(CLIENT_PORT)}`;
const CI = Boolean(process.env.CI);
/* The tags of the tests that draw with WebGL, and of those of them that compare 3D with the old site */
const WEBGL = /@webgl/;
const WEBGL_COMPARE = /@webgl-compare/;
/* The tests that change the educator feed, which every player shares: thanks and saves (they change the counts
   others see), and publishing (a post stays). The other tests read the feed, and compare it with the old page's,
   which has none of this, so these run after them, and the publishing ones after the reacting ones */
const FEED_REACTS = /@feed-reacts/;
const FEED_PUBLISHES = /@feed-publishes/;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  reporter: CI ? 'github' : 'list',
  use: {
    baseURL: CLIENT_URL,
    locale: 'he-IL',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      grepInvert: new RegExp([WEBGL, FEED_REACTS, FEED_PUBLISHES].map(({ source }) => source).join('|')),
    },
    {
      name: 'chromium-feed-reacts',
      use: { ...devices['Desktop Chrome'] },
      grep: FEED_REACTS,
      workers: 1,
      dependencies: ['chromium'],
    },
    {
      name: 'chromium-feed-publishes',
      use: { ...devices['Desktop Chrome'] },
      grep: FEED_PUBLISHES,
      workers: 1,
      dependencies: ['chromium-feed-reacts'],
    },
    /* The 3D of stage 2, drawn by the browser's WebGL in software: several at once starve each other until a
       canvas comes out black, so these run one at a time, beside the rest */
    {
      name: 'chromium-webgl',
      use: { ...devices['Desktop Chrome'] },
      grep: WEBGL,
      workers: 1,
      /* GitHub's machines have no graphics card either, and draw slower still: there the tests get more time, and
         the comparisons of the 3D with the old site (about half an hour) are left to a run on a computer before each
         commit. They are deleted with legacy/ in phase 8 */
      ...(CI && { timeout: 120_000, grepInvert: WEBGL_COMPARE }),
    },
  ],
  webServer: [
    {
      command: 'npm run start --workspace @beesafe/backend',
      cwd: '..',
      url: `http://127.0.0.1:${String(SERVER_PORT)}/api/health`,
      env: {
        PORT: String(SERVER_PORT),
        DATA_STORE: 'memory',
        CLIENT_ORIGIN: CLIENT_URL,
        LOG_LEVEL: 'warn',
      },
      reuseExistingServer: false,
    },
    {
      command: `npm run build --workspace @beesafe/frontend && npm run preview --workspace @beesafe/frontend -- --port ${String(CLIENT_PORT)}`,
      cwd: '..',
      url: CLIENT_URL,
      /* The build first */
      timeout: 180_000,
      env: { API_PROXY_TARGET: `http://127.0.0.1:${String(SERVER_PORT)}` },
      reuseExistingServer: false,
    },
    {
      /* The old site, to compare the ported pages with (tests/legacy-compare.spec.ts) */
      command: 'node legacy-server.ts',
      url: `${LEGACY_URL}/index.html`,
      env: { PORT: String(LEGACY_PORT) },
      reuseExistingServer: false,
    },
  ],
});
