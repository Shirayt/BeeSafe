import { expect, test } from 'vitest';
import { phoneInvestigation as story } from '../../../content/he/phone-investigation.ts';
import { createI18n } from '../../../i18n/i18n.ts';
import {
  boardValue,
  EMPTY_BOARD,
  guidingQuestion,
  isCaseSolved,
  LINKS_TO_WIN,
  pairOf,
  pickCard,
  readBoard,
  withCard,
  withLink,
  withoutCard,
} from './case-board.ts';
import { caseItems, itemId } from '../phone-investigation/case-items.ts';

const items = caseItems(story, createI18n({ lng: 'he' }).t);
const { pairs } = story;

/* Noa's public profile photo and Dani's message naming her school: the second pair */
const PROFILE = itemId.myProfile();
const KNOW = itemId.message('dani', 2, 1);
const BIRTHDAY = itemId.instagramPost(0);
const BIRTHDAY_MESSAGE = itemId.message('dani', 2, 0);
/* Dani's first message: ordinary, so not an item */
const ORDINARY = itemId.message('dani', 0, 0);

test('two items make a pair in either order; an ordinary item makes none', () => {
  const first = pairs[1];
  expect(pairOf(items.get(PROFILE), items.get(KNOW), pairs)).toBe(first);
  expect(pairOf(items.get(KNOW), items.get(PROFILE), pairs)).toBe(first);
  expect(pairOf(items.get(PROFILE), items.get(BIRTHDAY), pairs)).toBeUndefined();
  expect(pairOf(items.get(ORDINARY), items.get(KNOW), pairs)).toBeUndefined();
});

test('a card is added once, and a card in a link cannot be taken off', () => {
  const board = withLink(withCard(withCard(withCard(EMPTY_BOARD, PROFILE), KNOW), ORDINARY), {
    a: PROFILE,
    b: KNOW,
  });
  expect(withCard(board, PROFILE)).toBe(board);
  expect(withoutCard(board, PROFILE)).toBe(board);
  expect(withoutCard(board, ORDINARY).cards).toEqual([PROFILE, KNOW]);
});

test('a saved board is read back as it was', () => {
  const board = { cards: [PROFILE, BIRTHDAY, KNOW], links: [{ a: KNOW, b: PROFILE }] };
  expect(readBoard(JSON.parse(JSON.stringify(boardValue(board))), items, pairs)).toEqual(board);
});

test('a saved board drops what does not fit the story', () => {
  const saved = {
    version: 1,
    cards: [PROFILE, 'msgs/nobody/0/0', KNOW, PROFILE, 7, BIRTHDAY, ORDINARY],
    links: [
      { a: PROFILE, b: KNOW },
      /* The same pair again */
      { a: KNOW, b: PROFILE },
      /* No pair */
      { a: PROFILE, b: ORDINARY },
      /* A pair, but one card is not on the board */
      { a: BIRTHDAY, b: BIRTHDAY_MESSAGE },
      { a: PROFILE },
      'link',
    ],
  };
  expect(readBoard(saved, items, pairs)).toEqual({
    cards: [PROFILE, KNOW, BIRTHDAY],
    links: [{ a: PROFILE, b: KNOW }],
  });
});

test('nothing saved, or a board of another shape, is an empty board', () => {
  for (const value of [
    null,
    undefined,
    'board',
    [PROFILE],
    { cards: [PROFILE] },
    { version: 2, cards: [PROFILE] },
  ])
    expect(readBoard(value, items, pairs), JSON.stringify(value)).toEqual(EMPTY_BOARD);
});

test('QueenB asks about a pair half on the board, until its link is found', () => {
  expect(guidingQuestion(EMPTY_BOARD, items, story)).toBe(story.hints.noPair);
  const half = withCard(EMPTY_BOARD, PROFILE);
  expect(guidingQuestion(half, items, story)).toBe(story.hints.byPair.profile);
  const linked = withLink(withCard(half, KNOW), { a: PROFILE, b: KNOW });
  expect(guidingQuestion(linked, items, story)).toBe(story.hints.noPair);
  /* A pair without its own question */
  const noQuestions = { ...story, hints: { ...story.hints, byPair: {} } };
  expect(guidingQuestion(half, items, noQuestions)).toBe(story.hints.otherPair);
});

test('picking cards for a link: two places, a card picked again leaves its place, a third takes the second place', () => {
  expect(pickCard([], 'a')).toEqual({ picked: ['a'], next: 'pickSecond' });
  expect(pickCard(['a'], 'a')).toEqual({ picked: [], next: 'cancelled' });
  expect(pickCard(['a'], 'b')).toEqual({ picked: ['a', 'b'], next: 'try' });
  expect(pickCard(['a', 'b'], 'b')).toEqual({ picked: ['a'], next: 'pickSecond' });
  expect(pickCard(['a', 'b'], 'a')).toEqual({ picked: ['b'], next: 'pickSecond' });
  expect(pickCard(['a', 'b'], 'c')).toEqual({ picked: ['a', 'c'], next: 'try' });
});

test('a board saved before the calendar app left the phone loads without its cards, and keeps its links', () => {
  const saved = {
    version: 1,
    cards: ['calendar/0', PROFILE, KNOW, 'calendar/2'],
    links: [{ a: PROFILE, b: KNOW }],
  };
  expect(items.has('calendar/0')).toBe(false);
  expect(readBoard(saved, items, pairs)).toEqual({
    cards: [PROFILE, KNOW],
    links: [{ a: PROFILE, b: KNOW }],
  });
});

test('a board saved before the Stars app left the phone loads without its cards', () => {
  const saved = { version: 1, cards: ['game/gift', PROFILE, 'game/newFriend'], links: [] };
  expect(readBoard(saved, items, pairs)).toEqual({ cards: [PROFILE], links: [] });
});

test('any three links solve the case, whichever pairs they are', () => {
  const link = (pair: number) => {
    const { a, b } = pairs[pair] ?? { a: '', b: '' };
    const ids = [...items.values()];
    return { a: ids.find(({ key }) => key === a)?.id ?? '', b: ids.find(({ key }) => key === b)?.id ?? '' };
  };
  expect(LINKS_TO_WIN).toBe(3);
  expect(isCaseSolved([link(0), link(1)])).toBe(false);
  expect(isCaseSolved([link(1), link(3), link(4)])).toBe(true);
  expect(isCaseSolved([link(0), link(2), link(5)])).toBe(true);
  expect(isCaseSolved(pairs.map((_, pair) => link(pair)))).toBe(true);
});
