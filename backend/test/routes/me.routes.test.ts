import request from 'supertest';
import { expect, test, vi } from 'vitest';
import { PlayersService } from '../../src/services/players.service.ts';
import { CLIENT_ORIGIN, errorOf, testApp } from '../fixtures/app.ts';
import { ME, NOW } from '../fixtures/services.ts';

const now = () => NOW;

test('all serialized profile responses omit server-only fields even if a service returns them', async () => {
  const { app, meCookie } = await testApp({ now });
  const profile = {
    id: ME,
    currentUnitId: null,
    streak: 0,
    lastVisit: null,
    beeLook: {},
    beeChosen: false,
    beeName: null,
    welcomeStep: null,
    allBeeItemsOpen: false,
    allStagesOpen: false,
    closetSeen: 0,
    createdAt: NOW.toISOString(),
  };
  const internal = {
    ...profile,
    authUserId: ME,
    isActive: true,
    identifierDigest: 'private',
    authAlias: 'secret',
  };
  try {
    vi.spyOn(PlayersService.prototype, 'get').mockResolvedValue(internal);
    vi.spyOn(PlayersService.prototype, 'update').mockResolvedValue(internal);
    vi.spyOn(PlayersService.prototype, 'recordVisit').mockResolvedValue(internal);
    for (const req of [
      request(app).get('/api/me'),
      request(app).patch('/api/me').send({ closetSeen: 2 }),
      request(app)
        .post('/api/me/visits')
        .send({ today: NOW.toISOString().slice(0, 10) }),
    ]) {
      const response = await req.set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN).expect(200);
      expect(response.body).toEqual({ player: profile });
    }
  } finally {
    vi.restoreAllMocks();
  }
});

test('GET /api/me returns the signed-in player; PATCH changes only what is sent', async () => {
  const { app, meCookie } = await testApp({ now });
  const first = await request(app)
    .get('/api/me')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .expect(200);
  expect(first.body).toMatchObject({ player: { id: ME, streak: 0, beeLook: {} } });
  const patched = await request(app)
    .patch('/api/me')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ beeLook: { color: 'mint' }, closetSeen: 2 })
    .expect(200);
  expect(patched.body).toEqual({
    player: { ...(first.body as { player: object }).player, beeLook: { color: 'mint' }, closetSeen: 2 },
  });
});

test('PATCH /api/me: an unknown field or a wrong type is a 400; a current unit that does not exist a 404', async () => {
  const { app, meCookie } = await testApp({ now });
  const unknown = await request(app)
    .patch('/api/me')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ streak: 99 })
    .expect(400);
  expect(errorOf(unknown).code).toBe('invalid_request');
  await request(app)
    .patch('/api/me')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ allStagesOpen: 'yes' })
    .expect(400);
  const missing = await request(app)
    .patch('/api/me')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ currentUnitId: 'nope' })
    .expect(404);
  expect(errorOf(missing).code).toBe('unit_not_found');
});

test('POST /api/me/visits counts the streak; a date that is not near today is a 422', async () => {
  const { app, meCookie } = await testApp({ now });
  const visit = await request(app)
    .post('/api/me/visits')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ today: '2026-12-14' })
    .expect(200);
  expect(visit.body).toMatchObject({ player: { streak: 1, lastVisit: '2026-12-14' } });
  await request(app)
    .post('/api/me/visits')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ today: '14/12/2026' })
    .expect(400);
  const far = await request(app)
    .post('/api/me/visits')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ today: '2027-01-01' })
    .expect(422);
  expect(errorOf(far).code).toBe('invalid_date');
});

