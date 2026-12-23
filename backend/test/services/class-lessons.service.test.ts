import { describe, expect, test, vi } from 'vitest';
import { BaseLessonCatalog } from '../../src/lessons/base-lesson-catalog.ts';
import type { BaseLesson } from '../../src/lessons/base-lesson.ts';
import { ClassLessonsService, type LessonModel } from '../../src/services/class-lessons.service.ts';
import { LessonLimits } from '../../src/services/lesson-limits.ts';
import { fails, hangs, lessonModel, MARK, rewrites } from '../fixtures/lesson-model.ts';
import { ME, NOW, OTHER, setUpServices } from '../fixtures/services.ts';
import { strangerLesson } from '../lessons/fixtures.ts';

const UNIT = 'stranger';
const CLASS_NAME = 'Fictional class';
const DAY = 24 * 60 * 60 * 1000;
const VIEWER = { playerId: ME, role: 'teacher' } as const;
const REQUEST = 'הכיתה שלי משחקת הרבה ברובלוקס';
/* The service gets one bundled lesson unless a test gives others: the one for the ages 13-15 */
const PLAIN = {
  unitId: UNIT,
  lang: 'he',
  duration: 10,
  ageGroup: '13-15',
  focusStage: null,
  request: null,
} as const;
const ASKED = { ...PLAIN, request: REQUEST } as const;

const code = (status: number, name: string) => ({ status, code: name });
const invalid = code(400, 'invalid_request');

async function setUp({ assigned = true }: { assigned?: boolean } = {}) {
  let time = NOW.getTime();
  const now = () => new Date(time);
  const { repositories, units } = await setUpServices(now);
  const { accounts, assignments, classes, organizations, classLessons } = repositories;
  for (const playerId of [ME, OTHER])
    await accounts.save({
      playerId,
      displayName: 'Fictional teacher',
      role: 'teacher',
      authUserId: playerId,
      isActive: true,
      addressForm: 'neutral',
    });
  const org = await organizations.create({ name: 'Fictional program', type: 'program' });
  const newClass = async (ownerId: string) => {
    const { id } = await classes.create({
      organizationId: org.id,
      name: CLASS_NAME,
      academicYear: null,
      ownerId,
    });
    if (assigned)
      await assignments.createMany({ classIds: [id], unitId: UNIT, assignedBy: ownerId, dueAt: null });
    return id;
  };
  const classId = await newClass(ME);
  const model = lessonModel();
  const limits = new LessonLimits(now);
  const acquire = vi.spyOn(limits, 'acquire');
  const service = ({
    ai = model.ai,
    base = strangerLesson(),
    bases = base ? [base] : [],
    allowDrafts = true,
    createdBy = null,
  }: {
    ai?: LessonModel | null;
    base?: BaseLesson | null;
    bases?: BaseLesson[];
    allowDrafts?: boolean;
    createdBy?: string | null;
  } = {}) =>
    new ClassLessonsService({
      repos: repositories,
      units: {
        get: (...args) => units.get(...args),
        require: async (unitId) => ({ ...(await units.require(unitId)), createdBy }),
      },
      baseLessons: new BaseLessonCatalog(bases),
      allowDrafts,
      ai,
      limits,
    });
  return {
    classId,
    newClass,
    classLessons,
    model,
    acquire,
    service,
    later: (ms: number) => {
      time += ms;
    },
    saved: () => classLessons.listByClassUnit(classId, UNIT, 'he', 100),
  };
}

const textOf = (lesson: { sections: { id: string; text: string }[] }, id: string) =>
  lesson.sections.find((section) => section.id === id)?.text;
const baseTextOf = (id: string) => textOf(strangerLesson(), id) ?? '';

