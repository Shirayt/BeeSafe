// Arabic in a real browser: chosen on the login page, kept after signing in, switched back and forth on the account
// page without losing progress, drawn in the bundled Tajawal, and without sideways scrolling on a computer or a phone.
import { expect, test, type Page } from '@playwright/test';
import { credentialsFor, newPlayer } from '../support/player.ts';
import { friendSpot, untilShown } from '../support/swarm.ts';

const html = (page: Page) => page.locator('html');

/** The faces the page has loaded for Arabic letters, and every font request that left the site */
async function arabicFonts(page: Page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts]
      .filter((face) => face.status === 'loaded' && /U\+6/i.test(face.unicodeRange))
      .map((face) => `${face.family.replaceAll('"', '')} ${face.weight}`);
  });
}

test('Arabic chosen on the login page stays after signing in, in Tajawal from the site itself', async ({
  page,
  request,
  baseURL,
}) => {
  const outside: string[] = [];
  page.on('request', (sent) => {
    const url = new URL(sent.url());
    if (sent.resourceType() === 'font' && url.origin !== new URL(String(baseURL)).origin)
      outside.push(sent.url());
  });
  const credentials = await credentialsFor(request, String(baseURL), 'student');
  await page.goto('/login');
  await page.getByRole('combobox', { name: 'שפה' }).selectOption('ar');
  await expect(html(page)).toHaveAttribute('lang', 'ar');
  await expect(html(page)).toHaveAttribute('dir', 'rtl');
  await expect(page).toHaveTitle('تسجيل الدخول إلى BeeSafe');
  await page.getByLabel('رقم الهوية').fill(credentials.idNumber);
  await page.getByLabel('كلمة المرور', { exact: true }).fill(credentials.password);
  await page.getByRole('button', { name: 'تسجيل الدخول', exact: true }).click();

  await expect(page).toHaveURL('/');
  await expect(page).toHaveTitle('BeeSafe · مساري');
  await expect(html(page)).toHaveAttribute('lang', 'ar');
  await expect(html(page)).toHaveAttribute('dir', 'rtl');
  expect(await arabicFonts(page)).toEqual(
    expect.arrayContaining([expect.stringMatching(/^(Rubik|Fredoka|Nunito) /)]),
  );
  await page.reload();
  await expect(page).toHaveTitle('BeeSafe · مساري');
  expect(outside).toEqual([]);
});

test('switching Hebrew → Arabic → Hebrew on the account page keeps the session and the progress', async ({
  page,
  request,
}) => {
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  const { units } = (await (await page.request.get('/api/units')).json()) as {
    units: { unit: { id: string } }[];
  };
  const unitId = units[0]?.unit.id;
  if (!unitId) throw new Error('The student needs an assigned unit');
  await player.saveScore(unitId, 1, 70);
  const scores = async () => (await (await page.request.get('/api/me/scores')).json()) as unknown;
  const before = await scores();

  await page.goto('/');
  await expect(page).toHaveTitle('BeeSafe · המסלול שלי');
  await expect(page.getByRole('button', { name: /^שלב 1: .+ · הושלם$/ })).toBeVisible();

  await page.goto('/account');
  await page.getByRole('combobox', { name: 'שפה' }).selectOption('ar');
  await expect(page.getByRole('button', { name: 'تسجيل الخروج' })).toBeVisible();
  await page.goto('/');
  await expect(page).toHaveTitle('BeeSafe · مساري');
  await expect(page.getByRole('button', { name: /^المرحلة 1: .+ · مكتملة$/ })).toBeVisible();
  expect(await scores()).toEqual(before);

  await page.goto('/account');
  await page.getByRole('combobox', { name: 'اللغة' }).selectOption('he');
  await expect(page.getByRole('button', { name: 'יציאה מהחשבון' })).toBeVisible();
  await page.goto('/');
  await expect(page).toHaveTitle('BeeSafe · המסלול שלי');
  await expect(html(page)).toHaveAttribute('dir', 'rtl');
  await expect(html(page)).toHaveAttribute('lang', 'he');
  await expect(page.getByRole('button', { name: /^שלב 1: .+ · הושלם$/ })).toBeVisible();
  expect(await scores()).toEqual(before);
});

