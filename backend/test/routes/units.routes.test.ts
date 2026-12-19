import request from 'supertest';
import { expect, test } from 'vitest';
import { CLIENT_ORIGIN, OTHER_STUDENT, STUDENT, errorOf, testApp } from '../fixtures/app.ts';
import { ME } from '../fixtures/services.ts';
import { content, newUnit } from '../fixtures/content.ts';

test('units need a session even when the old header is sent', async () => {
  const { app } = await testApp();
  await request(app).get('/api/units').expect(401);
  await request(app).get('/api/units').set('X-Player-Id', '7b0c5c3e-2f2a-4d5e-9a51-3c1f1e2a9b10').expect(401);
});

test('GET /api/units lists the units for the language asked for', async () => {
  const { app, meCookie } = await testApp();
  const response = await request(app)
    .get('/api/units?lang=he')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .expect(200);
  expect(response.body).toEqual({ units: content.units.map(({ unit }) => ({ unit, mine: false })) });
  const bad = await request(app)
    .get('/api/units?lang=../x')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .expect(400);
  expect(errorOf(bad)).toMatchObject({ code: 'invalid_request', details: [{ path: 'query.lang' }] });
});

test('GET /api/units and /api/units/:id in Arabic give the ready-made units translated', async () => {
  const { app, meCookie } = await testApp();
  const get = (path: string) => request(app).get(path).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN);
  const arabic = content.unitTranslations.filter(({ unit }) => unit.lang === 'ar');
  const list = await get('/api/units?lang=ar').expect(200);
  expect(list.body).toEqual({ units: arabic.map(({ unit }) => ({ unit, mine: false })) });
  const one = await get('/api/units/bully?lang=ar').expect(200);
  expect((one.body as { unit: { unit: { title: string } } }).unit.unit.title).toBe(
    arabic.find(({ unit }) => unit.id === 'bully')?.unit.title,
  );
  await get('/api/units/bully?lang=../x').expect(400);
});

test('a feed share does not give students access without an assignment', async () => {
  const { app, meCookie, studentCookie, repositories } = await testApp();
  const created = await request(app)
    .post('/api/units')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ unit: newUnit() })
    .expect(201);
  const body = created.body as { unit: { unit: { id: string }; mine: boolean } };
  expect(body.unit.mine).toBe(true);
  expect(created.headers.location).toBe(`/api/units/${body.unit.unit.id}`);
  const url = String(created.headers.location);
  const unitId = body.unit.unit.id;
  await request(app).get(url).set('Cookie', studentCookie).expect(404);
  const statePath = `/api/me/units/${unitId}/state/case`;
  await request(app).get(statePath).set('Cookie', studentCookie).expect(404);
  await request(app)
    .put(statePath)
    .set('Cookie', studentCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ value: {} })
    .expect(404);
  await request(app)
    .put('/api/me/scores/' + unitId + '/1')
    .set('Cookie', studentCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ xp: 10 })
    .expect(404);
  await request(app)
    .post('/api/feed/posts')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ unitId, authorName: 'Teacher', authorRole: 'Teacher', grade: "ו'" })
    .expect(201);
  await request(app).get(url).set('Cookie', studentCookie).expect(404);
  await request(app).get(statePath).set('Cookie', studentCookie).expect(404);
  await request(app)
    .put('/api/me/scores/' + unitId + '/1')
    .set('Cookie', studentCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ xp: 10 })
    .expect(404);

  const organization = await repositories.organizations.create({ name: 'School', type: 'school' });
  const classroom = await repositories.classes.create({
    organizationId: organization.id,
    name: 'Class',
    academicYear: null,
    ownerId: ME,
  });
  await repositories.memberships.join(classroom.id, STUDENT);
  await repositories.assignments.createMany({
    classIds: [classroom.id],
    unitId,
    assignedBy: ME,
    dueAt: null,
  });
  await request(app).get(url).set('Cookie', studentCookie).expect(200);
  await request(app).get(statePath).set('Cookie', studentCookie).expect(200, { state: null });
  await request(app)
    .put('/api/me/scores/' + unitId + '/1')
    .set('Cookie', studentCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ xp: 10 })
    .expect(200);
  await request(app).get('/api/me/scores').set('Cookie', meCookie).expect(200, { scores: [] });
});

