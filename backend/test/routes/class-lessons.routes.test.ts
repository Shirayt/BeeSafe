import type { AddressInfo } from 'node:net';
import type { ClassLessonsResponse, ClassLessonView } from '@beesafe/shared';
import request from 'supertest';
import { describe, expect, test, vi } from 'vitest';
import type { ContainerOptions } from '../../src/container.ts';
import { CLIENT_ORIGIN, errorOf } from '../fixtures/app.ts';
import { testAppV5 } from '../fixtures/app-v5.ts';
import { hangs, lessonModel, MARK, MODEL, rewrites } from '../fixtures/lesson-model.ts';

const CLASS_NAME = 'Fictional class';
const NO_LESSON = '3f0c8a52-6d1e-4b7a-9c25-8e4f1a6b7d90';
const REQUEST = 'הכיתה שלי משחקת הרבה ברובלוקס';
const NEW = {
  unitId: 'stranger',
  lang: 'he',
  duration: 10,
  ageGroup: '10-12',
  focusStage: null,
  request: REQUEST,
};
const QUERY = '?unitId=stranger&lang=he';
const AVAILABILITY = '/availability?lang=he';
const REWRITE = { revision: 1, request: REQUEST };

/** The API with a scripted model, and a teacher's class that is assigned the unit of the bundled lesson */
async function classroom() {
  const model = lessonModel();
  const plugins: NonNullable<ContainerOptions['plugins']> = {
    transports: { acme: () => model.ai.transport },
    moderators: { 'acme-check': ({ transport }) => transport.moderator },
  };
  const context = await testAppV5(
    {},
    {
      settings: {
        GENERATION_PROVIDER: 'acme',
        GENERATION_API_KEY: 'test-key',
        GENERATION_MODEL: MODEL,
        GENERATION_MODERATOR: 'acme-check',
      },
      plugins,
    },
  );
  const { assignments, classes, organizations, classLessons } = context.repositories;
  const { teacher } = context.ids;
  const org = await organizations.create({ name: 'Fictional program', type: 'program' });
  const { id: classId } = await classes.create({
    organizationId: org.id,
    name: CLASS_NAME,
    academicYear: null,
    ownerId: teacher,
  });
  await assignments.createMany({
    classIds: [classId],
    unitId: 'stranger',
    assignedBy: teacher,
    dueAt: null,
  });
  const path = `/api/teacher/classes/${classId}/lessons`;
  const call = (
    method: 'get' | 'post' | 'patch',
    rest = '',
    body?: object,
    cookie: string | null = context.teacherCookie,
  ) => {
    const api = request(context.app);
    const sent = api[method](path + rest).set('Origin', CLIENT_ORIGIN);
    if (cookie) void sent.set('Cookie', cookie);
    return body ? sent.send(body) : sent;
  };
  const create = async (over: object = {}) =>
    (await call('post', '', { ...NEW, ...over }).expect(201)).body as ClassLessonView;
  const saved = () => classLessons.listByClassUnit(classId, 'stranger', 'he', 100);
  return { ...context, model, classId, path, call, create, saved };
}

const EVERY_ENDPOINT = (lessonId: string) =>
  [
    ['get', QUERY, undefined],
    ['get', AVAILABILITY, undefined],
    ['post', '', NEW],
    ['get', `/${lessonId}`, undefined],
    ['patch', `/${lessonId}`, { revision: 1, texts: {} }],
    ['post', `/${lessonId}/rewrite`, REWRITE],
  ] as const;

describe('who may use the lessons', () => {
  test('a signed-out user and a student are refused as they are for the insights', async () => {
    const { app, path, call, create, studentCookie } = await classroom();
    const { id } = await create();
    for (const [cookie, status] of [
      [null, 401],
      [studentCookie, 403],
    ] as const) {
      const insights = request(app).get(path.replace(/lessons$/, 'insights'));
      if (cookie) void insights.set('Cookie', cookie);
      const expected = errorOf(await insights.expect(status)).code;
      for (const [method, rest, body] of EVERY_ENDPOINT(id))
        expect(errorOf(await call(method, rest, body, cookie).expect(status)).code).toBe(expected);
    }
  });

  test('a class of another teacher is not found, and the answer says nothing about it', async () => {
    const { call, create, otherTeacherCookie, model, saved } = await classroom();
    const { id } = await create();
    const before = await saved();
    const calls = model.calls.length;
    for (const [method, rest, body] of EVERY_ENDPOINT(id)) {
      const answer = await call(method, rest, body, otherTeacherCookie).expect(404);
      expect(errorOf(answer).code).toBe('class_not_found');
      expect(JSON.stringify(answer.body)).not.toContain(CLASS_NAME);
    }
    expect(model.calls).toHaveLength(calls);
    expect(await saved()).toEqual(before);
  });
});