describe('create', () => {
  test('with no request: the base text, no call, no limit slot, and nothing about a request', async () => {
    const { classId, model, acquire, service } = await setUp();
    const lesson = await service().create(VIEWER, classId, PLAIN);
    const { request: _request, ...choices } = PLAIN;
    expect(lesson).toMatchObject({ ...choices, source: 'base', requestApplied: null, revision: 1 });
    expect(textOf(lesson, 'opening-1')).toBe(baseTextOf('opening-1'));
    expect(lesson.sections.every(({ edited }) => !edited)).toBe(true);
    expect(model.calls).toHaveLength(0);
    expect(acquire).not.toHaveBeenCalled();
  });

  test('with a request: the unlocked sections are adapted, and the answer has no model', async () => {
    const { classId, model, acquire, service, saved } = await setUp();
    const lesson = await service().create(VIEWER, classId, ASKED);
    expect(lesson).toMatchObject({ source: 'adapted', requestApplied: true });
    expect(textOf(lesson, 'opening-1')).toBe(baseTextOf('opening-1') + MARK);
    expect(textOf(lesson, 'safety-1')).toBe(baseTextOf('safety-1'));
    expect(model.calls).toHaveLength(1);
    expect(acquire).toHaveBeenCalledTimes(1);
    expect(lesson).not.toHaveProperty('model');
    expect(lesson).not.toHaveProperty('promptVersion');
    expect(await saved()).toMatchObject([{ model: 'test-model', promptVersion: 2 }]);
    expect(JSON.stringify(await saved())).not.toContain(REQUEST);
    expect((await service().get(ME, classId, lesson.id)).requestApplied).toBeNull();
  });

  test('the model fails: the lesson is saved from the base text, and says the request was not applied', async () => {
    const { classId, model, service, saved } = await setUp();
    model.answer(fails);
    const lesson = await service().create(VIEWER, classId, ASKED);
    expect(lesson).toMatchObject({ source: 'base', requestApplied: false });
    expect(textOf(lesson, 'opening-1')).toBe(baseTextOf('opening-1'));
    expect(await saved()).toHaveLength(1);
    expect(JSON.stringify(await saved())).not.toContain(REQUEST);
  });

  test('no model: the base text, no limit slot, and the request was not applied', async () => {
    const { classId, acquire, service } = await setUp();
    const lesson = await service({ ai: null }).create(VIEWER, classId, ASKED);
    expect(lesson).toMatchObject({ source: 'base', requestApplied: false });
    expect(acquire).not.toHaveBeenCalled();
  });

  test('a request the moderator flags is refused, with no call and nothing saved', async () => {
    const { classId, model, service, saved } = await setUp();
    model.moderate(() => Promise.resolve(['request']));
    const error: unknown = await service()
      .create(VIEWER, classId, ASKED)
      .catch((e: unknown) => e);
    expect(error).toMatchObject(code(400, 'lesson_request_rejected'));
    expect(JSON.stringify(error) + (error as Error).message).not.toContain(REQUEST);
    expect(model.calls).toHaveLength(0);
    expect(await saved()).toEqual([]);
  });

  test('the model gets no class ID, class name or teacher ID', async () => {
    const { classId, model, service } = await setUp();
    const { id } = await service().create(VIEWER, classId, ASKED);
    await service().rewrite(VIEWER, classId, id, { revision: 1, request: REQUEST });
    expect(model.calls).toHaveLength(2);
    const sent = JSON.stringify(model.calls);
    for (const secret of [classId, CLASS_NAME, ME, id]) expect(sent).not.toContain(secret);
  });
});

describe('a unit with no lesson', () => {
  const refused = async (setup: Awaited<ReturnType<typeof setUp>>, service: ClassLessonsService) => {
    const { classId, model, saved } = setup;
    await expect(service.create(VIEWER, classId, ASKED)).rejects.toMatchObject(
      code(404, 'lesson_not_available'),
    );
    expect((await service.availability(ME, classId, { lang: 'he' })).units).toEqual([]);
    expect(model.calls).toHaveLength(0);
    expect(await saved()).toEqual([]);
  };

  test('a unit that is not assigned to the class', async () => {
    const setup = await setUp({ assigned: false });
    await refused(setup, setup.service());
  });
  test('a unit a teacher made', async () => {
    const setup = await setUp();
    await refused(setup, setup.service({ createdBy: ME }));
  });
  test('a draft, when drafts are not allowed', async () => {
    const setup = await setUp();
    await refused(setup, setup.service({ allowDrafts: false }));
  });
  test('no base lesson at all', async () => {
    const setup = await setUp();
    await refused(setup, setup.service({ base: null }));
  });
  test('no base lesson for the age, even with one for another', async () => {
    const { classId, service, saved } = await setUp();
    await expect(service().create(VIEWER, classId, { ...PLAIN, ageGroup: '10-12' })).rejects.toMatchObject(
      code(404, 'lesson_not_available'),
    );
    expect(await saved()).toEqual([]);
  });
});

