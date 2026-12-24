/**
 * A base lesson: the reviewed text a class lesson about a unit is made from, as written in
 * content/<lang>/lessons/<unitId>.<ageGroup>.json. It holds the sections of every duration and stage, and
 * select-sections.ts picks.
 */
import {
  GENERATION_AGE_GROUPS,
  LESSON_DURATIONS,
  STAGES,
  type LessonAgeGroup,
  type LessonDuration,
  type LessonSection,
  type LessonSectionType,
  type StageNumber,
} from '@beesafe/shared';
import { z } from 'zod';
import { stageNumber } from '../schemas/records.ts';
import { selectLessonSections } from './select-sections.ts';

export const LESSON_LANGS = ['he', 'ar'] as const;
export type LessonLang = (typeof LESSON_LANGS)[number];

/** A section as stored: with the durations it is part of, and the stage it practises */
export interface BaseLessonSection extends LessonSection {
  durations: LessonDuration[];
  stage: StageNumber | null;
}

export interface BaseLesson {
  schemaVersion: 1;
  id: string;
  unitId: string;
  lang: LessonLang;
  version: number;
  status: 'draft' | 'approved';
  writtenFor: LessonAgeGroup;
  /** Who approved the text, by role and not by name, and when. `null` for a draft */
  approval: { role: string; date: string } | null;
  sections: BaseLessonSection[];
}

const LOCKED_TYPES: ReadonlySet<LessonSectionType> = new Set(['goal', 'safety', 'teacher_note']);
const TEACHER_TYPES: ReadonlySet<LessonSectionType> = new Set(['goal', 'teacher_note']);
const REQUIRED_TYPES = ['safety', 'teacher_note'] as const;

const notBlank = (name: string) =>
  z.string().refine((text) => text.trim() !== '', { error: `${name} must not be blank` });

const sectionSchema = z.strictObject({
  id: notBlank('id'),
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
  title: notBlank('title'),
  audience: z.enum(['class', 'teacher']),
  locked: z.boolean(),
  durations: z.array(z.literal(LESSON_DURATIONS)),
  minutes: z.int().nonnegative(),
  stage: stageNumber.nullable(),
  text: notBlank('text'),
  fixedText: notBlank('fixedText').nullable(),
}) satisfies z.ZodType<BaseLessonSection>;

/** What is wrong with one section, by the rules of its type */
function sectionProblems(section: BaseLessonSection): string[] {
  const { type, audience, locked, durations, minutes, stage, fixedText } = section;
  const problems: string[] = [];
  const everyDuration = LESSON_DURATIONS.every((duration) => durations.includes(duration));
  const mustLock = LOCKED_TYPES.has(type);
  if (locked !== mustLock) problems.push(`a ${type} section must ${mustLock ? '' : 'not '}be locked`);
  /* All of a locked section is fixed already */
  if (locked && fixedText !== null) problems.push('a locked section must not have a fixedText');
  if ((mustLock || type === 'practice') && !everyDuration)
    problems.push(`a ${type} section must be available in every duration`);
  const forTeacher = TEACHER_TYPES.has(type);
  if (audience !== (forTeacher ? 'teacher' : 'class'))
    problems.push(`a ${type} section must have the audience "${forTeacher ? 'teacher' : 'class'}"`);
  if (forTeacher ? minutes !== 0 : minutes <= 0)
    problems.push(`a ${type} section must have ${forTeacher ? '0 minutes' : 'more than 0 minutes'}`);
  if ((stage !== null) !== (type === 'practice'))
    problems.push(
      type === 'practice'
        ? 'a practice section must have a stage'
        : `a ${type} section must not have a stage`,
    );
  return problems;
}

/** What is wrong with the lesson as a whole */
function lessonProblems(lesson: BaseLesson): { path: string; message: string }[] {
  const { sections, status, approval } = lesson;
  const problems: { path: string; message: string }[] = [];
  const inSections = (message: string) => problems.push({ path: 'sections', message });

  const ids = sections.map(({ id }) => id);
  for (const id of new Set(ids.filter((each, i) => ids.indexOf(each) !== i)))
    inSections(`two sections have the id "${id}"`);
  for (const type of REQUIRED_TYPES)
    if (!sections.some((section) => section.type === type))
      inSections(`the lesson needs at least one ${type} section`);

  for (const { n } of STAGES) {
    const practices = sections.filter(({ type, stage }) => type === 'practice' && stage === n).length;
    if (practices !== 1)
      inSections(`stage ${String(n)} must have exactly one practice section, not ${String(practices)}`);
    for (const duration of LESSON_DURATIONS) {
      const minutes = selectLessonSections(lesson, { duration, focusStage: n }).reduce(
        (sum, section) => sum + section.minutes,
        0,
      );
      if (minutes !== duration)
        inSections(
          `the ${String(duration)} minute lesson for stage ${String(n)} adds up to ${String(minutes)} minutes`,
        );
    }
  }

  if (status === 'approved' && approval === null)
    problems.push({ path: 'approval', message: 'an approved lesson needs an approval' });
  if (status === 'draft' && approval !== null)
    problems.push({ path: 'approval', message: 'a draft must have no approval' });
  return problems;
}

export const baseLessonSchema = z
  .strictObject({
    schemaVersion: z.literal(1, { error: 'schemaVersion must be 1' }),
    id: notBlank('id'),
    unitId: notBlank('unitId'),
    lang: z.enum(LESSON_LANGS, { error: 'lang must be "he" or "ar"' }),
    version: z.int({ error: 'version must be a positive integer' }).positive({
      error: 'version must be a positive integer',
    }),
    status: z.enum(['draft', 'approved']),
    writtenFor: z.enum(GENERATION_AGE_GROUPS),
    approval: z
      .strictObject({
        role: notBlank('role'),
        date: z.iso.date({ error: 'the approval date must be YYYY-MM-DD' }),
      })
      .nullable(),
    sections: z.array(sectionSchema),
  })
  .superRefine((lesson, context) => {
    for (const [i, section] of lesson.sections.entries())
      for (const message of sectionProblems(section))
        context.addIssue({ code: 'custom', path: ['sections', i], message: `"${section.id}": ${message}` });
    for (const { path, message } of lessonProblems(lesson))
      context.addIssue({ code: 'custom', path: [path], message });
  }) satisfies z.ZodType<BaseLesson>;
