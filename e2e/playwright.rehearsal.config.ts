/**
 * The rehearsal of the switch (docs/phone-catalog.md, section 20, B9): the same browser tests as playwright.v5.config.ts,
 * but the server is UNITS_V5 on Postgres (PGlite in memory), after the real conversion of the version 4 units and of
 * saved boards, instead of the memory demo. The client is the same v5 build.
 * Run: npm run test:e2e:rehearsal (at the root)
 */
import { defineConfig, devices } from '@playwright/test';
import v5 from './playwright.v5.config.ts';

const [server, client] = Array.isArray(v5.webServer) ? v5.webServer : [];
if (!server || !client) throw new Error('playwright.v5.config.ts has changed: two web servers were expected');

export default defineConfig({
  ...v5,
  projects: [
    ...(v5.projects ?? []),
    /* What only the rehearsal has: boards saved in the old IDs, converted on Postgres */
    { name: 'rehearsal', testDir: './rehearsal-tests', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: [
    {
      ...server,
      command: 'npm run dev:login:rehearsal --workspace @beesafe/backend -- --empty-assignments',
      timeout: 120_000,
    },
    client,
  ],
});
