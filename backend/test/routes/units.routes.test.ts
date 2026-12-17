import request from 'supertest';
import { expect, test } from 'vitest';
import { CLIENT_ORIGIN, errorOf, testApp } from '../fixtures/app.ts';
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

test('a teacher-created unit stays private until it is shared in the feed', async () => {
  const { app, meCookie, studentCookie } = await testApp();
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
