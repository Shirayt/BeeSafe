import { describe, expect, test } from 'vitest';
import type { ClassWeeklySnapshot } from '../../../src/repositories/class-snapshots.repository.ts';
import { PLAYER_1, type SetUp } from './setup.ts';

const metrics = (roster: number): ClassWeeklySnapshot['metrics'] => ({
  totals: { roster, entered: roster, progressed: roster, inactive: 0 },
  units: [
    {
      unitId: 'stranger',
      finished: 0,
      awaitingSummary: 1,
      outOfOrder: 0,
      stages: [{ stage: 2, atStage: roster, completed: 0, stalled: roster }],
    },
  ],
  primary: {
    state: 'STALLED_IN_UNIT',
    action: 'PREPARE_LESSON',
    unitId: 'stranger',
    stage: 2,
    comparison: 'no_comparison',
  },
});

export function classSnapshotsRepositoryContract(setUp: SetUp): void {
  /** The repositories with two classes, since a snapshot belongs to a class that exists */
  async function fixture() {
    const { accounts, classes, classSnapshots, organizations, players } = await setUp();
    await players.findOrCreate(PLAYER_1);
    await accounts.save({
      playerId: PLAYER_1,
      authUserId: PLAYER_1,
      displayName: 'Teacher',
      role: 'teacher',
      isActive: true,
      addressForm: null,
    });
    const org = await organizations.create({ name: 'School', type: 'school' });
    const make = async (name: string) =>
      (await classes.create({ organizationId: org.id, name, academicYear: null, ownerId: PLAYER_1 })).id;
    return { classSnapshots, a: await make('A'), b: await make('B') };
  }

  describe('ClassSnapshotsRepository', () => {
    test('keeps the first snapshot of a week, and says whether it was saved', async () => {
      const { classSnapshots, a } = await fixture();
      const first = { classId: a, weekStart: '2026-12-20', rulesVersion: 1, metrics: metrics(10) };
      expect(await classSnapshots.insertIfMissing(first)).toBe(true);
      expect(await classSnapshots.insertIfMissing({ ...first, rulesVersion: 2, metrics: metrics(20) })).toBe(
        false,
      );
      expect(await classSnapshots.listByClass(a)).toEqual([first]);
    });

    test('lists the weeks of one class in order, each day as it was saved', async () => {
      const { classSnapshots, a, b } = await fixture();
      const save = (classId: string, weekStart: string) =>
        classSnapshots.insertIfMissing({ classId, weekStart, rulesVersion: 1, metrics: metrics(10) });
      await save(a, '2026-12-27');
      await save(b, '2026-12-20');
      await save(a, '2026-12-20');
      const weeks = async (classId: string) =>
        (await classSnapshots.listByClass(classId)).map(({ weekStart }) => weekStart);
      expect(await weeks(a)).toEqual(['2026-12-20', '2026-12-27']);
      expect(await weeks(b)).toEqual(['2026-12-20']);
    });
  });
}
