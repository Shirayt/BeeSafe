import { expect, test } from 'vitest';
import { ME, OTHER, setUpServices } from '../fixtures/services.ts';

test('the best XP of a stage is kept: a lower one changes nothing', async () => {
  const { progress } = await setUpServices();
  await progress.saveScore({ playerId: ME, role: 'teacher' }, 'bully', 2, 50);
  expect((await progress.saveScore({ playerId: ME, role: 'teacher' }, 'bully', 2, 30)).bestXp).toBe(50);
  expect((await progress.saveScore({ playerId: ME, role: 'teacher' }, 'bully', 2, 80)).bestXp).toBe(80);
  expect(await progress.listScores({ playerId: ME, role: 'teacher' })).toEqual([
    { unitId: 'bully', stage: 2, bestXp: 80, updatedAt: expect.any(String) as unknown },
  ]);
});

test('a lower XP is not written at all', async () => {
  const { progress, repositories } = await setUpServices();
  const first = await progress.saveScore({ playerId: ME, role: 'teacher' }, 'bully', 2, 50);
  expect(await progress.saveScore({ playerId: ME, role: 'teacher' }, 'bully', 2, 10)).toEqual(first);
  expect(await repositories.scores.find({ playerId: ME, unitId: 'bully', stage: 2 })).toMatchObject({
    updatedAt: first.updatedAt,
  });
});

test('a student still reads earned scores after the unit is no longer assigned', async () => {
  const { progress, repositories } = await setUpServices();
  await progress.saveScore({ playerId: ME, role: 'teacher' }, 'bully', 2, 50);
  expect(await progress.listScores({ playerId: ME, role: 'student' })).toEqual([
    { unitId: 'bully', stage: 2, bestXp: 50, updatedAt: expect.any(String) as unknown },
  ]);
  expect(await repositories.scores.listByPlayer(ME)).toHaveLength(1);
});

test('a score or a state in a unit that does not exist is a 404', async () => {
  const { progress } = await setUpServices();
  await expect(progress.saveScore({ playerId: ME, role: 'teacher' }, 'nope', 1, 10)).rejects.toMatchObject({
    code: 'unit_not_found',
  });
  await expect(
    progress.saveState({ playerId: ME, role: 'teacher' }, 'nope', 'case', 1, 'v5'),
  ).rejects.toMatchObject({ code: 'unit_not_found' });
  await expect(progress.getState({ playerId: ME, role: 'teacher' }, 'nope', 'case')).rejects.toMatchObject({
    code: 'unit_not_found',
  });
});

test('a stage’s state is saved and read back by unit and key; nothing saved is null', async () => {
  const { progress } = await setUpServices();
  expect(await progress.getState({ playerId: ME, role: 'teacher' }, 'bully', 'case')).toBeNull();
  const board = { cards: [{ id: 'c1' }], links: [] };
  const saved = await progress.saveState({ playerId: ME, role: 'teacher' }, 'bully', 'case', board, 'v5');
  expect(saved).toEqual({ key: 'case', value: board, updatedAt: expect.any(String) as unknown });
  expect(await progress.getState({ playerId: ME, role: 'teacher' }, 'bully', 'case')).toEqual(saved);
  expect(await progress.getState({ playerId: ME, role: 'teacher' }, 'share', 'case')).toBeNull();
});

test('resetting a unit deletes the player’s scores and state in it, and nothing else', async () => {
  const { progress } = await setUpServices();
  await progress.saveScore({ playerId: ME, role: 'teacher' }, 'bully', 1, 10);
  await progress.saveState({ playerId: ME, role: 'teacher' }, 'bully', 'worlds', 3, 'v5');
  await progress.saveScore({ playerId: ME, role: 'teacher' }, 'share', 1, 20);
  await progress.saveScore({ playerId: OTHER, role: 'teacher' }, 'bully', 1, 30);
  await progress.resetUnit({ playerId: ME, role: 'teacher' }, 'bully');
  expect((await progress.listScores({ playerId: ME, role: 'teacher' })).map(({ unitId }) => unitId)).toEqual([
    'share',
  ]);
  expect(await progress.getState({ playerId: ME, role: 'teacher' }, 'bully', 'worlds')).toBeNull();
  expect(await progress.listScores({ playerId: OTHER, role: 'teacher' })).toHaveLength(1);
});

test('a unit that no longer exists can still be reset', async () => {
  const { progress } = await setUpServices();
  await expect(
    progress.resetUnit({ playerId: ME, role: 'teacher' }, 'deleted-unit'),
  ).resolves.toBeUndefined();
});

test('two saves of the same stage at the same time keep the higher XP', async () => {
  const { progress } = await setUpServices();
  await Promise.all([
    progress.saveScore({ playerId: ME, role: 'teacher' }, 'bully', 1, 90),
    progress.saveScore({ playerId: ME, role: 'teacher' }, 'bully', 1, 40),
  ]);
  expect((await progress.listScores({ playerId: ME, role: 'teacher' }))[0]?.bestXp).toBe(90);
});
