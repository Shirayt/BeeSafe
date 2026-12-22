// The rehearsal starts with its own PostgreSQL database and the reviewed catalog.
import { expect, test } from 'vitest';
import { createContainer } from '../../src/container.ts';
import { memoryLogger } from '../fixtures/app.ts';
import { rehearsalConfig } from '../../scripts/local-login.ts';
import { prepareRehearsal, REHEARSAL_STUDENT, SAVED_BOARD } from '../../scripts/rehearsal-login.ts';

test('the current catalog, board, score and assignment survive reopening the application', async () => {
  const { db, close } = await prepareRehearsal();
  try {
    const start = () => createContainer({ NODE_ENV: 'test' }, memoryLogger().logger, { db });
    const { repositories: before } = await start();
    const teacherId = '00000000-0000-4000-8000-0000000000a1';
    await before.players.findOrCreate(teacherId);
    await before.accounts.save({
      playerId: teacherId,
      authUserId: teacherId,
      role: 'teacher',
      displayName: 'Teacher',
      isActive: true,
      addressForm: 'neutral',
    });
    const organization = await before.organizations.create({ name: 'School', type: 'school' });
    const classroom = await before.classes.create({
      organizationId: organization.id,
      name: 'Class',
      academicYear: null,
      ownerId: teacherId,
    });
    await before.memberships.join(classroom.id, REHEARSAL_STUDENT);
    await before.assignments.createMany({
      unitId: 'stranger',
      assignedBy: teacherId,
      dueAt: null,
      classIds: [classroom.id],
    });
    const { repositories, readyUnitIds } = await start();
    expect(readyUnitIds).toEqual(['stranger', 'bully', 'share', 'feed']);
    expect(
      await repositories.stageState.find({ playerId: REHEARSAL_STUDENT, unitId: 'stranger', key: 'case' }),
    ).toMatchObject({ value: SAVED_BOARD });
    expect(await repositories.scores.listByPlayer(REHEARSAL_STUDENT)).toMatchObject([{ bestXp: 35 }]);
    expect(await repositories.assignments.listActiveByStudent(REHEARSAL_STUDENT)).toEqual([
      { unitId: 'stranger', dueAt: null, className: 'Class' },
    ]);
  } finally {
    await close();
  }
}, 30000);

test('it refuses a database from the environment, and production', () => {
  expect(() => rehearsalConfig({ DATABASE_URL: 'postgres://live.example/db' })).toThrow(
    'makes its own database',
  );
  expect(() => rehearsalConfig({ DATA_STORE: 'supabase' })).toThrow('makes its own database');
  expect(() => rehearsalConfig({ NODE_ENV: 'production' })).toThrow('makes its own database');
  expect(rehearsalConfig({})).toMatchObject({ DATA_STORE: 'supabase' });
});
