import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
const approved = (): BaseLesson => ({
  ...strangerLesson(),
  status: 'approved',
  approval: { role: 'יועצת', date: '2026-12-23' },
});

describe('loadBaseLessons', () => {
  test('reads the bundled lesson', async () => {
    expect(await loadBaseLessons()).toEqual([strangerLesson()]);
  });

  test('reads both languages', async () => {
    const arabic = { ...strangerLesson(), lang: 'ar' };
    const root = await contentWith({ 'he/stranger.json': strangerLesson(), 'ar/stranger.json': arabic });
    expect((await loadBaseLessons(root)).map(({ lang }) => lang)).toEqual(['he', 'ar']);
  });

  test('a missing lessons folder means no lessons', async () => {
    expect(await loadBaseLessons(await contentWith())).toEqual([]);
  });

  test('stops on an invalid file, and names it', async () => {
    const root = await contentWith({ 'he/stranger.json': { ...strangerLesson(), version: 0 } });
    await expect(loadBaseLessons(root)).rejects.toThrow(ContentError);
    await expect(loadBaseLessons(root)).rejects.toThrow(
      /stranger\.json is not a valid base lesson[^]*version must be a positive integer/,
    );
  });

  test('stops on a file named by another unit', async () => {
    const root = await contentWith({ 'he/bully.json': strangerLesson() });
    await expect(loadBaseLessons(root)).rejects.toThrow(
      /bully\.json is for the unit "stranger", not "bully"/,
    );
  });

  test('stops on a file in the folder of another language', async () => {
    const root = await contentWith({ 'ar/stranger.json': strangerLesson() });
    await expect(loadBaseLessons(root)).rejects.toThrow(/is in "he", but it is in the folder of "ar"/);
  });
});

describe('BaseLessonCatalog', () => {
  test('gives a draft only when drafts are allowed', () => {
    const catalog = new BaseLessonCatalog([strangerLesson()]);
    expect(catalog.find('stranger', 'he', { allowDrafts: false })).toBeNull();
    expect(catalog.find('stranger', 'he', { allowDrafts: true })).toEqual(strangerLesson());
  });

  test('gives an approved lesson', () => {
    const catalog = new BaseLessonCatalog([approved()]);
    expect(catalog.find('stranger', 'he', { allowDrafts: false })).toEqual(approved());
  });

  test('has nothing for an unknown unit or a missing language', () => {
    const catalog = new BaseLessonCatalog([approved()]);
    expect(catalog.find('unknown', 'he', { allowDrafts: true })).toBeNull();
    expect(catalog.find('stranger', 'ar', { allowDrafts: true })).toBeNull();
  });
});