for (const width of [1280, 390, 320]) {
  test(`Arabic pages have no sideways scrolling at ${String(width)}px`, async ({
    page,
    request,
  }, testInfo) => {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : 844 });
    const shoot = async (name: string) => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      await page.screenshot({ path: testInfo.outputPath(`ar-${name}-${String(width)}.png`), fullPage: true });
      expect(overflow, name).toBeLessThanOrEqual(0);
    };
    await page.goto('/login?lang=ar');
    await expect(page.getByLabel('رقم الهوية')).toBeVisible();
    await shoot('login');

    const student = await newPlayer(page, request);
    await student.update({ beeChosen: true });
    const { units } = (await (await page.request.get('/api/units')).json()) as {
      units: { unit: { id: string } }[];
    };
    const unitId = units[0]?.unit.id;
    if (!unitId) throw new Error('The student needs an assigned unit');
    await page.goto('/?lang=ar');
    await expect(page).toHaveTitle('BeeSafe · مساري');
    await shoot('map');
    await page.goto('/closet');
    await expect(page).toHaveTitle('BeeSafe · خزانة QueenB');
    await shoot('closet');
    await page.goto('/account');
    await expect(page.getByRole('button', { name: 'تسجيل الخروج' })).toBeVisible();
    await shoot('account');
    await page.goto(`/units/${unitId}/stages/1`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await shoot('stage1-brief');

    await newPlayer(page, request, 'teacher');
    await page.goto('/teacher/dashboard');
    await expect(page).toHaveTitle('BeeSafe · واجهة المعلمين');
    await shoot('dashboard');
  });
}

test('stage 1 in Arabic: Layan and Adam, the same evidence links solve the case, with no Hebrew on the board', async ({
  page,
  request,
}) => {
  await page.route('**/storage/v1/object/public/phone-images/**', (route) =>
    route.fulfill({ status: 404, body: '' }),
  );
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  await page.goto('/units/stranger/stages/1?lang=ar');
  await page.getByRole('button', { name: 'هيا نبدأ التحقيق!' }).click();
  await expect(page.locator('.home .apps')).toBeVisible();

  const open = async (app: string, arg?: string) => {
    await page.locator('#homeBtn').click();
    await page.locator(`.apps [data-go="${app}"]`).click();
    if (arg) await page.locator(`#view [data-go="${app}"][data-arg="${arg}"]`).click();
  };
  const link = async (a: string, b: string, answer: string) => {
    await page.locator(`[data-connect="${a}"]`).click();
    await page.locator(`[data-connect="${b}"]`).click();
    await page.getByLabel(answer).check();
    await page.getByRole('button', { name: 'فحص الرابط' }).click();
    await expect(page.locator('#linkEditor .link-status')).toContainText('أحسنتِ!');
  };

  await open('pixo');
  await page.locator('[data-collect="pixo/me"]').click();
  await open('pixo', 'notifications');
  await page.locator('[data-collect="pixo/notifications/1"]').click();
  await open('instagram', '0');
  await page.locator('[data-collect="instagram/post/0"]').click();
  await open('msgs', 'dani');
  await expect(page.locator('#view')).toContainText('آدم');
  await expect(page.locator('#view')).toContainText('مدرسة "التاج"');
  for (const key of ['msgs/dani/3/2', 'msgs/dani/2/0', 'msgs/dani/2/1'])
    await page.locator(`[data-collect="${key}"]`).click();
  await expect(page.locator('#cards .evidence')).toHaveCount(6);

  await link('pixo/me', 'msgs/dani/2/1', 'ربما عرف آدم في أي مدرسة تدرس ليان من صورة ملفها الشخصي.');
  await link(
    'instagram/post/0',
    'msgs/dani/2/0',
    'ربما عرف آدم تاريخ عيد ميلاد ليان من المنشور العام على Instagram.',
  );
  await expect(page.locator('#reveal')).toHaveCount(0);
  await link(
    'pixo/notifications/1',
    'msgs/dani/3/2',
    'يستخدم آدم الهدية ليجعل ليان تشعر بأنها مدينة له بشيء، وليضغط عليها.',
  );
  await expect(page.locator('#reveal')).toBeVisible();
  await expect(page.locator('#xpEnd')).toHaveText('140 XP');
  expect(await page.locator('main').innerText()).not.toMatch(/[֐-׿]/);
  await expect
    .poll(
      async () =>
        (await page.request.get('/api/me/scores', { headers: player.headers })).json() as Promise<unknown>,
    )
    .toMatchObject({ scores: [{ unitId: 'stranger', stage: 1, bestXp: 140 }] });
});

