import { GENERATION_AGE_GROUPS, LESSON_DURATIONS, STAGES } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { baseLessonSchema, type BaseLesson, type BaseLessonSection } from '../../src/lessons/base-lesson.ts';
import { selectLessonSections } from '../../src/lessons/select-sections.ts';
import { strangerLesson } from './fixtures.ts';

function section(lesson: BaseLesson, id: string): BaseLessonSection {
  const found = lesson.sections.find((each) => each.id === id);
  if (!found) throw new Error(`No section "${id}"`);
  return found;
}
const without = (lesson: BaseLesson, id: string): void => {
  lesson.sections = lesson.sections.filter((each) => each.id !== id);
};
const messagesOf = (lesson: unknown): string[] =>
  baseLessonSchema.safeParse(lesson).error?.issues.map(({ message }) => message) ?? [];

describe.each(GENERATION_AGE_GROUPS)('the stranger lesson for the ages %s', (ageGroup) => {
  test('is valid, a draft, and has a practice for each stage', () => {
    const lesson = baseLessonSchema.parse(strangerLesson(ageGroup));
    expect(lesson).toMatchObject({
      unitId: 'stranger',
      lang: 'he',
      status: 'draft',
      writtenFor: ageGroup,
      approval: null,
    });
    expect(lesson.sections.filter(({ type }) => type === 'practice').map(({ stage }) => stage)).toEqual([
      1, 2, 3, 4,
    ]);
  });

  test('adds up to its minutes in every duration and stage', () => {
    for (const duration of LESSON_DURATIONS)
      for (const { n: focusStage } of STAGES)
        expect(
          selectLessonSections(strangerLesson(ageGroup), { duration, focusStage }).reduce(
            (sum, { minutes }) => sum + minutes,
            0,
          ),
        ).toBe(duration);
  });

  test('has the same safety messages and teacher note as the others', () => {
    for (const id of ['safety-1', 'teacher-note-1'])
      expect(section(strangerLesson(ageGroup), id)).toEqual(section(strangerLesson(), id));
  });

  test('has a fixed text in the practices of stages 3 and 4', () => {
    for (const id of ['practice-stage-3', 'practice-stage-4'])
      expect(section(strangerLesson(ageGroup), id).fixedText).toMatch(/\p{Script=Hebrew}/u);
  });
});

test('an approved lesson with its approval is valid', () => {
  const lesson = { ...strangerLesson(), status: 'approved', approval: { role: 'יועצת', date: '2026-12-23' } };
  expect(messagesOf(lesson)).toEqual([]);
});

