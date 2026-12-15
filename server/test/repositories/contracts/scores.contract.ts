import { describe, expect, test } from 'vitest';
import { ISO_DATE_TIME, type SetUp } from './setup.ts';

const key = { playerId: 'player-1', unitId: 'bully', stage: 2 } as const;

export function scoresRepositoryContract(setUp: SetUp): void {
  describe('ScoresRepository', () => {
    test('a score that was not saved is null', async () => {
      const { scores } = await setUp();
      expect(await scores.find(key)).toBeNull();
      expect(await scores.listByPlayer('player-1')).toEqual([]);
    });

    test('saveBest keeps one score per player, unit and stage: the highest XP', async () => {
      const { scores } = await setUp();
      const first = await scores.saveBest({ ...key, bestXp: 50 });
      expect(first).toEqual({
        ...key,
        bestXp: 50,
        updatedAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
      });
      expect(await scores.saveBest({ ...key, bestXp: 30 })).toEqual(first);
      expect(await scores.saveBest({ ...key, bestXp: 50 })).toEqual(first);
      const higher = await scores.saveBest({ ...key, bestXp: 80 });
      expect(higher.bestXp).toBe(80);
      expect(await scores.find(key)).toEqual(higher);
      expect(await scores.listByPlayer('player-1')).toEqual([higher]);
    });

    test('saveBest keeps the highest XP also when saves come at the same time', async () => {
      const { scores } = await setUp();
      await Promise.all([80, 20, 50].map((bestXp) => scores.saveBest({ ...key, bestXp })));
      expect((await scores.find(key))?.bestXp).toBe(80);
      expect(await scores.listByPlayer('player-1')).toHaveLength(1);
    });

    test('lists only the scores of the player it is asked about', async () => {
      const { scores } = await setUp();
      const mine = await scores.saveBest({ ...key, bestXp: 10 });
      const otherStage = await scores.saveBest({ ...key, stage: 3, bestXp: 20 });
      await scores.saveBest({ ...key, playerId: 'player-2', bestXp: 40 });
      expect(await scores.listByPlayer('player-1')).toEqual(expect.arrayContaining([mine, otherStage]));
      expect(await scores.listByPlayer('player-1')).toHaveLength(2);
    });

    test('deleteByUnit deletes the player’s scores in that unit only, and says how many', async () => {
      const { scores } = await setUp();
      await scores.saveBest({ ...key, bestXp: 10 });
      await scores.saveBest({ ...key, stage: 3, bestXp: 20 });
      const otherUnit = await scores.saveBest({ ...key, unitId: 'share', bestXp: 30 });
      const otherPlayer = await scores.saveBest({ ...key, playerId: 'player-2', bestXp: 40 });
      expect(await scores.deleteByUnit('player-1', 'bully')).toBe(2);
      expect(await scores.listByPlayer('player-1')).toEqual([otherUnit]);
      expect(await scores.listByPlayer('player-2')).toEqual([otherPlayer]);
      expect(await scores.deleteByUnit('player-1', 'bully')).toBe(0);
    });
  });
}
