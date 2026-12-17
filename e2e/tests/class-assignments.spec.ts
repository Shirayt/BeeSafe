import type { ScoresResponse, StageNumber, TeacherClassesResponse } from '@beesafe/shared';
import { expect, test } from '@playwright/test';
import { playKingdom, playPhone, playSwarm, playTimeMachine } from '../support/demo-stages.ts';

test(
  'a teacher assigns units, the student finishes four games, and the teacher sees completion',
  { tag: '@webgl' },
  async ({ page, baseURL, browser }) => {
    test.setTimeout(240_000);
    const origin = String(baseURL);
    const login = await page.request.post('/api/auth/login', {
      headers: { Origin: origin },
      data: { idNumber: '000000002', password: 'beesafe-local' },
    });
    expect(login.ok()).toBe(true);
    const response = await page.request.get('/api/teacher/classes');
    const { readyUnits } = (await response.json()) as TeacherClassesResponse;
    const first = readyUnits.find((unit) => unit.id === 'bully');
    const second = readyUnits.find((unit) => unit.id !== first?.id);
    if (!first || !second) throw new Error('The demo needs two ready-made units');
    await page.goto('/teacher/dashboard');
    const classroom = page.getByRole('region', { name: 'כיתת הדמו' });
    await expect(classroom.getByText('עדיין לא הוקצו יחידות לכיתה.')).toBeVisible();
    await expect(page.getByText('תצוגת דוגמה · הנתונים שלהלן להמחשה בלבד')).toBeVisible();
    const picker = classroom.getByLabel('בחירת יחידה');
    const assign = classroom.getByRole('button', { name: 'הקצאת יחידה', exact: true });
    await expect(assign).toBeDisabled();
    await picker.selectOption(first.id);
    await assign.click();
    await expect(classroom.locator('.class-assignment-confirmation')).toContainText('הוקצתה לכיתה');
    await assign.click();
    await expect(classroom.locator('.class-assignment-confirmation')).toContainText('כבר הוקצתה');
    await picker.selectOption(second.id);
    await assign.click();
    await expect(classroom.locator('.class-assignment-confirmation')).toContainText(second.title);
    await page.reload();
    await expect(classroom.getByRole('listitem')).toHaveText([first.title, second.title]);
    const progress = classroom.getByRole('region', { name: first.title, exact: true });
    const secondProgress = classroom.getByRole('region', { name: second.title, exact: true });
    await expect(progress).toContainText('0 מתוך 4 שלבים');
    const student = await browser.newPage({
      baseURL: origin,
      locale: 'he-IL',
      viewport: { width: 900, height: 700 },
    });
    await student.addInitScript(() => {
      Math.random = () => 0.42;
    });
    try {
      expect(
        (
          await student.request.post('/api/auth/login', {
            headers: { Origin: origin },
            data: { idNumber: '000000001', password: 'beesafe-local' },
          })
        ).ok(),
      ).toBe(true);
      expect(
        (
          await student.request.patch('/api/me', {
            headers: { Origin: origin },
            data: { beeChosen: true, currentUnitId: first.id },
          })
        ).ok(),
      ).toBe(true);
      const saved = async (stage: StageNumber) => {
        await expect
          .poll(async () => {
            const response = await student.request.get('/api/me/scores');
            const { scores } = (await response.json()) as ScoresResponse;
            return scores.some((score) => score.unitId === first.id && score.stage === stage);
          })
          .toBe(true);
      };
      await student.goto('/');
      await student.getByRole('button', { name: /שלב 1/ }).click();
      await playPhone(student);
      await saved(1);
      await student.clock.install({ time: new Date('2026-12-01T10:00:00Z') });
      await student.clock.pauseAt(new Date('2026-12-01T10:00:05Z'));
      await playKingdom(student);
      await saved(2);
      await playTimeMachine(student);
      await saved(3);
      await playSwarm(student);
      await saved(4);
    } finally {
      await student.context().close();
    }
    await page.getByRole('link', { name: 'פיד אנשי חינוך' }).click();
    await expect(page).toHaveURL('/teacher/feed');
    await page.getByRole('link', { name: 'הכיתות שלי' }).click();
    await expect(page).toHaveURL('/teacher/dashboard');
    await expect(progress).toContainText('4 מתוך 4 שלבים');
    await expect(progress.getByText('הושלם', { exact: true })).toBeVisible();
    await expect(secondProgress).toContainText('0 מתוך 4 שלבים');
    await page.reload();
    await expect(progress).toContainText('4 מתוך 4 שלבים');
  },
);
