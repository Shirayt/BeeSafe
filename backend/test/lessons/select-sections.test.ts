import { LESSON_DURATIONS, STAGES } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { selectLessonSections, type LessonChoice } from '../../src/lessons/select-sections.ts';
import { strangerLesson } from './fixtures.ts';

const idsOf = (choice: LessonChoice) => selectLessonSections(strangerLesson(), choice).map(({ id }) => id);

test.each([
  [10, ['goal-1', 'opening-1', 'practice-stage-2', 'safety-1', 'closing-1', 'teacher-note-1']],
  [
    15,
    ['goal-1', 'opening-1', 'practice-stage-2', 'discussion-1', 'safety-1', 'closing-1', 'teacher-note-1'],
  ],
  [
    20,
    [
      'goal-1',
      'opening-1',
      'scenario-1',
      'practice-stage-2',
      'discussion-1',
      'safety-1',
      'closing-1',
      'teacher-note-1',
    ],
  ],
] as const)('%i minutes with stage 2', (duration, ids) => {
  expect(idsOf({ duration, focusStage: 2 })).toEqual(ids);
});

test.each(LESSON_DURATIONS.flatMap((duration) => STAGES.map(({ n }) => [duration, n] as const)))(
  '%i minutes with stage %i add up, with the safety section and the teacher note',
  (duration, focusStage) => {
    const sections = selectLessonSections(strangerLesson(), { duration, focusStage });
    expect(sections.reduce((sum, { minutes }) => sum + minutes, 0)).toBe(duration);
    const ids = sections.map(({ id }) => id);
    expect(ids).toEqual(expect.arrayContaining(['safety-1', 'teacher-note-1']));
    expect(ids.filter((id) => id.startsWith('practice-'))).toEqual([`practice-stage-${String(focusStage)}`]);
  },
);

test('no focus stage selects the practice of stage 2', () => {
  expect(idsOf({ duration: 10, focusStage: null })).toEqual(idsOf({ duration: 10, focusStage: 2 }));
  expect(idsOf({ duration: 10, focusStage: null })).toContain('practice-stage-2');
});

test('a section has only the fields of LessonSection', () => {
  for (const section of selectLessonSections(strangerLesson(), { duration: 20, focusStage: 1 }))
    expect(Object.keys(section).sort()).toEqual([
      'audience',
      'fixedText',
      'id',
      'locked',
      'minutes',
      'text',
      'title',
      'type',
    ]);
});

test('a section keeps its fixed text', () => {
  const fixedTextIn = (focusStage: 2 | 3) =>
    selectLessonSections(strangerLesson(), { duration: 10, focusStage }).find(
      ({ type }) => type === 'practice',
    )?.fixedText;
  expect(fixedTextIn(3)).toBe(strangerLesson().sections.find(({ stage }) => stage === 3)?.fixedText);
  expect(fixedTextIn(2)).toBeNull();
});

test('the lesson is not changed, nor by a change to what was selected', () => {
  const lesson = strangerLesson();
  for (const section of selectLessonSections(lesson, { duration: 20, focusStage: 3 }))
    section.text = 'changed';
  expect(lesson).toEqual(strangerLesson());
});
