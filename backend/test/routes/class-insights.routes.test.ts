import type { ClassInsightsResponse, ClassProgressResponse } from '@beesafe/shared';
import request from 'supertest';
import { expect, test } from 'vitest';
import { errorOf, OTHER_STUDENT, STUDENT, testApp } from '../fixtures/app.ts';
import { ME } from '../fixtures/services.ts';

const CLASS_NAME = 'Fictional class';
const NAMES = ['Fictional Maya', 'Fictional Noa'] as const;

/** The API with a class of two students, one unit assigned, and progress of the first student */
async function classroom() {
  const context = await testApp();
  const { accounts, assignments, classes, memberships, organizations, scores, stageState } =
    context.repositories;
  const org = await organizations.create({ name: 'Fictional program', type: 'program' });
  const { id: classId } = await classes.create({
    organizationId: org.id,
    name: CLASS_NAME,
    academicYear: null,
    ownerId: ME,
  });
  for (const [playerId, displayName] of [
    [STUDENT, NAMES[0]],
    [OTHER_STUDENT, NAMES[1]],
  ] as const) {
    await accounts.save({
      playerId,
      displayName,
      role: 'student',
      authUserId: playerId,
      isActive: true,
      addressForm: 'neutral',
    });
    await memberships.join(classId, playerId);
  }
  /* The teacher's own membership row does not make her one of the students */
  await memberships.join(classId, ME);
  await assignments.createMany({ classIds: [classId], unitId: 'bully', assignedBy: ME, dueAt: null });
  await scores.saveBest({ playerId: STUDENT, unitId: 'bully', stage: 1, bestXp: 50 });
  await stageState.save({ playerId: STUDENT, unitId: 'bully', key: 'worlds', value: 2 });

  const get = (page: 'progress' | 'insights', cookie?: string) => {
    const call = request(context.app).get(`/api/teacher/classes/${classId}/${page}`);
    return cookie ? call.set('Cookie', cookie) : call;
  };
  return { ...context, get };
}

test('a signed-out user and a student are refused as they are for the class progress', async () => {
  const { get, studentCookie } = await classroom();
  for (const [cookie, status] of [
    [undefined, 401],
    [studentCookie, 403],
  ] as const) {
    const progress = await get('progress', cookie).expect(status);
    const insights = await get('insights', cookie).expect(status);
    expect(errorOf(insights).code).toBe(errorOf(progress).code);
  }
});

test('a class of another teacher is not found, and the answer says nothing about it', async () => {
  const { get, otherCookie } = await classroom();
  const progress = await get('progress', otherCookie).expect(404);
  const insights = await get('insights', otherCookie).expect(404);
  expect(errorOf(insights).code).toBe(errorOf(progress).code);
  expect(Object.keys(insights.body as object)).toEqual(['error']);
  expect(JSON.stringify(insights.body)).not.toContain(CLASS_NAME);
});

test('a class of fewer than 10 students has insufficient data', async () => {
  const { get, meCookie } = await classroom();
  const body = (await get('insights', meCookie).expect(200)).body as ClassInsightsResponse;
  expect(body).toMatchObject({ primary: { state: 'INSUFFICIENT_DATA', action: 'NONE' }, secondary: [] });
});

test('the roster is the students the class progress shows', async () => {
  const { get, meCookie } = await classroom();
  const progress = (await get('progress', meCookie).expect(200)).body as ClassProgressResponse;
  const insights = (await get('insights', meCookie).expect(200)).body as ClassInsightsResponse;
  expect(progress.units[0]?.students).toHaveLength(2);
  expect(insights.totals.roster).toBe(progress.units[0]?.students.length);
});

test('the answer has these fields and no others', async () => {
  const { get, meCookie } = await classroom();
  const body = (await get('insights', meCookie).expect(200)).body as ClassInsightsResponse;
  expect(Object.keys(body).sort()).toEqual(
    ['rulesVersion', 'computedAt', 'totals', 'units', 'primary', 'secondary'].sort(),
  );
  expect(body.units).toHaveLength(1);
  for (const unit of body.units)
    expect(Object.keys(unit).sort()).toEqual(
      ['unitId', 'finished', 'awaitingSummary', 'outOfOrder', 'stages'].sort(),
    );
});

test('the answer holds no name or ID of a student', async () => {
  const { get, meCookie } = await classroom();
  const body = JSON.stringify((await get('insights', meCookie).expect(200)).body);
  for (const secret of [...NAMES, STUDENT, OTHER_STUDENT]) expect(body).not.toContain(secret);
});
