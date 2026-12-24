import { setTimeout as wait } from 'node:timers/promises';
import type { LessonSection } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import type {
  GeneratedClassLesson,
  NewClassLesson,
} from '../../../src/repositories/class-lessons.repository.ts';
import { ISO_DATE_TIME, PLAYER_1, type SetUp } from './setup.ts';

const MISSING = '0b1f6a1e-5c3d-4e2a-9f10-6a7b8c9d0eff';
/** Hebrew, both kinds of quotes, a backslash and lines */
const TEXT = 'שאלה לכיתה: "מה זה \'סוד\'?"\n\n1. עוצרים \\ מספרים.\n2. פונים לער"ן.';

const section = (id: string, text: string): LessonSection => ({
  id,
  type: 'opening',
  title: 'פתיח',
  audience: 'class',
  locked: false,
  minutes: 2,
  text,
  fixedText: null,
});
const newLesson = (classId: string, over: Partial<NewClassLesson> = {}): NewClassLesson => ({
  classId,
  unitId: 'stranger',
  lang: 'he',
  baseLessonId: 'stranger-base-13-15',
  baseLessonVersion: 1,
  duration: 10,
  ageGroup: '13-15',
  focusStage: null,
  source: 'base',
  model: null,
  promptVersion: null,
  generated: [
    section('opening-1', TEXT),
    { ...section('practice-stage-3', 'תרגול'), fixedText: TEXT },
    section('closing-1', 'סיכום'),
  ],
  ...over,
});
const adapted: GeneratedClassLesson = {
  generated: [section('opening-1', 'טקסט חדש')],
  source: 'adapted',
  model: 'test-model',
  promptVersion: 1,
  duration: 20,
  ageGroup: '10-12',
};

