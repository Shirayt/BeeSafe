// Stage 2 with the real server, in a real browser: the brief, the world map with the worlds saved, a world played
// with the keyboard and the lens, and "try again". Finishing a world takes a player who can play, so the end and
// what it saves are tested on the page with the game driven (BeeKingdomPage.test.tsx). The page's clock is paused and
// run by the test, and chance is fixed, so every run plays the same frames.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { openMap, playWorld } from '../support/kingdom.ts';
import { newPlayer } from '../support/player.ts';

/* Every frame is drawn by the browser's software WebGL, which is slow: a small screen, tests marked slow, and
   tagged to run one at a time (playwright.config.ts) */
test.use({ viewport: { width: 640, height: 480 } });
const WEBGL = { tag: '@webgl' };

/** A new player who has chosen their bee, on a paused clock with fixed chance */
async function setUp(page: Page, request: APIRequestContext) {
  await page.clock.install({ time: new Date('2026-12-01T10:00:00Z') });
  await page.clock.pauseAt(new Date('2026-12-01T10:00:05Z'));
  await page.addInitScript(() => {
    Math.random = () => 0.42;
  });
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  return player;
}

test(
  'stage 2: the map opens the worlds saved, and a world is played with the keys and the lens',
  WEBGL,
  async ({ page, request }) => {
    test.slow();
    const player = await setUp(page, request);
    await player.saveStageState('stranger', 'worlds', 1);
    await page.goto('/units/stranger/stages/2');
    const shown = await openMap(page);

    /* The second world is open, and the map starts on it; the third is not */
    await expect(page.locator('#mname')).toHaveText(/^עולם 2 · /);
    await expect(page.locator('#play')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#mname')).toHaveText(/^עולם 3 · /);
    await expect(page.locator('#mnote')).toHaveText('נפתח אחרי העולם הקודם');
    await expect(page.locator('#play')).toBeDisabled();

    await playWorld(page, shown, 0, 2000);
    await page.clock.runFor(100);
    await expect(page.locator('.msg b')).toHaveText('עדשת האמת');
    await expect(page.locator('#hud')).toContainText('הודעות 0/11');
    await expect(page.locator('#host canvas')).toBeVisible();

    /* The lens sweeps across and opens; L closes it */
    await page.clock.runFor(2000);
    await expect(page.locator('.lensRing')).toBeVisible();
    await page.keyboard.press('l');
    await expect(page.getByRole('button', { name: 'עדשה: כבויה' })).toHaveAttribute('aria-pressed', 'false');
    await page.clock.runFor(1000);
    await expect(page.locator('.lensRing')).toBeHidden();

    /* Right, held: QueenB walks to the first creature, whose message shows over it */
    const bubble = page.locator('.bubble');
    await page.keyboard.down('ArrowRight');
    for (let i = 0; i < 30 && !(await bubble.isVisible()); i++) await page.clock.runFor(100);
    await page.keyboard.up('ArrowRight');
    await expect(bubble).toBeVisible();
    await expect(page.locator('#hud .prog b')).not.toHaveAttribute('style', 'width: 0%;');
  },
);

test('the hearts run out: "try again" plays the world from its start', WEBGL, async ({ page, request }) => {
  test.slow();
  await setUp(page, request);
  await page.goto('/units/stranger/stages/2');
  const shown = await openMap(page);
  await playWorld(page, shown, 0, 2000);
  /* Right, held, and a jump now and then: the first gap takes her, three times */
  await page.keyboard.down('ArrowRight');
  const card = page.getByRole('dialog', { name: 'הדבורה צריכה מנוחה' });
  for (let i = 0; i < 120 && !(await card.isVisible()); i++) await page.clock.runFor(500);
  await page.keyboard.up('ArrowRight');
  await expect(card).toBeVisible();
  await expect(card.getByRole('button', { name: 'לנסות שוב' })).toBeFocused();
  await card.getByRole('button', { name: 'לנסות שוב' }).click();
  await expect(card).toBeHidden();
  await page.clock.runFor(100);
  await expect(page.locator('#hud .hearts i:not(.lost)')).toHaveCount(3);
});
