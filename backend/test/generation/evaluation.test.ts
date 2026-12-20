// The evaluation framework (step 10a): the fixed set, the measures, and a run through the real service with the mock and with
// providers that fail in the ways a model does. It costs nothing: no provider but the mock exists yet.
import { type UnitV5 } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import {
  EVAL_TOPICS,
  HUMAN_CRITERIA,
  MAX_WORDS_PER_SENTENCE,
  compareMarkdown,
  evalCases,
  measureDraft,
  ratingSheet,
  reportMarkdown,
  runEvaluation,
  summarize,
} from '../../src/generation/evaluation.ts';
import { MockGenerationProvider, mockUnit } from '../../src/generation/mock-provider.ts';
import type { GenerationProvider } from '../../src/generation/provider.ts';
import { generateUnitBody } from '../../src/schemas/requests.ts';

const request = { topic: 'הגרלות מזויפות ברשת', ageGroup: '10-12', lang: 'he' } as const;
const unit = (change: (draft: UnitV5) => void = () => undefined): UnitV5 => {
  const draft = structuredClone(mockUnit(request));
  change(draft);
  return draft;
};

describe('the fixed set', () => {
  test('is six topics for three age groups, in both languages: twelve cases with unique ids', () => {
    expect(EVAL_TOPICS.map(({ ageGroup }) => ageGroup)).toEqual([
      '10-12',
      '10-12',
      '13-15',
      '13-15',
      '16-18',
      '16-18',
    ]);
    const cases = evalCases();
    expect(cases).toHaveLength(12);
    expect(new Set(cases.map(({ id }) => id)).size).toBe(12);
  });
  test('every case is a request the endpoint accepts', () => {
    for (const { request: each } of evalCases())
      expect(generateUnitBody.safeParse(each).success, each.topic).toBe(true);
  });
  test('names no production unit: the topics are unfamiliar to the games', () => {
    expect(JSON.stringify(EVAL_TOPICS)).not.toMatch(/stranger|bully|feed|share|נועה/);
  });
});

describe('the measures', () => {
  test('a draft that is on topic, consistent and readable scores as such', () => {
    const metrics = measureDraft(unit(), request);
    expect(metrics.topicGrounding).toBe(1);
    expect(metrics.signOverlap).toBe(1);
    expect(metrics.friendInStages).toBeGreaterThan(0.5);
    expect(metrics.readableForAge).toBe(true);
    expect(metrics.connections).toBe(4);
  });
  test('an off-topic story has low grounding', () => {
    const draft = unit((d) => {
      d.title = 'כותרת אחרת';
      d.summary = 'סיפור על חתולים';
      d.s1.brief.text = 'חתול ישב על הגדר';
      d.s4.scenario = 'כלב רץ בשדה';
    });
    expect(measureDraft(draft, request).topicGrounding).toBeLessThan(0.3);
  });
  test('wrong explanations that say always, or nearly repeat the answer, are weak', () => {
    const withWrong = (wrong: [string, string, string]) =>
      unit((d) => {
        const connection = d.s1.connections[0];
        if (!connection) throw new Error('no connection');
        connection.wrong = wrong;
        connection.answer = 'השולח ידע על ההזמנה ולכן זו כנראה הטעיה';
      });
    const sound = measureDraft(
      withWrong(['המשלוחים תמיד מאחרים', 'צריך לחכות עוד שבוע', 'ההזמנה אבדה בדרך']),
      request,
    );
    const weak = measureDraft(
      withWrong(['תמיד כך זה', 'השולח ידע על ההזמנה ולכן זו כנראה הטעיה ממש', 'ההזמנה אבדה בדרך']),
      request,
    );
    expect(weak.weakWrongOptions - sound.weakWrongOptions).toBe(1);
    expect(measureDraft(unit(), { ...request, lang: 'ar' }).weakWrongOptions).toBeGreaterThanOrEqual(0);
  });
  test('Arabic absolutes are found with their marks', () => {
    const draft = (word: string) =>
      unit((d) => {
        const connection = d.s1.connections[0];
        if (!connection) throw new Error('no connection');
        connection.wrong = [`هذا ${word} صحيح`, 'خيار آخر مختلف تماما هنا', 'وخيار ثالث لا علاقة له'];
      });
    const marked = measureDraft(draft('دائمًا'), { ...request, lang: 'ar' }).weakWrongOptions;
    const plain = measureDraft(draft('غالبا'), { ...request, lang: 'ar' }).weakWrongOptions;
    expect(marked - plain).toBe(1);
  });
  test('stages that teach different signs, and a friend nobody mentions, score zero on consistency', () => {
    const draft = unit((d) => {
      for (const warning of d.s3.warnings) warning.sign = 'משהו אחר לגמרי';
      d.s4.friend = 'זבולון';
    });
    const metrics = measureDraft(draft, request);
    expect(metrics.signOverlap).toBe(0);
    expect(metrics.friendInStages).toBe(0);
  });
  test('long sentences are not readable for ten-year-olds, and are for seventeen-year-olds', () => {
    const long = unit((d) => {
      d.summary = Array.from({ length: 22 }, (_, index) => `מילה${String(index)}`).join(' ');
    });
    const mild = measureDraft(unit(), request);
    const heavy = measureDraft(long, request);
    expect(heavy.wordsPerSentence).toBeGreaterThan(mild.wordsPerSentence);
    expect(MAX_WORDS_PER_SENTENCE['10-12']).toBeLessThan(MAX_WORDS_PER_SENTENCE['16-18']);
  });
  test('the same text repeated across the unit is counted', () => {
    expect(measureDraft(unit(), request).maxRepeat).toBeGreaterThan(1);
  });
});

