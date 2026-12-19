import type { TeacherClassesResponse } from '@beesafe/shared';
import request from 'supertest';
import { expect, test } from 'vitest';
import { CLIENT_ORIGIN, testApp } from '../fixtures/app.ts';
import { ME, OTHER } from '../fixtures/services.ts';

test('only a teacher of an active class can list it or assign ready-made units', async () => {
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
  const first = await list(meCookie).expect(200);
  const available = first.body as TeacherClassesResponse;
  expect(available.classes).toEqual([{ id: classroom.id, name: classroom.name, assignments: [] }]);
  expect(available.readyUnits.map((unit) => unit.id)).toContain('bully');
  await assign(meCookie, classroom.id, 'bully').expect(201, { outcome: 'assigned' });
  await assign(meCookie, classroom.id, 'bully').expect(200, { outcome: 'already_assigned' });
  await assign(meCookie, classroom.id, 'stranger').expect(201, { outcome: 'assigned' });
  const assigned = await list(meCookie).expect(200);
  expect(assigned.body).toMatchObject({
    classes: [{ id: classroom.id, assignments: [{ unit: { id: 'bully' } }, { unit: { id: 'stranger' } }] }],
  });
  await repositories.organizations.deactivate(org.id);
  await assign(meCookie, classroom.id, 'bully').expect(404);
  expect((await list(meCookie).expect(200)).body).toMatchObject({ classes: [] });
});
