/** The screens looked at by hand (screens/screens.spec.ts): the same servers and projects as the end-to-end tests */
import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config.ts';

export default defineConfig({
  ...base,
  testDir: './screens',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  snapshotPathTemplate: '{testDir}/../.screens/{arg}{ext}',
  /* A screenshot that is missing is an error, not a new one: without one there is nothing to compare with */
  updateSnapshots: 'none',
  /* Up to 0.2% of the pixels may differ, for anti-aliasing */
  expect: { timeout: 30_000, toHaveScreenshot: { maxDiffPixelRatio: 0.002, threshold: 0.1 } },
});
