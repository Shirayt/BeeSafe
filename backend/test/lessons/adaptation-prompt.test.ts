import { expect, test } from 'vitest';
import { buildAdaptationMessages } from '../../src/lessons/adaptation-prompt.ts';
import { selectLessonSections } from '../../src/lessons/select-sections.ts';
import { strangerLesson } from './fixtures.ts';

const REQUEST = 'הכיתה שלי משחקת הרבה ברובלוקס';
const lesson = strangerLesson();
function build(focusStage: 2 | 3, request: string | null = REQUEST) {
  const [system, user] = buildAdaptationMessages({
    lang: 'he',
    ageGroup: '13-15',
    request,
    unit: { title: 'הזר', summary: 'סיכום' },
    sections: selectLessonSections(lesson, { duration: 20, focusStage }),
  });
  const input = JSON.parse(user.content) as Record<string, unknown> & {
    lockedContext: Record<string, unknown>[];
    sections: Record<string, unknown>[];
  };
  return { system, user, input };
}
const { system, user, input } = build(2);

test('the user message is the input as JSON, and the system message the instructions', () => {
  expect(system.role).toBe('system');
  expect(system.content).toMatch(/^You adapt an approved online-safety lesson/);
  expect(system.content).toContain('Return only JSON: {"sections":[{"id":"...","text":"..."}]}');
  expect(user.role).toBe('user');
  expect(input).toMatchObject({
    language: 'Hebrew',
    ageGroup: '13-15',
    teacherRequest: REQUEST,
    unit: { title: 'הזר', summary: 'סיכום' },
  });
  expect(build(2, null).input.teacherRequest).toBeNull();
  expect(system.content).not.toContain(REQUEST);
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

test('a fixed text is only in "lockedContext", with the id of its section and ":fixed"', () => {
  const practice = lesson.sections.find(({ id }) => id === 'practice-stage-3');
  const { user: message, input: sent } = build(3);
  expect(sent.lockedContext).toEqual([
    { id: 'practice-stage-3:fixed', text: practice?.fixedText },
    { id: 'safety-1', text: lesson.sections.find(({ id }) => id === 'safety-1')?.text },
  ]);
  expect(JSON.stringify(sent.sections)).not.toContain(practice?.fixedText);
  expect(message.content.split(practice?.fixedText ?? '')).toHaveLength(2);
});

test('nothing written for the teacher is sent', () => {
  for (const { text, title, audience } of lesson.sections) {
    if (audience !== 'teacher') continue;
    expect(user.content).not.toContain(JSON.stringify(text).slice(1, -1));
    expect(user.content).not.toContain(title);
  }
  expect(user.content).not.toMatch(/teacher_note|teacher-note|goal/);
});