describe('availability', () => {
  test('has the ages there is a lesson for, in the language asked for, and whether there is a model', async () => {
    const { classId, service } = await setUp();
    const bases = [strangerLesson('16-18'), strangerLesson('10-12')];
    expect(await service({ bases }).availability(ME, classId, { lang: 'he' })).toEqual({
      aiAvailable: true,
      units: [{ unitId: UNIT, ageGroups: ['10-12', '16-18'] }],
    });
    expect(await service({ bases, ai: null }).availability(ME, classId, { lang: 'ar' })).toEqual({
      aiAvailable: false,
      units: [],
    });
  });

  test('is not for a class of another teacher', async () => {
    const { newClass, service } = await setUp();
    const other = await newClass(OTHER);
    await expect(service().availability(ME, other, { lang: 'he' })).rejects.toMatchObject(
      code(404, 'class_not_found'),
    );
  });
});

test('the list has the newest 20 in the language asked for, and only a summary of each', async () => {
  const { classId, service, later } = await setUp();
  const ids: string[] = [];
  for (let i = 0; i < 21; i++) {
    later(1000);
    ids.unshift((await service().create(VIEWER, classId, PLAIN)).id);
  }
  const { lessons } = await service().list(ME, classId, { unitId: UNIT, lang: 'he' });
  expect(lessons.map(({ id }) => id)).toEqual(ids.slice(0, 20));
  expect(Object.keys(lessons[0] ?? {}).sort()).toEqual(
    ['id', 'lang', 'duration', 'ageGroup', 'focusStage', 'createdAt', 'updatedAt'].sort(),
  );
  expect(await service().list(ME, classId, { unitId: UNIT, lang: 'ar' })).toEqual({ lessons: [] });
});

test('a lesson is not found in another class of the same teacher', async () => {
  const { classId, newClass, service } = await setUp();
  const { id } = await service().create(VIEWER, classId, PLAIN);
  const second = await newClass(ME);
  await expect(service().get(ME, second, id)).rejects.toMatchObject(code(404, 'lesson_not_found'));
  expect((await service().get(ME, classId, id)).id).toBe(id);
});

