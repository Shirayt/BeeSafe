// The map and the closet with the real server: what the player chooses is saved, and is still there on the next
// visit.
import { expect, test, type Page } from '@playwright/test';
import { newPlayer } from '../support/player.ts';

for (const width of [1280, 390]) {
  test(`an assigned student switches units by keyboard and keeps the choice after reload (${String(width)}px)`, async ({
    page,
    request,
  }, testInfo) => {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : 844 });
    const player = await newPlayer(page, request);
    await player.update({ beeChosen: true });
    const unitsResponse = await page.request.get('/api/units');
    expect(unitsResponse.ok()).toBe(true);
    const { units } = (await unitsResponse.json()) as {
      units: { unit: { id: string; title: string } }[];
    };
    const firstUnit = units[0]?.unit;
    const secondUnit = units[1]?.unit;
    if (!firstUnit || !secondUnit) throw new Error('The assigned student needs at least two units');
    const switchByKeyboard = async (title: string) => {
      const saved = page.waitForResponse(
        (response) => response.url().endsWith('/api/me') && response.request().method() === 'PATCH',
      );
      const button = page.getByRole('navigation').getByRole('button', { name: title });
      await button.focus();
      await page.keyboard.press('Enter');
      expect((await saved).ok()).toBe(true);
    };

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: firstUnit.title })).toBeVisible();
    await switchByKeyboard(secondUnit.title);
    await expect(page.getByRole('heading', { level: 1, name: secondUnit.title })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: secondUnit.title })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`assigned-map-${String(width)}.png`), fullPage: true });

    await switchByKeyboard(firstUnit.title);
    await expect(page.getByRole('heading', { level: 1, name: firstUnit.title })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: firstUnit.title })).toBeVisible();

    if (width === 390) {
      await page.goto('/units/not-assigned/stages/1');
      const card = page.locator('.status-page');
      await expect(page.getByRole('heading', { name: 'הדף לא נמצא' })).toBeVisible();
      await expect(card).toHaveCSS('padding', '20px');
      await page.screenshot({ path: testInfo.outputPath('not-found-390.png'), fullPage: true });
    }
  });
}

test('the first visit: QueenB is dressed, and the map remembers her on the next visit', async ({
  page,
  request,
}) => {
  await newPlayer(page, request);
  await page.goto('/');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'נעים להכיר' }).click();
  await dialog.getByRole('button', { name: 'לבנדר' }).click();
  await dialog.getByRole('button', { name: 'המשך' }).click();
  await dialog.getByRole('button', { name: 'כתר' }).click();
  await dialog.getByRole('button', { name: 'המשך' }).click();
  await dialog.getByRole('button', { name: 'המשך' }).click();
  await dialog.getByRole('button', { name: 'יוצאות לדרך' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('.node.cur')).toBeInViewport({ ratio: 1 });

  await page.reload();
  await expect(page.getByRole('button', { name: /התחילי · שלב 1/ })).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('link', { name: 'הארון של QueenB' }).first().click();
  await expect(page.getByRole('button', { name: 'לבנדר' })).toHaveAttribute('aria-pressed', 'true');
});

test('a stage’s saved XP shows on the map, and the next stage opens', async ({ page, request }) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true, currentUnitId: 'stranger' });
  await player.saveScore('stranger', 1, 40);
  await page.goto('/');
  await expect(page.getByText('+40 XP')).toBeVisible();
  await expect(page.locator('#total')).toHaveText('40');
  await page.getByRole('button', { name: /התחילי · שלב 2/ }).click();
  await expect(page).toHaveURL('/units/stranger/stages/2');
});

test('an item worn in the closet stays on after a reload', async ({ page, request }) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  await page.goto('/closet');
  await page.getByRole('tab', { name: /ראש/ }).click();
  /* Waits for the server's answer, not only for the change shown at once */
  const saved = page.waitForResponse(
    (response) => response.url().endsWith('/api/me') && response.request().method() === 'PATCH',
  );
  await page.getByRole('button', { name: 'פרח' }).click();
  await expect(page.getByRole('button', { name: 'פרח' })).toHaveAttribute('aria-pressed', 'true');
  expect((await saved).ok()).toBe(true);
  await page.reload();
  await page.getByRole('tab', { name: /ראש/ }).click();
  await expect(page.getByRole('button', { name: 'פרח' })).toHaveAttribute('aria-pressed', 'true');
});

