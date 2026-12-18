// Stage 1 of the unit "stranger" with the real server: the phone open from the start, items collected (with ＋ and by dragging),
// any three links to solve the case and one more after it, the score saved, and the board saved for the next visit.
import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

/**
 * Noa's photos come from the team's Supabase bucket, on the internet. Here they come from a photo of the game itself,
 * at once: the drag waits for the pictures of the screen, and a slow answer from the bucket made it fail now and then
 * (with the bucket's answers held back, it failed every time). What the test checks is the game, not the network
 */
async function photosFromDisk(page: Page) {
  const photo = await readFile(
    new URL('../../frontend/src/assets/phone-investigation/gallery/moon.webp', import.meta.url),
  );
  await page.route('**/storage/v1/object/public/phone-images/**', (route) =>
    route.fulfill({ body: photo, contentType: 'image/webp' }),
  );
}

/** Opens an app from the home screen, and in it the thread, profile, photo or note `arg` */
async function open(page: Page, app: string, arg?: string) {
  await page.locator('#homeBtn').click();
  await page.locator(`.apps [data-go="${app}"]`).click();
  if (arg) await page.locator(`#view [data-go="${app}"][data-arg="${arg}"]`).click();
}

/**
 * Drags `item`, on the phone's screen, onto `target` with the mouse. Not locator.dragTo(): it moves the mouse over the target once, and
 * Chromium may start the drag only then, so no dragover reaches the board and nothing is dropped. Two moves over
 * the target, as Playwright's documentation advises, always give a dragover
 */
async function drag(item: Locator, target: Locator) {
  /* The phone's screen zooms in as it opens and its pictures load after: either moves the messages, and under
     load the press could find the next message under the mouse */
  await expect
    .poll(() =>
      item
        .page()
        .locator('#view')
        .evaluate(
          (view) =>
            view.getAnimations().length === 0 &&
            [...view.querySelectorAll('img')].every((image) => image.complete),
        ),
    )
    .toBe(true);
  /* Near the target's top, which is in view: its middle may be below the window, and scrolling to it in the middle
     of the drag cancels it */
  const box = await target.boundingBox();
  if (!box) throw new Error('The target is not shown');
  const near = { position: { x: box.width / 2, y: Math.min(box.height / 2, 40) } };
  await item.hover();
  await item.page().mouse.down();
  await target.hover(near);
  await target.hover(near);
  await item.page().mouse.up();
}

/** Picks two cards and chooses the right explanation of their link */
async function link(page: Page, a: string, b: string, answer: string) {
  await page.locator(`[data-connect="${a}"]`).click();
  await page.locator(`[data-connect="${b}"]`).click();
  await page.getByLabel(answer).check();
  await page.getByRole('button', { name: 'בדיקת הקשר' }).click();
  await expect(page.locator('#linkEditor .link-status')).toContainText('כל הכבוד!');
}

test('stage 1 of the unit "stranger": any three links solve the case and save the score and board', async ({
  page,
  request,
}) => {
  await photosFromDisk(page);
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  await page.goto('/units/stranger/stages/1');
  /* One mode: the phone opens unlocked, with no XP yet */
  await page.getByRole('button', { name: 'בואו נתחיל בחקירה!' }).click();
  await expect(page.locator('#xp')).toHaveText('0 XP');
  await expect(page.locator('.home .apps')).toBeVisible();

  await open(page, 'pixo');
  await page.locator('[data-collect="pixo/me"]').click();
  /* Dani's gift is a notification behind Pixo's bell */
  await open(page, 'pixo', 'notifications');
  await page.locator('[data-collect="pixo/notifications/1"]').click();
  /* A post of the grid opens with its picture, likes and comments, and is collected there */
  await open(page, 'instagram', '0');
  await page.locator('[data-collect="instagram/post/0"]').click();
  await open(page, 'msgs', 'dani');
  /* Dragged to the board, as with a mouse */
  await drag(page.locator('[data-item]:has([data-collect="msgs/dani/3/2"])'), page.locator('#cards'));
  await page.locator('[data-collect="msgs/dani/2/0"]').click();
  await page.locator('[data-collect="msgs/dani/2/1"]').click();
  await expect(page.locator('#cards .evidence')).toHaveCount(6);
  await expect(page.locator('[data-collect="msgs/dani/3/2"]')).toBeDisabled();

  await link(
    page,
    'pixo/me',
    'msgs/dani/2/1',
    'ייתכן שדני גילה באיזה בית ספר נועה לומדת דרך תמונת הפרופיל שלה.',
  );
  /* A link's two cards leave the cards being worked on */
  await expect(page.locator('#cards .evidence')).toHaveCount(4);
  await link(
    page,
    'instagram/post/0',
    'msgs/dani/2/0',
    'ייתכן שדני גילה את תאריך יום ההולדת של נועה דרך הפוסט הציבורי באינסטגרם.',
  );
  await expect(page.locator('#reveal')).toHaveCount(0);
  /* Any third link solves the case */
  await link(
    page,
    'pixo/notifications/1',
    'msgs/dani/3/2',
    'דני משתמש במתנה כדי לגרום לנועה להרגיש שהיא חייבת לו משהו ולהפעיל עליה לחץ.',
  );
  await expect(page.locator('#reveal')).toBeVisible();
  await expect(page.locator('#xpEnd')).toHaveText('140 XP');
  /* Solving it unlocks an item for the closet */
  await page.getByRole('dialog').getByRole('button', { name: 'אחר כך' }).click();
  /* The search goes on after it, and a fourth link adds its XP */
  await open(page, 'msgs', 'dani');
  await page.locator('[data-collect="msgs/dani/4/0"]').click();
  await page.locator('[data-collect="msgs/dani/5/0"]').click();
  await link(
    page,
    'msgs/dani/4/0',
    'msgs/dani/5/0',
    'דני מנסה להסתיר את הקשר עם נועה ולהקשות על אחרים לדעת מה קורה ביניהם.',
  );

  /* 4 links × 30, and 50 for solving the case */
  await expect(page.locator('#xpEnd')).toHaveText('170 XP');
  const headers = player.headers;
  await expect
    .poll(async () => (await page.request.get('/api/me/scores', { headers })).json() as Promise<unknown>)
    .toMatchObject({ scores: [{ unitId: 'stranger', stage: 1, bestXp: 170 }] });
  await expect
    .poll(
      async () =>
        (await page.request.get('/api/me/units/stranger/state/case', { headers })).json() as Promise<unknown>,
    )
    .toMatchObject({
      state: { value: { version: 1, links: [{ a: 'pixo/me' }, {}, {}, { a: 'msgs/dani/4/0' }] } },
    });

  /* The next visit finds the board as it was, and the case solved */
  await page.reload();
  await page.getByRole('button', { name: 'בואו נתחיל בחקירה!' }).click();
  /* Every card collected is in a link found, so none is left being worked on */
  await expect(page.locator('#cards .evidence')).toHaveCount(0);
  await expect(page.locator('#links .linked')).toHaveCount(4);
  await expect(page.locator('#reveal')).toBeVisible();
});
