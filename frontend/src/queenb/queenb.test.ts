import { BEE_SLOTS, STAGES } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { score } from '../test/student-api.ts';
import he from '../i18n/locales/he.json';
import { CLOSET_ITEMS, DEFAULT_LOOK, fullLook, itemNameKey, SPECIAL_ITEMS } from './items.ts';
import { beeStats, closetProgress, isEarned, isUnlocked, newlyEarned, scoresWith } from './unlock.ts';

test('every slot has items, the default look is their first ones, and every item has a name', () => {
  const names = he.queenb.items as Record<string, Record<string, string>>;
  for (const slot of BEE_SLOTS) {
    expect(DEFAULT_LOOK[slot]).toBe(CLOSET_ITEMS[slot][0].id);
    for (const { id } of CLOSET_ITEMS[slot]) {
      expect(names[slot]?.[id], itemNameKey(slot, id)).toEqual(expect.any(String));
    }
  }
});

test('a look takes the saved items, and the default for a slot with nothing saved or an item that does not exist', () => {
  expect(fullLook({ color: 'pink', head: 'no-such-hat' })).toEqual({ ...DEFAULT_LOOK, color: 'pink' });
});

test('the numbers come from the scores: all the XP, a certificate per finished unit, and a streak of at least 1', () => {
  const finished = STAGES.map(({ n }) => score('a', n, 10));
  const lastOnly = score('b', STAGES.length, 20);
  expect(beeStats([...finished, lastOnly], { streak: 0 })).toEqual({
    xp: STAGES.length * 10 + 20,
    certificates: 1,
    streak: 1,
  });
  expect(beeStats([], { streak: 4 })).toEqual({ xp: 0, certificates: 0, streak: 4 });
});

test('an item opens when every condition it has is met, or for everyone with the demo switch', () => {
  const stats = { xp: 100, certificates: 0, streak: 3 };
  expect(isEarned({ id: 'x' }, stats)).toBe(true);
  expect(isEarned({ id: 'x', unlock: { xp: 100 } }, stats)).toBe(true);
  expect(isEarned({ id: 'x', unlock: { xp: 101 } }, stats)).toBe(false);
  expect(isEarned({ id: 'x', unlock: { certificates: 1 } }, stats)).toBe(false);
  expect(isEarned({ id: 'x', unlock: { streak: 3 } }, stats)).toBe(true);
  expect(isUnlocked({ id: 'x', unlock: { certificates: 1 } }, stats, true)).toBe(true);
});

test('the closet counts its open special items and names the next one XP opens', () => {
  const none = closetProgress({ xp: 0, certificates: 0, streak: 1 }, false);
  expect(none).toMatchObject({ open: 0, total: SPECIAL_ITEMS.length });
  expect(none.next).toMatchObject({ slot: 'ear', item: { id: 'studs' }, xp: 25 });
  const all = closetProgress({ xp: 0, certificates: 0, streak: 1 }, true);
  expect(all).toEqual({ open: SPECIAL_ITEMS.length, total: SPECIAL_ITEMS.length, next: null });
});

test('a saved score takes the place of its stage’s score, and the items it earned are found in the closet’s order', () => {
  const before = [score('stranger', 1, 30), score('bully', 1, 5)];
  const after = scoresWith(before, score('stranger', 1, 90));
  expect(after).toEqual([score('bully', 1, 5), score('stranger', 1, 90)]);
  const opened = newlyEarned(beeStats(before, { streak: 1 }), beeStats(after, { streak: 1 }));
  expect(opened.map(({ slot, item }) => `${slot}.${item.id}`)).toEqual(
    SPECIAL_ITEMS.filter(
      ({ item }) => item.unlock?.xp !== undefined && item.unlock.xp > 35 && item.unlock.xp <= 95,
    )
      .filter(({ item }) => item.unlock?.certificates === undefined && item.unlock?.streak === undefined)
      .map(({ slot, item }) => `${slot}.${item.id}`),
  );
  expect(opened.map(({ item }) => item.id)).toContain('coral');
  expect(newlyEarned(beeStats(after, { streak: 1 }), beeStats(after, { streak: 1 }))).toEqual([]);
});
