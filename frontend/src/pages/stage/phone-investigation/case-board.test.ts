import { expect, test } from 'vitest';
import { phoneInvestigation as story } from '../../../content/he/phone-investigation.ts';
import { createI18n } from '../../../i18n/i18n.ts';
import {
  boardValue,
  EMPTY_BOARD,
  guidingQuestion,
  pairOf,
  readBoard,
  withCard,
  withLink,
  withoutCard,
} from './case-board.ts';
import { caseItems, itemId } from './case-items.ts';

const items = caseItems(story, createI18n({ lng: 'he' }).t);
const { pairs } = story;

/* Noa's public profile photo and her diary entry about Dani knowing her school: the first pair */
const PROFILE = itemId.myProfile();
const KNOW = itemId.noteEntry('diary', 2);
const BIRTHDAY = itemId.instagramPost(0);
const BIRTHDAY_MESSAGE = itemId.message('dani', 2, 0);
const ORDINARY = itemId.game('newFriend');

test('two items make a pair in either order; an ordinary item makes none', () => {
  const [first] = pairs;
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
  const board = { cards: [PROFILE, ORDINARY, KNOW], links: [{ a: KNOW, b: PROFILE }] };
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
    cards: [PROFILE, KNOW, BIRTHDAY, ORDINARY],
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
  expect(guidingQuestion(withCard(EMPTY_BOARD, itemId.record('mail', 1)), items, story)).toBe(
    story.hints.otherPair,
  );
});
