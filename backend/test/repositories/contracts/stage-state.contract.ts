import { describe, expect, test } from 'vitest';
import { ISO_DATE_TIME, PLAYER_1, PLAYER_2, type SetUp } from './setup.ts';

const key = { playerId: PLAYER_1, unitId: 'bully', key: 'case' } as const;
const board = { cards: [{ id: 'c1', x: 10, y: 20 }], links: [['c1', 'c2']], open: true, note: null };

export function stageStateRepositoryContract(setUp: SetUp): void {
  describe('StageStateRepository', () => {
    test('what was not saved is null', async () => {
      const { stageState } = await setUp();
      expect(await stageState.find(key)).toBeNull();
    });

    test('saves any JSON value and reads it back, keeping only the last one per player, unit and key', async () => {
      const { stageState } = await setUp();
      await stageState.save({ ...key, value: 1 });
      const saved = await stageState.save({ ...key, value: board });
      expect(saved).toEqual({
        ...key,
        value: board,
        updatedAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
      });
      expect(await stageState.find(key)).toEqual(saved);
      expect(await stageState.find({ ...key, key: 'worlds' })).toBeNull();
    });

    test('lists what several players saved in one call, and of no one else', async () => {
      const { stageState } = await setUp();
      const first = await stageState.save({ ...key, value: board });
      const otherKey = await stageState.save({ ...key, key: 'worlds', value: 3 });
      const second = await stageState.save({ ...key, playerId: PLAYER_2, unitId: 'share', value: 4 });
      const both = await stageState.listByPlayers([PLAYER_1, PLAYER_2]);
      expect(both).toEqual(expect.arrayContaining([first, otherKey, second]));
      expect(both).toHaveLength(3);
      expect(await stageState.listByPlayers([PLAYER_2])).toEqual([second]);
      expect(await stageState.listByPlayers([])).toEqual([]);
    });

    test('deleteByUnit deletes every key of the player in that unit only, and says how many', async () => {
      const { stageState } = await setUp();
      await stageState.save({ ...key, value: board });
      await stageState.save({ ...key, key: 'worlds', value: 3 });
      const otherUnit = await stageState.save({ ...key, unitId: 'share', value: 2 });
      const otherPlayer = await stageState.save({ ...key, playerId: PLAYER_2, value: 4 });
      expect(await stageState.deleteByUnit(PLAYER_1, 'bully')).toBe(2);
      expect(await stageState.find(key)).toBeNull();
      expect(await stageState.find({ ...key, unitId: 'share' })).toEqual(otherUnit);
      expect(await stageState.find({ ...key, playerId: PLAYER_2 })).toEqual(otherPlayer);
    });

    test('gives copies: changing the value it was given, or returned, changes nothing stored', async () => {
      const { stageState } = await setUp();
      const value = structuredClone(board);
      const saved = await stageState.save({ ...key, value });
      value.open = false;
      if (typeof saved.value === 'object' && saved.value !== null && !Array.isArray(saved.value))
        saved.value.open = false;
      expect((await stageState.find(key))?.value).toEqual(board);
    });
  });
}
