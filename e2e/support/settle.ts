// Makes a page stand still for a screenshot, so two of the same page are the same.
import type { Page } from '@playwright/test';

/* QueenB's bubble comes and goes by timers (a greeting after 0.9 s, for 4.8 s), so it is out of every screenshot, on both
   pages. Her bee and her chat are compared */
const TIMED_BUBBLE = '.bd-say { display: none !important; }';

/** Waits until the page is ready for a screenshot: her bee drawn, and the fonts and pictures loaded */
export async function settle(page: Page): Promise<void> {
  /* QueenB's bee is loaded after the page, so the new app may not have drawn her yet. A page without her waits the
     few seconds out */
  await page
    .locator('.bd .qb')
    .first()
    .waitFor({ timeout: 4000 })
    .catch(() => undefined);
  await page.addStyleTag({ content: TIMED_BUBBLE });
  await page.evaluate(async () => {
    await document.fonts.ready;
    /* A picture that loads late moves what is under it */
    const loading = [...document.images]
      .filter((image) => !image.complete)
      .map(
        (image) =>
          new Promise<void>((done) => {
            image.addEventListener('load', () => {
              done();
            });
            image.addEventListener('error', () => {
              done();
            });
          }),
      );
    await Promise.all(loading);
  });
}

/** A whole page, still: no animation and no caret */
export async function screenshot(page: Page): Promise<Buffer> {
  await settle(page);
  return page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' });
}