describe('edits', () => {
  async function withLesson() {
    const setup = await setUp();
    const lesson = await setup.service().create(VIEWER, setup.classId, PLAIN);
    const edit = (texts: Record<string, string>, revision = 1) =>
      setup.service().saveEdits(ME, setup.classId, lesson.id, { revision, texts });
    const stored = () => setup.classLessons.find(setup.classId, lesson.id);
    return { ...setup, lesson, edit, stored };
  }

  test.each([
    ['a locked section', 'safety-1', 'טקסט חדש'],
    ['an unknown section', 'opening-9', 'טקסט חדש'],
    ['a section of another stage', 'practice-stage-4', 'טקסט חדש'],
    ['a name every object has', 'constructor', 'טקסט חדש'],
    ['a blank text', 'opening-1', ' \n '],
    ['a text that is too long', 'opening-1', 'א'.repeat(3001)],
    ['a character Postgres cannot store', 'opening-1', 'א\0'],
  ])('%s is refused, and nothing is saved', async (_name, id, text) => {
    const { edit, stored } = await withLesson();
    const error: unknown = await edit({ 'closing-1': 'סיכום חדש', [id]: text }).catch((e: unknown) => e);
    expect(error).toMatchObject(invalid);
    /* The error does not repeat the text */
    if (text.trim()) expect(JSON.stringify(error)).not.toContain(text);
    expect(await stored()).toMatchObject({ editedTexts: null, revision: 1 });
  });

  test('the answer has the edited text, trimmed, and says which sections were edited', async () => {
    const { edit, stored, service, classId, lesson } = await withLesson();
    const longest = 'א'.repeat(3000);
    const edited = await edit({ 'opening-1': '  פתיח חדש\n', 'closing-1': longest });
    expect(edited.revision).toBe(2);
    expect(textOf(edited, 'opening-1')).toBe('פתיח חדש');
    expect(textOf(edited, 'closing-1')).toBe(longest);
    expect(edited.sections.filter((section) => section.edited).map(({ id }) => id)).toEqual([
      'opening-1',
      'closing-1',
    ]);
    expect(await service().get(ME, classId, lesson.id)).toEqual(edited);
    /* The next request holds all the edits, so the one it leaves out is gone */
    const next = await edit({ 'closing-1': 'סיכום חדש' }, 2);
    expect(textOf(next, 'opening-1')).toBe(baseTextOf('opening-1'));
    expect((await stored())?.editedTexts).toEqual({ 'closing-1': 'סיכום חדש' });
  });

  test('a text that is the same as the original is not stored, and with no other edit there are none', async () => {
    const { edit, stored, lesson } = await withLesson();
    const same = { 'opening-1': `${baseTextOf('opening-1')} ` };
    await edit({ ...same, 'closing-1': 'סיכום חדש' });
    expect((await stored())?.editedTexts).toEqual({ 'closing-1': 'סיכום חדש' });
    const before = await stored();
    const cleared = await edit(same, 2);
    expect(cleared.sections).toEqual(lesson.sections);
    /* Only the edits are gone */
    expect(await stored()).toEqual({ ...before, editedTexts: null, revision: 3 });
    await edit({}, 3);
    expect((await stored())?.editedTexts).toBeNull();
  });

  test('an old revision is a conflict, also when it only clears the edits', async () => {
    const { edit, stored } = await withLesson();
    await edit({ 'opening-1': 'פתיח חדש' });
    const before = await stored();
    for (const texts of [{ 'opening-1': 'פתיח אחר' }, {}])
      await expect(edit(texts, 1)).rejects.toMatchObject(code(409, 'lesson_conflict'));
    expect(await stored()).toEqual(before);
  });

  test('of two edits from the same revision, one is saved', async () => {
    const { edit } = await withLesson();
    const results = await Promise.allSettled([edit({ 'opening-1': 'אחד' }), edit({ 'opening-1': 'שניים' })]);
    expect(results.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(results.find((result) => result.status === 'rejected')?.reason).toMatchObject(
      code(409, 'lesson_conflict'),
    );
  });
});

describe('rewrite', () => {
  /** A lesson with an edit, at revision 2 */
  async function edited() {
    const setup = await setUp();
    const { classId, classLessons, service, model } = setup;
    const { id } = await service().create(VIEWER, classId, { ...PLAIN, focusStage: 3 });
    await service().saveEdits(ME, classId, id, { revision: 1, texts: { 'opening-1': 'פתיח חדש' } });
    const stored = () => classLessons.find(classId, id);
    const before = await stored();
    const rewrite = (of = service(), revision = 2, signal?: AbortSignal, request: string | null = REQUEST) =>
      of.rewrite(VIEWER, classId, id, { revision, request }, signal);
    const unchanged = async () => {
      expect(before?.editedTexts).toEqual({ 'opening-1': 'פתיח חדש' });
      expect(await stored()).toEqual(before);
    };
    expect(model.calls).toHaveLength(0);
    return { ...setup, id, rewrite, unchanged };
  }

  test('keeps the age, the duration and the game, replaces the text and clears the edits', async () => {
    const { rewrite, model } = await edited();
    const lesson = await rewrite();
    expect(lesson).toMatchObject({
      source: 'adapted',
      requestApplied: true,
      revision: 3,
      duration: 10,
      ageGroup: '13-15',
      focusStage: 3,
    });
    expect(textOf(lesson, 'opening-1')).toBe(baseTextOf('opening-1') + MARK);
    expect(textOf(lesson, 'practice-stage-3')).toBe(baseTextOf('practice-stage-3') + MARK);
    expect(lesson.sections.some((section) => section.edited)).toBe(false);
    expect(model.calls).toHaveLength(1);
  });

  test('with no request: a new wording, and nothing about a request', async () => {
    const { rewrite, service, model } = await edited();
    const lesson = await rewrite(service(), 2, undefined, null);
    expect(lesson).toMatchObject({ source: 'adapted', requestApplied: null, revision: 3 });
    expect(model.calls).toHaveLength(1);
  });

  test('a request the moderator flags: nothing changes, and the model is not asked', async () => {
    const { rewrite, model, unchanged } = await edited();
    model.moderate(() => Promise.resolve(['request']));
    await expect(rewrite()).rejects.toMatchObject(code(400, 'lesson_request_rejected'));
    expect(model.calls).toHaveLength(0);
    await unchanged();
  });

  test('the model fails: nothing changes', async () => {
    const { rewrite, model, unchanged } = await edited();
    model.answer(fails);
    await expect(rewrite()).rejects.toMatchObject(code(503, 'lesson_rewrite_unavailable'));
    await unchanged();
  });
  test('no model: nothing changes', async () => {
    const { rewrite, service, acquire, unchanged } = await edited();
    await expect(rewrite(service({ ai: null }))).rejects.toMatchObject(
      code(503, 'lesson_rewrite_unavailable'),
    );
    expect(acquire).not.toHaveBeenCalled();
    await unchanged();
  });
  test('an old revision: nothing changes, and the model is not asked', async () => {
    const { rewrite, service, model, acquire, unchanged } = await edited();
    await expect(rewrite(service(), 1)).rejects.toMatchObject(code(409, 'lesson_conflict'));
    expect(model.calls).toHaveLength(0);
    expect(acquire).not.toHaveBeenCalled();
    await unchanged();
  });
  test('another base lesson, or none: nothing changes, and the model is not asked', async () => {
    const { rewrite, service, model, unchanged } = await edited();
    for (const change of [{ version: 2 }, { id: 'stranger-other' }])
      await expect(rewrite(service({ base: { ...strangerLesson(), ...change } }))).rejects.toMatchObject(
        code(409, 'lesson_base_changed'),
      );
    await expect(rewrite(service({ base: null }))).rejects.toMatchObject(code(404, 'lesson_not_available'));
    expect(model.calls).toHaveLength(0);
    await unchanged();
  });
  test('an edit saved while the model writes is kept', async () => {
    const { rewrite, service, classId, id, model } = await edited();
    model.answer(async (call) => {
      await service().saveEdits(ME, classId, id, { revision: 2, texts: { 'opening-1': 'אחרון' } });
      return rewrites(call);
    });
    await expect(rewrite()).rejects.toMatchObject(code(409, 'lesson_conflict'));
    const lesson = await service().get(ME, classId, id);
    expect(textOf(lesson, 'opening-1')).toBe('אחרון');
  });
  test('an abort during the call: nothing changes, and the slot is released', async () => {
    const { rewrite, service, model, unchanged } = await edited();
    const caller = new AbortController();
    model.answer(() => {
      caller.abort();
      return new Promise(() => undefined);
    });
    /* Awaited first: the signal has its reason only once it is aborted */
    const error: unknown = await rewrite(service(), 2, caller.signal).catch((e: unknown) => e);
    expect(caller.signal.aborted).toBe(true);
    expect(error).toBe(caller.signal.reason);
    await unchanged();
    model.answer(rewrites);
    expect((await rewrite()).revision).toBe(3);
  });
});

describe('the limits', () => {
  test('request 21 is refused, also after failures, and allowed again after 24 hours', async () => {
    const { classId, service, model, later, saved } = await setUp();
    const lessons = service();
    model.answer(fails);
    for (let i = 0; i < 20; i++) await lessons.create(VIEWER, classId, ASKED);
    const asked = model.calls.length;
    await expect(lessons.create(VIEWER, classId, ASKED)).rejects.toMatchObject(
      code(429, 'lesson_rate_limited'),
    );
    expect(model.calls).toHaveLength(asked);
    expect(await saved()).toHaveLength(20);
    /* A lesson that needs no model has no limit */
    await lessons.create(VIEWER, classId, PLAIN);
    later(DAY);
    model.answer(rewrites);
    expect((await lessons.create(VIEWER, classId, ASKED)).source).toBe('adapted');
  });

  test('a second request at the same time is refused, and an abort releases the first', async () => {
    const { classId, service, model, saved } = await setUp();
    const lessons = service();
    model.answer(hangs);
    const caller = new AbortController();
    const first = lessons.create(VIEWER, classId, ASKED, caller.signal);
    const ended = first.catch((error: unknown) => error);
    await vi.waitFor(() => {
      expect(model.calls).toHaveLength(1);
    });
    await expect(lessons.create(VIEWER, classId, ASKED)).rejects.toMatchObject(code(429, 'lesson_busy'));
    caller.abort();
    expect(await ended).toBe(caller.signal.reason);
    expect(await saved()).toEqual([]);
    model.answer(rewrites);
    expect((await lessons.create(VIEWER, classId, ASKED)).source).toBe('adapted');
  });
});