const mapTop = (page: Page) => page.locator('.map-scroll').evaluate((map) => map.scrollTop);
const boxOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} should be on the page`);
  return { ...box, bottom: box.y + box.height };
};
/* The page itself fits the screen: the browser has nothing to scroll, down or to the side */
const expectPageFits = async (page: Page) => {
  expect(
    await page.evaluate(() => {
      const { scrollHeight, scrollWidth, clientHeight, clientWidth } = document.documentElement;
      return [scrollHeight - clientHeight, scrollWidth - clientWidth];
    }),
  ).toEqual([0, 0]);
};
/* The stage that is next and QueenB beside it are whole, between the unit's card and the house */
const expectCurrentInView = async (page: Page) => {
  const [card, house, stage, bee] = await Promise.all(
    ['.unit', '.house', '.node.cur', '.buddy'].map((selector) => boxOf(page, selector)),
  );
  if (!card || !house || !stage || !bee) throw new Error('The three parts of the page should be drawn');
  for (const part of [stage, bee]) {
    expect(part.y).toBeGreaterThanOrEqual(card.bottom);
    expect(part.bottom).toBeLessThanOrEqual(house.y);
  }
};

for (const [width, height] of [
  [1280, 800],
  [390, 844],
  [320, 640],
] as const) {
  test(`the map opens at the current stage with QueenB beside it, and then leaves the scrolling to the player (${String(width)}px)`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width, height });
    const player = await newPlayer(page, request);
    await player.update({ beeChosen: true, currentUnitId: 'stranger' });
    const current = page.locator('.node.cur');

    /* A new student: the first stage, at the bottom of the path */
    await page.goto('/');
    await expect(page.getByRole('button', { name: /התחילי · שלב 1/ })).toBeVisible();
    const chatBee = page.locator('.bd');
    await chatBee.locator('.qb').waitFor();
    await expectCurrentInView(page);
    await expectPageFits(page);

    /* The chat bee is not over the companion, the house or the unit's card */
    const bee = await boxOf(page, '.bd');
    for (const selector of ['.buddy', '.house', '.unit']) {
      const part = await boxOf(page, selector);
      expect(
        bee.bottom <= part.y ||
          part.bottom <= bee.y ||
          bee.x + bee.width <= part.x ||
          part.x + part.width <= bee.x,
      ).toBe(true);
    }

    /* The wheel scrolls the map up to the certificate, the card and the house stay, and so does the map after it */
    const fixed = () => Promise.all(['.top', '.unit', '.house'].map((selector) => boxOf(page, selector)));
    const before = await fixed();
    const map = await boxOf(page, '.map-scroll');
    await page.mouse.move(map.x + map.width / 2, map.y + map.height / 2);
    await page.mouse.wheel(0, -5000);
    await expect.poll(() => mapTop(page)).toBe(0);
    expect(await fixed()).toEqual(before);
    await expectPageFits(page);
    await page.waitForTimeout(500);
    expect(await mapTop(page)).toBe(0);

    /* A returning student: the stage that is next, on a reload and on the way back from another page */
    await player.saveScore('stranger', 1, 30);
    await player.saveScore('stranger', 2, 30);
    await page.reload();
    await expect(page.getByRole('button', { name: /התחילי · שלב 3/ })).toBeVisible();
    await expectCurrentInView(page);
    for (let visit = 0; visit < 3; visit++) {
      await page.locator('.house').click();
      await expect(page).toHaveURL('/closet');
      await page.goBack();
      await expect(current).toBeVisible();
      await expectCurrentInView(page);
    }
  });
}

for (const [width, height, query] of [
  [1280, 800, ''],
  [390, 844, ''],
  [320, 640, ''],
  [390, 844, '?lang=en-XA'],
] as const) {
  test(`each unit has its name under its cell and opens at its own current stage (${String(width)}px${query})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width, height });
    const player = await newPlayer(page, request);
    const { units } = (await (await page.request.get('/api/units')).json()) as {
      units: { unit: { id: string } }[];
    };
    const [first, second] = units.map(({ unit }) => unit.id);
    if (!first || !second) throw new Error('The assigned student needs at least two units');
    await player.update({ beeChosen: true, currentUnitId: first });
    await player.saveScore(first, 1, 30);
    await player.saveScore(first, 2, 30);
    await page.goto(`/${query}`);

    const picks = page.locator('.unit-picks').getByRole('button');
    await expect(picks).toHaveCount(units.length);
    for (const pick of await picks.all()) {
      const [cell, name] = await Promise.all([
        pick.locator('.unit-pick-n').boundingBox(),
        pick.locator('.unit-pick-name').boundingBox(),
      ]);
      if (!cell || !name) throw new Error('Each unit has a cell and a name');
      expect(name.y).toBeGreaterThanOrEqual(cell.y + cell.height - 1);
      expect(Math.abs(name.x + name.width / 2 - (cell.x + cell.width / 2))).toBeLessThanOrEqual(1);
    }

    const expectShown = async (index: number, done: number) => {
      await expect(picks.nth(index)).toHaveAttribute('aria-current', 'true');
      await expect(page.locator('.unit-count')).toHaveText(`${String(done)}/4`);
      await expect(page.locator('.unit-cells .is-full')).toHaveCount(done);
      await expect(page.locator('.node.done')).toHaveCount(done);
      await expectCurrentInView(page);
      await expectPageFits(page);
    };
    await expectShown(0, 2);
    /* From either end of the map */
    for (const top of [0, 100_000]) {
      await page.locator('.map-scroll').evaluate((map, y) => {
        map.scrollTop = y;
      }, top);
      await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
      await picks.nth(1).click();
      await expectShown(1, 0);
      await picks.nth(0).click();
      await expectShown(0, 2);
    }
  });
}

test('many units scroll in their own row, and nothing else moves', async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  /* The page must not depend on how many units a class has */
  await page.route('**/api/units?*', async (route) => {
    const response = await route.fetch();
    const { units } = (await response.json()) as { units: { unit: { id: string } }[] };
    const many = Array.from({ length: 5 }, (_, copy) =>
      units.map((view) =>
        copy ? { ...view, unit: { ...view.unit, id: `${view.unit.id}-${String(copy)}` } } : view,
      ),
    ).flat();
    await route.fulfill({ response, json: { units: many } });
  });
  await page.goto('/');
  const row = page.locator('.unit-picks');
  await expect(row.getByRole('button').first()).toBeInViewport({ ratio: 1 });
  await expect(row.getByRole('button').last()).not.toBeInViewport();
  const top = await mapTop(page);
  await row.getByRole('button').last().focus();
  await expect(row.getByRole('button').last()).toBeInViewport({ ratio: 0.95 });
  expect(await mapTop(page)).toBe(top);
  await expectPageFits(page);
});
