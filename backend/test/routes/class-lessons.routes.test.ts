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
const NEW = { unitId: 'stranger', lang: 'he', duration: 10, ageGroup: '10-12', focusStage: null };
const QUERY = '?unitId=stranger&lang=he';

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
  const saved = () => classLessons.listByClassUnit(classId, 'stranger', 100);
  return { ...context, model, path, call, create, saved };
}

const EVERY_ENDPOINT = (lessonId: string) =>
  [
    ['get', QUERY, undefined],
    ['post', '', NEW],
    ['get', `/${lessonId}`, undefined],
    ['patch', `/${lessonId}`, { revision: 1, texts: {} }],
    ['post', `/${lessonId}/rewrite`, { revision: 1, duration: 10, ageGroup: '10-12' }],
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
      'notAdapted',
      'revision',
      'createdAt',
      'updatedAt',
      'sections',
    ].sort(),
  );
  expect(created).toMatchObject({ ...NEW, source: 'adapted', notAdapted: false, revision: 1 });

  const list = (await call('get', QUERY).expect(200)).body as ClassLessonsResponse;
  expect(list).toMatchObject({ available: true, lessons: [{ id: created.id, duration: 10 }] });
  expect((await call('get', `/${created.id}`).expect(200)).body).toEqual(created);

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

  const rewritten = (
    await call('post', `/${created.id}/rewrite`, { revision: 2, duration: 20, ageGroup: '16-18' }).expect(200)
  ).body as ClassLessonView;
  expect(rewritten).toMatchObject({ revision: 3, duration: 20, ageGroup: '16-18', source: 'adapted' });
  expect(rewritten.sections.some((section) => section.edited)).toBe(false);
  expect(rewritten.sections.find(({ id }) => id === 'opening-1')?.text).toMatch(new RegExp(`${MARK}$`));
});

test('a lesson that does not exist is not found', async () => {
  const { call } = await classroom();
  for (const id of [NO_LESSON, 'not-an-id'])
    for (const [method, rest, body] of EVERY_ENDPOINT(id).slice(2))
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
  ])('create: %s', async (_name, over) => {
    const { call, model } = await classroom();
    const answer = await call('post', '', { ...NEW, ...over }).expect(400);
    expect(errorOf(answer).code).toBe('invalid_request');
    expect(model.calls).toHaveLength(0);
  });

  test('list, edit and rewrite', async () => {
    const { call, create } = await classroom();
    const { id } = await create();
    const rewrite = { revision: 1, duration: 10, ageGroup: '10-12' };
    for (const [method, rest, body] of [
      ['get', '?unitId=stranger', undefined],
      ['get', '?lang=he', undefined],
      ['get', '?unitId=stranger&lang=en', undefined],
      ['get', `${QUERY}&page=2`, undefined],
      ['patch', `/${id}`, { texts: {} }],
      ['patch', `/${id}`, { revision: 1, texts: { 'opening-1': 5 } }],
      ['patch', `/${id}`, { revision: 1, texts: {}, duration: 10 }],
      ['patch', `/${id}`, { revision: 1, texts: { 'safety-1': 'טקסט' } }],
      ['post', `/${id}/rewrite`, { ...rewrite, duration: 12 }],
      ['post', `/${id}/rewrite`, { ...rewrite, ageGroup: '7-9' }],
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
    const [rest, body] = lesson
      ? [`/${lesson.id}/rewrite`, { revision: 1, duration: 15, ageGroup: '16-18' }]
      : ['', NEW];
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

test('the log holds no text of a lesson', async () => {
  const { call, create, lines } = await classroom();
  const { id, sections } = await create();
  await call('patch', `/${id}`, { revision: 1, texts: { 'opening-1': 'טקסט סודי', 'safety-1': 'עוד' } });
  const log = JSON.stringify(lines);
  for (const text of ['טקסט סודי', ...sections.map((section) => section.text)])
    expect(log).not.toContain(JSON.stringify(text).slice(1, -1));
});
