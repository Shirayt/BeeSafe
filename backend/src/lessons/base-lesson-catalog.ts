/**
 * The base lessons bundled with the server, one file for each unit, age group and language:
 * content/<lang>/lessons/<unitId>.<ageGroup>.json
 */
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { GENERATION_AGE_GROUPS, isRecord, type LessonAgeGroup } from '@beesafe/shared';
import { z } from 'zod';
import { CONTENT_DIR } from '../config/paths.ts';
import { ContentError, readJson } from '../content/content-files.ts';
import { baseLessonSchema, LESSON_LANGS, type BaseLesson, type LessonLang } from './base-lesson.ts';

export async function loadBaseLessons(contentRoot: string = CONTENT_DIR): Promise<BaseLesson[]> {
  const lessons: BaseLesson[] = [];
  for (const lang of LESSON_LANGS)
    lessons.push(...(await readLessons(join(contentRoot, lang, 'lessons'), lang)));
  /* A saved lesson names its base lesson by this ID */
  const ids = lessons.map(({ id }) => id);
  const repeated = ids.find((id, i) => ids.indexOf(id) !== i);
  if (repeated !== undefined) throw new ContentError(`Two base lessons have the id "${repeated}"`);
  return lessons;
}

/** The lessons in one language's folder, each named by its unit's ID and its ages. A language with no folder has no lessons */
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
    const expected = `${lesson.unitId}.${lesson.writtenFor}.json`;
    if (name !== expected)
      throw new ContentError(
        `${file} is for the unit "${lesson.unitId}" and the ages ${lesson.writtenFor}, so its name must be ${expected}`,
      );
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

  /** The unit's lesson in exactly this language and for exactly these ages, or `null`. A draft only with `allowDrafts` */
  find(
    unitId: string,
    lang: string,
    ageGroup: LessonAgeGroup,
    options: { allowDrafts: boolean },
  ): BaseLesson | null {
    return this.#of(unitId, lang, options).find(({ writtenFor }) => writtenFor === ageGroup) ?? null;
  }

  /** The ages `find` has a lesson for, the youngest first */
  ageGroups(unitId: string, lang: string, options: { allowDrafts: boolean }): LessonAgeGroup[] {
    const ages = new Set(this.#of(unitId, lang, options).map(({ writtenFor }) => writtenFor));
    return GENERATION_AGE_GROUPS.filter((ageGroup) => ages.has(ageGroup));
  }

  #of(unitId: string, lang: string, { allowDrafts }: { allowDrafts: boolean }): BaseLesson[] {
    return this.#lessons.filter(
      (each) => each.unitId === unitId && each.lang === lang && (allowDrafts || each.status !== 'draft'),
    );
  }
}
