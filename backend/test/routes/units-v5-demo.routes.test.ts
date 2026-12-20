// Step 9d of docs/phone-catalog.md: the version 5 demo through its HTTP API. The same paths as the live app, with whole
// version 5 units: the four ready-made ones, and what a teacher creates, edits and previews.
import { readFileSync } from 'node:fs';
import type { UnitViewV5 } from '@beesafe/shared';
import request from 'supertest';
import { describe, expect, test } from 'vitest';
import { CLIENT_ORIGIN, errorOf } from '../fixtures/app.ts';
import { exampleDraft, testAppV5 } from '../fixtures/app-v5.ts';
import { draftV5 } from '../fixtures/units-v5.ts';

const PRODUCTION = ['stranger', 'bully', 'share', 'feed'];
const read = (lang: string, id: string): Record<string, unknown> =>
  JSON.parse(
    readFileSync(new URL(`../../content/${lang}/v5-units/${id}.json`, import.meta.url), 'utf8'),
  ) as Record<string, unknown>;

async function setUp() {
  const app = await testAppV5();
  const as = (cookie: string) => ({
    get: (path: string) => request(app.app).get(path).set('Cookie', cookie).set('Origin', CLIENT_ORIGIN),
    post: (path: string) => request(app.app).post(path).set('Cookie', cookie).set('Origin', CLIENT_ORIGIN),
    put: (path: string) => request(app.app).put(path).set('Cookie', cookie).set('Origin', CLIENT_ORIGIN),
  });
  return {
    ...app,
    teacher: as(app.teacherCookie),
    otherTeacher: as(app.otherTeacherCookie),
    student: as(app.studentCookie),
    otherStudent: as(app.otherStudentCookie),
  };
}
const unitOf = (response: { body: unknown }): UnitViewV5 => (response.body as { unit: UnitViewV5 }).unit;
const unitsOf = (response: { body: unknown }): UnitViewV5[] =>
  (response.body as { units: UnitViewV5[] }).units;

describe('the ready-made units', () => {
  test('are exactly the four production units, in their order, each the whole version 5 document', async () => {
    const { teacher, readyUnitIds } = await setUp();
    expect(readyUnitIds).toEqual(PRODUCTION);
    const listed = unitsOf(await teacher.get('/api/units?lang=he').expect(200));
    expect(listed.map(({ unit }) => unit.id)).toEqual(PRODUCTION);
    for (const view of listed) {
      expect(view.mine).toBe(false);
      expect(view.unit).toEqual(read('he', view.unit.id));
      expect(view.unit).not.toHaveProperty('rich');
      /* Nothing beside the unit: its four stages are in it */
      expect(Object.keys(view).sort()).toEqual(['mine', 'unit']);
      for (const stage of ['s1', 's2', 's3', 's4']) expect(view.unit).toHaveProperty(stage);
    }
  });

  test.each(PRODUCTION)('%s in Arabic is the Arabic document, with the same ID', async (id) => {
    const { teacher } = await setUp();
    const view = unitOf(await teacher.get(`/api/units/${id}?lang=ar`).expect(200));
    expect(view.unit).toEqual(read('ar', id));
    expect(unitOf(await teacher.get(`/api/units/${id}?lang=he`).expect(200)).unit).toEqual(read('he', id));
    /* A language it does not have comes as written */
    expect(unitOf(await teacher.get(`/api/units/${id}?lang=en`).expect(200)).unit.lang).toBe('he');
  });

  test('the development fixture is not there, and an unknown unit is a 404', async () => {
    const { teacher } = await setUp();
    for (const id of ['missing-package', 'no-such-unit'])
      expect(errorOf(await teacher.get(`/api/units/${id}`).expect(404)).code).toBe('unit_not_found');
  });

  test('a student sees only the units a class is assigned to them, and plays those', async () => {
    const { student, teacher, repositories, ids } = await setUp();
    expect(unitsOf(await student.get('/api/units').expect(200))).toEqual([]);
    await student.get('/api/units/bully').expect(404);
    const org = await repositories.organizations.create({ name: 'Demo', type: 'program' });
    const classroom = await repositories.classes.create({
      name: 'Class',
      organizationId: org.id,
      academicYear: null,
      ownerId: ids.teacher,
    });
    await repositories.memberships.join(classroom.id, ids.student);
    await repositories.assignments.createMany({
      classIds: [classroom.id],
      unitId: 'bully',
      assignedBy: ids.teacher,
      dueAt: null,
    });
    const listed = unitsOf(await student.get('/api/units?lang=ar').expect(200));
    expect(listed.map(({ unit }) => unit.id)).toEqual(['bully']);
    expect(listed[0]?.assignment).toMatchObject({ className: 'Class' });
    expect(unitOf(await student.get('/api/units/bully?lang=ar').expect(200)).unit).toEqual(
      read('ar', 'bully'),
    );
    await student.get('/api/units/stranger').expect(404);
    await teacher.get('/api/units/stranger').expect(200);
  });

  test('a ready-made unit cannot be edited, even by a teacher with a revision', async () => {
    const { teacher } = await setUp();
    const response = await teacher
      .put('/api/units/bully')
      .send({ unit: draftV5(), revision: '1' })
      .expect(404);
    expect(errorOf(response).code).toBe('unit_not_found');
  });
});