describe('a lesson is refused when', () => {
  test.each<[string, (lesson: BaseLesson) => void, RegExp]>([
    ['it has an unknown key', (l) => Object.assign(l, { extra: 1 }), /Unrecognized key/],
    [
      'a section has an unknown key',
      (l) => Object.assign(section(l, 'goal-1'), { extra: 1 }),
      /Unrecognized key/,
    ],
    ['the schema version is not 1', (l) => Object.assign(l, { schemaVersion: 2 }), /schemaVersion must be 1/],
    ['the version is 0', (l) => (l.version = 0), /version must be a positive integer/],
    ['the version is not whole', (l) => (l.version = 1.5), /version must be a positive integer/],
    ['the language is not he or ar', (l) => Object.assign(l, { lang: 'en' }), /lang must be "he" or "ar"/],
    [
      'two sections share an id',
      (l) => (section(l, 'closing-1').id = 'opening-1'),
      /two sections have the id "opening-1"/,
    ],
    ['a title is blank', (l) => (section(l, 'goal-1').title = ' '), /title must not be blank/],
    ['a text is blank', (l) => (section(l, 'goal-1').text = '\n'), /text must not be blank/],
    [
      'a fixed text is blank',
      (l) => (section(l, 'practice-stage-3').fixedText = ' \n'),
      /fixedText must not be blank/,
    ],
    [
      'a section does not say whether it has a fixed text',
      (l) => Reflect.deleteProperty(section(l, 'opening-1'), 'fixedText'),
      /expected string, received undefined/,
    ],
    [
      'a locked section has a fixed text',
      (l) => (section(l, 'safety-1').fixedText = 'משפט קבוע.'),
      /a locked section must not have a fixedText/,
    ],
    ['a goal is not locked', (l) => (section(l, 'goal-1').locked = false), /a goal section must be locked/],
    [
      'a safety section is not locked',
      (l) => (section(l, 'safety-1').locked = false),
      /a safety section must be locked/,
    ],
    [
      'a teacher note is not locked',
      (l) => (section(l, 'teacher-note-1').locked = false),
      /a teacher_note section must be locked/,
    ],
    [
      'another type is locked',
      (l) => (section(l, 'opening-1').locked = true),
      /a opening section must not be locked/,
    ],
    [
      'a goal misses a duration',
      (l) => (section(l, 'goal-1').durations = [15, 20]),
      /a goal section must be available in every duration/,
    ],
    [
      'a safety section misses a duration',
      (l) => (section(l, 'safety-1').durations = [15, 20]),
      /a safety section must be available in every duration/,
    ],
    [
      'a teacher note misses a duration',
      (l) => (section(l, 'teacher-note-1').durations = [10]),
      /a teacher_note section must be available in every duration/,
    ],
    [
      'a goal is for the class',
      (l) => (section(l, 'goal-1').audience = 'class'),
      /a goal section must have the audience "teacher"/,
    ],
    [
      'a teacher note is for the class',
      (l) => (section(l, 'teacher-note-1').audience = 'class'),
      /a teacher_note section must have the audience "teacher"/,
    ],
    [
      'another type is for the teacher',
      (l) => (section(l, 'opening-1').audience = 'teacher'),
      /a opening section must have the audience "class"/,
    ],
    ['a goal takes time', (l) => (section(l, 'goal-1').minutes = 1), /a goal section must have 0 minutes/],
    [
      'a teacher note takes time',
      (l) => (section(l, 'teacher-note-1').minutes = 1),
      /a teacher_note section must have 0 minutes/,
    ],
    [
      'another type takes no time',
      (l) => (section(l, 'opening-1').minutes = 0),
      /a opening section must have more than 0 minutes/,
    ],
    [
      'there is no safety section',
      (l) => {
        without(l, 'safety-1');
      },
      /at least one safety section/,
    ],
    [
      'there is no teacher note',
      (l) => {
        without(l, 'teacher-note-1');
      },
      /at least one teacher_note section/,
    ],
    [
      'another type has a stage',
      (l) => (section(l, 'opening-1').stage = 1),
      /a opening section must not have a stage/,
    ],
    [
      'a practice has no stage',
      (l) => (section(l, 'practice-stage-1').stage = null),
      /a practice section must have a stage/,
    ],
    [
      'a stage has no practice',
      (l) => {
        without(l, 'practice-stage-3');
      },
      /stage 3 must have exactly one practice section, not 0/,
    ],
    [
      'a stage has two practices',
      (l) => (section(l, 'practice-stage-3').stage = 4),
      /stage 4 must have exactly one practice section, not 2/,
    ],
    [
      'a practice misses a duration',
      (l) => (section(l, 'practice-stage-1').durations = [10, 15]),
      /a practice section must be available in every duration/,
    ],
    [
      'the minutes do not add up',
      (l) => (section(l, 'practice-stage-4').minutes = 6),
      /the 10 minute lesson for stage 4 adds up to 11 minutes/,
    ],
    [
      'it is approved with no approval',
      (l) => (l.status = 'approved'),
      /an approved lesson needs an approval/,
    ],
    [
      'it is a draft with an approval',
      (l) => (l.approval = { role: 'יועצת', date: '2026-12-23' }),
      /a draft must have no approval/,
    ],
    [
      'the approval date is not a date',
      (l) => Object.assign(l, { status: 'approved', approval: { role: 'יועצת', date: '23/12/2026' } }),
      /the approval date must be YYYY-MM-DD/,
    ],
  ])('%s', (_name, change, message) => {
    const lesson = strangerLesson();
    change(lesson);
    expect(messagesOf(lesson).join('\n')).toMatch(message);
  });
});
