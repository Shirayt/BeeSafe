// Stage 1 of the unit "stranger" with the real server: the lock screen, items collected (with ＋ and by dragging),
// a warning-sign link to solve the case, the score saved, and the board saved for the next visit.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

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

test('stage 1 of the unit "stranger": a warning sign solves the case and saves the score and board', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  await page.goto('/units/stranger/stages/1');
  await page.getByRole('button', { name: /רמה מאתגרת/ }).click();
  await page.getByRole('button', { name: 'התחלת החקירה' }).click();

  /* The challenging level starts locked: Noa's birthday, from the case file, opens it */
  for (const key of '1403') await page.locator(`[data-key="${key}"]`).click();
  await expect(page.locator('#xp')).toHaveText('30 XP');
  await expect(page.locator('.home .apps')).toBeVisible();

  await open(page, 'pixo');
  await page.locator('[data-collect="pixo/me"]').click();
  await open(page, 'notes', 'diary');
  await page.locator('[data-collect="notes/diary/2"]').click();
  await page.locator('[data-collect="notes/diary/1"]').click();
  /* A post of the grid opens with its picture, likes and comments, and is collected there */
  await open(page, 'instagram', '0');
  await page.locator('[data-collect="instagram/post/0"]').click();
  await open(page, 'msgs', 'dani');
  await page.locator('[data-collect="msgs/dani/2/0"]').click();
  /* Dragged to the board, as with a mouse */
  await open(page, 'msgs', 'class');
  await drag(page.locator('[data-item]:has([data-collect="msgs/class/0/0"])'), page.locator('#cards'));
  await expect(page.locator('#cards .evidence')).toHaveCount(6);
  await expect(page.locator('[data-collect="msgs/class/0/0"]')).toBeDisabled();

  await link(page, 'pixo/me', 'notes/diary/2', 'סמל בית הספר בתמונה הוא מקור אפשרי למידע על בית הספר.');
  /* A link's two cards leave the cards being worked on */
  await expect(page.locator('#cards .evidence')).toHaveCount(4);
  await link(page, 'instagram/post/0', 'msgs/dani/2/0', 'הפוסט הציבורי הוא מקור אפשרי לתאריך יום ההולדת.');
  await expect(page.locator('#reveal')).toHaveCount(0);
  await link(
    page,
    'msgs/class/0/0',
    'notes/diary/1',
    'היומן מראה שההודעה פגעה בנועה. זה חלק ממה שעבר עליה באותו שבוע.',
  );
  await expect(page.getByText('נשאר למצוא קשר שמראה לחץ או ניסיון להסתיר את השיחות.')).toBeVisible();
  await expect(page.locator('#reveal')).toHaveCount(0);
  await open(page, 'msgs', 'dani');
  await page.locator('[data-collect="msgs/dani/6/0"]').click();
  await page.locator('[data-collect="msgs/dani/7/0"]').click();
  await link(page, 'msgs/dani/6/0', 'msgs/dani/7/0', 'שתי ההודעות מצביעות על ניסיון להסתיר את התקשורת.');

  /* 30 for the lock, 4 links × 30, and 50 for solving the case */
  await expect(page.locator('#reveal')).toBeVisible();
  await expect(page.locator('#xpEnd')).toHaveText('200 XP');
  const headers = player.headers;
  await expect
    .poll(async () => (await page.request.get('/api/me/scores', { headers })).json() as Promise<unknown>)
    .toMatchObject({ scores: [{ unitId: 'stranger', stage: 1, bestXp: 200 }] });
  await expect
    .poll(
      async () =>
        (await page.request.get('/api/me/units/stranger/state/case', { headers })).json() as Promise<unknown>,
    )
    .toMatchObject({
      state: { value: { version: 1, links: [{ a: 'pixo/me' }, {}, {}, { a: 'msgs/dani/6/0' }] } },
    });
  await page.getByRole('dialog').getByRole('button', { name: 'אחר כך' }).click();

  /* The next visit finds the board as it was, and the case solved */
  await page.reload();
  await page.getByRole('button', { name: 'התחלת החקירה' }).click();
  /* Every card collected is in a link found, so none is left being worked on */
  await expect(page.locator('#cards .evidence')).toHaveCount(0);
  await expect(page.locator('#links .linked')).toHaveCount(4);
  await expect(page.locator('#reveal')).toBeVisible();
});
