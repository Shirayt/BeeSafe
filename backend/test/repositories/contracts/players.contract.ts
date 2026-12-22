import { describe, expect, test } from 'vitest';
import { ISO_DATE_TIME, type SetUp } from './setup.ts';

const ID = '7b0c5c3e-2f2a-4d5e-9a51-3c1f1e2a9b10';

export function playersRepositoryContract(setUp: SetUp): void {
  describe('PlayersRepository', () => {
    test('a player that does not exist is null', async () => {
      const { players } = await setUp();
      expect(await players.findById(ID)).toBeNull();
    });

    test('findOrCreate creates the player with the starting values, once', async () => {
      const { players } = await setUp();
      const created = await players.findOrCreate(ID);
      expect(created).toEqual({
        id: ID,
        currentUnitId: null,
        streak: 0,
        lastVisit: null,
        beeLook: {},
        beeChosen: false,
        beeName: null,
        welcomeStep: null,
        allBeeItemsOpen: false,
        allStagesOpen: false,
        closetSeen: 0,
        createdAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
      });
      expect(await players.findOrCreate(ID)).toEqual(created);
      expect(await players.findById(ID)).toEqual(created);
    });

    test('findOrCreate called twice at once creates one player', async () => {
      const { players } = await setUp();
      const [first, second] = await Promise.all([players.findOrCreate(ID), players.findOrCreate(ID)]);
      expect(second).toEqual(first);
    });

    test('update changes only the fields it is given, and gives null for a player that does not exist', async () => {
      const { players } = await setUp();
      const created = await players.findOrCreate(ID);
      const updated = await players.update(ID, {
        streak: 3,
        lastVisit: '2026-12-14',
        beeLook: { color: 'mint' },
      });
      expect(updated).toEqual({ ...created, streak: 3, lastVisit: '2026-12-14', beeLook: { color: 'mint' } });
      expect(await players.findById(ID)).toEqual(updated);
      expect(await players.update('no-such-player', { streak: 1 })).toBeNull();
    });

    test('update saves the bee’s name and the welcome step, and null takes them back', async () => {
      const { players } = await setUp();
      await players.findOrCreate(ID);
      const named = await players.update(ID, { beeName: 'דבורית', welcomeStep: 'discover' });
      expect(named).toMatchObject({ beeName: 'דבורית', welcomeStep: 'discover' });
      expect(await players.findById(ID)).toEqual(named);
      expect(await players.update(ID, { beeName: null, welcomeStep: null })).toMatchObject({
        beeName: null,
        welcomeStep: null,
      });
    });

    test('update changes the bee’s look by slot: a slot given as null is removed, the others stay', async () => {
      const { players } = await setUp();
      await players.findOrCreate(ID);
      await players.update(ID, { beeLook: { color: 'mint', eyes: 'sleepy' } });
      const updated = await players.update(ID, { beeLook: { eyes: null, head: 'crown' } });
      expect(updated?.beeLook).toEqual({ color: 'mint', head: 'crown' });
    });

    test('changes to different slots at the same time keep both', async () => {
      const { players } = await setUp();
      await players.findOrCreate(ID);
      await Promise.all([
        players.update(ID, { beeLook: { color: 'mint' } }),
        players.update(ID, { beeLook: { head: 'crown' } }),
      ]);
      expect((await players.findById(ID))?.beeLook).toEqual({ color: 'mint', head: 'crown' });
    });

    test('gives copies: changing what it returned, or what it was given, changes nothing stored', async () => {
      const { players } = await setUp();
      const created = await players.findOrCreate(ID);
      created.streak = 99;
      const beeLook = { color: 'mint' };
      await players.update(ID, { beeLook });
      beeLook.color = 'changed';
      expect(await players.findById(ID)).toMatchObject({ streak: 0, beeLook: { color: 'mint' } });
    });
  });
}
