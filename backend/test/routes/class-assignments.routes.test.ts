import type { TeacherClassesResponse } from '@beesafe/shared';
import request from 'supertest';
import { expect, test } from 'vitest';
import { CLIENT_ORIGIN, errorOf, testApp } from '../fixtures/app.ts';
import { ME, OTHER } from '../fixtures/services.ts';

test('only the owner of an active class can list it, see its progress or assign to it', async () => {
  const { app, repositories, meCookie, otherCookie, studentCookie } = await testApp();
  const org = await repositories.organizations.create({ name: 'Fictional program', type: 'program' });
  const classroom = await repositories.classes.create({
    organizationId: org.id,
    name: 'Fictional class',
    academicYear: null,
    ownerId: ME,
  });
  const unrelated = await repositories.classes.create({
    organizationId: org.id,
    name: 'Other class',
    academicYear: null,
    ownerId: OTHER,
  });
  await repositories.memberships.join(classroom.id, ME);
  await repositories.memberships.join(unrelated.id, OTHER);
  /* Another teacher with a membership row in the class: it gives her nothing */
  await repositories.memberships.join(classroom.id, OTHER);
  const base = '/api/teacher/classes';
  const api = request(app);
  const progress = base + '/' + classroom.id + '/progress';
  await api.get(progress).expect(401);
  await api.get(progress).set('Cookie', studentCookie).expect(403);
  await api.get(progress).set('Cookie', otherCookie).expect(404);
  await api.get(progress).set('Cookie', meCookie).expect(200, { units: [] });
  const list = (cookie: string) => api.get(base).set('Cookie', cookie);
  const assign = (cookie: string, classId: string, unitId: string, origin = CLIENT_ORIGIN) =>
    api
      .post(base + '/' + classId + '/assignments')
      .set('Cookie', cookie)
      .set('Origin', origin)
      .send({ unitId });

  await api.get(base).expect(401);
  await list(studentCookie).expect(403);
  await assign(studentCookie, classroom.id, 'bully').expect(403);
  await assign(meCookie, classroom.id, 'bully', 'https://elsewhere.example').expect(403);
  await assign(otherCookie, classroom.id, 'bully').expect(404);
  await assign(meCookie, unrelated.id, 'bully').expect(404);
  await assign(meCookie, classroom.id, 'absent').expect(404);
  expect((await list(otherCookie).expect(200)).body).toMatchObject({ classes: [{ id: unrelated.id }] });
  /* A class of another teacher is answered exactly as one that does not exist */
  const notMine = await assign(otherCookie, classroom.id, 'bully');
  const absent = await assign(otherCookie, '00000000-0000-4000-8000-000000000000', 'bully');
  expect({ status: notMine.status, code: errorOf(notMine).code, message: errorOf(notMine).message }).toEqual({
    status: absent.status,
    code: errorOf(absent).code,
    message: errorOf(absent).message,
  });
  const first = await list(meCookie).expect(200);
  const available = first.body as TeacherClassesResponse;
  expect(available.classes).toEqual([
    { id: classroom.id, name: classroom.name, academicYear: null, assignments: [] },
  ]);
  expect(available.readyUnits.map((unit) => unit.id)).toContain('bully');
  await assign(meCookie, classroom.id, 'bully').expect(201, { outcome: 'assigned' });
  await assign(meCookie, classroom.id, 'bully').expect(200, { outcome: 'already_assigned' });
  await assign(meCookie, classroom.id, 'stranger').expect(201, { outcome: 'assigned' });
  const assigned = await list(meCookie).expect(200);
  expect(assigned.body).toMatchObject({
    classes: [{ id: classroom.id, assignments: [{ unit: { id: 'bully' } }, { unit: { id: 'stranger' } }] }],
  });
  for (const assignment of (assigned.body as TeacherClassesResponse).classes[0]?.assignments ?? []) {
    expect(assignment.assignedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(assignment.dueAt).toBeNull();
  }
  await repositories.organizations.deactivate(org.id);
  await assign(meCookie, classroom.id, 'bully').expect(404);
  expect((await list(meCookie).expect(200)).body).toMatchObject({ classes: [] });
});

/** The API with an organization, and a way to make a class that its owner has no membership row in */
async function classrooms() {
  const context = await testApp();
  const { classes, organizations } = context.repositories;
  const org = await organizations.create({ name: 'Fictional program', type: 'program' });
  const make = (name: string, academicYear: string | null = null) =>
    classes.create({ organizationId: org.id, name, academicYear, ownerId: ME });
  const listed = async (cookie: string) => {
    const response = await request(context.app).get('/api/teacher/classes').set('Cookie', cookie).expect(200);
    return (response.body as TeacherClassesResponse).classes;
  };
  return { ...context, make, listed };
}

test('a teacher sees all her classes, by academic year and then name, and one with none sees an empty list', async () => {
  const { app, make, listed, meCookie, otherCookie } = await classrooms();
  await make('No year');
  await make('Class 10', '2026-2027');
  await make('Old', '2025-2026');
  const second = await make('Class 2', '2026-2027');
  /* Ownership is enough: the class has no membership rows */
  await request(app)
    .post(`/api/teacher/classes/${second.id}/assignments`)
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ unitId: 'bully' })
    .expect(201);
  expect((await listed(meCookie)).map(({ name, academicYear }) => [name, academicYear])).toEqual([
    ['Class 2', '2026-2027'],
    ['Class 10', '2026-2027'],
    ['Old', '2025-2026'],
    ['No year', null],
  ]);
  expect(await listed(otherCookie)).toEqual([]);
});

test('an archived class is not listed, and takes no assignment', async () => {
  const { app, repositories, make, listed, meCookie } = await classrooms();
  const kept = await make('Kept');
  const archived = await make('Archived');
  await repositories.classes.archive(archived.id);
  expect((await listed(meCookie)).map(({ id }) => id)).toEqual([kept.id]);
  const base = '/api/teacher/classes/' + archived.id;
  await request(app)
    .get(base + '/progress')
    .set('Cookie', meCookie)
    .expect(404);
  await request(app)
    .post(base + '/assignments')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ unitId: 'bully' })
    .expect(404);
});