const HEBREW = /[֐-׿]/;

test('stage 4 in Arabic: the server’s unit names Maya, and the end says so without Hebrew', async ({
  page,
  request,
}) => {
  await page.clock.install({ time: new Date('2026-12-01T10:00:00Z') });
  await page.clock.pauseAt(new Date('2026-12-01T10:00:05Z'));
  await page.addInitScript(() => {
    Math.random = () => 0.42;
  });
  const player = await newPlayer(page, request);
  await player.update({ beeChosen: true });
  await page.goto('/units/stranger/stages/4?lang=ar');
  const start = page.getByRole('button', { name: 'الطيران مع QueenB' });
  await untilShown(page, start);
  await start.click();
  const ready = page.getByRole('dialog', { name: 'جاهزة؟' });
  await untilShown(page, ready);
  await ready.getByRole('button', { name: 'لنطِر!' }).click();
  await page.clock.runFor(81_000);
  await expect(page.locator('#hTime')).toHaveText('إلى مايا');
  const friend = await friendSpot(page);
  await page.mouse.click(friend.x, friend.y);
  await page.clock.runFor(8000);
  const unlocked = page.getByRole('dialog', { name: 'فُتحت قطعة جديدة' });
  await untilShown(page, unlocked);
  await unlocked.getByRole('button', { name: 'لاحقًا' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'مايا والسرب معًا' })).toBeVisible();
  expect(await page.locator('main').innerText()).not.toMatch(HEBREW);
});

test('in Arabic the teacher sees the server’s units translated, with the same IDs, and the bully unit’s friend is Mazen', async ({
  page,
  request,
}) => {
  await newPlayer(page, request, 'teacher');
  const { units } = (await (await page.request.get('/api/units?lang=ar')).json()) as {
    units: { unit: { id: string; lang: string; title: string } }[];
  };
  expect(units.map(({ unit }) => [unit.id, unit.lang])).toEqual([
    ['stranger', 'ar'],
    ['bully', 'ar'],
    ['share', 'ar'],
    ['feed', 'ar'],
  ]);
  await page.goto('/?lang=ar');
  await expect(page).toHaveTitle('BeeSafe · مساري');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('الغريب اللطيف أكثر من اللازم');
  /* The other units, in the list the map opens */
  for (const title of ['كلمات تجرح', 'ماذا أشارك', 'الفيد وأنا'])
    await expect(page.getByText(title).first()).toBeAttached();
  await expect(page.getByText('מילים שפוגעות')).toHaveCount(0);

  await page.goto('/units/bully/stages/4');
  await expect(page.getByRole('button', { name: 'الطيران مع QueenB' })).toBeVisible();
  await expect(page.locator('main')).toContainText('مازن');
  expect(await page.locator('main').innerText()).not.toMatch(HEBREW);
});

test('the educator feed in Arabic: the posts, their tags and what suits the class', async ({
  page,
  request,
}) => {
  await newPlayer(page, request, 'teacher');
  await page.goto('/teacher/feed?lang=ar');
  const fit = page.locator('#fit');
  await expect(fit.getByRole('heading', { level: 2 })).toContainText('انتحال الهوية');
  await expect(fit.getByRole('heading', { level: 3 })).toHaveText([
    'من يكتب حقًا؟',
    'الحساب الثاني',
    'الرمز الذي لا نرسله لأحد',
  ]);
  await page.locator('#chips').getByRole('button', { name: 'التنمّر' }).click();
  await expect(page.locator('article.post:visible')).toHaveCount(1);
  await expect(page.locator('article.post:visible')).toContainText('كلمات تجرح');
  expect(await page.locator('main').innerText()).not.toMatch(HEBREW);
});
