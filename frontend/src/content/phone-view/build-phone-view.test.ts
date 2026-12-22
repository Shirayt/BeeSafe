// buildPhoneView knows no story. These cases are not Noa's: a valid case, however small or different, must come out
// as a complete view that the screens can render, with nothing thrown and every item of the catalog reachable.
import { problemsOfPhoneCase } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { buildPhoneView, CHAT_TONE_COUNT, EVENT_TONE_COUNT } from './build-phone-view.ts';
import { DEFAULTS, SHOP, SMALLEST } from './example-cases.ts';

describe.each([
  ['the smallest case', SMALLEST],
  ['a case of another story', SHOP],
] as const)('%s', (_name, phoneCase) => {
  test('is a valid v5 case', () => {
    expect(problemsOfPhoneCase(phoneCase)).toEqual([]);
  });

  test('comes out as a view without throwing, with every clue reachable by its id', () => {
    const view = buildPhoneView(phoneCase, {}, DEFAULTS);
    const reachable = JSON.stringify(view);
    for (const { id, clue } of phoneCase.items)
      if (clue === true) expect(reachable).toContain(`"id":"${id}"`);
    expect(view.pairs.map(({ a, b }) => [a, b])).toEqual(phoneCase.connections.map(({ a, b }) => [a, b]));
  });
});

describe('what a case leaves out', () => {
  const view = buildPhoneView(SMALLEST, {}, DEFAULTS);

  test('shows the game’s ordinary content in the apps it has nothing in, and no profile for the owner', () => {
    expect(view.instagram?.posts.length).toBeGreaterThan(0);
    expect(view.screenTime).toBeDefined();
    expect(view.calendar?.events.length).toBeGreaterThan(0);
    expect(view.myProfile).toBeUndefined();
  });

  test('gives background chats and events tones by position', () => {
    expect(view.threads.map(({ tone }) => tone)).toEqual([1, 2, 3]);
    expect(view.calendar?.events.map(({ tone }) => tone)).toEqual([1, 2, 3, 4]);
  });

  test('gets the language of the caller: the hints and the end, and the phone’s clock and day', () => {
    expect(view.hints).toMatchObject({ otherPair: 'Keep looking on the phone.', noPair: 'Link two items.' });
    expect(view.end.title).toBe('Case closed');
    expect(view.clock).toBe('09:41');
    expect(view.homeScreen.date).toBe('יום חמישי · 10.12');
  });

  test('shows the same home screen as every phone: twelve apps in their order, and the dock', () => {
    expect(view.apps.map(({ id }) => id)).toEqual([
      'messages',
      'pixo',
      'gallery',
      'image-search',
      'notes',
      'browser',
      'screen-time',
      'settings',
      'instagram',
      'mail',
      'calls',
      'calendar',
    ]);
    expect(view.dock).toEqual(['messages', 'gallery', 'browser', 'settings']);
  });

  test('lets a case name an app and give it a badge, and nothing else about the home screen', () => {
    const named = buildPhoneView(
      { ...SMALLEST, phone: { apps: [{ app: 'mail', name: 'Post', badge: 3 }] } },
      {},
      DEFAULTS,
    );
    expect(named.apps.find(({ id }) => id === 'mail')).toEqual({ id: 'mail', name: 'Post', badge: 3 });
    expect(named.apps.map(({ id }) => id)).toEqual(view.apps.map(({ id }) => id));
    expect(named.dock).toEqual(view.dock);
  });
});

describe('a case with the parts Noa’s has none of', () => {
  const view = buildPhoneView(SHOP, {}, DEFAULTS);

  test('shows a page the browser showed, with its site', () => {
    expect(view.webHistory).toEqual([
      {
        id: 'page',
        clue: true,
        query: 'Sneakers, 90% off',
        time: '',
        site: 'shoes-4u.example',
        visual: 'sunset',
      },
    ]);
  });

  test('shows a screenshot in the gallery, as a photo', () => {
    expect(view.photos.map(({ id, title }) => [id, title])).toEqual([['shot', 'Receipt']]);
  });

  test('names a chat’s initial and tone, and its list line, from its position', () => {
    const [seller] = view.threads;
    expect(seller).toMatchObject({ initial: 'D', preview: 'Pay me first', tone: 1 });
  });

  test('opens the calendar on the phone’s day, and keeps the guiding question of a link', () => {
    expect(view.calendar?.today).toBe('2026-05-04');
    expect(view.hints.byPair).toEqual({ l1: 'Where is the page from?', l2: 'What did she send?' });
  });

  describe('positioned tones', () => {
    test('cycle after five chats and six calendar events', () => {
      const threads = Array.from({ length: CHAT_TONE_COUNT + 1 }, (_, index) => ({
        id: `chat-${String(index)}`,
        name: `Chat ${String(index)}`,
        kind: 'private' as const,
        color: '#000000',
      }));
      const events = Array.from({ length: EVENT_TONE_COUNT + 1 }, (_, index) => ({
        id: `event-${String(index)}`,
        app: 'calendar' as const,
        type: 'event' as const,
        text: `Event ${String(index)}`,
        isoDate: `2026-12-${String(index + 1).padStart(2, '0')}`,
        color: '#000000',
      }));
      const view = buildPhoneView({ ...SHOP, threads, items: [...SHOP.items, ...events] }, {}, DEFAULTS);

      expect(view.threads.map(({ tone }) => tone)).toEqual([1, 2, 3, 4, 5, 1]);
      expect(view.calendar?.events.map(({ tone }) => tone)).toEqual([1, 2, 3, 4, 5, 6, 1, 2]);
      expect(JSON.stringify(view.threads)).not.toContain('"color"');
      expect(JSON.stringify(view.calendar?.events)).not.toContain('"color"');
    });
  });

  test('splits the text of the brief and the lesson into paragraphs', () => {
    expect(view.brief.message).toEqual(['Ron bought sneakers.', 'Find how.']);
    expect(view.conclusion).toEqual(['First line.', 'Second line.']);
  });

  test('uses the phone’s default day when the case sets none', () => {
    const { phone: _phone, ...withoutPhone } = SHOP;
    expect(buildPhoneView(withoutPhone, {}, DEFAULTS).calendar?.today).toBe('2026-12-10');
  });
});
