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

test('the first visit: QueenB is dressed in her welcome, and the map remembers her on the next visit', async ({
  page,
  request,
}) => {
  await newPlayer(page, request);
  await page.goto('/');
  /* The way to be spoken to is chosen already, so her welcome goes on from dressing her */
  await expect(page).toHaveURL('/welcome');
  await expect(page.getByText('שלב 3 מתוך 5')).toBeVisible();
  await page.getByRole('button', { name: 'לבנדר' }).click();
  await page.getByRole('tab', { name: 'לראש' }).click();
  await page.getByRole('button', { name: 'כתר' }).click();
  await page.getByRole('button', { name: 'המשך' }).click();
  await page.getByRole('button', { name: 'המשך' }).click();
  await page.getByRole('button', { name: 'יוצאים למסע' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.locator('.node.cur')).toBeInViewport({ ratio: 1 });

  await page.reload();
  await expect(page.getByRole('button', { name: /התחילי · שלב 1/ })).toBeVisible();
  await expect(page).toHaveURL('/');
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

const boxOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`${selector} should be on the page`);
  return { ...box, bottom: box.y + box.height };
};
type Box = Awaited<ReturnType<typeof boxOf>>;
const apart = (a: Box, b: Box) =>
  a.bottom <= b.y || b.bottom <= a.y || a.x + a.width <= b.x || b.x + b.width <= a.x;
/* The page scrolls as one, down only: nothing in it has a scroll of its own, but the row of units to the side */
const expectOnePageScroll = async (page: Page) => {
  expect(
    await page.evaluate(() => {
      const { scrollHeight, scrollWidth, clientHeight, clientWidth } = document.documentElement;
      const inner = [...document.querySelectorAll('body *')].filter((element) => {
        const { overflowY } = getComputedStyle(element);
        return /auto|scroll/.test(overflowY) && element.scrollHeight > element.clientHeight + 1;
      });
      return [scrollHeight > clientHeight, scrollWidth - clientWidth, inner.length];
    }),
  ).toEqual([true, 0, 0]);
};

for (const [width, height] of [
  [1280, 800],
  [390, 844],
  [320, 640],
] as const) {
  test(`the page opens at its top with the units and the first stage, and scrolls as one down the path (${String(width)}px)`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width, height });
    const player = await newPlayer(page, request);
    await player.update({ beeChosen: true, currentUnitId: 'stranger' });

    /* A new student: the first stage, at the top of the path, under the unit's card */
    await page.goto('/');
    const first = page.getByRole('button', { name: /התחילי · שלב 1/ });
    /* Whole, but on the smallest phone, where QueenB's house before it leaves room for most of it */
    await expect(first).toBeInViewport({ ratio: width === 320 ? 0.5 : 1 });
    await page.locator('.bd .qb').waitFor();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    const card = await boxOf(page, '.unit');
    expect((await boxOf(page, '.node')).y).toBeGreaterThanOrEqual(card.bottom);
    await expectOnePageScroll(page);

    /* QueenB's house on its cloud: beside the units on a wide screen, between them and the path on a phone */
    const house = await boxOf(page, '.house');
    const firstStage = await boxOf(page, '.node');
    expect(apart(house, card)).toBe(true);
    expect(apart(house, firstStage)).toBe(true);
    if (width >= 980) expect(house.y).toBeLessThan(card.bottom);
    else {
      expect(house.y).toBeGreaterThanOrEqual(card.bottom);
      expect(house.bottom).toBeLessThanOrEqual(firstStage.y);
    }

    /* From the first stage down to the certificate */
    const tops = await page
      .locator('.node')
      .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().top));
    expect(tops).toHaveLength(5);
    expect(tops).toEqual([...tops].sort((a, b) => a - b));

    /* The chat bee is not over QueenB on the path, the unit's card or the house */
    const bee = await boxOf(page, '.bd');
    for (const selector of ['.buddy', '.unit', '.house'])
      expect(apart(bee, await boxOf(page, selector))).toBe(true);

    /* The wheel scrolls the whole page, the card with it, down to the certificate */
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.wheel(0, 5000);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: /התעודה שלי/ })).toBeInViewport();
    const cardNow = await boxOf(page, '.unit');
    expect(cardNow.y).toBeLessThan(card.y);
    /* The house stays in sight beside the path on a wide screen, and goes up with the page on a phone */
    const houseNow = await boxOf(page, '.house');
    if (width >= 980) expect(houseNow.y).toBeCloseTo(16, 0);
    else expect(house.y - houseNow.y).toBeCloseTo(card.y - cardNow.y, 0);

    /* A returning student: the page still opens at its top, and the closet is in the header */
    await player.saveScore('stranger', 1, 30);
    await player.saveScore('stranger', 2, 30);
    await page.reload();
    await expect(page.getByRole('button', { name: /התחילי · שלב 3/ })).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page
      .locator('header')
      .getByRole('link', { name: /הארון של QueenB/ })
      .click();
    await expect(page).toHaveURL('/closet');
    await page.goBack();
    await expect(page.getByRole('button', { name: /התחילי · שלב 3/ })).toBeVisible();
    await page.locator('.house').click();
    await expect(page).toHaveURL('/closet');
    await page.goBack();
    await expect(page.getByRole('button', { name: /התחילי · שלב 3/ })).toBeVisible();
    await expectOnePageScroll(page);
  });
}

