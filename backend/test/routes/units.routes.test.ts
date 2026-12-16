import request from 'supertest';
import { expect, test } from 'vitest';
import { errorOf, testApp } from '../fixtures/app.ts';
import { content, newUnit } from '../fixtures/content.ts';
import { ME, OTHER } from '../fixtures/services.ts';

test('every route needs the player’s ID, and it must be a UUID', async () => {
  const { app } = await testApp();
  expect(errorOf(await request(app).get('/api/units').expect(400)).code).toBe('missing_player_id');
  expect(errorOf(await request(app).get('/api/units').set('X-Player-Id', 'me').expect(400)).code).toBe(
    'invalid_player_id',
  );
});

test('GET /api/units lists the units for the language asked for', async () => {
  const { app } = await testApp();
  const response = await request(app).get('/api/units?lang=he').set('X-Player-Id', ME).expect(200);
  expect(response.body).toEqual({ units: content.units.map(({ unit }) => ({ unit, mine: false })) });
  const bad = await request(app).get('/api/units?lang=../x').set('X-Player-Id', ME).expect(400);
  expect(errorOf(bad)).toMatchObject({ code: 'invalid_request', details: [{ path: 'query.lang' }] });
});

test('POST /api/units saves the unit: 201, with its address in Location, and it can be read there', async () => {
  const { app } = await testApp();
  const created = await request(app)
    .post('/api/units')
    .set('X-Player-Id', ME)
    .send({ unit: newUnit() })
    .expect(201);
  const body = created.body as { unit: { unit: { id: string }; mine: boolean } };
  expect(body.unit.mine).toBe(true);
  expect(created.headers.location).toBe(`/api/units/${body.unit.unit.id}`);
  const read = await request(app)
    .get(created.headers.location ?? '')
    .set('X-Player-Id', OTHER)
    .expect(200);
  expect(read.body).toEqual({ unit: { ...body.unit, mine: false } });
});

test('POST /api/units: a body without a unit is a 400, and a unit outside the template a 422 with its problems', async () => {
  const { app } = await testApp();
  const empty = await request(app).post('/api/units').set('X-Player-Id', ME).send({}).expect(400);
  expect(errorOf(empty)).toMatchObject({ code: 'invalid_request', details: [{ path: 'body.unit' }] });
  const invalid = await request(app)
    .post('/api/units')
    .set('X-Player-Id', ME)
    .send({ unit: { ...newUnit(), title: '' } })
    .expect(422);
  expect(errorOf(invalid)).toMatchObject({
    code: 'invalid_unit',
    details: [{ path: 'title', code: 'missing-text' }],
  });
});

test('GET /api/units/:unitId of a unit that does not exist is a 404', async () => {
  const { app } = await testApp();
  const response = await request(app).get('/api/units/nope').set('X-Player-Id', ME).expect(404);
  expect(errorOf(response).code).toBe('unit_not_found');
});
