// How the container connects the class lessons to the model unit generation uses
import type { ClassLessonView } from '@beesafe/shared';
import request from 'supertest';
import { expect, test } from 'vitest';
import type { GenerationPlugins } from '../src/generation/setup.ts';
import { MockGenerationProvider } from '../src/generation/mock-provider.ts';
import type { ModelTransport } from '../src/generation/model-provider.ts';
import { CLIENT_ORIGIN, errorOf } from './fixtures/app.ts';
import { testAppV5 } from './fixtures/app-v5.ts';
import { lessonModel } from './fixtures/lesson-model.ts';

const SETTINGS = {
  GENERATION_PROVIDER: 'acme',
  GENERATION_API_KEY: 'test-key',
  GENERATION_MODEL: 'acme-large',
  GENERATION_MODERATOR: 'acme-check',
};
const REQUEST = { topic: 'הונאות במשחקי רשת', ageGroup: '10-12', lang: 'he' } as const;
const WARNING = 'Class lessons are not adapted by AI: the model connection has no moderator';

async function appWith(options: Parameters<typeof testAppV5>[1]) {
  const context = await testAppV5({}, options);
  const { assignments, classes, organizations } = context.repositories;
  const { teacher } = context.ids;
  const org = await organizations.create({ name: 'Fictional program', type: 'program' });
  const { id } = await classes.create({
    organizationId: org.id,
    name: 'Fictional class',
    academicYear: null,
    ownerId: teacher,
  });
  await assignments.createMany({ classIds: [id], unitId: 'stranger', assignedBy: teacher, dueAt: null });
  const post = (path: string, body: object) =>
    request(context.app)
      .post(path)
      .set('Cookie', context.teacherCookie)
      .set('Origin', CLIENT_ORIGIN)
      .send(body);
  const lessons = `/api/teacher/classes/${id}/lessons`;
  const create = async () =>
    (
      await post(lessons, {
        unitId: 'stranger',
        lang: 'he',
        duration: 10,
        ageGroup: '10-12',
        focusStage: null,
        request: 'אפשר משחק תפקידים?',
      }).expect(201)
    ).body as ClassLessonView;
  /** With no model the lesson is the base text, and cannot be rewritten */
  const expectNoModel = async () => {
    const lesson = await create();
    expect(lesson).toMatchObject({ source: 'base', requestApplied: false });
    const refused = await post(`${lessons}/${lesson.id}/rewrite`, { revision: 1, request: null }).expect(503);
    expect(errorOf(refused).code).toBe('lesson_rewrite_unavailable');
  };
  const warnings = () => context.lines.filter(({ msg }) => msg === WARNING);
  return { ...context, post, create, expectNoModel, warnings };
}

/** A vendor that writes a valid unit draft */
async function vendor(moderator?: ModelTransport['moderator']) {
  const draft = await new MockGenerationProvider().complete({
    system: '',
    messages: [],
    attempt: 1,
    request: REQUEST,
  });
  const keys: string[] = [];
  const models: string[] = [];
  const checked: number[] = [];
  const plugins: GenerationPlugins = {
    transports: {
      acme: (key) => {
        keys.push(key);
        const send = ({ model }: { model: string }) => {
          models.push(model);
          return Promise.resolve({ finish: 'complete' as const, text: draft });
        };
        return moderator ? Object.assign(send, { moderator }) : send;
      },
    },
    moderators: {
      'acme-check': () => ({
        check: (texts) => {
          checked.push(texts.length);
          return Promise.resolve([]);
        },
      }),
    },
  };
  return { plugins, keys, models, checked };
}

test('the mock provider: the lessons have no model, and nothing warns about it', async () => {
  const { expectNoModel, warnings } = await appWith({});
  await expectNoModel();
  expect(warnings()).toEqual([]);
});

test('a model with no moderator of its own: the server starts, the lessons have no model, and one warning says so', async () => {
  const { plugins, models } = await vendor();
  const { expectNoModel, warnings } = await appWith({ settings: SETTINGS, plugins });
  await expectNoModel();
  expect(models).toEqual([]);
  expect(warnings()).toHaveLength(1);
});

test('unit generation gets the vendor, the model and the moderator of the settings, and the vendor is connected once', async () => {
  for (const own of [undefined, { check: () => Promise.reject(new Error('not this one')) }]) {
    const { plugins, keys, models, checked } = await vendor(own);
    const { post } = await appWith({ settings: SETTINGS, plugins });
    await post('/api/units/generate', REQUEST).expect(200);
    expect(keys).toEqual(['test-key']);
    expect(models).toEqual(['acme-large']);
    expect(checked).toHaveLength(1);
  }
});

test('a model with a moderator adapts the lessons', async () => {
  const model = lessonModel();
  const { create, warnings } = await appWith({
    settings: SETTINGS,
    plugins: {
      transports: { acme: () => model.ai.transport },
      moderators: { 'acme-check': ({ transport }) => transport.moderator },
    },
  });
  expect((await create()).source).toBe('adapted');
  expect(model.calls[0]?.model).toBe('acme-large');
  expect(warnings()).toEqual([]);
});