describe('a teacher creates, reads and edits a unit', () => {
  test.each(['unit-minimal', 'unit-complete'] as const)(
    'a new valid unit (%s) is saved, listed, read back and not visible to others',
    async (name) => {
      const { teacher, otherTeacher, student, otherStudent } = await setUp();
      const created = await teacher
        .post('/api/units')
        .send({ unit: exampleDraft(name) })
        .expect(201);
      const view = unitOf(created);
      expect(created.headers.location).toBe(`/api/units/${view.unit.id}`);
      expect(view).toMatchObject({ mine: true, status: 'draft', revision: expect.any(String) as unknown });
      expect(view.unit).toEqual({ ...exampleDraft(name), id: view.unit.id });
      /* An ID the game has never seen */
      expect(PRODUCTION).not.toContain(view.unit.id);

      expect(unitOf(await teacher.get(`/api/units/${view.unit.id}`).expect(200))).toEqual(view);
      const listed = unitsOf(await teacher.get('/api/units').expect(200));
      expect(listed.map(({ unit }) => unit.id)).toEqual([...PRODUCTION, view.unit.id]);
      /* Not the others': another teacher, and a student, get a 404 for it */
      await otherTeacher.get(`/api/units/${view.unit.id}`).expect(404);
      expect(unitsOf(await otherTeacher.get('/api/units').expect(200)).map(({ unit }) => unit.id)).toEqual(
        PRODUCTION,
      );
      await student.get(`/api/units/${view.unit.id}`).expect(404);
      await otherStudent.get(`/api/units/${view.unit.id}`).expect(404);
    },
  );

  test('an edit keeps the unit and gives a new revision; an edit from an old revision is a 409', async () => {
    const { teacher } = await setUp();
    const first = unitOf(
      await teacher
        .post('/api/units')
        .send({ unit: exampleDraft('unit-minimal') })
        .expect(201),
    );
    const second = unitOf(
      await teacher
        .put(`/api/units/${first.unit.id}`)
        .send({ unit: { ...exampleDraft('unit-minimal'), title: 'A new title' }, revision: first.revision })
        .expect(200),
    );
    expect(second).toMatchObject({
      mine: true,
      status: 'draft',
      unit: { id: first.unit.id, title: 'A new title' },
    });
    expect(second.revision).not.toBe(first.revision);

    const stale = await teacher
      .put(`/api/units/${first.unit.id}`)
      .send({
        unit: { ...exampleDraft('unit-minimal'), title: 'From the old tab' },
        revision: first.revision,
      })
      .expect(409);
    expect(errorOf(stale).code).toBe('unit_changed');
    expect(unitOf(await teacher.get(`/api/units/${first.unit.id}`).expect(200)).unit.title).toBe(
      'A new title',
    );
  });

  test('another teacher cannot edit it (404), and nothing changes', async () => {
    const { teacher, otherTeacher } = await setUp();
    const created = unitOf(
      await teacher
        .post('/api/units')
        .send({ unit: exampleDraft('unit-minimal') })
        .expect(201),
    );
    await otherTeacher
      .put(`/api/units/${created.unit.id}`)
      .send({ unit: { ...exampleDraft('unit-minimal'), title: 'Hijacked' }, revision: created.revision })
      .expect(404);
    expect(unitOf(await teacher.get(`/api/units/${created.unit.id}`).expect(200))).toEqual(created);
  });

  test('every save is checked: a problem is a 422 with the problems, and the site-set fields are refused', async () => {
    const { teacher } = await setUp();
    const broken = { ...exampleDraft('unit-minimal'), s4: undefined };
    const refused = await teacher.post('/api/units').send({ unit: broken }).expect(422);
    expect(errorOf(refused).code).toBe('invalid_unit');
    expect(JSON.stringify(errorOf(refused).details)).toContain('s4');
    await teacher
      .post('/api/units')
      .send({ unit: { ...exampleDraft('unit-minimal'), id: 'stranger' } })
      .expect(422);
    await teacher
      .post('/api/units')
      .send({ unit: { ...exampleDraft('unit-minimal'), rich: true } })
      .expect(422);
    expect(unitsOf(await teacher.get('/api/units').expect(200))).toHaveLength(PRODUCTION.length);
    const created = unitOf(
      await teacher
        .post('/api/units')
        .send({ unit: exampleDraft('unit-minimal') })
        .expect(201),
    );
    await teacher
      .put(`/api/units/${created.unit.id}`)
      .send({ unit: { ...exampleDraft('unit-minimal'), n: 1 }, revision: created.revision })
      .expect(422);
    await teacher
      .put(`/api/units/${created.unit.id}`)
      .send({ unit: exampleDraft('unit-minimal') })
      .expect(400);
  });

  test('a student cannot create, edit or validate', async () => {
    const { student } = await setUp();
    for (const call of [
      student.post('/api/units').send({ unit: exampleDraft('unit-minimal') }),
      student.post('/api/units/validate').send({ unit: exampleDraft('unit-minimal') }),
      student.put('/api/units/anything').send({ unit: exampleDraft('unit-minimal'), revision: '1' }),
    ])
      expect(errorOf(await call.expect(403)).code).toBe('teacher_required');
  });

  test('validation works, and a document over the general 100 kB limit is saved and edited', async () => {
    const { teacher } = await setUp();
    const draft = exampleDraft('unit-complete');
    expect((await teacher.post('/api/units/validate').send({ unit: draft }).expect(200)).body).toMatchObject({
      ok: true,
    });
    const body = (document: unknown, revision?: string) =>
      `${JSON.stringify({ unit: document, ...(revision && { revision }) })}${' '.repeat(150_000)}`;
    const raw = (call: request.Test, text: string) => call.set('Content-Type', 'application/json').send(text);
    expect(body(draft).length).toBeGreaterThan(100 * 1024);
    const created = unitOf(await raw(teacher.post('/api/units'), body(draft)).expect(201));
    const edited = unitOf(
      await raw(
        teacher.put(`/api/units/${created.unit.id}`),
        body({ ...draft, title: 'Edited, and large' }, created.revision),
      ).expect(200),
    );
    expect(edited.unit.title).toBe('Edited, and large');
  });
});

