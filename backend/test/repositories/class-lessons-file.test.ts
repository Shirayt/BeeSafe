import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { FileStore } from '../../src/repositories/local/file-store.ts';
import { emptyData, upgradeData, type LocalData } from '../../src/repositories/local/local-data.ts';
import { classLessonSchema } from '../../src/schemas/class-lessons.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';

test('a data file saved before the class lessons opens, with none', async () => {
  const { classLessons: _new, ...old } = emptyData();
  const file = join(await temporaryFolder(), 'data.json');
  await writeFile(file, JSON.stringify(old));
  const store = await FileStore.open(file);
  expect(await store.read((data) => data)).toEqual(emptyData());
});

test('a lesson saved before the fixed texts is read with none in each section', () => {
  const old = {
    id: 'opening-1',
    type: 'opening',
    title: 'פתיח',
    audience: 'class',
    locked: false,
    minutes: 2,
    text: 'טקסט',
  };
  const fixed = { ...old, id: 'practice-stage-3', type: 'practice', fixedText: 'משפט קבוע.' };
  const at = '2026-12-23T10:00:00.000Z';
  const lesson = {
    id: '0b1f6a1e-5c3d-4e2a-9f10-6a7b8c9d0ec4',
    classId: '0b1f6a1e-5c3d-4e2a-9f10-6a7b8c9d0ec1',
    unitId: 'stranger',
    lang: 'he',
    baseLessonId: 'stranger-base',
    baseLessonVersion: 1,
    duration: 10,
    ageGroup: '13-15',
    focusStage: null,
    source: 'base',
    model: null,
    promptVersion: null,
    generated: [old, fixed],
    editedTexts: null,
    revision: 1,
    createdAt: at,
    updatedAt: at,
  };
  const { classLessons } = upgradeData({ ...emptyData(), classLessons: [lesson] }) as LocalData;
  expect(classLessons).toEqual([{ ...lesson, generated: [{ ...old, fixedText: null }, fixed] }]);
  expect(classLessonSchema.safeParse(classLessons[0]).success).toBe(true);
});
