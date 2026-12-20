// The rehearsal (docs/phone-catalog.md, section 20, B9): a board saved in the old card IDs, converted by the real tool
// on Postgres, opens in the real game in Hebrew and Arabic, on a computer and on a phone, as the student left it: five
// cards, two of them pairs found. The student and the board are made by backend/scripts/rehearsal-login.ts.
import { expect, test } from '@playwright/test';

const LOGIN = { idNumber: '000000098', password: 'beesafe-local' };
/* What the old board becomes: the new IDs of its five cards, and its two links */
const CARDS = ['gift', 'guilt', 'profile', 'school-msg', 'birthday-msg'];
const START = { he: 'בואו נתחיל בחקירה!', ar: 'هيا نبدأ التحقيق!' } as const;
const SIZES = { computer: { width: 1280, height: 800 }, phone: { width: 390, height: 844 } } as const;

for (const lang of ['he', 'ar'] as const)
  for (const [device, viewport] of Object.entries(SIZES))
    test(`the converted board opens as it was left, in ${lang}, on a ${device}`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize(viewport);
      const health = await page.request.get('/api/health');
      const headers = { Origin: new URL(health.url()).origin };
      expect((await page.request.post('/api/auth/login', { headers, data: LOGIN })).ok()).toBe(true);
      expect((await page.request.patch('/api/me', { headers, data: { beeChosen: true } })).ok()).toBe(true);

      const saved = (await (
        await page.request.get('/api/me/units/stranger/state/case', { headers })
      ).json()) as { state: { value: { cards: string[]; links: { a: string; b: string }[] } } };
      expect(saved.state.value.cards).toEqual(CARDS);
      expect(saved.state.value.links).toEqual([
        { a: 'gift', b: 'guilt' },
        { a: 'profile', b: 'school-msg' },
      ]);

      await page.goto(`/units/stranger/stages/1?lang=${lang}`);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await page.getByRole('button', { name: START[lang] }).click();
      /* The three cards in the two links leave the cards being worked on: one is left */
      await expect(page.locator('#links .linked')).toHaveCount(2);
      await expect(page.locator('#cards .evidence')).toHaveCount(1);
      await expect(page.getByRole('alert')).toHaveCount(0);
      await page.screenshot({ path: testInfo.outputPath(`board-${lang}-${device}.png`), fullPage: true });
    });
