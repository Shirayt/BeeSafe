import { PROBLEM_CODES, type UnitProblem } from '@beesafe/shared';
import { expect, test, vi } from 'vitest';
import { createI18n } from '../../../i18n/i18n.ts';
import { problemMessage } from './problem-message.ts';

const PROBLEMS: Record<(typeof PROBLEM_CODES)[number], UnitProblem> = {
  'missing-unit': { path: '', code: 'missing-unit', params: {} },
  'missing-part': { path: 's2', code: 'missing-part', params: {} },
  'missing-list': { path: 's2.messages', code: 'missing-list', params: {} },
  'missing-text': { path: 'title', code: 'missing-text', params: {} },
  'missing-value': { path: 's2.messages.0.flag', code: 'missing-value', params: {} },
  'wrong-type': { path: 's2.messages.0.flag', code: 'wrong-type', params: { expected: 'boolean' } },
  'too-few': { path: 's1.clues', code: 'too-few', params: { min: 4, count: 2 } },
  'too-many': { path: 's1.hints', code: 'too-many', params: { max: 3, count: 5 } },
  'too-few-matching': {
    path: 's2.messages',
    code: 'too-few-matching',
    params: { min: 3, count: 1, what: 'redFlags' },
  },
  'too-long': { path: 'title', code: 'too-long', params: { max: 40, length: 41 } },
  'not-allowed': { path: 's1.clues.0.screen', code: 'not-allowed', params: { allowed: ['chat', 'group'] } },
  'not-in-text': { path: 's2.messages.0.words', code: 'not-in-text', params: { of: 'text' } },
  'unknown-field': { path: 'titel', code: 'unknown-field', params: { suggestion: 'title' } },
  'bad-id': { path: 's1.clues.0.id', code: 'bad-id', params: {} },
  'duplicate-id': { path: 's1.decoys.1.id', code: 'duplicate-id', params: { id: 'nickname' } },
  'unknown-clue': { path: 's1.links.0.a', code: 'unknown-clue', params: { id: 'nicknam' } },
  'clue-not-linked': { path: 's1.clues.5', code: 'clue-not-linked', params: { id: 'giving-up' } },
  'self-link': { path: 's1.links.1', code: 'self-link', params: {} },
  'duplicate-link': { path: 's1.links.2', code: 'duplicate-link', params: {} },
  'duplicate-option': { path: 's1.links.0.wrong', code: 'duplicate-option', params: {} },
};

test.each(['he', 'ar'])('every kind of problem has a text in %s, and none is a missing key', (lng) => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const { t } = createI18n({ lng });
  for (const code of PROBLEM_CODES) {
    const text = problemMessage(t, PROBLEMS[code]);
    expect(text, code).not.toBe('');
    expect(text, code).not.toMatch(/unitProblems|{{/);
  }
  expect(error).not.toHaveBeenCalled();
});

test('the details are in the text', () => {
  const { t } = createI18n({ lng: 'he' });
  expect(problemMessage(t, PROBLEMS['too-long'])).toBe('טקסט ארוך מדי (41 תווים, עד 40)');
  expect(problemMessage(t, PROBLEMS['too-few-matching'])).toBe('צריך לפחות 3 דגלים אדומים, יש 1');
  expect(problemMessage(t, PROBLEMS['unknown-field'])).toBe('שדה לא מוכר, אולי title?');
  expect(problemMessage(t, { path: 'x', code: 'unknown-field', params: {} })).toBe('שדה לא מוכר');
  expect(problemMessage(t, PROBLEMS['unknown-clue'])).toBe('אין ראיה עם המזהה nicknam');
});