for (const [width, height, query] of [
  [1280, 800, ''],
  [390, 844, ''],
  [320, 640, ''],
  [390, 844, '?lang=en-XA'],
] as const) {
  test(`each unit is a card with its honey cell and its name under it (beside it in the list on a computer), and opens its own map (${String(width)}px${query})`, async ({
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
    const sizes = new Set<string>();
    for (const pick of await picks.all()) {
      const [box, cell, name] = await Promise.all([
        pick.boundingBox(),
        pick.locator('.unit-hex').boundingBox(),
        pick.locator('.unit-pick-name').boundingBox(),
      ]);
      if (!box || !cell || !name) throw new Error('Each unit has a card, a cell and a name');
      sizes.add(`${String(Math.round(box.width))}x${String(Math.round(box.height))}`);
      if (width >= 960) {
        /* A computer: a list beside the map, each name after its cell in the reading direction, level with it */
        if (query) expect(name.x).toBeGreaterThanOrEqual(cell.x + cell.width - 1);
        else expect(name.x + name.width).toBeLessThanOrEqual(cell.x + 1);
        expect(Math.abs(name.y + name.height / 2 - (cell.y + cell.height / 2))).toBeLessThanOrEqual(1);
      } else {
        expect(name.y).toBeGreaterThanOrEqual(cell.y + cell.height - 1);
        expect(Math.abs(name.x + name.width / 2 - (cell.x + cell.width / 2))).toBeLessThanOrEqual(1);
      }
    }
    /* On a computer the units are one under the other, beside the unit's card and its map */
    if (width >= 960) {
      const [firstPick, secondPick] = await Promise.all([
        picks.nth(0).boundingBox(),
        picks.nth(1).boundingBox(),
      ]);
      if (!firstPick || !secondPick) throw new Error('Two units are listed');
      expect(secondPick.y).toBeGreaterThanOrEqual(firstPick.y + firstPick.height);
      const unitsCard = await boxOf(page, '.units-card');
      expect(apart(unitsCard, await boxOf(page, '.unit'))).toBe(true);
      /* Each one as wide as the card, 8px inside its 1px edge on both sides */
      expect(firstPick.x - unitsCard.x).toBeCloseTo(9, 0);
      expect(unitsCard.x + unitsCard.width - (firstPick.x + firstPick.width)).toBeCloseTo(9, 0);
    }
    /* Every card the same size */
    expect(sizes.size).toBe(1);

    /* The class pill is next to the unit's name when the row has room for both, and right under it when not */
    const [title, pill] = await Promise.all([boxOf(page, '.unit-now h1'), boxOf(page, '.unit-now .assign')]);
    if (width >= 980) expect(pill.y + pill.height / 2).toBeGreaterThan(title.y);
    if (width >= 980) expect(pill.y + pill.height / 2).toBeLessThan(title.bottom);
    else expect(pill.y).toBeGreaterThanOrEqual(title.y);
    expect(pill.bottom).toBeLessThanOrEqual((await boxOf(page, '.unit-now > p')).y);

    const expectShown = async (index: number, done: number) => {
      await expect(picks.nth(index)).toHaveAttribute('aria-current', 'true');
      await expect(picks.nth(index).locator('.unit-hex-text').first()).toContainText(`${String(done * 25)}%`);
      /* The unit's card says how far she got to a screen reader only: no count and no cells are seen in it */
      await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(done));
      await expect(page.locator('#ucard').getByText(`${String(done)}/4`)).toHaveCount(0);
      await expect(page.locator('.unit .hex')).toHaveCount(0);
      await expect(page.locator('.node.done')).toHaveCount(done);
      await expectOnePageScroll(page);
    };
    await expectShown(0, 2);
    await picks.nth(1).click();
    await expectShown(1, 0);
    /* Its own map: its first stage is the one to start */
    await expect(page.locator('.node').first()).toHaveClass(/\bcur\b/);
    await picks.nth(0).click();
    await expectShown(0, 2);
  });
}

