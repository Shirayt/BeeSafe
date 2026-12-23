import {
  GENERATION_AGE_GROUPS,
  LESSON_DURATIONS,
  type LessonSection,
  type LessonTextSource,
} from '@beesafe/shared';
import { z } from 'zod';
import { LESSON_LANGS } from '../lessons/base-lesson.ts';
import type {
  ClassLesson,
  GeneratedClassLesson,
  NewClassLesson,
} from '../repositories/class-lessons.repository.ts';
import { dateTime, stageNumber } from './records.ts';

const positive = z.int().positive();

const lessonSection = z.strictObject({
  id: z.string(),
  type: z.enum([
    'goal',
    'opening',
    'scenario',
    'practice',
    'discussion',
    'safety',
    'closing',
    'teacher_note',
  ]),
  title: z.string(),
  audience: z.enum(['class', 'teacher']),
  locked: z.boolean(),
  minutes: z.int().nonnegative(),
  text: z.string(),
  /* A lesson saved before the fixed texts (2026-12-23) has none */
  fixedText: z.string().nullable().default(null),
}) satisfies z.ZodType<LessonSection>;

const generatedFields = {
  generated: z.array(lessonSection),
  source: z.enum(['base', 'adapted']),
  model: z.string().nullable(),
  promptVersion: z.int().nullable(),
  duration: z.literal(LESSON_DURATIONS),
  ageGroup: z.enum(GENERATION_AGE_GROUPS),
};
const newFields = {
  ...generatedFields,
  classId: z.guid(),
  unitId: z.string(),
  lang: z.enum(LESSON_LANGS),
  baseLessonId: z.string(),
  baseLessonVersion: positive,
  focusStage: stageNumber.nullable(),
};

/** As the table's checks: an adapted text says what wrote it, and a base text does not */
const saysWhatWroteIt = (lesson: {
  source: LessonTextSource;
  model: string | null;
  promptVersion: number | null;
}): boolean => {
  const isAdapted = lesson.source === 'adapted';
  return (lesson.model !== null) === isAdapted && (lesson.promptVersion !== null) === isAdapted;
};
const SAYS_WHAT_WROTE_IT = 'Only an adapted lesson has a model and a prompt version, and it has both';

export const editedTextsSchema = z.record(z.string(), z.string());

export const newClassLessonSchema = z
  .object(newFields)
  .refine(saysWhatWroteIt, SAYS_WHAT_WROTE_IT) satisfies z.ZodType<NewClassLesson>;

export const generatedClassLessonSchema = z
  .object(generatedFields)
  .refine(saysWhatWroteIt, SAYS_WHAT_WROTE_IT) satisfies z.ZodType<GeneratedClassLesson>;

/** A saved lesson: a row of the table, and a record of the local data file */
export const classLessonSchema = z
  .strictObject({
    ...newFields,
    id: z.guid(),
    editedTexts: editedTextsSchema.nullable(),
    revision: positive,
    createdAt: dateTime,
    updatedAt: dateTime,
  })
  .refine(saysWhatWroteIt, SAYS_WHAT_WROTE_IT) satisfies z.ZodType<ClassLesson>;
