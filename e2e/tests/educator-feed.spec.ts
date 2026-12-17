// The educator feed with the real server: the sample posts, thanks and saves that the server keeps, assigning, trying
// a unit as a student, and sharing a unit the teacher made. The feed is shared by every player, so the tests that
// change it (thanks, saves, publishing) are tagged and run after the rest (playwright.config.ts).
import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

test('the feed shows what other teachers shared, and can be filtered by sign, by kind and by words', async ({
  page,
  request,
}) => {
  await newPlayer(page, request, 'teacher');
  await page.goto('/teacher/feed');
  await expect(page.getByRole('heading', { name: 'פיד אנשי חינוך נתוני דמו' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /כיתה ח'2 מזהה התחזות רק ב־31%/ })).toBeVisible();
  await expect(page.locator('#posts > article')).toHaveCount(8);
  await expect(page.locator('#p1')).toContainText("רחל ל.מחנכת ז'3 · לפני יומיים");
  await expect(page.locator('#p7')).toContainText('לפני שבועיים');

  await page.getByRole('group', { name: 'סינון לפי נושא' }).getByRole('button', { name: 'התחזות' }).click();
  await expect(page.locator('#posts > article')).toHaveCount(3);
  await page.getByRole('group', { name: 'סינון לפי סוג' }).getByRole('button', { name: 'שיעורים' }).click();
  await expect(page.locator('#posts > article')).toHaveCount(1);
  await expect(page.locator('#p2')).toBeVisible();

  await page.getByRole('button', { name: 'הכול' }).click();
  await page.getByRole('button', { name: 'כל הסוגים' }).click();
  await page.getByRole('searchbox', { name: 'חיפוש יחידה' }).fill('אין כזה דבר');
  await expect(page.getByText('לא נמצא שיתוף שמתאים לחיפוש')).toBeVisible();
  await page.getByRole('searchbox', { name: 'חיפוש יחידה' }).fill('חשבון');
  await expect(page.locator('#posts > article')).toHaveCount(2);
});

test('a unit is assigned from a dialog that opens with the focus inside and closes on Escape', async ({
  page,
  request,
}) => {
  await newPlayer(page, request, 'teacher');
  await page.goto('/teacher/feed');
  const assign = page.locator('#p3').getByRole('button', { name: 'להקצות' });
  await assign.click();
  const dialog = page.getByRole('dialog', { name: 'הקצאה לכיתה' });
  await expect(dialog.getByLabel('לאיזו כיתה')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(assign).toBeFocused();

  await assign.click();
  await dialog.getByLabel('עד מתי').fill('2026-12-27');
  await dialog.getByRole('button', { name: 'להקצות' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#toast')).toContainText('"מילים שפוגעות" הוקצתה לכיתה ח\'2 עד 27.12');
});

test('trying a unit as a student sets it as the player’s unit and opens the map', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request, 'teacher');
  await player.update({ beeChosen: true });
  await page.goto('/teacher/feed');
  await page.locator('#p3').getByRole('button', { name: 'לנסות כתלמידה' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByText('מילים שפוגעות').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /התחילי · שלב 1/ })).toBeVisible();
});

test('on a phone the feed fits the screen, and the page does not scroll sideways', async ({
  page,
  request,
}) => {
  await newPlayer(page, request, 'teacher');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/teacher/feed');
  await expect(page.locator('#p1')).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test(
  'thanks and saves are kept by the server: they are still there after a reload, and can be taken back',
  { tag: '@feed-reacts' },
  async ({ page, request }) => {
    const player = await newPlayer(page, request, 'teacher');
    await page.goto('/teacher/feed');
    const thanks = page.locator('#p5').getByRole('button', { name: /תודות/ });
    const save = page.locator('#p6').getByRole('button', { name: /^(שמירה|נשמר)$/ });
    try {
      await expect(thanks).toHaveAccessibleName('29 תודות');
      await thanks.click();
      await expect(thanks).toHaveAttribute('aria-pressed', 'true');
      await expect(thanks).toHaveAccessibleName('30 תודות');
      await save.click();
      await expect(save).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('#toast')).toHaveText('נשמר אצלך');

      await page.reload();
      await expect(thanks).toHaveAttribute('aria-pressed', 'true');
      await expect(thanks).toHaveAccessibleName('30 תודות');
      await expect(save).toHaveAttribute('aria-pressed', 'true');
      await expect(save).toHaveText('נשמר');

      await thanks.click();
      await expect(thanks).toHaveAttribute('aria-pressed', 'false');
      await expect(thanks).toHaveAccessibleName('29 תודות');
    } finally {
      await player.react('p5', 'thanks', false);
      await player.react('p6', 'save', false);
    }
  },
);

test(
  'a teacher shares a unit she made: it is first in the feed as hers, and other teachers see it as theirs to use',
  { tag: '@feed-publishes' },
  async ({ page, request }) => {
    const player = await newPlayer(page, request, 'teacher');
    const title = `היחידה שלי ${randomUUID().slice(0, 8)}`;
    await player.makeUnit('bully', title);
    await page.goto('/teacher/feed');

    await page.getByRole('button', { name: 'שיתוף יחידה שיצרתי' }).click();
    const dialog = page.getByRole('dialog', { name: 'שיתוף עם מורות אחרות' });
    await expect(dialog.getByRole('radio', { name: new RegExp(title) })).toBeChecked();
    await dialog.getByLabel('משפט מהכיתה שלך').fill('הכיתה התחברה במיוחד');
    await dialog.getByRole('button', { name: 'שיתוף' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('#toast')).toHaveText('היחידה שותפה בפיד');

    const first = page.locator('#posts > article').first();
    await expect(first.getByRole('heading', { name: title })).toBeVisible();
    await expect(first).toContainText("המחנכת של ח'2 (את)");
    await expect(first).toContainText('חטיבת ביניים · עכשיו');
    await expect(first).toContainText('"הכיתה התחברה במיוחד"');
    await expect(page.getByRole('button', { name: 'שלי' })).toBeVisible();

    /* The server has it: still there after a reload; and for another player it is not hers */
    await page.reload();
    await expect(
      page.locator('#posts > article').first().getByRole('heading', { name: title }),
    ).toBeVisible();
    const browser = page.context().browser();
    if (!browser) throw new Error('Browser is unavailable');
    const otherPage = await browser.newPage({ baseURL: new URL(page.url()).origin });
    try {
      await newPlayer(otherPage, request, 'teacher');
      const other = await otherPage.request.get('/api/feed');
      const { posts } = (await other.json()) as { posts: { title: string; mine: boolean }[] };
      expect(posts.find((post) => post.title === title)).toMatchObject({ mine: false });
    } finally {
      await otherPage.context().close();
    }
  },
);