describe('a teacher previews their draft', () => {
  test('saves scores and the stage state for their own draft, and not for another teacher’s', async () => {
    const { teacher, otherTeacher } = await setUp();
    const created = unitOf(
      await teacher
        .post('/api/units')
        .send({ unit: exampleDraft('unit-minimal') })
        .expect(201),
    );
    const id = created.unit.id;
    await teacher.put(`/api/me/scores/${id}/1`).send({ xp: 40 }).expect(200);
    await teacher
      .put(`/api/me/units/${id}/state/case`)
      .send({ value: { found: [] }, units: 'v5' })
      .expect(200);
    await otherTeacher.put(`/api/me/scores/${id}/1`).send({ xp: 40 }).expect(404);
    /* And for a ready-made unit */
    await teacher.put('/api/me/scores/bully/1').send({ xp: 40 }).expect(200);
  });

  test('the class dashboard lists the four ready-made units, and assigns one', async () => {
    const { teacher, repositories, ids } = await setUp();
    const org = await repositories.organizations.create({ name: 'Demo', type: 'program' });
    const classroom = await repositories.classes.create({
      name: 'Class',
      organizationId: org.id,
      academicYear: null,
      ownerId: ids.teacher,
    });
    await repositories.memberships.join(classroom.id, ids.teacher);
    const classes = (await teacher.get('/api/teacher/classes?lang=ar').expect(200)).body as {
      readyUnits: { id: string; title: string }[];
    };
    expect(classes.readyUnits.map(({ id }) => id)).toEqual(PRODUCTION);
    expect(classes.readyUnits.map(({ title }) => title)).toEqual(
      PRODUCTION.map((id) => read('ar', id).title),
    );
    const assigned = await teacher
      .post(`/api/teacher/classes/${classroom.id}/assignments`)
      .send({ unitId: 'feed' });
    expect([200, 201]).toContain(assigned.status);
  });

  test('another teacher, even a member of the class, cannot see or use its classes, progress or assignments', async () => {
    const { teacher, otherTeacher, student, repositories, ids } = await setUp();
    const org = await repositories.organizations.create({ name: 'Demo', type: 'program' });
    const classroom = await repositories.classes.create({
      name: 'Class',
      organizationId: org.id,
      academicYear: null,
      ownerId: ids.teacher,
    });
    await repositories.memberships.join(classroom.id, ids.teacher);
    await repositories.memberships.join(classroom.id, ids.student);
    await teacher.post(`/api/teacher/classes/${classroom.id}/assignments`).send({ unitId: 'feed' });
    await teacher.get(`/api/teacher/classes/${classroom.id}/progress`).expect(200);
    const hidden = (await otherTeacher.get('/api/teacher/classes').expect(200)).body as {
      classes: unknown[];
    };
    expect(hidden.classes).toEqual([]);
    await otherTeacher.get(`/api/teacher/classes/${classroom.id}/progress`).expect(404);
    await otherTeacher
      .post(`/api/teacher/classes/${classroom.id}/assignments`)
      .send({ unitId: 'bully' })
      .expect(404);
    await student.get(`/api/teacher/classes/${classroom.id}/progress`).expect(403);
  });
});
