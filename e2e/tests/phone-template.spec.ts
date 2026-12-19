// Stage 1 with the real server, for the units in the template ("bully", "share"): the phone investigation of "stranger",
// in an everyday phone with the unit's clues, decoys and links. Collecting is not solving: any 3 explained links solve
// it, the score is saved, the board keeps the same IDs in Arabic, and starting over asks first.
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

const HEBREW = /[֐-׿]/;
const START = 'בואו נתחיל בחקירה!';

/* Where "bully"'s items are (case-plan.ts): the group's day 1, the chats named by their first item, Pixo's alerts newest
   first, the diary's third line */
const NICKNAME = 'msgs/class/1/0';
const PHOTO = 'pixo/notifications/2';
const LAUGHS = 'pixo/notifications/1';
const THREAT = 'msgs/chat-threat/0/0';
const EXCLUDED = 'msgs/chat-d0/1/0';
const WITHDRAWAL = 'notes/diary/2';
const DECOY = 'msgs/chat-d0/0/0';

/** The phone's photos come from the team's bucket on the internet; here, from a photo of the game itself */
async function photosFromDisk(page: Page) {
  const photo = await readFile(
    new URL('../../frontend/src/assets/phone-investigation/gallery/moon.webp', import.meta.url),
  );
  await page.route('**/storage/v1/object/public/phone-images/**', (route) =>
    route.fulfill({ body: photo, contentType: 'image/webp' }),
  );
}

async function open(page: Page, app: string, arg?: string) {
  await page.locator('#homeBtn').click();
  await page.locator(`.apps [data-go="${app}"]`).click();
  if (arg) await page.locator(`#view [data-go="${app}"][data-arg="${arg}"]`).click();
}

async function link(page: Page, a: string, b: string, answer: string) {
  await page.locator(`[data-connect="${a}"]`).click();
  await page.locator(`[data-connect="${b}"]`).click();
  await page.getByLabel(answer).check();
  await page.getByRole('button', { name: 'בדיקת הקשר' }).click();
  await expect(page.locator('#linkEditor .link-status')).toContainText('כל הכבוד!');
}

const scoresOf = async (page: Page, headers: Record<string, string>) =>
  (await page.request.get('/api/me/scores', { headers })).json() as Promise<unknown>;

test('"bully" in Hebrew: collecting alone solves nothing, three explained links solve it for 140 XP', async ({
  page,
  request,
}) => {
  await photosFromDisk(page);
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  await page.goto('/units/bully/stages/1');
  await expect(page.getByRole('heading', { level: 2, name: 'מה קרה לעומר?' })).toBeVisible();
  await expect(page.getByText('מצאו 3 מתוך 4 קשרים!')).toBeVisible();
  await page.getByRole('button', { name: START }).click();

  /* The group is a conversation in Messages; its everyday messages cannot be collected, the unit's can */
  await open(page, 'msgs', 'class');
  await expect(page.locator('#view [data-collect]')).toHaveCount(2);
  await page.locator(`[data-collect="${NICKNAME}"]`).click();
  await open(page, 'msgs', 'chat-threat');
  await page.locator(`[data-collect="${THREAT}"]`).click();
  await open(page, 'msgs', 'chat-d0');
  await page.locator(`[data-collect="${EXCLUDED}"]`).click();
  await page.locator(`[data-collect="${DECOY}"]`).click();
  await open(page, 'pixo', 'notifications');
  await page.locator(`[data-collect="${PHOTO}"]`).click();
  await page.locator(`[data-collect="${LAUGHS}"]`).click();
  await open(page, 'notes', 'diary');
  await page.locator(`[data-collect="${WITHDRAWAL}"]`).click();
  await expect(page.locator('#cards .evidence')).toHaveCount(7);

  /* Every clue and a decoy on the board, and no link explained: nothing solved, nothing scored */
  await expect(page.locator('#linkCount')).toHaveText('0/3 קשרים');
  await expect(page.locator('#xp')).toHaveText('0 XP');
  await expect(page.locator('#reveal')).toHaveCount(0);
  expect(await scoresOf(page, player.headers)).toMatchObject({ scores: [] });

  await link(
    page,
    PHOTO,
    LAUGHS,
    'התמונה פורסמה, והתגובות הצוחקות הראו אותה לעוד הרבה אנשים וחיזקו את הלעג.',
  );
  await link(
    page,
    EXCLUDED,
    WITHDRAWAL,
    'אחרי שפתחו קבוצה בלעדיו, עומר יצא מקבוצות ומחק את תמונת הפרופיל. ייתכן שהוא מרגיש לבד, וכדאי לשאול אותו בפרטי.',
  );
  await expect(page.locator('#reveal')).toHaveCount(0);
  await link(
    page,
    NICKNAME,
    THREAT,
    'מי שקורא לעומר בכינוי בקבוצה הוא גם מי שמאיים עליו בפרטי, כדי שלא יספר למורה.',
  );
  await expect(page.locator('#reveal')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'תיק החקירה פוענח!' })).toBeVisible();
  await expect(page.locator('#xpEnd')).toHaveText('140 XP');
  await expect
    .poll(() => scoresOf(page, player.headers))
    .toMatchObject({ scores: [{ unitId: 'bully', stage: 1, bestXp: 140 }] });
  /* The board is still there after the win */
  await expect(page.locator('#game')).toBeVisible();
});

