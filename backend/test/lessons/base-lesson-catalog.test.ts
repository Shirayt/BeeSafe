import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GENERATION_AGE_GROUPS, type LessonAgeGroup } from '@beesafe/shared';
import { afterAll, describe, expect, test } from 'vitest';
import { ContentError } from '../../src/content/content-files.ts';
import { BaseLessonCatalog, loadBaseLessons } from '../../src/lessons/base-lesson-catalog.ts';
import type { BaseLesson } from '../../src/lessons/base-lesson.ts';
import { strangerLesson } from './fixtures.ts';

const temporary: string[] = [];
afterAll(async () => {
  for (const dir of temporary) await rm(dir, { recursive: true, force: true });
});

/** A content folder with these files, each `<lang>/lessons/<name>` */
async function contentWith(files: Record<string, unknown> = {}): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'beesafe-lessons-'));
  temporary.push(root);
  for (const [name, lesson] of Object.entries(files)) {
    const [lang = '', file = ''] = name.split('/');
    await mkdir(join(root, lang, 'lessons'), { recursive: true });
    await writeFile(join(root, lang, 'lessons', file), JSON.stringify(lesson));
  }
  return root;
}
const approved = (ageGroup?: LessonAgeGroup): BaseLesson => ({
  ...strangerLesson(ageGroup),
  status: 'approved',
  approval: { role: 'יועצת', date: '2026-12-23' },
});

describe('loadBaseLessons', () => {
  test('reads the bundled lessons, one for each age', async () => {
    expect(await loadBaseLessons()).toEqual(
      GENERATION_AGE_GROUPS.map((ageGroup) => strangerLesson(ageGroup)),
    );
  });

  test('reads both languages', async () => {
    const arabic = { ...strangerLesson(), id: 'stranger-arabic', lang: 'ar' };
    const root = await contentWith({
      'he/stranger.13-15.json': strangerLesson(),
      'ar/stranger.13-15.json': arabic,
    });
    expect((await loadBaseLessons(root)).map(({ lang }) => lang)).toEqual(['he', 'ar']);
  });

  test('a missing lessons folder means no lessons', async () => {
    expect(await loadBaseLessons(await contentWith())).toEqual([]);
  });

  test('stops on an invalid file, and names it', async () => {
    const root = await contentWith({ 'he/stranger.13-15.json': { ...strangerLesson(), version: 0 } });
    await expect(loadBaseLessons(root)).rejects.toThrow(ContentError);
    await expect(loadBaseLessons(root)).rejects.toThrow(
      /stranger\.13-15\.json is not a valid base lesson[^]*version must be a positive integer/,
    );
  });

  test('stops on a file named by another unit', async () => {
    const root = await contentWith({ 'he/bully.13-15.json': strangerLesson() });
    await expect(loadBaseLessons(root)).rejects.toThrow(
      /bully\.13-15\.json is for the unit "stranger" and the ages 13-15, so its name must be stranger\.13-15\.json/,
    );
  });

  test.each(['stranger.10-12.json', 'stranger.json'])(
    'stops on a file named by other ages, or by none: %s',
    async (name) => {
      const root = await contentWith({ [`he/${name}`]: strangerLesson() });
      await expect(loadBaseLessons(root)).rejects.toThrow(/its name must be stranger\.13-15\.json/);
    },
  );

  test('stops on two files with the same id', async () => {
    const { id } = strangerLesson();
    const root = await contentWith({
      'he/stranger.10-12.json': { ...strangerLesson('10-12'), id },
      'he/stranger.13-15.json': strangerLesson(),
    });
    await expect(loadBaseLessons(root)).rejects.toThrow(`Two base lessons have the id "${id}"`);
  });

  test('stops on a file in the folder of another language', async () => {
    const root = await contentWith({ 'ar/stranger.13-15.json': strangerLesson() });
    await expect(loadBaseLessons(root)).rejects.toThrow(/is in "he", but it is in the folder of "ar"/);
  });
});

describe('BaseLessonCatalog', () => {
  test('gives a draft only when drafts are allowed', () => {
    const catalog = new BaseLessonCatalog([strangerLesson()]);
    expect(catalog.find('stranger', 'he', '13-15', { allowDrafts: false })).toBeNull();
    expect(catalog.find('stranger', 'he', '13-15', { allowDrafts: true })).toEqual(strangerLesson());
  });

  test('gives an approved lesson', () => {
    const catalog = new BaseLessonCatalog([approved()]);
    expect(catalog.find('stranger', 'he', '13-15', { allowDrafts: false })).toEqual(approved());
  });

  test('has nothing for an unknown unit or a missing language', () => {
    const catalog = new BaseLessonCatalog([approved()]);
    expect(catalog.find('unknown', 'he', '13-15', { allowDrafts: true })).toBeNull();
    expect(catalog.find('stranger', 'ar', '13-15', { allowDrafts: true })).toBeNull();
  });

  test('gives the lesson of the ages that were asked for, and never one for other ages', () => {
    const catalog = new BaseLessonCatalog([strangerLesson('16-18'), strangerLesson('10-12')]);
    const find = (ageGroup: LessonAgeGroup) =>
      catalog.find('stranger', 'he', ageGroup, { allowDrafts: true });
    expect(find('10-12')).toEqual(strangerLesson('10-12'));
    expect(find('16-18')).toEqual(strangerLesson('16-18'));
    expect(find('13-15')).toBeNull();
  });

  test('lists the ages it has a lesson for, the youngest first, and drafts only when they are allowed', () => {
    const catalog = new BaseLessonCatalog([approved('16-18'), strangerLesson('10-12')]);
    expect(catalog.ageGroups('stranger', 'he', { allowDrafts: true })).toEqual(['10-12', '16-18']);
    expect(catalog.ageGroups('stranger', 'he', { allowDrafts: false })).toEqual(['16-18']);
    expect(catalog.ageGroups('stranger', 'ar', { allowDrafts: true })).toEqual([]);
    expect(catalog.ageGroups('unknown', 'he', { allowDrafts: true })).toEqual([]);
  });
});
