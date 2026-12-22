import request from 'supertest';
import { expect, test } from 'vitest';
import { ChatLimits } from '../../src/queenb/chat-limits.ts';
import type { ChatInput, ChatProvider } from '../../src/queenb/chat-provider.ts';
import { FAKE_REPLIES } from '../../src/queenb/fake-chat-provider.ts';
import { CLIENT_ORIGIN, errorOf, testApp } from '../fixtures/app.ts';

const CHAT = '/api/queenb/chat';
const ON = { QUEENB_CHAT_ENABLED: true };
/* Text that must not reach the log */
const PRIVATE = 'my-private-words-7f3a';
const body = { message: 'מה עושים כשזר כותב לי?', lang: 'he', place: { kind: 'map' } };

const post = (app: Parameters<typeof request>[0], cookie: string, sent: unknown = body) =>
  request(app)
    .post(CHAT)
    .set('Cookie', cookie)
    .set('Origin', CLIENT_ORIGIN)
    .send(sent as object);

test('POST /api/queenb/chat answers with the fake reply, for a student and for a teacher', async () => {
  const { app, studentCookie, meCookie } = await testApp({}, ON);
  const student = await post(app, studentCookie).expect(200);
  expect(student.body).toEqual({ reply: FAKE_REPLIES.he });
  expect(student.headers['cache-control']).toBe('no-store');
  const teacher = await post(app, meCookie, { ...body, lang: 'ar' }).expect(200);
  expect(teacher.body).toEqual({ reply: FAKE_REPLIES.ar });
});

test('it needs a session (401), and is called only from the client (403)', async () => {
  const { app, studentCookie } = await testApp({}, ON);
  await request(app).post(CHAT).set('Origin', CLIENT_ORIGIN).send(body).expect(401);
  await request(app)
    .post(CHAT)
    .set('Cookie', studentCookie)
    .set('Origin', 'https://evil.example')
    .send(body)
    .expect(403);
});

test('off by default: 503 chat_disabled, whatever the body', async () => {
  const { app, studentCookie } = await testApp();
  expect(errorOf(await post(app, studentCookie).expect(503)).code).toBe('chat_disabled');
  expect(errorOf(await post(app, studentCookie, {}).expect(503)).code).toBe('chat_disabled');
});

test('a wrong body is 400 invalid_request, without what was sent', async () => {
  const { app, studentCookie, lines } = await testApp({}, ON);
  const wrong: unknown[] = [
    {},
    { ...body, message: '   ' },
    { ...body, message: 'a'.repeat(301) },
    { ...body, lang: 'Hebrew' },
    { ...body, place: { kind: 'stage', stage: 9, unitId: 'stranger' } },
    { ...body, place: { kind: 'garden' } },
    { ...body, history: Array.from({ length: 7 }, () => ({ from: 'me', text: 'hi' })) },
    { ...body, history: [{ from: 'teacher', text: 'hi' }] },
    { ...body, extra: true },
    { ...body, message: PRIVATE.repeat(20) },
  ];
  for (const sent of wrong) {
    const response = await post(app, studentCookie, sent).expect(400);
    expect(errorOf(response).code).toBe('invalid_request');
    expect(JSON.stringify(response.body)).not.toContain(PRIVATE);
  }
  expect(JSON.stringify(lines)).not.toContain(PRIVATE);
});

test('a message with its history and its place is taken, with spaces around it dropped, and the game context', async () => {
  let sent: unknown;
  const provider: ChatProvider = {
    name: 'test',
    reply: (input) => {
      sent = input;
      return Promise.resolve({ text: 'ok' });
    },
  };
  const { app, meCookie } = await testApp({ chatProvider: provider }, ON);
  await post(app, meCookie, {
    message: '  hi  ',
    history: [
      { from: 'me', text: 'hello' },
      { from: 'queenb', text: 'hi there' },
    ],
    lang: 'en',
    place: { kind: 'stage', stage: 1, unitId: 'stranger' },
  }).expect(200);
  expect(sent).toMatchObject({
    lang: 'en',
    prompt: {
      message: 'hi',
      history: [
        { from: 'me', text: 'hello' },
        { from: 'queenb', text: 'hi there' },
      ],
    },
  });
  /* The context of the stage, as the server knows it: here the rich unit's stage 1, rendered */
  const { prompt } = sent as ChatInput;
  expect(prompt.context).toMatch(/^PLACE: stage 1\/4/);
  expect(sent).not.toHaveProperty('context');
});

