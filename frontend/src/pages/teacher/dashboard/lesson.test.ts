import { expect, test } from 'vitest';
import { dashboard } from '../../../content/he/dashboard.ts';
import { lessonAsText, lessonSigns, sampleLesson } from './lesson.ts';

const { signs, sampleLesson: content, impersonationSign } = dashboard;
const sign = (name: string) => {
  const found = signs.find((item) => item.name === name);
  if (!found) throw new Error(name);
  return found;
};

test('a lesson on one sign has a second one beside it: the weakest other sign', () => {
  expect(lessonSigns(signs, ['התחזות']).map((item) => item.name)).toEqual(['התחזות', 'שעות הלילה']);
  expect(lessonSigns(signs, ['שעות הלילה']).map((item) => item.name)).toEqual(['שעות הלילה', 'התחזות']);
});

test('a lesson on two signs keeps them, and an unknown name is left out', () => {
  expect(lessonSigns(signs, ['התחזות', 'לחץ חברתי']).map((item) => item.name)).toEqual([
    'התחזות',
    'לחץ חברתי',
  ]);
  expect(lessonSigns(signs, ['אין כזה'])).toEqual([]);
});

test('the lesson on two signs: the title, the goal, the board, the questions and what to take', () => {
  const lesson = sampleLesson(content, impersonationSign, sign('התחזות'), sign('שעות הלילה'));
  expect(lesson.title).toBe('התחזות ושעות הלילה: איך יודעים מי באמת כותב לנו?');
  expect(lesson.goal).toBe(content.goal.twoSigns);
  expect(lesson.parts.map((part) => [part.title, part.minutes])).toEqual([
    ['פתיחה', 2],
    ['דיון', 5],
    ['סיכום', 3],
  ]);
  expect(lesson.parts[0]).toMatchObject({ board: sign('התחזות').example, boardFrom: sign('התחזות').from });
  expect(lesson.parts[1]?.questions).toEqual([
    content.discussion.whyReply,
    content.discussion.howToCheck.impersonation,
    `ומה דומה כאן להודעה הזו: "${sign('שעות הלילה').example}"?`,
  ]);
  expect(lesson.parts[2]?.take).toBe(`${sign('התחזות').why} ${sign('שעות הלילה').why}`);
});

test('the lesson on one sign, about another sign than impersonation, asks the general question', () => {
  const lesson = sampleLesson(content, impersonationSign, sign('לחץ חברתי'));
  expect(lesson.title).toBe('לחץ חברתי: איך יודעים מי באמת כותב לנו?');
  expect(lesson.goal).toBe(content.goal.oneSign);
  expect(lesson.parts[1]?.questions?.[1]).toBe(content.discussion.howToCheck.general);
  expect(lesson.parts[1]?.questions?.[2]).toBe(content.discussion.lastQuestion.oneSign);
  expect(lesson.parts[2]?.take).toBe(sign('לחץ חברתי').why);
});

test('the lesson as text to copy', () => {
  const lesson = sampleLesson(content, impersonationSign, sign('לחץ חברתי'));
  const text = lessonAsText(lesson, {
    goal: 'המטרה:',
    minutes: (n) => `${String(n)} דק'`,
    boardCopy: (board) => `על הלוח: "${board}"`,
  });
  const [title, goal, opening, discussion, closing] = text.split('\n\n');
  expect(title).toBe(lesson.title);
  expect(goal).toBe(`המטרה: ${lesson.goal}`);
  expect(opening).toContain(
    `פתיחה (2 דק'): ${content.opening.text}\nעל הלוח: "${sign('לחץ חברתי').example}"`,
  );
  expect(discussion).toContain(`\n- ${content.discussion.whyReply}\n- `);
  expect(closing).toContain(`\n${sign('לחץ חברתי').why}`);
});