for (const query of ['', '?lang=en-XA']) {
  test(`many units scroll in their own row, with arrows at the ends that have more, and the page does not move (${query || 'he'})`, async ({
    page,
    request,
  }) => {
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
    await page.goto(`/${query}`);
    const row = page.locator('.unit-picks');
    const buttons = row.getByRole('button');
    await expect(buttons.first()).toBeVisible();
    const count = await buttons.count();
    expect(count).toBeGreaterThan(8);
    await expect(page.locator('.units-count')).toContainText(String(count));
    await expect(buttons.first()).toBeInViewport({ ratio: 1 });
    await expect(buttons.last()).not.toBeInViewport();
    /* The card after the last one seen shows in part */
    const seen = await row.evaluate((list) => {
      const edge = list.getBoundingClientRect();
      return [...list.querySelectorAll('button')].map((card) => {
        const box = card.getBoundingClientRect();
        return (Math.min(box.right, edge.right) - Math.max(box.left, edge.left)) / box.width;
      });
    });
    const cut = seen.find((part) => part < 0.98);
    expect(cut).toBeGreaterThan(0.3);
    expect(cut).toBeLessThan(0.7);
    /* Both arrows and the bar under the row; an arrow works only towards more cards */
    const [before, after] = [page.locator('.unit-arrow.is-before'), page.locator('.unit-arrow.is-after')];
    await expect(page.locator('.unit-scroll')).toBeVisible();
    await expect(before).toBeDisabled();
    await expect(after).toBeEnabled();
    const thumb = () => page.locator('.unit-scroll i').evaluate((bar) => bar.getBoundingClientRect().x);
    const thumbAtStart = await thumb();
    await after.click();
    await expect(before).toBeEnabled();
    await expect.poll(() => row.evaluate((list) => Math.abs(list.scrollLeft))).toBeGreaterThan(100);
    /* The bar moves the way the page is read: to the left in Hebrew, to the right from left to right */
    if (query) await expect.poll(thumb).toBeGreaterThan(thumbAtStart);
    else await expect.poll(thumb).toBeLessThan(thumbAtStart);
    await buttons.last().focus();
    await expect(buttons.last()).toBeInViewport({ ratio: 0.95 });
    await expect(after).toBeDisabled();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expectOnePageScroll(page);
  });
}

test('the header’s closet, language and look are on the map and in a stage, and stay from page to page', async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true, currentUnitId: 'stranger' });
  await page.goto('/units/stranger/stages/1');
  const header = page.locator('header');
  await expect(header.getByRole('link', { name: 'הארון של QueenB' })).toBeVisible();
  await header.getByRole('button', { name: 'מעבר לתצוגה כהה' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await header.getByRole('link', { name: 'חזרה למפה' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(header.getByRole('button', { name: 'מעבר לתצוגה בהירה' })).toBeVisible();

  await header.getByRole('combobox', { name: 'שפה' }).selectOption('ar');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('.units h2')).toHaveText('وحداتي');
  await header.getByRole('link', { name: 'خزانة QueenB' }).click();
  await expect(page).toHaveURL('/closet');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
});
