// The ordinary content of an empty app. It is the game's: the same for every unit and every visit, never evidence,
// never about anybody in a story, and valid v5, so the screens show it by the code that shows a case's own.
import { problemsOfPhoneCase, APPS, APP_IDS, type PhoneCase } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { buildPhoneView } from './build-phone-view.ts';
import { dayFrom, phoneBackground } from './background.ts';
import { PHONE_VIEW_DEFAULTS } from './defaults.ts';
import { DEFAULTS, SHOP, SMALLEST } from './example-cases.ts';

const TODAY = '2026-12-10';
const LANGS = ['he', 'ar'] as const;

describe.each(LANGS)('the background in %s', (lang) => {
  const background = phoneBackground(lang, TODAY);

  test('is valid v5, item by item, with the chats it needs', () => {
    const phoneCase = {
      ...SMALLEST,
      threads: background.threads,
      items: [...SMALLEST.items, ...background.items],
    };
    expect(problemsOfPhoneCase(phoneCase)).toEqual([]);
  });

  test('is never evidence: no clue, and its own ids', () => {
    for (const item of background.items) {
      expect(item.clue, item.id).toBeUndefined();
      expect(item.id.startsWith('bg-'), item.id).toBe(true);
    }
    expect(new Set(background.items.map(({ id }) => id)).size).toBe(background.items.length);
  });

  test('has something for every app, the image search by the photos it offers', () => {
    const apps = new Set(background.items.map(({ app }) => app));
    for (const app of APP_IDS) if (app !== 'image-search') expect(apps.has(app), app).toBe(true);
    expect(background.items.some((item) => item.searchable === true)).toBe(true);
    for (const item of background.items) expect(APPS[item.app].types).toContain(item.type);
  });

  test('is about nobody in a story', () => {
    const text = JSON.stringify(background);
    for (const name of ['נועה', 'דני', 'טליה', 'רותם', 'ليان', 'آدم', 'سارة', 'سما', 'ShopIL', 'Noa'])
      expect(text, name).not.toContain(name);
  });

  test('is the same on every visit', () => {
    expect(phoneBackground(lang, TODAY)).toEqual(background);
  });
});

test('the Arabic has no Hebrew letters, and the Hebrew no Arabic ones', () => {
  expect(JSON.stringify(phoneBackground('ar', TODAY))).not.toMatch(/[\u0590-\u05FF]/);
  expect(JSON.stringify(phoneBackground('he', TODAY))).not.toMatch(/[\u0600-\u06FF]/);
});

test('its calendar follows the phone’s day, by the calendar and not the clock', () => {
  expect(dayFrom('2026-12-30', 3)).toBe('2027-01-02');
  expect(dayFrom('2028-02-27', 3)).toBe('2028-03-01');
  expect(dayFrom('2026-12-10', -12)).toBe('2026-11-28');
  const days = phoneBackground('he', '2026-03-30').items.filter(({ type }) => type === 'event');
  expect(days.map(({ isoDate }) => isoDate)).toEqual([
    '2026-03-31',
    '2026-04-02',
    '2026-04-04',
    '2026-04-08',
  ]);
});

describe('in the view', () => {
  test.each(LANGS)(
    'only an empty app gets it: a case’s own content is never touched or mixed with it (%s)',
    (lang) => {
      const defaults = PHONE_VIEW_DEFAULTS[lang];
      /* SHOP has its own chats, mail, gallery, browser and notes; it has no Instagram, calls or settings */
      const view = buildPhoneView(SHOP, {}, defaults);
      expect(view.threads.map(({ id }) => id)).toEqual(['seller']);
      expect(view.records.mail.map(({ id }) => id)).toEqual(['mail-1']);
      expect(view.photos.map(({ id }) => id)).toEqual(['shot']);
      expect(view.webHistory.map(({ id }) => id)).toEqual(['page']);
      expect(JSON.stringify(view.notes)).not.toContain('bg-');
      expect(view.instagram?.posts.every(({ id }) => id.startsWith('bg-'))).toBe(true);
      expect(view.records.calls.every(({ id }) => id.startsWith('bg-'))).toBe(true);
      expect(view.settings.length).toBeGreaterThan(0);
    },
  );

  test('a case with an id of its own that a background item has keeps its own', () => {
    const clash: PhoneCase = {
      ...SMALLEST,
      items: [
        ...SMALLEST.items,
        { id: 'bg-mail-1', app: 'mail', type: 'email', from: 'x', subject: 'y', text: 'z' },
      ],
    };
    const view = buildPhoneView(clash, {}, DEFAULTS);
    expect(view.records.mail.filter(({ id }) => id === 'bg-mail-1')).toHaveLength(1);
    expect(view.records.mail).toHaveLength(1);
  });

  test('nothing of it can be collected: the board’s items are the case’s clues and no more', async () => {
    const { caseItems } = await import('../../pages/stage/phone-investigation/case-items.ts');
    const view = buildPhoneView(SMALLEST, {}, DEFAULTS);
    const items = caseItems(view, ((key: string) => key) as never);
    expect([...items.keys()].sort()).toEqual(
      SMALLEST.items
        .filter(({ clue }) => clue === true)
        .map(({ id }) => id)
        .sort(),
    );
  });
});
