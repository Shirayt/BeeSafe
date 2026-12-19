// The second case, "The missing package" (backend/content/<language>/phone-cases/missing-package.json), is JSON only. These checks are what lets a case like it be trusted without
// reading it: it is valid v5, the two languages are the same case, and the game builds a view of it that loses nothing.
import { problemsOfPhoneCase, translationProblemsV5 } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { viewOfCase } from '../phone-view/case-view.ts';
import { phoneCaseOf } from '../../test/phone-cases.ts';

const cases = { he: phoneCaseOf('missing-package', 'he'), ar: phoneCaseOf('missing-package', 'ar') };

describe.each(['he', 'ar'] as const)('the case in %s', (lang) => {
  const phoneCase = cases[lang];

  test('is valid v5', () => {
    expect(problemsOfPhoneCase(phoneCase)).toEqual([]);
  });

  test('has the five links, and every clue of them is on the phone', () => {
    const view = viewOfCase(phoneCase, lang);
    expect(view.pairs.map(({ id }) => id)).toEqual([
      'order-numbers',
      'web-addresses',
      'already-arrived',
      'no-payment-by-message',
      'asks-for-help',
    ]);
    const text = JSON.stringify(view);
    for (const { a, b } of phoneCase.connections) {
      expect(text).toContain(`"id":"${a}","clue":true`);
      expect(text).toContain(`"id":"${b}","clue":true`);
    }
  });

  test('uses the apps of the plan: mail, browser, gallery, messages and notes, with the calendar as ordinary life', () => {
    const apps = new Set(phoneCase.items.filter(({ clue }) => clue === true).map(({ app }) => app));
    expect([...apps].sort()).toEqual(['browser', 'gallery', 'mail', 'messages', 'notes']);
    expect(phoneCase.items.some(({ app }) => app === 'calendar')).toBe(true);
  });
});

test('Hebrew and Arabic are the same case: the same ids, links and pictures, only the words differ', () => {
  expect(translationProblemsV5({ s1: cases.he }, { s1: cases.ar })).toEqual([]);
  expect(cases.ar.items.map(({ id }) => id)).toEqual(cases.he.items.map(({ id }) => id));
});

test('the Arabic has no Hebrew letters, and the Hebrew no Arabic ones', () => {
  expect(JSON.stringify(cases.ar)).not.toMatch(/[\u0590-\u05FF]/);
  expect(JSON.stringify(cases.he)).not.toMatch(/[\u0600-\u06FF]/);
});
