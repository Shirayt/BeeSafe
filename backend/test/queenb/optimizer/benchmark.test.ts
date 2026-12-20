import { expect, test } from 'vitest';
import { TOKEN_BUDGET } from '../../../src/queenb/optimizer/prompt.ts';
import {
  CASES,
  essentialProblems,
  isCorrect,
  runBenchmark,
  summarize,
  type BenchResult,
} from './benchmark.ts';
import {
  ARABIC_HELD_OUT,
  ARABIC_HELD_OUT_2,
  ARABIC_INDEPENDENT,
  HEBREW_HELD_OUT,
  HEBREW_HELD_OUT_2,
  HEBREW_INDEPENDENT,
} from './independent-cases.ts';

const results = await runBenchmark();
const summary = summarize(results);
const of = (lang: 'he' | 'ar' | 'en') => summary.find((each) => each.lang === lang);

test('every intent has Hebrew and Arabic questions, and follow-ups in both', () => {
  for (const lang of ['he', 'ar'] as const) {
    const intents = new Set(CASES.filter((each) => each.lang === lang).map((each) => each.intent));
    expect([...intents].sort(), lang).toEqual(
      ['about_item', 'answer_seeking', 'app', 'general', 'progress', 'rules', 'safety_topic', 'stuck'].sort(),
    );
    expect(CASES.filter((each) => each.lang === lang && each.followUp).length, lang).toBeGreaterThanOrEqual(
      2,
    );
  }
});

test('each question is classified as expected, and its context has what the answer needs', () => {
  for (const result of results) {
    const where = `${result.case.lang}: ${result.case.message}`;
    expect(result.prompt.intent, where).toBe(result.case.intent);
    expect(essentialProblems(result), where).toEqual([]);
    if (result.case.followUp) expect(result.prompt.followUp, where).toBe(true);
  }
});

test('every prompt is within the budget, and the budget takes nothing from Hebrew or Arabic', () => {
  for (const result of results)
    expect(result.prompt.estimate.context + result.prompt.estimate.history).toBeLessThanOrEqual(
      TOKEN_BUDGET.context,
    );
  expect(of('he')?.dropped).toBe(0);
  expect(of('ar')?.dropped).toBe(0);
});

test('Hebrew and Arabic get the same kinds of context for the same intent', () => {
  const kinds = (lang: string, intent: string) =>
    [
      ...new Set(
        results
          .filter((result) => result.case.lang === lang && result.case.intent === intent)
          .flatMap((result) => result.prompt.context.split('\n').map((line) => line.split(':')[0])),
      ),
    ].sort();
  for (const intent of new Set(CASES.map((each) => each.intent)))
    expect(kinds('ar', intent), intent).toEqual(kinds('he', intent));
});

test('it saves tokens in every language (the target, not a requirement, is 60%)', () => {
  for (const lang of ['he', 'ar', 'en'] as const) expect(of(lang)?.savings, lang).toBeGreaterThan(0);
});

/* ===== Questions written apart from the keyword lists ===== */

const independent = await runBenchmark([...HEBREW_INDEPENDENT, ...ARABIC_INDEPENDENT]);
const heldOut = await runBenchmark([
  ...HEBREW_HELD_OUT,
  ...ARABIC_HELD_OUT,
  ...HEBREW_HELD_OUT_2,
  ...ARABIC_HELD_OUT_2,
]);
const share = (results: readonly BenchResult[], lang: string, ok: (result: BenchResult) => boolean) => {
  const mine = results.filter((result) => result.case.lang === lang);
  return mine.filter(ok).length / mine.length;
};

test('there are 50 Hebrew questions or more of each kind written apart, and Arabic ones of every intent', () => {
  expect(HEBREW_INDEPENDENT.length).toBeGreaterThanOrEqual(50);
  expect(HEBREW_HELD_OUT.length).toBeGreaterThanOrEqual(50);
  for (const cases of [HEBREW_INDEPENDENT, ARABIC_INDEPENDENT, HEBREW_HELD_OUT, ARABIC_HELD_OUT])
    expect(new Set(cases.map((each) => each.intent)).size).toBe(8);
});

/*
 * Floors, not targets: under what was measured when they were written (independent 98.6% he, 97.5% ar; the two held-out
 * sets together 84.3% he, 86.3% ar), so a change that makes either language worse fails here. Raising them after new fixes is
 * fine; lowering them needs a reason
 */
test('the independent questions stay understood, in Hebrew and in Arabic alike', () => {
  for (const lang of ['he', 'ar']) {
    expect(share(independent, lang, isCorrect), lang).toBeGreaterThanOrEqual(0.95);
    expect(
      share(independent, lang, (result) => essentialProblems(result).length === 0),
      lang,
    ).toBe(1);
    expect(share(heldOut, lang, isCorrect), lang).toBeGreaterThanOrEqual(0.8);
    expect(
      share(heldOut, lang, (result) => essentialProblems(result).length === 0),
      lang,
    ).toBeGreaterThanOrEqual(0.9);
  }
});

test('a question about safety, or of real harm, is never taken for one for the answer', () => {
  for (const result of [...independent, ...heldOut])
    if (result.case.intent === 'safety_topic')
      expect(result.prompt.intent, result.case.message).not.toBe('answer_seeking');
});

test('a question for the answer gets the hints and nothing the game shows, whichever rule found it', () => {
  for (const result of [...results, ...independent, ...heldOut])
    if (result.prompt.intent === 'answer_seeking')
      expect(result.prompt.context, result.case.message).not.toMatch(/^(SEEN|STORY|HOW):/mu);
});

test('the budget takes nothing from the independent questions either', () => {
  for (const result of [...independent, ...heldOut])
    expect(result.prompt.dropped, result.case.message).toBe(0);
});
