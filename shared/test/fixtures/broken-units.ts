// Ways to break the demo unit "bully", each with the problem it must cause. problems.test.ts checks each one,
// and legacy-parity.test.ts checks that the old site finds the same problems.
import type { ProblemCode } from '../../src/unit/problems.ts';
import { VERSION } from '../../src/unit/schema.ts';
import type { Unit } from '../../src/unit/unit.generated.ts';
import { removeAt, setAt } from './edit.ts';

export interface BrokenUnit {
  name: string;
  break: (unit: Unit) => void;
  /** The problem it must cause: [path, code, params] */
  expected: (unit: Unit) => [string, ProblemCode, Record<string, unknown>];
}

const redFlag = (u: Unit): number => u.s2.messages.findIndex((m) => m.flag);
const withWords = (u: Unit): number => u.s2.messages.findIndex((m) => m.words);

export const BROKEN_UNITS: BrokenUnit[] = [
  {
    name: 'no title',
    break: (u) => {
      removeAt(u, 'title');
    },
    expected: () => ['title', 'missing-text', {}],
  },
  {
    name: 'too few clues',
    break: (u) => (u.s1.clues = u.s1.clues.slice(0, 2)),
    expected: () => ['s1.clues', 'too-few', { min: 4, count: 2 }],
  },
  {
    name: 'a screen that does not exist',
    break: (u) => {
      setAt(u, 's1.clues.0.screen', 'mail');
    },
    expected: () => ['s1.clues.0.screen', 'not-allowed', { allowed: ['chat', 'group', 'alerts'] }],
  },
  {
    name: 'a red flag without a sign',
    break: (u) => {
      removeAt(u, `s2.messages.${String(redFlag(u))}.sign`);
    },
    expected: (u) => [`s2.messages.${String(redFlag(u))}.sign`, 'missing-text', {}],
  },
  {
    name: 'words that are not in the message',
    break: (u) => {
      setAt(u, `s2.messages.${String(withWords(u))}.words`, 'לא בהודעה');
    },
    expected: (u) => [`s2.messages.${String(withWords(u))}.words`, 'not-in-text', { of: 'text' }],
  },
  {
    name: 'no red flags',
    break: (u) => {
      u.s2.messages.forEach((m) => (m.flag = false));
    },
    expected: () => ['s2.messages', 'too-few-matching', { min: 3, count: 0, what: 'redFlags' }],
  },
  {
    name: 'no safe messages',
    break: (u) => {
      u.s2.messages.forEach((m) => (m.flag = true));
    },
    expected: () => ['s2.messages', 'too-few-matching', { min: 3, count: 0, what: 'safeMessages' }],
  },
  {
    name: 'a flag that is not true or false',
    break: (u) => {
      setAt(u, 's2.messages.0.flag', 'yes');
    },
    expected: () => ['s2.messages.0.flag', 'wrong-type', { expected: 'boolean' }],
  },
  {
    name: 'a warning without a reply',
    break: (u) => {
      removeAt(u, 's3.warnings.1.reply');
    },
    expected: () => ['s3.warnings.1.reply', 'missing-text', {}],
  },
  {
    name: 'too few captions',
    break: (u) => {
      setAt(u, 's3.story', { captions: ['א', 'ב'] });
    },
    expected: () => ['s3.story.captions', 'too-few', { min: 5, count: 2 }],
  },
  {
    name: 'a story that is a text',
    break: (u) => {
      setAt(u, 's3.story', 'x');
    },
    expected: () => ['s3.story', 'missing-part', {}],
  },
  {
    name: 'too few helpful actions',
    break: (u) => (u.s4.helpful = u.s4.helpful.slice(0, 3)),
    expected: () => ['s4.helpful', 'too-few', { min: 6, count: 3 }],
  },
  {
    name: 'no harmful actions',
    break: (u) => {
      removeAt(u, 's4.harmful');
    },
    expected: () => ['s4.harmful', 'missing-list', {}],
  },
  {
    name: 'no friend',
    break: (u) => {
      removeAt(u, 's4.friend');
    },
    expected: () => ['s4.friend', 'missing-text', {}],
  },
  {
    name: 'a stage number that does not exist',
    break: (u) => {
      setAt(u, 's5.pairs.0.stage', 7);
    },
    expected: () => ['s5.pairs.0.stage', 'not-allowed', { allowed: [1, 2, 3, 4] }],
  },
  {
    name: 'a hole in the skills',
    break: (u) => {
      removeAt(u, 's5.skills.2');
    },
    expected: () => ['s5.skills.2', 'missing-text', {}],
  },
  {
    name: 'too many skills',
    break: (u) => {
      setAt(u, 's5.skills', [...(u.s5.skills ?? []), 'כישור נוסף']);
    },
    expected: () => ['s5.skills', 'too-many', { max: 4, count: 5 }],
  },
  {
    name: 'a template version that does not exist',
    break: (u) => {
      setAt(u, 'templateVersion', 99);
    },
    expected: () => ['templateVersion', 'not-allowed', { allowed: [VERSION] }],
  },
  {
    name: 'no template version',
    break: (u) => {
      removeAt(u, 'templateVersion');
    },
    expected: () => ['templateVersion', 'missing-value', {}],
  },
  {
    name: 'no language',
    break: (u) => {
      removeAt(u, 'lang');
    },
    expected: () => ['lang', 'missing-text', {}],
  },
  {
    name: 'a language that is blank',
    break: (u) => (u.lang = ' '),
    expected: () => ['lang', 'missing-text', {}],
  },
  /* The limits are where the game breaks, measured on a 360px phone: stage 4 cuts an action after 40 characters,
     a memory card holds about 44, and a certificate box about 21 */
  {
    name: 'an action too long for its bubble',
    break: (u) => {
      setAt(u, 's4.helpful.0.text', 'א'.repeat(41));
    },
    expected: () => ['s4.helpful.0.text', 'too-long', { max: 40, length: 41 }],
  },
  {
    name: 'a card side too long for its card',
    break: (u) => {
      setAt(u, 's5.pairs.0.situation', 'א'.repeat(41));
    },
    expected: () => ['s5.pairs.0.situation', 'too-long', { max: 40, length: 41 }],
  },
  {
    name: 'a skill too long for its box',
    break: (u) => {
      setAt(u, 's5.skills.0', 'א'.repeat(21));
    },
    expected: () => ['s5.skills.0', 'too-long', { max: 20, length: 21 }],
  },
  {
    name: 'a misspelled field, with a suggestion',
    break: (u) => {
      setAt(u, 's3.chatname', 'מספר לא שמור');
    },
    expected: () => ['s3.chatname', 'unknown-field', { suggestion: 'chatName' }],
  },
  {
    name: 'a misspelled field in a list item',
    break: (u) => {
      setAt(u, 's1.clues.0.txt', 'x');
    },
    expected: () => ['s1.clues.0.txt', 'unknown-field', { suggestion: 'text' }],
  },
  {
    name: 'an unknown field with no close name',
    break: (u) => {
      setAt(u, 's4.helpful.0.colour', 'x');
    },
    expected: () => ['s4.helpful.0.colour', 'unknown-field', {}],
  },
  {
    name: 'an unknown field on the unit',
    break: (u) => {
      setAt(u, 'extra', 1);
    },
    expected: () => ['extra', 'unknown-field', {}],
  },
  /* Last, because they remove what the breaks above change, and some tests break a unit in every way at once */
  {
    name: 'a clue that is null',
    break: (u) => {
      setAt(u, 's1.clues.0', null);
    },
    expected: () => ['s1.clues.0', 'missing-part', {}],
  },
  {
    name: 'no stage 5',
    break: (u) => {
      removeAt(u, 's5');
    },
    expected: () => ['s5', 'missing-part', {}],
  },
];
