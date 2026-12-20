// Section 20 of docs/phone-catalog.md: on the version 5 server a teacher saves a unit, publishes it, assigns it to their
// own class from the class units page (the same list and endpoint as the ready-made units), and their student plays it.
import type { TeacherClassesResponse, UnitViewV5 } from '@beesafe/shared';
import request from 'supertest';
import { expect, test } from 'vitest';
import { CLIENT_ORIGIN, errorOf, OTHER_STUDENT, STUDENT } from '../fixtures/app.ts';
import { exampleDraft, testAppV5 } from '../fixtures/app-v5.ts';
import { ME, OTHER } from '../fixtures/services.ts';

async function setUp() {
  const app = await testAppV5();
  const { repositories } = app;
  const org = await repositories.organizations.create({ name: 'Fictional program', type: 'program' });
  const classroom = await repositories.classes.create({
    organizationId: org.id,
    name: 'Fictional class',
    academicYear: null,
    ownerId: ME,
  });
  const otherClass = await repositories.classes.create({
    organizationId: org.id,
    name: 'Other class',
    academicYear: null,
    ownerId: OTHER,
  });
  await repositories.memberships.join(classroom.id, ME);
  await repositories.memberships.join(classroom.id, STUDENT);
  await repositories.memberships.join(otherClass.id, OTHER);
  await repositories.memberships.join(otherClass.id, OTHER_STUDENT);
  const as = (cookie: string) => ({
    get: (path: string) => request(app.app).get(path).set('Cookie', cookie),
    post: (path: string, body: object) =>
      request(app.app).post(path).set('Cookie', cookie).set('Origin', CLIENT_ORIGIN).send(body),
    put: (path: string, body: object) =>
      request(app.app).put(path).set('Cookie', cookie).set('Origin', CLIENT_ORIGIN).send(body),
  });
  const teacher = as(app.teacherCookie);
  const otherTeacher = as(app.otherTeacherCookie);
  const student = as(app.studentCookie);
  const otherStudent = as(app.otherStudentCookie);
  const save = async (by = teacher) => {
    const created = await by.post('/api/units', { unit: exampleDraft('unit-minimal') }).expect(201);
    return (created.body as { unit: UnitViewV5 }).unit;
  };
  const assign = (by: typeof teacher, classId: string, unitId: string) =>
    by.post(`/api/teacher/classes/${classId}/assignments`, { unitId });
  const publish = (by: typeof teacher, unitId: string, revision: string) =>
    by.post(`/api/units/${unitId}/publish`, { revision });
  return { classroom, otherClass, teacher, otherTeacher, student, otherStudent, save, assign, publish };
}

test('a saved unit is published, assigned to the class, and played by its student; the class page shows it', async () => {
  const { classroom, teacher, student, save, assign, publish } = await setUp();
  const draft = await save();
  const id = draft.unit.id;
  expect(draft).toMatchObject({ mine: true, status: 'draft' });

  /* A draft cannot be assigned, and the picker does not offer it */
  await assign(teacher, classroom.id, id).expect(404);
  const before = (await teacher.get('/api/teacher/classes').expect(200)).body as TeacherClassesResponse;
  expect(before.readyUnits.map((unit) => unit.id)).not.toContain(id);

  const published = (await publish(teacher, id, String(draft.revision)).expect(200)).body as {
    unit: UnitViewV5;
  };
  expect(published.unit).toMatchObject({ mine: true, status: 'approved' });
  expect(published.unit.revision).not.toBe(draft.revision);
  expect(published.unit.unit).toEqual(draft.unit);

  /* Now the class units page offers it after the ready-made units, and assigns it like one */
  const offered = (await teacher.get('/api/teacher/classes').expect(200)).body as TeacherClassesResponse;
  expect(offered.readyUnits.at(-1)).toEqual({ id, title: draft.unit.title });
  expect((await assign(teacher, classroom.id, id).expect(201)).body).toEqual({ outcome: 'assigned' });
  expect((await assign(teacher, classroom.id, id).expect(200)).body).toEqual({ outcome: 'already_assigned' });
  const after = (await teacher.get('/api/teacher/classes').expect(200)).body as TeacherClassesResponse;
  expect(after.classes[0]?.assignments.map(({ unit }) => unit)).toEqual([{ id, title: draft.unit.title }]);

  /* The student finds it on their list and opens it, in the language it was written in, without the revision */
  const listed = (await student.get('/api/units?lang=ar').expect(200)).body as { units: UnitViewV5[] };
  expect(listed.units.map(({ unit }) => unit.id)).toEqual([id]);
  const opened = (await student.get(`/api/units/${id}?lang=ar`).expect(200)).body as { unit: UnitViewV5 };
  expect(opened.unit).toMatchObject({
    mine: false,
    status: 'approved',
    assignment: { className: classroom.name },
  });
  expect(opened.unit.unit).toEqual(draft.unit);
  expect(opened.unit).not.toHaveProperty('revision');

  /* And plays it: a score and a saved board, which the class progress shows */
  await student.put(`/api/me/scores/${id}/1`, { xp: 40 }).expect(200);
  await student
    .put(`/api/me/units/${id}/state/case`, { value: { version: 1, cards: [], links: [] }, units: 'v5' })
    .expect(200);
  const progress = await teacher.get(`/api/teacher/classes/${classroom.id}/progress`).expect(200);
  expect(JSON.stringify(progress.body)).toContain(id);
});

