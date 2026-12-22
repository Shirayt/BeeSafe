/**
 * The server's safety check finds at least what the client's does, and answers with its reviewed replies: the
 * client's lists (read here, never changed) are all in rules.ts, word for word.
 */
import { expect, test } from 'vitest';
import { queenb as arabic } from '../../../../frontend/src/content/ar/queenb.ts';
import { queenb as hebrew } from '../../../../frontend/src/content/he/queenb.ts';
import { UNREVIEWED_DANGER_PHRASES } from '../../../../frontend/src/content/he/safety-words-unreviewed.ts';
import { APPROVED, UNREVIEWED } from '@beesafe/shared';
import { safetyKindOf } from '../../../src/queenb/safety/safety.ts';

const client = { he: hebrew.safety, ar: arabic.safety } as const;

test.each(['he', 'ar'] as const)('the server has the client’s %s lists and replies, as they are', (lang) => {
  const server = APPROVED[lang];
  const safety = client[lang];
  expect([...server.selfHarm]).toEqual([...safety.selfHarm.words]);
  expect([...server.danger]).toEqual([...safety.danger.words]);
  expect(server.replies).toEqual({
    selfHarm: safety.selfHarm.reply,
    danger: safety.danger.reply,
    personalInfo: safety.personalInfo.reply,
  });
});

test.each(['he', 'ar'] as const)(
  'each of the client’s %s words is found on the server, as its kind',
  (lang) => {
    for (const word of client[lang].selfHarm.words) expect(safetyKindOf(word), word).toBe('selfHarm');
    for (const word of client[lang].danger.words) expect(safetyKindOf(word), word).toBe('danger');
    /* The client's personal patterns are regular expressions: each of the server's phrases is one of them */
    for (const phrase of APPROVED[lang].personalInfo) {
      expect(
        client[lang].personalInfo.patterns.some((pattern) => pattern.source === phrase),
        phrase,
      ).toBe(true);
      expect(safetyKindOf(phrase), phrase).toBe('personalInfo');
    }
  },
);

test('the client’s unreviewed Hebrew danger words are on the server too, still marked unreviewed', () => {
  for (const word of UNREVIEWED_DANGER_PHRASES) {
    expect(UNREVIEWED.danger, word).toContain(word);
    expect(safetyKindOf(word), word).toBe('danger');
  }
});
