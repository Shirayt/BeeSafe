import { randomUUID } from 'node:crypto';
import { expect, test, vi } from 'vitest';
import { ClassInsightsService } from '../../src/services/class-insights.service.ts';
import { ME, NOW, setUpServices } from '../fixtures/services.ts';

const UNIT = 'bully';
/** Everything is saved at NOW, and the insights are read 10 days later */
const LATER = new Date('2026-12-24T10:00:00.000Z');
const DAY_BEFORE = '2026-12-23';

/** A class with one unit and `count` active students, each with a score in stage 1 only */
async function classOf(count: number) {
  const { repositories } = await setUpServices(() => NOW);
  const { accounts, assignments, classes, memberships, organizations, players, scores } = repositories;
  /* The owner of a class must be a teacher, and setUpServices gives its players no role */
  await accounts.save({
    playerId: ME,
    displayName: 'Fictional teacher',
    role: 'teacher',
    authUserId: ME,
    isActive: true,
    addressForm: 'neutral',
  });
  const org = await organizations.create({ name: 'Fictional program', type: 'program' });
  const { id: classId } = await classes.create({
    organizationId: org.id,
    name: 'Fictional class',
    academicYear: null,
    ownerId: ME,
  });
  await assignments.createMany({ classIds: [classId], unitId: UNIT, assignedBy: ME, dueAt: null });
  const addStudent = async () => {
    const playerId = randomUUID();
    await players.findOrCreate(playerId);
    await accounts.save({
      playerId,
      displayName: 'Fictional student',
      role: 'student',
      authUserId: playerId,
      isActive: true,
      addressForm: 'neutral',
    });
    await memberships.join(classId, playerId);
    await players.update(playerId, { lastVisit: DAY_BEFORE });
    await scores.saveBest({ playerId, unitId: UNIT, stage: 1, bestXp: 50 });
    return playerId;
  };
  for (let i = 0; i < count; i++) await addStudent();
  const service = new ClassInsightsService(repositories, () => LATER);
  return { repositories, classId, addStudent, insights: () => service.insights(ME, classId) };
}

test('ten students who stopped after stage 1 are stalled at stage 2', async () => {
  const { insights } = await classOf(10);
  const result = await insights();
  expect(result.computedAt).toBe(LATER.toISOString());
  expect(result.totals).toEqual({ roster: 10, entered: 10, progressed: 10, inactive: 0 });
  expect(result.units).toHaveLength(1);
  expect(result.units[0]?.stages[1]).toEqual({ stage: 2, atStage: 10, completed: 0, stalled: 10 });
  expect(result.primary).toEqual({
    state: 'STALLED_IN_UNIT',
    action: 'PREPARE_LESSON',
    unitId: UNIT,
    stage: 2,
    comparison: 'no_comparison',
  });
  expect(result.secondary).toEqual([]);
});

test('a student who left the class is not counted', async () => {
  const { repositories, classId, addStudent, insights } = await classOf(10);
  await repositories.memberships.leave(classId, await addStudent());
  expect((await insights()).totals.roster).toBe(10);
});

test('a class with no students has insufficient data', async () => {
  const { insights } = await classOf(0);
  const result = await insights();
  expect(result.totals).toEqual({ roster: 0, entered: 0, progressed: 0, inactive: 0 });
  expect(result.primary).toEqual({ state: 'INSUFFICIENT_DATA', action: 'NONE' });
  expect(result.secondary).toEqual([]);
});

test('the progress of ten students is read in one call for the scores and one for the saved states', async () => {
  const { repositories, insights } = await classOf(10);
  const scores = vi.spyOn(repositories.scores, 'listByPlayers');
  const states = vi.spyOn(repositories.stageState, 'listByPlayers');
  await insights();
  for (const read of [scores, states]) {
    expect(read).toHaveBeenCalledTimes(1);
    expect(read.mock.calls[0]?.[0]).toHaveLength(10);
  }
});
