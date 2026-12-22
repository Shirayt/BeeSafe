import { describe, expect, test } from 'vitest';
import { isNearTypo, questionMatcher } from '../../src/index.ts';

const match = questionMatcher({
  where: ['באיזה|איזה שלב אני|אנחנו [נמצאת]', 'باي|اي مرحله انا|احنا', 'وين انا'],
  who: ['מי את|אתה [בעצם]', 'مين|من انتي|انت'],
  todo: ['מה צריך לעשות פה|כאן', 'איך משחקים [בזה]'],
});
const kindOf = (message: string) => match(message)?.kind ?? null;

describe('the grammar', () => {
  test.each([
    ['באיזה שלב אני', 'where'],
    ['איזה שלב אני נמצאת?', 'where'],
    ['اي مرحلة انا', 'where'],
    ['بأي مرحلة أنا؟', 'where'],
    ['מי את בעצם', 'who'],
    ['איך משחקים', 'todo'],
    ['איך משחקים בזה?', 'todo'],
  ])('%s: %s', (message, kind) => {
    expect(kindOf(message)).toBe(kind);
  });

  test('a word more or less is another question', () => {
    for (const message of ['באיזה שלב', 'באיזה שלב אני גרה', 'מי את ומה את', 'איך משחקים עם חברים', 'שלב'])
      expect(kindOf(message), message).toBeNull();
  });

  test('a word is compared as written, without prefixes or endings: an ending may change the question', () => {
    expect(kindOf('ומי את')).toBeNull();
    expect(kindOf('ובאיזה שלב אני')).toBeNull();
    expect(kindOf('מי אתם')).toBeNull();
    /* A letter typed twice is once */
    expect(kindOf('אייך משחקים')).toBe('todo');
  });

  test('an empty word in a line is an error, not a question that matches anything', () => {
    expect(() => questionMatcher({ bad: ['מה [] זה'] })).toThrow(/empty word/);
  });
});

describe('what a match allows', () => {
  test('fillers around the question; a line may hold one, since the message is tried as written first', () => {
    expect(kindOf('QueenB, באיזה שלב אני עכשיו?')).toBe('where');
    expect(kindOf('مرحبا، وين انا هلق')).toBe('where');
    expect(kindOf('מה צריך לעשות פה?')).toBe('todo');
    /* Without the filler, "what must be done" alone is not the question */
    expect(kindOf('מה צריך לעשות?')).toBeNull();
  });

  test('a pronoun at the other end, but not the Hebrew "את", which is also "whom"', () => {
    expect(kindOf('אני באיזה שלב?')).toBe('where');
    expect(kindOf('אני באיזה שלב נמצאת')).toBe('where');
    expect(kindOf('انا وين')).toBe('where');
    expect(kindOf('انتي مين؟')).toBe('who');
    expect(kindOf('את מי?')).toBeNull();
  });

  test('one typing mistake: a key beside it, or two letters swapped; reported', () => {
    expect(match('باي مرحله انل')).toEqual({ kind: 'where', typo: 'انل' });
    expect(match('مين انتس')).toEqual({ kind: 'who', typo: 'انتس' });
    expect(match('איך משחקיפ')).toEqual({ kind: 'todo', typo: 'משחקיפ' });
    expect(match('איך משחקים')).toEqual({ kind: 'todo', typo: null });
    /* Two mistakes are too many */
    expect(kindOf('באיזע שלב אמי')).toBeNull();
  });

  test('a short word is corrected only with two other words as written: it is often another word', () => {
    /* مسن (old) for مين, with only one word beside it */
    expect(kindOf('انتي مسن')).toBeNull();
    expect(kindOf('באיזה שלב אמי')).toBe('where');
  });

  test('negation is never corrected nor dropped', () => {
    expect(kindOf('איך לא משחקים')).toBeNull();
    expect(kindOf('ما مرحله انا')).toBeNull();
  });
});

describe('isNearTypo', () => {
  test.each([
    ['انل', 'انا', true],
    ['مسن', 'مين', true],
    ['משחקיפ', 'משחקימ', true],
    ['משחקמי', 'משחקימ', true],
    /* Not beside each other on the keyboard */
    ['מוחקימ', 'משחקימ', false],
    ['بلعن', 'بلعب', false],
    /* A hamza key would take the neighbours of the letter it normalizes to: انتو (you, plural) is not انتي */
    ['انتو', 'انتي', false],
    /* Another length, or under 3 letters */
    ['מחקימ', 'משחקימ', false],
    ['עת', 'את', false],
  ])('%s for %s: %s', (typed, word, near) => {
    expect(isNearTypo(typed, word)).toBe(near);
  });
});