test('scores: PUT keeps the best, GET lists them, DELETE of the unit’s progress removes them (204)', async () => {
  const { app, meCookie } = await testApp({ now });
  const put = (xp: unknown) =>
    request(app)
      .put('/api/me/scores/bully/3')
      .set('Cookie', meCookie)
      .set('Origin', CLIENT_ORIGIN)
      .send({ xp });
  expect((await put(40).expect(200)).body).toEqual({
    score: { unitId: 'bully', stage: 3, bestXp: 40, updatedAt: NOW.toISOString() },
  });
  expect((await put(10).expect(200)).body).toMatchObject({ score: { bestXp: 40 } });
  await put(-1).expect(400);
  await put(1.5).expect(400);
  const list = await request(app)
    .get('/api/me/scores')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .expect(200);
  expect(list.body).toMatchObject({ scores: [{ unitId: 'bully', stage: 3, bestXp: 40 }] });
  const reset = await request(app)
    .delete('/api/me/units/bully/progress')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .expect(204);
  expect(reset.text).toBe('');
  expect(
    (await request(app).get('/api/me/scores').set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN)).body,
  ).toEqual({ scores: [] });
});

test('scores: a stage that is not 1 to 4 is a 400 (5 was the memory game), and a unit that does not exist a 404', async () => {
  const { app, meCookie } = await testApp({ now });
  for (const stage of ['0', '5', '6', 'two']) {
    await request(app)
      .put(`/api/me/scores/bully/${stage}`)
      .set('Cookie', meCookie)
      .set('Origin', CLIENT_ORIGIN)
      .send({ xp: 1 })
      .expect(400);
  }
  const missing = await request(app)
    .put('/api/me/scores/nope/1')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ xp: 1 })
    .expect(404);
  expect(errorOf(missing).code).toBe('unit_not_found');
});

test('a stage’s state: null before it is saved, then what was saved; an unknown key is a 400', async () => {
  const { app, meCookie } = await testApp({ now });
  const path = '/api/me/units/bully/state/case';
  expect(
    (await request(app).get(path).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN).expect(200)).body,
  ).toEqual({ state: null });
  const saved = await request(app)
    .put(path)
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .send({ value: { cards: [1, 2] }, units: 'v5' })
    .expect(200);
  expect(saved.body).toEqual({
    state: { key: 'case', value: { cards: [1, 2] }, updatedAt: NOW.toISOString() },
  });
  expect((await request(app).get(path).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN)).body).toEqual(
    saved.body,
  );
  await request(app)
    .get('/api/me/units/bully/state/other')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .expect(400);
  await request(app).put(path).set('Cookie', meCookie).set('Origin', CLIENT_ORIGIN).send({}).expect(400);
});

test('PATCH /api/me takes the merge patch media type as well as plain JSON', async () => {
  const { app, meCookie } = await testApp({ now });
  const response = await request(app)
    .patch('/api/me')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .set('Content-Type', 'application/merge-patch+json')
    .send(JSON.stringify({ beeChosen: true }))
    .expect(200);
  expect(response.body).toMatchObject({ player: { beeChosen: true } });
});

test('PATCH /api/me saves the bee’s name trimmed, and refuses a name that is empty, too long or a way to reach someone', async () => {
  const { app, meCookie } = await testApp({ now });
  const patch = (body: unknown) =>
    request(app)
      .patch('/api/me')
      .set('Cookie', meCookie)
      .set('Origin', CLIENT_ORIGIN)
      .send(body as object);
  const response = await patch({ beeName: '  זוזו  ', welcomeStep: 'start' }).expect(200);
  expect(response.body).toMatchObject({ player: { beeName: 'זוזו', welcomeStep: 'start' } });
  for (const beeName of ['   ', 'א'.repeat(21), 'www.example.com', '0501234567', 'a\u0007b'])
    await patch({ beeName }).expect(400);
  await patch({ welcomeStep: 'address' }).expect(400);
  const back = await patch({ beeName: null }).expect(200);
  expect(back.body).toMatchObject({ player: { beeName: null } });
});

test('an ID in a path is taken as it is, not trimmed', async () => {
  const { app, meCookie } = await testApp({ now });
  await request(app)
    .get('/api/me/units/%20bully/state/case')
    .set('Cookie', meCookie)
    .set('Origin', CLIENT_ORIGIN)
    .expect(404);
});
