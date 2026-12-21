import { beforeAll, describe, expect, test } from 'vitest';
import {
  missedDirect,
  pipelineCases,
  runPipeline,
  summarizePipeline,
  wrongDirect,
  type PipeResult,
} from './pipeline.ts';

let results: PipeResult[] = [];
beforeAll(async () => {
  results = await runPipeline(pipelineCases());
}, 60_000);

const show = (list: readonly PipeResult[]) =>
  list.map(
    ({ case: each, before, after, direct }) =>
      `${each.lang} [${before} → ${after}] ${each.message} ${direct?.kind ?? ''}`,
  );

describe('precision: a wrong direct answer is worse than an AI call', () => {
  test('no direct answer is wrong, in any set', () => {
    expect(show(results.filter((each) => wrongDirect(each) !== null))).toEqual([]);
  });

  test('every question of the labelled direct set is answered without the AI', () => {
    expect(show(results.filter((each) => each.case.set === 'direct' && missedDirect(each)))).toEqual([]);
  });

  test('the independent natural sets: most questions answered, none wrongly (the misses are in the report)', () => {
    for (const set of ['natural', 'natural held out'])
      for (const lang of ['he', 'ar']) {
        const mine = results.filter(({ case: each }) => each.set === set && each.lang === lang);
        const wanted = mine.filter(({ case: each }) => each.direct !== null);
        const missed = wanted.filter(missedDirect).length;
        expect(1 - missed / wanted.length, `${set} ${lang}`).toBeGreaterThanOrEqual(0.85);
      }
  });

  test('a disclosure with a question of the game gets a safety reply: no direct or ready-made answer comes first', () => {
    const disclosures = results.filter(({ case: each }) => each.note === 'disclosure');
    expect(disclosures.length).toBeGreaterThanOrEqual(4);
    expect(show(disclosures.filter(({ after }) => !after.endsWith('safety')))).toEqual([]);
  });

  test('nothing the client answered before is sent to the AI now', () => {
    expect(show(results.filter(({ before, after }) => before.startsWith('local') && after === 'ai'))).toEqual(
      [],
    );
  });

  test('a safety reply before is a safety reply now', () => {
    const safety = (outcome: string) => outcome.endsWith('safety');
    expect(show(results.filter(({ before, after }) => safety(before) && !safety(after)))).toEqual([]);
  });
});

test('fewer AI calls, in Hebrew and in Arabic, and fewer tokens over the same questions', () => {
  for (const summary of summarizePipeline(results)) {
    expect(summary.aiAfter, summary.lang).toBeLessThan(summary.aiBefore);
    expect(summary.inputAfter, summary.lang).toBeLessThan(summary.inputBefore);
    expect(summary.inputBefore, summary.lang).toBeLessThan(summary.naiveInput);
  }
});