export function classLessonsRepositoryContract(setUp: SetUp): void {
  /** The repositories with two classes, since a lesson belongs to a class that exists */
  async function fixture() {
    const { accounts, classes, classLessons, organizations, players } = await setUp();
    await players.findOrCreate(PLAYER_1);
    await accounts.save({
      playerId: PLAYER_1,
      authUserId: PLAYER_1,
      displayName: 'Teacher',
      role: 'teacher',
      isActive: true,
      addressForm: null,
    });
    const org = await organizations.create({ name: 'School', type: 'school' });
    const make = async (name: string) =>
      (await classes.create({ organizationId: org.id, name, academicYear: null, ownerId: PLAYER_1 })).id;
    return { lessons: classLessons, a: await make('A'), b: await make('B') };
  }

  describe('ClassLessonsRepository', () => {
    test('create, then find, gives the same lesson, at revision 1 and with its text unchanged', async () => {
      const { lessons, a } = await fixture();
      const input = newLesson(a, { focusStage: 2 });
      const created = await lessons.create(input);
      expect(created).toEqual({
        ...input,
        id: expect.any(String) as unknown,
        editedTexts: null,
        revision: 1,
        createdAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
        updatedAt: created.createdAt,
      });
      expect(created.generated[0]?.text).toBe(TEXT);
      expect(await lessons.find(a, created.id)).toEqual(created);
    });

    test('find gives null for another class, and for a lesson that does not exist', async () => {
      const { lessons, a, b } = await fixture();
      const { id } = await lessons.create(newLesson(a));
      expect(await lessons.find(b, id)).toBeNull();
      expect(await lessons.find(a, MISSING)).toBeNull();
      expect(await lessons.find(a, 'not-an-id')).toBeNull();
    });

    test('lists the lessons of one class, unit and language, the newest first, up to the limit', async () => {
      const { lessons, a, b } = await fixture();
      const ids: string[] = [];
      for (let n = 0; n < 3; n += 1) {
        ids.unshift((await lessons.create(newLesson(a))).id);
        /* So that no two are made in the same millisecond */
        await wait(5);
      }
      await lessons.create(newLesson(a, { unitId: 'bully' }));
      const arabic = await lessons.create(newLesson(a, { lang: 'ar' }));
      await lessons.create(newLesson(b));
      const list = async (limit: number) =>
        (await lessons.listByClassUnit(a, 'stranger', 'he', limit)).map(({ id }) => id);
      expect(await list(10)).toEqual(ids);
      expect(await list(2)).toEqual(ids.slice(0, 2));
      expect(await lessons.listByClassUnit(a, 'stranger', 'ar', 10)).toEqual([arabic]);
      expect(await lessons.listByClassUnit(MISSING, 'stranger', 'he', 10)).toEqual([]);
    });

    test('saveEdits saves the texts at the next revision, and keeps what was generated', async () => {
      const { lessons, a } = await fixture();
      const created = await lessons.create(newLesson(a));
      await wait(5);
      const write = await lessons.saveEdits(a, created.id, 1, { 'opening-1': TEXT });
      expect(write).toEqual({
        status: 'saved',
        lesson: {
          ...created,
          editedTexts: { 'opening-1': TEXT },
          revision: 2,
          updatedAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
        },
      });
      const found = await lessons.find(a, created.id);
      expect(write).toEqual({ status: 'saved', lesson: found });
      expect((found?.updatedAt ?? '') > created.updatedAt).toBe(true);
    });

    test('saveEdits from an old revision is a conflict, and changes nothing', async () => {
      const { lessons, a } = await fixture();
      const { id } = await lessons.create(newLesson(a));
      await lessons.saveEdits(a, id, 1, { 'opening-1': 'ראשון' });
      const before = await lessons.find(a, id);
      expect(await lessons.saveEdits(a, id, 1, { 'opening-1': 'שני' })).toEqual({ status: 'conflict' });
      expect(await lessons.find(a, id)).toEqual(before);
    });

    test('a write to a missing lesson, or to one of another class, is not_found', async () => {
      const { lessons, a, b } = await fixture();
      const created = await lessons.create(newLesson(a));
      const notFound = { status: 'not_found' };
      expect(await lessons.saveEdits(a, MISSING, 1, {})).toEqual(notFound);
      expect(await lessons.saveEdits(b, created.id, 1, {})).toEqual(notFound);
      expect(await lessons.replaceGenerated(a, MISSING, 1, adapted)).toEqual(notFound);
      expect(await lessons.replaceGenerated(b, created.id, 1, adapted)).toEqual(notFound);
      expect(await lessons.find(a, created.id)).toEqual(created);
    });

    test('replaceGenerated replaces the sections, and drops the edits', async () => {
      const { lessons, a } = await fixture();
      const created = await lessons.create(newLesson(a));
      await lessons.saveEdits(a, created.id, 1, { 'opening-1': 'ערוך' });
      const write = await lessons.replaceGenerated(a, created.id, 2, adapted);
      expect(write).toEqual({
        status: 'saved',
        lesson: {
          ...created,
          ...adapted,
          editedTexts: null,
          revision: 3,
          updatedAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
        },
      });
      expect(write).toEqual({ status: 'saved', lesson: await lessons.find(a, created.id) });
    });

    test('replaceGenerated from an old revision is a conflict, and changes nothing', async () => {
      const { lessons, a } = await fixture();
      const { id } = await lessons.create(newLesson(a));
      await lessons.saveEdits(a, id, 1, { 'opening-1': 'ערוך' });
      const before = await lessons.find(a, id);
      expect(await lessons.replaceGenerated(a, id, 1, adapted)).toEqual({ status: 'conflict' });
      expect(await lessons.find(a, id)).toEqual(before);
    });

    test('of two saves at once from the same revision, exactly one is saved', async () => {
      const { lessons, a } = await fixture();
      const { id } = await lessons.create(newLesson(a));
      const writes = await Promise.all(
        ['ראשון', 'שני'].map((text) => lessons.saveEdits(a, id, 1, { 'opening-1': text })),
      );
      expect(writes.map(({ status }) => status).sort()).toEqual(['conflict', 'saved']);
      const saved = writes.find((write) => write.status === 'saved');
      expect(saved?.lesson).toEqual(await lessons.find(a, id));
      expect(saved?.lesson.revision).toBe(2);
    });

    test('an adapted lesson needs a model and a prompt version, and a base one has neither', async () => {
      const { lessons, a } = await fixture();
      const wrong: Pick<NewClassLesson, 'source' | 'model' | 'promptVersion'>[] = [
        { source: 'adapted', model: null, promptVersion: 1 },
        { source: 'adapted', model: 'test-model', promptVersion: null },
        { source: 'base', model: 'test-model', promptVersion: null },
        { source: 'base', model: null, promptVersion: 1 },
      ];
      const created = await lessons.create(newLesson(a));
      for (const each of wrong) {
        await expect(lessons.create(newLesson(a, each))).rejects.toThrow();
        await expect(lessons.replaceGenerated(a, created.id, 1, { ...adapted, ...each })).rejects.toThrow();
      }
      expect(await lessons.listByClassUnit(a, 'stranger', 'he', 10)).toEqual([created]);
    });

    test('a lesson of a class that does not exist is not saved', async () => {
      const { lessons } = await fixture();
      await expect(lessons.create(newLesson(MISSING))).rejects.toThrow();
      expect(await lessons.listByClassUnit(MISSING, 'stranger', 'he', 10)).toEqual([]);
    });
  });
}