test('students in different classes cannot list or reach each other’s units', async () => {
  const { app, studentCookie, otherStudentCookie, repositories } = await testApp();
  const organization = await repositories.organizations.create({ name: 'School', type: 'school' });
  const makeClass = (name: string) =>
    repositories.classes.create({ organizationId: organization.id, name, academicYear: null, ownerId: ME });
  const [firstClass, secondClass] = await Promise.all([makeClass('A'), makeClass('B')]);
  await repositories.memberships.join(firstClass.id, STUDENT);
  await repositories.memberships.join(secondClass.id, OTHER_STUDENT);
  const [firstAssignment] = await repositories.assignments.createMany({
    classIds: [firstClass.id],
    unitId: 'stranger',
    assignedBy: ME,
    dueAt: null,
  });
  await repositories.assignments.createMany({
    classIds: [secondClass.id],
    unitId: 'bully',
    assignedBy: ME,
    dueAt: null,
  });

  const idsFor = async (cookie: string) =>
    (
      (await request(app).get('/api/units').set('Cookie', cookie).expect(200)).body as {
        units: { unit: { id: string } }[];
      }
    ).units.map(({ unit }) => unit.id);
  expect(await idsFor(studentCookie)).toEqual(['stranger']);
  expect(await idsFor(otherStudentCookie)).toEqual(['bully']);
  await request(app).get('/api/units/bully').set('Cookie', studentCookie).expect(404);
  await request(app).get('/api/units/stranger').set('Cookie', otherStudentCookie).expect(404);
  await request(app)
    .patch('/api/me')
    .set('Cookie', studentCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ currentUnitId: 'bully' })
    .expect(404);
  await request(app)
    .delete('/api/me/units/bully/progress')
    .set('Cookie', studentCookie)
    .set('Origin', CLIENT_ORIGIN)
    .expect(404);
  await request(app)
    .patch('/api/me')
    .set('Cookie', studentCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ currentUnitId: 'stranger' })
    .expect(200);
  await request(app)
    .put('/api/me/scores/stranger/1')
    .set('Cookie', studentCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ xp: 30 })
    .expect(200);
  if (!firstAssignment) throw new Error('Expected assignment');
  await repositories.assignments.archive(firstAssignment.id);
  await request(app).get('/api/units/stranger').set('Cookie', studentCookie).expect(404);
  expect(
    (await request(app).get('/api/me/scores').set('Cookie', studentCookie).expect(200)).body,
  ).toMatchObject({ scores: [{ unitId: 'stranger', stage: 1, bestXp: 30 }] });
  await request(app)
    .get('/api/me')
    .set('Cookie', studentCookie)
    .expect(200)
    .expect(({ body }) => {
      expect(body).toMatchObject({ player: { currentUnitId: 'stranger' } });
    });
});

test('POST /api/units: a body without a unit is a 400, and a unit outside the template a 422 with its problems', async () => {
  const { app, meCookie } = await testApp();
  const empty = await request(app)
    .post('/api/units')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({})
    .expect(400);
  expect(errorOf(empty)).toMatchObject({ code: 'invalid_request', details: [{ path: 'body.unit' }] });
  const invalid = await request(app)
    .post('/api/units')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ unit: { ...newUnit(), title: '' } })
    .expect(422);
  expect(errorOf(invalid)).toMatchObject({
    code: 'invalid_unit',
    details: [{ path: 'title', code: 'missing-text' }],
  });
});

test('GET /api/units/:unitId of a unit that does not exist is a 404', async () => {
  const { app, meCookie } = await testApp();
  const response = await request(app)
    .get('/api/units/nope')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .expect(404);
  expect(errorOf(response).code).toBe('unit_not_found');
});

test('GET /api/units/:id carries the phone case of the unit, in its language, and the list does not', async () => {
  const { app, meCookie } = await testApp();
  const get = (path: string) => request(app).get(path).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN);
  for (const id of ['stranger', 'missing-package']) {
    const he = await get(`/api/units/${id}?lang=he`).expect(200);
    const ar = await get(`/api/units/${id}?lang=ar`).expect(200);
    const heCase = (he.body as { unit: { phoneCase?: unknown } }).unit.phoneCase;
    const arCase = (ar.body as { unit: { phoneCase?: unknown } }).unit.phoneCase;
    expect(heCase).toEqual(content.phoneCases.find((c) => c.unitId === id && c.lang === 'he')?.phoneCase);
    expect(arCase).toEqual(content.phoneCases.find((c) => c.unitId === id && c.lang === 'ar')?.phoneCase);
    expect(heCase).toBeDefined();
    expect(arCase).not.toEqual(heCase);
  }
  const list = await get('/api/units?lang=he').expect(200);
  for (const entry of (list.body as { units: { unit: unknown; phoneCase?: unknown }[] }).units) {
    expect(entry).not.toHaveProperty('phoneCase');
  }
  const bully = await get('/api/units/bully?lang=he').expect(200);
  expect((bully.body as { unit: { phoneCase?: unknown } }).unit.phoneCase).toBeUndefined();
});

