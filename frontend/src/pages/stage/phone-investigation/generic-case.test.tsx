import type { AppId } from '@beesafe/shared';
// The screens run any case, not Noa's. Each case here is valid v5 and has parts Noa's lacks (or lacks most of what hers
// has); every app of its phone must open, and what is a clue in it must be collectible where it is shown.
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { buildPhoneView } from '../../../content/phone-view/build-phone-view.ts';
import { DEFAULTS, SHOP, SMALLEST } from '../../../content/phone-view/example-cases.ts';

import { createI18n } from '../../../i18n/i18n.ts';
import { renderWithProviders } from '../../../test/render.tsx';
import { caseItems } from './case-items.ts';
import { CollectContext, type Screen } from './collect-context.ts';
import { Phone } from './Phone.tsx';

const ALL_APPS: readonly AppId[] = [
  'messages',
  'instagram',
  'pixo',
  'gallery',
  'notes',
  'mail',
  'calls',
  'browser',
  'image-search',
  'screen-time',
  'calendar',
  'settings',
];

function open(phoneCase: typeof SHOP, screenToShow: Screen) {
  const story = buildPhoneView(phoneCase, {}, DEFAULTS);
  const items = caseItems(story, createI18n({ lng: 'he' }).t);
  const search = { scanned: new Set<string>(), onScanned: () => undefined };
  const rendered = renderWithProviders(
    <CollectContext value={{ items, onBoard: new Set(), collect: () => undefined }}>
      <Phone
        story={story}
        storyLang="en"
        screen={screenToShow}
        go={() => undefined}
        search={search}
        onHome={() => undefined}
      />
    </CollectContext>,
  );
  return { story, items, ...rendered };
}

test.each([
  ['the smallest case', SMALLEST],
  ['a case of another story', SHOP],
] as const)('%s: every app opens, empty or not, and the home screen has all twelve', (_name, phoneCase) => {
  for (const app of ALL_APPS) {
    const { unmount } = open(phoneCase, { app });
    expect(document.querySelector('#view'), app).not.toBeNull();
    unmount();
  }
  const { story } = open(phoneCase, { app: 'home' });
  expect(story.apps).toHaveLength(12);
  expect(screen.getAllByRole('button').length).toBeGreaterThanOrEqual(12);
});

test('every clue of a case is an item of the board', () => {
  for (const phoneCase of [SMALLEST, SHOP]) {
    const items = caseItems(buildPhoneView(phoneCase, {}, DEFAULTS), createI18n({ lng: 'he' }).t);
    const clues = phoneCase.items.filter(({ clue }) => clue === true).map(({ id }) => id);
    expect([...items.keys()].sort()).toEqual(clues.sort());
  }
});

test('a page the browser showed, a screenshot, a message and an email are collectible where they are shown', () => {
  const collectible = (arg: Screen, id: string) => {
    const { unmount } = open(SHOP, arg);
    const found = document.querySelector(`#view [data-item="${id}"]`);
    unmount();
    return found !== null;
  };
  expect(collectible({ app: 'browser' }, 'page')).toBe(true);
  expect(collectible({ app: 'gallery', arg: 'shot' }, 'shot')).toBe(true);
  expect(collectible({ app: 'messages', arg: 'seller' }, 'price')).toBe(true);
  expect(collectible({ app: 'mail', arg: 'mail-1' }, 'mail-1')).toBe(true);
});

test('a note with no notebook is in the notes app’s own notebook', () => {
  const { story } = open(SMALLEST, { app: 'notes' });
  expect(story.notes.map(({ name, entries }) => [name, entries.length])).toEqual([['Notes', 2]]);
  expect(screen.getAllByText('Notes')).toHaveLength(2);
});

test('no app of a phone opens empty: what a case has not filled shows the game’s ordinary content, which is no evidence', () => {
  for (const phoneCase of [SMALLEST, SHOP])
    for (const app of ALL_APPS.filter((each) => each !== 'image-search')) {
      const { unmount } = open(phoneCase, { app });
      /* Something after the app's bar, with rows or pictures in it */
      const content = document.querySelectorAll('#view .app-bar ~ * *');
      expect(content.length, app).toBeGreaterThan(0);
      unmount();
    }
});

test('the ordinary content has the same screens as a case’s: its calls show the names, and none is collectible', () => {
  const { unmount } = open(SHOP, { app: 'calls' });
  expect(document.querySelectorAll('#view .list-row.call').length).toBeGreaterThan(0);
  expect(document.querySelector('#view [data-collect]')).toBeNull();
  unmount();
});
