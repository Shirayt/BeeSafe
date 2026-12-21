// QueenB's chat bee with the real server, in a real browser: on the map, in the closet and in stage 4, on a desktop
// and on a phone. The chat is safe by design: it answers with her ready-made lines, a safety reply offers 1201, 105
// and a trusted adult, and it never calls the API. Nothing here changes what other players see, so it runs with the rest.
import { expect, test, type Page } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

const PHONE = { width: 390, height: 844 };
const BEE = { name: 'לדבר עם QueenB' };
const CHAT = { name: "צ'אט עם QueenB" };

async function openPage(page: Page, request: Parameters<typeof newPlayer>[1], path: string) {
  const player = await newPlayer(page, request, path.startsWith('/teacher/') ? 'teacher' : 'student');
  await player.update({ beeChosen: true });
  await page.goto(path);
  const bee = page.getByRole('button', BEE);
  await expect(bee).toBeVisible();
  return bee;
}

/** Everything the page asks the server for from now on */
function watchRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on('request', (request) => {
    requests.push(`${request.method()} ${new URL(request.url()).pathname}`);
  });
  return requests;
}

/** The page does not scroll sideways, and the chat is on the screen */
async function expectFits(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const chat = page.getByRole('dialog', CHAT);
  /* The panel slides in: measure it once it has settled, however slow the machine is */
  await chat.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished)),
  );
  const box = await chat.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  if (box && viewport) {
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    /* A pixel of leeway for rounding */
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
  }
}

for (const [screen, size] of [
  ['1280', undefined],
  ['390', PHONE],
] as const) {
  test(`the map (${screen}): the bee opens a chat, a safety reply offers 1201, 105 and an adult, and nothing is sent`, async ({
    page,
    request,
  }) => {
    if (size) await page.setViewportSize(size);
    const bee = await openPage(page, request, '/');
    await bee.click();
    const chat = page.getByRole('dialog', CHAT);
    await expect(chat.getByRole('textbox')).toBeFocused();
    await expect(chat.getByText('המסלול שלי')).toBeVisible();

    const requests = watchRequests(page);
    await chat.getByRole('textbox').fill('מישהו מאיים עליי ואני מפחדת');
    await page.keyboard.press('Enter');
    const reply = chat.locator('.bm.safe');
    await expect(reply).toBeVisible();
    await expect(reply.getByRole('link', { name: 'מוקד 105' })).toHaveAttribute('href', 'tel:105');
    await expect(reply.getByRole('link', { name: 'ער"ן 1201' })).toHaveAttribute('href', 'tel:1201');
    await expect(reply.getByRole('button', { name: 'איך מספרים למבוגר?' })).toBeVisible();
    await expect(reply).toContainText('למחנכת או ליועצת');
    await expectFits(page);

    /* A ready-made answer to a question after a moment, and the same for what she cannot answer */
    await chat.getByRole('textbox').fill('מה זה התחזות?');
    await page.keyboard.press('Enter');
    await expect(chat.getByText(/משתמש בשם או בתמונה של מישהו אחר/)).toBeVisible();
    expect(requests).toEqual([]);
    expect(await page.evaluate(() => sessionStorage.length)).toBe(0);

    /* Escape closes the chat and the focus is back on the bee */
    await page.keyboard.press('Escape');
    await expect(chat).toBeHidden();
    await expect(bee).toBeFocused();
  });
}

test('the chat is a dialog the keyboard can use: Tab stays in it', async ({ page, request }) => {
  const bee = await openPage(page, request, '/');
  await bee.focus();
  await page.keyboard.press('Enter');
  const chat = page.getByRole('dialog', CHAT);
  await expect(chat.getByRole('textbox')).toBeFocused();
  for (let tab = 0; tab < 12; tab++) {
    await page.keyboard.press('Tab');
    expect(await chat.evaluate((panel) => panel.contains(document.activeElement))).toBe(true);
  }
});

