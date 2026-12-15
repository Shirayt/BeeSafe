import { describe, expect, test } from 'vitest';
import { stage5 } from '../../../content/he/stage-5.ts';
import type { MemoryPair } from '../../../content/types.ts';
import { unit } from '../../../test/fixtures.ts';
import {
  deal,
  deckFor,
  matchXp,
  memoryReducer,
  newBoard,
  outcome,
  pairsIn,
  timeBonus,
  type MemoryAction,
  type MemoryBoard,
} from './memory-game.ts';

const PAIRS: MemoryPair[] = [
  { situation: 'a', response: 'A', lesson: '1' },
  { situation: 'b', response: 'B', lesson: '2' },
];
/* Not shuffled: a, A, b, B */
const board = (peeking = false) =>
  newBoard(
    deal(PAIRS, () => 0.999),
    { peeking },
  );
const play = (start: MemoryBoard, ...actions: MemoryAction[]) => actions.reduce(memoryReducer, start);

describe('the deck', () => {
  test('the rich unit plays the content’s pairs and skills', () => {
    const deck = deckFor(unit({ id: 'stranger', rich: true }), stage5);
    expect(deck).toEqual({ pairs: stage5.pairs, skills: stage5.skills });
    expect(pairsIn(deck, 'easy')).toHaveLength(6);
    expect(pairsIn(deck, 'hard')).toHaveLength(8);
  });

  test('a unit in the template plays its own pairs: up to 8, the last two in the challenging level only', () => {
    const own = Array.from({ length: 9 }, (_, i) => ({
      situation: `מצב ${String(i)}`,
      response: `תגובה ${String(i)}`,
    }));
    const deck = deckFor(
      unit({ id: 'bully', s5: { pairs: [{ ...own[0], lesson: 'שיעור', stage: 2 }, ...own.slice(1)] } }),
      stage5,
    );
    expect(deck.pairs).toHaveLength(8);
    expect(deck.pairs[0]).toEqual({ situation: 'מצב 0', response: 'תגובה 0', lesson: 'שיעור', stage: 2 });
    expect(deck.pairs[1]).toEqual({ situation: 'מצב 1', response: 'תגובה 1', lesson: 'מצב 1: תגובה 1' });
    expect(deck.pairs[6]?.hardOnly).toBe(true);
    expect(pairsIn(deck, 'easy')).toHaveLength(6);
    expect(deck.skills).toEqual(stage5.otherUnits.skills);
  });

  test('a unit in the template with skills of its own puts them on the certificate', () => {
    const skills = ['א', 'ב', 'ג', 'ד'];
    const pairs = [{ situation: 'מצב', response: 'תגובה' }];
    expect(deckFor(unit({ id: 'bully', s5: { pairs, skills } }), stage5).skills).toEqual(skills);
  });

  test('the deal has both cards of every pair', () => {
    const cards = deal(PAIRS);
    expect(cards.map(({ pair, kind, text }) => `${String(pair)} ${kind} ${text}`).sort()).toEqual([
      '0 r A',
      '0 s a',
      '1 r B',
      '1 s b',
    ]);
  });
});

describe('the board', () => {
  test('two cards of a pair: a match, then they stay open and the pair is found', () => {
    const turned = play(board(), { type: 'turn', card: 0 }, { type: 'turn', card: 1 });
    expect(outcome(turned)).toBe('match');
    expect(turned.locked).toBe(true);
    expect(turned.tries).toBe(1);
    const after = memoryReducer(turned, { type: 'match' });
    expect([...after.matched]).toEqual([0, 1]);
    expect(after).toMatchObject({ open: [], locked: false, found: [0], streak: 1 });
  });

  test('while two cards are checked, no other card turns', () => {
    const turned = play(board(), { type: 'turn', card: 0 }, { type: 'turn', card: 2 });
    expect(memoryReducer(turned, { type: 'turn', card: 3 })).toBe(turned);
  });

  test('two cards that are not a pair end the streak, shake, then turn back', () => {
    /* a, then b: not a pair, after a streak of 1 */
    const wrong = play({ ...board(), streak: 1 }, { type: 'turn', card: 0 }, { type: 'turn', card: 2 });
    expect(outcome(wrong)).toBe('miss');
    expect(wrong).toMatchObject({ streak: 0, tries: 1, locked: true });
    const shaking = memoryReducer(wrong, { type: 'miss' });
    expect([...shaking.wrong]).toEqual([0, 2]);
    const back = memoryReducer(shaking, { type: 'turnBack' });
    expect(back).toMatchObject({ open: [], locked: false, tries: 1 });
    expect(back.up.size).toBe(0);
    expect(back.wrong.size).toBe(0);
  });

  test('a card that is open or matched, or any card while locked, does not turn', () => {
    const one = memoryReducer(board(), { type: 'turn', card: 0 });
    expect(memoryReducer(one, { type: 'turn', card: 0 })).toBe(one);
    const matched = play(one, { type: 'turn', card: 1 }, { type: 'match' });
    expect(memoryReducer(matched, { type: 'turn', card: 1 })).toBe(matched);
    expect(memoryReducer(board(true), { type: 'turn', card: 0 })).toEqual(board(true));
    expect(memoryReducer(board(), { type: 'turn', card: 9 })).toEqual(board());
  });

  test('the peek shows the cards one by one, then turns them all back and unlocks the board', () => {
    const peeked = play(board(true), { type: 'peek', card: 0 }, { type: 'peek', card: 3 });
    expect([...peeked.up]).toEqual([0, 3]);
    expect(peeked.locked).toBe(true);
    const started = memoryReducer(peeked, { type: 'endPeek' });
    expect(started.up.size).toBe(0);
    expect(started.locked).toBe(false);
  });
});

test('a pair gives 15 XP, and 30 when it follows another', () => {
  expect([1, 2, 5].map(matchXp)).toEqual([15, 30, 30]);
});

test('the time left gives a point for each second begun', () => {
  expect([0, -50, 1, 1000, 1001, 42_300].map(timeBonus)).toEqual([0, 0, 1, 1, 2, 43]);
});
