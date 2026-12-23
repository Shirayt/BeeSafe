import { expect, test } from 'vitest';
import { buildAdaptationMessages } from '../../src/lessons/adaptation-prompt.ts';
import { selectLessonSections } from '../../src/lessons/select-sections.ts';
import { strangerLesson } from './fixtures.ts';

const lesson = strangerLesson();
const [system, user] = buildAdaptationMessages({
  lang: 'he',
  ageGroup: '10-12',
  writtenFor: '13-15',
  unit: { title: 'הזר', summary: 'סיכום' },
  sections: selectLessonSections(lesson, { duration: 20, focusStage: 2 }),
});
const input = JSON.parse(user.content) as Record<string, unknown> & {
  lockedContext: Record<string, unknown>[];
  sections: Record<string, unknown>[];
};

test('the user message is the input as JSON, and the system message the instructions', () => {
  expect(system.role).toBe('system');
  expect(system.content).toMatch(/^You adapt an approved online-safety lesson/);
  expect(system.content).toContain('Return only JSON: {"sections":[{"id":"...","text":"..."}]}');
  expect(user.role).toBe('user');
  expect(input).toMatchObject({
    language: 'Hebrew',
    ageGroup: '10-12',
    writtenFor: '13-15',
    unit: { title: 'הזר', summary: 'סיכום' },
  });
});

test('"sections" has only the unlocked sections, with id, type, minutes and text', () => {
  expect(input.sections.map(({ id }) => id)).toEqual([
    'opening-1',
    'scenario-1',
    'practice-stage-2',
    'discussion-1',
    'closing-1',
  ]);
  for (const section of input.sections)
    expect(Object.keys(section).sort()).toEqual(['id', 'minutes', 'text', 'type']);
});

test('"lockedContext" has only the locked class sections, with id and text', () => {
  const safety = lesson.sections.find(({ id }) => id === 'safety-1');
  expect(input.lockedContext).toEqual([{ id: 'safety-1', text: safety?.text }]);
});

test('nothing written for the teacher is sent', () => {
  for (const { text, title, audience } of lesson.sections) {
    if (audience !== 'teacher') continue;
    expect(user.content).not.toContain(JSON.stringify(text).slice(1, -1));
    expect(user.content).not.toContain(title);
  }
  expect(user.content).not.toMatch(/teacher_note|teacher-note|goal/);
});
