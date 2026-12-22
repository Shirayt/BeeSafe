import { defineConfig, devices } from '@playwright/test';
import app from './playwright.config.ts';

const server = app.webServer;
if (!server || Array.isArray(server)) throw new Error('Expected one app server');

const url = 'http://127.0.0.1:3111';
export default defineConfig({
  ...app,
  use: { ...app.use, baseURL: url },
  projects: [{ name: 'rehearsal', testDir: './rehearsal-tests', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    ...server,
    command:
      'npm run build && npm run dev:login:rehearsal --workspace @beesafe/backend -- --empty-assignments',
    url: url + '/api/health',
    env: { ...server.env, PORT: '3111', CLIENT_ORIGIN: url, DATA_STORE: 'memory' },
  },
});
