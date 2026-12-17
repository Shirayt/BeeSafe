import { describe, expect, test } from 'vitest';
import { ME, setUpServices } from '../fixtures/services.ts';

describe('get and update', () => {
  test('a read returns the provisioned player without creating an unknown player', async () => {
    const { players, repositories } = await setUpServices();
    expect(await players.get(ME)).toMatchObject({ id: ME, streak: 0, beeLook: {}, currentUnitId: null });
    const missing = '8936e19f-c481-4188-80c2-6720a26d556a';
    await expect(players.get(missing)).rejects.toMatchObject({ code: 'session_required' });
    expect(await repositories.players.findById(missing)).toBeNull();
  });

  test('update changes only what is sent', async () => {
    const { players } = await setUpServices();
    const before = await players.get(ME);
    const after = await players.update(
      { playerId: ME, role: 'teacher' },
      { allStagesOpen: true, closetSeen: 4 },
    );
    expect(after).toEqual({ ...before, allStagesOpen: true, closetSeen: 4 });
  });

  test('the bee’s look merges by slot, and a slot sent as null goes back to the default', async () => {
    const { players } = await setUpServices();
    await players.update({ playerId: ME, role: 'teacher' }, { beeLook: { color: 'mint', eyes: 'sleepy' } });
    const after = await players.update(
      { playerId: ME, role: 'teacher' },
      { beeLook: { eyes: null, head: 'crown' } },
    );
    expect(after.beeLook).toEqual({ color: 'mint', head: 'crown' });
  });

  test('the current unit must exist; null goes back to the default unit', async () => {
    const { players } = await setUpServices();
    expect(
      (await players.update({ playerId: ME, role: 'teacher' }, { currentUnitId: 'bully' })).currentUnitId,
    ).toBe('bully');
    await expect(
      players.update({ playerId: ME, role: 'teacher' }, { currentUnitId: 'nope' }),
    ).rejects.toMatchObject({
      code: 'unit_not_found',
    });
    expect(
      (await players.update({ playerId: ME, role: 'teacher' }, { currentUnitId: null })).currentUnitId,
    ).toBeNull();
  });
});

describe('recordVisit: the streak, as the map counted it', () => {
  const at = (date: string) => () => new Date(`${date}T10:00:00.000Z`);

  test('the first visit starts the streak at 1', async () => {
    const { players } = await setUpServices(at('2026-12-14'));
    expect(await players.recordVisit(ME, '2026-12-14')).toMatchObject({ streak: 1, lastVisit: '2026-12-14' });
  });

  test('the day after the last visit adds one; another visit on the same day changes nothing', async () => {
    let now = at('2026-12-14');
    const { players } = await setUpServices(() => now());
    await players.recordVisit(ME, '2026-12-14');
    now = at('2026-12-15');
    expect((await players.recordVisit(ME, '2026-12-15')).streak).toBe(2);
    expect((await players.recordVisit(ME, '2026-12-15')).streak).toBe(2);
  });

  test('a gap of a day or more starts again at 1', async () => {
    let now = at('2026-12-14');
    const { players } = await setUpServices(() => now());
    await players.recordVisit(ME, '2026-12-14');
    now = at('2026-12-17');
    expect(await players.recordVisit(ME, '2026-12-17')).toMatchObject({ streak: 1, lastVisit: '2026-12-17' });
  });

  test('a day before the last visit (the clock moved back) changes nothing', async () => {
    const { players } = await setUpServices(at('2026-12-14'));
    await players.recordVisit(ME, '2026-12-14');
    expect(await players.recordVisit(ME, '2026-12-13')).toMatchObject({ streak: 1, lastVisit: '2026-12-14' });
  });

  test('a day within a day of the server’s is accepted, for every time zone; one further away is a 422', async () => {
    const { players } = await setUpServices(at('2026-12-14'));
    await expect(players.recordVisit(ME, '2026-12-15')).resolves.toMatchObject({ streak: 1 });
    await expect(players.recordVisit(ME, '2026-12-17')).rejects.toMatchObject({
      status: 422,
      code: 'invalid_date',
    });
    await expect(players.recordVisit(ME, '2026-12-12')).rejects.toMatchObject({ code: 'invalid_date' });
  });
});

test('two changes to different slots of the bee at the same time keep both', async () => {
  const { players } = await setUpServices();
  await Promise.all([
    players.update({ playerId: ME, role: 'teacher' }, { beeLook: { color: 'mint' } }),
    players.update({ playerId: ME, role: 'teacher' }, { beeLook: { head: 'crown' } }),
  ]);
  expect((await players.get(ME)).beeLook).toEqual({ color: 'mint', head: 'crown' });
});
