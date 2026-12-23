import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { expect, test } from 'vitest';
import { CLIENT_ORIGIN, STUDENT, testApp } from '../fixtures/app.ts';
import { ME } from '../fixtures/services.ts';

const ON = { CLASS_TOPIC_ALERTS: true };

/** ME's class with the test student and `more` other students */
async function setUp(settings = ON, more = 11) {
  const fixture = await testApp({}, settings);
  const { repositories } = fixture;
  const org = await repositories.organizations.create({ name: 'Fictional program', type: 'program' });
  const classroom = await repositories.classes.create({
    organizationId: org.id,
    name: 'Fictional class',
    academicYear: null,
    ownerId: ME,
  });
  await repositories.memberships.join(classroom.id, STUDENT);
  for (let n = 0; n < more; n++) {
    const id = randomUUID();
    await repositories.players.findOrCreate(id);
    await repositories.accounts.save({
      playerId: id,
      authUserId: id,
      displayName: 'student',
      role: 'student',
      isActive: true,
      addressForm: null,
    });
    await repositories.memberships.join(classroom.id, id);
  }
  return { ...fixture, classroom, topics: `/api/teacher/classes/${classroom.id}/topics` };
}

const send = (app: Parameters<typeof request>[0], cookie: string, body: unknown, origin = CLIENT_ORIGIN) =>
  request(app)
    .post('/api/me/topics')
    .set('Cookie', cookie)
    .set('Origin', origin)
    .send(body as object);

test('a student’s device sends topic names, and gets 204 with nothing in it', async () => {
  const { app, studentCookie, repositories, classroom } = await setUp();
  const response = await send(app, studentCookie, { topics: ['bullying'] }).expect(204);
  expect(response.text).toBe('');
  expect(await repositories.topicSignals.countSince(classroom.id, '2000-01-01')).toEqual([
    { topic: 'bullying', students: 1 },
  ]);
});

test('only topic names are taken: text, an unknown topic or an empty list is refused', async () => {
  const { app, studentCookie } = await setUp();
  await send(app, studentCookie, { topics: ['bullying'], text: 'מציקים לי' }).expect(400);
  await send(app, studentCookie, { topics: ['gossip'] }).expect(400);
  await send(app, studentCookie, { topics: [] }).expect(400);
  await send(app, studentCookie, { topics: 'bullying' }).expect(400);
});

test('a mark needs a session and the site’s own origin', async () => {
  const { app, studentCookie } = await setUp();
  await request(app)
    .post('/api/me/topics')
    .send({ topics: ['bullying'] })
    .expect(401);
  await send(app, studentCookie, { topics: ['bullying'] }, 'https://elsewhere.example').expect(403);
});

test('while off, the device still gets 204, nothing is kept, and the teacher reads off', async () => {
  const { app, studentCookie, meCookie, repositories, classroom, topics } = await setUp({
    CLASS_TOPIC_ALERTS: false,
  });
  await send(app, studentCookie, { topics: ['bullying'] }).expect(204);
  expect(await repositories.topicSignals.countSince(classroom.id, '2000-01-01')).toEqual([]);
  await request(app).get(topics).set('Cookie', meCookie).expect(200, { status: 'off' });
});

test('only the class’s owner reads its topics', async () => {
  const { app, meCookie, otherCookie, studentCookie, topics } = await setUp();
  await request(app).get(topics).expect(401);
  await request(app).get(topics).set('Cookie', studentCookie).expect(403);
  await request(app).get(topics).set('Cookie', otherCookie).expect(404);
  await request(app).get('/api/teacher/classes/not-a-uuid/topics').set('Cookie', meCookie).expect(400);
  const response = await request(app).get(topics).set('Cookie', meCookie).expect(200);
  expect(response.body).toMatchObject({ status: 'on', classSize: 12, topics: [] });
});
