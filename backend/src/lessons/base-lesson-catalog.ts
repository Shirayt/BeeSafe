/** The base lessons bundled with the server, one file for each unit and language: content/<lang>/lessons/<unitId>.json */
import { readdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { isRecord } from '@beesafe/shared';
import { z } from 'zod';
import { CONTENT_DIR } from '../config/paths.ts';
import { ContentError, readJson } from '../content/content-files.ts';
import { baseLessonSchema, LESSON_LANGS, type BaseLesson, type LessonLang } from './base-lesson.ts';

export async function loadBaseLessons(contentRoot: string = CONTENT_DIR): Promise<BaseLesson[]> {
  const lessons: BaseLesson[] = [];
  for (const lang of LESSON_LANGS)
    lessons.push(...(await readLessons(join(contentRoot, lang, 'lessons'), lang)));
  return lessons;
}

/** The lessons in one language's folder, each named by its unit's ID. A language with no folder has no lessons */
async function readLessons(folder: string, lang: LessonLang): Promise<BaseLesson[]> {
  let names: string[];
  try {
    names = (await readdir(folder)).filter((name) => name.endsWith('.json')).sort();
  } catch (error) {
    if (isRecord(error) && error.code === 'ENOENT') return [];
    throw new ContentError(`Could not read ${folder}`, { cause: error });
  }
  const lessons: BaseLesson[] = [];
  for (const name of names) {
    const file = join(folder, name);
    const parsed = baseLessonSchema.safeParse(await readJson(file));
    if (!parsed.success)
      throw new ContentError(`${file} is not a valid base lesson:\n${z.prettifyError(parsed.error)}`);
    const lesson = parsed.data;
    if (lesson.unitId !== basename(name, '.json'))
      throw new ContentError(`${file} is for the unit "${lesson.unitId}", not "${basename(name, '.json')}"`);
    if (lesson.lang !== lang)
      throw new ContentError(`${file} is in "${lesson.lang}", but it is in the folder of "${lang}"`);
    lessons.push(lesson);
  }
  return lessons;
}

export class BaseLessonCatalog {
  readonly #lessons: readonly BaseLesson[];

  constructor(lessons: readonly BaseLesson[]) {
    this.#lessons = lessons;
  }

  /** The unit's lesson in exactly this language, or `null`. A draft only when `allowDrafts` is true */
  find(unitId: string, lang: string, { allowDrafts }: { allowDrafts: boolean }): BaseLesson | null {
    const lesson = this.#lessons.find((each) => each.unitId === unitId && each.lang === lang);
    if (!lesson || (lesson.status === 'draft' && !allowDrafts)) return null;
    return lesson;
  }
}