test('the same board in Arabic: the saved links stay, and the case shows no Hebrew', async ({
  page,
  request,
}) => {
  await photosFromDisk(page);
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  const saved = await page.request.put('/api/me/units/bully/state/case', {
    headers: player.headers,
    data: {
      value: {
        version: 1,
        cards: [NICKNAME, PHOTO, LAUGHS, THREAT],
        links: [
          { a: NICKNAME, b: PHOTO },
          { a: PHOTO, b: LAUGHS },
        ],
      },
    },
  });
  expect(saved.ok()).toBe(true);

  await page.goto('/units/bully/stages/1?lang=ar');
  await expect(page.getByRole('heading', { level: 2, name: 'ماذا حدث لمازن؟' })).toBeVisible();
  await page.getByRole('button', { name: 'هيا نبدأ التحقيق!' }).click();
  await expect(page.locator('#xp')).toHaveText('60 XP');
  await expect(page.locator('#links .linked')).toHaveCount(2);
  await open(page, 'msgs', 'chat-threat');
  await expect(page.locator('#view')).toContainText('عمر');
  expect(await page.locator('main').innerText()).not.toMatch(HEBREW);
});

test('the phone of "share": every app opens and goes back; the board survives a reload, and starts over after asking', async ({
  page,
  request,
}) => {
  await photosFromDisk(page);
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  await page.goto('/units/share/stages/1');
  await page.getByRole('button', { name: START }).click();
  const apps = await page
    .locator('.home .apps [data-go]')
    .evaluateAll((icons) => icons.map((icon) => icon.getAttribute('data-go') ?? ''));
  expect(apps).toHaveLength(12);
  for (const app of apps) {
    await open(page, app);
    await page.locator('#homeBtn').click();
    await expect(page.locator('.home .apps'), `home from ${app}`).toBeVisible();
  }
  /* Mail: an email, then Back to the inbox, then home */
  await open(page, 'mail');
  await page.locator('#view .mail-row').first().click();
  await page.getByRole('button', { name: 'חזרה' }).click();
  await expect(page.locator('#view .mail-row').first()).toBeVisible();

  /* The unit's posts are the first in Instagram: two of them on the board, then a reload */
  await open(page, 'instagram', '0');
  await page.locator('[data-collect="instagram/post/0"]').click();
  await open(page, 'instagram', '1');
  await page.locator('[data-collect="instagram/post/1"]').click();
  await expect(page.locator('#cards .evidence')).toHaveCount(2);
  await expect
    .poll(async () => {
      const state = await page.request.get('/api/me/units/share/state/case', { headers: player.headers });
      return ((await state.json()) as { state: { value: { cards: string[] } } | null }).state?.value.cards
        .length;
    })
    .toBe(2);
  await page.reload();
  await expect(page.getByText('החקירה שמורה מהביקור הקודם: נמצאו 0 קשרים.')).toBeVisible();
  await page.getByRole('button', { name: START }).click();
  await expect(page.locator('#cards .evidence')).toHaveCount(2);

  await page.reload();
  await page.getByRole('button', { name: 'התחלה מחדש' }).click();
  await page.getByRole('button', { name: 'כן, להתחיל מחדש' }).click();
  await expect(page.getByRole('button', { name: 'התחלה מחדש' })).toHaveCount(0);
  await page.getByRole('button', { name: START }).click();
  await expect(page.locator('#cards .evidence')).toHaveCount(0);
  await expect(page.locator('#xp')).toHaveText('0 XP');
});

/** "bully" with two links saved and the cards of a third on the board: one more link solves it */
async function almostSolved(page: Page, headers: Record<string, string>) {
  const saved = await page.request.put('/api/me/units/bully/state/case', {
    headers,
    data: {
      value: {
        version: 1,
        cards: [PHOTO, LAUGHS, EXCLUDED, WITHDRAWAL, NICKNAME, THREAT],
        links: [
          { a: PHOTO, b: LAUGHS },
          { a: EXCLUDED, b: WITHDRAWAL },
        ],
      },
    },
  });
  expect(saved.ok()).toBe(true);
  await page.goto('/units/bully/stages/1');
  await page.getByRole('button', { name: START }).click();
  await link(
    page,
    NICKNAME,
    THREAT,
    'מי שקורא לעומר בכינוי בקבוצה הוא גם מי שמאיים עליו בפרטי, כדי שלא יספר למורה.',
  );
}

test('the end of stage 1: QueenB’s new item is offered, and the map shows the stage done', async ({
  page,
  request,
}) => {
  await photosFromDisk(page);
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true, currentUnitId: 'bully' });
  await almostSolved(page, player.headers);
  const dialog = page.getByRole('dialog', { name: 'פריט חדש נפתח' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'ללבוש עכשיו' }).click();
  await expect(dialog).toBeHidden();
  await expect
    .poll(async () => {
      const me = await page.request.get('/api/me', { headers: player.headers });
      return Object.keys(((await me.json()) as { player: { beeLook: object } }).player.beeLook).length;
    })
    .toBe(1);
  await page.locator('#reveal .tomap').click();
  await expect(page).toHaveURL('/');
  await expect(page.getByText('+140 XP')).toBeVisible();
  await expect(page.getByRole('button', { name: /התחילי · שלב 2/ })).toBeVisible();
});
