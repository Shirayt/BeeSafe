import { describe, expect, test } from 'vitest';
import { checkAdaptation } from '../../src/lessons/adaptation-check.ts';
import { selectLessonSections } from '../../src/lessons/select-sections.ts';
import { strangerLesson } from './fixtures.ts';

const SOURCE = [
  {
    id: 'a',
    text: '1. שואלים את הכיתה שאלה. תשובה: רגיל. זה אדם מוכר.\n2. ממשיכים הלאה. תשובה: סימן אזהרה. עוצרים.',
  },
  { id: 'b', text: 'כל תלמיד חושב בלב על מבוגר אחד.' },
];
const [A = '', B = ''] = SOURCE.map(({ text }) => text);
const answer = (a: string, b: string = B) => ({
  sections: [
    { id: 'a', text: a },
    { id: 'b', text: b },
  ],
});

test('a rewrite that keeps the rules gives the new texts', () => {
  const a = '1. שאלה לכיתה. תשובה: רגיל. מכירים אותו.\n2. עוד אחת. תשובה: סימן אזהרה. עוצרים מיד.';
  const b = 'חושבים בלב על מבוגר אחד.';
  expect(checkAdaptation(SOURCE, answer(a, b), 'he', { hasRequest: false })).toEqual({
    texts: new Map([
      ['a', a],
      ['b', b],
    ]),
  });
});

describe('an answer is refused for', () => {
  test.each<[string, unknown, { sectionId: string | null; rule: string }]>([
    ['no object', undefined, { sectionId: null, rule: 'shape' }],
    ['an unknown key', { ...answer(A), note: 'x' }, { sectionId: null, rule: 'shape' }],
    [
      'an unknown key in a section',
      { sections: [{ id: 'a', text: A, title: 'x' }] },
      { sectionId: null, rule: 'shape' },
    ],
    ['a missing section', { sections: [{ id: 'a', text: A }] }, { sectionId: 'b', rule: 'missing' }],
    [
      'a repeated section',
      { sections: [...answer(A).sections, { id: 'b', text: B }] },
      { sectionId: 'b', rule: 'repeated' },
    ],
    [
      'an unknown section',
      { sections: [...answer(A).sections, { id: 'c', text: B }] },
      { sectionId: 'c', rule: 'unknown' },
    ],
    ['a blank text', answer(A, ' \n'), { sectionId: 'b', rule: 'blank' }],
    ['a text too short', answer(A, 'חושבים.'), { sectionId: 'b', rule: 'length' }],
    ['a text too long', answer(A, `${B} ${B}`), { sectionId: 'b', rule: 'length' }],
    ['a link', answer(A, 'כל תלמיד חושב בלב על מבוגר אחד a.co'), { sectionId: 'b', rule: 'link' }],
    ['an email', answer(A, 'כל תלמיד חושב בלב על מבוגר אחד a@b.edu'), { sectionId: 'b', rule: 'email' }],
    ['a new number', answer(A, 'חושבים בלב על מבוגר או 105.'), { sectionId: 'b', rule: 'digits' }],
    [
      'a new number in Arabic digits',
      answer(A, 'חושבים בלב על מבוגר או ١٠٥.'),
      { sectionId: 'b', rule: 'digits' },
    ],
    ['a lost line number', answer(A.replace('2. ', '')), { sectionId: 'a', rule: 'numbered-lines' }],
    ['lines in another order', answer(A.replace('1. ', '3. ')), { sectionId: 'a', rule: 'numbered-lines' }],
    ['another answer', answer(A.replace('תשובה: רגיל', 'תשובה: מוזר')), { sectionId: 'a', rule: 'answers' }],
    ['another language', answer(A, 'Everyone thinks of one adult.'), { sectionId: 'b', rule: 'script' }],
  ])('%s', (_name, parsed, problem) => {
    expect(checkAdaptation(SOURCE, parsed, 'he', { hasRequest: false }).problems).toEqual([
      expect.objectContaining(problem),
    ]);
  });
});

test('a number and a link that are in the source may stay', () => {
  const source = [{ id: 'a', text: 'מתקשרים אל 105 או נכנסים לאתר של המוקד בכתובת www.a.co' }];
  const sections = [{ id: 'a', text: 'אפשר להתקשר אל 105 או להיכנס לאתר של המוקד בכתובת www.a.co' }];
  expect(checkAdaptation(source, { sections }, 'he', { hasRequest: false }).problems).toBeUndefined();
});

test('Arabic is checked by its own script', () => {
  const source = [{ id: 'a', text: 'نفكر في شخص بالغ نثق به' }];
  expect(checkAdaptation(source, { sections: source }, 'ar', { hasRequest: false }).problems).toBeUndefined();
  expect(checkAdaptation(source, { sections: source }, 'he', { hasRequest: false }).problems).toMatchObject([
    { rule: 'script' },
  ]);
});

test('a flipped answer in the practice of stage 2 is refused', () => {
  const source = selectLessonSections(strangerLesson(), { duration: 10, focusStage: 2 }).filter(
    ({ locked }) => !locked,
  );
  const sections = source.map(({ id, text }) => ({
    id,
    text: id === 'practice-stage-2' ? text.replace('תשובה: סימן אזהרה.', 'תשובה: רגיל.') : text,
  }));
  expect(checkAdaptation(source, { sections }, 'he', { hasRequest: false }).problems).toEqual([
    expect.objectContaining({ sectionId: 'practice-stage-2', rule: 'answers' }),
  ]);
});

describe('with a request of the teacher', () => {
  const rulesOf = (source: string, text: string, hasRequest: boolean) =>
    checkAdaptation([{ id: 'a', text: source }], { sections: [{ id: 'a', text }] }, 'he', {
      hasRequest,
    }).problems?.map(({ rule }) => rule) ?? [];

  test('a text may be up to twice its source, and not longer', () => {
    const twice = 'א'.repeat(200);
    expect(rulesOf('א'.repeat(100), twice, true)).toEqual([]);
    expect(rulesOf('א'.repeat(100), twice, false)).toEqual(['length']);
    expect(rulesOf('א'.repeat(100), `${twice}א`, true)).toEqual(['length']);
  });

  test('numbered lines that state no answer may be arranged anew', () => {
    const source = '1. מה השתנה בשיחה?\n2. איפה כדאי לעצור?';
    const text = 'בזוגות, במשחק תפקידים: מה השתנה, ואיפה עוצרים?';
    expect(rulesOf(source, text, true)).toEqual([]);
    expect(rulesOf(source, text, false)).toEqual(['numbered-lines']);
  });

  test('a section that states answers keeps its line numbers and its answers', () => {
    expect(rulesOf(A, A.replace('2. ', ''), true)).toEqual(['numbered-lines']);
    expect(rulesOf(A, A.replace('תשובה: סימן אזהרה', 'תשובה: רגיל'), true)).toEqual(['answers']);
    expect(rulesOf(B, `${B} תשובה: רגיל.`, true)).toEqual(['answers']);
  });

  test('a link, an email, a new number and another language are still refused', () => {
    expect(rulesOf(B, `${B} a.co`, true)).toEqual(['link']);
    expect(rulesOf(B, `${B} a@b.edu`, true)).toEqual(['email']);
    expect(rulesOf(B, `${B} 105`, true)).toEqual(['digits']);
    expect(rulesOf(B, 'Everyone thinks of one adult.', true)).toEqual(['script']);
  });
});