test('a stage of a unit the player may not see is a 404: a student, of a unit not assigned to them', async () => {
  const { app, studentCookie } = await testApp({}, ON);
  const stage = { ...body, place: { kind: 'stage', stage: 2, unitId: 'bully' } };
  expect(errorOf(await post(app, studentCookie, stage).expect(404)).code).toBe('unit_not_found');
  /* On the map, a current unit they cannot see is only left out of the context */
  await post(app, studentCookie).expect(200);
});

test('too many messages: 429 chat_rate_limited, for that player only', async () => {
  const { app, studentCookie, otherStudentCookie } = await testApp(
    { chatLimits: new ChatLimits({ perMinute: 2, perDay: 10, allPerDay: 100 }) },
    ON,
  );
  await post(app, studentCookie).expect(200);
  await post(app, studentCookie).expect(200);
  expect(errorOf(await post(app, studentCookie).expect(429)).code).toBe('chat_rate_limited');
  await post(app, otherStudentCookie).expect(200);
});

test('the default limits answer 429 after five messages in a minute', async () => {
  const { app, studentCookie } = await testApp({}, ON);
  for (let i = 0; i < 5; i++) await post(app, studentCookie).expect(200);
  await post(app, studentCookie).expect(429);
});

test('nothing of a message or a reply is logged, also when the provider fails', async () => {
  const replying: ChatProvider = { name: 'test', reply: () => Promise.resolve({ text: `${PRIVATE} reply` }) };
  const ok = await testApp({ chatProvider: replying }, ON);
  await post(ok.app, ok.studentCookie, {
    ...body,
    message: PRIVATE,
    history: [{ from: 'me', text: PRIVATE }],
  }).expect(200);
  expect(ok.lines.length).toBeGreaterThan(0);
  expect(JSON.stringify(ok.lines)).not.toContain(PRIVATE);

  const failing: ChatProvider = {
    name: 'test',
    reply: (input) => Promise.reject(new Error(`the AI could not answer: ${input.prompt.message}`)),
  };
  const failed = await testApp({ chatProvider: failing }, ON);
  const response = await post(failed.app, failed.studentCookie, { ...body, message: PRIVATE }).expect(503);
  expect(errorOf(response).code).toBe('chat_unavailable');
  expect(JSON.stringify(response.body)).not.toContain(PRIVATE);
  /* The 503 is logged, as every 5xx is, with its fixed reason only */
  const logged = JSON.stringify(failed.lines);
  expect(logged).toContain('ChatUnavailableError');
  expect(logged).not.toContain(PRIVATE);
});

test('a disclosure is answered with the fixed reply, in Hebrew and Arabic: no provider is asked and nothing is logged', async () => {
  let calls = 0;
  const counting: ChatProvider = {
    name: 'test',
    reply: () => {
      calls++;
      return Promise.resolve({ text: 'ok' });
    },
  };
  const { app, studentCookie, lines } = await testApp({ chatProvider: counting }, ON);
  const hebrew = await post(app, studentCookie, {
    ...body,
    message: 'מישהי ביקשה ממני תמונות, מה לעשות',
  }).expect(200);
  expect(hebrew.body).toEqual({ reply: expect.stringContaining('105') as string, safety: 'danger' });
  const arabic = await post(app, studentCookie, {
    ...body,
    lang: 'ar',
    message: 'وحدة طلبت مني صور، شو اعمل',
  }).expect(200);
  expect(arabic.body).toMatchObject({
    safety: 'danger',
    reply: expect.stringContaining('مركز 105') as string,
  });
  expect(calls).toBe(0);
  const logged = JSON.stringify(lines);
  expect(logged).not.toContain('תמונות');
  expect(logged).not.toContain('صور');
});