test('publishing: only the owner, only a draft, only from the current revision; afterwards the unit is read-only', async () => {
  const { teacher, otherTeacher, student, save, publish } = await setUp();
  const draft = await save();
  const id = draft.unit.id;
  const revision = String(draft.revision);

  await publish(student, id, revision).expect(403);
  const notTheirs = await publish(otherTeacher, id, revision).expect(404);
  const absent = await publish(otherTeacher, 'no-such-unit', revision).expect(404);
  expect(errorOf(notTheirs)).toEqual(errorOf(absent));
  await publish(teacher, 'stranger', revision).expect(404);
  await publish(teacher, id, '').expect(400);

  /* Saved again in another tab: the page's revision is stale */
  await new Promise((resolve) => setTimeout(resolve, 3));
  const edited = await teacher
    .put(`/api/units/${id}`, { unit: { ...exampleDraft('unit-minimal'), title: 'נערכה' }, revision })
    .expect(200);
  expect(errorOf(await publish(teacher, id, revision).expect(409)).code).toBe('unit_changed');

  const current = String((edited.body as { unit: UnitViewV5 }).unit.revision);
  const published = (await publish(teacher, id, current).expect(200)).body as { unit: UnitViewV5 };
  expect(errorOf(await publish(teacher, id, String(published.unit.revision)).expect(409)).code).toBe(
    'unit_published',
  );
  const refused = await teacher
    .put(`/api/units/${id}`, {
      unit: { ...exampleDraft('unit-minimal'), title: 'אחרי' },
      revision: String(published.unit.revision),
    })
    .expect(409);
  expect(errorOf(refused).code).toBe('unit_published');
});

test('nobody else reaches it: another teacher cannot assign it, and a student who is not assigned cannot open it', async () => {
  const { classroom, otherClass, teacher, otherTeacher, student, otherStudent, save, assign, publish } =
    await setUp();
  const draft = await save();
  const id = draft.unit.id;
  await publish(teacher, id, String(draft.revision)).expect(200);

  /* Published, but not assigned yet: the student does not see it */
  await student.get(`/api/units/${id}`).expect(404);
  expect(((await student.get('/api/units').expect(200)).body as { units: unknown[] }).units).toEqual([]);

  /* Another teacher's published unit is not theirs to assign, to their class or to one they do not own */
  await assign(otherTeacher, otherClass.id, id).expect(404);
  await assign(otherTeacher, classroom.id, id).expect(404);
  const theirs = (await otherTeacher.get('/api/teacher/classes').expect(200)).body as TeacherClassesResponse;
  expect(theirs.readyUnits.map((unit) => unit.id)).not.toContain(id);

  await assign(teacher, classroom.id, id).expect(201);
  await student.get(`/api/units/${id}`).expect(200);
  /* A student of another class still cannot open it, or save in it */
  await otherStudent.get(`/api/units/${id}`).expect(404);
  await otherStudent.put(`/api/me/scores/${id}/1`, { xp: 40 }).expect(404);
});
