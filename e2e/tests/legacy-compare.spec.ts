// Each ported page against the same page of the old site (legacy/), with the same player on both sides: saved in
// the old site's localStorage, and through the API for the new app. In Hebrew and in the test language, whose
// longer texts show what breaks when a translation is longer. Deleted with legacy/ in phase 8, when the ported
// pages' screenshots become the baseline of ordinary screenshot tests.
import { devices, expect, test, type Page } from '@playwright/test';
import { expectSameAsLegacy, LEGACY_URL } from '../support/compare.ts';
import { newPlayer } from '../support/player.ts';
import { fixTimeAndChance, LANGS, openApp, SCENARIOS, STAGE_1, startCase } from '../support/scenarios.ts';
import { screenshot } from '../support/settle.ts';

for (const lang of LANGS) {
  for (const scenario of SCENARIOS) {
    const tag = [
      ...(scenario.webgl ? ['@webgl-compare'] : []),
      ...(scenario.feedReacts ? ['@feed-reacts'] : []),
    ];
    test(
      `${scenario.name} (${lang}) looks as on the old site`,
      { tag },
      async ({ browser, page, request }, testInfo) => {
        test.slow(scenario.slow === true);
        const query = lang === 'he' ? '' : `?lang=${lang}`;

        /* The old site first, so the new app's visit is counted the same day. A `frames` scenario opens it in a
         context of its own, as playwright.config.ts sets up the test's page */
        const legacyPage = scenario.frames
          ? await browser.newPage({ ...devices['Desktop Chrome'], locale: 'he-IL' })
          : page;
        await fixTimeAndChance(legacyPage, scenario);
        if (scenario.viewport) await legacyPage.setViewportSize(scenario.viewport);
        await legacyPage.addInitScript((storage) => {
          for (const [key, value] of Object.entries(storage))
            localStorage.setItem(key, JSON.stringify(value));
        }, scenario.legacyStorage);
        await legacyPage.goto(`${LEGACY_URL}${scenario.legacyPath}${query}`);
        await scenario.act?.(legacyPage);
        await expect(scenario.ready(legacyPage)).toBeVisible();
        const legacy = await screenshot(legacyPage);
        if (scenario.frames) {
          await legacyPage.close();
          await fixTimeAndChance(page, scenario);
        }
        if (scenario.viewport) await page.setViewportSize(scenario.viewport);

        const player = await newPlayer(page, request);
        try {
          await scenario.setUp?.(player);
          await page.goto(`${scenario.path}${query}`);
          await scenario.act?.(page);
          await expect(scenario.ready(page)).toBeVisible();
          const ported = await screenshot(page);

          await expectSameAsLegacy(testInfo, `${scenario.name}-${lang}`, ported, legacy);
        } finally {
          await scenario.tearDown?.(player);
        }
      },
    );
  }
}

/* Every screen of Noa's phone that has items, as [app, what is open in it], in the order they are visited. Dani's
   profile comes before the image search, which offers his photo only after it was seen */
const CASE_SCREENS: readonly (readonly [string, string?])[] = [
  ['msgs'],
  ...['dani', 'talia', 'mom', 'class', 'yoav'].map((thread) => ['msgs', thread] as const),
  ['game'],
  ['pixo'],
  ['pixo', 'talia'],
  ['pixo', 'dani'],
  ['instagram'],
  ['calendar'],
  ['mail'],
  ['calls'],
  ['gallery'],
  ...Array.from({ length: 12 }, (_, photo) => ['gallery', String(photo)] as const),
  ['notes'],
  ...['diary', 'hw', 'shop'].map((note) => ['notes', note] as const),
  ['web'],
  ['time'],
  ['notif'],
  ['settings'],
];
const WITNESS_QUESTIONS = [4, 3, 3];

/** Adds every item of the screen shown to the board, in one go: in the page, since they are many */
async function collectAll(page: Page) {
  const add = page.locator('#view .add-btn:enabled');
  await add.evaluateAll((buttons) => {
    for (const button of buttons) if (button instanceof HTMLButtonElement) button.click();
  });
  await expect(add).toHaveCount(0);
}

/** Puts every item of every screen, every search result and every witness's answer on the board, and reads it */
async function everyCard(page: Page) {
  await startCase(page, 'easy');
  for (const [app, arg] of CASE_SCREENS) {
    await openApp(page, app, arg);
    await collectAll(page);
  }
  await openApp(page, 'instagram');
  await page.locator('#view [data-go="stories"]').click();
  await collectAll(page);
  await openApp(page, 'search');
  /* Dani's photo has two results, Noa's sunset one */
  for (const [photo, results] of [
    ['dani', 2],
    ['sunset', 1],
  ] as const) {
    await page.locator(`[data-scan="${photo}"]`).first().click();
    await expect(page.locator('#scanResults .tile')).toHaveCount(results);
    await collectAll(page);
  }
  await page.locator('#witnessBtn').click();
  for (const [witness, questions] of WITNESS_QUESTIONS.entries()) {
    await page.locator(`[data-witness="${String(witness)}"]`).click();
    for (let question = 0; question < questions; question++) {
      await page.locator(`[data-question="${String(question)}"]`).click();
      await page.locator('.witness-answer [data-collect]').click();
    }
  }
  return page.locator('#cards .evidence').evaluateAll((cards) =>
    cards.map((card) => {
      const picture = card.querySelector('svg, img');
      return {
        source: card.querySelector('small')?.textContent,
        text: card.querySelector('p')?.textContent,
        picture: picture instanceof HTMLImageElement ? picture.alt : (picture?.tagName ?? ''),
      };
    }),
  );
}

test('every item of stage 1 for the unit "stranger" makes the same card as on the old site', async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  await page.goto(`${LEGACY_URL}${STAGE_1.legacyPath}`);
  const legacy = await everyCard(page);

  const player = await newPlayer(page, request);
  await STAGE_1.setUp(player);
  await page.goto(STAGE_1.path);
  const ported = await everyCard(page);

  expect(ported.length).toBeGreaterThan(100);
  expect(ported).toEqual(legacy);
});