test('create, list, get, edit and rewrite', async () => {
  const { call, create } = await classroom();
  const created = await create();
  expect(Object.keys(created).sort()).toEqual(
    [
      'id',
      'unitId',
      'lang',
      'duration',
      'ageGroup',
      'focusStage',
      'source',
      'requestApplied',
      'revision',
      'createdAt',
      'updatedAt',
      'sections',
    ].sort(),
  );
  const { request: _request, ...choices } = NEW;
  expect(created).toMatchObject({ ...choices, source: 'adapted', requestApplied: true, revision: 1 });
  expect((await call('get', AVAILABILITY).expect(200)).body).toEqual({
    aiAvailable: true,
    units: [{ unitId: 'stranger', ageGroups: ['10-12', '13-15', '16-18'] }],
  });

  const list = (await call('get', QUERY).expect(200)).body as ClassLessonsResponse;
  expect(list).toEqual({ lessons: [expect.objectContaining({ id: created.id, duration: 10 })] });
  expect((await call('get', `/${created.id}`).expect(200)).body).toEqual({
    ...created,
    requestApplied: null,
  });

  const edited = (
    await call('patch', `/${created.id}`, { revision: 1, texts: { 'opening-1': ' פתיח חדש ' } }).expect(200)
  ).body as ClassLessonView;
  expect(edited.revision).toBe(2);
  expect(edited.sections.find(({ id }) => id === 'opening-1')).toMatchObject({
    text: 'פתיח חדש',
    edited: true,
  });
  const old = await call('patch', `/${created.id}`, { revision: 1, texts: {} }).expect(409);
  expect(errorOf(old).code).toBe('lesson_conflict');

  const rewritten = (await call('post', `/${created.id}/rewrite`, { revision: 2, request: null }).expect(200))
    .body as ClassLessonView;
  expect(rewritten).toMatchObject({
    revision: 3,
    duration: 10,
    ageGroup: '10-12',
    source: 'adapted',
    requestApplied: null,
  });
  expect(rewritten.sections.some((section) => section.edited)).toBe(false);
  expect(rewritten.sections.find(({ id }) => id === 'opening-1')?.text).toMatch(new RegExp(`${MARK}$`));
});

test('a lesson that does not exist is not found', async () => {
  const { call } = await classroom();
  for (const id of [NO_LESSON, 'not-an-id'])
    for (const [method, rest, body] of EVERY_ENDPOINT(id).slice(3))
      expect(errorOf(await call(method, rest, body).expect(404)).code).toBe('lesson_not_found');
});

describe('requests that are not valid', () => {
  test.each([
    ['duration', { duration: 12 }],
    ['age', { ageGroup: '7-9' }],
    ['stage', { focusStage: 5 }],
    ['language', { lang: 'en' }],
    ['unknown key', { className: 'x' }],
    ['missing stage', { focusStage: undefined }],
    ['missing request', { request: undefined }],
    ['request that is not text', { request: 5 }],
    ['request of 301 characters', { request: 'א'.repeat(301) }],
    ['request with an email', { request: 'כתבו אל dana@school.org.il' }],
    ['request with a link', { request: 'ראו https://example.com/a' }],
    ['request with a bare domain', { request: 'ראו school.co.il' }],
    ['request with 5 digits', { request: 'תלמיד 12345' }],
    ['request with 5 Arabic digits', { request: 'תלמיד ١٢٣٤٥' }],
    ['request with a phone number with hyphens', { request: '050-123-4567' }],
    ['request with a phone number with a space', { request: '050 1234567' }],
    ['request with an international phone number', { request: '+972-50-123-4567' }],
    ['request with a phone number with parentheses', { request: '(03) 123-4567' }],
    ['request with a phone number with plus signs', { request: '050+123+4567' }],
  ])('create: %s', async (_name, over) => {
    const { call, model } = await classroom();
    const answer = await call('post', '', { ...NEW, ...over }).expect(400);
    expect(errorOf(answer).code).toBe('invalid_request');
    const { request } = { ...NEW, ...over } as { request: unknown };
    if (typeof request === 'string') expect(JSON.stringify(answer.body)).not.toContain(request);
    expect(model.calls).toHaveLength(0);
  });

  test('a request is trimmed, a blank one is none, and 300 characters and 4 digits are allowed', async () => {
    const { create, model } = await classroom();
    expect((await create({ request: '  \n ' })).requestApplied).toBeNull();
    expect(model.calls).toHaveLength(0);
    await create({ request: `  ${REQUEST}\n` });
    expect(JSON.parse(model.calls[0]?.messages[1]?.content ?? '')).toMatchObject({ teacherRequest: REQUEST });
    expect((await create({ request: `  ${'א'.repeat(295)} 1234  ` })).requestApplied).not.toBeNull();
  });

  test.each(['יש לי 7 תלמידים', 'גילאי 10-12', 'כיתה ח2, 45 דקות'])(
    'a request with short numbers is taken: %s',
    async (request) => {
      const { create } = await classroom();
      expect((await create({ request })).requestApplied).not.toBeNull();
    },
  );

  test('list, edit and rewrite', async () => {
    const { call, create } = await classroom();
    const { id } = await create();
    const rewrite = REWRITE;
    for (const [method, rest, body] of [
      ['get', '?unitId=stranger', undefined],
      ['get', '?lang=he', undefined],
      ['get', '?unitId=stranger&lang=en', undefined],
      ['get', `${QUERY}&page=2`, undefined],
      ['get', '/availability', undefined],
      ['get', '/availability?lang=en', undefined],
      ['get', `${AVAILABILITY}&unitId=stranger`, undefined],
      ['patch', `/${id}`, { texts: {} }],
      ['patch', `/${id}`, { revision: 1, texts: { 'opening-1': 5 } }],
      ['patch', `/${id}`, { revision: 1, texts: {}, duration: 10 }],
      ['patch', `/${id}`, { revision: 1, texts: { 'safety-1': 'טקסט' } }],
      ['post', `/${id}/rewrite`, { revision: 1 }],
      ['post', `/${id}/rewrite`, { ...rewrite, duration: 15 }],
      ['post', `/${id}/rewrite`, { ...rewrite, ageGroup: '16-18' }],
      ['post', `/${id}/rewrite`, { ...rewrite, request: 'dana@school.org.il' }],
      ['post', `/${id}/rewrite`, { ...rewrite, revision: 0 }],
      ['post', `/${id}/rewrite`, { ...rewrite, focusStage: 1 }],
    ] as const)
      expect(errorOf(await call(method, rest, body).expect(400)).code).toBe('invalid_request');
  });
});

