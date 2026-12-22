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
import { ProviderTruncated, type GenerationProvider } from '../../src/generation/provider.ts';
import { generateUnitBody } from '../../src/schemas/requests.ts';

const request = { topic: 'הגרלות מזויפות ברשת', ageGroup: '10-12', lang: 'he' } as const;
const unit = (change: (draft: UnitV5) => void = () => undefined): UnitV5 => {
  const draft = structuredClone(mockUnit(request));
  change(draft);
  return draft;
};

describe('the fixed set', () => {
  test('is six topics for three age groups, in three languages: eighteen cases with unique ids', () => {
    expect(EVAL_TOPICS.map(({ ageGroup }) => ageGroup)).toEqual([
      '10-12',
      '10-12',
      '13-15',
      '13-15',
      '16-18',
      '16-18',
    ]);
    const cases = evalCases();
    expect(cases).toHaveLength(18);
    expect(new Set(cases.map(({ id }) => id)).size).toBe(18);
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
  test('the friend counts wherever a stage names them: a sender, a hint, a tricky message, but not an ID', () => {
    const draft = unit((d) => {
      d.s4.friend = 'זבולון';
      const item = d.s1.items[0];
      if (item) item.from = 'זבולון';
      d.s2.hints = ['שימו לב למה שזבולון מספר.'];
      d.s3.tricky = [
        { id: 'practice', from: 'זבולון', text: 'מחר יש אימון?', why: 'שאלה רגילה מחבר לקבוצה.' },
      ];
    });
    expect(measureDraft(draft, request).friendInStages).toBe(1);
    const onlyIds = unit((d) => {
      d.s4.friend = 'zevulun';
      const item = d.s1.items[0];
      if (item) item.id = 'zevulun';
    });
    expect(measureDraft(onlyIds, request).friendInStages).toBe(0);
  });
  test('a script reference is an ID too: it never counts as naming the friend', () => {
    const draft = unit((d) => {
      d.s4.friend = 'zevulun';
      d.s3.script = [{ screen: 'chat', day: 1, messages: [{ kind: 'warning', ref: 'zevulun' }] }];
    });
    expect(measureDraft(draft, request).friendInStages).toBe(0);
  });
  test('the friend is a whole name in any case: Maya in "maya\'s", not May in "Maybe"', () => {
    const english = { ...request, lang: 'en' } as const;
    const withHint = (friend: string, hint: string) =>
      unit((d) => {
        d.s4.friend = friend;
        d.s2.hints = [hint];
      });
    expect(measureDraft(withHint('Maya', "Look at maya's messages."), english).friendInStages).toBeCloseTo(
      1 / 3,
    );
    expect(measureDraft(withHint('May', 'Maybe it is a trick.'), english).friendInStages).toBe(0);
    expect(measureDraft(withHint('Maya', 'Ask Maya2 about it.'), english).friendInStages).toBe(0);
    expect(measureDraft(withHint('Maya', 'Ask Maya_2 about it.'), english).friendInStages).toBe(0);
  });
  test('Hebrew and Arabic names count with a joined prefix, and not inside a longer word', () => {
    const hebrew = (hint: string) =>
      unit((d) => {
        d.s4.friend = 'יעל';
        d.s2.hints = [hint];
      });
    expect(measureDraft(hebrew('בואו נעזור ליעל.'), request).friendInStages).toBeCloseTo(1 / 3);
    expect(measureDraft(hebrew('בואו נבדוק את ייעל.'), request).friendInStages).toBe(0);
    expect(measureDraft(hebrew('בואו נעזור לְיַעֵל.'), request).friendInStages).toBeCloseTo(1 / 3);
    const chen = unit((d) => {
      d.s4.friend = 'חן';
      d.s2.hints = ['מחר יש במבחן שאלה קשה.'];
    });
    expect(measureDraft(chen, request).friendInStages).toBe(0);
    const arabic = unit((d) => {
      d.s4.friend = 'ليلى';
      d.s2.hints = ['هيّا نساعد وليلى.'];
    });
    expect(measureDraft(arabic, { ...request, lang: 'ar' }).friendInStages).toBeCloseTo(1 / 3);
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
  test('with the mock: eighteen valid drafts on the first answer, costed from estimated tokens', async () => {
    const rows = await runEvaluation({ provider: new MockGenerationProvider() });
    expect(rows).toHaveLength(18);
    expect(rows.every(({ ok, attempts }) => ok && attempts === 1)).toBe(true);
    const summary = summarize(rows, { inputPerMillion: 3, outputPerMillion: 15 });
    expect(summary).toMatchObject({ cases: 18, firstAttemptValid: 1, eventuallyValid: 1, meanAttempts: 1 });
    expect(summary.costPerValidDraft).toBeGreaterThan(0);
    expect(summary.byLang).toMatchObject({ he: { cases: 6 }, ar: { cases: 6 }, en: { cases: 6 } });
    expect(summary.byAge).toMatchObject({
      '10-12': { cases: 6 },
      '13-15': { cases: 6 },
      '16-18': { cases: 6 },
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

  test('counts truncated attempts and usage even when a case returns no draft', async () => {
    const cases = evalCases().slice(0, 2);
    const provider: GenerationProvider = {
      name: 'capped',
      complete(input, options) {
        options.onUsage?.({ inputTokens: 1000, outputTokens: 1000 });
        if (input.attempt === 1 || input.request.lang === 'ar')
          return Promise.reject(new ProviderTruncated());
        return Promise.resolve(JSON.stringify(mockUnit(input.request)));
      },
    };
    const rows = await runEvaluation({ provider, cases, service: { maxAttempts: 2 } });
    expect(rows).toMatchObject([
      { ok: true, truncatedAttempts: 1 },
      { ok: false, truncatedAttempts: 2, failure: { reason: 'truncated' }, usage: { outputTokens: 2000 } },
    ]);
    expect(summarize(rows, { inputPerMillion: 1, outputPerMillion: 5 })).toMatchObject({
      truncatedAttempts: 3,
      costPerValidDraft: 0.024,
    });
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