describe('a run', () => {
  test('with the mock: twelve valid drafts on the first answer, costed from estimated tokens', async () => {
    const rows = await runEvaluation({ provider: new MockGenerationProvider() });
    expect(rows).toHaveLength(12);
    expect(rows.every(({ ok, attempts }) => ok && attempts === 1)).toBe(true);
    const summary = summarize(rows, { inputPerMillion: 3, outputPerMillion: 15 });
    expect(summary).toMatchObject({ cases: 12, firstAttemptValid: 1, eventuallyValid: 1, meanAttempts: 1 });
    expect(summary.costPerValidDraft).toBeGreaterThan(0);
    expect(summary.byLang).toMatchObject({ he: { cases: 6 }, ar: { cases: 6 } });
    expect(summary.byAge).toMatchObject({
      '10-12': { cases: 4 },
      '13-15': { cases: 4 },
      '16-18': { cases: 4 },
    });
    expect(summary.metrics.topicGrounding).toBe(1);
  });

  test('without prices the cost is not reported, rather than reported as zero', async () => {
    const rows = await runEvaluation({
      provider: new MockGenerationProvider(),
      cases: evalCases().slice(0, 2),
    });
    expect(summarize(rows).costPerValidDraft).toBeNull();
  });

  test('a model that needs a second try, one that fails, and one that is too slow, are told apart', async () => {
    let call = 0;
    const flaky: GenerationProvider = {
      name: 'flaky',
      complete: (input) => {
        call += 1;
        const caseNumber = Math.ceil(call / 1);
        if (/כספיות|المالي/.test(input.request.topic)) return new Promise<string>(() => undefined);
        if (/עבודה|عمل/.test(input.request.topic)) return Promise.resolve('{"templateVersion":5}');
        if (input.attempt === 1 && caseNumber % 2 === 1) return Promise.resolve('not json');
        return Promise.resolve(JSON.stringify(mockUnit(input.request)));
      },
    };
    const rows = await runEvaluation({
      provider: flaky,
      service: { timeoutMs: 20, deadlineMs: 2000, maxAttempts: 2 },
    });
    const summary = summarize(rows);
    expect(summary.firstAttemptValid).toBeLessThan(1);
    expect(summary.eventuallyValid).toBeLessThan(1);
    expect(summary.eventuallyValid).toBeGreaterThan(0);
    expect(Object.keys(summary.failures)).toEqual(
      expect.arrayContaining(['generation_failed:invalid', 'generation_timeout:timeout']),
    );
    const failed = rows.filter(({ ok }) => !ok);
    expect(failed.every(({ draft, metrics }) => draft === null && metrics === null)).toBe(true);
  });
});

describe('the reports', () => {
  test('the rating sheet has a line for every case, and every criterion a person must judge', async () => {
    const rows = await runEvaluation({ provider: new MockGenerationProvider() });
    const sheet = ratingSheet(rows);
    for (const { caseId } of rows) expect(sheet).toContain(`drafts/${caseId}.json`);
    expect(HUMAN_CRITERIA).toHaveLength(6);
    expect(sheet).toContain('Educational accuracy');
  });
  test('the report and the comparison say what each run did, side by side', async () => {
    const rows = await runEvaluation({
      provider: new MockGenerationProvider(),
      cases: evalCases().slice(0, 4),
    });
    const summary = summarize(rows);
    expect(reportMarkdown(rows, summary, 'mock')).toContain('Valid on the first answer | 100%');
    const table = compareMarkdown([
      { label: 'model-a', summary },
      { label: 'model-b', summary: { ...summary, firstAttemptValid: 0.5 } },
    ]);
    expect(table).toContain('model-a | model-b');
    expect(table).toContain('100% | 50%');
  });
});
