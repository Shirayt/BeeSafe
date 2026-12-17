// Every page as it looked before, on the same computer: for a change that must not be seen (a refactor, an update of a
// library). Run by hand, not by GitHub (README, "Screens"):
//   before the change:  npm run test:screens -- --update-snapshots
//   after it:           npm run test:screens
// The screenshots are in e2e/.screens/, which git ignores: each system draws text a little differently. A page that shows
// today's date (the certificate) is compared on the same day.
import { expect, test } from '@playwright/test';
import { newPlayer } from '../support/player.ts';
import { fixTimeAndChance, LANGS, SCENARIOS } from '../support/scenarios.ts';
import { settle } from '../support/settle.ts';

for (const lang of LANGS) {
  for (const scenario of SCENARIOS) {
    const tag = [...(scenario.webgl ? ['@webgl'] : []), ...(scenario.feedReacts ? ['@feed-reacts'] : [])];
    test(`${scenario.name} (${lang}) looks as before`, { tag }, async ({ page, request }) => {
      test.slow(scenario.slow === true);
      await fixTimeAndChance(page, scenario);
      if (scenario.viewport) await page.setViewportSize(scenario.viewport);
      const player = await newPlayer(
        page,
        request,
        scenario.path.startsWith('/teacher/') ? 'teacher' : 'student',
      );
      try {
        await scenario.setUp?.(player);
        await page.goto(`${scenario.path}${lang === 'he' ? '' : `?lang=${lang}`}`);
        await scenario.act?.(page);
        await expect(scenario.ready(page)).toBeVisible();
        await settle(page);
        await expect(page).toHaveScreenshot(`${scenario.name}-${lang}.png`, { fullPage: true });
      } finally {
        await scenario.tearDown?.(player);
      }
    });
  }
}