test('GET /api/units/:id carries the Bee Kingdom of a rich unit, in its language, and the list and other units do not', async () => {
  const { app, meCookie } = await testApp();
  const get = (path: string) => request(app).get(path).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN);
  for (const id of ['stranger', 'missing-package']) {
    const he = await get(`/api/units/${id}?lang=he`).expect(200);
    const ar = await get(`/api/units/${id}?lang=ar`).expect(200);
    const heKingdom = (he.body as { unit: { beeKingdom?: unknown } }).unit.beeKingdom;
    const arKingdom = (ar.body as { unit: { beeKingdom?: unknown } }).unit.beeKingdom;
    expect(heKingdom).toEqual(
      content.beeKingdoms.find((k) => k.unitId === id && k.lang === 'he')?.beeKingdom,
    );
    expect(arKingdom).toEqual(
      content.beeKingdoms.find((k) => k.unitId === id && k.lang === 'ar')?.beeKingdom,
    );
    expect(heKingdom).toBeDefined();
    expect(arKingdom).not.toEqual(heKingdom);
  }
  const list = await get('/api/units?lang=he').expect(200);
  for (const entry of (list.body as { units: object[] }).units)
    expect(entry).not.toHaveProperty('beeKingdom');
  /* A unit with its own s2 plays that */
  const bully = await get('/api/units/bully?lang=he').expect(200);
  expect((bully.body as { unit: { beeKingdom?: unknown } }).unit.beeKingdom).toBeUndefined();
});

test('GET /api/units/:id carries the Time Machine of a rich unit, in its language, and the list and other units do not', async () => {
  const { app, meCookie } = await testApp();
  const get = (path: string) => request(app).get(path).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN);
  for (const id of ['stranger', 'missing-package']) {
    const he = await get(`/api/units/${id}?lang=he`).expect(200);
    const ar = await get(`/api/units/${id}?lang=ar`).expect(200);
    const heMachine = (he.body as { unit: { timeMachine?: unknown } }).unit.timeMachine;
    const arMachine = (ar.body as { unit: { timeMachine?: unknown } }).unit.timeMachine;
    expect(heMachine).toEqual(
      content.timeMachines.find((k) => k.unitId === id && k.lang === 'he')?.timeMachine,
    );
    expect(arMachine).toEqual(
      content.timeMachines.find((k) => k.unitId === id && k.lang === 'ar')?.timeMachine,
    );
    expect(heMachine).toBeDefined();
    expect(arMachine).not.toEqual(heMachine);
  }
  const list = await get('/api/units?lang=he').expect(200);
  for (const entry of (list.body as { units: object[] }).units)
    expect(entry).not.toHaveProperty('timeMachine');
  /* A unit with its own s3 plays that */
  const bully = await get('/api/units/bully?lang=he').expect(200);
  expect((bully.body as { unit: { timeMachine?: unknown } }).unit.timeMachine).toBeUndefined();
});

test('GET /api/units/:id carries the Swarm of a rich unit, in its language, and the list and other units do not', async () => {
  const { app, meCookie } = await testApp();
  const get = (path: string) => request(app).get(path).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN);
  for (const id of ['stranger', 'missing-package']) {
    const he = await get(`/api/units/${id}?lang=he`).expect(200);
    const ar = await get(`/api/units/${id}?lang=ar`).expect(200);
    const heSwarm = (he.body as { unit: { swarm?: unknown } }).unit.swarm;
    const arSwarm = (ar.body as { unit: { swarm?: unknown } }).unit.swarm;
    expect(heSwarm).toEqual(content.swarms.find((k) => k.unitId === id && k.lang === 'he')?.swarm);
    expect(arSwarm).toEqual(content.swarms.find((k) => k.unitId === id && k.lang === 'ar')?.swarm);
    expect(heSwarm).toBeDefined();
    expect(arSwarm).not.toEqual(heSwarm);
  }
  const list = await get('/api/units?lang=he').expect(200);
  for (const entry of (list.body as { units: object[] }).units) expect(entry).not.toHaveProperty('swarm');
  const bully = await get('/api/units/bully?lang=he').expect(200);
  expect((bully.body as { unit: { swarm?: unknown } }).unit.swarm).toBeUndefined();
});