test('the closet: her chat says where she is, with the closet’s questions', async ({ page, request }) => {
  const bee = await openPage(page, request, '/closet');
  await bee.click();
  const chat = page.getByRole('dialog', CHAT);
  await expect(chat.getByText('הארון של QueenB')).toBeVisible();
  await expect(chat.getByRole('button', { name: 'איך פותחים עוד פריטים?' })).toBeVisible();
});

test('stage 4 on a desktop: she floats, and pressing her pauses the flight', async ({ page, request }) => {
  const bee = await openPage(page, request, '/units/stranger/stages/4');
  await page.getByRole('button', { name: 'לעוף עם QueenB' }).click();
  const ready = page.getByRole('dialog', { name: 'מוכנה?' });
  await ready.getByRole('button', { name: 'לעוף!' }).click();
  await expect(page.locator('body.playing')).toHaveCount(1);
  await bee.click();
  await expect(page.getByRole('dialog', { name: 'הפסקה' })).toBeVisible();
  await expect(page.locator('body.playing')).toHaveCount(0);
  await expect(page.getByRole('dialog', CHAT)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', CHAT)).toBeHidden();
  /* The flight stays paused until she asks to go on */
  await expect(page.getByRole('dialog', { name: 'הפסקה' })).toBeVisible();
});

/* On a phone the stages 3 and 4 hold her in the header, so she is out of the way of the buttons of the game */
for (const [stage, button] of [
  [3, 'להדליק את המכונה'],
  [4, 'לעוף עם QueenB'],
] as const) {
  test(`stage ${String(stage)} on a phone: she is in the header, and does not cover the game’s buttons`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(PHONE);
    const bee = await openPage(page, request, `/units/stranger/stages/${String(stage)}`);
    await expect(page.locator('.top .bd')).toHaveCount(1);
    expect(await bee.evaluate((element) => getComputedStyle(element).position)).toBe('relative');
    const target = page.getByRole('button', { name: button });
    await target.scrollIntoViewIfNeeded();
    const [beeBox, targetBox] = await Promise.all([bee.boundingBox(), target.boundingBox()]);
    expect(beeBox).not.toBeNull();
    expect(targetBox).not.toBeNull();
    if (beeBox && targetBox) {
      const apart =
        beeBox.y + beeBox.height <= targetBox.y ||
        targetBox.y + targetBox.height <= beeBox.y ||
        beeBox.x + beeBox.width <= targetBox.x ||
        targetBox.x + targetBox.width <= beeBox.x;
      expect(apart).toBe(true);
    }
    await bee.click();
    await expect(page.getByRole('dialog', CHAT)).toBeVisible();
    await expectFits(page);
  });
}

/* On the map she is in the header, and in the closet and stage 1 she floats: at the bottom of the page, nothing
   she covers is a button. What scrolls behind another header is not seen, so in the header only its own links count */
for (const path of ['/', '/closet', '/units/stranger/stages/1']) {
  test(`on a phone, at the bottom of ${path}, her bee covers no button or link`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(PHONE);
    const bee = await openPage(page, request, path);
    await page.evaluate(() => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
    });
    const beeBox = await bee.boundingBox();
    expect(beeBox).not.toBeNull();
    const covered = await page.evaluate((box) => {
      if (!box) return [];
      const overlapping: string[] = [];
      const header = document.querySelector('.bd')?.closest('.top');
      for (const element of document.querySelectorAll<HTMLElement>('a[href], button, input')) {
        if (element.closest('.bd, .bdp') || (header && !header.contains(element))) continue;
        const rect = element.getBoundingClientRect();
        const visible =
          rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== 'hidden';
        const crosses =
          rect.left < box.x + box.width &&
          rect.right > box.x &&
          rect.top < box.y + box.height &&
          rect.bottom > box.y;
        if (visible && crosses) overlapping.push(element.textContent.trim() || element.id);
      }
      return overlapping;
    }, beeBox);
    expect(covered).toEqual([]);
  });
}