test.each(['create', 'rewrite'] as const)(
  '%s: a client that leaves during the AI call saves nothing and logs no error, and may ask again',
  async (action) => {
    const { app, path, call, create, saved, teacherCookie, model, lines } = await classroom();
    const lesson = action === 'rewrite' ? await create() : null;
    const [rest, body] = lesson ? [`/${lesson.id}/rewrite`, REWRITE] : ['', NEW];
    const before = await saved();
    const asked = model.calls.length;
    model.answer(hangs);

    const server = app.listen(0, '127.0.0.1');
    try {
      await vi.waitFor(() => {
        expect(server.listening).toBe(true);
      });
      const { port } = server.address() as AddressInfo;
      const client = new AbortController();
      const answer = fetch(`http://127.0.0.1:${String(port)}${path}${rest}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: CLIENT_ORIGIN, Cookie: teacherCookie },
        body: JSON.stringify(body),
        signal: client.signal,
      }).catch((error: unknown) => error);
      await vi.waitFor(() => {
        expect(model.calls).toHaveLength(asked + 1);
      });
      client.abort();
      expect(await answer).toMatchObject({ name: 'AbortError' });
      /* The adapter logs the end of its work */
      await vi.waitFor(() => {
        expect(lines).toContainEqual(expect.objectContaining({ outcome: 'aborted' }));
      });
    } finally {
      await new Promise((done) => server.close(done));
    }
    expect(await saved()).toEqual(before);
    /* pino: 50 is an error */
    expect(lines.filter(({ level }) => Number(level) >= 50)).toEqual([]);
    expect(
      lines.filter(({ res }) => (res as { statusCode?: number } | undefined)?.statusCode === 500),
    ).toEqual([]);
    /* The teacher's slot is free again */
    model.answer(rewrites);
    await call('post', rest, body).expect(lesson ? 200 : 201);
  },
);

test('the request is in no database row, no log line and no error body', async () => {
  const { call, create, saved, model, lines } = await classroom();
  const { id } = await create();
  model.moderate(() => Promise.resolve(['request']));
  for (const [rest, body] of [
    ['', NEW],
    [`/${id}/rewrite`, REWRITE],
  ] as const) {
    const answer = await call('post', rest, body).expect(400);
    expect(errorOf(answer).code).toBe('lesson_request_rejected');
    expect(JSON.stringify(answer.body)).not.toContain(REQUEST);
  }
  /* A body that is not JSON */
  const broken = await call('post', '', undefined)
    .set('Content-Type', 'application/json')
    .send(`{"request":"${REQUEST}"`)
    .expect(400);
  expect(JSON.stringify(broken.body)).not.toContain(REQUEST);
  expect(await saved()).toHaveLength(1);
  expect(JSON.stringify(await saved())).not.toContain(REQUEST);
  expect(JSON.stringify(lines)).not.toContain(REQUEST);
});

test('the log holds no text of a lesson', async () => {
  const { call, create, lines } = await classroom();
  const { id, sections } = await create();
  await call('patch', `/${id}`, { revision: 1, texts: { 'opening-1': 'טקסט סודי', 'safety-1': 'עוד' } });
  const log = JSON.stringify(lines);
  for (const text of ['טקסט סודי', ...sections.map((section) => section.text)])
    expect(log).not.toContain(JSON.stringify(text).slice(1, -1));
});
